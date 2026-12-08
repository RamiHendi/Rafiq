<img width="1376" height="768" alt="bba17448-dc04-4347-92e4-37969b741461" src="https://github.com/user-attachments/assets/4413bfd5-7087-481f-b976-38c8e8f9c07c" />
<br></br>
<div align="center">
  <img alt="GitHub top language" src="https://img.shields.io/github/languages/top/RamiHendi/Rafiq?color=%23fd040c">
  <img alt="GitHub License" src="https://img.shields.io/github/license/RamiHendi/Rafiq?color=%232175fc">
  <img alt="GitHub commit activity" src="https://img.shields.io/github/commit-activity/w/RamiHendi/Rafiq?color=%2397fe01">
  <img alt="GitHub last commit" src="https://img.shields.io/github/last-commit/RamiHendi/Rafiq?color=%23fc913a">
</div>
<div align="center">
  <img alt="GitHub Release Date" src="https://img.shields.io/github/release-date/RamiHendi/Rafiq?color=%236d28d9">
  <img alt="GitHub code size in bytes" src="https://img.shields.io/github/languages/code-size/RamiHendi/Rafiq">
  <img alt="GitHub repo file or directory count" src="https://img.shields.io/github/directory-file-count/RamiHendi/Rafiq?color=%23ffbfd3">
</div>
<div align="center">
  <a href="https://github.com/RamiHendi/Rafiq/releases">
    <img alt="GitHub Release" src="https://img.shields.io/github/v/release/RamiHendi/Rafiq?display_name=release&style=for-the-badge&label=Download&color=%23ff0000">
  </a>
</div>

# Rafiq — Native Windows Prayer Companion

**Rafiq** is a free, open-source, ultra-lightweight Windows prayer companion engineered in **100% native Rust (Tauri v2 + Windows WebView2)** — with **zero Electron** and **zero PowerShell scripts**. It brings together accurate offline prayer times, a distraction-free multi-monitor `Lock Screen`, 48 phrase-synced `Azan Audio` recordings, `Morning & Night Azkar`, an interactive `Hijri Calendar`, smart gaming/render activity awareness, and 7 UI languages inside a tiny **~2.5 MB** native desktop app.

---

## Massive Size & Performance Leap (~250 MB → ~2.5 MB)

By completely replacing Electron/Chromium and external PowerShell scripts with a pure native **Rust** backend and Windows' built-in **WebView2**, From v4.0.0 Rafiq achieves a **~99% reduction in application size** while delivering instant startup and whisper-quiet background efficiency:

| Metric | Previous Electron Builds | **Rafiq v4.0.0 (Native Rust)** | Improvement |
| :--- | :--- | :--- | :--- |
| **App / Installer Size** | **~250 MB** (bundled Chromium + Node.js) | **~2.5 MB** (single native binary / NSIS setup) | **~100× smaller (~99% reduction)** |
| **Runtime Engine** | Bundled Chromium + Node.js | Native Rust + OS WebView2 | Zero duplicated browser runtime |
| **Windows System Integration** | External PowerShell scripts | Direct in-process Win32 / WinRT / WASAPI APIs | Zero script popups, instant execution |
| **Background Footprint** | High idle RAM & CPU overhead | Minimal tray-idle RAM & adaptive cursor polling | Featherlight all-day operation |
| **Distribution Formats** | Heavy installer / unpacked folder | **`Rafiq-Setup-4.0.0.exe`** & **`Rafiq-Portable-4.0.0.exe`** | Download & run in seconds |

---

## Core Features & Advantages

