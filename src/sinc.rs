//! Sincronização dos quadros pela nuvem (um Worker da Cloudflare com R2; veja nuvem/worker.js).
//!
//! Cada quadro tem um uid (igual em todos os aparelhos). A tabela `sinc` guarda, por quadro, o etag
//! da versão da nuvem que este aparelho conhece e a "assinatura" (lista/lixeira, nome, data de
//! edição) do momento da última sincronização. Assim:
//! - só mudou aqui → envia; só mudou lá → baixa; mudou nos dois → guarda as duas versões
//!   (a da nuvem vira "nome (outro aparelho)").
//! - excluir manda para a lixeira nos dois; apagar de vez também apaga lá.
//! Os arquivos (páginas de PDF, imagens) nunca mudam depois de criados: só os que faltam viajam.

use std::collections::{HashMap, HashSet};
use std::io::Read;
use std::sync::Mutex;
use std::time::Duration;

use base64::Engine;
use chrono::Local;
use serde::{Deserialize, Serialize};
use tauri::{Manager, State};

use crate::db::{Db, QuadroEnvio};
use crate::quadros::Estado;

type R<T> = Result<T, String>;

const CHAVE_URL: &str = "sinc_url";
const CHAVE_SEGREDO: &str = "sinc_chave";
const CHAVE_ULTIMA: &str = "sinc_ultima";
const PREFIXO_CODIGO: &str = "NISSIN-SINC:";

/// Uma sincronização por vez: a segunda espera a primeira terminar.
static TRAVA: Mutex<()> = Mutex::new(());

// ---------------------------------------------------------------- cliente HTTP

pub(crate) struct Nuvem {
    url: String,
    chave: String,
    agente: ureq::Agent,
}

#[derive(Deserialize, Clone)]
struct Remoto {
    uid: String,
    etag: String,
    nome: String,
    #[serde(default)]
    excluido: bool,
    #[serde(default)]
    apagado: bool,
}

#[derive(Serialize, Deserialize, Default)]
struct QuadroNuvem {
    nome: String,
    #[serde(default)]
    criado: String,
    #[serde(default)]
    atualizado: String,
    #[serde(default)]
    dados: String,
    #[serde(default)]
    miniatura: String,
    #[serde(default)]
    texto: String,
    #[serde(default)]
    excluido: bool,
    #[serde(default)]
    apagado: bool,
}

/// Resultado do envio de um quadro: gravou (etag novo) ou a nuvem mudou antes.
pub(crate) enum Envio {
    Ok(String),
    Mudou,
}

fn erro_http(e: ureq::Error) -> String {
    match e {
        ureq::Error::Status(401, _) => "a chave da sincronização não confere (gere o código de novo no outro aparelho)".into(),
        ureq::Error::Status(c, r) => format!("a nuvem respondeu {c}: {}", r.into_string().unwrap_or_default()),
        ureq::Error::Transport(t) => format!("sem conexão com a nuvem ({t})"),
    }
}

impl Nuvem {
    pub(crate) fn new(url: &str, chave: &str) -> Self {
        let agente = ureq::AgentBuilder::new()
            .timeout_connect(Duration::from_secs(15))
            .timeout_read(Duration::from_secs(120))
            .timeout_write(Duration::from_secs(120))
            .build();
        Self { url: url.trim_end_matches('/').to_string(), chave: chave.to_string(), agente }
    }

    fn pedido(&self, metodo: &str, caminho: &str) -> ureq::Request {
        self.agente
            .request(metodo, &format!("{}{}", self.url, caminho))
            .set("Authorization", &format!("Bearer {}", self.chave))
    }

    fn ping(&self) -> R<()> {
        self.pedido("GET", "/ping").call().map_err(erro_http)?;
        Ok(())
    }

    fn quadros(&self) -> R<Vec<Remoto>> {
        self.pedido("GET", "/quadros").call().map_err(erro_http)?.into_json().map_err(|e| e.to_string())
    }

