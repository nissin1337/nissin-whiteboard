//! Comandos do quadro branco, importação de PDF/imagens e o protocolo
//! `quadro://` que serve os arquivos de cada quadro para a interface.

use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU32, Ordering};
use std::sync::{Mutex, MutexGuard};

use base64::Engine;
use serde::Serialize;
use tauri::http::{Request, Response};
use tauri::{Manager, Runtime, State, UriSchemeContext};

use crate::db::{Db, Quadro, ResumoQuadro};

pub struct Estado {
    pub db: Mutex<Db>,
}

impl Estado {
    pub fn new(db: Db) -> Self {
        Self { db: Mutex::new(db) }
    }

    pub(crate) fn db(&self) -> MutexGuard<'_, Db> {
        // Um erro em outro comando não pode travar o app: recupera o banco mesmo assim.
        self.db.lock().unwrap_or_else(|e| e.into_inner())
    }
}

/// "android", "windows"... A interface usa para escolher como importar e exportar.
#[tauri::command]
pub fn plataforma() -> &'static str {
    std::env::consts::OS
}

type R<T> = Result<T, String>;

/// Extensões de imagem aceitas.
const IMAGENS: [&str; 6] = ["png", "jpg", "jpeg", "gif", "webp", "bmp"];

fn texto_erro(e: rusqlite::Error) -> String {
    format!("Erro no banco: {e}")
}

fn nome_limpo(nome: &str) -> R<String> {
    let nome = nome.trim();
    if nome.is_empty() {
        return Err("Dê um nome ao quadro.".into());
    }
    Ok(nome.chars().take(120).collect())
}

/// Nome de arquivo único dentro da pasta do quadro.
fn nome_unico(prefixo: &str, ext: &str) -> String {
    static CONTADOR: AtomicU32 = AtomicU32::new(0);
    let n = CONTADOR.fetch_add(1, Ordering::Relaxed);
    format!("{prefixo}-{}-{n}.{ext}", chrono::Local::now().format("%Y%m%d%H%M%S%3f"))
}

// ---------- lista e conteúdo ----------

#[tauri::command]
pub fn listar_quadros(estado: State<'_, Estado>) -> R<Vec<ResumoQuadro>> {
    estado.db().listar_quadros().map_err(texto_erro)
}

#[tauri::command]
pub fn criar_quadro(estado: State<'_, Estado>, nome: String) -> R<i64> {
    estado.db().criar_quadro(&nome_limpo(&nome)?).map_err(texto_erro)
}

#[tauri::command]
pub fn abrir_quadro(estado: State<'_, Estado>, id: i64) -> R<Quadro> {
    estado.db().abrir_quadro(id).map_err(texto_erro)?.ok_or_else(|| "Quadro não encontrado.".into())
}

#[tauri::command]
pub fn salvar_quadro(
    estado: State<'_, Estado>,
    id: i64,
    dados: String,
    miniatura: String,
    texto: String,
    editado: bool,
) -> R<()> {
    estado.db().salvar_quadro(id, &dados, &miniatura, &texto, editado).map_err(texto_erro)
}

#[tauri::command]
pub fn renomear_quadro(estado: State<'_, Estado>, id: i64, nome: String) -> R<()> {
    estado.db().renomear_quadro(id, &nome_limpo(&nome)?).map_err(texto_erro)
}

#[tauri::command]
pub fn duplicar_quadro(estado: State<'_, Estado>, id: i64, nome: String) -> R<i64> {
    estado.db().duplicar_quadro(id, &nome_limpo(&nome)?)
}

#[tauri::command]
pub fn excluir_quadro(estado: State<'_, Estado>, id: i64) -> R<()> {
    estado.db().excluir_quadro(id)
}

// ---------- importação de arquivos ----------

/// Página de PDF já convertida em PNG (tamanho em pontos, como no PDF).
#[derive(Serialize)]
pub struct Pagina {
    arq: String,
    w: f64,
    h: f64,
}

#[derive(Serialize)]
#[serde(tag = "tipo", rename_all = "lowercase")]
pub enum Importado {
    Imagem { arq: String, nome: String },
    // caminho: o arquivo original, para a interface procurar o gabarito dentro dele.
    Pdf { nome: String, paginas: Vec<Pagina>, caminho: String },
}

