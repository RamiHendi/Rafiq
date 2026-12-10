# Changelog

All notable changes to **Rafiq** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [4.3.0] - 2026-12-10

### Added
- **Sunrise-Aware Fajr vs. Subh Check-In Reminder**: Before Sunrise, the 15-minute post-prayer check-in popup asks normally about **Fajr** (`هل أديت صلاة الفجر؟`). Once Sunrise has passed — including live updates if an unanswered popup stays open across Sunrise — it switches automatically to **Subh** (`هل أديت صلاة الصبح؟`) and displays a highlighted alert noting that Fajr time has already passed after Sunrise, localized across all 7 UI languages (`Default`, English, Arabic, French, Spanish, Russian, and Persian) in both the native desktop popup and in-app modal.

### Changed
- **Pre-Warmed Desktop Check-In Window, Layout Sizing & Native Hitbox Sync**: Pre-warmed the native check-in WebView2 window at startup for instant tray-triggered rendering, increased popup dimensions (`476 × 296`) to fit the post-Sunrise alert cleanly without clipping action buttons, increased pre-lock gaming/activity sensor polling frequency to every 10 seconds, and added live button hitbox synchronization (`rafiq_set_checkin_hitboxes`) with Rust-driven hover and press visual states (`.is-hover` / `.is-active`) for the native click-catcher layer.

### Fixed
- **Reliable Windows 11 Fullscreen Game Detection**: Upgraded the native Rust activity sensor (`activity_sensor.rs`) with `SHQueryUserNotificationState` (`QUNS_RUNNING_D3D_FULL_SCREEN`) to detect exclusive Direct3D/Vulkan fullscreen games even when protected by kernel anti-cheat or running elevated, added full executable library path matching (Steam, Epic, Riot, Ubisoft, EA, Xbox, GOG, Battle.net, Rockstar, HoYoverse), game-engine window class matching (Unreal, Unity, SDL, GLFW, Source 2, Frostbite, RE Engine), dual `DWMWA_EXTENDED_FRAME_BOUNDS` + `GetWindowRect` fullscreen geometry checks, borderless non-browser fullscreen classification independent of temporary low GPU load on game menus, and background fullscreen game enumeration when inspecting `Lock Screen` settings.
- **High-Resolution DSR / VSR (2K & 4K on 1080p) `Lock Screen` Clipping**: Added live physical monitor bounds synchronization (`sync_lock_window_bounds_on_ui`) with post-engage display-mode settle resyncs (`150ms / 400ms / 850ms / 1500ms`), a `500ms` lock-screen geometry watchdog, and responsive dynamic-viewport (`h-dvh w-dvw`) lock layout so switching between 2K/4K DSR game resolutions and native 1080p desktop mode immediately resizes both the Win32 lock window and WebView2 viewport to exact monitor dimensions, keeping the `الحمد لله على نعمة الصلاة` button always centered and clickable on screen.
- **Non-Activating 15-Minute Post-Prayer Check-In Popup Display**: Configured the desktop check-in popup with `WS_EX_NOACTIVATE | WS_EX_TOOLWINDOW | WS_EX_TOPMOST`, non-activating reveal (`ShowWindow(SW_SHOWNOACTIVATE)` / `SWP_NOACTIVATE`) while preserving `WebView2 IsVisible`, native `SetWindowSubclass` handling returning `MA_NOACTIVATE` on `WM_MOUSEACTIVATE`, and non-focusing button controls in `checkin.html` so showing the popup never steals foreground focus from running applications.
- **Strict Prayer Status & 15-Minute Reminder Invariants**: Automatically marks every earlier unlogged obligatory prayer as `Missed` as soon as the next prayer's time arrives (preventing multiple prayers from ever showing `Not Logged` simultaneously), automatically arms the 15-minute reminder cycle whenever the current prayer is `Not Logged` (even across restarts or when pre-prayer lock was skipped), and fixed Rust borrow-lifetime compilation issues in `windows_mgr.rs`.
- **Fullscreen `Lock Screen` Always Appears Above Exclusive & Borderless Fullscreen Games**: Fixed the Windows 11 foreground-lock and DXGI/Direct3D exclusive-fullscreen z-order issue where `Lock Screen` could render behind a running fullscreen game until manually minimized. `engage_lock` and the `500ms` lock watchdog now execute a full Win32 topmost re-assertion bounce (`HWND_NOTOPMOST` -> `HWND_TOPMOST`), attach foreground and shell thread queues (`AttachThreadInput`), force focus handoff via `SwitchToThisWindow` + `SetForegroundWindow` + `SetActiveWindow` (with an automatic `SendInput` `VK_MENU` foreground-lock bypass if Windows blocks background focus handoff), cleanly minimize any stubborn fullscreen game window that still refuses to yield exclusive display control (`ShowWindowAsync(SW_SHOWMINNOACTIVE)`), and continuously reclaim foreground focus if a game attempts to re-grab the screen while locked.
- **Eliminated Fullscreen Game Minimization on Check-In Button Clicks (`RafiqCheckInHitLayer`)**: Solved the Chromium/WebView2 focus-stealing issue where clicking inside the check-in popup caused `msedgewebview2.exe` (`Chrome_RenderWidgetHostHWND`) to call Win32 `SetFocus()` and minimize fullscreen games to the taskbar. Made the `checkin` WebView2 window click-through (`WS_EX_TRANSPARENT`) on Windows and overlaid a dedicated pure-Win32 `WS_EX_NOACTIVATE | WS_EX_TOOLWINDOW | WS_EX_TOPMOST | WS_EX_LAYERED` hit-catcher (`RafiqCheckInHitLayer`) directly over its buttons that returns `MA_NOACTIVATE`, manages cursor/hover states (`WM_SETCURSOR` / `WM_MOUSEMOVE` / `WM_MOUSELEAVE`), and dispatches `نعم صليت والحمد لله` and `لا` clicks directly in Rust without ever calling `SetFocus()` or minimizing running games.

## [4.2.0] - 2026-12-08

### Changed
- **Ground-Up Rust & Windows 11 Native Backend Architecture Rebuild**: Rebuilt the Tauri v2 Rust backend from the ground up with `parking_lot::Mutex` (zero mutex poisoning or `.unwrap()` panics), typed `thiserror` error propagation (`diagnostics.rs`), atomic persistence writes (`.tmp` + rename), a panic recovery hook that restores Windows sleep state and WASAPI audio on unexpected crashes, shared `OnceLock<reqwest::Client>` HTTP pooling, and portable `WEBVIEW2_USER_DATA_FOLDER` isolation (`RafiqData/WebView2`) so portable mode keeps all WebView2 state self-contained.
- **Modernized Rust & Windows Crate Toolchain**: Upgraded core native Rust dependencies to their latest modern releases (`windows 0.101`, `reqwest 0.13`, `parking_lot 0.13`, `tauri 2`, `thiserror 2`) with updated Win32/WinRT bindings (`PDH_HQUERY` / `PDH_HCOUNTER` handle safety and `windows-strings` `HSTRING` UTF-16 conversions).
- **Windows 11 DWM, Per-Monitor DPI, Foreground Activation & Sleep Prevention**: Added native Windows 11 DWM styling (`DWMWA_USE_IMMERSIVE_DARK_MODE` synced with app theme, square borderless overlays via `DWMWA_WINDOW_CORNER_PREFERENCE`, `DWMWA_BORDER_COLOR`, and `DWMWA_TRANSITIONS_FORCEDISABLED`), `GetDpiForMonitor` (`MDT_EFFECTIVE_DPI`) scaling, Windows 11 cloaked-window filtering (`DWMWA_CLOAKED`) and `DWMWA_EXTENDED_FRAME_BOUNDS` in the activity sensor, reliable foreground lock activation (`AllowSetForegroundWindow` + `IsHungAppWindow` + `AttachThreadInput`), and `SetThreadExecutionState` display/system sleep prevention during active lock screens.
- **Transparent Error Surfacing & Rotating Diagnostics Log**: Eliminated silent `let _ = ...` error swallowing across Rust and `.catch(() => undefined)` blocks across the Tauri desktop bridge and overlays. Every genuine Rust/Win32/WASAPI/WinRT/IPC failure is now logged to a rotating diagnostics log (`rafiq-diagnostics.log`), emitted to the app via `rafiq:backend-error`, and surfaced directly in a dismissible error banner instead of failing silently.

