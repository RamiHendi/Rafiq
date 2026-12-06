//! Native Windows Location Services (WinRT Geolocator) with optional HTTPS IP fallback.

use serde::{Deserialize, Serialize};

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
}

#[cfg(windows)]
fn query_winrt_geolocator() -> WindowsLocationResult {
    use windows::Devices::Geolocation::{GeolocationAccessStatus, Geolocator};

    if let Ok(access_op) = Geolocator::RequestAccessAsync() {
        if let Ok(status) = access_op.get() {
            if status == GeolocationAccessStatus::Denied {
                return WindowsLocationResult {
                    ok: false,
                    latitude: None,
                    longitude: None,
                    accuracy: None,
                    city: None,
                    country: None,
                    timezone: None,
                    source: None,
                    error: Some("PERMISSION_DENIED".into()),
                };
            }
        }
    }

    let Ok(locator) = Geolocator::new() else {
        return WindowsLocationResult {
            ok: false,
            latitude: None,
            longitude: None,
            accuracy: None,
            city: None,
            country: None,
            timezone: None,
            source: None,
            error: Some("UNAVAILABLE".into()),
        };
    };

    let Ok(pos_op) = locator.GetGeopositionAsync() else {
        return WindowsLocationResult {
            ok: false,
            latitude: None,
            longitude: None,
            accuracy: None,
            city: None,
            country: None,
            timezone: None,
            source: None,
            error: Some("DISABLED".into()),
        };
    };

    match pos_op.get() {
        Ok(pos) => {
            if let Ok(coord) = pos.Coordinate() {
                if let Ok(point) = coord.Point() {
                    if let Ok(basic) = point.Position() {
                        let accuracy = coord.Accuracy().ok();
                        return WindowsLocationResult {
                            ok: true,
                            latitude: Some(basic.Latitude),
                            longitude: Some(basic.Longitude),
                            accuracy,
                            city: None,
                            country: None,
                            timezone: None,
                            source: Some("windows-location-service".into()),
                            error: None,
                        };
                    }
                }
            }
            WindowsLocationResult {
                ok: false,
                latitude: None,
                longitude: None,
                accuracy: None,
                city: None,
                country: None,
                timezone: None,
                source: None,
                error: Some("UNAVAILABLE".into()),
            }
        }
        Err(_) => WindowsLocationResult {
            ok: false,
            latitude: None,
            longitude: None,
            accuracy: None,
            city: None,
            country: None,
            timezone: None,
            source: None,
            error: Some("DISABLED".into()),
        },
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

pub async fn detect_windows_location(allow_network_fallback: bool) -> WindowsLocationResult {
    #[cfg(windows)]
    let winrt_res = tokio::task::spawn_blocking(query_winrt_geolocator)
        .await
        .unwrap_or(WindowsLocationResult {
            ok: false,
            latitude: None,
            longitude: None,
            accuracy: None,
            city: None,
            country: None,
            timezone: None,
            source: None,
            error: Some("UNAVAILABLE".into()),
        });

    #[cfg(not(windows))]
    let winrt_res = WindowsLocationResult {
        ok: false,
        latitude: None,
        longitude: None,
        accuracy: None,
        city: None,
        country: None,
        timezone: None,
        source: None,
        error: Some("UNAVAILABLE".into()),
    };

    if winrt_res.ok || !allow_network_fallback {
        return winrt_res;
    }

    let client = match reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(6))
        .user_agent("Rafiq/4.0")
        .build()
    {
        Ok(c) => c,
        Err(_) => return winrt_res,
    };

    if let Ok(resp) = client.get("https://ipapi.co/json/").send().await {
        if resp.status().is_success() {
            if let Ok(data) = resp.json::<IpApiResp>().await {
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
                    };
                }
            }
        }
    }

    winrt_res
}
