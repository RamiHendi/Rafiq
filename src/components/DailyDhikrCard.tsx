import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, RefreshCw } from 'lucide-react';
import { getLocalDateKey } from '../utils/prayerEngine';
import { useI18n } from '../i18n/LanguageContext';
import {
  getLocalizedDailyDhikrForDate,
  getLocalizedRandomDailyDhikr,
  LocalizedDailyDhikr,
} from '../i18n/spiritualLocales';

interface DailyDhikrCardProps {
  now: Date;
  onOpenTreasury: () => void;
}

export const DailyDhikrCard = memo(
  function DailyDhikrCard({ now, onOpenTreasury }: DailyDhikrCardProps) {
  const { lang, isRtl, t } = useI18n();
  const dateKey = getLocalDateKey(now);
  const todaysPick = useMemo(
    () => getLocalizedDailyDhikrForDate(dateKey, lang),
    [dateKey, lang]
  );

  const [overrideEntry, setOverrideEntry] = useState<LocalizedDailyDhikr | null>(null);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setOverrideEntry(null);
  }, [dateKey, lang]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const activeEntry = overrideEntry ?? todaysPick;

  const handleDrawAnother = () => {
    setCopied(false);
    setOverrideEntry(getLocalizedRandomDailyDhikr(lang, activeEntry.id));
  };

  const handleCopy = () => {
    const formatted = activeEntry.arabicText
      ? `${activeEntry.arabicText}\n\n${activeEntry.text}\n— ${activeEntry.reference}`
      : `${activeEntry.text}\n— ${activeEntry.reference}`;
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
      aria-label={t.dailyDhikr.badge}
      className="bg-white dark:bg-[#11171F] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden"
    >
      <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-0.5 min-w-0">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
            {t.dailyDhikr.badge}
          </h3>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-medium text-[#0F4C4C] dark:text-[#E2C275]">
              {activeEntry.kindLabel}
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-slate-600 dark:text-slate-300">
              {activeEntry.title}
            </span>
            {activeEntry.arabicTitle && (
              <>
                <span aria-hidden="true">·</span>
                <span dir="rtl" className="font-arabic text-sm text-[#0F4C4C] dark:text-[#E2C275]">
                  {activeEntry.arabicTitle}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            aria-label={t.dailyDhikr.badge}
            className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={handleDrawAnother}
            title={t.dailyDhikr.nextDhikrTitle}
            className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{t.dailyDhikr.nextDhikr}</span>
          </button>
        </div>
      </div>

      <div className="px-6 py-6 space-y-4">
        {activeEntry.arabicText ? (
          <>
            <p
              dir="rtl"
              className="font-arabic text-2xl sm:text-[26px] leading-[2.05] text-slate-900 dark:text-[#F4E6C1] text-right"
            >
              {activeEntry.arabicText}
            </p>
            <p className="text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-300 max-w-3xl">
              {activeEntry.text}
            </p>
          </>
        ) : (
          <p
            className={
              isRtl
                ? 'font-arabic text-2xl sm:text-[26px] leading-[2.05] text-slate-900 dark:text-[#F4E6C1]'
                : 'text-base sm:text-lg leading-relaxed font-medium text-slate-900 dark:text-[#F4E6C1] max-w-3xl'
            }
          >
            {activeEntry.text}
          </p>
        )}

        <div className="pt-2 border-t border-slate-100 dark:border-slate-800/70 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <span>{activeEntry.reference}</span>
          <button
            type="button"
            onClick={onOpenTreasury}
            className="font-medium text-[#0F4C4C] dark:text-[#C8A24E] hover:underline whitespace-nowrap shrink-0"
          >
            {t.schedule.openFullAzkar}
          </button>
        </div>
      </div>
    </section>
  );
},
  (prev, next) =>
    getLocalDateKey(prev.now) === getLocalDateKey(next.now) &&
    prev.onOpenTreasury === next.onOpenTreasury
);