### Fixed
- **WebView2 `IsVisible` Desync & Post-Lock App Freeze / "Not Responding" Deadlock**: Eliminated raw `ShowWindow` / `SWP_SHOWWINDOW` calls on Tauri WebView2 windows (which bypassed `ICoreWebView2Controller::put_IsVisible(TRUE)` and left re-shown gadget/check-in windows blank or deadlocked), reused hidden gadget, check-in, and secondary-monitor lock windows instead of destroying/recreating them on every lock cycle, moved all Tauri commands to `async` off the WebView2 IPC callback thread, replaced cross-thread monitor queries with Win32 `EnumDisplayMonitors`, and guarded lock/unlock audio races with an atomic epoch counter.
- **PDH 3D GPU Alignment Undefined Behavior & Latency**: Fixed misaligned buffer casting in `activity_sensor.rs` by switching to an aligned `Vec<u64>` buffer with explicit bounds validation and caching the persistent PDH query so subsequent polls execute without a 120ms blocking sleep.
- **WinRT MTA Initialization, Location Timeout & Expired Chrome Audio Sessions**: Added proper `RoInitialize(RO_INIT_MULTITHREADED)` RAII guards to WinRT GSMTC media pause and Windows Location Services, wrapped WinRT geolocation in a 10-second `tokio::time::timeout` so it can never hang indefinitely, and updated WASAPI mute/restore to skip `AudioSessionStateExpired` sessions so Chrome's recreated audio stream restores reliably after Azan.
- **15-Minute Post-Prayer Check-In Popup & Full Unlock Lifecycle Hardening**: Fixed synchronization races that could hide or drop the centered desktop popup (`هل أديت صلاة [إسم الصلاة]؟`) when opened by the native Rust deadline scheduler, rendered the check-in card immediately without `requestAnimationFrame` delay, verified IPC answer delivery before closing the popup, eliminated clock-skew misses between Rust and JS timers, and verified the complete flow: clicking `الحمد لله على نعمة الصلاة` unlocks and hides to tray without marking as `Prayed`, auto-unlocks silently 15 minutes after Azan ends, shows the check-in popup 15 minutes after unlock with `نعم صليت والحمد لله` / `لا` repeating every 15 minutes until confirmed or until the next `Pre-Prayer Lock Lead Time` is under 15 minutes, holds open while AFK until answered or auto-closed at the next lock (marking as `Missed`), and keeps `Missed` prayers clickable to `Prayed` while keeping future `Upcoming` prayers disabled.

## [4.1.0] - 2026-12-07

### Fixed
- **Eliminated Post-Lock App Freeze / "Not Responding" Deadlock with Top-Center Gadget**: Fixed the Tauri v2 WebView2 main-thread deadlock triggered when exiting fullscreen `Lock Screen` (`rafiq_release_lock` synchronously rebuilding the destroyed gadget window on the Win32 UI thread). The gadget and check-in windows are now cleanly hidden and reused instead of destroyed/recreated on every lock cycle, all window/system Tauri commands execute asynchronously off the WebView2 IPC callback thread, all Win32 HWND operations dispatch safely onto the main thread, monitor bounds use non-blocking Win32 GDI queries, and WASAPI audio restoration runs on a dedicated MTA worker thread.
- **Top-Center Hover-Edge Gadget Persistence & Always-On-Top Z-Order**: Applied native Win32 extended styles (`WS_EX_TOOLWINDOW | WS_EX_NOACTIVATE | WS_EX_TOPMOST`), exact physical DPI positioning, close-request protection, and a self-healing topmost watchdog so the gadget never disappears on `Win+D` or display changes and always renders above every other running application when opened or alerting.
- **15-Minute Post-Prayer Check-In Reminder Reliability**: Added a native Rust OS deadline scheduler immune to WebView2 tray background throttling, eliminated the overlay initialization race condition that could leave the check-in card invisible (`opacity: 0`), and fixed a premature suppression bug that cancelled already-due reminders whenever the next prayer lock was under 15 minutes away.
- **Smart WASAPI Audio Mute & Complete Post-Prayer Restore (Chrome, Browsers & Games)**: Upgraded native Windows Core Audio isolation to track every muted app across four identifiers (instance ID, persistent session ID, Volume Mixer grouping GUID, and canonical executable name with anti-cheat fallback), preserve per-app volume sliders via the audio engine mute flag without zeroing sliders, respect apps already muted by the user, prevent post-unlock mute race conditions atomically, and automatically restore apps like Google Chrome that recreate their audio stream after pausing.
- **Eliminated Recurring `Enable Audio` Prompt**: Configured unified process-wide WebView2 autoplay and non-throttling flags at startup so the Windows desktop app launches with audio ready automatically without showing the `Enable Audio` banner, while remembering acknowledgment across browser preview sessions.
- **Manual Launch vs. Windows Startup Behavior**: Fixed startup handling so manually launching Rafiq always opens the dashboard window, while automatic launches via Windows Startup (`--autostart`) respect the `Start Minimized to Tray` setting.

### Changed
- **Frontend & Rust Runtime Performance Optimizations**: Memoized next-day prayer calculations and key UI components (`TopBar`, `DailyDhikrCard`, `PrayerCheckInModal`), cached `Intl.DateTimeFormat` instances, throttled collapsed gadget IPC updates, reduced Azan playback render ticker frequency, optimized lock-screen WASAPI guard polling, and stripped all source comments for a cleaner, leaner codebase.

## [4.0.0] - 2026-12-05

### Added
- **Original English/Arabic Bilingual `Default` Mode**: Restored the classic mixed English UI with authentic Arabic Islamic texts (prayer names, Hijri dates, Azkar & Duas, synced Azan phrases, Arabic unlock confirmation, and Arabic post-prayer check-in) as the **Default** option placed first before **English** in `Language Control`, while preserving all six dedicated pure languages (**English**, **Arabic**, **French**, **Spanish**, **Russian**, and **Persian**).

### Changed
- **100% Native Rust Desktop Architecture (Tauri v2 + Windows WebView2)**: Replaced Electron completely with a compiled native Rust backend powered by Tauri v2 and Windows WebView2 — zero Electron, zero bundled Chromium, and zero Node.js runtime in the installed desktop app.
- **Direct Native Windows APIs (Zero PowerShell)**: Rewrote all Windows OS integrations directly in Rust using Microsoft's official `windows` crate — including in-process WASAPI Volume Mixer isolation (muting all external apps except Rafiq and its WebView2 child process tree with crash-safe restore), WinRT GSMTC media pause, Win32 foreground & PDH 3D GPU activity sensing, WinRT Windows Location Services, native HKCU Registry startup, and `rustls` GitHub release checks.
- **Dual Windows Release Outputs (NSIS Setup Installer + Standalone Portable EXE)**: Updated the Windows builder and GitHub Actions workflow (`windows-latest`) to automatically produce and publish both `Rafiq-Setup-<version>.exe` (with custom NSIS pre-install/uninstall tray shutdown hooks) and `Rafiq-Portable-<version>.exe` (auto-detecting portable mode and storing data locally in `RafiqData/`).

