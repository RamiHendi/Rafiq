import { RamadanMoodId } from '../types/prayer';

export interface HijriDateParts {
  year: number;
  month: number;
  day: number;
  monthNameAr: string;
  monthNameEn: string;
}

export interface HolidayItem {
  id: string;
  nameEn: string;
  nameAr: string;
  category: 'islamic' | 'national';
  isOfficialVacation: boolean;
  description: string;
}

export interface HijriCalendarDay {
  gregorian: Date;
  hijri: HijriDateParts;
  weekday: number;
  isToday: boolean;
  holidays: HolidayItem[];
}

export interface UpcomingHolidayEntry {
  gregorian: Date;
  hijri: HijriDateParts;
  holiday: HolidayItem;
  daysUntil: number;
}

export interface RamadanCommunityMood {
  id: RamadanMoodId;
  nameEn: string;
  nameAr: string;
  regionsLabel: string;
  greetingAr: string;
  greetingEn: string;
  traditionNote: string;
  taraweehStyle: string;
  bannerBgClass: string;
  accentTextClass: string;
  borderAccentClass: string;
  swatchHex: string;
}

export const HIJRI_MONTHS: { num: number; nameAr: string; nameEn: string }[] = [
  { num: 1, nameAr: 'محرم', nameEn: 'Muharram' },
  { num: 2, nameAr: 'صفر', nameEn: 'Safar' },
  { num: 3, nameAr: 'ربيع الأول', nameEn: "Rabi' al-Awwal" },
  { num: 4, nameAr: 'ربيع الآخر', nameEn: "Rabi' al-Thani" },
  { num: 5, nameAr: 'جمادى الأولى', nameEn: 'Jumada al-Ula' },
  { num: 6, nameAr: 'جمادى الآخرة', nameEn: 'Jumada al-Akhirah' },
  { num: 7, nameAr: 'رجب', nameEn: 'Rajab' },
  { num: 8, nameAr: 'شعبان', nameEn: "Sha'ban" },
  { num: 9, nameAr: 'رمضان', nameEn: 'Ramadan' },
  { num: 10, nameAr: 'شوال', nameEn: 'Shawwal' },
  { num: 11, nameAr: 'ذو القعدة', nameEn: "Dhul Qa'dah" },
  { num: 12, nameAr: 'ذو الحجة', nameEn: 'Dhul Hijjah' },
];

