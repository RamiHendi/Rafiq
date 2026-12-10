import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PrayerCheckInModal } from './components/PrayerCheckInModal';
import { ScheduleView } from './components/ScheduleView';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { TopEdgeGadget } from './components/TopEdgeGadget';
import { PREDEFINED_AZAN_TRACKS } from './data/azanTracks';
import { findNearestCity } from './data/cities';
import { getHijriParts, resolveCanonicalCountry } from './data/hijriCalendarData';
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
const LanguageControlView = lazy(() =>
  import('./components/LanguageControlView').then((m) => ({ default: m.LanguageControlView }))
);
import {
  buildTrayLabelsForLanguage,
  formatDigitsForLanguage,
  getDictionary,
  interpolate,
  LanguageProvider,
  localizeCityForLanguage,
  toArabicNumerals,
} from './i18n/LanguageContext';
import {
  AppLanguage,
  getLanguageOption,
  isRtlLanguage,
  isValidLanguage,
  persistLanguageSelection,
  resolveStoredLanguage,
} from './i18n/types';
import {
  ActiveLockSession,
  AppSettings,
  DetectedActivityState,
  FloatingEarlyAlertPayload,
  NavSection,
  ObligatoryPrayerId,
  PendingPrayerCheckIn,
  PrayerCheckInPayload,
  PrayerLogRecord,
} from './types/prayer';
import { DesktopBackendError } from './types/desktopBridge';
import { azanAudioEngine, AzanPlaybackSnapshot } from './utils/azanAudioEngine';
import { APP_VERSION, checkGitHubReleaseUpdate, GitHubUpdateInfo } from './utils/updateChecker';
import {
  computeDailySchedule,
  computeNextLockStartMs,
  computeNextPrayerInfo,
  formatCountdownHMS,
  formatPrayerClock,
  getLocalDateKey,
  shouldScheduleCheckInReminder,
} from './utils/prayerEngine';

const SETTINGS_STORAGE_KEY = 'mawqit_settings_v1';
const LOG_STORAGE_KEY = 'mawqit_prayer_log_v1';
const PENDING_CHECKIN_STORAGE_KEY = 'rafiq_pending_prayer_checkin_v1';
const AUDIO_ACK_STORAGE_KEY = 'rafiq_audio_acknowledged_v1';
const AUTO_UNLOCK_DELAY_MS = 15 * 60 * 1000;
const PRAYER_CHECKIN_INTERVAL_MS = 15 * 60 * 1000;
const IMMINENT_LOCK_GUARD_MS = 60 * 1000;
const VALID_PRAYER_IDS = new Set<ObligatoryPrayerId>(['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']);

const appClockFormatterCache = new Map<string, Intl.DateTimeFormat>();

function formatLocaleClockCached(
  date: Date,
  lang: AppLanguage,
  timeFormat: '12h' | '24h',
  timezone?: string
): string {
  const bcp47 = lang === 'ar' ? 'ar-EG-u-nu-arab' : getLanguageOption(lang).bcp47;
  const cacheKey = `${bcp47}|${timeFormat}|${timezone || ''}`;
  let fmt = appClockFormatterCache.get(cacheKey);
  if (!fmt) {
    try {
      fmt = new Intl.DateTimeFormat(bcp47, {
        hour: timeFormat === '24h' ? '2-digit' : 'numeric',
        minute: '2-digit',
        hour12: timeFormat === '12h',
        ...(timezone ? { timeZone: timezone } : {}),
      });
    } catch {
      fmt = new Intl.DateTimeFormat(bcp47, {
        hour: timeFormat === '24h' ? '2-digit' : 'numeric',
        minute: '2-digit',
        hour12: timeFormat === '12h',
      });
    }
    if (appClockFormatterCache.size > 32) {
      appClockFormatterCache.clear();
    }
    appClockFormatterCache.set(cacheKey, fmt);
  }
  let raw: string;
  try {
    raw = fmt.format(date);
  } catch {
    raw = formatPrayerClock(date, timeFormat, timezone);
  }
  if (lang === 'ar') {
    return toArabicNumerals(raw.replace(/\bAM\b/gi, 'ص').replace(/\bPM\b/gi, 'م'));
  }
  return raw;
}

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
  language: 'default',
};

function mergeSettingsWithDefaults(parsed: Partial<AppSettings>): AppSettings {
  const mergedLocation = { ...DEFAULT_SETTINGS.location, ...parsed.location };
  mergedLocation.country = resolveCanonicalCountry(
    mergedLocation.country,
    mergedLocation.timezone,
    { latitude: mergedLocation.latitude, longitude: mergedLocation.longitude }
  );
  return {
    ...DEFAULT_SETTINGS,
    ...parsed,
    location: mergedLocation,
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
    language: isValidLanguage(parsed.language)
      ? parsed.language
      : resolveStoredLanguage(),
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
    if (!raw) return { dateKey: todayKey, completed: {}, missed: {} };
    const parsed = JSON.parse(raw) as PrayerLogRecord;
    if (parsed.dateKey !== todayKey) {
      return { dateKey: todayKey, completed: {}, missed: {} };
    }
    return {
      dateKey: todayKey,
      completed: parsed.completed ?? {},
      missed: parsed.missed ?? {},
    };
  } catch {
    return { dateKey: todayKey, completed: {}, missed: {} };
  }
}

