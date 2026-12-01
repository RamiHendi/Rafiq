const {
  app,
  BrowserWindow,
  Tray,
  Menu,
  screen,
  globalShortcut,
  ipcMain,
  nativeImage,
  session,
  powerMonitor,
  shell,
} = require('electron');
const path = require('path');
const fs = require('fs');
const http = require('http');
const https = require('https');
const { execFile, execFileSync } = require('child_process');

app.setName('Rafiq');
app.disableHardwareAcceleration();
app.commandLine.appendSwitch('disable-gpu');
app.commandLine.appendSwitch('disable-gpu-compositing');
app.commandLine.appendSwitch('high-dpi-support', '1');
app.commandLine.appendSwitch('js-flags', '--max-old-space-size=192');
app.commandLine.appendSwitch(
  'disable-features',
  'MediaRouter,DialMediaRouteProvider,Translate,OptimizationHints,AutofillServerCommunication,CertificateTransparencyComponentUpdater'
);

const CONFIG_PATH = path.join(__dirname, 'user-config.json');
let INITIAL_SETTINGS = {};
try {
  INITIAL_SETTINGS = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
} catch (_) {
  INITIAL_SETTINGS = {};
}

const gotSingleLock = app.requestSingleInstanceLock();
if (!gotSingleLock) {
  app.quit();
}

const DIST_DIR = path.resolve(__dirname, '..', 'dist');
const APP_ICON_PATH = path.resolve(__dirname, '..', 'assets', 'icon.png');
const PACKAGE_JSON_PATH = path.resolve(__dirname, '..', 'package.json');
const PREFERRED_PORT = 47821;

let PACKAGE_META = {};
try {
  PACKAGE_META = JSON.parse(fs.readFileSync(PACKAGE_JSON_PATH, 'utf8'));
} catch (_) {
  PACKAGE_META = {};
}

function resolveConfiguredGithubRepo() {
  const direct = String(PACKAGE_META.rafiqGithubRepo || '').trim();
  if (/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(direct)) return direct;
  const repoField =
    typeof PACKAGE_META.repository === 'string'
      ? PACKAGE_META.repository
      : PACKAGE_META.repository && typeof PACKAGE_META.repository.url === 'string'
        ? PACKAGE_META.repository.url
        : '';
  const m = repoField.match(/github\.com[/:]([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+?)(?:\.git)?$/i);
  return m ? m[1] : '';
}

const CONFIGURED_GITHUB_REPO = resolveConfiguredGithubRepo();

let staticServer = null;
let serverPort = PREFERRED_PORT;
let appOrigin = 'http://127.0.0.1:' + PREFERRED_PORT;
let mainWindow = null;
let gadgetWindow = null;
let alertWindow = null;
let alertHideTimer = null;
let alertDestroyTimer = null;
let lastAlertPayload = null;
let checkInWindow = null;
let lastCheckInPayload = null;
let secondaryLockWindows = [];
let tray = null;
let isScreenLocked = false;
let isQuitting = false;
let isSystemAsleepOrLocked = false;
let activityQueryInFlight = false;
let audioMuteInFlightPromise = null;
let audioMixerScriptReady = false;
let savedMainBounds = null;
let mainWindowUserOpened = false;
let lockReleaseHideTimer = null;
let lockWatchdogTimer = null;
let audioRecheckTimers = [];
let audioGuardInterval = null;
let mutedAudioSessions = new Map();
let lockAudioEpoch = 0;

let gadgetEnabled = INITIAL_SETTINGS?.lock?.topCenterGadgetEnabled !== false;
let autoStartEnabled = INITIAL_SETTINGS?.lock?.launchAtWindowsStartup !== false;
let coverAllMonitors = INITIAL_SETTINGS?.lock?.coverAllMonitorsWindows !== false;
let pauseMediaBeforeLockAndAzan = INITIAL_SETTINGS?.lock?.pauseMediaBeforeLockAndAzan !== false;
let lastGadgetPayload = null;

const ALERT_WIN_W = 424;
const ALERT_WIN_H = 204;

const CHECKIN_WIN_W = 460;
const CHECKIN_WIN_H = 270;

const GADGET_WIN_W = 456;
const GADGET_WIN_H = 92;
const GADGET_ALERT_WIN_H = 264;
let gadgetExpanded = false;
let gadgetAlertActive = false;
let gadgetCollapseTimer = null;
let gadgetCursorTimer = null;

const ALLOWED_HTTPS_HOSTS = new Set(['ipwho.is', 'ipapi.co', 'api.github.com']);

const CSP_HEADER = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob:",
  "media-src 'self' blob: https://raw.githubusercontent.com https://fastly.jsdelivr.net https://cdn.jsdelivr.net",
  "connect-src 'self' https://raw.githubusercontent.com https://fastly.jsdelivr.net https://cdn.jsdelivr.net https://ipwho.is https://api.bigdatacloud.net https://api.github.com",
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
].join('; ');

const SECURITY_HEADERS = {
  'Content-Security-Policy': CSP_HEADER,
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), microphone=(), usb=(), bluetooth=(), payment=()',
};

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
};

function startLocalAppServer() {
  return new Promise((resolve) => {
    staticServer = http.createServer((req, res) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.writeHead(405, SECURITY_HEADERS);
        res.end('Method Not Allowed');
        return;
      }

      const hostHeader = String(req.headers.host || '').toLowerCase();
      if (hostHeader !== '127.0.0.1:' + serverPort) {
        res.writeHead(403, SECURITY_HEADERS);
        res.end('Forbidden');
        return;
      }

      let decodedPath = '/';
      try {
        const cleanUrl = (req.url || '/').split('?')[0];
        decodedPath = decodeURIComponent(cleanUrl);
      } catch (_) {
        res.writeHead(400, SECURITY_HEADERS);
        res.end('Bad Request');
        return;
      }

      const relPath = decodedPath === '/' ? 'index.html' : decodedPath.replace(/^\/+/, '');
      const filePath = path.resolve(DIST_DIR, relPath);

      if (filePath !== DIST_DIR && !filePath.startsWith(DIST_DIR + path.sep)) {
        res.writeHead(403, SECURITY_HEADERS);
        res.end('Forbidden');
        return;
      }

      fs.readFile(filePath, (err, data) => {
        if (err) {
          const fallback = path.resolve(DIST_DIR, 'index.html');
          fs.readFile(fallback, (fbErr, fbData) => {
            if (fbErr) {
              res.writeHead(404, SECURITY_HEADERS);
              res.end('Rafiq dist/ not built. Run npm run build:web first.');
              return;
            }
            res.writeHead(200, {
              ...SECURITY_HEADERS,
              'Content-Type': 'text/html; charset=utf-8',
              'Cache-Control': 'no-cache',
            });
            res.end(req.method === 'HEAD' ? undefined : fbData);
          });
          return;
        }
        const ext = path.extname(filePath).toLowerCase();
        const isHashedAsset = relPath.startsWith('assets/') && ext !== '.html';
        res.writeHead(200, {
          ...SECURITY_HEADERS,
          'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
          'Cache-Control': isHashedAsset ? 'public, max-age=86400, immutable' : 'no-cache',
        });
        res.end(req.method === 'HEAD' ? undefined : data);
      });
    });

    staticServer.on('error', () => {
      staticServer.listen(0, '127.0.0.1', () => {
        const addr = staticServer.address();
        serverPort = addr.port;
        appOrigin = 'http://127.0.0.1:' + serverPort;
        resolve(appOrigin);
      });
    });

    staticServer.listen(PREFERRED_PORT, '127.0.0.1', () => {
      serverPort = PREFERRED_PORT;
      appOrigin = 'http://127.0.0.1:' + serverPort;
      resolve(appOrigin);
    });
  });
}

function buildTrayIcon() {
  const fromFile = nativeImage.createFromPath(APP_ICON_PATH);
  if (!fromFile.isEmpty()) {
    return fromFile.resize({ width: 16, height: 16 });
  }
  const svg = [
    '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">',
    '<rect width="32" height="32" rx="7" fill="#0F4C4C"/>',
    '<path d="M18.8 7.5a8.5 8.5 0 1 0 5.7 14.8 7 7 0 1 1-5.7-14.8z" fill="#E2C275"/>',
    '</svg>',
  ].join('');
  return nativeImage
    .createFromDataURL('data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64'))
    .resize({ width: 16, height: 16 });
}

function applyWindowsAutoStart(enable) {
  autoStartEnabled = Boolean(enable);
  if (process.platform === 'win32') {
    app.setLoginItemSettings({
      openAtLogin: autoStartEnabled,
      path: process.execPath,
      args: ['--hidden'],
    });
  }
}

function fetchJsonHttps(urlStr, timeoutMs = 4500) {
  return new Promise((resolve) => {
    try {
      const parsedUrl = new URL(urlStr);
      if (parsedUrl.protocol !== 'https:' || !ALLOWED_HTTPS_HOSTS.has(parsedUrl.hostname)) {
        resolve(null);
        return;
      }
      const req = https.get(
        parsedUrl,
        { headers: { 'User-Agent': 'Rafiq-Windows/2.1' } },
        (res) => {
          if (res.statusCode !== 200) {
            res.resume();
            resolve(null);
            return;
          }
          let body = '';
          let bytes = 0;
          const MAX_BYTES = 65536;
          res.on('data', (chunk) => {
            bytes += chunk.length;
            if (bytes > MAX_BYTES) {
              req.destroy();
              resolve(null);
              return;
            }
            body += chunk;
          });
          res.on('end', () => {
            try {
              resolve(JSON.parse(body));
            } catch (_) {
              resolve(null);
            }
          });
        }
      );
      req.setTimeout(timeoutMs, () => {
        req.destroy();
        resolve(null);
      });
      req.on('error', () => resolve(null));
    } catch (_) {
      resolve(null);
    }
  });
}

function queryWindowsLocationService() {
  return new Promise((resolve) => {
    if (process.platform !== 'win32') {
      resolve({ ok: false, error: 'UNAVAILABLE' });
      return;
    }

    const psScript = [
      'Add-Type -AssemblyName System.Device',
      '$watcher = New-Object System.Device.Location.GeoCoordinateWatcher([System.Device.Location.GeoPositionAccuracy]::Default)',
      '$null = $watcher.TryStart($false, [TimeSpan]::FromMilliseconds(4500))',
      '$sw = [System.Diagnostics.Stopwatch]::StartNew()',
      'while ($watcher.Position.Location.IsUnknown -and $watcher.Permission -ne "Denied" -and $watcher.Status -ne "Disabled" -and $sw.ElapsedMilliseconds -lt 6000) {',
      '  Start-Sleep -Milliseconds 120',
      '}',
      'if ($watcher.Permission -eq "Denied") {',
      '  [PSCustomObject]@{ ok = $false; error = "PERMISSION_DENIED" } | ConvertTo-Json -Compress',
      '} elseif ($watcher.Status -eq "Disabled") {',
      '  [PSCustomObject]@{ ok = $false; error = "DISABLED" } | ConvertTo-Json -Compress',
      '} elseif (-not $watcher.Position.Location.IsUnknown) {',
      '  $loc = $watcher.Position.Location',
      '  $acc = $null',
      '  if (-not [Double]::IsNaN($loc.HorizontalAccuracy)) { $acc = [Math]::Round($loc.HorizontalAccuracy, 1) }',
      '  [PSCustomObject]@{ ok = $true; latitude = [Math]::Round($loc.Latitude, 5); longitude = [Math]::Round($loc.Longitude, 5); accuracy = $acc; source = "windows-location-service" } | ConvertTo-Json -Compress',
      '} else {',
      '  [PSCustomObject]@{ ok = $false; error = "UNAVAILABLE" } | ConvertTo-Json -Compress',
      '}',
      '$watcher.Stop()',
      '$watcher.Dispose()',
    ].join('; ');

    execFile(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-WindowStyle', 'Hidden', '-Command', psScript],
      { timeout: 8500, windowsHide: true },
      (err, stdout) => {
        if (err || !stdout) {
          resolve({ ok: false, error: 'UNAVAILABLE' });
          return;
        }
        try {
          const line = stdout.trim().split(/\r?\n/).pop();
          const parsed = JSON.parse(line);
          resolve(parsed);
        } catch (_) {
          resolve({ ok: false, error: 'UNAVAILABLE' });
        }
      }
    );
  });
}