### Fixed
- **Fixed Fullscreen `Lock Screen` Layout for Long Duas (All Languages)**: Pinned the top date bar, prayer title band, unlock confirmation button (`الحمد لله على نعمة الصلاة`), and footer into fixed vertical regions so long Prophetic supplications (such as *Sahih al-Bukhari 1166*, *Sunan Abi Dawud 1425*, *Jami at-Tirmidhi 3502*, and *Jami at-Tirmidhi 3551*) spread horizontally across the screen width with responsive typography and never shift or push the unlock button off-screen in any language.
- **Arabic RTL Numeric Alignment**: Fixed right-alignment of clock times and counters under **«الثلث الأخير من الليل»**, **«صلوات اليوم المؤداة»**, dashboard countdowns, and Ramadan time metrics in Arabic and Persian RTL layouts.

## [3.0.0] - 2026-12-01 (Stable)

### Added
- **6-Language Separation & `Language Control` Menu**: Added `Language Control` as the fourth entry under `Settings` (directly after `Location & Method`), supporting **English**, **Arabic**, **French**, **Spanish**, **Russian**, and **Persian** with strictly separated single-language interfaces (zero mixed Arabic/English text across all views, `Today's Schedule`, `Hijri Calendar`, Azkar & Duas, `Azan Audio`, `Lock Screen`, `Top-center hover-edge gadget`, post-prayer check-in popup, secondary monitor lock overlay, and Windows system tray).
- **Full Right-to-Left (RTL) UI Mirroring**: Automatically mirrors the entire interface, sidebar, navigation, tables, controls, and desktop overlays right-to-left when **Arabic** or **Persian** is active, with dedicated Arabic, Persian, and Cyrillic typography.
- **Restart-to-Apply Language Switching**: Selecting a new language in `Language Control` prompts for confirmation that the app needs to close and restart, then persists the selection and relaunches Rafiq cleanly with the chosen language and orientation applied across all desktop windows and tray menus.

### Changed
- **3.0.0 Stable Release Milestone**: Promoted Rafiq to **v3.0.0 Stable**, displaying `Current Version: 3.0.0 Stable` in the left sidebar and updating the automated GitHub Release workflow to publish bilingual (English & Arabic) release notes under `Rafiq v3.0.0 Stable`.
- **Cleaner `Azan Audio` Interface**: Removed the extra technical subtitle beneath `Authentic Muezzin Voices (48 High-Fidelity Reciters)` and the extra helper text beneath `Dedicated Dawn Azan for Fajr` for a cleaner, more focused layout.

## [2.2.1] - 2026-12-01

### Fixed
- **Windows Volume Mixer Muting During `Lock Screen` (Games & All Other Running Apps)**: Fixed the root cause where the Windows Core Audio helper exceeded Windows' 32,767-character command-line limit when launched via `-EncodedCommand`, causing fullscreen game audio to keep playing during `Lock Screen`. Rewrote the audio controller to run from a cached PowerShell script file (`rafiq-audio-mixer-v4.ps1`) and pre-compiled helper DLL (`RafiqAudioV4.dll`), muting every running app in the Windows Volume Mixer (games, browsers, Discord, media players, and System Sounds) across all active output devices while strictly excluding `Rafiq` (including NT device-path matching for Chromium's Audio Service process), preserving each app's volume slider and user-muted state, adding crash-recovery restore persistence, and unmuting all Rafiq-muted apps cleanly upon unlock.

## [2.2.0] - 2026-12-01

### Added
- **Automatic GitHub Release Update Checker & Top Bar Status Button**: Automatically checks GitHub Releases 4 seconds after launch (including `Run at Windows Startup`), every 6 hours in the background/tray, and on window reopen after 6+ hours. Shows a non-clickable green `Up to date` button in the top bar (left of the theme toggle) when current, and switches to a red glowing `New Version Available [version]` button with a smooth looping pulse animation that opens the GitHub release page in your default browser when a newer release is available.
- **Sidebar Version Indicator**: Displays `Current Version: [version]` cleanly in small text in the left sidebar directly above the `Next Prayer` section.
- **Post-Prayer Check-In Popup & Smart Reminder Cycle**: 15 minutes after unlocking `Lock Screen`, a centered Windows desktop popup asks `هل أديت صلاة [إسم الصلاة]؟` with `نعم صليت والحمد لله` and `لا` buttons. Choosing `نعم صليت والحمد لله` marks the prayer as `Prayed` and stops further reminders; choosing `لا` repeats the reminder every 15 minutes until confirmed or until the next prayer's `Pre-Prayer Lock Lead Time` is closer than 15 minutes. Unanswered popups remain on screen while AFK until answered or automatically closed when the next `Pre-Prayer Lock Lead Time` engages, marking the unconfirmed prayer as `Missed`.
- **Silent 15-Minute Auto-Unlock After Azan**: If `الحمد لله على نعمة الصلاة` is not clicked after the Azan completes, Rafiq automatically exits `Lock Screen` and hides to the system tray 15 minutes after the Azan ends (without showing a countdown timer), then begins the 15-minute post-prayer check-in wait.
- **Single-Instance Windows Upgrade Installer**: Added custom NSIS upgrade handling (`build/installer.nsh`) and versioned installer naming (`Rafiq-Setup-<version>.exe`) so running a newer installer detects an existing Rafiq installation, closes any running tray instance, replaces the old version while preserving all user settings and prayer history, and completes installation in one uninterrupted session.
- **Bilingual Documentation (`README.md` & `CHANGELOG.md`)**: Published both English and RTL Arabic sections in `README.md` and `CHANGELOG.md` while keeping all in-app names and labels in their original in-app form.

### Changed
- **Top-Center Gadget Gaming & Activity Reminder Extension**: Fullscreen gaming, video, and render pre-lock reminders (30m / 20m / 10m) now drop down directly from the `Top-center hover-edge gadget`, keeping its original prayer countdown bar on top with the reminder details extended cleanly underneath.
- **Unlock Confirmation & Timetable Status Rules**: Clicking `الحمد لله على نعمة الصلاة` exits `Lock Screen` and hides the main window to the system tray without prematurely marking the prayer as `Prayed`. In `Today's Schedule`, `Missed` prayers can be clicked to change their status to `Prayed`, while future `Upcoming` prayers are disabled and cannot be changed until their prayer time arrives.
- **Unified Main Tab Width**: Aligned all main tabs (`Today's Schedule`, `Hijri Calendar`, `Morning & Night Azkar`, `Lock Screen`, `Azan Audio`, and `Location & Method`) to share the exact same content width as `Today's Schedule`.
- **Fullscreen `Lock Screen` Typography & Viewport Fit**: Removed scrollbars during fullscreen lock mode and used available vertical space to enlarge the prayer name and live Azan text while preserving balanced layout across desktop displays.
- **Azhari Linguistic, Hadith & Quranic Audit**: Verified and refined all Arabic Du'as, Azkar, Prayer Sunnah references, Quranic verses, English translations, and all 48 `Azan Audio` track texts and muezzin names for strict orthographic and textual accuracy.
- **`Azan Audio` Live Phrase Display**: Redesigned the synced Azan phrase panel in `Azan Audio` with a full-width centered RTL Arabic layout, clear diacritic spacing, English translation beneath, and explicit metadata for Post-Azan Du'a tracks.
- **Streamlined Generated `README.md`**: Simplified the packaged `README.md` to focus on `Rafiq`, `Quick Start on Windows`, `Resource, Size, Security & Privacy Optimizations`, and `License`, listing `Location: Cairo, Egypt` without default coordinate clutter.

### Fixed
- **Fullscreen Game Audio Muting During Azan & Lock**: Upgraded Windows Core Audio (WASAPI) session muting with a pre-compiled cached audio helper DLL, dual mute and zero-volume enforcement across all active and default audio endpoints, and a continuous lock-screen guard so fullscreen game music stays completely silent during Azan and restores cleanly on unlock.
- **`Upcoming Holidays & Official Vacations` in Installed App**: Fixed country matching in `Hijri Calendar` so locations detected via Windows Location Service, reverse geocoding aliases, manual coordinates, or migrated settings always resolve to their canonical country (with timezone and coordinate fallback) instead of labeling every holiday as `Islamic Observance`.
- **GitHub Actions Windows Installer Artifact Upload**: Fixed the release workflow artifact path to match the versioned installer output (`release/Rafiq-Setup-*.exe`) so automated Windows builds upload and publish cleanly.
- **Overnight Date Rollover & Prayer Log Persistence**: Fixed midnight date rollover handling so prayer logs reset cleanly each day and persist reliably while running in the system tray overnight.

