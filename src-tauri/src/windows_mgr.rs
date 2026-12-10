
use crate::audio_mixer;
use crate::state::AppState;
use parking_lot::Mutex;
use serde::Deserialize;
use std::sync::atomic::Ordering;
use std::sync::OnceLock;
use std::thread;
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};
use tauri::{
    AppHandle, Emitter, Manager, PhysicalPosition, PhysicalSize, WebviewUrl, WebviewWindow,
    WebviewWindowBuilder,
};

const GADGET_WIDTH: f64 = 452.0;
const GADGET_BASE_HEIGHT: f64 = 86.0;
const GADGET_ALERT_HEIGHT: f64 = 222.0;
const CHECKIN_WIDTH: f64 = 476.0;
const CHECKIN_HEIGHT: f64 = 296.0;

#[derive(Debug, Clone, Copy, Default, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CheckInRectCss {
    pub left: f64,
    pub top: f64,
    pub right: f64,
    pub bottom: f64,
}

#[derive(Debug, Clone, Copy, Default, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CheckInHitboxesInput {
    pub yes: CheckInRectCss,
    pub no: CheckInRectCss,
}

#[cfg(windows)]
const WM_MOUSELEAVE_MSG: u32 = 0x02A3;

#[cfg(windows)]
static CHECKIN_HIT_APP: OnceLock<AppHandle> = OnceLock::new();
#[cfg(windows)]
static CHECKIN_HIT_CLASS_REGISTERED: OnceLock<bool> = OnceLock::new();
#[cfg(windows)]
static CHECKIN_HIT_HWND: Mutex<isize> = Mutex::new(0);
#[cfg(windows)]
static CHECKIN_HITBOXES: Mutex<(CheckInHitboxesInput, f64)> = Mutex::new((
    CheckInHitboxesInput {
        yes: CheckInRectCss {
            left: 162.0,
            top: 200.0,
            right: 446.0,
            bottom: 262.0,
        },
        no: CheckInRectCss {
            left: 30.0,
            top: 200.0,
            right: 150.0,
            bottom: 262.0,
        },
    },
    1.0,
));
#[cfg(windows)]
static CHECKIN_HOVER_BTN: Mutex<u8> = Mutex::new(0);
#[cfg(windows)]
static CHECKIN_PRESSED_BTN: Mutex<u8> = Mutex::new(0);

pub fn update_checkin_hitboxes(hitboxes: CheckInHitboxesInput) {
    #[cfg(windows)]
    {
        let mut guard = CHECKIN_HITBOXES.lock();
        guard.0 = hitboxes;
    }
    #[cfg(not(windows))]
    {
        let _ = hitboxes;
    }
}

#[cfg(windows)]
fn hit_test_checkin_button_win32(client_x: i32, client_y: i32) -> u8 {
    let (boxes, scale) = *CHECKIN_HITBOXES.lock();
    let s = if scale.is_finite() && scale > 0.25 { scale } else { 1.0 };
    let cx = (client_x as f64) / s;
    let cy = (client_y as f64) / s;
    let pad = 2.0;
    if cx >= boxes.yes.left - pad
        && cx <= boxes.yes.right + pad
        && cy >= boxes.yes.top - pad
        && cy <= boxes.yes.bottom + pad
    {
        return 1;
    }
    if cx >= boxes.no.left - pad
        && cx <= boxes.no.right + pad
        && cy >= boxes.no.top - pad
        && cy <= boxes.no.bottom + pad
    {
        return 2;
    }
    0
}

#[cfg(windows)]
fn emit_checkin_overlay_state(event_name: &str, value: Option<&str>) {
    if let Some(app) = CHECKIN_HIT_APP.get() {
        if let Some(win) = app.get_webview_window("checkin") {
            let payload = match value {
                Some(v) => serde_json::Value::String(v.to_string()),
                None => serde_json::Value::Null,
            };
            let _ = win.emit(event_name, payload);
        }
    }
}

#[cfg(windows)]
fn hide_checkin_hit_window_on_ui() {
    use windows::Win32::Foundation::HWND;
    use windows::Win32::UI::WindowsAndMessaging::{ShowWindow, SW_HIDE};

    *CHECKIN_HOVER_BTN.lock() = 0;
    *CHECKIN_PRESSED_BTN.lock() = 0;
    let raw = *CHECKIN_HIT_HWND.lock();
    if raw != 0 {
        unsafe {
            let _ = ShowWindow(HWND(raw as *mut std::ffi::c_void), SW_HIDE);
        }
    }
}

#[cfg(not(windows))]
fn hide_checkin_hit_window_on_ui() {}

#[cfg(windows)]
fn dispatch_checkin_hit_answer_win32(answer: &str) {
    hide_checkin_hit_window_on_ui();
    let Some(app) = CHECKIN_HIT_APP.get() else {
        return;
    };
    let state = app.state::<AppState>();
    let payload_opt = state.active_checkin_payload.lock().take();
    if let Some(win) = app.get_webview_window("checkin") {
        let _ = win.emit("rafiq:checkin-hover", serde_json::Value::Null);
        let _ = win.emit("rafiq:checkin-active", serde_json::Value::Null);
        let _ = win.emit("rafiq:prayer-checkin-data", serde_json::Value::Null);
        hide_overlay_win32_keep_webview_visible(&win);
    }
    if let Some(payload) = payload_opt {
        let prayer_id = payload
            .get("prayerId")
            .and_then(|v| v.as_str())
            .unwrap_or("")
            .to_string();
        let date_key = payload
            .get("dateKey")
            .and_then(|v| v.as_str())
            .unwrap_or("")
            .to_string();
        if !prayer_id.is_empty() && !date_key.is_empty() {
            let response = serde_json::json!({
                "prayerId": prayer_id,
                "dateKey": date_key,
                "answer": answer,
            });
            if let Err(err) = app.emit("rafiq:prayer-checkin-response", response) {
                state.diagnostics.record_error(
                    Some(app),
                    "windows_mgr",
                    "checkin.hit_emit_response",
                    err.to_string(),
                    None,
                );
            }
        }
    }
}

#[cfg(windows)]
unsafe extern "system" fn checkin_hit_wnd_proc(
    hwnd: windows::Win32::Foundation::HWND,
    umsg: u32,
    wparam: windows::Win32::Foundation::WPARAM,
    lparam: windows::Win32::Foundation::LPARAM,
) -> windows::Win32::Foundation::LRESULT {
    use windows::Win32::Foundation::{LRESULT, POINT};
    use windows::Win32::Graphics::Gdi::ScreenToClient;
    use windows::Win32::UI::Input::KeyboardAndMouse::{
        TrackMouseEvent, TME_LEAVE, TRACKMOUSEEVENT,
    };
    use windows::Win32::UI::WindowsAndMessaging::{
        DefWindowProcW, GetCursorPos, LoadCursorW, SetCursor, IDC_ARROW, IDC_HAND, MA_NOACTIVATE,
        WM_ACTIVATE, WM_LBUTTONDOWN, WM_LBUTTONUP, WM_MOUSEACTIVATE, WM_MOUSEMOVE, WM_NCACTIVATE,
        WM_SETCURSOR,
    };

    match umsg {
        WM_MOUSEACTIVATE => LRESULT(MA_NOACTIVATE as isize),
        WM_ACTIVATE | WM_NCACTIVATE => LRESULT(0),
        WM_SETCURSOR => {
            let mut pt = POINT::default();
            let btn = if GetCursorPos(&mut pt).is_ok() && ScreenToClient(hwnd, &mut pt).as_bool() {
                hit_test_checkin_button_win32(pt.x, pt.y)
            } else {
                *CHECKIN_HOVER_BTN.lock()
            };
            let cursor_id = if btn == 1 || btn == 2 {
                IDC_HAND
            } else {
                IDC_ARROW
            };
            if let Ok(cur) = LoadCursorW(None, cursor_id) {
                let _ = SetCursor(Some(cur));
            }
            LRESULT(1)
        }
        WM_MOUSEMOVE => {
            let mut tme = TRACKMOUSEEVENT {
                cbSize: std::mem::size_of::<TRACKMOUSEEVENT>() as u32,
                dwFlags: TME_LEAVE,
                hwndTrack: hwnd,
                dwHoverTime: 0,
            };
            let _ = TrackMouseEvent(&mut tme);
            let x = (lparam.0 & 0xFFFF) as i16 as i32;
            let y = ((lparam.0 >> 16) & 0xFFFF) as i16 as i32;
            let btn = hit_test_checkin_button_win32(x, y);
            let changed = {
                let mut g = CHECKIN_HOVER_BTN.lock();
                if *g != btn {
                    *g = btn;
                    true
                } else {
                    false
                }
            };
            if changed {
                let label = match btn {
                    1 => Some("yes"),
                    2 => Some("no"),
                    _ => None,
                };
                emit_checkin_overlay_state("rafiq:checkin-hover", label);
            }
            LRESULT(0)
        }
        WM_MOUSELEAVE_MSG => {
            *CHECKIN_HOVER_BTN.lock() = 0;
            *CHECKIN_PRESSED_BTN.lock() = 0;
            emit_checkin_overlay_state("rafiq:checkin-hover", None);
            emit_checkin_overlay_state("rafiq:checkin-active", None);
            LRESULT(0)
        }
        WM_LBUTTONDOWN => {
            let x = (lparam.0 & 0xFFFF) as i16 as i32;
            let y = ((lparam.0 >> 16) & 0xFFFF) as i16 as i32;
            let btn = hit_test_checkin_button_win32(x, y);
            *CHECKIN_PRESSED_BTN.lock() = btn;
            let label = match btn {
                1 => Some("yes"),
                2 => Some("no"),
                _ => None,
            };
            emit_checkin_overlay_state("rafiq:checkin-active", label);
            LRESULT(0)
        }
        WM_LBUTTONUP => {
            let pressed = {
                let mut g = CHECKIN_PRESSED_BTN.lock();
                let prev = *g;
                *g = 0;
                prev
            };
            emit_checkin_overlay_state("rafiq:checkin-active", None);
            let x = (lparam.0 & 0xFFFF) as i16 as i32;
            let y = ((lparam.0 >> 16) & 0xFFFF) as i16 as i32;
            let btn = hit_test_checkin_button_win32(x, y);
            if btn != 0 && btn == pressed {
                let answer = if btn == 1 { "prayed" } else { "not-yet" };
                dispatch_checkin_hit_answer_win32(answer);
            }
            LRESULT(0)
        }
        _ => DefWindowProcW(hwnd, umsg, wparam, lparam),
    }
}

