
use crate::diagnostics::RafiqError;
use serde::Serialize;

#[derive(Debug, Clone, Serialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct MediaPauseSummary {
    pub paused_count: usize,
    pub apps: Vec<String>,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub errors: Vec<String>,
}

#[cfg(windows)]
mod win_impl {
    use super::*;
    use windows::Media::Control::{
        GlobalSystemMediaTransportControlsSessionManager,
        GlobalSystemMediaTransportControlsSessionPlaybackStatus,
    };
    use windows::Win32::Foundation::RPC_E_CHANGED_MODE;
    use windows::Win32::System::WinRT::{RoInitialize, RoUninitialize, RO_INIT_MULTITHREADED};

    struct WinRtGuard(bool);
    impl WinRtGuard {
        fn init(context: &str) -> Result<Self, RafiqError> {
            unsafe {
                match RoInitialize(RO_INIT_MULTITHREADED) {
                    Ok(()) => Ok(Self(true)),
                    Err(e) if e.code() == RPC_E_CHANGED_MODE => Ok(Self(false)),
                    Err(e) => Err(RafiqError::WinRt {
                        context: context.into(),
                        hresult: format!("0x{:08X}", e.code().0 as u32),
                        message: e.message(),
                    }),
                }
            }
        }
    }
    impl Drop for WinRtGuard {
        fn drop(&mut self) {
            if self.0 {
                unsafe { RoUninitialize() };
            }
        }
    }

    pub fn pause_sessions() -> Result<MediaPauseSummary, RafiqError> {
        let _rt = WinRtGuard::init("media_control::pause_sessions")?;
        let mut summary = MediaPauseSummary::default();

        let op = GlobalSystemMediaTransportControlsSessionManager::RequestAsync().map_err(|e| {
            RafiqError::WinRt {
                context: "GSMTC::RequestAsync".into(),
                hresult: format!("0x{:08X}", e.code().0 as u32),
                message: e.message(),
            }
        })?;
        let manager = op.join().map_err(|e| RafiqError::WinRt {
            context: "GSMTC::RequestAsync::join".into(),
            hresult: format!("0x{:08X}", e.code().0 as u32),
            message: e.message(),
        })?;
        let sessions = manager.GetSessions().map_err(|e| RafiqError::WinRt {
            context: "GSMTC::GetSessions".into(),
            hresult: format!("0x{:08X}", e.code().0 as u32),
            message: e.message(),
        })?;
        let count = sessions.Size().unwrap_or(0);

        for i in 0..count {
            let Ok(session) = sessions.GetAt(i) else {
                continue;
            };
            let app_id = session
                .SourceAppUserModelId()
                .map(|h| h.to_string_lossy())
                .unwrap_or_default();
            if app_id.to_ascii_lowercase().contains("rafiq") {
                continue;
            }
            let is_playing = session
                .GetPlaybackInfo()
                .and_then(|info| info.PlaybackStatus())
                .map(|st| st == GlobalSystemMediaTransportControlsSessionPlaybackStatus::Playing)
                .unwrap_or(false);

            if is_playing {
                match session.TryPauseAsync() {
                    Ok(pause_op) => match pause_op.join() {
                        Ok(true) => {
                            summary.paused_count += 1;
                            if !app_id.is_empty() && !summary.apps.contains(&app_id) {
                                summary.apps.push(app_id);
                            }
                        }
                        Ok(false) => {
                            summary
                                .errors
                                .push(format!("Media session '{}' declined TryPauseAsync", app_id));
                        }
                        Err(e) => {
                            summary
                                .errors
                                .push(format!("TryPauseAsync::join failed for '{}': {}", app_id, e));
                        }
                    },
                    Err(e) => {
                        summary
                            .errors
                            .push(format!("TryPauseAsync failed for '{}': {}", app_id, e));
                    }
                }
            }
        }

        Ok(summary)
    }
}

pub fn pause_active_media_sessions() -> Result<MediaPauseSummary, RafiqError> {
    #[cfg(windows)]
    {
        win_impl::pause_sessions()
    }
    #[cfg(not(windows))]
    {
        Ok(MediaPauseSummary::default())
    }
}
