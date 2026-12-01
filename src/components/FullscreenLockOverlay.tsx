import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Lock,
  Volume2,
} from 'lucide-react';
import {
  getSyncedAzanPhraseState,
  POST_AZAN_DUA,
  PREDEFINED_AZAN_TRACKS,
  UNLOCK_PHRASE_ARABIC,
  UNLOCK_PHRASE_ENGLISH,
} from '../data/azanTracks';
import { PRAYER_SUNNAH_GUIDE } from '../data/spiritualContent';
import { ActiveLockSession, AppSettings } from '../types/prayer';
import { AzanPlaybackSnapshot } from '../utils/azanAudioEngine';
import { formatMinutesSeconds, formatPrayerClock } from '../utils/prayerEngine';

interface FullscreenLockOverlayProps {
  session: ActiveLockSession;
  settings: AppSettings;
  isRamadanActive?: boolean;
  hijriAr: string;
  gregorianEn: string;
  playback: AzanPlaybackSnapshot;
  onUnlockConfirmed: () => void;
}

const BACKDROP_IMAGE = '/src/assets/images/sanctuary_lock_backdrop_1795831209491.jpg';

export function FullscreenLockOverlay({
  session,
  settings,
  isRamadanActive = false,
  hijriAr,
  gregorianEn,
  playback,
  onUnlockConfirmed,
}: FullscreenLockOverlayProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const [escapeAttempted, setEscapeAttempted] = useState(false);

  const isUnlocked = session.phase === 'awaiting-confirmation';
  const sunnahInfo = PRAYER_SUNNAH_GUIDE[session.prayerId];

  const activeTrackId = useMemo(() => {
    const configuredTrackId =
      session.prayerId === 'fajr' && settings.audio.useSeparateFajrAzan
        ? settings.audio.fajrTrackId
        : settings.audio.selectedTrackId;
    return playback.isPlaying && playback.trackId ? playback.trackId : configuredTrackId;
  }, [playback.isPlaying, playback.trackId, session.prayerId, settings.audio]);

  const syncedAzan = useMemo(
    () =>
      getSyncedAzanPhraseState(
        activeTrackId,
        playback.currentTime,
        playback.progress,
        playback.sourceMode,
        session.prayerId === 'fajr'
      ),
    [activeTrackId, playback.currentTime, playback.progress, playback.sourceMode, session.prayerId]
  );

  const activeTrackLabel = useMemo(() => {
    const found = PREDEFINED_AZAN_TRACKS.find((t) => t.id === activeTrackId);
    return found ? `${found.nameAr} · ${found.name}` : 'Makkah — Masjid al-Haram';
  }, [activeTrackId]);

  useEffect(() => {
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!isUnlocked) {
        if (e.key === 'Escape' || e.key === 'F11' || (e.altKey && e.key === 'F4')) {
          e.preventDefault();
          e.stopPropagation();
          setEscapeAttempted(true);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [isUnlocked]);

  const prePrayerProgressPct =
    session.totalLeadSeconds > 0
      ? Math.min(
          100,
          Math.max(
            0,
            ((session.totalLeadSeconds - session.remainingSecondsBeforeAzan) /
              session.totalLeadSeconds) *
              100
          )
        )
      : 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${session.prayerNameEn} Prayer Fullscreen Lock`}
      className="fixed inset-0 z-50 h-screen w-screen overflow-hidden bg-[#070B0E] text-[#F4F5F7] flex flex-col justify-between select-none"
    >

      {!imageFailed && (
        <img
          src={BACKDROP_IMAGE}
          alt=""
          aria-hidden="true"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setImageFailed(true)}
          className="fixed inset-0 w-full h-full object-cover opacity-35 pointer-events-none"
        />
      )}
      <div
        aria-hidden="true"
        className="fixed inset-0 bg-gradient-to-b from-[#070B0E]/85 via-[#070B0E]/75 to-[#070B0E]/95 pointer-events-none"
      />

      <div className="relative z-10 w-full max-w-5xl mx-auto px-6 sm:px-10 pt-[clamp(1rem,2.4vh,1.75rem)] pb-2 flex items-center justify-center shrink-0">
        <div className="flex flex-wrap items-center justify-center gap-2 text-xs sm:text-sm text-slate-300 tracking-wide text-center">
          <span className="font-medium text-white">{settings.location.city}</span>
          <span aria-hidden="true" className="text-slate-500">·</span>
          <span>{gregorianEn}</span>
          <span aria-hidden="true" className="text-slate-500">·</span>
          <span className="font-arabic text-base text-[#D9BA6C]">{hijriAr}</span>
        </div>
      </div>

      <main className="relative z-10 flex-1 min-h-0 flex flex-col items-center justify-center px-6 sm:px-10 py-2 text-center max-w-5xl mx-auto w-full">

        <div className="space-y-1.5">
          <p className="text-xs sm:text-sm font-medium text-slate-400 tracking-wide text-center">
            {session.phase === 'pre-prayer' &&
              `${settings.lock.leadMinutes}-Minute Pre-Prayer Screen Lock · Azan at ${formatPrayerClock(
                session.prayerTime,
                settings.timeFormat,
                settings.location.timezone
              )}`}
            {session.phase === 'azan-playing' && 'Azan in Progress'}
            {session.phase === 'awaiting-confirmation' &&
              'Azan Completed · Tap below to unlock your PC'}
          </p>

          <h2 className="font-arabic text-[clamp(3.25rem,6.8vh,5.5rem)] font-bold text-[#E2C275] leading-[1.12] tracking-normal">
            صلاة {session.prayerNameAr}
          </h2>
          <p className="text-[clamp(1.125rem,2.2vh,1.6rem)] font-semibold text-slate-100 tracking-wide">
            {session.prayerNameEn} Prayer
          </p>
        </div>

        {session.phase === 'pre-prayer' && (
          <div className="mt-[clamp(1rem,2.8vh,2rem)] w-full max-w-3xl space-y-[clamp(0.85rem,2.2vh,1.5rem)]">
            <div>
              <div className="font-mono text-[clamp(3.5rem,7.8vh,5.5rem)] font-semibold tabular-nums tracking-tight leading-none text-white">
                {formatMinutesSeconds(session.remainingSecondsBeforeAzan)}
              </div>
              <p
                className="mt-2.5 font-arabic text-[clamp(1.1rem,2.2vh,1.5rem)] text-slate-200 leading-relaxed"
                dir="rtl"
              >
                باقي حتى أذان {session.prayerNameAr} - قم بتجديد وضوئك وإستحضر نية الخشوع لله عز وجل
              </p>
            </div>

            <div className="w-full max-w-xl mx-auto h-1.5 bg-slate-800/90 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#C8A24E] transition-transform duration-300 origin-left"
                style={{ transform: `scaleX(${prePrayerProgressPct / 100})` }}
              />
            </div>

            <div className="px-6 py-[clamp(0.9rem,2vh,1.35rem)] rounded-xl bg-[#0F161E]/80 border border-slate-800/90 space-y-2 text-center">
              <p className="text-xs font-medium text-[#E2C275] tracking-wide">
                {sunnahInfo.titleAr} · Prayer Sunnah Reminder
              </p>
              <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 font-arabic text-[clamp(1.25rem,2.4vh,1.75rem)] text-white" dir="rtl">
                <span>قبل الفرض: {sunnahInfo.beforeAr}</span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span>بعد الفرض: {sunnahInfo.afterAr}</span>
              </div>
              <p className="font-arabic text-[clamp(1.05rem,2vh,1.35rem)] text-[#D9BA6C]/95 leading-relaxed" dir="rtl">
                {sunnahInfo.virtueAr}
              </p>
              <p className="text-xs sm:text-sm text-slate-400">
                {sunnahInfo.summaryEn} · {sunnahInfo.reference}
              </p>
              {isRamadanActive && (
                <p className="pt-2 border-t border-slate-800 font-arabic text-base text-[#E2C275]" dir="rtl">
                  {session.prayerId === 'isha'
                    ? 'شهر رمضان المعظم: تذكير بصلاة التراويح بعد صلاة العشاء · وورد قراءة القرآن (٤ صفحات)'
                    : 'شهر رمضان المعظم: تذكير بورد قراءة القرآن (٤ صفحات بعد هذه الصلاة لختم القرآن في رمضان)'}
                </p>
              )}
            </div>
          </div>
        )}

        {session.phase === 'azan-playing' && (
          <div className="mt-[clamp(1rem,2.6vh,1.85rem)] w-full max-w-4xl space-y-[clamp(0.85rem,2.1vh,1.45rem)]">
            <div className="inline-flex flex-wrap items-center justify-center gap-2.5 text-sm sm:text-base font-medium text-[#E2C275]">
              <Volume2 className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
              <span>Listen and repeat after the Mu&apos;adhin</span>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span className="font-arabic text-[clamp(1.15rem,2.3vh,1.6rem)] font-bold" dir="rtl">إستمع وردد وراء المؤذن</span>
            </div>

            <div className="min-h-[clamp(148px,21vh,228px)] flex flex-col items-center justify-center px-6 sm:px-10 py-[clamp(1.1rem,2.6vh,1.85rem)] rounded-2xl bg-[#0F161E]/85 border border-slate-800/90">
              <div className="flex items-center gap-2 text-xs font-mono tabular-nums text-[#E2C275]/85 mb-2">
                <span>
                  {syncedAzan.activeIndex + 1} / {syncedAzan.phrases.length}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {syncedAzan.activePhrase.isPostDua
                    ? "دعاء بعد الأذان · Post-Azan Du'a"
                    : syncedAzan.isFajrText
                      ? 'أذان الفجر · Fajr Azan'
                      : 'الأذان · Standard Azan'}
                </span>
              </div>
              <p
                className={`font-arabic font-bold text-white ${
                  syncedAzan.activePhrase.arabic.length > 65
                    ? 'text-[clamp(1.75rem,3.5vh,2.75rem)] leading-[1.65]'
                    : 'text-[clamp(2.45rem,5.6vh,4.35rem)] leading-[1.4]'
                }`}
                dir="rtl"
              >
                {syncedAzan.activePhrase.arabic}
              </p>
              <p className="mt-2.5 text-[clamp(0.95rem,1.9vh,1.3rem)] font-medium text-slate-200/90">
                {syncedAzan.activePhrase.english}
              </p>
            </div>

            <div className="max-w-2xl mx-auto space-y-2">
              <div className="w-full h-1.5 bg-slate-800/90 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#C8A24E] transition-transform duration-200 origin-left"
                  style={{ transform: `scaleX(${Math.max(0.01, playback.progress)})` }}
                />
              </div>
              <div className="flex items-center justify-between text-xs font-mono tabular-nums text-slate-400">
                <span>{formatMinutesSeconds(playback.currentTime)}</span>
                <span>
                  {playback.sourceMode === 'silent-offline'
                    ? 'Offline Visual Azan Mode (Silent)'
                    : activeTrackLabel}
                </span>
                <span>{formatMinutesSeconds(playback.duration)}</span>
              </div>
            </div>

            <div className="max-w-3xl mx-auto px-6 py-[clamp(0.75rem,1.7vh,1.1rem)] rounded-xl bg-[#0C1219]/75 border border-slate-800/80 space-y-1">
              <p className="text-xs font-medium text-[#E2C275]">
                {sunnahInfo.titleAr} · Sunnah Reminder
              </p>
              <p className="font-arabic text-[clamp(1.15rem,2.2vh,1.5rem)] text-slate-100 leading-relaxed" dir="rtl">
                {sunnahInfo.beforeAr} — {sunnahInfo.afterAr}
              </p>
              <p className="text-xs text-slate-400">{sunnahInfo.summaryEn}</p>
            </div>
          </div>
        )}

        {session.phase === 'awaiting-confirmation' && (
          <div className="mt-[clamp(0.9rem,2.4vh,1.75rem)] w-full max-w-4xl space-y-[clamp(0.75rem,1.8vh,1.2rem)]">
            <div className="inline-flex items-center gap-2 text-sm font-medium text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
              <span>Azan completed · Recite Post-Azan Du&apos;a &amp; New Supplication</span>
            </div>

            <div className="px-6 sm:px-8 py-[clamp(1rem,2.2vh,1.5rem)] rounded-2xl bg-[#101822]/90 border border-[#C8A24E]/50 space-y-2">
              <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-medium text-[#E2C275]">
                <span className="font-arabic text-base font-bold">دعاء جديد</span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span className="font-arabic text-sm text-slate-200">{session.newDua.titleAr}</span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span>{session.prayerNameEn}</span>
              </div>
              <p
                className="font-arabic text-[clamp(1.6rem,3.3vh,2.5rem)] font-bold text-white leading-[1.75]"
                dir="rtl"
              >
                {session.newDua.arabic}
              </p>
              <p className="text-[clamp(0.875rem,1.6vh,1.05rem)] text-slate-300 leading-relaxed">
                {session.newDua.english}
              </p>
              <p className="text-xs text-slate-500">{session.newDua.reference}</p>
            </div>

            <div className="px-6 py-[clamp(0.75rem,1.6vh,1.1rem)] rounded-xl bg-[#0C1219]/75 border border-slate-800/80 space-y-1">
              <p className="text-xs text-slate-400">دعاء بعد الأذان · Post-Azan Du&apos;a</p>
              <p
                className="font-arabic text-[clamp(1.1rem,2.1vh,1.5rem)] text-slate-200 leading-[1.7]"
                dir="rtl"
              >
                {POST_AZAN_DUA.arabic}
              </p>
            </div>
          </div>
        )}

        <div className="mt-[clamp(1.1rem,3vh,2.25rem)] w-full max-w-lg space-y-2.5 shrink-0">
          <button
            type="button"
            disabled={!isUnlocked}
            onClick={onUnlockConfirmed}
            className={`w-full min-h-[64px] px-8 py-3.5 rounded-xl transition-all duration-200 flex flex-col items-center justify-center gap-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A24E] ${
              isUnlocked
                ? 'bg-[#C8A24E] hover:bg-[#D4B05E] text-[#070B0E] cursor-pointer shadow-lg shadow-[#C8A24E]/15'
                : 'bg-[#101720]/90 border border-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            <span
              className={`font-arabic text-2xl sm:text-3xl font-bold leading-snug ${
                isUnlocked ? 'text-[#070B0E]' : 'text-slate-500'
              }`}
              dir="rtl"
            >
              {UNLOCK_PHRASE_ARABIC}
            </span>
            <span
              className={`text-xs font-medium ${
                isUnlocked ? 'text-[#070B0E]/80' : 'text-slate-500'
              }`}
            >
              {isUnlocked ? UNLOCK_PHRASE_ENGLISH : 'Unlocks automatically when the Azan finishes'}
            </span>
          </button>

          {!isUnlocked && (
            <div className="flex items-center justify-center gap-2 text-xs text-slate-400">
              <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span>
                {escapeAttempted
                  ? 'Screen remains locked until the Azan completes.'
                  : 'Workstation locked · Button activates immediately after Azan'}
              </span>
            </div>
          )}
        </div>
      </main>

      <footer className="relative z-10 w-full max-w-5xl mx-auto px-6 sm:px-10 pb-[clamp(0.85rem,2vh,1.5rem)] pt-2 flex items-center justify-between text-xs text-slate-500 shrink-0">
        <div className="flex items-center gap-2">
          <img
            src="/assets/aistudio/Rafiq_Icon_b1df2eb7.png"
            alt="Rafiq"
            className="w-5 h-5 rounded object-contain opacity-90"
          />
          <span>Rafiq</span>
        </div>
        <span className="font-mono tabular-nums">
          {settings.location.latitude.toFixed(4)}°, {settings.location.longitude.toFixed(4)}°
        </span>
      </footer>
    </div>
  );
}