#[cfg(windows)]
fn ensure_checkin_hit_window_on_ui(app: &AppHandle) -> Option<windows::Win32::Foundation::HWND> {
    use windows::core::w;
    use windows::Win32::Foundation::{COLORREF, HINSTANCE, HWND};
    use windows::Win32::Graphics::Gdi::{GetStockObject, BLACK_BRUSH, HBRUSH};
    use windows::Win32::System::LibraryLoader::GetModuleHandleW;
    use windows::Win32::UI::WindowsAndMessaging::{
        CreateWindowExW, LoadCursorW, RegisterClassW, SetLayeredWindowAttributes, ShowWindow,
        IDC_ARROW, LWA_ALPHA, SW_HIDE, WNDCLASSW, WS_EX_LAYERED, WS_EX_NOACTIVATE,
        WS_EX_TOOLWINDOW, WS_EX_TOPMOST, WS_POPUP,
    };

    let _ = CHECKIN_HIT_APP.set(app.clone());

    {
        let existing = *CHECKIN_HIT_HWND.lock();
        if existing != 0 {
            return Some(HWND(existing as *mut std::ffi::c_void));
        }
    }

    unsafe {
        let hinstance = GetModuleHandleW(None)
            .map(|m| HINSTANCE(m.0))
            .unwrap_or_default();
        let class_name = w!("RafiqCheckInHitLayer");

        CHECKIN_HIT_CLASS_REGISTERED.get_or_init(|| {
            let wc = WNDCLASSW {
                lpfnWndProc: Some(checkin_hit_wnd_proc),
                hInstance: hinstance,
                hCursor: LoadCursorW(None, IDC_ARROW).unwrap_or_default(),
                hbrBackground: HBRUSH(GetStockObject(BLACK_BRUSH).0),
                lpszClassName: class_name,
                ..Default::default()
            };
            RegisterClassW(&wc) != 0
        });

        match CreateWindowExW(
            WS_EX_NOACTIVATE | WS_EX_TOOLWINDOW | WS_EX_TOPMOST | WS_EX_LAYERED,
            class_name,
            w!("Rafiq CheckIn HitLayer"),
            WS_POPUP,
            0,
            0,
            1,
            1,
            None,
            None,
            Some(hinstance),
            None,
        ) {
            Ok(hwnd) => {
                let _ = SetLayeredWindowAttributes(hwnd, COLORREF(0), 1, LWA_ALPHA);
                let _ = ShowWindow(hwnd, SW_HIDE);
                *CHECKIN_HIT_HWND.lock() = hwnd.0 as isize;
                Some(hwnd)
            }
            Err(e) => {
                let st = app.state::<AppState>();
                st.diagnostics.record_error(
                    Some(app),
                    "windows_mgr",
                    "checkin_hit.CreateWindowExW",
                    format!("Failed creating check-in hit layer: {}", e),
                    Some(format!("0x{:08X}", e.code().0 as u32)),
                );
                None
            }
        }
    }
}

#[cfg(windows)]
fn position_checkin_hit_window_on_ui(
    app: &AppHandle,
    phys_x: i32,
    phys_y: i32,
    phys_w: u32,
    phys_h: u32,
    scale: f64,
    ensure_visible: bool,
) {
    use windows::Win32::UI::WindowsAndMessaging::{
        SetWindowPos, ShowWindow, HWND_TOPMOST, SWP_NOACTIVATE, SWP_NOOWNERZORDER, SWP_SHOWWINDOW,
        SW_SHOWNOACTIVATE,
    };

    CHECKIN_HITBOXES.lock().1 = scale;
    let Some(hit_hwnd) = ensure_checkin_hit_window_on_ui(app) else {
        return;
    };
    let mut flags = SWP_NOACTIVATE | SWP_NOOWNERZORDER;
    if ensure_visible {
        flags |= SWP_SHOWWINDOW;
    }
    unsafe {
        let _ = SetWindowPos(
            hit_hwnd,
            Some(HWND_TOPMOST),
            phys_x,
            phys_y,
            phys_w as i32,
            phys_h as i32,
            flags,
        );
        if ensure_visible {
            let _ = ShowWindow(hit_hwnd, SW_SHOWNOACTIVATE);
        }
    }
}

#[cfg(windows)]
fn pin_checkin_hit_window_topmost_on_ui(app: &AppHandle) {
    use windows::Win32::UI::WindowsAndMessaging::{
        SetWindowPos, ShowWindow, HWND_TOPMOST, SWP_NOACTIVATE, SWP_NOMOVE, SWP_NOOWNERZORDER,
        SWP_NOSIZE, SWP_SHOWWINDOW, SW_SHOWNOACTIVATE,
    };

    let Some(hit_hwnd) = ensure_checkin_hit_window_on_ui(app) else {
        return;
    };
    unsafe {
        let _ = SetWindowPos(
            hit_hwnd,
            Some(HWND_TOPMOST),
            0,
            0,
            0,
            0,
            SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE | SWP_NOOWNERZORDER | SWP_SHOWWINDOW,
        );
        let _ = ShowWindow(hit_hwnd, SW_SHOWNOACTIVATE);
    }
}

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
pub fn set_lock_execution_state(active: bool) {
    use windows::Win32::System::Power::{
        SetThreadExecutionState, ES_CONTINUOUS, ES_DISPLAY_REQUIRED, ES_SYSTEM_REQUIRED,
    };

    unsafe {
        if active {
            let _ = SetThreadExecutionState(
                ES_CONTINUOUS | ES_SYSTEM_REQUIRED | ES_DISPLAY_REQUIRED,
            );
        } else {
            let _ = SetThreadExecutionState(ES_CONTINUOUS);
        }
    }
}

#[cfg(not(windows))]
pub fn set_lock_execution_state(_active: bool) {}

pub fn clear_lock_execution_state() {
    set_lock_execution_state(false);
}

#[cfg(windows)]
fn apply_win11_overlay_dwm(win: &WebviewWindow) {
    use windows::core::BOOL;
    use windows::Win32::Graphics::Dwm::{
        DwmSetWindowAttribute, DWMWCP_DONOTROUND, DWMWA_BORDER_COLOR,
        DWMWA_TRANSITIONS_FORCEDISABLED, DWMWA_WINDOW_CORNER_PREFERENCE,
        DWM_WINDOW_CORNER_PREFERENCE,
    };

    let Some(hwnd) = to_win32_hwnd(win) else {
        return;
    };
    unsafe {
        let corner: DWM_WINDOW_CORNER_PREFERENCE = DWMWCP_DONOTROUND;
        let _ = DwmSetWindowAttribute(
            hwnd,
            DWMWA_WINDOW_CORNER_PREFERENCE,
            &corner as *const DWM_WINDOW_CORNER_PREFERENCE as *const std::ffi::c_void,
            std::mem::size_of::<DWM_WINDOW_CORNER_PREFERENCE>() as u32,
        );
        let no_border: u32 = 0xFFFF_FFFE;
        let _ = DwmSetWindowAttribute(
            hwnd,
            DWMWA_BORDER_COLOR,
            &no_border as *const u32 as *const std::ffi::c_void,
            std::mem::size_of::<u32>() as u32,
        );
        let disable_transitions = BOOL::from(true);
        let _ = DwmSetWindowAttribute(
            hwnd,
            DWMWA_TRANSITIONS_FORCEDISABLED,
            &disable_transitions as *const BOOL as *const std::ffi::c_void,
            std::mem::size_of::<BOOL>() as u32,
        );
    }
}

#[cfg(not(windows))]
fn apply_win11_overlay_dwm(_win: &WebviewWindow) {}

#[cfg(windows)]
pub fn apply_win11_main_theme(app: &AppHandle, dark: bool) {
    let app_clone = app.clone();
    let _ = app.run_on_main_thread(move || {
        use windows::core::BOOL;
        use windows::Win32::Graphics::Dwm::{DwmSetWindowAttribute, DWMWA_USE_IMMERSIVE_DARK_MODE};

        if let Some(win) = app_clone.get_webview_window("main") {
            if let Some(hwnd) = to_win32_hwnd(&win) {
                let dark_val = BOOL::from(dark);
                unsafe {
                    let _ = DwmSetWindowAttribute(
                        hwnd,
                        DWMWA_USE_IMMERSIVE_DARK_MODE,
                        &dark_val as *const BOOL as *const std::ffi::c_void,
                        std::mem::size_of::<BOOL>() as u32,
                    );
                }
            }
        }
    });
}

#[cfg(not(windows))]
pub fn apply_win11_main_theme(_app: &AppHandle, _dark: bool) {}

#[cfg(windows)]
const NO_ACTIVATE_SUBCLASS_ID: usize = 0x5241_4651;

#[cfg(windows)]
unsafe extern "system" fn no_activate_subclass_proc(
    hwnd: windows::Win32::Foundation::HWND,
    umsg: u32,
    wparam: windows::Win32::Foundation::WPARAM,
    lparam: windows::Win32::Foundation::LPARAM,
    _uidsubclass: usize,
    _dwrefdata: usize,
) -> windows::Win32::Foundation::LRESULT {
    use windows::Win32::Foundation::LRESULT;
    use windows::Win32::UI::Shell::DefSubclassProc;
    use windows::Win32::UI::WindowsAndMessaging::{MA_NOACTIVATE, WM_MOUSEACTIVATE};

    if umsg == WM_MOUSEACTIVATE {
        return LRESULT(MA_NOACTIVATE as isize);
    }
    DefSubclassProc(hwnd, umsg, wparam, lparam)
}

#[cfg(windows)]
fn install_no_activate_subclass(win: &WebviewWindow) {
    use windows::Win32::UI::Shell::SetWindowSubclass;

    if let Some(hwnd) = to_win32_hwnd(win) {
        unsafe {
            let _ = SetWindowSubclass(
                hwnd,
                Some(no_activate_subclass_proc),
                NO_ACTIVATE_SUBCLASS_ID,
                0,
            );
        }
    }
}

#[cfg(not(windows))]
fn install_no_activate_subclass(_win: &WebviewWindow) {}

#[cfg(windows)]
fn show_overlay_no_activate_win32(win: &WebviewWindow) {
    use windows::Win32::UI::WindowsAndMessaging::{ShowWindow, SW_SHOWNOACTIVATE};

    if let Some(hwnd) = to_win32_hwnd(win) {
        unsafe {
            let _ = ShowWindow(hwnd, SW_SHOWNOACTIVATE);
        }
    }
}

#[cfg(not(windows))]
fn show_overlay_no_activate_win32(win: &WebviewWindow) {
    let _ = win.show();
}

