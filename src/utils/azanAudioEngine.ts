import { getAzanStreamMirrors, PREDEFINED_AZAN_TRACKS } from '../data/azanTracks';

export interface AzanPlaybackSnapshot {
  isPlaying: boolean;
  isLoading: boolean;
  errorMessage: string | null;
  trackId: string | null;
  currentTime: number;
  duration: number;
  progress: number;
  sourceMode: 'stream' | 'silent-offline';
}

type ProgressListener = (snapshot: AzanPlaybackSnapshot) => void;
type EndedListener = () => void;

function releaseAudioElement(audio: HTMLAudioElement): void {
  audio.oncanplay = null;
  audio.onloadedmetadata = null;
  audio.onseeked = null;
  audio.ontimeupdate = null;
  audio.onended = null;
  audio.onerror = null;
  audio.onstalled = null;
  try {
    audio.pause();
  } catch {
    return;
  }
  audio.removeAttribute('src');
  try {
    audio.load();
  } catch {
    return;
  }
}

class AzanAudioEngine {
  private audioEl: HTMLAudioElement | null = null;
  private progressTimer: number | null = null;
  private fadeTimer: number | null = null;
  private silentEndTimer: number | null = null;
  private maxPlaybackTimer: number | null = null;

  private currentTrackId: string | null = null;
  private currentTrimStart = 0;
  private currentTrimEnd = 0;
  private isFadingOut = false;
  private sourceMode: 'stream' | 'silent-offline' = 'stream';
  private silentStartTime = 0;
  private silentDurationSec = 20;
  private isPlayingState = false;
  private isLoadingState = false;
  private errorMessageState: string | null = null;
  private targetVolume = 0.85;
  private playGeneration = 0;

  private progressListeners = new Set<ProgressListener>();
  private onEndedCallback: EndedListener | null = null;

  public unlockAudioContext(): void {}

