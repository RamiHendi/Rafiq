import {
  AppSettings,
  DetectedActivityState,
  FloatingEarlyAlertPayload,
  PrayerCheckInPayload,
  PrayerCheckInResponse,
} from './prayer';

export interface DesktopGadgetPayload {
  nameAr: string;
  nameEn: string;
  prayerClock: string;
  lockClock: string;
  countdown: string;
  lockEnabled: boolean;
  isRamadanActive: boolean;
  city: string;
}

export interface DesktopSettingsSync {
  launchAtWindowsStartup: boolean;
  topCenterGadgetEnabled: boolean;
  coverAllMonitorsWindows: boolean;
  startMinimizedToTray: boolean;
  pauseMediaBeforeLockAndAzan: boolean;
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
}

export interface MediaPauseResult {
  pausedCount: number;
  apps: string[];
  mutedCount?: number;
  mutedApps?: string[];
}

export interface UpdateCheckResult {
  ok: boolean;
  currentVersion: string;
  latestVersion?: string;
  hasUpdate?: boolean;
  releaseUrl?: string;
  releaseName?: string;
  githubRepo?: string;
}

export interface RafiqDesktopBridge {
  isElectron: true;
  getInitialSettings: () => Promise<Partial<AppSettings> | null>;
  getAppInfo?: () => Promise<{ version: string; githubRepo: string }>;
  checkForUpdates?: (repoOverride?: string) => Promise<UpdateCheckResult>;
  openExternalUrl?: (url: string) => Promise<boolean>;
  detectWindowsLocation: (options?: {
    allowNetworkFallback?: boolean;
  }) => Promise<WindowsLocationResult>;
  getSystemActivity: (gpuThreshold?: number) => Promise<DetectedActivityState>;
  pauseExternalMedia: () => Promise<MediaPauseResult>;
  showFloatingAlert: (payload: FloatingEarlyAlertPayload) => void;
  hideFloatingAlert: () => void;
  showPrayerCheckIn?: (payload: PrayerCheckInPayload) => void;
  hidePrayerCheckIn?: () => void;
  onPrayerCheckInResponse?: (cb: (res: PrayerCheckInResponse) => void) => () => void;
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
}

declare global {
  interface Window {
    rafiqDesktop?: RafiqDesktopBridge;
  }
}