#[derive(Serialize)]
pub struct Resultado {
    itens: Vec<Importado>,
    erros: Vec<String>,
}

/// Copia imagens e converte PDFs para a pasta do quadro. Roda fora da thread
/// da interface, porque um PDF grande demora alguns segundos.
async fn importar(pasta: PathBuf, caminhos: Vec<PathBuf>) -> R<Resultado> {
    tauri::async_runtime::spawn_blocking(move || {
        std::fs::create_dir_all(&pasta).map_err(|e| format!("Erro ao criar a pasta do quadro: {e}"))?;
        let mut itens = Vec::new();
        let mut erros = Vec::new();
        for caminho in caminhos {
            let nome = caminho.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_default();
            let ext = caminho.extension().map(|e| e.to_string_lossy().to_lowercase()).unwrap_or_default();
            let res = if ext == "pdf" {
                pdf::converter(&caminho, &pasta)
                    .map(|paginas| Importado::Pdf { nome: nome.clone(), paginas, caminho: caminho.to_string_lossy().into_owned() })
            } else if IMAGENS.contains(&ext.as_str()) {
                let arq = nome_unico("img", &ext);
                std::fs::copy(&caminho, pasta.join(&arq))
                    .map(|_| Importado::Imagem { arq, nome: nome.clone() })
                    .map_err(|e| e.to_string())
            } else {
                Err("tipo de arquivo não suportado (use PDF ou imagem)".into())
            };
            match res {
                Ok(item) => itens.push(item),
                Err(e) => erros.push(format!("{nome}: {e}")),
            }
        }
        Ok(Resultado { itens, erros })
    })
    .await
    .map_err(|e| e.to_string())?
}

/// Arquivos arrastados para a janela.
#[tauri::command]
pub async fn importar_arquivos(estado: State<'_, Estado>, quadro: i64, caminhos: Vec<String>) -> R<Resultado> {
    let pasta = estado.db().pasta_quadro(quadro);
    importar(pasta, caminhos.into_iter().map(PathBuf::from).collect()).await
}

/// Botão "Inserir PDF ou imagem" (no PC; no Android a interface usa o seletor do sistema).
#[cfg(desktop)]
#[tauri::command]
pub async fn escolher_arquivos(estado: State<'_, Estado>, quadro: i64) -> R<Option<Resultado>> {
    let Some(arquivos) = rfd::AsyncFileDialog::new()
        .set_title("Inserir no quadro")
        .add_filter("PDF ou imagem", &["pdf", "png", "jpg", "jpeg", "gif", "webp", "bmp"])
        .pick_files()
        .await
    else {
        return Ok(None);
    };
    let pasta = estado.db().pasta_quadro(quadro);
    importar(pasta, arquivos.iter().map(|a| a.path().to_path_buf()).collect()).await.map(Some)
}

/// Imagem colada (Ctrl+V) ou recorte gerado pela interface, em base64.
#[tauri::command]
pub fn salvar_imagem(estado: State<'_, Estado>, quadro: i64, base64: String, ext: String) -> R<String> {
    let ext = ext.to_lowercase();
    if !IMAGENS.contains(&ext.as_str()) {
        return Err("Formato de imagem não suportado.".into());
    }
    let bytes = base64::engine::general_purpose::STANDARD.decode(base64.trim()).map_err(|e| e.to_string())?;
    let pasta = estado.db().pasta_quadro(quadro);
    std::fs::create_dir_all(&pasta).map_err(|e| e.to_string())?;
    let arq = nome_unico("img", &ext);
    std::fs::write(pasta.join(&arq), bytes).map_err(|e| format!("Erro ao gravar a imagem: {e}"))?;
    Ok(arq)
}

#[cfg(mobile)]
#[tauri::command]
pub async fn escolher_arquivos(_quadro: i64) -> R<Option<Resultado>> {
    Err("Use o seletor de arquivos do sistema.".into())
}

// ---------- Gabarito: o texto do PDF é lido na interface (pdf.js) ----------

/// Bytes de um PDF escolhido/arrastado (para achar o gabarito dentro dele).
#[tauri::command]
pub async fn ler_pdf(caminho: String) -> R<tauri::ipc::Response> {
    let p = PathBuf::from(&caminho);
    if !p.extension().map(|e| e.eq_ignore_ascii_case("pdf")).unwrap_or(false) {
        return Err("Não é um PDF.".into());
    }
    let bytes = tauri::async_runtime::spawn_blocking(move || std::fs::read(&p))
        .await
        .map_err(|e| e.to_string())?
        .map_err(|e| format!("Erro ao ler o PDF: {e}"))?;
    Ok(tauri::ipc::Response::new(bytes))
}

