import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, RefreshCw } from 'lucide-react';
import {
  DailyDhikrEntry,
  getDailyDhikrForDate,
  getRandomDailyDhikr,
} from '../data/dailyDhikr';
import { getLocalDateKey } from '../utils/prayerEngine';

interface DailyDhikrCardProps {
  now: Date;
  onOpenTreasury: () => void;
}

export function DailyDhikrCard({ now, onOpenTreasury }: DailyDhikrCardProps) {
  const dateKey = getLocalDateKey(now);
  const todaysPick = useMemo(() => getDailyDhikrForDate(dateKey), [dateKey]);

  const [overrideEntry, setOverrideEntry] = useState<DailyDhikrEntry | null>(null);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setOverrideEntry(null);
  }, [dateKey]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const activeEntry = overrideEntry ?? todaysPick;
  const isShowingCustomDraw = overrideEntry !== null && overrideEntry.id !== todaysPick.id;

  const handleDrawAnother = () => {
    setCopied(false);
    setOverrideEntry(getRandomDailyDhikr(activeEntry.id));
  };

  const handleResetToToday = () => {
    setCopied(false);
    setOverrideEntry(null);
  };

  const handleCopy = () => {
    const formatted = `${activeEntry.arabic}\n\n${activeEntry.english}\n— ${activeEntry.reference}`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(formatted)
        .then(() => {
          setCopied(true);
          if (copyTimerRef.current !== null) {
            window.clearTimeout(copyTimerRef.current);
          }
          copyTimerRef.current = window.setTimeout(() => {
            setCopied(false);
            copyTimerRef.current = null;
          }, 1800);
        })
        .catch(() => undefined);
    }
  };

  return (
    <section
      aria-label="Daily Dhikr"
      className="bg-white dark:bg-[#11171F] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden"
    >

      <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-0.5 min-w-0">
          <div className="flex flex-wrap items-baseline gap-2.5">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              Daily Dhikr
            </h3>
            <span className="font-arabic text-lg font-bold text-[#0F4C4C] dark:text-[#E2C275]">
              ذِكر اليوم
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>{activeEntry.kindLabelEn}</span>
            <span aria-hidden="true">·</span>
            <span className="font-arabic text-sm text-slate-600 dark:text-slate-300">
              {activeEntry.titleAr}
            </span>
            {isShowingCustomDraw && (
              <>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={handleResetToToday}
                  className="text-[#0F4C4C] dark:text-[#C8A24E] hover:underline font-medium whitespace-nowrap"
                >
                  Return to today&apos;s pick
                </button>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDrawAnother}
            title="Show another verse or supplication"
            className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Another</span>
          </button>
        </div>
      </div>

      <div className="px-6 py-6 space-y-4">
        <p
          className="font-arabic text-2xl sm:text-[26px] leading-[2.05] text-slate-900 dark:text-[#F4E6C1] text-right"
          dir="rtl"
        >
          {activeEntry.arabic}
        </p>

        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300 max-w-3xl">
          {activeEntry.english}
        </p>

        <div className="pt-2 border-t border-slate-100 dark:border-slate-800/70 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <span>{activeEntry.reference}</span>
          <button
            type="button"
            onClick={onOpenTreasury}
            className="font-medium text-[#0F4C4C] dark:text-[#C8A24E] hover:underline whitespace-nowrap shrink-0"
          >
            Browse full Duas &amp; Azkar
          </button>
        </div>
      </div>
    </section>
  );
}
