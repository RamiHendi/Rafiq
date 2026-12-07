
use crate::audio_mixer;
use crate::state::AppState;
use std::sync::atomic::Ordering;
use std::thread;
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};
use tauri::{
    AppHandle, Emitter, Manager, PhysicalPosition, PhysicalSize, WebviewUrl, WebviewWindow,
    WebviewWindowBuilder,
};

const GADGET_WIDTH: f64 = 452.0;
const GADGET_BASE_HEIGHT: f64 = 86.0;
const GADGET_ALERT_HEIGHT: f64 = 222.0;
const CHECKIN_WIDTH: f64 = 460.0;
const CHECKIN_HEIGHT: f64 = 258.0;

fn unix_now_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

#[cfg(windows)]
fn to_win32_hwnd(win: &WebviewWindow) -> Option<windows::Win32::Foundation::HWND> {
    win.hwnd()
        .ok()
        .map(|h| windows::Win32::Foundation::HWND(h.0 as *mut std::ffi::c_void))
}

#[cfg(windows)]
fn configure_overlay_ex_style(win: &WebviewWindow, no_activate: bool) {
    use windows::Win32::UI::WindowsAndMessaging::{
        GetWindowLongW, SetWindowLongW, SetWindowPos, GWL_EXSTYLE, HWND_TOPMOST,
        SWP_FRAMECHANGED, SWP_NOACTIVATE, SWP_NOMOVE, SWP_NOOWNERZORDER, SWP_NOSIZE,
        WS_EX_APPWINDOW, WS_EX_NOACTIVATE, WS_EX_TOOLWINDOW, WS_EX_TOPMOST,
    };

    let Some(hwnd) = to_win32_hwnd(win) else {
        return;
    };
    unsafe {
        let mut ex = GetWindowLongW(hwnd, GWL_EXSTYLE);
        ex |= (WS_EX_TOPMOST.0 | WS_EX_TOOLWINDOW.0) as i32;
        ex &= !(WS_EX_APPWINDOW.0 as i32);
        if no_activate {
            ex |= WS_EX_NOACTIVATE.0 as i32;
        } else {
            ex &= !(WS_EX_NOACTIVATE.0 as i32);
        }
        SetWindowLongW(hwnd, GWL_EXSTYLE, ex);
        let _ = SetWindowPos(
            hwnd,
            HWND_TOPMOST,
            0,
            0,
            0,
            0,
            SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE | SWP_NOOWNERZORDER | SWP_FRAMECHANGED,
        );
    }
}

#[cfg(not(windows))]
fn configure_overlay_ex_style(_win: &WebviewWindow, _no_activate: bool) {}

#[cfg(windows)]
fn pin_window_topmost(win: &WebviewWindow, restore_and_show: bool, activate: bool) {
    use windows::Win32::UI::WindowsAndMessaging::{
        IsIconic, IsWindowVisible, SetForegroundWindow, SetWindowPos, ShowWindow, HWND_TOPMOST,
        SWP_NOACTIVATE, SWP_NOMOVE, SWP_NOOWNERZORDER, SWP_NOSIZE, SWP_SHOWWINDOW, SW_RESTORE,
        SW_SHOWNOACTIVATE,
    };

    let Some(hwnd) = to_win32_hwnd(win) else {
        return;
    };
    unsafe {
        if restore_and_show {
            if IsIconic(hwnd).as_bool() || !IsWindowVisible(hwnd).as_bool() {
                let _ = ShowWindow(hwnd, if activate { SW_RESTORE } else { SW_SHOWNOACTIVATE });
            }
        }
        let mut flags = SWP_NOMOVE | SWP_NOSIZE | SWP_NOOWNERZORDER;
        if restore_and_show {
            flags |= SWP_SHOWWINDOW;
        }
        if !activate {
            flags |= SWP_NOACTIVATE;
        }
        let _ = SetWindowPos(hwnd, HWND_TOPMOST, 0, 0, 0, 0, flags);
        if activate {
            let _ = SetForegroundWindow(hwnd);
        }
    }
}

