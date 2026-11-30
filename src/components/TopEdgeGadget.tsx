import { useEffect, useRef, useState } from 'react';
import { AppSettings, NextPrayerInfo } from '../types/prayer';
import { formatCountdownHMS, formatPrayerClock } from '../utils/prayerEngine';

interface TopEdgeGadgetProps {
  nextPrayer: NextPrayerInfo;
  settings: AppSettings;
  isRamadanActive?: boolean;
}

export function TopEdgeGadget({
  nextPrayer,
  settings,
  isRamadanActive = false,
}: TopEdgeGadgetProps) {
  const [expanded, setExpanded] = useState(false);
  const collapseTimerRef = useRef<number | null>(null);

  const openGadget = () => {
    if (collapseTimerRef.current !== null) {
      window.clearTimeout(collapseTimerRef.current);
      collapseTimerRef.current = null;
    }
    setExpanded(true);
  };

  const scheduleCloseGadget = () => {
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

  return (
    <div
      onMouseEnter={openGadget}
      onMouseLeave={scheduleCloseGadget}
      onFocus={openGadget}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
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
          expanded
            ? 'w-20 h-[4px] opacity-0 -translate-y-1 pointer-events-none'
            : 'w-32 h-[6px] opacity-95 bg-gradient-to-r from-[#0F4C4C] via-[#C8A24E] to-[#0F4C4C] shadow-sm hover:w-36 hover:h-[8px]'
        }`}
      >
        <span className="block w-9 h-[2px] rounded-full bg-white/80 dark:bg-[#0B0F14]/70" />
      </button>

      <div
        aria-hidden={!expanded}
        className={`transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform ${
          expanded
            ? 'opacity-100 translate-y-1.5 scale-100 pointer-events-auto'
            : 'opacity-0 -translate-y-full scale-95 pointer-events-none'
        }`}
      >
        <div className="px-4 py-2.5 rounded-2xl bg-[#0C131B]/95 backdrop-blur-md border border-[#C8A24E]/30 shadow-[0_12px_28px_rgba(4,9,15,0.32)] text-white flex items-center gap-3.5 min-w-[360px] sm:min-w-[428px]">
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
      </div>
    </div>
  );
}
