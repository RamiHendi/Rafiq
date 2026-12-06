//! Native Win32 Foreground Window + PDH 3D GPU Load Activity Sensor (zero PowerShell).

use serde::Serialize;
use std::time::{SystemTime, UNIX_EPOCH};

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DetectedActivityState {
    pub active: bool,
    pub category: String,
    pub app_name: String,
    pub window_title: String,
    pub is_fullscreen: bool,
    pub gpu_load_pct: f64,
    pub reason: String,
    pub checked_at: u64,
}

fn now_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

#[cfg(windows)]
mod win_impl {
    use super::*;
    use std::ffi::OsString;
    use std::os::windows::ffi::OsStringExt;
    use std::thread;
    use std::time::Duration;
    use windows::core::{w, PCWSTR, PWSTR};
    use windows::Win32::Foundation::{CloseHandle, MAX_PATH, RECT};
    use windows::Win32::Graphics::Gdi::{
        GetMonitorInfoW, MonitorFromWindow, MONITORINFO, MONITOR_DEFAULTTONEAREST,
    };
    use windows::Win32::System::Performance::{
        PdhAddEnglishCounterW, PdhCloseQuery, PdhCollectQueryData, PdhGetFormattedCounterArrayW,
        PdhOpenQueryW, PDH_FMT_COUNTERVALUE_ITEM_W, PDH_FMT_DOUBLE,
    };
    use windows::Win32::System::Threading::{
        OpenProcess, QueryFullProcessImageNameW, PROCESS_NAME_WIN32,
        PROCESS_QUERY_LIMITED_INFORMATION,
    };
    use windows::Win32::UI::WindowsAndMessaging::{
        GetForegroundWindow, GetWindowRect, GetWindowTextW, GetWindowThreadProcessId,
    };

    const SHELL_PROCESSES: &[&str] = &[
        "explorer",
        "searchhost",
        "shellexperiencehost",
        "startmenuexperiencehost",
        "lockapp",
        "rafiq",
        "applicationframehost",
        "dwm",
        "idle",
        "system",
        "textinputhost",
    ];

    const MOVIE_PROCESSES: &[&str] = &[
        "vlc",
        "mpv",
        "mpc-hc",
        "mpc-hc64",
        "mpc-be",
        "mpc-be64",
        "potplayermini",
        "potplayermini64",
        "kodi",
        "plex",
        "netflix",
        "wmplayer",
        "video.ui",
    ];

    const RENDER_PROCESSES: &[&str] = &[
        "blender",
        "adobe premiere pro",
        "afterfx",
        "resolve",
        "cinema 4d",
        "3dsmax",
        "maya",
        "houdini",
        "unrealengine",
        "ue4editor",
        "unrealeditor",
        "unity",
        "obs64",
        "handbrake",
        "ffmpeg",
        "topaz video ai",
    ];

    const GAME_KEYWORDS: &[&str] = &[
        "valorant",
        "cs2",
        "csgo",
        "dota2",
        "league of legends",
        "fortnite",
        "apex",
        "overwatch",
        "cod",
        "gta5",
        "rdr2",
        "cyberpunk",
        "eldenring",
        "minecraft",
        "roblox",
        "fc24",
        "fc25",
        "fifa",
        "pubg",
        "warzone",
        "genshin",
        "rocketleague",
        "steam",
        "epicgames",
        "win64-shipping",
    ];

    fn sample_gpu_3d_load_pct() -> f64 {
        unsafe {
            let mut query = std::mem::MaybeUninit::zeroed();
            if PdhOpenQueryW(PCWSTR::null(), 0, query.as_mut_ptr()) != 0 {
                return 0.0;
            }
            let query = query.assume_init();
            let mut counter = std::mem::MaybeUninit::zeroed();
            let add_status = PdhAddEnglishCounterW(
                query,
                w!("\\GPU Engine(*engtype_3D)\\Utilization Percentage"),
                0,
                counter.as_mut_ptr(),
            );
            if add_status != 0 {
                let _ = PdhCloseQuery(query);
                return 0.0;
            }
            let counter = counter.assume_init();

            if PdhCollectQueryData(query) != 0 {
                let _ = PdhCloseQuery(query);
                return 0.0;
            }
            thread::sleep(Duration::from_millis(120));
            if PdhCollectQueryData(query) != 0 {
                let _ = PdhCloseQuery(query);
                return 0.0;
            }

            let mut buf_size: u32 = 0;
            let mut item_count: u32 = 0;
            let first = PdhGetFormattedCounterArrayW(
                counter,
                PDH_FMT_DOUBLE,
                &mut buf_size,
                &mut item_count,
                None,
            );
            const PDH_MORE_DATA: u32 = 0x8000_07D2;
            let mut total = 0.0f64;

            if (first == PDH_MORE_DATA || first == 0) && buf_size > 0 && item_count > 0 {
                let mut raw = vec![0u8; buf_size as usize];
                let items_ptr = raw.as_mut_ptr() as *mut PDH_FMT_COUNTERVALUE_ITEM_W;
                if PdhGetFormattedCounterArrayW(
                    counter,
                    PDH_FMT_DOUBLE,
                    &mut buf_size,
                    &mut item_count,
                    Some(items_ptr),
                ) == 0
                {
                    let slice = std::slice::from_raw_parts(items_ptr, item_count as usize);
                    for item in slice {
                        if item.FmtValue.CStatus == 0 {
                            let v = item.FmtValue.Anonymous.doubleValue;
                            if v.is_finite() && v > 0.0 {
                                total += v;
                            }
                        }
                    }
                }
            }

            let _ = PdhCloseQuery(query);
            total.clamp(0.0, 100.0)
        }
    }