#[cfg(windows)]
fn hide_overlay_win32_keep_webview_visible(win: &WebviewWindow) {
    use windows::Win32::UI::WindowsAndMessaging::{ShowWindow, SW_HIDE};

    if let Some(hwnd) = to_win32_hwnd(win) {
        unsafe {
            let _ = ShowWindow(hwnd, SW_HIDE);
        }
    }
}

#[cfg(not(windows))]
fn hide_overlay_win32_keep_webview_visible(win: &WebviewWindow) {
    let _ = win.hide();
}

#[cfg(windows)]
fn configure_overlay_ex_style(app: &AppHandle, win: &WebviewWindow, no_activate: bool) {
    use windows::Win32::Foundation::{GetLastError, SetLastError, ERROR_SUCCESS, WIN32_ERROR};
    use windows::Win32::UI::WindowsAndMessaging::{
        GetWindowLongW, SetWindowLongW, SetWindowPos, GWL_EXSTYLE, HWND_TOPMOST,
        SWP_FRAMECHANGED, SWP_NOACTIVATE, SWP_NOMOVE, SWP_NOOWNERZORDER, SWP_NOSIZE,
        WS_EX_APPWINDOW, WS_EX_NOACTIVATE, WS_EX_TOOLWINDOW, WS_EX_TOPMOST,
    };

    let Some(hwnd) = to_win32_hwnd(win) else {
        return;
    };
    apply_win11_overlay_dwm(win);
    if no_activate {
        install_no_activate_subclass(win);
    }
    unsafe {
        let orig = GetWindowLongW(hwnd, GWL_EXSTYLE);
        let mut ex = orig;
        ex |= (WS_EX_TOPMOST.0 | WS_EX_TOOLWINDOW.0) as i32;
        ex &= !(WS_EX_APPWINDOW.0 as i32);
        if no_activate {
            ex |= WS_EX_NOACTIVATE.0 as i32;
        } else {
            ex &= !(WS_EX_NOACTIVATE.0 as i32);
        }
        if ex != orig {
            SetLastError(WIN32_ERROR(0));
            let prev = SetWindowLongW(hwnd, GWL_EXSTYLE, ex);
            if prev == 0 {
                let err = GetLastError();
                if err != ERROR_SUCCESS {
                    let st = app.state::<AppState>();
                    st.diagnostics.record_error(
                        Some(app),
                        "windows_mgr",
                        "SetWindowLongW(GWL_EXSTYLE)",
                        format!("Failed to apply overlay window style for '{}'", win.label()),
                        Some(format!("WIN32_{}", err.0)),
                    );
                }
            }
            if let Err(e) = SetWindowPos(
                hwnd,
                Some(HWND_TOPMOST),
                0,
                0,
                0,
                0,
                SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE | SWP_NOOWNERZORDER | SWP_FRAMECHANGED,
            ) {
                let st = app.state::<AppState>();
                st.diagnostics.record_error(
                    Some(app),
                    "windows_mgr",
                    "SetWindowPos(FRAMECHANGED)",
                    format!("Failed updating overlay frame for '{}': {}", win.label(), e),
                    Some(format!("0x{:08X}", e.code().0 as u32)),
                );
            }
        }
    }
}

#[cfg(not(windows))]
fn configure_overlay_ex_style(_app: &AppHandle, _win: &WebviewWindow, _no_activate: bool) {}

#[cfg(windows)]
fn is_d3d_fullscreen_active_win32() -> bool {
    use windows::Win32::UI::Shell::{
        SHQueryUserNotificationState, QUNS_RUNNING_D3D_FULL_SCREEN,
    };

    unsafe {
        SHQueryUserNotificationState()
            .map(|s| s == QUNS_RUNNING_D3D_FULL_SCREEN)
            .unwrap_or(false)
    }
}

#[cfg(windows)]
fn is_shell_or_self_window_win32(
    target: windows::Win32::Foundation::HWND,
    our_hwnd: windows::Win32::Foundation::HWND,
) -> bool {
    use windows::Win32::UI::WindowsAndMessaging::{GetClassNameW, GetWindowThreadProcessId};

    if target.0.is_null() || target == our_hwnd {
        return true;
    }
    unsafe {
        let mut pid: u32 = 0;
        GetWindowThreadProcessId(target, Some(&mut pid));
        if pid == 0 || pid == std::process::id() {
            return true;
        }
        let mut cls_buf = [0u16; 128];
        let len = GetClassNameW(target, &mut cls_buf);
        if len > 0 {
            let cls = String::from_utf16_lossy(&cls_buf[..len as usize]);
            if matches!(
                cls.as_str(),
                "Progman"
                    | "WorkerW"
                    | "Shell_TrayWnd"
                    | "Shell_SecondaryTrayWnd"
                    | "DV2ControlHost"
                    | "Windows.UI.Core.CoreWindow"
            ) {
                return true;
            }
        }
    }
    false
}

#[cfg(windows)]
fn is_window_blocking_fullscreen_win32(
    target: windows::Win32::Foundation::HWND,
    our_hwnd: windows::Win32::Foundation::HWND,
    mx: i32,
    my: i32,
    mw: u32,
    mh: u32,
) -> bool {
    use windows::Win32::Foundation::RECT;
    use windows::Win32::UI::WindowsAndMessaging::{
        GetWindowLongW, GetWindowRect, GWL_EXSTYLE, WS_EX_TOPMOST,
    };

    if is_shell_or_self_window_win32(target, our_hwnd) {
        return false;
    }
    if is_d3d_fullscreen_active_win32() {
        return true;
    }
    unsafe {
        let mut r = RECT::default();
        if GetWindowRect(target, &mut r).is_ok() {
            let rw = r.right - r.left;
            let rh = r.bottom - r.top;
            let covers_monitor = rw >= ((mw as i32) * 90) / 100
                && rh >= ((mh as i32) * 90) / 100
                && (r.left - mx).abs() <= 48
                && (r.top - my).abs() <= 48;
            if covers_monitor {
                return true;
            }
            let ex = GetWindowLongW(target, GWL_EXSTYLE);
            if (ex & (WS_EX_TOPMOST.0 as i32)) != 0 && rw >= ((mw as i32) * 50) / 100 {
                return true;
            }
        }
    }
    false
}

#[cfg(windows)]
fn bounce_window_topmost_rect_win32(
    hwnd: windows::Win32::Foundation::HWND,
    x: i32,
    y: i32,
    w: u32,
    h: u32,
    activate: bool,
) {
    use windows::Win32::UI::WindowsAndMessaging::{
        SetWindowPos, HWND_NOTOPMOST, HWND_TOPMOST, SWP_FRAMECHANGED, SWP_NOACTIVATE,
        SWP_NOOWNERZORDER, SWP_SHOWWINDOW,
    };

    unsafe {
        let _ = SetWindowPos(
            hwnd,
            Some(HWND_NOTOPMOST),
            x,
            y,
            w as i32,
            h as i32,
            SWP_NOOWNERZORDER | SWP_NOACTIVATE,
        );
        let mut flags = SWP_NOOWNERZORDER | SWP_SHOWWINDOW | SWP_FRAMECHANGED;
        if !activate {
            flags |= SWP_NOACTIVATE;
        }
        let _ = SetWindowPos(hwnd, Some(HWND_TOPMOST), x, y, w as i32, h as i32, flags);
    }
}

#[cfg(windows)]
fn activate_topmost_window_win11(hwnd: windows::Win32::Foundation::HWND) {
    use windows::Win32::System::Threading::{AttachThreadInput, GetCurrentThreadId};
    use windows::Win32::UI::Input::KeyboardAndMouse::{
        SendInput, SetActiveWindow, INPUT, INPUT_0, INPUT_KEYBOARD, KEYBDINPUT,
        KEYEVENTF_EXTENDEDKEY, KEYEVENTF_KEYUP, VK_MENU,
    };
    use windows::Win32::UI::WindowsAndMessaging::{
        AllowSetForegroundWindow, BringWindowToTop, GetForegroundWindow, GetShellWindow,
        GetWindowThreadProcessId, IsHungAppWindow, IsIconic, SetForegroundWindow, ShowWindow,
        SwitchToThisWindow, SW_RESTORE,
    };

    unsafe {
        if IsIconic(hwnd).as_bool() {
            let _ = ShowWindow(hwnd, SW_RESTORE);
        }
        let _ = AllowSetForegroundWindow(u32::MAX);
        let fg = GetForegroundWindow();
        if fg == hwnd {
            let _ = BringWindowToTop(hwnd);
            return;
        }
        let cur_tid = GetCurrentThreadId();
        let fg_tid = if !fg.0.is_null() && !IsHungAppWindow(fg).as_bool() {
            GetWindowThreadProcessId(fg, None)
        } else {
            0
        };
        let shell_hwnd = GetShellWindow();
        let shell_tid = if !shell_hwnd.0.is_null() {
            GetWindowThreadProcessId(shell_hwnd, None)
        } else {
            0
        };

        let attached_fg = fg_tid != 0
            && fg_tid != cur_tid
            && AttachThreadInput(cur_tid, fg_tid, true).as_bool();
        let attached_shell = shell_tid != 0
            && shell_tid != cur_tid
            && shell_tid != fg_tid
            && AttachThreadInput(cur_tid, shell_tid, true).as_bool();

        let _ = BringWindowToTop(hwnd);
        let _ = SetForegroundWindow(hwnd);
        let _ = SetActiveWindow(hwnd);
        SwitchToThisWindow(hwnd, true);

        if GetForegroundWindow() != hwnd {
            let alt_down = INPUT {
                r#type: INPUT_KEYBOARD,
                Anonymous: INPUT_0 {
                    ki: KEYBDINPUT {
                        wVk: VK_MENU,
                        wScan: 0,
                        dwFlags: KEYEVENTF_EXTENDEDKEY,
                        time: 0,
                        dwExtraInfo: 0,
                    },
                },
            };
            let alt_up = INPUT {
                r#type: INPUT_KEYBOARD,
                Anonymous: INPUT_0 {
                    ki: KEYBDINPUT {
                        wVk: VK_MENU,
                        wScan: 0,
                        dwFlags: KEYEVENTF_EXTENDEDKEY | KEYEVENTF_KEYUP,
                        time: 0,
                        dwExtraInfo: 0,
                    },
                },
            };
            let _ = SendInput(&[alt_down], std::mem::size_of::<INPUT>() as i32);
            let _ = BringWindowToTop(hwnd);
            let _ = SetForegroundWindow(hwnd);
            let _ = SetActiveWindow(hwnd);
            SwitchToThisWindow(hwnd, true);
            let _ = SendInput(&[alt_up], std::mem::size_of::<INPUT>() as i32);
        }

        if attached_shell {
            let _ = AttachThreadInput(cur_tid, shell_tid, false);
        }
        if attached_fg {
            let _ = AttachThreadInput(cur_tid, fg_tid, false);
        }
    }
}

