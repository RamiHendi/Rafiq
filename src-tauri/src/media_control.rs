//! Native Windows Global System Media Transport Controls (WinRT GSMTC).
//! Pauses active external media players (Spotify, browsers, VLC, etc.) without PowerShell.

use serde::Serialize;

#[derive(Debug, Clone, Serialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct MediaPauseSummary {
    pub paused_count: usize,
    pub apps: Vec<String>,
}

#[cfg(windows)]
pub fn pause_active_media_sessions() -> MediaPauseSummary {
    use windows::Media::Control::{
        GlobalSystemMediaTransportControlsSessionManager,
        GlobalSystemMediaTransportControlsSessionPlaybackStatus,
    };

    let mut summary = MediaPauseSummary::default();

    let Ok(op) = GlobalSystemMediaTransportControlsSessionManager::RequestAsync() else {
        return summary;
    };
    let Ok(manager) = op.get() else {
        return summary;
    };
    let Ok(sessions) = manager.GetSessions() else {
        return summary;
    };
    let count = sessions.Size().unwrap_or(0);

    for i in 0..count {
        let Ok(session) = sessions.GetAt(i) else {
            continue;
        };
        let app_id = session
            .SourceAppUserModelId()
            .map(|h| h.to_string())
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
            if let Ok(pause_op) = session.TryPauseAsync() {
                let _ = pause_op.get();
                summary.paused_count += 1;
                if !app_id.is_empty() && !summary.apps.contains(&app_id) {
                    summary.apps.push(app_id);
                }
            }
        }
    }

    summary
}

#[cfg(not(windows))]
pub fn pause_active_media_sessions() -> MediaPauseSummary {
    MediaPauseSummary::default()
}