    fn baixar_quadro(&self, uid: &str) -> R<(QuadroNuvem, String)> {
        let r = self.pedido("GET", &format!("/quadro/{uid}")).call().map_err(erro_http)?;
        let etag = r.header("etag").unwrap_or("").trim_matches('"').to_string();
        let q: QuadroNuvem = r.into_json().map_err(|e| e.to_string())?;
        Ok((q, etag))
    }

    fn enviar_quadro(&self, uid: &str, base: &str, q: &QuadroNuvem) -> R<Envio> {
        let corpo = serde_json::to_string(q).map_err(|e| e.to_string())?;
        match self
            .pedido("PUT", &format!("/quadro/{uid}"))
            .set("X-Base", base)
            .set("X-Nome", &codificar_url(&q.nome))
            .set("X-Atualizado", &codificar_url(&q.atualizado))
            .set("X-Excluido", if q.excluido { "1" } else { "0" })
            .set("X-Apagado", if q.apagado { "1" } else { "0" })
            .set("Content-Type", "application/json")
            .send_string(&corpo)
        {
            Ok(r) => {
                let v: serde_json::Value = r.into_json().map_err(|e| e.to_string())?;
                Ok(Envio::Ok(v["etag"].as_str().unwrap_or("").to_string()))
            }
            Err(ureq::Error::Status(412, _)) => Ok(Envio::Mudou),
            Err(e) => Err(erro_http(e)),
        }
    }

    fn arquivos(&self, uid: &str) -> R<HashSet<String>> {
        self.pedido("GET", &format!("/arquivos/{uid}")).call().map_err(erro_http)?.into_json().map_err(|e| e.to_string())
    }

    fn baixar_arquivo(&self, uid: &str, nome: &str) -> R<Vec<u8>> {
        // O servidor guarda os arquivos em base64 (texto).
        let r = self.pedido("GET", &format!("/arquivo/{uid}/{nome}")).call().map_err(erro_http)?;
        let mut v = Vec::new();
        r.into_reader().take(300 * 1024 * 1024).read_to_end(&mut v).map_err(|e| e.to_string())?;
        base64::engine::general_purpose::STANDARD.decode(v.trim_ascii()).map_err(|_| format!("O arquivo {nome} veio corrompido da nuvem."))
    }

    /// Documento avulso da nuvem (ex.: o progresso do Controle de Estudos): (texto, etag), ou None se não existe.
    #[allow(dead_code)]
    pub(crate) fn baixar_dado(&self, nome: &str) -> R<Option<(String, String)>> {
        match self.pedido("GET", &format!("/dado/{nome}")).call() {
            Ok(r) => {
                let etag = r.header("etag").unwrap_or("").trim_matches('"').to_string();
                Ok(Some((r.into_string().map_err(|e| e.to_string())?, etag)))
            }
            Err(ureq::Error::Status(404, _)) => Ok(None),
            Err(e) => Err(erro_http(e)),
        }
    }

    /// Grava um documento avulso. `base`: etag conhecido, "novo" ou "*".
    #[allow(dead_code)]
    pub(crate) fn enviar_dado(&self, nome: &str, base: &str, texto: &str) -> R<Envio> {
        match self
            .pedido("PUT", &format!("/dado/{nome}"))
            .set("X-Base", base)
            .set("Content-Type", "application/json")
            .send_string(texto)
        {
            Ok(r) => {
                let v: serde_json::Value = r.into_json().map_err(|e| e.to_string())?;
                Ok(Envio::Ok(v["etag"].as_str().unwrap_or("").to_string()))
            }
            Err(ureq::Error::Status(412, _)) => Ok(Envio::Mudou),
            Err(e) => Err(erro_http(e)),
        }
    }

    fn enviar_arquivo(&self, uid: &str, nome: &str, bytes: &[u8]) -> R<()> {
        let b64 = base64::engine::general_purpose::STANDARD.encode(bytes);
        self.pedido("PUT", &format!("/arquivo/{uid}/{nome}"))
            .set("Content-Type", "text/plain")
            .send_string(&b64)
            .map_err(erro_http)?;
        Ok(())
    }
}

