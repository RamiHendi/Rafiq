use chrono::Local;
use parking_lot::Mutex;
use serde::Serialize;
use std::collections::VecDeque;
use std::fs::{self, OpenOptions};
use std::io::Write;
use std::path::PathBuf;
use tauri::{AppHandle, Emitter};
use thiserror::Error;

const MAX_RECENT_ERRORS: usize = 100;
const MAX_LOG_BYTES: u64 = 512 * 1024;

#[derive(Debug, Error)]
pub enum RafiqError {
    #[error("I/O error during {context}: {source}")]
    Io {
        context: String,
        #[source]
        source: std::io::Error,
    },
    #[error("JSON error during {context}: {source}")]
    Json {
        context: String,
        #[source]
        source: serde_json::Error,
    },
    #[error("Tauri runtime error during {context}: {message}")]
    Tauri { context: String, message: String },
    #[error("Win32 error during {context} (code {code}): {message}")]
    Win32 {
        context: String,
        code: String,
        message: String,
    },
    #[error("COM initialization error during {context} (HRESULT {hresult})")]
    Com { context: String, hresult: String },
    #[error("WinRT error during {context} ({hresult}): {message}")]
    WinRt {
        context: String,
        hresult: String,
        message: String,
    },
    #[error("PDH performance counter error during {context} (status {status})")]
    Pdh { context: String, status: String },
    #[error("Windows Registry error during {context} (code {code})")]
    Registry { context: String, code: u32 },
    #[error("Invalid input for {context}: {message}")]
    InvalidInput { context: String, message: String },
}

impl RafiqError {
    pub fn code_string(&self) -> Option<String> {
        match self {
            Self::Win32 { code, .. } => Some(code.clone()),
            Self::Com { hresult, .. } | Self::WinRt { hresult, .. } => Some(hresult.clone()),
            Self::Pdh { status, .. } => Some(status.clone()),
            Self::Registry { code, .. } => Some(format!("WIN32_{}", code)),
            Self::InvalidInput { .. } => Some("INVALID_INPUT".into()),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BackendErrorEvent {
    pub timestamp: String,
    pub level: String,
    pub subsystem: String,
    pub operation: String,
    pub message: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub code: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DiagnosticsSnapshot {
    pub log_path: String,
    pub recent_errors: Vec<BackendErrorEvent>,
}

pub struct DiagnosticsStore {
    log_path: PathBuf,
    file_lock: Mutex<()>,
    recent_errors: Mutex<VecDeque<BackendErrorEvent>>,
}

impl DiagnosticsStore {
    pub fn new(data_dir: &PathBuf) -> Self {
        let log_path = data_dir.join("rafiq-diagnostics.log");
        Self {
            log_path,
            file_lock: Mutex::new(()),
            recent_errors: Mutex::new(VecDeque::with_capacity(MAX_RECENT_ERRORS)),
        }
    }

    fn append_line(&self, line: &str) {
        let _guard = self.file_lock.lock();
        if let Ok(meta) = fs::metadata(&self.log_path) {
            if meta.len() >= MAX_LOG_BYTES {
                let backup = self.log_path.with_extension("log.1");
                let _ = fs::remove_file(&backup);
                let _ = fs::rename(&self.log_path, &backup);
            }
        }
        if let Ok(mut file) = OpenOptions::new()
            .create(true)
            .append(true)
            .open(&self.log_path)
        {
            let _ = writeln!(file, "{}", line);
        }
    }

    pub fn record_info(&self, subsystem: &str, operation: &str, message: impl AsRef<str>) {
        let ts = Local::now().format("%Y-%m-%d %H:%M:%S%.3f").to_string();
        let line = format!("[{}] [INFO] [{}:{}] {}", ts, subsystem, operation, message.as_ref());
        self.append_line(&line);
    }

    pub fn record_error(
        &self,
        app: Option<&AppHandle>,
        subsystem: &str,
        operation: &str,
        message: impl Into<String>,
        code: Option<String>,
    ) -> BackendErrorEvent {
        let timestamp = Local::now().format("%Y-%m-%d %H:%M:%S%.3f").to_string();
        let msg = message.into();
        let line = match &code {
            Some(c) => format!("[{}] [ERROR] [{}:{}] [{}] {}", timestamp, subsystem, operation, c, msg),
            None => format!("[{}] [ERROR] [{}:{}] {}", timestamp, subsystem, operation, msg),
        };
        eprintln!("{}", line);
        self.append_line(&line);

        let event = BackendErrorEvent {
            timestamp,
            level: "error".into(),
            subsystem: subsystem.into(),
            operation: operation.into(),
            message: msg,
            code,
        };

        {
            let mut ring = self.recent_errors.lock();
            if ring.len() >= MAX_RECENT_ERRORS {
                ring.pop_front();
            }
            ring.push_back(event.clone());
        }

        if let Some(handle) = app {
            let _ = handle.emit("rafiq:backend-error", &event);
        }

        event
    }

    pub fn record_rafiq_error(
        &self,
        app: Option<&AppHandle>,
        subsystem: &str,
        operation: &str,
        err: &RafiqError,
    ) -> BackendErrorEvent {
        self.record_error(app, subsystem, operation, err.to_string(), err.code_string())
    }

    pub fn snapshot(&self) -> DiagnosticsSnapshot {
        let ring = self.recent_errors.lock();
        DiagnosticsSnapshot {
            log_path: self.log_path.to_string_lossy().to_string(),
            recent_errors: ring.iter().cloned().collect(),
        }
    }
}