export const RAMADAN_MOODS: Record<RamadanMoodId, RamadanCommunityMood> = {
  'egypt-levant': {
    id: 'egypt-levant',
    nameEn: 'Cairo & Levant Nights',
    nameAr: 'ليالي القاهرة والشام',
    regionsLabel: 'Egypt, Palestine, Jordan, Lebanon, Syria, Sudan, Iraq',
    greetingAr: 'رمضان كريم · كل عام وأنتم بخير',
    greetingEn: 'Ramadan Kareem — Warm lantern nights, communal Iftar & Mashrabiya stillness',
    traditionNote: 'Inspired by warm brass fanoos glow, Maghrib cannon Iftar, and peaceful Fajr Suhoor.',
    taraweehStyle: '8 or 20 rak‘ahs in calm Egyptian/Levantine recitation followed by Witr',
    bannerBgClass: 'bg-gradient-to-r from-[#0C1821] via-[#13252C] to-[#1A2029]',
    accentTextClass: 'text-[#E6BF63]',
    borderAccentClass: 'border-[#C8A24E]/40',
    swatchHex: '#13252C',
  },
  'gulf-haramain': {
    id: 'gulf-haramain',
    nameEn: 'Haramain & Gulf Serenity',
    nameAr: 'سكينة الحرمين والخليج',
    regionsLabel: 'Saudi Arabia, UAE, Qatar, Kuwait, Bahrain, Oman',
    greetingAr: 'مبارك عليكم الشهر · تقبل الله طاعاتكم',
    greetingEn: 'Mubarak Alaykum Al-Shahr — Kiswah obsidian & quiet architectural gold',
    traditionNote: 'Reflects the dignified stillness of Masjid al-Haram and Masjid an-Nabawi nights.',
    taraweehStyle: '10 rak‘ahs (2×5) + 3 Witr in Haramain Hijazi/Madani pacing',
    bannerBgClass: 'bg-gradient-to-r from-[#090B0E] via-[#12161B] to-[#171B22]',
    accentTextClass: 'text-[#DFC178]',
    borderAccentClass: 'border-[#DFC178]/40',
    swatchHex: '#12161B',
  },
  'maghreb-andalus': {
    id: 'maghreb-andalus',
    nameEn: 'Maghreb & Andalus',
    nameAr: 'روحانية المغرب والأندلس',
    regionsLabel: 'Morocco, Algeria, Tunisia, Libya, Spain',
    greetingAr: 'رمضان مبارك سعيد · أعاده الله علينا باليمن والبركات',
    greetingEn: 'Ramadan Mubarak Said — Deep Andalusian emerald & antique gold',
    traditionNote: 'Honors Maghrebi Warsh recitation evenings, quiet twilight Iftar, and family gatherings.',
    taraweehStyle: '8 rak‘ahs + Shafa & Witr with measured Maghrebi cadence',
    bannerBgClass: 'bg-gradient-to-r from-[#071819] via-[#0D2726] to-[#102024]',
    accentTextClass: 'text-[#D9B45B]',
    borderAccentClass: 'border-[#D9B45B]/40',
    swatchHex: '#0D2726',
  },
  'anatolia-asia': {
    id: 'anatolia-asia',
    nameEn: 'Anatolia & Crescent East',
    nameAr: 'أمسيات الأناضول والشرق',
    regionsLabel: 'Turkey, Malaysia, Indonesia, Singapore, Pakistan, India, Bangladesh',
    greetingAr: 'أهلاً وسهلاً بشهر رمضان المعظم',
    greetingEn: 'Ramadan Mubarak — Deep sapphire twilight & warm lantern amber',
    traditionNote: 'Inspired by illuminated mosque courtyards, mahya lights, and community Mukabele Quran circles.',
    taraweehStyle: '20 rak‘ahs + Witr with communal Quran Mukabele reading',
    bannerBgClass: 'bg-gradient-to-r from-[#0C1222] via-[#151D33] to-[#1A1D2B]',
    accentTextClass: 'text-[#E3B55B]',
    borderAccentClass: 'border-[#E3B55B]/40',
    swatchHex: '#151D33',
  },
  'global-classic': {
    id: 'global-classic',
    nameEn: 'Classic Ramadan Stillness',
    nameAr: 'السكون الرمضاني',
    regionsLabel: 'United Kingdom, United States, Canada, Europe, Australia',
    greetingAr: 'رمضان مبارك · تقبل الله منا ومنكم',
    greetingEn: 'Ramadan Mubarak — Calm midnight slate & warm gold focus for work & worship',
    traditionNote: 'Balanced for long workdays and high-latitude fasting schedules with clear Iftar & Taraweeh pacing.',
    taraweehStyle: '8 or 20 rak‘ahs at your local masjid or home + Witr',
    bannerBgClass: 'bg-gradient-to-r from-[#0B1017] via-[#121A24] to-[#141C26]',
    accentTextClass: 'text-[#D6B463]',
    borderAccentClass: 'border-[#D6B463]/35',
    swatchHex: '#121A24',
  },
};

export function resolveCommunityRamadanMood(country: string): RamadanCommunityMood {
  const c = resolveCanonicalCountry(country).toLowerCase();
  if (
    c.includes('egypt') ||
    c.includes('palestine') ||
    c.includes('jordan') ||
    c.includes('lebanon') ||
    c.includes('syria') ||
    c.includes('sudan') ||
    c.includes('iraq')
  ) {
    return RAMADAN_MOODS['egypt-levant'];
  }
  if (
    c.includes('saudi') ||
    c.includes('emirates') ||
    c.includes('uae') ||
    c.includes('qatar') ||
    c.includes('kuwait') ||
    c.includes('oman') ||
    c.includes('bahrain')
  ) {
    return RAMADAN_MOODS['gulf-haramain'];
  }
  if (
    c.includes('morocco') ||
    c.includes('algeria') ||
    c.includes('tunisia') ||
    c.includes('libya') ||
    c.includes('spain')
  ) {
    return RAMADAN_MOODS['maghreb-andalus'];
  }
  if (
    c.includes('turkey') ||
    c.includes('malaysia') ||
    c.includes('indonesia') ||
    c.includes('singapore') ||
    c.includes('pakistan') ||
    c.includes('bangladesh') ||
    c.includes('india')
  ) {
    return RAMADAN_MOODS['anatolia-asia'];
  }
  return RAMADAN_MOODS['global-classic'];
}

interface HijriOccasionRule {
  month: number;
  day: number;
  nameEn: string;
  nameAr: string;
  vacationInMuslimMajority: boolean;
  description: string;
}

