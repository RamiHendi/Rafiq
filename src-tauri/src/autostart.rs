//! Native Windows HKCU Run Registry autostart manager (zero PowerShell).

#[cfg(windows)]
pub fn set_windows_startup(enabled: bool, is_portable: bool) {
    use windows::core::{w, PCWSTR};
    use windows::Win32::System::Registry::{
        RegCloseKey, RegCreateKeyExW, RegDeleteValueW, RegSetValueExW, HKEY, HKEY_CURRENT_USER,
        KEY_SET_VALUE, REG_OPTION_NON_VOLATILE, REG_SZ,
    };

    unsafe {
        let mut hkey = HKEY::default();
        let status = RegCreateKeyExW(
            HKEY_CURRENT_USER,
            w!("Software\\Microsoft\\Windows\\CurrentVersion\\Run"),
            0,
            PCWSTR::null(),
            REG_OPTION_NON_VOLATILE,
            KEY_SET_VALUE,
            None,
            &mut hkey,
            None,
        );
        if status.is_err() {
            return;
        }

        if enabled {
            if let Ok(exe) = std::env::current_exe() {
                let exe_str = exe.to_string_lossy();
                let cmd = if is_portable {
                    format!("\"{}\" --portable --autostart", exe_str)
                } else {
                    format!("\"{}\" --autostart", exe_str)
                };
                let wide: Vec<u16> = cmd.encode_utf16().chain(std::iter::once(0)).collect();
                let bytes =
                    std::slice::from_raw_parts(wide.as_ptr() as *const u8, wide.len() * 2);
                let _ = RegSetValueExW(hkey, w!("Rafiq"), 0, REG_SZ, Some(bytes));
            }
        } else {
            let _ = RegDeleteValueW(hkey, PCWSTR(w!("Rafiq").as_ptr()));
        }

        let _ = RegCloseKey(hkey);
    }
}

#[cfg(not(windows))]
pub fn set_windows_startup(_enabled: bool, _is_portable: bool) {}