async function detectWindowsLocation(options = {}) {
  const allowNetworkFallback = options && options.allowNetworkFallback !== false;

  const nativeRes = await queryWindowsLocationService();
  if (nativeRes && nativeRes.ok && typeof nativeRes.latitude === 'number' && typeof nativeRes.longitude === 'number') {
    return nativeRes;
  }

  if (!allowNetworkFallback) {
    return nativeRes && nativeRes.error ? nativeRes : { ok: false, error: 'UNAVAILABLE' };
  }

  const ipWho = await fetchJsonHttps('https://ipwho.is/');
  if (ipWho && ipWho.success !== false && typeof ipWho.latitude === 'number' && typeof ipWho.longitude === 'number') {
    return {
      ok: true,
      latitude: Number(ipWho.latitude.toFixed(4)),
      longitude: Number(ipWho.longitude.toFixed(4)),
      city: ipWho.city || undefined,
      country: ipWho.country || undefined,
      timezone: (ipWho.timezone && ipWho.timezone.id) || undefined,
      source: 'network-fallback',
    };
  }

  const ipApi = await fetchJsonHttps('https://ipapi.co/json/');
  if (ipApi && typeof ipApi.latitude === 'number' && typeof ipApi.longitude === 'number') {
    return {
      ok: true,
      latitude: Number(ipApi.latitude.toFixed(4)),
      longitude: Number(ipApi.longitude.toFixed(4)),
      city: ipApi.city || undefined,
      country: ipApi.country_name || undefined,
      timezone: ipApi.timezone || undefined,
      source: 'network-fallback',
    };
  }

  return nativeRes && nativeRes.error ? nativeRes : { ok: false, error: 'UNAVAILABLE' };
}

function queryWindowsActivity(gpuThreshold = 35) {
  const safeThreshold = Math.max(15, Math.min(95, Number(gpuThreshold) || 35));
  return new Promise((resolve) => {
    const idleResult = {
      active: false,
      category: 'none',
      appName: '',
      windowTitle: '',
      gpuLoadPct: 0,
      isFullscreen: false,
      reason: 'Idle desktop',
      detectedAt: Date.now(),
    };
    if (process.platform !== 'win32' || isSystemAsleepOrLocked || activityQueryInFlight) {
      resolve(idleResult);
      return;
    }
    activityQueryInFlight = true;

    const psScript = [
      'Add-Type -AssemblyName System.Windows.Forms',
      'Add-Type -Namespace RafiqWin -Name NativeWin -MemberDefinition \'[DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow(); [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect); [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId); public struct RECT { public int Left; public int Top; public int Right; public int Bottom; }\'',
      '$thresh = ' + safeThreshold,
      '$hwnd = [RafiqWin.NativeWin]::GetForegroundWindow()',
      '$rect = New-Object RafiqWin.NativeWin+RECT',
      '$isFs = $false',
      '$fgName = ""',
      '$fgTitle = ""',
      'if ($hwnd -ne [IntPtr]::Zero) {',
      '  $null = [RafiqWin.NativeWin]::GetWindowRect($hwnd, [ref]$rect)',
      '  $scr = [System.Windows.Forms.Screen]::FromHandle($hwnd).Bounds',
      '  $w = $rect.Right - $rect.Left',
      '  $h = $rect.Bottom - $rect.Top',
      '  if ($w -ge ($scr.Width - 8) -and $h -ge ($scr.Height - 8)) { $isFs = $true }',
      '  $pidOut = [uint32]0',
      '  $null = [RafiqWin.NativeWin]::GetWindowThreadProcessId($hwnd, [ref]$pidOut)',
      '  if ($pidOut -gt 0) {',
      '    $p = Get-Process -Id $pidOut -ErrorAction SilentlyContinue',
      '    if ($p) { $fgName = [string]$p.ProcessName; $fgTitle = [string]$p.MainWindowTitle }',
      '  }',
      '}',
      '$gpuPct = 0',
      'try {',
      '  $c = Get-Counter "\\GPU Engine(*)\\Utilization Percentage" -ErrorAction Stop',
      '  $eng3d = 0.0; $engVid = 0.0; $engTotal = 0.0',
      '  foreach ($s in $c.CounterSamples) {',
      '    $v = [double]$s.CookedValue',
      '    if ($v -le 0) { continue }',
      '    $engTotal += $v',
      '    if ($s.InstanceName -match "engtype_3D") { $eng3d += $v }',
      '    elseif ($s.InstanceName -match "engtype_VideoDecode|engtype_VideoProcessing|engtype_Compute|engtype_Cuda") { $engVid += $v }',
      '  }',
      '  $peak = [Math]::Max($eng3d, [Math]::Max($engVid, [Math]::Min(100.0, $engTotal)))',
      '  $gpuPct = [Math]::Min(100, [int][Math]::Round($peak))',
      '} catch {}',
      '$shellRx = "^(explorer|searchhost|shellexperiencehost|startmenuexperiencehost|lockapp|rafiq|electron|applicationframehost|dwm|idle|system|textinputhost)$"',
      '$renderRx = "^(blender|afterfx|adobe premiere pro|premiere|resolve|cinema 4d|c4d|3dsmax|maya|houdini|unrealeditor|unity|handbrake|ffmpeg|obs64|keyshot|solidworks|vray|substance|davinci|mediaencoder|topaz|vegas|camtasia)$"',
      '$movieRx = "^(vlc|mpv|mpc-hc64|mpc-hc|mpc-be64|mpc-be|potplayermini64|potplayer|wmplayer|netflix|stremio|kodi|plex|video\\.ui|microsoft\\.media\\.player|primevideo|disneyplus|powerdvd)$"',
      '$browserRx = "^(chrome|msedge|firefox|brave|opera|vivaldi|arc|waterfox|zen)$"',
      '$gameRx = "^(witcher3|cyberpunk2077|gta5|rdr2|eldenring|valorant|cs2|csgo|dota2|fortnite|league of legends|overwatch|cod|mw2|mw3|bf2042|apex|r5apex|pubg|tslgame|fc24|fc25|fifa|forzahorizon|starfield|bg3|baldursgate3|helldivers2|palworld|destiny2|warframe|wow|ffxiv|minecraft|javaw|robloxplayerbeta|genshinimpact|wutheringwaves|thedivision|acvalhalla|acmirage|hogwartslegacy|alanwake2|re4|sekiro|darksouls|rocketleague|rainbowsix|escapefromtarkov|diablo iv|pathofexile|rustclient|dayz|arma3|flightsimulator|civ6|stellaris)$"',
      '$fgLower = $fgName.ToLowerInvariant()',
      '$renderProc = Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.ProcessName.ToLowerInvariant() -match $renderRx } | Select-Object -First 1',
      '$active = $false; $cat = "none"; $app = $fgName; $reason = "Idle desktop"',
      'if ($renderProc -and ($gpuPct -ge [Math]::Max(18, $thresh - 10) -or ($fgLower -match $renderRx -and $gpuPct -ge 12))) {',
      '  $active = $true; $cat = "render"; $app = [string]$renderProc.ProcessName; $reason = "Active 3D / video render workload"',
      '} elseif ($isFs -and ($fgLower -match $movieRx -or $fgLower -match $browserRx)) {',
      '  $active = $true; $cat = "movie"; $app = $fgName; $reason = "Fullscreen movie / video playback"',
      '} elseif ($fgLower -match $gameRx) {',
      '  $active = $true; $cat = "game"; $app = $fgName; $reason = "Game process detected"',
      '} elseif ($isFs -and $fgLower -and ($fgLower -notmatch $shellRx)) {',
      '  $active = $true; $cat = "game"; $app = $fgName; $reason = "Fullscreen application detected"',
      '} elseif ($gpuPct -ge $thresh -and $fgLower -and ($fgLower -notmatch $shellRx)) {',
      '  $active = $true; $cat = "game"; $app = $fgName; $reason = "High GPU load detected"',
      '}',
      'if (-not $app) { $app = "Active PC Workload" }',
      '[PSCustomObject]@{ active = $active; category = $cat; appName = $app; windowTitle = $fgTitle; gpuLoadPct = $gpuPct; isFullscreen = $isFs; reason = $reason } | ConvertTo-Json -Compress',
    ].join('; ');

    execFile(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-WindowStyle', 'Hidden', '-Command', psScript],
      { timeout: 6500, windowsHide: true },
      (err, stdout) => {
        activityQueryInFlight = false;
        if (err || !stdout) {
          resolve(idleResult);
          return;
        }
        try {
          const line = stdout.trim().split(/\r?\n/).pop();
          const parsed = JSON.parse(line);
          resolve({
            active: Boolean(parsed.active),
            category: parsed.category || 'none',
            appName: String(parsed.appName || '').slice(0, 80),
            windowTitle: '',
            gpuLoadPct: Math.max(0, Math.min(100, Number(parsed.gpuLoadPct) || 0)),
            isFullscreen: Boolean(parsed.isFullscreen),
            reason: String(parsed.reason || '').slice(0, 80),
            detectedAt: Date.now(),
          });
        } catch (_) {
          resolve(idleResult);
        }
      }
    );
  });
}

function pauseActiveWindowsMedia() {
  return new Promise((resolve) => {
    if (process.platform !== 'win32') {
      resolve({ pausedCount: 0, apps: [] });
      return;
    }

    const psScript = [
      'Add-Type -AssemblyName System.Runtime.WindowsRuntime',
      '$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq "AsTask" -and $_.IsGenericMethod -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name.StartsWith("IAsyncOperation") })[0]',
      'function Await-WinRT($WinRtTask, $ResultType) {',
      '  $asTask = $asTaskGeneric.MakeGenericMethod($ResultType)',
      '  $netTask = $asTask.Invoke($null, @($WinRtTask))',
      '  $null = $netTask.Wait(3000)',
      '  return $netTask.Result',
      '}',
      '$null = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType=WindowsRuntime]',
      '$mgr = Await-WinRT ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])',
      '$paused = @()',
      'if ($mgr) {',
      '  foreach ($s in $mgr.GetSessions()) {',
      '    try {',
      '      $info = $s.GetPlaybackInfo()',
      '      $appId = [string]$s.SourceAppUserModelId',
      '      if ($info -and $info.PlaybackStatus.ToString() -eq "Playing" -and $appId -notmatch "rafiq|electron") {',
      '        $ok = Await-WinRT ($s.TryPauseAsync()) ([bool])',
      '        if ($ok) { $paused += $appId }',
      '      }',
      '    } catch {}',
      '  }',
      '}',
      '[PSCustomObject]@{ pausedCount = $paused.Count; apps = @($paused) } | ConvertTo-Json -Compress',
    ].join('; ');

    execFile(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-WindowStyle', 'Hidden', '-Command', psScript],
      { timeout: 6000, windowsHide: true },
      (err, stdout) => {
        if (err || !stdout) {
          resolve({ pausedCount: 0, apps: [] });
          return;
        }
        try {
          const line = stdout.trim().split(/\r?\n/).pop();
          const parsed = JSON.parse(line);
          const apps = Array.isArray(parsed.apps)
            ? parsed.apps
            : parsed.apps
              ? [String(parsed.apps)]
              : [];
          resolve({
            pausedCount: Number(parsed.pausedCount) || apps.length,
            apps,
          });
        } catch (_) {
          resolve({ pausedCount: 0, apps: [] });
        }
      }
    );
  });
}

