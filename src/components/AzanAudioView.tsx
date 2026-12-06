import { useMemo, useState } from 'react';
import {
  Check,
  Play,
  Search,
  Square,
  Star,
  Sunrise,
  Trash2,
  Volume2,
} from 'lucide-react';
import {
  AzanRegion,
  AzanTrack,
  getSyncedAzanPhraseState,
  PREDEFINED_AZAN_TRACKS,
} from '../data/azanTracks';
import { useI18n } from '../i18n/LanguageContext';
import { localizeAzanPhrase, localizeAzanTrack } from '../i18n/spiritualLocales';
import { AppSettings } from '../types/prayer';
import { AzanPlaybackSnapshot } from '../utils/azanAudioEngine';
import { formatMinutesSeconds } from '../utils/prayerEngine';

interface AzanAudioViewProps {
  settings: AppSettings;
  playback: AzanPlaybackSnapshot;
  onUpdateSettings: (updater: (prev: AppSettings) => AppSettings) => void;
  onPreviewTrack: (trackId: string) => void;
  onStopPreview: () => void;
  onVolumeChange: (vol: number) => void;
}

export function AzanAudioView({
  settings,
  playback,
  onUpdateSettings,
  onPreviewTrack,
  onStopPreview,
  onVolumeChange,
}: AzanAudioViewProps) {
  const { lang, dir, isRtl, isBilingualDefault, t, format, formatDigits } = useI18n();
  const [regionFilter, setRegionFilter] = useState<AzanRegion | 'all' | 'favorites'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const favoriteIds = settings.audio.favoriteTrackIds ?? [];
  const favoriteSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);

  const favoriteTracks = useMemo(
    () =>
      favoriteIds
        .map((id) => PREDEFINED_AZAN_TRACKS.find((tr) => tr.id === id))
        .filter((tr): tr is AzanTrack => Boolean(tr)),
    [favoriteIds]
  );

  const fajrTracks = useMemo(
    () => PREDEFINED_AZAN_TRACKS.filter((tr) => Boolean(tr.isFajrVariant)),
    []
  );

  const regionLabels: Record<AzanRegion | 'all' | 'favorites', string> = {
    all: t.azanAudio.regionAll,
    favorites: t.azanAudio.regionFavorites,
    haramain: t.azanAudio.regionHaramain,
    egypt: t.azanAudio.regionEgypt,
    gulf: t.azanAudio.regionGulf,
    levant: t.azanAudio.regionLevant,
    global: t.azanAudio.regionGlobal,
    fajr: t.azanAudio.regionFajr,
  };

  const regionCounts = useMemo(() => {
    const counts: Record<AzanRegion | 'all' | 'favorites', number> = {
      all: PREDEFINED_AZAN_TRACKS.length,
      favorites: favoriteTracks.length,
      haramain: 0,
      egypt: 0,
      gulf: 0,
      levant: 0,
      global: 0,
      fajr: 0,
    };
    for (const tr of PREDEFINED_AZAN_TRACKS) {
      counts[tr.region] += 1;
      if (tr.isFajrVariant && tr.region !== 'fajr') {
        counts.fajr += 1;
      }
    }
    return counts;
  }, [favoriteTracks.length]);

  const filteredTracks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return PREDEFINED_AZAN_TRACKS.filter((tr) => {
      if (regionFilter === 'favorites' && !favoriteSet.has(tr.id)) return false;
      if (regionFilter === 'fajr' && tr.region !== 'fajr' && !tr.isFajrVariant) {
        return false;
      }
      if (
        regionFilter !== 'all' &&
        regionFilter !== 'favorites' &&
        regionFilter !== 'fajr' &&
        tr.region !== regionFilter
      ) {
        return false;
      }
      if (!q) return true;
      const loc = localizeAzanTrack(tr, lang);
      return (
        loc.name.toLowerCase().includes(q) ||
        loc.reciter.toLowerCase().includes(q) ||
        loc.origin.toLowerCase().includes(q) ||
        loc.maqam.toLowerCase().includes(q) ||
        tr.name.toLowerCase().includes(q) ||
        tr.nameAr.toLowerCase().includes(q)
      );
    });
  }, [favoriteSet, regionFilter, searchQuery, lang]);

  const syncedPreview = useMemo(() => {
    if (!playback.isPlaying || !playback.trackId) return null;
    return getSyncedAzanPhraseState(
      playback.trackId,
      playback.currentTime,
      playback.progress,
      playback.sourceMode,
      false
    );
  }, [
    playback.isPlaying,
    playback.trackId,
    playback.currentTime,
    playback.progress,
    playback.sourceMode,
  ]);

  const toggleFavorite = (trackId: string) => {
    onUpdateSettings((prev) => {
      const current = prev.audio.favoriteTrackIds ?? [];
      const exists = current.includes(trackId);
      const next = exists
        ? current.filter((id) => id !== trackId)
        : [trackId, ...current];
      return {
        ...prev,
        audio: {
          ...prev.audio,
          favoriteTrackIds: next,
        },
      };
    });
  };

  const clearFavorites = () => {
    onUpdateSettings((prev) => ({
      ...prev,
      audio: {
        ...prev.audio,
        favoriteTrackIds: [],
      },
    }));
  };

  const selectTrack = (trackId: string) => {
    onUpdateSettings((prev) => ({
      ...prev,
      audio: { ...prev.audio, selectedTrackId: trackId },
    }));
    if (playback.isPlaying && playback.trackId !== trackId) {
      onPreviewTrack(trackId);
    }
  };

  const selectFajrTrack = (trackId: string) => {
    onUpdateSettings((prev) => ({
      ...prev,
      audio: { ...prev.audio, fajrTrackId: trackId, useSeparateFajrAzan: true },
    }));
  };

  const renderTrackRow = (track: AzanTrack, keyPrefix: string) => {
    const loc = localizeAzanTrack(track, lang);
    const isSelected = settings.audio.selectedTrackId === track.id;
    const isSelectedFajr =
      settings.audio.useSeparateFajrAzan && settings.audio.fajrTrackId === track.id;
    const isThisPlaying = playback.isPlaying && playback.trackId === track.id;
    const isThisLoading = playback.isLoading && playback.trackId === track.id;
    const thisError = playback.trackId === track.id ? playback.errorMessage : null;
    const isFav = favoriteSet.has(track.id);

    return (
      <div
        key={`${keyPrefix}-${track.id}`}
        className={`px-6 py-4 transition-colors ${
          isSelected || isSelectedFajr
            ? 'bg-[#0F4C4C]/[0.04] dark:bg-[#C8A24E]/[0.07]'
            : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/30'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <button
              type="button"
              onClick={() => toggleFavorite(track.id)}
              aria-label={isFav ? t.azanAudio.favoriteRemove : t.azanAudio.favoriteAdd}
              aria-pressed={isFav}
              title={isFav ? t.azanAudio.favoriteRemove : t.azanAudio.favoriteAdd}
              className={`mt-0.5 h-8 w-8 shrink-0 inline-flex items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                isFav
                  ? 'border-amber-400/60 bg-amber-50 dark:bg-amber-500/15 text-amber-500 dark:text-[#E2C275]'
                  : 'border-slate-200 dark:border-slate-700 text-slate-400 hover:text-amber-500 dark:hover:text-[#E2C275] hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Star className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
            </button>

            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-baseline gap-2">
                <span
                  className={`font-bold text-slate-900 dark:text-[#E2C275] ${
                    isRtl ? 'font-arabic text-lg' : 'text-sm sm:text-base'
                  }`}
                >
                  {loc.name}
                </span>
                {isBilingualDefault && (
                  <span
                    dir="rtl"
                    className="font-arabic text-base font-semibold text-[#0F4C4C] dark:text-[#E2C275]/90"
                  >
                    {track.nameAr}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>{loc.origin}</span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                <span>{format(t.azanAudio.maqamLabel, { maqam: loc.maqam })}</span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                <span className="font-mono tabular-nums" dir="ltr">
                  {formatDigits(formatMinutesSeconds(track.durationHintSec))}
                </span>
                {track.isFajrVariant && (
                  <>
                    <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                    <span className="text-amber-700 dark:text-[#E2C275] font-medium">
                      {t.azanAudio.fajrVariantTag}
                    </span>
                  </>
                )}
                {(track.phrasePattern === 'standard-dua-13' ||
                  track.phrasePattern === 'standard-dua-allahumma-13') && (
                  <>
                    <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                    <span className="text-[#0F4C4C] dark:text-emerald-400 font-medium">
                      {t.azanAudio.postDuaTag}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 ps-11 sm:ps-0">
            <button
              type="button"
              onClick={() =>
                isThisPlaying || isThisLoading ? onStopPreview() : onPreviewTrack(track.id)
              }
              className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
            >
              {isThisPlaying ? (
                <>
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>{t.azanAudio.stopButton}</span>
                </>
              ) : isThisLoading ? (
                <span>{t.lockConfig.sensorChecking}</span>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>{t.azanAudio.previewButton}</span>
                </>
              )}
            </button>

            {track.isFajrVariant && (
              <button
                type="button"
                onClick={() => selectFajrTrack(track.id)}
                className={`h-9 px-3 inline-flex items-center gap-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  isSelectedFajr
                    ? 'bg-amber-600 dark:bg-amber-500 text-white dark:text-[#0B0F14]'
                    : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Sunrise className="w-3.5 h-3.5" />
                <span>{isSelectedFajr ? t.azanAudio.fajrBadge : t.azanAudio.setFajr}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => selectTrack(track.id)}
              className={`h-9 px-3.5 inline-flex items-center gap-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                isSelected
                  ? 'bg-[#0F4C4C] dark:bg-[#C8A24E] text-white dark:text-[#0B0F14]'
                  : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {isSelected && <Check className="w-3.5 h-3.5" />}
              <span>{isSelected ? t.azanAudio.selectedBadge : t.azanAudio.setDefault}</span>
            </button>
          </div>
        </div>

        {thisError && (
          <p className="mt-2.5 text-xs text-red-600 dark:text-red-400 ps-11">{thisError}</p>
        )}

        {isThisPlaying && syncedPreview && (
          <div className="mt-3 pt-3 border-t border-slate-200/70 dark:border-slate-800 space-y-2.5">
            <div className="px-5 py-4 rounded-xl bg-slate-50 dark:bg-[#0D131A] border border-slate-200/80 dark:border-slate-800 text-center space-y-2">
              <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                <span className="font-mono tabular-nums text-[#0F4C4C] dark:text-[#E2C275]" dir="ltr">
                  {formatDigits(`${syncedPreview.activeIndex + 1} / ${syncedPreview.phrases.length}`)}
                </span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                <span>
                  {syncedPreview.activePhrase.isPostDua
                    ? t.azanAudio.postAzanDuaHeader
                    : t.azanAudio.livePhraseHeader}
                </span>
              </div>
              {isBilingualDefault ? (
                <div className="space-y-1.5">
                  <p
                    dir="rtl"
                    className={`font-arabic font-bold text-slate-900 dark:text-white max-w-2xl mx-auto ${
                      syncedPreview.activePhrase.arabic.length > 65
                        ? 'text-lg sm:text-xl leading-[1.9]'
                        : 'text-2xl sm:text-3xl leading-[1.6]'
                    }`}
                  >
                    {syncedPreview.activePhrase.arabic}
                  </p>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-2xl mx-auto">
                    {syncedPreview.activePhrase.english}
                  </p>
                </div>
              ) : (
                <p
                  dir={dir}
                  className={`font-bold text-slate-900 dark:text-white max-w-2xl mx-auto ${
                    isRtl
                      ? `font-arabic ${
                          localizeAzanPhrase(syncedPreview.activePhrase, lang).length > 65
                            ? 'text-lg sm:text-xl leading-[1.9]'
                            : 'text-2xl sm:text-3xl leading-[1.6]'
                        }`
                      : localizeAzanPhrase(syncedPreview.activePhrase, lang).length > 85
                        ? 'text-base sm:text-lg leading-relaxed'
                        : 'text-xl sm:text-2xl leading-snug'
                  }`}
                >
                  {localizeAzanPhrase(syncedPreview.activePhrase, lang)}
                </p>
              )}
            </div>

            <div className="flex items-center gap-3">
              <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400" dir="ltr">
                {formatDigits(formatMinutesSeconds(playback.currentTime))}
              </span>
              <div className="flex-1 h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#0F4C4C] dark:bg-[#C8A24E] transition-transform duration-200 origin-left rtl:origin-right"
                  style={{ transform: `scaleX(${Math.max(0.01, playback.progress)})` }}
                />
              </div>
              <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400" dir="ltr">
                {formatDigits(formatMinutesSeconds(playback.duration))}
              </span>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-8">
      <section className="bg-white dark:bg-[#11171F] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              {t.azanAudio.playbackVolume}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {t.azanAudio.subtitle}
            </p>
          </div>
          <span className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100" dir="ltr">
            {formatDigits(Math.round(settings.audio.volume * 100))}%
          </span>
        </div>

        <div className="flex items-center gap-4">
          <Volume2 className="w-4 h-4 text-slate-500 shrink-0" />
          <input
            type="range"
            min={10}
            max={100}
            value={Math.round(settings.audio.volume * 100)}
            onChange={(e) => onVolumeChange(Number(e.target.value) / 100)}
            aria-label={t.azanAudio.playbackVolume}
            className="flex-1 accent-[#0F4C4C] dark:accent-[#C8A24E]"
          />
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                {t.azanAudio.fadeInDuration}
              </p>
            </div>
            <select
              aria-label={t.azanAudio.fadeInDuration}
              value={settings.audio.fadeInSeconds}
              onChange={(e) =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  audio: { ...prev.audio, fadeInSeconds: Number(e.target.value) },
                }))
              }
              className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D131A] text-xs font-mono text-slate-900 dark:text-slate-100"
            >
              <option value={0}>{t.schedule.disabledLabel}</option>
              <option value={3}>{format(t.azanAudio.secondsShort, { sec: 3 })}</option>
              <option value={5}>{format(t.azanAudio.secondsShort, { sec: 5 })}</option>
              <option value={8}>{format(t.azanAudio.secondsShort, { sec: 8 })}</option>
            </select>
          </div>

          <div className="space-y-2.5">
            <label className="flex items-center justify-between gap-4 cursor-pointer">
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  {t.azanAudio.useSeparateFajrTitle}
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.audio.useSeparateFajrAzan}
                onChange={(e) =>
                  onUpdateSettings((prev) => ({
                    ...prev,
                    audio: { ...prev.audio, useSeparateFajrAzan: e.target.checked },
                  }))
                }
                className="h-4 w-4 rounded accent-[#0F4C4C] dark:accent-[#C8A24E] shrink-0"
              />
            </label>

            {settings.audio.useSeparateFajrAzan && (
              <select
                aria-label={t.azanAudio.fajrMuezzin}
                value={settings.audio.fajrTrackId}
                onChange={(e) => selectFajrTrack(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D131A] text-xs text-slate-900 dark:text-slate-100"
              >
                {fajrTracks.map((ft) => {
                  const ftLoc = localizeAzanTrack(ft, lang);
                  return (
                    <option key={ft.id} value={ft.id}>
                      {ftLoc.name}
                    </option>
                  );
                })}
              </select>
            )}
          </div>
        </div>
      </section>

      <section className="bg-white dark:bg-[#11171F] border border-amber-300/60 dark:border-[#C8A24E]/40 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Star className="w-4 h-4 text-amber-500 dark:text-[#E2C275] fill-current shrink-0" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50 flex flex-wrap items-baseline gap-1.5">
              <span>{t.azanAudio.regionFavorites}</span>
              <span className="font-mono text-sm text-slate-500 dark:text-slate-400">
                ({formatDigits(favoriteTracks.length)})
              </span>
            </h3>
          </div>

          {favoriteTracks.length > 0 && (
            <button
              type="button"
              onClick={clearFavorites}
              className="h-8 px-3 inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-red-600 dark:hover:text-red-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{t.azanAudio.clearFilters}</span>
            </button>
          )}
        </div>

        {favoriteTracks.length === 0 ? (
          <div className="px-6 py-5 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
            <Star className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>{t.azanAudio.favoriteAdd}</span>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {favoriteTracks.map((track) => renderTrackRow(track, 'fav'))}
          </div>
        )}
      </section>

      <section className="bg-white dark:bg-[#11171F] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              {format(t.azanAudio.catalogTitle, { count: PREDEFINED_AZAN_TRACKS.length })}
            </h3>
            {playback.isPlaying && (
              <button
                type="button"
                onClick={onStopPreview}
                className="h-8 px-3 inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Square className="w-3 h-3 fill-current" />
                <span>{t.azanAudio.stopButton}</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setRegionFilter('favorites')}
                className={`h-8 px-2.5 inline-flex items-center gap-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  regionFilter === 'favorites'
                    ? 'bg-amber-600 dark:bg-[#C8A24E] text-white dark:text-[#0B0F14]'
                    : 'border border-amber-300/70 dark:border-[#C8A24E]/40 text-amber-700 dark:text-[#E2C275] hover:bg-amber-50 dark:hover:bg-amber-500/10'
                }`}
              >
                <Star className="w-3 h-3 fill-current" />
                <span>{regionLabels.favorites}</span>
                <span className="ms-0.5 font-mono opacity-85">({formatDigits(regionCounts.favorites)})</span>
              </button>

              {(
                ['all', 'haramain', 'egypt', 'gulf', 'levant', 'global', 'fajr'] as const
              ).map((region) => (
                <button
                  key={region}
                  type="button"
                  onClick={() => setRegionFilter(region)}
                  className={`h-8 px-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    regionFilter === region
                      ? 'bg-[#0F4C4C] dark:bg-[#C8A24E] text-white dark:text-[#0B0F14]'
                      : 'border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <span>{regionLabels[region]}</span>
                  <span className="ms-1 font-mono opacity-80">({formatDigits(regionCounts[region])})</span>
                </button>
              ))}
            </div>

            <div className="relative flex-1 min-w-[210px] max-w-xs">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                dir="auto"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.azanAudio.searchPlaceholder}
                aria-label={t.azanAudio.searchPlaceholder}
                className="w-full h-9 ps-8 pe-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0D131A] text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#0F4C4C] dark:focus:border-[#C8A24E]"
              />
            </div>
          </div>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800/80 max-h-[640px] overflow-y-auto">
          {filteredTracks.length === 0 ? (
            <div className="p-8 text-center space-y-3">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {t.azanAudio.noTracksFound}
              </p>
              <button
                type="button"
                onClick={() => {
                  setRegionFilter('all');
                  setSearchQuery('');
                }}
                className="h-8 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                {t.azanAudio.clearFilters}
              </button>
            </div>
          ) : (
            filteredTracks.map((track) => renderTrackRow(track, 'all'))
          )}
        </div>
      </section>
    </div>
  );
}
