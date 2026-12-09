//! Banco SQLite com os quadros. Os arquivos de cada quadro (páginas de PDF e
//! imagens) ficam em `Quadros/<id>/` ao lado do banco.

use std::path::{Path, PathBuf};

use chrono::Local;
use rusqlite::{params, Connection, OptionalExtension};
use serde::Serialize;

const ESQUEMA: &str = "
    CREATE TABLE IF NOT EXISTS estado (
        chave TEXT PRIMARY KEY,
        valor TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS quadros (
        id         INTEGER PRIMARY KEY AUTOINCREMENT,
        nome       TEXT NOT NULL,
        criado     TEXT NOT NULL,
        atualizado TEXT NOT NULL,
        dados      TEXT NOT NULL DEFAULT '',
        miniatura  TEXT NOT NULL DEFAULT '',
        texto      TEXT NOT NULL DEFAULT ''
    );
";

const ARQUIVO_BANCO: &str = "whiteboard.db";
pub const PASTA_QUADROS: &str = "Quadros";
const FMT: &str = "%Y-%m-%d %H:%M:%S";

pub fn agora() -> String {
    Local::now().naive_local().format(FMT).to_string()
}

pub struct Db {
    pub(crate) conn: Connection,
    pasta: PathBuf,
}

/// Quadro na lista: sem o conteúdo, que só é lido ao abrir.
#[derive(Serialize)]
pub struct ResumoQuadro {
    pub id: i64,
    pub nome: String,
    pub criado: String,
    pub atualizado: String,
    pub miniatura: String,
    /// Textos escritos no quadro e nomes dos PDFs, para a busca.
    pub texto: String,
}

#[derive(Serialize)]
pub struct Quadro {
    pub id: i64,
    pub nome: String,
    /// JSON com os elementos, gravado e lido pela interface.
    pub dados: String,
}

/// Apaga uma pasta, tentando de novo se o sistema ainda estiver usando algum arquivo.
pub fn apagar_pasta(pasta: &Path) -> bool {
    for tentativa in 0..5 {
        if !pasta.exists() || std::fs::remove_dir_all(pasta).is_ok() {
            return true;
        }
        std::thread::sleep(std::time::Duration::from_millis(150 * (tentativa + 1)));
    }
    !pasta.exists()
}

/// Copia uma pasta inteira (com subpastas).
pub fn copiar_pasta(origem: &Path, destino: &Path) -> std::io::Result<()> {
    std::fs::create_dir_all(destino)?;
    for entrada in std::fs::read_dir(origem)? {
        let entrada = entrada?;
        let alvo = destino.join(entrada.file_name());
        if entrada.file_type()?.is_dir() {
            copiar_pasta(&entrada.path(), &alvo)?;
        } else {
            std::fs::copy(entrada.path(), alvo)?;
        }
    }
    Ok(())
}

impl Db {
    pub fn abrir(pasta: &Path) -> Result<Db, String> {
        std::fs::create_dir_all(pasta).map_err(|e| format!("Não foi possível criar a pasta dos dados ({}): {e}", pasta.display()))?;
        let conn = Connection::open(pasta.join(ARQUIVO_BANCO)).map_err(|e| e.to_string())?;
        conn.execute_batch(ESQUEMA).map_err(|e| e.to_string())?;
        let db = Db { conn, pasta: pasta.to_path_buf() };
        db.limpar_quadros_excluidos();
        Ok(db)
    }

    pub fn get_estado(&self, chave: &str) -> rusqlite::Result<Option<String>> {
        self.conn.query_row("SELECT valor FROM estado WHERE chave = ?1", [chave], |r| r.get(0)).optional()
    }

    pub fn set_estado(&self, chave: &str, valor: &str) -> rusqlite::Result<()> {
        self.conn.execute("INSERT OR REPLACE INTO estado (chave, valor) VALUES (?1, ?2)", params![chave, valor])?;
        Ok(())
    }

    pub fn pasta_quadros(&self) -> PathBuf {
        self.pasta.join(PASTA_QUADROS)
    }

    /// Pasta com os arquivos (páginas de PDF, imagens) de um quadro.
    pub fn pasta_quadro(&self, id: i64) -> PathBuf {
        self.pasta_quadros().join(id.to_string())
    }

    pub fn listar_quadros(&self) -> rusqlite::Result<Vec<ResumoQuadro>> {
        let mut st = self.conn.prepare(
            "SELECT id, nome, criado, atualizado, miniatura, texto FROM quadros ORDER BY atualizado DESC, id DESC",
        )?;
        let linhas = st.query_map([], |r| {
            Ok(ResumoQuadro {
                id: r.get(0)?,
                nome: r.get(1)?,
                criado: r.get(2)?,
                atualizado: r.get(3)?,
                miniatura: r.get(4)?,
                texto: r.get(5)?,
            })
        })?;
        linhas.collect()
    }

    pub fn criar_quadro(&self, nome: &str) -> rusqlite::Result<i64> {
        self.conn.execute("INSERT INTO quadros (nome, criado, atualizado) VALUES (?1, ?2, ?2)", params![nome, agora()])?;
        Ok(self.conn.last_insert_rowid())
    }

    /// Quadro vindo de outro lugar (importação do Controle de Estudos), com tudo pronto.
    pub fn inserir_quadro_completo(
        &self,
        nome: &str,
        criado: &str,
        atualizado: &str,
        dados: &str,
        miniatura: &str,
        texto: &str,
    ) -> rusqlite::Result<i64> {
        self.conn.execute(
            "INSERT INTO quadros (nome, criado, atualizado, dados, miniatura, texto) VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
            params![nome, criado, atualizado, dados, miniatura, texto],
        )?;
        Ok(self.conn.last_insert_rowid())
    }

    pub fn abrir_quadro(&self, id: i64) -> rusqlite::Result<Option<Quadro>> {
        self.conn
            .query_row("SELECT id, nome, dados FROM quadros WHERE id = ?1", [id], |r| {
                Ok(Quadro { id: r.get(0)?, nome: r.get(1)?, dados: r.get(2)? })
            })
            .optional()
    }

    /// Grava o conteúdo. A miniatura vazia mantém a anterior; `editado` = false
    /// (só mudou a posição da tela) não mexe na data de edição.
    pub fn salvar_quadro(&self, id: i64, dados: &str, miniatura: &str, texto: &str, editado: bool) -> rusqlite::Result<()> {
        self.conn.execute(
            "UPDATE quadros SET dados = ?2, texto = ?3,
                    atualizado = CASE WHEN ?6 THEN ?4 ELSE atualizado END,
                    miniatura = CASE WHEN ?5 = '' THEN miniatura ELSE ?5 END
             WHERE id = ?1",
            params![id, dados, texto, agora(), miniatura, editado],
        )?;
        Ok(())
    }

    pub fn renomear_quadro(&self, id: i64, nome: &str) -> rusqlite::Result<()> {
        self.conn.execute("UPDATE quadros SET nome = ?2 WHERE id = ?1", params![id, nome])?;
        Ok(())
    }

    /// Cria uma cópia do quadro (com os arquivos) e devolve o id novo.
    pub fn duplicar_quadro(&self, id: i64, nome: &str) -> Result<i64, String> {
        self.conn
            .execute(
                "INSERT INTO quadros (nome, criado, atualizado, dados, miniatura, texto)
                 SELECT ?2, ?3, ?3, dados, miniatura, texto FROM quadros WHERE id = ?1",
                params![id, nome, agora()],
            )
            .map_err(|e| e.to_string())?;
        let novo = self.conn.last_insert_rowid();
        let origem = self.pasta_quadro(id);
        if origem.is_dir() {
            copiar_pasta(&origem, &self.pasta_quadro(novo)).map_err(|e| format!("Erro ao copiar os arquivos: {e}"))?;
        }
        Ok(novo)
    }

    pub fn excluir_quadro(&self, id: i64) -> Result<(), String> {
        // Vai para a lixeira (apagado de vez depois de 30 dias, ou à mão).
        self.mover_para_lixeira(id)
    }

    fn quadros_a_apagar(&self) -> Vec<i64> {
        self.get_estado("quadros_apagar")
            .ok()
            .flatten()
            .map(|v| v.split(',').filter_map(|x| x.trim().parse().ok()).collect())
            .unwrap_or_default()
    }

    fn limpar_quadros_excluidos(&self) {
        let pendentes = self.quadros_a_apagar();
        if pendentes.is_empty() {
            return;
        }
        let restantes: Vec<i64> = pendentes
            .into_iter()
            .filter(|id| {
                // Nunca apaga a pasta de um quadro que existe.
                let existe = self
                    .conn
                    .query_row("SELECT 1 FROM quadros WHERE id = ?1", [id], |_| Ok(()))
                    .optional()
                    .ok()
                    .flatten()
                    .is_some();
                !existe && !apagar_pasta(&self.pasta_quadro(*id))
            })
            .collect();
        let txt = restantes.iter().map(|i| i.to_string()).collect::<Vec<_>>().join(",");
        let _ = self.set_estado("quadros_apagar", &txt);
    }
}

// ---------- sincronização na nuvem (estado local de cada quadro) ----------

/// Um quadro daqui, como a sincronização enxerga: na lista ("q") ou na lixeira ("l").
pub struct ItemSinc {
    pub id: i64,
    pub nome: String,
    pub estado: &'static str,
    /// (uid, etag, assinatura) da última sincronização.
    pub sinc: Option<(String, String, String)>,
}

/// Conteúdo completo de um quadro (na lista ou na lixeira) para enviar.
pub struct QuadroEnvio {
    pub nome: String,
    pub criado: String,
    pub atualizado: String,
    pub dados: String,
    pub miniatura: String,
    pub texto: String,
}

impl Db {
    fn garantir_sinc(&self) -> rusqlite::Result<()> {
        self.garantir_lixeira()?;
        self.conn.execute_batch(
            "CREATE TABLE IF NOT EXISTS sinc (
                id INTEGER PRIMARY KEY, uid TEXT NOT NULL UNIQUE,
                etag TEXT NOT NULL DEFAULT '', assinatura TEXT NOT NULL DEFAULT ''
            );",
        )
    }

    /// Quadros da lista e da lixeira, e (à parte) os já sincronizados que foram apagados de vez.
    pub fn itens_sinc(&self) -> rusqlite::Result<(Vec<ItemSinc>, Vec<(i64, String, String)>)> {
        self.garantir_sinc()?;
        let mut itens = Vec::new();
        for (tabela, estado) in [("quadros", "q"), ("lixeira", "l")] {
            let mut st = self.conn.prepare(&format!(
                "SELECT t.id, t.nome, s.uid, s.etag, s.assinatura FROM {tabela} t LEFT JOIN sinc s ON s.id = t.id"
            ))?;
            let linhas = st.query_map([], |r| {
                let uid: Option<String> = r.get(2)?;
                Ok(ItemSinc {
                    id: r.get(0)?,
                    nome: r.get(1)?,
                    estado,
                    sinc: match uid {
                        Some(u) => Some((u, r.get(3)?, r.get(4)?)),
                        None => None,
                    },
                })
            })?;
            for l in linhas {
                itens.push(l?);
            }
        }
        let mut st = self.conn.prepare(
            "SELECT id, uid, etag FROM sinc WHERE id NOT IN (SELECT id FROM quadros) AND id NOT IN (SELECT id FROM lixeira)",
        )?;
        let apagados = st.query_map([], |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?)))?.collect::<rusqlite::Result<Vec<_>>>()?;
        Ok((itens, apagados))
    }

    pub fn quadro_envio(&self, id: i64) -> rusqlite::Result<Option<QuadroEnvio>> {
        self.garantir_sinc()?;
        for tabela in ["quadros", "lixeira"] {
            let q = self
                .conn
                .query_row(
                    &format!("SELECT nome, criado, atualizado, dados, miniatura, texto FROM {tabela} WHERE id = ?1"),
                    [id],
                    |r| {
                        Ok(QuadroEnvio {
                            nome: r.get(0)?,
                            criado: r.get(1)?,
                            atualizado: r.get(2)?,
                            dados: r.get(3)?,
                            miniatura: r.get(4)?,
                            texto: r.get(5)?,
                        })
                    },
                )
                .optional()?;
            if q.is_some() {
                return Ok(q);
            }
        }
        Ok(None)
    }

    /// "q", "l" ou None (não existe mais).
    pub fn onde_esta(&self, id: i64) -> rusqlite::Result<Option<&'static str>> {
        self.garantir_sinc()?;
        if self.conn.query_row("SELECT 1 FROM quadros WHERE id = ?1", [id], |_| Ok(())).optional()?.is_some() {
            return Ok(Some("q"));
        }
        if self.conn.query_row("SELECT 1 FROM lixeira WHERE id = ?1", [id], |_| Ok(())).optional()?.is_some() {
            return Ok(Some("l"));
        }
        Ok(None)
    }

    /// Assinatura do estado atual (muda quando o quadro é editado, renomeado, excluído ou restaurado).
    pub fn assinatura_sinc(&self, id: i64) -> rusqlite::Result<String> {
        Ok(match self.onde_esta(id)? {
            None => String::new(),
            Some(e) => {
                let tabela = if e == "q" { "quadros" } else { "lixeira" };
                let (nome, atualizado): (String, String) =
                    self.conn.query_row(&format!("SELECT nome, atualizado FROM {tabela} WHERE id = ?1"), [id], |r| Ok((r.get(0)?, r.get(1)?)))?;
                format!("{e}|{nome}|{atualizado}")
            }
        })
    }

    pub fn gravar_sinc(&self, id: i64, uid: &str, etag: &str) -> rusqlite::Result<()> {
        self.garantir_sinc()?;
        let assinatura = self.assinatura_sinc(id)?;
        self.conn.execute(
            "INSERT OR REPLACE INTO sinc (id, uid, etag, assinatura) VALUES (?1, ?2, ?3, ?4)",
            params![id, uid, etag, assinatura],
        )?;
        Ok(())
    }

    pub fn esquecer_sinc(&self, id: i64) -> rusqlite::Result<()> {
        self.garantir_sinc()?;
        self.conn.execute("DELETE FROM sinc WHERE id = ?1", [id])?;
        Ok(())
    }

    pub fn tem_sinc(&self) -> rusqlite::Result<bool> {
        self.garantir_sinc()?;
        Ok(self.conn.query_row("SELECT COUNT(*) FROM sinc", [], |r| r.get::<_, i64>(0))? > 0)
    }

    /// Grava a versão que veio da nuvem: atualiza o quadro (tirando da lixeira se preciso)
    /// ou cria um novo. Devolve o id local.
    pub fn aplicar_da_nuvem(&self, id: Option<i64>, q: &QuadroEnvio) -> Result<i64, String> {
        self.garantir_sinc().map_err(|e| e.to_string())?;
        if let Some(id) = id {
            if self.onde_esta(id).map_err(|e| e.to_string())? == Some("l") {
                self.restaurar_da_lixeira(id)?;
            }
            if self.onde_esta(id).map_err(|e| e.to_string())? == Some("q") {
                self.conn
                    .execute(
                        "UPDATE quadros SET nome = ?2, dados = ?3, miniatura = ?4, texto = ?5, atualizado = ?6 WHERE id = ?1",
                        params![id, q.nome, q.dados, q.miniatura, q.texto, q.atualizado],
                    )
                    .map_err(|e| e.to_string())?;
                return Ok(id);
            }
        }
        self.conn
            .execute(
                "INSERT INTO quadros (nome, criado, atualizado, dados, miniatura, texto) VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
                params![q.nome, q.criado, q.atualizado, q.dados, q.miniatura, q.texto],
            )
            .map_err(|e| e.to_string())?;
        Ok(self.conn.last_insert_rowid())
    }
}

