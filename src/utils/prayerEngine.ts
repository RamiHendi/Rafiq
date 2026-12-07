import {
  CalculationMethod,
  Coordinates,
  Madhab,
  PrayerTimes,
  Qibla,
  SunnahTimes,
} from 'adhan';
import {
  AppSettings,
  CalculationMethodId,
  ComputedPrayerEntry,
  DailyPrayerSchedule,
  NextPrayerInfo,
  ObligatoryPrayerId,
} from '../types/prayer';

export interface CalculationMethodMeta {
  id: CalculationMethodId;
  label: string;
  region: string;
  angles: string;
}

export const CALCULATION_METHODS: CalculationMethodMeta[] = [
  { id: 'Egyptian', label: 'Egyptian General Authority of Survey', region: 'Egypt, Africa, Syria, Lebanon', angles: 'Fajr 19.5° · Isha 17.5°' },
  { id: 'UmmAlQura', label: 'Umm al-Qura University, Makkah', region: 'Saudi Arabia & Gulf', angles: 'Fajr 18.5° · Isha 90m' },
  { id: 'MuslimWorldLeague', label: 'Muslim World League', region: 'Europe, Far East, Global', angles: 'Fajr 18° · Isha 17°' },
  { id: 'NorthAmerica', label: 'ISNA (Islamic Society of North America)', region: 'United States & Canada', angles: 'Fajr 15° · Isha 15°' },
  { id: 'Karachi', label: 'University of Islamic Sciences, Karachi', region: 'Pakistan, India, Bangladesh', angles: 'Fajr 18° · Isha 18°' },
  { id: 'Dubai', label: 'Dubai / UAE Authority', region: 'United Arab Emirates', angles: 'Fajr 18.2° · Isha 18.2°' },
  { id: 'Qatar', label: 'Qatar Calendar House', region: 'Qatar', angles: 'Fajr 18° · Isha 90m' },
  { id: 'Kuwait', label: 'Kuwait Ministry of Awqaf', region: 'Kuwait', angles: 'Fajr 18° · Isha 17.5°' },
  { id: 'Turkey', label: 'Diyanet İşleri Başkanlığı', region: 'Turkey', angles: 'Fajr 18° · Isha 17°' },
  { id: 'Singapore', label: 'MUIS Singapore / JAKIM', region: 'Singapore, Malaysia, Indonesia', angles: 'Fajr 20° · Isha 18°' },
  { id: 'MoonsightingCommittee', label: 'Moonsighting Committee Worldwide', region: 'United Kingdom & High Latitudes', angles: 'Fajr 18° · Shafaq General' },
  { id: 'Tehran', label: 'Institute of Geophysics, Tehran', region: 'Iran', angles: 'Fajr 17.7° · Isha 14°' },
];

function getAdhanParams(settings: AppSettings) {
  let params;
  switch (settings.method) {
    case 'Egyptian':
      params = CalculationMethod.Egyptian();
      break;
    case 'UmmAlQura':
      params = CalculationMethod.UmmAlQura();
      break;
    case 'MuslimWorldLeague':
      params = CalculationMethod.MuslimWorldLeague();
      break;
    case 'NorthAmerica':
      params = CalculationMethod.NorthAmerica();
      break;
    case 'Karachi':
      params = CalculationMethod.Karachi();
      break;
    case 'Dubai':
      params = CalculationMethod.Dubai();
      break;
    case 'Qatar':
      params = CalculationMethod.Qatar();
      break;
    case 'Kuwait':
      params = CalculationMethod.Kuwait();
      break;
    case 'Turkey':
      params = CalculationMethod.Turkey();
      break;
    case 'Singapore':
      params = CalculationMethod.Singapore();
      break;
    case 'Tehran':
      params = CalculationMethod.Tehran();
      break;
    case 'MoonsightingCommittee':
    default:
      params = CalculationMethod.MoonsightingCommittee();
      break;
  }

  params.madhab = settings.madhab === 'Hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  params.adjustments = {
    fajr: settings.adjustments.fajr,
    sunrise: settings.adjustments.sunrise,
    dhuhr: settings.adjustments.dhuhr,
    asr: settings.adjustments.asr,
    maghrib: settings.adjustments.maghrib,
    isha: settings.adjustments.isha,
  };
  return params;
}

const hijriFormatterCache = new Map<string, Intl.DateTimeFormat>();
const clockFormatterCache = new Map<string, Intl.DateTimeFormat>();
let gregorianEnFormatter: Intl.DateTimeFormat | null = null;