const HIJRI_OCCASIONS: HijriOccasionRule[] = [
  {
    month: 1,
    day: 1,
    nameEn: 'Islamic New Year',
    nameAr: 'رأس السنة الهجرية',
    vacationInMuslimMajority: true,
    description: 'First day of Muharram marking the Hijrah.',
  },
  {
    month: 1,
    day: 10,
    nameEn: 'Day of Ashura',
    nameAr: 'يوم عاشوراء',
    vacationInMuslimMajority: false,
    description: 'Recommended day of fasting; expiates the sins of the previous year.',
  },
  {
    month: 3,
    day: 12,
    nameEn: 'Mawlid an-Nabi',
    nameAr: 'المولد النبوي الشريف',
    vacationInMuslimMajority: true,
    description: 'Commemoration of the birth of Prophet Muhammad ﷺ.',
  },
  {
    month: 7,
    day: 27,
    nameEn: "Isra' & Mi'raj Night",
    nameAr: 'ليلة الإسراء والمعراج',
    vacationInMuslimMajority: false,
    description: 'Commemoration of the Night Journey and Ascension.',
  },
  {
    month: 8,
    day: 15,
    nameEn: "Mid-Sha'ban",
    nameAr: 'ليلة النصف من شعبان',
    vacationInMuslimMajority: false,
    description: 'Preparation for the approaching blessed month of Ramadan.',
  },
  {
    month: 9,
    day: 1,
    nameEn: 'First Day of Ramadan',
    nameAr: 'غرة شهر رمضان المعظم',
    vacationInMuslimMajority: false,
    description: 'Beginning of the blessed month of fasting, Taraweeh, and Quran.',
  },
  {
    month: 9,
    day: 27,
    nameEn: '27th Night of Ramadan (Laylat al-Qadr Seeking)',
    nameAr: 'ليلة ٢٧ رمضان · تحري ليلة القدر',
    vacationInMuslimMajority: false,
    description: 'Seek Laylat al-Qadr across the odd nights of the last ten days.',
  },
  {
    month: 10,
    day: 1,
    nameEn: 'Eid al-Fitr (Day 1)',
    nameAr: 'عيد الفطر المبارك (اليوم الأول)',
    vacationInMuslimMajority: true,
    description: 'Festival of Breaking the Fast — Official public holiday.',
  },
  {
    month: 10,
    day: 2,
    nameEn: 'Eid al-Fitr (Day 2)',
    nameAr: 'إجازة عيد الفطر (اليوم الثاني)',
    vacationInMuslimMajority: true,
    description: 'Official Eid al-Fitr vacation.',
  },
  {
    month: 10,
    day: 3,
    nameEn: 'Eid al-Fitr (Day 3)',
    nameAr: 'إجازة عيد الفطر (اليوم الثالث)',
    vacationInMuslimMajority: true,
    description: 'Official Eid al-Fitr vacation.',
  },
  {
    month: 12,
    day: 9,
    nameEn: 'Day of Arafah',
    nameAr: 'يوم عرفة (وقفة عرفات)',
    vacationInMuslimMajority: true,
    description: 'Best day of the year for fasting (for non-pilgrims) and Du‘a.',
  },
  {
    month: 12,
    day: 10,
    nameEn: 'Eid al-Adha (Day 1)',
    nameAr: 'عيد الأضحى المبارك (اليوم الأول)',
    vacationInMuslimMajority: true,
    description: 'Festival of Sacrifice — Official public holiday.',
  },
  {
    month: 12,
    day: 11,
    nameEn: 'Eid al-Adha (Day 2)',
    nameAr: 'إجازة عيد الأضحى (اليوم الثاني)',
    vacationInMuslimMajority: true,
    description: 'Days of Tashreeq & official Eid al-Adha vacation.',
  },
  {
    month: 12,
    day: 12,
    nameEn: 'Eid al-Adha (Day 3)',
    nameAr: 'إجازة عيد الأضحى (اليوم الثالث)',
    vacationInMuslimMajority: true,
    description: 'Days of Tashreeq & official Eid al-Adha vacation.',
  },
  {
    month: 12,
    day: 13,
    nameEn: 'Eid al-Adha (Day 4)',
    nameAr: 'إجازة عيد الأضحى (اليوم الرابع)',
    vacationInMuslimMajority: true,
    description: 'Final Day of Tashreeq.',
  },
];

interface CountryHolidayRule {
  gMonth: number;
  gDay: number;
  nameEn: string;
  nameAr: string;
  description: string;
}