## [2.1.0] - 2026-11-29

### Added
- **48 Phrase-Synced `Azan Audio` Recordings**: Individually audited all 48 Muezzin recordings with precise vocal-onset phrase cues matching each reciter's spoken Arabic and English text, including Fajr variants (*As-salatu khayrun minan-nawm*), Post-Azan Du'a recitations, single-opening-Takbir recitations, and split closing Takbirs.
- **Automatic Leading & Trailing Silence Trimming**: Added per-track silence trim boundaries with smooth fade-out so every Azan starts right at voice onset and ends cleanly without dead air.
- **Fullscreen Gaming & Activity Reminders**: Added multi-stage pre-prayer reminders at **30 minutes**, **20 minutes**, and **10 minutes** before prayer during fullscreen gaming or active sessions.
- **Smooth Light & Dark Theme Transitions**: Added a scoped 320ms CSS color transition across surfaces, borders, text, icons, and shadows (respecting `prefers-reduced-motion`) along with an animated sun/moon toggle icon.
- **GNU GPLv3 Licensing & Automated Windows Releases**: Added the official GNU GPLv3 `LICENSE` file and a GitHub Actions workflow to build and publish the Windows installer automatically.

### Changed
- **Unified Branding as "Rafiq"**: Standardized the application title, UI header branding, larger main window title and icon, and Windows installer branding.
- **Refined Fullscreen `Lock Screen`**:
  - Centered the location, Gregorian date, and Hijri date header at the top of the screen.
  - Centered the `Azan in Progress` header and added the Arabic prompt (`استمع وردد وراء المؤذن`) beside the English guidance.
  - Updated the pre-prayer countdown prompt to `باقٍ حتى أذان [إسم الصلاة] — قم بتجديد وضوئك واستحضر نية الخشوع لله عز وجل`.
  - Removed the redundant `Enter Fullscreen` button.
- **System Tray Persistence**: Kept the main window minimized in the system tray after unlocking via `الحمد لله على نعمة الصلاة` until explicitly opened from the tray icon.
- **Expanded Fajr Voice Discovery**: Surfaced all 7 verified Fajr Azan recordings under the Fajr filter and dedicated Fajr voice selector in `Azan Audio`.

### Fixed
- **Post-Azan Audio Anomaly**: Resolved an issue where leaving fullscreen `Lock Screen` open after Azan completion could trigger unexpected playback until unlocked.
- **Azan Phrase Alignment**: Eliminated early phrase jumps caused by breaths or pauses and fixed overlapping cues on rapid transitions.

---

<div dir="rtl" align="right">

# سجل التغييرات (Changelog)

يُوثَّق في هذا الملف جميع التغييرات المهمة في تطبيق **Rafiq**.

