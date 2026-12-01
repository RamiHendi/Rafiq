import { CheckCircle2, Clock } from 'lucide-react';
import { PrayerCheckInPayload } from '../types/prayer';

interface PrayerCheckInModalProps {
  payload: PrayerCheckInPayload | null;
  onAnsweredPrayed: () => void;
  onAnsweredNotYet: () => void;
}

export function PrayerCheckInModal({
  payload,
  onAnsweredPrayed,
  onAnsweredNotYet,
}: PrayerCheckInModalProps) {
  if (!payload) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="prayer-checkin-question"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4 select-none"
    >
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#0F161E] border border-slate-200 dark:border-[#C8A24E]/45 shadow-2xl overflow-hidden">
        <div className="px-6 pt-5 pb-4 border-b border-slate-100 dark:border-slate-800/90 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <img
              src="/assets/aistudio/Rafiq_Icon_b1df2eb7.png"
              alt="Rafiq"
              className="w-7 h-7 rounded-lg object-contain"
            />
            <div>
              <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 leading-tight">
                Rafiq
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {payload.prayerNameEn} Prayer Check-In
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F4C4C] dark:text-[#E2C275]">
            <Clock className="w-3.5 h-3.5" />
            <span className="font-arabic text-sm">{payload.prayerNameAr}</span>
          </span>
        </div>

        <div className="px-6 py-7 text-center space-y-6">
          <h2
            id="prayer-checkin-question"
            dir="rtl"
            className="font-arabic text-3xl sm:text-[2rem] font-bold text-slate-900 dark:text-[#E2C275] leading-[1.6]"
          >
            هل أديت صلاة {payload.prayerNameAr}؟
          </h2>

          <div className="flex flex-col sm:flex-row-reverse items-stretch sm:items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={onAnsweredPrayed}
              dir="rtl"
              className="flex-1 min-h-[48px] px-5 py-2.5 rounded-xl bg-[#0F4C4C] hover:bg-[#0C3D3D] dark:bg-[#C8A24E] dark:hover:bg-[#D4B05E] text-white dark:text-[#070B0E] font-arabic text-lg font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-sm"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>نعم صليت والحمد لله</span>
            </button>

            <button
              type="button"
              onClick={onAnsweredNotYet}
              dir="rtl"
              className="sm:min-w-[112px] min-h-[48px] px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 hover:bg-slate-100 dark:bg-slate-900/70 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-arabic text-lg font-bold transition-colors cursor-pointer"
            >
              لا
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