### 1. Accurate Offline Prayer Times & Spiritual Companion
- **100% Local Astronomical Engine**: Calculates Fajr, Sunrise, Dhuhr, Asr, Maghrib, Isha, and the **Last Third of the Night** completely offline with zero external API dependency.
- **Global Calculation Methods**: Supports 12+ recognized calculation authorities (Egyptian General Authority, Umm al-Qura, Muslim World League, ISNA, Karachi, Gulf, Qatar, Kuwait, Dubai, Moonsighting Committee, Turkey, Singapore) with **Shafi / Hanafi** Asr juristic methods and custom per-prayer minute offsets.
- **Automatic Location Detection**: Native Windows Location Services (WinRT) with optional IP fallback and manual city/coordinate selection.
- **Daily Prayer Tracker & Ramadan Companion**: Track today's completed prayers and access a dedicated Ramadan companion featuring live Suhoor/Iftar countdowns and daily spiritual tracking.

### 2. Distraction-Free Fullscreen Lock Screen (Multi-Monitor)
- **Full Sanctuary Lock**: Automatically engages a calm, focused fullscreen sanctuary across **all connected monitors** at prayer time (or a configurable lead time beforehand).
- **Live Phrase-Synced Azan & Post-Azan Prophetic Duas**: Displays synchronized Arabic and translated Azan phrases in real time, followed by authentic Prophetic supplications after the Azan in a fixed-layout screen where even long Duas expand horizontally without shifting any button or control.
- **Mindful Unlock Confirmation**: Requires intentional confirmation (`الحمد لله على نعمة الصلاة`) before returning to your workspace.

### 3. Native WASAPI Audio Isolation & Smart Media Pause
- **Zero-Interference Azan Playback**: Uses Windows' native **WinRT GSMTC** to pause external media players (Spotify, browsers, VLC, etc.) and **WASAPI Volume Mixer** APIs to mute all external applications — strictly excluding Rafiq and its WebView2 audio processes so the Azan plays with uninterrupted clarity.
- **Crash-Safe Automatic Audio Restore**: Saves every muted application's original volume and mute state before locking, restoring everything automatically upon unlock — and even recovering cleanly on next launch after an unexpected power loss.

### 4. Smart Gaming, Video & 3D Render Awareness
- **Native Win32 & 3D GPU Load Sensor**: Monitors foreground fullscreen apps and real-time 3D GPU load via Windows PDH performance counters (zero PowerShell).
- **Graceful Pre-Prayer Warnings**: Detects active fullscreen games, movies, or 3D/video renders and extends a non-intrusive pre-prayer alert from the top-center gadget so you can finish your match or save your work calmly.

### 5. Top-Center Hover-Edge Gadget & Post-Prayer Check-In
- **Hover-Edge Desktop Bar**: A sleek, invisible-until-needed bar anchored to the top center of your primary display that glides open on hover to show the live countdown to the next prayer.
- **Gentle Post-Prayer Check-In**: Prompts a clean centered check-in after prayer time so you can log your prayer and maintain a consistent daily habit.

### 6. 48 Phrase-Synced Azan Recordings & Custom Audio
- **Curated Global Library**: Choose from **48 authentic Azan recordings** from renowned reciters across Makkah, Madinah, Al-Aqsa, Egypt, and worldwide, with live synchronized text and dedicated Fajr Azan support.
- **Custom Audio Support**: Upload your own local MP3/WAV Azan recording with independent volume controls and smooth fade-in.

### 7. Morning & Night Azkar + Interactive Hijri Calendar
- **Authenticated Daily Adhkar**: Complete **Morning & Night Azkar** with interactive repetition counters, completion progress, and daily rotating Dhikr reminders.
- **Offline Hijri Calendar**: Full Hijri/Gregorian month view with moon phases, Hijri day offset calibration, **White Days (الأيام البيض)** markers, and upcoming Islamic occasions.

### 8. 7-Language UI Control & Native Desktop Experience
- **7 Built-In Languages**: **Default** (original English/Arabic bilingual UI), **English**, **العربية (Arabic RTL)**, **Français (French)**, **Español (Spanish)**, **Русский (Russian)**, and **فارسی (Persian RTL)** — synced across the main app, system tray menu, gadget, and secondary lock screens.
- **Installer & Portable Editions**: Choose between the **NSIS Setup Installer** (`Rafiq-Setup-4.0.0.exe`) or the **Standalone Portable EXE** (`Rafiq-Portable-4.0.0.exe`, which stores all settings in a local `RafiqData/` folder right next to the EXE).
- **Privacy & Security by Design**: Strict WebView2 Content Security Policy, verified HTTPS-only links, native TLS via `rustls`, zero telemetry, zero ads, and built-in GitHub Releases update checking.

