use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::fs;
use std::path::PathBuf;
use std::sync::atomic::AtomicBool;
use std::sync::Mutex;
use tauri::{AppHandle, Manager};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DesktopTrayLabels {
    pub open_app: String,
    pub top_center_gadget: String,
    pub run_at_startup: String,
    pub quit_app: String,
    pub secondary_monitor_title: String,
    pub secondary_monitor_subtitle: String,
}

impl Default for DesktopTrayLabels {
    fn default() -> Self {
        Self {
            open_app: "Open Rafiq".into(),
            top_center_gadget: "Top-center hover-edge gadget".into(),
            run_at_startup: "Run at Windows Startup".into(),
            quit_app: "Quit Rafiq".into(),
            secondary_monitor_title: "Prayer Time Sanctuary".into(),
            secondary_monitor_subtitle:
                "Complete the confirmation on your primary monitor to unlock.".into(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DesktopSettingsSync {
    pub launch_at_windows_startup: bool,
    pub top_center_gadget_enabled: bool,
    pub cover_all_monitors_windows: bool,
    pub start_minimized_to_tray: bool,
    pub pause_media_before_lock_and_azan: bool,
    #[serde(default)]
    pub language: Option<String>,
    #[serde(default)]
    pub dir: Option<String>,
    #[serde(default)]
    pub tray_labels: Option<DesktopTrayLabels>,
}

impl Default for DesktopSettingsSync {
    fn default() -> Self {
        Self {
            launch_at_windows_startup: true,
            top_center_gadget_enabled: true,
            cover_all_monitors_windows: true,
            start_minimized_to_tray: false,
            pause_media_before_lock_and_azan: true,
            language: Some("default".into()),
            dir: Some("ltr".into()),
            tray_labels: Some(DesktopTrayLabels::default()),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PersistedRuntimeFlags {
    pub launch_at_windows_startup: bool,
    pub top_center_gadget_enabled: bool,
    pub cover_all_monitors_windows: bool,
    pub start_minimized_to_tray: bool,
    pub pause_media_before_lock_and_azan: bool,
    pub language: String,
    pub dir: String,
    pub tray_labels: DesktopTrayLabels,
}

impl Default for PersistedRuntimeFlags {
    fn default() -> Self {
        Self {
            launch_at_windows_startup: true,
            top_center_gadget_enabled: true,
            cover_all_monitors_windows: true,
            start_minimized_to_tray: false,
            pause_media_before_lock_and_azan: true,
            language: "default".into(),
            dir: "ltr".into(),
            tray_labels: DesktopTrayLabels::default(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AudioSessionRestoreEntry {
    pub instance_id: String,
    #[serde(default)]
    pub session_id: String,
    #[serde(default)]
    pub grouping_param: Option<String>,
    #[serde(default)]
    pub exe_key: Option<String>,
    #[serde(default)]
    pub pid: u32,
    #[serde(default)]
    pub is_system_sounds: bool,
    pub original_muted: bool,
    pub original_volume: f32,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct AudioRestoreManifest {
    pub sessions: HashMap<String, AudioSessionRestoreEntry>,
}

pub struct AppState {
    pub is_portable: bool,
    pub data_dir: PathBuf,
    pub github_repo: String,
    pub flags: Mutex<PersistedRuntimeFlags>,
    pub last_gadget_payload: Mutex<Option<serde_json::Value>>,
    pub active_alert_payload: Mutex<Option<serde_json::Value>>,
    pub active_checkin_payload: Mutex<Option<serde_json::Value>>,
    pub scheduled_checkin_at_ms: Mutex<Option<u64>>,
    pub staged_checkin_payload: Mutex<Option<serde_json::Value>>,
    pub scheduled_next_lock_at_ms: Mutex<Option<u64>>,
    pub audio_restore: Mutex<AudioRestoreManifest>,
    pub pending_audio_restore: Mutex<Option<(u64, AudioRestoreManifest)>>,
    pub primary_monitor_bounds: Mutex<(i32, i32, u32, u32, f64)>,
    pub is_locked: AtomicBool,
    pub is_quitting: AtomicBool,
    pub gadget_expanded: AtomicBool,
    pub gadget_has_alert: AtomicBool,
    pub allow_gadget_close: AtomicBool,
    pub allow_checkin_close: AtomicBool,
    pub allow_secondary_close: AtomicBool,
    pub creating_gadget: AtomicBool,
    pub creating_checkin: AtomicBool,
}

impl AppState {
    pub fn detect_portable_mode() -> bool {
        if std::env::args().any(|a| a.eq_ignore_ascii_case("--portable")) {
            return true;
        }
        if let Ok(exe) = std::env::current_exe() {
            if let Some(name) = exe.file_name().and_then(|s| s.to_str()) {
                if name.to_ascii_lowercase().contains("portable") {
                    return true;
                }
            }
            if let Some(dir) = exe.parent() {
                if dir.join("portable.flag").exists() {
                    return true;
                }
            }
        }
        false
    }

    pub fn resolve_data_dir(app: &AppHandle, is_portable: bool) -> PathBuf {
        if is_portable {
            if let Ok(exe) = std::env::current_exe() {
                if let Some(dir) = exe.parent() {
                    let portable_dir = dir.join("RafiqData");
                    let _ = fs::create_dir_all(&portable_dir);
                    return portable_dir;
                }
            }
        }
        let dir = app
            .path()
            .app_data_dir()
            .unwrap_or_else(|_| std::env::temp_dir().join("Rafiq"));
        let _ = fs::create_dir_all(&dir);
        dir
    }

    pub fn flags_file_path(&self) -> PathBuf {
        self.data_dir.join("desktop-flags.json")
    }

    pub fn audio_restore_file_path(&self) -> PathBuf {
        self.data_dir.join("audio-restore.json")
    }

    pub fn load_persisted_flags(data_dir: &PathBuf) -> PersistedRuntimeFlags {
        let path = data_dir.join("desktop-flags.json");
        if let Ok(raw) = fs::read_to_string(path) {
            if let Ok(parsed) = serde_json::from_str::<PersistedRuntimeFlags>(&raw) {
                return parsed;
            }
        }
        PersistedRuntimeFlags::default()
    }

    pub fn save_flags(&self, flags: &PersistedRuntimeFlags) {
        if let Ok(json) = serde_json::to_string_pretty(flags) {
            let _ = fs::write(self.flags_file_path(), json);
        }
    }

    pub fn save_audio_manifest(&self, manifest: &AudioRestoreManifest) {
        if manifest.sessions.is_empty() {
            let _ = fs::remove_file(self.audio_restore_file_path());
            return;
        }
        if let Ok(json) = serde_json::to_string_pretty(manifest) {
            let _ = fs::write(self.audio_restore_file_path(), json);
        }
    }

    pub fn load_audio_manifest_from_disk(&self) -> Option<AudioRestoreManifest> {
        let raw = fs::read_to_string(self.audio_restore_file_path()).ok()?;
        serde_json::from_str::<AudioRestoreManifest>(&raw).ok()
    }

    pub fn clear_audio_manifest_file(&self) {
        let _ = fs::remove_file(self.audio_restore_file_path());
    }
}