// ---------------------------------------------------------------- configuração

/// Cabeçalhos HTTP só aceitam ASCII: o nome do quadro vai codificado como URL.
fn codificar_url(s: &str) -> String {
    s.bytes()
        .map(|b| if b.is_ascii_alphanumeric() || b"-_.~ ".contains(&b) { (b as char).to_string() } else { format!("%{b:02X}") })
        .collect::<String>()
        .replace(' ', "%20")
}

fn nome_arquivo_ok(n: &str) -> bool {
    !n.is_empty() && n.len() <= 200 && n.chars().all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '.' || c == '-') && !n.starts_with('.')
}

fn novo_uid() -> String {
    // 128 bits aleatórios do sistema (o mesmo gerador que o Rust usa nos HashMaps), sem crate extra.
    use std::collections::hash_map::RandomState;
    use std::hash::{BuildHasher, Hasher};
    let mut s = String::new();
    for i in 0..2u64 {
        let mut h = RandomState::new().build_hasher();
        h.write_u64(i ^ (std::process::id() as u64));
        h.write_u128(std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_nanos()).unwrap_or(0));
        s.push_str(&format!("{:016x}", h.finish()));
    }
    s
}

pub(crate) fn ler_config(db: &Db) -> Option<(String, String)> {
    Some((db.cfg_ler(CHAVE_URL)?, db.cfg_ler(CHAVE_SEGREDO)?))
}

fn codigo(url: &str, chave: &str) -> String {
    format!("{PREFIXO_CODIGO}{}", base64::engine::general_purpose::STANDARD.encode(format!("{url}\n{chave}")))
}

fn ler_codigo(c: &str) -> R<(String, String)> {
    let c = c.trim();
    let b64 = c.strip_prefix(PREFIXO_CODIGO).ok_or("Código inválido: ele começa com NISSIN-SINC:")?;
    let txt = base64::engine::general_purpose::STANDARD.decode(b64.trim()).map_err(|_| "Código incompleto (copie ele inteiro).")?;
    let txt = String::from_utf8(txt).map_err(|_| "Código inválido.")?;
    let (url, chave) = txt.split_once('\n').ok_or("Código inválido.")?;
    if !url.starts_with("https://") && !url.starts_with("http://") {
        return Err("Código inválido (endereço).".into());
    }
    Ok((url.to_string(), chave.to_string()))
}

#[derive(Serialize)]
pub struct ConfigSinc {
    ligado: bool,
    url: Option<String>,
    ultima: Option<String>,
    codigo: Option<String>,
}

#[tauri::command]
pub fn sinc_config(estado: State<'_, Estado>) -> ConfigSinc {
    let db = estado.db();
    let cfg = ler_config(&db);
    ConfigSinc {
        ligado: cfg.is_some(),
        url: cfg.as_ref().map(|c| c.0.clone()),
        ultima: db.cfg_ler(CHAVE_ULTIMA),
        codigo: cfg.map(|(u, c)| codigo(&u, &c)),
    }
}

