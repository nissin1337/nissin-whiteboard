//! Importação dos quadros do Controle de Estudos (só no PC).
//!
//! O Controle de Estudos guarda os dados em `%APPDATA%\EstudosApp` (versão com
//! cronograma) ou `%APPDATA%\ControleDeEstudos` (versão pública), a não ser que o
//! `config.json` dessa pasta aponte para outra (ex.: Proton Drive). Os quadros
//! são copiados: nada é alterado no Controle de Estudos.

use std::collections::HashSet;
use std::path::{Path, PathBuf};

use rusqlite::{Connection, OpenFlags};
use serde::Serialize;
use tauri::State;

use crate::db::{copiar_pasta, Db, PASTA_QUADROS};
use crate::quadros::Estado;

type R<T> = Result<T, String>;

const CHAVE_IMPORTADOS: &str = "controle_importados";

#[derive(Serialize)]
pub struct QuadroControle {
    /// Identifica o quadro de origem: `<pasta dos dados>|<id>`.
    chave: String,
    nome: String,
    atualizado: String,
    miniatura: String,
    /// Já foi importado antes.
    importado: bool,
}

struct Linha {
    id: i64,
    nome: String,
    criado: String,
    atualizado: String,
    dados: String,
    miniatura: String,
    texto: String,
}

/// Pastas de dados do Controle de Estudos que existem neste PC.
fn pastas_controle() -> Vec<PathBuf> {
    let Some(appdata) = std::env::var_os("APPDATA").map(PathBuf::from) else { return vec![] };
    let mut pastas = Vec::new();
    for nome in ["EstudosApp", "ControleDeEstudos"] {
        let base = appdata.join(nome);
        // config.json: { "pasta_dados": "..." } quando o usuário escolheu outra pasta.
        let escolhida = std::fs::read_to_string(base.join("config.json"))
            .ok()
            .and_then(|t| serde_json::from_str::<serde_json::Value>(&t).ok())
            .and_then(|v| v.get("pasta_dados").and_then(|p| p.as_str()).map(PathBuf::from))
            .filter(|p| p.join("estudos.db").is_file());
        let pasta = escolhida.unwrap_or(base);
        if pasta.join("estudos.db").is_file() && !pastas.contains(&pasta) {
            pastas.push(pasta);
        }
    }
    pastas
}

fn ler_quadros(pasta: &Path) -> R<Vec<Linha>> {
    let conn = Connection::open_with_flags(pasta.join("estudos.db"), OpenFlags::SQLITE_OPEN_READ_ONLY | OpenFlags::SQLITE_OPEN_NO_MUTEX)
        .map_err(|e| e.to_string())?;
    let tem_tabela: bool = conn
        .query_row("SELECT count(*) FROM sqlite_master WHERE type = 'table' AND name = 'quadros'", [], |r| r.get::<_, i64>(0))
        .map(|n| n > 0)
        .map_err(|e| e.to_string())?;
    if !tem_tabela {
        return Ok(vec![]);
    }
    let mut st = conn
        .prepare("SELECT id, nome, criado, atualizado, dados, miniatura, texto FROM quadros ORDER BY atualizado DESC")
        .map_err(|e| e.to_string())?;
    let linhas = st
        .query_map([], |r| {
            Ok(Linha {
                id: r.get(0)?,
                nome: r.get(1)?,
                criado: r.get(2)?,
                atualizado: r.get(3)?,
                dados: r.get(4)?,
                miniatura: r.get(5)?,
                texto: r.get(6)?,
            })
        })
        .map_err(|e| e.to_string())?;
    linhas.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
}

fn chave(pasta: &Path, id: i64) -> String {
    format!("{}|{id}", pasta.display())
}

fn importados(db: &Db) -> HashSet<String> {
    db.get_estado(CHAVE_IMPORTADOS)
        .ok()
        .flatten()
        .and_then(|t| serde_json::from_str::<Vec<String>>(&t).ok())
        .unwrap_or_default()
        .into_iter()
        .collect()
}

/// Quadros do Controle de Estudos que podem ser importados.
#[tauri::command]
pub fn controle_listar(estado: State<'_, Estado>) -> R<Vec<QuadroControle>> {
    let ja = importados(&estado.db());
    let mut lista = Vec::new();
    for pasta in pastas_controle() {
        for l in ler_quadros(&pasta)? {
            let k = chave(&pasta, l.id);
            lista.push(QuadroControle { importado: ja.contains(&k), chave: k, nome: l.nome, atualizado: l.atualizado, miniatura: l.miniatura });
        }
    }
    Ok(lista)
}

/// Copia os quadros escolhidos (conteúdo e arquivos). Devolve quantos foram importados.
#[tauri::command]
pub fn controle_importar(estado: State<'_, Estado>, chaves: Vec<String>) -> R<usize> {
    let pedidos: HashSet<String> = chaves.into_iter().collect();
    let db = estado.db();
    let mut ja = importados(&db);
    let mut n = 0;
    for pasta in pastas_controle() {
        for l in ler_quadros(&pasta)? {
            let k = chave(&pasta, l.id);
            if !pedidos.contains(&k) {
                continue;
            }
            let novo = db
                .inserir_quadro_completo(&l.nome, &l.criado, &l.atualizado, &l.dados, &l.miniatura, &l.texto)
                .map_err(|e| e.to_string())?;
            let origem = pasta.join(PASTA_QUADROS).join(l.id.to_string());
            if origem.is_dir() {
                if let Err(e) = copiar_pasta(&origem, &db.pasta_quadro(novo)) {
                    let _ = db.excluir_quadro(novo);
                    return Err(format!("Erro ao copiar os arquivos de \"{}\": {e}", l.nome));
                }
            }
            ja.insert(k);
            n += 1;
        }
    }
    let mut lista: Vec<String> = ja.into_iter().collect();
    lista.sort();
    db.set_estado(CHAVE_IMPORTADOS, &serde_json::to_string(&lista).unwrap_or_default()).map_err(|e| e.to_string())?;
    Ok(n)
}
