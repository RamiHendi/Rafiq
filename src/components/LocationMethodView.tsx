import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, LocateFixed, RotateCcw, Search } from 'lucide-react';
import { CityPreset, findNearestCity, GLOBAL_CITIES } from '../data/cities';
import { resolveCanonicalCountry } from '../data/hijriCalendarData';
import {
  AppSettings,
  CalculationMethodId,
  MadhabId,
  PrayerAdjustments,
} from '../types/prayer';
import {
  CALCULATION_METHODS,
  getCompassCardinal,
} from '../utils/prayerEngine';

interface LocationMethodViewProps {
  settings: AppSettings;
  qiblaDegrees: number;
  onUpdateSettings: (updater: (prev: AppSettings) => AppSettings) => void;
}

const ADJUSTMENT_KEYS: { key: keyof PrayerAdjustments; label: string }[] = [
  { key: 'fajr', label: 'Fajr' },
  { key: 'sunrise', label: 'Sunrise' },
  { key: 'dhuhr', label: 'Dhuhr' },
  { key: 'asr', label: 'Asr' },
  { key: 'maghrib', label: 'Maghrib' },
  { key: 'isha', label: 'Isha' },
];

export function LocationMethodView({
  settings,
  qiblaDegrees,
  onUpdateSettings,
}: LocationMethodViewProps) {
  const [cityQuery, setCityQuery] = useState('');
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoFeedback, setGeoFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [manualLat, setManualLat] = useState(String(settings.location.latitude));
  const [manualLng, setManualLng] = useState(String(settings.location.longitude));
  const [manualCity, setManualCity] = useState(settings.location.city);

  useEffect(() => {
    setManualLat(String(settings.location.latitude));
    setManualLng(String(settings.location.longitude));
    setManualCity(settings.location.city);
  }, [settings.location.latitude, settings.location.longitude, settings.location.city]);

  const filteredCities = useMemo(() => {
    const q = cityQuery.trim().toLowerCase();
    if (!q) return GLOBAL_CITIES.slice(0, 12);
    return GLOBAL_CITIES.filter(
      (c) =>
        c.city.toLowerCase().includes(q) || c.country.toLowerCase().includes(q)
    ).slice(0, 16);
  }, [cityQuery]);

  const applyPresetCity = (preset: CityPreset) => {
    setManualLat(String(preset.latitude));
    setManualLng(String(preset.longitude));
    setManualCity(preset.city);
    setGeoFeedback({
      type: 'success',
      message: `Location updated to ${preset.city}, ${preset.country}.`,
    });
    onUpdateSettings((prev) => ({
      ...prev,
      location: {
        city: preset.city,
        country: preset.country,
        latitude: preset.latitude,
        longitude: preset.longitude,
        timezone: preset.timezone,
        source: 'preset',
      },
      method: preset.recommendedMethod,
    }));
  };

  const applyDetectedCoordinates = async (
    lat: number,
    lng: number,
    options?: {
      accuracyMeters?: number | null;
      cityHint?: string;
      countryHint?: string;
      timezoneHint?: string;
      sourceLabel?: string;
    }
  ) => {
    const nearest = findNearestCity(lat, lng);
    const tz =
      options?.timezoneHint ||
      nearest?.timezone ||
      Intl.DateTimeFormat().resolvedOptions().timeZone ||
      'UTC';

    let resolvedCity = options?.cityHint || (nearest ? nearest.city : 'Current Location');
    let resolvedCountry = resolveCanonicalCountry(
      options?.countryHint || nearest?.country,
      tz,
      { latitude: lat, longitude: lng }
    );

    setManualLat(String(lat));
    setManualLng(String(lng));
    setManualCity(resolvedCity);
    onUpdateSettings((prev) => ({
      ...prev,
      location: {
        city: resolvedCity,
        country: resolvedCountry,
        latitude: lat,
        longitude: lng,
        timezone: tz,
        source: 'gps',
      },
      method: nearest ? nearest.recommendedMethod : prev.method,
    }));

    if (!options?.cityHint && !nearest) {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 3500);
      try {
        const res = await fetch(
          `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(
            lat
          )}&longitude=${encodeURIComponent(lng)}&localityLanguage=en`,
          { signal: controller.signal, referrerPolicy: 'no-referrer' }
        );
        if (res.ok) {
          const data = (await res.json()) as {
            city?: string;
            locality?: string;
            principalSubdivision?: string;
            countryName?: string;
          };
          const cityName = data.city || data.locality || data.principalSubdivision;
          const countryName = data.countryName;
          if (cityName || countryName) {
            resolvedCity = cityName || resolvedCity;
            resolvedCountry = resolveCanonicalCountry(
              countryName || resolvedCountry,
              tz,
              { latitude: lat, longitude: lng }
            );
            setManualCity(resolvedCity);
            onUpdateSettings((prev) => ({
              ...prev,
              location: {
                ...prev.location,
                city: resolvedCity,
                country: resolvedCountry,
              },
            }));
          }
        }
      } catch {

      } finally {
        window.clearTimeout(timer);
      }
    }

    const accuracyText =
      options?.accuracyMeters && Number.isFinite(options.accuracyMeters)
        ? ` · ±${Math.round(options.accuracyMeters)}m`
        : '';
    const sourceSuffix = options?.sourceLabel ? ` via ${options.sourceLabel}` : '';
    setGeoFeedback({
      type: 'success',
      message: `Location detected${sourceSuffix}: ${resolvedCity}, ${resolvedCountry} (${lat}°, ${lng}°${accuracyText}).`,
    });
  };

  const handleDetectLocation = async () => {
    setGeoLoading(true);
    setGeoFeedback(null);

    if (window.rafiqDesktop?.detectWindowsLocation) {
      try {
        const winLoc = await window.rafiqDesktop.detectWindowsLocation({
          allowNetworkFallback: true,
        });
        if (
          winLoc.ok &&
          typeof winLoc.latitude === 'number' &&
          typeof winLoc.longitude === 'number'
        ) {
          await applyDetectedCoordinates(
            Number(winLoc.latitude.toFixed(4)),
            Number(winLoc.longitude.toFixed(4)),
            {
              accuracyMeters: winLoc.accuracy ?? null,
              cityHint: winLoc.city,
              countryHint: winLoc.country,
              timezoneHint: winLoc.timezone,
              sourceLabel:
                winLoc.source === 'windows-location-service'
                  ? 'Windows Location Service'
                  : 'Network Location',
            }
          );
          setGeoLoading(false);
          return;
        }

        if (winLoc.error === 'PERMISSION_DENIED' || winLoc.error === 'DISABLED') {
          setGeoFeedback({
            type: 'error',
            message:
              'Windows Location access is turned off for desktop apps. Enable Settings → Privacy & security → Location → "Let desktop apps access your location", or pick a city below.',
          });
          setGeoLoading(false);
          return;
        }
      } catch {

      }
    }

    if (!('geolocation' in navigator) || !navigator.geolocation) {
      setGeoFeedback({
        type: 'error',
        message: 'Geolocation is not supported by this browser. Select a city or enter coordinates below.',
      });
      setGeoLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lng = Number(pos.coords.longitude.toFixed(4));
        await applyDetectedCoordinates(lat, lng, {
          accuracyMeters: Number.isFinite(pos.coords.accuracy) ? pos.coords.accuracy : null,
        });
        setGeoLoading(false);
      },
      async (err) => {
        if (err.code !== err.PERMISSION_DENIED) {
          const controller = new AbortController();
          const timer = window.setTimeout(() => controller.abort(), 4500);
          try {
            const res = await fetch('https://ipwho.is/', {
              signal: controller.signal,
              referrerPolicy: 'no-referrer',
            });
            if (res.ok) {
              const data = (await res.json()) as {
                success?: boolean;
                latitude?: number;
                longitude?: number;
                city?: string;
                country?: string;
                timezone?: { id?: string };
              };
              if (
                data.success !== false &&
                typeof data.latitude === 'number' &&
                typeof data.longitude === 'number'
              ) {
                await applyDetectedCoordinates(
                  Number(data.latitude.toFixed(4)),
                  Number(data.longitude.toFixed(4)),
                  {
                    cityHint: data.city,
                    countryHint: data.country,
                    timezoneHint: data.timezone?.id,
                    sourceLabel: 'Network Location',
                  }
                );
                setGeoLoading(false);
                return;
              }
            }
          } catch {

          } finally {
            window.clearTimeout(timer);
          }
        }

        let message = 'Unable to detect your location. Select a city below or enter coordinates manually.';
        if (err.code === err.PERMISSION_DENIED) {
          message = 'Location permission was denied. Allow location access in your system settings or pick a city below.';
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          message = 'Location information is currently unavailable on this device. Select a city or enter coordinates below.';
        } else if (err.code === err.TIMEOUT) {
          message = 'Location detection timed out. Please try again or select a city below.';
        }
        setGeoFeedback({ type: 'error', message });
        setGeoLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const handleApplyManualCoords = () => {
    const lat = Number(manualLat);
    const lng = Number(manualLng);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180) {
      setGeoFeedback({
        type: 'error',
        message: 'Enter a valid latitude (-90 to 90) and longitude (-180 to 180).',
      });
      return;
    }
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || settings.location.timezone;
    const nearest = findNearestCity(lat, lng);
    const inferredCountry = resolveCanonicalCountry(nearest?.country, tz, {
      latitude: lat,
      longitude: lng,
    });
    onUpdateSettings((prev) => ({
      ...prev,
      location: {
        city: manualCity.trim() || 'Custom Location',
        country: inferredCountry,
        latitude: Number(lat.toFixed(4)),
        longitude: Number(lng.toFixed(4)),
        timezone: tz,
        source: 'manual',
      },
    }));
    setGeoFeedback({
      type: 'success',
      message: `Saved coordinates (${lat.toFixed(4)}°, ${lng.toFixed(4)}°).`,
    });
  };

  const updateAdjustment = (key: keyof PrayerAdjustments, value: number) => {
    const clamped = Math.max(-30, Math.min(30, value));
    onUpdateSettings((prev) => ({
      ...prev,
      adjustments: { ...prev.adjustments, [key]: clamped },
    }));
  };

  const resetAdjustments = () => {
    onUpdateSettings((prev) => ({
      ...prev,
      adjustments: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
    }));
  };

  return (
    <div className="space-y-8">

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">

        <section className="lg:col-span-8 bg-white dark:bg-[#11171F] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                Location Coordinates
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {settings.location.city}, {settings.location.country} ·{' '}
                <span className="font-mono tabular-nums">
                  {settings.location.latitude.toFixed(4)}°, {settings.location.longitude.toFixed(4)}°
                </span>{' '}
                · {settings.location.timezone}
              </p>
            </div>

            <button
              type="button"
              disabled={geoLoading}
              onClick={handleDetectLocation}
              className="h-10 px-4 inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F4C4C] hover:bg-[#0C3D3D] disabled:opacity-65 dark:bg-[#C8A24E] dark:hover:bg-[#B8923E] text-white dark:text-[#0B0F14] text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F4C4C]"
            >
              {geoLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <LocateFixed className="w-4 h-4" />
              )}
              <span>{geoLoading ? 'Detecting...' : 'Detect Location'}</span>
            </button>
          </div>

          {geoFeedback && (
            <div
              role="status"
              className={`flex items-start gap-2 text-xs ${
                geoFeedback.type === 'error'
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-[#0F4C4C] dark:text-[#E2C275]'
              }`}
            >
              {geoFeedback.type === 'error' ? (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span>{geoFeedback.message}</span>
            </div>
          )}

          <div className="space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={cityQuery}
                onChange={(e) => setCityQuery(e.target.value)}
                placeholder="Search 55+ global cities (e.g. Cairo, Makkah, London, New York)..."
                className="w-full h-10 pl-10 pr-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-[#0D131A] text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F4C4C]"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 max-h-48 overflow-y-auto pr-1">
              {filteredCities.map((c) => {
                const isActive =
                  settings.location.city === c.city &&
                  Math.abs(settings.location.latitude - c.latitude) < 0.01;
                return (
                  <button
                    key={`${c.city}-${c.country}`}
                    type="button"
                    onClick={() => applyPresetCity(c)}
                    className={`px-3 py-2 rounded-lg border text-left transition-colors ${
                      isActive
                        ? 'border-[#0F4C4C] dark:border-[#C8A24E] bg-[#0F4C4C]/[0.06] dark:bg-[#C8A24E]/[0.1]'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {c.city}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {c.country}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                City Label
              </label>
              <input
                type="text"
                value={manualCity}
                onChange={(e) => setManualCity(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D131A] text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Latitude
              </label>
              <input
                type="number"
                step="0.0001"
                value={manualLat}
                onChange={(e) => setManualLat(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D131A] font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Longitude
              </label>
              <input
                type="number"
                step="0.0001"
                value={manualLng}
                onChange={(e) => setManualLng(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D131A] font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>
            <button
              type="button"
              onClick={handleApplyManualCoords}
              className="h-9 px-4 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap"
            >
              Apply Coordinates
            </button>
          </div>
        </section>

        <section className="lg:col-span-4 bg-white dark:bg-[#11171F] border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col items-center justify-between text-center">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              Qibla Bearing
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Clockwise from True North
            </p>
          </div>

          <div className="relative my-4 w-40 h-40">
            <svg viewBox="0 0 160 160" className="w-full h-full">
              <circle
                cx="80"
                cy="80"
                r="70"
                fill="none"
                className="stroke-slate-200 dark:stroke-slate-700"
                strokeWidth="1.5"
              />
              <circle
                cx="80"
                cy="80"
                r="52"
                fill="none"
                className="stroke-slate-100 dark:stroke-slate-800"
                strokeWidth="1"
                strokeDasharray="3 4"
              />
              <text x="80" y="22" textAnchor="middle" className="fill-slate-400 text-[10px] font-mono">
                N
              </text>
              <text x="142" y="84" textAnchor="middle" className="fill-slate-400 text-[10px] font-mono">
                E
              </text>
              <text x="80" y="146" textAnchor="middle" className="fill-slate-400 text-[10px] font-mono">
                S
              </text>
              <text x="18" y="84" textAnchor="middle" className="fill-slate-400 text-[10px] font-mono">
                W
              </text>
              <g transform={`rotate(${qiblaDegrees} 80 80)`}>
                <line
                  x1="80"
                  y1="80"
                  x2="80"
                  y2="28"
                  className="stroke-[#0F4C4C] dark:stroke-[#C8A24E]"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                <polygon
                  points="80,22 74,34 86,34"
                  className="fill-[#0F4C4C] dark:fill-[#C8A24E]"
                />
                <circle cx="80" cy="80" r="4" className="fill-[#0F4C4C] dark:fill-[#C8A24E]" />
              </g>
            </svg>
          </div>

          <div>
            <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-50">
              {qiblaDegrees.toFixed(1)}° {getCompassCardinal(qiblaDegrees)}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Toward Kaaba, Makkah
            </p>
          </div>
        </section>
      </div>

      <section className="bg-white dark:bg-[#11171F] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label
              htmlFor="calc-method-select"
              className="block text-sm font-semibold text-slate-900 dark:text-slate-50"
            >
              Calculation Authority
            </label>
            <select
              id="calc-method-select"
              value={settings.method}
              onChange={(e) =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  method: e.target.value as CalculationMethodId,
                }))
              }
              className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D131A] text-sm text-slate-900 dark:text-slate-100"
            >
              {CALCULATION_METHODS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label} ({m.region})
                </option>
              ))}
            </select>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {CALCULATION_METHODS.find((m) => m.id === settings.method)?.angles}
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              Asr Juristic Method & Clock Format
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg">
                {(['Shafi', 'Hanafi'] as MadhabId[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() =>
                      onUpdateSettings((prev) => ({ ...prev, madhab: m }))
                    }
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      settings.madhab === m
                        ? 'bg-white dark:bg-[#161F2A] text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {m === 'Shafi' ? 'Standard (Shafi / Maliki / Hanbali)' : 'Hanafi'}
                  </button>
                ))}
              </div>

              <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg">
                {(['12h', '24h'] as const).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() =>
                      onUpdateSettings((prev) => ({ ...prev, timeFormat: fmt }))
                    }
                    className={`px-3 py-1.5 text-xs font-mono rounded-md transition-colors ${
                      settings.timeFormat === fmt
                        ? 'bg-white dark:bg-[#161F2A] text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {fmt}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="pt-5 border-t border-slate-100 dark:border-slate-800 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                Local Mosque Minute Offsets
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Fine-tune individual prayer times by ±30 minutes to match your neighborhood masjid.
              </p>
            </div>
            <button
              type="button"
              onClick={resetAdjustments}
              className="h-8 px-3 inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset All</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {ADJUSTMENT_KEYS.map(({ key, label }) => {
              const val = settings.adjustments[key];
              return (
                <div
                  key={key}
                  className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      {label}
                    </span>
                    <span className="font-mono text-xs tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                      {val > 0 ? `+${val}m` : `${val}m`}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => updateAdjustment(key, val - 1)}
                      className="flex-1 h-7 rounded border border-slate-200 dark:border-slate-700 text-xs font-mono hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      -1
                    </button>
                    <button
                      type="button"
                      onClick={() => updateAdjustment(key, val + 1)}
                      className="flex-1 h-7 rounded border border-slate-200 dark:border-slate-700 text-xs font-mono hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      +1
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