---

## Download & Installation

Grab the latest release directly from the **[Releases](../../releases)** page:
- **Standard Installation**: Download and run **`Rafiq-Setup-4.0.0.exe`** (fast, lightweight per-user Windows installer with optional startup & system tray integration).
- **Portable (No Installation)**: Download and run **`Rafiq-Portable-4.0.0.exe`** from any folder or USB drive — settings are saved automatically in `RafiqData/` beside the executable.

---

## License

Rafiq's source code and project files are licensed under the **GNU General Public License v3.0 (GPL-3.0)** — see the `LICENSE` file for full terms. Streamed `Azan Audio` recordings remain the property of their respective reciters and external audio sources.

---

<div dir="rtl" align="right">

# رفيق (Rafiq) — رفيق الصلاة الأصلي لنظام Windows

**رفيق (Rafiq)** هو تطبيق مجاني ومفتوح المصدر وخفيف للغاية لنظام Windows مبني بالكامل بلغة **Rust الأصلية (Tauri v2 + Windows WebView2)** — **بدون Electron تماماً وبدون أي سكريبتات PowerShell**. يجمع التطبيق بين حساب أوقات الصلاة بدقة دون إنترنت، و**شاشة القفل الخالية من المشتتات** على جميع الشاشات، و**48 تسجيلاً للأذان** متزامنة مع النصوص، و**أذكار الصباح والمساء**، و**التقويم الهجري التفاعلي**، والاستشعار الذكي للألعاب والرندر، ودعم **7 لغات للواجهة** داخل تطبيق أصلي فائق الصغر بحجم **~2.5 ميجابايت فقط**.

---

## النقلة الضخمة في الحجم والأداء (من ~250 ميجابايت إلى ~2.5 ميجابايت)

بفضل الاستغناء الكامل عن Electron/Chromium وسكريبتات PowerShell الخارجية والانتقال إلى نواة **Rust الأصلية** ومحرك **WebView2** المدمج في Windows، حقق الإصدار **Rafiq v4.0.0** تقليصاً في الحجم بنسبة تقارب **99%** مع إقلاع فوري واستهلاك ضئيل للغاية للموارد:

| المعيار | إصدارات Electron السابقة | **Rafiq v4.0.0 (بلغة Rust الأصلية)** | مقدار التحسّن |
| :--- | :--- | :--- | :--- |
| **حجم التطبيق / المثبّت** | **~250 ميجابايت** (Chromium + Node.js مدمجان) | **~2.5 ميجابايت** (ملف تنفيذي أو مثبّت NSIS) | **أصغر بحوالي 100 مرة (تقليص ~99%)** |
| **محرك التشغيل** | متصفح Chromium و Node.js مرفقان مع التطبيق | Rust الأصلي + WebView2 المدمج في Windows | بدون أي محرك متصفح مكرر |
| **التكامل مع Windows** | سكريبتات PowerShell خارجية | واجهات Win32 / WinRT / WASAPI مباشرة داخل التطبيق | تنفيذ فوري بدون نوافذ أو سكريبتات |
| **استهلاك الخلفية** | استهلاك مرتفع للذاكرة والمعالج أثناء الخمول | استهلاك ضئيل جداً في شريط المهام مع فحص تكيفي | تشغيل خفيف طوال اليوم دون إبطاء الجهاز |
| **صيغ التوزيع** | مثبّت ضخم أو مجلد كبير | **`Rafiq-Setup-4.0.0.exe`** و **`Rafiq-Portable-4.0.0.exe`** | تحميل وتشغيل خلال ثوانٍ |