/// Liga com o código de conexão (testa antes de guardar).
#[tauri::command]
pub async fn sinc_ligar(app: tauri::AppHandle, codigo: String) -> R<()> {
    let (url, chave) = ler_codigo(&codigo)?;
    let (u, c) = (url.clone(), chave.clone());
    tauri::async_runtime::spawn_blocking(move || Nuvem::new(&u, &c).ping()).await.map_err(|e| e.to_string())??;
    let estado = app.state::<Estado>();
    let db = estado.db();
    db.cfg_gravar(CHAVE_URL, Some(&url)).map_err(|e| e.to_string())?;
    db.cfg_gravar(CHAVE_SEGREDO, Some(&chave)).map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn sinc_desligar(estado: State<'_, Estado>) -> R<()> {
    let db = estado.db();
    db.cfg_gravar(CHAVE_URL, None).map_err(|e| e.to_string())?;
    db.cfg_gravar(CHAVE_SEGREDO, None).map_err(|e| e.to_string())?;
    Ok(())
}

// ---------------------------------------------------------------- sincronizar

#[derive(Serialize, Default)]
pub struct Resumo {
    ligado: bool,
    enviados: u32,
    recebidos: u32,
    conflitos: u32,
    excluidos: u32,
    /// Ids dos quadros daqui que mudaram (para recarregar a tela).
    mudaram: Vec<i64>,
}

/// Sincroniza todos os quadros. `aberto`: o quadro que está na tela (não é trocado agora;
/// fica para quando ele for fechado).
#[tauri::command]
pub async fn sincronizar(app: tauri::AppHandle, aberto: Option<i64>) -> R<Resumo> {
    tauri::async_runtime::spawn_blocking(move || {
        let _vez = TRAVA.lock().unwrap_or_else(|e| e.into_inner());
        let estado = app.state::<Estado>();
        sincronizar_agora(&estado, aberto)
    })
    .await
    .map_err(|e| e.to_string())?
}

/// O banco fica travado só nos trechos curtos; a rede roda com ele livre (o app continua respondendo).
fn sincronizar_agora(estado: &Estado, aberto: Option<i64>) -> R<Resumo> {
    let Some((url, chave)) = ler_config(&estado.db()) else { return Ok(Resumo::default()) };
    let nuvem = Nuvem::new(&url, &chave);
    let mut res = Resumo { ligado: true, ..Default::default() };
    let e = |x: rusqlite::Error| x.to_string();

    let remotos: HashMap<String, Remoto> = nuvem.quadros()?.into_iter().map(|r| (r.uid.clone(), r)).collect();
    let (itens, apagados, primeira_vez) = {
        let db = estado.db();
        let (i, a) = db.itens_sinc().map_err(e)?;
        (i, a, !db.tem_sinc().map_err(e)?)
    };
    let mut vistos: HashSet<String> = HashSet::new();

    // Apagados de vez aqui: apaga lá também.
    for (id, uid, etag) in apagados {
        vistos.insert(uid.clone());
        if let Some(r) = remotos.get(&uid) {
            if !r.apagado {
                let q = QuadroNuvem { nome: r.nome.clone(), apagado: true, excluido: true, ..Default::default() };
                let base = if r.etag == etag { etag.as_str() } else { "*" };
                nuvem.enviar_quadro(&uid, base, &q)?;
            }
        }
        estado.db().esquecer_sinc(id).map_err(e)?;
    }

    // Na primeira vez, um quadro daqui com o mesmo nome e o mesmo conteúdo de um da nuvem é o mesmo quadro.
    let mut adotados: HashSet<String> = HashSet::new();

    for it in &itens {
        let local_mudou = |s: &(String, String, String)| -> R<bool> {
            Ok(estado.db().assinatura_sinc(it.id).map_err(e)? != s.2)
        };
        match &it.sinc {
            None => {
                if primeira_vez {
                    if let Some(r) = remotos
                        .values()
                        .find(|r| !r.apagado && !r.excluido && r.nome == it.nome && !adotados.contains(&r.uid))
                    {
                        let (q, etag) = nuvem.baixar_quadro(&r.uid)?;
                        let igual = estado.db().quadro_envio(it.id).map_err(e)?.is_some_and(|l| l.dados == q.dados);
                        if igual {
                            adotados.insert(r.uid.clone());
                            vistos.insert(r.uid.clone());
                            enviar_arquivos(estado, &nuvem, it.id, &r.uid)?;
                            estado.db().gravar_sinc(it.id, &r.uid, &etag).map_err(e)?;
                            continue;
                        }
                    }
                }
                let uid = novo_uid();
                vistos.insert(uid.clone());
                enviar(estado, &nuvem, it.id, &uid, "novo")?;
                res.enviados += 1;
            }
            Some(s) => {
                let (uid, etag) = (&s.0, &s.1);
                vistos.insert(uid.clone());
                let Some(r) = remotos.get(uid) else {
                    // Sumiu da nuvem (balde novo): manda de novo.
                    enviar(estado, &nuvem, it.id, uid, "novo")?;
                    res.enviados += 1;
                    continue;
                };
                let mudou_aqui = local_mudou(s)?;
                if &r.etag == etag {
                    if mudou_aqui {
                        enviar(estado, &nuvem, it.id, uid, etag)?;
                        res.enviados += 1;
                    }
                    continue;
                }
                // A nuvem mudou.
                if Some(it.id) == aberto {
                    continue; // na tela agora: resolve quando fechar
                }
                if !mudou_aqui {
                    if r.apagado {
                        let db = estado.db();
                        if it.estado == "q" {
                            db.mover_para_lixeira(it.id)?;
                        }
                        db.apagar_da_lixeira(it.id)?;
                        db.esquecer_sinc(it.id).map_err(e)?;
                        res.excluidos += 1;
                    } else {
                        receber(estado, &nuvem, Some(it.id), uid)?;
                        res.recebidos += 1;
                    }
                    res.mudaram.push(it.id);
                } else if r.apagado || r.excluido {
                    // Excluído lá, editado aqui: vale a edição (volta para os dois).
                    enviar(estado, &nuvem, it.id, uid, "*")?;
                    res.enviados += 1;
                } else {
                    // Editado nos dois: a versão de lá vira uma cópia, a daqui fica com o quadro.
                    let novo = receber_como_copia(estado, &nuvem, uid)?;
                    res.mudaram.push(novo);
                    enviar(estado, &nuvem, it.id, uid, "*")?;
                    res.conflitos += 1;
                }
            }
        }
    }

    // Quadros novos que vieram de outro aparelho.
    for r in remotos.values() {
        if vistos.contains(&r.uid) || r.apagado || r.excluido {
            continue;
        }
        let id = receber(estado, &nuvem, None, &r.uid)?;
        res.mudaram.push(id);
        res.recebidos += 1;
    }

    estado
        .db()
        .cfg_gravar(CHAVE_ULTIMA, Some(&Local::now().format("%Y-%m-%d %H:%M:%S").to_string()))
        .map_err(e)?;
    Ok(res)
}

/// Envia os arquivos que faltam lá e o quadro; guarda o etag novo.
fn enviar(estado: &Estado, nuvem: &Nuvem, id: i64, uid: &str, base: &str) -> R<()> {
    enviar_arquivos(estado, nuvem, id, uid)?;
    let (q, onde) = {
        let db = estado.db();
        (db.quadro_envio(id).map_err(|e| e.to_string())?, db.onde_esta(id).map_err(|e| e.to_string())?)
    };
    let Some(q) = q else { return Ok(()) };
    let corpo = QuadroNuvem {
        nome: q.nome,
        criado: q.criado,
        atualizado: q.atualizado,
        dados: q.dados,
        miniatura: q.miniatura,
        texto: q.texto,
        excluido: onde == Some("l"),
        apagado: false,
    };
    match nuvem.enviar_quadro(uid, base, &corpo)? {
        Envio::Ok(etag) => estado.db().gravar_sinc(id, uid, &etag).map_err(|e| e.to_string()),
        // Outro aparelho gravou no meio do caminho: fica para a próxima rodada (vira conflito lá).
        Envio::Mudou => Ok(()),
    }
}

fn enviar_arquivos(estado: &Estado, nuvem: &Nuvem, id: i64, uid: &str) -> R<()> {
    let pasta = estado.db().pasta_quadro(id);
    let Ok(ler) = std::fs::read_dir(&pasta) else { return Ok(()) };
    let locais: Vec<String> = ler
        .flatten()
        .filter(|x| x.path().is_file())
        .filter_map(|x| x.file_name().into_string().ok())
        .filter(|n| nome_arquivo_ok(n))
        .collect();
    if locais.is_empty() {
        return Ok(());
    }
    let la = nuvem.arquivos(uid)?;
    for n in locais.iter().filter(|n| !la.contains(*n)) {
        let bytes = std::fs::read(pasta.join(n)).map_err(|e| format!("Erro ao ler {n}: {e}"))?;
        nuvem.enviar_arquivo(uid, n, &bytes)?;
    }
    Ok(())
}

fn receber_arquivos(estado: &Estado, nuvem: &Nuvem, id: i64, uid: &str) -> R<()> {
    let pasta = estado.db().pasta_quadro(id);
    for n in nuvem.arquivos(uid)? {
        if !nome_arquivo_ok(&n) || pasta.join(&n).exists() {
            continue;
        }
        let bytes = nuvem.baixar_arquivo(uid, &n)?;
        std::fs::create_dir_all(&pasta).map_err(|e| e.to_string())?;
        let tmp = pasta.join(format!(".{n}.parcial"));
        std::fs::write(&tmp, &bytes).map_err(|e| e.to_string())?;
        std::fs::rename(&tmp, pasta.join(&n)).map_err(|e| e.to_string())?;
    }
    Ok(())
}

/// Baixa o quadro da nuvem e grava aqui (no id dado ou num quadro novo). Devolve o id.
fn receber(estado: &Estado, nuvem: &Nuvem, id: Option<i64>, uid: &str) -> R<i64> {
    let (q, etag) = nuvem.baixar_quadro(uid)?;
    // Arquivos primeiro: o quadro só aparece quando tudo o que ele usa já chegou.
    let id_final = match id {
        Some(id) => {
            receber_arquivos(estado, nuvem, id, uid)?;
            aplicar(estado, Some(id), &q)?
        }
        None => {
            let id = aplicar(estado, None, &q)?;
            receber_arquivos(estado, nuvem, id, uid)?;
            id
        }
    };
    let db = estado.db();
    if q.excluido {
        db.mover_para_lixeira(id_final)?;
    }
    db.gravar_sinc(id_final, uid, &etag).map_err(|e| e.to_string())?;
    Ok(id_final)
}

fn aplicar(estado: &Estado, id: Option<i64>, q: &QuadroNuvem) -> R<i64> {
    let env = QuadroEnvio {
        nome: q.nome.clone(),
        criado: if q.criado.is_empty() { q.atualizado.clone() } else { q.criado.clone() },
        atualizado: q.atualizado.clone(),
        dados: q.dados.clone(),
        miniatura: q.miniatura.clone(),
        texto: q.texto.clone(),
    };
    estado.db().aplicar_da_nuvem(id, &env)
}

/// Conflito: a versão da nuvem vira um quadro novo aqui ("nome (outro aparelho)"), com uid próprio.
fn receber_como_copia(estado: &Estado, nuvem: &Nuvem, uid: &str) -> R<i64> {
    let (mut q, _) = nuvem.baixar_quadro(uid)?;
    q.nome = format!("{} (outro aparelho)", q.nome);
    q.excluido = false;
    let id = aplicar(estado, None, &q)?;
    receber_arquivos(estado, nuvem, id, uid)?;
    let novo = novo_uid();
    enviar(estado, nuvem, id, &novo, "novo")?;
    Ok(id)
}

#[cfg(test)]
mod testes {
    use super::*;

    #[test]
    fn codigo_vai_e_volta() {
        let c = codigo("https://nissin-sinc.exemplo.workers.dev", "abc123");
        assert_eq!(ler_codigo(&c).unwrap(), ("https://nissin-sinc.exemplo.workers.dev".into(), "abc123".into()));
        assert!(ler_codigo("lixo").is_err());
    }

    #[test]
    fn url_codificada() {
        assert_eq!(codificar_url("Física — 1"), "F%C3%ADsica%20%E2%80%94%201");
    }

    #[test]
    fn uid_tem_32_hex() {
        let a = novo_uid();
        assert_eq!(a.len(), 32);
        assert!(a.chars().all(|c| c.is_ascii_hexdigit()));
        assert_ne!(a, novo_uid());
    }
}
