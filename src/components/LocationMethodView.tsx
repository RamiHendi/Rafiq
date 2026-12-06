import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, LocateFixed, RotateCcw, Search } from 'lucide-react';
import { CityPreset, findNearestCity, GLOBAL_CITIES } from '../data/cities';
import { resolveCanonicalCountry } from '../data/hijriCalendarData';
import { useI18n } from '../i18n/LanguageContext';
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

const ADJUSTMENT_KEYS: (keyof PrayerAdjustments)[] = [
  'fajr',
  'sunrise',
  'dhuhr',
  'asr',
  'maghrib',
  'isha',
];

export function LocationMethodView({
  settings,
  qiblaDegrees,
  onUpdateSettings,
}: LocationMethodViewProps) {
  const {
    t,
    format,
    formatDigits,
    getPrayerName,
    localizeCountry,
    localizeCity,
    localizeTimezone,
  } = useI18n();
  const [cityQuery, setCityQuery] = useState('');
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoFeedback, setGeoFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [manualLat, setManualLat] = useState(() =>
    formatDigits(settings.location.latitude)
  );
  const [manualLng, setManualLng] = useState(() =>
    formatDigits(settings.location.longitude)
  );
  const [manualCity, setManualCity] = useState(() =>
    localizeCity(settings.location.city)
  );

  useEffect(() => {
    setManualLat(formatDigits(settings.location.latitude));
    setManualLng(formatDigits(settings.location.longitude));
    setManualCity(localizeCity(settings.location.city));
  }, [
    settings.location.latitude,
    settings.location.longitude,
    settings.location.city,
    formatDigits,
    localizeCity,
  ]);

  const filteredCities = useMemo(() => {
    const q = cityQuery.trim().toLowerCase();
    if (!q) return GLOBAL_CITIES.slice(0, 12);
    return GLOBAL_CITIES.filter(
      (c) =>
        c.city.toLowerCase().includes(q) ||
        localizeCity(c.city).toLowerCase().includes(q) ||
        c.country.toLowerCase().includes(q) ||
        localizeCountry(c.country).toLowerCase().includes(q)
    ).slice(0, 16);
  }, [cityQuery, localizeCity, localizeCountry]);

  const localizeCardinal = (raw: string): string => {
    return raw
      .split('')
      .map((ch) => {
        if (ch === 'N') return t.locationMethod.cardinalN;
        if (ch === 'E') return t.locationMethod.cardinalE;
        if (ch === 'S') return t.locationMethod.cardinalS;
        if (ch === 'W') return t.locationMethod.cardinalW;
        return ch;
      })
      .join('');
  };

  const applyPresetCity = (preset: CityPreset) => {
    setManualLat(formatDigits(preset.latitude));
    setManualLng(formatDigits(preset.longitude));
    setManualCity(localizeCity(preset.city));
    setGeoFeedback({
      type: 'success',
      message: format(t.locationMethod.gpsSuccess, {
        city: localizeCity(preset.city),
        country: localizeCountry(preset.country),
      }),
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
      cityHint?: string;
      countryHint?: string;
      timezoneHint?: string;
      viaNetwork?: boolean;
    }
  ) => {
    const nearest = findNearestCity(lat, lng);
    const tz =
      options?.timezoneHint ||
      nearest?.timezone ||
      Intl.DateTimeFormat().resolvedOptions().timeZone ||
      'UTC';

    let resolvedCity = options?.cityHint || (nearest ? nearest.city : t.locationMethod.currentLocationTitle);
    let resolvedCountry = resolveCanonicalCountry(
      options?.countryHint || nearest?.country,
      tz,
      { latitude: lat, longitude: lng }
    );

    setManualLat(formatDigits(lat));
    setManualLng(formatDigits(lng));
    setManualCity(localizeCity(resolvedCity));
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
            setManualCity(localizeCity(resolvedCity));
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

    setGeoFeedback({
      type: 'success',
      message: format(
        options?.viaNetwork ? t.locationMethod.gpsFallbackSuccess : t.locationMethod.gpsSuccess,
        {
          city: localizeCity(resolvedCity),
          country: localizeCountry(resolvedCountry),
        }
      ),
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
              cityHint: winLoc.city,
              countryHint: winLoc.country,
              timezoneHint: winLoc.timezone,
              viaNetwork: winLoc.source !== 'windows-location-service',
            }
          );
          setGeoLoading(false);
          return;
        }

        if (winLoc.error === 'PERMISSION_DENIED' || winLoc.error === 'DISABLED') {
          setGeoFeedback({
            type: 'error',
            message:
              winLoc.error === 'DISABLED'
                ? t.locationMethod.gpsDisabled
                : t.locationMethod.gpsPermissionDenied,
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
        message: t.locationMethod.gpsUnavailable,
      });
      setGeoLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lng = Number(pos.coords.longitude.toFixed(4));
        await applyDetectedCoordinates(lat, lng, { viaNetwork: false });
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
                    viaNetwork: true,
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

        setGeoFeedback({
          type: 'error',
          message:
            err.code === err.PERMISSION_DENIED
              ? t.locationMethod.gpsPermissionDenied
              : t.locationMethod.gpsUnavailable,
        });
        setGeoLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const normalizeNumericInput = (raw: string): number => {
    const ascii = raw
      .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
      .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
      .replace(/[٫,]/g, '.')
      .trim();
    return Number(ascii);
  };

  const handleApplyManualCoords = () => {
    const lat = normalizeNumericInput(manualLat);
    const lng = normalizeNumericInput(manualLng);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180) {
      setGeoFeedback({
        type: 'error',
        message: t.locationMethod.invalidCoords,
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
        city: manualCity.trim() || t.locationMethod.currentLocationTitle,
        country: inferredCountry,
        latitude: Number(lat.toFixed(4)),
        longitude: Number(lng.toFixed(4)),
        timezone: tz,
        source: 'manual',
      },
    }));
    setGeoFeedback({
      type: 'success',
      message: t.locationMethod.manualSaved,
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

  const activeMethodLoc = t.calculationMethods[settings.method];
  const activeMethodFallback = CALCULATION_METHODS.find((m) => m.id === settings.method);
  const localizedCardinal = localizeCardinal(getCompassCardinal(qiblaDegrees));

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-8 bg-white dark:bg-[#11171F] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                {t.locationMethod.currentLocationTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {localizeCity(settings.location.city)}, {localizeCountry(settings.location.country)} ·{' '}
                <span className="font-mono tabular-nums" dir="ltr">
                  {formatDigits(settings.location.latitude.toFixed(4))}°, {formatDigits(settings.location.longitude.toFixed(4))}°
                </span>{' '}
                · <span>{localizeTimezone(settings.location.timezone)}</span>
              </p>
            </div>

            <button
              type="button"
              disabled={geoLoading}
              onClick={handleDetectLocation}
              className="h-10 px-4 inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F4C4C] hover:bg-[#0C3D3D] disabled:opacity-65 dark:bg-[#C8A24E] dark:hover:bg-[#B8923E] text-white dark:text-[#0B0F14] text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F4C4C]"
            >
              {geoLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <LocateFixed className="w-4 h-4" />
              )}
              <span>
                {geoLoading ? t.locationMethod.detectingGps : t.locationMethod.detectGpsButton}
              </span>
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
              <Search className="w-4 h-4 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={cityQuery}
                onChange={(e) => setCityQuery(e.target.value)}
                placeholder={t.locationMethod.searchCityPlaceholder}
                aria-label={t.locationMethod.searchCityPlaceholder}
                className="w-full h-10 ps-10 pe-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-[#0D131A] text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F4C4C]"
              />
            </div>

            {filteredCities.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-3 text-center">
                {t.locationMethod.noCitiesFound}
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 max-h-48 overflow-y-auto pe-1">
                {filteredCities.map((c) => {
                  const isActive =
                    settings.location.city === c.city &&
                    Math.abs(settings.location.latitude - c.latitude) < 0.01;
                  return (
                    <button
                      key={`${c.city}-${c.country}`}
                      type="button"
                      onClick={() => applyPresetCity(c)}
                      className={`px-3 py-2 rounded-lg border text-start transition-colors cursor-pointer ${
                        isActive
                          ? 'border-[#0F4C4C] dark:border-[#C8A24E] bg-[#0F4C4C]/[0.06] dark:bg-[#C8A24E]/[0.1]'
                          : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {localizeCity(c.city)}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {localizeCountry(c.country)}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                {t.locationMethod.cityLabel}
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
                {t.locationMethod.latitudeLabel}
              </label>
              <input
                type="text"
                inputMode="decimal"
                dir="ltr"
                value={manualLat}
                onChange={(e) => setManualLat(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D131A] font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                {t.locationMethod.longitudeLabel}
              </label>
              <input
                type="text"
                inputMode="decimal"
                dir="ltr"
                value={manualLng}
                onChange={(e) => setManualLng(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D131A] font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>
            <button
              type="button"
              onClick={handleApplyManualCoords}
              className="h-9 px-4 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap cursor-pointer"
            >
              {t.locationMethod.applyCoordinates}
            </button>
          </div>
        </section>

        <section className="lg:col-span-4 bg-white dark:bg-[#11171F] border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col items-center justify-between text-center">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              {t.locationMethod.qiblaTitle}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {t.locationMethod.qiblaSubtitle}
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
                {t.locationMethod.cardinalN}
              </text>
              <text x="142" y="84" textAnchor="middle" className="fill-slate-400 text-[10px] font-mono">
                {t.locationMethod.cardinalE}
              </text>
              <text x="80" y="146" textAnchor="middle" className="fill-slate-400 text-[10px] font-mono">
                {t.locationMethod.cardinalS}
              </text>
              <text x="18" y="84" textAnchor="middle" className="fill-slate-400 text-[10px] font-mono">
                {t.locationMethod.cardinalW}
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
              <span dir="ltr">{formatDigits(qiblaDegrees.toFixed(1))}°</span> {localizedCardinal}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {format(t.locationMethod.bearingFromNorth, {
                deg: qiblaDegrees.toFixed(1),
                cardinal: localizedCardinal,
              })}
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
              {t.locationMethod.methodTitle}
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
              {CALCULATION_METHODS.map((m) => {
                const localized = t.calculationMethods[m.id];
                return (
                  <option key={m.id} value={m.id}>
                    {localized ? `${localized.label} (${localized.region})` : `${m.label} (${m.region})`}
                  </option>
                );
              })}
            </select>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {activeMethodLoc?.angles ?? activeMethodFallback?.angles}
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              {t.locationMethod.madhabTitle} · {t.locationMethod.clockFormatTitle}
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
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      settings.madhab === m
                        ? 'bg-white dark:bg-[#161F2A] text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {m === 'Shafi' ? t.locationMethod.madhabShafi : t.locationMethod.madhabHanafi}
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
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      settings.timeFormat === fmt
                        ? 'bg-white dark:bg-[#161F2A] text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {fmt === '12h' ? t.locationMethod.clock12h : t.locationMethod.clock24h}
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
                {t.locationMethod.adjustmentsTitle}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.locationMethod.adjustmentsSubtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={resetAdjustments}
              className="h-8 px-3 inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t.locationMethod.resetAdjustments}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {ADJUSTMENT_KEYS.map((key) => {
              const val = settings.adjustments[key];
              return (
                <div
                  key={key}
                  className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      {getPrayerName(key)}
                    </span>
                    <span
                      dir="ltr"
                      className="font-mono text-xs tabular-nums font-semibold text-slate-900 dark:text-slate-100"
                    >
                      {formatDigits(val > 0 ? `+${val}` : `${val}`)} {t.locationMethod.minutesUnit}
                    </span>
                  </div>
                  <div className="flex items-center gap-1" dir="ltr">
                    <button
                      type="button"
                      onClick={() => updateAdjustment(key, val - 1)}
                      className="flex-1 h-7 rounded border border-slate-200 dark:border-slate-700 text-xs font-mono hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      {formatDigits('-1')}
                    </button>
                    <button
                      type="button"
                      onClick={() => updateAdjustment(key, val + 1)}
                      className="flex-1 h-7 rounded border border-slate-200 dark:border-slate-700 text-xs font-mono hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      {formatDigits('+1')}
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
