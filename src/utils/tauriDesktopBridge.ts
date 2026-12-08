import {
  DesktopBackendError,
  DesktopDiagnosticsSnapshot,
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

function formatUnknownError(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === 'string') return err;
  try {
    return JSON.stringify(err);
  } catch {
    return String(err);
  }
}

export function initTauriDesktopBridge(): void {
  if (typeof window === 'undefined') return;
  if (window.rafiqDesktop?.isDesktop) return;

  const invoke = getTauriInvoke();
  if (!invoke) return;

  const errorListeners = new Set<(err: DesktopBackendError) => void>();

  const emitClientError = (subsystem: string, operation: string, err: unknown) => {
    const message = formatUnknownError(err);
    console.error(`[Rafiq Desktop Error] ${subsystem}:${operation}`, err);
    const payload: DesktopBackendError = {
      timestamp: new Date().toISOString(),
      level: 'error',
      subsystem,
      operation,
      message,
    };
    errorListeners.forEach((listener) => listener(payload));
  };

  const subscribeTauriEvent = <T>(
    eventName: string,
    cb: (payload: T) => void
  ): (() => void) => {
    const win = window as TauriWindow;
    const listenFn = win.__TAURI__?.event?.listen;
    if (typeof listenFn !== 'function') {
      emitClientError('ipc', `listen:${eventName}`, 'Tauri event API unavailable');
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
      .catch((err) => {
        emitClientError('ipc', `listen:${eventName}`, err);
      });

    return () => {
      cancelled = true;
      if (unlistenHandle) {
        unlistenHandle();
        unlistenHandle = null;
      }
    };
  };

  subscribeTauriEvent<DesktopBackendError>('rafiq:backend-error', (backendErr) => {
    console.error(
      `[Rafiq Rust Error] ${backendErr.subsystem}:${backendErr.operation}`,
      backendErr
    );
    errorListeners.forEach((listener) => listener(backendErr));
  });

  const invokeChecked = <T>(
    cmd: string,
    args?: Record<string, unknown>,
    subsystem = 'ipc'
  ): Promise<T> =>
    invoke<T>(cmd, args).catch((err) => {
      emitClientError(subsystem, cmd, err);
      throw err;
    });

  const invokeFire = (
    cmd: string,
    args?: Record<string, unknown>,
    subsystem = 'ipc'
  ): void => {
    void invoke(cmd, args).catch((err) => {
      emitClientError(subsystem, cmd, err);
    });
  };

  const bridge: RafiqDesktopBridge = {
    isDesktop: true,
    runtime: 'tauri-rust',

    getInitialSettings: () =>
      invokeChecked<Partial<AppSettings> | null>('rafiq_get_initial_settings', undefined, 'state'),

    getAppInfo: () =>
      invokeChecked<{ version: string; githubRepo: string; isPortable?: boolean }>(
        'rafiq_get_app_info',
        undefined,
        'app'
      ),

    getDiagnostics: () =>
      invokeChecked<DesktopDiagnosticsSnapshot>('rafiq_get_diagnostics', undefined, 'diagnostics'),

    checkForUpdates: (repoOverride?: string) =>
      invokeChecked<UpdateCheckResult>(
        'rafiq_check_for_updates',
        { repoOverride: repoOverride ?? null },
        'updater'
      ),

    openExternalUrl: (url: string) =>
      invokeChecked<boolean>('rafiq_open_external_url', { url }, 'updater'),

    restartApp: (language?: AppLanguage, trayLabels?: DesktopTrayLabels) =>
      invokeChecked<boolean>(
        'rafiq_restart_app',
        {
          language: language ?? null,
          trayLabels: trayLabels ?? null,
        },
        'app'
      ),

    detectWindowsLocation: (options?: { allowNetworkFallback?: boolean }) =>
      invokeChecked<WindowsLocationResult>(
        'rafiq_detect_windows_location',
        {
          allowNetworkFallback: Boolean(options?.allowNetworkFallback),
        },
        'location'
      ),

    getSystemActivity: (gpuThreshold?: number) =>
      invokeChecked<DetectedActivityState>(
        'rafiq_get_system_activity',
        {
          gpuThreshold: typeof gpuThreshold === 'number' ? gpuThreshold : 22,
        },
        'activity_sensor'
      ),

    pauseExternalMedia: () =>
      invokeChecked<MediaPauseResult>('rafiq_pause_external_media', undefined, 'audio_mixer'),

    showFloatingAlert: (payload: FloatingEarlyAlertPayload) => {
      invokeFire('rafiq_show_floating_alert', { payload }, 'windows_mgr');
    },

    hideFloatingAlert: () => {
      invokeFire('rafiq_hide_floating_alert', undefined, 'windows_mgr');
    },

    showPrayerCheckIn: (payload: PrayerCheckInPayload) => {
      invokeFire('rafiq_show_prayer_checkin', { payload }, 'windows_mgr');
    },

    hidePrayerCheckIn: () => {
      invokeFire('rafiq_hide_prayer_checkin', undefined, 'windows_mgr');
    },

    schedulePrayerCheckInReminder: (
      fireAtMs: number | null,
      payload: PrayerCheckInPayload | null
    ) => {
      invokeFire('rafiq_schedule_prayer_checkin', { fireAtMs, payload }, 'windows_mgr');
    },

    scheduleNextLockDeadline: (lockAtMs: number | null) => {
      invokeFire('rafiq_schedule_next_lock', { lockAtMs }, 'windows_mgr');
    },

    respondPrayerCheckIn: (response: PrayerCheckInResponse) => {
      invokeFire('rafiq_respond_prayer_checkin', { response }, 'windows_mgr');
    },

    engageLock: () => {
      invokeFire('rafiq_engage_lock', undefined, 'windows_mgr');
    },

    releaseLock: () => {
      invokeFire('rafiq_release_lock', undefined, 'windows_mgr');
    },

    updateTrayTooltip: (text: string) => {
      invokeFire('rafiq_update_tray_tooltip', { text }, 'tray');
    },

    syncGadget: (payload: DesktopGadgetPayload) => {
      invokeFire('rafiq_sync_gadget', { payload }, 'windows_mgr');
    },

    syncDesktopSettings: (opts: DesktopSettingsSync) => {
      invokeFire('rafiq_sync_desktop_settings', { opts }, 'settings');
    },

    openMainWindow: () => {
      invokeFire('rafiq_open_main_window', undefined, 'windows_mgr');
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

    onBackendError: (cb) => {
      errorListeners.add(cb);
      return () => {
        errorListeners.delete(cb);
      };
    },
  };

  window.rafiqDesktop = bridge;
}
