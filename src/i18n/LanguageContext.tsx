import React, { createContext, useContext, useEffect, useMemo } from 'react';
import {
  AppLanguage,
  TranslationDict,
  applyDocumentLanguage,
  getLanguageOption,
  isRtlLanguage,
} from './types';
import { defaultLocale } from './locales/defaultLocale';
import { en } from './locales/en';
import { ar } from './locales/ar';
import { fr } from './locales/fr';
import { es } from './locales/es';
import { ru } from './locales/ru';
import { fa } from './locales/fa';
import { ObligatoryPrayerId, PrayerTimelineId } from '../types/prayer';
import { DesktopTrayLabels } from '../types/desktopBridge';
import { getHijriParts } from '../data/hijriCalendarData';

const DICTIONARIES: Record<AppLanguage, TranslationDict> = {
  default: defaultLocale,
  en,
  ar,
  fr,
  es,
  ru,
  fa,
};

const ARABIC_INDIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'] as const;

export function toArabicNumerals(value: string | number): string {
  return String(value).replace(/[0-9]/g, (digit) => ARABIC_INDIC_DIGITS[Number(digit)]);
}

export function formatDigitsForLanguage(
  value: string | number,
  lang: AppLanguage
): string {
  return lang === 'ar' ? toArabicNumerals(value) : String(value);
}

export const ARABIC_LANGUAGE_NAMES: Record<AppLanguage, string> = {
  default: 'الافتراضي',
  en: 'الإنجليزية',
  ar: 'العربية',
  fr: 'الفرنسية',
  es: 'الإسبانية',
  ru: 'الروسية',
  fa: 'الفارسية',
};

export const ARABIC_LANGUAGE_TAGS: Record<AppLanguage, string> = {
  default: 'افتراضي',
  en: 'إنج',
  ar: 'عربي',
  fr: 'فرن',
  es: 'إسب',
  ru: 'روس',
  fa: 'فارس',
};

export const ARABIC_CITY_NAMES: Record<string, string> = {
  Cairo: 'القاهرة',
  Alexandria: 'الإسكندرية',
  Giza: 'الجيزة',
  Mansoura: 'المنصورة',
  Tanta: 'طنطا',
  Aswan: 'أسوان',
  Luxor: 'الأقصر',
  Suez: 'السويس',
  'Port Said': 'بورسعيد',
  Hurghada: 'الغردقة',
  'Sharm El Sheikh': 'شرم الشيخ',
  Makkah: 'مكة المكرمة',
  Mecca: 'مكة المكرمة',
  Madinah: 'المدينة المنورة',
  Medina: 'المدينة المنورة',
  Riyadh: 'الرياض',
  Jeddah: 'جدة',
  Dammam: 'الدمام',
  Dubai: 'دبي',
  'Abu Dhabi': 'أبوظبي',
  Sharjah: 'الشارقة',
  Doha: 'الدوحة',
  'Kuwait City': 'مدينة الكويت',
  Kuwait: 'الكويت',
  Muscat: 'مسقط',
  Manama: 'المنامة',
  Amman: 'عمّان',
  Jerusalem: 'القدس',
  'Al-Quds': 'القدس',
  Beirut: 'بيروت',
  Damascus: 'دمشق',
  Baghdad: 'بغداد',
  Sanaa: 'صنعاء',
  Aden: 'عدن',
  Casablanca: 'الدار البيضاء',
  Rabat: 'الرباط',
  Algiers: 'الجزائر',
  Tunis: 'تونس',
  Tripoli: 'طرابلس',
  Khartoum: 'الخرطوم',
  Istanbul: 'إسطنبول',
  Ankara: 'أنقرة',
  'Kuala Lumpur': 'كوالالمبور',
  Singapore: 'سنغافورة',
  Jakarta: 'جاكرتا',
  Karachi: 'كراتشي',
  Lahore: 'لاهور',
  Islamabad: 'إسلام آباد',
  Dhaka: 'دكا',
  Mumbai: 'مومباي',
  'New Delhi': 'نيودلهي',
  Tehran: 'طهران',
  London: 'لندن',
  Birmingham: 'برمنغهام',
  Manchester: 'مانشستر',
  Paris: 'باريس',
  Berlin: 'برلين',
  Munich: 'ميونخ',
  Amsterdam: 'أمستردام',
  Brussels: 'بروكسل',
  Madrid: 'مدريد',
  Stockholm: 'ستوكهولم',
  Moscow: 'موسكو',
  Rome: 'روما',
  Vienna: 'فيينا',
  'New York': 'نيويورك',
  Dearborn: 'ديربورن',
  Chicago: 'شيكاغو',
  Houston: 'هيوستن',
  'Los Angeles': 'لوس أنجلوس',
  'San Francisco': 'سان فرانسيسكو',
  Toronto: 'تورونتو',
  Montreal: 'مونتريال',
  Sydney: 'سيدني',
  Melbourne: 'ملبورن',
  'Current Location': 'الموقع الحالي',
  'Custom Location': 'موقع مخصص',
};

