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
  AZAN_REGION_LABELS,
  AzanRegion,
  AzanTrack,
  getSyncedAzanPhraseState,
  PREDEFINED_AZAN_TRACKS,
} from '../data/azanTracks';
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
  const [regionFilter, setRegionFilter] = useState<AzanRegion | 'all' | 'favorites'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const favoriteIds = settings.audio.favoriteTrackIds ?? [];
  const favoriteSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);

  const favoriteTracks = useMemo(
    () =>
      favoriteIds
        .map((id) => PREDEFINED_AZAN_TRACKS.find((t) => t.id === id))
        .filter((t): t is AzanTrack => Boolean(t)),
    [favoriteIds]
  );

  const fajrTracks = useMemo(
    () => PREDEFINED_AZAN_TRACKS.filter((t) => Boolean(t.isFajrVariant)),
    []
  );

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
    for (const t of PREDEFINED_AZAN_TRACKS) {
      counts[t.region] += 1;
      if (t.isFajrVariant && t.region !== 'fajr') {
        counts.fajr += 1;
      }
    }
    return counts;
  }, [favoriteTracks.length]);

  const filteredTracks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return PREDEFINED_AZAN_TRACKS.filter((t) => {
      if (regionFilter === 'favorites' && !favoriteSet.has(t.id)) return false;
      if (regionFilter === 'fajr' && t.region !== 'fajr' && !t.isFajrVariant) {
        return false;
      }
      if (
        regionFilter !== 'all' &&
        regionFilter !== 'favorites' &&
        regionFilter !== 'fajr' &&
        t.region !== regionFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.nameAr.toLowerCase().includes(q) ||
        t.reciter.toLowerCase().includes(q) ||
        t.reciterAr.toLowerCase().includes(q) ||
        t.origin.toLowerCase().includes(q) ||
        t.maqam.toLowerCase().includes(q)
      );
    });
  }, [favoriteSet, regionFilter, searchQuery]);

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
              aria-label={isFav ? `Remove ${track.name} from favorites` : `Mark ${track.name} as favorite`}
              aria-pressed={isFav}
              title={isFav ? 'Remove from Favorites' : 'Add to Favorites'}
              className={`mt-0.5 h-8 w-8 shrink-0 inline-flex items-center justify-center rounded-lg border transition-colors ${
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
                  className="font-arabic text-lg font-bold text-slate-900 dark:text-[#E2C275]"
                  dir="rtl"
                >
                  {track.nameAr}
                </span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                  {track.name}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>{track.origin}</span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                <span>Maqam {track.maqam}</span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                <span className="font-mono tabular-nums">
                  {formatMinutesSeconds(track.durationHintSec)}
                </span>
                {track.isFajrVariant && (
                  <>
                    <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                    <span className="text-amber-700 dark:text-[#E2C275] font-medium">
                      Fajr Variant
                    </span>
                  </>
                )}
                {(track.phrasePattern === 'standard-dua-13' ||
                  track.phrasePattern === 'standard-dua-allahumma-13') && (
                  <>
                    <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                    <span className="text-[#0F4C4C] dark:text-emerald-400 font-medium">
                      With Post-Azan Du&apos;a
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 pl-11 sm:pl-0">
            <button
              type="button"
              onClick={() =>
                isThisPlaying || isThisLoading ? onStopPreview() : onPreviewTrack(track.id)
              }
              className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              {isThisPlaying ? (
                <>
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>Stop</span>
                </>
              ) : isThisLoading ? (
                <span>Loading...</span>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Listen</span>
                </>
              )}
            </button>

            {track.isFajrVariant && (
              <button
                type="button"
                onClick={() => selectFajrTrack(track.id)}
                className={`h-9 px-3 inline-flex items-center gap-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  isSelectedFajr
                    ? 'bg-amber-600 dark:bg-amber-500 text-white dark:text-[#0B0F14]'
                    : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Sunrise className="w-3.5 h-3.5" />
                <span>{isSelectedFajr ? 'Fajr Active' : 'Set Fajr'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => selectTrack(track.id)}
              className={`h-9 px-3.5 inline-flex items-center gap-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                isSelected
                  ? 'bg-[#0F4C4C] dark:bg-[#C8A24E] text-white dark:text-[#0B0F14]'
                  : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {isSelected && <Check className="w-3.5 h-3.5" />}
              <span>{isSelected ? 'Selected' : 'Use Default'}</span>
            </button>
          </div>
        </div>

        {thisError && (
          <p className="mt-2.5 text-xs text-red-600 dark:text-red-400 pl-11 sm:pl-11">
            {thisError}
          </p>
        )}

        {isThisPlaying && syncedPreview && (
          <div className="mt-3 pt-3 border-t border-slate-200/70 dark:border-slate-800 space-y-2.5">
            <div className="px-5 py-4 rounded-xl bg-slate-50 dark:bg-[#0D131A] border border-slate-200/80 dark:border-slate-800 text-center space-y-2">
              <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                <span className="font-mono tabular-nums text-[#0F4C4C] dark:text-[#E2C275]">
                  {syncedPreview.activeIndex + 1} / {syncedPreview.phrases.length}
                </span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                <span>
                  {syncedPreview.activePhrase.isPostDua
                    ? "دعاء بعد الأذان · Post-Azan Du'a"
                    : syncedPreview.isFajrText
                      ? 'أذان الفجر · Fajr Azan'
                      : 'الأذان · Standard Azan'}
                </span>
              </div>
              <p
                className={`font-arabic font-bold text-slate-900 dark:text-white ${
                  syncedPreview.activePhrase.arabic.length > 65
                    ? 'text-lg sm:text-xl leading-[1.9]'
                    : 'text-2xl sm:text-3xl leading-[1.6]'
                }`}
                dir="rtl"
              >
                {syncedPreview.activePhrase.arabic}
              </p>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl mx-auto">
                {syncedPreview.activePhrase.english}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                {formatMinutesSeconds(playback.currentTime)}
              </span>
              <div className="flex-1 h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#0F4C4C] dark:bg-[#C8A24E] transition-transform duration-200 origin-left"
                  style={{ transform: `scaleX(${Math.max(0.01, playback.progress)})` }}
                />
              </div>
              <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                {formatMinutesSeconds(playback.duration)}
              </span>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-8 max-w-4xl">

      <section className="bg-white dark:bg-[#11171F] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              Azan Volume &amp; Fade-In
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Audio plays automatically at the exact start of each prayer while the fullscreen lock is active.
            </p>
          </div>
          <span className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {Math.round(settings.audio.volume * 100)}%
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
            aria-label="Azan volume"
            className="flex-1 accent-[#0F4C4C] dark:accent-[#C8A24E]"
          />
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                Gentle Fade-In
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Gradually raises volume over the opening seconds
              </p>
            </div>
            <select
              aria-label="Azan fade-in duration"
              value={settings.audio.fadeInSeconds}
              onChange={(e) =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  audio: { ...prev.audio, fadeInSeconds: Number(e.target.value) },
                }))
              }
              className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D131A] text-xs font-mono text-slate-900 dark:text-slate-100"
            >
              <option value={0}>Off</option>
              <option value={3}>3 sec</option>
              <option value={5}>5 sec</option>
              <option value={8}>8 sec</option>
            </select>
          </div>

          <div className="space-y-2.5">
            <label className="flex items-center justify-between gap-4 cursor-pointer">
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  Dedicated Dawn Azan for Fajr
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Plays{' '}
                  <span
                    className="font-arabic text-sm text-slate-700 dark:text-slate-200"
                    dir="rtl"
                  >
                    «الصَّلَاةُ خَيْرٌ مِنَ النَّوْمِ»
                  </span>{' '}
                  with synced Fajr text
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
                className="h-4 w-4 rounded accent-[#0F4C4C] dark:accent-[#C8A24E]"
              />
            </label>

            {settings.audio.useSeparateFajrAzan && (
              <select
                aria-label="Select Fajr Azan voice"
                value={settings.audio.fajrTrackId}
                onChange={(e) => selectFajrTrack(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D131A] text-xs text-slate-900 dark:text-slate-100"
              >
                {fajrTracks.map((ft) => (
                  <option key={ft.id} value={ft.id}>
                    {ft.nameAr} — {ft.name}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
      </section>

      <section className="bg-white dark:bg-[#11171F] border border-amber-300/60 dark:border-[#C8A24E]/40 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Star className="w-4 h-4 text-amber-500 dark:text-[#E2C275] fill-current shrink-0" />
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50 flex flex-wrap items-baseline gap-1.5">
                <span>Favorite Azan Voices</span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                <span className="font-arabic font-bold" dir="rtl">الأذان المفضل</span>
                <span className="font-mono text-sm text-slate-500 dark:text-slate-400">
                  ({favoriteTracks.length})
                </span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Your personal shortlist of marked muezzins for quick listening and switching.
              </p>
            </div>
          </div>

          {favoriteTracks.length > 0 && (
            <button
              type="button"
              onClick={clearFavorites}
              className="h-8 px-3 inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-red-600 dark:hover:text-red-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear List</span>
            </button>
          )}
        </div>

        {favoriteTracks.length === 0 ? (
          <div className="px-6 py-5 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
            <Star className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>
              No favorite Azan voices marked yet. Click the star button next to any muezzin below to add them to this list.
            </span>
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
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                Authentic Muezzin Voices ({PREDEFINED_AZAN_TRACKS.length} High-Fidelity Reciters)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Verified MPEG-1 44.1–48 kHz recordings (64–256 kbps) · Zero duplicate muezzins · Acoustically cue-timed to stay synchronized with Arabic &amp; English Azan phrases.
              </p>
            </div>
            {playback.isPlaying && (
              <button
                type="button"
                onClick={onStopPreview}
                className="h-8 px-3 inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Square className="w-3 h-3 fill-current" />
                <span>Stop</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setRegionFilter('favorites')}
                className={`h-8 px-2.5 inline-flex items-center gap-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  regionFilter === 'favorites'
                    ? 'bg-amber-600 dark:bg-[#C8A24E] text-white dark:text-[#0B0F14]'
                    : 'border border-amber-300/70 dark:border-[#C8A24E]/40 text-amber-700 dark:text-[#E2C275] hover:bg-amber-50 dark:hover:bg-amber-500/10'
                }`}
              >
                <Star className="w-3 h-3 fill-current" />
                <span>المفضلة</span>
                <span className="ml-0.5 font-mono opacity-85">({regionCounts.favorites})</span>
              </button>

              {(
                ['all', 'haramain', 'egypt', 'gulf', 'levant', 'global', 'fajr'] as const
              ).map((region) => (
                <button
                  key={region}
                  type="button"
                  onClick={() => setRegionFilter(region)}
                  className={`h-8 px-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    regionFilter === region
                      ? 'bg-[#0F4C4C] dark:bg-[#C8A24E] text-white dark:text-[#0B0F14]'
                      : 'border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <span>{AZAN_REGION_LABELS[region].ar}</span>
                  <span className="ml-1 font-mono opacity-80">({regionCounts[region]})</span>
                </button>
              ))}
            </div>

            <div className="relative flex-1 min-w-[210px] max-w-xs">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                dir="auto"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث باسم المؤذن أو الدولة..."
                aria-label="Search muezzin voices"
                className="w-full h-9 pl-8 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0D131A] text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#0F4C4C] dark:focus:border-[#C8A24E]"
              />
            </div>
          </div>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800/80 max-h-[640px] overflow-y-auto">
          {filteredTracks.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              {regionFilter === 'favorites' && !searchQuery.trim()
                ? 'No favorite Azan voices marked yet. Tap the star icon next to any muezzin to save them here.'
                : `No muezzin voices matched "${searchQuery}".`}
            </div>
          ) : (
            filteredTracks.map((track) => renderTrackRow(track, 'all'))
          )}
        </div>
      </section>
    </div>
  );
}
