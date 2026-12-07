import {
  DesktopGadgetPayload,
  DesktopSettingsSync,
  DesktopTrayLabels,
  MediaPauseResult,
  RafiqDesktopBridge,
  UpdateCheckResult,
  WindowsLocationResult,
} from '../types/desktopBridge';
import {
  AppSettings,
  DetectedActivityState,
  FloatingEarlyAlertPayload,
  PrayerCheckInPayload,
  PrayerCheckInResponse,
} from '../types/prayer';
import { AppLanguage } from '../i18n/types';

interface TauriEvent<T> {
  event: string;
  id: number;
  payload: T;
}

interface TauriGlobalApi {
  core?: {
    invoke: <T = unknown>(cmd: string, args?: Record<string, unknown>) => Promise<T>;
  };
  event?: {
    listen: <T = unknown>(
      event: string,
      handler: (event: TauriEvent<T>) => void
    ) => Promise<() => void>;
  };
}

interface TauriWindow extends Window {
  __TAURI__?: TauriGlobalApi;
  __TAURI_INTERNALS__?: {
    invoke?: <T = unknown>(cmd: string, args?: Record<string, unknown>) => Promise<T>;
  };
}

function getTauriInvoke():
  | (<T = unknown>(cmd: string, args?: Record<string, unknown>) => Promise<T>)
  | null {
  if (typeof window === 'undefined') return null;
  const win = window as TauriWindow;
  if (typeof win.__TAURI__?.core?.invoke === 'function') {
    return win.__TAURI__.core.invoke;
  }
  if (typeof win.__TAURI_INTERNALS__?.invoke === 'function') {
    return win.__TAURI_INTERNALS__.invoke;
  }
  return null;
}

function subscribeTauriEvent<T>(
  eventName: string,
  cb: (payload: T) => void
): () => void {
  const win = window as TauriWindow;
  const listenFn = win.__TAURI__?.event?.listen;
  if (typeof listenFn !== 'function') {
    return () => {};
  }

  let cancelled = false;
  let unlistenHandle: (() => void) | null = null;

  listenFn<T>(eventName, (event) => {
    if (!cancelled) {
      cb(event.payload);
    }
  })
    .then((unlisten) => {
      if (cancelled) {
        unlisten();
      } else {
        unlistenHandle = unlisten;
      }
    })
    .catch(() => {
    });

  return () => {
    cancelled = true;
    if (unlistenHandle) {
      unlistenHandle();
      unlistenHandle = null;
    }
  };
}