#[cfg(test)]
mod testes {
    use super::*;

    fn pasta_teste(nome: &str) -> PathBuf {
        let p = std::env::temp_dir().join(format!("nissin-teste-{nome}-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&p);
        p
    }

    #[test]
    fn criar_salvar_duplicar_excluir() {
        let pasta = pasta_teste("crud");
        let db = Db::abrir(&pasta).unwrap();
        let id = db.criar_quadro("Física").unwrap();
        db.salvar_quadro(id, "{\"els\":[]}", "mini", "texto", true).unwrap();
        std::fs::create_dir_all(db.pasta_quadro(id)).unwrap();
        std::fs::write(db.pasta_quadro(id).join("a.png"), b"x").unwrap();
        let copia = db.duplicar_quadro(id, "Física (cópia)").unwrap();
        assert!(db.pasta_quadro(copia).join("a.png").exists());
        assert_eq!(db.abrir_quadro(copia).unwrap().unwrap().dados, "{\"els\":[]}");
        db.excluir_quadro(id).unwrap();
        assert!(db.abrir_quadro(id).unwrap().is_none());
        assert!(!db.pasta_quadro(id).exists());
        assert_eq!(db.listar_quadros().unwrap().len(), 1);
        let _ = std::fs::remove_dir_all(&pasta);
    }
}

// ---------- pacote .nissin (exportar/importar quadros e backup diário) ----------

/// Quadro com tudo (conteúdo, miniatura e texto da busca).
pub struct QuadroCompleto {
    pub id: i64,
    pub nome: String,
    pub criado: String,
    pub atualizado: String,
    pub dados: String,
    pub miniatura: String,
    pub texto: String,
}

impl Db {
    pub fn quadros_completos(&self) -> rusqlite::Result<Vec<QuadroCompleto>> {
        let mut st = self.conn.prepare("SELECT id, nome, criado, atualizado, dados, miniatura, texto FROM quadros ORDER BY id")?;
        let linhas = st.query_map([], |r| {
            Ok(QuadroCompleto {
                id: r.get(0)?,
                nome: r.get(1)?,
                criado: r.get(2)?,
                atualizado: r.get(3)?,
                dados: r.get(4)?,
                miniatura: r.get(5)?,
                texto: r.get(6)?,
            })
        })?;
        linhas.collect()
    }

    /// (id, atualizado) do quadro com esse nome (o editado por último, se houver mais de um).
    pub fn quadro_por_nome(&self, nome: &str) -> rusqlite::Result<Option<(i64, String)>> {
        self.conn
            .query_row(
                "SELECT id, atualizado FROM quadros WHERE nome = ?1 ORDER BY atualizado DESC, id DESC LIMIT 1",
                [nome],
                |r| Ok((r.get(0)?, r.get(1)?)),
            )
            .optional()
    }

    pub fn substituir_quadro(&self, id: i64, q: &QuadroCompleto) -> rusqlite::Result<()> {
        self.conn.execute(
            "UPDATE quadros SET dados = ?2, miniatura = ?3, texto = ?4, atualizado = ?5 WHERE id = ?1",
            params![id, q.dados, q.miniatura, q.texto, q.atualizado],
        )?;
        Ok(())
    }

    pub fn novo_quadro_completo(&self, q: &QuadroCompleto) -> rusqlite::Result<i64> {
        self.conn.execute(
            "INSERT INTO quadros (nome, criado, atualizado, dados, miniatura, texto) VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
            params![q.nome, q.criado, q.atualizado, q.dados, q.miniatura, q.texto],
        )?;
        Ok(self.conn.last_insert_rowid())
    }
}

// ---------- lixeira (30 dias) e configurações do backup completo ----------

/// Quadro na lixeira (a pasta com os arquivos continua até ser apagado de vez).
#[derive(Serialize)]
pub struct QuadroExcluido {
    pub id: i64,
    pub nome: String,
    pub excluido: String,
    pub miniatura: String,
}

impl Db {
    fn garantir_lixeira(&self) -> rusqlite::Result<()> {
        self.conn.execute_batch(
            "CREATE TABLE IF NOT EXISTS lixeira (
                id INTEGER PRIMARY KEY, nome TEXT NOT NULL, criado TEXT NOT NULL, atualizado TEXT NOT NULL,
                dados TEXT NOT NULL DEFAULT '', miniatura TEXT NOT NULL DEFAULT '', texto TEXT NOT NULL DEFAULT '',
                excluido TEXT NOT NULL
            );",
        )
    }

    /// "Excluir": o quadro vai para a lixeira com o mesmo id (a pasta de arquivos fica onde está).
    pub fn mover_para_lixeira(&self, id: i64) -> Result<(), String> {
        self.garantir_lixeira().map_err(|e| e.to_string())?;
        let agora = Local::now().naive_local().format("%Y-%m-%d %H:%M:%S").to_string();
        self.conn
            .execute(
                "INSERT OR REPLACE INTO lixeira (id, nome, criado, atualizado, dados, miniatura, texto, excluido)
                 SELECT id, nome, criado, atualizado, dados, miniatura, texto, ?2 FROM quadros WHERE id = ?1",
                params![id, agora],
            )
            .map_err(|e| e.to_string())?;
        self.conn.execute("DELETE FROM quadros WHERE id = ?1", [id]).map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn listar_lixeira(&self) -> rusqlite::Result<Vec<QuadroExcluido>> {
        self.garantir_lixeira()?;
        let mut st = self.conn.prepare("SELECT id, nome, excluido, miniatura FROM lixeira ORDER BY excluido DESC")?;
        let linhas = st.query_map([], |r| Ok(QuadroExcluido { id: r.get(0)?, nome: r.get(1)?, excluido: r.get(2)?, miniatura: r.get(3)? }))?;
        linhas.collect()
    }

    pub fn restaurar_da_lixeira(&self, id: i64) -> Result<(), String> {
        self.garantir_lixeira().map_err(|e| e.to_string())?;
        self.conn
            .execute(
                "INSERT INTO quadros (id, nome, criado, atualizado, dados, miniatura, texto)
                 SELECT id, nome, criado, atualizado, dados, miniatura, texto FROM lixeira WHERE id = ?1",
                [id],
            )
            .map_err(|e| e.to_string())?;
        self.conn.execute("DELETE FROM lixeira WHERE id = ?1", [id]).map_err(|e| e.to_string())?;
        Ok(())
    }

    /// Apaga de vez (o quadro e a pasta). Se a pasta estiver presa, fica para a próxima abertura.
    pub fn apagar_da_lixeira(&self, id: i64) -> Result<(), String> {
        self.garantir_lixeira().map_err(|e| e.to_string())?;
        self.conn.execute("DELETE FROM lixeira WHERE id = ?1", [id]).map_err(|e| e.to_string())?;
        if !apagar_pasta(&self.pasta_quadro(id)) {
            let antes: String = self
                .conn
                .query_row("SELECT valor FROM estado WHERE chave = 'quadros_apagar'", [], |r| r.get(0))
                .optional()
                .map_err(|e| e.to_string())?
                .unwrap_or_default();
            let txt = if antes.trim().is_empty() { id.to_string() } else { format!("{antes},{id}") };
            self.conn
                .execute("INSERT OR REPLACE INTO estado (chave, valor) VALUES ('quadros_apagar', ?1)", [txt])
                .map_err(|e| e.to_string())?;
        }
        Ok(())
    }

    /// Apaga de vez o que está na lixeira há mais de `dias` dias.
    pub fn esvaziar_lixeira_antiga(&self, dias: i64) -> Result<usize, String> {
        self.garantir_lixeira().map_err(|e| e.to_string())?;
        let limite = (Local::now().naive_local() - chrono::Duration::days(dias)).format("%Y-%m-%d %H:%M:%S").to_string();
        let ids: Vec<i64> = {
            let mut st = self.conn.prepare("SELECT id FROM lixeira WHERE excluido < ?1").map_err(|e| e.to_string())?;
            let v = st.query_map([limite], |r| r.get(0)).map_err(|e| e.to_string())?.filter_map(|x| x.ok()).collect();
            v
        };
        for id in &ids {
            self.apagar_da_lixeira(*id)?;
        }
        Ok(ids.len())
    }

    pub fn cfg_ler(&self, chave: &str) -> Option<String> {
        self.conn.query_row("SELECT valor FROM estado WHERE chave = ?1", [chave], |r| r.get(0)).optional().ok().flatten()
    }

    pub fn cfg_gravar(&self, chave: &str, valor: Option<&str>) -> rusqlite::Result<()> {
        match valor {
            Some(v) => self.conn.execute("INSERT OR REPLACE INTO estado (chave, valor) VALUES (?1, ?2)", params![chave, v])?,
            None => self.conn.execute("DELETE FROM estado WHERE chave = ?1", [chave])?,
        };
        Ok(())
    }
}