const COUNTRY_HOLIDAYS: Record<string, CountryHolidayRule[]> = {
  Egypt: [
    { gMonth: 1, gDay: 7, nameEn: 'Coptic Christmas', nameAr: 'عيد الميلاد المجيد', description: 'Official public vacation in Egypt.' },
    { gMonth: 1, gDay: 25, nameEn: 'January 25 Revolution & Police Day', nameAr: 'عيد الشرطة وثورة ٢٥ يناير', description: 'Official national holiday in Egypt.' },
    { gMonth: 4, gDay: 25, nameEn: 'Sinai Liberation Day', nameAr: 'عيد تحرير سيناء', description: 'Official public holiday in Egypt.' },
    { gMonth: 5, gDay: 1, nameEn: 'Labour Day', nameAr: 'عيد العمال', description: 'Official public holiday in Egypt.' },
    { gMonth: 6, gDay: 30, nameEn: 'June 30 Revolution Day', nameAr: 'ذكرى ثورة ٣٠ يونيو', description: 'Official national holiday in Egypt.' },
    { gMonth: 7, gDay: 23, nameEn: 'July 23 Revolution Day', nameAr: 'عيد ثورة ٢٣ يوليو', description: 'Official national holiday in Egypt.' },
    { gMonth: 10, gDay: 6, nameEn: 'Armed Forces Day', nameAr: 'عيد القوات المسلحة (٦ أكتوبر)', description: 'Official national holiday in Egypt.' },
  ],
  'Saudi Arabia': [
    { gMonth: 2, gDay: 22, nameEn: 'Saudi Founding Day', nameAr: 'يوم التأسيس السعودي', description: 'Official public vacation in Saudi Arabia.' },
    { gMonth: 9, gDay: 23, nameEn: 'Saudi National Day', nameAr: 'اليوم الوطني السعودي', description: 'Official national holiday across the Kingdom.' },
  ],
  'United Arab Emirates': [
    { gMonth: 1, gDay: 1, nameEn: "New Year's Day", nameAr: 'رأس السنة الميلادية', description: 'Official public holiday in the UAE.' },
    { gMonth: 12, gDay: 1, nameEn: 'Commemoration Day', nameAr: 'يوم الشهيد', description: 'National remembrance day in the UAE.' },
    { gMonth: 12, gDay: 2, nameEn: 'UAE National Day (Eid Al Etihad)', nameAr: 'اليوم الوطني الإماراتي', description: 'Official public vacation in the UAE.' },
    { gMonth: 12, gDay: 3, nameEn: 'UAE National Day Holiday', nameAr: 'إجازة اليوم الوطني الإماراتي', description: 'Official public vacation in the UAE.' },
  ],
  Qatar: [
    { gMonth: 12, gDay: 18, nameEn: 'Qatar National Day', nameAr: 'اليوم الوطني لدولة قطر', description: 'Official public vacation in Qatar.' },
  ],
  Kuwait: [
    { gMonth: 2, gDay: 25, nameEn: 'Kuwait National Day', nameAr: 'العيد الوطني الكويتي', description: 'Official public holiday in Kuwait.' },
    { gMonth: 2, gDay: 26, nameEn: 'Kuwait Liberation Day', nameAr: 'يوم التحرير الكويتي', description: 'Official public holiday in Kuwait.' },
  ],
  Jordan: [
    { gMonth: 5, gDay: 1, nameEn: 'Labour Day', nameAr: 'عيد العمال', description: 'Official public holiday in Jordan.' },
    { gMonth: 5, gDay: 25, nameEn: 'Jordan Independence Day', nameAr: 'عيد استقلال المملكة الأردنية', description: 'Official national vacation in Jordan.' },
  ],
  Morocco: [
    { gMonth: 1, gDay: 11, nameEn: 'Independence Manifesto Day', nameAr: 'ذكرى تقديم وثيقة الاستقلال', description: 'Official holiday in Morocco.' },
    { gMonth: 7, gDay: 30, nameEn: 'Throne Day', nameAr: 'عيد العرش', description: 'Official national holiday in Morocco.' },
    { gMonth: 11, gDay: 6, nameEn: 'Green March Day', nameAr: 'ذكرى المسيرة الخضراء', description: 'Official national holiday in Morocco.' },
    { gMonth: 11, gDay: 18, nameEn: 'Independence Day', nameAr: 'عيد الاستقلال المغربي', description: 'Official national holiday in Morocco.' },
  ],
  Turkey: [
    { gMonth: 4, gDay: 23, nameEn: "National Sovereignty & Children's Day", nameAr: 'عيد السيادة الوطنية', description: 'Official public holiday in Turkey.' },
    { gMonth: 5, gDay: 19, nameEn: 'Youth & Sports Day', nameAr: 'يوم الشباب والرياضة', description: 'Official public holiday in Turkey.' },
    { gMonth: 8, gDay: 30, nameEn: 'Victory Day', nameAr: 'عيد النصر', description: 'Official public holiday in Turkey.' },
    { gMonth: 10, gDay: 29, nameEn: 'Republic Day', nameAr: 'عيد الجمهورية التركية', description: 'Official national vacation in Turkey.' },
  ],
  Malaysia: [
    { gMonth: 8, gDay: 31, nameEn: 'Hari Merdeka (Independence Day)', nameAr: 'يوم استقلال ماليزيا', description: 'Official national holiday in Malaysia.' },
    { gMonth: 9, gDay: 16, nameEn: 'Malaysia Day', nameAr: 'يوم ماليزيا', description: 'Official public holiday in Malaysia.' },
  ],
  Indonesia: [
    { gMonth: 8, gDay: 17, nameEn: 'Indonesia Independence Day', nameAr: 'عيد استقلال إندونيسيا', description: 'Official public holiday in Indonesia.' },
  ],
  Pakistan: [
    { gMonth: 3, gDay: 23, nameEn: 'Pakistan Day', nameAr: 'يوم باكستان', description: 'Official national holiday in Pakistan.' },
    { gMonth: 8, gDay: 14, nameEn: 'Independence Day', nameAr: 'يوم استقلال باكستان', description: 'Official national holiday in Pakistan.' },
  ],
  'United Kingdom': [
    { gMonth: 1, gDay: 1, nameEn: "New Year's Day Bank Holiday", nameAr: 'عطلة رأس السنة', description: 'UK Bank Holiday.' },
    { gMonth: 12, gDay: 25, nameEn: 'Christmas Day Bank Holiday', nameAr: 'عطلة رسمية', description: 'UK Bank Holiday.' },
    { gMonth: 12, gDay: 26, nameEn: 'Boxing Day Bank Holiday', nameAr: 'عطلة رسمية', description: 'UK Bank Holiday.' },
  ],
  'United States': [
    { gMonth: 1, gDay: 1, nameEn: "New Year's Day", nameAr: 'عطلة رأس السنة', description: 'US Federal Holiday.' },
    { gMonth: 7, gDay: 4, nameEn: 'Independence Day', nameAr: 'يوم الاستقلال الأمريكي', description: 'US Federal Holiday.' },
    { gMonth: 11, gDay: 11, nameEn: 'Veterans Day', nameAr: 'عطلة فيدرالية', description: 'US Federal Holiday.' },
    { gMonth: 12, gDay: 25, nameEn: 'Christmas Day', nameAr: 'عطلة فيدرالية', description: 'US Federal Holiday.' },
  ],
  Canada: [
    { gMonth: 7, gDay: 1, nameEn: 'Canada Day', nameAr: 'اليوم الوطني الكندي', description: 'Canadian Statutory Holiday.' },
    { gMonth: 12, gDay: 25, nameEn: 'Christmas Day', nameAr: 'عطلة رسمية', description: 'Canadian Statutory Holiday.' },
  ],
};

