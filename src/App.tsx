import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FloatingActivityAlert } from './components/FloatingActivityAlert';
import { ScheduleView } from './components/ScheduleView';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { TopEdgeGadget } from './components/TopEdgeGadget';
import { PREDEFINED_AZAN_TRACKS } from './data/azanTracks';
import { findNearestCity } from './data/cities';
import { getHijriParts } from './data/hijriCalendarData';
import { claimNextRotatingDua } from './data/spiritualContent';

const AzanAudioView = lazy(() =>
  import('./components/AzanAudioView').then((m) => ({ default: m.AzanAudioView }))
);
const AzkarView = lazy(() =>
  import('./components/AzkarView').then((m) => ({ default: m.AzkarView }))
);
const FullscreenLockOverlay = lazy(() =>
  import('./components/FullscreenLockOverlay').then((m) => ({ default: m.FullscreenLockOverlay }))
);
const HijriCalendarView = lazy(() =>
  import('./components/HijriCalendarView').then((m) => ({ default: m.HijriCalendarView }))
);
const LocationMethodView = lazy(() =>
  import('./components/LocationMethodView').then((m) => ({ default: m.LocationMethodView }))
);
const LockConfigView = lazy(() =>
  import('./components/LockConfigView').then((m) => ({ default: m.LockConfigView }))
);
import {
  ActiveLockSession,
  AppSettings,
  DetectedActivityState,
  FloatingEarlyAlertPayload,
  NavSection,
  ObligatoryPrayerId,
  PrayerLogRecord,
} from './types/prayer';
import './types/electronBridge';
import { azanAudioEngine, AzanPlaybackSnapshot } from './utils/azanAudioEngine';
import { checkGitHubReleaseUpdate, GitHubUpdateInfo } from './utils/updateChecker';
import {
  computeDailySchedule,
  computeNextPrayerInfo,
  formatCountdownHMS,
  formatPrayerClock,
  getLocalDateKey,
} from './utils/prayerEngine';

const SETTINGS_STORAGE_KEY = 'mawqit_settings_v1';
const LOG_STORAGE_KEY = 'mawqit_prayer_log_v1';

const DEFAULT_SETTINGS: AppSettings = {
  location: {
    city: 'Cairo',
    country: 'Egypt',
    latitude: 30.0444,
    longitude: 31.2357,
    timezone: 'Africa/Cairo',
    source: 'preset',
  },
  method: 'Egyptian',
  madhab: 'Shafi',
  adjustments: {
    fajr: 0,
    sunrise: 0,
    dhuhr: 0,
    asr: 0,
    maghrib: 0,
    isha: 0,
  },
  lock: {
    enabled: true,
    leadMinutes: 15,
    enterBrowserFullscreen: true,
    coverAllMonitorsWindows: true,
    launchAtWindowsStartup: true,
    startMinimizedToTray: true,
    topCenterGadgetEnabled: true,
    preventMuteDuringAzan: true,
    smartActivityReminderEnabled: true,
    earlyReminderMinutesBeforeLock: 30,
    gpuLoadThresholdPercent: 35,
    pauseMediaBeforeLockAndAzan: true,
    enabledPrayers: {
      fajr: true,
      dhuhr: true,
      asr: true,
      maghrib: true,
      isha: true,
    },
  },
  audio: {
    selectedTrackId: PREDEFINED_AZAN_TRACKS[0].id,
    fajrTrackId: 'abdul-wali-arkani',
    useSeparateFajrAzan: true,
    volume: 0.85,
    fadeInSeconds: 3,
    favoriteTrackIds: [],
  },
  ramadan: {
    mode: 'auto',
    mood: 'auto',
    taraweehDelayMinutes: 15,
    taraweehReminderEnabled: true,
    quranReminderEnabled: true,
  },
  timeFormat: '12h',
  theme: 'light',
};

