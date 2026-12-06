//! Native Tauri v2 Multi-Window Manager:
//! - Main window (tray persistence + fullscreen kiosk prayer lock)
//! - Top-center hover-edge gadget (native Win32 cursor polling + gaming reminder extension)
//! - Centered post-prayer check-in modal
//! - Dynamic secondary monitor fullscreen lock overlays

use crate::audio_mixer;
use crate::state::AppState;
use std::sync::atomic::Ordering;
use std::thread;
use std::time::Duration;
use tauri::{AppHandle, Emitter, LogicalPosition, LogicalSize, Manager, WebviewUrl, WebviewWindowBuilder};

const GADGET_WIDTH: f64 = 452.0;
const GADGET_BASE_HEIGHT: f64 = 86.0;
const GADGET_ALERT_HEIGHT: f64 = 222.0;
const CHECKIN_WIDTH: f64 = 460.0;
const CHECKIN_HEIGHT: f64 = 258.0;

pub fn show_main_window(app: &AppHandle) {
    if let Some(win) = app.get_webview_window("main") {
        let _ = win.show();
        let _ = win.unminimize();
        let _ = win.set_focus();
        let _ = app.emit("rafiq:window-visibility", true);
    }
}

pub fn hide_main_window_to_tray(app: &AppHandle) {
    if let Some(win) = app.get_webview_window("main") {
        let _ = win.hide();
        let _ = app.emit("rafiq:window-visibility", false);
    }
}

fn primary_monitor_logical_bounds(app: &AppHandle) -> (f64, f64, f64, f64) {
    if let Some(win) = app.get_webview_window("main") {
        if let Ok(Some(mon)) = win.primary_monitor() {
            let scale = mon.scale_factor().max(0.5);
            let pos = mon.position();
            let size = mon.size();
            return (
                pos.x as f64 / scale,
                pos.y as f64 / scale,
                size.width as f64 / scale,
                size.height as f64 / scale,
            );
        }
    }
    (0.0, 0.0, 1920.0, 1080.0)
}

pub fn ensure_gadget_window(app: &AppHandle) {
    let state = app.state::<AppState>();
    if state.is_locked.load(Ordering::SeqCst) {
        return;
    }
    let enabled = state.flags.lock().unwrap().top_center_gadget_enabled;
    if !enabled {
        return;
    }

    let (mx, my, mw, _mh) = primary_monitor_logical_bounds(app);
    let x = mx + ((mw - GADGET_WIDTH) / 2.0).round();
    let has_alert = state.gadget_has_alert.load(Ordering::SeqCst);
    let height = if has_alert {
        GADGET_ALERT_HEIGHT
    } else {
        GADGET_BASE_HEIGHT
    };

    if let Some(win) = app.get_webview_window("gadget") {
        let _ = win.set_size(LogicalSize::new(GADGET_WIDTH, height));
        let _ = win.set_position(LogicalPosition::new(x, my));
        let _ = win.show();
        return;
    }

    if let Ok(win) = WebviewWindowBuilder::new(
        app,
        "gadget",
        WebviewUrl::App("desktop/gadget.html".into()),
    )
    .title("Rafiq Gadget")
    .inner_size(GADGET_WIDTH, height)
    .position(x, my)
    .transparent(true)
    .decorations(false)
    .always_on_top(true)
    .skip_taskbar(true)
    .resizable(false)
    .shadow(false)
    .focused(false)
    .visible(true)
    .build()
    {
        let _ = win.set_ignore_cursor_events(!has_alert);
    }
}

pub fn destroy_gadget_window(app: &AppHandle) {
    let state = app.state::<AppState>();
    state.gadget_expanded.store(false, Ordering::SeqCst);
    if let Some(win) = app.get_webview_window("gadget") {
        let _ = win.close();
    }
}