export function initTauriDesktopBridge(): void {
  if (typeof window === 'undefined') return;
  if (window.rafiqDesktop?.isDesktop) return;

  const invoke = getTauriInvoke();
  if (!invoke) return;

  const bridge: RafiqDesktopBridge = {
    isDesktop: true,
    runtime: 'tauri-rust',

    getInitialSettings: () =>
      invoke<Partial<AppSettings> | null>('rafiq_get_initial_settings').catch(() => null),

    getAppInfo: () =>
      invoke<{ version: string; githubRepo: string; isPortable?: boolean }>(
        'rafiq_get_app_info'
      ),

    checkForUpdates: (repoOverride?: string) =>
      invoke<UpdateCheckResult>('rafiq_check_for_updates', {
        repoOverride: repoOverride ?? null,
      }),

    openExternalUrl: (url: string) =>
      invoke<boolean>('rafiq_open_external_url', { url }).catch(() => false),

    restartApp: (language?: AppLanguage, trayLabels?: DesktopTrayLabels) =>
      invoke<boolean>('rafiq_restart_app', {
        language: language ?? null,
        trayLabels: trayLabels ?? null,
      }).catch(() => false),

    detectWindowsLocation: (options?: { allowNetworkFallback?: boolean }) =>
      invoke<WindowsLocationResult>('rafiq_detect_windows_location', {
        allowNetworkFallback: Boolean(options?.allowNetworkFallback),
      }).catch(() => ({ ok: false, error: 'UNAVAILABLE' as const })),

    getSystemActivity: (gpuThreshold?: number) =>
      invoke<DetectedActivityState>('rafiq_get_system_activity', {
        gpuThreshold: typeof gpuThreshold === 'number' ? gpuThreshold : 22,
      }).catch(() => ({
        active: false,
        category: 'none' as const,
        appName: '',
        windowTitle: '',
        isFullscreen: false,
        gpuLoadPct: 0,
        reason: '',
        checkedAt: Date.now(),
      })),

    pauseExternalMedia: () =>
      invoke<MediaPauseResult>('rafiq_pause_external_media').catch(() => ({
        pausedCount: 0,
        apps: [],
        mutedCount: 0,
        mutedApps: [],
      })),

    showFloatingAlert: (payload: FloatingEarlyAlertPayload) => {
      void invoke('rafiq_show_floating_alert', { payload }).catch(() => undefined);
    },

    hideFloatingAlert: () => {
      void invoke('rafiq_hide_floating_alert').catch(() => undefined);
    },

    showPrayerCheckIn: (payload: PrayerCheckInPayload) => {
      void invoke('rafiq_show_prayer_checkin', { payload }).catch(() => undefined);
    },

    hidePrayerCheckIn: () => {
      void invoke('rafiq_hide_prayer_checkin').catch(() => undefined);
    },

    schedulePrayerCheckInReminder: (
      fireAtMs: number | null,
      payload: PrayerCheckInPayload | null
    ) => {
      void invoke('rafiq_schedule_prayer_checkin', {
        fireAtMs,
        payload,
      }).catch(() => undefined);
    },

    scheduleNextLockDeadline: (lockAtMs: number | null) => {
      void invoke('rafiq_schedule_next_lock', {
        lockAtMs,
      }).catch(() => undefined);
    },

    respondPrayerCheckIn: (response: PrayerCheckInResponse) => {
      void invoke('rafiq_respond_prayer_checkin', { response }).catch(() => undefined);
    },

    engageLock: () => {
      void invoke('rafiq_engage_lock').catch(() => undefined);
    },

    releaseLock: () => {
      void invoke('rafiq_release_lock').catch(() => undefined);
    },

    updateTrayTooltip: (text: string) => {
      void invoke('rafiq_update_tray_tooltip', { text }).catch(() => undefined);
    },

    syncGadget: (payload: DesktopGadgetPayload) => {
      void invoke('rafiq_sync_gadget', { payload }).catch(() => undefined);
    },

    syncDesktopSettings: (opts: DesktopSettingsSync) => {
      void invoke('rafiq_sync_desktop_settings', { opts }).catch(() => undefined);
    },

    openMainWindow: () => {
      void invoke('rafiq_open_main_window').catch(() => undefined);
    },

    onPrayerCheckInResponse: (cb) =>
      subscribeTauriEvent<PrayerCheckInResponse>('rafiq:prayer-checkin-response', cb),

    onCheckInTimerDue: (cb) =>
      subscribeTauriEvent<unknown>('rafiq:checkin-timer-due', () => cb()),

    onLockTimerDue: (cb) =>
      subscribeTauriEvent<unknown>('rafiq:lock-timer-due', () => cb()),

    onWindowVisibilityChanged: (cb) =>
      subscribeTauriEvent<boolean>('rafiq:window-visibility', (visible) =>
        cb(Boolean(visible))
      ),

    onGadgetExpandedChanged: (cb) =>
      subscribeTauriEvent<boolean>('rafiq:gadget-expanded', (expanded) =>
        cb(Boolean(expanded))
      ),

    onDesktopFlagChanged: (cb) =>
      subscribeTauriEvent<Partial<DesktopSettingsSync>>('rafiq:desktop-flag-changed', cb),
  };

  window.rafiqDesktop = bridge;
}
