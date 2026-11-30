import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Check, Sparkles } from 'lucide-react';
import {
  getHijriParts,
  RAMADAN_MOODS,
  resolveCommunityRamadanMood,
} from '../data/hijriCalendarData';
import { AppSettings, DailyPrayerSchedule, RamadanMoodId } from '../types/prayer';
import {
  formatCountdownHMS,
  formatPrayerClock,
  getLocalDateKey,
} from '../utils/prayerEngine';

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
    return RAMADAN_MOODS[settings.ramadan.mood] ?? resolveCommunityRamadanMood(settings.location.country);
  }, [settings.ramadan.mood, settings.location.country]);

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
  const isTaraweehNow = nowMs >= taraweehStart.getTime();
  const msUntilTaraweeh = Math.max(0, taraweehStart.getTime() - nowMs);
  const msUntilIftar = Math.max(0, maghrib.getTime() - nowMs);

  const quranWindows = useMemo(() => {
    const preMaghrib = new Date(maghrib.getTime() - 30 * 60 * 1000);
    return [
      {
        id: 'after-fajr',
        titleAr: 'بعد صلاة الفجر حتى الشروق',
        titleEn: 'After Fajr to Sunrise',
        pages: 4,
        timeLabel: `${formatPrayerClock(fajr, settings.timeFormat, settings.location.timezone)} – ${formatPrayerClock(sunrise, settings.timeFormat, settings.location.timezone)}`,
        advice: '«إِنَّ قُرْآنَ الْفَجْرِ كَانَ مَشْهُودًا» — Highest morning focus & serenity',
        isCurrent: nowMs >= fajr.getTime() && nowMs <= sunrise.getTime(),
      },
      {
        id: 'dhuhr-asr',
        titleAr: 'بعد صلاة الظهر والعصر',
        titleEn: 'Midday · After Dhuhr & Asr',
        pages: 8,
        timeLabel: `${formatPrayerClock(dhuhr, settings.timeFormat, settings.location.timezone)} – ${formatPrayerClock(asr, settings.timeFormat, settings.location.timezone)}`,
        advice: '4 pages after Dhuhr + 4 pages after Asr keeps your daily Juz effortless',
        isCurrent: nowMs >= dhuhr.getTime() && nowMs < preMaghrib.getTime(),
      },
      {
        id: 'before-iftar',
        titleAr: 'قبل المغرب والإفطار',
        titleEn: '30 Min Before Iftar (Maghrib)',
        pages: 4,
        timeLabel: `${formatPrayerClock(preMaghrib, settings.timeFormat, settings.location.timezone)} – ${formatPrayerClock(maghrib, settings.timeFormat, settings.location.timezone)}`,
        advice: 'Prime window for quiet Quran recitation & answered fasting Du‘a',
        isCurrent: nowMs >= preMaghrib.getTime() && nowMs <= maghrib.getTime(),
      },
      {
        id: 'after-taraweeh',
        titleAr: 'بعد صلاة التراويح أو الثلث الأخير',
        titleEn: 'After Taraweeh / Night Qiyam',
        pages: 4,
        timeLabel: `From ${formatPrayerClock(taraweehStart, settings.timeFormat, settings.location.timezone)}`,
        advice: 'Deep night contemplation & completing today’s Juz before sleep',
        isCurrent: nowMs > maghrib.getTime() || nowMs < fajr.getTime(),
      },
    ];
  }, [
    asr,
    dhuhr,
    fajr,
    maghrib,
    nowMs,
    settings.location.timezone,
    settings.timeFormat,
    sunrise,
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
                Ramadan Day {hijriToday.day} · {hijriToday.year} AH
              </span>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span className={activeMood.accentTextClass}>
                {activeMood.nameAr} ({activeMood.nameEn})
              </span>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span>{settings.location.country}</span>
            </div>

            <h2 className={`font-arabic text-3xl sm:text-4xl font-bold ${activeMood.accentTextClass}`}>
              شهر رمضان المعظم · {activeMood.greetingAr}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
              {activeMood.traditionNote}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <label htmlFor="ramadan-mood-select" className="sr-only">
              Ramadan community mood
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
                Auto Community Mood ({resolveCommunityRamadanMood(settings.location.country).nameEn})
              </option>
              {Object.values(RAMADAN_MOODS).map((m) => (
                <option key={m.id} value={m.id} className="bg-[#0B0F14] text-white">
                  {m.nameEn} ({m.nameAr})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-5 border-t border-white/10">
          <div className="space-y-1">
            <p className="text-xs text-slate-400">الإمساك والسحور · Imsak</p>
            <p className="font-mono text-xl font-semibold tabular-nums text-white">
              {formatPrayerClock(imsakTime, settings.timeFormat, settings.location.timezone)}
            </p>
            <p className="text-[11px] text-slate-400">
              10 min before Fajr ({formatPrayerClock(fajr, settings.timeFormat, settings.location.timezone)})
            </p>
          </div>

          <div className="space-y-1">
            <p className="text-xs text-slate-400">موعد الإفطار · Iftar (Maghrib)</p>
            <p className={`font-mono text-xl font-semibold tabular-nums ${activeMood.accentTextClass}`}>
              {formatPrayerClock(maghrib, settings.timeFormat, settings.location.timezone)}
            </p>
            <p className="text-[11px] text-slate-400 font-mono tabular-nums">
              {msUntilIftar > 0 ? `In ${formatCountdownHMS(msUntilIftar)}` : 'Maghrib has entered'}
            </p>
          </div>

          <div className="space-y-1">
            <p className="text-xs text-slate-400">صلاة التراويح · Taraweeh</p>
            <p className="font-mono text-xl font-semibold tabular-nums text-white">
              {formatPrayerClock(taraweehStart, settings.timeFormat, settings.location.timezone)}
            </p>
            <p className="text-[11px] text-slate-300 font-mono tabular-nums">
              {isTaraweehNow
                ? 'Active window until Fajr'
                : `Reminder in ${formatCountdownHMS(msUntilTaraweeh)}`}
            </p>
          </div>

          <div className="space-y-1">
            <p className="text-xs text-slate-400">ورد القرآن اليومي · Daily Juz</p>
            <p className="font-mono text-xl font-semibold tabular-nums text-white">
              {pagesReadToday} / 20 pages
            </p>
            <p className="text-[11px] text-slate-400">
              1 Juz/day completes 1 Khatmah in Ramadan
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 border-t border-white/10 bg-black/25 divide-y lg:divide-y-0 lg:divide-x divide-white/10">

        <div className="lg:col-span-4 p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
              <Sparkles className={`w-4 h-4 ${activeMood.accentTextClass}`} />
              <span>Nightly Taraweeh Reminder</span>
            </div>
            <h3 className={`font-arabic text-2xl font-bold ${activeMood.accentTextClass}`}>
              صلاة التراويح والقيام
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              {activeMood.taraweehStyle}. Recommended start{' '}
              <span className="font-mono tabular-nums text-white">
                {formatPrayerClock(taraweehStart, settings.timeFormat, settings.location.timezone)}
              </span>{' '}
              ({settings.ramadan.taraweehDelayMinutes} min after Isha).
            </p>
            <p className="font-arabic text-base text-slate-200 pt-1" dir="rtl">
              «مَنْ قَامَ رَمَضَانَ إِيمَانًا وَاحْتِسَابًا غُفِرَ لَهُ مَا تَقَدَّمَ مِنْ ذَنْبِهِ»
            </p>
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
                ? 'Taraweeh Prayed Tonight (الحمد لله)'
                : 'Mark Tonight’s Taraweeh Completed'}
            </span>
          </button>
        </div>

        <div className="lg:col-span-8 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BookOpen className={`w-4 h-4 ${activeMood.accentTextClass}`} />
              <h3 className="text-sm font-semibold text-white">
                أفضل أوقات قراءة القرآن · Best Advised Quran Reading Times
              </h3>
            </div>
            <span className="text-xs text-slate-400">
              Tap each session as you complete your daily Wird
            </span>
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
                  className={`p-3.5 rounded-lg border text-left transition-colors ${
                    checked
                      ? 'border-emerald-400/40 bg-emerald-500/10'
                      : w.isCurrent
                      ? 'border-[#C8A24E]/60 bg-white/[0.07]'
                      : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.06]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-arabic text-lg font-bold text-white leading-snug">
                        {w.titleAr}
                      </p>
                      <p className="text-[11px] text-slate-300">
                        {w.titleEn} · <span className="font-mono tabular-nums">{w.timeLabel}</span>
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
                      {checked ? 'Done' : `${w.pages}p`}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1.5 leading-relaxed">
                    {w.isCurrent && !checked ? 'Advised now · ' : ''}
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