/// Guarda na pasta do quadro o PDF do gabarito resolvido (para mostrar a resolução de cada questão).
#[tauri::command]
pub fn guardar_pdf(estado: State<'_, Estado>, quadro: i64, base64: String) -> R<String> {
    let bytes = base64::engine::general_purpose::STANDARD.decode(base64.trim()).map_err(|e| e.to_string())?;
    let pasta = estado.db().pasta_quadro(quadro);
    std::fs::create_dir_all(&pasta).map_err(|e| e.to_string())?;
    let arq = nome_unico("gabarito", "pdf");
    std::fs::write(pasta.join(&arq), bytes).map_err(|e| format!("Erro ao gravar o PDF: {e}"))?;
    Ok(arq)
}

/// Bytes de um PDF guardado na pasta do quadro.
#[tauri::command]
pub async fn ler_pdf_quadro(estado: State<'_, Estado>, quadro: i64, arq: String) -> R<tauri::ipc::Response> {
    let valido = arq.to_ascii_lowercase().ends_with(".pdf")
        && arq.chars().all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_' || c == '.')
        && !arq.contains("..");
    if !valido {
        return Err("Arquivo inválido.".into());
    }
    let caminho = estado.db().pasta_quadro(quadro).join(&arq);
    let bytes = tauri::async_runtime::spawn_blocking(move || std::fs::read(&caminho))
        .await
        .map_err(|e| e.to_string())?
        .map_err(|e| format!("Erro ao ler o PDF do gabarito: {e}"))?;
    Ok(tauri::ipc::Response::new(bytes))
}

/// Procura no computador um PDF que já está no quadro (importado antes de o app achar gabaritos),
/// para ler o gabarito dele sem precisar adicioná-lo de novo. Primeiro nas pastas de onde vieram
/// outros PDFs, depois nas pastas do usuário e nos outros discos (D:, E:...).
#[tauri::command]
pub async fn achar_pdf(nome: String, pastas: Vec<String>) -> R<Option<String>> {
    if !nome.to_ascii_lowercase().ends_with(".pdf") || nome.contains(['/', '\\']) || nome.contains("..") {
        return Err("Nome inválido.".into());
    }
    tauri::async_runtime::spawn_blocking(move || {
        let alvo = nome.to_lowercase();
        let mut raizes: Vec<PathBuf> = pastas.iter().map(PathBuf::from).collect();
        if let Some(casa) = std::env::var_os("USERPROFILE").map(PathBuf::from) {
            for p in ["Downloads", "Desktop", "Documents", "OneDrive", "Área de Trabalho"] {
                raizes.push(casa.join(p));
            }
        }
        for letra in b'D'..=b'Z' {
            raizes.push(PathBuf::from(format!("{}:\\", letra as char)));
        }
        let mut vistos = 0usize;
        for raiz in raizes {
            if let Some(achado) = procurar_em(&raiz, &alvo, 0, &mut vistos) {
                return Some(achado.to_string_lossy().into_owned());
            }
        }
        None
    })
    .await
    .map_err(|e| e.to_string())
}

fn procurar_em(pasta: &Path, alvo: &str, nivel: u32, vistos: &mut usize) -> Option<PathBuf> {
    const PULAR: [&str; 8] = ["$recycle.bin", "system volume information", "windows", "program files", "program files (x86)", "programdata", "node_modules", "appdata"];
    if nivel > 9 || *vistos > 300_000 {
        return None;
    }
    let lista = std::fs::read_dir(pasta).ok()?;
    let mut subpastas = Vec::new();
    for ent in lista.flatten() {
        *vistos += 1;
        let nome = ent.file_name().to_string_lossy().to_lowercase();
        let Ok(tipo) = ent.file_type() else { continue };
        if tipo.is_file() && nome == alvo {
            return Some(ent.path());
        }
        if tipo.is_dir() && !nome.starts_with('.') && !PULAR.contains(&nome.as_str()) {
            subpastas.push(ent.path());
        }
    }
    subpastas.into_iter().find_map(|s| procurar_em(&s, alvo, nivel + 1, vistos))
}

