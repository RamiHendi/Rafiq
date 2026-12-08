#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

#[cfg(windows)]
fn configure_webview2_environment() {
    const REQUIRED_FLAGS: &[&str] = &[
        "--autoplay-policy=no-user-gesture-required",
        "--disable-background-timer-throttling",
        "--disable-backgrounding-occluded-windows",
        "--disable-renderer-backgrounding",
    ];

    let existing = std::env::var("WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS").unwrap_or_default();
    let mut parts: Vec<String> = existing
        .split_whitespace()
        .map(|s| s.to_string())
        .collect();
    for flag in REQUIRED_FLAGS {
        if !parts.iter().any(|p| p.eq_ignore_ascii_case(flag)) {
            parts.push((*flag).to_string());
        }
    }
    std::env::set_var("WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS", parts.join(" "));

    let is_portable = std::env::args().any(|a| a.eq_ignore_ascii_case("--portable"))
        || std::env::current_exe()
            .ok()
            .map(|exe| {
                let name_portable = exe
                    .file_name()
                    .and_then(|s| s.to_str())
                    .map(|n| n.to_ascii_lowercase().contains("portable"))
                    .unwrap_or(false);
                let flag_portable = exe
                    .parent()
                    .map(|d| d.join("portable.flag").exists())
                    .unwrap_or(false);
                name_portable || flag_portable
            })
            .unwrap_or(false);

    if is_portable && std::env::var_os("WEBVIEW2_USER_DATA_FOLDER").is_none() {
        if let Ok(exe) = std::env::current_exe() {
            if let Some(dir) = exe.parent() {
                let wv_dir = dir.join("RafiqData").join("WebView2");
                if std::fs::create_dir_all(&wv_dir).is_ok() {
                    std::env::set_var("WEBVIEW2_USER_DATA_FOLDER", &wv_dir);
                }
            }
        }
    }
}

fn main() {
    #[cfg(windows)]
    configure_webview2_environment();

    rafiq_lib::run();
}
