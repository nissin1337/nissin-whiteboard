//! Pacote `.nissin`: quadros (conteúdo e arquivos) num arquivo só. Serve para levar os
//! quadros do PC para o celular (e de volta) e para o backup automático diário.
//!
//! Formato: `NISSIN1\n`, o tamanho do manifesto (u64 LE), o manifesto em JSON e, depois,
//! cada arquivo: tamanho do nome (u32 LE), nome (`<índice do quadro>/<arquivo>`),
//! tamanho dos dados (u64 LE) e os dados.

use std::io::{BufWriter, Write};
use std::path::{Path, PathBuf};
use std::sync::Mutex;

use base64::Engine;
use chrono::Local;
use serde::{Deserialize, Serialize};
use tauri::State;

use crate::db::{Db, QuadroCompleto};
use crate::quadros::Estado;

type R<T> = Result<T, String>;

const MAGICA: &[u8; 8] = b"NISSIN1\n";
const PASTA_BACKUPS: &str = "Backups";
const BACKUPS_QUADROS: usize = 14;

#[derive(Serialize, Deserialize)]
struct ItemManifesto {
    nome: String,
    criado: String,
    atualizado: String,
    dados: String,
    miniatura: String,
    texto: String,
    arquivos: Vec<String>,
}

#[derive(Serialize, Deserialize)]
struct Manifesto {
    formato: String,
    versao: u32,
    criado: String,
    quadros: Vec<ItemManifesto>,
}

/// Pacote lido e ainda não aplicado (o usuário escolhe quais quadros entram).
struct Lido {
    manifesto: Manifesto,
    /// (nome dentro do pacote, início, tamanho) em `bytes`.
    arquivos: Vec<(String, usize, usize)>,
    bytes: Vec<u8>,
}

static PENDENTE: Mutex<Option<Lido>> = Mutex::new(None);

fn nome_ok(arq: &str) -> bool {
    !arq.is_empty() && !arq.starts_with('.') && arq.bytes().all(|b| b.is_ascii_alphanumeric() || b"._-".contains(&b))
}

fn pasta_backups(db: &Db) -> PathBuf {
    let q = db.pasta_quadros();
    q.parent().map(|p| p.join(PASTA_BACKUPS)).unwrap_or_else(|| q.join(PASTA_BACKUPS))
}

/// Junta o que vai no pacote (com o banco travado só o tempo de ler).
fn coletar(db: &Db, ids: Option<&[i64]>, com_arquivos: bool) -> R<(Vec<ItemManifesto>, Vec<(String, PathBuf)>)> {
    let quadros: Vec<QuadroCompleto> = db
        .quadros_completos()
        .map_err(|e| e.to_string())?
        .into_iter()
        .filter(|q| ids.map_or(true, |ids| ids.contains(&q.id)))
        .collect();
    let mut itens = Vec::new();
    let mut arquivos = Vec::new();
    for (i, q) in quadros.into_iter().enumerate() {
        let mut lista = Vec::new();
        if com_arquivos {
            if let Ok(rd) = std::fs::read_dir(db.pasta_quadro(q.id)) {
                for e in rd.flatten() {
                    let nome = e.file_name().to_string_lossy().to_string();
                    if e.file_type().map(|t| t.is_file()).unwrap_or(false) && nome_ok(&nome) {
                        arquivos.push((format!("{i}/{nome}"), e.path()));
                        lista.push(nome);
                    }
                }
            }
        }
        itens.push(ItemManifesto {
            nome: q.nome,
            criado: q.criado,
            atualizado: q.atualizado,
            dados: q.dados,
            miniatura: q.miniatura,
            texto: q.texto,
            arquivos: lista,
        });
    }
    Ok((itens, arquivos))
}

