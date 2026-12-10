import { memo } from 'react';
import { CheckCircle2, Clock } from 'lucide-react';
import { useI18n } from '../i18n/LanguageContext';
import { PrayerCheckInPayload } from '../types/prayer';

interface PrayerCheckInModalProps {
  payload: PrayerCheckInPayload | null;
  onAnsweredPrayed: () => void;
  onAnsweredNotYet: () => void;
}

export const PrayerCheckInModal = memo(function PrayerCheckInModal({
  payload,
  onAnsweredPrayed,
  onAnsweredNotYet,
}: PrayerCheckInModalProps) {
  const { dir, isRtl, isBilingualDefault, t, format, getPrayerName } = useI18n();

  if (!payload) return null;

  const modalDir = payload.dir ?? dir;
  const isArabicPrompt = isRtl || isBilingualDefault;
  const prayerLabel = payload.isAfterSunrise
    ? t.checkIn.subhPrayerName
    : getPrayerName(payload.prayerId);
  const badgeText = payload.badgeText ?? t.checkIn.badge;
  const questionText =
    payload.questionText ??
    format(t.checkIn.question, {
      prayer: isBilingualDefault ? payload.prayerNameAr : prayerLabel,
    });
  const yesLabel = payload.yesLabel ?? t.checkIn.yesButton;
  const noLabel = payload.noLabel ?? t.checkIn.noButton;
  const reminderNote = payload.reminderNote ?? t.checkIn.reminderNote;
  const fajrPassedNotice = payload.isAfterSunrise
    ? payload.fajrPassedNotice ?? t.checkIn.fajrPassedNotice
    : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="prayer-checkin-question"
      dir={modalDir}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4 select-none"
    >
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#0F161E] border border-slate-200 dark:border-[#C8A24E]/45 shadow-2xl overflow-hidden">
        <div className="px-6 pt-5 pb-4 border-b border-slate-100 dark:border-slate-800/90 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <img
              src="/assets/aistudio/Rafiq_Icon_b1df2eb7.png"
              alt={t.brandName}
              className="w-7 h-7 rounded-lg object-contain"
            />
            <div>
              <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 leading-tight">
                {t.brandName}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {badgeText}
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F4C4C] dark:text-[#E2C275]">
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span className={isRtl ? 'font-arabic text-sm font-semibold' : 'font-semibold'}>
              {prayerLabel}
            </span>
            {isBilingualDefault && payload.prayerNameAr && (
              <span dir="rtl" className="font-arabic text-sm font-semibold">
                · {payload.prayerNameAr}
              </span>
            )}
          </span>
        </div>

        <div className="px-6 py-7 text-center space-y-6">
          <div className="space-y-2.5">
            <h2
              id="prayer-checkin-question"
              dir={isArabicPrompt ? 'rtl' : modalDir}
              className={`font-bold text-slate-900 dark:text-[#E2C275] ${
                isArabicPrompt
                  ? 'font-arabic text-3xl sm:text-[2rem] leading-[1.6]'
                  : 'text-xl sm:text-2xl leading-snug'
              }`}
            >
              {questionText}
            </h2>
            {fajrPassedNotice && (
              <p
                dir={isArabicPrompt ? 'rtl' : modalDir}
                className={`inline-block rounded-lg border border-amber-400/45 bg-amber-500/12 px-3 py-1.5 text-amber-700 dark:text-amber-300 font-semibold ${
                  isArabicPrompt ? 'font-arabic text-sm leading-relaxed' : 'text-xs leading-snug'
                }`}
              >
                {fajrPassedNotice}
              </p>
            )}
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {reminderNote}
            </p>
          </div>

          <div
            dir={isArabicPrompt ? 'rtl' : modalDir}
            className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-1"
          >
            <button
              type="button"
              onClick={onAnsweredPrayed}
              className={`flex-1 min-h-[48px] px-5 py-2.5 rounded-xl bg-[#0F4C4C] hover:bg-[#0C3D3D] dark:bg-[#C8A24E] dark:hover:bg-[#D4B05E] text-white dark:text-[#070B0E] font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-sm ${
                isArabicPrompt ? 'font-arabic text-lg' : 'text-sm'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{yesLabel}</span>
            </button>

            <button
              type="button"
              onClick={onAnsweredNotYet}
              className={`sm:min-w-[112px] min-h-[48px] px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 hover:bg-slate-100 dark:bg-slate-900/70 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold transition-colors cursor-pointer ${
                isArabicPrompt ? 'font-arabic text-lg' : 'text-sm'
              }`}
            >
              {noLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
});