pub fn push_gadget_data(app: &AppHandle, payload: serde_json::Value) {
    let state = app.state::<AppState>();
    *state.last_gadget_payload.lock().unwrap() = Some(payload.clone());
    if let Some(win) = app.get_webview_window("gadget") {
        let _ = win.emit("rafiq:gadget-data", payload);
    }
}

pub fn show_gadget_alert(app: &AppHandle, payload: serde_json::Value) {
    let state = app.state::<AppState>();
    *state.active_alert_payload.lock().unwrap() = Some(payload.clone());
    state.gadget_has_alert.store(true, Ordering::SeqCst);
    state.gadget_expanded.store(true, Ordering::SeqCst);

    ensure_gadget_window(app);

    if let Some(win) = app.get_webview_window("gadget") {
        let (mx, my, mw, _) = primary_monitor_logical_bounds(app);
        let x = mx + ((mw - GADGET_WIDTH) / 2.0).round();
        let _ = win.set_size(LogicalSize::new(GADGET_WIDTH, GADGET_ALERT_HEIGHT));
        let _ = win.set_position(LogicalPosition::new(x, my));
        let _ = win.set_ignore_cursor_events(false);
        let _ = win.emit("rafiq:gadget-state", serde_json::json!({ "expanded": true }));
        let _ = win.emit("rafiq:gadget-alert", payload);
        let _ = app.emit("rafiq:gadget-expanded", true);
    }
}

pub fn hide_gadget_alert(app: &AppHandle) {
    let state = app.state::<AppState>();
    *state.active_alert_payload.lock().unwrap() = None;
    state.gadget_has_alert.store(false, Ordering::SeqCst);

    if let Some(win) = app.get_webview_window("gadget") {
        let _ = win.emit("rafiq:gadget-alert", serde_json::Value::Null);
        let (mx, my, mw, _) = primary_monitor_logical_bounds(app);
        let x = mx + ((mw - GADGET_WIDTH) / 2.0).round();
        let _ = win.set_size(LogicalSize::new(GADGET_WIDTH, GADGET_BASE_HEIGHT));
        let _ = win.set_position(LogicalPosition::new(x, my));
        if !state.gadget_expanded.load(Ordering::SeqCst) {
            let _ = win.set_ignore_cursor_events(true);
        }
    }
}

pub fn show_checkin_window(app: &AppHandle, payload: serde_json::Value) {
    let state = app.state::<AppState>();
    *state.active_checkin_payload.lock().unwrap() = Some(payload.clone());

    if let Some(win) = app.get_webview_window("checkin") {
        let _ = win.show();
        let _ = win.set_focus();
        let _ = win.emit("rafiq:prayer-checkin-data", payload);
        return;
    }

    let (mx, my, mw, mh) = primary_monitor_logical_bounds(app);
    let x = mx + ((mw - CHECKIN_WIDTH) / 2.0).round();
    let y = my + ((mh - CHECKIN_HEIGHT) / 2.0).round();

    if let Ok(win) = WebviewWindowBuilder::new(
        app,
        "checkin",
        WebviewUrl::App("desktop/checkin.html".into()),
    )
    .title("Rafiq Check-In")
    .inner_size(CHECKIN_WIDTH, CHECKIN_HEIGHT)
    .position(x, y)
    .transparent(true)
    .decorations(false)
    .always_on_top(true)
    .skip_taskbar(true)
    .resizable(false)
    .shadow(false)
    .focused(true)
    .visible(true)
    .build()
    {
        let _ = win.emit("rafiq:prayer-checkin-data", payload);
    }
}

pub fn hide_checkin_window(app: &AppHandle) {
    let state = app.state::<AppState>();
    *state.active_checkin_payload.lock().unwrap() = None;
    if let Some(win) = app.get_webview_window("checkin") {
        let _ = win.close();
    }
}

