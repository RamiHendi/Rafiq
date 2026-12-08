
use crate::diagnostics::RafiqError;
use crate::state::{AppState, AudioRestoreManifest, AudioSessionRestoreEntry};
use serde::Serialize;
use std::collections::{HashMap, HashSet};
use tauri::AppHandle;

#[derive(Debug, Clone, Serialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct MixerMuteReport {
    pub muted_count: usize,
    pub muted_apps: Vec<String>,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub errors: Vec<String>,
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
        eRender, AudioSessionStateExpired, IAudioSessionControl2, IAudioSessionManager2,
        IMMDeviceEnumerator, ISimpleAudioVolume, MMDeviceEnumerator, DEVICE_STATE_ACTIVE,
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
        fn init(context: &str) -> Result<Self, RafiqError> {
            unsafe {
                let hr = CoInitializeEx(None, COINIT_MULTITHREADED);
                if hr == S_OK || hr == S_FALSE {
                    Ok(Self(true))
                } else if hr == RPC_E_CHANGED_MODE {
                    Ok(Self(false))
                } else {
                    Err(RafiqError::Com {
                        context: context.into(),
                        hresult: format!("0x{:08X}", hr.0 as u32),
                    })
                }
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

    fn collect_self_process_tree() -> Result<HashSet<u32>, RafiqError> {
        let root_pid = std::process::id();
        let mut excluded = HashSet::new();
        excluded.insert(root_pid);

        let mut children_map: HashMap<u32, Vec<u32>> = HashMap::new();
        unsafe {
            let snap = CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0).map_err(|e| {
                RafiqError::Win32 {
                    context: "CreateToolhelp32Snapshot".into(),
                    code: format!("0x{:08X}", e.code().0 as u32),
                    message: e.message(),
                }
            })?;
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

        Ok(excluded)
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

    fn process_exe_filename_lower(pid: u32) -> Option<String> {
        if pid == 0 {
            return None;
        }
        unsafe {
            let handle_res: windows::core::Result<HANDLE> =
                OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, false, pid);
            let Ok(handle) = handle_res else {
                return None;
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
                return None;
            }
            let full = OsString::from_wide(&buf[..len as usize])
                .to_string_lossy()
                .to_string();
            full.rsplit(['\\', '/'])
                .next()
                .map(|s| s.trim().to_ascii_lowercase())
                .filter(|s| !s.is_empty())
        }
    }

    fn extract_exe_from_session_id(session_id: &str) -> Option<String> {
        let after_pipe = session_id.split('|').nth(1)?;
        let before_delim = after_pipe.split("%b").next().unwrap_or(after_pipe);
        let file = before_delim.rsplit(['\\', '/']).next()?.trim();
        let lower = file.to_ascii_lowercase();
        if lower.ends_with(".exe") && lower.len() > 4 {
            Some(lower)
        } else {
            None
        }
    }

    fn resolve_exe_key(pid: u32, is_sys_sounds: bool, session_id: &str) -> Option<String> {
        if is_sys_sounds {
            return Some("__system_sounds__".to_string());
        }
        process_exe_filename_lower(pid).or_else(|| extract_exe_from_session_id(session_id))
    }

    fn format_guid(g: windows::core::GUID) -> Option<String> {
        if g == windows::core::GUID::zeroed() {
            return None;
        }
        Some(format!(
            "{:08x}-{:04x}-{:04x}-{:02x}{:02x}-{:02x}{:02x}{:02x}{:02x}{:02x}{:02x}",
            g.data1,
            g.data2,
            g.data3,
            g.data4[0],
            g.data4[1],
            g.data4[2],
            g.data4[3],
            g.data4[4],
            g.data4[5],
            g.data4[6],
            g.data4[7],
        ))
    }

    fn entry_matches_session(
        entry: &AudioSessionRestoreEntry,
        instance_id: &str,
        session_id: &str,
        grouping_param: Option<&str>,
        exe_key: Option<&str>,
        is_sys_sounds: bool,
    ) -> bool {
        if !instance_id.is_empty() && entry.instance_id == instance_id {
            return true;
        }
        if !session_id.is_empty() && !entry.session_id.is_empty() && entry.session_id == session_id {
            return true;
        }
        if let (Some(eg), Some(sg)) = (entry.grouping_param.as_deref(), grouping_param) {
            if !eg.is_empty() && eg == sg {
                return true;
            }
        }
        if is_sys_sounds && entry.is_system_sounds {
            return true;
        }
        if let (Some(ee), Some(se)) = (entry.exe_key.as_deref(), exe_key) {
            if !ee.is_empty() && ee == se {
                return true;
            }
        }
        false
    }

    fn find_matching_entry<'a>(
        manifest: &'a AudioRestoreManifest,
        instance_id: &str,
        session_id: &str,
        grouping_param: Option<&str>,
        exe_key: Option<&str>,
        is_sys_sounds: bool,
    ) -> Option<(&'a String, &'a AudioSessionRestoreEntry)> {
        if let Some((k, v)) = manifest.sessions.get_key_value(instance_id) {
            return Some((k, v));
        }
        if !session_id.is_empty() {
            if let Some(found) = manifest
                .sessions
                .iter()
                .find(|(_, e)| !e.session_id.is_empty() && e.session_id == session_id)
            {
                return Some(found);
            }
        }
        if let Some(sg) = grouping_param {
            if let Some(found) = manifest
                .sessions
                .iter()
                .find(|(_, e)| e.grouping_param.as_deref() == Some(sg))
            {
                return Some(found);
            }
        }
        if is_sys_sounds {
            if let Some(found) = manifest.sessions.iter().find(|(_, e)| e.is_system_sounds) {
                return Some(found);
            }
        }
        if let Some(se) = exe_key {
            if let Some(found) = manifest
                .sessions
                .iter()
                .find(|(_, e)| e.exe_key.as_deref() == Some(se))
            {
                return Some(found);
            }
        }
        None
    }

    pub fn mute_all_except_self(state: &AppState) -> Result<MixerMuteReport, RafiqError> {
        use std::sync::atomic::Ordering;

        let _com = ComGuard::init("audio_mixer::mute_all_except_self")?;
        let excluded_pids = collect_self_process_tree()?;
        let mut report = MixerMuteReport::default();

        let mut manifest_guard = state.audio_restore.lock();

        if !state.is_locked.load(Ordering::SeqCst) || state.is_quitting.load(Ordering::SeqCst) {
            return Ok(report);
        }

        unsafe {
            let enumerator =
                CoCreateInstance::<_, IMMDeviceEnumerator>(&MMDeviceEnumerator, None, CLSCTX_ALL)
                    .map_err(|e| RafiqError::Win32 {
                        context: "CoCreateInstance(MMDeviceEnumerator)".into(),
                        code: format!("0x{:08X}", e.code().0 as u32),
                        message: e.message(),
                    })?;
            let collection = enumerator
                .EnumAudioEndpoints(eRender, DEVICE_STATE_ACTIVE)
                .map_err(|e| RafiqError::Win32 {
                    context: "EnumAudioEndpoints".into(),
                    code: format!("0x{:08X}", e.code().0 as u32),
                    message: e.message(),
                })?;
            let dev_count = collection.GetCount().map_err(|e| RafiqError::Win32 {
                context: "IMMDeviceCollection::GetCount".into(),
                code: format!("0x{:08X}", e.code().0 as u32),
                message: e.message(),
            })?;

            for d in 0..dev_count {
                let device = match collection.Item(d) {
                    Ok(dev) => dev,
                    Err(e) => {
                        report.errors.push(format!("Device #{} fetch failed: {}", d, e));
                        continue;
                    }
                };
                let manager = match device.Activate::<IAudioSessionManager2>(CLSCTX_ALL, None) {
                    Ok(m) => m,
                    Err(e) => {
                        report.errors.push(format!("Device #{} activate failed: {}", d, e));
                        continue;
                    }
                };
                let sessions = match manager.GetSessionEnumerator() {
                    Ok(s) => s,
                    Err(e) => {
                        report
                            .errors
                            .push(format!("Device #{} session enumerator failed: {}", d, e));
                        continue;
                    }
                };
                let s_count = sessions.GetCount().unwrap_or(0);

                for i in 0..s_count {
                    let Ok(ctrl) = sessions.GetSession(i) else {
                        continue;
                    };
                    if let Ok(session_state) = ctrl.GetState() {
                        if session_state == AudioSessionStateExpired {
                            continue;
                        }
                    }
                    let Ok(ctrl2) = ctrl.cast::<IAudioSessionControl2>() else {
                        continue;
                    };
                    let Ok(vol) = ctrl.cast::<ISimpleAudioVolume>() else {
                        continue;
                    };

                    let pid = ctrl2.GetProcessId().unwrap_or(0);
                    let is_sys_sounds = ctrl2.IsSystemSoundsSession() == S_OK;

                    if !is_sys_sounds && excluded_pids.contains(&pid) {
                        if vol.GetMute().map(|b| b.as_bool()).unwrap_or(false) {
                            let _ = vol.SetMute(BOOL::from(false), std::ptr::null());
                        }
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

                    let session_id = match ctrl2.GetSessionIdentifier() {
                        Ok(pwstr) => {
                            let s = pwstr.to_string().unwrap_or_default();
                            CoTaskMemFree(Some(pwstr.0 as *const _));
                            s
                        }
                        Err(_) => String::new(),
                    };

                    let grouping_param = ctrl.GetGroupingParam().ok().and_then(format_guid);
                    let exe_key = resolve_exe_key(pid, is_sys_sounds, &session_id);

                    if instance_id.to_ascii_lowercase().contains("rafiq")
                        || session_id.to_ascii_lowercase().contains("rafiq")
                        || exe_key
                            .as_deref()
                            .map(|e| e.contains("rafiq"))
                            .unwrap_or(false)
                    {
                        continue;
                    }

                    let currently_muted = vol.GetMute().map(|b| b.as_bool()).unwrap_or(false);
                    let current_vol = vol.GetMasterVolume().unwrap_or(1.0);

                    if !manifest_guard.sessions.contains_key(&instance_id) {
                        let existing_app_state = find_matching_entry(
                            &manifest_guard,
                            &instance_id,
                            &session_id,
                            grouping_param.as_deref(),
                            exe_key.as_deref(),
                            is_sys_sounds,
                        )
                        .map(|(_, e)| (e.original_muted, e.original_volume));

                        if let Some((orig_muted, orig_vol)) = existing_app_state {
                            manifest_guard.sessions.insert(
                                instance_id.clone(),
                                AudioSessionRestoreEntry {
                                    instance_id: instance_id.clone(),
                                    session_id: session_id.clone(),
                                    grouping_param: grouping_param.clone(),
                                    exe_key: exe_key.clone(),
                                    pid,
                                    is_system_sounds: is_sys_sounds,
                                    original_muted: orig_muted,
                                    original_volume: orig_vol,
                                },
                            );
                        } else if currently_muted {
                            continue;
                        } else {
                            manifest_guard.sessions.insert(
                                instance_id.clone(),
                                AudioSessionRestoreEntry {
                                    instance_id: instance_id.clone(),
                                    session_id: session_id.clone(),
                                    grouping_param: grouping_param.clone(),
                                    exe_key: exe_key.clone(),
                                    pid,
                                    is_system_sounds: is_sys_sounds,
                                    original_muted: false,
                                    original_volume: current_vol,
                                },
                            );
                        }
                    }

                    let label = if is_sys_sounds {
                        "System Sounds".to_string()
                    } else {
                        process_exe_name(pid)
                    };

                    if !currently_muted {
                        if let Err(e) = vol.SetMute(BOOL::from(true), std::ptr::null()) {
                            report
                                .errors
                                .push(format!("SetMute(true) failed for {}: {}", label, e));
                            continue;
                        }
                    }

                    report.muted_count += 1;
                    if !report.muted_apps.contains(&label) {
                        report.muted_apps.push(label);
                    }
                }
            }
        }

        if let Err(err) = state.save_audio_manifest(&manifest_guard) {
            report.errors.push(err.to_string());
        }
        Ok(report)
    }

    pub fn restore_manifest(
        manifest: &AudioRestoreManifest,
    ) -> Result<(AudioRestoreManifest, Vec<String>), RafiqError> {
        if manifest.sessions.is_empty() {
            return Ok((AudioRestoreManifest::default(), Vec::new()));
        }
        let _com = ComGuard::init("audio_mixer::restore_manifest")?;
        let excluded_pids = collect_self_process_tree()?;
        let mut matched_keys: HashSet<String> = HashSet::new();
        let mut errors: Vec<String> = Vec::new();

        unsafe {
            let enumerator =
                CoCreateInstance::<_, IMMDeviceEnumerator>(&MMDeviceEnumerator, None, CLSCTX_ALL)
                    .map_err(|e| RafiqError::Win32 {
                        context: "CoCreateInstance(MMDeviceEnumerator)".into(),
                        code: format!("0x{:08X}", e.code().0 as u32),
                        message: e.message(),
                    })?;
            let collection = enumerator
                .EnumAudioEndpoints(eRender, DEVICE_STATE_ACTIVE)
                .map_err(|e| RafiqError::Win32 {
                    context: "EnumAudioEndpoints".into(),
                    code: format!("0x{:08X}", e.code().0 as u32),
                    message: e.message(),
                })?;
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
                    if let Ok(session_state) = ctrl.GetState() {
                        if session_state == AudioSessionStateExpired {
                            continue;
                        }
                    }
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
                        Err(_) => String::new(),
                    };

                    let session_id = match ctrl2.GetSessionIdentifier() {
                        Ok(pwstr) => {
                            let s = pwstr.to_string().unwrap_or_default();
                            CoTaskMemFree(Some(pwstr.0 as *const _));
                            s
                        }
                        Err(_) => String::new(),
                    };

                    let grouping_param = ctrl.GetGroupingParam().ok().and_then(format_guid);
                    let exe_key = resolve_exe_key(pid, is_sys_sounds, &session_id);

                    let Some((_, entry)) = find_matching_entry(
                        manifest,
                        &instance_id,
                        &session_id,
                        grouping_param.as_deref(),
                        exe_key.as_deref(),
                        is_sys_sounds,
                    ) else {
                        continue;
                    };

                    let cur_vol = vol.GetMasterVolume().unwrap_or(1.0);
                    let target_vol = if entry.original_volume > 0.001 {
                        entry.original_volume.clamp(0.0, 1.0)
                    } else if cur_vol <= 0.001 {
                        1.0
                    } else {
                        cur_vol
                    };

                    let mut restore_ok = true;
                    if (cur_vol - target_vol).abs() > 0.005 || cur_vol <= 0.001 {
                        if let Err(e) = vol.SetMasterVolume(target_vol, std::ptr::null()) {
                            errors.push(format!(
                                "SetMasterVolume({}) failed for {:?}: {}",
                                target_vol, exe_key, e
                            ));
                            restore_ok = false;
                        }
                    }
                    if let Err(e) = vol.SetMute(BOOL::from(entry.original_muted), std::ptr::null())
                    {
                        errors.push(format!(
                            "SetMute({}) failed for {:?}: {}",
                            entry.original_muted, exe_key, e
                        ));
                        restore_ok = false;
                    }

                    if restore_ok {
                        for (k, candidate) in &manifest.sessions {
                            if entry_matches_session(
                                candidate,
                                &instance_id,
                                &session_id,
                                grouping_param.as_deref(),
                                exe_key.as_deref(),
                                is_sys_sounds,
                            ) {
                                matched_keys.insert(k.clone());
                            }
                        }
                    }
                }
            }
        }

        let mut remaining = AudioRestoreManifest::default();
        for (k, v) in &manifest.sessions {
            if !matched_keys.contains(k) {
                remaining.sessions.insert(k.clone(), v.clone());
            }
        }
        Ok((remaining, errors))
    }
}

