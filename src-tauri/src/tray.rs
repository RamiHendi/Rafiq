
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
    let flags = state.flags.lock().unwrap().clone();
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

pub fn refresh_tray_menu(app: &AppHandle) {
    let app_clone = app.clone();
    let _ = app.run_on_main_thread(move || {
        let state = app_clone.state::<AppState>();
        if let Some(tray) = app_clone.tray_by_id(TRAY_ID) {
            if let Ok(menu) = build_tray_menu(&app_clone, &state) {
                let _ = tray.set_menu(Some(menu));
            }
        }
    });
}

pub fn update_tooltip(app: &AppHandle, text: &str) {
    if let Some(tray) = app.tray_by_id(TRAY_ID) {
        let _ = tray.set_tooltip(Some(text));
    }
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
                    windows_mgr::show_main_window(app);
                }
                "toggle_gadget" => {
                    let next_val = {
                        let mut flags = state.flags.lock().unwrap();
                        flags.top_center_gadget_enabled = !flags.top_center_gadget_enabled;
                        let v = flags.top_center_gadget_enabled;
                        state.save_flags(&flags);
                        v
                    };
                    let app_clone = app.clone();
                    std::thread::spawn(move || {
                        if next_val {
                            windows_mgr::ensure_gadget_window(&app_clone);
                        } else {
                            windows_mgr::hide_gadget_window(&app_clone);
                        }
                    });
                    refresh_tray_menu(app);
                    let _ = app.emit(
                        "rafiq:desktop-flag-changed",
                        serde_json::json!({ "topCenterGadgetEnabled": next_val }),
                    );
                }
                "toggle_startup" => {
                    let next_val = {
                        let mut flags = state.flags.lock().unwrap();
                        flags.launch_at_windows_startup = !flags.launch_at_windows_startup;
                        let v = flags.launch_at_windows_startup;
                        state.save_flags(&flags);
                        v
                    };
                    autostart::set_windows_startup(next_val, state.is_portable);
                    refresh_tray_menu(app);
                    let _ = app.emit(
                        "rafiq:desktop-flag-changed",
                        serde_json::json!({ "launchAtWindowsStartup": next_val }),
                    );
                }
                "quit_app" => {
                    state.is_quitting.store(true, Ordering::SeqCst);
                    let app_clone = app.clone();
                    std::thread::spawn(move || {
                        let st = app_clone.state::<AppState>();
                        crate::audio_mixer::restore_external_apps(&st);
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
                windows_mgr::show_main_window(tray.app_handle());
            }
        })
        .build(app)?;

    Ok(())
}
