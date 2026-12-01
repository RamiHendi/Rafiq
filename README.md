# Rafiq

Rafiq is an open-source Windows prayer companion featuring accurate local prayer times, Hijri calendar, Morning & Night Azkar, 48 phrase-synced Azan recordings, fullscreen pre-prayer reminders, and a distraction-free prayer lock screen.

Pre-configured for:
- **Location**: Cairo, Egypt (30.1295, 31.3103)
- **Calculation Method**: Egyptian (Shafi Asr)
- **Pre-Prayer Lock**: 10 minutes before each prayer
- **Unlock Confirmation**: `الحمد لله على نعمة الصلاة`

## Quick Start on Windows

1. Install **Node.js 20+** from https://nodejs.org (if not already installed).
2. Extract this folder anywhere on your PC.
3. **To run Rafiq immediately**: Double-click **`run-rafiq.bat`** (or run `npm install && npm start`).
4. **To build the standalone Windows installer (`release/Rafiq-Setup-<version>.exe`)**: Double-click **`build-windows.bat`** (or run `npm run build:web && npm run build:win`).

## Automatic GitHub Releases

This repository includes `.github/workflows/release.yml`. Whenever you push a version tag (for example `v2.2.0`), GitHub Actions automatically builds `Rafiq-Setup-<version>.exe` on Windows and attaches it to a new GitHub Release:

```bash
git tag v2.2.0
git push origin v2.2.0
```

You can also trigger a build manually anytime from the **Actions** tab using **Run workflow**.

## Resource, Size, Security & Privacy Optimizations
- **0% GPU Usage**: Disables GPU process & VRAM allocation so games and 3D renders keep 100% GPU performance.
- **Minimal CPU & RAM**: Adaptive tray sleep timers (10s idle heartbeat), dual-rate hover cursor polling that pauses during PC sleep/lock, smart pre-lock activity sensor gating, and on-demand alert window destruction.
- **Compact Installer**: Zero runtime `node_modules` copied into `app.asar`, LZMA maximum NSIS compression, `en-US`/`ar` locale trimming, and optimized icon/backdrop assets.
- **Hardened Security & Local Privacy**: OS-sandboxed renderers, strict CSP & localhost Host verification, minimal OS permissions, zero telemetry, and local-only prayer/Hijri/activity calculations.

## License

Rafiq's source code and project files are licensed under the **GNU General Public License v3.0 (GPL-3.0)** — see the `LICENSE` file for full terms. Streamed Azan audio recordings remain the property of their respective reciters and external audio source.