const ARABIC_CITY_LOOKUP_LOWER: Record<string, string> = Object.fromEntries(
  Object.entries(ARABIC_CITY_NAMES).map(([k, v]) => [k.toLowerCase(), v])
);

export function localizeCityForLanguage(city: string, lang: AppLanguage): string {
  if (lang !== 'ar') return city;
  const trimmed = city.trim();
  if (!trimmed) return 'الموقع الحالي';
  const direct = ARABIC_CITY_NAMES[trimmed] ?? ARABIC_CITY_LOOKUP_LOWER[trimmed.toLowerCase()];
  if (direct) return direct;
  if (/[\u0600-\u06FF]/.test(trimmed)) return toArabicNumerals(trimmed);
  return 'الموقع الحالي';
}

const intlFormatterCache = new Map<string, Intl.DateTimeFormat>();

function getCachedDateTimeFormatter(
  locale: string,
  options: Intl.DateTimeFormatOptions,
  fallbackLocale?: string
): Intl.DateTimeFormat {
  const key = `${locale}|${JSON.stringify(options)}`;
  let fmt = intlFormatterCache.get(key);
  if (fmt) return fmt;
  try {
    fmt = new Intl.DateTimeFormat(locale, options);
  } catch {
    const safeOpts = { ...options };
    delete safeOpts.timeZone;
    fmt = new Intl.DateTimeFormat(fallbackLocale ?? locale, safeOpts);
  }
  if (intlFormatterCache.size > 96) {
    intlFormatterCache.clear();
  }
  intlFormatterCache.set(key, fmt);
  return fmt;
}

export function localizeTimezoneForLanguage(
  timezone: string,
  lang: AppLanguage
): string {
  if (lang !== 'ar') return timezone;
  try {
    const parts = getCachedDateTimeFormatter('en-US', {
      timeZone: timezone,
      timeZoneName: 'shortOffset',
    }).formatToParts(new Date());
    const offsetRaw = parts.find((p) => p.type === 'timeZoneName')?.value ?? '';
    const match = offsetRaw.match(/GMT([+-]\d+(?::\d+)?)?/i);
    if (match) {
      const offset = match[1] ? toArabicNumerals(match[1]) : '٠';
      return `توقيت غرينتش ${offset}`;
    }
  } catch {
  }
  return 'التوقيت المحلي';
}

export function localizeVersionForLanguage(
  version: string,
  lang: AppLanguage
): string {
  if (lang !== 'ar') return version;
  return toArabicNumerals(
    version
      .replace(/\bStable\b/gi, 'مستقر')
      .replace(/\bBeta\b/gi, 'تجريبي')
      .replace(/^v(?=\d)/i, '')
      .trim()
  );
}

export function getDictionary(lang: AppLanguage): TranslationDict {
  return DICTIONARIES[lang] ?? en;
}

export function interpolate(
  template: string,
  params?: Record<string, string | number>,
  lang?: AppLanguage
): string {
  const rendered = !params
    ? template
    : template.replace(/\{(\w+)\}/g, (_, key: string) =>
        params[key] !== undefined ? String(params[key]) : `{${key}}`
      );
  return lang === 'ar' ? toArabicNumerals(rendered) : rendered;
}

export function buildTrayLabelsForLanguage(lang: AppLanguage): DesktopTrayLabels {
  const dict = getDictionary(lang);
  return {
    openApp: dict.tray.openApp,
    topCenterGadget: dict.tray.topCenterGadget,
    runAtStartup: dict.tray.runAtStartup,
    quitApp: dict.tray.quitApp,
    secondaryMonitorTitle: dict.lockOverlay.secondaryMonitorTitle,
    secondaryMonitorSubtitle: dict.lockOverlay.secondaryMonitorSubtitle,
  };
}