const CORE_AUDIO_PS_SOURCE = [
  '$ErrorActionPreference = "SilentlyContinue"',
  '$rawArgs = $env:RAFIQ_AUDIO_ARGS',
  'if (-not $rawArgs) { exit 0 }',
  '$cfg = $rawArgs | ConvertFrom-Json',
  '$dllPath = $env:RAFIQ_AUDIO_DLL',
  "$cs = @'",
  'using System;',
  'using System.Collections.Generic;',
  'using System.Diagnostics;',
  'using System.IO;',
  'using System.Runtime.InteropServices;',
  'namespace RafiqAudioV4 {',
  '  public class MutedSessionEntry {',
  '    public string Id;',
  '    public string SessId;',
  '    public float Volume;',
  '  }',
  '  public class SessionActionResult {',
  '    public MutedSessionEntry[] Muted;',
  '    public string[] Apps;',
  '    public int RestoredCount;',
  '  }',
  '  [ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")]',
  '  internal class MMDeviceEnumerator {}',
  '  [Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]',
  '  internal interface IMMDeviceEnumerator {',
  '    [PreserveSig] int EnumAudioEndpoints(int dataFlow, int stateMask, out IMMDeviceCollection devices);',
  '    [PreserveSig] int GetDefaultAudioEndpoint(int dataFlow, int role, out IMMDevice endpoint);',
  '  }',
  '  [Guid("0BD7A1BE-7A1A-44DB-8397-CC5392387B5E"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]',
  '  internal interface IMMDeviceCollection {',
  '    [PreserveSig] int GetCount(out int count);',
  '    [PreserveSig] int Item(int index, out IMMDevice device);',
  '  }',
  '  [Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]',
  '  internal interface IMMDevice {',
  '    [PreserveSig] int Activate(ref Guid iid, int clsCtx, IntPtr activationParams, [MarshalAs(UnmanagedType.IUnknown)] out object iface);',
  '    [PreserveSig] int OpenPropertyStore(int stgmAccess, out IntPtr properties);',
  '    [PreserveSig] int GetId([MarshalAs(UnmanagedType.LPWStr)] out string id);',
  '    [PreserveSig] int GetState(out int state);',
  '  }',
  '  [Guid("77AA99A0-1BD6-484F-8BC7-2C654C9A9B6F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]',
  '  internal interface IAudioSessionManager2 {',
  '    [PreserveSig] int GetAudioSessionControl(IntPtr audioSessionGuid, int streamFlags, out IntPtr sessionControl);',
  '    [PreserveSig] int GetSimpleAudioVolume(IntPtr audioSessionGuid, int streamFlags, out IntPtr audioVolume);',
  '    [PreserveSig] int GetSessionEnumerator(out IAudioSessionEnumerator sessionEnum);',
  '  }',
  '  [Guid("E2F5BB11-0570-40CA-ACDD-3AA01277DEE8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]',
  '  internal interface IAudioSessionEnumerator {',
  '    [PreserveSig] int GetCount(out int count);',
  '    [PreserveSig] int GetSession(int index, [MarshalAs(UnmanagedType.IUnknown)] out object session);',
  '  }',
  '  [Guid("bfb7ff88-7239-4fc9-8fa2-07c950be9c6d"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]',
  '  internal interface IAudioSessionControl2 {',
  '    [PreserveSig] int GetState(out int state);',
  '    [PreserveSig] int GetDisplayName([MarshalAs(UnmanagedType.LPWStr)] out string displayName);',
  '    [PreserveSig] int SetDisplayName([MarshalAs(UnmanagedType.LPWStr)] string value, ref Guid eventContext);',
  '    [PreserveSig] int GetIconPath([MarshalAs(UnmanagedType.LPWStr)] out string iconPath);',
  '    [PreserveSig] int SetIconPath([MarshalAs(UnmanagedType.LPWStr)] string value, ref Guid eventContext);',
  '    [PreserveSig] int GetGroupingParam(out Guid groupingParam);',
  '    [PreserveSig] int SetGroupingParam(ref Guid overrideId, ref Guid eventContext);',
  '    [PreserveSig] int RegisterAudioSessionNotification(IntPtr notifications);',
  '    [PreserveSig] int UnregisterAudioSessionNotification(IntPtr notifications);',
  '    [PreserveSig] int GetSessionIdentifier([MarshalAs(UnmanagedType.LPWStr)] out string sessionId);',
  '    [PreserveSig] int GetSessionInstanceIdentifier([MarshalAs(UnmanagedType.LPWStr)] out string instanceId);',
  '    [PreserveSig] int GetProcessId(out uint pid);',
  '    [PreserveSig] int IsSystemSoundsSession();',
  '    [PreserveSig] int SetDuckingPreference([MarshalAs(UnmanagedType.Bool)] bool optOut);',
  '  }',
  '  [Guid("87CE5498-68D6-44E5-9215-6DA47EF883D8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]',
  '  internal interface ISimpleAudioVolume {',
  '    [PreserveSig] int SetMasterVolume(float level, ref Guid eventContext);',
  '    [PreserveSig] int GetMasterVolume(out float level);',
  '    [PreserveSig] int SetMute([MarshalAs(UnmanagedType.Bool)] bool mute, ref Guid eventContext);',
  '    [PreserveSig] int GetMute([MarshalAs(UnmanagedType.Bool)] out bool mute);',
  '  }',
  '  public static class SessionController {',
  '    private static bool IsExcluded(uint pid, string sessId, string instId, HashSet<int> excludePids, string excludeExeLower, string excludeExeNoDrive, string excludeProcLower, out string appLabel) {',
  '      appLabel = string.Empty;',
  '      if (pid > 0 && excludePids.Contains((int)pid)) return true;',
  '      string sessLower = string.IsNullOrEmpty(sessId) ? string.Empty : sessId.ToLowerInvariant();',
  '      string instLower = string.IsNullOrEmpty(instId) ? string.Empty : instId.ToLowerInvariant();',
  '      if (!string.IsNullOrEmpty(excludeExeLower)) {',
  '        if (sessLower.Contains(excludeExeLower) || instLower.Contains(excludeExeLower)) return true;',
  '      }',
  '      if (!string.IsNullOrEmpty(excludeExeNoDrive)) {',
  '        if (sessLower.Contains(excludeExeNoDrive) || instLower.Contains(excludeExeNoDrive)) return true;',
  '      }',
  '      string rafiqExeSuffix = Path.DirectorySeparatorChar.ToString() + "rafiq.exe";',
  '      if (sessLower.Contains(rafiqExeSuffix) || instLower.Contains(rafiqExeSuffix)) return true;',
  '      if (pid > 0) {',
  '        try {',
  '          using (Process proc = Process.GetProcessById((int)pid)) {',
  '            string pName = proc.ProcessName ?? string.Empty;',
  '            appLabel = pName;',
  '            string pLower = pName.ToLowerInvariant();',
  '            if (pLower == "rafiq") return true;',
  '            if (!string.IsNullOrEmpty(excludeProcLower) && excludeProcLower != "electron" && pLower == excludeProcLower) return true;',
  '            try {',
  '              string exe = proc.MainModule != null ? (proc.MainModule.FileName ?? string.Empty) : string.Empty;',
  '              if (!string.IsNullOrEmpty(excludeExeLower) && exe.ToLowerInvariant() == excludeExeLower) return true;',
  '            } catch {}',
  '          }',
  '        } catch {}',
  '      }',
  '      return false;',
  '    }',
  '    private static void AddUniqueDevice(List<IMMDevice> list, HashSet<string> seenDevIds, IMMDevice dev) {',
  '      if (dev == null) return;',
  '      string devId = null;',
  '      try { dev.GetId(out devId); } catch {}',
  '      string key = string.IsNullOrEmpty(devId) ? ("idx:" + list.Count.ToString()) : devId;',
  '      if (seenDevIds.Add(key)) {',
  '        list.Add(dev);',
  '      } else {',
  '        try { Marshal.ReleaseComObject(dev); } catch {}',
  '      }',
  '    }',
  '    public static SessionActionResult Run(string mode, int[] excludePidsArr, string excludeExePath, string excludeProcName, string[] targetIdsArr, string[] targetSessIdsArr, float[] targetVolumesArr) {',
  '      var result = new SessionActionResult { Muted = new MutedSessionEntry[0], Apps = new string[0], RestoredCount = 0 };',
  '      var excludePids = new HashSet<int>(excludePidsArr ?? new int[0]);',
  '      var restoreByKey = new Dictionary<string, float>(StringComparer.OrdinalIgnoreCase);',
  '      var restoreBySess = new Dictionary<string, float>(StringComparer.OrdinalIgnoreCase);',
  '      if (targetIdsArr != null) {',
  '        for (int k = 0; k < targetIdsArr.Length; k++) {',
  '          float v = (targetVolumesArr != null && k < targetVolumesArr.Length) ? targetVolumesArr[k] : -1.0f;',
  '          string tid = targetIdsArr[k];',
  '          if (!string.IsNullOrEmpty(tid)) restoreByKey[tid] = v;',
  '          string sid = (targetSessIdsArr != null && k < targetSessIdsArr.Length) ? targetSessIdsArr[k] : string.Empty;',
  '          if (!string.IsNullOrEmpty(sid)) restoreBySess[sid] = v;',
  '        }',
  '      }',
  '      string excludeExeLower = (excludeExePath ?? string.Empty).ToLowerInvariant();',
  '      string excludeExeNoDrive = (excludeExeLower.Length > 2 && excludeExeLower.IndexOf(":") == 1) ? excludeExeLower.Substring(2) : excludeExeLower;',
  '      string excludeProcLower = (excludeProcName ?? string.Empty).ToLowerInvariant();',
  '      var mutedEntries = new List<MutedSessionEntry>();',
  '      var seenMutedKeys = new HashSet<string>(StringComparer.OrdinalIgnoreCase);',
  '      var appNames = new List<string>();',
  '      var seenApps = new HashSet<string>(StringComparer.OrdinalIgnoreCase);',
  '      IMMDeviceEnumerator enumerator = null;',
  '      IMMDeviceCollection devices = null;',
  '      var endpointList = new List<IMMDevice>();',
  '      var seenDevIds = new HashSet<string>(StringComparer.OrdinalIgnoreCase);',
  '      try {',
  '        enumerator = (IMMDeviceEnumerator)(new MMDeviceEnumerator());',
  '        if (enumerator.EnumAudioEndpoints(0, 1, out devices) == 0 && devices != null) {',
  '          int devCount = 0;',
  '          if (devices.GetCount(out devCount) == 0) {',
  '            for (int d = 0; d < devCount; d++) {',
  '              IMMDevice dev = null;',
  '              if (devices.Item(d, out dev) == 0 && dev != null) AddUniqueDevice(endpointList, seenDevIds, dev);',
  '            }',
  '          }',
  '        }',
  '        IMMDevice defConsole = null;',
  '        if (enumerator.GetDefaultAudioEndpoint(0, 0, out defConsole) == 0 && defConsole != null) AddUniqueDevice(endpointList, seenDevIds, defConsole);',
  '        IMMDevice defMulti = null;',
  '        if (enumerator.GetDefaultAudioEndpoint(0, 1, out defMulti) == 0 && defMulti != null) AddUniqueDevice(endpointList, seenDevIds, defMulti);',
  '        IMMDevice defComm = null;',
  '        if (enumerator.GetDefaultAudioEndpoint(0, 2, out defComm) == 0 && defComm != null) AddUniqueDevice(endpointList, seenDevIds, defComm);',
  '        Guid mgrIid = new Guid("77AA99A0-1BD6-484F-8BC7-2C654C9A9B6F");',
  '        Guid ctx = Guid.Empty;',
  '        for (int d = 0; d < endpointList.Count; d++) {',
  '          IMMDevice dev = endpointList[d];',
  '          object mgrObj = null;',
  '          IAudioSessionEnumerator sessEnum = null;',
  '          string devId = string.Empty;',
  '          try { dev.GetId(out devId); } catch {}',
  '          try {',
  '            if (dev.Activate(ref mgrIid, 23, IntPtr.Zero, out mgrObj) != 0 || mgrObj == null) continue;',
  '            var mgr = mgrObj as IAudioSessionManager2;',
  '            if (mgr == null || mgr.GetSessionEnumerator(out sessEnum) != 0 || sessEnum == null) continue;',
  '            int sessCount = 0;',
  '            if (sessEnum.GetCount(out sessCount) != 0) continue;',
  '            for (int i = 0; i < sessCount; i++) {',
  '              object sessObj = null;',
  '              try {',
  '                if (sessEnum.GetSession(i, out sessObj) != 0 || sessObj == null) continue;',
  '                var ctl = sessObj as IAudioSessionControl2;',
  '                var vol = sessObj as ISimpleAudioVolume;',
  '                if (ctl == null || vol == null) continue;',
  '                int state = 0;',
  '                if (ctl.GetState(out state) != 0 || state == 2) continue;',
  '                string instId = null;',
  '                ctl.GetSessionInstanceIdentifier(out instId);',
  '                string sessId = null;',
  '                ctl.GetSessionIdentifier(out sessId);',
  '                uint pid = 0;',
  '                ctl.GetProcessId(out pid);',
  '                string key = !string.IsNullOrEmpty(instId) ? instId : (!string.IsNullOrEmpty(sessId) ? sessId : ((devId ?? "dev") + "|" + pid.ToString() + "|" + i.ToString()));',
  '                if (mode == "restore") {',
  '                  float savedVol = -1.0f;',
  '                  bool matched = restoreByKey.TryGetValue(key, out savedVol);',
  '                  if (!matched && !string.IsNullOrEmpty(sessId)) matched = restoreBySess.TryGetValue(sessId, out savedVol);',
  '                  if (matched) {',
  '                    if (savedVol > 0.01f && savedVol <= 1.0f) vol.SetMasterVolume(savedVol, ref ctx);',
  '                    if (vol.SetMute(false, ref ctx) == 0) result.RestoredCount++;',
  '                  }',
  '                  continue;',
  '                }',
  '                bool isSys = (ctl.IsSystemSoundsSession() == 0);',
  '                string appLabel = string.Empty;',
  '                bool excluded = (!isSys && IsExcluded(pid, sessId, instId, excludePids, excludeExeLower, excludeExeNoDrive, excludeProcLower, out appLabel));',
  '                if (excluded) {',
  '                  if (mode == "mute") {',
  '                    bool selfMuted = false;',
  '                    if (vol.GetMute(out selfMuted) == 0 && selfMuted) vol.SetMute(false, ref ctx);',
  '                    float selfVol = 1.0f;',
  '                    if (vol.GetMasterVolume(out selfVol) == 0 && selfVol < 0.05f) vol.SetMasterVolume(1.0f, ref ctx);',
  '                  }',
  '                  continue;',
  '                }',
  '                if (isSys) appLabel = "System Sounds";',
  '                bool isMuted = false;',
  '                float curVol = 1.0f;',
  '                vol.GetMute(out isMuted);',
  '                vol.GetMasterVolume(out curVol);',
  '                if (mode == "mute") {',
  '                  if (!isMuted) {',
  '                    int hrMute = vol.SetMute(true, ref ctx);',
  '                    if (hrMute == 0) {',
  '                      if (seenMutedKeys.Add(key)) {',
  '                        mutedEntries.Add(new MutedSessionEntry { Id = key, SessId = sessId ?? string.Empty, Volume = -1.0f });',
  '                        if (!isSys && !string.IsNullOrEmpty(appLabel) && seenApps.Add(appLabel)) appNames.Add(appLabel);',
  '                      }',
  '                    } else {',
  '                      int hrVol = vol.SetMasterVolume(0.0f, ref ctx);',
  '                      if (hrVol == 0 && seenMutedKeys.Add(key)) {',
  '                        mutedEntries.Add(new MutedSessionEntry { Id = key, SessId = sessId ?? string.Empty, Volume = (curVol > 0.01f ? curVol : 1.0f) });',
  '                        if (!isSys && !string.IsNullOrEmpty(appLabel) && seenApps.Add(appLabel)) appNames.Add(appLabel);',
  '                      }',
  '                    }',
  '                  }',
  '                }',
  '              } catch {} finally {',
  '                if (sessObj != null) try { Marshal.ReleaseComObject(sessObj); } catch {}',
  '              }',
  '            }',
  '          } catch {} finally {',
  '            if (sessEnum != null) try { Marshal.ReleaseComObject(sessEnum); } catch {}',
  '            if (mgrObj != null) try { Marshal.ReleaseComObject(mgrObj); } catch {}',
  '          }',
  '        }',
  '      } catch {} finally {',
  '        for (int d = 0; d < endpointList.Count; d++) {',
  '          try { Marshal.ReleaseComObject(endpointList[d]); } catch {}',
  '        }',
  '        if (devices != null) try { Marshal.ReleaseComObject(devices); } catch {}',
  '        if (enumerator != null) try { Marshal.ReleaseComObject(enumerator); } catch {}',
  '      }',
  '      result.Muted = mutedEntries.ToArray();',
  '      result.Apps = appNames.ToArray();',
  '      return result;',
  '    }',
  '  }',
  '}',
  "'@",
  'if ($cfg.mode -eq "prewarm") {',
  '  if ($dllPath -and -not (Test-Path -LiteralPath $dllPath)) {',
  '    $tmpDll = $dllPath + ".tmp." + $PID + ".dll"',
  '    try {',
  '      Add-Type -TypeDefinition $cs -Language CSharp -OutputAssembly $tmpDll',
  '      if ((Test-Path -LiteralPath $tmpDll) -and -not (Test-Path -LiteralPath $dllPath)) {',
  '        Move-Item -LiteralPath $tmpDll -Destination $dllPath -Force',
  '      }',
  '    } catch {}',
  '    if (Test-Path -LiteralPath $tmpDll) { Remove-Item -LiteralPath $tmpDll -Force }',
  '  }',
  '  [PSCustomObject]@{ muted = @(); apps = @(); restoredCount = 0 } | ConvertTo-Json -Compress',
  '  exit 0',
  '}',
  '$loaded = $false',
  'if ($dllPath -and (Test-Path -LiteralPath $dllPath)) {',
  '  try { Add-Type -Path $dllPath; $loaded = $true } catch { $loaded = $false }',
  '}',
  'if (-not $loaded) {',
  '  Add-Type -TypeDefinition $cs -Language CSharp',
  '}',
  '$exPids = [int[]]@(); if ($cfg.excludePids) { $exPids = [int[]]@($cfg.excludePids) }',
  '$tIds = [string[]]@(); if ($cfg.sessionIds) { $tIds = [string[]]@($cfg.sessionIds) }',
  '$tSids = [string[]]@(); if ($cfg.sessionSessIds) { $tSids = [string[]]@($cfg.sessionSessIds) }',
  '$tVols = [float[]]@(); if ($cfg.sessionVolumes) { $tVols = [float[]]@($cfg.sessionVolumes) }',
  '$res = [RafiqAudioV4.SessionController]::Run([string]$cfg.mode, $exPids, [string]$cfg.excludeExePath, [string]$cfg.excludeProcName, $tIds, $tSids, $tVols)',
  '$mutedOut = @(); foreach ($m in $res.Muted) { $mutedOut += [PSCustomObject]@{ id = [string]$m.Id; sessId = [string]$m.SessId; volume = [double]$m.Volume } }',
  '[PSCustomObject]@{ muted = @($mutedOut); apps = @($res.Apps); restoredCount = [int]$res.RestoredCount } | ConvertTo-Json -Compress -Depth 4',
].join('\r\n');