const MUSLIM_MAJORITY_COUNTRIES = new Set([
  'Egypt',
  'Saudi Arabia',
  'United Arab Emirates',
  'Qatar',
  'Kuwait',
  'Oman',
  'Bahrain',
  'Jordan',
  'Palestine',
  'Lebanon',
  'Syria',
  'Iraq',
  'Morocco',
  'Algeria',
  'Tunisia',
  'Libya',
  'Sudan',
  'Yemen',
  'Turkey',
  'Malaysia',
  'Indonesia',
  'Pakistan',
  'Bangladesh',
]);

const PLACEHOLDER_COUNTRIES = new Set([
  '',
  'detected location',
  'manual coordinates',
  'current location',
  'custom location',
  'unknown',
  'n/a',
]);

const COUNTRY_ALIAS_RULES: { canonical: string; exact: string[]; includes?: string[] }[] = [
  { canonical: 'Egypt', exact: ['eg', 'egy', 'egypt', 'مصر'], includes: ['egypt', 'مصر'] },
  { canonical: 'Saudi Arabia', exact: ['sa', 'sau', 'ksa', 'saudi arabia', 'السعودية'], includes: ['saudi', 'السعودية'] },
  { canonical: 'United Arab Emirates', exact: ['ae', 'are', 'uae', 'الإمارات'], includes: ['united arab emirates', 'emirates', 'الإمارات'] },
  { canonical: 'Qatar', exact: ['qa', 'qat', 'qatar', 'قطر'], includes: ['qatar', 'قطر'] },
  { canonical: 'Kuwait', exact: ['kw', 'kwt', 'kuwait', 'الكويت'], includes: ['kuwait', 'الكويت'] },
  { canonical: 'Oman', exact: ['om', 'omn', 'oman', 'عمان', 'عُمان'], includes: ['oman', 'سلطنة عمان'] },
  { canonical: 'Bahrain', exact: ['bh', 'bhr', 'bahrain', 'البحرين'], includes: ['bahrain', 'البحرين'] },
  { canonical: 'Jordan', exact: ['jo', 'jor', 'jordan', 'الأردن'], includes: ['jordan', 'الأردن'] },
  { canonical: 'Palestine', exact: ['ps', 'pse', 'palestine', 'فلسطين'], includes: ['palestin', 'فلسطين'] },
  { canonical: 'Lebanon', exact: ['lb', 'lbn', 'lebanon', 'لبنان'], includes: ['lebanon', 'لبنان'] },
  { canonical: 'Syria', exact: ['sy', 'syr', 'syria', 'سوريا', 'سورية'], includes: ['syria', 'سوريا', 'سورية'] },
  { canonical: 'Iraq', exact: ['iq', 'irq', 'iraq', 'العراق'], includes: ['iraq', 'العراق'] },
  { canonical: 'Morocco', exact: ['ma', 'mar', 'morocco', 'المغرب'], includes: ['morocco', 'المغرب'] },
  { canonical: 'Algeria', exact: ['dz', 'dza', 'algeria', 'الجزائر'], includes: ['algeria', 'الجزائر'] },
  { canonical: 'Tunisia', exact: ['tn', 'tun', 'tunisia', 'تونس'], includes: ['tunisia', 'تونس'] },
  { canonical: 'Libya', exact: ['ly', 'lby', 'libya', 'ليبيا'], includes: ['libya', 'ليبيا'] },
  { canonical: 'Sudan', exact: ['sd', 'sdn', 'sudan', 'السودان'], includes: ['sudan', 'السودان'] },
  { canonical: 'Yemen', exact: ['ye', 'yem', 'yemen', 'اليمن'], includes: ['yemen', 'اليمن'] },
  { canonical: 'Turkey', exact: ['tr', 'tur', 'turkey', 'türkiye', 'turkiye', 'تركيا'], includes: ['turkey', 'türkiye', 'turkiye', 'تركيا'] },
  { canonical: 'Malaysia', exact: ['my', 'mys', 'malaysia', 'ماليزيا'], includes: ['malaysia', 'ماليزيا'] },
  { canonical: 'Indonesia', exact: ['id', 'idn', 'indonesia', 'إندونيسيا'], includes: ['indonesia', 'إندونيسيا'] },
  { canonical: 'Pakistan', exact: ['pk', 'pak', 'pakistan', 'باكستان'], includes: ['pakistan', 'باكستان'] },
  { canonical: 'Bangladesh', exact: ['bd', 'bgd', 'bangladesh', 'بنغلاديش'], includes: ['bangladesh', 'بنغلاديش'] },
  { canonical: 'United Kingdom', exact: ['gb', 'uk', 'united kingdom', 'great britain', 'england'], includes: ['united kingdom', 'great britain'] },
  { canonical: 'United States', exact: ['us', 'usa', 'united states', 'united states of america'], includes: ['united states'] },
  { canonical: 'Canada', exact: ['ca', 'can', 'canada'], includes: ['canada'] },
  { canonical: 'Australia', exact: ['au', 'aus', 'australia'], includes: ['australia'] },
  { canonical: 'France', exact: ['fr', 'fra', 'france'], includes: ['france'] },
  { canonical: 'Germany', exact: ['de', 'deu', 'germany'], includes: ['germany'] },
  { canonical: 'Netherlands', exact: ['nl', 'nld', 'netherlands'], includes: ['netherlands'] },
  { canonical: 'Belgium', exact: ['be', 'bel', 'belgium'], includes: ['belgium'] },
  { canonical: 'Spain', exact: ['es', 'esp', 'spain'], includes: ['spain'] },
  { canonical: 'Sweden', exact: ['se', 'swe', 'sweden'], includes: ['sweden'] },
  { canonical: 'India', exact: ['in', 'ind', 'india'], includes: ['india'] },
  { canonical: 'Singapore', exact: ['sg', 'sgp', 'singapore'], includes: ['singapore'] },
];