pub fn replay_overlay_state(app: &AppHandle, kind: &str) {
    let state = app.state::<AppState>();
    match kind {
        "gadget" => {
            if let Some(win) = app.get_webview_window("gadget") {
                if let Some(data) = state.last_gadget_payload.lock().unwrap().clone() {
                    let _ = win.emit("rafiq:gadget-data", data);
                }
                let expanded = state.gadget_expanded.load(Ordering::SeqCst);
                let _ = win.emit("rafiq:gadget-state", serde_json::json!({ "expanded": expanded }));
                if let Some(alert) = state.active_alert_payload.lock().unwrap().clone() {
                    let _ = win.emit("rafiq:gadget-alert", alert);
                }
            }
        }
        "checkin" => {
            if let Some(win) = app.get_webview_window("checkin") {
                if let Some(data) = state.active_checkin_payload.lock().unwrap().clone() {
                    let _ = win.emit("rafiq:prayer-checkin-data", data);
                }
            }
        }
        "secondary-lock" => {
            let flags = state.flags.lock().unwrap().clone();
            let payload = serde_json::json!({
                "language": flags.language,
                "dir": flags.dir,
                "title": flags.tray_labels.secondary_monitor_title,
                "subtitle": flags.tray_labels.secondary_monitor_subtitle,
            });
            for (label, win) in app.webview_windows() {
                if label.starts_with("secondary-lock-") {
                    let _ = win.emit("rafiq:secondary-lock-data", payload.clone());
                }
            }
        }
        _ => {}
    }
}

fn spawn_secondary_lock_windows(app: &AppHandle) {
    let state = app.state::<AppState>();
    let flags = state.flags.lock().unwrap().clone();
    if !flags.cover_all_monitors_windows {
        return;
    }

    let Some(main_win) = app.get_webview_window("main") else {
        return;
    };
    let primary_pos = main_win
        .primary_monitor()
        .ok()
        .flatten()
        .map(|m| (m.position().x, m.position().y));

    let Ok(monitors) = main_win.available_monitors() else {
        return;
    };

    for (idx, mon) in monitors.into_iter().enumerate() {
        let pos = mon.position();
        if primary_pos == Some((pos.x, pos.y)) {
            continue;
        }
        let scale = mon.scale_factor().max(0.5);
        let size = mon.size();
        let lx = pos.x as f64 / scale;
        let ly = pos.y as f64 / scale;
        let lw = size.width as f64 / scale;
        let lh = size.height as f64 / scale;

        let label = format!("secondary-lock-{}", idx);
        if app.get_webview_window(&label).is_some() {
            continue;
        }
        let _ = WebviewWindowBuilder::new(
            app,
            &label,
            WebviewUrl::App("desktop/secondary-lock.html".into()),
        )
        .title("Rafiq Sanctuary")
        .position(lx, ly)
        .inner_size(lw, lh)
        .decorations(false)
        .always_on_top(true)
        .skip_taskbar(true)
        .resizable(false)
        .focused(false)
        .visible(true)
        .build();
    }
}

fn close_secondary_lock_windows(app: &AppHandle) {
    for (label, win) in app.webview_windows() {
        if label.starts_with("secondary-lock-") {
            let _ = win.close();
        }
    }
}

pub fn engage_lock(app: &AppHandle) {
    let state = app.state::<AppState>();
    if state.is_locked.swap(true, Ordering::SeqCst) {
        return;
    }

    hide_checkin_window(app);
    hide_gadget_alert(app);
    destroy_gadget_window(app);

    if let Some(main_win) = app.get_webview_window("main") {
        let _ = main_win.show();
        let _ = main_win.unminimize();
        let _ = main_win.set_always_on_top(true);
        let _ = main_win.set_fullscreen(true);
        let _ = main_win.set_focus();
        let _ = app.emit("rafiq:window-visibility", true);
    }

    spawn_secondary_lock_windows(app);

    // Continuous native WASAPI audio isolation guard thread during lock
    let should_mute = state.flags.lock().unwrap().pause_media_before_lock_and_azan;
    if should_mute {
        let app_clone = app.clone();
        thread::spawn(move || {
            let _ = crate::media_control::pause_active_media_sessions();
            loop {
                let st = app_clone.state::<AppState>();
                if !st.is_locked.load(Ordering::SeqCst) || st.is_quitting.load(Ordering::SeqCst) {
                    break;
                }
                let _ = audio_mixer::mute_external_apps(&st);
                thread::sleep(Duration::from_millis(1600));
            }
        });
    }
}