function getCoreAudioDllPath() {
  try {
    return path.join(app.getPath('userData'), 'RafiqAudioV4.dll');
  } catch (_) {
    return '';
  }
}

function getCoreAudioScriptPath() {
  try {
    return path.join(app.getPath('userData'), 'rafiq-audio-mixer-v4.ps1');
  } catch (_) {
    return '';
  }
}

function getMutedSessionsStatePath() {
  try {
    return path.join(app.getPath('userData'), 'rafiq-muted-sessions.json');
  } catch (_) {
    return '';
  }
}

function ensureAudioMixerScriptFile() {
  const scriptPath = getCoreAudioScriptPath();
  if (!scriptPath) return '';
  if (audioMixerScriptReady) {
    try {
      if (fs.existsSync(scriptPath)) return scriptPath;
    } catch (_) {}
  }
  try {
    fs.mkdirSync(path.dirname(scriptPath), { recursive: true });
    fs.writeFileSync(scriptPath, CORE_AUDIO_PS_SOURCE, 'utf8');
    audioMixerScriptReady = true;
    return scriptPath;
  } catch (_) {
    return '';
  }
}

function persistMutedSessionsState() {
  const statePath = getMutedSessionsStatePath();
  if (!statePath) return;
  try {
    if (mutedAudioSessions.size === 0) {
      if (fs.existsSync(statePath)) fs.unlinkSync(statePath);
      return;
    }
    const entries = Array.from(mutedAudioSessions.entries()).map(([id, info]) => ({
      id,
      sessId: info.sessId || '',
      volume: typeof info.volume === 'number' ? info.volume : -1,
    }));
    fs.writeFileSync(statePath, JSON.stringify(entries), 'utf8');
  } catch (_) {}
}

function clearPersistedMutedSessionsState() {
  const statePath = getMutedSessionsStatePath();
  if (!statePath) return;
  try {
    if (fs.existsSync(statePath)) fs.unlinkSync(statePath);
  } catch (_) {}
}

function getRafiqProcessIdentity() {
  const pidSet = new Set([process.pid]);
  try {
    const metrics = app.getAppMetrics();
    if (Array.isArray(metrics)) {
      for (const m of metrics) {
        if (m && typeof m.pid === 'number' && m.pid > 0) {
          pidSet.add(m.pid);
        }
      }
    }
  } catch (_) {}
  const exePath = String(process.execPath || '');
  const procName = path.basename(exePath, path.extname(exePath));
  return {
    excludePids: Array.from(pidSet),
    excludeExePath: exePath,
    excludeProcName: procName,
  };
}

function parseCoreAudioOutput(stdout) {
  if (!stdout) return { muted: [], apps: [], restoredCount: 0 };
  try {
    const line = String(stdout).trim().split(/\r?\n/).pop();
    const parsed = JSON.parse(line);
    const rawMuted = Array.isArray(parsed.muted)
      ? parsed.muted
      : parsed.muted
        ? [parsed.muted]
        : [];
    const muted = rawMuted
      .map((item) => {
        if (!item || typeof item !== 'object') return null;
        const id = String(item.id || '').trim();
        if (!id) return null;
        const sessId = String(item.sessId || '').trim();
        const volNum = Number(item.volume);
        const volume = Number.isFinite(volNum) && volNum > 0.01 && volNum <= 1 ? volNum : -1;
        return { id, sessId, volume };
      })
      .filter(Boolean);
    const apps = Array.isArray(parsed.apps)
      ? parsed.apps.map(String).filter(Boolean)
      : parsed.apps
        ? [String(parsed.apps)]
        : [];
    return {
      muted,
      apps,
      restoredCount: Number(parsed.restoredCount) || 0,
    };
  } catch (_) {
    return { muted: [], apps: [], restoredCount: 0 };
  }
}

