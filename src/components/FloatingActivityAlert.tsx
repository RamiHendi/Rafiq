import { Cpu, Film, Gamepad2, VolumeX, X } from 'lucide-react';
import { useI18n } from '../i18n/LanguageContext';
import { FloatingEarlyAlertPayload } from '../types/prayer';

interface FloatingActivityAlertProps {
  alert: FloatingEarlyAlertPayload | null;
  onDismiss: () => void;
}

const CATEGORY_ICONS = {
  game: Gamepad2,
  movie: Film,
  render: Cpu,
} as const;

export function FloatingActivityAlert({ alert, onDismiss }: FloatingActivityAlertProps) {
  const { dir, isRtl, t, format, formatDigits } = useI18n();

  if (!alert) return null;

  const Icon = CATEGORY_ICONS[alert.activityCategory];
  const titleText =
    alert.titleText ??
    (alert.activityCategory === 'game'
      ? t.gadget.gamingReminderTitle
      : alert.activityCategory === 'movie'
        ? t.gadget.movieReminderTitle
        : t.gadget.renderReminderTitle);

  const bodyText =
    alert.bodyText ??
    format(t.gadget.reminderBody, {
      prayer: isRtl ? alert.prayerNameAr : alert.prayerNameEn,
      mins: alert.minutesUntilLock,
      lockClock: alert.lockClock,
    });

  return (
    <div
      role="status"
      aria-live="polite"
      dir={alert.dir ?? dir}
      className="fixed top-4 end-4 z-50 w-[388px] max-w-[calc(100vw-2rem)] rounded-2xl bg-gradient-to-br from-[#0B121A]/97 to-[#0E1E22]/97 border border-[#C8A24E]/45 shadow-2xl shadow-black/40 text-white p-4 space-y-3"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/assets/aistudio/Rafiq_Icon_b1df2eb7.png"
            alt={t.brandName}
            className="w-7 h-7 rounded-lg object-contain shrink-0"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#E2C275]">
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{titleText}</span>
            </div>
            <p className="text-[11px] text-slate-400 truncate" dir="ltr">
              {alert.appName}
              {alert.gpuLoadPct > 0 ? ` · ${formatDigits(Math.round(alert.gpuLoadPct))}%` : ''}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          aria-label={alert.dismissLabel ?? t.gadget.dismissReminder}
          className="h-7 w-7 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors shrink-0 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="rounded-xl bg-slate-950/55 border border-slate-800/90 px-3.5 py-2.5 space-y-1.5">
        <p className="text-xs sm:text-sm text-slate-100 leading-relaxed">{bodyText}</p>
        <div className="flex items-center justify-between pt-1 text-[11px] font-mono tabular-nums text-slate-400">
          <span>{format(t.gadget.lockStartsAt, { time: formatDigits(alert.lockClock) })}</span>
          <span dir="ltr">{formatDigits(alert.prayerClock)}</span>
        </div>
      </div>

      {alert.pauseMediaEnabled && (
        <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
          <VolumeX className="w-3.5 h-3.5 text-[#E2C275] shrink-0" />
          <span className="truncate">
            {alert.pauseMediaText ?? t.gadget.pauseMediaActive}
          </span>
        </div>
      )}
    </div>
  );
}