const TIMEZONE_TO_COUNTRY: Record<string, string> = {
  'africa/cairo': 'Egypt',
  egypt: 'Egypt',
  'asia/riyadh': 'Saudi Arabia',
  'asia/dubai': 'United Arab Emirates',
  'asia/qatar': 'Qatar',
  'asia/kuwait': 'Kuwait',
  'asia/muscat': 'Oman',
  'asia/bahrain': 'Bahrain',
  'asia/amman': 'Jordan',
  'asia/jerusalem': 'Palestine',
  'asia/gaza': 'Palestine',
  'asia/hebron': 'Palestine',
  'asia/beirut': 'Lebanon',
  'asia/damascus': 'Syria',
  'asia/baghdad': 'Iraq',
  'africa/casablanca': 'Morocco',
  'africa/algiers': 'Algeria',
  'africa/tunis': 'Tunisia',
  'africa/tripoli': 'Libya',
  'africa/khartoum': 'Sudan',
  'asia/aden': 'Yemen',
  'europe/istanbul': 'Turkey',
  'asia/istanbul': 'Turkey',
  turkey: 'Turkey',
  'asia/kuala_lumpur': 'Malaysia',
  'asia/kuching': 'Malaysia',
  'asia/jakarta': 'Indonesia',
  'asia/makassar': 'Indonesia',
  'asia/jayapura': 'Indonesia',
  'asia/pontianak': 'Indonesia',
  'asia/karachi': 'Pakistan',
  'asia/dhaka': 'Bangladesh',
  'asia/kolkata': 'India',
  'asia/calcutta': 'India',
  'asia/singapore': 'Singapore',
  'europe/london': 'United Kingdom',
  'europe/paris': 'France',
  'europe/berlin': 'Germany',
  'europe/amsterdam': 'Netherlands',
  'europe/brussels': 'Belgium',
  'europe/madrid': 'Spain',
  'europe/stockholm': 'Sweden',
  'america/new_york': 'United States',
  'america/chicago': 'United States',
  'america/denver': 'United States',
  'america/los_angeles': 'United States',
  'america/detroit': 'United States',
  'america/phoenix': 'United States',
  'america/anchorage': 'United States',
  'pacific/honolulu': 'United States',
  'us/eastern': 'United States',
  'us/central': 'United States',
  'us/mountain': 'United States',
  'us/pacific': 'United States',
  'america/toronto': 'Canada',
  'america/vancouver': 'Canada',
  'america/montreal': 'Canada',
  'america/edmonton': 'Canada',
  'america/winnipeg': 'Canada',
  'america/halifax': 'Canada',
  'australia/sydney': 'Australia',
  'australia/melbourne': 'Australia',
  'australia/brisbane': 'Australia',
  'australia/perth': 'Australia',
  'australia/adelaide': 'Australia',
};

