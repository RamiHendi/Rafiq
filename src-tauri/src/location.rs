
use crate::diagnostics::DiagnosticsStore;
use serde::{Deserialize, Serialize};
use std::time::Duration;
use tauri::AppHandle;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct WindowsLocationResult {
    pub ok: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub latitude: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub longitude: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub accuracy: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub city: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub country: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub timezone: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub source: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error_detail: Option<String>,
}

fn err_result(code: &str, detail: String) -> WindowsLocationResult {
    WindowsLocationResult {
        ok: false,
        latitude: None,
        longitude: None,
        accuracy: None,
        city: None,
        country: None,
        timezone: None,
        source: None,
        error: Some(code.into()),
        error_detail: Some(detail),
    }
}

#[cfg(windows)]
fn query_winrt_geolocator() -> WindowsLocationResult {
    use windows::Devices::Geolocation::{GeolocationAccessStatus, Geolocator};
    use windows::Win32::Foundation::RPC_E_CHANGED_MODE;
    use windows::Win32::System::WinRT::{RoInitialize, RoUninitialize, RO_INIT_MULTITHREADED};

    struct WinRtGuard(bool);
    impl Drop for WinRtGuard {
        fn drop(&mut self) {
            if self.0 {
                unsafe { RoUninitialize() };
            }
        }
    }

    let _rt_guard = match unsafe { RoInitialize(RO_INIT_MULTITHREADED) } {
        Ok(()) => WinRtGuard(true),
        Err(e) if e.code() == RPC_E_CHANGED_MODE => WinRtGuard(false),
        Err(e) => {
            return err_result(
                "UNAVAILABLE",
                format!(
                    "RoInitialize failed (0x{:08X}): {}",
                    e.code().0 as u32,
                    e.message()
                ),
            );
        }
    };

    match Geolocator::RequestAccessAsync() {
        Ok(access_op) => match access_op.join() {
            Ok(GeolocationAccessStatus::Denied) => {
                return err_result(
                    "PERMISSION_DENIED",
                    "Windows Location permission denied for desktop apps".into(),
                );
            }
            Ok(_) => {}
            Err(e) => {
                return err_result(
                    "DISABLED",
                    format!(
                        "Geolocator::RequestAccessAsync::join failed (0x{:08X}): {}",
                        e.code().0 as u32,
                        e.message()
                    ),
                );
            }
        },
        Err(e) => {
            return err_result(
                "UNAVAILABLE",
                format!(
                    "Geolocator::RequestAccessAsync failed (0x{:08X}): {}",
                    e.code().0 as u32,
                    e.message()
                ),
            );
        }
    }

    let locator = match Geolocator::new() {
        Ok(l) => l,
        Err(e) => {
            return err_result(
                "UNAVAILABLE",
                format!(
                    "Geolocator::new failed (0x{:08X}): {}",
                    e.code().0 as u32,
                    e.message()
                ),
            );
        }
    };

    let pos_op = match locator.GetGeopositionAsync() {
        Ok(op) => op,
        Err(e) => {
            return err_result(
                "DISABLED",
                format!(
                    "Geolocator::GetGeopositionAsync failed (0x{:08X}): {}",
                    e.code().0 as u32,
                    e.message()
                ),
            );
        }
    };

    match pos_op.join() {
        Ok(pos) => {
            let coord = match pos.Coordinate() {
                Ok(c) => c,
                Err(e) => {
                    return err_result("UNAVAILABLE", format!("Coordinate() failed: {}", e));
                }
            };
            let point = match coord.Point() {
                Ok(p) => p,
                Err(e) => {
                    return err_result("UNAVAILABLE", format!("Point() failed: {}", e));
                }
            };
            let basic = match point.Position() {
                Ok(b) => b,
                Err(e) => {
                    return err_result("UNAVAILABLE", format!("Position() failed: {}", e));
                }
            };
            let accuracy = coord.Accuracy().ok();
            WindowsLocationResult {
                ok: true,
                latitude: Some(basic.Latitude),
                longitude: Some(basic.Longitude),
                accuracy,
                city: None,
                country: None,
                timezone: None,
                source: Some("windows-location-service".into()),
                error: None,
                error_detail: None,
            }
        }
        Err(e) => err_result(
            "DISABLED",
            format!(
                "Windows Location Service returned error (0x{:08X}): {}",
                e.code().0 as u32,
                e.message()
            ),
        ),
    }
}

#[derive(Debug, Deserialize)]
struct IpApiResp {
    latitude: Option<f64>,
    longitude: Option<f64>,
    city: Option<String>,
    country_name: Option<String>,
    timezone: Option<String>,
}

pub async fn detect_windows_location(
    allow_network_fallback: bool,
    diagnostics: &DiagnosticsStore,
    app: Option<&AppHandle>,
) -> WindowsLocationResult {
    #[cfg(windows)]
    let winrt_res = match tokio::time::timeout(
        Duration::from_secs(10),
        tokio::task::spawn_blocking(query_winrt_geolocator),
    )
    .await
    {
        Ok(Ok(res)) => res,
        Ok(Err(join_err)) => err_result(
            "UNAVAILABLE",
            format!("Geolocator worker join error: {}", join_err),
        ),
        Err(_) => err_result(
            "UNAVAILABLE",
            "Windows Location Service timed out after 10 seconds".into(),
        ),
    };

    #[cfg(not(windows))]
    let winrt_res = err_result("UNAVAILABLE", "Non-Windows platform".into());

    if winrt_res.ok {
        return winrt_res;
    }

    if let Some(ref detail) = winrt_res.error_detail {
        diagnostics.record_info("location", "winrt_geolocator", detail);
    }

    if !allow_network_fallback {
        return winrt_res;
    }

    let client = match reqwest::Client::builder()
        .timeout(Duration::from_secs(6))
        .user_agent(concat!("Rafiq/", env!("CARGO_PKG_VERSION")))
        .build()
    {
        Ok(c) => c,
        Err(e) => {
            diagnostics.record_error(
                app,
                "location",
                "network_fallback_client",
                format!("HTTP client build failed: {}", e),
                None,
            );
            return winrt_res;
        }
    };

    match client.get("https://ipapi.co/json/").send().await {
        Ok(resp) => {
            if resp.status().is_success() {
                match resp.json::<IpApiResp>().await {
                    Ok(data) => {
                        if let (Some(lat), Some(lon)) = (data.latitude, data.longitude) {
                            return WindowsLocationResult {
                                ok: true,
                                latitude: Some(lat),
                                longitude: Some(lon),
                                accuracy: Some(5000.0),
                                city: data.city,
                                country: data.country_name,
                                timezone: data.timezone,
                                source: Some("network-fallback".into()),
                                error: None,
                                error_detail: None,
                            };
                        }
                        diagnostics.record_error(
                            app,
                            "location",
                            "network_fallback",
                            "ipapi.co response missing latitude/longitude",
                            None,
                        );
                    }
                    Err(e) => {
                        diagnostics.record_error(
                            app,
                            "location",
                            "network_fallback_parse",
                            format!("ipapi.co JSON decode failed: {}", e),
                            None,
                        );
                    }
                }
            } else {
                diagnostics.record_error(
                    app,
                    "location",
                    "network_fallback_http",
                    format!("ipapi.co returned HTTP {}", resp.status().as_u16()),
                    Some(format!("HTTP_{}", resp.status().as_u16())),
                );
            }
        }
        Err(e) => {
            diagnostics.record_error(
                app,
                "location",
                "network_fallback_request",
                format!("ipapi.co request failed: {}", e),
                None,
            );
        }
    }

    winrt_res
}