/// Salva o quadro como PNG onde o usuário escolher.
#[cfg(desktop)]
#[tauri::command]
pub async fn exportar_png(nome: String, base64: String) -> R<Option<String>> {
    let bytes = base64::engine::general_purpose::STANDARD.decode(base64.trim()).map_err(|e| e.to_string())?;
    let sugestao: String = nome.chars().filter(|c| !r#"\/:*?"<>|"#.contains(*c)).collect();
    let Some(destino) = rfd::AsyncFileDialog::new()
        .set_title("Exportar quadro")
        .set_file_name(format!("{}.png", sugestao.trim()))
        .add_filter("Imagem PNG", &["png"])
        .save_file()
        .await
    else {
        return Ok(None);
    };
    std::fs::write(destino.path(), bytes).map_err(|e| format!("Erro ao salvar: {e}"))?;
    Ok(Some(destino.path().display().to_string()))
}

/// No Android: grava em Imagens/Nissin Whiteboard (aparece na galeria).
#[cfg(mobile)]
#[tauri::command]
pub async fn exportar_png(nome: String, base64: String) -> R<Option<String>> {
    let bytes = base64::engine::general_purpose::STANDARD.decode(base64.trim()).map_err(|e| e.to_string())?;
    let limpo: String = nome.chars().filter(|c| !r#"\/:*?"<>|"#.contains(*c)).collect();
    let pasta = PathBuf::from("/storage/emulated/0/Pictures/Nissin Whiteboard");
    std::fs::create_dir_all(&pasta).map_err(|e| format!("Não foi possível criar a pasta de imagens: {e}"))?;
    let mut destino = pasta.join(format!("{}.png", limpo.trim()));
    let mut n = 2;
    while destino.exists() {
        destino = pasta.join(format!("{} ({n}).png", limpo.trim()));
        n += 1;
    }
    std::fs::write(&destino, bytes).map_err(|e| format!("Erro ao salvar: {e}"))?;
    Ok(Some(format!("Imagens/Nissin Whiteboard/{}", destino.file_name().unwrap_or_default().to_string_lossy())))
}

/// Arquivo gerado na interface (o quadro em PDF), em base64: o usuário escolhe onde salvar.
#[cfg(desktop)]
#[tauri::command]
pub async fn exportar_arquivo(nome: String, base64: String, ext: String) -> R<Option<String>> {
    let filtro = match ext.as_str() {
        "pdf" => "PDF",
        "png" => "Imagem PNG",
        _ => return Err("Formato não suportado.".into()),
    };
    let bytes = base64::engine::general_purpose::STANDARD.decode(base64.trim()).map_err(|e| e.to_string())?;
    let sugestao: String = nome.chars().filter(|c| !r#"\/:*?"<>|"#.contains(*c)).collect();
    let Some(destino) = rfd::AsyncFileDialog::new()
        .set_title("Exportar quadro")
        .set_file_name(format!("{}.{ext}", sugestao.trim()))
        .add_filter(filtro, &[ext.as_str()])
        .save_file()
        .await
    else {
        return Ok(None);
    };
    std::fs::write(destino.path(), bytes).map_err(|e| format!("Erro ao salvar: {e}"))?;
    Ok(Some(destino.path().display().to_string()))
}

/// No Android: grava em Download/Nissin Whiteboard.
#[cfg(mobile)]
#[tauri::command]
pub async fn exportar_arquivo(nome: String, base64: String, ext: String) -> R<Option<String>> {
    if !["pdf", "png"].contains(&ext.as_str()) {
        return Err("Formato não suportado.".into());
    }
    let bytes = base64::engine::general_purpose::STANDARD.decode(base64.trim()).map_err(|e| e.to_string())?;
    let limpo: String = nome.chars().filter(|c| !r#"\/:*?"<>|"#.contains(*c)).collect();
    let pasta = PathBuf::from("/storage/emulated/0/Download/Nissin Whiteboard");
    std::fs::create_dir_all(&pasta).map_err(|e| format!("Não foi possível criar a pasta: {e}"))?;
    let mut destino = pasta.join(format!("{}.{ext}", limpo.trim()));
    let mut n = 2;
    while destino.exists() {
        destino = pasta.join(format!("{} ({n}).{ext}", limpo.trim()));
        n += 1;
    }
    std::fs::write(&destino, bytes).map_err(|e| format!("Erro ao salvar: {e}"))?;
    Ok(Some(format!("Download/Nissin Whiteboard/{}", destino.file_name().unwrap_or_default().to_string_lossy())))
}

/// Modo apresentação: a janela em tela cheia (no celular o app já ocupa a tela).
#[tauri::command]
pub fn tela_cheia(janela: tauri::WebviewWindow, ativo: bool) -> R<()> {
    #[cfg(desktop)]
    janela.set_fullscreen(ativo).map_err(|e| e.to_string())?;
    #[cfg(mobile)]
    let _ = (janela, ativo);
    Ok(())
}

// ---------- protocolo quadro:// ----------

fn tipo_conteudo(arq: &str) -> &'static str {
    match arq.rsplit('.').next().map(|e| e.to_ascii_lowercase()).as_deref() {
        Some("png") => "image/png",
        Some("jpg" | "jpeg") => "image/jpeg",
        Some("gif") => "image/gif",
        Some("webp") => "image/webp",
        Some("bmp") => "image/bmp",
        _ => "application/octet-stream",
    }
}

/// `<id>/<arquivo>` → caminho dentro da pasta dos quadros. Recusa qualquer outra coisa
/// (`..`, barras extras, caracteres estranhos).
fn caminho_pedido(pasta_quadros: &Path, caminho_url: &str) -> Option<PathBuf> {
    let mut partes = caminho_url.trim_start_matches('/').split('/');
    let (id, arq) = (partes.next()?, partes.next()?);
    if partes.next().is_some() || id.is_empty() || !id.bytes().all(|b| b.is_ascii_digit()) {
        return None;
    }
    let arq_ok = !arq.is_empty()
        && !arq.starts_with('.')
        && arq.bytes().all(|b| b.is_ascii_alphanumeric() || b"._-".contains(&b));
    arq_ok.then(|| pasta_quadros.join(id).join(arq))
}

/// Responde `http://quadro.localhost/<id>/<arquivo>` com o arquivo do quadro.
pub fn protocolo<Rt: Runtime>(ctx: UriSchemeContext<'_, Rt>, req: Request<Vec<u8>>) -> Response<Vec<u8>> {
    let pasta = ctx.app_handle().state::<Estado>().db().pasta_quadros();
    let resposta = |status: u16, tipo: &str, corpo: Vec<u8>| {
        Response::builder()
            .status(status)
            .header("Content-Type", tipo)
            .header("Access-Control-Allow-Origin", "*")
            .header("Cache-Control", "max-age=31536000, immutable")
            .body(corpo)
            .unwrap_or_default()
    };
    match caminho_pedido(&pasta, req.uri().path()).map(|c| (std::fs::read(&c), c)) {
        Some((Ok(bytes), c)) => resposta(200, tipo_conteudo(&c.to_string_lossy()), bytes),
        _ => resposta(404, "text/plain", b"nao encontrado".to_vec()),
    }
}

// ---------- PDF → PNG (Windows.Data.Pdf, o leitor de PDF do próprio Windows) ----------

#[cfg(windows)]
mod pdf {
    use std::path::Path;

    use windows::core::HSTRING;
    use windows::Data::Pdf::{PdfDocument, PdfPageRenderOptions};
    use windows::Storage::StorageFile;
    use windows::Storage::Streams::{DataReader, InMemoryRandomAccessStream};
    use windows::Win32::System::Com::{CoInitializeEx, COINIT_MULTITHREADED};

    use super::{nome_unico, Pagina};

    /// Resolução das páginas: 2 pixels por ponto (≈144 dpi), nítido com zoom.
    const ESCALA: f32 = 2.0;

    pub fn converter(origem: &Path, pasta: &Path) -> Result<Vec<Pagina>, String> {
        let origem = std::path::absolute(origem).map_err(|e| e.to_string())?;
        let pasta = pasta.to_path_buf();
        // As APIs do Windows Runtime precisam de uma thread com COM iniciado.
        std::thread::spawn(move || {
            unsafe {
                let _ = CoInitializeEx(None, COINIT_MULTITHREADED);
            }
            renderizar(&origem, &pasta).map_err(|e| {
                let msg = e.message();
                if msg.is_empty() { format!("não foi possível abrir o PDF ({e})") } else { msg.to_string() }
            })
        })
        .join()
        .map_err(|_| "falha ao converter o PDF".to_string())?
    }

    fn renderizar(origem: &Path, pasta: &Path) -> windows::core::Result<Vec<Pagina>> {
        let arquivo = StorageFile::GetFileFromPathAsync(&HSTRING::from(origem.to_string_lossy().as_ref()))?.join()?;
        let doc = PdfDocument::LoadFromFileAsync(&arquivo)?.join()?;
        let mut paginas = Vec::new();
        for i in 0..doc.PageCount()? {
            let pagina = doc.GetPage(i)?;
            let tam = pagina.Size()?;
            let opcoes = PdfPageRenderOptions::new()?;
            opcoes.SetDestinationWidth((tam.Width * ESCALA).round().max(1.0) as u32)?;
            opcoes.SetDestinationHeight((tam.Height * ESCALA).round().max(1.0) as u32)?;
            // Sem codificador escolhido, o Windows grava PNG.
            let fluxo = InMemoryRandomAccessStream::new()?;
            pagina.RenderWithOptionsToStreamAsync(&fluxo, &opcoes)?.join()?;
            let tamanho = fluxo.Size()? as u32;
            let leitor = DataReader::CreateDataReader(&fluxo.GetInputStreamAt(0)?)?;
            leitor.LoadAsync(tamanho)?.join()?;
            let mut bytes = vec![0u8; tamanho as usize];
            leitor.ReadBytes(&mut bytes)?;
            let arq = nome_unico(&format!("pdf-p{:03}", i + 1), "png");
            std::fs::write(pasta.join(&arq), &bytes).map_err(|e| windows::core::Error::new(windows::core::HRESULT(-1), e.to_string()))?;
            paginas.push(Pagina { arq, w: tam.Width as f64, h: tam.Height as f64 });
        }
        Ok(paginas)
    }
}

#[cfg(not(windows))]
mod pdf {
    use super::Pagina;
    pub fn converter(_: &std::path::Path, _: &std::path::Path) -> Result<Vec<Pagina>, String> {
        // No Android a interface converte o PDF com o pdf.js e manda as páginas prontas.
        Err("PDF não suportado aqui".into())
    }
}

#[cfg(test)]
mod testes {
    use super::*;

    #[test]
    fn protocolo_so_aceita_arquivos_do_quadro() {
        let base = Path::new("C:/dados/Quadros");
        assert_eq!(caminho_pedido(base, "/12/pdf-p001-1.png"), Some(base.join("12").join("pdf-p001-1.png")));
        assert_eq!(caminho_pedido(base, "/12/../x.png"), None);
        assert_eq!(caminho_pedido(base, "/12/a/b.png"), None);
        assert_eq!(caminho_pedido(base, "/x1/a.png"), None);
        assert_eq!(caminho_pedido(base, "/12/..png"), None);
        assert_eq!(caminho_pedido(base, "/12/a%2f.png"), None);
        assert_eq!(caminho_pedido(base, "/12"), None);
    }
}

// ---------- PDFs recebidos pelo "Compartilhar" / "Abrir com" do Android ----------

#[derive(Serialize)]
pub struct PdfRecebido {
    nome: String,
    base64: String,
}

/// A MainActivity copia o PDF recebido para <dados do app>/compartilhados. Devolve e apaga.
#[tauri::command]
pub fn pdfs_recebidos(app: tauri::AppHandle) -> R<Vec<PdfRecebido>> {
    let Ok(base) = app.path().app_data_dir() else { return Ok(Vec::new()) };
    let Ok(ler) = std::fs::read_dir(base.join("compartilhados")) else { return Ok(Vec::new()) };
    let mut v = Vec::new();
    for e in ler.flatten() {
        let nome = e.file_name().to_string_lossy().to_string();
        if nome.starts_with('.') || !nome.to_lowercase().ends_with(".pdf") {
            continue;
        }
        if let Ok(bytes) = std::fs::read(e.path()) {
            let _ = std::fs::remove_file(e.path());
            v.push(PdfRecebido { nome, base64: base64::engine::general_purpose::STANDARD.encode(bytes) });
        }
    }
    Ok(v)
}