---

## أبرز المميزات والمزايا

### 1. أوقات صلاة محلية دقيقة ورفيق روحاني متكامل
- **محرك فلكي محلي 100% دون إنترنت**: يحسب بدقة أوقات الفجر، الشروق، الظهر، العصر، المغرب، العشاء، و**الثلث الأخير من الليل** محلياً بالكامل دون الحاجة لاتصال دائم بالإنترنت.
- **طرق حساب عالمية معتمدة**: يدعم أكثر من 12 هيئة حساب رسمية (الهيئة المصرية العامة للمساحة، أم القرى، رابطة العالم الإسلامي، ISNA، كراتشي، الخليج، قطر، الكويت، دبي، تركيا، سنغافورة وغيرها) مع مذهب العصر (**الشافعي / الحنفي**) وتعديل الدقائق لكل صلاة على حدة.
- **تحديد الموقع تلقائياً**: يستخدم خدمات الموقع الأصلية في Windows (WinRT) مع خيار التحديد الاحتياطي عبر الشبكة أو البحث اليدوي عن المدينة والإحداثيات.
- **متابعة صلوات اليوم ورفيق رمضان**: تتبّع **صلوات اليوم المؤداة** بسهولة، مع رفيق رمضاني مخصص يعرض العد التنازلي للسحور والإفطار والمتابعة اليومية.

### 2. شاشة قفل كاملة خالية من المشتتات (متعددة الشاشات)
- **قفل ملاذ الصلاة لجميع الشاشات**: يفعّل تلقائياً شاشة ملاذ هادئة تغطي **جميع الشاشات المتصلة** عند حلول وقت الصلاة (أو قبلها بمدة زمنية قابلة للتخصيص).
- **أذان متزامن مع النصوص وأدعية نبوية ثابتة التخطيط**: يعرض عبارات الأذان متزامنة لحظياً، تليها الأدعية النبوية الصحيحة بعد الأذان بتخطيط ثابت للعناصر بحيث تتمدد الأدعية الطويلة أفقياً دون إزاحة زر الفتح أو أي عنصر آخر خارج الشاشة.
- **تأكيد واعٍ لفتح الشاشة**: يتطلب تأكيد عبارة **`الحمد لله على نعمة الصلاة`** قبل العودة للعمل.

### 3. عزل صوتي أصلي عبر WASAPI وإيقاف ذكي للوسائط
- **أذان صافٍ بلا أي تداخل**: يوقف مشغلات الوسائط الخارجية تلقائياً عبر **WinRT GSMTC** (مثل Spotify والمتصفحات وVLC) ويكتم جميع التطبيقات الخارجية في خلاط صوت Windows عبر **WASAPI** مع استثناء تطبيق رفيق وعملياته بالكامل ليصدح الأذان بوضوح تام.
- **استعادة آمنة للصوت حتى بعد انقطاع الكهرباء**: يحفظ حالة الصوت والكتم الأصلية لكل تطبيق قبل القفل ويعيدها تلقائياً عند الفتح، بل ويعيدها بأمان في التشغيل التالي حتى لو انقطع التيار الكهربائي فجأة.

### 4. استشعار ذكي للألعاب ومشاهدة الفيديو وأعمال الرندر
- **مستشعر Win32 وكارت الشاشة 3D الأصلي**: يراقب التطبيقات العاملة بملء الشاشة ونسبة استهلاك معالج الرسوميات ثلاثي الأبعاد عبر عدادات الأداء الأصلية في Windows (PDH) بدون PowerShell.
- **تنبيهات مرنة قبل الصلاة**: يكتشف تلقائياً جلسات الألعاب والأفلام أو أعمال الرندر ثلاثي الأبعاد والمونتاج، فيعرض تنبيهاً أنيقاً قبل الصلاة من الشريط العلوي لتتمكن من حفظ عملك أو إنهاء جولتك بهدوء.