/// Grava o pacote (num arquivo temporário e depois troca, para nunca deixar um pacote pela metade).
fn gravar(destino: &Path, itens: Vec<ItemManifesto>, arquivos: &[(String, PathBuf)]) -> R<usize> {
    let n = itens.len();
    let manifesto = Manifesto { formato: "nissin-quadros".into(), versao: 1, criado: Local::now().format("%Y-%m-%d %H:%M:%S").to_string(), quadros: itens };
    let json = serde_json::to_vec(&manifesto).map_err(|e| e.to_string())?;
    let tmp = destino.with_extension("parcial");
    let escrever = || -> std::io::Result<()> {
        let mut w = BufWriter::new(std::fs::File::create(&tmp)?);
        w.write_all(MAGICA)?;
        w.write_all(&(json.len() as u64).to_le_bytes())?;
        w.write_all(&json)?;
        for (nome, caminho) in arquivos {
            let Ok(dados) = std::fs::read(caminho) else { continue };
            w.write_all(&(nome.len() as u32).to_le_bytes())?;
            w.write_all(nome.as_bytes())?;
            w.write_all(&(dados.len() as u64).to_le_bytes())?;
            w.write_all(&dados)?;
        }
        w.flush()?;
        Ok(())
    };
    if let Err(e) = escrever() {
        let _ = std::fs::remove_file(&tmp);
        return Err(format!("Erro ao gravar o arquivo: {e}"));
    }
    let _ = std::fs::remove_file(destino);
    std::fs::rename(&tmp, destino).map_err(|e| format!("Erro ao gravar o arquivo: {e}"))?;
    Ok(n)
}

fn ler(bytes: Vec<u8>) -> R<Lido> {
    let invalido = || "Este arquivo não é um pacote de quadros (.nissin) válido.".to_string();
    if bytes.len() < 16 || &bytes[..8] != MAGICA {
        return Err(invalido());
    }
    let tam = u64::from_le_bytes(bytes[8..16].try_into().unwrap()) as usize;
    let fim = 16usize.checked_add(tam).filter(|&f| f <= bytes.len()).ok_or_else(invalido)?;
    let manifesto: Manifesto = serde_json::from_slice(&bytes[16..fim]).map_err(|_| invalido())?;
    let mut arquivos = Vec::new();
    let mut p = fim;
    while p < bytes.len() {
        let pega = |de: usize, n: usize| -> R<&[u8]> { de.checked_add(n).and_then(|f| bytes.get(de..f)).ok_or_else(invalido) };
        let tn = u32::from_le_bytes(pega(p, 4)?.try_into().unwrap()) as usize;
        let nome = String::from_utf8(pega(p + 4, tn)?.to_vec()).map_err(|_| invalido())?;
        let td = u64::from_le_bytes(pega(p + 4 + tn, 8)?.try_into().unwrap()) as usize;
        let ini = p + 12 + tn;
        pega(ini, td)?;
        arquivos.push((nome, ini, td));
        p = ini + td;
    }
    Ok(Lido { manifesto, arquivos, bytes })
}

// ---------- backup automático ----------

/// Uma vez por dia (ao abrir o app): `Backups/quadros-AAAA-MM-DD.nissin` com o conteúdo de todos os
/// quadros (sem os PDFs e imagens, que continuam na pasta Quadros). Mantém os 14 mais recentes.
pub fn backup_diario(db: &Db) -> R<()> {
    let pasta = pasta_backups(db);
    std::fs::create_dir_all(&pasta).map_err(|e| e.to_string())?;
    let destino = pasta.join(format!("quadros-{}.nissin", Local::now().format("%Y-%m-%d")));
    if destino.exists() {
        return Ok(());
    }
    let (itens, _) = coletar(db, None, false)?;
    if itens.is_empty() {
        return Ok(());
    }
    gravar(&destino, itens, &[])?;
    let mut nomes: Vec<String> = std::fs::read_dir(&pasta)
        .map_err(|e| e.to_string())?
        .filter_map(|e| e.ok()?.file_name().into_string().ok())
        .filter(|n| n.starts_with("quadros-") && n.ends_with(".nissin"))
        .collect();
    nomes.sort();
    while nomes.len() > BACKUPS_QUADROS {
        let _ = std::fs::remove_file(pasta.join(nomes.remove(0)));
    }
    Ok(())
}

/// Backups automáticos guardados, do mais novo para o mais antigo.
#[tauri::command]
pub fn listar_backups_quadros(estado: State<'_, Estado>) -> R<Vec<String>> {
    let pasta = pasta_backups(&estado.db());
    let mut nomes: Vec<String> = std::fs::read_dir(&pasta)
        .map(|rd| {
            rd.filter_map(|e| e.ok()?.file_name().into_string().ok())
                .filter(|n| n.starts_with("quadros-") && n.ends_with(".nissin"))
                .collect()
        })
        .unwrap_or_default();
    nomes.sort();
    nomes.reverse();
    Ok(nomes)
}

// ---------- exportar ----------

