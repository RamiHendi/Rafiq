import { useEffect, useRef, useState } from 'react';
import { Cpu, Film, Gamepad2, VolumeX, X } from 'lucide-react';
import { AppSettings, FloatingEarlyAlertPayload, NextPrayerInfo } from '../types/prayer';
import { formatCountdownHMS, formatPrayerClock } from '../utils/prayerEngine';

interface TopEdgeGadgetProps {
  nextPrayer: NextPrayerInfo;
  settings: AppSettings;
  isRamadanActive?: boolean;
  alert?: FloatingEarlyAlertPayload | null;
  onDismissAlert?: () => void;
}

const CATEGORY_META = {
  game: {
    labelEn: 'Fullscreen Game Detected',
    hint: 'Save your game progress before screen lock starts.',
    Icon: Gamepad2,
  },
  movie: {
    labelEn: 'Fullscreen Movie / Video Detected',
    hint: 'Active video will pause automatically right before lock.',
    Icon: Film,
  },
  render: {
    labelEn: '3D / Video Render Detected',
    hint: 'Save your project or prepare your render queue before lock.',
    Icon: Cpu,
  },
} as const;

export function TopEdgeGadget({
  nextPrayer,
  settings,
  isRamadanActive = false,
  alert = null,
  onDismissAlert,
}: TopEdgeGadgetProps) {
  const [expanded, setExpanded] = useState(false);
  const collapseTimerRef = useRef<number | null>(null);

  const isExpanded = expanded || Boolean(alert);

  const openGadget = () => {
    if (collapseTimerRef.current !== null) {
      window.clearTimeout(collapseTimerRef.current);
      collapseTimerRef.current = null;
    }
    setExpanded(true);
  };

  const scheduleCloseGadget = () => {
    if (alert) return;
    if (collapseTimerRef.current !== null) {
      window.clearTimeout(collapseTimerRef.current);
    }
    collapseTimerRef.current = window.setTimeout(() => {
      setExpanded(false);
      collapseTimerRef.current = null;
    }, 180);
  };

  useEffect(() => {
    return () => {
      if (collapseTimerRef.current !== null) {
        window.clearTimeout(collapseTimerRef.current);
      }
    };
  }, []);

  const alertMeta = alert ? CATEGORY_META[alert.activityCategory] : null;
  const AlertIcon = alertMeta?.Icon ?? Gamepad2;
  const isFinalReminder = Boolean(alert && alert.minutesUntilLock <= 10);

  return (
    <div
      onMouseEnter={openGadget}
      onMouseLeave={scheduleCloseGadget}
      onFocus={openGadget}
      onBlur={(e) => {
        if (!alert && !e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setExpanded(false);
        }
      }}
      className="fixed top-0 left-1/2 -translate-x-1/2 z-40 flex flex-col items-center pointer-events-none"
    >
      <button
        type="button"
        aria-label="Hover or focus to reveal Rafiq top-center prayer gadget"
        onClick={() => setExpanded((prev) => !prev)}
        className={`pointer-events-auto flex items-center justify-center rounded-b-lg transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-2 focus-visible:outline-[#C8A24E] ${
          isExpanded
            ? 'w-20 h-[4px] opacity-0 -translate-y-1 pointer-events-none'
            : 'w-32 h-[6px] opacity-95 bg-gradient-to-r from-[#0F4C4C] via-[#C8A24E] to-[#0F4C4C] shadow-sm hover:w-36 hover:h-[8px]'
        }`}
      >
        <span className="block w-9 h-[2px] rounded-full bg-white/80 dark:bg-[#0B0F14]/70" />
      </button>

      <div
        aria-hidden={!isExpanded}
        className={`transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform ${
          isExpanded
            ? 'opacity-100 translate-y-1.5 scale-100 pointer-events-auto'
            : 'opacity-0 -translate-y-full scale-95 pointer-events-none'
        }`}
      >
        <div className="rounded-2xl bg-[#0C131B]/95 backdrop-blur-md border border-[#C8A24E]/35 shadow-[0_14px_34px_rgba(4,9,15,0.42)] text-white w-[428px] max-w-[calc(100vw-1.5rem)] overflow-hidden">
          <div className="px-4 py-2.5 flex items-center gap-3.5">
            <img
              src="/assets/aistudio/Rafiq_Icon_b1df2eb7.png"
              alt="Rafiq"
              className="w-7 h-7 rounded-lg object-contain shrink-0"
            />

            <div className="flex items-baseline gap-2.5 shrink-0">
              <span className="font-arabic text-xl font-bold text-[#E2C275] leading-none">
                {nextPrayer.prayer.nameAr}
              </span>
              <span className="text-sm font-semibold text-white whitespace-nowrap">
                {nextPrayer.prayer.nameEn}
              </span>
              <span className="font-mono text-xs tabular-nums text-slate-300 whitespace-nowrap">
                {formatPrayerClock(
                  nextPrayer.prayer.time,
                  settings.timeFormat,
                  settings.location.timezone
                )}
              </span>
            </div>

            <div className="h-6 w-px bg-slate-700/75 shrink-0" aria-hidden="true" />

            <div className="flex-1 min-w-0">
              <div className="font-mono text-sm font-semibold tabular-nums text-white leading-tight">
                {formatCountdownHMS(nextPrayer.msUntilPrayer)}
              </div>
              <div className="text-[11px] text-slate-400 whitespace-nowrap truncate">
                {isRamadanActive ? 'رمضان · ' : ''}
                Lock at{' '}
                {formatPrayerClock(
                  nextPrayer.lockStartsAt,
                  settings.timeFormat,
                  settings.location.timezone
                )}
              </div>
            </div>
          </div>

          {alert && alertMeta && (
            <div
              role="status"
              aria-live="polite"
              className="px-4 py-3 border-t border-slate-700/70 bg-slate-950/55 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2.5">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#E2C275]">
                    <AlertIcon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{alertMeta.labelEn}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 truncate mt-0.5">
                    {alert.appName}
                    {alert.gpuLoadPct > 0 ? ` · GPU ${Math.round(alert.gpuLoadPct)}%` : ''}
                  </p>
                </div>

                {onDismissAlert && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDismissAlert();
                    }}
                    aria-label="Dismiss early prayer reminder"
                    className="h-7 w-7 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors shrink-0 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="space-y-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-semibold text-white">
                    {isFinalReminder ? 'Final reminder: ' : ''}Screen lock in{' '}
                    {alert.minutesUntilLock} min · {alert.prayerNameEn}
                  </span>
                  <span
                    className="font-arabic text-base font-bold text-[#E2C275] leading-none"
                    dir="rtl"
                  >
                    صلاة {alert.prayerNameAr}
                  </span>
                </div>
                <p className="font-arabic text-sm text-slate-200 leading-relaxed" dir="rtl">
                  {isFinalReminder
                    ? `تنبيه أخير: سيبدأ القفل التلقائي للشاشة خلال ${alert.minutesUntilLock} دقائق · احفظ عملك أو لعبتك الآن`
                    : `تنبيه مبكر: سيبدأ القفل التلقائي للشاشة خلال ${alert.minutesUntilLock} دقيقة · احفظ عملك أو لعبتك`}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 pt-0.5 text-[11px] text-slate-400">
                <span className="inline-flex items-center gap-1.5 truncate">
                  {alert.pauseMediaEnabled && (
                    <VolumeX className="w-3.5 h-3.5 text-[#E2C275] shrink-0" />
                  )}
                  <span className="truncate">
                    {alert.pauseMediaEnabled
                      ? 'Active video/audio pauses automatically before lock'
                      : alertMeta.hint}
                  </span>
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
