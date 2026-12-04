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

    /// Apaga o quadro e a pasta com os arquivos dele. Se algum arquivo ainda estiver
    /// em uso, a pasta fica anotada e é apagada na próxima vez que o app abrir.
    pub fn excluir_quadro(&self, id: i64) -> Result<(), String> {
        self.conn.execute("DELETE FROM quadros WHERE id = ?1", [id]).map_err(|e| e.to_string())?;
        if !apagar_pasta(&self.pasta_quadro(id)) {
            let mut pendentes = self.quadros_a_apagar();
            pendentes.push(id);
            let txt = pendentes.iter().map(|i| i.to_string()).collect::<Vec<_>>().join(",");
            self.set_estado("quadros_apagar", &txt).map_err(|e| e.to_string())?;
        }
        Ok(())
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
