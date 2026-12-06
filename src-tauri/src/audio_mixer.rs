//! Native Windows Core Audio (WASAPI) Volume Mixer isolation.
//! Mutes every external application audio session across all active render devices
//! while strictly excluding Rafiq and its WebView2 child process tree.
//! Zero PowerShell, zero external scripts, crash-safe restore persistence.

use crate::state::{AppState, AudioRestoreManifest, AudioSessionRestoreEntry};
use serde::Serialize;
use std::collections::{HashMap, HashSet};

#[derive(Debug, Clone, Serialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct MixerMuteReport {
    pub muted_count: usize,
    pub muted_apps: Vec<String>,
}

#[cfg(windows)]
mod win_impl {
    use super::*;
    use std::ffi::OsString;
    use std::os::windows::ffi::OsStringExt;
    use windows::core::{Interface, PWSTR};
    use windows::Win32::Foundation::{
        CloseHandle, BOOL, HANDLE, MAX_PATH, RPC_E_CHANGED_MODE, S_FALSE, S_OK,
    };
    use windows::Win32::Media::Audio::{
        eRender, IAudioSessionControl2, IAudioSessionManager2, IMMDeviceEnumerator,
        ISimpleAudioVolume, MMDeviceEnumerator, DEVICE_STATE_ACTIVE,
    };
    use windows::Win32::System::Com::{
        CoCreateInstance, CoInitializeEx, CoTaskMemFree, CoUninitialize, CLSCTX_ALL,
        COINIT_MULTITHREADED,
    };
    use windows::Win32::System::Diagnostics::ToolHelp::{
        CreateToolhelp32Snapshot, Process32FirstW, Process32NextW, PROCESSENTRY32W,
        TH32CS_SNAPPROCESS,
    };
    use windows::Win32::System::Threading::{
        OpenProcess, QueryFullProcessImageNameW, PROCESS_NAME_WIN32,
        PROCESS_QUERY_LIMITED_INFORMATION,
    };

    struct ComGuard(bool);
    impl ComGuard {
        fn init() -> Self {
            unsafe {
                let hr = CoInitializeEx(None, COINIT_MULTITHREADED);
                let should_uninit = hr == S_OK || hr == S_FALSE;
                if hr == RPC_E_CHANGED_MODE {
                    return Self(false);
                }
                Self(should_uninit)
            }
        }
    }
    impl Drop for ComGuard {
        fn drop(&mut self) {
            if self.0 {
                unsafe { CoUninitialize() };
            }
        }
    }

    /// Collects Rafiq's own PID plus all descendant processes (including WebView2
    /// renderer and audio utility child processes) so Rafiq's Azan is never muted.
    fn collect_self_process_tree() -> HashSet<u32> {
        let root_pid = std::process::id();
        let mut excluded = HashSet::new();
        excluded.insert(root_pid);

        let mut children_map: HashMap<u32, Vec<u32>> = HashMap::new();
        unsafe {
            let Ok(snap) = CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0) else {
                return excluded;
            };
            let mut entry = PROCESSENTRY32W {
                dwSize: std::mem::size_of::<PROCESSENTRY32W>() as u32,
                ..Default::default()
            };
            if Process32FirstW(snap, &mut entry).is_ok() {
                loop {
                    children_map
                        .entry(entry.th32ParentProcessID)
                        .or_default()
                        .push(entry.th32ProcessID);
                    if Process32NextW(snap, &mut entry).is_err() {
                        break;
                    }
                }
            }
            let _ = CloseHandle(snap);
        }

        let mut stack = vec![root_pid];
        while let Some(pid) = stack.pop() {
            if let Some(kids) = children_map.get(&pid) {
                for &kid in kids {
                    if excluded.insert(kid) {
                        stack.push(kid);
                    }
                }
            }
        }