const PENDING_RESTORE_TTL_MS: u64 = 10 * 60 * 1000;

fn now_epoch_ms() -> u64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

pub fn mute_external_apps(
    state: &AppState,
    app: Option<&AppHandle>,
) -> Result<MixerMuteReport, RafiqError> {
    #[cfg(windows)]
    {
        match win_impl::mute_all_except_self(state) {
            Ok(report) => {
                for err_msg in &report.errors {
                    state.diagnostics.record_error(
                        app,
                        "audio_mixer",
                        "mute_external_apps",
                        err_msg.clone(),
                        None,
                    );
                }
                Ok(report)
            }
            Err(err) => {
                state
                    .diagnostics
                    .record_rafiq_error(app, "audio_mixer", "mute_external_apps", &err);
                Err(err)
            }
        }
    }
    #[cfg(not(windows))]
    {
        let _ = (state, app);
        Ok(MixerMuteReport::default())
    }
}

pub fn restore_external_apps(state: &AppState, app: Option<&AppHandle>) -> Result<(), RafiqError> {
    let snapshot = {
        let mut guard = state.audio_restore.lock();
        let cloned = guard.clone();
        guard.sessions.clear();
        cloned
    };
    if let Err(err) = state.clear_audio_manifest_file() {
        state
            .diagnostics
            .record_rafiq_error(app, "audio_mixer", "clear_audio_manifest_file", &err);
    }

    if snapshot.sessions.is_empty() {
        return Ok(());
    }

    #[cfg(windows)]
    {
        match win_impl::restore_manifest(&snapshot) {
            Ok((remaining, errors)) => {
                for err_msg in errors {
                    state.diagnostics.record_error(
                        app,
                        "audio_mixer",
                        "restore_external_apps",
                        err_msg,
                        None,
                    );
                }
                let mut pending = state.pending_audio_restore.lock();
                if !remaining.sessions.is_empty() {
                    *pending = Some((now_epoch_ms() + PENDING_RESTORE_TTL_MS, remaining));
                } else {
                    *pending = None;
                }
                Ok(())
            }
            Err(err) => {
                state
                    .diagnostics
                    .record_rafiq_error(app, "audio_mixer", "restore_external_apps", &err);
                let mut pending = state.pending_audio_restore.lock();
                *pending = Some((now_epoch_ms() + PENDING_RESTORE_TTL_MS, snapshot));
                Err(err)
            }
        }
    }
    #[cfg(not(windows))]
    {
        Ok(())
    }
}