export interface I18nContextValue {
  lang: AppLanguage;
  dir: 'ltr' | 'rtl';
  isRtl: boolean;
  isBilingualDefault: boolean;
  bcp47: string;
  t: TranslationDict;
  format: (template: string, params?: Record<string, string | number>) => string;
  formatDigits: (value: string | number) => string;
  getPrayerName: (id: PrayerTimelineId) => string;
  getPrayerTitle: (id: ObligatoryPrayerId) => string;
  localizeCountry: (country: string) => string;
  localizeCity: (city: string) => string;
  localizeTimezone: (timezone: string) => string;
  localizeVersion: (version: string) => string;
  formatHijriDate: (date: Date) => string;
  formatGregorianDate: (
    date: Date,
    options?: Intl.DateTimeFormatOptions
  ) => string;
  formatClock: (
    date: Date,
    timeFormat: '12h' | '24h',
    timezone?: string
  ) => string;
  getTrayLabels: () => DesktopTrayLabels;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export const LanguageProvider: React.FC<{
  lang: AppLanguage;
  children: React.ReactNode;
}> = ({ lang, children }) => {
  useEffect(() => {
    applyDocumentLanguage(lang);
  }, [lang]);

  const value = useMemo<I18nContextValue>(() => {
    const dict = getDictionary(lang);
    const option = getLanguageOption(lang);
    const isRtl = isRtlLanguage(lang);
    const intlLocale = lang === 'ar' ? 'ar-EG-u-nu-arab' : option.bcp47;

    const formatDigits = (val: string | number): string =>
      formatDigitsForLanguage(val, lang);

    const format = (
      template: string,
      params?: Record<string, string | number>
    ): string => interpolate(template, params, lang);

    const getPrayerName = (id: PrayerTimelineId): string => dict.prayers[id];

    const getPrayerTitle = (id: ObligatoryPrayerId): string =>
      format(dict.lockOverlay.prayerTitle, { prayer: dict.prayers[id] });

    const localizeCountry = (country: string): string => {
      const mapped = dict.countries[country] ?? country;
      return lang === 'ar' ? toArabicNumerals(mapped) : mapped;
    };

    const localizeCity = (city: string): string =>
      localizeCityForLanguage(city, lang);

    const localizeTimezone = (timezone: string): string =>
      localizeTimezoneForLanguage(timezone, lang);

    const localizeVersion = (version: string): string =>
      localizeVersionForLanguage(version, lang);

    const formatHijriDate = (date: Date): string => {
      const parts = getHijriParts(date);
      const monthName =
        dict.hijriMonths[Math.max(0, Math.min(11, parts.month - 1))] ??
        dict.hijriMonths[0];
      return formatDigits(
        `${parts.day} ${monthName} ${parts.year} ${dict.calendar.hijriYearSuffix}`
      );
    };

    const formatGregorianDate = (
      date: Date,
      options: Intl.DateTimeFormatOptions = {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      }
    ): string => {
      const formatted = getCachedDateTimeFormatter(
        intlLocale,
        options,
        option.bcp47
      ).format(date);
      return formatDigits(formatted);
    };

    const formatClock = (
      date: Date,
      timeFormat: '12h' | '24h',
      timezone?: string
    ): string => {
      const formatOpts: Intl.DateTimeFormatOptions = {
        hour: timeFormat === '24h' ? '2-digit' : 'numeric',
        minute: '2-digit',
        hour12: timeFormat === '12h',
        ...(timezone ? { timeZone: timezone } : {}),
      };
      const raw = getCachedDateTimeFormatter(intlLocale, formatOpts, option.bcp47).format(date);
      if (lang === 'ar') {
        return toArabicNumerals(
          raw.replace(/\bAM\b/gi, 'ص').replace(/\bPM\b/gi, 'م')
        );
      }
      return raw;
    };

    return {
      lang,
      dir: option.dir,
      isRtl,
      isBilingualDefault: lang === 'default',
      bcp47: option.bcp47,
      t: dict,
      format,
      formatDigits,
      getPrayerName,
      getPrayerTitle,
      localizeCountry,
      localizeCity,
      localizeTimezone,
      localizeVersion,
      formatHijriDate,
      formatGregorianDate,
      formatClock,
      getTrayLabels: () => buildTrayLabelsForLanguage(lang),
    };
  }, [lang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within a LanguageProvider');
  }
  return ctx;
}