function loadPendingPrayerCheckIn(): PendingPrayerCheckIn | null {
  try {
    const raw = localStorage.getItem(PENDING_CHECKIN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PendingPrayerCheckIn>;
    const todayKey = getLocalDateKey(new Date());
    if (
      !parsed ||
      typeof parsed.prayerId !== 'string' ||
      !VALID_PRAYER_IDS.has(parsed.prayerId as ObligatoryPrayerId) ||
      typeof parsed.prayerNameAr !== 'string' ||
      typeof parsed.prayerNameEn !== 'string' ||
      typeof parsed.dateKey !== 'string' ||
      parsed.dateKey !== todayKey
    ) {
      return null;
    }
    return {
      prayerId: parsed.prayerId as ObligatoryPrayerId,
      prayerNameAr: parsed.prayerNameAr,
      prayerNameEn: parsed.prayerNameEn,
      dateKey: parsed.dateKey,
      nextReminderAt:
        typeof parsed.nextReminderAt === 'number' && Number.isFinite(parsed.nextReminderAt)
          ? parsed.nextReminderAt
          : null,
      isPopupOpen: Boolean(parsed.isPopupOpen),
    };
  } catch {
    return null;
  }
}

export default function App() {
  const [activeLanguage] = useState<AppLanguage>(() => resolveStoredLanguage());
  const [settings, setSettings] = useState<AppSettings>(() => ({
    ...loadInitialSettings(),
    language: resolveStoredLanguage(),
  }));
  const [activeSection, setActiveSection] = useState<NavSection>('schedule');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [now, setNow] = useState<Date>(() => new Date());
  const [prayerLog, setPrayerLog] = useState<PrayerLogRecord>(loadTodayPrayerLog);
  const [pendingCheckIn, setPendingCheckIn] = useState<PendingPrayerCheckIn | null>(
    loadPendingPrayerCheckIn
  );
  const [audioUnlocked, setAudioUnlocked] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    if (window.rafiqDesktop?.isDesktop) return true;
    try {
      return localStorage.getItem(AUDIO_ACK_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });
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
  const [currentAppVersion, setCurrentAppVersion] = useState<string>(APP_VERSION);
  const [desktopError, setDesktopError] = useState<DesktopBackendError | null>(null);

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
  const pendingCheckInRef = useRef<PendingPrayerCheckIn | null>(pendingCheckIn);
  const prayerLogRef = useRef<PrayerLogRecord>(prayerLog);
  const wasCheckInOpenRef = useRef<boolean>(false);
  const isDesktopApp =
    typeof window !== 'undefined' && Boolean(window.rafiqDesktop?.isDesktop);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {

    }
  }, [settings]);

  useEffect(() => {
    const dict = getDictionary(activeLanguage);
    document.title = dict.brandName;
  }, [activeLanguage]);

  const handleConfirmLanguageRestart = useCallback(
    async (nextLang: AppLanguage) => {
      persistLanguageSelection(nextLang);
      const nextTrayLabels = buildTrayLabelsForLanguage(nextLang);
      const nextDir = isRtlLanguage(nextLang) ? 'rtl' : 'ltr';
      const bridge = window.rafiqDesktop;
      if (bridge?.isDesktop) {
        bridge.syncDesktopSettings({
          launchAtWindowsStartup: settings.lock.launchAtWindowsStartup,
          topCenterGadgetEnabled: settings.lock.topCenterGadgetEnabled,
          coverAllMonitorsWindows: settings.lock.coverAllMonitorsWindows,
          startMinimizedToTray: settings.lock.startMinimizedToTray,
          pauseMediaBeforeLockAndAzan: settings.lock.pauseMediaBeforeLockAndAzan,
          language: nextLang,
          dir: nextDir,
          theme: settings.theme,
          trayLabels: nextTrayLabels,
        });
        if (bridge.restartApp) {
          await bridge.restartApp(nextLang, nextTrayLabels);
          return;
        }
      }
      window.location.reload();
    },
    [
      settings.lock.coverAllMonitorsWindows,
      settings.lock.launchAtWindowsStartup,
      settings.lock.pauseMediaBeforeLockAndAzan,
      settings.lock.startMinimizedToTray,
      settings.lock.topCenterGadgetEnabled,
      settings.theme,
    ]
  );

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
    prayerLogRef.current = prayerLog;
    try {
      localStorage.setItem(LOG_STORAGE_KEY, JSON.stringify(prayerLog));
    } catch {

    }
  }, [prayerLog]);

  useEffect(() => {
    pendingCheckInRef.current = pendingCheckIn;
    try {
      if (pendingCheckIn) {
        localStorage.setItem(PENDING_CHECKIN_STORAGE_KEY, JSON.stringify(pendingCheckIn));
      } else {
        localStorage.removeItem(PENDING_CHECKIN_STORAGE_KEY);
      }
    } catch {

    }
  }, [pendingCheckIn]);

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
    if (isDesktopApp) {
      azanAudioEngine.unlockAudioContext();
      setAudioUnlocked(true);
    }
    const handleFirstGesture = () => {
      azanAudioEngine.unlockAudioContext();
      setAudioUnlocked(true);
      try {
        localStorage.setItem(AUDIO_ACK_STORAGE_KEY, '1');
      } catch {

      }
    };
    window.addEventListener('pointerdown', handleFirstGesture, { once: true });
    window.addEventListener('keydown', handleFirstGesture, { once: true });
    return () => {
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
    };
  }, [isDesktopApp]);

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

  const tomorrowSchedule = useMemo(() => {
    const tomorrow = new Date(todaySchedule.date);
    tomorrow.setDate(tomorrow.getDate() + 1);
    return computeDailySchedule(tomorrow, settings);
  }, [todaySchedule, settings.location, settings.method, settings.madhab, settings.adjustments, settings.lock.leadMinutes]);

  const nextPrayer = useMemo(
    () => computeNextPrayerInfo(now, todaySchedule, settings, tomorrowSchedule),
    [now, todaySchedule, settings, tomorrowSchedule]
  );

  const obligatoryPrayersToday = useMemo(
    () => todaySchedule.prayers.filter((p) => p.isObligatory),
    [todaySchedule.prayers]
  );

  const latestPassedObligatoryIndex = useMemo(() => {
    const nowMs = now.getTime();
    let lastIdx = -1;
    for (let i = 0; i < obligatoryPrayersToday.length; i += 1) {
      if (obligatoryPrayersToday[i].time.getTime() <= nowMs) {
        lastIdx = i;
      }
    }
    return lastIdx;
  }, [now, obligatoryPrayersToday]);

  const currentActivePrayer =
    latestPassedObligatoryIndex >= 0
      ? obligatoryPrayersToday[latestPassedObligatoryIndex]
      : null;

  useEffect(() => {
    if (latestPassedObligatoryIndex <= 0) return;
    const earlierIds = obligatoryPrayersToday
      .slice(0, latestPassedObligatoryIndex)
      .map((p) => p.id as ObligatoryPrayerId);
    if (earlierIds.length === 0) return;

    setPrayerLog((prev) => {
      const baseCompleted = prev.dateKey === dateKey ? { ...prev.completed } : {};
      const baseMissed = prev.dateKey === dateKey ? { ...(prev.missed ?? {}) } : {};
      let changed = prev.dateKey !== dateKey;
      const stamp = new Date().toISOString();

      for (const id of earlierIds) {
        if (!baseCompleted[id] && !baseMissed[id]) {
          baseMissed[id] = stamp;
          changed = true;
        }
      }

      if (!changed) return prev;
      const nextLog: PrayerLogRecord = {
        dateKey,
        completed: baseCompleted,
        missed: baseMissed,
      };
      try {
        localStorage.setItem(LOG_STORAGE_KEY, JSON.stringify(nextLog));
      } catch {

      }
      return nextLog;
    });
  }, [dateKey, latestPassedObligatoryIndex, obligatoryPrayersToday]);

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
      setPrayerLog((prev) =>
        prev.dateKey === key ? prev : { dateKey: key, completed: {}, missed: {} }
      );
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [needsOneSecondTick]);

  const isRamadanActive = useMemo(() => getHijriParts(todaySchedule.date).month === 9, [todaySchedule.date]);

  const enterFullscreenSafe = useCallback(() => {
    if (window.rafiqDesktop?.isDesktop) return;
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
    if (window.rafiqDesktop?.isDesktop && window.rafiqDesktop.showFloatingAlert) {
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
                ? { ...prev, phase: 'awaiting-confirmation', azanEndedAt: Date.now() }
                : prev
            );
          },
        });
      };

      if (
        settings.lock.pauseMediaBeforeLockAndAzan &&
        window.rafiqDesktop?.isDesktop &&
        window.rafiqDesktop.pauseExternalMedia
      ) {
        const pausePromise = window.rafiqDesktop.pauseExternalMedia().catch((err) => {
          console.error('[Rafiq] External media pause failed:', err);
        });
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
    const targetPrayerDateKey = getLocalDateKey(nextPrayer.prayer.time);
    const scheduleInstanceKey = `${targetPrayerDateKey}:${prayerId}`;
    if (dismissedScheduledKeysRef.current.has(scheduleInstanceKey)) return;
    const isTargetCompleted = !nextPrayer.isTomorrow && Boolean(prayerLog.completed[prayerId]);
    if (isTargetCompleted) return;

    const prevPending = pendingCheckInRef.current;
    if (prevPending) {
      window.rafiqDesktop?.schedulePrayerCheckInReminder?.(null, null);
      window.rafiqDesktop?.hidePrayerCheckIn?.();
      setPendingCheckIn(null);
    }

    const lockingIdx = nextPrayer.isTomorrow
      ? obligatoryPrayersToday.length
      : obligatoryPrayersToday.findIndex((p) => p.id === prayerId);
    const idsToMarkMissed = new Set<ObligatoryPrayerId>();
    if (lockingIdx > 0) {
      for (let i = 0; i < lockingIdx; i += 1) {
        idsToMarkMissed.add(obligatoryPrayersToday[i].id as ObligatoryPrayerId);
      }
    }
    if (
      prevPending &&
      prevPending.dateKey === dateKey &&
      `${prevPending.dateKey}:${prevPending.prayerId}` !== scheduleInstanceKey
    ) {
      idsToMarkMissed.add(prevPending.prayerId);
    }

    if (idsToMarkMissed.size > 0) {
      setPrayerLog((prev) => {
        const baseCompleted = prev.dateKey === dateKey ? { ...prev.completed } : {};
        const baseMissed = prev.dateKey === dateKey ? { ...(prev.missed ?? {}) } : {};
        let changed = prev.dateKey !== dateKey;
        const stamp = new Date().toISOString();
        idsToMarkMissed.forEach((missedId) => {
          if (!baseCompleted[missedId] && !baseMissed[missedId]) {
            baseMissed[missedId] = stamp;
            changed = true;
          }
        });
        if (!changed) return prev;
        const nextLog: PrayerLogRecord = {
          dateKey,
          completed: baseCompleted,
          missed: baseMissed,
        };
        try {
          localStorage.setItem(LOG_STORAGE_KEY, JSON.stringify(nextLog));
        } catch {

        }
        return nextLog;
      });
    }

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
    obligatoryPrayersToday,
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
    const nowMs = nowDate.getTime();
    const currentDateKey = getLocalDateKey(nowDate);
    const prayerDateKey = getLocalDateKey(lockSession.prayerTime);
    const prayerId = lockSession.prayerId;
    dismissedScheduledKeysRef.current.add(`${dateKey}:${prayerId}`);
    dismissedScheduledKeysRef.current.add(`${currentDateKey}:${prayerId}`);
    dismissedScheduledKeysRef.current.add(`${prayerDateKey}:${prayerId}`);

    const currentLog = prayerLogRef.current;
    const alreadyPrayed =
      currentLog.dateKey === prayerDateKey && Boolean(currentLog.completed[prayerId]);

    if (!alreadyPrayed) {
      const scheduleForNow = computeDailySchedule(nowDate, settings);
      const nextLockStartMs = computeNextLockStartMs(
        nowDate,
        scheduleForNow,
        settings,
        `${prayerDateKey}:${prayerId}`
      );
      const canRemind = shouldScheduleCheckInReminder(
        nowMs,
        nextLockStartMs,
        PRAYER_CHECKIN_INTERVAL_MS
      );
      setPendingCheckIn({
        prayerId,
        prayerNameAr: lockSession.prayerNameAr,
        prayerNameEn: lockSession.prayerNameEn,
        dateKey: prayerDateKey,
        nextReminderAt: canRemind ? nowMs + PRAYER_CHECKIN_INTERVAL_MS : null,
        isPopupOpen: false,
      });
    }

    setNow(nowDate);
    setLockSession(null);
  }, [dateKey, exitFullscreenSafe, lockSession, settings]);

  useEffect(() => {
    if (!lockSession || lockSession.phase !== 'awaiting-confirmation') return;
    const endedAt = lockSession.azanEndedAt ?? Date.now();
    const remainingMs = Math.max(0, endedAt + AUTO_UNLOCK_DELAY_MS - Date.now());
    const timerId = window.setTimeout(() => {
      handleUnlockConfirmed();
    }, remainingMs);
    return () => window.clearTimeout(timerId);
  }, [lockSession, handleUnlockConfirmed]);

  useEffect(() => {
    if (!lockSession || lockSession.phase !== 'awaiting-confirmation') return;
    if (typeof lockSession.azanEndedAt !== 'number') return;
    if (now.getTime() - lockSession.azanEndedAt >= AUTO_UNLOCK_DELAY_MS) {
      handleUnlockConfirmed();
    }
  }, [lockSession, now, handleUnlockConfirmed]);

  const sunriseTimeMs = useMemo(() => {
    const sunriseEntry = todaySchedule.prayers.find((p) => p.id === 'sunrise');
    return sunriseEntry ? sunriseEntry.time.getTime() : null;
  }, [todaySchedule.prayers]);

  const isNowAfterSunrise = sunriseTimeMs !== null && now.getTime() >= sunriseTimeMs;

  const buildCheckInPayload = useCallback(
    (pending: PendingPrayerCheckIn, referenceMs: number): PrayerCheckInPayload => {
      const dict = getDictionary(activeLanguage);
      const isBilingualDefault = activeLanguage === 'default';
      const isFajrAfterSunrise =
        pending.prayerId === 'fajr' &&
        pending.dateKey === dateKey &&
        sunriseTimeMs !== null &&
        referenceMs >= sunriseTimeMs;
      const displayNameAr = isFajrAfterSunrise ? 'الصبح' : pending.prayerNameAr;
      const displayNameEn = isFajrAfterSunrise ? 'Subh' : pending.prayerNameEn;
      const localizedPrayer = isFajrAfterSunrise
        ? dict.checkIn.subhPrayerName
        : dict.prayers[pending.prayerId];
      return {
        prayerId: pending.prayerId,
        prayerNameAr: displayNameAr,
        prayerNameEn: displayNameEn,
        prayerNameLocalized: isBilingualDefault
          ? `${localizedPrayer} · ${displayNameAr}`
          : localizedPrayer,
        dateKey: pending.dateKey,
        theme: settings.theme,
        language: activeLanguage,
        dir: isRtlLanguage(activeLanguage) ? 'rtl' : 'ltr',
        badgeText: dict.checkIn.badge,
        questionText: interpolate(dict.checkIn.question, {
          prayer: isBilingualDefault ? displayNameAr : localizedPrayer,
        }),
        yesLabel: dict.checkIn.yesButton,
        noLabel: dict.checkIn.noButton,
        reminderNote: dict.checkIn.reminderNote,
        isAfterSunrise: isFajrAfterSunrise,
        fajrPassedNotice: isFajrAfterSunrise ? dict.checkIn.fajrPassedNotice : undefined,
      };
    },
    [activeLanguage, dateKey, settings.theme, sunriseTimeMs]
  );

  const evaluateDuePrayerCheckIn = useCallback(
    (forceDue = false) => {
      const active = pendingCheckInRef.current;
      if (!active || active.isPopupOpen || active.nextReminderAt === null) return;

      const currentLog = prayerLogRef.current;
      if (currentLog.dateKey === active.dateKey && currentLog.completed[active.prayerId]) {
        setPendingCheckIn(null);
        return;
      }

      const nowDate = new Date();
      const nowMs = nowDate.getTime();
      if (!forceDue && nowMs < active.nextReminderAt) return;

      const scheduleNow = computeDailySchedule(nowDate, settings);
      const nextLockStartMs = computeNextLockStartMs(
        nowDate,
        scheduleNow,
        settings,
        `${active.dateKey}:${active.prayerId}`
      );

      if (nextLockStartMs - nowMs <= IMMINENT_LOCK_GUARD_MS) {
        setPendingCheckIn((prev) =>
          prev && prev.prayerId === active.prayerId && prev.dateKey === active.dateKey
            ? { ...prev, isPopupOpen: false, nextReminderAt: null }
            : prev
        );
        return;
      }

      setPendingCheckIn((prev) =>
        prev && prev.prayerId === active.prayerId && prev.dateKey === active.dateKey
          ? { ...prev, isPopupOpen: true, nextReminderAt: null }
          : prev
      );
    },
    [settings]
  );

  useEffect(() => {
    if (lockSession) return;

    if (!currentActivePrayer) {
      if (pendingCheckIn) {
        window.rafiqDesktop?.schedulePrayerCheckInReminder?.(null, null);
        window.rafiqDesktop?.hidePrayerCheckIn?.();
        setPendingCheckIn(null);
      }
      return;
    }

    const currentId = currentActivePrayer.id as ObligatoryPrayerId;
    const isCurrentCompleted =
      prayerLog.dateKey === dateKey && Boolean(prayerLog.completed[currentId]);
    const isCurrentMissed =
      prayerLog.dateKey === dateKey && Boolean(prayerLog.missed?.[currentId]);

    if (isCurrentCompleted || isCurrentMissed) {
      if (pendingCheckIn) {
        window.rafiqDesktop?.schedulePrayerCheckInReminder?.(null, null);
        window.rafiqDesktop?.hidePrayerCheckIn?.();
        setPendingCheckIn(null);
      }
      return;
    }

    if (
      pendingCheckIn &&
      pendingCheckIn.dateKey === dateKey &&
      pendingCheckIn.prayerId === currentId
    ) {
      return;
    }

    if (pendingCheckIn?.isPopupOpen) {
      window.rafiqDesktop?.hidePrayerCheckIn?.();
    }

    const nowDate = new Date();
    const nowMs = nowDate.getTime();
    const nextLockStartMs = computeNextLockStartMs(
      nowDate,
      todaySchedule,
      settings,
      `${dateKey}:${currentId}`,
      tomorrowSchedule
    );
    const canRemind = shouldScheduleCheckInReminder(
      nowMs,
      nextLockStartMs,
      PRAYER_CHECKIN_INTERVAL_MS
    );

    setPendingCheckIn({
      prayerId: currentId,
      prayerNameAr: currentActivePrayer.nameAr,
      prayerNameEn: currentActivePrayer.nameEn,
      dateKey,
      nextReminderAt: canRemind ? nowMs + PRAYER_CHECKIN_INTERVAL_MS : null,
      isPopupOpen: false,
    });
  }, [
    currentActivePrayer,
    dateKey,
    lockSession,
    pendingCheckIn,
    prayerLog.completed,
    prayerLog.dateKey,
    prayerLog.missed,
    settings,
    todaySchedule,
    tomorrowSchedule,
  ]);

  useEffect(() => {
    if (lockSession) return;
    if (!pendingCheckIn || pendingCheckIn.isPopupOpen || pendingCheckIn.nextReminderAt === null) {
      return;
    }

    const delayMs = Math.max(0, pendingCheckIn.nextReminderAt - Date.now());
    const timerId = window.setTimeout(() => {
      evaluateDuePrayerCheckIn();
    }, delayMs);
    return () => window.clearTimeout(timerId);
  }, [lockSession, pendingCheckIn, evaluateDuePrayerCheckIn]);

  useEffect(() => {
    if (lockSession) return;
    if (!pendingCheckIn || pendingCheckIn.isPopupOpen || pendingCheckIn.nextReminderAt === null) {
      return;
    }
    if (now.getTime() >= pendingCheckIn.nextReminderAt) {
      evaluateDuePrayerCheckIn();
    }
  }, [now, lockSession, pendingCheckIn, evaluateDuePrayerCheckIn]);

  useEffect(() => {
    const bridge = window.rafiqDesktop;
    if (!bridge?.isDesktop || !bridge.schedulePrayerCheckInReminder) return;

    if (
      lockSession ||
      !pendingCheckIn ||
      pendingCheckIn.isPopupOpen ||
      pendingCheckIn.nextReminderAt === null
    ) {
      bridge.schedulePrayerCheckInReminder(null, null);
      return;
    }

    const stagedPayload = buildCheckInPayload(pendingCheckIn, pendingCheckIn.nextReminderAt);
    bridge.schedulePrayerCheckInReminder(Math.round(pendingCheckIn.nextReminderAt), stagedPayload);
  }, [buildCheckInPayload, lockSession, pendingCheckIn]);

  useEffect(() => {
    const bridge = window.rafiqDesktop;
    if (!bridge?.isDesktop || !bridge.scheduleNextLockDeadline) return;

    const prayerId = nextPrayer.prayer.id as ObligatoryPrayerId;
    const targetPrayerDateKey = getLocalDateKey(nextPrayer.prayer.time);
    const isPrayerLockEnabled =
      settings.lock.enabled && settings.lock.enabledPrayers[prayerId];
    const scheduleInstanceKey = `${targetPrayerDateKey}:${prayerId}`;
    const isTargetCompleted = !nextPrayer.isTomorrow && Boolean(prayerLog.completed[prayerId]);
    const alreadyHandled =
      Boolean(lockSession) ||
      !isPrayerLockEnabled ||
      isTargetCompleted ||
      dismissedScheduledKeysRef.current.has(scheduleInstanceKey);

    if (alreadyHandled) {
      bridge.scheduleNextLockDeadline(null);
      return;
    }

    const lockAtMs = nextPrayer.lockStartsAt.getTime();
    bridge.scheduleNextLockDeadline(Number.isFinite(lockAtMs) ? Math.round(lockAtMs) : null);
  }, [
    dateKey,
    lockSession,
    nextPrayer.isTomorrow,
    nextPrayer.lockStartsAt,
    nextPrayer.prayer.id,
    nextPrayer.prayer.time,
    prayerLog.completed,
    settings.lock.enabled,
    settings.lock.enabledPrayers,
  ]);

  useEffect(() => {
    const bridge = window.rafiqDesktop;
    if (!bridge?.isDesktop) return;

    let lockFollowUpTimer: number | null = null;

    const unsubCheckInDue = bridge.onCheckInTimerDue?.(() => {
      setNow(new Date());
      evaluateDuePrayerCheckIn(true);
    });
    const unsubLockDue = bridge.onLockTimerDue?.(() => {
      setNow(new Date());
      if (lockFollowUpTimer !== null) {
        window.clearTimeout(lockFollowUpTimer);
      }
      lockFollowUpTimer = window.setTimeout(() => {
        lockFollowUpTimer = null;
        setNow(new Date());
      }, 300);
    });

    return () => {
      if (lockFollowUpTimer !== null) {
        window.clearTimeout(lockFollowUpTimer);
      }
      unsubCheckInDue?.();
      unsubLockDue?.();
    };
  }, [evaluateDuePrayerCheckIn]);

  const handlePrayerCheckInAnswer = useCallback(
    (
      answer: 'prayed' | 'not-yet',
      targetPrayerId?: ObligatoryPrayerId,
      targetDateKey?: string
    ) => {
      const active = pendingCheckInRef.current;
      const prayerId = targetPrayerId ?? active?.prayerId;
      const checkInDateKey = targetDateKey ?? active?.dateKey;
      if (!prayerId || !checkInDateKey) return;

      const nowDate = new Date();
      const nowMs = nowDate.getTime();
      const currentDateKey = getLocalDateKey(nowDate);

      if (answer === 'prayed') {
        if (checkInDateKey === currentDateKey) {
          setPrayerLog((prev) => {
            const nextCompleted =
              prev.dateKey === currentDateKey ? { ...prev.completed } : {};
            const nextMissed =
              prev.dateKey === currentDateKey ? { ...(prev.missed ?? {}) } : {};
            nextCompleted[prayerId] = nowDate.toISOString();
            delete nextMissed[prayerId];
            const nextLog: PrayerLogRecord = {
              dateKey: currentDateKey,
              completed: nextCompleted,
              missed: nextMissed,
            };
            try {
              localStorage.setItem(LOG_STORAGE_KEY, JSON.stringify(nextLog));
            } catch {

            }
            return nextLog;
          });
        }
        window.rafiqDesktop?.schedulePrayerCheckInReminder?.(null, null);
        window.rafiqDesktop?.hidePrayerCheckIn?.();
        setPendingCheckIn(null);
        return;
      }

      const scheduleNow = computeDailySchedule(nowDate, settings);
      const nextLockStartMs = computeNextLockStartMs(
        nowDate,
        scheduleNow,
        settings,
        `${checkInDateKey}:${prayerId}`
      );
      const canRemind = shouldScheduleCheckInReminder(
        nowMs,
        nextLockStartMs,
        PRAYER_CHECKIN_INTERVAL_MS
      );

      window.rafiqDesktop?.hidePrayerCheckIn?.();
      setPendingCheckIn((prev) => {
        if (!prev || prev.prayerId !== prayerId || prev.dateKey !== checkInDateKey) {
          return prev;
        }
        return {
          ...prev,
          isPopupOpen: false,
          nextReminderAt: canRemind ? nowMs + PRAYER_CHECKIN_INTERVAL_MS : null,
        };
      });
    },
    [settings]
  );

  const activeCheckInPayload: PrayerCheckInPayload | null = useMemo(() => {
    if (lockSession || !pendingCheckIn?.isPopupOpen) return null;
    const referenceMs = isNowAfterSunrise && sunriseTimeMs !== null ? sunriseTimeMs : 0;
    return buildCheckInPayload(pendingCheckIn, referenceMs);
  }, [buildCheckInPayload, isNowAfterSunrise, lockSession, pendingCheckIn, sunriseTimeMs]);

  useEffect(() => {
    const bridge = window.rafiqDesktop;
    if (!bridge?.isDesktop) return;
    if (activeCheckInPayload) {
      wasCheckInOpenRef.current = true;
      bridge.showPrayerCheckIn?.(activeCheckInPayload);
    } else if (wasCheckInOpenRef.current) {
      wasCheckInOpenRef.current = false;
      bridge.hidePrayerCheckIn?.();
    }
  }, [activeCheckInPayload]);

  useEffect(() => {
    const bridge = window.rafiqDesktop;
    if (!bridge?.isDesktop || !bridge.onPrayerCheckInResponse) return;
    return bridge.onPrayerCheckInResponse((res) => {
      if (!res || (res.answer !== 'prayed' && res.answer !== 'not-yet')) return;
      handlePrayerCheckInAnswer(res.answer, res.prayerId, res.dateKey);
    });
  }, [handlePrayerCheckInAnswer]);

  const handleTogglePrayerCompleted = useCallback(
    (id: ObligatoryPrayerId) => {
      const nowDate = new Date();
      const nowMs = nowDate.getTime();
      const entry = todaySchedule.prayers.find((p) => p.id === id);
      if (!entry || entry.time.getTime() > nowMs) {
        return;
      }

      const obligatoryIdx = obligatoryPrayersToday.findIndex((p) => p.id === id);
      let currentPassedIdx = -1;
      for (let i = 0; i < obligatoryPrayersToday.length; i += 1) {
        if (obligatoryPrayersToday[i].time.getTime() <= nowMs) {
          currentPassedIdx = i;
        }
      }
      const isEarlierThanCurrent =
        obligatoryIdx !== -1 &&
        currentPassedIdx !== -1 &&
        obligatoryIdx < currentPassedIdx;

      const currentDateKey = getLocalDateKey(nowDate);
      const currentLog = prayerLogRef.current;
      const wasCompleted =
        currentLog.dateKey === currentDateKey && Boolean(currentLog.completed[id]);
      const markedAsPrayed = !wasCompleted;

      setPrayerLog((prev) => {
        const nextCompleted =
          prev.dateKey === currentDateKey ? { ...prev.completed } : {};
        const nextMissed =
          prev.dateKey === currentDateKey ? { ...(prev.missed ?? {}) } : {};

        if (nextCompleted[id]) {
          delete nextCompleted[id];
          if (isEarlierThanCurrent) {
            nextMissed[id] = nowDate.toISOString();
          } else {
            delete nextMissed[id];
          }
        } else {
          nextCompleted[id] = nowDate.toISOString();
          delete nextMissed[id];
        }

        const nextLog: PrayerLogRecord = {
          dateKey: currentDateKey,
          completed: nextCompleted,
          missed: nextMissed,
        };
        try {
          localStorage.setItem(LOG_STORAGE_KEY, JSON.stringify(nextLog));
        } catch {

        }
        return nextLog;
      });

      if (
        markedAsPrayed &&
        pendingCheckInRef.current &&
        pendingCheckInRef.current.dateKey === currentDateKey &&
        pendingCheckInRef.current.prayerId === id
      ) {
        window.rafiqDesktop?.schedulePrayerCheckInReminder?.(null, null);
        window.rafiqDesktop?.hidePrayerCheckIn?.();
        setPendingCheckIn(null);
      }
    },
    [obligatoryPrayersToday, todaySchedule.prayers]
  );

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
      const { downloadWindowsRustZip } = await import('./utils/windowsPackageBuilder');
      await downloadWindowsRustZip(settings);
    } finally {
      setDownloadingWindowsPackage(false);
    }
  }, [isDesktopApp, settings]);

  useEffect(() => {
    const bridge = window.rafiqDesktop;
    if (!bridge?.isDesktop) return;

    const unsubBackendError = bridge.onBackendError?.((err) => {
      setDesktopError(err);
    });

    bridge
      .getAppInfo?.()
      .then((info) => {
        if (info?.version) {
          setCurrentAppVersion(info.version);
        }
      })
      .catch((err) => {
        console.error('[Rafiq] Failed to read desktop app info:', err);
      });

    if (!localStorage.getItem(SETTINGS_STORAGE_KEY)) {
      bridge
        .getInitialSettings()
        .then((initial) => {
          if (initial) {
            setSettings(mergeSettingsWithDefaults(initial));
          }
        })
        .catch((err) => {
          console.error('[Rafiq] Failed to load initial desktop settings:', err);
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
              const country = resolveCanonicalCountry(
                loc.country || nearest?.country,
                tz,
                { latitude: lat, longitude: lng }
              );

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
            .catch((err) => {
              console.error('[Rafiq] Initial Windows location lookup failed:', err);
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
      unsubBackendError?.();
    };
  }, []);

  useEffect(() => {
    const bridge = window.rafiqDesktop;
    if (!bridge?.isDesktop) return;

    bridge.syncDesktopSettings({
      launchAtWindowsStartup: settings.lock.launchAtWindowsStartup,
      topCenterGadgetEnabled: settings.lock.topCenterGadgetEnabled,
      coverAllMonitorsWindows: settings.lock.coverAllMonitorsWindows,
      startMinimizedToTray: settings.lock.startMinimizedToTray,
      pauseMediaBeforeLockAndAzan: settings.lock.pauseMediaBeforeLockAndAzan,
      language: activeLanguage,
      dir: isRtlLanguage(activeLanguage) ? 'rtl' : 'ltr',
      theme: settings.theme,
      trayLabels: buildTrayLabelsForLanguage(activeLanguage),
    });
  }, [
    activeLanguage,
    settings.lock.coverAllMonitorsWindows,
    settings.lock.launchAtWindowsStartup,
    settings.lock.pauseMediaBeforeLockAndAzan,
    settings.lock.startMinimizedToTray,
    settings.lock.topCenterGadgetEnabled,
    settings.theme,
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
  const isNextPrayerCompleted =
    !nextPrayer.isTomorrow && Boolean(prayerLog.completed[nextPrayerId]);
  const isInEarlyAlertPollingWindow =
    hasPendingEarlyCheckpoint &&
    !isNextPrayerCompleted &&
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
        .catch((err) => {
          console.error('[Rafiq] System activity sensor failed:', err);
        })
        .finally(() => {
          inFlight = false;
        });
    };

    poll();
    const intervalId = window.setInterval(poll, 10_000);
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
    const dict = getDictionary(activeLanguage);
    const localizedPrayer = dict.prayers[nextPrayer.prayer.id];
    const lockClockStr = formatLocaleClockCached(
      nextPrayer.lockStartsAt,
      activeLanguage,
      settings.timeFormat,
      settings.location.timezone
    );
    const prayerClockStr = formatLocaleClockCached(
      nextPrayer.prayer.time,
      activeLanguage,
      settings.timeFormat,
      settings.location.timezone
    );
    const alertTitle =
      detectedActivity.category === 'game'
        ? dict.gadget.gamingReminderTitle
        : detectedActivity.category === 'movie'
          ? dict.gadget.movieReminderTitle
          : dict.gadget.renderReminderTitle;
    presentFloatingAlert({
      activityCategory: detectedActivity.category,
      appName: detectedActivity.appName || alertTitle,
      gpuLoadPct: detectedActivity.gpuLoadPct,
      prayerNameEn: nextPrayer.prayer.nameEn,
      prayerNameAr: nextPrayer.prayer.nameAr,
      prayerNameLocalized: localizedPrayer,
      prayerClock: prayerClockStr,
      lockClock: lockClockStr,
      minutesUntilLock: minsLeft,
      pauseMediaEnabled: settings.lock.pauseMediaBeforeLockAndAzan,
      language: activeLanguage,
      dir: isRtlLanguage(activeLanguage) ? 'rtl' : 'ltr',
      titleText: alertTitle,
      bodyText: interpolate(
        dict.gadget.reminderBody,
        {
          prayer: localizedPrayer,
          mins: minsLeft,
          lockClock: lockClockStr,
        },
        activeLanguage
      ),
      pauseMediaText: dict.gadget.pauseMediaActive,
      dismissLabel: dict.gadget.dismissReminder,
    });
  }, [
    activeLanguage,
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
    if (!bridge?.isDesktop) return;

    const dict = getDictionary(activeLanguage);
    const localizedPrayer = dict.prayers[nextPrayer.prayer.id];
    const prayerClock = formatLocaleClockCached(
      nextPrayer.prayer.time,
      activeLanguage,
      settings.timeFormat,
      settings.location.timezone
    );
    const lockClock = formatLocaleClockCached(
      nextPrayer.lockStartsAt,
      activeLanguage,
      settings.timeFormat,
      settings.location.timezone
    );
    const rawCountdown = formatCountdownHMS(nextPrayer.msUntilPrayer);
    const gadgetRawCountdown = isGadgetExpanded ? rawCountdown : `${rawCountdown.slice(0, 5)}:00`;
    const countdown = formatDigitsForLanguage(gadgetRawCountdown, activeLanguage);

    const trayTooltip = interpolate(
      dict.tray.tooltipFormat,
      {
        prayer: localizedPrayer,
        time: prayerClock,
        countdown: formatDigitsForLanguage(
          isWindowVisible || isGadgetExpanded ? rawCountdown : rawCountdown.slice(0, 5),
          activeLanguage
        ),
      },
      activeLanguage
    );
    if (trayTooltip !== lastTrayTooltipRef.current) {
      lastTrayTooltipRef.current = trayTooltip;
      bridge.updateTrayTooltip(trayTooltip);
    }

    const gadgetPayload = {
      nameAr: nextPrayer.prayer.nameAr,
      nameEn: nextPrayer.prayer.nameEn,
      prayerName: localizedPrayer,
      prayerClock,
      lockClock,
      countdown,
      lockEnabled: settings.lock.enabled,
      isRamadanActive,
      city: localizeCityForLanguage(settings.location.city, activeLanguage),
      language: activeLanguage,
      dir: (isRtlLanguage(activeLanguage) ? 'rtl' : 'ltr') as 'ltr' | 'rtl',
      nextPrayerLabel: dict.gadget.nextPrayer,
      lockLabel: settings.lock.enabled
        ? interpolate(dict.gadget.lockStartsAt, { time: lockClock }, activeLanguage)
        : dict.gadget.lockOff,
      openLabel: dict.gadget.openApp,
    };
    const serialized = JSON.stringify(gadgetPayload);
    if (serialized !== lastGadgetSyncJsonRef.current) {
      lastGadgetSyncJsonRef.current = serialized;
      bridge.syncGadget(gadgetPayload);
    }
  }, [
    activeLanguage,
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
    if (!bridge?.isDesktop) return;

    const isLockedNow = Boolean(lockSession);
    if (isLockedNow && !wasLockedRef.current) {
      wasLockedRef.current = true;
      bridge.engageLock();
    } else if (!isLockedNow && wasLockedRef.current) {
      wasLockedRef.current = false;
      bridge.releaseLock();
    }
  }, [lockSession]);

  const handleToggleTheme = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  }, []);

  const handleOpenMobileMenu = useCallback(() => {
    setMobileMenuOpen(true);
  }, []);

  const handleCloseMobileMenu = useCallback(() => {
    setMobileMenuOpen(false);
  }, []);

  const handleUnlockAudio = useCallback(() => {
    azanAudioEngine.unlockAudioContext();
    setAudioUnlocked(true);
    try {
      localStorage.setItem(AUDIO_ACK_STORAGE_KEY, '1');
    } catch {

    }
  }, []);

  const handleStopPreview = useCallback(() => {
    azanAudioEngine.stop();
  }, []);

  const handleAnsweredPrayed = useCallback(() => {
    handlePrayerCheckInAnswer('prayed');
  }, [handlePrayerCheckInAnswer]);

  const handleAnsweredNotYet = useCallback(() => {
    handlePrayerCheckInAnswer('not-yet');
  }, [handlePrayerCheckInAnswer]);

  const handleOpenUpdateRelease = useCallback((url: string) => {
    void window.rafiqDesktop?.openExternalUrl?.(url);
  }, []);

  return (
    <LanguageProvider lang={activeLanguage}>
      <div className="min-h-screen flex bg-[#F6F7F8] dark:bg-[#0B0F14] text-slate-900 dark:text-slate-100">
        <Sidebar
          activeSection={activeSection}
          onSelectSection={setActiveSection}
          nextPrayer={nextPrayer}
          settings={settings}
          appVersion={currentAppVersion}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={handleCloseMobileMenu}
        />

        <div className="flex-1 min-w-0 flex flex-col">
          <TopBar
            activeSection={activeSection}
            theme={settings.theme}
            onToggleTheme={handleToggleTheme}
            onOpenMobileMenu={handleOpenMobileMenu}
            availableUpdate={availableUpdate}
            onOpenUpdateRelease={
              isDesktopApp && window.rafiqDesktop?.openExternalUrl
                ? handleOpenUpdateRelease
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
            {desktopError && (
              <div
                role="alert"
                dir="ltr"
                className="mb-4 flex items-start justify-between gap-3 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs text-rose-900 dark:border-rose-500/40 dark:bg-rose-950/50 dark:text-rose-100"
              >
                <div className="min-w-0 flex-1 break-words">
                  <span className="font-mono font-semibold">
                    [{desktopError.subsystem}:{desktopError.operation}]
                    {desktopError.code ? ` (${desktopError.code})` : ''}
                  </span>{' '}
                  <span>{desktopError.message}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setDesktopError(null)}
                  aria-label="Dismiss error"
                  className="shrink-0 rounded-md px-2 py-0.5 font-semibold text-rose-700 hover:bg-rose-200/70 dark:text-rose-200 dark:hover:bg-rose-800/60"
                >
                  ×
                </button>
              </div>
            )}
            {activeSection === 'schedule' && (
              <ScheduleView
                now={now}
                schedule={todaySchedule}
                nextPrayer={nextPrayer}
                settings={settings}
                isRamadanActive={isRamadanActive}
                todayLog={prayerLog}
                audioUnlocked={audioUnlocked}
                onUnlockAudio={handleUnlockAudio}
                onUpdateSettings={setSettings}
                onTogglePrayerCompleted={handleTogglePrayerCompleted}
                onNavigate={setActiveSection}
              />
            )}

            <Suspense
              fallback={
                <div className="py-12 text-center text-xs text-slate-400">...</div>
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
                  onStopPreview={handleStopPreview}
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

              {activeSection === 'language' && (
                <LanguageControlView
                  currentLanguage={activeLanguage}
                  onConfirmLanguageRestart={handleConfirmLanguageRestart}
                />
              )}
            </Suspense>
          </main>
        </div>

        {!isDesktopApp &&
          !lockSession &&
          (settings.lock.topCenterGadgetEnabled || Boolean(floatingAlert)) && (
            <TopEdgeGadget
              nextPrayer={nextPrayer}
              settings={settings}
              isRamadanActive={isRamadanActive}
              alert={floatingAlert}
              onDismissAlert={dismissFloatingAlert}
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

        {!isDesktopApp && (
          <PrayerCheckInModal
            payload={activeCheckInPayload}
            onAnsweredPrayed={handleAnsweredPrayed}
            onAnsweredNotYet={handleAnsweredNotYet}
          />
        )}
      </div>
    </LanguageProvider>
  );
}
