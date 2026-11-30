import { Cpu, Film, Gamepad2, VolumeX, X } from 'lucide-react';
import { FloatingEarlyAlertPayload } from '../types/prayer';

interface FloatingActivityAlertProps {
  alert: FloatingEarlyAlertPayload | null;
  onDismiss: () => void;
}

const CATEGORY_META = {
  game: {
    labelEn: 'Fullscreen Game Detected',
    labelAr: 'تم اكتشاف لعبة بملء الشاشة',
    hint: 'Save your game progress before screen lock starts.',
    Icon: Gamepad2,
  },
  movie: {
    labelEn: 'Fullscreen Movie / Video Detected',
    labelAr: 'تم اكتشاف فيديو أو فيلم بملء الشاشة',
    hint: 'Active video will pause automatically right before lock.',
    Icon: Film,
  },
  render: {
    labelEn: '3D / Video Render Detected',
    labelAr: 'تم اكتشاف عملية رندر نشطة',
    hint: 'Save your project or prepare your render queue before lock.',
    Icon: Cpu,
  },
} as const;

export function FloatingActivityAlert({ alert, onDismiss }: FloatingActivityAlertProps) {
  if (!alert) return null;

  const meta = CATEGORY_META[alert.activityCategory];
  const Icon = meta.Icon;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-4 right-4 z-50 w-[388px] max-w-[calc(100vw-2rem)] rounded-2xl bg-gradient-to-br from-[#0B121A]/97 to-[#0E1E22]/97 border border-[#C8A24E]/45 shadow-2xl shadow-black/40 text-white p-4 space-y-3"
    >

      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/assets/aistudio/Rafiq_Icon_b1df2eb7.png"
            alt="Rafiq"
            className="w-7 h-7 rounded-lg object-contain shrink-0"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#E2C275]">
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{meta.labelEn}</span>
            </div>
            <p className="text-[11px] text-slate-400 truncate">
              {alert.appName}
              {alert.gpuLoadPct > 0 ? ` · GPU ${Math.round(alert.gpuLoadPct)}%` : ''}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss early prayer reminder"
          className="h-7 w-7 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="rounded-xl bg-slate-950/55 border border-slate-800/90 px-3.5 py-2.5 space-y-1">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-xs font-semibold text-white">
            {alert.minutesUntilLock <= 10 ? 'Final reminder: ' : ''}Screen lock in {alert.minutesUntilLock} min · {alert.prayerNameEn}
          </span>
          <span className="font-arabic text-lg font-bold text-[#E2C275] leading-none" dir="rtl">
            صلاة {alert.prayerNameAr}
          </span>
        </div>
        <p className="font-arabic text-sm text-slate-200 leading-relaxed" dir="rtl">
          {alert.minutesUntilLock <= 10
            ? `تنبيه أخير: سيبدأ القفل التلقائي للشاشة خلال ${alert.minutesUntilLock} دقائق · احفظ عملك أو لعبتك الآن`
            : `تنبيه مبكر: سيبدأ القفل التلقائي للشاشة خلال ${alert.minutesUntilLock} دقيقة · احفظ عملك أو لعبتك`}
        </p>
        <div className="flex items-center justify-between pt-1 text-[11px] font-mono tabular-nums text-slate-400">
          <span>Lock at {alert.lockClock}</span>
          <span>Azan at {alert.prayerClock}</span>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
        <span className="inline-flex items-center gap-1.5 truncate">
          {alert.pauseMediaEnabled && <VolumeX className="w-3.5 h-3.5 text-[#E2C275] shrink-0" />}
          <span className="truncate">
            {alert.pauseMediaEnabled
              ? 'Active video/audio pauses automatically before lock'
              : meta.hint}
          </span>
        </span>
      </div>
    </div>
  );
}
