import { Cpu, Gamepad2, Lock, Monitor, ShieldCheck, VolumeX } from 'lucide-react';
import { getDictionary, useI18n } from '../i18n/LanguageContext';
import { AppSettings, DetectedActivityState, ObligatoryPrayerId } from '../types/prayer';

interface LockConfigViewProps {
  settings: AppSettings;
  detectedActivity?: DetectedActivityState | null;
  onUpdateSettings: (updater: (prev: AppSettings) => AppSettings) => void;
}

const PRAYER_IDS: ObligatoryPrayerId[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

export function LockConfigView({
  settings,
  detectedActivity,
  onUpdateSettings,
}: LockConfigViewProps) {
  const { isRtl, isBilingualDefault, t, format, formatDigits, getPrayerName } = useI18n();
  const arPrayers = getDictionary('ar').prayers;

  const updateLock = (patch: Partial<AppSettings['lock']>) => {
    onUpdateSettings((prev) => ({
      ...prev,
      lock: { ...prev.lock, ...patch, enabled: true },
    }));
  };

  const togglePrayer = (id: ObligatoryPrayerId) => {
    onUpdateSettings((prev) => ({
      ...prev,
      lock: {
        ...prev.lock,
        enabled: true,
        enabledPrayers: {
          ...prev.lock.enabledPrayers,
          [id]: !prev.lock.enabledPrayers[id],
        },
      },
    }));
  };

  const detectedCategoryLabel = detectedActivity
    ? detectedActivity.category === 'game'
      ? t.gadget.gamingReminderTitle
      : detectedActivity.category === 'movie'
        ? t.gadget.movieReminderTitle
        : t.gadget.renderReminderTitle
    : '';

  return (
    <div className="space-y-8">
      <section className="bg-white dark:bg-[#11171F] border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-200 dark:divide-slate-800">
        <div className="p-6 space-y-4">
          <div className="flex items-baseline justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                {t.lockConfig.leadTimeTitle}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {t.lockConfig.leadTimeDesc}
              </p>
            </div>
            <span className="font-mono text-lg font-semibold tabular-nums text-[#0F4C4C] dark:text-[#C8A24E] whitespace-nowrap">
              {formatDigits(settings.lock.leadMinutes)} {t.lockConfig.leadTimeUnit}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <input
              type="range"
              min={1}
              max={30}
              value={settings.lock.leadMinutes}
              onChange={(e) => updateLock({ leadMinutes: Number(e.target.value) })}
              aria-label={t.lockConfig.leadTimeTitle}
              className="flex-1 min-w-[200px] accent-[#0F4C4C] dark:accent-[#C8A24E]"
            />
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg">
              {[5, 10, 15, 20].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => updateLock({ leadMinutes: preset })}
                  className={`px-3 py-1.5 text-xs font-mono tabular-nums rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    settings.lock.leadMinutes === preset
                      ? 'bg-white dark:bg-[#161F2A] text-slate-900 dark:text-white shadow-sm font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {formatDigits(preset)} {t.lockConfig.leadTimeUnit}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              {t.lockConfig.enabledPrayersTitle}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {t.lockConfig.enabledPrayersDesc}
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {PRAYER_IDS.map((id) => {
              const checked = settings.lock.enabledPrayers[id];
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => togglePrayer(id)}
                  className={`p-3.5 rounded-lg border text-start transition-colors cursor-pointer ${
                    checked
                      ? 'border-[#0F4C4C] dark:border-[#C8A24E] bg-[#0F4C4C]/[0.05] dark:bg-[#C8A24E]/[0.08]'
                      : 'border-slate-200 dark:border-slate-800 bg-transparent opacity-60 hover:opacity-100'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-semibold text-slate-900 dark:text-slate-100 flex items-baseline gap-1.5 ${
                        isRtl ? 'font-arabic text-base' : 'text-sm'
                      }`}
                    >
                      <span>{getPrayerName(id)}</span>
                      {isBilingualDefault && (
                        <span
                          dir="rtl"
                          className="font-arabic text-sm font-normal text-slate-500 dark:text-slate-400"
                        >
                          {arPrayers[id]}
                        </span>
                      )}
                    </span>
                    <span
                      aria-hidden="true"
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        checked
                          ? 'bg-[#0F4C4C] dark:bg-[#C8A24E]'
                          : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                    />
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                    {checked ? t.languageControl.activeBadge : t.schedule.disabledLabel}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-6 space-y-4">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
            {t.lockConfig.windowsDesktopTitle}
          </h3>

          <div className="space-y-3">
            <label className="flex items-start justify-between gap-4 cursor-pointer">
              <div className="flex items-start gap-3">
                <Monitor className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {t.lockConfig.coverAllMonitorsTitle}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t.lockConfig.coverAllMonitorsDesc}
                  </p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.lock.coverAllMonitorsWindows}
                onChange={(e) => updateLock({ coverAllMonitorsWindows: e.target.checked })}
                className="mt-1 h-4 w-4 rounded accent-[#0F4C4C] dark:accent-[#C8A24E] shrink-0"
              />
            </label>

            <label className="flex items-start justify-between gap-4 cursor-pointer pt-3 border-t border-slate-100 dark:border-slate-800/70">
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {t.lockConfig.startupTitle}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t.lockConfig.startupDesc}
                  </p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.lock.launchAtWindowsStartup}
                onChange={(e) =>
                  updateLock({
                    launchAtWindowsStartup: e.target.checked,
                    startMinimizedToTray: e.target.checked
                      ? true
                      : settings.lock.startMinimizedToTray,
                  })
                }
                className="mt-1 h-4 w-4 rounded accent-[#0F4C4C] dark:accent-[#C8A24E] shrink-0"
              />
            </label>

            <label className="flex items-start justify-between gap-4 cursor-pointer pt-3 border-t border-slate-100 dark:border-slate-800/70">
              <div className="flex items-start gap-3">
                <Lock className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {t.lockConfig.topGadgetTitle}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t.lockConfig.topGadgetDesc}
                  </p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.lock.topCenterGadgetEnabled}
                onChange={(e) => updateLock({ topCenterGadgetEnabled: e.target.checked })}
                className="mt-1 h-4 w-4 rounded accent-[#0F4C4C] dark:accent-[#C8A24E] shrink-0"
              />
            </label>
          </div>
        </div>

        <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50/70 dark:bg-slate-900/30 rounded-b-xl">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t.lockConfig.unlockPhraseTitle}
            </p>
            <p
              dir={isRtl || isBilingualDefault ? 'rtl' : undefined}
              className={`font-bold text-slate-900 dark:text-[#E2C275] mt-1 ${
                isRtl || isBilingualDefault ? 'font-arabic text-2xl' : 'text-lg'
              }`}
            >
              {t.lockConfig.unlockPhrase}
            </p>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs">
            {t.lockConfig.unlockPhraseDesc}
          </p>
        </div>
      </section>

      <section className="bg-white dark:bg-[#11171F] border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-200 dark:divide-slate-800">
        <div className="p-6 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Gamepad2 className="w-5 h-5 text-[#0F4C4C] dark:text-[#C8A24E] mt-0.5 shrink-0" />
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                {t.lockConfig.smartActivityTitle}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {t.lockConfig.smartActivityDesc}
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.lock.smartActivityReminderEnabled}
            onClick={() =>
              updateLock({
                smartActivityReminderEnabled: !settings.lock.smartActivityReminderEnabled,
              })
            }
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors ${
              settings.lock.smartActivityReminderEnabled
                ? 'bg-[#0F4C4C] dark:bg-[#C8A24E]'
                : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition mt-0.5 ${
                settings.lock.smartActivityReminderEnabled
                  ? 'translate-x-5.5 rtl:-translate-x-5.5'
                  : 'translate-x-0.5 rtl:-translate-x-0.5'
              }`}
            />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  {t.lockConfig.earlyReminderTitle}
                </span>
                <span className="font-mono text-sm font-semibold tabular-nums text-[#0F4C4C] dark:text-[#C8A24E] whitespace-nowrap">
                  {formatDigits(settings.lock.earlyReminderMinutesBeforeLock)} {t.lockConfig.leadTimeUnit}
                </span>
              </div>
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg w-fit">
                {[20, 30, 45].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => updateLock({ earlyReminderMinutesBeforeLock: mins })}
                    className={`px-3.5 py-1.5 text-xs font-mono tabular-nums rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      settings.lock.earlyReminderMinutesBeforeLock === mins
                        ? 'bg-white dark:bg-[#161F2A] text-slate-900 dark:text-white shadow-sm font-semibold'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {formatDigits(mins)} {t.lockConfig.leadTimeUnit}
                  </button>
                ))}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.lockConfig.earlyReminderDesc}
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  {t.lockConfig.gpuThresholdTitle}
                </span>
                <span className="font-mono text-sm font-semibold tabular-nums text-[#0F4C4C] dark:text-[#C8A24E]" dir="ltr">
                  {formatDigits(settings.lock.gpuLoadThresholdPercent)}%
                </span>
              </div>
              <input
                type="range"
                min={20}
                max={80}
                step={5}
                value={settings.lock.gpuLoadThresholdPercent}
                onChange={(e) => updateLock({ gpuLoadThresholdPercent: Number(e.target.value) })}
                aria-label={t.lockConfig.gpuThresholdTitle}
                className="w-full accent-[#0F4C4C] dark:accent-[#C8A24E]"
              />
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.lockConfig.gpuThresholdDesc}
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
            <Cpu className="w-4 h-4 text-slate-500 shrink-0" />
            {detectedActivity ? (
              <span className="font-mono tabular-nums">
                {detectedActivity.active
                  ? format(t.lockConfig.sensorActive, {
                      app: detectedActivity.appName,
                      category: detectedCategoryLabel,
                      gpu: Math.round(detectedActivity.gpuLoadPct),
                    })
                  : t.lockConfig.sensorIdle}
              </span>
            ) : (
              <span>{t.lockConfig.liveSensorWebHint}</span>
            )}
          </div>
        </div>

        <div className="p-6 space-y-3">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <VolumeX className="w-5 h-5 text-[#0F4C4C] dark:text-[#C8A24E] mt-0.5 shrink-0" />
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                  {t.lockConfig.pauseMediaTitle}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {t.lockConfig.pauseMediaDesc}
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.lock.pauseMediaBeforeLockAndAzan}
              onClick={() =>
                updateLock({
                  pauseMediaBeforeLockAndAzan: !settings.lock.pauseMediaBeforeLockAndAzan,
                })
              }
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors ${
                settings.lock.pauseMediaBeforeLockAndAzan
                  ? 'bg-[#0F4C4C] dark:bg-[#C8A24E]'
                  : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition mt-0.5 ${
                  settings.lock.pauseMediaBeforeLockAndAzan
                    ? 'translate-x-5.5 rtl:-translate-x-5.5'
                    : 'translate-x-0.5 rtl:-translate-x-0.5'
                }`}
              />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