### 5. الشريط العلوي التفاعلي ومتابعة ما بعد الصلاة
- **أداة الحافة العلوية (Top-Center Hover-Edge Gadget)**: شريط أنيق مخفي أعلى منتصف الشاشة يظهر بسلاسة عند تمرير المؤشر ليعرض العد التنازلي المباشر للصلاة القادمة.
- **متابعة لطيفة بعد الصلاة (Post-Prayer Check-In)**: نافذة مركزية هادئة بعد الصلاة لتسجيل صلاتك وتعزيز المواظبة اليومية.

### 6. 48 تسجيلاً للأذان متزامنة للنصوص ودعم الصوت المخصص
- **مكتبة صوتية غنية**: اختر من بين **48 تسجيلاً أصيلاً للأذان** لأشهر المؤذنين من مكة والمدينة والأقصى ومصر والعالم الإسلامي مع عرض نصي متزامن ودعم أذان الفجر المخصص.
- **رفع ملفات أذان خاصة**: إمكانية إضافة ملف أذان محلي (MP3/WAV) مع تحكم مستقل في مستوى الصوت والتدرج الصوتي.

### 7. أذكار الصباح والمساء والتقويم الهجري التفاعلي
- **أذكار يومية موثّقة**: **أذكار الصباح والمساء** كاملة مع عدّاد تسبيح تفاعلي ومؤشر إنجاز وبطاقة ذِكر يومية متجددة.
- **تقويم هجري دون إنترنت**: عرض شهري هجري وميلادي متكامل مع أطوار القمر ومعايرة فارق اليوم الهجري وتمييز **الأيام البيض** والمناسبات الإسلامية القادمة.

### 8. التحكم في 7 لغات للواجهة وتجربة Windows متكاملة
- **7 لغات مدمجة**: **الافتراضي (Default)** بالواجهة الثنائية الأصلية (إنجليزي/عربي)، و**الإنجليزية**، و**العربية (RTL)**، و**الفرنسية**، و**الإسبانية**، و**الروسية**، و**الفارسية (RTL)** — مع مزامنة كاملة لقائمة شريط المهام والشريط العلوي وشاشات القفل الثانوية.
- **نسخة مثبّتة ونسخة محمولة**: اختر بين **مثبّت Windows السريع** (`Rafiq-Setup-4.0.0.exe`) أو **النسخة المحمولة المستقلة** (`Rafiq-Portable-4.0.0.exe` التي تحفظ إعداداتها تلقائياً داخل مجلد `RafiqData/` بجانب البرنامج).
- **خصوصية وأمان على مستوى النواة**: سياسة CSP صارمة، وروابط HTTPS موثّقة فقط، وتشفير TLS أصلي عبر `rustls`، بدون أي تتبع أو إعلانات، مع فاحص تحديثات مدمج عبر GitHub Releases.

---

## التحميل والتشغيل

حمّل أحدث إصدار مباشرة من صفحة **[الإصدارات (Releases)](../../releases)**:
- **التثبيت القياسي**: حمّل وشغّل **`Rafiq-Setup-4.0.0.exe`** (مثبّت خفيف وسريع على مستوى المستخدم مع دعم شريط المهام والتشغيل التلقائي مع Windows).
- **النسخة المحمولة (بدون تثبيت)**: حمّل وشغّل **`Rafiq-Portable-4.0.0.exe`** من أي مجلد أو ذاكرة فلاش — تُحفظ جميع إعداداتك تلقائياً في مجلد `RafiqData/` بجانب الملف التنفيذي.

---

## الترخيص

الكود المصدري وملفات مشروع **Rafiq** مرخصة بموجب **GNU General Public License v3.0 (GPL-3.0)** — راجع ملف `LICENSE` للاطلاع على الشروط الكاملة. تبقى تسجيلات `Azan Audio` المبثوثة ملكاً لأصحابها من المؤذنين ومصادر الصوت الخارجية.

</div>
