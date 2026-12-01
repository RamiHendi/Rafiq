<img width="1376" height="768" alt="bba17448-dc04-4347-92e4-37969b741461" src="https://github.com/user-attachments/assets/cecac2e2-3239-4641-831c-155472b8aade" />

# Rafiq

Rafiq is an open-source Windows prayer companion featuring accurate local prayer times, `Hijri Calendar`, `Morning & Night Azkar`, 48 phrase-synced `Azan Audio` recordings, top-center fullscreen pre-prayer reminders, and a distraction-free `Lock Screen`.

Pre-configured for:
- **Location**: Cairo, Egypt
- **Calculation Method**: Egyptian (Shafi Asr)
- **Pre-Prayer Lock Lead Time**: 10 minutes before each prayer
- **Unlock Confirmation**: `الحمد لله على نعمة الصلاة`

## Quick Start on Windows

1. Install **Node.js 20+** from https://nodejs.org (if not already installed).
2. Extract this folder anywhere on your PC.
3. **To run Rafiq immediately**: Double-click **`run-rafiq.bat`** (or run `npm install && npm start`).
4. **To build the standalone Windows installer (`release/Rafiq-Setup-<version>.exe`)**: Double-click **`build-windows.bat`** (or run `npm run build:web && npm run build:win`).

## Resource, Size, Security & Privacy Optimizations
- **0% GPU Usage**: Disables GPU process & VRAM allocation so games and 3D renders keep 100% GPU performance.
- **Minimal CPU & RAM**: Adaptive tray sleep timers (10s idle heartbeat), dual-rate hover cursor polling that pauses during PC sleep/lock, smart pre-lock activity sensor gating, and on-demand window cleanup.
- **Compact Installer**: Zero runtime `node_modules` copied into `app.asar`, LZMA maximum NSIS compression, `en-US`/`ar` locale trimming, and optimized icon/backdrop assets.
- **Hardened Security & Local Privacy**: OS-sandboxed renderers, strict CSP & localhost Host verification, minimal OS permissions, zero telemetry, and local-only prayer/Hijri/activity calculations.

## License

Rafiq's source code and project files are licensed under the **GNU General Public License v3.0 (GPL-3.0)** — see the `LICENSE` file for full terms. Streamed `Azan Audio` recordings remain the property of their respective reciters and external audio source.

---

<div dir="rtl" align="right">

# Rafiq

**Rafiq** هو تطبيق مجاني ومفتوح المصدر لنظام Windows لمتابعة أوقات الصلاة بدقة محليًا، ويضم `Hijri Calendar`، و`Morning & Night Azkar`، و48 تسجيلاً متزامناً للنصوص في `Azan Audio`، وتنبيهات ما قبل الصلاة الممتدة من الأداة العلوية، و`Lock Screen` خالية من المشتتات أثناء وقت الصلاة والأذان.

الإعدادات الافتراضية المسبقة:
- **Location**: Cairo, Egypt
- **Calculation Method**: `Egyptian` (`Shafi` Asr)
- **Pre-Prayer Lock Lead Time**: 10 دقيقة قبل كل صلاة
- **Unlock Confirmation**: `الحمد لله على نعمة الصلاة`

## التشغيل السريع على Windows (Quick Start on Windows)

1. ثبّت **Node.js 20+** من https://nodejs.org (إذا لم يكن مثبتاً لديك بالفعل).
2. فك ضغط هذا المجلد في أي مكان على جهازك.
3. **لتشغيل Rafiq مباشرة**: اضغط مرتين على **`run-rafiq.bat`** (أو نفّذ `npm install && npm start`).
4. **لبناء ملف التثبيت المستقل لنظام Windows (`release/Rafiq-Setup-<version>.exe`)**: اضغط مرتين على **`build-windows.bat`** (أو نفّذ `npm run build:web && npm run build:win`).

## تحسينات الموارد والحجم والأمان والخصوصية (Resource, Size, Security & Privacy Optimizations)

- **استهلاك 0% لكارت الشاشة (0% GPU Usage)**: يعطّل عمليات الـ GPU وحجز الـ VRAM حتى تحتفظ الألعاب وبرامج الرندر بـ 100% من أداء كارت الشاشة.
- **أقل استهلاك للمعالج والذاكرة (Minimal CPU & RAM)**: مؤقتات خمول تكيفية في شريط المهام (نبضة كل 10 ثوانٍ)، وفحص ذكي لمؤشر الماوس يتوقف تلقائياً أثناء سكون أو قفل الجهاز، وتشغيل حساس النشاط قبل القفل فقط، وإغلاق النوافذ الثانوية فور الانتهاء منها.
- **مثبّت مضغوط الحجم (Compact Installer)**: عدم نسخ `node_modules` وقت التشغيل داخل `app.asar`، وضغط NSIS بأعلى مستوى LZMA، والاقتصار على لغتي `en-US` و`ar`، وضغط الأيقونات والخلفيات.
- **أمان مُحكم وخصوصية محلية (Hardened Security & Local Privacy)**: عزل تام للنوافذ (OS-sandboxed renderers)، وسياسة CSP صارمة مع التحقق من `localhost`، وأقل صلاحيات للنظام، وعدم وجود أي تتبع أو Telemetry، مع إجراء حسابات الصلاة والـ Hijri والنشاط محلياً بالكامل.

## الترخيص (License)

الكود المصدري وملفات مشروع **Rafiq** مرخصة بموجب **GNU General Public License v3.0 (GPL-3.0)** — راجع ملف `LICENSE` للاطلاع على الشروط الكاملة. تبقى تسجيلات `Azan Audio` المبثوثة ملكاً لأصحابها من المؤذنين ومصدر الصوت الخارجي.

</div>
