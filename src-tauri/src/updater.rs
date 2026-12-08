
use crate::diagnostics::{DiagnosticsStore, RafiqError};
use serde::{Deserialize, Serialize};
use std::sync::OnceLock;
use tauri::AppHandle;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateCheckResult {
    pub ok: bool,
    pub current_version: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub latest_version: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub has_update: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub release_url: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub release_name: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub github_repo: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<String>,
}

#[derive(Debug, Deserialize)]
struct GithubReleaseApi {
    tag_name: Option<String>,
    name: Option<String>,
    html_url: Option<String>,
    draft: Option<bool>,
    prerelease: Option<bool>,
}

static SHARED_HTTP_CLIENT: OnceLock<Result<reqwest::Client, String>> = OnceLock::new();

fn http_client() -> Result<&'static reqwest::Client, String> {
    SHARED_HTTP_CLIENT
        .get_or_init(|| {
            reqwest::Client::builder()
                .timeout(std::time::Duration::from_secs(8))
                .user_agent(concat!("Rafiq/", env!("CARGO_PKG_VERSION")))
                .build()
                .map_err(|e| e.to_string())
        })
        .as_ref()
        .map_err(|e| e.clone())
}

pub fn normalize_version(raw: &str) -> String {
    let trimmed = raw.trim().trim_start_matches(['v', 'V']);
    trimmed
        .split(['-', '+'])
        .next()
        .unwrap_or("")
        .trim()
        .to_string()
}

pub fn compare_semver(latest_raw: &str, current_raw: &str) -> i32 {
    let parse = |s: &str| -> Vec<u32> {
        normalize_version(s)
            .split('.')
            .map(|p| p.parse::<u32>().unwrap_or(0))
            .collect()
    };
    let a = parse(latest_raw);
    let b = parse(current_raw);
    let max_len = a.len().max(b.len()).max(3);
    for i in 0..max_len {
        let av = *a.get(i).unwrap_or(&0);
        let bv = *b.get(i).unwrap_or(&0);
        if av > bv {
            return 1;
        }
        if av < bv {
            return -1;
        }
    }
    0
}

pub fn is_valid_github_repo(repo: &str) -> bool {
    let parts: Vec<&str> = repo.trim().split('/').collect();
    if parts.len() != 2 {
        return false;
    }
    parts.iter().all(|seg| {
        !seg.is_empty()
            && seg
                .chars()
                .all(|c| c.is_ascii_alphanumeric() || matches!(c, '_' | '.' | '-'))
    })
}

fn update_error(
    current_version: String,
    repo: Option<String>,
    err: String,
) -> UpdateCheckResult {
    UpdateCheckResult {
        ok: false,
        current_version,
        latest_version: None,
        has_update: None,
        release_url: None,
        release_name: None,
        github_repo: repo,
        error: Some(err),
    }
}

pub async fn check_github_updates(
    current_version: String,
    default_repo: String,
    repo_override: Option<String>,
    diagnostics: &DiagnosticsStore,
    _app: Option<&AppHandle>,
) -> UpdateCheckResult {
    let repo = repo_override
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
        .unwrap_or(default_repo);

    if !is_valid_github_repo(&repo) {
        let msg = if repo.is_empty() {
            "GitHub repository not configured".to_string()
        } else {
            format!("Invalid GitHub repository format: '{}'", repo)
        };
        diagnostics.record_info("updater", "check_github_updates", &msg);
        return update_error(current_version, None, msg);
    }

    let client = match http_client() {
        Ok(c) => c,
        Err(e) => {
            diagnostics.record_error(
                None,
                "updater",
                "http_client",
                format!("HTTP client initialization failed: {}", e),
                None,
            );
            return update_error(current_version, Some(repo), e);
        }
    };

    let url = format!("https://api.github.com/repos/{}/releases/latest", repo);
    let resp = match client
        .get(&url)
        .header("Accept", "application/vnd.github+json")
        .send()
        .await
    {
        Ok(r) => r,
        Err(e) => {
            let msg = format!("GitHub release request failed: {}", e);
            diagnostics.record_info("updater", "check_github_updates", &msg);
            return update_error(current_version, Some(repo), msg);
        }
    };

    if !resp.status().is_success() {
        let msg = format!("GitHub Releases API returned HTTP {}", resp.status().as_u16());
        diagnostics.record_info("updater", "check_github_updates", &msg);
        return update_error(current_version, Some(repo), msg);
    }

    let data = match resp.json::<GithubReleaseApi>().await {
        Ok(d) => d,
        Err(e) => {
            let msg = format!("GitHub Releases JSON parse failed: {}", e);
            diagnostics.record_error(None, "updater", "parse_release", &msg, None);
            return update_error(current_version, Some(repo), msg);
        }
    };

    if data.draft.unwrap_or(false) || data.prerelease.unwrap_or(false) {
        return update_error(
            current_version,
            Some(repo),
            "Latest release is marked draft or prerelease".into(),
        );
    }

    let Some(tag_name) = data.tag_name else {
        return update_error(
            current_version,
            Some(repo),
            "GitHub release payload missing tag_name".into(),
        );
    };

    let latest_version = normalize_version(&tag_name);
    let current_norm = normalize_version(&current_version);
    let has_update = compare_semver(&latest_version, &current_norm) > 0;
    let release_url = data
        .html_url
        .filter(|u| u.starts_with("https://github.com/"))
        .unwrap_or_else(|| format!("https://github.com/{}/releases/tag/{}", repo, tag_name));

    UpdateCheckResult {
        ok: true,
        current_version: current_norm,
        latest_version: Some(latest_version),
        has_update: Some(has_update),
        release_url: Some(release_url),
        release_name: Some(data.name.unwrap_or(tag_name)),
        github_repo: Some(repo),
        error: None,
    }
}

pub fn open_https_url(url: &str) -> Result<bool, RafiqError> {
    let trimmed = url.trim();
    if !trimmed.starts_with("https://")
        || trimmed.chars().any(|c| c.is_control() || c == '"')
    {
        return Err(RafiqError::InvalidInput {
            context: "open_https_url".into(),
            message: "Only well-formed HTTPS URLs are permitted".into(),
        });
    }
    #[cfg(windows)]
    {
        use windows::core::{w, PCWSTR};
        use windows::Win32::Foundation::HWND;
        use windows::Win32::UI::Shell::ShellExecuteW;
        use windows::Win32::UI::WindowsAndMessaging::SW_SHOWNORMAL;

        let wide: Vec<u16> = trimmed.encode_utf16().chain(std::iter::once(0)).collect();
        unsafe {
            let res = ShellExecuteW(
                HWND::default(),
                w!("open"),
                PCWSTR(wide.as_ptr()),
                PCWSTR::null(),
                PCWSTR::null(),
                SW_SHOWNORMAL,
            );
            let code = res.0 as isize;
            if code > 32 {
                Ok(true)
            } else {
                Err(RafiqError::Win32 {
                    context: "ShellExecuteW".into(),
                    code: format!("SE_{}", code),
                    message: format!("ShellExecuteW failed with code {}", code),
                })
            }
        }
    }
    #[cfg(not(windows))]
    {
        Ok(false)
    }
}
