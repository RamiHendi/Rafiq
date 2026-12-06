import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Check, Sparkles } from 'lucide-react';
import {
  getHijriParts,
  RAMADAN_MOODS,
  resolveCommunityRamadanMood,
} from '../data/hijriCalendarData';
import { AppSettings, DailyPrayerSchedule, RamadanMoodId } from '../types/prayer';
import { formatCountdownHMS, getLocalDateKey } from '../utils/prayerEngine';
import { useI18n } from '../i18n/LanguageContext';

interface RamadanCompanionProps {
  now: Date;
  schedule: DailyPrayerSchedule;
  settings: AppSettings;
  isRamadanActive: boolean;
  onUpdateSettings: (updater: (prev: AppSettings) => AppSettings) => void;
}

interface RamadanDailyLog {
  dateKey: string;
  taraweehDone: boolean;
  quranWindows: Record<string, boolean>;
}

const RAMADAN_LOG_KEY = 'rafiq_ramadan_daily_log_v1';

function loadRamadanDailyLog(dateKey: string): RamadanDailyLog {
  try {
    const raw = localStorage.getItem(RAMADAN_LOG_KEY);
    if (!raw) return { dateKey, taraweehDone: false, quranWindows: {} };
    const parsed = JSON.parse(raw) as RamadanDailyLog;
    if (parsed.dateKey !== dateKey) {
      return { dateKey, taraweehDone: false, quranWindows: {} };
    }
    return parsed;
  } catch {
    return { dateKey, taraweehDone: false, quranWindows: {} };
  }
}

