mod activity_sensor;
mod audio_mixer;
mod autostart;
mod diagnostics;
mod location;
mod media_control;
mod state;
mod tray;
mod updater;
mod windows_mgr;

use diagnostics::{DiagnosticsSnapshot, DiagnosticsStore};
use parking_lot::Mutex;
use serde::Serialize;
use state::{AppState, DesktopSettingsSync, DesktopTrayLabels};
use std::collections::HashMap;
use std::fs;
use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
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
    #[serde(skip_serializing_if = "Vec::is_empty")]
    errors: Vec<String>,
}

fn install_panic_hook(data_dir: PathBuf) {
    let default_hook = std::panic::take_hook();
    std::panic::set_hook(Box::new(move |info| {
        let log_path = data_dir.join("rafiq-diagnostics.log");
        let ts = chrono::Local::now().format("%Y-%m-%d %H:%M:%S%.3f");
        let location = info
            .location()
            .map(|l| format!("{}:{}:{}", l.file(), l.line(), l.column()))
            .unwrap_or_else(|| "unknown".into());
        let payload = if let Some(s) = info.payload().downcast_ref::<&str>() {
            (*s).to_string()
        } else if let Some(s) = info.payload().downcast_ref::<String>() {
            s.clone()
        } else {
            "non-string panic payload".into()
        };
        if let Ok(mut file) = fs::OpenOptions::new()
            .create(true)
            .append(true)
            .open(&log_path)
        {
            use std::io::Write;
            let _ = writeln!(file, "[{}] [PANIC] [{}] {}", ts, location, payload);
        }
        windows_mgr::clear_lock_execution_state();
        audio_mixer::emergency_restore_from_disk(&data_dir);
        default_hook(info);
    }));
}

