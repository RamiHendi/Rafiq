import { Cpu, Gamepad2, Lock, Monitor, ShieldCheck, VolumeX } from 'lucide-react';
import { UNLOCK_PHRASE_ARABIC } from '../data/azanTracks';
import { AppSettings, DetectedActivityState, ObligatoryPrayerId } from '../types/prayer';

interface LockConfigViewProps {
  settings: AppSettings;
  detectedActivity?: DetectedActivityState | null;
  onUpdateSettings: (updater: (prev: AppSettings) => AppSettings) => void;
}

const PRAYERS: { id: ObligatoryPrayerId; labelEn: string; labelAr: string }[] = [
  { id: 'fajr', labelEn: 'Fajr', labelAr: 'الفجر' },
  { id: 'dhuhr', labelEn: 'Dhuhr', labelAr: 'الظهر' },
  { id: 'asr', labelEn: 'Asr', labelAr: 'العصر' },
  { id: 'maghrib', labelEn: 'Maghrib', labelAr: 'المغرب' },
  { id: 'isha', labelEn: 'Isha', labelAr: 'العشاء' },
];

export function LockConfigView({
  settings,
  detectedActivity,
  onUpdateSettings,
}: LockConfigViewProps) {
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

  return (
    <div className="space-y-8">

      <section className="bg-white dark:bg-[#11171F] border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-200 dark:divide-slate-800">

        <div className="p-6 space-y-4">
          <div className="flex items-baseline justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                Pre-Prayer Lock Lead Time
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Default is 15 minutes before each prayer to allow unhurried Wudu and preparation.
              </p>
            </div>
            <span className="font-mono text-lg font-semibold tabular-nums text-[#0F4C4C] dark:text-[#C8A24E]">
              {settings.lock.leadMinutes} min
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <input
              type="range"
              min={1}
              max={30}
              value={settings.lock.leadMinutes}
              onChange={(e) => updateLock({ leadMinutes: Number(e.target.value) })}
              aria-label="Pre-prayer lock lead time in minutes"
              className="flex-1 min-w-[200px] accent-[#0F4C4C] dark:accent-[#C8A24E]"
            />
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg">
              {[5, 10, 15, 20].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => updateLock({ leadMinutes: preset })}
                  className={`px-3 py-1.5 text-xs font-mono tabular-nums rounded-md transition-colors ${
                    settings.lock.leadMinutes === preset
                      ? 'bg-white dark:bg-[#161F2A] text-slate-900 dark:text-white shadow-sm font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {preset}m
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              Active Prayers for Fullscreen Lock
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Choose which obligatory prayers engage the automatic screen lock.
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {PRAYERS.map((p) => {
              const checked = settings.lock.enabledPrayers[p.id];
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => togglePrayer(p.id)}
                  className={`p-3.5 rounded-lg border text-left transition-colors ${
                    checked
                      ? 'border-[#0F4C4C] dark:border-[#C8A24E] bg-[#0F4C4C]/[0.05] dark:bg-[#C8A24E]/[0.08]'
                      : 'border-slate-200 dark:border-slate-800 bg-transparent opacity-60 hover:opacity-100'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {p.labelEn}
                    </span>
                    <span className="font-arabic text-base text-slate-600 dark:text-slate-300">
                      {p.labelAr}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                    {checked ? 'Locked' : 'Skipped'}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-6 space-y-4">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
            Desktop & Windows Kiosk Enforcement
          </h3>

          <div className="space-y-3">
            <label className="flex items-start justify-between gap-4 cursor-pointer">
              <div className="flex items-start gap-3">
                <Monitor className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    Lock all connected Windows monitors
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Spawns secondary always-on-top kiosk overlays across dual or triple monitor setups in the Windows app.
                  </p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.lock.coverAllMonitorsWindows}
                onChange={(e) => updateLock({ coverAllMonitorsWindows: e.target.checked })}
                className="mt-1 h-4 w-4 rounded accent-[#0F4C4C] dark:accent-[#C8A24E]"
              />
            </label>

            <label className="flex items-start justify-between gap-4 cursor-pointer pt-3 border-t border-slate-100 dark:border-slate-800/70">
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    Always run on Windows startup (in System Tray)
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Launches automatically at Windows login and stays hidden in the System Tray with live next-prayer tooltip.
                  </p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.lock.launchAtWindowsStartup}
                onChange={(e) =>
                  updateLock({
                    launchAtWindowsStartup: e.target.checked,
                    startMinimizedToTray: e.target.checked ? true : settings.lock.startMinimizedToTray,
                  })
                }
                className="mt-1 h-4 w-4 rounded accent-[#0F4C4C] dark:accent-[#C8A24E]"
              />
            </label>

            <label className="flex items-start justify-between gap-4 cursor-pointer pt-3 border-t border-slate-100 dark:border-slate-800/70">
              <div className="flex items-start gap-3">
                <Lock className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    Top-center hover-edge gadget
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Docks a slim visible edge at the top center of the screen that slides open only when hovered with the mouse pointer.
                  </p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.lock.topCenterGadgetEnabled}
                onChange={(e) => updateLock({ topCenterGadgetEnabled: e.target.checked })}
                className="mt-1 h-4 w-4 rounded accent-[#0F4C4C] dark:accent-[#C8A24E]"
              />
            </label>
          </div>
        </div>

        <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50/70 dark:bg-slate-900/30 rounded-b-xl">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Mandatory Unlock Confirmation Phrase
            </p>
            <p className="font-arabic text-2xl font-bold text-slate-900 dark:text-[#E2C275] mt-1" dir="rtl">
              {UNLOCK_PHRASE_ARABIC}
            </p>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs">
            Remains disabled throughout the {settings.lock.leadMinutes}-minute preparation countdown and while the Azan audio is calling.
          </p>
        </div>
      </section>

      <section className="bg-white dark:bg-[#11171F] border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-200 dark:divide-slate-800">
        <div className="p-6 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Gamepad2 className="w-5 h-5 text-[#0F4C4C] dark:text-[#C8A24E] mt-0.5 shrink-0" />
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                Smart Game, Movie &amp; Render Detection (Top-Center Gadget Reminder)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Detects fullscreen games, movies, and GPU-heavy 3D/video renders on Windows and drops down the top-center gadget with an extended reminder at{' '}
                {Array.from(
                  new Set(
                    [settings.lock.earlyReminderMinutesBeforeLock, 30, 20, 10].filter(
                      (m) => m > 0 && m <= settings.lock.earlyReminderMinutesBeforeLock
                    )
                  )
                )
                  .sort((a, b) => b - a)
                  .map((m) => `${m}m`)
                  .join(', ')}{' '}
                before screen lock begins.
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
                settings.lock.smartActivityReminderEnabled ? 'translate-x-5.5' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

            <div className="space-y-2.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  Early Alert Before Lock
                </span>
                <span className="font-mono text-sm font-semibold tabular-nums text-[#0F4C4C] dark:text-[#C8A24E]">
                  {settings.lock.earlyReminderMinutesBeforeLock} min
                </span>
              </div>
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg w-fit">
                {[20, 30, 45].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => updateLock({ earlyReminderMinutesBeforeLock: mins })}
                    className={`px-3.5 py-1.5 text-xs font-mono tabular-nums rounded-md transition-colors whitespace-nowrap ${
                      settings.lock.earlyReminderMinutesBeforeLock === mins
                        ? 'bg-white dark:bg-[#161F2A] text-slate-900 dark:text-white shadow-sm font-semibold'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {mins}m
                  </button>
                ))}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {settings.lock.earlyReminderMinutesBeforeLock === 20
                  ? 'First alert at 20m, followed by a final 10m warning — without stealing keyboard or mouse focus.'
                  : settings.lock.earlyReminderMinutesBeforeLock === 45
                    ? 'First alert at 45m, followed by reminders at 30m, 20m, and a final 10m warning — without stealing keyboard or mouse focus.'
                    : 'First alert at 30m, followed by reminders at 20m and a final 10m warning — without stealing keyboard or mouse focus.'}
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  GPU Load Trigger Threshold
                </span>
                <span className="font-mono text-sm font-semibold tabular-nums text-[#0F4C4C] dark:text-[#C8A24E]">
                  {settings.lock.gpuLoadThresholdPercent}%
                </span>
              </div>
              <input
                type="range"
                min={20}
                max={80}
                step={5}
                value={settings.lock.gpuLoadThresholdPercent}
                onChange={(e) => updateLock({ gpuLoadThresholdPercent: Number(e.target.value) })}
                aria-label="GPU utilization trigger percentage"
                className="w-full accent-[#0F4C4C] dark:accent-[#C8A24E]"
              />
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Flags heavy 3D games and renders (Blender, Premiere, Resolve, Unreal, etc.) once GPU crosses {settings.lock.gpuLoadThresholdPercent}%.
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
            <Cpu className="w-4 h-4 text-slate-500 shrink-0" />
            {detectedActivity ? (
              <span className="font-mono tabular-nums">
                Windows Sensor: GPU {detectedActivity.gpuLoadPct}% ·{' '}
                {detectedActivity.active
                  ? `${detectedActivity.category.toUpperCase()} (${detectedActivity.appName})`
                  : detectedActivity.appName || 'Desktop idle'}
              </span>
            ) : (
              <span>
                Native Windows GPU &amp; fullscreen monitoring runs automatically inside the Windows Desktop App.
              </span>
            )}
          </div>
        </div>

        <div className="p-6 space-y-3">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <VolumeX className="w-5 h-5 text-[#0F4C4C] dark:text-[#C8A24E] mt-0.5 shrink-0" />
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                  Auto-Pause Media &amp; Mute Games / Other Apps During Lock &amp; Azan
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Pauses active videos and music (YouTube, Chrome, Edge, VLC, Spotify) and uses the Windows Volume Mixer to mute all running apps (games, Discord, browsers, and system sounds) except Rafiq while locked so only the Azan plays cleanly — then unmutes them on unlock.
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
                  settings.lock.pauseMediaBeforeLockAndAzan ? 'translate-x-5.5' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