export function RamadanCompanion({
  now,
  schedule,
  settings,
  isRamadanActive,
  onUpdateSettings,
}: RamadanCompanionProps) {
  const { t, format, formatDigits, localizeCountry, formatClock } = useI18n();
  const dateKey = getLocalDateKey(now);
  const [dailyLog, setDailyLog] = useState<RamadanDailyLog>(() =>
    loadRamadanDailyLog(dateKey)
  );

  useEffect(() => {
    setDailyLog((prev) =>
      prev.dateKey === dateKey ? prev : loadRamadanDailyLog(dateKey)
    );
  }, [dateKey]);

  useEffect(() => {
    try {
      localStorage.setItem(RAMADAN_LOG_KEY, JSON.stringify(dailyLog));
    } catch {

    }
  }, [dailyLog]);

  const hijriToday = useMemo(() => getHijriParts(now), [now]);

  const activeMood = useMemo(() => {
    if (settings.ramadan.mood === 'auto') {
      return resolveCommunityRamadanMood(settings.location.country);
    }
    return (
      RAMADAN_MOODS[settings.ramadan.mood] ??
      resolveCommunityRamadanMood(settings.location.country)
    );
  }, [settings.ramadan.mood, settings.location.country]);

  const moodMeta =
    t.ramadanMoods[activeMood.id] ?? t.ramadanMoods['global-classic'];
  const autoMoodId = resolveCommunityRamadanMood(settings.location.country).id;
  const autoMoodName =
    t.ramadanMoods[autoMoodId]?.name ?? activeMood.nameEn;

  const fajr = schedule.prayers.find((p) => p.id === 'fajr')!.time;
  const sunrise = schedule.prayers.find((p) => p.id === 'sunrise')!.time;
  const dhuhr = schedule.prayers.find((p) => p.id === 'dhuhr')!.time;
  const asr = schedule.prayers.find((p) => p.id === 'asr')!.time;
  const maghrib = schedule.prayers.find((p) => p.id === 'maghrib')!.time;
  const isha = schedule.prayers.find((p) => p.id === 'isha')!.time;

  const imsakTime = new Date(fajr.getTime() - 10 * 60 * 1000);
  const taraweehStart = new Date(
    isha.getTime() + settings.ramadan.taraweehDelayMinutes * 60 * 1000
  );

  const nowMs = now.getTime();
  const msUntilTaraweeh = Math.max(0, taraweehStart.getTime() - nowMs);
  const msUntilIftar = Math.max(0, maghrib.getTime() - nowMs);

  const quranWindows = useMemo(() => {
    const preMaghrib = new Date(maghrib.getTime() - 30 * 60 * 1000);
    return [
      {
        id: 'after-fajr',
        title: t.ramadan.quranWindow2Label,
        pages: 4,
        timeLabel: `${formatClock(fajr, settings.timeFormat, settings.location.timezone)} – ${formatClock(sunrise, settings.timeFormat, settings.location.timezone)}`,
        advice: t.ramadan.quranWindow2Note,
        isCurrent: nowMs >= fajr.getTime() && nowMs <= sunrise.getTime(),
      },
      {
        id: 'dhuhr-asr',
        title: t.ramadan.quranWindow3Label,
        pages: 8,
        timeLabel: `${formatClock(dhuhr, settings.timeFormat, settings.location.timezone)} – ${formatClock(asr, settings.timeFormat, settings.location.timezone)}`,
        advice: t.ramadan.quranWindow3Note,
        isCurrent: nowMs >= dhuhr.getTime() && nowMs < preMaghrib.getTime(),
      },
      {
        id: 'before-iftar',
        title: t.ramadan.quranWindow4Label,
        pages: 4,
        timeLabel: `${formatClock(preMaghrib, settings.timeFormat, settings.location.timezone)} – ${formatClock(maghrib, settings.timeFormat, settings.location.timezone)}`,
        advice: t.ramadan.quranWindow4Note,
        isCurrent: nowMs >= preMaghrib.getTime() && nowMs <= maghrib.getTime(),
      },
      {
        id: 'after-taraweeh',
        title: t.ramadan.quranWindow6Label,
        pages: 4,
        timeLabel: formatClock(taraweehStart, settings.timeFormat, settings.location.timezone),
        advice: t.ramadan.quranWindow6Note,
        isCurrent: nowMs > maghrib.getTime() || nowMs < fajr.getTime(),
      },
    ];
  }, [
    asr,
    dhuhr,
    fajr,
    formatClock,
    maghrib,
    nowMs,
    settings.location.timezone,
    settings.timeFormat,
    sunrise,
    t.ramadan,
    taraweehStart,
  ]);

  const pagesReadToday = quranWindows.reduce(
    (sum, w) => sum + (dailyLog.quranWindows[w.id] ? w.pages : 0),
    0
  );

  if (!isRamadanActive) {
    return null;
  }

  return (
    <section
      className={`rounded-xl border ${activeMood.borderAccentClass} ${activeMood.bannerBgClass} text-white overflow-hidden`}
    >
      <div className="p-6 sm:p-7 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
              <span>
                {format(t.ramadan.dayOfRamadan, {
                  day: hijriToday.day,
                  year: hijriToday.year,
                })}
              </span>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span className={activeMood.accentTextClass}>{moodMeta.name}</span>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span>{localizeCountry(settings.location.country)}</span>
            </div>

            <h2 className={`text-2xl sm:text-3xl font-bold ${activeMood.accentTextClass}`}>
              {moodMeta.greeting}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
              {moodMeta.tradition}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <label htmlFor="ramadan-mood-select" className="sr-only">
              {t.ramadan.moodLabel}
            </label>
            <select
              id="ramadan-mood-select"
              value={settings.ramadan.mood}
              onChange={(e) =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  ramadan: {
                    ...prev.ramadan,
                    mood: e.target.value as 'auto' | RamadanMoodId,
                  },
                }))
              }
              className="h-9 px-3 rounded-lg bg-white/10 border border-white/15 text-xs text-white focus:outline-none focus:ring-2 focus:ring-[#C8A24E]"
            >
              <option value="auto" className="bg-[#0B0F14] text-white">
                {t.locationMethod.ramadanMoodAuto} ({autoMoodName})
              </option>
              {Object.values(RAMADAN_MOODS).map((m) => (
                <option key={m.id} value={m.id} className="bg-[#0B0F14] text-white">
                  {t.ramadanMoods[m.id]?.name ?? m.nameEn}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-5 border-t border-white/10">
          <div className="space-y-1">
            <p className="text-xs text-slate-400">{t.ramadan.imsakSuhoor}</p>
            <p className="font-mono text-xl font-semibold tabular-nums text-white text-start">
              <span dir="ltr" className="inline-block">
                {formatClock(imsakTime, settings.timeFormat, settings.location.timezone)}
              </span>
            </p>
            <p className="text-[11px] text-slate-400">
              {t.prayers.fajr}{' '}
              <span dir="ltr" className="font-mono tabular-nums">
                {formatClock(fajr, settings.timeFormat, settings.location.timezone)}
              </span>
            </p>
          </div>

          <div className="space-y-1">
            <p className="text-xs text-slate-400">{t.ramadan.iftarMaghrib}</p>
            <p
              className={`font-mono text-xl font-semibold tabular-nums text-start ${activeMood.accentTextClass}`}
            >
              <span dir="ltr" className="inline-block">
                {formatClock(maghrib, settings.timeFormat, settings.location.timezone)}
              </span>
            </p>
            <p className="text-[11px] text-slate-400 font-mono tabular-nums text-start">
              <span dir="ltr" className="inline-block">
                {msUntilIftar > 0
                  ? formatDigits(formatCountdownHMS(msUntilIftar))
                  : t.ramadan.iftarMaghrib}
              </span>
            </p>
          </div>

          <div className="space-y-1">
            <p className="text-xs text-slate-400">{t.ramadan.taraweeh}</p>
            <p className="font-mono text-xl font-semibold tabular-nums text-white text-start">
              <span dir="ltr" className="inline-block">
                {formatClock(taraweehStart, settings.timeFormat, settings.location.timezone)}
              </span>
            </p>
            <p className="text-[11px] text-slate-300 font-mono tabular-nums">
              {msUntilTaraweeh > 0 ? (
                <span dir="ltr">{formatDigits(formatCountdownHMS(msUntilTaraweeh))}</span>
              ) : (
                format(t.ramadan.autoDelayNote, {
                  mins: settings.ramadan.taraweehDelayMinutes,
                })
              )}
            </p>
          </div>

          <div className="space-y-1">
            <p className="text-xs text-slate-400">{t.ramadan.bestQuranTimes}</p>
            <p className="font-mono text-xl font-semibold tabular-nums text-white text-start">
              <span dir="ltr" className="inline-block">
                {formatDigits(`${pagesReadToday} / 20`)}
              </span>
            </p>
            <p className="text-[11px] text-slate-400">{t.ramadan.activeTag}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 border-t border-white/10 bg-black/25 divide-y lg:divide-y-0 lg:divide-x rtl:lg:divide-x-reverse divide-white/10">
        <div className="lg:col-span-4 p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
              <Sparkles className={`w-4 h-4 ${activeMood.accentTextClass}`} />
              <span>{t.ramadan.taraweehReminderTitle}</span>
            </div>
            <h3 className={`text-xl font-bold ${activeMood.accentTextClass}`}>
              {t.ramadan.taraweeh}
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              {moodMeta.taraweehStyle} ·{' '}
              <span dir="ltr" className="font-mono tabular-nums text-white">
                {formatClock(taraweehStart, settings.timeFormat, settings.location.timezone)}
              </span>
            </p>
            <p className="text-xs text-slate-200 pt-1 leading-relaxed">
              {t.ramadan.quranHadith}
            </p>
            <p className="text-[11px] text-slate-400">{t.ramadan.quranHadithSource}</p>
          </div>

          <button
            type="button"
            onClick={() =>
              setDailyLog((prev) => ({ ...prev, taraweehDone: !prev.taraweehDone }))
            }
            className={`h-10 px-4 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
              dailyLog.taraweehDone
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                : 'bg-[#C8A24E] hover:bg-[#D4B05E] text-[#070B0E]'
            }`}
          >
            <Check className="w-4 h-4" />
            <span>
              {dailyLog.taraweehDone
                ? t.ramadan.taraweehPrayedTonight
                : t.ramadan.markTaraweehPrayed}
            </span>
          </button>
        </div>

        <div className="lg:col-span-8 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BookOpen className={`w-4 h-4 ${activeMood.accentTextClass}`} />
              <h3 className="text-sm font-semibold text-white">
                {t.ramadan.bestQuranTimes}
              </h3>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {quranWindows.map((w) => {
              const checked = Boolean(dailyLog.quranWindows[w.id]);
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() =>
                    setDailyLog((prev) => ({
                      ...prev,
                      quranWindows: {
                        ...prev.quranWindows,
                        [w.id]: !prev.quranWindows[w.id],
                      },
                    }))
                  }
                  className={`p-3.5 rounded-lg border text-start transition-colors ${
                    checked
                      ? 'border-emerald-400/40 bg-emerald-500/10'
                      : w.isCurrent
                        ? 'border-[#C8A24E]/60 bg-white/[0.07]'
                        : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.06]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-white leading-snug">
                        {w.title}
                      </p>
                      <p className="text-[11px] text-slate-300 font-mono tabular-nums mt-0.5 text-start">
                        <span dir="ltr" className="inline-block">
                          {w.timeLabel}
                        </span>
                      </p>
                    </div>
                    <span
                      className={`font-mono text-xs tabular-nums font-semibold shrink-0 ${
                        checked
                          ? 'text-emerald-300'
                          : w.isCurrent
                            ? activeMood.accentTextClass
                            : 'text-slate-400'
                      }`}
                    >
                      {checked ? t.azkar.completedLabel : formatDigits(w.pages)}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1.5 leading-relaxed">
                    {w.advice}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
