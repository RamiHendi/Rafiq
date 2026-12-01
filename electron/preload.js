const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('rafiqDesktop', {
  isElectron: true,
  getInitialSettings: () => ipcRenderer.invoke('rafiq:get-initial-settings'),
  getAppInfo: () => ipcRenderer.invoke('rafiq:get-app-info'),
  checkForUpdates: (repoOverride) => ipcRenderer.invoke('rafiq:check-for-updates', repoOverride),
  openExternalUrl: (url) => ipcRenderer.invoke('rafiq:open-external-url', url),
  detectWindowsLocation: (options) => ipcRenderer.invoke('rafiq:detect-windows-location', options),
  getSystemActivity: (gpuThreshold) => ipcRenderer.invoke('rafiq:get-system-activity', gpuThreshold),
  pauseExternalMedia: () => ipcRenderer.invoke('rafiq:pause-external-media'),
  showFloatingAlert: (payload) => ipcRenderer.send('rafiq:show-floating-alert', payload),
  hideFloatingAlert: () => ipcRenderer.send('rafiq:hide-floating-alert'),
  showPrayerCheckIn: (payload) => ipcRenderer.send('rafiq:show-prayer-checkin', payload),
  hidePrayerCheckIn: () => ipcRenderer.send('rafiq:hide-prayer-checkin'),
  respondPrayerCheckIn: (response) => ipcRenderer.send('rafiq:prayer-checkin-response', response),
  engageLock: () => ipcRenderer.send('rafiq:engage-lock'),
  releaseLock: () => ipcRenderer.send('rafiq:release-lock'),
  updateTrayTooltip: (text) => ipcRenderer.send('rafiq:update-tray', text),
  syncGadget: (payload) => ipcRenderer.send('rafiq:gadget-sync', payload),
  syncDesktopSettings: (opts) => ipcRenderer.send('rafiq:sync-desktop-settings', opts),
  openMainWindow: () => ipcRenderer.send('rafiq:open-main'),
  onGadgetData: (cb) => {
    const handler = (_event, data) => cb(data);
    ipcRenderer.on('rafiq:gadget-data', handler);
    return () => ipcRenderer.removeListener('rafiq:gadget-data', handler);
  },
  onGadgetState: (cb) => {
    const handler = (_event, state) => cb(state);
    ipcRenderer.on('rafiq:gadget-state', handler);
    return () => ipcRenderer.removeListener('rafiq:gadget-state', handler);
  },
  onGadgetOrigin: (cb) => {
    const handler = (_event, origin) => cb(origin);
    ipcRenderer.on('rafiq:gadget-origin', handler);
    return () => ipcRenderer.removeListener('rafiq:gadget-origin', handler);
  },
  onGadgetAlert: (cb) => {
    const handler = (_event, data) => cb(data);
    ipcRenderer.on('rafiq:gadget-alert', handler);
    return () => ipcRenderer.removeListener('rafiq:gadget-alert', handler);
  },
  onAlertData: (cb) => {
    const handler = (_event, data) => cb(data);
    ipcRenderer.on('rafiq:alert-data', handler);
    return () => ipcRenderer.removeListener('rafiq:alert-data', handler);
  },
  onAlertOrigin: (cb) => {
    const handler = (_event, origin) => cb(origin);
    ipcRenderer.on('rafiq:alert-origin', handler);
    return () => ipcRenderer.removeListener('rafiq:alert-origin', handler);
  },
  onPrayerCheckInData: (cb) => {
    const handler = (_event, data) => cb(data);
    ipcRenderer.on('rafiq:prayer-checkin-data', handler);
    return () => ipcRenderer.removeListener('rafiq:prayer-checkin-data', handler);
  },
  onPrayerCheckInOrigin: (cb) => {
    const handler = (_event, origin) => cb(origin);
    ipcRenderer.on('rafiq:prayer-checkin-origin', handler);
    return () => ipcRenderer.removeListener('rafiq:prayer-checkin-origin', handler);
  },
  onPrayerCheckInResponse: (cb) => {
    const handler = (_event, res) => cb(res);
    ipcRenderer.on('rafiq:prayer-checkin-response', handler);
    return () => ipcRenderer.removeListener('rafiq:prayer-checkin-response', handler);
  },
  onWindowVisibilityChanged: (cb) => {
    const handler = (_event, visible) => cb(Boolean(visible));
    ipcRenderer.on('rafiq:window-visibility', handler);
    return () => ipcRenderer.removeListener('rafiq:window-visibility', handler);
  },
  onGadgetExpandedChanged: (cb) => {
    const handler = (_event, expanded) => cb(Boolean(expanded));
    ipcRenderer.on('rafiq:gadget-expanded', handler);
    return () => ipcRenderer.removeListener('rafiq:gadget-expanded', handler);
  },
  onDesktopFlagChanged: (cb) => {
    const handler = (_event, patch) => cb(patch);
    ipcRenderer.on('rafiq:desktop-flag-changed', handler);
    return () => ipcRenderer.removeListener('rafiq:desktop-flag-changed', handler);
  },
});
