mod activity_sensor;
mod audio_mixer;
mod autostart;
mod location;
mod media_control;
mod state;
mod tray;
mod updater;
mod windows_mgr;

use serde::Serialize;
use state::{AppState, DesktopSettingsSync, DesktopTrayLabels};
use std::collections::HashMap;
use std::fs;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Mutex;
use tauri::{AppHandle, Emitter, Manager, State, WindowEvent};

const DEFAULT_GITHUB_REPO: &str = match option_env!("RAFIQ_GITHUB_REPO") {
    Some(val) => val,
    None => "",
};

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct AppInfoResponse {
    version: String,
    github_repo: String,
    is_portable: bool,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct MediaPauseCombinedResult {
    paused_count: usize,
    apps: Vec<String>,
    muted_count: usize,
    muted_apps: Vec<String>,
}

#[tauri::command]
fn rafiq_get_initial_settings(app: AppHandle) -> Option<serde_json::Value> {
    if let Ok(path) = app
        .path()
        .resolve("user-config.json", tauri::path::BaseDirectory::Resource)
    {
        if let Ok(raw) = fs::read_to_string(path) {
            if let Ok(val) = serde_json::from_str::<serde_json::Value>(&raw) {
                return Some(val);
            }
        }
    }
    None
}

#[tauri::command]
fn rafiq_get_app_info(state: State<'_, AppState>) -> AppInfoResponse {
    AppInfoResponse {
        version: env!("CARGO_PKG_VERSION").to_string(),
        github_repo: state.github_repo.clone(),
        is_portable: state.is_portable,
    }
}

#[tauri::command]
async fn rafiq_check_for_updates(
    state: State<'_, AppState>,
    repo_override: Option<String>,
) -> Result<updater::UpdateCheckResult, String> {
    let current_version = env!("CARGO_PKG_VERSION").to_string();
    let default_repo = state.github_repo.clone();
    Ok(updater::check_github_updates(current_version, default_repo, repo_override).await)
}

#[tauri::command]
fn rafiq_open_external_url(url: String) -> bool {
    updater::open_https_url(&url)
}

#[tauri::command]
async fn rafiq_restart_app(
    app: AppHandle,
    language: Option<String>,
    tray_labels: Option<DesktopTrayLabels>,
) -> Result<bool, String> {
    {
        let state = app.state::<AppState>();
        let mut flags = state.flags.lock().unwrap();
        if let Some(lang) = language {
            let is_rtl = lang == "ar" || lang == "fa";
            flags.language = lang;
            flags.dir = if is_rtl { "rtl".into() } else { "ltr".into() };
        }
        if let Some(labels) = tray_labels {
            flags.tray_labels = labels;
        }
        state.save_flags(&flags);
        state.is_quitting.store(true, Ordering::SeqCst);
    }
    let app_audio = app.clone();
    let _ = tokio::task::spawn_blocking(move || {
        let st = app_audio.state::<AppState>();
        audio_mixer::restore_external_apps(&st);
    })
    .await;
    app.restart()
}

#[tauri::command]
async fn rafiq_detect_windows_location(
    allow_network_fallback: bool,
) -> Result<location::WindowsLocationResult, String> {
    Ok(location::detect_windows_location(allow_network_fallback).await)
}

#[tauri::command]
async fn rafiq_get_system_activity(
    gpu_threshold: f64,
) -> Result<activity_sensor::DetectedActivityState, String> {
    let res = tokio::task::spawn_blocking(move || activity_sensor::get_system_activity(gpu_threshold))
        .await
        .map_err(|e| e.to_string())?;
    Ok(res)
}

#[tauri::command]
async fn rafiq_pause_external_media(
    app: AppHandle,
) -> Result<MediaPauseCombinedResult, String> {
    let res = tokio::task::spawn_blocking(move || {
        let media = media_control::pause_active_media_sessions();
        let st = app.state::<AppState>();
        let mixer = audio_mixer::mute_external_apps(&st);
        MediaPauseCombinedResult {
            paused_count: media.paused_count,
            apps: media.apps,
            muted_count: mixer.muted_count,
            muted_apps: mixer.muted_apps,
        }
    })
    .await
    .map_err(|e| e.to_string())?;
    Ok(res)
}

#[tauri::command]
async fn rafiq_show_floating_alert(
    app: AppHandle,
    payload: serde_json::Value,
) -> Result<(), String> {
    let _ = tokio::task::spawn_blocking(move || {
        windows_mgr::show_gadget_alert(&app, payload);
    })
    .await;
    Ok(())
}

#[tauri::command]
async fn rafiq_hide_floating_alert(app: AppHandle) -> Result<(), String> {
    windows_mgr::hide_gadget_alert(&app);
    Ok(())
}

#[tauri::command]
async fn rafiq_show_prayer_checkin(
    app: AppHandle,
    payload: serde_json::Value,
) -> Result<(), String> {
    let _ = tokio::task::spawn_blocking(move || {
        windows_mgr::show_checkin_window(&app, payload);
    })
    .await;
    Ok(())
}

#[tauri::command]
async fn rafiq_hide_prayer_checkin(app: AppHandle) -> Result<(), String> {
    windows_mgr::hide_checkin_window(&app);
    Ok(())
}

#[tauri::command]
fn rafiq_schedule_prayer_checkin(
    app: AppHandle,
    fire_at_ms: Option<u64>,
    payload: Option<serde_json::Value>,
) {
    windows_mgr::schedule_checkin_reminder(&app, fire_at_ms, payload);
}

#[tauri::command]
fn rafiq_schedule_next_lock(app: AppHandle, lock_at_ms: Option<u64>) {
    windows_mgr::schedule_next_lock(&app, lock_at_ms);
}

#[tauri::command]
async fn rafiq_respond_prayer_checkin(
    app: AppHandle,
    response: serde_json::Value,
) -> Result<(), String> {
    windows_mgr::hide_checkin_window(&app);
    let _ = app.emit("rafiq:prayer-checkin-response", response);
    Ok(())
}

#[tauri::command]
async fn rafiq_engage_lock(app: AppHandle) -> Result<(), String> {
    windows_mgr::engage_lock(&app);
    Ok(())
}

#[tauri::command]
async fn rafiq_release_lock(app: AppHandle) -> Result<(), String> {
    windows_mgr::release_lock(&app);
    Ok(())
}

#[tauri::command]
fn rafiq_update_tray_tooltip(app: AppHandle, text: String) {
    tray::update_tooltip(&app, &text);
}

#[tauri::command]
fn rafiq_sync_gadget(app: AppHandle, payload: serde_json::Value) {
    windows_mgr::push_gadget_data(&app, payload);
}

#[tauri::command]
async fn rafiq_sync_desktop_settings(
    app: AppHandle,
    opts: DesktopSettingsSync,
) -> Result<(), String> {
    let (startup, gadget_enabled, is_portable) = {
        let state = app.state::<AppState>();
        let mut flags = state.flags.lock().unwrap();
        flags.launch_at_windows_startup = opts.launch_at_windows_startup;
        flags.top_center_gadget_enabled = opts.top_center_gadget_enabled;
        flags.cover_all_monitors_windows = opts.cover_all_monitors_windows;
        flags.start_minimized_to_tray = opts.start_minimized_to_tray;
        flags.pause_media_before_lock_and_azan = opts.pause_media_before_lock_and_azan;
        if let Some(lang) = opts.language {
            flags.language = lang;
        }
        if let Some(dir) = opts.dir {
            flags.dir = dir;
        }
        if let Some(labels) = opts.tray_labels {
            flags.tray_labels = labels;
        }
        state.save_flags(&flags);
        (
            flags.launch_at_windows_startup,
            flags.top_center_gadget_enabled,
            state.is_portable,
        )
    };

    let app_clone = app.clone();
    let _ = tokio::task::spawn_blocking(move || {
        autostart::set_windows_startup(startup, is_portable);
        tray::refresh_tray_menu(&app_clone);
        if gadget_enabled {
            windows_mgr::ensure_gadget_window(&app_clone);
        } else {
            windows_mgr::hide_gadget_window(&app_clone);
        }
    })
    .await;
    Ok(())
}

#[tauri::command]
async fn rafiq_open_main_window(app: AppHandle) -> Result<(), String> {
    windows_mgr::show_main_window(&app);
    Ok(())
}

#[tauri::command]
fn rafiq_overlay_ready(app: AppHandle, kind: String) -> serde_json::Value {
    windows_mgr::replay_overlay_state(&app, &kind)
}

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            windows_mgr::show_main_window(app);
        }))
        .setup(|app| {
            let handle = app.handle();
            let is_portable = AppState::detect_portable_mode();
            let data_dir = AppState::resolve_data_dir(handle, is_portable);
            let persisted_flags = AppState::load_persisted_flags(&data_dir);
            let is_autostart = std::env::args().any(|a| a.eq_ignore_ascii_case("--autostart"));
            let start_minimized = is_autostart && persisted_flags.start_minimized_to_tray;

            let app_state = AppState {
                is_portable,
                data_dir,
                github_repo: DEFAULT_GITHUB_REPO.to_string(),
                flags: Mutex::new(persisted_flags),
                last_gadget_payload: Mutex::new(None),
                active_alert_payload: Mutex::new(None),
                active_checkin_payload: Mutex::new(None),
                scheduled_checkin_at_ms: Mutex::new(None),
                staged_checkin_payload: Mutex::new(None),
                scheduled_next_lock_at_ms: Mutex::new(None),
                audio_restore: Mutex::new(state::AudioRestoreManifest {
                    sessions: HashMap::new(),
                }),
                pending_audio_restore: Mutex::new(None),
                primary_monitor_bounds: Mutex::new((0, 0, 1920, 1080, 1.0)),
                is_locked: AtomicBool::new(false),
                is_quitting: AtomicBool::new(false),
                gadget_expanded: AtomicBool::new(false),
                gadget_has_alert: AtomicBool::new(false),
                allow_gadget_close: AtomicBool::new(false),
                allow_checkin_close: AtomicBool::new(false),
                allow_secondary_close: AtomicBool::new(false),
                creating_gadget: AtomicBool::new(false),
                creating_checkin: AtomicBool::new(false),
            };

            app.manage(app_state);
            tray::setup_tray(handle)?;
            windows_mgr::refresh_primary_monitor_bounds_on_ui(handle);
            windows_mgr::ensure_gadget_window_on_startup(handle);
            windows_mgr::start_gadget_hover_watcher(handle.clone());

            let crash_handle = handle.clone();
            std::thread::spawn(move || {
                let st = crash_handle.state::<AppState>();
                audio_mixer::recover_from_crash_if_needed(&st);
            });

            if !start_minimized {
                windows_mgr::show_main_window(handle);
            }

            Ok(())
        })
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                let app = window.app_handle();
                let state = app.state::<AppState>();
                if state.is_quitting.load(Ordering::SeqCst) {
                    return;
                }
                let label = window.label();
                if label == "main" {
                    api.prevent_close();
                    if !state.is_locked.load(Ordering::SeqCst) {
                        windows_mgr::hide_main_window_to_tray(app);
                    }
                } else if label == "gadget" {
                    if !state.allow_gadget_close.load(Ordering::SeqCst) {
                        api.prevent_close();
                    }
                } else if label == "checkin" {
                    if !state.allow_checkin_close.load(Ordering::SeqCst) {
                        api.prevent_close();
                    }
                } else if label.starts_with("secondary-lock-") {
                    if !state.allow_secondary_close.load(Ordering::SeqCst)
                        && state.is_locked.load(Ordering::SeqCst)
                    {
                        api.prevent_close();
                    }
                }
            }
        })
        .invoke_handler(tauri::generate_handler![
            rafiq_get_initial_settings,
            rafiq_get_app_info,
            rafiq_check_for_updates,
            rafiq_open_external_url,
            rafiq_restart_app,
            rafiq_detect_windows_location,
            rafiq_get_system_activity,
            rafiq_pause_external_media,
            rafiq_show_floating_alert,
            rafiq_hide_floating_alert,
            rafiq_show_prayer_checkin,
            rafiq_hide_prayer_checkin,
            rafiq_schedule_prayer_checkin,
            rafiq_schedule_next_lock,
            rafiq_respond_prayer_checkin,
            rafiq_engage_lock,
            rafiq_release_lock,
            rafiq_update_tray_tooltip,
            rafiq_sync_gadget,
            rafiq_sync_desktop_settings,
            rafiq_open_main_window,
            rafiq_overlay_ready,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Rafiq Tauri application");
}