#[cfg(windows)]
fn force_lock_foreground_win11(
    hwnd: windows::Win32::Foundation::HWND,
    prev_fg_hint: Option<windows::Win32::Foundation::HWND>,
    mx: i32,
    my: i32,
    mw: u32,
    mh: u32,
) {
    use windows::Win32::UI::WindowsAndMessaging::{
        GetForegroundWindow, ShowWindowAsync, SW_SHOWMINNOACTIVE,
    };

    unsafe {
        let initial_fg = prev_fg_hint.unwrap_or_else(|| GetForegroundWindow());
        let had_blocking_fg = is_window_blocking_fullscreen_win32(initial_fg, hwnd, mx, my, mw, mh);

        bounce_window_topmost_rect_win32(hwnd, mx, my, mw, mh, true);
        activate_topmost_window_win11(hwnd);

        let cur_fg = GetForegroundWindow();
        let blocking_hwnd = if cur_fg != hwnd && !is_shell_or_self_window_win32(cur_fg, hwnd) {
            Some(cur_fg)
        } else if had_blocking_fg
            && (cur_fg != hwnd || is_d3d_fullscreen_active_win32())
            && !is_shell_or_self_window_win32(initial_fg, hwnd)
        {
            Some(initial_fg)
        } else {
            None
        };

        if let Some(target) = blocking_hwnd {
            let _ = ShowWindowAsync(target, SW_SHOWMINNOACTIVE);
            bounce_window_topmost_rect_win32(hwnd, mx, my, mw, mh, true);
            activate_topmost_window_win11(hwnd);
        }
    }
}

#[cfg(windows)]
fn lock_needs_foreground_reclaim_win32(win: &WebviewWindow) -> bool {
    use windows::Win32::UI::WindowsAndMessaging::{GetForegroundWindow, IsIconic};

    let Some(hwnd) = to_win32_hwnd(win) else {
        return false;
    };
    unsafe {
        GetForegroundWindow() != hwnd
            || IsIconic(hwnd).as_bool()
            || is_d3d_fullscreen_active_win32()
    }
}

#[cfg(windows)]
fn pin_window_topmost(
    app: &AppHandle,
    win: &WebviewWindow,
    ensure_visible: bool,
    activate: bool,
) {
    use windows::Win32::UI::WindowsAndMessaging::{
        GetWindowLongW, IsIconic, SetWindowPos, GWL_EXSTYLE, HWND_NOTOPMOST, HWND_TOPMOST,
        SWP_NOACTIVATE, SWP_NOMOVE, SWP_NOOWNERZORDER, SWP_NOSIZE, WS_EX_TOPMOST,
    };

    if ensure_visible {
        if let Some(hwnd) = to_win32_hwnd(win) {
            unsafe {
                if IsIconic(hwnd).as_bool() {
                    let _ = win.unminimize();
                }
            }
        }
        if !win.is_visible().unwrap_or(false) {
            if let Err(err) = win.show() {
                let st = app.state::<AppState>();
                st.diagnostics.record_error(
                    Some(app),
                    "windows_mgr",
                    "win.show",
                    format!("Failed showing window '{}': {}", win.label(), err),
                    None,
                );
            }
        }
    }

    let Some(hwnd) = to_win32_hwnd(win) else {
        return;
    };

    unsafe {
        let mut flags = SWP_NOMOVE | SWP_NOSIZE | SWP_NOOWNERZORDER;
        if !activate {
            flags |= SWP_NOACTIVATE;
        }
        let cur_ex = GetWindowLongW(hwnd, GWL_EXSTYLE);
        if (cur_ex & (WS_EX_TOPMOST.0 as i32)) == 0 {
            let _ = SetWindowPos(hwnd, Some(HWND_NOTOPMOST), 0, 0, 0, 0, flags);
        }
        if let Err(e) = SetWindowPos(hwnd, Some(HWND_TOPMOST), 0, 0, 0, 0, flags) {
            let st = app.state::<AppState>();
            st.diagnostics.record_error(
                Some(app),
                "windows_mgr",
                "SetWindowPos(HWND_TOPMOST)",
                format!("Failed pinning '{}' topmost: {}", win.label(), e),
                Some(format!("0x{:08X}", e.code().0 as u32)),
            );
        }
        if activate {
            activate_topmost_window_win11(hwnd);
        }
    }
}

#[cfg(not(windows))]
fn pin_window_topmost(
    app: &AppHandle,
    win: &WebviewWindow,
    ensure_visible: bool,
    activate: bool,
) {
    let _ = app;
    if ensure_visible {
        let _ = win.show();
    }
    let _ = win.set_always_on_top(true);
    if activate {
        let _ = win.set_focus();
    }
}

#[cfg(windows)]
fn set_window_rect_topmost_on_ui(
    app: &AppHandle,
    win: &WebviewWindow,
    x: i32,
    y: i32,
    w: u32,
    h: u32,
    ensure_visible: bool,
    activate: bool,
) {
    use windows::Win32::UI::WindowsAndMessaging::{
        SetWindowPos, HWND_TOPMOST, SWP_NOACTIVATE, SWP_NOOWNERZORDER,
    };

    if ensure_visible && !win.is_visible().unwrap_or(false) {
        if let Err(err) = win.show() {
            let st = app.state::<AppState>();
            st.diagnostics.record_error(
                Some(app),
                "windows_mgr",
                "set_window_rect::show",
                format!("Failed showing window '{}': {}", win.label(), err),
                None,
            );
        }
    }

    if let Some(hwnd) = to_win32_hwnd(win) {
        let mut flags = SWP_NOOWNERZORDER;
        if !activate {
            flags |= SWP_NOACTIVATE;
        }
        unsafe {
            if let Err(e) = SetWindowPos(hwnd, Some(HWND_TOPMOST), x, y, w as i32, h as i32, flags) {
                let st = app.state::<AppState>();
                st.diagnostics.record_error(
                    Some(app),
                    "windows_mgr",
                    "SetWindowPos(rect)",
                    format!("Failed positioning '{}': {}", win.label(), e),
                    Some(format!("0x{:08X}", e.code().0 as u32)),
                );
            }
            if activate {
                activate_topmost_window_win11(hwnd);
            }
        }
        return;
    }

    let _ = win.set_size(PhysicalSize::new(w, h));
    let _ = win.set_position(PhysicalPosition::new(x, y));
}

#[cfg(not(windows))]
fn set_window_rect_topmost_on_ui(
    _app: &AppHandle,
    win: &WebviewWindow,
    x: i32,
    y: i32,
    w: u32,
    h: u32,
    ensure_visible: bool,
    _activate: bool,
) {
    let _ = win.set_size(PhysicalSize::new(w, h));
    let _ = win.set_position(PhysicalPosition::new(x, y));
    if ensure_visible {
        let _ = win.show();
    }
}

pub fn show_main_window(app: &AppHandle) -> Result<(), String> {
    let app_clone = app.clone();
    app.run_on_main_thread(move || {
        let state = app_clone.state::<AppState>();
        let Some(win) = app_clone.get_webview_window("main") else {
            state.diagnostics.record_error(
                Some(&app_clone),
                "windows_mgr",
                "show_main_window",
                "Main window handle not found",
                None,
            );
            return;
        };
        if let Err(err) = win.unminimize() {
            state.diagnostics.record_error(
                Some(&app_clone),
                "windows_mgr",
                "main.unminimize",
                err.to_string(),
                None,
            );
        }
        if let Err(err) = win.show() {
            state.diagnostics.record_error(
                Some(&app_clone),
                "windows_mgr",
                "main.show",
                err.to_string(),
                None,
            );
        }
        let _ = win.set_focus();
        #[cfg(windows)]
        if let Some(hwnd) = to_win32_hwnd(&win) {
            activate_topmost_window_win11(hwnd);
        }
        let _ = app_clone.emit("rafiq:window-visibility", true);
    })
    .map_err(|e| e.to_string())
}

pub fn hide_main_window_to_tray(app: &AppHandle) -> Result<(), String> {
    let app_clone = app.clone();
    app.run_on_main_thread(move || {
        if let Some(win) = app_clone.get_webview_window("main") {
            if let Err(err) = win.hide() {
                let state = app_clone.state::<AppState>();
                state.diagnostics.record_error(
                    Some(&app_clone),
                    "windows_mgr",
                    "main.hide",
                    err.to_string(),
                    None,
                );
            }
            let _ = app_clone.emit("rafiq:window-visibility", false);
        }
    })
    .map_err(|e| e.to_string())
}

#[cfg(windows)]
fn monitor_scale_from_hmonitor(hmon: windows::Win32::Graphics::Gdi::HMONITOR, fallback: f64) -> f64 {
    use windows::Win32::UI::HiDpi::{GetDpiForMonitor, MDT_EFFECTIVE_DPI};

    let mut dpi_x: u32 = 96;
    let mut dpi_y: u32 = 96;
    unsafe {
        if GetDpiForMonitor(hmon, MDT_EFFECTIVE_DPI, &mut dpi_x, &mut dpi_y).is_ok() && dpi_x > 0 {
            return (dpi_x as f64 / 96.0).clamp(0.5, 4.0);
        }
    }
    fallback.clamp(0.5, 4.0)
}

#[cfg(windows)]
fn primary_monitor_physical_bounds_fast(app: &AppHandle) -> (i32, i32, u32, u32, f64) {
    use windows::Win32::Foundation::POINT;
    use windows::Win32::Graphics::Gdi::{
        GetMonitorInfoW, MonitorFromPoint, MONITORINFO, MONITOR_DEFAULTTOPRIMARY,
    };

    let cached = *app.state::<AppState>().primary_monitor_bounds.lock();

    unsafe {
        let hmon = MonitorFromPoint(POINT { x: 0, y: 0 }, MONITOR_DEFAULTTOPRIMARY);
        let mut info = MONITORINFO {
            cbSize: std::mem::size_of::<MONITORINFO>() as u32,
            ..Default::default()
        };
        if GetMonitorInfoW(hmon, &mut info).as_bool() {
            let r = info.rcMonitor;
            let w = (r.right - r.left).max(1) as u32;
            let h = (r.bottom - r.top).max(1) as u32;
            let scale = monitor_scale_from_hmonitor(hmon, cached.4);
            let bounds = (r.left, r.top, w, h, scale);
            *app.state::<AppState>().primary_monitor_bounds.lock() = bounds;
            return bounds;
        }
    }
    cached
}

#[cfg(not(windows))]
fn primary_monitor_physical_bounds_fast(app: &AppHandle) -> (i32, i32, u32, u32, f64) {
    *app.state::<AppState>().primary_monitor_bounds.lock()
}