#[cfg(not(windows))]
fn pin_window_topmost(win: &WebviewWindow, restore_and_show: bool, activate: bool) {
    if restore_and_show {
        let _ = win.show();
    }
    let _ = win.set_always_on_top(true);
    if activate {
        let _ = win.set_focus();
    }
}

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

fn primary_monitor_physical_bounds(app: &AppHandle) -> (i32, i32, u32, u32, f64) {
    let monitor = app
        .get_webview_window("main")
        .and_then(|w| w.primary_monitor().ok().flatten())
        .or_else(|| {
            app.get_webview_window("gadget")
                .and_then(|w| w.primary_monitor().ok().flatten())
        });

    if let Some(mon) = monitor {
        let scale = mon.scale_factor().max(0.5);
        let pos = mon.position();
        let size = mon.size();
        return (pos.x, pos.y, size.width, size.height, scale);
    }
    (0, 0, 1920, 1080, 1.0)
}

fn position_gadget_window(app: &AppHandle, win: &WebviewWindow, logical_height: f64) {
    let (mx, my, mw, _mh, scale) = primary_monitor_physical_bounds(app);
    let phys_w = (GADGET_WIDTH * scale).round().max(1.0) as u32;
    let phys_h = (logical_height * scale).round().max(1.0) as u32;
    let phys_x = mx + ((mw as i32 - phys_w as i32) / 2);
    let _ = win.set_size(PhysicalSize::new(phys_w, phys_h));
    let _ = win.set_position(PhysicalPosition::new(phys_x, my));
}

pub fn ensure_gadget_window(app: &AppHandle) {
    let state = app.state::<AppState>();
    if state.is_locked.load(Ordering::SeqCst) || state.is_quitting.load(Ordering::SeqCst) {
        return;
    }
    let enabled = state.flags.lock().unwrap().top_center_gadget_enabled;
    if !enabled {
        return;
    }

    state.allow_gadget_close.store(false, Ordering::SeqCst);

    let has_alert = state.gadget_has_alert.load(Ordering::SeqCst);
    let height = if has_alert {
        GADGET_ALERT_HEIGHT
    } else {
        GADGET_BASE_HEIGHT
    };

    if let Some(win) = app.get_webview_window("gadget") {
        position_gadget_window(app, &win, height);
        configure_overlay_ex_style(&win, true);
        pin_window_topmost(&win, true, false);
        return;
    }

    let (mx, my, mw, _mh, scale) = primary_monitor_physical_bounds(app);
    let lx = (mx as f64 / scale) + (((mw as f64 / scale) - GADGET_WIDTH) / 2.0).round();
    let ly = my as f64 / scale;

    if let Ok(win) = WebviewWindowBuilder::new(
        app,
        "gadget",
        WebviewUrl::App("desktop/gadget.html".into()),
    )
    .title("Rafiq Gadget")
    .inner_size(GADGET_WIDTH, height)
    .position(lx, ly)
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
        position_gadget_window(app, &win, height);
        configure_overlay_ex_style(&win, true);
        pin_window_topmost(&win, true, false);
        let _ = win.set_ignore_cursor_events(!has_alert);
    }
}

pub fn destroy_gadget_window(app: &AppHandle) {
    let state = app.state::<AppState>();
    state.gadget_expanded.store(false, Ordering::SeqCst);
    state.allow_gadget_close.store(true, Ordering::SeqCst);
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
        position_gadget_window(app, &win, GADGET_ALERT_HEIGHT);
        configure_overlay_ex_style(&win, true);
        pin_window_topmost(&win, true, false);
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
        position_gadget_window(app, &win, GADGET_BASE_HEIGHT);
        if !state.gadget_expanded.load(Ordering::SeqCst) {
            let _ = win.set_ignore_cursor_events(true);
        }
    }
}

