
use crate::autostart;
use crate::state::AppState;
use crate::windows_mgr;
use std::sync::atomic::Ordering;
use tauri::{
    image::Image,
    menu::{CheckMenuItemBuilder, Menu, MenuBuilder, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Emitter, Manager, Wry,
};

pub const TRAY_ID: &str = "rafiq-main-tray";

pub fn build_tray_menu(app: &AppHandle, state: &AppState) -> tauri::Result<Menu<Wry>> {
    let flags = state.flags.lock().clone();
    let labels = &flags.tray_labels;

    let open_item = MenuItem::with_id(app, "open_app", &labels.open_app, true, None::<&str>)?;
    let gadget_item = CheckMenuItemBuilder::with_id("toggle_gadget", &labels.top_center_gadget)
        .checked(flags.top_center_gadget_enabled)
        .build(app)?;
    let startup_item = CheckMenuItemBuilder::with_id("toggle_startup", &labels.run_at_startup)
        .checked(flags.launch_at_windows_startup)
        .build(app)?;
    let quit_item = MenuItem::with_id(app, "quit_app", &labels.quit_app, true, None::<&str>)?;

    MenuBuilder::new(app)
        .item(&open_item)
        .separator()
        .item(&gadget_item)
        .item(&startup_item)
        .separator()
        .item(&quit_item)
        .build()
}

pub fn refresh_tray_menu(app: &AppHandle) -> Result<(), String> {
    let app_clone = app.clone();
    app.run_on_main_thread(move || {
        let state = app_clone.state::<AppState>();
        let Some(tray) = app_clone.tray_by_id(TRAY_ID) else {
            state.diagnostics.record_error(
                Some(&app_clone),
                "tray",
                "refresh_tray_menu",
                "Tray icon handle not found",
                None,
            );
            return;
        };
        match build_tray_menu(&app_clone, &state) {
            Ok(menu) => {
                if let Err(err) = tray.set_menu(Some(menu)) {
                    state.diagnostics.record_error(
                        Some(&app_clone),
                        "tray",
                        "set_menu",
                        err.to_string(),
                        None,
                    );
                }
            }
            Err(err) => {
                state.diagnostics.record_error(
                    Some(&app_clone),
                    "tray",
                    "build_tray_menu",
                    err.to_string(),
                    None,
                );
            }
        }
    })
    .map_err(|e| e.to_string())
}

pub fn update_tooltip(app: &AppHandle, text: String) -> Result<(), String> {
    let app_clone = app.clone();
    app.run_on_main_thread(move || {
        let state = app_clone.state::<AppState>();
        if let Some(tray) = app_clone.tray_by_id(TRAY_ID) {
            if let Err(err) = tray.set_tooltip(Some(text.as_str())) {
                state.diagnostics.record_error(
                    Some(&app_clone),
                    "tray",
                    "set_tooltip",
                    err.to_string(),
                    None,
                );
            }
        }
    })
    .map_err(|e| e.to_string())
}

pub fn setup_tray(app: &AppHandle) -> tauri::Result<()> {
    let state = app.state::<AppState>();
    let menu = build_tray_menu(app, &state)?;
    let icon = Image::from_bytes(include_bytes!("../icons/icon.png"))?;

    TrayIconBuilder::with_id(TRAY_ID)
        .icon(icon)
        .tooltip("Rafiq")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| {
            let state = app.state::<AppState>();
            match event.id.as_ref() {
                "open_app" => {
                    if let Err(err) = windows_mgr::show_main_window(app) {
                        state.diagnostics.record_error(
                            Some(app),
                            "tray",
                            "open_app",
                            err,
                            None,
                        );
                    }
                }
                "toggle_gadget" => {
                    let next_val = {
                        let mut flags = state.flags.lock();
                        flags.top_center_gadget_enabled = !flags.top_center_gadget_enabled;
                        let v = flags.top_center_gadget_enabled;
                        if let Err(err) = state.save_flags(&flags) {
                            state.diagnostics.record_rafiq_error(
                                Some(app),
                                "tray",
                                "save_flags",
                                &err,
                            );
                        }
                        v
                    };
                    let app_clone = app.clone();
                    std::thread::spawn(move || {
                        let res = if next_val {
                            windows_mgr::ensure_gadget_window(&app_clone)
                        } else {
                            windows_mgr::hide_gadget_window(&app_clone)
                        };
                        if let Err(err) = res {
                            let st = app_clone.state::<AppState>();
                            st.diagnostics.record_error(
                                Some(&app_clone),
                                "tray",
                                "toggle_gadget",
                                err,
                                None,
                            );
                        }
                    });
                    if let Err(err) = refresh_tray_menu(app) {
                        state.diagnostics.record_error(
                            Some(app),
                            "tray",
                            "refresh_tray_menu",
                            err,
                            None,
                        );
                    }
                    if let Err(err) = app.emit(
                        "rafiq:desktop-flag-changed",
                        serde_json::json!({ "topCenterGadgetEnabled": next_val }),
                    ) {
                        state.diagnostics.record_error(
                            Some(app),
                            "tray",
                            "emit_gadget_flag",
                            err.to_string(),
                            None,
                        );
                    }
                }
                "toggle_startup" => {
                    let next_val = {
                        let mut flags = state.flags.lock();
                        flags.launch_at_windows_startup = !flags.launch_at_windows_startup;
                        let v = flags.launch_at_windows_startup;
                        if let Err(err) = state.save_flags(&flags) {
                            state.diagnostics.record_rafiq_error(
                                Some(app),
                                "tray",
                                "save_flags",
                                &err,
                            );
                        }
                        v
                    };
                    if let Err(err) = autostart::set_windows_startup(next_val, state.is_portable) {
                        state.diagnostics.record_rafiq_error(
                            Some(app),
                            "autostart",
                            "tray_toggle_startup",
                            &err,
                        );
                    }
                    if let Err(err) = refresh_tray_menu(app) {
                        state.diagnostics.record_error(
                            Some(app),
                            "tray",
                            "refresh_tray_menu",
                            err,
                            None,
                        );
                    }
                    if let Err(err) = app.emit(
                        "rafiq:desktop-flag-changed",
                        serde_json::json!({ "launchAtWindowsStartup": next_val }),
                    ) {
                        state.diagnostics.record_error(
                            Some(app),
                            "tray",
                            "emit_startup_flag",
                            err.to_string(),
                            None,
                        );
                    }
                }
                "quit_app" => {
                    state.is_quitting.store(true, Ordering::SeqCst);
                    windows_mgr::clear_lock_execution_state();
                    let app_clone = app.clone();
                    std::thread::spawn(move || {
                        let st = app_clone.state::<AppState>();
                        let _ = crate::audio_mixer::restore_external_apps(&st, None);
                        app_clone.exit(0);
                    });
                }
                _ => {}
            }
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                let app = tray.app_handle();
                if let Err(err) = windows_mgr::show_main_window(app) {
                    let st = app.state::<AppState>();
                    st.diagnostics.record_error(Some(app), "tray", "left_click", err, None);
                }
            }
        })
        .build(app)?;

    Ok(())
}