function runWindowsCoreAudioAction(payload, sync = false, timeoutOverride) {
  if (process.platform !== 'win32') {
    const empty = { muted: [], apps: [], restoredCount: 0 };
    return sync ? empty : Promise.resolve(empty);
  }
  const scriptPath = ensureAudioMixerScriptFile();
  if (!scriptPath) {
    const empty = { muted: [], apps: [], restoredCount: 0 };
    return sync ? empty : Promise.resolve(empty);
  }
  const args = [
    '-NoProfile',
    '-NonInteractive',
    '-ExecutionPolicy',
    'Bypass',
    '-WindowStyle',
    'Hidden',
    '-File',
    scriptPath,
  ];
  const dllPath = getCoreAudioDllPath();
  const opts = {
    timeout: timeoutOverride || (sync ? 6000 : 15000),
    windowsHide: true,
    env: Object.assign({}, process.env, {
      RAFIQ_AUDIO_ARGS: JSON.stringify(payload),
      RAFIQ_AUDIO_DLL: dllPath,
    }),
  };
  if (sync) {
    try {
      const stdout = execFileSync('powershell.exe', args, Object.assign({}, opts, { encoding: 'utf8' }));
      return parseCoreAudioOutput(stdout);
    } catch (_) {
      return { muted: [], apps: [], restoredCount: 0 };
    }
  }
  return new Promise((resolve) => {
    execFile('powershell.exe', args, opts, (err, stdout) => {
      if (err || !stdout) {
        resolve({ muted: [], apps: [], restoredCount: 0 });
        return;
      }
      resolve(parseCoreAudioOutput(stdout));
    });
  });
}

function prewarmCoreAudioDll() {
  if (process.platform !== 'win32') return;
  ensureAudioMixerScriptFile();
  const dllPath = getCoreAudioDllPath();
  if (!dllPath) return;
  try {
    if (fs.existsSync(dllPath)) return;
  } catch (_) {}
  runWindowsCoreAudioAction({ mode: 'prewarm' }, false, 25000).catch(() => {});
}

function restoreSessionsNow(entries, sync = false) {
  if (!Array.isArray(entries) || entries.length === 0) {
    const empty = { muted: [], apps: [], restoredCount: 0 };
    return sync ? empty : Promise.resolve(empty);
  }
  const sessionIds = entries.map((e) => e.id);
  const sessionSessIds = entries.map((e) => e.sessId || '');
  const sessionVolumes = entries.map((e) => (typeof e.volume === 'number' ? e.volume : -1));
  return runWindowsCoreAudioAction(
    { mode: 'restore', sessionIds, sessionSessIds, sessionVolumes },
    sync
  );
}

function recoverPersistedMutedSessions() {
  if (process.platform !== 'win32') return;
  const statePath = getMutedSessionsStatePath();
  if (!statePath) return;
  try {
    if (!fs.existsSync(statePath)) return;
    const raw = fs.readFileSync(statePath, 'utf8');
    clearPersistedMutedSessionsState();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      restoreSessionsNow(parsed, false).catch(() => {});
    }
  } catch (_) {
    clearPersistedMutedSessionsState();
  }
}

function muteOtherWindowsAudioSessions(expectedEpoch) {
  if (process.platform !== 'win32') return Promise.resolve({ mutedCount: 0, mutedApps: [] });
  if (audioMuteInFlightPromise) return audioMuteInFlightPromise;
  const task = (async () => {
    const identity = getRafiqProcessIdentity();
    const res = await runWindowsCoreAudioAction(
      Object.assign({ mode: 'mute', sessionIds: [], sessionSessIds: [], sessionVolumes: [] }, identity),
      false
    );
    if (res.muted.length > 0) {
      if (!isScreenLocked || (typeof expectedEpoch === 'number' && expectedEpoch !== lockAudioEpoch)) {
        restoreSessionsNow(res.muted, false).catch(() => {});
        return { mutedCount: 0, mutedApps: [] };
      }
      for (const entry of res.muted) {
        if (!mutedAudioSessions.has(entry.id)) {
          mutedAudioSessions.set(entry.id, { sessId: entry.sessId || '', volume: entry.volume });
        }
      }
      persistMutedSessionsState();
    }
    return {
      mutedCount: res.muted.length,
      mutedApps: res.apps,
    };
  })().finally(() => {
    if (audioMuteInFlightPromise === task) {
      audioMuteInFlightPromise = null;
    }
  });
  audioMuteInFlightPromise = task;
  return task;
}

function restoreMutedWindowsAudioSessions(sync = false) {
  if (sync) {
    if (mutedAudioSessions.size === 0) {
      clearPersistedMutedSessionsState();
      return { muted: [], apps: [], restoredCount: 0 };
    }
    const entriesToRestore = Array.from(mutedAudioSessions.entries()).map(([id, info]) => ({
      id,
      sessId: info.sessId || '',
      volume: typeof info.volume === 'number' ? info.volume : -1,
    }));
    mutedAudioSessions.clear();
    clearPersistedMutedSessionsState();
    return restoreSessionsNow(entriesToRestore, true);
  }
  const waitPending = audioMuteInFlightPromise ? audioMuteInFlightPromise.catch(() => {}) : Promise.resolve();
  return waitPending.then(() => {
    if (mutedAudioSessions.size === 0) {
      clearPersistedMutedSessionsState();
      return { muted: [], apps: [], restoredCount: 0 };
    }
    const entriesToRestore = Array.from(mutedAudioSessions.entries()).map(([id, info]) => ({
      id,
      sessId: info.sessId || '',
      volume: typeof info.volume === 'number' ? info.volume : -1,
    }));
    mutedAudioSessions.clear();
    clearPersistedMutedSessionsState();
    return restoreSessionsNow(entriesToRestore, false);
  });
}

function normalizeSemver(raw) {
  return String(raw || '')
    .trim()
    .replace(/^v/i, '')
    .split('-')[0]
    .split('+')[0]
    .trim();
}

function compareSemverStrings(latestRaw, currentRaw) {
  const a = normalizeSemver(latestRaw).split('.').map((n) => parseInt(n, 10) || 0);
  const b = normalizeSemver(currentRaw).split('.').map((n) => parseInt(n, 10) || 0);
  const len = Math.max(a.length, b.length, 3);
  for (let i = 0; i < len; i += 1) {
    const va = a[i] || 0;
    const vb = b[i] || 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  return 0;
}

function checkGitHubUpdatesFromMain(repoOverride) {
  const currentVersion = normalizeSemver(app.getVersion() || PACKAGE_META.version || '2.2.1');
  const candidate = String(repoOverride || CONFIGURED_GITHUB_REPO || '').trim();
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(candidate)) {
    return Promise.resolve({ ok: false, currentVersion, hasUpdate: false, githubRepo: '' });
  }
  const url = 'https://api.github.com/repos/' + candidate + '/releases/latest';
  return new Promise((resolve) => {
    const req = https.get(
      url,
      {
        timeout: 8000,
        headers: {
          'User-Agent': 'Rafiq-Desktop/' + currentVersion,
          Accept: 'application/vnd.github+json',
        },
      },
      (res) => {
        if (res.statusCode !== 200) {
          res.resume();
          resolve({ ok: false, currentVersion, hasUpdate: false, githubRepo: candidate });
          return;
        }
        let body = '';
        res.on('data', (chunk) => {
          body += chunk;
          if (body.length > 256 * 1024) req.destroy();
        });
        res.on('end', () => {
          try {
            const parsed = JSON.parse(body);
            if (!parsed || parsed.draft || parsed.prerelease || !parsed.tag_name) {
              resolve({ ok: false, currentVersion, hasUpdate: false, githubRepo: candidate });
              return;
            }
            const latestVersion = normalizeSemver(parsed.tag_name);
            const htmlUrl =
              typeof parsed.html_url === 'string' && parsed.html_url.startsWith('https://github.com/')
                ? parsed.html_url
                : 'https://github.com/' + candidate + '/releases/tag/' + encodeURIComponent(String(parsed.tag_name));
            resolve({
              ok: true,
              currentVersion,
              latestVersion,
              hasUpdate: compareSemverStrings(latestVersion, currentVersion) > 0,
              releaseUrl: htmlUrl,
              releaseName: String(parsed.name || parsed.tag_name || latestVersion),
              githubRepo: candidate,
            });
          } catch (_) {
            resolve({ ok: false, currentVersion, hasUpdate: false, githubRepo: candidate });
          }
        });
      }
    );
    req.on('error', () =>
      resolve({ ok: false, currentVersion, hasUpdate: false, githubRepo: candidate })
    );
    req.on('timeout', () => {
      req.destroy();
      resolve({ ok: false, currentVersion, hasUpdate: false, githubRepo: candidate });
    });
  });
}

function positionFloatingAlertWindow() {
  if (!alertWindow || alertWindow.isDestroyed()) return;
  const primary = screen.getPrimaryDisplay();
  const x = Math.round(primary.workArea.x + primary.workArea.width - ALERT_WIN_W - 14);
  const y = Math.round(primary.workArea.y + 12);
  alertWindow.setPosition(x, y, false);
}

function hardenWebContents(wc, allowLocalFile = false) {
  wc.setWindowOpenHandler(({ url }) => {
    if (typeof url === 'string' && url.startsWith('https://github.com/')) {
      shell.openExternal(url).catch(() => {});
    }
    return { action: 'deny' };
  });
  wc.on('will-navigate', (event, targetUrl) => {
    const allowed =
      targetUrl.startsWith(appOrigin + '/') ||
      targetUrl === appOrigin ||
      (allowLocalFile && targetUrl.startsWith('file://'));
    if (!allowed) {
      event.preventDefault();
    }
  });
}

function createFloatingAlertWindow() {
  if (alertWindow && !alertWindow.isDestroyed()) return;
  const primary = screen.getPrimaryDisplay();
  const startX = Math.round(primary.workArea.x + primary.workArea.width - ALERT_WIN_W - 14);
  const startY = Math.round(primary.workArea.y + 12);

  alertWindow = new BrowserWindow({
    x: startX,
    y: startY,
    width: ALERT_WIN_W,
    height: ALERT_WIN_H,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    hasShadow: false,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    closable: false,
    focusable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true,
      allowRunningInsecureContent: false,
      webviewTag: false,
      navigateOnDragDrop: false,
      backgroundThrottling: true,
    },
  });

  hardenWebContents(alertWindow.webContents, true);
  alertWindow.setBackgroundColor('#00000000');
  alertWindow.setAlwaysOnTop(true, 'screen-saver', 2);
  alertWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  alertWindow.loadFile(path.join(__dirname, 'alert.html'));

  alertWindow.webContents.on('did-finish-load', () => {
    if (!alertWindow || alertWindow.isDestroyed()) return;
    alertWindow.webContents.send('rafiq:alert-origin', appOrigin);
    if (lastAlertPayload && !isScreenLocked) {
      alertWindow.webContents.send('rafiq:alert-data', lastAlertPayload);
      alertWindow.showInactive();
      alertWindow.setAlwaysOnTop(true, 'screen-saver', 2);
    }
  });
}

