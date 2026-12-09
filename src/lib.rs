//! Nissin Whiteboard: quadro branco em páginas A4 para caneta, com PDFs.
//! Roda no Windows (WebView2) e no Android (WebView do sistema).

mod controle;
mod db;
mod pacote;
mod sinc;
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

/// Traz a janela de volta (de minimizada ou escondida) para a frente.
#[cfg(desktop)]
fn mostrar_janela(app: &tauri::AppHandle) {
    if let Some(j) = app.get_webview_window("main") {
        let _ = j.show();
        let _ = j.unminimize();
        let _ = j.set_focus();
    }
}

/// Ícone ao lado do relógio: clicar abre a janela; o menu tem "Abrir" e "Sair" (fecha de verdade).
#[cfg(desktop)]
fn criar_icone_bandeja(app: &tauri::App) -> tauri::Result<()> {
    use tauri::menu::{Menu, MenuItem};
    use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
    let abrir = MenuItem::with_id(app, "abrir", "Abrir", true, None::<&str>)?;
    let sair = MenuItem::with_id(app, "sair", "Sair", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&abrir, &sair])?;
    let mut icone = TrayIconBuilder::with_id("principal")
        .tooltip("Nissin Whiteboard")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, ev| match ev.id.as_ref() {
            "abrir" => mostrar_janela(app),
            "sair" => sair_salvando(app),
            _ => {}
        })
        .on_tray_icon_event(|tray, ev| {
            if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = ev {
                mostrar_janela(tray.app_handle());
            }
        });
    if let Some(i) = app.default_window_icon() {
        icone = icone.icon(i.clone());
    }
    icone.build(app)?;
    Ok(())
}

/// "Sair": salva o quadro aberto e fecha o app (se a interface não responder, fecha em 3 s).
#[cfg(desktop)]
fn sair_salvando(app: &tauri::AppHandle) {
    if let Some(j) = app.get_webview_window("main") {
        let _ = j.eval("(async () => { try { if (window.__salvarTudo) await window.__salvarTudo(); } finally { window.__TAURI__.core.invoke('sair'); } })()");
    }
    let app = app.clone();
    std::thread::spawn(move || {
        std::thread::sleep(std::time::Duration::from_secs(3));
        app.exit(0);
    });
}

#[tauri::command]
fn sair(app: tauri::AppHandle) {
    app.exit(0);
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default();
    #[cfg(desktop)]
    let builder = builder.plugin(tauri_plugin_single_instance::init(|app, _args, _pasta| mostrar_janela(app)));
    let app = builder
        .setup(|app| {
            let db = pasta_dados(app).and_then(|p| db::Db::abrir(&p)).map_err(|e| {
                mostrar_erro(&format!("Não foi possível abrir os dados:\n{e}"));
                e
            })?;
            // Backup do conteúdo dos quadros (uma vez por dia) e lixeira com mais de 30 dias.
            pacote::manutencao(&db);
            app.manage(quadros::Estado::new(db));
            #[cfg(desktop)]
            criar_icone_bandeja(app)?;
            Ok(())
        })
        // No PC, o X só minimiza (o app continua aberto). Para fechar de verdade: ícone perto do relógio → Sair.
        .on_window_event(|janela, ev| {
            #[cfg(desktop)]
            if let tauri::WindowEvent::CloseRequested { api, .. } = ev {
                api.prevent_close();
                // Minimiza logo depois (durante o próprio pedido de fechar, o Windows ignora).
                let j = janela.clone();
                let _ = janela.run_on_main_thread(move || {
                    let _ = j.minimize();
                });
            }
            #[cfg(mobile)]
            let _ = (janela, ev);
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
            sair,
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
            quadros::exportar_arquivo,
            quadros::pdfs_recebidos,
            quadros::tela_cheia,
            pacote::exportar_quadros,
            pacote::ler_pacote,
            pacote::aplicar_pacote,
            pacote::listar_backups_quadros,
            pacote::listar_lixeira,
            pacote::restaurar_quadro,
            pacote::apagar_de_vez,
            pacote::backup_completo_config,
            pacote::escolher_pasta_backup,
            pacote::desligar_backup_completo,
            pacote::backup_completo,
            pacote::estudo_dos_quadros,
            sinc::sinc_config,
            sinc::sinc_ligar,
            sinc::sinc_desligar,
            sinc::sincronizar,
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
