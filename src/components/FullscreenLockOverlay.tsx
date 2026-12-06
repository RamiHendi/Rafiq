import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Lock,
  Volume2,
} from 'lucide-react';
import {
  getSyncedAzanPhraseState,
  PREDEFINED_AZAN_TRACKS,
} from '../data/azanTracks';
import { getDictionary, useI18n } from '../i18n/LanguageContext';
import {
  localizeAzanPhrase,
  localizeAzanTrack,
  localizeSingleDua,
} from '../i18n/spiritualLocales';
import { ActiveLockSession, AppSettings } from '../types/prayer';
import { AzanPlaybackSnapshot } from '../utils/azanAudioEngine';
import { formatMinutesSeconds } from '../utils/prayerEngine';

interface FullscreenLockOverlayProps {
  session: ActiveLockSession;
  settings: AppSettings;
  isRamadanActive?: boolean;
  hijriAr?: string;
  gregorianEn?: string;
  playback: AzanPlaybackSnapshot;
  onUnlockConfirmed: () => void;
}

const BACKDROP_IMAGE = '/src/assets/images/sanctuary_lock_backdrop_1795831209491.jpg';

export function FullscreenLockOverlay({
  session,
  settings,
  isRamadanActive = false,
  hijriAr,
  playback,
  onUnlockConfirmed,
}: FullscreenLockOverlayProps) {
  const {
    lang,
    dir,
    isRtl,
    isBilingualDefault,
    t,
    format,
    formatDigits,
    getPrayerName,
    getPrayerTitle,
    localizeCity,
    formatHijriDate,
    formatGregorianDate,
    formatClock,
  } = useI18n();
  const [imageFailed, setImageFailed] = useState(false);

  const isUnlocked = session.phase === 'awaiting-confirmation';
  const sunnahInfo = t.sunnahGuides[session.prayerId];
  const arDict = useMemo(() => getDictionary('ar'), []);
  const arSunnahInfo = arDict.sunnahGuides[session.prayerId];
  const prayerName = getPrayerName(session.prayerId);
  const prayerTitle = getPrayerTitle(session.prayerId);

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

  const activePhraseText = useMemo(
    () => localizeAzanPhrase(syncedAzan.activePhrase, lang),
    [syncedAzan.activePhrase, lang]
  );

  const activeTrackLabel = useMemo(() => {
    const found = PREDEFINED_AZAN_TRACKS.find((tr) => tr.id === activeTrackId);
    if (!found) return t.azanAudio.title;
    const locName = localizeAzanTrack(found, lang).name;
    return isBilingualDefault && found.nameAr ? `${locName} · ${found.nameAr}` : locName;
  }, [activeTrackId, isBilingualDefault, lang, t.azanAudio.title]);

  const localizedNewDua = useMemo(
    () => localizeSingleDua(session.newDua, lang),
    [session.newDua, lang]
  );

  const headerHijri = useMemo(
    () => formatHijriDate(session.prayerTime),
    [formatHijriDate, session.prayerTime]
  );

  const headerGregorian = useMemo(
    () => formatGregorianDate(session.prayerTime),
    [formatGregorianDate, session.prayerTime]
  );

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

  const duaLengthMetrics = useMemo(() => {
    const arLen = localizedNewDua.arabicText?.length ?? 0;
    const textLen = localizedNewDua.text.length;
    const combinedLen = isBilingualDefault ? arLen + textLen : textLen;
    const isVeryLong = isBilingualDefault
      ? combinedLen > 700 || arLen > 340 || textLen > 420
      : isRtl
        ? textLen > 360
        : textLen > 420;
    const isLong =
      !isVeryLong &&
      (isBilingualDefault
        ? combinedLen > 400 || arLen > 210 || textLen > 250
        : isRtl
          ? textLen > 200
          : textLen > 240);
    const isMedium =
      !isVeryLong &&
      !isLong &&
      (isBilingualDefault ? combinedLen > 220 : textLen > 140);

    const containerWidthClass =
      isVeryLong || isLong
        ? 'max-w-[min(96vw,1600px)]'
        : isMedium
          ? 'max-w-6xl'
          : 'max-w-4xl';

    return {
      isVeryLong,
      isLong,
      containerWidthClass,
    };
  }, [isBilingualDefault, isRtl, localizedNewDua.arabicText, localizedNewDua.text]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${prayerTitle} — ${t.lockOverlay.lockBadge}`}
      dir={dir}
      className="fixed inset-0 z-50 h-screen w-screen overflow-hidden bg-[#070B0E] text-[#F4F5F7] flex flex-col select-none"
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

      {/* Fixed Top Meta Header */}
      <header className="relative z-10 w-full max-w-6xl mx-auto px-6 sm:px-10 pt-[clamp(0.85rem,2.1vh,1.5rem)] pb-2 flex items-center justify-center shrink-0">
        <div className="flex flex-wrap items-center justify-center gap-2 text-xs sm:text-sm text-slate-300 tracking-wide text-center">
          <span className="font-medium text-white">{localizeCity(settings.location.city)}</span>
          <span aria-hidden="true" className="text-slate-500">·</span>
          <span>{headerGregorian}</span>
          <span aria-hidden="true" className="text-slate-500">·</span>
          <span className={`text-[#D9BA6C] ${isRtl ? 'font-arabic text-base' : 'font-medium'}`}>
            {headerHijri}
          </span>
          {isBilingualDefault && hijriAr && (
            <>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span dir="rtl" className="font-arabic text-base text-[#D9BA6C]">
                {hijriAr}
              </span>
            </>
          )}
        </div>
      </header>

      {/* Fixed Prayer Title Band — pinned in place regardless of phase or Dua length */}
      <div className="relative z-10 w-full max-w-5xl mx-auto px-6 sm:px-10 pt-[clamp(0.4rem,1.4vh,1rem)] pb-[clamp(0.4rem,1.2vh,0.85rem)] text-center shrink-0 space-y-1">
        <p className="text-xs sm:text-sm font-medium text-slate-400 tracking-wide text-center">
          {session.phase === 'pre-prayer' && (
            <>
              {t.lockOverlay.phasePrePrayer} · {t.lockOverlay.scheduledTime}{' '}
              <span dir="ltr">
                {formatClock(
                  session.prayerTime,
                  settings.timeFormat,
                  settings.location.timezone
                )}
              </span>
            </>
          )}
          {session.phase === 'azan-playing' && t.lockOverlay.phaseAzanPlaying}
          {session.phase === 'awaiting-confirmation' && t.lockOverlay.phaseAwaitingConfirm}
        </p>

        {isBilingualDefault ? (
          <div className="space-y-0.5">
            <h2
              dir="rtl"
              className="font-arabic font-bold text-[#E2C275] leading-[1.12] text-[clamp(2.5rem,5.4vh,4.5rem)]"
            >
              صلاة {session.prayerNameAr}
            </h2>
            <p className="text-sm sm:text-base font-medium text-slate-300 tracking-wide">
              {prayerTitle}
            </p>
          </div>
        ) : (
          <h2
            className={`font-bold text-[#E2C275] leading-[1.12] tracking-normal ${
              isRtl
                ? 'font-arabic text-[clamp(2.75rem,5.8vh,4.75rem)]'
                : 'text-[clamp(2.25rem,5vh,4rem)]'
            }`}
          >
            {prayerTitle}
          </h2>
        )}
      </div>

      {/* Dedicated Flexible Middle Stage — expands horizontally so static elements never shift */}
      <main className="relative z-10 flex-1 min-h-0 w-full flex flex-col items-center justify-center px-4 sm:px-8 lg:px-10 py-1 text-center overflow-hidden">
        {session.phase === 'pre-prayer' && (
          <div className="w-full max-w-3xl max-h-full flex flex-col items-center justify-center gap-[clamp(0.75rem,2vh,1.35rem)]">
            <div>
              <div
                dir="ltr"
                className="font-mono text-[clamp(3.25rem,7.2vh,5.25rem)] font-semibold tabular-nums tracking-tight leading-none text-white"
              >
                {formatDigits(formatMinutesSeconds(session.remainingSecondsBeforeAzan))}
              </div>
              {isBilingualDefault ? (
                <div className="mt-2 space-y-1 max-w-2xl mx-auto">
                  <p
                    dir="rtl"
                    className="font-arabic text-[clamp(1.1rem,2.2vh,1.5rem)] text-slate-100 leading-relaxed"
                  >
                    باقٍ حتى أذان {session.prayerNameAr} — قم بتجديد وضوئك واستحضر نية الخشوع لله عز وجل
                  </p>
                  <p className="text-xs sm:text-sm text-slate-400">
                    {t.lockOverlay.prepareHint}
                  </p>
                </div>
              ) : (
                <p
                  className={`mt-2 text-slate-200 leading-relaxed max-w-2xl mx-auto ${
                    isRtl
                      ? 'font-arabic text-[clamp(1.1rem,2.2vh,1.5rem)]'
                      : 'text-[clamp(0.95rem,1.9vh,1.25rem)]'
                  }`}
                >
                  {t.lockOverlay.prepareHint}
                </p>
              )}
            </div>

            <div className="w-full max-w-xl mx-auto h-1.5 bg-slate-800/90 rounded-full overflow-hidden shrink-0">
              <div
                className="h-full bg-[#C8A24E] transition-transform duration-300 origin-left rtl:origin-right"
                style={{ transform: `scaleX(${prePrayerProgressPct / 100})` }}
              />
            </div>

            <div className="w-full px-6 py-[clamp(0.8rem,1.8vh,1.25rem)] rounded-xl bg-[#0F161E]/80 border border-slate-800/90 space-y-1.5 text-center">
              <p className="text-xs font-medium text-[#E2C275] tracking-wide">
                {sunnahInfo.title} · {t.lockOverlay.sunnahTitle}
              </p>
              <div
                className={`flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-white ${
                  isRtl
                    ? 'font-arabic text-[clamp(1.15rem,2.2vh,1.55rem)]'
                    : 'text-[clamp(0.9rem,1.7vh,1.1rem)] font-medium'
                }`}
              >
                <span>
                  {t.lockOverlay.sunnahBefore}: {sunnahInfo.before}
                </span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span>
                  {t.lockOverlay.sunnahAfter}: {sunnahInfo.after}
                </span>
              </div>
              {isBilingualDefault && arSunnahInfo?.virtue && (
                <p
                  dir="rtl"
                  className="font-arabic text-[clamp(1rem,2vh,1.3rem)] text-[#E2C275] leading-relaxed"
                >
                  {arSunnahInfo.virtue}
                </p>
              )}
              <p
                className={`text-[#D9BA6C]/95 leading-relaxed ${
                  isRtl
                    ? 'font-arabic text-[clamp(1rem,2vh,1.3rem)]'
                    : 'text-xs sm:text-sm italic'
                }`}
              >
                {sunnahInfo.virtue}
              </p>
              <p className="text-xs text-slate-400">{sunnahInfo.reference}</p>
              {isRamadanActive && (
                <p className="pt-2 border-t border-slate-800 text-xs sm:text-sm text-[#E2C275]">
                  {t.ramadan.activeTag} ·{' '}
                  {session.prayerId === 'isha'
                    ? t.ramadan.taraweehReminderTitle
                    : t.ramadan.bestQuranTimes}
                </p>
              )}
            </div>
          </div>
        )}

        {session.phase === 'azan-playing' && (
          <div className="w-full max-w-5xl max-h-full flex flex-col items-center justify-center gap-[clamp(0.75rem,1.9vh,1.35rem)]">
            <div className="inline-flex flex-wrap items-center justify-center gap-2.5 text-sm sm:text-base font-medium text-[#E2C275] shrink-0">
              <Volume2 className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
              <span className={isBilingualDefault ? 'font-arabic text-base sm:text-lg' : ''}>
                {t.lockOverlay.azanProgressHint}
              </span>
            </div>

            <div className="w-full min-h-[clamp(140px,20vh,220px)] flex flex-col items-center justify-center px-6 sm:px-10 py-[clamp(1rem,2.4vh,1.75rem)] rounded-2xl bg-[#0F161E]/85 border border-slate-800/90 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-mono tabular-nums text-[#E2C275]/85">
                <span dir="ltr">
                  {formatDigits(`${syncedAzan.activeIndex + 1} / ${syncedAzan.phrases.length}`)}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {syncedAzan.activePhrase.isPostDua
                    ? t.lockOverlay.postAzanDuaHeader
                    : t.lockOverlay.azanLiveHeader}
                </span>
              </div>
              {isBilingualDefault ? (
                <>
                  <p
                    dir="rtl"
                    className={`font-arabic font-bold text-white max-w-4xl text-center ${
                      syncedAzan.activePhrase.arabic.length > 65
                        ? 'text-[clamp(1.45rem,2.9vh,2.2rem)] leading-[1.65]'
                        : 'text-[clamp(2.2rem,4.8vh,3.75rem)] leading-[1.4]'
                    }`}
                  >
                    {syncedAzan.activePhrase.arabic}
                  </p>
                  <p className="text-xs sm:text-base text-slate-300 max-w-3xl leading-relaxed">
                    {syncedAzan.activePhrase.english}
                  </p>
                </>
              ) : (
                <p
                  dir={dir}
                  className={`font-bold text-white max-w-4xl ${
                    isRtl
                      ? `font-arabic ${
                          activePhraseText.length > 65
                            ? 'text-[clamp(1.6rem,3.1vh,2.45rem)] leading-[1.65]'
                            : 'text-[clamp(2.3rem,5.2vh,4rem)] leading-[1.4]'
                        }`
                      : activePhraseText.length > 85
                        ? 'text-[clamp(1.1rem,2.2vh,1.65rem)] leading-relaxed'
                        : 'text-[clamp(1.6rem,3.5vh,2.65rem)] leading-snug'
                  }`}
                >
                  {activePhraseText}
                </p>
              )}
            </div>

            <div className="w-full max-w-2xl mx-auto space-y-2 shrink-0">
              <div className="w-full h-1.5 bg-slate-800/90 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#C8A24E] transition-transform duration-200 origin-left rtl:origin-right"
                  style={{ transform: `scaleX(${Math.max(0.01, playback.progress)})` }}
                />
              </div>
              <div className="flex items-center justify-between text-xs font-mono tabular-nums text-slate-400">
                <span dir="ltr">{formatDigits(formatMinutesSeconds(playback.currentTime))}</span>
                <span className="truncate px-3">{activeTrackLabel}</span>
                <span dir="ltr">{formatDigits(formatMinutesSeconds(playback.duration))}</span>
              </div>
            </div>

            <div className="w-full max-w-3xl mx-auto px-6 py-[clamp(0.7rem,1.5vh,1rem)] rounded-xl bg-[#0C1219]/75 border border-slate-800/80 space-y-1 shrink-0">
              <p className="text-xs font-medium text-[#E2C275]">
                {sunnahInfo.title} · {t.lockOverlay.sunnahTitle}
              </p>
              <p
                className={`text-slate-100 leading-relaxed ${
                  isRtl ? 'font-arabic text-[clamp(1.05rem,2vh,1.4rem)]' : 'text-sm'
                }`}
              >
                {sunnahInfo.summary}
              </p>
            </div>
          </div>
        )}

        {session.phase === 'awaiting-confirmation' && (
          <div
            className={`w-full ${duaLengthMetrics.containerWidthClass} max-h-full flex flex-col items-center justify-center gap-[clamp(0.55rem,1.4vh,1rem)] transition-[max-width] duration-200`}
          >
            <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-emerald-400 shrink-0">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{t.lockOverlay.confirmedReadyHint}</span>
            </div>

            <div
              className={`w-full min-h-0 overflow-y-auto px-5 sm:px-8 lg:px-10 ${
                duaLengthMetrics.isVeryLong
                  ? 'py-[clamp(0.7rem,1.5vh,1.1rem)] space-y-1.5'
                  : 'py-[clamp(0.85rem,1.9vh,1.35rem)] space-y-2'
              } rounded-2xl bg-[#101822]/90 border border-[#C8A24E]/50`}
            >
              <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-medium text-[#E2C275]">
                <span>{t.lockOverlay.duaTitle}</span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span className="text-slate-200">{localizedNewDua.title}</span>
                {isBilingualDefault && localizedNewDua.arabicTitle && (
                  <>
                    <span aria-hidden="true" className="text-slate-600">·</span>
                    <span dir="rtl" className="font-arabic text-sm text-[#E2C275]">
                      {localizedNewDua.arabicTitle}
                    </span>
                  </>
                )}
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span>{prayerName}</span>
              </div>

              {isBilingualDefault && localizedNewDua.arabicText ? (
                <>
                  <p
                    dir="rtl"
                    className={`font-arabic font-bold text-white text-center w-full ${
                      duaLengthMetrics.isVeryLong
                        ? 'text-[clamp(1.05rem,2.05vh,1.45rem)] leading-[1.6]'
                        : duaLengthMetrics.isLong
                          ? 'text-[clamp(1.2rem,2.35vh,1.7rem)] leading-[1.65]'
                          : 'text-[clamp(1.4rem,2.8vh,2.1rem)] leading-[1.72]'
                    }`}
                  >
                    {localizedNewDua.arabicText}
                  </p>
                  <p
                    className={`text-slate-300 w-full ${
                      duaLengthMetrics.isVeryLong
                        ? 'text-[clamp(0.75rem,1.4vh,0.92rem)] leading-snug'
                        : duaLengthMetrics.isLong
                          ? 'text-[clamp(0.8rem,1.5vh,0.98rem)] leading-relaxed'
                          : 'text-xs sm:text-sm leading-relaxed'
                    }`}
                  >
                    {localizedNewDua.text}
                  </p>
                </>
              ) : (
                <p
                  dir={dir}
                  className={`font-bold text-white w-full ${
                    isRtl
                      ? `font-arabic ${
                          duaLengthMetrics.isVeryLong
                            ? 'text-[clamp(1.15rem,2.25vh,1.6rem)] leading-[1.62]'
                            : duaLengthMetrics.isLong
                              ? 'text-[clamp(1.3rem,2.6vh,1.9rem)] leading-[1.68]'
                              : 'text-[clamp(1.5rem,3vh,2.25rem)] leading-[1.75]'
                        }`
                      : duaLengthMetrics.isVeryLong
                        ? 'text-[clamp(0.86rem,1.65vh,1.12rem)] leading-snug'
                        : duaLengthMetrics.isLong
                          ? 'text-[clamp(0.95rem,1.85vh,1.28rem)] leading-relaxed'
                          : 'text-[clamp(1.05rem,2.1vh,1.5rem)] leading-relaxed'
                  }`}
                >
                  {localizedNewDua.text}
                </p>
              )}

              <p className="text-xs text-slate-400">{localizedNewDua.reference}</p>
            </div>

            <div className="w-full px-5 sm:px-8 py-[clamp(0.6rem,1.35vh,0.95rem)] rounded-xl bg-[#0C1219]/75 border border-slate-800/80 space-y-1 shrink-0">
              <p className="text-xs text-slate-400">{t.lockOverlay.postAzanDuaHeader}</p>
              {isBilingualDefault ? (
                <>
                  <p
                    dir="rtl"
                    className="font-arabic text-[clamp(0.95rem,1.8vh,1.25rem)] text-[#E2C275]/95 leading-[1.6] text-center"
                  >
                    {arDict.azanPhrases.postDuaStandard}
                  </p>
                  <p className="text-[11px] sm:text-xs text-slate-300 leading-relaxed">
                    {t.azanPhrases.postDuaStandard}
                  </p>
                </>
              ) : (
                <p
                  dir={dir}
                  className={`text-slate-200 ${
                    isRtl
                      ? 'font-arabic text-[clamp(1rem,1.9vh,1.35rem)] leading-[1.65]'
                      : 'text-xs sm:text-sm leading-relaxed'
                  }`}
                >
                  {t.azanPhrases.postDuaStandard}
                </p>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Fixed Unlock Action Zone — never shifts vertically */}
      <div className="relative z-10 w-full max-w-lg mx-auto px-6 pt-[clamp(0.6rem,1.6vh,1.15rem)] pb-[clamp(0.4rem,1vh,0.75rem)] space-y-2 shrink-0 text-center">
        <button
          type="button"
          disabled={!isUnlocked}
          onClick={onUnlockConfirmed}
          className={`w-full min-h-[64px] px-8 py-3 rounded-xl transition-all duration-200 flex flex-col items-center justify-center gap-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A24E] ${
            isUnlocked
              ? 'bg-[#C8A24E] hover:bg-[#D4B05E] text-[#070B0E] cursor-pointer shadow-lg shadow-[#C8A24E]/15'
              : 'bg-[#101720]/90 border border-slate-800 text-slate-500 cursor-not-allowed'
          }`}
        >
          <span
            dir={isRtl || isBilingualDefault ? 'rtl' : dir}
            className={`font-bold leading-snug ${
              isRtl || isBilingualDefault
                ? 'font-arabic text-2xl sm:text-3xl'
                : 'text-base sm:text-lg'
            } ${isUnlocked ? 'text-[#070B0E]' : 'text-slate-500'}`}
          >
            {t.lockOverlay.unlockButtonLabel}
          </span>
          <span
            className={`text-xs font-medium ${
              isUnlocked ? 'text-[#070B0E]/80' : 'text-slate-500'
            }`}
          >
            {isUnlocked ? t.lockOverlay.unlockSubtext : t.lockOverlay.waitingUnlockNote}
          </span>
        </button>

        <div className="min-h-[18px] flex items-center justify-center gap-2 text-xs text-slate-400">
          {!isUnlocked && (
            <>
              <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span>{format(t.lockOverlay.waitingUnlockNote)}</span>
            </>
          )}
        </div>
      </div>

      {/* Fixed Bottom Footer */}
      <footer className="relative z-10 w-full max-w-6xl mx-auto px-6 sm:px-10 pb-[clamp(0.75rem,1.8vh,1.25rem)] pt-1 flex items-center justify-between text-xs text-slate-500 shrink-0">
        <div className="flex items-center gap-2">
          <img
            src="/assets/aistudio/Rafiq_Icon_b1df2eb7.png"
            alt={t.brandName}
            className="w-5 h-5 rounded object-contain opacity-90"
          />
          <span>{t.brandName}</span>
        </div>
        <span className="font-mono tabular-nums" dir="ltr">
          {formatDigits(settings.location.latitude.toFixed(4))}°, {formatDigits(settings.location.longitude.toFixed(4))}°
        </span>
      </footer>
    </div>
  );
}