function hideNativeFloatingAlert() {
  if (alertHideTimer) {
    clearTimeout(alertHideTimer);
    alertHideTimer = null;
  }
  if (alertDestroyTimer) {
    clearTimeout(alertDestroyTimer);
    alertDestroyTimer = null;
  }
  lastAlertPayload = null;
  gadgetAlertActive = false;
  if (alertWindow && !alertWindow.isDestroyed()) {
    try {
      alertWindow.setClosable(true);
      alertWindow.destroy();
    } catch (_) {}
    alertWindow = null;
  }
  if (gadgetWindow && !gadgetWindow.isDestroyed()) {
    gadgetWindow.webContents.send('rafiq:gadget-alert', null);
    const primary = screen.getPrimaryDisplay();
    const centerX = primary.bounds.x + primary.bounds.width / 2;
    const topY = primary.bounds.y;
    const pt = screen.getCursorScreenPoint();
    const hoveringTopCard =
      gadgetEnabled &&
      !isScreenLocked &&
      Math.abs(pt.x - centerX) <= 220 &&
      pt.y >= topY &&
      pt.y <= topY + 86;

    if (!hoveringTopCard) {
      setGadgetExpandedState(false);
    }

    alertDestroyTimer = setTimeout(() => {
      alertDestroyTimer = null;
      if (!gadgetWindow || gadgetWindow.isDestroyed() || gadgetAlertActive) return;
      centerGadgetWindow();
      gadgetWindow.setAlwaysOnTop(true, 'screen-saver', 1);
      if (!gadgetEnabled && !isScreenLocked) {
        gadgetWindow.hide();
      }
    }, 360);
  }
}

function sanitizeAlertPayload(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const cat =
    raw.activityCategory === 'game' ||
    raw.activityCategory === 'movie' ||
    raw.activityCategory === 'render'
      ? raw.activityCategory
      : 'game';
  return {
    activityCategory: cat,
    appName: String(raw.appName || 'Active App').slice(0, 64),
    gpuLoadPct: Math.max(0, Math.min(100, Math.round(Number(raw.gpuLoadPct) || 0))),
    prayerNameEn: String(raw.prayerNameEn || '').slice(0, 32),
    prayerNameAr: String(raw.prayerNameAr || '').slice(0, 32),
    prayerClock: String(raw.prayerClock || '').slice(0, 20),
    lockClock: String(raw.lockClock || '').slice(0, 20),
    minutesUntilLock: Math.max(1, Math.min(120, Math.round(Number(raw.minutesUntilLock) || 30))),
    pauseMediaEnabled: Boolean(raw.pauseMediaEnabled),
  };
}

function showNativeFloatingAlert(rawPayload) {
  const payload = sanitizeAlertPayload(rawPayload);
  if (isScreenLocked || !payload) return;
  if (alertDestroyTimer) {
    clearTimeout(alertDestroyTimer);
    alertDestroyTimer = null;
  }
  if (gadgetCollapseTimer) {
    clearTimeout(gadgetCollapseTimer);
    gadgetCollapseTimer = null;
  }
  lastAlertPayload = payload;
  gadgetAlertActive = true;

  if (!gadgetWindow || gadgetWindow.isDestroyed()) {
    createTopCenterGadget();
  } else {
    centerGadgetWindow();
    gadgetWindow.webContents.send('rafiq:gadget-alert', payload);
    setGadgetExpandedState(true);
    gadgetWindow.showInactive();
    gadgetWindow.setAlwaysOnTop(true, 'screen-saver', 2);
  }

  if (alertHideTimer) clearTimeout(alertHideTimer);
  alertHideTimer = setTimeout(() => {
    hideNativeFloatingAlert();
  }, 24000);
}

function positionPrayerCheckInWindow() {
  if (!checkInWindow || checkInWindow.isDestroyed()) return;
  const primary = screen.getPrimaryDisplay();
  const x = Math.round(primary.workArea.x + (primary.workArea.width - CHECKIN_WIN_W) / 2);
  const y = Math.round(primary.workArea.y + (primary.workArea.height - CHECKIN_WIN_H) / 2);
  checkInWindow.setPosition(x, y, false);
}

function sanitizePrayerCheckInPayload(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const validPrayers = new Set(['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']);
  const prayerId = String(raw.prayerId || '').trim();
  if (!validPrayers.has(prayerId)) return null;
  return {
    prayerId,
    prayerNameAr: String(raw.prayerNameAr || '').slice(0, 32),
    prayerNameEn: String(raw.prayerNameEn || '').slice(0, 32),
    dateKey: String(raw.dateKey || '').slice(0, 20),
    theme: raw.theme === 'dark' ? 'dark' : 'light',
  };
}

function createPrayerCheckInWindow() {
  if (checkInWindow && !checkInWindow.isDestroyed()) return;
  const primary = screen.getPrimaryDisplay();
  const startX = Math.round(primary.workArea.x + (primary.workArea.width - CHECKIN_WIN_W) / 2);
  const startY = Math.round(primary.workArea.y + (primary.workArea.height - CHECKIN_WIN_H) / 2);

  checkInWindow = new BrowserWindow({
    x: startX,
    y: startY,
    width: CHECKIN_WIN_W,
    height: CHECKIN_WIN_H,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    hasShadow: false,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    closable: false,
    focusable: true,
    skipTaskbar: true,
    alwaysOnTop: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true,
      allowRunningInsecureContent: false,
      webviewTag: false,
      navigateOnDragDrop: false,
      backgroundThrottling: false,
    },
  });

  hardenWebContents(checkInWindow.webContents, true);
  checkInWindow.setBackgroundColor('#00000000');
  checkInWindow.setAlwaysOnTop(true, 'screen-saver', 2);
  checkInWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  checkInWindow.loadFile(path.join(__dirname, 'checkin.html'));

  checkInWindow.webContents.on('did-finish-load', () => {
    if (!checkInWindow || checkInWindow.isDestroyed()) return;
    checkInWindow.webContents.send('rafiq:prayer-checkin-origin', appOrigin);
    if (lastCheckInPayload && !isScreenLocked) {
      positionPrayerCheckInWindow();
      checkInWindow.webContents.send('rafiq:prayer-checkin-data', lastCheckInPayload);
      checkInWindow.show();
      checkInWindow.setAlwaysOnTop(true, 'screen-saver', 2);
      checkInWindow.moveTop();
      checkInWindow.focus();
    }
  });
}

function hideNativePrayerCheckIn() {
  lastCheckInPayload = null;
  if (checkInWindow && !checkInWindow.isDestroyed()) {
    try {
      checkInWindow.setClosable(true);
      checkInWindow.destroy();
    } catch (_) {}
  }
  checkInWindow = null;
}

function showNativePrayerCheckIn(rawPayload) {
  const payload = sanitizePrayerCheckInPayload(rawPayload);
  if (isScreenLocked || !payload) return;
  lastCheckInPayload = payload;

  if (!checkInWindow || checkInWindow.isDestroyed()) {
    createPrayerCheckInWindow();
  } else {
    positionPrayerCheckInWindow();
    checkInWindow.webContents.send('rafiq:prayer-checkin-data', payload);
    checkInWindow.show();
    checkInWindow.setAlwaysOnTop(true, 'screen-saver', 2);
    checkInWindow.moveTop();
    checkInWindow.focus();
  }
}

function centerGadgetWindow() {
  if (!gadgetWindow || gadgetWindow.isDestroyed()) return;
  const primary = screen.getPrimaryDisplay();
  const targetH = gadgetAlertActive ? GADGET_ALERT_WIN_H : GADGET_WIN_H;
  const x = Math.round(primary.bounds.x + (primary.bounds.width - GADGET_WIN_W) / 2);
  const y = primary.bounds.y;
  gadgetWindow.setBounds({ x, y, width: GADGET_WIN_W, height: targetH }, false);
}

function setGadgetExpandedState(expanded) {
  if (!gadgetWindow || gadgetWindow.isDestroyed()) return;
  if (gadgetExpanded === expanded) return;
  gadgetExpanded = expanded;

  if (expanded) {
    gadgetWindow.setIgnoreMouseEvents(false);
    gadgetWindow.webContents.send('rafiq:gadget-state', { expanded: true });
  } else {
    gadgetWindow.webContents.send('rafiq:gadget-state', { expanded: false });
    gadgetWindow.setIgnoreMouseEvents(true, { forward: true });
  }

  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('rafiq:gadget-expanded', expanded);
  }
}

function stopGadgetCursorWatcher() {
  if (gadgetCursorTimer) {
    clearTimeout(gadgetCursorTimer);
    gadgetCursorTimer = null;
  }
}

function scheduleGadgetCursorTick(delayMs) {
  stopGadgetCursorWatcher();
  if (isQuitting || isSystemAsleepOrLocked) return;
  gadgetCursorTimer = setTimeout(() => {
    gadgetCursorTimer = null;
    if (isQuitting || isSystemAsleepOrLocked) return;

    if ((!gadgetEnabled && !gadgetAlertActive) || isScreenLocked || !gadgetWindow || gadgetWindow.isDestroyed()) {
      scheduleGadgetCursorTick(250);
      return;
    }

    if (gadgetAlertActive) {
      if (gadgetCollapseTimer) {
        clearTimeout(gadgetCollapseTimer);
        gadgetCollapseTimer = null;
      }
      if (!gadgetExpanded) {
        setGadgetExpandedState(true);
      }
      scheduleGadgetCursorTick(120);
      return;
    }

    const primary = screen.getPrimaryDisplay();
    const centerX = primary.bounds.x + primary.bounds.width / 2;
    const topY = primary.bounds.y;
    const pt = screen.getCursorScreenPoint();

    const nearTopEdge = pt.y >= topY && pt.y <= topY + 64 && Math.abs(pt.x - centerX) <= 260;
    const insideHandle =
      Math.abs(pt.x - centerX) <= 80 && pt.y >= topY && pt.y <= topY + 14;
    const insideCard =
      Math.abs(pt.x - centerX) <= 220 && pt.y >= topY && pt.y <= topY + 86;

    if (!gadgetExpanded && insideHandle) {
      if (gadgetCollapseTimer) {
        clearTimeout(gadgetCollapseTimer);
        gadgetCollapseTimer = null;
      }
      setGadgetExpandedState(true);
    } else if (gadgetExpanded) {
      if (insideCard) {
        if (gadgetCollapseTimer) {
          clearTimeout(gadgetCollapseTimer);
          gadgetCollapseTimer = null;
        }
      } else if (!gadgetCollapseTimer) {
        gadgetCollapseTimer = setTimeout(() => {
          gadgetCollapseTimer = null;
          setGadgetExpandedState(false);
        }, 210);
      }
    }

    const nextDelay = gadgetExpanded ? 60 : nearTopEdge ? 32 : 120;
    scheduleGadgetCursorTick(nextDelay);
  }, delayMs);
}

function startGadgetCursorWatcher() {
  if (!gadgetCursorTimer && !isSystemAsleepOrLocked) {
    scheduleGadgetCursorTick(120);
  }
}

