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
import { formatCountdownHMS } from '../utils/prayerEngine';
import { resolveActiveAzkarPeriod } from '../data/spiritualContent';
import { DailyDhikrCard } from './DailyDhikrCard';
import { RamadanCompanion } from './RamadanCompanion';
import { useI18n } from '../i18n/LanguageContext';
import { getLocalizedAzkarForPeriod } from '../i18n/spiritualLocales';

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

function getLocalizedCompassCardinal(
  deg: number,
  c: { N: string; E: string; S: string; W: string }
): string {
  const dirs = [
    c.N,
    `${c.N}${c.E}`,
    c.E,
    `${c.S}${c.E}`,
    c.S,
    `${c.S}${c.W}`,
    c.W,
    `${c.N}${c.W}`,
  ];
  return dirs[Math.round(deg / 45) % 8];
}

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
  const {
    lang,
    isRtl,
    isBilingualDefault,
    t,
    format,
    formatDigits,
    getPrayerName,
    localizeCountry,
    localizeCity,
    formatHijriDate,
    formatGregorianDate,
    formatClock,
  } = useI18n();
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const methodLocalized =
    t.calculationMethods[settings.method]?.label ?? settings.method;
  const madhabLabel =
    settings.madhab === 'Hanafi'
      ? t.locationMethod.madhabHanafi
      : t.locationMethod.madhabShafi.split(' ')[0];

  const completedCount = (
    ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as ObligatoryPrayerId[]
  ).filter((id) => Boolean(todayLog.completed[id])).length;

  const activeAzkarPeriod = resolveActiveAzkarPeriod(now, {
    fajr: schedule.prayers.find((p) => p.id === 'fajr')!.time,
    dhuhr: schedule.prayers.find((p) => p.id === 'dhuhr')!.time,
    asr: schedule.prayers.find((p) => p.id === 'asr')!.time,
    maghrib: schedule.prayers.find((p) => p.id === 'maghrib')!.time,
    isha: schedule.prayers.find((p) => p.id === 'isha')!.time,
  });

  const activeAzkarItems = getLocalizedAzkarForPeriod(activeAzkarPeriod.period, lang);
  const activeAzkarTitle =
    activeAzkarPeriod.period === 'morning'
      ? t.schedule.azkarMorningTitle
      : activeAzkarPeriod.period === 'evening'
        ? t.schedule.azkarEveningTitle
        : t.schedule.azkarNightTitle;
  const activeAzkarWindow =
    activeAzkarPeriod.period === 'morning'
      ? t.schedule.azkarMorningWindow
      : activeAzkarPeriod.period === 'evening'
        ? t.schedule.azkarEveningWindow
        : t.schedule.azkarNightWindow;

  const gregorianText = formatGregorianDate(schedule.date);
  const hijriText = formatHijriDate(schedule.date);
  const nextPrayerName = getPrayerName(nextPrayer.prayer.id);
  const nextPrayerClock = formatClock(
    nextPrayer.prayer.time,
    settings.timeFormat,
    settings.location.timezone
  );
  const nextLockClock = formatClock(
    nextPrayer.lockStartsAt,
    settings.timeFormat,
    settings.location.timezone
  );
  const cardinal = getLocalizedCompassCardinal(schedule.qiblaDegrees, {
    N: t.locationMethod.cardinalN,
    E: t.locationMethod.cardinalE,
    S: t.locationMethod.cardinalS,
    W: t.locationMethod.cardinalW,
  });

  const obligatoryEntries = schedule.prayers.filter((p) => p.isObligatory);
  const nowMs = now.getTime();
  let latestPassedObligatoryIndex = -1;
  for (let i = 0; i < obligatoryEntries.length; i += 1) {
    if (obligatoryEntries[i].time.getTime() <= nowMs) {
      latestPassedObligatoryIndex = i;
    }
  }

  return (
    <div className="space-y-8">
      {!audioUnlocked && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 py-4 rounded-xl bg-white dark:bg-[#11171F] border border-slate-200 dark:border-slate-800">
          <div className="flex items-start sm:items-center gap-3">
            <Volume2 className="w-5 h-5 text-[#0F4C4C] dark:text-[#C8A24E] shrink-0 mt-0.5 sm:mt-0" />
            <div className="text-sm">
              <p className="font-medium text-slate-900 dark:text-slate-100">
                {t.schedule.enableAudioTitle}
              </p>
              <p className="text-slate-500 dark:text-slate-400">
                {t.schedule.enableAudioDesc}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onUnlockAudio}
            className="h-10 px-4 rounded-lg bg-[#0F4C4C] hover:bg-[#0C3D3D] dark:bg-[#C8A24E] dark:hover:bg-[#B8923E] text-white dark:text-[#0B0F14] text-sm font-medium transition-colors whitespace-nowrap shrink-0"
          >
            {t.schedule.enableAudioButton}
          </button>
        </div>
      )}

      <section className="relative overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-[#0D141C] text-white">
        {!heroImgFailed && (
          <img
            src={COURTYARD_IMAGE}
            alt={t.brandName}
            referrerPolicy="no-referrer"
            onError={() => setHeroImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-55"
          />
        )}
        <div
          aria-hidden="true"
          className={`absolute inset-0 ${
            isRtl
              ? 'bg-gradient-to-l from-[#091017]/95 via-[#091017]/80 to-[#091017]/60'
              : 'bg-gradient-to-r from-[#091017]/95 via-[#091017]/80 to-[#091017]/60'
          }`}
        />

        <div className="relative z-10 p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-slate-300">
              <span className="font-medium text-white">
                {localizeCity(settings.location.city)}, {localizeCountry(settings.location.country)}
              </span>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span>{gregorianText}</span>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span className="text-[#E2C275]">
                {isBilingualDefault ? (
                  <span className="inline-flex items-baseline gap-2">
                    <span>{hijriText}</span>
                    <span dir="rtl" className="font-arabic text-sm opacity-90">
                      {schedule.hijriAr}
                    </span>
                  </span>
                ) : (
                  hijriText
                )}
              </span>
            </div>

            <div className="space-y-1">
              <p className="text-sm text-slate-300">
                {nextPrayer.isTomorrow
                  ? t.schedule.upcomingTomorrow
                  : t.schedule.nextObligatoryPrayer}
              </p>
              <div className="flex flex-wrap items-baseline gap-3.5">
                <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
                  {nextPrayerName}
                </h2>
                {isBilingualDefault && (
                  <span
                    dir="rtl"
                    className="font-arabic text-3xl sm:text-4xl font-bold text-[#E2C275]"
                  >
                    {nextPrayer.prayer.nameAr}
                  </span>
                )}
                <span
                  dir="ltr"
                  className="font-mono text-2xl sm:text-3xl font-medium tabular-nums text-[#E2C275]"
                >
                  {nextPrayerClock}
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-2 gap-6 pt-4 lg:pt-0 border-t lg:border-t-0 lg:border-s border-white/15 lg:ps-8">
            <div className="space-y-1">
              <p className="text-xs font-medium text-slate-300">
                {t.schedule.timeUntilAzan}
              </p>
              <p className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-white text-start">
                <span dir="ltr" className="inline-block">
                  {formatDigits(formatCountdownHMS(nextPrayer.msUntilPrayer))}
                </span>
              </p>
              <p className="text-xs text-slate-400">
                <span dir="ltr" className="font-mono tabular-nums text-slate-200">
                  {nextPrayerClock}
                </span>
              </p>
            </div>

            <div className="space-y-1">
              <p className="text-xs font-medium text-slate-300">
                {format(t.schedule.minLockStarts, { mins: settings.lock.leadMinutes })}
              </p>
              <p className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-[#E2C275] text-start">
                <span dir="ltr" className="inline-block">
                  {formatDigits(formatCountdownHMS(nextPrayer.msUntilLock))}
                </span>
              </p>
              <p className="text-xs text-slate-400">
                <span dir="ltr" className="font-mono tabular-nums text-slate-200">
                  {nextLockClock}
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

      <section className="grid grid-cols-2 lg:grid-cols-4 bg-white dark:bg-[#11171F] border border-slate-200 dark:border-slate-800 rounded-xl divide-y lg:divide-y-0 divide-x-0 sm:divide-x rtl:sm:divide-x-reverse divide-slate-200 dark:divide-slate-800">
        <div className="p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.schedule.prayersLoggedToday}
          </p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-50 text-start">
            <span dir="ltr" className="inline-block">
              {formatDigits(`${completedCount} / 5`)}
            </span>
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t.schedule.statusPrayed}
          </p>
        </div>

        <div className="p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.schedule.qiblaDirection}
          </p>
          <div className="flex items-baseline gap-2">
            <p dir="ltr" className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-50">
              {formatDigits(schedule.qiblaDegrees.toFixed(1))}°
            </p>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {cardinal}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('location')}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#0F4C4C] dark:text-[#C8A24E] hover:underline"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>{t.locationMethod.qiblaTitle}</span>
          </button>
        </div>

        <div className="p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.schedule.lastThirdOfNight}
          </p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-50 text-start">
            <span dir="ltr" className="inline-block">
              {formatClock(schedule.lastThirdOfNight, settings.timeFormat, settings.location.timezone)}
            </span>
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t.schedule.tahajjudWindow}
          </p>
        </div>

        <div className="p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.schedule.calculationAuthority}
          </p>
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-50 truncate" title={methodLocalized}>
            {methodLocalized}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
            {format(t.schedule.madhabLabel, { madhab: madhabLabel })}
          </p>
        </div>
      </section>

      <section className="bg-white dark:bg-[#11171F] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              {t.schedule.timetableTitle}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {hijriText} ·{' '}
              {settings.lock.enabled
                ? format(t.schedule.lockLeadBadge, { mins: settings.lock.leadMinutes })
                : t.schedule.lockOffBadge}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('lock')}
            className="text-xs font-medium text-[#0F4C4C] dark:text-[#C8A24E] hover:underline whitespace-nowrap"
          >
            {t.nav.lock}
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-900/40">
                <th className="py-3 px-6 text-start">{t.schedule.colPrayer}</th>
                <th className="py-3 px-4 text-end">{t.schedule.colScreenLock}</th>
                <th className="py-3 px-4 text-end">{t.schedule.colAzanTime}</th>
                <th className="py-3 px-4 hidden md:table-cell text-start">{t.schedule.colSunnah}</th>
                <th className="py-3 px-6 text-end">{t.schedule.colStatus}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-sm">
              {schedule.prayers.map((entry) => {
                const isNext = !nextPrayer.isTomorrow && nextPrayer.prayer.id === entry.id;
                const isUpcoming = entry.time.getTime() > nowMs;
                const isObligatory = entry.isObligatory;
                const prayerId = entry.id as ObligatoryPrayerId;
                const isCompleted = isObligatory && Boolean(todayLog.completed[prayerId]);
                const obligatoryIdx = isObligatory
                  ? obligatoryEntries.findIndex((p) => p.id === entry.id)
                  : -1;
                const isPastBeforeCurrent =
                  obligatoryIdx !== -1 &&
                  latestPassedObligatoryIndex !== -1 &&
                  obligatoryIdx < latestPassedObligatoryIndex;
                const isMissed =
                  isObligatory &&
                  !isCompleted &&
                  (Boolean(todayLog.missed?.[prayerId]) || isPastBeforeCurrent);
                const isLockEnabledForPrayer =
                  isObligatory &&
                  settings.lock.enabled &&
                  settings.lock.enabledPrayers[prayerId];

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
                          {getPrayerName(entry.id)}
                        </span>
                        {isBilingualDefault && (
                          <span
                            dir="rtl"
                            className={`font-arabic text-base ${
                              isNext
                                ? 'text-[#0F4C4C]/90 dark:text-[#E2C275]/90 font-bold'
                                : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {entry.nameAr}
                          </span>
                        )}
                        {isNext && (
                          <span className="text-xs font-medium text-[#0F4C4C] dark:text-[#C8A24E]">
                            · {t.schedule.nextBadge}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-end whitespace-nowrap font-mono tabular-nums text-slate-600 dark:text-slate-400">
                      {entry.lockTime ? (
                        <span
                          dir="ltr"
                          className={
                            isLockEnabledForPrayer
                              ? 'text-slate-700 dark:text-slate-300'
                              : 'text-slate-400 dark:text-slate-600 line-through'
                          }
                        >
                          {formatClock(entry.lockTime, settings.timeFormat, settings.location.timezone)}
                        </span>
                      ) : (
                        <span className="text-slate-400 dark:text-slate-600">—</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-end whitespace-nowrap font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                      <span dir="ltr">
                        {formatClock(entry.time, settings.timeFormat, settings.location.timezone)}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 hidden md:table-cell text-xs text-slate-500 dark:text-slate-400">
                      {t.prayers.sunnahShort[entry.id]}
                    </td>

                    <td className="py-3.5 px-6 text-end whitespace-nowrap">
                      {isObligatory ? (
                        isUpcoming && !isCompleted ? (
                          <button
                            type="button"
                            disabled
                            aria-disabled="true"
                            title={t.schedule.tooltipUpcoming}
                            className="h-8 px-3 inline-flex items-center gap-1.5 rounded-md text-xs font-medium border border-slate-200/80 dark:border-slate-800 text-slate-400 dark:text-slate-500 bg-slate-50/70 dark:bg-slate-900/30 cursor-not-allowed opacity-80"
                          >
                            <Clock className="w-3.5 h-3.5" />
                            <span>{t.schedule.statusUpcoming}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onTogglePrayerCompleted(prayerId)}
                            title={t.schedule.tooltipToggleStatus}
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
                            <span>
                              {isCompleted
                                ? t.schedule.statusPrayed
                                : isMissed
                                  ? t.schedule.statusMissed
                                  : t.schedule.statusUnlogged}
                            </span>
                          </button>
                        )
                      ) : (
                        <span className="text-xs text-slate-400 dark:text-slate-500">
                          {t.schedule.sunriseLabel}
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
            <h3 className="text-base font-bold text-slate-900 dark:text-[#E2C275]">
              {activeAzkarTitle}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {activeAzkarWindow}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('azkar')}
            className="text-xs font-medium text-[#0F4C4C] dark:text-[#C8A24E] hover:underline whitespace-nowrap"
          >
            {t.schedule.openFullAzkar} ({formatDigits(activeAzkarItems.length)})
          </button>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
          {activeAzkarItems.slice(0, 3).map((zikr) => (
            <div key={zikr.id} className="px-6 py-4 space-y-2">
              {zikr.arabicText ? (
                <>
                  <p
                    dir="rtl"
                    className="font-arabic text-xl sm:text-2xl leading-[1.95] text-slate-900 dark:text-slate-100 text-right"
                  >
                    {zikr.arabicText}
                  </p>
                  <p className="text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {zikr.text}
                  </p>
                </>
              ) : (
                <p
                  className={
                    isRtl
                      ? 'font-arabic text-xl sm:text-2xl leading-[1.95] text-slate-900 dark:text-slate-100'
                      : 'text-sm sm:text-base leading-relaxed text-slate-900 dark:text-slate-100 font-medium'
                  }
                >
                  {zikr.text}
                </p>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>{zikr.virtue}</span>
                <span className="font-mono tabular-nums shrink-0">
                  {format(t.schedule.repeatCount, { count: zikr.repeat })}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
