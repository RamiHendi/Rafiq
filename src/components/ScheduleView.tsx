import { useState } from 'react';
import {
  AlertCircle,
  Check,
  Clock,
  Compass,
  Volume2,
} from 'lucide-react';
import {
  AppSettings,
  DailyPrayerSchedule,
  NextPrayerInfo,
  ObligatoryPrayerId,
  PrayerLogRecord,
} from '../types/prayer';
import {
  CALCULATION_METHODS,
  formatCountdownHMS,
  formatPrayerClock,
  getCompassCardinal,
} from '../utils/prayerEngine';
import { resolveActiveAzkarPeriod } from '../data/spiritualContent';
import { DailyDhikrCard } from './DailyDhikrCard';
import { RamadanCompanion } from './RamadanCompanion';

interface ScheduleViewProps {
  now: Date;
  schedule: DailyPrayerSchedule;
  nextPrayer: NextPrayerInfo;
  settings: AppSettings;
  isRamadanActive: boolean;
  todayLog: PrayerLogRecord;
  audioUnlocked: boolean;
  onUnlockAudio: () => void;
  onUpdateSettings: (updater: (prev: AppSettings) => AppSettings) => void;
  onTogglePrayerCompleted: (id: ObligatoryPrayerId) => void;
  onNavigate: (section: 'calendar' | 'azkar' | 'lock' | 'azan' | 'location') => void;
}

const COURTYARD_IMAGE = '/src/assets/images/mosque_courtyard_dawn_1795831209980.jpg';