fn position_checkin_window(app: &AppHandle, win: &WebviewWindow) {
    let (mx, my, mw, mh, scale) = primary_monitor_physical_bounds(app);
    let phys_w = (CHECKIN_WIDTH * scale).round().max(1.0) as u32;
    let phys_h = (CHECKIN_HEIGHT * scale).round().max(1.0) as u32;
    let phys_x = mx + ((mw as i32 - phys_w as i32) / 2);
    let phys_y = my + ((mh as i32 - phys_h as i32) / 2);
    let _ = win.set_size(PhysicalSize::new(phys_w, phys_h));
    let _ = win.set_position(PhysicalPosition::new(phys_x, phys_y));
}

pub fn show_checkin_window(app: &AppHandle, payload: serde_json::Value) {
    let state = app.state::<AppState>();
    if state.is_locked.load(Ordering::SeqCst) || state.is_quitting.load(Ordering::SeqCst) {
        return;
    }
    *state.active_checkin_payload.lock().unwrap() = Some(payload.clone());
    state.allow_checkin_close.store(false, Ordering::SeqCst);

    if let Some(win) = app.get_webview_window("checkin") {
        position_checkin_window(app, &win);
        configure_overlay_ex_style(&win, false);
        pin_window_topmost(&win, true, true);
        let _ = win.emit("rafiq:prayer-checkin-data", payload);
        return;
    }

    let (mx, my, mw, mh, scale) = primary_monitor_physical_bounds(app);
    let lx = (mx as f64 / scale) + (((mw as f64 / scale) - CHECKIN_WIDTH) / 2.0).round();
    let ly = (my as f64 / scale) + (((mh as f64 / scale) - CHECKIN_HEIGHT) / 2.0).round();

    if let Ok(win) = WebviewWindowBuilder::new(
        app,
        "checkin",
        WebviewUrl::App("desktop/checkin.html".into()),
    )
    .title("Rafiq Check-In")
    .inner_size(CHECKIN_WIDTH, CHECKIN_HEIGHT)
    .position(lx, ly)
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
        position_checkin_window(app, &win);
        configure_overlay_ex_style(&win, false);
        pin_window_topmost(&win, true, true);
        let _ = win.emit("rafiq:prayer-checkin-data", payload);
    }
}

pub fn hide_checkin_window(app: &AppHandle) {
    let state = app.state::<AppState>();
    *state.active_checkin_payload.lock().unwrap() = None;
    state.allow_checkin_close.store(true, Ordering::SeqCst);
    if let Some(win) = app.get_webview_window("checkin") {
        let _ = win.close();
    }
}

pub fn schedule_checkin_reminder(
    app: &AppHandle,
    fire_at_ms: Option<u64>,
    payload: Option<serde_json::Value>,
) {
    let state = app.state::<AppState>();
    *state.scheduled_checkin_at_ms.lock().unwrap() = fire_at_ms;
    *state.staged_checkin_payload.lock().unwrap() = payload;
}

pub fn schedule_next_lock(app: &AppHandle, lock_at_ms: Option<u64>) {
    let state = app.state::<AppState>();
    *state.scheduled_next_lock_at_ms.lock().unwrap() = lock_at_ms;
}

