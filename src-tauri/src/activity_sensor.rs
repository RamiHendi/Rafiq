
use crate::diagnostics::RafiqError;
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
    use parking_lot::Mutex;
    use std::ffi::OsString;
    use std::os::windows::ffi::OsStringExt;
    use std::sync::OnceLock;
    use std::thread;
    use std::time::Duration;
    use windows::core::{w, BOOL, PCWSTR, PWSTR};
    use windows::Win32::Foundation::{CloseHandle, HWND, LPARAM, MAX_PATH, RECT};
    use windows::Win32::Graphics::Dwm::{
        DwmGetWindowAttribute, DWMWA_CLOAKED, DWMWA_EXTENDED_FRAME_BOUNDS,
    };
    use windows::Win32::Graphics::Gdi::{
        GetMonitorInfoW, MonitorFromWindow, MONITORINFO, MONITOR_DEFAULTTONEAREST,
    };
    use windows::Win32::System::Performance::{
        PdhAddEnglishCounterW, PdhCloseQuery, PdhCollectQueryData, PdhGetFormattedCounterArrayW,
        PdhOpenQueryW, PDH_FMT_COUNTERVALUE_ITEM_W, PDH_FMT_DOUBLE, PDH_HCOUNTER, PDH_HQUERY,
    };
    use windows::Win32::System::Threading::{
        OpenProcess, QueryFullProcessImageNameW, PROCESS_NAME_WIN32,
        PROCESS_QUERY_LIMITED_INFORMATION,
    };
    use windows::Win32::UI::Shell::{
        SHQueryUserNotificationState, QUNS_RUNNING_D3D_FULL_SCREEN,
    };
    use windows::Win32::UI::WindowsAndMessaging::{
        EnumWindows, GetClassNameW, GetForegroundWindow, GetWindowLongW, GetWindowRect,
        GetWindowTextW, GetWindowThreadProcessId, IsIconic, IsWindowVisible, GWL_STYLE,
        WS_CAPTION,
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
        "shellhost",
        "widgets",
        "taskmgr",
    ];

    const BROWSER_PROCESSES: &[&str] = &[
        "chrome",
        "msedge",
        "firefox",
        "brave",
        "opera",
        "opera_gx",
        "vivaldi",
        "waterfox",
        "librewolf",
        "arc",
        "thorium",
        "zen",
        "iexplore",
    ];

    const NON_GAME_FULLSCREEN_PROCESSES: &[&str] = &[
        "code",
        "devenv",
        "rider64",
        "idea64",
        "webstorm64",
        "pycharm64",
        "clion64",
        "cursor",
        "windsurf",
        "windowsterminal",
        "powershell",
        "pwsh",
        "cmd",
        "conhost",
        "notepad",
        "notepad++",
        "winword",
        "excel",
        "powerpnt",
        "onenote",
        "outlook",
        "acrobat",
        "acrord32",
        "foxitpdfreader",
        "sumatrapdf",
        "slack",
        "discord",
        "ms-teams",
        "teams",
        "telegram",
        "whatsapp",
        "zoom",
        "obsidian",
        "notion",
        "figma",
        "photoshop",
        "illustrator",
        "lightroom",
        "mstsc",
        "vmware",
        "virtualboxvm",
        "anydesk",
        "teamviewer",
        "parsec",
        "spotify",
        "photos",
        "mspaint",
        "snippingtool",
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
        "stremio",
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
        "davinci",
    ];

    const GAME_KEYWORDS: &[&str] = &[
        "win64-shipping",
        "win32-shipping",
        "valorant",
        "cs2",
        "csgo",
        "dota2",
        "league of legends",
        "fortnite",
        "apex",
        "r5apex",
        "overwatch",
        "cod",
        "modernwarfare",
        "blackops",
        "gta5",
        "gtav",
        "rdr2",
        "cyberpunk",
        "eldenring",
        "witcher3",
        "minecraft",
        "roblox",
        "fc24",
        "fc25",
        "fc26",
        "fifa",
        "efootball",
        "pubg",
        "tslgame",
        "warzone",
        "genshin",
        "starrail",
        "zenless",
        "rocketleague",
        "bg3",
        "baldur",
        "starfield",
        "skyrim",
        "fallout",
        "helldivers",
        "palworld",
        "destiny2",
        "warframe",
        "forza",
        "horizon",
        "spider",
        "godofwar",
        "ghostoftsushima",
        "hogwarts",
        "alanwake",
        "residentevil",
        "re4",
        "re2",
        "doom",
        "halo",
        "diablo",
        "pathofexile",
        "wow",
        "starcraft",
        "rainbowsix",
        "assassin",
        "farcry",
        "battlefield",
        "bf2042",
        "tekken",
        "streetfighter",
        "mortalkombat",
        "sekiro",
        "darksouls",
        "armoredcore",
        "wukong",
        "silenthill",
        "stalker",
        "monsterhunter",
        "deadbydaylight",
        "rustclient",
        "escapefromtarkov",
        "dayz",
        "readyornot",
        "phasmophobia",
        "dyinglight",
        "tombraider",
        "uncharted",
        "tlou",
        "lastofus",
        "daysgone",
        "deathstranding",
        "hitman",
        "watchdogs",
        "mafia",
        "borderlands",
        "valheim",
        "assetto",
        "beamng",
        "nba2k",
        "flightsimulator",
        "eurotrucks",
    ];

    const GAME_PATH_MARKERS: &[&str] = &[
        "\\steamapps\\",
        "\\epic games\\",
        "\\riot games\\",
        "\\ubisoft",
        "\\ea games\\",
        "\\origin games\\",
        "\\xboxgames\\",
        "\\gog games\\",
        "\\gog galaxy\\games\\",
        "\\battle.net\\",
        "\\rockstar games\\",
        "\\hoyoverse\\",
        "\\mihoyo\\",
        "\\games\\",
    ];

    const GAME_CLASS_KEYWORDS: &[&str] = &[
        "unrealwindow",
        "unitywndclass",
        "sdl_app",
        "glfw",
        "cryengine",
        "source2",
        "valve001",
        "r5apex",
        "grcwindow",
        "frostbite",
        "re_engine",
        "anvil",
        "idtech",
        "direct3d",
        "d3d",
    ];

    struct PdhGpuSampler {
        query: PDH_HQUERY,
        counter: PDH_HCOUNTER,
    }

    unsafe impl Send for PdhGpuSampler {}

    impl Drop for PdhGpuSampler {
        fn drop(&mut self) {
            unsafe {
                let _ = PdhCloseQuery(self.query);
            }
        }
    }

    impl PdhGpuSampler {
        fn open() -> Result<Self, RafiqError> {
            unsafe {
                let mut query = PDH_HQUERY::default();
                let open_status = PdhOpenQueryW(PCWSTR::null(), 0, &mut query);
                if open_status != 0 {
                    return Err(RafiqError::Pdh {
                        context: "PdhOpenQueryW".into(),
                        status: format!("0x{:08X}", open_status),
                    });
                }
                let mut counter = PDH_HCOUNTER::default();
                let add_status = PdhAddEnglishCounterW(
                    query,
                    w!("\\GPU Engine(*engtype_3D*)\\Utilization Percentage"),
                    0,
                    &mut counter,
                );
                if add_status != 0 {
                    let _ = PdhCloseQuery(query);
                    return Err(RafiqError::Pdh {
                        context: "PdhAddEnglishCounterW(GPU 3D)".into(),
                        status: format!("0x{:08X}", add_status),
                    });
                }
                let warm_status = PdhCollectQueryData(query);
                if warm_status != 0 {
                    let _ = PdhCloseQuery(query);
                    return Err(RafiqError::Pdh {
                        context: "PdhCollectQueryData(warmup)".into(),
                        status: format!("0x{:08X}", warm_status),
                    });
                }
                thread::sleep(Duration::from_millis(120));
                Ok(Self { query, counter })
            }
        }

        fn sample(&mut self) -> Result<f64, RafiqError> {
            const PDH_MORE_DATA: u32 = 0x8000_07D2;
            const PDH_NO_DATA: u32 = 0x8000_07D5;

            unsafe {
                let collect_status = PdhCollectQueryData(self.query);
                if collect_status != 0 {
                    return Err(RafiqError::Pdh {
                        context: "PdhCollectQueryData".into(),
                        status: format!("0x{:08X}", collect_status),
                    });
                }

                let mut buf_size: u32 = 0;
                let mut item_count: u32 = 0;
                let first = PdhGetFormattedCounterArrayW(
                    self.counter,
                    PDH_FMT_DOUBLE,
                    &mut buf_size,
                    &mut item_count,
                    None,
                );
                if first == PDH_NO_DATA || buf_size == 0 || item_count == 0 {
                    return Ok(0.0);
                }
                if first != PDH_MORE_DATA && first != 0 {
                    return Err(RafiqError::Pdh {
                        context: "PdhGetFormattedCounterArrayW(size)".into(),
                        status: format!("0x{:08X}", first),
                    });
                }

                let aligned_u64_len = ((buf_size as usize) + 7) / 8;
                let mut aligned_buf = vec![0u64; aligned_u64_len.max(1)];
                let items_ptr = aligned_buf.as_mut_ptr() as *mut PDH_FMT_COUNTERVALUE_ITEM_W;
                let second = PdhGetFormattedCounterArrayW(
                    self.counter,
                    PDH_FMT_DOUBLE,
                    &mut buf_size,
                    &mut item_count,
                    Some(items_ptr),
                );
                if second != 0 {
                    return Err(RafiqError::Pdh {
                        context: "PdhGetFormattedCounterArrayW(data)".into(),
                        status: format!("0x{:08X}", second),
                    });
                }

                let required_bytes =
                    (item_count as usize).saturating_mul(std::mem::size_of::<PDH_FMT_COUNTERVALUE_ITEM_W>());
                if required_bytes > aligned_buf.len().saturating_mul(8) {
                    return Err(RafiqError::Pdh {
                        context: "PdhGetFormattedCounterArrayW(bounds)".into(),
                        status: "BUFFER_OVERFLOW".into(),
                    });
                }

                let mut total = 0.0f64;
                let slice = std::slice::from_raw_parts(items_ptr, item_count as usize);
                for item in slice {
                    if item.FmtValue.CStatus == 0 {
                        let v = item.FmtValue.Anonymous.doubleValue;
                        if v.is_finite() && v > 0.0 {
                            total += v;
                        }
                    }
                }
                Ok(total.clamp(0.0, 100.0))
            }
        }
    }

    static GPU_SAMPLER: OnceLock<Mutex<Option<PdhGpuSampler>>> = OnceLock::new();

    fn sample_gpu_3d_load_pct() -> Result<f64, RafiqError> {
        let mutex = GPU_SAMPLER.get_or_init(|| Mutex::new(None));
        let mut guard = mutex.lock();
        if guard.is_none() {
            *guard = Some(PdhGpuSampler::open()?);
        }
        if let Some(ref mut sampler) = *guard {
            match sampler.sample() {
                Ok(pct) => Ok(pct),
                Err(_) => {
                    *guard = None;
                    let mut fresh = PdhGpuSampler::open()?;
                    let pct = fresh.sample()?;
                    *guard = Some(fresh);
                    Ok(pct)
                }
            }
        } else {
            Ok(0.0)
        }
    }

    struct WindowProbe {
        proc_name: String,
        full_path_lower: String,
        window_title: String,
        class_lower: String,
        is_fullscreen: bool,
        is_borderless: bool,
        is_cloaked: bool,
    }

    unsafe fn rect_covers_monitor(wr: RECT, mr: RECT) -> bool {
        let w_ok = (wr.right - wr.left) >= (mr.right - mr.left) - 8;
        let h_ok = (wr.bottom - wr.top) >= (mr.bottom - mr.top) - 8;
        let pos_ok = wr.left <= mr.left + 8 && wr.top <= mr.top + 8;
        w_ok && h_ok && pos_ok
    }

    unsafe fn probe_window(hwnd: HWND) -> WindowProbe {
        let mut cloaked: u32 = 0;
        let _ = DwmGetWindowAttribute(
            hwnd,
            DWMWA_CLOAKED,
            &mut cloaked as *mut u32 as *mut std::ffi::c_void,
            std::mem::size_of::<u32>() as u32,
        );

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

        let mut class_buf = [0u16; 256];
        let class_len = GetClassNameW(hwnd, &mut class_buf);
        let class_lower = if class_len > 0 {
            OsString::from_wide(&class_buf[..class_len as usize])
                .to_string_lossy()
                .to_ascii_lowercase()
        } else {
            String::new()
        };

        let mut pid: u32 = 0;
        GetWindowThreadProcessId(hwnd, Some(&mut pid));

        let mut proc_name = String::new();
        let mut full_path_lower = String::new();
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
                    full_path_lower = full.to_ascii_lowercase();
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

        let style = GetWindowLongW(hwnd, GWL_STYLE) as u32;
        let is_borderless = (style & WS_CAPTION.0) == 0;

        let hmon = MonitorFromWindow(hwnd, MONITOR_DEFAULTTONEAREST);
        let mut info = MONITORINFO {
            cbSize: std::mem::size_of::<MONITORINFO>() as u32,
            ..Default::default()
        };
        let mut is_fullscreen = false;
        if GetMonitorInfoW(hmon, &mut info).as_bool() {
            let mr = info.rcMonitor;
            let mut dwm_rect = RECT::default();
            if DwmGetWindowAttribute(
                hwnd,
                DWMWA_EXTENDED_FRAME_BOUNDS,
                &mut dwm_rect as *mut RECT as *mut std::ffi::c_void,
                std::mem::size_of::<RECT>() as u32,
            )
            .is_ok()
                && rect_covers_monitor(dwm_rect, mr)
            {
                is_fullscreen = true;
            }
            if !is_fullscreen {
                let mut win_rect = RECT::default();
                if GetWindowRect(hwnd, &mut win_rect).is_ok() && rect_covers_monitor(win_rect, mr) {
                    is_fullscreen = true;
                }
            }
        }

        WindowProbe {
            proc_name,
            full_path_lower,
            window_title,
            class_lower,
            is_fullscreen,
            is_borderless,
            is_cloaked: cloaked != 0,
        }
    }

    fn classify_probe(
        probe: &WindowProbe,
        quns_d3d_fullscreen: bool,
        gpu_load_pct: f64,
        threshold: f64,
        checked_at: u64,
    ) -> DetectedActivityState {
        let proc_lower = probe.proc_name.to_ascii_lowercase();
        let title_lower = probe.window_title.to_ascii_lowercase();
        let is_shell = !proc_lower.is_empty() && SHELL_PROCESSES.contains(&proc_lower.as_str());
        let is_browser = !proc_lower.is_empty() && BROWSER_PROCESSES.contains(&proc_lower.as_str());
        let is_non_game_app = !proc_lower.is_empty()
            && NON_GAME_FULLSCREEN_PROCESSES.contains(&proc_lower.as_str());

        let is_render = !proc_lower.is_empty()
            && RENDER_PROCESSES.iter().any(|k| proc_lower.contains(k));
        let is_movie = (!proc_lower.is_empty()
            && MOVIE_PROCESSES.iter().any(|k| proc_lower.contains(k)))
            || (probe.is_fullscreen
                && (title_lower.contains("youtube")
                    || title_lower.contains("netflix")
                    || title_lower.contains("prime video")
                    || title_lower.contains("shahid")
                    || title_lower.contains("twitch")
                    || title_lower.contains("disney+")));
        let is_known_game = (!proc_lower.is_empty()
            && GAME_KEYWORDS.iter().any(|k| proc_lower.contains(k)))
            || GAME_PATH_MARKERS
                .iter()
                .any(|m| probe.full_path_lower.contains(m))
            || GAME_CLASS_KEYWORDS
                .iter()
                .any(|c| probe.class_lower.contains(c));

        let effective_fullscreen = probe.is_fullscreen || quns_d3d_fullscreen;

        let (active, category, reason) = if is_shell && !quns_d3d_fullscreen {
            (false, "none", "shell")
        } else if quns_d3d_fullscreen && !is_movie && !is_render {
            (true, "game", "Direct3D / Vulkan exclusive fullscreen game")
        } else if is_render && (gpu_load_pct >= threshold || effective_fullscreen) {
            (true, "render", "Active 3D / video render workload")
        } else if is_movie && effective_fullscreen {
            (true, "movie", "Fullscreen video playback")
        } else if is_known_game {
            (true, "game", "Active game session detected")
        } else if probe.is_fullscreen
            && !is_browser
            && !is_non_game_app
            && (probe.is_borderless || gpu_load_pct >= 8.0 || proc_lower.is_empty())
        {
            (true, "game", "Borderless or fullscreen game session")
        } else if probe.is_fullscreen && gpu_load_pct >= threshold {
            (true, "game", "Fullscreen GPU-intensive session")
        } else if !is_shell && gpu_load_pct >= (threshold + 18.0).min(85.0) {
            (true, "render", "High 3D GPU load detected")
        } else {
            (false, "none", "")
        };

        let display_name = if !probe.proc_name.is_empty() {
            probe.proc_name.clone()
        } else if !probe.window_title.is_empty() {
            probe.window_title.clone()
        } else if quns_d3d_fullscreen {
            "Fullscreen Game".to_string()
        } else {
            String::new()
        };

        DetectedActivityState {
            active,
            category: category.into(),
            app_name: display_name,
            window_title: probe.window_title.clone(),
            is_fullscreen: effective_fullscreen,
            gpu_load_pct,
            reason: reason.into(),
            checked_at,
        }
    }

    unsafe fn find_background_fullscreen_game(
        gpu_load_pct: f64,
        threshold: f64,
        checked_at: u64,
    ) -> Option<DetectedActivityState> {
        struct SearchCtx {
            gpu_load_pct: f64,
            threshold: f64,
            checked_at: u64,
            found: Option<DetectedActivityState>,
        }

        unsafe extern "system" fn enum_proc(hwnd: HWND, lparam: LPARAM) -> BOOL {
            let ctx = &mut *(lparam.0 as *mut SearchCtx);
            if !IsWindowVisible(hwnd).as_bool() || IsIconic(hwnd).as_bool() {
                return BOOL::from(true);
            }
            let probe = probe_window(hwnd);
            if probe.is_cloaked || !probe.is_fullscreen {
                return BOOL::from(true);
            }
            let state = classify_probe(
                &probe,
                false,
                ctx.gpu_load_pct,
                ctx.threshold,
                ctx.checked_at,
            );
            if state.active && state.category == "game" {
                ctx.found = Some(state);
                return BOOL::from(false);
            }
            BOOL::from(true)
        }

        let mut ctx = SearchCtx {
            gpu_load_pct,
            threshold,
            checked_at,
            found: None,
        };
        let _ = EnumWindows(Some(enum_proc), LPARAM(&mut ctx as *mut SearchCtx as isize));
        ctx.found
    }

    pub fn detect(gpu_threshold: f64) -> Result<(DetectedActivityState, Option<RafiqError>), RafiqError> {
        let checked_at = now_ms();
        let threshold = gpu_threshold.clamp(5.0, 95.0);

        unsafe {
            let quns_d3d_fullscreen = SHQueryUserNotificationState()
                .map(|s| s == QUNS_RUNNING_D3D_FULL_SCREEN)
                .unwrap_or(false);

            let (raw_gpu, gpu_err) = match sample_gpu_3d_load_pct() {
                Ok(v) => (v, None),
                Err(e) => (0.0, Some(e)),
            };
            let gpu_load_pct = (raw_gpu * 10.0).round() / 10.0;

            let hwnd = GetForegroundWindow();
            if hwnd.0.is_null() {
                if quns_d3d_fullscreen {
                    return Ok((
                        DetectedActivityState {
                            active: true,
                            category: "game".into(),
                            app_name: "Fullscreen Game".into(),
                            window_title: String::new(),
                            is_fullscreen: true,
                            gpu_load_pct,
                            reason: "Direct3D / Vulkan exclusive fullscreen game".into(),
                            checked_at,
                        },
                        gpu_err,
                    ));
                }
                return Ok((
                    DetectedActivityState {
                        active: false,
                        category: "none".into(),
                        app_name: String::new(),
                        window_title: String::new(),
                        is_fullscreen: false,
                        gpu_load_pct,
                        reason: String::new(),
                        checked_at,
                    },
                    gpu_err,
                ));
            }

            let probe = probe_window(hwnd);
            if probe.is_cloaked && !quns_d3d_fullscreen {
                return Ok((
                    DetectedActivityState {
                        active: false,
                        category: "none".into(),
                        app_name: String::new(),
                        window_title: String::new(),
                        is_fullscreen: false,
                        gpu_load_pct,
                        reason: "cloaked".into(),
                        checked_at,
                    },
                    gpu_err,
                ));
            }

            let proc_lower = probe.proc_name.to_ascii_lowercase();
            if proc_lower == "rafiq" && !quns_d3d_fullscreen {
                if let Some(bg_game) =
                    find_background_fullscreen_game(gpu_load_pct, threshold, checked_at)
                {
                    return Ok((bg_game, gpu_err));
                }
            }

            let detected = classify_probe(
                &probe,
                quns_d3d_fullscreen,
                gpu_load_pct,
                threshold,
                checked_at,
            );
            Ok((detected, gpu_err))
        }
    }
}

pub fn get_system_activity(
    gpu_threshold: f64,
) -> Result<(DetectedActivityState, Option<RafiqError>), RafiqError> {
    #[cfg(windows)]
    {
        win_impl::detect(gpu_threshold)
    }
    #[cfg(not(windows))]
    {
        let _ = gpu_threshold;
        Ok((
            DetectedActivityState {
                active: false,
                category: "none".into(),
                app_name: String::new(),
                window_title: String::new(),
                is_fullscreen: false,
                gpu_load_pct: 0.0,
                reason: String::new(),
                checked_at: now_ms(),
            },
            None,
        ))
    }
}