export function ScheduleView({
  now,
  schedule,
  nextPrayer,
  settings,
  isRamadanActive,
  todayLog,
  audioUnlocked,
  onUnlockAudio,
  onUpdateSettings,
  onTogglePrayerCompleted,
  onNavigate,
}: ScheduleViewProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const methodMeta = CALCULATION_METHODS.find((m) => m.id === settings.method);
  const completedCount = (['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as ObligatoryPrayerId[]).filter(
    (id) => Boolean(todayLog.completed[id])
  ).length;

  const activeAzkar = resolveActiveAzkarPeriod(now, {
    fajr: schedule.prayers.find((p) => p.id === 'fajr')!.time,
    dhuhr: schedule.prayers.find((p) => p.id === 'dhuhr')!.time,
    asr: schedule.prayers.find((p) => p.id === 'asr')!.time,
    maghrib: schedule.prayers.find((p) => p.id === 'maghrib')!.time,
    isha: schedule.prayers.find((p) => p.id === 'isha')!.time,
  });

  return (
    <div className="space-y-8">

      {!audioUnlocked && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 py-4 rounded-xl bg-white dark:bg-[#11171F] border border-slate-200 dark:border-slate-800">
          <div className="flex items-start sm:items-center gap-3">
            <Volume2 className="w-5 h-5 text-[#0F4C4C] dark:text-[#C8A24E] shrink-0 mt-0.5 sm:mt-0" />
            <div className="text-sm">
              <p className="font-medium text-slate-900 dark:text-slate-100">
                Enable automatic Azan playback
              </p>
              <p className="text-slate-500 dark:text-slate-400">
                Browsers require one click to allow automatic sound when the 15-minute prayer lock reaches Azan.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onUnlockAudio}
            className="h-10 px-4 rounded-lg bg-[#0F4C4C] hover:bg-[#0C3D3D] dark:bg-[#C8A24E] dark:hover:bg-[#B8923E] text-white dark:text-[#0B0F14] text-sm font-medium transition-colors whitespace-nowrap shrink-0"
          >
            Enable Audio
          </button>
        </div>
      )}

      <section className="relative overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-[#0D141C] text-white">
        {!heroImgFailed && (
          <img
            src={COURTYARD_IMAGE}
            alt="Serene marble mosque courtyard at dawn"
            referrerPolicy="no-referrer"
            onError={() => setHeroImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-55"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#091017]/95 via-[#091017]/80 to-[#091017]/60"
        />

        <div className="relative z-10 p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">

          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-slate-300">
              <span className="font-medium text-white">
                {settings.location.city}, {settings.location.country}
              </span>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span>{schedule.gregorianEn}</span>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span className="text-[#E2C275]">{schedule.hijriEn}</span>
            </div>

            <div className="space-y-1">
              <p className="text-sm text-slate-300">
                {nextPrayer.isTomorrow ? 'Upcoming Tomorrow' : 'Next Obligatory Prayer'}
              </p>
              <div className="flex flex-wrap items-baseline gap-4">
                <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
                  {nextPrayer.prayer.nameEn}
                </h2>
                <span className="font-arabic text-3xl sm:text-4xl text-[#E2C275]">
                  {nextPrayer.prayer.nameAr}
                </span>
                <span className="font-mono text-2xl sm:text-3xl font-medium tabular-nums text-slate-200">
                  {formatPrayerClock(nextPrayer.prayer.time, settings.timeFormat, settings.location.timezone)}
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-2 gap-6 pt-4 lg:pt-0 border-t lg:border-t-0 lg:border-l border-white/15 lg:pl-8">
            <div className="space-y-1">
              <p className="text-xs font-medium text-slate-300">Time Until Azan</p>
              <p className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-white">
                {formatCountdownHMS(nextPrayer.msUntilPrayer)}
              </p>
              <p className="text-xs text-slate-400">
                Azan plays at{' '}
                <span className="font-mono tabular-nums text-slate-200">
                  {formatPrayerClock(nextPrayer.prayer.time, settings.timeFormat, settings.location.timezone)}
                </span>
              </p>
            </div>

            <div className="space-y-1">
              <p className="text-xs font-medium text-slate-300">
                {settings.lock.leadMinutes}-Min Lock Starts
              </p>
              <p className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-[#E2C275]">
                {formatCountdownHMS(nextPrayer.msUntilLock)}
              </p>
              <p className="text-xs text-slate-400">
                Fullscreen at{' '}
                <span className="font-mono tabular-nums text-slate-200">
                  {formatPrayerClock(nextPrayer.lockStartsAt, settings.timeFormat, settings.location.timezone)}
                </span>
              </p>
            </div>
          </div>
        </div>
      </section>

      <RamadanCompanion
        now={now}
        schedule={schedule}
        settings={settings}
        isRamadanActive={isRamadanActive}
        onUpdateSettings={onUpdateSettings}
      />

      <section className="grid grid-cols-2 lg:grid-cols-4 bg-white dark:bg-[#11171F] border border-slate-200 dark:border-slate-800 rounded-xl divide-y lg:divide-y-0 divide-x-0 sm:divide-x divide-slate-200 dark:divide-slate-800">
        <div className="p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Today&apos;s Prayers Logged
          </p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-50">
            {completedCount} / 5
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Confirmed after prayer check-in
          </p>
        </div>

        <div className="p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Qibla Direction
          </p>
          <div className="flex items-baseline gap-2">
            <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-50">
              {schedule.qiblaDegrees.toFixed(1)}°
            </p>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {getCompassCardinal(schedule.qiblaDegrees)}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('location')}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#0F4C4C] dark:text-[#C8A24E] hover:underline"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Open Qibla compass</span>
          </button>
        </div>

        <div className="p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Last Third of Night
          </p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-50">
            {formatPrayerClock(schedule.lastThirdOfNight, settings.timeFormat, settings.location.timezone)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Tahajjud · Midnight{' '}
            <span className="font-mono tabular-nums">
              {formatPrayerClock(schedule.middleOfNight, settings.timeFormat, settings.location.timezone)}
            </span>
          </p>
        </div>

        <div className="p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Calculation Authority
          </p>
          <p className="text-base font-semibold text-slate-900 dark:text-slate-50 truncate">
            {methodMeta?.id === 'UmmAlQura'
              ? 'Umm al-Qura'
              : methodMeta?.id === 'MuslimWorldLeague'
              ? 'Muslim World League'
              : methodMeta?.id === 'NorthAmerica'
              ? 'ISNA'
              : methodMeta?.id ?? settings.method}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
            {settings.madhab} Asr · {settings.lock.leadMinutes}m lock lead
          </p>
        </div>
      </section>

      <section className="bg-white dark:bg-[#11171F] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              Daily Prayer Timetable
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {schedule.hijriAr} · Fullscreen lock activates {settings.lock.leadMinutes} minutes prior to each obligatory prayer
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('lock')}
            className="text-xs font-medium text-[#0F4C4C] dark:text-[#C8A24E] hover:underline whitespace-nowrap"
          >
            Configure lock rules
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-900/40">
                <th className="py-3 px-6">Prayer</th>
                <th className="py-3 px-4">Arabic</th>
                <th className="py-3 px-4 text-right">Screen Lock</th>
                <th className="py-3 px-4 text-right">Azan Time</th>
                <th className="py-3 px-4 hidden md:table-cell">Sunnah</th>
                <th className="py-3 px-6 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-sm">
              {schedule.prayers.map((entry) => {
                const isNext = !nextPrayer.isTomorrow && nextPrayer.prayer.id === entry.id;
                const isUpcoming = entry.time.getTime() > now.getTime();
                const isObligatory = entry.isObligatory;
                const prayerId = entry.id as ObligatoryPrayerId;
                const isCompleted = isObligatory && Boolean(todayLog.completed[prayerId]);
                const isMissed = isObligatory && !isCompleted && Boolean(todayLog.missed?.[prayerId]);
                const isLockEnabledForPrayer =
                  isObligatory && settings.lock.enabled && settings.lock.enabledPrayers[prayerId];

                return (
                  <tr
                    key={entry.id}
                    className={`transition-colors ${
                      isNext
                        ? 'bg-[#0F4C4C]/[0.04] dark:bg-[#C8A24E]/[0.07]'
                        : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/30'
                    }`}
                  >
                    <td className="py-3.5 px-6 whitespace-nowrap">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`font-semibold ${
                            isNext
                              ? 'text-[#0F4C4C] dark:text-[#E2C275]'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {entry.nameEn}
                        </span>
                        {isNext && (
                          <span className="text-xs font-medium text-[#0F4C4C] dark:text-[#C8A24E]">
                            · Next
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="font-arabic text-lg text-slate-700 dark:text-slate-300">
                        {entry.nameAr}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap font-mono tabular-nums text-slate-600 dark:text-slate-400">
                      {entry.lockTime ? (
                        <span
                          className={
                            isLockEnabledForPrayer
                              ? 'text-slate-700 dark:text-slate-300'
                              : 'text-slate-400 dark:text-slate-600 line-through'
                          }
                        >
                          {formatPrayerClock(entry.lockTime, settings.timeFormat, settings.location.timezone)}
                        </span>
                      ) : (
                        <span className="text-slate-400 dark:text-slate-600">—</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                      {formatPrayerClock(entry.time, settings.timeFormat, settings.location.timezone)}
                    </td>

                    <td className="py-3.5 px-4 hidden md:table-cell text-xs text-slate-500 dark:text-slate-400">
                      {entry.sunnahNote}
                    </td>

                    <td className="py-3.5 px-6 text-right whitespace-nowrap">
                      {isObligatory ? (
                        isUpcoming && !isCompleted ? (
                          <button
                            type="button"
                            disabled
                            aria-disabled="true"
                            title="This prayer time has not arrived yet"
                            className="h-8 px-3 inline-flex items-center gap-1.5 rounded-md text-xs font-medium border border-slate-200/80 dark:border-slate-800 text-slate-400 dark:text-slate-500 bg-slate-50/70 dark:bg-slate-900/30 cursor-not-allowed opacity-80"
                          >
                            <Clock className="w-3.5 h-3.5" />
                            <span>Upcoming</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onTogglePrayerCompleted(prayerId)}
                            title={
                              isCompleted
                                ? 'Click to unmark prayer'
                                : isMissed
                                  ? 'Click to mark Missed prayer as Prayed'
                                  : 'Click to mark as Prayed'
                            }
                            className={`h-8 px-3 inline-flex items-center gap-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                              isCompleted
                                ? 'bg-emerald-600/10 text-emerald-700 dark:text-emerald-400 border border-emerald-600/20 hover:bg-emerald-600/15'
                                : isMissed
                                  ? 'bg-rose-600/10 text-rose-700 dark:text-rose-400 border border-rose-600/25 hover:bg-rose-600/20'
                                  : 'border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                          >
                            {isMissed ? (
                              <AlertCircle className="w-3.5 h-3.5" />
                            ) : (
                              <Check className="w-3.5 h-3.5" />
                            )}
                            <span>{isCompleted ? 'Prayed' : isMissed ? 'Missed' : 'Mark Prayed'}</span>
                          </button>
                        )
                      ) : (
                        <span className="text-xs text-slate-400 dark:text-slate-500">
                          Reference
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <DailyDhikrCard now={now} onOpenTreasury={() => onNavigate('azkar')} />

      <section className="bg-white dark:bg-[#11171F] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-baseline gap-2.5">
              <h3 className="font-arabic text-2xl font-bold text-slate-900 dark:text-[#E2C275]">
                {activeAzkar.titleAr}
              </h3>
              <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                {activeAzkar.titleEn}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {activeAzkar.windowNote}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('azkar')}
            className="text-xs font-medium text-[#0F4C4C] dark:text-[#C8A24E] hover:underline whitespace-nowrap"
          >
            Open full Azkar &amp; counter ({activeAzkar.items.length})
          </button>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
          {activeAzkar.items.slice(0, 3).map((zikr) => (
            <div key={zikr.id} className="px-6 py-4 space-y-2">
              <p
                className="font-arabic text-xl sm:text-2xl leading-[1.95] text-slate-900 dark:text-slate-100 text-right"
                dir="rtl"
              >
                {zikr.arabic}
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>{zikr.english}</span>
                <span className="font-mono tabular-nums shrink-0">
                  {zikr.repeat}× · {zikr.virtue}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
