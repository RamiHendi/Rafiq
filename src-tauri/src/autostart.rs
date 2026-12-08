
use crate::diagnostics::RafiqError;

#[cfg(windows)]
pub fn set_windows_startup(enabled: bool, is_portable: bool) -> Result<(), RafiqError> {
    use windows::core::{w, PCWSTR};
    use windows::Win32::Foundation::ERROR_FILE_NOT_FOUND;
    use windows::Win32::System::Registry::{
        RegCloseKey, RegCreateKeyExW, RegDeleteValueW, RegSetValueExW, HKEY, HKEY_CURRENT_USER,
        KEY_SET_VALUE, REG_OPTION_NON_VOLATILE, REG_SZ,
    };

    unsafe {
        let mut hkey = HKEY::default();
        let status = RegCreateKeyExW(
            HKEY_CURRENT_USER,
            w!("Software\\Microsoft\\Windows\\CurrentVersion\\Run"),
            None,
            PCWSTR::null(),
            REG_OPTION_NON_VOLATILE,
            KEY_SET_VALUE,
            None,
            &mut hkey,
            None,
        );
        if status.is_err() {
            return Err(RafiqError::Registry {
                context: "RegCreateKeyExW(HKCU\\Run)".into(),
                code: status.0,
            });
        }

        let op_result = if enabled {
            match std::env::current_exe() {
                Ok(exe) => {
                    let exe_str = exe.to_string_lossy();
                    let cmd = if is_portable {
                        format!("\"{}\" --portable --autostart", exe_str)
                    } else {
                        format!("\"{}\" --autostart", exe_str)
                    };
                    let wide: Vec<u16> = cmd.encode_utf16().chain(std::iter::once(0)).collect();
                    let bytes =
                        std::slice::from_raw_parts(wide.as_ptr() as *const u8, wide.len() * 2);
                    let set_status = RegSetValueExW(hkey, w!("Rafiq"), None, REG_SZ, Some(bytes));
                    if set_status.is_err() {
                        Err(RafiqError::Registry {
                            context: "RegSetValueExW(Rafiq)".into(),
                            code: set_status.0,
                        })
                    } else {
                        Ok(())
                    }
                }
                Err(source) => Err(RafiqError::Io {
                    context: "current_exe(autostart)".into(),
                    source,
                }),
            }
        } else {
            let del_status = RegDeleteValueW(hkey, PCWSTR(w!("Rafiq").as_ptr()));
            if del_status.is_err() && del_status != ERROR_FILE_NOT_FOUND {
                Err(RafiqError::Registry {
                    context: "RegDeleteValueW(Rafiq)".into(),
                    code: del_status.0,
                })
            } else {
                Ok(())
            }
        };

        let _ = RegCloseKey(hkey);
        op_result
    }
}

#[cfg(not(windows))]
pub fn set_windows_startup(_enabled: bool, _is_portable: bool) -> Result<(), RafiqError> {
    Ok(())
}
