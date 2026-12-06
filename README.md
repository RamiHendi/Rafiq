# Rafiq

Rafiq is an open-source **native Rust (Tauri v2 + Windows WebView2)** Windows prayer companion featuring accurate local prayer times, `Hijri Calendar`, `Morning & Night Azkar`, 48 phrase-synced `Azan Audio` recordings, top-center fullscreen pre-prayer reminders, and a distraction-free `Lock Screen` — with **zero Electron** and **zero PowerShell scripts**.

Pre-configured for:
- **Location**: Cairo, Egypt
- **Calculation Method**: Egyptian (Shafi Asr)
- **Pre-Prayer Lock Lead Time**: 10 minutes before each prayer
- **Unlock Confirmation**: `الحمد لله على نعمة الصلاة`

## Quick Start on Windows

1. Install **Rust (stable)** from https://rustup.rs and **Node.js 20+** from https://nodejs.org (plus Microsoft C++ Build Tools if building locally).
2. Extract this folder anywhere on your PC.
3. **To run Rafiq immediately**: Double-click **`run-rafiq.bat`** (or run `npm install && npm start`).
4. **To build both Windows outputs**: Double-click **`build-windows.bat`** (or run `npm run build:win`) to produce:
   - **NSIS Setup Installer**: `release/Rafiq-Setup-<version>.exe`
   - **Standalone Portable EXE**: `release/Rafiq-Portable-<version>.exe` (auto-stores settings in `RafiqData/` next to the EXE)

## Native Rust Architecture, Performance, Security & Privacy
- **100% Electron-Free & Ultra-Compact**: Built with Rust + Tauri v2 + Windows WebView2 with LTO & symbol stripping (~6–12 MB binary instead of ~120+ MB Chromium bundles).
- **Direct Native Windows APIs (Zero PowerShell)**: Uses Microsoft's official `windows` Rust crate in-process for WASAPI Volume Mixer app isolation (muting all external apps except Rafiq and its WebView2 child tree), WinRT GSMTC media pause, Win32 foreground/PDH 3D GPU activity sensing, WinRT Windows Location Services, and HKCU startup registration.
- **Crash-Safe Audio Restore & Minimal Idle Footprint**: Persists pre-lock mixer states before muting so external audio always restores cleanly even after power loss, with adaptive cursor-hover polling and native system tray sleep.
- **Hardened Security & Local Privacy**: Strict WebView2 CSP, verified HTTPS-only external links, native TLS via `rustls`, zero telemetry, and 100% local prayer/Hijri/activity calculations.

## License

Rafiq's source code and project files are licensed under the **GNU General Public License v3.0 (GPL-3.0)** — see the `LICENSE` file for full terms. Streamed `Azan Audio` recordings remain the property of their respective reciters and external audio source.

---

<div dir="rtl" align="right">

# Rafiq

**Rafiq** هو تطبيق مجاني ومفتوح المصدر لنظام Windows مبني بالكامل بلغة **Rust الأصلية (Tauri v2 + Windows WebView2)** لمتابعة أوقات الصلاة بدقة محلياً، ويضم `Hijri Calendar`، و`Morning & Night Azkar`، و48 تسجيلاً متزامناً للنصوص في `Azan Audio`، وتنبيهات ما قبل الصلاة الممتدة من الأداة العلوية، و`Lock Screen` خالية من المشتتات أثناء وقت الصلاة والأذان — **بدون Electron تماماً وبدون أي سكريبتات PowerShell**.

الإعدادات الافتراضية المسبقة:
- **Location**: Cairo, Egypt
- **Calculation Method**: `Egyptian` (`Shafi` Asr)
- **Pre-Prayer Lock Lead Time**: 10 دقيقة قبل كل صلاة
- **Unlock Confirmation**: `الحمد لله على نعمة الصلاة`

## التشغيل السريع على Windows (Quick Start on Windows)

1. ثبّت **Rust (stable)** من https://rustup.rs و**Node.js 20+** من https://nodejs.org (مع أدوات Microsoft C++ Build Tools عند البناء محلياً).
2. فك ضغط هذا المجلد في أي مكان على جهازك.
3. **لتشغيل Rafiq مباشرة**: اضغط مرتين على **`run-rafiq.bat`** (أو نفّذ `npm install && npm start`).
4. **لبناء نسختَي Windows تلقائياً**: اضغط مرتين على **`build-windows.bat`** (أو نفّذ `npm run build:win`) لإنتاج:
   - **مثبّت NSIS Setup**: `release/Rafiq-Setup-<version>.exe`
   - **النسخة المحمولة Portable EXE**: `release/Rafiq-Portable-<version>.exe` (تحفظ الإعدادات تلقائياً داخل مجلد `RafiqData/` بجانب الملف التنفيذي)

## معمارية Rust الأصلية والأداء والأمان والخصوصية (Native Rust Architecture, Performance, Security & Privacy)

- **خالي تماماً من Electron وصغير الحجم للغاية (100% Electron-Free & Ultra-Compact)**: مبني بلغة Rust وTauri v2 مع محرك Windows WebView2 المدمج وتفعيل LTO وتقليص الرموز (~6 إلى 12 ميجابايت بدلاً من أكثر من 120 ميجابايت).
- **واجهات برمجة Windows الأصلية مباشرة بدون PowerShell (Direct Native Windows APIs)**: يستخدم حزمة Microsoft `windows` الرسمية بلغة Rust مباشرة داخل العملية لعزل صوت تطبيقات Windows Volume Mixer عبر WASAPI (كتم جميع التطبيقات الخارجية باستثناء Rafiq وعمليات WebView2 التابعة له)، وإيقاف الوسائط عبر WinRT GSMTC، واستشعار الألعاب وكارت الشاشة 3D عبر Win32/PDH، وخدمات الموقع عبر WinRT، والتشغيل التلقائي عبر Registry.
- **استعادة آمنة للصوت وأقل استهلاك للموارد (Crash-Safe Audio Restore & Minimal Idle Footprint)**: يحفظ حالة كتم كل تطبيق قبل القفل لاستعادة الصوت تلقائياً حتى بعد انقطاع الكهرباء المفاجئ، مع فحص تكيفي لمؤشر الماوس وخمول منخفض جداً في شريط المهام.
- **أمان مُحكم وخصوصية محلية (Hardened Security & Local Privacy)**: سياسة CSP صارمة لـ WebView2، وروابط HTTPS موثّقة فقط، وتشفير TLS أصلي عبر `rustls`، وعدم وجود أي تتبع أو Telemetry، مع إجراء جميع حسابات الصلاة والـ Hijri والنشاط محلياً بالكامل.

## الترخيص (License)

الكود المصدري وملفات مشروع **Rafiq** مرخصة بموجب **GNU General Public License v3.0 (GPL-3.0)** — راجع ملف `LICENSE` للاطلاع على الشروط الكاملة. تبقى تسجيلات `Azan Audio` المبثوثة ملكاً لأصحابها من المؤذنين ومصدر الصوت الخارجي.

</div>