        excluded
    }

    fn process_exe_name(pid: u32) -> String {
        if pid == 0 {
            return "System Sounds".into();
        }
        unsafe {
            let handle_res: windows::core::Result<HANDLE> =
                OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, false, pid);
            let Ok(handle) = handle_res else {
                return format!("PID {}", pid);
            };
            let mut buf = vec![0u16; MAX_PATH as usize * 2];
            let mut len = buf.len() as u32;
            let ok = QueryFullProcessImageNameW(
                handle,
                PROCESS_NAME_WIN32,
                PWSTR(buf.as_mut_ptr()),
                &mut len,
            )
            .is_ok();
            let _ = CloseHandle(handle);
            if !ok || len == 0 {
                return format!("PID {}", pid);
            }
            let full = OsString::from_wide(&buf[..len as usize])
                .to_string_lossy()
                .to_string();
            full.rsplit(['\\', '/'])
                .next()
                .unwrap_or(&full)
                .trim_end_matches(".exe")
                .trim_end_matches(".EXE")
                .to_string()
        }
    }

    pub fn mute_all_except_self(state: &AppState) -> MixerMuteReport {
        let _com = ComGuard::init();
        let excluded_pids = collect_self_process_tree();
        let mut report = MixerMuteReport::default();

        let mut manifest_guard = match state.audio_restore.lock() {
            Ok(g) => g,
            Err(_) => return report,
        };

        unsafe {
            let Ok(enumerator) =
                CoCreateInstance::<_, IMMDeviceEnumerator>(&MMDeviceEnumerator, None, CLSCTX_ALL)
            else {
                return report;
            };
            let Ok(collection) = enumerator.EnumAudioEndpoints(eRender, DEVICE_STATE_ACTIVE) else {
                return report;
            };
            let dev_count = collection.GetCount().unwrap_or(0);

            for d in 0..dev_count {
                let Ok(device) = collection.Item(d) else {
                    continue;
                };
                let Ok(manager) = device.Activate::<IAudioSessionManager2>(CLSCTX_ALL, None) else {
                    continue;
                };
                let Ok(sessions) = manager.GetSessionEnumerator() else {
                    continue;
                };
                let s_count = sessions.GetCount().unwrap_or(0);

                for i in 0..s_count {
                    let Ok(ctrl) = sessions.GetSession(i) else {
                        continue;
                    };
                    let Ok(ctrl2) = ctrl.cast::<IAudioSessionControl2>() else {
                        continue;
                    };
                    let Ok(vol) = ctrl.cast::<ISimpleAudioVolume>() else {
                        continue;
                    };

                    let pid = ctrl2.GetProcessId().unwrap_or(0);
                    let is_sys_sounds = ctrl2.IsSystemSoundsSession() == S_OK;

                    if !is_sys_sounds && excluded_pids.contains(&pid) {
                        continue;
                    }

                    let instance_id = match ctrl2.GetSessionInstanceIdentifier() {
                        Ok(pwstr) => {
                            let s = pwstr.to_string().unwrap_or_default();
                            CoTaskMemFree(Some(pwstr.0 as *const _));
                            s
                        }
                        Err(_) => format!("dev{}_pid{}_idx{}", d, pid, i),
                    };

                    if instance_id.to_ascii_lowercase().contains("rafiq") {
                        continue;
                    }

                    let currently_muted = vol.GetMute().map(|b| b.as_bool()).unwrap_or(false);
                    let current_vol = vol.GetMasterVolume().unwrap_or(1.0);

                    if !manifest_guard.sessions.contains_key(&instance_id) {
                        if currently_muted && current_vol <= 0.001 {
                            // Already muted by the user — do not record or alter
                            continue;
                        }
                        manifest_guard.sessions.insert(
                            instance_id.clone(),
                            AudioSessionRestoreEntry {
                                instance_id: instance_id.clone(),
                                original_muted: currently_muted,
                                original_volume: current_vol,
                            },
                        );
                    }

                    let _ = vol.SetMute(BOOL::from(true), std::ptr::null());
                    if current_vol > 0.0 {
                        let _ = vol.SetMasterVolume(0.0, std::ptr::null());
                    }

                    report.muted_count += 1;
                    let label = if is_sys_sounds {
                        "System Sounds".to_string()
                    } else {
                        process_exe_name(pid)
                    };
                    if !report.muted_apps.contains(&label) {
                        report.muted_apps.push(label);
                    }
                }
            }
        }

        state.save_audio_manifest(&manifest_guard);
        report
    }

    pub fn restore_manifest(manifest: &AudioRestoreManifest) {
        if manifest.sessions.is_empty() {
            return;
        }
        let _com = ComGuard::init();

        unsafe {
            let Ok(enumerator) =
                CoCreateInstance::<_, IMMDeviceEnumerator>(&MMDeviceEnumerator, None, CLSCTX_ALL)
            else {
                return;
            };
            let Ok(collection) = enumerator.EnumAudioEndpoints(eRender, DEVICE_STATE_ACTIVE) else {
                return;
            };
            let dev_count = collection.GetCount().unwrap_or(0);

            for d in 0..dev_count {
                let Ok(device) = collection.Item(d) else {
                    continue;
                };
                let Ok(manager) = device.Activate::<IAudioSessionManager2>(CLSCTX_ALL, None) else {
                    continue;
                };
                let Ok(sessions) = manager.GetSessionEnumerator() else {
                    continue;
                };
                let s_count = sessions.GetCount().unwrap_or(0);

                for i in 0..s_count {
                    let Ok(ctrl) = sessions.GetSession(i) else {
                        continue;
                    };
                    let Ok(ctrl2) = ctrl.cast::<IAudioSessionControl2>() else {
                        continue;
                    };
                    let Ok(vol) = ctrl.cast::<ISimpleAudioVolume>() else {
                        continue;
                    };

                    let instance_id = match ctrl2.GetSessionInstanceIdentifier() {
                        Ok(pwstr) => {
                            let s = pwstr.to_string().unwrap_or_default();
                            CoTaskMemFree(Some(pwstr.0 as *const _));
                            s
                        }
                        Err(_) => continue,
                    };

                    if let Some(entry) = manifest.sessions.get(&instance_id) {
                        let _ = vol.SetMasterVolume(
                            entry.original_volume.clamp(0.0, 1.0),
                            std::ptr::null(),
                        );
                        let _ = vol.SetMute(BOOL::from(entry.original_muted), std::ptr::null());
                    }
                }
            }
        }
    }
}

pub fn mute_external_apps(state: &AppState) -> MixerMuteReport {
    #[cfg(windows)]
    {
        win_impl::mute_all_except_self(state)
    }
    #[cfg(not(windows))]
    {
        let _ = state;
        MixerMuteReport::default()
    }
}

pub fn restore_external_apps(state: &AppState) {
    let snapshot = {
        let Ok(mut guard) = state.audio_restore.lock() else {
            return;
        };
        let cloned = guard.clone();
        guard.sessions.clear();
        cloned
    };
    #[cfg(windows)]
    win_impl::restore_manifest(&snapshot);
    state.clear_audio_manifest_file();
}

pub fn recover_from_crash_if_needed(state: &AppState) {
    if let Some(disk_manifest) = state.load_audio_manifest_from_disk() {
        #[cfg(windows)]
        win_impl::restore_manifest(&disk_manifest);
        state.clear_audio_manifest_file();
    }
}