pub fn refresh_primary_monitor_bounds_on_ui(app: &AppHandle) -> (i32, i32, u32, u32, f64) {
    #[cfg(windows)]
    {
        primary_monitor_physical_bounds_fast(app)
    }
    #[cfg(not(windows))]
    {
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
            let bounds = (pos.x, pos.y, size.width, size.height, scale);
            *app.state::<AppState>().primary_monitor_bounds.lock() = bounds;
            return bounds;
        }
        *app.state::<AppState>().primary_monitor_bounds.lock()
    }
}

fn position_gadget_window_on_ui(
    app: &AppHandle,
    win: &WebviewWindow,
    logical_height: f64,
    ensure_visible: bool,
) {
    let (mx, my, mw, _mh, scale) = refresh_primary_monitor_bounds_on_ui(app);
    let phys_w = (GADGET_WIDTH * scale).round().max(1.0) as u32;
    let phys_h = (logical_height * scale).round().max(1.0) as u32;
    let phys_x = mx + ((mw as i32 - phys_w as i32) / 2);
    set_window_rect_topmost_on_ui(app, win, phys_x, my, phys_w, phys_h, ensure_visible, false);
}

fn reveal_existing_gadget_on_ui(app: &AppHandle) {
    let state = app.state::<AppState>();
    if state.is_locked.load(Ordering::SeqCst) || state.is_quitting.load(Ordering::SeqCst) {
        return;
    }
    let enabled = state.flags.lock().top_center_gadget_enabled;
    if !enabled {
        return;
    }
    state.allow_gadget_close.store(false, Ordering::SeqCst);

    let has_alert = state.gadget_has_alert.load(Ordering::SeqCst);
    let expanded = state.gadget_expanded.load(Ordering::SeqCst) || has_alert;
    let height = if has_alert {
        GADGET_ALERT_HEIGHT
    } else {
        GADGET_BASE_HEIGHT
    };

    if let Some(win) = app.get_webview_window("gadget") {
        configure_overlay_ex_style(app, &win, true);
        position_gadget_window_on_ui(app, &win, height, true);
        pin_window_topmost(app, &win, true, false);
        if let Err(err) = win.set_ignore_cursor_events(!expanded) {
            state.diagnostics.record_error(
                Some(app),
                "windows_mgr",
                "gadget.set_ignore_cursor_events",
                err.to_string(),
                None,
            );
        }
        if let Some(payload) = state.last_gadget_payload.lock().clone() {
            let _ = win.emit("rafiq:gadget-data", payload);
        }
        let _ = win.emit("rafiq:gadget-state", serde_json::json!({ "expanded": expanded }));
        if let Some(alert) = state.active_alert_payload.lock().clone() {
            let _ = win.emit("rafiq:gadget-alert", alert);
        }
    }
}

pub fn ensure_gadget_window_on_startup(app: &AppHandle) -> Result<(), String> {
    let state = app.state::<AppState>();
    if state.is_locked.load(Ordering::SeqCst) || state.is_quitting.load(Ordering::SeqCst) {
        return Ok(());
    }
    let enabled = state.flags.lock().top_center_gadget_enabled;
    if !enabled {
        return Ok(());
    }
    if app.get_webview_window("gadget").is_some() {
        reveal_existing_gadget_on_ui(app);
        return Ok(());
    }
    if state.creating_gadget.swap(true, Ordering::SeqCst) {
        return Ok(());
    }

    state.allow_gadget_close.store(false, Ordering::SeqCst);
    let (mx, my, mw, _mh, scale) = refresh_primary_monitor_bounds_on_ui(app);
    let lx = (mx as f64 / scale) + (((mw as f64 / scale) - GADGET_WIDTH) / 2.0).round();
    let ly = my as f64 / scale;

    let built = WebviewWindowBuilder::new(
        app,
        "gadget",
        WebviewUrl::App("desktop/gadget.html".into()),
    )
    .title("Rafiq Gadget")
    .inner_size(GADGET_WIDTH, GADGET_BASE_HEIGHT)
    .position(lx, ly)
    .transparent(true)
    .decorations(false)
    .always_on_top(true)
    .skip_taskbar(true)
    .resizable(false)
    .shadow(false)
    .focused(false)
    .visible(true)
    .build();

    state.creating_gadget.store(false, Ordering::SeqCst);

    match built {
        Ok(win) => {
            configure_overlay_ex_style(app, &win, true);
            position_gadget_window_on_ui(app, &win, GADGET_BASE_HEIGHT, true);
            pin_window_topmost(app, &win, true, false);
            if let Err(err) = win.set_ignore_cursor_events(true) {
                state.diagnostics.record_error(
                    Some(app),
                    "windows_mgr",
                    "startup_gadget.set_ignore_cursor_events",
                    err.to_string(),
                    None,
                );
            }
            Ok(())
        }
        Err(err) => {
            let msg = format!("Failed creating startup gadget window: {}", err);
            state
                .diagnostics
                .record_error(Some(app), "windows_mgr", "ensure_gadget_window_on_startup", &msg, None);
            Err(msg)
        }
    }
}