fn nome_arquivo(ids: &Option<Vec<i64>>, db: &Db) -> String {
    let data = Local::now().format("%Y-%m-%d");
    if let Some([id]) = ids.as_deref() {
        if let Ok(Some(q)) = db.abrir_quadro(*id) {
            let limpo: String = q.nome.chars().filter(|c| !r#"\/:*?"<>|"#.contains(*c)).collect();
            return format!("{}.nissin", limpo.trim());
        }
    }
    format!("Quadros {data}.nissin")
}

/// Exporta os quadros (todos, ou só `ids`) com os PDFs e imagens, para abrir no outro aparelho.
#[cfg(desktop)]
#[tauri::command]
pub async fn exportar_quadros(estado: State<'_, Estado>, ids: Option<Vec<i64>>) -> R<Option<String>> {
    let sugestao = nome_arquivo(&ids, &estado.db());
    let Some(destino) = rfd::AsyncFileDialog::new()
        .set_title("Exportar quadros")
        .set_file_name(sugestao)
        .add_filter("Quadros do Nissin Whiteboard", &["nissin"])
        .save_file()
        .await
    else {
        return Ok(None);
    };
    let (itens, arquivos) = coletar(&estado.db(), ids.as_deref(), true)?;
    let n = gravar(destino.path(), itens, &arquivos)?;
    Ok(Some(format!("{n} quadro(s) em {}", destino.path().display())))
}

/// No Android: grava em Download/Nissin Whiteboard.
#[cfg(mobile)]
#[tauri::command]
pub async fn exportar_quadros(estado: State<'_, Estado>, ids: Option<Vec<i64>>) -> R<Option<String>> {
    let pasta = PathBuf::from("/storage/emulated/0/Download/Nissin Whiteboard");
    std::fs::create_dir_all(&pasta).map_err(|e| format!("Não foi possível criar a pasta: {e}"))?;
    let nome = nome_arquivo(&ids, &estado.db());
    let destino = pasta.join(&nome);
    let (itens, arquivos) = coletar(&estado.db(), ids.as_deref(), true)?;
    let n = gravar(&destino, itens, &arquivos)?;
    Ok(Some(format!("{n} quadro(s) em Download/Nissin Whiteboard/{nome}")))
}

// ---------- importar ----------

#[derive(Serialize)]
pub struct Previa {
    i: usize,
    nome: String,
    atualizado: String,
    /// Quando o quadro com o mesmo nome foi editado neste aparelho (None = não existe aqui).
    local: Option<String>,
    arquivos: usize,
}

/// Lê um pacote (escolhido no PC, enviado em base64 pelo seletor do celular, ou um backup
/// automático pelo nome) e devolve o que tem nele. Nada muda até `aplicar_pacote`.
#[tauri::command]
pub async fn ler_pacote(estado: State<'_, Estado>, base64: Option<String>, backup: Option<String>) -> R<Option<Vec<Previa>>> {
    let bytes = if let Some(b) = base64 {
        base64::engine::general_purpose::STANDARD.decode(b.trim()).map_err(|e| e.to_string())?
    } else if let Some(nome) = backup {
        if !nome_ok(&nome) {
            return Err("Nome de backup inválido.".into());
        }
        std::fs::read(pasta_backups(&estado.db()).join(nome)).map_err(|e| e.to_string())?
    } else {
        #[cfg(desktop)]
        {
            let Some(arq) = rfd::AsyncFileDialog::new()
                .set_title("Importar quadros")
                .add_filter("Quadros do Nissin Whiteboard", &["nissin"])
                .pick_file()
                .await
            else {
                return Ok(None);
            };
            std::fs::read(arq.path()).map_err(|e| e.to_string())?
        }
        #[cfg(mobile)]
        return Err("Use o seletor de arquivos do sistema.".into());
    };
    let lido = ler(bytes)?;
    let previa = {
        let db = estado.db();
        lido.manifesto
            .quadros
            .iter()
            .enumerate()
            .map(|(i, q)| Previa {
                i,
                nome: q.nome.clone(),
                atualizado: q.atualizado.clone(),
                local: db.quadro_por_nome(&q.nome).ok().flatten().map(|(_, a)| a),
                arquivos: q.arquivos.len(),
            })
            .collect()
    };
    *PENDENTE.lock().unwrap_or_else(|e| e.into_inner()) = Some(lido);
    Ok(Some(previa))
}

/// Aplica os quadros escolhidos do pacote lido: o de mesmo nome é substituído; os outros são criados.
/// Os PDFs e imagens do pacote vão para a pasta do quadro (os que já existem ficam).
#[tauri::command]
pub fn aplicar_pacote(estado: State<'_, Estado>, escolhidos: Vec<usize>) -> R<usize> {
    let Some(lido) = PENDENTE.lock().unwrap_or_else(|e| e.into_inner()).take() else {
        return Err("Escolha o arquivo de novo.".into());
    };
    let db = estado.db();
    let mut feitos = 0;
    for (i, q) in lido.manifesto.quadros.iter().enumerate() {
        if !escolhidos.contains(&i) {
            continue;
        }
        let completo = QuadroCompleto {
            id: 0,
            nome: q.nome.clone(),
            criado: q.criado.clone(),
            atualizado: q.atualizado.clone(),
            dados: q.dados.clone(),
            miniatura: q.miniatura.clone(),
            texto: q.texto.clone(),
        };
        let id = match db.quadro_por_nome(&q.nome).map_err(|e| e.to_string())? {
            Some((id, _)) => {
                db.substituir_quadro(id, &completo).map_err(|e| e.to_string())?;
                id
            }
            None => db.novo_quadro_completo(&completo).map_err(|e| e.to_string())?,
        };
        let pasta = db.pasta_quadro(id);
        std::fs::create_dir_all(&pasta).map_err(|e| e.to_string())?;
        let prefixo = format!("{i}/");
        for (nome, ini, tam) in &lido.arquivos {
            let Some(arq) = nome.strip_prefix(&prefixo) else { continue };
            if !nome_ok(arq) {
                continue;
            }
            std::fs::write(pasta.join(arq), &lido.bytes[*ini..ini + tam]).map_err(|e| format!("Erro ao gravar {arq}: {e}"))?;
        }
        feitos += 1;
    }
    Ok(feitos)
}

// ---------- manutenção ao abrir o app ----------

/// Backup diário do conteúdo e lixeira: o que está lá há mais de 30 dias é apagado de vez.
pub fn manutencao(db: &Db) {
    if let Err(e) = backup_diario(db) {
        eprintln!("backup dos quadros: {e}");
    }
    if let Err(e) = db.esvaziar_lixeira_antiga(30) {
        eprintln!("lixeira: {e}");
    }
}

// ---------- lixeira ----------

#[tauri::command]
pub fn listar_lixeira(estado: State<'_, Estado>) -> R<Vec<crate::db::QuadroExcluido>> {
    estado.db().listar_lixeira().map_err(|e| e.to_string())
}

#[tauri::command]
pub fn restaurar_quadro(estado: State<'_, Estado>, id: i64) -> R<()> {
    estado.db().restaurar_da_lixeira(id)
}

#[tauri::command]
pub fn apagar_de_vez(estado: State<'_, Estado>, id: i64) -> R<()> {
    estado.db().apagar_da_lixeira(id)
}

// ---------- backup completo semanal (com PDFs e imagens) numa pasta escolhida ----------

const CHAVE_PASTA: &str = "backup_completo_pasta";
const CHAVE_ULTIMO: &str = "backup_completo_ultimo";
const BACKUPS_COMPLETOS: usize = 4;

#[derive(Serialize)]
pub struct ConfigBackup {
    pasta: Option<String>,
    ultimo: Option<String>,
}

#[tauri::command]
pub fn backup_completo_config(estado: State<'_, Estado>) -> ConfigBackup {
    let db = estado.db();
    ConfigBackup { pasta: db.cfg_ler(CHAVE_PASTA), ultimo: db.cfg_ler(CHAVE_ULTIMO) }
}

/// Escolhe a pasta (por exemplo, dentro do OneDrive ou Google Drive) e já faz o primeiro backup.
#[cfg(desktop)]
#[tauri::command]
pub async fn escolher_pasta_backup(estado: State<'_, Estado>) -> R<Option<String>> {
    let Some(p) = rfd::AsyncFileDialog::new().set_title("Pasta do backup completo dos quadros").pick_folder().await else {
        return Ok(None);
    };
    let pasta = p.path().display().to_string();
    estado.db().cfg_gravar(CHAVE_PASTA, Some(&pasta)).map_err(|e| e.to_string())?;
    Ok(Some(pasta))
}

#[cfg(mobile)]
#[tauri::command]
pub async fn escolher_pasta_backup(_estado: State<'_, Estado>) -> R<Option<String>> {
    Err("No celular, use \"Exportar todos os quadros\".".into())
}

#[tauri::command]
pub fn desligar_backup_completo(estado: State<'_, Estado>) -> R<()> {
    estado.db().cfg_gravar(CHAVE_PASTA, None).map_err(|e| e.to_string())
}

/// Faz o backup completo se estiver ligado e o último tiver mais de 7 dias (ou `agora`).
/// Roda fora da tela (pode demorar com muitos PDFs). Devolve o arquivo gravado, se gravou.
#[tauri::command]
pub async fn backup_completo(app: tauri::AppHandle, agora: bool) -> R<Option<String>> {
    tauri::async_runtime::spawn_blocking(move || {
        use tauri::Manager;
        let estado = app.state::<Estado>();
        let (pasta, ultimo) = {
            let db = estado.db();
            (db.cfg_ler(CHAVE_PASTA), db.cfg_ler(CHAVE_ULTIMO))
        };
        let Some(pasta) = pasta else { return Ok(None) };
        let hoje = Local::now().date_naive();
        let recente = ultimo
            .and_then(|u| chrono::NaiveDate::parse_from_str(&u, "%Y-%m-%d").ok())
            .is_some_and(|d| (hoje - d).num_days() < 7);
        if recente && !agora {
            return Ok(None);
        }
        let pasta = PathBuf::from(pasta);
        std::fs::create_dir_all(&pasta).map_err(|e| format!("Não foi possível usar a pasta do backup: {e}"))?;
        let (itens, arquivos) = coletar(&estado.db(), None, true)?;
        let destino = pasta.join(format!("Quadros completo {}.nissin", hoje.format("%Y-%m-%d")));
        gravar(&destino, itens, &arquivos)?;
        estado.db().cfg_gravar(CHAVE_ULTIMO, Some(&hoje.format("%Y-%m-%d").to_string())).map_err(|e| e.to_string())?;
        let mut nomes: Vec<String> = std::fs::read_dir(&pasta)
            .map_err(|e| e.to_string())?
            .filter_map(|e| e.ok()?.file_name().into_string().ok())
            .filter(|n| n.starts_with("Quadros completo ") && n.ends_with(".nissin"))
            .collect();
        nomes.sort();
        while nomes.len() > BACKUPS_COMPLETOS {
            let _ = std::fs::remove_file(pasta.join(nomes.remove(0)));
        }
        Ok(Some(destino.display().to_string()))
    })
    .await
    .map_err(|e| e.to_string())?
}

// ---------- desempenho: acertos de todos os quadros ----------

#[derive(Serialize)]
pub struct EstudoQuadro {
    id: i64,
    nome: String,
    estudo: serde_json::Value,
}

/// O registro de acertos/erros (`estudo`) de cada quadro que tem algum.
#[tauri::command]
pub fn estudo_dos_quadros(estado: State<'_, Estado>) -> R<Vec<EstudoQuadro>> {
    let quadros = estado.db().quadros_completos().map_err(|e| e.to_string())?;
    Ok(quadros
        .into_iter()
        .filter(|q| q.dados.contains("\"estudo\""))
        .filter_map(|q| {
            let v: serde_json::Value = serde_json::from_str(&q.dados).ok()?;
            let e = v.get("estudo")?.clone();
            e.as_object().filter(|o| !o.is_empty())?;
            Some(EstudoQuadro { id: q.id, nome: q.nome, estudo: e })
        })
        .collect())
}

#[cfg(test)]
mod testes {
    use super::*;

    #[test]
    fn grava_e_le_com_arquivos() {
        let pasta = std::env::temp_dir().join(format!("nissin-pacote-{}", std::process::id()));
        std::fs::create_dir_all(&pasta).unwrap();
        let img = pasta.join("img-1.png");
        std::fs::write(&img, b"conteudo da imagem").unwrap();
        let item = ItemManifesto {
            nome: "Quadro A".into(),
            criado: "2026-12-08 08:00:00".into(),
            atualizado: "2026-12-08 09:00:00".into(),
            dados: "{\"els\":[]}".into(),
            miniatura: String::new(),
            texto: "a".into(),
            arquivos: vec!["img-1.png".into()],
        };
        let destino = pasta.join("teste.nissin");
        assert_eq!(gravar(&destino, vec![item], &[("0/img-1.png".into(), img)]).unwrap(), 1);
        let lido = ler(std::fs::read(&destino).unwrap()).unwrap();
        assert_eq!(lido.manifesto.quadros[0].nome, "Quadro A");
        assert_eq!(lido.arquivos.len(), 1);
        let (nome, ini, tam) = &lido.arquivos[0];
        assert_eq!(nome, "0/img-1.png");
        assert_eq!(&lido.bytes[*ini..ini + tam], b"conteudo da imagem");
        assert!(ler(b"NISSIN1\n\xff\xff\xff\xff\xff\xff\xff\x7f".to_vec()).is_err());
        let _ = std::fs::remove_dir_all(&pasta);
    }
}