يتبع هذا الملف تنسيق [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) ونظام الترقيم الدلالي [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [4.3.0] - 2026-12-10

### إضافات جديدة (Added)
- **تمييز تذكير صلاة الفجر عن صلاة الصبح بعد الشروق**: قبل موعد الشروق تسأل رسالة التذكير كل 15 دقيقة بشكل طبيعي «هل أديت صلاة الفجر؟»، أما فور دخول وقت الشروق أو بعده — بما في ذلك التحديث اللحظي إذا كانت النافذة مفتوحة بالفعل وقت الشروق — فتتحول تلقائياً إلى «هل أديت صلاة الصبح؟» مع عرض تنبيه بارز يوضح أن وقت الفجر قد مرّ وطلعت الشمس، وذلك بجميع اللغات السبع المدعومة (`Default`، الإنجليزية، العربية، الفرنسية، الإسبانية، الروسية، والفارسية) في كلٍّ من نافذة سطح المكتب الأصلية ونافذة التطبيق.

### تحسينات وتعديلات (Changed)
- **تهيئة مسبقة لنافذة التذكير وتوسيع أبعادها ومزامنة مناطق النقر الأصلية**: تهيئة نافذة WebView2 الخاصة برسالة التذكير مسبقاً عند الإقلاع لضمان ظهورها فوراً وموثوقيتها أثناء العمل في شريط المهام، وتوسيع أبعاد البطاقة (`476 × 296`) لاستيعاب تنبيه مرور وقت الفجر براحة دون قصّ الأزرار، وتسريع فحص مستشعر الألعاب قبل القفل إلى كل 10 ثوانٍ، وإضافة مزامنة لحظية لإحداثيات أزرار التذكير (`rafiq_set_checkin_hitboxes`) مع حالات التمرير والضغط المرئية (`.is-hover` / `.is-active`) المُدارة مباشرة من نواة Rust.

### إصلاحات (Fixed)
- **إصلاح شامل لاكتشاف الألعاب بملء الشاشة على Windows 11**: ترقية مستشعر النشاط الأصلي في Rust (`activity_sensor.rs`) بإضافة واجهة النظام `SHQueryUserNotificationState` (`QUNS_RUNNING_D3D_FULL_SCREEN`) لاكتشاف ألعاب Direct3D/Vulkan بملء الشاشة حتى مع أنظمة مكافحة الغش أو التشغيل كمسؤول، مع فحص مسار مجلدات الألعاب (Steam وEpic وRiot وUbisoft وEA وXbox وGOG وBattle.net وRockstar وHoYoverse)، وفحص فئات نوافذ محركات الألعاب (Unreal وUnity وSDL وGLFW وSource 2 وFrostbite وRE Engine)، ومطابقة أبعاد ملء الشاشة المزدوجة (`DWMWA_EXTENDED_FRAME_BOUNDS` + `GetWindowRect`)، وتصنيف نوافذ الألعاب بدون حدود حتى عند انخفاض استخدام كارت الشاشة مؤقتاً في القوائم، وفحص الألعاب العاملة في الخلفية عند معاينة صفحة `Lock Screen`.
- **إصلاح خروج شاشة القفل (`Lock Screen`) خارج الشاشة مع دقة DSR / VSR العالية (2K / 4K على شاشة 1080p)**: إضافة مزامنة فورية للأبعاد الفيزيائية الحية للشاشة (`sync_lock_window_bounds_on_ui`) مع إعادة ضبط تلقائية بعد تفعيل القفل (`150ms` و`400ms` و`850ms` و`1500ms`)، ومراقب أبعاد كل `500ms`، وتخطيط متجاوب لارتفاع الشاشة الفعلي (`h-dvh w-dvw`)، بحيث يتكيف حجم نافذة القفل ومحتوى WebView2 فوراً عند تغيّر دقة العرض بين 2K/4K و1080p ويبقى زر `الحمد لله على نعمة الصلاة` ظاهراً في مكانه وقابلاً للضغط دائماً داخل الشاشة.
- **عرض نافذة التذكير بعد 15 دقيقة دون سحب التركيز**: ضبط نافذة التذكير على سطح المكتب بخصائص `WS_EX_NOACTIVATE | WS_EX_TOOLWINDOW | WS_EX_TOPMOST` وإظهارها بدون تنشيط (`ShowWindow(SW_SHOWNOACTIVATE)` و`SWP_NOACTIVATE`) مع الحفاظ على `WebView2 IsVisible`، واستخدام `SetWindowSubclass` لإعادة `MA_NOACTIVATE` عند `WM_MOUSEACTIVATE` ومنع تركيز الأزرار في `checkin.html` بحيث لا يسحب ظهور النافذة التركيز من التطبيقات العاملة.
- **تطبيق قواعد حالة الصلاة وموثوقية التذكير كل 15 دقيقة**: تحويل أي صلاة فرض سابقة لم تُسجَّل إلى `Missed` تلقائياً فور دخول وقت الصلاة التالية بحيث لا تظهر صلاتان في حالة `Not Logged` معاً، وتفعيل دورة التذكير كل 15 دقيقة تلقائياً لأي صلاة حالية حالتها `Not Logged` حتى بعد إعادة تشغيل التطبيق أو تجاوز القفل، مع إصلاح عمر المرجعيات في `windows_mgr.rs` لضمان بناء نظيف في Rust.
- **ظهور شاشة القفل (`Lock Screen`) دائماً فوق جميع الألعاب والبرامج بملء الشاشة مهما كانت أولويتها**: إصلاح جذري لمشكلة بقاء شاشة القفل خلف الألعاب العاملة بوضع ملء الشاشة الحصري (Direct3D / Vulkan Exclusive Fullscreen) أو بدون حدود على Windows 11. أصبحت نواة Rust عند تفعيل القفل وفي مراقب القفل كل `500ms` تُعيد فرض طبقة القمة (`HWND_NOTOPMOST` ثم `HWND_TOPMOST`)، وتسحب التركيز بقوة عبر `SwitchToThisWindow` و`SetForegroundWindow` و`SetActiveWindow` مع ربط خيط الواجهة والصدفة (`AttachThreadInput`) وتجاوز قفل التركيز في Windows تلقائياً عبر `SendInput(VK_MENU)` عند الحاجة، وتُصغّر تلقائياً أي نافذة لعبة بملء الشاشة ترفض التخلي عن الشاشة (`ShowWindowAsync(SW_SHOWMINNOACTIVE)`) مع استعادة فورية للشاشة إذا حاولت اللعبة استرجاع التركيز أثناء القفل.
- **القضاء نهائياً على تصغير الألعاب عند الضغط على أزرار نافذة التذكير (`RafiqCheckInHitLayer`)**: معالجة السبب الجذري في Chromium / WebView2 حيث كان النقر داخل نافذة التذكير يدفع `msedgewebview2.exe` (`Chrome_RenderWidgetHostHWND`) لاستدعاء `SetFocus()` وتصغير اللعبة في شريط المهام. تم تحويل نافذة WebView2 الخاصة بالتذكير إلى طبقة عرض غير مستقبِلة للنقرات (`WS_EX_TRANSPARENT`) ووضع طبقة نقر Win32 أصلية مستقلة في Rust (`RafiqCheckInHitLayer`) بخصائص `WS_EX_NOACTIVATE | WS_EX_TOOLWINDOW | WS_EX_TOPMOST | WS_EX_LAYERED` تعيد `MA_NOACTIVATE` وتُدير مؤشر الفأرة والتمرير (`WM_SETCURSOR` / `WM_MOUSEMOVE` / `WM_MOUSELEAVE`) وتُرسل إجابات `نعم صليت والحمد لله` و`لا` مباشرة في Rust دون استدعاء `SetFocus()` أو تصغير الألعاب في شريط المهام مطلقاً.

## [4.2.0] - 2026-12-08

### تحسينات وتعديلات (Changed)
- **إعادة بناء جذرية لنواة Rust وتكاملات Windows 11 الحديثة**: إعادة هيكلة خلفية Rust / Tauri v2 من الأساس باستخدام `parking_lot::Mutex` (دون أي تسمّم أقفال أو `.unwrap()` قابلة للانهيار)، ومعالجة أخطاء مُهيكلة عبر `thiserror` (`diagnostics.rs`)، وحفظ ذرّي للملفات (`.tmp` + إعادة تسمية)، وخطّاف تعافٍ عند الأعطال (`panic hook`) يعيد حالة السكون وصوت WASAPI تلقائياً، وتجميع اتصال HTTP مشترك عبر `OnceLock<reqwest::Client>`، وعزل بيانات WebView2 في الوضع المحمول داخل `RafiqData/WebView2`.
- **ترقية حزم Rust وWindows إلى أحدث الإصدارات**: ترقية المكتبات الأساسية (`windows 0.101` و`reqwest 0.13` و`parking_lot 0.13` و`tauri 2` و`thiserror 2`) مع تحديث استدعاءات Win32/WinRT (`PDH_HQUERY` / `PDH_HCOUNTER` وتحويل نصوص `HSTRING` في `windows-strings`).
- **تحسينات Windows 11 الأصلية (DWM، دقة DPI لكل شاشة، تنشيط النافذة الأمامية، ومنع السكون أثناء القفل)**: تطبيق تنسيق DWM الأصلي في Windows 11 (`DWMWA_USE_IMMERSIVE_DARK_MODE` المتزامن مع سمة التطبيق، وإزالة الزوايا والحدود والانتقالات من النوافذ العلوية)، وحساب مقياس الشاشة عبر `GetDpiForMonitor` (`MDT_EFFECTIVE_DPI`)، وتجاهل النوافذ المخفية في Windows 11 (`DWMWA_CLOAKED`) واستخدام `DWMWA_EXTENDED_FRAME_BOUNDS` في مستشعر النشاط، وتفعيل التنشيط الموثوق لشاشة القفل، ومنع سكون الشاشة والجهاز عبر `SetThreadExecutionState` أثناء القفل فقط.
- **إظهار الأخطاء الحقيقية دون كتمها مع سجل تشخيص دوري**: إزالة جميع حالات كتم الأخطاء (`let _ = ...` في Rust و`.catch(() => undefined)` في الجسر البرمجي والنوافذ العلوية)، وتسجيل كل خطأ فعلي في ملف تشخيص دوري (`rafiq-diagnostics.log`) مع إرساله فوراً للتطبيق وإظهاره في شريط تنبيه قابل للإغلاق عند حدوث أي خلل حقيقي فقط.

### إصلاحات (Fixed)
- **إصلاح تعارض `WebView2 IsVisible` وتجمّد التطبيق (`Not Responding`) بعد الخروج من `Lock Screen`**: إزالة استدعاءات `ShowWindow` / `SWP_SHOWWINDOW` المباشرة على نوافذ WebView2 (التي كانت تترك النوافذ فارغة أو معلّقة عند إعادة إظهارها)، وإعادة استخدام نوافذ الأداة العلوية والتحقق والقفل الثانوي بدلاً من هدمها وإعادة بنائها، وتحويل جميع الأوامر إلى `async` خارج خيط IPC، واستبدال استعلام الشاشات بـ `EnumDisplayMonitors`، ومنع تعارض كتم واستعادة الصوت عبر عدّاد ذرّي (`audio_lock_epoch`).
- **إصلاح السلوك غير المعرّف (UB) في محاذاة ذاكرة PDH لكارت الشاشة وزمن الاستجابة**: استبدال المخزن غير المحاذي بـ `Vec<u64>` محاذي مع تحقق صريح من الحدود والاحتفاظ باستعلام PDH مستمر لتفادي الانتظار 120ms في كل فحص.
- **تهيئة WinRT MTA ومهلة تحديد الموقع وجلسات Chrome المنتهية**: إضافة حارس `RoInitialize(RO_INIT_MULTITHREADED)` لإيقاف الوسائط وخدمات الموقع، وتحديد مهلة 10 ثوانٍ لتحديد الموقع عبر `tokio::time::timeout` لمنع أي تعليق دائم، وتخطي جلسات `AudioSessionStateExpired` في WASAPI حتى يعود صوت Chrome بكفاءة بعد الأذان.
- **تأكيد وإصلاح دورة تذكير التحقق بعد الصلاة كل 15 دقيقة بالكامل**: إصلاح تعارض المزامنة الذي كان يُخفي نافذة التحقق المنبثقة (`هل أديت صلاة [إسم الصلاة]؟`) عند فتحها من نواة Rust، وعرض البطاقة فوراً بدون تأخير `requestAnimationFrame`، والتحقق من وصول إجابة المستخدم عبر IPC قبل إغلاق النافذة، وإزالة أي فرق توقيت بين مؤقتات Rust والواجهة، مع التحقق الكامل من السلوك المطلوب: زر `الحمد لله على نعمة الصلاة` يُغلق شاشة القفل ويُخفي النافذة لشريط المهام دون تعليم الصلاة كمُؤدّاة، والفتح التلقائي الصامت بعد 15 دقيقة من انتهاء الأذان، وظهور رسالة التحقق في منتصف الشاشة بعد 15 دقيقة وتكرارها كل 15 دقيقة عند اختيار `لا` وتوقفها إذا كان موعد قفل الصلاة التالية أقرب من 15 دقيقة، وبقاؤها مفتوحة عند الابتعاد عن الجهاز (AFK) حتى الإجابة أو بدء قفل الصلاة التالية لتُغلق تلقائياً وتُسجّل الصلاة كـ `Missed`، مع السماح بتغيير `Missed` إلى `Prayed` ومنع تعديل الصلوات القادمة `Upcoming`.

## [4.1.0] - 2026-12-07

### إصلاحات (Fixed)
- **إصلاح تجمّد التطبيق وتوقفه عن الاستجابة (`Not Responding`) بعد الخروج من `Lock Screen`**: معالجة التعارض الجذري في Tauri v2 / WebView2 الذي كان يحدث عند إغلاق شاشة القفل ومحاولة إعادة إنشاء نافذة الأداة العلوية تزامنياً على الخيط الرئيسي لنظام Windows. أصبحت الأداة العلوية ونافذة التحقق تُخفى وتُعاد إظهارها مباشرة دون هدم وإعادة بناء في كل دورة قفل، مع تحويل جميع أوامر النوافذ إلى التنفيذ غير المتزامن (`async`)، وتوجيه جميع عمليات Win32 على الخيط الرئيسي بأمان، وتشغيل استعادة الصوت عبر WASAPI في خيط خلفي مستقل.
- **ثبات أداة الحافة العلوية `Top-center hover-edge gadget` وبقاؤها فوق جميع التطبيقات**: تطبيق خصائص نوافذ Win32 الأصلية (`WS_EX_TOOLWINDOW | WS_EX_NOACTIVATE | WS_EX_TOPMOST`) مع التموضع الفيزيائي الدقيق حسب مقياس DPI وحماية الإغلاق ومراقب تلقائي يعيد بناء الأداة ويرفعها فوراً فوق جميع التطبيقات العاملة عند فتحها أو عرض التنبيهات، دون أن تختفي تلقائياً عند الضغط على `Win+D` أو تغيّر الشاشة.
- **إصلاح تذكير التحقق بعد الصلاة كل 15 دقيقة**: إضافة مُجدوِل زمني أصلي داخل نواة Rust لا يتأثر بتقليص WebView2 في شريط المهام، وحل تعارض تهيئة نافذة التحقق الذي كان يمنع ظهور البطاقة، وإصلاح شرط الإلغاء المبكر الذي كان يلغي التذكير المستحق إذا بقي أقل من 15 دقيقة على قفل الصلاة التالية.
- **تحديد ذكي للتطبيقات المكتومة واستعادة كاملة للصوت بعد الأذان (مثل Google Chrome والألعاب)**: ترقية نظام عزل الصوت عبر WASAPI ليتعرف بدقة على كل تطبيق كتمه Rafiq عبر 4 معرّفات (معرّف الجلسة اللحظي، ومعرّف الجلسة الدائم، ومجموعة خلاط الصوت GUID، واسم الملف التنفيذي)، مع استخدام علم الكتم دون تصفير مؤشرات الصوت، واحترام التطبيقات المكتومة مسبقاً من المستخدم، ومنع أي تعارض يعيد الكتم بعد الفتح، ومتابعة التطبيقات التي تعيد إنشاء جلسة صوت جديدة بعد الإيقاف المؤقت مثل Google Chrome لاستعادة صوتها تلقائياً فور تشغيلها.
- **إزالة ظهور رسالة `Enable Audio` عند كل فتح للتطبيق**: تفعيل سياسة التشغيل الصوتي التلقائي ومنع تقليص المؤقتات على مستوى عملية WebView2 بالكامل عند الإقلاع حتى يعمل صوت الأذان مباشرة دون إظهار رسالة التفعيل في تطبيق Windows، مع حفظ التفعيل في معاينة المتصفح.
- **إصلاح سلوك التشغيل اليدوي مقابل التشغيل التلقائي مع Windows**: يفتح تشغيل Rafiq يدوياً لوحة التحكم مباشرة دائماً، بينما يلتزم التشغيل التلقائي عند بدء Windows (`--autostart`) بإعداد البدء المصغّر في شريط المهام.

### تحسينات وتعديلات (Changed)
- **تحسينات شاملة للأداء في الواجهة ونواة Rust**: تخزين مؤقت لحسابات صلوات اليوم التالي ومنسّقات الوقت والتاريخ `Intl.DateTimeFormat`، وتطبيق `React.memo` على المكونات الرئيسية، وتقليل رسائل IPC للأداة العلوية أثناء طيّها، وتقليل إعادة التصوير أثناء تشغيل الأذان، وتحسين استهلاك مراقب الصوت أثناء القفل، وتنظيف كامل الشيفرة البرمجية من التعليقات.

## [4.0.0] - 2026-12-05

### إضافات جديدة (Added)
- **استعادة الواجهة الأصلية ثنائية اللغة (إنجليزي / عربي) كخيار `Default`**: إضافة خيار `Default` (`الافتراضي`) كأول خيار قبل اللغة الإنجليزية في قائمة `Language Control` وجعله الوضع الافتراضي للتطبيق، مع الإبقاء على اللغات الست المفصولة تماماً (**الإنجليزية**، **العربية**، **الفرنسية**، **الإسبانية**، **الروسية**، و**الفارسية**).

### تحسينات وتعديلات (Changed)
- **معمارية سطح مكتب أصلية بالكامل بلغة Rust (Tauri v2 + Windows WebView2)**: استبدال Electron بالكامل بخلفية Rust أصلية مُجمّعة تعمل بـ Tauri v2 وWindows WebView2 — بدون Electron وبدون متصفح Chromium مُضمّن وبدون بيئة Node.js داخل التطبيق المثبّت.
- **واجهات برمجة Windows الأصلية مباشرة بدون PowerShell**: إعادة كتابة جميع تكاملات نظام Windows مباشرة بلغة Rust باستخدام حزمة Microsoft `windows` الرسمية — بما في ذلك عزل صوت Windows Volume Mixer عبر WASAPI داخل العملية (كتم جميع التطبيقات الخارجية باستثناء Rafiq وعمليات WebView2 التابعة له مع الاستعادة الآمنة بعد الانقطاع المفاجئ)، وإيقاف الوسائط عبر WinRT GSMTC، واستشعار الألعاب وكارت الشاشة 3D عبر Win32 وPDH، وخدمات الموقع عبر WinRT، والتشغيل التلقائي عبر Registry، وفحص تحديثات GitHub عبر `rustls`.
- **نسختان تلقائيتان لإصدارات Windows (مثبّت NSIS + نسخة محمولة Portable EXE)**: تحديث حزمة البناء وسير عمل GitHub Actions (`windows-latest`) لإنتاج ونشر كلٍّ من `Rafiq-Setup-<version>.exe` (مع إغلاق تلقائي للنسخة العاملة في شريط المهام قبل الترقية) و`Rafiq-Portable-<version>.exe` (تكتشف الوضع المحمول تلقائياً وتحفظ البيانات محلياً في `RafiqData/`).

### إصلاحات (Fixed)
- **تثبيت عناصر `Lock Screen` وتمدد الأدعية الطويلة أفقياً في جميع اللغات**: تثبيت الشريط العلوي واسم الصلاة وزر تأكيد الفتح (`الحمد لله على نعمة الصلاة`) والتذييل في مواقع ثابتة لا تتحرك، مع توسيع بطاقة الدعاء أفقياً لاستغلال المساحة الفارغة يميناً ويساراً وتكييف حجم الخط تلقائياً عند عرض الأدعية النبوية الطويلة (مثل *صحيح البخاري 1166* و*سنن أبي داود 1425* و*جامع الترمذي 3502* و*3551*) لمنع إزاحة أي عنصر أو خروج زر الفتح من الشاشة في جميع اللغات.
- **محاذاة الأرقام والأوقات لليمين في الواجهة العربية**: ضبط محاذاة وقت **«الثلث الأخير من الليل»** وعداد **«صلوات اليوم المؤداة»** والعدّادات الزمنية لليمين بشكل متناسق في واجهات RTL.

## [3.0.0] - 2026-12-01 (Stable)

### إضافات جديدة (Added)
- **فصل اللغات بالكامل وإضافة قائمة `Language Control`**: إضافة `Language Control` كعنصر رابع داخل قسم `Settings` (مباشرة بعد `Location & Method`) لدعم 6 لغات كاملة ومفصولة تماماً: **الإنجليزية**، **العربية**، **الفرنسية**، **الإسبانية**، **الروسية**، و**الفارسية** دون أي خلط بين اللغات في جميع صفحات التطبيق (`Today's Schedule`، `Hijri Calendar`، الأذكار والأدعية، `Azan Audio`، `Lock Screen`، `Top-center hover-edge gadget`، نافذة التحقق بعد الصلاة، شاشة القفل الثانوية، وقائمة شريط المهام في Windows).
- **عكس كامل للواجهة من اليمين إلى اليسار (RTL)**: عكس اتجاه الواجهة بالكامل والشريط الجانبي والقوائم والجداول وعناصر التحكم والنوافذ المنبثقة تلقائياً لليمين عند اختيار **العربية** أو **الفارسية**، مع خطوط مخصصة للغة العربية والفارسية والسيريلية.
- **إعادة التشغيل التلقائي لتطبيق اللغة الجديدة**: عند اختيار لغة جديدة في `Language Control` تظهر رسالة تأكيد توضح حاجة التطبيق للإغلاق وإعادة التشغيل لتطبيق التغيير، وعند تأكيد المستخدم يُغلق التطبيق ويُعاد تشغيله تلقائياً باللغة والاتجاه المختارين.

### تحسينات وتعديلات (Changed)
- **إصدار 3.0.0 المستقر (Stable)**: ترقية Rafiq إلى الإصدار **v3.0.0 Stable** مع عرض `Current Version: 3.0.0 Stable` في الشريط الجانبي الأيسر، وتحديث سير عمل GitHub Release لنشر ملاحظات الإصدار باللغتين الإنجليزية والعربية تلقائياً بعنوان `Rafiq v3.0.0 Stable`.
- **واجهة أنظف لصفحة `Azan Audio`**: إزالة النص الفرعي التقني أسفل `Authentic Muezzin Voices (48 High-Fidelity Reciters)` وإزالة النص التوضيحي الإضافي أسفل `Dedicated Dawn Azan for Fajr` لمظهر أكثر بساطة ووضوحاً.

## [2.2.1] - 2026-12-01

### إصلاحات (Fixed)
- **كتم صوت الألعاب وجميع التطبيقات عبر Windows Volume Mixer أثناء `Lock Screen`**: إصلاح السبب الجذري لاستمرار صوت الألعاب أثناء `Lock Screen`، حيث كان سكريبت Windows Core Audio يتجاوز الحد الأقصى لطول سطر الأوامر في Windows (32,767 حرفاً) عند تشغيله عبر `-EncodedCommand`. تمت إعادة بناء وحدة التحكم الصوتي لتعمل من ملف PowerShell مخزّن محلياً (`rafiq-audio-mixer-v4.ps1`) مع مكتبة مساعدة مُجمّعة مسبقاً (`RafiqAudioV4.dll`)، بحيث تقوم بكتم جميع التطبيقات العاملة في Windows Volume Mixer (الألعاب، المتصفحات، Discord، مشغلات الوسائط، وأصوات النظام) عبر جميع مخارج الصوت النشطة مع استثناء `Rafiq` فقط (بما في ذلك مطابقة مسار NT لعملية الصوت الداخلية)، مع الحفاظ على مستوى صوت كل تطبيق وحالة التطبيقات المكتومة مسبقاً من المستخدم، وإضافة استعادة تلقائية في حال الإغلاق المفاجئ، ثم إلغاء كتم جميع التطبيقات التي كتمها Rafiq فور الخروج من القفل.

## [2.2.0] - 2026-12-01

### إضافات جديدة (Added)
- **الفحص التلقائي لتحديثات GitHub وزر حالة التحديث في الشريط العلوي**: يفحص التطبيق GitHub Releases تلقائياً بعد 4 ثوانٍ من التشغيل (بما في ذلك عند تفعيل `Run at Windows Startup`)، وكل 6 ساعات تلقائياً في الخلفية أو شريط المهام، وكذلك عند إعادة فتح النافذة بعد مرور 6 ساعات فأكثر. يعرض زراً أخضر غير قابل للضغط بعنوان `Up to date` بجانب زر تبديل السمة عندما يكون التطبيق محدّثاً، ويتحوّل إلى زر أحمر متوهّج بتأثير نبض متكرر وسلس بعنوان `New Version Available [version]` يفتح صفحة الإصدار على GitHub مباشرة في المتصفح عند توفر إصدار جديد.
- **عرض الإصدار الحالي في الشريط الجانبي**: إضافة نص صغير `Current Version: [version]` في الشريط الجانبي الأيسر أعلى قسم `Next Prayer` وخارجه مباشرة.
- **نافذة التحقق بعد الصلاة ونظام التذكير الذكي**: بعد مرور 15 دقيقة من فتح `Lock Screen`، تظهر رسالة منبثقة في منتصف شاشة Windows تسأل `هل أديت صلاة [إسم الصلاة]؟` مع زرَّين: `نعم صليت والحمد لله` و`لا`. عند اختيار `نعم صليت والحمد لله` يتم تسجيل الصلاة كـ `Prayed` وتتوقف التذكيرات، وعند اختيار `لا` يتكرر التذكير كل 15 دقيقة حتى التأكيد أو حتى يصبح `Pre-Prayer Lock Lead Time` للصلاة التالية أقرب من 15 دقيقة. وفي حال كان المستخدم بعيداً عن الجهاز (AFK) تبقى الرسالة ظاهرة على الشاشة حتى يجيب المستخدم أو تغلق تلقائياً لحظة بدء قفل الصلاة التالية مع تسجيل الصلاة غير المؤكدة كـ `Missed`.
- **فتح تلقائي صامت بعد 15 دقيقة من انتهاء الأذان**: إذا لم يضغط المستخدم على `الحمد لله على نعمة الصلاة` بعد انتهاء الأذان، يقوم Rafiq تلقائياً بالخروج من `Lock Screen` وإخفاء النافذة إلى شريط المهام بعد 15 دقيقة من انتهاء الأذان (دون إظهار أي عدّاد وقت)، ثم يبدأ بعدها انتظار الـ 15 دقيقة الخاصة بنافذة التحقق من الصلاة.
- **مثبّت ترقية Windows في جلسة واحدة**: إضافة سكريبت الترقية المخصص NSIS (`build/installer.nsh`) وتسمية المثبّت برقم الإصدار (`Rafiq-Setup-<version>.exe`) بحيث يكتشف المثبّت أي إصدار سابق من Rafiq ويغلق النسخة العاملة في شريط المهام ويستبدل الملفات مع الحفاظ على الإعدادات وسجل الصلوات في عملية تثبيت واحدة متصلة.
- **توثيق ثنائي اللغة (`README.md` و`CHANGELOG.md`)**: اعتماد اللغة الإنجليزية متبوعة بالنسخة العربية المنسقة من اليمين إلى اليسار في كل من `README.md` و`CHANGELOG.md` مع الإبقاء على أسماء الوظائف والعناصر داخل التطبيق كما هي دون ترجمة.

### تحسينات وتعديلات (Changed)
- **تمديد تذكير الألعاب والنشاط داخل `Top-center hover-edge gadget`**: تظهر تذكيرات ما قبل القفل أثناء الألعاب أو الفيديو أو الرندر (قبل 30 و20 و10 دقائق) كامتداد سفلي مباشر داخل الأداة العلوية في منتصف الشاشة، فتنسدل تلقائياً لعرض محتواها الأصلي بالأعلى وتفاصيل التذكير أسفله مباشرة.
- **تعديل سلوك زر الفتح وقواعد عمود `Status` في جدول الصلوات**: الضغط على `الحمد لله على نعمة الصلاة` يخرج من `Lock Screen` ويخفي النافذة الرئيسية إلى شريط المهام فقط دون تسجيل الصلاة مسبقاً كـ `Prayed`. وفي جدول `Today's Schedule` يمكن للمستخدم الضغط على الصلوات المسجلة كـ `Missed` لتحويلها إلى `Prayed`، بينما تظل الصلوات المستقبلية `Upcoming` معطّلة وغير قابلة للضغط أو التعديل حتى يحين وقتها.
- **توحيد عرض المحتوى لجميع التبويبات الرئيسية**: توحيد عرض المحتوى في جميع التبويبات (`Today's Schedule` و`Hijri Calendar` و`Morning & Night Azkar` و`Lock Screen` و`Azan Audio` و`Location & Method`) ليكون بنفس عرض `Today's Schedule` تماماً.
- **تحسين خطوط وتنسيق `Lock Screen` بملء الشاشة**: إزالة شريط التمرير غير الضروري في وضع القفل بملء الشاشة، واستغلال المساحات الرأسية الفارغة لتكبير اسم الصلاة ونص الأذان المتزامن مع الحفاظ على تناسق التصميم.
- **مراجعة لغوية وشرعية شاملة للأدعية والأذكار ونصوص الأذان**: مراجعة وتدقيق جميع الأدعية والأذكار ومراجع السنن والآيات القرآنية والترجمات الإنجليزية وجميع نصوص الأذان الـ 48 وأسماء المؤذنين للتأكد من خلوها من أي تحريف أو أخطاء لغوية.
- **تطوير عرض نصوص الأذان في صفحة `Azan Audio`**: إعادة تصميم لوحة عرض العبارات المتزامنة في `Azan Audio` بعرض كامل ومتوسط وباتجاه RTL واضح مع تباعد مناسب للتشكيل والترجمة الإنجليزية أسفلها وبيانات واضحة لملفات الدعاء بعد الأذان.
- **تنظيم وتبسيط ملف `README.md` المُولَّد**: قصر أقسام `README.md` الأساسية على `Rafiq` و`Quick Start on Windows` و`Resource, Size, Security & Privacy Optimizations` و`License` مع عرض `Location: Cairo, Egypt` دون إحداثيات افتراضية زائدة.

### إصلاحات (Fixed)
- **كتم صوت الألعاب بملء الشاشة أثناء الأذان والقفل**: ترقية نظام كتم جلسات الصوت على Windows عبر Core Audio (WASAPI) باستخدام مكتبة مساعدة مخزنة مسبقاً وتطبيق الكتم وخفض الصوت للصفر معاً عبر جميع مخارج الصوت النشطة ومراقبة مستمرة طوال القفل، ثم استعادة الصوت بسلاسة فور الفتح.
- **إصلاح عرض `Upcoming Holidays & Official Vacations` في التطبيق المثبّت**: إصلاح مطابقة اسم الدولة في `Hijri Calendar` بحيث تُحلّ مواقع Windows Location Service والأسماء البديلة والإحداثيات اليدوية والإعدادات المحفوظة دائماً إلى الدولة الصحيحة (مع الاعتماد الاحتياطي على المنطقة الزمنية والإحداثيات) بدلاً من ظهور جميع المناسبات كـ `Islamic Observance`.
- **إصلاح رفع ملف المثبّت في GitHub Actions**: تحديث مسار ملف الرفع في سير عمل الإصدارات ليطابق اسم المثبّت المُولَّد (`release/Rafiq-Setup-*.exe`) حتى يتم رفع الإصدار ونشره بنجاح.
- **إصلاح تدوير التاريخ ليلاً وحفظ سجل الصلوات**: إصلاح تحديث التاريخ عند منتصف الليل لضمان تصفير وحفظ سجل الصلوات اليومي بدقة أثناء بقاء التطبيق في شريط المهام طوال الليل.

## [2.1.0] - 2026-11-29

### إضافات جديدة (Added)
- **48 تسجيلاً متزامناً للنصوص في `Azan Audio`**: تدقيق جميع تسجيلات المؤذنين الـ 48 بعلامات زمنية دقيقة مطابقة لكل عبارة عربية وإنجليزية منطوقة، بما يشمل أذان الفجر (الصلاة خير من النوم)، ودعاء بعد الأذان، وتكبيرات البداية والنهاية.
- **قص تلقائي للصمت في بداية ونهاية كل أذان**: إضافة حدود قص دقيقة للصمت مع تدرّج ختام سلس ليبدأ كل أذان مباشرة عند بداية الصوت وينتهي بنعومة.
- **تذكيرات الألعاب والنشاط بملء الشاشة**: إضافة تذكيرات متعددة المراحل قبل القفل بـ **30 دقيقة** و**20 دقيقة** و**10 دقائق** أثناء الألعاب أو الجلسات النشطة بملء الشاشة.
- **انتقالات سلسة بين السمة الفاتحة والداكنة**: إضافة انتقال لوني سلس بمدة 320ms عبر الواجهات والحدود والنصوص والأيقونات (مع احترام إعداد `prefers-reduced-motion`) وأيقونة شمس/قمر متحركة.
- **ترخيص GNU GPLv3 وإصدارات Windows التلقائية**: إضافة ملف الترخيص الرسمي `LICENSE` بموجب GNU GPLv3 وسير عمل GitHub Actions لبناء ونشر مثبّت Windows تلقائياً.

### تحسينات وتعديلات (Changed)
- **توحيد العلامة التجارية باسم "Rafiq"**: توحيد اسم التطبيق وعنوان النافذة والأيقونة وتسمية مثبّت Windows.
- **تحسينات شاشة `Lock Screen` بملء الشاشة**:
  - توسيط الموقع والتاريخ الميلادي والتاريخ الهجري في أعلى الشاشة.
  - توسيط عنوان `Azan in Progress` وإضافة النص العربي (`استمع وردد وراء المؤذن`) بجانب الإرشاد الإنجليزي.
  - تحديث نص العدّ التنازلي قبل الصلاة إلى `باقٍ حتى أذان [إسم الصلاة] — قم بتجديد وضوئك واستحضر نية الخشوع لله عز وجل`.
  - إزالة زر `Enter Fullscreen` غير الضروري.
- **البقاء في شريط المهام (System Tray)**: إبقاء النافذة الرئيسية مخفية في شريط المهام بعد الضغط على `الحمد لله على نعمة الصلاة` حتى يفتحها المستخدم صراحةً من أيقونة شريط المهام.
- **توسيع خيارات أذان الفجر**: إظهار جميع تسجيلات أذان الفجر السبعة الموثقة ضمن فلتر الفجر ومحدد صوت الفجر المخصص في `Azan Audio`.

### إصلاحات (Fixed)
- **إصلاح مشكلة تشغيل صوت غير متوقع بعد الأذان**: معالجة حالة بقاء `Lock Screen` مفتوحة بعد انتهاء الأذان ومنع أي تشغيل صوتي غير مقصود حتى يتم الفتح.
- **إصلاح تزامن عبارات الأذان**: منع القفز المبكر للعبارات بسبب فترات التنفس أو السكتات، وإصلاح تداخل العبارات عند الانتقالات السريعة.

</div>
