import {
  AppSettings,
  DetectedActivityState,
  FloatingEarlyAlertPayload,
  PrayerCheckInPayload,
  PrayerCheckInResponse,
} from './prayer';
import { AppLanguage } from '../i18n/types';

export interface DesktopGadgetPayload {
  nameAr: string;
  nameEn: string;
  prayerName?: string;
  prayerClock: string;
  lockClock: string;
  countdown: string;
  lockEnabled: boolean;
  isRamadanActive: boolean;
  city: string;
  language?: AppLanguage;
  dir?: 'ltr' | 'rtl';
  nextPrayerLabel?: string;
  lockLabel?: string;
  openLabel?: string;
}

export interface DesktopTrayLabels {
  openApp: string;
  topCenterGadget: string;
  runAtStartup: string;
  quitApp: string;
  secondaryMonitorTitle: string;
  secondaryMonitorSubtitle: string;
}

export interface DesktopSettingsSync {
  launchAtWindowsStartup: boolean;
  topCenterGadgetEnabled: boolean;
  coverAllMonitorsWindows: boolean;
  startMinimizedToTray: boolean;
  pauseMediaBeforeLockAndAzan: boolean;
  theme?: 'light' | 'dark';
  language?: AppLanguage;
  dir?: 'ltr' | 'rtl';
  trayLabels?: DesktopTrayLabels;
}

export interface WindowsLocationResult {
  ok: boolean;
  latitude?: number;
  longitude?: number;
  accuracy?: number;
  city?: string;
  country?: string;
  timezone?: string;
  source?: 'windows-location-service' | 'network-fallback';
  error?: 'PERMISSION_DENIED' | 'DISABLED' | 'UNAVAILABLE';
  errorDetail?: string;
}

export interface MediaPauseResult {
  pausedCount: number;
  apps: string[];
  mutedCount?: number;
  mutedApps?: string[];
  errors?: string[];
}

export interface UpdateCheckResult {
  ok: boolean;
  currentVersion: string;
  latestVersion?: string;
  hasUpdate?: boolean;
  releaseUrl?: string;
  releaseName?: string;
  githubRepo?: string;
  error?: string;
}

export interface DesktopBackendError {
  timestamp: string;
  level: string;
  subsystem: string;
  operation: string;
  message: string;
  code?: string;
}

export interface DesktopDiagnosticsSnapshot {
  logPath: string;
  recentErrors: DesktopBackendError[];
}

export interface RafiqDesktopBridge {
  isDesktop: true;
  runtime: 'tauri-rust';
  getInitialSettings: () => Promise<Partial<AppSettings> | null>;
  getAppInfo?: () => Promise<{ version: string; githubRepo: string; isPortable?: boolean }>;
  getDiagnostics?: () => Promise<DesktopDiagnosticsSnapshot>;
  checkForUpdates?: (repoOverride?: string) => Promise<UpdateCheckResult>;
  openExternalUrl?: (url: string) => Promise<boolean>;
  restartApp?: (language?: AppLanguage, trayLabels?: DesktopTrayLabels) => Promise<boolean>;
  detectWindowsLocation: (options?: {
    allowNetworkFallback?: boolean;
  }) => Promise<WindowsLocationResult>;
  getSystemActivity: (gpuThreshold?: number) => Promise<DetectedActivityState>;
  pauseExternalMedia: () => Promise<MediaPauseResult>;
  showFloatingAlert: (payload: FloatingEarlyAlertPayload) => void;
  hideFloatingAlert: () => void;
  showPrayerCheckIn?: (payload: PrayerCheckInPayload) => void;
  hidePrayerCheckIn?: () => void;
  schedulePrayerCheckInReminder?: (
    fireAtMs: number | null,
    payload: PrayerCheckInPayload | null
  ) => void;
  scheduleNextLockDeadline?: (lockAtMs: number | null) => void;
  respondPrayerCheckIn?: (response: PrayerCheckInResponse) => void;
  onPrayerCheckInResponse?: (cb: (res: PrayerCheckInResponse) => void) => () => void;
  onCheckInTimerDue?: (cb: () => void) => () => void;
  onLockTimerDue?: (cb: () => void) => () => void;
  engageLock: () => void;
  releaseLock: () => void;
  updateTrayTooltip: (text: string) => void;
  syncGadget: (payload: DesktopGadgetPayload) => void;
  syncDesktopSettings: (opts: DesktopSettingsSync) => void;
  openMainWindow: () => void;
  onWindowVisibilityChanged?: (cb: (visible: boolean) => void) => () => void;
  onGadgetExpandedChanged?: (cb: (expanded: boolean) => void) => () => void;
  onDesktopFlagChanged: (
    cb: (patch: Partial<DesktopSettingsSync>) => void
  ) => () => void;
  onBackendError?: (cb: (err: DesktopBackendError) => void) => () => void;
}

declare global {
  interface Window {
    rafiqDesktop?: RafiqDesktopBridge;
  }
}