#[tauri::command]
fn rafiq_get_initial_settings(app: AppHandle) -> Result<Option<serde_json::Value>, String> {
    let path = app
        .path()
        .resolve("user-config.json", tauri::path::BaseDirectory::Resource)
        .map_err(|e| e.to_string())?;
    if !path.exists() {
        return Ok(None);
    }
    let raw = fs::read_to_string(&path).map_err(|e| format!("Failed reading user-config.json: {}", e))?;
    let val = serde_json::from_str::<serde_json::Value>(&raw)
        .map_err(|e| format!("Invalid user-config.json: {}", e))?;
    Ok(Some(val))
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
fn rafiq_get_diagnostics(state: State<'_, AppState>) -> DiagnosticsSnapshot {
    state.diagnostics.snapshot()
}

#[tauri::command]
async fn rafiq_check_for_updates(
    app: AppHandle,
    state: State<'_, AppState>,
    repo_override: Option<String>,
) -> Result<updater::UpdateCheckResult, String> {
    let current_version = env!("CARGO_PKG_VERSION").to_string();
    let default_repo = state.github_repo.clone();
    Ok(updater::check_github_updates(
        current_version,
        default_repo,
        repo_override,
        &state.diagnostics,
        Some(&app),
    )
    .await)
}

#[tauri::command]
fn rafiq_open_external_url(app: AppHandle, url: String) -> Result<bool, String> {
    match updater::open_https_url(&url) {
        Ok(opened) => Ok(opened),
        Err(err) => {
            let st = app.state::<AppState>();
            st.diagnostics
                .record_rafiq_error(Some(&app), "updater", "open_external_url", &err);
            Err(err.to_string())
        }
    }
}

#[tauri::command]
async fn rafiq_restart_app(
    app: AppHandle,
    language: Option<String>,
    tray_labels: Option<DesktopTrayLabels>,
) -> Result<bool, String> {
    {
        let state = app.state::<AppState>();
        let mut flags = state.flags.lock();
        if let Some(lang) = language {
            let is_rtl = lang == "ar" || lang == "fa";
            flags.language = lang;
            flags.dir = if is_rtl { "rtl".into() } else { "ltr".into() };
        }
        if let Some(labels) = tray_labels {
            flags.tray_labels = labels;
        }
        if let Err(err) = state.save_flags(&flags) {
            state
                .diagnostics
                .record_rafiq_error(Some(&app), "state", "restart_save_flags", &err);
            return Err(err.to_string());
        }
        state.is_quitting.store(true, Ordering::SeqCst);
    }
    windows_mgr::clear_lock_execution_state();
    let app_audio = app.clone();
    if let Err(join_err) = tokio::task::spawn_blocking(move || {
        let st = app_audio.state::<AppState>();
        let _ = audio_mixer::restore_external_apps(&st, None);
    })
    .await
    {
        let st = app.state::<AppState>();
        st.diagnostics.record_error(
            None,
            "audio_mixer",
            "restart_restore_join",
            join_err.to_string(),
            None,
        );
    }
    app.restart()
}

#[tauri::command]
async fn rafiq_detect_windows_location(
    app: AppHandle,
    state: State<'_, AppState>,
    allow_network_fallback: bool,
) -> Result<location::WindowsLocationResult, String> {
    Ok(
        location::detect_windows_location(allow_network_fallback, &state.diagnostics, Some(&app))
            .await,
    )
}

#[tauri::command]
async fn rafiq_get_system_activity(
    app: AppHandle,
    gpu_threshold: f64,
) -> Result<activity_sensor::DetectedActivityState, String> {
    let app_clone = app.clone();
    let res = tokio::task::spawn_blocking(move || activity_sensor::get_system_activity(gpu_threshold))
        .await
        .map_err(|e| e.to_string())?;
    match res {
        Ok((activity, maybe_gpu_err)) => {
            if let Some(gpu_err) = maybe_gpu_err {
                let st = app_clone.state::<AppState>();
                st.diagnostics.record_info(
                    "activity_sensor",
                    "sample_gpu_3d_load",
                    gpu_err.to_string(),
                );
            }
            Ok(activity)
        }
        Err(err) => {
            let st = app_clone.state::<AppState>();
            st.diagnostics.record_rafiq_error(
                Some(&app_clone),
                "activity_sensor",
                "get_system_activity",
                &err,
            );
            Err(err.to_string())
        }
    }
}

#[tauri::command]
async fn rafiq_pause_external_media(
    app: AppHandle,
) -> Result<MediaPauseCombinedResult, String> {
    let app_clone = app.clone();
    let res = tokio::task::spawn_blocking(move || {
        let st = app_clone.state::<AppState>();
        let mut combined_errors: Vec<String> = Vec::new();

        let media = match media_control::pause_active_media_sessions() {
            Ok(m) => {
                combined_errors.extend(m.errors.clone());
                m
            }
            Err(err) => {
                st.diagnostics.record_rafiq_error(
                    Some(&app_clone),
                    "media_control",
                    "pause_active_media_sessions",
                    &err,
                );
                combined_errors.push(err.to_string());
                media_control::MediaPauseSummary::default()
            }
        };

        let mixer = match audio_mixer::mute_external_apps(&st, Some(&app_clone)) {
            Ok(m) => {
                combined_errors.extend(m.errors.clone());
                m
            }
            Err(err) => {
                combined_errors.push(err.to_string());
                audio_mixer::MixerMuteReport::default()
            }
        };

        MediaPauseCombinedResult {
            paused_count: media.paused_count,
            apps: media.apps,
            muted_count: mixer.muted_count,
            muted_apps: mixer.muted_apps,
            errors: combined_errors,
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
    tokio::task::spawn_blocking(move || windows_mgr::show_gadget_alert(&app, payload))
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
async fn rafiq_hide_floating_alert(app: AppHandle) -> Result<(), String> {
    windows_mgr::hide_gadget_alert(&app)
}

#[tauri::command]
async fn rafiq_show_prayer_checkin(
    app: AppHandle,
    payload: serde_json::Value,
) -> Result<(), String> {
    tokio::task::spawn_blocking(move || windows_mgr::show_checkin_window(&app, payload))
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
async fn rafiq_hide_prayer_checkin(app: AppHandle) -> Result<(), String> {
    windows_mgr::hide_checkin_window(&app)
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
fn rafiq_set_checkin_hitboxes(hitboxes: windows_mgr::CheckInHitboxesInput) {
    windows_mgr::update_checkin_hitboxes(hitboxes);
}

#[tauri::command]
async fn rafiq_respond_prayer_checkin(
    app: AppHandle,
    response: serde_json::Value,
) -> Result<(), String> {
    windows_mgr::hide_checkin_window(&app)?;
    app.emit("rafiq:prayer-checkin-response", response)
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn rafiq_engage_lock(app: AppHandle) -> Result<(), String> {
    windows_mgr::engage_lock(&app)
}

#[tauri::command]
async fn rafiq_release_lock(app: AppHandle) -> Result<(), String> {
    windows_mgr::release_lock(&app)
}

#[tauri::command]
async fn rafiq_update_tray_tooltip(app: AppHandle, text: String) -> Result<(), String> {
    tray::update_tooltip(&app, text)
}

#[tauri::command]
async fn rafiq_sync_gadget(app: AppHandle, payload: serde_json::Value) -> Result<(), String> {
    windows_mgr::push_gadget_data(&app, payload)
}

#[tauri::command]
async fn rafiq_sync_desktop_settings(
    app: AppHandle,
    opts: DesktopSettingsSync,
) -> Result<(), String> {
    let (startup, gadget_enabled, is_portable, is_dark_theme) = {
        let state = app.state::<AppState>();
        let mut flags = state.flags.lock();
        flags.launch_at_windows_startup = opts.launch_at_windows_startup;
        flags.top_center_gadget_enabled = opts.top_center_gadget_enabled;
        flags.cover_all_monitors_windows = opts.cover_all_monitors_windows;
        flags.start_minimized_to_tray = opts.start_minimized_to_tray;
        flags.pause_media_before_lock_and_azan = opts.pause_media_before_lock_and_azan;
        if let Some(theme) = opts.theme {
            flags.theme = theme;
        }
        if let Some(lang) = opts.language {
            flags.language = lang;
        }
        if let Some(dir) = opts.dir {
            flags.dir = dir;
        }
        if let Some(labels) = opts.tray_labels {
            flags.tray_labels = labels;
        }
        if let Err(err) = state.save_flags(&flags) {
            state
                .diagnostics
                .record_rafiq_error(Some(&app), "state", "sync_save_flags", &err);
            return Err(err.to_string());
        }
        (
            flags.launch_at_windows_startup,
            flags.top_center_gadget_enabled,
            state.is_portable,
            flags.theme == "dark",
        )
    };

    windows_mgr::apply_win11_main_theme(&app, is_dark_theme);

    let app_clone = app.clone();
    tokio::task::spawn_blocking(move || -> Result<(), String> {
        let st = app_clone.state::<AppState>();
        let mut errors: Vec<String> = Vec::new();
        if let Err(err) = autostart::set_windows_startup(startup, is_portable) {
            st.diagnostics
                .record_rafiq_error(Some(&app_clone), "autostart", "sync_startup", &err);
            errors.push(err.to_string());
        }
        if let Err(err) = tray::refresh_tray_menu(&app_clone) {
            st.diagnostics
                .record_error(Some(&app_clone), "tray", "sync_refresh_menu", &err, None);
            errors.push(err);
        }
        let gadget_res = if gadget_enabled {
            windows_mgr::ensure_gadget_window(&app_clone)
        } else {
            windows_mgr::hide_gadget_window(&app_clone)
        };
        if let Err(err) = gadget_res {
            errors.push(err);
        }
        if errors.is_empty() {
            Ok(())
        } else {
            Err(errors.join(" | "))
        }
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
async fn rafiq_open_main_window(app: AppHandle) -> Result<(), String> {
    windows_mgr::show_main_window(&app)
}

#[tauri::command]
fn rafiq_overlay_ready(app: AppHandle, kind: String) -> serde_json::Value {
    windows_mgr::replay_overlay_state(&app, &kind)
}

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            if let Err(err) = windows_mgr::show_main_window(app) {
                let st = app.state::<AppState>();
                st.diagnostics.record_error(Some(app), "app", "single_instance.show_main", err, None);
            }
        }))
        .setup(|app| {
            let handle = app.handle();
            let is_portable = AppState::detect_portable_mode();
            let data_dir = AppState::resolve_data_dir(handle, is_portable)
                .unwrap_or_else(|_| std::env::temp_dir().join("Rafiq"));
            install_panic_hook(data_dir.clone());

            let diagnostics = DiagnosticsStore::new(&data_dir);
            diagnostics.record_info(
                "app",
                "startup",
                format!(
                    "Rafiq v{} starting (portable={}, data_dir={})",
                    env!("CARGO_PKG_VERSION"),
                    is_portable,
                    data_dir.display()
                ),
            );

            let persisted_flags = AppState::load_persisted_flags(&data_dir, &diagnostics);
            let initial_dark = persisted_flags.theme == "dark";
            let is_autostart = std::env::args().any(|a| a.eq_ignore_ascii_case("--autostart"));
            let start_minimized = is_autostart && persisted_flags.start_minimized_to_tray;

            let app_state = AppState {
                is_portable,
                data_dir,
                github_repo: DEFAULT_GITHUB_REPO.to_string(),
                diagnostics,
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
                audio_lock_epoch: AtomicU64::new(0),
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
            windows_mgr::apply_win11_main_theme(handle, initial_dark);
            windows_mgr::refresh_primary_monitor_bounds_on_ui(handle);
            if let Err(err) = windows_mgr::ensure_gadget_window_on_startup(handle) {
                let st = handle.state::<AppState>();
                st.diagnostics.record_error(Some(handle), "app", "startup.ensure_gadget", err, None);
            }
            if let Err(err) = windows_mgr::ensure_checkin_window_on_startup(handle) {
                let st = handle.state::<AppState>();
                st.diagnostics.record_error(Some(handle), "app", "startup.ensure_checkin", err, None);
            }
            windows_mgr::start_gadget_hover_watcher(handle.clone());

            let crash_handle = handle.clone();
            std::thread::spawn(move || {
                let st = crash_handle.state::<AppState>();
                audio_mixer::recover_from_crash_if_needed(&st, Some(&crash_handle));
            });

            if !start_minimized {
                if let Err(err) = windows_mgr::show_main_window(handle) {
                    let st = handle.state::<AppState>();
                    st.diagnostics.record_error(Some(handle), "app", "startup.show_main", err, None);
                }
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
                        if let Err(err) = windows_mgr::hide_main_window_to_tray(app) {
                            state.diagnostics.record_error(Some(app), "app", "close.hide_to_tray", err, None);
                        }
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
            rafiq_get_diagnostics,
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
            rafiq_set_checkin_hitboxes,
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