  public subscribe(listener: ProgressListener): () => void {
    this.progressListeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.progressListeners.delete(listener);
    };
  }

  public getSnapshot(): AzanPlaybackSnapshot {
    if (!this.isPlayingState) {
      return {
        isPlaying: false,
        isLoading: this.isLoadingState,
        errorMessage: this.errorMessageState,
        trackId: this.isLoadingState || this.errorMessageState ? this.currentTrackId : null,
        currentTime: 0,
        duration: 0,
        progress: 0,
        sourceMode: this.sourceMode,
      };
    }

    if (this.sourceMode === 'silent-offline') {
      const elapsed = Math.min(
        this.silentDurationSec,
        (performance.now() - this.silentStartTime) / 1000
      );
      return {
        isPlaying: true,
        isLoading: false,
        errorMessage: null,
        trackId: this.currentTrackId,
        currentTime: elapsed,
        duration: this.silentDurationSec,
        progress: this.silentDurationSec > 0 ? Math.min(1, elapsed / this.silentDurationSec) : 0,
        sourceMode: 'silent-offline',
      };
    }

    const track = PREDEFINED_AZAN_TRACKS.find((t) => t.id === this.currentTrackId);
    const trackHint = track?.durationHintSec ?? 180;
    const rawCurrent = this.audioEl?.currentTime ?? this.currentTrimStart;
    const rawDuration =
      this.audioEl && Number.isFinite(this.audioEl.duration) && this.audioEl.duration > 0
        ? this.audioEl.duration
        : this.currentTrimEnd > this.currentTrimStart
          ? this.currentTrimEnd
          : this.currentTrimStart + trackHint;
    const effectiveEnd =
      this.currentTrimEnd > this.currentTrimStart
        ? Math.min(this.currentTrimEnd, rawDuration)
        : rawDuration;
    const duration = Math.max(1, effectiveEnd - this.currentTrimStart);
    const currentTime = Math.max(0, Math.min(duration, rawCurrent - this.currentTrimStart));

    return {
      isPlaying: true,
      isLoading: false,
      errorMessage: null,
      trackId: this.currentTrackId,
      currentTime,
      duration,
      progress: duration > 0 ? Math.min(1, currentTime / duration) : 0,
      sourceMode: this.sourceMode,
    };
  }

  private emitSnapshot(): void {
    const snap = this.getSnapshot();
    this.progressListeners.forEach((fn) => fn(snap));
  }

  public setVolume(vol: number): void {
    this.targetVolume = Math.max(0.05, Math.min(1, vol));
    if (this.audioEl && !this.isFadingOut) {
      this.audioEl.volume = this.targetVolume;
    }
  }

  public stop(): void {
    this.playGeneration += 1;
    this.isPlayingState = false;
    this.isLoadingState = false;
    this.isFadingOut = false;
    this.errorMessageState = null;
    this.currentTrackId = null;
    this.currentTrimStart = 0;
    this.currentTrimEnd = 0;
    this.onEndedCallback = null;

    if (this.progressTimer !== null) {
      window.clearInterval(this.progressTimer);
      this.progressTimer = null;
    }
    if (this.fadeTimer !== null) {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
    if (this.silentEndTimer !== null) {
      window.clearTimeout(this.silentEndTimer);
      this.silentEndTimer = null;
    }
    if (this.maxPlaybackTimer !== null) {
      window.clearTimeout(this.maxPlaybackTimer);
      this.maxPlaybackTimer = null;
    }

    if (this.audioEl) {
      releaseAudioElement(this.audioEl);
      this.audioEl = null;
    }

    this.emitSnapshot();
  }

  public async playTrack(
    trackId: string,
    options: {
      volume: number;
      fadeInSeconds: number;
      allowSyntheticFallback?: boolean;
      onEnded?: EndedListener;
    }
  ): Promise<void> {
    this.stop();
    const myGen = this.playGeneration;
    this.targetVolume = Math.max(0.05, Math.min(1, options.volume));
    this.currentTrackId = trackId;
    this.onEndedCallback = options.onEnded ?? null;
    this.isLoadingState = true;
    this.errorMessageState = null;
    this.emitSnapshot();

    const track =
      PREDEFINED_AZAN_TRACKS.find((t) => t.id === trackId) ?? PREDEFINED_AZAN_TRACKS[0];
    const trimStartSec = Math.max(0, track.trimStartSec ?? 0);
    const trimEndSec =
      track.trimEndSec && track.trimEndSec > trimStartSec + 5 ? track.trimEndSec : 0;

    this.currentTrimStart = trimStartSec;
    this.currentTrimEnd = trimEndSec;
    this.isFadingOut = false;
    this.sourceMode = 'stream';

    const mirrors = getAzanStreamMirrors(track.streamUrl);
    for (const mirrorUrl of mirrors) {
      const streamStarted = await this.tryPlayHtmlAudio(
        mirrorUrl,
        options.fadeInSeconds,
        myGen,
        track.durationHintSec,
        trimStartSec,
        trimEndSec
      );
      if (myGen !== this.playGeneration) return;
      if (streamStarted) {
        return;
      }
    }

    this.isLoadingState = false;
    if (options.allowSyntheticFallback === false) {
      this.errorMessageState =
        'Unable to reach this Azan audio stream right now. Please check your internet connection and try again.';
      this.emitSnapshot();
      return;
    }

    this.startSilentOfflineFallback(20);
  }

  private checkTrimBoundary(audio: HTMLAudioElement): void {
    if (this.audioEl !== audio || this.currentTrimEnd <= 0) {
      return;
    }
    const rawCurrent = audio.currentTime;
    const remaining = this.currentTrimEnd - rawCurrent;

    if (remaining <= 0.04) {
      this.handlePlaybackCompleted();
      return;
    }

    if (remaining <= 0.3) {
      if (!this.isFadingOut) {
        this.isFadingOut = true;
        if (this.fadeTimer !== null) {
          window.clearInterval(this.fadeTimer);
          this.fadeTimer = null;
        }
      }
      const ratio = Math.max(0, Math.min(1, remaining / 0.3));
      audio.volume = Math.max(0.01, this.targetVolume * ratio);
    }
  }

  private tryPlayHtmlAudio(
    url: string,
    fadeInSeconds: number,
    myGen: number,
    durationHintSec: number,
    trimStartSec: number,
    trimEndSec: number
  ): Promise<boolean> {
    if (!url || !url.startsWith('https://')) {
      return Promise.resolve(false);
    }
    return new Promise((resolve) => {
      const audio = new Audio();
      audio.preload = 'auto';
      audio.loop = false;
      audio.muted = trimStartSec > 0.05;
      audio.src = url;
      audio.volume = fadeInSeconds > 0 ? 0.05 : this.targetVolume;

      let settled = false;
      let soughtToStart = trimStartSec <= 0.05;

      const applyInitialSeek = () => {
        if (soughtToStart) return;
        try {
          if (
            Number.isFinite(audio.duration) &&
            audio.duration > trimStartSec + 1
          ) {
            audio.currentTime = trimStartSec;
            soughtToStart = true;
          } else if (audio.readyState >= 1) {
            audio.currentTime = trimStartSec;
            soughtToStart = true;
          }
        } catch {
          soughtToStart = false;
        }
      };

      const timeoutId = window.setTimeout(() => {
        if (!settled) {
          settled = true;
          releaseAudioElement(audio);
          resolve(false);
        }
      }, 11000);

      audio.onloadedmetadata = () => {
        applyInitialSeek();
      };

      audio.oncanplay = () => {
        if (settled) return;
        if (myGen !== this.playGeneration) {
          settled = true;
          window.clearTimeout(timeoutId);
          releaseAudioElement(audio);
          resolve(false);
          return;
        }
        audio.oncanplay = null;
        applyInitialSeek();

        audio
          .play()
          .then(() => {
            if (settled || myGen !== this.playGeneration) {
              releaseAudioElement(audio);
              if (!settled) {
                settled = true;
                window.clearTimeout(timeoutId);
                resolve(false);
              }
              return;
            }
            settled = true;
            window.clearTimeout(timeoutId);

            if (trimStartSec > 0.05 && audio.currentTime < trimStartSec - 0.15) {
              try {
                audio.currentTime = trimStartSec;
              } catch {
                audio.muted = false;
              }
              let unmuted = false;
              const finishUnmute = () => {
                if (unmuted) return;
                unmuted = true;
                audio.onseeked = null;
                audio.muted = false;
              };
              audio.onseeked = finishUnmute;
              window.setTimeout(finishUnmute, 160);
            } else {
              audio.muted = false;
            }

            this.audioEl = audio;
            this.currentTrimStart = trimStartSec;
            this.currentTrimEnd = trimEndSec;
            this.isFadingOut = false;
            this.isLoadingState = false;
            this.errorMessageState = null;
            this.isPlayingState = true;

            if (fadeInSeconds > 0) {
              const steps = 20;
              const stepMs = (fadeInSeconds * 1000) / steps;
              let currentStep = 0;
              this.fadeTimer = window.setInterval(() => {
                currentStep += 1;
                if (!this.audioEl || this.audioEl !== audio || this.isFadingOut) {
                  if (this.fadeTimer !== null) {
                    window.clearInterval(this.fadeTimer);
                    this.fadeTimer = null;
                  }
                  return;
                }
                const ratio = Math.min(1, currentStep / steps);
                this.audioEl.volume = Math.max(0.05, this.targetVolume * ratio);
                if (ratio >= 1 && this.fadeTimer !== null) {
                  window.clearInterval(this.fadeTimer);
                  this.fadeTimer = null;
                }
              }, stepMs);
            }

            audio.ontimeupdate = () => {
              if (this.audioEl === audio) {
                this.checkTrimBoundary(audio);
              }
            };

            audio.onended = () => {
              if (this.audioEl === audio) {
                this.handlePlaybackCompleted();
              }
            };

            audio.onerror = () => {
              if (this.audioEl === audio) {
                this.handlePlaybackCompleted();
              }
            };

            const maxDurationMs = Math.max(durationHintSec + 45, 300) * 1000;
            this.maxPlaybackTimer = window.setTimeout(() => {
              if (this.audioEl === audio) {
                this.handlePlaybackCompleted();
              }
            }, maxDurationMs);

            this.startProgressTicker();
            resolve(true);
          })
          .catch(() => {
            if (!settled) {
              settled = true;
              window.clearTimeout(timeoutId);
              releaseAudioElement(audio);
              resolve(false);
            }
          });
      };

      audio.onerror = () => {
        if (!settled) {
          settled = true;
          window.clearTimeout(timeoutId);
          releaseAudioElement(audio);
          resolve(false);
        }
      };

      audio.load();
    });
  }

  private startSilentOfflineFallback(durationSec: number): void {
    this.isLoadingState = false;
    this.errorMessageState = null;
    this.sourceMode = 'silent-offline';
    this.silentDurationSec = durationSec;
    this.silentStartTime = performance.now();
    this.isPlayingState = true;

    this.silentEndTimer = window.setTimeout(() => {
      this.silentEndTimer = null;
      this.handlePlaybackCompleted();
    }, durationSec * 1000);

    this.startProgressTicker();
  }

  private startProgressTicker(): void {
    if (this.progressTimer !== null) {
      window.clearInterval(this.progressTimer);
    }
    this.emitSnapshot();
    this.progressTimer = window.setInterval(() => {
      if (this.audioEl) {
        this.checkTrimBoundary(this.audioEl);
      }
      if (this.isPlayingState) {
        this.emitSnapshot();
      }
    }, 250);
  }

  private handlePlaybackCompleted(): void {
    const cb = this.onEndedCallback;
    this.stop();
    if (cb) {
      cb();
    }
  }
}

export const azanAudioEngine = new AzanAudioEngine();