const COORD_COUNTRY_BOUNDS: {
  country: string;
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
}[] = [
  { country: 'Egypt', minLat: 22.0, maxLat: 31.8, minLng: 24.7, maxLng: 36.9 },
  { country: 'Qatar', minLat: 24.45, maxLat: 26.2, minLng: 50.7, maxLng: 51.7 },
  { country: 'Bahrain', minLat: 25.75, maxLat: 26.35, minLng: 50.35, maxLng: 50.85 },
  { country: 'Kuwait', minLat: 28.5, maxLat: 30.15, minLng: 46.5, maxLng: 48.5 },
  { country: 'United Arab Emirates', minLat: 22.6, maxLat: 26.1, minLng: 51.5, maxLng: 56.4 },
  { country: 'Jordan', minLat: 29.18, maxLat: 33.38, minLng: 34.95, maxLng: 39.3 },
  { country: 'Lebanon', minLat: 33.05, maxLat: 34.7, minLng: 35.1, maxLng: 36.65 },
  { country: 'Palestine', minLat: 31.2, maxLat: 32.6, minLng: 34.2, maxLng: 35.6 },
  { country: 'Saudi Arabia', minLat: 16.3, maxLat: 32.2, minLng: 34.5, maxLng: 55.7 },
  { country: 'Morocco', minLat: 27.6, maxLat: 35.95, minLng: -13.2, maxLng: -0.99 },
  { country: 'Turkey', minLat: 35.8, maxLat: 42.15, minLng: 25.6, maxLng: 44.85 },
  { country: 'United Kingdom', minLat: 49.9, maxLat: 60.9, minLng: -8.65, maxLng: 1.8 },
];

export function resolveCanonicalCountry(
  rawCountry?: string | null,
  timezone?: string | null,
  coords?: { latitude?: number; longitude?: number } | null
): string {
  const trimmed = String(rawCountry ?? '').trim();
  const normalized = trimmed.toLowerCase().replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();

  if (normalized && !PLACEHOLDER_COUNTRIES.has(normalized)) {
    for (const rule of COUNTRY_ALIAS_RULES) {
      if (rule.exact.includes(normalized)) {
        return rule.canonical;
      }
    }
    for (const rule of COUNTRY_ALIAS_RULES) {
      if (rule.includes && rule.includes.some((needle) => normalized.includes(needle))) {
        return rule.canonical;
      }
    }
    return trimmed;
  }

  const tzCandidates: string[] = [];
  if (timezone && timezone.trim() && timezone.trim().toUpperCase() !== 'UTC') {
    tzCandidates.push(timezone.trim().toLowerCase());
  }
  try {
    const sysTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (sysTz && sysTz.trim()) {
      tzCandidates.push(sysTz.trim().toLowerCase());
    }
  } catch {

  }

  for (const tz of tzCandidates) {
    const mapped = TIMEZONE_TO_COUNTRY[tz];
    if (mapped) return mapped;
  }

  if (
    coords &&
    typeof coords.latitude === 'number' &&
    typeof coords.longitude === 'number' &&
    Number.isFinite(coords.latitude) &&
    Number.isFinite(coords.longitude)
  ) {
    for (const box of COORD_COUNTRY_BOUNDS) {
      if (
        coords.latitude >= box.minLat &&
        coords.latitude <= box.maxLat &&
        coords.longitude >= box.minLng &&
        coords.longitude <= box.maxLng
      ) {
        return box.country;
      }
    }
  }

  return trimmed || 'Egypt';
}

const hijriPartsFormatter = new Intl.DateTimeFormat('en-US-u-ca-islamic-umalqura', {
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
});

export function getHijriParts(date: Date): HijriDateParts {
  try {
    const parts = hijriPartsFormatter.formatToParts(date);
    const year = Number(parts.find((p) => p.type === 'year')?.value ?? 1448);
    const month = Number(parts.find((p) => p.type === 'month')?.value ?? 1);
    const day = Number(parts.find((p) => p.type === 'day')?.value ?? 1);
    const meta = HIJRI_MONTHS[Math.max(0, Math.min(11, month - 1))] ?? HIJRI_MONTHS[0];
    return {
      year,
      month,
      day,
      monthNameAr: meta.nameAr,
      monthNameEn: meta.nameEn,
    };
  } catch {
    return {
      year: 1448,
      month: 1,
      day: 1,
      monthNameAr: 'محرم',
      monthNameEn: 'Muharram',
    };
  }
}