function mergeSettingsWithDefaults(parsed: Partial<AppSettings>): AppSettings {
  return {
    ...DEFAULT_SETTINGS,
    ...parsed,
    location: { ...DEFAULT_SETTINGS.location, ...parsed.location },
    adjustments: { ...DEFAULT_SETTINGS.adjustments, ...parsed.adjustments },
    lock: {
      ...DEFAULT_SETTINGS.lock,
      ...parsed.lock,

      enabled: true,
      enabledPrayers: {
        ...DEFAULT_SETTINGS.lock.enabledPrayers,
        ...parsed.lock?.enabledPrayers,
      },
    },
    audio: (() => {
      const validIds = new Set(PREDEFINED_AZAN_TRACKS.map((t) => t.id));
      const mergedAudio = { ...DEFAULT_SETTINGS.audio, ...parsed.audio };
      const selectedTrackId = validIds.has(mergedAudio.selectedTrackId)
        ? mergedAudio.selectedTrackId
        : DEFAULT_SETTINGS.audio.selectedTrackId;
      const fajrTrackId = validIds.has(mergedAudio.fajrTrackId)
        ? mergedAudio.fajrTrackId
        : DEFAULT_SETTINGS.audio.fajrTrackId;
      const favoriteTrackIds = Array.isArray(parsed.audio?.favoriteTrackIds)
        ? parsed.audio.favoriteTrackIds.filter(
            (id): id is string => typeof id === 'string' && validIds.has(id)
          )
        : DEFAULT_SETTINGS.audio.favoriteTrackIds;
      return {
        ...mergedAudio,
        selectedTrackId,
        fajrTrackId,
        favoriteTrackIds,
      };
    })(),
    ramadan: {
      ...DEFAULT_SETTINGS.ramadan,
      ...parsed.ramadan,
      mode: 'auto',
    },
  };
}

function loadInitialSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return mergeSettingsWithDefaults(parsed);
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function loadTodayPrayerLog(): PrayerLogRecord {
  const todayKey = getLocalDateKey(new Date());
  try {
    const raw = localStorage.getItem(LOG_STORAGE_KEY);
    if (!raw) return { dateKey: todayKey, completed: {} };
    const parsed = JSON.parse(raw) as PrayerLogRecord;
    if (parsed.dateKey !== todayKey) {
      return { dateKey: todayKey, completed: {} };
    }
    return parsed;
  } catch {
    return { dateKey: todayKey, completed: {} };
  }
}

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(loadInitialSettings);
  const [activeSection, setActiveSection] = useState<NavSection>('schedule');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [now, setNow] = useState<Date>(() => new Date());
  const [prayerLog, setPrayerLog] = useState<PrayerLogRecord>(loadTodayPrayerLog);
  const [audioUnlocked, setAudioUnlocked] = useState<boolean>(false);
  const [playback, setPlayback] = useState<AzanPlaybackSnapshot>(() =>
    azanAudioEngine.getSnapshot()
  );
  const [lockSession, setLockSession] = useState<ActiveLockSession | null>(null);
  const [detectedActivity, setDetectedActivity] = useState<DetectedActivityState | null>(null);
  const [floatingAlert, setFloatingAlert] = useState<FloatingEarlyAlertPayload | null>(null);
  const [isWindowVisible, setIsWindowVisible] = useState<boolean>(
    () => typeof document === 'undefined' || document.visibilityState === 'visible'
  );
  const [isGadgetExpanded, setIsGadgetExpanded] = useState<boolean>(false);
  const [downloadingWindowsPackage, setDownloadingWindowsPackage] = useState<boolean>(false);
  const [availableUpdate, setAvailableUpdate] = useState<GitHubUpdateInfo | null>(null);

  const dismissedScheduledKeysRef = useRef<Set<string>>(new Set());
  const earlyAlertedKeysRef = useRef<Set<string>>(new Set());
  const webAlertTimerRef = useRef<number | null>(null);
  const azanTriggeredForSessionRef = useRef<number | null>(null);
  const wasLockedRef = useRef<boolean>(false);
  const lastTrayTooltipRef = useRef<string>('');
  const lastGadgetSyncJsonRef = useRef<string>('');
  const lastAppliedThemeRef = useRef<'light' | 'dark'>(settings.theme);
  const themeTransitionTimerRef = useRef<number | null>(null);
  const lastUpdateCheckAtRef = useRef<number>(0);
  const isDesktopApp =
    typeof window !== 'undefined' && Boolean(window.rafiqDesktop?.isElectron);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {

    }
  }, [settings]);

  useEffect(() => {
    const root = document.documentElement;
    const themeChanged = lastAppliedThemeRef.current !== settings.theme;
    lastAppliedThemeRef.current = settings.theme;

    if (themeChanged) {
      root.classList.add('theme-transitioning');
      if (themeTransitionTimerRef.current !== null) {
        window.clearTimeout(themeTransitionTimerRef.current);
      }
      themeTransitionTimerRef.current = window.setTimeout(() => {
        root.classList.remove('theme-transitioning');
        themeTransitionTimerRef.current = null;
      }, 360);
    }

    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    return () => {
      if (themeTransitionTimerRef.current !== null) {
        window.clearTimeout(themeTransitionTimerRef.current);
        themeTransitionTimerRef.current = null;
        root.classList.remove('theme-transitioning');
      }
    };
  }, [settings.theme]);

  useEffect(() => {
    try {
      localStorage.setItem(LOG_STORAGE_KEY, JSON.stringify(prayerLog));
    } catch {

    }
  }, [prayerLog]);

  useEffect(() => {
    const unsubscribe = azanAudioEngine.subscribe((snap) => setPlayback(snap));
    return () => {
      unsubscribe();
      if (webAlertTimerRef.current) {
        window.clearTimeout(webAlertTimerRef.current);
        webAlertTimerRef.current = null;
      }
      azanAudioEngine.stop();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000;

    const runUpdateCheck = () => {
      lastUpdateCheckAtRef.current = Date.now();
      void checkGitHubReleaseUpdate().then((info) => {
        if (!cancelled && info?.hasUpdate) {
          setAvailableUpdate(info);
        }
      });
    };

    const initialTimer = window.setTimeout(runUpdateCheck, 4000);
    const periodicTimer = window.setInterval(runUpdateCheck, CHECK_INTERVAL_MS);

    return () => {
      cancelled = true;
      window.clearTimeout(initialTimer);
      window.clearInterval(periodicTimer);
    };
  }, []);

  useEffect(() => {
    if (!isWindowVisible) return;
    const CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000;
    if (
      lastUpdateCheckAtRef.current > 0 &&
      Date.now() - lastUpdateCheckAtRef.current >= CHECK_INTERVAL_MS
    ) {
      lastUpdateCheckAtRef.current = Date.now();
      void checkGitHubReleaseUpdate().then((info) => {
        if (info?.hasUpdate) {
          setAvailableUpdate(info);
        }
      });
    }
  }, [isWindowVisible]);

  useEffect(() => {
    const handleFirstGesture = () => {
      azanAudioEngine.unlockAudioContext();
      setAudioUnlocked(true);
    };
    window.addEventListener('pointerdown', handleFirstGesture, { once: true });
    window.addEventListener('keydown', handleFirstGesture, { once: true });
    return () => {
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
    };
  }, []);

  useEffect(() => {
    const onVisChange = () => {
      const visible = document.visibilityState === 'visible';
      setIsWindowVisible(visible);
      if (visible) {
        setNow(new Date());
      }
    };
    document.addEventListener('visibilitychange', onVisChange);

    const bridge = window.rafiqDesktop;
    const unsubWinVis = bridge?.onWindowVisibilityChanged?.((visible) => {
      setIsWindowVisible(visible);
      if (visible) setNow(new Date());
    });
    const unsubGadgetVis = bridge?.onGadgetExpandedChanged?.((expanded) => {
      setIsGadgetExpanded(expanded);
      if (expanded) setNow(new Date());
    });

    return () => {
      document.removeEventListener('visibilitychange', onVisChange);
      unsubWinVis?.();
      unsubGadgetVis?.();
    };
  }, []);

  const dateKey = getLocalDateKey(now);
  const todaySchedule = useMemo(
    () => computeDailySchedule(now, settings),

    [dateKey, settings.location, settings.method, settings.madhab, settings.adjustments, settings.lock.leadMinutes]
  );

  const nextPrayer = useMemo(
    () => computeNextPrayerInfo(now, todaySchedule, settings),
    [now, todaySchedule, settings]
  );

  const needsOneSecondTick =
    isWindowVisible ||
    isGadgetExpanded ||
    Boolean(lockSession) ||
    nextPrayer.msUntilLock <= 120_000;

  useEffect(() => {
    const intervalMs = needsOneSecondTick ? 1000 : 10_000;
    const timer = window.setInterval(() => {
      const current = new Date();
      setNow(current);
      const key = getLocalDateKey(current);
      setPrayerLog((prev) => (prev.dateKey === key ? prev : { dateKey: key, completed: {} }));
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [needsOneSecondTick]);

  const isRamadanActive = useMemo(() => getHijriParts(now).month === 9, [now]);

  const enterFullscreenSafe = useCallback(() => {
    if (!settings.lock.enterBrowserFullscreen) return;
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {

      });
    }
  }, [settings.lock.enterBrowserFullscreen]);

  const exitFullscreenSafe = useCallback(() => {
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {

      });
    }
  }, []);

  const dismissFloatingAlert = useCallback(() => {
    if (webAlertTimerRef.current) {
      window.clearTimeout(webAlertTimerRef.current);
      webAlertTimerRef.current = null;
    }
    setFloatingAlert(null);
    window.rafiqDesktop?.hideFloatingAlert?.();
  }, []);

  const presentFloatingAlert = useCallback((payload: FloatingEarlyAlertPayload) => {
    if (window.rafiqDesktop?.isElectron && window.rafiqDesktop.showFloatingAlert) {
      window.rafiqDesktop.showFloatingAlert(payload);
      return;
    }
    setFloatingAlert(payload);
    if (webAlertTimerRef.current) {
      window.clearTimeout(webAlertTimerRef.current);
    }
    webAlertTimerRef.current = window.setTimeout(() => {
      setFloatingAlert(null);
      webAlertTimerRef.current = null;
    }, 24000);
  }, []);

  const triggerAzanForActiveSession = useCallback(
    (session: ActiveLockSession) => {
      if (azanTriggeredForSessionRef.current === session.startedAt) return;
      azanTriggeredForSessionRef.current = session.startedAt;

      const trackId =
        session.prayerId === 'fajr' && settings.audio.useSeparateFajrAzan
          ? settings.audio.fajrTrackId
          : settings.audio.selectedTrackId;

      setLockSession((prev) =>
        prev && prev.startedAt === session.startedAt
          ? { ...prev, phase: 'azan-playing', remainingSecondsBeforeAzan: 0 }
          : prev
      );

      const startPlayback = () => {
        void azanAudioEngine.playTrack(trackId, {
          volume: settings.audio.volume,
          fadeInSeconds: settings.audio.fadeInSeconds,
          onEnded: () => {
            setLockSession((prev) =>
              prev && prev.startedAt === session.startedAt
                ? { ...prev, phase: 'awaiting-confirmation' }
                : prev
            );
          },
        });
      };

      if (
        settings.lock.pauseMediaBeforeLockAndAzan &&
        window.rafiqDesktop?.isElectron &&
        window.rafiqDesktop.pauseExternalMedia
      ) {
        const pausePromise = window.rafiqDesktop.pauseExternalMedia().catch(() => undefined);
        const waitCap = new Promise<void>((resolve) => {
          window.setTimeout(resolve, 2500);
        });
        Promise.race([pausePromise, waitCap]).finally(() => startPlayback());
      } else {
        startPlayback();
      }
    },
    [settings.audio, settings.lock.pauseMediaBeforeLockAndAzan]
  );

  useEffect(() => {
    if (lockSession) return;
    if (!nextPrayer.isInsideLockWindow) return;

    const prayerId = nextPrayer.prayer.id as ObligatoryPrayerId;
    const scheduleInstanceKey = `${dateKey}:${prayerId}`;
    if (dismissedScheduledKeysRef.current.has(scheduleInstanceKey)) return;
    if (prayerLog.completed[prayerId]) return;

    const remainingSeconds = Math.max(1, Math.ceil(nextPrayer.msUntilPrayer / 1000));
    dismissFloatingAlert();
    enterFullscreenSafe();
    setLockSession({
      prayerId,
      prayerNameEn: nextPrayer.prayer.nameEn,
      prayerNameAr: nextPrayer.prayer.nameAr,
      prayerTime: nextPrayer.prayer.time,
      phase: 'pre-prayer',
      remainingSecondsBeforeAzan: remainingSeconds,
      totalLeadSeconds: settings.lock.leadMinutes * 60,
      startedAt: Date.now(),
      newDua: claimNextRotatingDua(),
    });
  }, [
    dateKey,
    dismissFloatingAlert,
    enterFullscreenSafe,
    lockSession,
    nextPrayer,
    prayerLog.completed,
    settings.lock.leadMinutes,
  ]);

  useEffect(() => {
    if (!lockSession || lockSession.phase !== 'pre-prayer') return;

    if (lockSession.remainingSecondsBeforeAzan <= 0) {
      triggerAzanForActiveSession(lockSession);
      return;
    }

    const id = window.setTimeout(() => {
      setLockSession((prev) => {
        if (!prev || prev.phase !== 'pre-prayer') return prev;
        const nextSec = prev.remainingSecondsBeforeAzan - 1;
        return { ...prev, remainingSecondsBeforeAzan: Math.max(0, nextSec) };
      });
    }, 1000);

    return () => window.clearTimeout(id);
  }, [lockSession, triggerAzanForActiveSession]);

  const handleUnlockConfirmed = useCallback(() => {
    if (!lockSession || lockSession.phase !== 'awaiting-confirmation') return;

    azanAudioEngine.stop();
    exitFullscreenSafe();

    const nowDate = new Date();
    const currentDateKey = getLocalDateKey(nowDate);
    const prayerId = lockSession.prayerId;
    dismissedScheduledKeysRef.current.add(`${dateKey}:${prayerId}`);
    dismissedScheduledKeysRef.current.add(`${currentDateKey}:${prayerId}`);

    setPrayerLog((prev) => {
      const baseCompleted = prev.dateKey === currentDateKey ? prev.completed : {};
      const nextLog: PrayerLogRecord = {
        dateKey: currentDateKey,
        completed: {
          ...baseCompleted,
          [prayerId]: nowDate.toISOString(),
        },
      };
      try {
        localStorage.setItem(LOG_STORAGE_KEY, JSON.stringify(nextLog));
      } catch {

      }
      return nextLog;
    });

    setNow(nowDate);
    setLockSession(null);
  }, [dateKey, exitFullscreenSafe, lockSession]);

  const handleTogglePrayerCompleted = useCallback((id: ObligatoryPrayerId) => {
    const nowDate = new Date();
    const currentDateKey = getLocalDateKey(nowDate);
    setPrayerLog((prev) => {
      const nextCompleted =
        prev.dateKey === currentDateKey ? { ...prev.completed } : {};
      if (nextCompleted[id]) {
        delete nextCompleted[id];
      } else {
        nextCompleted[id] = nowDate.toISOString();
      }
      const nextLog: PrayerLogRecord = {
        dateKey: currentDateKey,
        completed: nextCompleted,
      };
      try {
        localStorage.setItem(LOG_STORAGE_KEY, JSON.stringify(nextLog));
      } catch {

      }
      return nextLog;
    });
  }, []);

  const handlePreviewTrack = useCallback(
    (trackId: string) => {
      azanAudioEngine.unlockAudioContext();
      setAudioUnlocked(true);
      void azanAudioEngine.playTrack(trackId, {
        volume: settings.audio.volume,
        fadeInSeconds: 0,
        allowSyntheticFallback: false,
      });
    },
    [settings.audio.volume]
  );

  const handleVolumeChange = useCallback((vol: number) => {
    azanAudioEngine.setVolume(vol);
    setSettings((prev) => ({
      ...prev,
      audio: { ...prev.audio, volume: vol },
    }));
  }, []);

  const handleDownloadWindowsPackage = useCallback(async () => {
    if (isDesktopApp) return;
    setDownloadingWindowsPackage(true);
    try {
      const { downloadWindowsElectronZip } = await import('./utils/windowsPackageBuilder');
      await downloadWindowsElectronZip(settings);
    } finally {
      setDownloadingWindowsPackage(false);
    }
  }, [isDesktopApp, settings]);

  useEffect(() => {
    const bridge = window.rafiqDesktop;
    if (!bridge?.isElectron) return;

    if (!localStorage.getItem(SETTINGS_STORAGE_KEY)) {
      bridge
        .getInitialSettings()
        .then((initial) => {
          if (initial) {
            setSettings(mergeSettingsWithDefaults(initial));
          }
        })
        .catch(() => {

        })
        .finally(() => {
          if (!bridge.detectWindowsLocation) return;

          bridge
            .detectWindowsLocation({ allowNetworkFallback: false })
            .then((loc) => {
              if (
                !loc.ok ||
                typeof loc.latitude !== 'number' ||
                typeof loc.longitude !== 'number'
              ) {
                return;
              }
              const lat = Number(loc.latitude.toFixed(4));
              const lng = Number(loc.longitude.toFixed(4));
              const nearest = findNearestCity(lat, lng);
              const tz =
                loc.timezone ||
                nearest?.timezone ||
                Intl.DateTimeFormat().resolvedOptions().timeZone ||
                'UTC';
              const city = loc.city || nearest?.city || 'Current Location';
              const country = loc.country || nearest?.country || 'Detected Location';

              setSettings((prev) => ({
                ...prev,
                location: {
                  city,
                  country,
                  latitude: lat,
                  longitude: lng,
                  timezone: tz,
                  source: 'gps',
                },
                method: nearest ? nearest.recommendedMethod : prev.method,
              }));
            })
            .catch(() => {

            });
        });
    }

    const unsubFlags = bridge.onDesktopFlagChanged((patch) => {
      setSettings((prev) => ({
        ...prev,
        lock: {
          ...prev.lock,
          ...(typeof patch.launchAtWindowsStartup === 'boolean'
            ? { launchAtWindowsStartup: patch.launchAtWindowsStartup }
            : {}),
          ...(typeof patch.topCenterGadgetEnabled === 'boolean'
            ? { topCenterGadgetEnabled: patch.topCenterGadgetEnabled }
            : {}),
        },
      }));
    });

    return () => {
      unsubFlags();
    };
  }, []);

  useEffect(() => {
    const bridge = window.rafiqDesktop;
    if (!bridge?.isElectron) return;

    bridge.syncDesktopSettings({
      launchAtWindowsStartup: settings.lock.launchAtWindowsStartup,
      topCenterGadgetEnabled: settings.lock.topCenterGadgetEnabled,
      coverAllMonitorsWindows: settings.lock.coverAllMonitorsWindows,
      startMinimizedToTray: settings.lock.startMinimizedToTray,
      pauseMediaBeforeLockAndAzan: settings.lock.pauseMediaBeforeLockAndAzan,
    });
  }, [
    settings.lock.coverAllMonitorsWindows,
    settings.lock.launchAtWindowsStartup,
    settings.lock.pauseMediaBeforeLockAndAzan,
    settings.lock.startMinimizedToTray,
    settings.lock.topCenterGadgetEnabled,
  ]);

  const earlyCheckpoints = useMemo(
    () =>
      Array.from(
        new Set(
          [settings.lock.earlyReminderMinutesBeforeLock, 30, 20, 10].filter(
            (m) => m > 0 && m <= settings.lock.earlyReminderMinutesBeforeLock
          )
        )
      ).sort((a, b) => b - a),
    [settings.lock.earlyReminderMinutesBeforeLock]
  );
  const earlyWindowWithMarginMs = ((earlyCheckpoints[0] ?? 30) + 2) * 60_000;
  const nextPrayerId = nextPrayer.prayer.id as ObligatoryPrayerId;
  const hasPendingEarlyCheckpoint = earlyCheckpoints.some(
    (cp) => !earlyAlertedKeysRef.current.has(`${dateKey}:${nextPrayerId}:${cp}`)
  );
  const isInEarlyAlertPollingWindow =
    hasPendingEarlyCheckpoint &&
    !prayerLog.completed[nextPrayerId] &&
    nextPrayer.msUntilLock > 0 &&
    nextPrayer.msUntilLock <= earlyWindowWithMarginMs;
  const isUserInspectingSensor = isWindowVisible && activeSection === 'lock';
  const shouldPollSystemActivity =
    isDesktopApp &&
    settings.lock.smartActivityReminderEnabled &&
    !lockSession &&
    (isInEarlyAlertPollingWindow || isUserInspectingSensor);

  useEffect(() => {
    const bridge = window.rafiqDesktop;
    if (!shouldPollSystemActivity || !bridge?.getSystemActivity) {
      setDetectedActivity(null);
      return;
    }

    let cancelled = false;
    let inFlight = false;
    const poll = () => {
      if (inFlight) return;
      inFlight = true;
      bridge
        .getSystemActivity(settings.lock.gpuLoadThresholdPercent)
        .then((res) => {
          if (!cancelled && res) {
            setDetectedActivity(res);
          }
        })
        .catch(() => undefined)
        .finally(() => {
          inFlight = false;
        });
    };

    poll();
    const intervalId = window.setInterval(poll, 30_000);
    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [shouldPollSystemActivity, settings.lock.gpuLoadThresholdPercent]);

  useEffect(() => {
    if (lockSession) return;
    if (!settings.lock.smartActivityReminderEnabled) return;
    if (!detectedActivity?.active || detectedActivity.category === 'none') return;

    const prayerId = nextPrayer.prayer.id as ObligatoryPrayerId;
    if (prayerLog.completed[prayerId]) return;
    if (nextPrayer.msUntilLock <= 0) return;

    const crossedCheckpoints = earlyCheckpoints.filter(
      (cp) => nextPrayer.msUntilLock <= cp * 60_000
    );
    if (crossedCheckpoints.length === 0) return;

    const activeCheckpoint = crossedCheckpoints[crossedCheckpoints.length - 1];
    const alertKey = `${dateKey}:${prayerId}:${activeCheckpoint}`;
    if (earlyAlertedKeysRef.current.has(alertKey)) return;

    crossedCheckpoints.forEach((cp) => {
      earlyAlertedKeysRef.current.add(`${dateKey}:${prayerId}:${cp}`);
    });

    const minsLeft = Math.max(1, Math.round(nextPrayer.msUntilLock / 60_000));
    presentFloatingAlert({
      activityCategory: detectedActivity.category,
      appName: detectedActivity.appName || 'Active Fullscreen App',
      gpuLoadPct: detectedActivity.gpuLoadPct,
      prayerNameEn: nextPrayer.prayer.nameEn,
      prayerNameAr: nextPrayer.prayer.nameAr,
      prayerClock: formatPrayerClock(
        nextPrayer.prayer.time,
        settings.timeFormat,
        settings.location.timezone
      ),
      lockClock: formatPrayerClock(
        nextPrayer.lockStartsAt,
        settings.timeFormat,
        settings.location.timezone
      ),
      minutesUntilLock: minsLeft,
      pauseMediaEnabled: settings.lock.pauseMediaBeforeLockAndAzan,
    });
  }, [
    dateKey,
    detectedActivity,
    earlyCheckpoints,
    lockSession,
    nextPrayer,
    prayerLog.completed,
    presentFloatingAlert,
    settings.location.timezone,
    settings.lock.pauseMediaBeforeLockAndAzan,
    settings.lock.smartActivityReminderEnabled,
    settings.timeFormat,
  ]);

  useEffect(() => {
    const bridge = window.rafiqDesktop;
    if (!bridge?.isElectron) return;

    const prayerClock = formatPrayerClock(
      nextPrayer.prayer.time,
      settings.timeFormat,
      settings.location.timezone
    );
    const lockClock = formatPrayerClock(
      nextPrayer.lockStartsAt,
      settings.timeFormat,
      settings.location.timezone
    );
    const countdown = formatCountdownHMS(nextPrayer.msUntilPrayer);

    const trayTooltip = `Rafiq · ${nextPrayer.prayer.nameEn} ${prayerClock} (${
      isWindowVisible || isGadgetExpanded ? countdown : countdown.slice(0, 5)
    })`;
    if (trayTooltip !== lastTrayTooltipRef.current) {
      lastTrayTooltipRef.current = trayTooltip;
      bridge.updateTrayTooltip(trayTooltip);
    }

    const gadgetPayload = {
      nameAr: nextPrayer.prayer.nameAr,
      nameEn: nextPrayer.prayer.nameEn,
      prayerClock,
      lockClock,
      countdown,
      lockEnabled: settings.lock.enabled,
      isRamadanActive,
      city: settings.location.city,
    };
    const serialized = JSON.stringify(gadgetPayload);
    if (serialized !== lastGadgetSyncJsonRef.current) {
      lastGadgetSyncJsonRef.current = serialized;
      bridge.syncGadget(gadgetPayload);
    }
  }, [
    isGadgetExpanded,
    isRamadanActive,
    isWindowVisible,
    nextPrayer,
    settings.location.city,
    settings.location.timezone,
    settings.lock.enabled,
    settings.timeFormat,
  ]);

  useEffect(() => {
    const bridge = window.rafiqDesktop;
    if (!bridge?.isElectron) return;

    const isLockedNow = Boolean(lockSession);
    if (isLockedNow && !wasLockedRef.current) {
      wasLockedRef.current = true;
      bridge.engageLock();
    } else if (!isLockedNow && wasLockedRef.current) {
      wasLockedRef.current = false;
      bridge.releaseLock();
    }
  }, [lockSession]);

  return (
    <div className="min-h-screen flex bg-[#F6F7F8] dark:bg-[#0B0F14] text-slate-900 dark:text-slate-100">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        nextPrayer={nextPrayer}
        settings={settings}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          activeSection={activeSection}
          theme={settings.theme}
          onToggleTheme={() =>
            setSettings((prev) => ({
              ...prev,
              theme: prev.theme === 'dark' ? 'light' : 'dark',
            }))
          }
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          availableUpdate={availableUpdate}
          onOpenUpdateRelease={
            isDesktopApp && window.rafiqDesktop?.openExternalUrl
              ? (url) => {
                  void window.rafiqDesktop?.openExternalUrl?.(url);
                }
              : undefined
          }
          onDownloadWindowsPackage={
            !isDesktopApp && import.meta.env.VITE_HIDE_WINDOWS_EXPORT !== 'true'
              ? handleDownloadWindowsPackage
              : undefined
          }
          downloadingWindowsPackage={downloadingWindowsPackage}
        />

        <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-8 py-6 sm:py-8">
          {activeSection === 'schedule' && (
            <ScheduleView
              now={now}
              schedule={todaySchedule}
              nextPrayer={nextPrayer}
              settings={settings}
              isRamadanActive={isRamadanActive}
              todayLog={prayerLog}
              audioUnlocked={audioUnlocked}
              onUnlockAudio={() => {
                azanAudioEngine.unlockAudioContext();
                setAudioUnlocked(true);
              }}
              onUpdateSettings={setSettings}
              onTogglePrayerCompleted={handleTogglePrayerCompleted}
              onNavigate={(sec) => setActiveSection(sec)}
            />
          )}

          <Suspense
            fallback={
              <div className="py-12 text-center text-xs text-slate-400">Loading view...</div>
            }
          >
            {activeSection === 'calendar' && (
              <HijriCalendarView now={now} settings={settings} />
            )}

            {activeSection === 'azkar' && (
              <AzkarView now={now} schedule={todaySchedule} />
            )}

            {activeSection === 'lock' && (
              <LockConfigView
                settings={settings}
                detectedActivity={detectedActivity}
                onUpdateSettings={setSettings}
              />
            )}

            {activeSection === 'azan' && (
              <AzanAudioView
                settings={settings}
                playback={playback}
                onUpdateSettings={setSettings}
                onPreviewTrack={handlePreviewTrack}
                onStopPreview={() => azanAudioEngine.stop()}
                onVolumeChange={handleVolumeChange}
              />
            )}

            {activeSection === 'location' && (
              <LocationMethodView
                settings={settings}
                qiblaDegrees={todaySchedule.qiblaDegrees}
                onUpdateSettings={setSettings}
              />
            )}
          </Suspense>
        </main>
      </div>

      {!isDesktopApp && settings.lock.topCenterGadgetEnabled && !lockSession && (
        <TopEdgeGadget
          nextPrayer={nextPrayer}
          settings={settings}
          isRamadanActive={isRamadanActive}
        />
      )}

      {lockSession && (
        <Suspense fallback={null}>
          <FullscreenLockOverlay
            session={lockSession}
            settings={settings}
            isRamadanActive={isRamadanActive}
            hijriAr={todaySchedule.hijriAr}
            gregorianEn={todaySchedule.gregorianEn}
            playback={playback}
            onUnlockConfirmed={handleUnlockConfirmed}
          />
        </Suspense>
      )}

      <FloatingActivityAlert alert={floatingAlert} onDismiss={dismissFloatingAlert} />
    </div>
  );
}