pub fn poll_pending_restores(state: &AppState, app: Option<&AppHandle>) {
    use std::sync::atomic::Ordering;
    if state.is_locked.load(Ordering::SeqCst) || state.is_quitting.load(Ordering::SeqCst) {
        return;
    }

    let pending_snapshot = {
        let mut guard = state.pending_audio_restore.lock();
        let Some((expires_at, ref manifest)) = *guard else {
            return;
        };
        if now_epoch_ms() >= expires_at || manifest.sessions.is_empty() {
            *guard = None;
            return;
        }
        (expires_at, manifest.clone())
    };

    #[cfg(windows)]
    {
        match win_impl::restore_manifest(&pending_snapshot.1) {
            Ok((remaining, errors)) => {
                for err_msg in errors {
                    state.diagnostics.record_error(
                        app,
                        "audio_mixer",
                        "poll_pending_restores",
                        err_msg,
                        None,
                    );
                }
                let mut guard = state.pending_audio_restore.lock();
                if remaining.sessions.is_empty() {
                    *guard = None;
                } else if let Some((exp, _)) = *guard {
                    if exp == pending_snapshot.0 {
                        *guard = Some((exp, remaining));
                    }
                }
            }
            Err(err) => {
                state
                    .diagnostics
                    .record_rafiq_error(app, "audio_mixer", "poll_pending_restores", &err);
            }
        }
    }
}