export function getHolidaysForDate(
  date: Date,
  hijri: HijriDateParts,
  country: string,
  timezone?: string,
  coords?: { latitude?: number; longitude?: number }
): HolidayItem[] {
  const results: HolidayItem[] = [];
  const canonicalCountry = resolveCanonicalCountry(country, timezone, coords);
  const isMuslimMajority = MUSLIM_MAJORITY_COUNTRIES.has(canonicalCountry);

  for (const occ of HIJRI_OCCASIONS) {
    if (occ.month === hijri.month && occ.day === hijri.day) {

      const isSaudi = canonicalCountry === 'Saudi Arabia';
      const isOfficial =
        isMuslimMajority &&
        occ.vacationInMuslimMajority &&
        !(isSaudi && (occ.month === 3 || occ.month === 1));

      results.push({
        id: `islamic-${occ.month}-${occ.day}`,
        nameEn: occ.nameEn,
        nameAr: occ.nameAr,
        category: 'islamic',
        isOfficialVacation: isOfficial,
        description: occ.description,
      });
    }
  }

  const countryRules = COUNTRY_HOLIDAYS[canonicalCountry] ?? [];
  const gMonth = date.getMonth() + 1;
  const gDay = date.getDate();
  for (const rule of countryRules) {
    if (rule.gMonth === gMonth && rule.gDay === gDay) {
      results.push({
        id: `national-${canonicalCountry}-${rule.gMonth}-${rule.gDay}`,
        nameEn: rule.nameEn,
        nameAr: rule.nameAr,
        category: 'national',
        isOfficialVacation: true,
        description: rule.description,
      });
    }
  }

  return results;
}

export function buildHijriMonthDays(
  targetHijriYear: number,
  targetHijriMonth: number,
  country: string,
  todayRef: Date = new Date(),
  timezone?: string,
  coords?: { latitude?: number; longitude?: number }
): HijriCalendarDay[] {
  const canonicalCountry = resolveCanonicalCountry(country, timezone, coords);
  const todayHijri = getHijriParts(todayRef);
  const todayKey = `${todayRef.getFullYear()}-${todayRef.getMonth()}-${todayRef.getDate()}`;

  const monthDelta =
    (targetHijriYear - todayHijri.year) * 12 + (targetHijriMonth - todayHijri.month);
  const approxCenter = new Date(
    todayRef.getFullYear(),
    todayRef.getMonth(),
    todayRef.getDate() + Math.round(monthDelta * 29.530588)
  );

  const matched: HijriCalendarDay[] = [];
  for (let offset = -38; offset <= 38; offset += 1) {
    const candidate = new Date(
      approxCenter.getFullYear(),
      approxCenter.getMonth(),
      approxCenter.getDate() + offset,
      12,
      0,
      0
    );
    const hijri = getHijriParts(candidate);
    if (hijri.year === targetHijriYear && hijri.month === targetHijriMonth) {
      const cKey = `${candidate.getFullYear()}-${candidate.getMonth()}-${candidate.getDate()}`;
      matched.push({
        gregorian: candidate,
        hijri,
        weekday: candidate.getDay(),
        isToday: cKey === todayKey,
        holidays: getHolidaysForDate(candidate, hijri, canonicalCountry, timezone, coords),
      });
    }
  }

  matched.sort((a, b) => a.hijri.day - b.hijri.day);
  return matched;
}

export function getUpcomingHolidaysForCountry(
  fromDate: Date,
  country: string,
  limit = 10,
  timezone?: string,
  coords?: { latitude?: number; longitude?: number }
): UpcomingHolidayEntry[] {
  const canonicalCountry = resolveCanonicalCountry(country, timezone, coords);
  const start = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate(), 12, 0, 0);
  const entries: UpcomingHolidayEntry[] = [];

  for (let dayOffset = 0; dayOffset < 365 && entries.length < limit; dayOffset += 1) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + dayOffset, 12, 0, 0);
    const hijri = getHijriParts(d);
    const holidays = getHolidaysForDate(d, hijri, canonicalCountry, timezone, coords);
    for (const h of holidays) {

      if (h.id === 'islamic-10-2' || h.id === 'islamic-10-3' || h.id === 'islamic-12-11' || h.id === 'islamic-12-12' || h.id === 'islamic-12-13') {
        continue;
      }
      entries.push({
        gregorian: d,
        hijri,
        holiday: h,
        daysUntil: dayOffset,
      });
    }
  }

  return entries;
}
