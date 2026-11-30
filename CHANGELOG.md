# Changelog

All notable changes to **Rafiq** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [2.1.0] - 2026-11-29

### Added
- **48 Phrase-Synced Azan Recordings**: Individually audited all 48 Muezzin recordings with precise vocal-onset phrase cues matching each reciter's spoken Arabic and English text, including Fajr variants (*As-salatu khayrun minan-nawm*), Post-Azan Du'a recitations, single-opening-Takbir recitations, and split closing Takbirs.
- **Automatic Leading & Trailing Silence Trimming**: Added per-track silence trim boundaries with smooth fade-out so every Azan starts right at the voice onset and ends cleanly without dead air.
- **Fullscreen Gaming & Activity Reminders**: Added multi-stage floating pre-prayer reminders at **30 minutes**, **20 minutes**, and **10 minutes** before prayer during fullscreen gaming or active sessions.
- **Smooth Light & Dark Theme Transitions**: Added a scoped 320ms CSS color transition across surfaces, borders, text, icons, and shadows (respecting `prefers-reduced-motion`) along with an animated sun/moon toggle icon.
- **GNU GPLv3 Licensing & Automated Windows Releases**: Added the official GNU GPLv3 `LICENSE` file and a GitHub Actions workflow to build and publish `Rafiq.exe` automatically.

### Changed
- **Unified Branding as "Rafiq"**: Standardized the application title, UI header branding, larger main window title and icon, and Windows installer artifact name (`Rafiq.exe`).
- **Refined Fullscreen Prayer Lock Screen**:
  - Centered the location, Gregorian date, and Hijri date header at the top of the screen.
  - Centered the **Azan in Progress** header and added the Arabic prompt (`إستمع وردد وراء المؤذن`) beside the English guidance.
  - Updated the pre-prayer countdown prompt to `باقي حتى أذان [إسم الصلاة] - قم بتجديد وضوئك وإستحضر نية الخشوع لله عز وجل`.
  - Removed the redundant **Enter Fullscreen** button.
- **System Tray Persistence**: Kept the main window minimized in the system tray after unlocking via `الحمد لله على نعمة الصلاة` until explicitly opened from the tray icon.
- **Expanded Fajr Voice Discovery**: Surfaced all 7 verified Fajr Azan recordings under the Fajr filter and dedicated Fajr voice selector.

### Fixed
- **Post-Azan Audio Anomaly**: Resolved an issue where leaving the fullscreen prayer lock screen open after Azan completion could trigger unexpected playback until unlocked.
- **Azan Phrase Alignment**: Eliminated early phrase jumps caused by breaths or pauses and fixed overlapping cues on rapid transitions.