pub fn replay_overlay_state(app: &AppHandle, kind: &str) -> serde_json::Value {
    let state = app.state::<AppState>();
    match kind {
        "gadget" => {
            let data = state.last_gadget_payload.lock().unwrap().clone();
            let alert = state.active_alert_payload.lock().unwrap().clone();
            let expanded = state.gadget_expanded.load(Ordering::SeqCst) || alert.is_some();
            if let Some(win) = app.get_webview_window("gadget") {
                if let Some(ref d) = data {
                    let _ = win.emit("rafiq:gadget-data", d.clone());
                }
                let _ = win.emit("rafiq:gadget-state", serde_json::json!({ "expanded": expanded }));
                if let Some(ref a) = alert {
                    let _ = win.emit("rafiq:gadget-alert", a.clone());
                }
            }
            serde_json::json!({
                "data": data,
                "alert": alert,
                "expanded": expanded,
            })
        }
        "checkin" => {
            let data = state.active_checkin_payload.lock().unwrap().clone();
            if let Some(win) = app.get_webview_window("checkin") {
                if let Some(ref d) = data {
                    let _ = win.emit("rafiq:prayer-checkin-data", d.clone());
                }
            }
            serde_json::json!({
                "data": data,
            })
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
            payload
        }
        _ => serde_json::Value::Null,
    }
}

fn spawn_secondary_lock_windows(app: &AppHandle) {
    let state = app.state::<AppState>();
    let flags = state.flags.lock().unwrap().clone();
    if !flags.cover_all_monitors_windows {
        return;
    }
    state.allow_secondary_close.store(false, Ordering::SeqCst);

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
        if let Ok(win) = WebviewWindowBuilder::new(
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
        .build()
        {
            let _ = win.set_position(PhysicalPosition::new(pos.x, pos.y));
            let _ = win.set_size(PhysicalSize::new(size.width, size.height));
            configure_overlay_ex_style(&win, false);
            pin_window_topmost(&win, true, false);
        }
    }
}