pub fn release_lock(app: &AppHandle) {
    let state = app.state::<AppState>();
    if !state.is_locked.swap(false, Ordering::SeqCst) {
        return;
    }

    audio_mixer::restore_external_apps(&state);
    close_secondary_lock_windows(app);

    if let Some(main_win) = app.get_webview_window("main") {
        let _ = main_win.set_fullscreen(false);
        let _ = main_win.set_always_on_top(false);
        let _ = main_win.hide();
        let _ = app.emit("rafiq:window-visibility", false);
    }

    ensure_gadget_window(app);
}

#[cfg(windows)]
fn get_cursor_physical_pos() -> Option<(i32, i32)> {
    use windows::Win32::Foundation::POINT;
    use windows::Win32::UI::WindowsAndMessaging::GetCursorPos;

    let mut pt = POINT::default();
    unsafe {
        if GetCursorPos(&mut pt).is_ok() {
            return Some((pt.x, pt.y));
        }
    }
    None
}

#[cfg(not(windows))]
fn get_cursor_physical_pos() -> Option<(i32, i32)> {
    None
}

/// Lightweight native Win32 cursor-hover watcher for the top-center hover-edge gadget.
pub fn start_gadget_hover_watcher(app: AppHandle) {
    thread::spawn(move || {
        loop {
            let state = app.state::<AppState>();
            if state.is_quitting.load(Ordering::SeqCst) {
                break;
            }

            let locked = state.is_locked.load(Ordering::SeqCst);
            let has_alert = state.gadget_has_alert.load(Ordering::SeqCst);
            let enabled = state.flags.lock().unwrap().top_center_gadget_enabled;

            if locked || !enabled || has_alert {
                thread::sleep(Duration::from_millis(260));
                continue;
            }

            let currently_expanded = state.gadget_expanded.load(Ordering::SeqCst);
            let sleep_ms = if currently_expanded { 75 } else { 140 };

            if let (Some(gadget_win), Some((cx, cy))) =
                (app.get_webview_window("gadget"), get_cursor_physical_pos())
            {
                if let Ok(Some(mon)) = gadget_win.primary_monitor() {
                    let scale = mon.scale_factor().max(0.5);
                    let mpos = mon.position();
                    let msize = mon.size();

                    let rel_x = (cx - mpos.x) as f64 / scale;
                    let rel_y = (cy - mpos.y) as f64 / scale;
                    let mon_w = msize.width as f64 / scale;

                    let center_x = mon_w / 2.0;
                    let should_expand = if currently_expanded {
                        (rel_x - center_x).abs() <= (GADGET_WIDTH / 2.0 + 18.0)
                            && rel_y >= -2.0
                            && rel_y <= (GADGET_BASE_HEIGHT + 16.0)
                    } else {
                        (rel_x - center_x).abs() <= 92.0 && rel_y >= 0.0 && rel_y <= 9.0
                    };

                    if should_expand != currently_expanded {
                        state.gadget_expanded.store(should_expand, Ordering::SeqCst);
                        let _ = gadget_win.set_ignore_cursor_events(!should_expand);
                        let _ = gadget_win.emit(
                            "rafiq:gadget-state",
                            serde_json::json!({ "expanded": should_expand }),
                        );
                        let _ = app.emit("rafiq:gadget-expanded", should_expand);
                    }
                }
            }

            thread::sleep(Duration::from_millis(sleep_ms));
        }
    });
}
