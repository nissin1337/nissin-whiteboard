//! Nissin Whiteboard: quadro branco em páginas A4 para caneta, com PDFs.
//! Roda no Windows (WebView2) e no Android (WebView do sistema).

mod controle;
mod db;
mod quadros;

use tauri::Manager;

/// Pasta dos dados: `%APPDATA%\NissinWhiteboard` no PC; a pasta privada do app no Android.
fn pasta_dados(app: &tauri::App) -> Result<std::path::PathBuf, String> {
    // NISSIN_DADOS: outra pasta (usada nos testes automatizados).
    #[cfg(desktop)]
    if let Some(p) = std::env::var_os("NISSIN_DADOS") {
        return Ok(p.into());
    }
    #[cfg(desktop)]
    let pasta = app.path().data_dir().map(|p| p.join("NissinWhiteboard"));
    #[cfg(mobile)]
    let pasta = app.path().app_data_dir();
    pasta.map_err(|e| e.to_string())
}

#[cfg(desktop)]
fn mostrar_erro(texto: &str) {
    let _ = rfd::MessageDialog::new()
        .set_level(rfd::MessageLevel::Error)
        .set_title("Nissin Whiteboard")
        .set_description(texto)
        .show();
}

#[cfg(mobile)]
fn mostrar_erro(texto: &str) {
    eprintln!("{texto}");
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let app = tauri::Builder::default()
        .setup(|app| {
            let db = pasta_dados(app).and_then(|p| db::Db::abrir(&p)).map_err(|e| {
                mostrar_erro(&format!("Não foi possível abrir os dados:\n{e}"));
                e
            })?;
            app.manage(quadros::Estado::new(db));
            Ok(())
        })
        // Arquivos dos quadros: http://quadro.localhost/<id>/<arquivo>
        .register_uri_scheme_protocol("quadro", quadros::protocolo)
        // A janela nasce escondida e aparece quando a interface termina de carregar.
        .on_page_load(|webview, payload| {
            if matches!(payload.event(), tauri::webview::PageLoadEvent::Finished) {
                let _ = webview.window().show();
            }
        })
        .invoke_handler(tauri::generate_handler![
            quadros::plataforma,
            quadros::listar_quadros,
            quadros::criar_quadro,
            quadros::abrir_quadro,
            quadros::salvar_quadro,
            quadros::renomear_quadro,
            quadros::duplicar_quadro,
            quadros::excluir_quadro,
            quadros::importar_arquivos,
            quadros::escolher_arquivos,
            quadros::salvar_imagem,
            quadros::achar_pdf,
            quadros::ler_pdf,
            quadros::guardar_pdf,
            quadros::ler_pdf_quadro,
            quadros::exportar_png,
            controle::controle_listar,
            controle::controle_importar,
        ])
        .build(tauri::generate_context!());

    match app {
        Ok(app) => app.run(|_, _| {}),
        Err(e) => mostrar_erro(&format!(
            "Não foi possível abrir a janela:\n{e}\n\nNo Windows, o app precisa do Microsoft Edge WebView2 (já vem no Windows 10/11 atualizado)."
        )),
    }
}