fn close_secondary_lock_windows(app: &AppHandle) {
    let state = app.state::<AppState>();
    state.allow_secondary_close.store(true, Ordering::SeqCst);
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

    *state.scheduled_checkin_at_ms.lock().unwrap() = None;
    *state.staged_checkin_payload.lock().unwrap() = None;
    *state.scheduled_next_lock_at_ms.lock().unwrap() = None;
    *state.pending_audio_restore.lock().unwrap() = None;

    hide_checkin_window(app);
    hide_gadget_alert(app);
    destroy_gadget_window(app);

    if let Some(main_win) = app.get_webview_window("main") {
        let _ = main_win.show();
        let _ = main_win.unminimize();
        let _ = main_win.set_always_on_top(true);
        let _ = main_win.set_fullscreen(true);
        pin_window_topmost(&main_win, true, true);
        let _ = app.emit("rafiq:window-visibility", true);
    }

    spawn_secondary_lock_windows(app);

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
                thread::sleep(Duration::from_millis(3000));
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

pub fn start_gadget_hover_watcher(app: AppHandle) {
    thread::spawn(move || {
        let mut last_zorder_check = Instant::now();
        let mut last_monitor_sig: Option<(i32, i32, u32, u32)> = None;

        loop {
            let state = app.state::<AppState>();
            if state.is_quitting.load(Ordering::SeqCst) {
                break;
            }

            let locked = state.is_locked.load(Ordering::SeqCst);
            let now_ms = unix_now_ms();

            if !locked {
                let due_checkin: Option<Option<serde_json::Value>> = {
                    let mut fire_guard = state.scheduled_checkin_at_ms.lock().unwrap();
                    if let Some(fire_at) = *fire_guard {
                        if now_ms >= fire_at {
                            *fire_guard = None;
                            let staged = state.staged_checkin_payload.lock().unwrap().clone();
                            Some(staged)
                        } else {
                            None
                        }
                    } else {
                        None
                    }
                };

                if let Some(maybe_payload) = due_checkin {
                    let already_open = state.active_checkin_payload.lock().unwrap().is_some();
                    if !already_open {
                        if let Some(payload) = maybe_payload {
                            show_checkin_window(&app, payload);
                        }
                    }
                    let _ = app.emit("rafiq:checkin-timer-due", now_ms);
                }

                let lock_due = {
                    let mut lock_guard = state.scheduled_next_lock_at_ms.lock().unwrap();
                    if let Some(lock_at) = *lock_guard {
                        if now_ms >= lock_at {
                            *lock_guard = None;
                            true
                        } else {
                            false
                        }
                    } else {
                        false
                    }
                };

                if lock_due {
                    let _ = app.emit("rafiq:lock-timer-due", now_ms);
                }
            }

            let has_alert = state.gadget_has_alert.load(Ordering::SeqCst);
            let currently_expanded = state.gadget_expanded.load(Ordering::SeqCst);
            let enabled = state.flags.lock().unwrap().top_center_gadget_enabled;

            let z_interval = if locked {
                Duration::from_millis(900)
            } else if currently_expanded || has_alert {
                Duration::from_millis(550)
            } else {
                Duration::from_millis(1600)
            };

            if last_zorder_check.elapsed() >= z_interval {
                last_zorder_check = Instant::now();

                if locked {
                    if let Some(main_win) = app.get_webview_window("main") {
                        pin_window_topmost(&main_win, true, false);
                    }
                    for (label, win) in app.webview_windows() {
                        if label.starts_with("secondary-lock-") {
                            pin_window_topmost(&win, true, false);
                        }
                    }
                } else {
                    if enabled {
                        let (mx, my, mw, mh, _scale) = primary_monitor_physical_bounds(&app);
                        let sig = (mx, my, mw, mh);
                        let monitor_changed = last_monitor_sig != Some(sig);
                        if monitor_changed {
                            last_monitor_sig = Some(sig);
                        }

                        if let Some(gadget_win) = app.get_webview_window("gadget") {
                            if monitor_changed {
                                let h = if has_alert {
                                    GADGET_ALERT_HEIGHT
                                } else {
                                    GADGET_BASE_HEIGHT
                                };
                                position_gadget_window(&app, &gadget_win, h);
                            }
                            pin_window_topmost(&gadget_win, true, false);
                        } else {
                            ensure_gadget_window(&app);
                        }
                    }

                    if state.active_checkin_payload.lock().unwrap().is_some() {
                        if let Some(checkin_win) = app.get_webview_window("checkin") {
                            pin_window_topmost(&checkin_win, true, false);
                        }
                    }

                    audio_mixer::poll_pending_restores(&state);
                }
            }

            if locked || !enabled || has_alert {
                thread::sleep(Duration::from_millis(240));
                continue;
            }

            let sleep_ms = if currently_expanded { 75 } else { 130 };

            if let (Some(gadget_win), Some((cx, cy))) =
                (app.get_webview_window("gadget"), get_cursor_physical_pos())
            {
                let (mpos_x, mpos_y, msize_w, _msize_h, scale) =
                    primary_monitor_physical_bounds(&app);

                let rel_x = (cx - mpos_x) as f64 / scale;
                let rel_y = (cy - mpos_y) as f64 / scale;
                let mon_w = msize_w as f64 / scale;

                let center_x = mon_w / 2.0;
                let should_expand = if currently_expanded {
                    (rel_x - center_x).abs() <= (GADGET_WIDTH / 2.0 + 18.0)
                        && rel_y >= -2.0
                        && rel_y <= (GADGET_BASE_HEIGHT + 16.0)
                } else {
                    (rel_x - center_x).abs() <= 96.0 && rel_y >= 0.0 && rel_y <= 10.0
                };

                if should_expand != currently_expanded {
                    state.gadget_expanded.store(should_expand, Ordering::SeqCst);
                    if should_expand {
                        configure_overlay_ex_style(&gadget_win, true);
                        pin_window_topmost(&gadget_win, true, false);
                    }
                    let _ = gadget_win.set_ignore_cursor_events(!should_expand);
                    let _ = gadget_win.emit(
                        "rafiq:gadget-state",
                        serde_json::json!({ "expanded": should_expand }),
                    );
                    let _ = app.emit("rafiq:gadget-expanded", should_expand);
                }
            }

            thread::sleep(Duration::from_millis(sleep_ms));
        }
    });
}