    pub fn detect(gpu_threshold: f64) -> DetectedActivityState {
        let checked_at = now_ms();
        let threshold = gpu_threshold.clamp(5.0, 95.0);

        unsafe {
            let hwnd = GetForegroundWindow();
            if hwnd.0.is_null() {
                return DetectedActivityState {
                    active: false,
                    category: "none".into(),
                    app_name: String::new(),
                    window_title: String::new(),
                    is_fullscreen: false,
                    gpu_load_pct: 0.0,
                    reason: String::new(),
                    checked_at,
                };
            }

            let mut title_buf = [0u16; 512];
            let title_len = GetWindowTextW(hwnd, &mut title_buf);
            let window_title = if title_len > 0 {
                OsString::from_wide(&title_buf[..title_len as usize])
                    .to_string_lossy()
                    .trim()
                    .to_string()
            } else {
                String::new()
            };

            let mut pid: u32 = 0;
            GetWindowThreadProcessId(hwnd, Some(&mut pid));

            let mut proc_name = String::new();
            if pid != 0 {
                if let Ok(handle) = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, false, pid) {
                    let mut path_buf = vec![0u16; MAX_PATH as usize * 2];
                    let mut len = path_buf.len() as u32;
                    if QueryFullProcessImageNameW(
                        handle,
                        PROCESS_NAME_WIN32,
                        PWSTR(path_buf.as_mut_ptr()),
                        &mut len,
                    )
                    .is_ok()
                        && len > 0
                    {
                        let full = OsString::from_wide(&path_buf[..len as usize])
                            .to_string_lossy()
                            .to_string();
                        proc_name = full
                            .rsplit(['\\', '/'])
                            .next()
                            .unwrap_or(&full)
                            .trim_end_matches(".exe")
                            .trim_end_matches(".EXE")
                            .to_string();
                    }
                    let _ = CloseHandle(handle);
                }
            }

            let proc_lower = proc_name.to_ascii_lowercase();
            let title_lower = window_title.to_ascii_lowercase();
            if SHELL_PROCESSES.contains(&proc_lower.as_str()) {
                return DetectedActivityState {
                    active: false,
                    category: "none".into(),
                    app_name: proc_name,
                    window_title,
                    is_fullscreen: false,
                    gpu_load_pct: 0.0,
                    reason: "shell".into(),
                    checked_at,
                };
            }

            let mut win_rect = RECT::default();
            let mut is_fullscreen = false;
            if GetWindowRect(hwnd, &mut win_rect).is_ok() {
                let hmon = MonitorFromWindow(hwnd, MONITOR_DEFAULTTONEAREST);
                let mut info = MONITORINFO {
                    cbSize: std::mem::size_of::<MONITORINFO>() as u32,
                    ..Default::default()
                };
                if GetMonitorInfoW(hmon, &mut info).as_bool() {
                    let mr = info.rcMonitor;
                    let w_match = (win_rect.right - win_rect.left) >= (mr.right - mr.left) - 4;
                    let h_match = (win_rect.bottom - win_rect.top) >= (mr.bottom - mr.top) - 4;
                    is_fullscreen = w_match && h_match;
                }
            }

            let gpu_load_pct = (sample_gpu_3d_load_pct() * 10.0).round() / 10.0;

            let is_render = RENDER_PROCESSES.iter().any(|k| proc_lower.contains(k));
            let is_movie = MOVIE_PROCESSES.iter().any(|k| proc_lower.contains(k))
                || (is_fullscreen
                    && (title_lower.contains("youtube")
                        || title_lower.contains("netflix")
                        || title_lower.contains("prime video")
                        || title_lower.contains("shahid")
                        || title_lower.contains("twitch")));
            let is_known_game = GAME_KEYWORDS.iter().any(|k| proc_lower.contains(k));

            let (active, category, reason) = if is_render && (gpu_load_pct >= threshold || is_fullscreen) {
                (true, "render", "Active 3D / video render workload")
            } else if is_movie && is_fullscreen {
                (true, "movie", "Fullscreen video playback")
            } else if is_known_game || (is_fullscreen && gpu_load_pct >= threshold) {
                (true, "game", "Fullscreen or GPU-intensive game session")
            } else if gpu_load_pct >= (threshold + 18.0).min(85.0) {
                (true, "render", "High 3D GPU load detected")
            } else {
                (false, "none", "")
            };

            DetectedActivityState {
                active,
                category: category.into(),
                app_name: if proc_name.is_empty() {
                    window_title.clone()
                } else {
                    proc_name
                },
                window_title,
                is_fullscreen,
                gpu_load_pct,
                reason: reason.into(),
                checked_at,
            }
        }
    }
}

pub fn get_system_activity(gpu_threshold: f64) -> DetectedActivityState {
    #[cfg(windows)]
    {
        win_impl::detect(gpu_threshold)
    }
    #[cfg(not(windows))]
    {
        let _ = gpu_threshold;
        DetectedActivityState {
            active: false,
            category: "none".into(),
            app_name: String::new(),
            window_title: String::new(),
            is_fullscreen: false,
            gpu_load_pct: 0.0,
            reason: String::new(),
            checked_at: now_ms(),
        }
    }
}