function createTopCenterGadget() {
  if (gadgetWindow && !gadgetWindow.isDestroyed()) return;
  const primary = screen.getPrimaryDisplay();
  const startX = Math.round(primary.bounds.x + (primary.bounds.width - GADGET_WIN_W) / 2);

  gadgetWindow = new BrowserWindow({
    x: startX,
    y: primary.bounds.y,
    width: GADGET_WIN_W,
    height: GADGET_WIN_H,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    hasShadow: false,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    closable: false,
    focusable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true,
      allowRunningInsecureContent: false,
      webviewTag: false,
      navigateOnDragDrop: false,
      backgroundThrottling: true,
    },
  });

  hardenWebContents(gadgetWindow.webContents, true);
  gadgetWindow.setBackgroundColor('#00000000');
  gadgetWindow.setIgnoreMouseEvents(true, { forward: true });
  gadgetWindow.setAlwaysOnTop(true, 'screen-saver', 1);
  gadgetWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  gadgetWindow.loadFile(path.join(__dirname, 'gadget.html'));

  gadgetWindow.webContents.on('did-finish-load', () => {
    if (!gadgetWindow || gadgetWindow.isDestroyed()) return;
    gadgetWindow.webContents.send('rafiq:gadget-origin', appOrigin);
    if (lastGadgetPayload) {
      gadgetWindow.webContents.send('rafiq:gadget-data', lastGadgetPayload);
    }
    if (lastAlertPayload && !isScreenLocked) {
      centerGadgetWindow();
      gadgetWindow.webContents.send('rafiq:gadget-alert', lastAlertPayload);
      setGadgetExpandedState(true);
      gadgetWindow.showInactive();
      gadgetWindow.setAlwaysOnTop(true, 'screen-saver', 2);
    } else if (gadgetEnabled && !isScreenLocked) {
      setTimeout(() => {
        if (gadgetWindow && !gadgetWindow.isDestroyed() && gadgetEnabled && !isScreenLocked) {
          gadgetWindow.showInactive();
        }
      }, 80);
    }
  });

  startGadgetCursorWatcher();
}

function registerLockShortcuts() {
  ['Alt+F4', 'CommandOrControl+W', 'CommandOrControl+Q', 'Escape', 'F11'].forEach((acc) => {
    try {
      globalShortcut.register(acc, () => {

      });
    } catch (_) {}
  });
}

function unregisterLockShortcuts() {
  globalShortcut.unregisterAll();
}

function enforceLockTopmostOverTaskbar(force = false) {
  if (!isScreenLocked || isSystemAsleepOrLocked || !mainWindow || mainWindow.isDestroyed()) return;
  const needsFullscreen = !mainWindow.isFullScreen();
  const needsTopmost = !mainWindow.isAlwaysOnTop();
  const needsFocus = !mainWindow.isFocused();
  if (!force && !needsFullscreen && !needsTopmost && !needsFocus) return;
  const primary = screen.getPrimaryDisplay();
  if (needsFullscreen) {
    mainWindow.setFullScreen(true);
  }
  mainWindow.setBounds(primary.bounds, false);
  mainWindow.setAlwaysOnTop(true, 'screen-saver', 2);
  mainWindow.moveTop();
}

function clearAudioLockTimers() {
  audioRecheckTimers.forEach((t) => clearTimeout(t));
  audioRecheckTimers = [];
  if (audioGuardInterval) {
    clearInterval(audioGuardInterval);
    audioGuardInterval = null;
  }
}

function engageWindowsFullscreenLock() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  isScreenLocked = true;
  lockAudioEpoch += 1;
  const activeEpoch = lockAudioEpoch;
  clearAudioLockTimers();

  hideNativeFloatingAlert();
  hideNativePrayerCheckIn();

  if (pauseMediaBeforeLockAndAzan) {
    pauseActiveWindowsMedia().catch(() => {});
    muteOtherWindowsAudioSessions(activeEpoch).catch(() => {});
    [800, 2500].forEach((delayMs) => {
      const t = setTimeout(() => {
        if (isScreenLocked && pauseMediaBeforeLockAndAzan && lockAudioEpoch === activeEpoch) {
          muteOtherWindowsAudioSessions(activeEpoch).catch(() => {});
        }
      }, delayMs);
      audioRecheckTimers.push(t);
    });
    audioGuardInterval = setInterval(() => {
      if (isScreenLocked && pauseMediaBeforeLockAndAzan && lockAudioEpoch === activeEpoch) {
        muteOtherWindowsAudioSessions(activeEpoch).catch(() => {});
      } else {
        clearAudioLockTimers();
      }
    }, 3500);
  }

  if (gadgetWindow && !gadgetWindow.isDestroyed()) {
    setGadgetExpandedState(false);
    gadgetWindow.hide();
  }

  if (lockReleaseHideTimer) {
    clearTimeout(lockReleaseHideTimer);
    lockReleaseHideTimer = null;
  }

  mainWindowUserOpened = false;
  if (!mainWindow.isFullScreen() && !mainWindow.isKiosk() && !mainWindow.isMaximized()) {
    try {
      savedMainBounds = mainWindow.getBounds();
    } catch (_) {
      savedMainBounds = null;
    }
  }

  const primary = screen.getPrimaryDisplay();

  mainWindow.show();
  mainWindow.setFullScreenable(true);
  mainWindow.setMenuBarVisibility(false);
  mainWindow.setClosable(false);
  mainWindow.setMinimizable(false);
  mainWindow.setFullScreen(true);
  mainWindow.setKiosk(true);
  mainWindow.setBounds(primary.bounds, false);
  mainWindow.setAlwaysOnTop(true, 'screen-saver', 2);
  mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  mainWindow.moveTop();
  mainWindow.focus();

  setTimeout(() => enforceLockTopmostOverTaskbar(true), 120);
  setTimeout(() => enforceLockTopmostOverTaskbar(true), 420);
  if (lockWatchdogTimer) clearInterval(lockWatchdogTimer);
  lockWatchdogTimer = setInterval(() => enforceLockTopmostOverTaskbar(false), 2500);

  registerLockShortcuts();

  if (coverAllMonitors) {
    const primaryId = primary.id;
    const displays = screen.getAllDisplays().filter((d) => d.id !== primaryId);
    secondaryLockWindows = displays.map((display) => {
      const win = new BrowserWindow({
        x: display.bounds.x,
        y: display.bounds.y,
        width: display.bounds.width,
        height: display.bounds.height,
        frame: false,
        kiosk: true,
        fullscreen: true,
        enableLargerThanScreen: true,
        alwaysOnTop: true,
        closable: false,
        backgroundColor: '#070B0E',
        webPreferences: {
          sandbox: true,
          contextIsolation: true,
          nodeIntegration: false,
          javascript: false,
          webSecurity: true,
          webviewTag: false,
        },
      });
      win.setBounds(display.bounds, false);
      win.setAlwaysOnTop(true, 'screen-saver', 2);
      win.moveTop();
      win.loadURL(
        'data:text/html;charset=utf-8,' +
          encodeURIComponent(
            '<html><body style="margin:0;background:#070B0E;color:#E2C275;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;font-family:serif;height:100vh;"><div style="font-size:32px;direction:rtl;">إِنَّ الصَّلَاةَ كَانَتْ عَلَى الْمُؤْمِنِينَ كِتَابًا مَّوْقُوتًا</div><div style="font-family:Segoe UI,sans-serif;font-size:13px;color:#94A3B8;">Rafiq</div></body></html>'
          )
      );
      return win;
    });
  }
}

function releaseWindowsFullscreenLock() {
  isScreenLocked = false;
  lockAudioEpoch += 1;
  clearAudioLockTimers();
  if (lockWatchdogTimer) {
    clearInterval(lockWatchdogTimer);
    lockWatchdogTimer = null;
  }
  unregisterLockShortcuts();

  restoreMutedWindowsAudioSessions(false).catch(() => {});

  secondaryLockWindows.forEach((win) => {
    try {
      win.setClosable(true);
      win.destroy();
    } catch (_) {}
  });
  secondaryLockWindows = [];

  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindowUserOpened = false;
    mainWindow.setAlwaysOnTop(false);
    mainWindow.setKiosk(false);
    mainWindow.setFullScreen(false);
    mainWindow.setClosable(true);
    mainWindow.setMinimizable(true);
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    }
    if (savedMainBounds) {
      try {
        mainWindow.setBounds(savedMainBounds, false);
      } catch (_) {}
    }
    mainWindow.hide();
    mainWindow.webContents.send('rafiq:window-visibility', false);

    if (lockReleaseHideTimer) clearTimeout(lockReleaseHideTimer);
    lockReleaseHideTimer = setTimeout(() => {
      lockReleaseHideTimer = null;
      if (!isScreenLocked && !mainWindowUserOpened && mainWindow && !mainWindow.isDestroyed()) {
        if (mainWindow.isFullScreen()) mainWindow.setFullScreen(false);
        if (mainWindow.isMaximized()) mainWindow.unmaximize();
        if (mainWindow.isVisible()) mainWindow.hide();
        mainWindow.webContents.send('rafiq:window-visibility', false);
      }
    }, 140);
  }

  if (gadgetEnabled && gadgetWindow && !gadgetWindow.isDestroyed()) {
    centerGadgetWindow();
    setGadgetExpandedState(false);
    gadgetWindow.showInactive();
  }
}

function showMainWindowFromTray() {
  if (!mainWindow || mainWindow.isDestroyed() || isScreenLocked) return;
  if (lockReleaseHideTimer) {
    clearTimeout(lockReleaseHideTimer);
    lockReleaseHideTimer = null;
  }
  mainWindowUserOpened = true;
  if (mainWindow.isFullScreen()) mainWindow.setFullScreen(false);
  if (mainWindow.isKiosk()) mainWindow.setKiosk(false);
  mainWindow.setAlwaysOnTop(false);
  mainWindow.setClosable(true);
  mainWindow.setMinimizable(true);
  if (mainWindow.isMinimized()) {
    mainWindow.restore();
  }
  if (savedMainBounds) {
    try {
      mainWindow.setBounds(savedMainBounds, false);
    } catch (_) {}
  }
  mainWindow.show();
  mainWindow.focus();
}

function createMainWindow() {

  const launchedHidden = process.argv.includes('--hidden');

  mainWindow = new BrowserWindow({
    width: 1240,
    height: 820,
    minWidth: 940,
    minHeight: 640,
    enableLargerThanScreen: true,
    show: false,
    icon: APP_ICON_PATH,
    title: 'Rafiq',
    backgroundColor: INITIAL_SETTINGS?.theme === 'dark' ? '#0B0F14' : '#F6F7F8',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true,
      allowRunningInsecureContent: false,
      webviewTag: false,
      navigateOnDragDrop: false,
      spellcheck: false,
      backgroundThrottling: false,
    },
  });

  hardenWebContents(mainWindow.webContents, false);
  mainWindow.loadURL(appOrigin);

  mainWindow.once('ready-to-show', () => {
    if (!launchedHidden) {
      mainWindowUserOpened = true;
      mainWindow.show();
      mainWindow.focus();
    } else if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindowUserOpened = false;
      mainWindow.webContents.send('rafiq:window-visibility', false);
    }
  });

  mainWindow.on('show', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('rafiq:window-visibility', true);
    }
  });

  mainWindow.on('hide', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('rafiq:window-visibility', false);
    }

    session.defaultSession.clearCache().catch(() => {});
  });

  mainWindow.on('close', (event) => {
    if (isScreenLocked) {
      event.preventDefault();
      return;
    }
    if (!isQuitting) {
      event.preventDefault();
      mainWindowUserOpened = false;
      mainWindow.hide();
    }
  });

  mainWindow.on('minimize', (event) => {
    if (!isScreenLocked) {
      event.preventDefault();
      mainWindowUserOpened = false;
      mainWindow.hide();
    }
  });

  mainWindow.on('leave-full-screen', () => {
    if (isScreenLocked && !isSystemAsleepOrLocked) {
      enforceLockTopmostOverTaskbar(true);
    }
  });

  mainWindow.on('blur', () => {
    if (isScreenLocked && !isSystemAsleepOrLocked && mainWindow && !mainWindow.isDestroyed()) {
      enforceLockTopmostOverTaskbar(true);
      mainWindow.focus();
    }
  });
}