function getHijriFormatter(locale: 'en' | 'ar'): Intl.DateTimeFormat {
  let fmt = hijriFormatterCache.get(locale);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat(
      locale === 'ar' ? 'ar-SA-u-ca-islamic-umalqura' : 'en-US-u-ca-islamic-umalqura',
      { day: 'numeric', month: 'long', year: 'numeric' }
    );
    hijriFormatterCache.set(locale, fmt);
  }
  return fmt;
}

export function formatHijriDate(date: Date, locale: 'en' | 'ar'): string {
  try {
    return getHijriFormatter(locale).format(date);
  } catch {
    return locale === 'ar' ? 'التقويم الهجري' : 'Islamic Calendar';
  }
}

export function computeDailySchedule(date: Date, settings: AppSettings): DailyPrayerSchedule {
  const coordinates = new Coordinates(settings.location.latitude, settings.location.longitude);
  const params = getAdhanParams(settings);
  const pt = new PrayerTimes(coordinates, date, params);
  const sunnah = new SunnahTimes(pt);
  const qiblaDegrees = Qibla(coordinates);
  const leadMs = Math.max(1, settings.lock.leadMinutes) * 60 * 1000;

  const prayers: ComputedPrayerEntry[] = [
    {
      id: 'fajr',
      nameEn: 'Fajr',
      nameAr: 'الفجر',
      time: pt.fajr,
      lockTime: new Date(pt.fajr.getTime() - leadMs),
      isObligatory: true,
      sunnahNote: '2 Sunnah before · 2 Fard',
    },
    {
      id: 'sunrise',
      nameEn: 'Sunrise',
      nameAr: 'الشروق',
      time: pt.sunrise,
      lockTime: null,
      isObligatory: false,
      sunnahNote: 'End of Fajr window',
    },
    {
      id: 'dhuhr',
      nameEn: 'Dhuhr',
      nameAr: 'الظهر',
      time: pt.dhuhr,
      lockTime: new Date(pt.dhuhr.getTime() - leadMs),
      isObligatory: true,
      sunnahNote: '4 before · 4 Fard · 2 after',
    },
    {
      id: 'asr',
      nameEn: 'Asr',
      nameAr: 'العصر',
      time: pt.asr,
      lockTime: new Date(pt.asr.getTime() - leadMs),
      isObligatory: true,
      sunnahNote: '4 Fard',
    },
    {
      id: 'maghrib',
      nameEn: 'Maghrib',
      nameAr: 'المغرب',
      time: pt.maghrib,
      lockTime: new Date(pt.maghrib.getTime() - leadMs),
      isObligatory: true,
      sunnahNote: '3 Fard · 2 Sunnah after',
    },
    {
      id: 'isha',
      nameEn: 'Isha',
      nameAr: 'العشاء',
      time: pt.isha,
      lockTime: new Date(pt.isha.getTime() - leadMs),
      isObligatory: true,
      sunnahNote: '4 Fard · 2 after · Witr',
    },
  ];

  if (!gregorianEnFormatter) {
    gregorianEnFormatter = new Intl.DateTimeFormat('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  }
  const gregorianEn = gregorianEnFormatter.format(date);

  return {
    date,
    hijriEn: formatHijriDate(date, 'en'),
    hijriAr: formatHijriDate(date, 'ar'),
    gregorianEn,
    prayers,
    qiblaDegrees,
    middleOfNight: sunnah.middleOfTheNight,
    lastThirdOfNight: sunnah.lastThirdOfTheNight,
  };
}

export function computeNextPrayerInfo(
  now: Date,
  todaySchedule: DailyPrayerSchedule,
  settings: AppSettings,
  precomputedTomorrowSchedule?: DailyPrayerSchedule
): NextPrayerInfo {
  const obligatoryToday = todaySchedule.prayers.filter((p) => p.isObligatory);
  const nowMs = now.getTime();

  for (const p of obligatoryToday) {
    if (p.time.getTime() > nowMs) {
      const lockStartsAt = p.lockTime ?? new Date(p.time.getTime() - settings.lock.leadMinutes * 60 * 1000);
      const msUntilPrayer = p.time.getTime() - nowMs;
      const msUntilLock = Math.max(0, lockStartsAt.getTime() - nowMs);
      const isPrayerLockEnabled = settings.lock.enabled && settings.lock.enabledPrayers[p.id as ObligatoryPrayerId];
      return {
        prayer: p,
        isTomorrow: false,
        msUntilPrayer,
        msUntilLock,
        lockStartsAt,
        isInsideLockWindow: isPrayerLockEnabled && nowMs >= lockStartsAt.getTime() && nowMs <= p.time.getTime(),
      };
    }
  }

  let tomorrowSchedule = precomputedTomorrowSchedule;
  if (!tomorrowSchedule) {
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrowSchedule = computeDailySchedule(tomorrow, settings);
  }
  const tomorrowFajr = tomorrowSchedule.prayers[0];
  const lockStartsAt =
    tomorrowFajr.lockTime ?? new Date(tomorrowFajr.time.getTime() - settings.lock.leadMinutes * 60 * 1000);
  const msUntilPrayer = tomorrowFajr.time.getTime() - nowMs;
  const msUntilLock = Math.max(0, lockStartsAt.getTime() - nowMs);
  const isPrayerLockEnabled = settings.lock.enabled && settings.lock.enabledPrayers.fajr;

  return {
    prayer: tomorrowFajr,
    isTomorrow: true,
    msUntilPrayer,
    msUntilLock,
    lockStartsAt,
    isInsideLockWindow: isPrayerLockEnabled && nowMs >= lockStartsAt.getTime() && nowMs <= tomorrowFajr.time.getTime(),
  };
}

export function computeNextLockStartMs(
  now: Date,
  todaySchedule: DailyPrayerSchedule,
  settings: AppSettings,
  excludePrayerKey?: string,
  precomputedTomorrowSchedule?: DailyPrayerSchedule
): number {
  const nowMs = now.getTime();
  const leadMs = Math.max(1, settings.lock.leadMinutes) * 60 * 1000;
  const todayKey = getLocalDateKey(todaySchedule.date);
  const obligatoryToday = todaySchedule.prayers.filter((p) => p.isObligatory);

  const findNextInSchedule = (
    schedule: DailyPrayerSchedule,
    scheduleDateKey: string,
    requireEnabled: boolean
  ): number | null => {
    for (const p of schedule.prayers) {
      if (!p.isObligatory) continue;
      const prayerId = p.id as ObligatoryPrayerId;
      if (excludePrayerKey && `${scheduleDateKey}:${prayerId}` === excludePrayerKey) {
        continue;
      }
      if (requireEnabled && !(settings.lock.enabled && settings.lock.enabledPrayers[prayerId])) {
        continue;
      }
      if (p.time.getTime() > nowMs) {
        const lockStart = p.lockTime ? p.lockTime.getTime() : p.time.getTime() - leadMs;
        return lockStart;
      }
    }
    return null;
  };

  const todayEnabled = findNextInSchedule(todaySchedule, todayKey, true);
  if (todayEnabled !== null) return todayEnabled;

  let tomorrowSchedule = precomputedTomorrowSchedule;
  let tomorrowKey: string;
  if (tomorrowSchedule) {
    tomorrowKey = getLocalDateKey(tomorrowSchedule.date);
  } else {
    const tomorrow = new Date(todaySchedule.date);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrowSchedule = computeDailySchedule(tomorrow, settings);
    tomorrowKey = getLocalDateKey(tomorrow);
  }

  const tomorrowEnabled = findNextInSchedule(tomorrowSchedule, tomorrowKey, true);
  if (tomorrowEnabled !== null) return tomorrowEnabled;

  const todayFallback = findNextInSchedule(todaySchedule, todayKey, false);
  if (todayFallback !== null) return todayFallback;

  const tomorrowFallback = findNextInSchedule(tomorrowSchedule, tomorrowKey, false);
  if (tomorrowFallback !== null) return tomorrowFallback;

  const fallbackPrayer = obligatoryToday[0] ?? tomorrowSchedule.prayers[0];
  return fallbackPrayer.lockTime
    ? fallbackPrayer.lockTime.getTime()
    : fallbackPrayer.time.getTime() - leadMs;
}

export function shouldScheduleCheckInReminder(
  nowMs: number,
  nextLockStartMs: number,
  intervalMs: number
): boolean {
  return nextLockStartMs - nowMs >= intervalMs;
}

export function formatPrayerClock(date: Date, timeFormat: '12h' | '24h', timezone?: string): string {
  const cacheKey = `${timeFormat}|${timezone || ''}`;
  let fmt = clockFormatterCache.get(cacheKey);
  if (!fmt) {
    try {
      fmt = new Intl.DateTimeFormat('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: timeFormat === '12h',
        timeZone: timezone || undefined,
      });
    } catch {
      fmt = new Intl.DateTimeFormat('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: timeFormat === '12h',
      });
    }
    clockFormatterCache.set(cacheKey, fmt);
  }
  return fmt.format(date);
}

export function formatCountdownHMS(ms: number): string {
  const clamped = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(clamped / 3600);
  const m = Math.floor((clamped % 3600) / 60);
  const s = clamped % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

export function formatMinutesSeconds(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function getLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCompassCardinal(deg: number): string {
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  return dirs[Math.round(deg / 22.5) % 16];
}