pub fn ensure_gadget_window(app: &AppHandle) -> Result<(), String> {
    let state = app.state::<AppState>();
    if state.is_locked.load(Ordering::SeqCst) || state.is_quitting.load(Ordering::SeqCst) {
        return Ok(());
    }
    let enabled = state.flags.lock().top_center_gadget_enabled;
    if !enabled {
        return Ok(());
    }

    state.allow_gadget_close.store(false, Ordering::SeqCst);

    if app.get_webview_window("gadget").is_some() {
        let app_clone = app.clone();
        return app
            .run_on_main_thread(move || {
                reveal_existing_gadget_on_ui(&app_clone);
            })
            .map_err(|e| e.to_string());
    }

    if state.creating_gadget.swap(true, Ordering::SeqCst) {
        return Ok(());
    }

    let has_alert = state.gadget_has_alert.load(Ordering::SeqCst);
    let height = if has_alert {
        GADGET_ALERT_HEIGHT
    } else {
        GADGET_BASE_HEIGHT
    };

    let (mx, my, mw, _mh, scale) = primary_monitor_physical_bounds_fast(app);
    let lx = (mx as f64 / scale) + (((mw as f64 / scale) - GADGET_WIDTH) / 2.0).round();
    let ly = my as f64 / scale;

    let built = WebviewWindowBuilder::new(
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
    .build();

    state.creating_gadget.store(false, Ordering::SeqCst);

    match built {
        Ok(_) => {
            let app_clone = app.clone();
            app.run_on_main_thread(move || {
                reveal_existing_gadget_on_ui(&app_clone);
            })
            .map_err(|e| e.to_string())
        }
        Err(err) => {
            let msg = format!("Failed creating gadget window: {}", err);
            state
                .diagnostics
                .record_error(Some(app), "windows_mgr", "ensure_gadget_window", &msg, None);
            Err(msg)
        }
    }
}

pub fn hide_gadget_window(app: &AppHandle) -> Result<(), String> {
    let state = app.state::<AppState>();
    *state.active_alert_payload.lock() = None;
    state.gadget_has_alert.store(false, Ordering::SeqCst);
    state.gadget_expanded.store(false, Ordering::SeqCst);

    let app_clone = app.clone();
    app.run_on_main_thread(move || {
        if let Some(win) = app_clone.get_webview_window("gadget") {
            let _ = win.set_ignore_cursor_events(true);
            let _ = win.emit("rafiq:gadget-alert", serde_json::Value::Null);
            let _ = win.emit("rafiq:gadget-state", serde_json::json!({ "expanded": false }));
            if let Err(err) = win.hide() {
                let st = app_clone.state::<AppState>();
                st.diagnostics.record_error(
                    Some(&app_clone),
                    "windows_mgr",
                    "gadget.hide",
                    err.to_string(),
                    None,
                );
            }
        }
        let _ = app_clone.emit("rafiq:gadget-expanded", false);
    })
    .map_err(|e| e.to_string())
}

pub fn push_gadget_data(app: &AppHandle, payload: serde_json::Value) -> Result<(), String> {
    let state = app.state::<AppState>();
    *state.last_gadget_payload.lock() = Some(payload.clone());
    if let Some(win) = app.get_webview_window("gadget") {
        win.emit("rafiq:gadget-data", payload).map_err(|e| e.to_string())?;
    }
    Ok(())
}

pub fn show_gadget_alert(app: &AppHandle, payload: serde_json::Value) -> Result<(), String> {
    let state = app.state::<AppState>();
    if state.is_locked.load(Ordering::SeqCst) || state.is_quitting.load(Ordering::SeqCst) {
        return Ok(());
    }
    *state.active_alert_payload.lock() = Some(payload.clone());
    state.gadget_has_alert.store(true, Ordering::SeqCst);
    state.gadget_expanded.store(true, Ordering::SeqCst);

    ensure_gadget_window(app)?;

    let app_clone = app.clone();
    app.run_on_main_thread(move || {
        if let Some(win) = app_clone.get_webview_window("gadget") {
            configure_overlay_ex_style(&app_clone, &win, true);
            position_gadget_window_on_ui(&app_clone, &win, GADGET_ALERT_HEIGHT, true);
            pin_window_topmost(&app_clone, &win, true, false);
            let _ = win.set_ignore_cursor_events(false);
            let _ = win.emit("rafiq:gadget-state", serde_json::json!({ "expanded": true }));
            let _ = win.emit("rafiq:gadget-alert", payload);
            let _ = app_clone.emit("rafiq:gadget-expanded", true);
        }
    })
    .map_err(|e| e.to_string())
}

pub fn hide_gadget_alert(app: &AppHandle) -> Result<(), String> {
    let state = app.state::<AppState>();
    *state.active_alert_payload.lock() = None;
    state.gadget_has_alert.store(false, Ordering::SeqCst);

    let app_clone = app.clone();
    app.run_on_main_thread(move || {
        let st = app_clone.state::<AppState>();
        let still_expanded = st.gadget_expanded.load(Ordering::SeqCst);
        let should_show =
            !st.is_locked.load(Ordering::SeqCst) && st.flags.lock().top_center_gadget_enabled;
        if let Some(win) = app_clone.get_webview_window("gadget") {
            let _ = win.emit("rafiq:gadget-alert", serde_json::Value::Null);
            if should_show {
                position_gadget_window_on_ui(&app_clone, &win, GADGET_BASE_HEIGHT, true);
            }
            if !still_expanded {
                let _ = win.set_ignore_cursor_events(true);
            }
        }
    })
    .map_err(|e| e.to_string())
}

fn position_checkin_window_on_ui(app: &AppHandle, win: &WebviewWindow, ensure_visible: bool) {
    let (mx, my, mw, mh, scale) = refresh_primary_monitor_bounds_on_ui(app);
    let phys_w = (CHECKIN_WIDTH * scale).round().max(1.0) as u32;
    let phys_h = (CHECKIN_HEIGHT * scale).round().max(1.0) as u32;
    let phys_x = mx + ((mw as i32 - phys_w as i32) / 2);
    let phys_y = my + ((mh as i32 - phys_h as i32) / 2);

    #[cfg(windows)]
    {
        use windows::Win32::UI::WindowsAndMessaging::{
            SetWindowPos, HWND_TOPMOST, SWP_NOACTIVATE, SWP_NOOWNERZORDER, SWP_SHOWWINDOW,
        };

        if let Some(hwnd) = to_win32_hwnd(win) {
            let mut flags = SWP_NOACTIVATE | SWP_NOOWNERZORDER;
            if ensure_visible {
                flags |= SWP_SHOWWINDOW;
            }
            unsafe {
                if let Err(e) = SetWindowPos(
                    hwnd,
                    Some(HWND_TOPMOST),
                    phys_x,
                    phys_y,
                    phys_w as i32,
                    phys_h as i32,
                    flags,
                ) {
                    let st = app.state::<AppState>();
                    st.diagnostics.record_error(
                        Some(app),
                        "windows_mgr",
                        "checkin.SetWindowPos",
                        format!("Failed positioning check-in window: {}", e),
                        Some(format!("0x{:08X}", e.code().0 as u32)),
                    );
                }
            }
            if ensure_visible {
                show_overlay_no_activate_win32(win);
            }
            position_checkin_hit_window_on_ui(
                app,
                phys_x,
                phys_y,
                phys_w,
                phys_h,
                scale,
                ensure_visible,
            );
            return;
        }
    }

    let _ = win.set_size(PhysicalSize::new(phys_w, phys_h));
    let _ = win.set_position(PhysicalPosition::new(phys_x, phys_y));
    if ensure_visible {
        show_overlay_no_activate_win32(win);
    }
}

fn pin_checkin_no_activate_topmost(app: &AppHandle, win: &WebviewWindow) {
    #[cfg(windows)]
    {
        use windows::Win32::UI::WindowsAndMessaging::{
            SetWindowPos, HWND_TOPMOST, SWP_NOACTIVATE, SWP_NOMOVE, SWP_NOOWNERZORDER, SWP_NOSIZE,
            SWP_SHOWWINDOW,
        };

        if let Some(hwnd) = to_win32_hwnd(win) {
            unsafe {
                let _ = SetWindowPos(
                    hwnd,
                    Some(HWND_TOPMOST),
                    0,
                    0,
                    0,
                    0,
                    SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE | SWP_NOOWNERZORDER | SWP_SHOWWINDOW,
                );
            }
            show_overlay_no_activate_win32(win);
            pin_checkin_hit_window_topmost_on_ui(app);
            return;
        }
    }
    pin_window_topmost(app, win, true, false);
}

fn reveal_checkin_on_ui(app: &AppHandle) {
    let state = app.state::<AppState>();
    if state.is_locked.load(Ordering::SeqCst) || state.is_quitting.load(Ordering::SeqCst) {
        return;
    }
    let Some(payload) = state.active_checkin_payload.lock().clone() else {
        return;
    };
    if let Some(win) = app.get_webview_window("checkin") {
        let _ = win.emit("rafiq:prayer-checkin-data", payload.clone());
        configure_overlay_ex_style(app, &win, true);
        #[cfg(windows)]
        let _ = win.set_ignore_cursor_events(true);
        #[cfg(not(windows))]
        let _ = win.set_ignore_cursor_events(false);
        position_checkin_window_on_ui(app, &win, true);
        pin_checkin_no_activate_topmost(app, &win);
        if let Err(err) = win.emit("rafiq:prayer-checkin-data", payload) {
            state.diagnostics.record_error(
                Some(app),
                "windows_mgr",
                "checkin.emit",
                err.to_string(),
                None,
            );
        } else {
            state
                .diagnostics
                .record_info("windows_mgr", "checkin.shown", "Prayer check-in popup displayed");
        }
        let app_followup = app.clone();
        thread::spawn(move || {
            thread::sleep(Duration::from_millis(200));
            let app_ui = app_followup.clone();
            let _ = app_followup.run_on_main_thread(move || {
                let st = app_ui.state::<AppState>();
                if st.is_locked.load(Ordering::SeqCst) || st.is_quitting.load(Ordering::SeqCst) {
                    return;
                }
                let active_opt = st.active_checkin_payload.lock().clone();
                if let Some(active) = active_opt {
                    if let Some(w) = app_ui.get_webview_window("checkin") {
                        let _ = w.emit("rafiq:prayer-checkin-data", active);
                        pin_checkin_no_activate_topmost(&app_ui, &w);
                    }
                }
            });
        });
    }
}

pub fn ensure_checkin_window_on_startup(app: &AppHandle) -> Result<(), String> {
    let state = app.state::<AppState>();
    if state.is_quitting.load(Ordering::SeqCst) {
        return Ok(());
    }
    if app.get_webview_window("checkin").is_some() {
        return Ok(());
    }
    if state.creating_checkin.swap(true, Ordering::SeqCst) {
        return Ok(());
    }

    state.allow_checkin_close.store(false, Ordering::SeqCst);
    let (mx, my, mw, mh, scale) = refresh_primary_monitor_bounds_on_ui(app);
    let lx = (mx as f64 / scale) + (((mw as f64 / scale) - CHECKIN_WIDTH) / 2.0).round();
    let ly = (my as f64 / scale) + (((mh as f64 / scale) - CHECKIN_HEIGHT) / 2.0).round();

    let built = WebviewWindowBuilder::new(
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
    .focused(false)
    .visible(true)
    .build();

    state.creating_checkin.store(false, Ordering::SeqCst);

    match built {
        Ok(win) => {
            configure_overlay_ex_style(app, &win, true);
            let _ = win.set_ignore_cursor_events(true);
            hide_overlay_win32_keep_webview_visible(&win);
            Ok(())
        }
        Err(err) => {
            let msg = format!("Failed creating startup check-in window: {}", err);
            state.diagnostics.record_error(
                Some(app),
                "windows_mgr",
                "ensure_checkin_window_on_startup",
                &msg,
                None,
            );
            Err(msg)
        }
    }
}

pub fn show_checkin_window(app: &AppHandle, payload: serde_json::Value) -> Result<(), String> {
    let state = app.state::<AppState>();
    if state.is_locked.load(Ordering::SeqCst) || state.is_quitting.load(Ordering::SeqCst) {
        return Ok(());
    }
    *state.active_checkin_payload.lock() = Some(payload);
    state.allow_checkin_close.store(false, Ordering::SeqCst);

    if app.get_webview_window("checkin").is_some() {
        let app_clone = app.clone();
        return app
            .run_on_main_thread(move || {
                reveal_checkin_on_ui(&app_clone);
            })
            .map_err(|e| e.to_string());
    }

    if state.creating_checkin.swap(true, Ordering::SeqCst) {
        return Ok(());
    }

    let (mx, my, mw, mh, scale) = primary_monitor_physical_bounds_fast(app);
    let lx = (mx as f64 / scale) + (((mw as f64 / scale) - CHECKIN_WIDTH) / 2.0).round();
    let ly = (my as f64 / scale) + (((mh as f64 / scale) - CHECKIN_HEIGHT) / 2.0).round();

    let built = WebviewWindowBuilder::new(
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
    .focused(false)
    .visible(true)
    .build();

    state.creating_checkin.store(false, Ordering::SeqCst);

    match built {
        Ok(_) => {
            let app_clone = app.clone();
            app.run_on_main_thread(move || {
                reveal_checkin_on_ui(&app_clone);
            })
            .map_err(|e| e.to_string())
        }
        Err(err) => {
            let msg = format!("Failed creating check-in popup window: {}", err);
            state
                .diagnostics
                .record_error(Some(app), "windows_mgr", "show_checkin_window", &msg, None);
            Err(msg)
        }
    }
}

pub fn hide_checkin_window(app: &AppHandle) -> Result<(), String> {
    let state = app.state::<AppState>();
    *state.active_checkin_payload.lock() = None;

    let app_clone = app.clone();
    app.run_on_main_thread(move || {
        hide_checkin_hit_window_on_ui();
        if let Some(win) = app_clone.get_webview_window("checkin") {
            let _ = win.set_ignore_cursor_events(true);
            let _ = win.emit("rafiq:checkin-hover", serde_json::Value::Null);
            let _ = win.emit("rafiq:checkin-active", serde_json::Value::Null);
            let _ = win.emit("rafiq:prayer-checkin-data", serde_json::Value::Null);
            hide_overlay_win32_keep_webview_visible(&win);
        }
    })
    .map_err(|e| e.to_string())
}

pub fn schedule_checkin_reminder(
    app: &AppHandle,
    fire_at_ms: Option<u64>,
    payload: Option<serde_json::Value>,
) {
    let state = app.state::<AppState>();
    *state.scheduled_checkin_at_ms.lock() = fire_at_ms;
    *state.staged_checkin_payload.lock() = payload;
    if let Some(ts) = fire_at_ms {
        let now_ms = unix_now_ms();
        let secs = ts.saturating_sub(now_ms) / 1000;
        state.diagnostics.record_info(
            "windows_mgr",
            "checkin.scheduled",
            format!("Next prayer check-in scheduled in {}s", secs),
        );
    }
}

pub fn schedule_next_lock(app: &AppHandle, lock_at_ms: Option<u64>) {
    let state = app.state::<AppState>();
    *state.scheduled_next_lock_at_ms.lock() = lock_at_ms;
}

pub fn replay_overlay_state(app: &AppHandle, kind: &str) -> serde_json::Value {
    let state = app.state::<AppState>();
    match kind {
        "gadget" => {
            let data = state.last_gadget_payload.lock().clone();
            let alert = state.active_alert_payload.lock().clone();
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
            let data = state.active_checkin_payload.lock().clone();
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
            let flags = state.flags.lock().clone();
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

#[cfg(windows)]
fn enumerate_secondary_monitors_win32() -> Vec<(i32, i32, u32, u32, f64)> {
    use windows::core::BOOL;
    use windows::Win32::Foundation::{LPARAM, RECT};
    use windows::Win32::Graphics::Gdi::{
        EnumDisplayMonitors, GetMonitorInfoW, HDC, HMONITOR, MONITORINFO,
    };

    const MONITORINFOF_PRIMARY_FLAG: u32 = 1;

    unsafe extern "system" fn enum_proc(
        hmon: HMONITOR,
        _hdc: HDC,
        _rect: *mut RECT,
        lparam: LPARAM,
    ) -> BOOL {
        let list = &mut *(lparam.0 as *mut Vec<(i32, i32, u32, u32, f64)>);
        let mut info = MONITORINFO {
            cbSize: std::mem::size_of::<MONITORINFO>() as u32,
            ..Default::default()
        };
        if GetMonitorInfoW(hmon, &mut info).as_bool() {
            if (info.dwFlags & MONITORINFOF_PRIMARY_FLAG) == 0 {
                let r = info.rcMonitor;
                let w = (r.right - r.left).max(1) as u32;
                let h = (r.bottom - r.top).max(1) as u32;
                let scale = monitor_scale_from_hmonitor(hmon, 1.0);
                list.push((r.left, r.top, w, h, scale));
            }
        }
        BOOL::from(true)
    }

    let mut monitors: Vec<(i32, i32, u32, u32, f64)> = Vec::new();
    unsafe {
        let _ = EnumDisplayMonitors(
            None,
            None,
            Some(enum_proc),
            LPARAM(&mut monitors as *mut Vec<(i32, i32, u32, u32, f64)> as isize),
        );
    }
    monitors
}

#[cfg(not(windows))]
fn enumerate_secondary_monitors_win32() -> Vec<(i32, i32, u32, u32, f64)> {
    Vec::new()
}

fn spawn_secondary_lock_windows(app: &AppHandle) {
    let state = app.state::<AppState>();
    let flags = state.flags.lock().clone();
    if !flags.cover_all_monitors_windows {
        return;
    }
    state.allow_secondary_close.store(false, Ordering::SeqCst);

    let secondary_monitors = enumerate_secondary_monitors_win32();
    for (idx, (px, py, pw, ph, scale)) in secondary_monitors.into_iter().enumerate() {
        if !state.is_locked.load(Ordering::SeqCst) {
            return;
        }
        let lx = px as f64 / scale;
        let ly = py as f64 / scale;
        let lw = pw as f64 / scale;
        let lh = ph as f64 / scale;

        let label = format!("secondary-lock-{}", idx);
        if app.get_webview_window(&label).is_some() {
            let app_clone = app.clone();
            let _ = app.run_on_main_thread(move || {
                if let Some(win) = app_clone.get_webview_window(&label) {
                    configure_overlay_ex_style(&app_clone, &win, false);
                    set_window_rect_topmost_on_ui(&app_clone, &win, px, py, pw, ph, true, false);
                }
            });
            continue;
        }

        match WebviewWindowBuilder::new(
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
            Ok(_) => {
                let app_clone = app.clone();
                let _ = app.run_on_main_thread(move || {
                    if let Some(win) = app_clone.get_webview_window(&label) {
                        configure_overlay_ex_style(&app_clone, &win, false);
                        set_window_rect_topmost_on_ui(
                            &app_clone, &win, px, py, pw, ph, true, false,
                        );
                    }
                });
            }
            Err(err) => {
                state.diagnostics.record_error(
                    Some(app),
                    "windows_mgr",
                    "spawn_secondary_lock_windows",
                    format!("Failed creating secondary monitor lock '{}': {}", label, err),
                    None,
                );
            }
        }
    }
}

fn hide_secondary_lock_windows(app: &AppHandle) -> Result<(), String> {
    let app_clone = app.clone();
    app.run_on_main_thread(move || {
        for (label, win) in app_clone.webview_windows() {
            if label.starts_with("secondary-lock-") {
                if let Err(err) = win.hide() {
                    let st = app_clone.state::<AppState>();
                    st.diagnostics.record_error(
                        Some(&app_clone),
                        "windows_mgr",
                        "secondary_lock.hide",
                        format!("Failed hiding '{}': {}", label, err),
                        None,
                    );
                }
            }
        }
    })
    .map_err(|e| e.to_string())
}

fn sync_lock_window_bounds_with_hint_on_ui(
    app: &AppHandle,
    activate: bool,
    force_resize: bool,
    #[cfg(windows)] prev_fg_hint: Option<windows::Win32::Foundation::HWND>,
    #[cfg(not(windows))] _prev_fg_hint: Option<usize>,
) {
    let st = app.state::<AppState>();
    if !st.is_locked.load(Ordering::SeqCst) || st.is_quitting.load(Ordering::SeqCst) {
        return;
    }
    let Some(main_win) = app.get_webview_window("main") else {
        return;
    };
    let (mx, my, mw, mh, _scale) = refresh_primary_monitor_bounds_on_ui(app);

    let mut needs_resize = force_resize;
    #[cfg(windows)]
    {
        use windows::Win32::Foundation::RECT;
        use windows::Win32::UI::WindowsAndMessaging::GetWindowRect;

        if let Some(hwnd) = to_win32_hwnd(&main_win) {
            let mut r = RECT::default();
            unsafe {
                if GetWindowRect(hwnd, &mut r).is_ok() {
                    let cur_w = r.right - r.left;
                    let cur_h = r.bottom - r.top;
                    if r.left != mx || r.top != my || cur_w != mw as i32 || cur_h != mh as i32 {
                        needs_resize = true;
                    }
                } else {
                    needs_resize = true;
                }
            }
        }
    }

    if needs_resize {
        let _ = main_win.set_position(PhysicalPosition::new(mx, my));
        let _ = main_win.set_size(PhysicalSize::new(mw, mh));
    }

    #[cfg(windows)]
    {
        if !main_win.is_visible().unwrap_or(false) {
            let _ = main_win.show();
        }
        if let Some(hwnd) = to_win32_hwnd(&main_win) {
            if activate {
                force_lock_foreground_win11(hwnd, prev_fg_hint, mx, my, mw, mh);
                let _ = main_win.set_focus();
            } else if needs_resize {
                bounce_window_topmost_rect_win32(hwnd, mx, my, mw, mh, false);
            } else {
                pin_window_topmost(app, &main_win, true, false);
            }
        } else {
            pin_window_topmost(app, &main_win, true, activate);
        }
    }

    #[cfg(not(windows))]
    {
        if needs_resize {
            set_window_rect_topmost_on_ui(app, &main_win, mx, my, mw, mh, true, activate);
        } else {
            pin_window_topmost(app, &main_win, true, activate);
        }
    }

    let secondary_monitors = enumerate_secondary_monitors_win32();
    for (idx, (px, py, pw, ph, _s)) in secondary_monitors.into_iter().enumerate() {
        let label = format!("secondary-lock-{}", idx);
        if let Some(win) = app.get_webview_window(&label) {
            if needs_resize {
                let _ = win.set_position(PhysicalPosition::new(px, py));
                let _ = win.set_size(PhysicalSize::new(pw, ph));
            }
            #[cfg(windows)]
            {
                if activate || needs_resize {
                    if let Some(hwnd) = to_win32_hwnd(&win) {
                        bounce_window_topmost_rect_win32(hwnd, px, py, pw, ph, false);
                    } else {
                        set_window_rect_topmost_on_ui(app, &win, px, py, pw, ph, true, false);
                    }
                } else {
                    pin_window_topmost(app, &win, true, false);
                }
            }
            #[cfg(not(windows))]
            {
                if needs_resize {
                    set_window_rect_topmost_on_ui(app, &win, px, py, pw, ph, true, false);
                } else {
                    pin_window_topmost(app, &win, true, false);
                }
            }
        }
    }
}

fn sync_lock_window_bounds_on_ui(app: &AppHandle, activate: bool, force_resize: bool) {
    sync_lock_window_bounds_with_hint_on_ui(app, activate, force_resize, None);
}

pub fn engage_lock(app: &AppHandle) -> Result<(), String> {
    let state = app.state::<AppState>();
    if state.is_locked.swap(true, Ordering::SeqCst) {
        return Ok(());
    }
    let my_epoch = state.audio_lock_epoch.fetch_add(1, Ordering::SeqCst) + 1;

    *state.scheduled_checkin_at_ms.lock() = None;
    *state.staged_checkin_payload.lock() = None;
    *state.scheduled_next_lock_at_ms.lock() = None;
    *state.pending_audio_restore.lock() = None;

    if let Err(err) = hide_checkin_window(app) {
        state.diagnostics.record_error(Some(app), "windows_mgr", "engage_lock.hide_checkin", err, None);
    }
    if let Err(err) = hide_gadget_window(app) {
        state.diagnostics.record_error(Some(app), "windows_mgr", "engage_lock.hide_gadget", err, None);
    }

    let app_ui = app.clone();
    app.run_on_main_thread(move || {
        set_lock_execution_state(true);
        let st = app_ui.state::<AppState>();
        let Some(main_win) = app_ui.get_webview_window("main") else {
            st.diagnostics.record_error(
                Some(&app_ui),
                "windows_mgr",
                "engage_lock",
                "Main window handle missing during lock",
                None,
            );
            return;
        };

        #[cfg(windows)]
        let prev_fg_before_lock = {
            use windows::Win32::UI::WindowsAndMessaging::GetForegroundWindow;
            let fg = unsafe { GetForegroundWindow() };
            if fg.0.is_null() {
                None
            } else {
                Some(fg)
            }
        };
        #[cfg(not(windows))]
        let prev_fg_before_lock: Option<usize> = None;

        if let Err(err) = main_win.unminimize() {
            st.diagnostics
                .record_error(Some(&app_ui), "windows_mgr", "lock.unminimize", err.to_string(), None);
        }
        if let Err(err) = main_win.show() {
            st.diagnostics
                .record_error(Some(&app_ui), "windows_mgr", "lock.show", err.to_string(), None);
        }
        if let Err(err) = main_win.set_always_on_top(true) {
            st.diagnostics.record_error(
                Some(&app_ui),
                "windows_mgr",
                "lock.set_always_on_top",
                err.to_string(),
                None,
            );
        }
        if let Err(err) = main_win.set_fullscreen(true) {
            st.diagnostics.record_error(
                Some(&app_ui),
                "windows_mgr",
                "lock.set_fullscreen",
                err.to_string(),
                None,
            );
        }
        sync_lock_window_bounds_with_hint_on_ui(&app_ui, true, true, prev_fg_before_lock);
        let _ = app_ui.emit("rafiq:window-visibility", true);
    })
    .map_err(|e| e.to_string())?;

    let app_settle = app.clone();
    thread::spawn(move || {
        for delay_ms in [150u64, 400, 850, 1500] {
            thread::sleep(Duration::from_millis(delay_ms));
            let st = app_settle.state::<AppState>();
            if !st.is_locked.load(Ordering::SeqCst)
                || st.is_quitting.load(Ordering::SeqCst)
                || st.audio_lock_epoch.load(Ordering::SeqCst) != my_epoch
            {
                break;
            }
            let app_ui = app_settle.clone();
            let _ = app_settle.run_on_main_thread(move || {
                sync_lock_window_bounds_on_ui(&app_ui, true, false);
            });
        }
    });

    let app_sec = app.clone();
    thread::spawn(move || {
        spawn_secondary_lock_windows(&app_sec);
    });

    let should_mute = state.flags.lock().pause_media_before_lock_and_azan;
    if should_mute {
        let app_clone = app.clone();
        thread::spawn(move || {
            match crate::media_control::pause_active_media_sessions() {
                Ok(summary) => {
                    let st = app_clone.state::<AppState>();
                    for err_msg in summary.errors {
                        st.diagnostics.record_info("media_control", "pause_sessions", err_msg);
                    }
                }
                Err(err) => {
                    let st = app_clone.state::<AppState>();
                    st.diagnostics.record_rafiq_error(
                        Some(&app_clone),
                        "media_control",
                        "engage_lock_pause",
                        &err,
                    );
                }
            }
            loop {
                let st = app_clone.state::<AppState>();
                if !st.is_locked.load(Ordering::SeqCst)
                    || st.is_quitting.load(Ordering::SeqCst)
                    || st.audio_lock_epoch.load(Ordering::SeqCst) != my_epoch
                {
                    break;
                }
                let _ = audio_mixer::mute_external_apps(&st, Some(&app_clone));
                thread::sleep(Duration::from_millis(3000));
            }
        });
    }

    Ok(())
}

pub fn release_lock(app: &AppHandle) -> Result<(), String> {
    let state = app.state::<AppState>();
    if !state.is_locked.swap(false, Ordering::SeqCst) {
        return Ok(());
    }
    state.audio_lock_epoch.fetch_add(1, Ordering::SeqCst);

    let app_audio = app.clone();
    thread::spawn(move || {
        let st = app_audio.state::<AppState>();
        let _ = audio_mixer::restore_external_apps(&st, Some(&app_audio));
    });

    if let Err(err) = hide_secondary_lock_windows(app) {
        state.diagnostics.record_error(Some(app), "windows_mgr", "release_lock.hide_secondary", err, None);
    }

    let gadget_exists = app.get_webview_window("gadget").is_some();
    let gadget_enabled = state.flags.lock().top_center_gadget_enabled;

    let app_ui = app.clone();
    app.run_on_main_thread(move || {
        set_lock_execution_state(false);
        if let Some(main_win) = app_ui.get_webview_window("main") {
            let st = app_ui.state::<AppState>();
            if let Err(err) = main_win.set_fullscreen(false) {
                st.diagnostics.record_error(
                    Some(&app_ui),
                    "windows_mgr",
                    "unlock.set_fullscreen_false",
                    err.to_string(),
                    None,
                );
            }
            if let Err(err) = main_win.set_always_on_top(false) {
                st.diagnostics.record_error(
                    Some(&app_ui),
                    "windows_mgr",
                    "unlock.set_always_on_top_false",
                    err.to_string(),
                    None,
                );
            }
            if let Err(err) = main_win.hide() {
                st.diagnostics.record_error(
                    Some(&app_ui),
                    "windows_mgr",
                    "unlock.hide_main",
                    err.to_string(),
                    None,
                );
            }
            let _ = app_ui.emit("rafiq:window-visibility", false);
        }
        reveal_existing_gadget_on_ui(&app_ui);
    })
    .map_err(|e| e.to_string())?;

    if gadget_enabled && !gadget_exists {
        let app_gadget = app.clone();
        thread::spawn(move || {
            if let Err(err) = ensure_gadget_window(&app_gadget) {
                let st = app_gadget.state::<AppState>();
                st.diagnostics.record_error(Some(&app_gadget), "windows_mgr", "release_lock.ensure_gadget", err, None);
            }
        });
    }

    Ok(())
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
        let mut last_monitor_sig: Option<(i32, i32, u32, u32, u32)> = None;

        loop {
            let state = app.state::<AppState>();
            if state.is_quitting.load(Ordering::SeqCst) {
                break;
            }

            let locked = state.is_locked.load(Ordering::SeqCst);
            let now_ms = unix_now_ms();

            if !locked {
                let due_checkin: Option<Option<serde_json::Value>> = {
                    let mut fire_guard = state.scheduled_checkin_at_ms.lock();
                    if let Some(fire_at) = *fire_guard {
                        if now_ms >= fire_at {
                            *fire_guard = None;
                            let staged = state.staged_checkin_payload.lock().clone();
                            Some(staged)
                        } else {
                            None
                        }
                    } else {
                        None
                    }
                };

                if let Some(maybe_payload) = due_checkin {
                    let lock_imminent = state
                        .scheduled_next_lock_at_ms
                        .lock()
                        .map(|lock_at| lock_at >= now_ms && lock_at <= now_ms.saturating_add(60_000))
                        .unwrap_or(false);
                    if !lock_imminent {
                        let already_open = state.active_checkin_payload.lock().is_some();
                        if !already_open {
                            if let Some(payload) = maybe_payload {
                                if let Err(err) = show_checkin_window(&app, payload) {
                                    state.diagnostics.record_error(
                                        Some(&app),
                                        "windows_mgr",
                                        "watcher_show_checkin",
                                        err,
                                        None,
                                    );
                                }
                            }
                        }
                    }
                    let _ = app.emit("rafiq:checkin-timer-due", now_ms);
                }

                let lock_due = {
                    let mut lock_guard = state.scheduled_next_lock_at_ms.lock();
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
            let enabled = state.flags.lock().top_center_gadget_enabled;

            let z_interval = if locked {
                Duration::from_millis(500)
            } else if currently_expanded || has_alert {
                Duration::from_millis(750)
            } else {
                Duration::from_millis(2000)
            };

            if last_zorder_check.elapsed() >= z_interval {
                last_zorder_check = Instant::now();

                if locked {
                    let app_ui = app.clone();
                    let _ = app.run_on_main_thread(move || {
                        let needs_reclaim = app_ui
                            .get_webview_window("main")
                            .map(|w| {
                                #[cfg(windows)]
                                {
                                    lock_needs_foreground_reclaim_win32(&w)
                                }
                                #[cfg(not(windows))]
                                {
                                    let _ = w;
                                    false
                                }
                            })
                            .unwrap_or(false);
                        sync_lock_window_bounds_on_ui(&app_ui, needs_reclaim, false);
                    });
                } else {
                    if enabled {
                        let (mx, my, mw, mh, scale) = primary_monitor_physical_bounds_fast(&app);
                        let sig = (mx, my, mw, mh, (scale * 100.0).round() as u32);
                        let monitor_changed = last_monitor_sig != Some(sig);
                        if monitor_changed {
                            last_monitor_sig = Some(sig);
                        }

                        if app.get_webview_window("gadget").is_some() {
                            let app_ui = app.clone();
                            let _ = app.run_on_main_thread(move || {
                                let st = app_ui.state::<AppState>();
                                if st.is_locked.load(Ordering::SeqCst)
                                    || !st.flags.lock().top_center_gadget_enabled
                                {
                                    return;
                                }
                                if let Some(gadget_win) = app_ui.get_webview_window("gadget") {
                                    if monitor_changed {
                                        let h = if st.gadget_has_alert.load(Ordering::SeqCst) {
                                            GADGET_ALERT_HEIGHT
                                        } else {
                                            GADGET_BASE_HEIGHT
                                        };
                                        position_gadget_window_on_ui(&app_ui, &gadget_win, h, true);
                                    }
                                    pin_window_topmost(&app_ui, &gadget_win, true, false);
                                }
                            });
                        } else if let Err(err) = ensure_gadget_window(&app) {
                            state.diagnostics.record_error(Some(&app), "windows_mgr", "watchdog.ensure_gadget", err, None);
                        }
                    }

                    if state.active_checkin_payload.lock().is_some() {
                        let app_ui = app.clone();
                        let _ = app.run_on_main_thread(move || {
                            let st = app_ui.state::<AppState>();
                            if st.is_locked.load(Ordering::SeqCst)
                                || st.active_checkin_payload.lock().is_none()
                            {
                                return;
                            }
                            if let Some(checkin_win) = app_ui.get_webview_window("checkin") {
                                pin_checkin_no_activate_topmost(&app_ui, &checkin_win);
                            }
                        });
                    }

                    audio_mixer::poll_pending_restores(&state, Some(&app));
                }
            }

            if locked || !enabled || has_alert {
                thread::sleep(Duration::from_millis(240));
                continue;
            }

            let sleep_ms = if currently_expanded { 75 } else { 130 };

            if app.get_webview_window("gadget").is_some() {
                if let Some((cx, cy)) = get_cursor_physical_pos() {
                    let (mpos_x, mpos_y, msize_w, _msize_h, scale) =
                        primary_monitor_physical_bounds_fast(&app);

                    let rel_x = (cx - mpos_x) as f64 / scale;
                    let rel_y = (cy - mpos_y) as f64 / scale;
                    let mon_w = msize_w as f64 / scale;

                    let center_x = mon_w / 2.0;
                    let should_expand = if currently_expanded {
                        (rel_x - center_x).abs() <= (GADGET_WIDTH / 2.0 + 18.0)
                            && rel_y >= -2.0
                            && rel_y <= (GADGET_BASE_HEIGHT + 16.0)
                    } else {
                        (rel_x - center_x).abs() <= 96.0 && rel_y >= -1.0 && rel_y <= 10.0
                    };

                    if should_expand != currently_expanded {
                        state.gadget_expanded.store(should_expand, Ordering::SeqCst);
                        let app_ui = app.clone();
                        let _ = app.run_on_main_thread(move || {
                            let st = app_ui.state::<AppState>();
                            if st.is_locked.load(Ordering::SeqCst)
                                || !st.flags.lock().top_center_gadget_enabled
                            {
                                return;
                            }
                            if let Some(gadget_win) = app_ui.get_webview_window("gadget") {
                                if should_expand {
                                    configure_overlay_ex_style(&app_ui, &gadget_win, true);
                                    pin_window_topmost(&app_ui, &gadget_win, true, false);
                                }
                                let _ = gadget_win.set_ignore_cursor_events(!should_expand);
                                let _ = gadget_win.emit(
                                    "rafiq:gadget-state",
                                    serde_json::json!({ "expanded": should_expand }),
                                );
                                let _ = app_ui.emit("rafiq:gadget-expanded", should_expand);
                            }
                        });
                    }
                }
            }

            thread::sleep(Duration::from_millis(sleep_ms));
        }
    });
}