function rebuildTrayMenu() {
  if (!tray) return;
  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Open Rafiq',
      click: () => {
        showMainWindowFromTray();
      },
    },
    { type: 'separator' },
    {
      label: 'Top-Center Hover Gadget',
      type: 'checkbox',
      checked: gadgetEnabled,
      click: (item) => {
        gadgetEnabled = item.checked;
        if (!gadgetWindow || gadgetWindow.isDestroyed()) {
          if (gadgetEnabled) createTopCenterGadget();
        } else if (gadgetEnabled && !isScreenLocked) {
          centerGadgetWindow();
          gadgetWindow.showInactive();
        } else {
          setGadgetExpandedState(false);
          gadgetWindow.hide();
        }
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('rafiq:desktop-flag-changed', {
            topCenterGadgetEnabled: gadgetEnabled,
          });
        }
      },
    },
    {
      label: 'Run at Windows Startup',
      type: 'checkbox',
      checked: autoStartEnabled,
      click: (item) => {
        applyWindowsAutoStart(item.checked);
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('rafiq:desktop-flag-changed', {
            launchAtWindowsStartup: autoStartEnabled,
          });
        }
      },
    },
    { type: 'separator' },
    {
      label: 'Quit Rafiq',
      click: () => {
        if (isScreenLocked) return;
        isQuitting = true;
        stopGadgetCursorWatcher();
        if (alertHideTimer) clearTimeout(alertHideTimer);
        if (alertDestroyTimer) clearTimeout(alertDestroyTimer);
        if (gadgetWindow && !gadgetWindow.isDestroyed()) {
          gadgetWindow.setClosable(true);
          gadgetWindow.destroy();
        }
        if (alertWindow && !alertWindow.isDestroyed()) {
          alertWindow.setClosable(true);
          alertWindow.destroy();
        }
        if (checkInWindow && !checkInWindow.isDestroyed()) {
          checkInWindow.setClosable(true);
          checkInWindow.destroy();
        }
        app.quit();
      },
    },
  ]);
  tray.setContextMenu(contextMenu);
}

function createTray() {
  tray = new Tray(buildTrayIcon());
  tray.setToolTip('Rafiq');
  rebuildTrayMenu();
  tray.on('click', () => {
    if (!mainWindow || mainWindow.isDestroyed() || isScreenLocked) return;
    if (mainWindow.isVisible()) {
      mainWindowUserOpened = false;
      mainWindow.hide();
    } else {
      showMainWindowFromTray();
    }
  });
}

app.on('second-instance', () => {
  showMainWindowFromTray();
});

function isMainSender(event) {
  if (!mainWindow || mainWindow.isDestroyed()) return false;
  if (event.sender !== mainWindow.webContents) return false;
  const url = (event.senderFrame && event.senderFrame.url) || '';
  return url === appOrigin || url.startsWith(appOrigin + '/');
}

function isTrustedWindowSender(event) {
  if (isMainSender(event)) return true;
  if (gadgetWindow && !gadgetWindow.isDestroyed() && event.sender === gadgetWindow.webContents) {
    return true;
  }
  if (alertWindow && !alertWindow.isDestroyed() && event.sender === alertWindow.webContents) {
    return true;
  }
  if (checkInWindow && !checkInWindow.isDestroyed() && event.sender === checkInWindow.webContents) {
    return true;
  }
  return false;
}

app.whenReady().then(async () => {
  await startLocalAppServer();
  applyWindowsAutoStart(autoStartEnabled);

  session.defaultSession.setSpellCheckerEnabled(false);
  const ALLOWED_PERMISSIONS = new Set(['geolocation', 'media']);
  session.defaultSession.setPermissionCheckHandler((_wc, permission) => {
    return ALLOWED_PERMISSIONS.has(permission);
  });
  session.defaultSession.setPermissionRequestHandler((_wc, permission, callback) => {
    callback(ALLOWED_PERMISSIONS.has(permission));
  });

  powerMonitor.on('suspend', () => {
    isSystemAsleepOrLocked = true;
    stopGadgetCursorWatcher();
  });
  powerMonitor.on('lock-screen', () => {
    isSystemAsleepOrLocked = true;
    stopGadgetCursorWatcher();
  });
  powerMonitor.on('resume', () => {
    isSystemAsleepOrLocked = false;
    if (gadgetEnabled) startGadgetCursorWatcher();
  });
  powerMonitor.on('unlock-screen', () => {
    isSystemAsleepOrLocked = false;
    if (gadgetEnabled) startGadgetCursorWatcher();
  });

  ipcMain.handle('rafiq:get-initial-settings', (evt) => {
    if (!isMainSender(evt)) return null;
    return INITIAL_SETTINGS;
  });
  ipcMain.handle('rafiq:get-app-info', (evt) => {
    if (!isMainSender(evt)) return { version: '2.2.1', githubRepo: '' };
    return {
      version: normalizeSemver(app.getVersion() || PACKAGE_META.version || '2.2.1'),
      githubRepo: CONFIGURED_GITHUB_REPO,
    };
  });
  ipcMain.handle('rafiq:check-for-updates', (evt, repoOverride) => {
    if (!isMainSender(evt)) {
      return { ok: false, currentVersion: '2.2.1', hasUpdate: false };
    }
    return checkGitHubUpdatesFromMain(repoOverride);
  });
  ipcMain.handle('rafiq:open-external-url', async (evt, rawUrl) => {
    if (!isMainSender(evt)) return false;
    const safeUrl = String(rawUrl || '').trim();
    if (!safeUrl.startsWith('https://github.com/')) return false;
    try {
      await shell.openExternal(safeUrl);
      return true;
    } catch (_) {
      return false;
    }
  });
  ipcMain.handle('rafiq:detect-windows-location', (evt, options) => {
    if (!isMainSender(evt)) return { ok: false, error: 'UNAVAILABLE' };
    return detectWindowsLocation(options);
  });
  ipcMain.handle('rafiq:get-system-activity', (evt, gpuThreshold) => {
    if (!isMainSender(evt)) {
      return {
        active: false,
        category: 'none',
        appName: '',
        windowTitle: '',
        gpuLoadPct: 0,
        isFullscreen: false,
        reason: 'Idle desktop',
        detectedAt: Date.now(),
      };
    }
    return queryWindowsActivity(gpuThreshold);
  });
  ipcMain.handle('rafiq:pause-external-media', async (evt) => {
    if (!isMainSender(evt)) return { pausedCount: 0, apps: [], mutedCount: 0, mutedApps: [] };
    if (isScreenLocked) {
      const [mediaRes, muteRes] = await Promise.all([
        pauseActiveWindowsMedia(),
        muteOtherWindowsAudioSessions(lockAudioEpoch),
      ]);
      return {
        pausedCount: mediaRes.pausedCount,
        apps: mediaRes.apps,
        mutedCount: muteRes.mutedCount,
        mutedApps: muteRes.mutedApps,
      };
    }
    const mediaRes = await pauseActiveWindowsMedia();
    return {
      pausedCount: mediaRes.pausedCount,
      apps: mediaRes.apps,
    };
  });
  ipcMain.on('rafiq:show-floating-alert', (evt, payload) => {
    if (!isMainSender(evt)) return;
    showNativeFloatingAlert(payload);
  });
  ipcMain.on('rafiq:hide-floating-alert', (evt) => {
    if (!isTrustedWindowSender(evt)) return;
    hideNativeFloatingAlert();
  });
  ipcMain.on('rafiq:show-prayer-checkin', (evt, payload) => {
    if (!isMainSender(evt)) return;
    showNativePrayerCheckIn(payload);
  });
  ipcMain.on('rafiq:hide-prayer-checkin', (evt) => {
    if (!isTrustedWindowSender(evt)) return;
    hideNativePrayerCheckIn();
  });
  ipcMain.on('rafiq:prayer-checkin-response', (evt, rawRes) => {
    if (!checkInWindow || checkInWindow.isDestroyed() || evt.sender !== checkInWindow.webContents) {
      return;
    }
    const validPrayers = new Set(['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']);
    const prayerId = String((rawRes && rawRes.prayerId) || '').trim();
    const dateKey = String((rawRes && rawRes.dateKey) || '').slice(0, 20);
    const answer =
      rawRes && (rawRes.answer === 'prayed' || rawRes.answer === 'not-yet')
        ? rawRes.answer
        : null;
    hideNativePrayerCheckIn();
    if (!answer || !validPrayers.has(prayerId) || !dateKey) return;
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('rafiq:prayer-checkin-response', {
        prayerId,
        dateKey,
        answer,
      });
    }
  });
  ipcMain.on('rafiq:engage-lock', (evt) => {
    if (!isMainSender(evt)) return;
    engageWindowsFullscreenLock();
  });
  ipcMain.on('rafiq:release-lock', (evt) => {
    if (!isMainSender(evt)) return;
    releaseWindowsFullscreenLock();
  });
  ipcMain.on('rafiq:update-tray', (evt, tooltip) => {
    if (!isMainSender(evt) || !tray) return;
    const safeText = String(tooltip || 'Rafiq')
      .replace(/[\r\n\t]+/g, ' ')
      .slice(0, 120);
    tray.setToolTip(safeText);
  });
  ipcMain.on('rafiq:gadget-sync', (evt, payload) => {
    if (!isMainSender(evt) || !payload || typeof payload !== 'object') return;
    lastGadgetPayload = payload;
    if (gadgetWindow && !gadgetWindow.isDestroyed()) {
      gadgetWindow.webContents.send('rafiq:gadget-data', payload);
    }
  });
  ipcMain.on('rafiq:sync-desktop-settings', (evt, opts) => {
    if (!isMainSender(evt) || !opts || typeof opts !== 'object') return;
    if (typeof opts.launchAtWindowsStartup === 'boolean' && opts.launchAtWindowsStartup !== autoStartEnabled) {
      applyWindowsAutoStart(opts.launchAtWindowsStartup);
    }
    if (typeof opts.coverAllMonitorsWindows === 'boolean') {
      coverAllMonitors = opts.coverAllMonitorsWindows;
    }
    if (typeof opts.pauseMediaBeforeLockAndAzan === 'boolean') {
      pauseMediaBeforeLockAndAzan = opts.pauseMediaBeforeLockAndAzan;
    }
    if (typeof opts.topCenterGadgetEnabled === 'boolean' && opts.topCenterGadgetEnabled !== gadgetEnabled) {
      gadgetEnabled = opts.topCenterGadgetEnabled;
      if (!gadgetWindow || gadgetWindow.isDestroyed()) {
        if (gadgetEnabled) createTopCenterGadget();
      } else if (gadgetEnabled && !isScreenLocked) {
        centerGadgetWindow();
        gadgetWindow.showInactive();
      } else {
        setGadgetExpandedState(false);
        gadgetWindow.hide();
      }
    }
    rebuildTrayMenu();
  });
  ipcMain.on('rafiq:open-main', (evt) => {
    if (!isTrustedWindowSender(evt)) return;
    setGadgetExpandedState(false);
    showMainWindowFromTray();
  });

  createMainWindow();
  createTray();
  createTopCenterGadget();
  setTimeout(() => {
    prewarmCoreAudioDll();
    recoverPersistedMutedSessions();
  }, 2500);

  screen.on('display-metrics-changed', () => {
    centerGadgetWindow();
    positionFloatingAlertWindow();
    positionPrayerCheckInWindow();
  });
});

app.on('will-quit', () => {
  hideNativePrayerCheckIn();
  unregisterLockShortcuts();
  if (lockReleaseHideTimer) clearTimeout(lockReleaseHideTimer);
  clearAudioLockTimers();
  if (lockWatchdogTimer) clearInterval(lockWatchdogTimer);
  stopGadgetCursorWatcher();
  if (alertHideTimer) clearTimeout(alertHideTimer);
  if (alertDestroyTimer) clearTimeout(alertDestroyTimer);

  if (mutedAudioSessions.size > 0) {
    restoreMutedWindowsAudioSessions(true);
  }
  if (staticServer) {
    try {
      staticServer.close();
    } catch (_) {}
  }
});