pub fn recover_from_crash_if_needed(state: &AppState, app: Option<&AppHandle>) {
    match state.load_audio_manifest_from_disk() {
        Ok(Some(disk_manifest)) => {
            #[cfg(windows)]
            {
                match win_impl::restore_manifest(&disk_manifest) {
                    Ok((remaining, errors)) => {
                        for err_msg in errors {
                            state.diagnostics.record_error(
                                app,
                                "audio_mixer",
                                "recover_from_crash",
                                err_msg,
                                None,
                            );
                        }
                        if !remaining.sessions.is_empty() {
                            let mut pending = state.pending_audio_restore.lock();
                            *pending = Some((now_epoch_ms() + PENDING_RESTORE_TTL_MS, remaining));
                        }
                    }
                    Err(err) => {
                        state.diagnostics.record_rafiq_error(
                            app,
                            "audio_mixer",
                            "recover_from_crash",
                            &err,
                        );
                    }
                }
            }
            if let Err(err) = state.clear_audio_manifest_file() {
                state.diagnostics.record_rafiq_error(
                    app,
                    "audio_mixer",
                    "recover_from_crash_clear",
                    &err,
                );
            }
        }
        Ok(None) => {}
        Err(err) => {
            state
                .diagnostics
                .record_rafiq_error(app, "audio_mixer", "load_audio_manifest", &err);
        }
    }
}

pub fn emergency_restore_from_disk(data_dir: &std::path::Path) {
    let path = data_dir.join("audio-restore.json");
    if let Ok(raw) = std::fs::read_to_string(&path) {
        if let Ok(manifest) = serde_json::from_str::<AudioRestoreManifest>(&raw) {
            #[cfg(windows)]
            {
                let _ = win_impl::restore_manifest(&manifest);
            }
            let _ = std::fs::remove_file(&path);
        }
    }
}
