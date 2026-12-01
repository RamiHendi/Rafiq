export type AzanRegion = 'haramain' | 'egypt' | 'gulf' | 'levant' | 'global' | 'fajr';

export type AzanPhrasePattern =
  | 'standard-12'
  | 'maliki-11'
  | 'standard-dua-13'
  | 'standard-dua-allahumma-13'
  | 'fajr-14'
  | 'fajr-split-takbir-15';

export interface AzanTrack {
  id: string;
  name: string;
  nameAr: string;
  reciter: string;
  reciterAr: string;
  origin: string;
  region: AzanRegion;
  maqam: 'Hijaz' | 'Bayati' | 'Rast' | 'Saba';
  isFajrVariant?: boolean;
  phrasePattern: AzanPhrasePattern;
  trimStartSec: number;
  trimEndSec: number;
  durationHintSec: number;
  phraseCues: number[];
  streamUrl: string;
  description: string;
}

export interface AzanPhrase {
  arabic: string;
  transliteration: string;
  english: string;
  weight: number;
  isPostDua?: boolean;
}

export const AZAN_REGION_LABELS: Record<AzanRegion | 'all', { ar: string; en: string }> = {
  all: { ar: 'الكل', en: 'All Voices' },
  haramain: { ar: 'الحرم المكي', en: 'Al-Haram Al-Makki' },
  egypt: { ar: 'مصر', en: 'Egypt' },
  gulf: { ar: 'الخليج والسعودية', en: 'Gulf & Saudi' },
  levant: { ar: 'الشام والعراق', en: 'Levant & Iraq' },
  global: { ar: 'المغرب والعالم', en: 'Maghreb & World' },
  fajr: { ar: 'أذان الفجر', en: 'Fajr Calls' },
};

export const PREDEFINED_AZAN_TRACKS: AzanTrack[] = [
  {
    id: "makkah-haram",
    name: "Makkah — Masjid al-Haram",
    nameAr: "أذان المسجد الحرام — علي بن أحمد ملا",
    reciter: "Sheikh Ali Ahmed Mulla",
    reciterAr: "الشيخ علي بن أحمد ملا",
    origin: "Makkah, Saudi Arabia",
    region: "haramain",
    maqam: "Hijaz",
    phrasePattern: "standard-12",
    trimStartSec: 0.0,
    trimEndSec: 197.29,
    durationHintSec: 197,
    phraseCues: [0, 17.52, 36.08, 50.62, 70.34, 87.64, 105.28, 122.7, 141.6, 157.88, 174.96, 183.96],
    streamUrl: "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Ali_Ibn_Ahmad_Mala_HQ.mp3",
    description: "Authentic call to prayer in Maqam Hijaz by Sheikh Ali Ahmed Mulla (Makkah, Saudi Arabia).",
  },
  {
    id: "mohammad-ramadan-saad",
    name: "Makkah — Muhammad Ramadan Saad",
    nameAr: "محمد رمضان سعد — الحرم المكي",
    reciter: "Sheikh Muhammad Ramadan Saad",
    reciterAr: "الشيخ محمد رمضان سعد",
    origin: "Makkah, Saudi Arabia",
    region: "haramain",
    maqam: "Hijaz",
    phrasePattern: "standard-12",
    trimStartSec: 4.44,
    trimEndSec: 219.43,
    durationHintSec: 215,
    phraseCues: [0, 19.16, 40.34, 55.3, 77.8, 91.16, 115.08, 131.08, 153.36, 170.04, 190.08, 202.32],
    streamUrl: "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Muhammad_Ramadan_Saad_-_Al_Haram_Al_Maki_%28%D9%85%D8%AD%D9%85%D8%AF_%D8%B1%D9%85%D8%B6%D8%A7%D9%86_%D8%B3%D8%B9%D8%AF_-_%D8%A7%D9%84%D8%AD%D8%B1%D9%85_%D8%A7%D9%84%D9%85%D9%83%D9%8A%29.mp3",
    description: "Authentic call to prayer in Maqam Hijaz by Sheikh Muhammad Ramadan Saad (Makkah, Saudi Arabia).",
  },
  {
    id: "abdulbasit-egypt",
    name: "Egypt — Sheikh Abdulbasit",
    nameAr: "الشيخ عبد الباسط عبد الصمد",
    reciter: "Sheikh Abdulbasit Abdussamad",
    reciterAr: "الشيخ عبد الباسط عبد الصمد",
    origin: "Egypt",
    region: "egypt",
    maqam: "Rast",
    phrasePattern: "standard-12",
    trimStartSec: 0.22,
    trimEndSec: 187.12,
    durationHintSec: 187,
    phraseCues: [0, 7.08, 28.34, 37.68, 56.8, 69.36, 91.92, 105.78, 132.6, 142.68, 163.2, 178.72],
    streamUrl: "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Abdulbasit_Abdusamad_3_-_Egypt_%28%D8%B9%D8%A8%D8%AF_%D8%A7%D9%84%D8%A8%D8%A7%D8%B3%D8%B7_%D8%B9%D8%A8%D8%AF_%D8%A7%D9%84%D8%B5%D9%85%D8%AF_-_%D9%85%D8%B5%D8%B1%29.mp3",
    description: "Authentic call to prayer in Maqam Rast by Sheikh Abdulbasit Abdussamad (Egypt).",
  },
  {
    id: "minshawi-egypt",
    name: "Egypt — Sheikh Al-Minshawi",
    nameAr: "الشيخ محمد صديق المنشاوي",
    reciter: "Sheikh Mohamed Siddiq El-Minshawi",
    reciterAr: "الشيخ محمد صديق المنشاوي",
    origin: "Egypt",
    region: "egypt",
    maqam: "Bayati",
    phrasePattern: "standard-12",
    trimStartSec: 0.96,
    trimEndSec: 246.94,
    durationHintSec: 246,
    phraseCues: [0, 23.94, 47.22, 64.92, 88.4, 110.64, 136.92, 157.92, 188.74, 202.48, 223.76, 235.58],
    streamUrl: "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Mohamed_Siddiq_El-Minshawi_-_Egypt_2_%28%D9%85%D8%AD%D9%85%D8%AF_%D8%B5%D8%AF%D9%8A%D9%82_%D8%A7%D9%84%D9%85%D9%86%D8%B4%D8%A7%D9%88%D9%8A_-_%D9%85%D8%B5%D8%B1%29.mp3",
    description: "Authentic call to prayer in Maqam Bayati by Sheikh Mohamed Siddiq El-Minshawi (Egypt).",
  },
  {
    id: "naqshbandi-egypt",
    name: "Egypt — Sheikh Al-Naqshbandi",
    nameAr: "الشيخ سيد النقشبندي",
    reciter: "Sheikh Sayed Al-Naqshbandi",
    reciterAr: "الشيخ سيد النقشبندي",
    origin: "Egypt",
    region: "egypt",
    maqam: "Hijaz",
    phrasePattern: "standard-12",
    trimStartSec: 0.0,
    trimEndSec: 135.95,
    durationHintSec: 136,
    phraseCues: [0, 7.72, 17.9, 25.92, 39.28, 49.4, 62.62, 70.42, 87.28, 95.66, 116.78, 126.66],
    streamUrl: "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Sheikh_Al_Naqshbandi_%28%D8%A7%D9%84%D8%B4%D9%8A%D8%AE_%D8%A7%D9%84%D9%86%D9%82%D8%B4%D8%A8%D9%86%D8%AF%D9%89%29.mp3",
    description: "Authentic call to prayer in Maqam Hijaz by Sheikh Sayed Al-Naqshbandi (Egypt).",
  },
  {
    id: "nasreddine-toubar",
    name: "Egypt — Sheikh Nasreddine Toubar",
    nameAr: "الشيخ نصر الدين طوبار",
    reciter: "Sheikh Nasreddine Toubar",
    reciterAr: "الشيخ نصر الدين طوبار",
    origin: "Egypt",
    region: "egypt",
    maqam: "Saba",
    phrasePattern: "standard-12",
    trimStartSec: 0.0,
    trimEndSec: 262.45,
    durationHintSec: 262,
    phraseCues: [0, 9.38, 32.98, 59.24, 88.84, 112.38, 140.3, 161.58, 187.38, 206.28, 234.52, 249.34],
    streamUrl: "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Nasreddine_Toubar_%28%D9%86%D8%B5%D8%B1_%D8%A7%D9%84%D8%AF%D9%8A%D9%86_%D8%B7%D9%88%D8%A8%D8%A7%D8%B1%29.mp3",
    description: "Authentic call to prayer in Maqam Saba by Sheikh Nasreddine Toubar (Egypt).",
  },
  {
    id: "mahmoud-tawakh",
    name: "Cairo — Sheikh Mahmoud Al-Tawakh",
    nameAr: "الشيخ محمود الطواخ — مسجد الرفاعي",
    reciter: "Sheikh Mahmoud Al-Tawakh",
    reciterAr: "الشيخ محمود الطواخ",
    origin: "Cairo, Egypt",
    region: "egypt",
    maqam: "Rast",
    phrasePattern: "standard-12",
    trimStartSec: 0.48,
    trimEndSec: 198.14,
    durationHintSec: 198,
    phraseCues: [0, 16.32, 32.32, 42.52, 66.62, 81.92, 96.92, 104.72, 129.32, 141.92, 165.92, 180.12],
    streamUrl: "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Mahmud_Al_Tawakh_2_-_Masjid_Al_Rifai_Cairo_%28%D9%85%D8%AD%D9%85%D9%88%D8%AF_%D8%A7%D9%84%D8%B7%D9%88%D8%A7%D8%AE_-_%D9%85%D8%B3%D8%AC%D8%AF_%D8%A7%D9%84%D8%B1%D9%81%D8%A7%D8%B9%D9%8A_%D8%A7%D9%84%D9%82%D8%A7%D9%87%D8%B1%D8%A9%29.mp3",
    description: "Authentic call to prayer in Maqam Rast by Sheikh Mahmoud Al-Tawakh (Cairo, Egypt).",
  },
  {
    id: "abdullah-dahbe",
    name: "Egypt — Abdullah Al-Dahabi",
    nameAr: "الشيخ عبد الله الذهبي",
    reciter: "Sheikh Abdullah Al-Dahabi",
    reciterAr: "الشيخ عبد الله الذهبي",
    origin: "Egypt",
    region: "egypt",
    maqam: "Bayati",
    phrasePattern: "standard-12",
    trimStartSec: 5.62,
    trimEndSec: 269.37,
    durationHintSec: 264,
    phraseCues: [0, 21.64, 44.78, 57.94, 83.62, 97.52, 122.38, 141.28, 176.44, 195.12, 229.4, 250.86],
    streamUrl: "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Abdulah_Al_Dahbe_-_Egypt_%28%D8%B9%D8%A8%D8%AF%D8%A7%D9%84%D9%84%D9%87_%D8%A7%D9%84%D8%B0%D9%87%D8%A8%D9%8A_-_%D9%85%D8%B5%D8%B1%29.mp3",
    description: "Authentic call to prayer in Maqam Bayati by Sheikh Abdullah Al-Dahabi (Egypt).",
  },
  {
    id: "mahmoud-hijazi",
    name: "Egypt — Mahmoud Hijazi",
    nameAr: "الشيخ محمود حجازي",
    reciter: "Sheikh Mahmoud Hijazi",
    reciterAr: "الشيخ محمود حجازي",
    origin: "Egypt",
    region: "egypt",
    maqam: "Rast",
    phrasePattern: "standard-dua-allahumma-13",
    trimStartSec: 0.0,
    trimEndSec: 212.25,
    durationHintSec: 212,
    phraseCues: [0, 17.86, 36.14, 51.76, 72.48, 87.28, 107.06, 120.9, 139.84, 153.4, 171.12, 182.44, 197.4],
    streamUrl: "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Mahmoud_Hijazi_%28%D9%85%D8%AD%D9%85%D9%88%D8%AF_%D8%AD%D8%AC%D8%A7%D8%B2%D9%8A%29.mp3",
    description: "Authentic call to prayer in Maqam Rast by Sheikh Mahmoud Hijazi (Egypt) with concluding Post-Azan Du'a.",
  },
  {
    id: "mahmoud-najar",
    name: "Egypt — Mahmoud Mustafa Al-Najjar",
    nameAr: "الشيخ محمود مصطفى النجار",
    reciter: "Sheikh Mahmoud Mustafa Al-Najjar",
    reciterAr: "الشيخ محمود مصطفى النجار",
    origin: "Egypt",
    region: "egypt",
    maqam: "Rast",
    phrasePattern: "standard-12",
    trimStartSec: 1.1,
    trimEndSec: 149.45,
    durationHintSec: 148,
    phraseCues: [0, 4.2, 19.5, 25.9, 38.1, 48.02, 62.6, 70, 94.02, 100.66, 126.32, 139.84],
    streamUrl: "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Mahmud_Mustafa_Al_Najar_%28%D9%85%D8%AD%D9%85%D9%88%D8%AF_%D9%85%D8%B5%D8%B7%D9%81%D9%89_%D8%A7%D9%84%D9%86%D8%AC%D8%A7%D8%B1%29.mp3",
    description: "Authentic call to prayer in Maqam Rast by Sheikh Mahmoud Mustafa Al-Najjar (Egypt).",
  },
  {
    id: "mohamed-tarek",
    name: "Egypt — Mohamed Tarek",
    nameAr: "محمد طارق",
    reciter: "Mohamed Tarek",
    reciterAr: "محمد طارق",
    origin: "Egypt",
    region: "egypt",
    maqam: "Hijaz",
    phrasePattern: "standard-12",
    trimStartSec: 0.0,
    trimEndSec: 150.14,
    durationHintSec: 150,
    phraseCues: [0, 5.12, 17.52, 29.44, 44.08, 57.62, 71.54, 81.62, 104.04, 112.42, 131.8, 139.42],
    streamUrl: "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Mohamed_Tarek_Reciting_Azan.mp3",
    description: "Authentic call to prayer in Maqam Hijaz by Mohamed Tarek (Egypt).",
  },
  {
    id: "rabee-essa",
    name: "Egypt — Rabee Abdul Raheem Essa",
    nameAr: "الشيخ ربيع عبد الرحيم عيسى",
    reciter: "Sheikh Rabee Abdul Raheem Essa",
    reciterAr: "الشيخ ربيع عبد الرحيم عيسى",
    origin: "Egypt",
    region: "egypt",
    maqam: "Bayati",
    isFajrVariant: true,
    phrasePattern: "fajr-14",
    trimStartSec: 2.76,
    trimEndSec: 228.49,
    durationHintSec: 226,
    phraseCues: [0, 10.64, 30.36, 47.5, 65.18, 82.24, 100.02, 116.02, 136.56, 152.3, 171.44, 186.96, 203.22, 217.86],
    streamUrl: "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Rabee_Abdul_Raheem_Essa_%28%D8%B1%D8%A8%D9%8A%D8%B9_%D8%B9%D8%A8%D8%AF_%D8%A7%D9%84%D8%B1%D8%AD%D9%8A%D9%85_%D8%B9%D9%8A%D8%B3%D9%89%29.mp3",
    description: "Authentic Fajr call to prayer including \"As-salatu khayrun minan-nawm\" in Maqam Bayati by Sheikh Rabee Abdul Raheem Essa (Egypt).",
  },
  {
    id: "badee-jadu",
    name: "Egypt — Sheikh Badee Jadu",
    nameAr: "الشيخ بديع جادو",
    reciter: "Sheikh Badee Jadu",
    reciterAr: "الشيخ بديع جادو",
    origin: "Egypt",
    region: "egypt",
    maqam: "Rast",
    phrasePattern: "standard-12",
    trimStartSec: 0.58,
    trimEndSec: 194.93,
    durationHintSec: 194,
    phraseCues: [0, 19.98, 38.74, 56.22, 72.16, 87.92, 104.1, 117.02, 134.18, 149.8, 165.06, 181.52],
    streamUrl: "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Badee_Jadu_3_%28%D8%A8%D8%AF%D9%8A%D8%B9_%D8%AC%D8%A7%D8%AF%D9%88%29.mp3",
    description: "Authentic call to prayer in Maqam Rast by Sheikh Badee Jadu (Egypt).",
  },
  {
    id: "fayz-abdsalam",
    name: "Egypt — Sheikh Fayz Abd Al-Salam",
    nameAr: "الشيخ فايز عبد السلام",
    reciter: "Sheikh Fayz Abd Al-Salam",
    reciterAr: "الشيخ فايز عبد السلام",
    origin: "Egypt",
    region: "egypt",
    maqam: "Rast",
    phrasePattern: "standard-12",
    trimStartSec: 2.06,
    trimEndSec: 88.29,
    durationHintSec: 86,
    phraseCues: [0, 4, 18.32, 26.8, 35.96, 44.12, 53.3, 57.78, 61.78, 66.36, 70.84, 80.64],
    streamUrl: "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Fayz_Abd_Al_Salam_%28%D9%81%D8%A7%D9%8A%D8%B2_%D8%B9%D8%A8%D8%AF_%D8%A7%D9%84%D8%B3%D9%84%D8%A7%D9%85%29.mp3",
    description: "Authentic call to prayer in Maqam Rast by Sheikh Fayz Abd Al-Salam (Egypt).",
  },
  {
    id: "islam-yassen",
    name: "Egypt — Sheikh Islam Yassen",
    nameAr: "الشيخ إسلام ياسين",
    reciter: "Sheikh Islam Yassen",
    reciterAr: "الشيخ إسلام ياسين",
    origin: "Egypt",
    region: "egypt",
    maqam: "Bayati",
    phrasePattern: "standard-12",
    trimStartSec: 1.02,
    trimEndSec: 115.65,
    durationHintSec: 115,
    phraseCues: [0, 9.42, 22.76, 32.72, 43.34, 54.18, 65.54, 73.36, 81.1, 88.48, 96.2, 107.22],
    streamUrl: "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Islam_Yassen_%28%D8%A5%D8%B3%D9%84%D8%A7%D9%85_%D9%8A%D8%A7%D8%B3%D9%8A%D9%86%29.mp3",
    description: "Authentic call to prayer in Maqam Bayati by Sheikh Islam Yassen (Egypt).",
  },
  {
    id: "ahmed-ali-egypt",
    name: "Egypt — Sheikh Ahmed Ali",
    nameAr: "الشيخ أحمد علي — مصر",
    reciter: "Sheikh Ahmed Ali",
    reciterAr: "الشيخ أحمد علي",
    origin: "Cairo, Egypt",
    region: "egypt",
    maqam: "Bayati",
    phrasePattern: "standard-12",
    trimStartSec: 0.0,
    trimEndSec: 200.72,
    durationHintSec: 201,
    phraseCues: [0, 8.28, 28.3, 46.58, 68.32, 87.02, 107.94, 121.32, 140.88, 154.24, 172.04, 179.66],
    streamUrl: "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Ahmad_Ali_2_-_Egypt_%28%D8%A3%D8%AD%D9%85%D8%AF_%D8%B9%D9%84%D9%8A_-_%D9%85%D8%B5%D8%B1%29.mp3",
    description: "High-fidelity call to prayer in Maqam Bayati by Sheikh Ahmed Ali (Cairo, Egypt).",
  },
  {
    id: "alafasy-kuwait",
    name: "Kuwait — Sheikh Mishary Alafasy",
    nameAr: "الشيخ مشاري راشد العفاسي — الكويت",
    reciter: "Sheikh Mishary Rashid Alafasy",
    reciterAr: "الشيخ مشاري راشد العفاسي",
    origin: "Kuwait City, Kuwait",
    region: "gulf",
    maqam: "Rast",
    phrasePattern: "standard-dua-13",
    trimStartSec: 0.28,
    trimEndSec: 251.89,
    durationHintSec: 252,
    phraseCues: [0, 20.38, 39.84, 63.22, 80.8, 102.18, 122.8, 141.4, 161.72, 181.32, 197.4, 215.44, 234.8],
    streamUrl: "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Mishary_Rashid_Alafasy_2_-_Kuwait_%28%D9%85%D8%B4%D8%A7%D8%B1%D9%8A_%D8%B1%D8%A7%D8%B4%D8%AF_%D8%A7%D9%84%D8%B9%D9%81%D8%A7%D8%B3%D9%8A_-_%D8%A7%D9%84%D9%83%D9%88%D9%8A%D8%AA%29.mp3",
    description: "High-fidelity call to prayer in Maqam Rast by Sheikh Mishary Rashid Alafasy (Kuwait City, Kuwait) with concluding Post-Azan Du'a.",
  },
  {
    id: "nasser-qatami",
    name: "Riyadh — Sheikh Nasser Al-Qatami",
    nameAr: "الشيخ ناصر القطامي — الرياض",
    reciter: "Sheikh Nasser Al-Qatami",
    reciterAr: "الشيخ ناصر القطامي",
    origin: "Riyadh, Saudi Arabia",
    region: "gulf",
    maqam: "Hijaz",
    phrasePattern: "standard-12",
    trimStartSec: 1.16,
    trimEndSec: 133.25,
    durationHintSec: 132,
    phraseCues: [0, 13.92, 27.16, 38.46, 48.72, 61.46, 68.28, 78.42, 89.88, 98.98, 110.6, 120.3],
    streamUrl: "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Nasser_Al_Qatami_2_-_Riyadh_%28%D9%86%D8%A7%D8%B5%D8%B1_%D8%A7%D9%84%D9%82%D8%B7%D8%A7%D9%85%D9%8A_-_%D8%A7%D9%84%D8%B1%D9%8A%D8%A7%D8%B6%29.mp3",
    description: "Authentic call to prayer in Maqam Hijaz by Sheikh Nasser Al-Qatami (Riyadh, Saudi Arabia).",
  },
  {
    id: "taha-junayd",
    name: "Bahrain — Sheikh Taha Al-Junayd",
    nameAr: "الشيخ محمد طه الجنيد",
    reciter: "Sheikh Taha Al-Junayd",
    reciterAr: "الشيخ محمد طه الجنيد",
    origin: "Bahrain",
    region: "gulf",
    maqam: "Hijaz",
    phrasePattern: "standard-12",
    trimStartSec: 2.08,
    trimEndSec: 149.69,
    durationHintSec: 148,
    phraseCues: [0, 12.42, 23.68, 36.2, 50.1, 62.26, 77.08, 86.6, 100.64, 111.76, 123.84, 134.76],
    streamUrl: "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Taha_Al_Junayd_%28%D8%B7%D9%87_%D8%A7%D9%84%D8%AC%D9%86%D9%8A%D8%AF%29.mp3",
    description: "Authentic call to prayer in Maqam Hijaz by Sheikh Taha Al-Junayd (Bahrain).",
  },
  {
    id: "ahmad-nafees",
    name: "Kuwait — Sheikh Ahmad Al-Nafees",
    nameAr: "الشيخ أحمد النفيس — الكويت",
    reciter: "Sheikh Ahmad Al-Nafees",
    reciterAr: "الشيخ أحمد النفيس",
    origin: "Kuwait",
    region: "gulf",
    maqam: "Bayati",
    phrasePattern: "standard-12",
    trimStartSec: 0.38,
    trimEndSec: 205.15,
    durationHintSec: 205,
    phraseCues: [0, 18.44, 36.98, 52.94, 68.9, 83.46, 98.62, 115.48, 134.32, 152.46, 169.66, 187.88],
    streamUrl: "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Ahmad_Al_Nafees_%28%D8%A3%D8%AD%D9%85%D8%AF_%D8%A7%D9%84%D9%86%D9%81%D9%8A%D8%B3%29.mp3",
    description: "Authentic call to prayer in Maqam Bayati by Sheikh Ahmad Al-Nafees (Kuwait).",
  },
  {
    id: "ahmad-trabulsi",
    name: "Kuwait — Sheikh Ahmad Al-Trabulsi",
    nameAr: "الشيخ أحمد الطرابلسي",
    reciter: "Sheikh Ahmad Al-Trabulsi",
    reciterAr: "الشيخ أحمد الطرابلسي",
    origin: "Kuwait",
    region: "gulf",
    maqam: "Hijaz",
    phrasePattern: "standard-12",
    trimStartSec: 0.38,
    trimEndSec: 251.17,
    durationHintSec: 251,
    phraseCues: [0, 13.72, 33.66, 48.76, 71.54, 89.4, 113.58, 128.68, 162.8, 182.8, 215.12, 236.14],
    streamUrl: "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Ahmd_At-Trablsy_4_%28%D8%A3%D8%AD%D9%85%D8%AF_%D8%A7%D9%84%D8%B7%D8%B1%D8%A7%D8%A8%D9%84%D8%B3%D9%8A%29.mp3",
    description: "Authentic call to prayer in Maqam Hijaz by Sheikh Ahmad Al-Trabulsi (Kuwait).",
  },
  {
    id: "abdul-majid-surehi",
    name: "Madinah — Abdul Majid Al-Surehi",
    nameAr: "الشيخ عبد المجيد السريحي",
    reciter: "Sheikh Abdul Majid Al-Surehi",
    reciterAr: "الشيخ عبد المجيد السريحي",
    origin: "Madinah, Saudi Arabia",
    region: "gulf",
    maqam: "Bayati",
    phrasePattern: "standard-12",
    trimStartSec: 0.0,
    trimEndSec: 207.51,
    durationHintSec: 208,
    phraseCues: [0, 18.44, 37.5, 54.78, 74.24, 89.58, 106.34, 122.1, 141.16, 158.5, 176.54, 191.5],
    streamUrl: "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Abdul_Majid_Al_Surehi_3_%28%D8%B9%D8%A8%D8%AF%D8%A7%D9%84%D9%85%D8%AC%D9%8A%D8%AF_%D8%A7%D9%84%D8%B3%D8%B1%D9%8A%D8%AD%D9%8A%29.mp3",
    description: "Authentic call to prayer in Maqam Bayati by Sheikh Abdul Majid Al-Surehi (Madinah, Saudi Arabia).",
  },
  {
    id: "hamdan-maleke",
    name: "Najran — Hamdan Al-Maliki",
    nameAr: "الشيخ حمدان الملكي — نجران",
    reciter: "Sheikh Hamdan Al-Maliki",
    reciterAr: "الشيخ حمدان الملكي",
    origin: "Najran, Saudi Arabia",
    region: "gulf",
    maqam: "Bayati",
    phrasePattern: "standard-12",
    trimStartSec: 3.52,
    trimEndSec: 264.43,
    durationHintSec: 261,
    phraseCues: [0, 18.28, 35.92, 55.58, 82.28, 102.4, 128.96, 152.86, 180.92, 203.24, 227.44, 243.88],
    streamUrl: "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Hamdan_Al_Maleke_-_Najran_Saudi_Arabia_%28%D8%AD%D9%85%D8%AF%D8%A7%D9%86_%D8%A7%D9%84%D9%85%D9%84%D9%83%D9%8A_-_%D9%86%D8%AC%D8%B1%D8%A7%D9%86_%D8%A7%D9%84%D8%B3%D8%B9%D9%88%D8%AF%D9%8A%D8%A9%29.mp3",
    description: "Authentic call to prayer in Maqam Bayati by Sheikh Hamdan Al-Maliki (Najran, Saudi Arabia).",
  },
  {
    id: "hassan-khalfan",
    name: "Qatar — Sheikh Hassan Khalfan",
    nameAr: "الشيخ حسن خلفان — قطر",
    reciter: "Sheikh Hassan Khalfan",
    reciterAr: "الشيخ حسن خلفان",
    origin: "Qatar",
    region: "gulf",
    maqam: "Hijaz",
    phrasePattern: "standard-12",
    trimStartSec: 0.66,
    trimEndSec: 175.67,
    durationHintSec: 175,
    phraseCues: [0, 6.96, 24.18, 33.5, 50.62, 59.8, 78.76, 93.94, 112.42, 127.64, 145.52, 161.9],
    streamUrl: "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Hassan_Khalfan_-_Qatar_%28%D8%AD%D8%B3%D9%86_%D8%AE%D9%84%D9%81%D8%A7%D9%86_-_%D9%82%D8%B7%D8%B1%29.mp3",
    description: "Authentic call to prayer in Maqam Hijaz by Sheikh Hassan Khalfan (Qatar).",
  },
  {
    id: "yasser-hawre",
    name: "Qatar — Yasser Al-Hawri",
    nameAr: "الشيخ ياسر عبد الله الهوري — قطر",
    reciter: "Sheikh Yasser Al-Hawri",
    reciterAr: "الشيخ ياسر عبد الله الهوري",
    origin: "Qatar",
    region: "gulf",
    maqam: "Bayati",
    phrasePattern: "standard-12",
    trimStartSec: 2.34,
    trimEndSec: 159.53,
    durationHintSec: 157,
    phraseCues: [0, 7.84, 20.14, 32.92, 50.44, 63.78, 78.94, 92.74, 105.94, 119.6, 134.5, 145.6],
    streamUrl: "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Yasser_Abdu_Allah_Al_Hawre_-_Qatar_%28%D9%8A%D8%A7%D8%B3%D8%B1_%D8%B9%D8%A8%D8%AF%D8%A7%D9%84%D9%84%D9%87_%D8%A7%D9%84%D9%87%D9%88%D8%B1%D9%8A_-_%D9%82%D8%B7%D8%B1%29.mp3",
    description: "Authentic call to prayer in Maqam Bayati by Sheikh Yasser Al-Hawri (Qatar).",
  },
  {
    id: "abdul-wali-arkani",
    name: "Fajr — Abdul Wali Al-Arkani",
    nameAr: "أذان الفجر — الشيخ عبد الولي الأركاني",
    reciter: "Sheikh Abdul Wali Al-Arkani",
    reciterAr: "الشيخ عبد الولي الأركاني",
    origin: "Saudi Arabia",
    region: "fajr",
    maqam: "Hijaz",
    isFajrVariant: true,
    phrasePattern: "fajr-14",
    trimStartSec: 2.2,
    trimEndSec: 157.81,
    durationHintSec: 156,
    phraseCues: [0, 7.14, 19.46, 32.1, 44.64, 55.3, 69.56, 78.14, 89.64, 98.52, 110.46, 120, 131.38, 142.98],
    streamUrl: "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Abdul_Wali_Al_Arkani_%28%D8%B9%D8%A8%D8%AF%D8%A7%D9%84%D9%88%D9%84%D9%8A_%D8%A7%D9%84%D8%A3%D8%B1%D9%83%D8%A7%D9%86%D9%8A%29.mp3",
    description: "Authentic Fajr call to prayer in Maqam Hijaz by Sheikh Abdul Wali Al-Arkani (Saudi Arabia).",
  },
  {
    id: "fawaz-dumane",
    name: "Saudi Arabia — Fawaz Al-Dumani",
    nameAr: "الشيخ فواز فرحان الدماني",
    reciter: "Sheikh Fawaz Farhan Al-Dumani",
    reciterAr: "الشيخ فواز فرحان الدماني",
    origin: "Saudi Arabia",
    region: "gulf",
    maqam: "Hijaz",
    phrasePattern: "standard-12",
    trimStartSec: 0.34,
    trimEndSec: 146.41,
    durationHintSec: 146,
    phraseCues: [0, 7.26, 22.44, 34.6, 49.74, 62.86, 77.44, 86.3, 98.64, 106.98, 120.4, 133.96],
    streamUrl: "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Fawaz_Farhan_Al_Dumane_%28%D9%81%D9%88%D8%A7%D8%B2_%D9%81%D8%B1%D8%AD%D8%A7%D9%86_%D8%A7%D9%84%D8%AF%D9%85%D8%A7%D9%86%D9%8A%29.mp3",
    description: "Authentic call to prayer in Maqam Hijaz by Sheikh Fawaz Farhan Al-Dumani (Saudi Arabia).",
  },
  {
    id: "gharm-bishi",
    name: "Saudi Arabia — Gharm Al-Bishi",
    nameAr: "الشيخ غرم البيشي",
    reciter: "Sheikh Gharm Al-Bishi",
    reciterAr: "الشيخ غرم البيشي",
    origin: "Saudi Arabia",
    region: "gulf",
    maqam: "Hijaz",
    phrasePattern: "standard-dua-13",
    trimStartSec: 0.84,
    trimEndSec: 182.69,
    durationHintSec: 182,
    phraseCues: [0, 16.96, 32.4, 46.04, 58.94, 72.42, 85.26, 101.34, 115.06, 128.94, 143.92, 154.96, 169.38],
    streamUrl: "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Gharm_Al_Bishi_%28%D8%BA%D8%B1%D9%85_%D8%A7%D9%84%D8%A8%D9%8A%D8%B4%D9%8A%29.mp3",
    description: "Authentic call to prayer in Maqam Hijaz by Sheikh Gharm Al-Bishi (Saudi Arabia) with concluding Post-Azan Du'a.",
  },
  {
    id: "ghazi-saadoun",
    name: "Saudi Arabia — Ghazi Al-Saadoun",
    nameAr: "الشيخ غازي السعدون",
    reciter: "Sheikh Ghazi Al-Saadoun",
    reciterAr: "الشيخ غازي السعدون",
    origin: "Saudi Arabia",
    region: "gulf",
    maqam: "Bayati",
    phrasePattern: "standard-12",
    trimStartSec: 0.26,
    trimEndSec: 216.99,
    durationHintSec: 217,
    phraseCues: [0, 9.78, 30.5, 43.4, 58.52, 79.88, 102.32, 122.4, 138.4, 159.7, 182.26, 200],
    streamUrl: "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Ghazi_Al_Saadoun_%28%D8%BA%D8%A7%D8%B2%D9%8A_%D8%A7%D9%84%D8%B3%D8%B9%D8%AF%D9%88%D9%86%29.mp3",
    description: "Authentic call to prayer in Maqam Bayati by Sheikh Ghazi Al-Saadoun (Saudi Arabia).",
  },
  {
    id: "majid-zamel",
    name: "Fajr — Majid Al-Zamel",
    nameAr: "أذان الفجر — الشيخ ماجد الزامل",
    reciter: "Sheikh Majid Al-Zamel",
    reciterAr: "الشيخ ماجد الزامل",
    origin: "Saudi Arabia",
    region: "fajr",
    maqam: "Hijaz",
    isFajrVariant: true,
    phrasePattern: "fajr-14",
    trimStartSec: 0.0,
    trimEndSec: 172.03,
    durationHintSec: 172,
    phraseCues: [0, 14.22, 27.14, 41.92, 55.9, 69.1, 83.02, 94.42, 106.16, 116.6, 128.92, 140.38, 149.7, 160.5],
    streamUrl: "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Majid_Al_Zamel_%28%D9%85%D8%A7%D8%AC%D8%AF_%D8%A7%D9%84%D8%B2%D8%A7%D9%85%D9%84%29.mp3",
    description: "Authentic Fajr call to prayer in Maqam Hijaz by Sheikh Majid Al-Zamel (Saudi Arabia).",
  },
  {
    id: "mansur-zahrani",
    name: "Saudi Arabia — Mansur Al-Zahrani",
    nameAr: "الشيخ منصور الزهراني",
    reciter: "Sheikh Mansur Al-Zahrani",
    reciterAr: "الشيخ منصور الزهراني",
    origin: "Saudi Arabia",
    region: "gulf",
    maqam: "Hijaz",
    isFajrVariant: true,
    phrasePattern: "fajr-split-takbir-15",
    trimStartSec: 0.66,
    trimEndSec: 182.71,
    durationHintSec: 182,
    phraseCues: [0, 12, 22.86, 34.56, 46.88, 59.18, 70.34, 82.92, 96.4, 109.24, 124.26, 136.58, 149.38, 158.38, 168.44],
    streamUrl: "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Mansur_Al_Zahrane_%28%D9%85%D9%86%D8%B5%D9%88%D8%B1_%D8%A7%D9%84%D8%B2%D9%87%D8%B1%D8%A7%D9%86%D9%8A%29.mp3",
    description: "Authentic Fajr call to prayer including \"As-salatu khayrun minan-nawm\" in Maqam Hijaz by Sheikh Mansur Al-Zahrani (Saudi Arabia).",
  },
  {
    id: "muhammad-zahid",
    name: "Saudi Arabia — Muhammad Al-Zahid",
    nameAr: "الشيخ محمد الزاهد",
    reciter: "Sheikh Muhammad Al-Zahid",
    reciterAr: "الشيخ محمد الزاهد",
    origin: "Saudi Arabia",
    region: "gulf",
    maqam: "Hijaz",
    phrasePattern: "standard-12",
    trimStartSec: 0.0,
    trimEndSec: 240.11,
    durationHintSec: 240,
    phraseCues: [0, 15.36, 30.72, 50.78, 70.56, 90.9, 108.72, 133.64, 161.8, 187.94, 213.86, 227.06],
    streamUrl: "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Muhammad_Al_Zahid_%28%D9%85%D8%AD%D9%85%D8%AF_%D8%A7%D9%84%D8%B2%D8%A7%D9%87%D8%AF%29.mp3",
    description: "Authentic call to prayer in Maqam Hijaz by Sheikh Muhammad Al-Zahid (Saudi Arabia).",
  },
  {
    id: "nasser-obaid",
    name: "Saudi Arabia — Nasser Al-Obaid",
    nameAr: "الشيخ ناصر العبيد",
    reciter: "Sheikh Nasser Al-Obaid",
    reciterAr: "الشيخ ناصر العبيد",
    origin: "Saudi Arabia",
    region: "gulf",
    maqam: "Hijaz",
    phrasePattern: "standard-12",
    trimStartSec: 0.4,
    trimEndSec: 161.39,
    durationHintSec: 161,
    phraseCues: [0, 10.84, 24.4, 40.38, 55.84, 68.4, 84.68, 98.16, 110.52, 118.6, 133.64, 146.64],
    streamUrl: "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Nasser_Al_Obaid_2_%28%D9%86%D8%A7%D8%B5%D8%B1_%D8%A7%D9%84%D8%B9%D8%A8%D9%8A%D8%AF%29.mp3",
    description: "Authentic call to prayer in Maqam Hijaz by Sheikh Nasser Al-Obaid (Saudi Arabia).",
  },
  {
    id: "ibraheem-jabar",
    name: "Saudi Arabia — Sheikh Ibrahim Jabar",
    nameAr: "الشيخ إبراهيم جابر",
    reciter: "Sheikh Ibrahim Jabar",
    reciterAr: "الشيخ إبراهيم جابر",
    origin: "Saudi Arabia",
    region: "gulf",
    maqam: "Bayati",
    phrasePattern: "standard-12",
    trimStartSec: 0.26,
    trimEndSec: 218.11,
    durationHintSec: 218,
    phraseCues: [0, 14, 34.24, 51.48, 70.92, 86.88, 106.5, 123.42, 148.6, 163.38, 187, 199.78],
    streamUrl: "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Ibraheem_Jabar_2_%28%D8%A5%D8%A8%D8%B1%D8%A7%D9%87%D9%8A%D9%85_%D8%AC%D8%A7%D8%A8%D8%B1%29.mp3",
    description: "Authentic call to prayer in Maqam Bayati by Sheikh Ibrahim Jabar (Saudi Arabia).",
  },
  {
    id: "wadi-yamani",
    name: "Yemen — Sheikh Wadih Al-Yamani",
    nameAr: "الشيخ وديع اليمني",
    reciter: "Sheikh Wadih Al-Yamani",
    reciterAr: "الشيخ وديع اليمني",
    origin: "Yemen",
    region: "gulf",
    maqam: "Hijaz",
    phrasePattern: "standard-12",
    trimStartSec: 0.0,
    trimEndSec: 197.51,
    durationHintSec: 198,
    phraseCues: [0, 20.08, 37.82, 55.24, 72.16, 87.98, 104.44, 119.46, 136.02, 150.26, 167.18, 182.04],
    streamUrl: "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Wadi_Al_Yamani_%28%D9%88%D8%AF%D9%8A%D8%B9_%D8%A7%D9%84%D9%8A%D9%85%D9%86%D9%8A%29.mp3",
    description: "Authentic call to prayer in Maqam Hijaz by Sheikh Wadih Al-Yamani (Yemen).",
  },
  {
    id: "abdulrahman-arake",
    name: "Iraq — Abdulrahman Al-Iraqi",
    nameAr: "الشيخ عبد الرحمن العراقي",
    reciter: "Sheikh Abdulrahman Al-Iraqi",
    reciterAr: "الشيخ عبد الرحمن العراقي",
    origin: "Iraq",
    region: "levant",
    maqam: "Bayati",
    phrasePattern: "standard-12",
    trimStartSec: 0.18,
    trimEndSec: 237.07,
    durationHintSec: 237,
    phraseCues: [0, 11.46, 26, 42.28, 63.42, 81.26, 103.2, 121.18, 146.26, 167.46, 194.92, 219.16],
    streamUrl: "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Abdul_Rahman_Al_Arake_2_%28%D8%B9%D8%A8%D8%AF%D8%A7%D9%84%D8%B1%D8%AD%D9%85%D9%86_%D8%A7%D9%84%D8%B9%D8%B1%D8%A7%D9%82%D9%8A%29.mp3",
    description: "Authentic call to prayer in Maqam Bayati by Sheikh Abdulrahman Al-Iraqi (Iraq).",
  },
  {
    id: "ihssan-dulayme",
    name: "Iraq — Ihsan Hamed Al-Dulaimi",
    nameAr: "الشيخ إحسان حامد الدليمي",
    reciter: "Sheikh Ihsan Hamed Al-Dulaimi",
    reciterAr: "الشيخ إحسان حامد الدليمي",
    origin: "Iraq",
    region: "levant",
    maqam: "Saba",
    phrasePattern: "standard-12",
    trimStartSec: 0.5,
    trimEndSec: 213.26,
    durationHintSec: 213,
    phraseCues: [0, 18.14, 35.58, 51.06, 69.98, 88.16, 106, 124.86, 143.08, 163.64, 181.1, 197.82],
    streamUrl: "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Ihssan_Hamed_Al_Dulayme_%28%D8%A5%D8%AD%D8%B3%D8%A7%D9%86_%D8%AD%D8%A7%D9%85%D8%AF_%D8%A7%D9%84%D8%AF%D9%84%D9%8A%D9%85%D9%8A%29.mp3",
    description: "Authentic call to prayer in Maqam Saba by Sheikh Ihsan Hamed Al-Dulaimi (Iraq).",
  },
  {
    id: "issa-hajlawe",
    name: "Iraq — Sheikh Issa Al-Hajlawi",
    nameAr: "الشيخ عيسى الهجلاوي",
    reciter: "Sheikh Issa Al-Hajlawi",
    reciterAr: "الشيخ عيسى الهجلاوي",
    origin: "Iraq",
    region: "levant",
    maqam: "Saba",
    phrasePattern: "maliki-11",
    trimStartSec: 0.0,
    trimEndSec: 143.52,
    durationHintSec: 144,
    phraseCues: [0, 16.12, 30.46, 47.1, 60.8, 76.26, 83.12, 96.66, 104.16, 118.7, 133.24],
    streamUrl: "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Issa_Al_Hajlawe_%28%D8%B9%D9%8A%D8%B3%D9%89_%D8%A7%D9%84%D9%87%D8%AC%D9%84%D8%A7%D9%88%D9%8A%29.mp3",
    description: "Authentic call to prayer in Maqam Saba by Sheikh Issa Al-Hajlawi (Iraq).",
  },
  {
    id: "albani-jordan",
    name: "Jordan — Sheikh Al-Albani",
    nameAr: "الشيخ محمد ناصر الدين الألباني",
    reciter: "Sheikh Muhammad Nasiruddin al-Albani",
    reciterAr: "الشيخ محمد ناصر الدين الألباني",
    origin: "Amman, Jordan",
    region: "levant",
    maqam: "Bayati",
    phrasePattern: "standard-12",
    trimStartSec: 0.0,
    trimEndSec: 79.54,
    durationHintSec: 80,
    phraseCues: [0, 6.26, 12.28, 20.22, 29.02, 36.36, 44.46, 50.04, 56.3, 61.4, 66.78, 72.16],
    streamUrl: "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Muhammad_Nasser_Al_Dine_Al_Albane_-_Jordan_%28%D9%85%D8%AD%D9%85%D8%AF_%D9%86%D8%A7%D8%B5%D8%B1_%D8%A7%D9%84%D8%AF%D9%8A%D9%86_%D8%A7%D9%84%D8%A3%D9%84%D8%A8%D8%A7%D9%86%D9%8A_-_%D8%A7%D9%84%D8%A3%D8%B1%D8%AF%D9%86%29.mp3",
    description: "Authentic call to prayer in Maqam Bayati by Sheikh Muhammad Nasiruddin al-Albani (Amman, Jordan).",
  },
  {
    id: "hamza-majale",
    name: "Jordan — Sheikh Hamza Al-Majali",
    nameAr: "الشيخ حمزة المجالي",
    reciter: "Sheikh Hamza Al-Majali",
    reciterAr: "الشيخ حمزة المجالي",
    origin: "Jordan",
    region: "levant",
    maqam: "Hijaz",
    phrasePattern: "standard-12",
    trimStartSec: 0.0,
    trimEndSec: 174.71,
    durationHintSec: 175,
    phraseCues: [0, 16.78, 32.68, 46.86, 63.1, 80.84, 97.84, 109.94, 123.24, 137.2, 152.96, 163.6],
    streamUrl: "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Hamza_Al_Majale_%28%D8%AD%D9%85%D8%B2%D8%A9_%D8%A7%D9%84%D9%85%D8%AC%D8%A7%D9%84%D9%8A%29.mp3",
    description: "Authentic call to prayer in Maqam Hijaz by Sheikh Hamza Al-Majali (Jordan).",
  },
  {
    id: "samer-sagher",
    name: "Levant — Samer Al-Sagher",
    nameAr: "الشيخ سامر الصغير",
    reciter: "Sheikh Samer Al-Sagher",
    reciterAr: "الشيخ سامر الصغير",
    origin: "Levant",
    region: "levant",
    maqam: "Bayati",
    phrasePattern: "standard-12",
    trimStartSec: 0.0,
    trimEndSec: 189.75,
    durationHintSec: 190,
    phraseCues: [0, 7.12, 23.74, 35.8, 59.86, 75.2, 97.98, 111.14, 134.02, 144.98, 167.06, 178.32],
    streamUrl: "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Samer_Al_Sagher_%28%D8%B3%D8%A7%D9%85%D8%B1_%D8%A7%D9%84%D8%B5%D8%BA%D9%8A%D8%B1%29.mp3",
    description: "Authentic call to prayer in Maqam Bayati by Sheikh Samer Al-Sagher (Levant).",
  },
  {
    id: "ezzedine-amarna",
    name: "Palestine — Sheikh Ezzedine Amarna",
    nameAr: "الشيخ عز الدين عمارنة",
    reciter: "Sheikh Ezzedine Amarna",
    reciterAr: "الشيخ عز الدين عمارنة",
    origin: "Palestine",
    region: "levant",
    maqam: "Saba",
    isFajrVariant: true,
    phrasePattern: "fajr-14",
    trimStartSec: 2.2,
    trimEndSec: 239.15,
    durationHintSec: 237,
    phraseCues: [0, 9.12, 28.94, 46.44, 64.52, 82.92, 104.1, 120.78, 142.28, 153.16, 175.06, 189.46, 205.2, 222.3],
    streamUrl: "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Ezzedine_Amarna_%28%D8%B9%D8%B2_%D8%A7%D9%84%D8%AF%D9%8A%D9%86_%D8%B9%D9%85%D8%A7%D8%B1%D9%86%D8%A9%29.mp3",
    description: "Authentic Fajr call to prayer including \"As-salatu khayrun minan-nawm\" in Maqam Saba by Sheikh Ezzedine Amarna (Palestine).",
  },
  {
    id: "ahmed-kourdi",
    name: "Syria — Sheikh Ahmed Al-Kurdi",
    nameAr: "الشيخ أحمد الكردي",
    reciter: "Sheikh Ahmed Al-Kurdi",
    reciterAr: "الشيخ أحمد الكردي",
    origin: "Syria",
    region: "levant",
    maqam: "Hijaz",
    phrasePattern: "standard-12",
    trimStartSec: 0.0,
    trimEndSec: 197.46,
    durationHintSec: 197,
    phraseCues: [0, 17.24, 37.1, 51.7, 67.24, 84.02, 102.66, 116.6, 134.5, 148.78, 165.38, 182.32],
    streamUrl: "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Ahmed_El_Kourdi_%28%D8%A3%D8%AD%D9%85%D8%AF_%D8%A7%D9%84%D9%83%D8%B1%D8%AF%D9%8A%29.mp3",
    description: "Authentic call to prayer in Maqam Hijaz by Sheikh Ahmed Al-Kurdi (Syria).",
  },
  {
    id: "riad-djazairi",
    name: "Algeria — Sheikh Riad Al-Djazairi",
    nameAr: "الشيخ رياض الجزائري — الجزائر",
    reciter: "Sheikh Riad Al-Djazairi",
    reciterAr: "الشيخ رياض الجزائري",
    origin: "Algeria",
    region: "global",
    maqam: "Hijaz",
    phrasePattern: "maliki-11",
    trimStartSec: 1.38,
    trimEndSec: 178.97,
    durationHintSec: 178,
    phraseCues: [0, 13.34, 27.3, 45.02, 61.16, 79.86, 93.58, 117.62, 130.74, 153.26, 164.28],
    streamUrl: "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Riad_Al_Djazairi_-_Algeria_%28%D8%B1%D9%8A%D8%A7%D8%B6_%D8%A7%D9%84%D8%AC%D8%B2%D8%A7%D8%A6%D8%B1%D9%8A_-_%D8%A7%D9%84%D8%AC%D8%B2%D8%A7%D8%A6%D8%B1%29.mp3",
    description: "Authentic call to prayer in Maqam Hijaz by Sheikh Riad Al-Djazairi (Algeria).",
  },
  {
    id: "kamal-marush",
    name: "Morocco — Kamal Al-Marush",
    nameAr: "الشيخ كمال محمد المرعوش — المغرب",
    reciter: "Sheikh Kamal Al-Marush",
    reciterAr: "الشيخ كمال محمد المرعوش",
    origin: "Morocco",
    region: "global",
    maqam: "Hijaz",
    phrasePattern: "standard-12",
    trimStartSec: 1.86,
    trimEndSec: 137.53,
    durationHintSec: 136,
    phraseCues: [0, 11.32, 23.64, 37.14, 51, 62.3, 76.62, 83.8, 94.42, 101.58, 112.42, 124.56],
    streamUrl: "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Kamal_Muhammad_Al_Marush_2_-_Morocco_%28%D9%83%D9%85%D8%A7%D9%84_%D9%85%D8%AD%D9%85%D8%AF_%D8%A7%D9%84%D9%85%D8%B1%D8%B9%D9%88%D8%B4_-_%D8%A7%D9%84%D9%85%D8%BA%D8%B1%D8%A8%29.mp3",
    description: "Authentic call to prayer in Maqam Hijaz by Sheikh Kamal Al-Marush (Morocco).",
  },
  {
    id: "anuar-duman-turkey",
    name: "Turkey — Anuar Duman",
    nameAr: "أنور دومان — تركيا",
    reciter: "Anuar Duman",
    reciterAr: "أنور دومان",
    origin: "Istanbul, Turkey",
    region: "global",
    maqam: "Saba",
    phrasePattern: "standard-12",
    trimStartSec: 0.42,
    trimEndSec: 294.53,
    durationHintSec: 294,
    phraseCues: [0, 11.62, 41.46, 66.54, 92.5, 119.56, 146.12, 174.96, 203.44, 230.64, 256.04, 274.76],
    streamUrl: "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Anuar_Duman_-_Turkey_%28%D8%A3%D9%86%D9%88%D8%A7%D8%B1_%D8%AF%D9%88%D9%85%D8%A7%D9%86_-_%D8%AA%D8%B1%D9%83%D9%8A%D8%A7%29.mp3",
    description: "Authentic call to prayer in Maqam Saba by Anuar Duman (Istanbul, Turkey).",
  },
  {
    id: "fajr-ibraheem-abu-raheq",
    name: "Fajr — Sheikh Ibrahim Abu Raheq",
    nameAr: "إبراهيم جبر أبو رحيق — أذان الفجر",
    reciter: "Sheikh Ibrahim Jabr Abu Raheq",
    reciterAr: "الشيخ إبراهيم جبر أبو رحيق",
    origin: "Levant",
    region: "fajr",
    maqam: "Bayati",
    isFajrVariant: true,
    phrasePattern: "fajr-14",
    trimStartSec: 0.32,
    trimEndSec: 291.01,
    durationHintSec: 291,
    phraseCues: [0, 13, 37.1, 53.58, 76.66, 94.3, 120.76, 135.68, 169.2, 181.82, 216.02, 231.04, 249.02, 271.86],
    streamUrl: "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Ibraheem_Jabr_Abu_Raheq_-_Fajr_%28%D8%A5%D8%A8%D8%B1%D8%A7%D9%87%D9%8A%D9%85_%D8%AC%D8%A8%D8%B1_%D8%A3%D8%A8%D9%88_%D8%B1%D8%AD%D9%8A%D9%82_-_%D8%A7%D9%84%D9%81%D8%AC%D8%B1%29.mp3",
    description: "Authentic Fajr call including \"As-salatu khayrun minan-nawm\" by Sheikh Ibrahim Jabr Abu Raheq (Levant).",
  },
  {
    id: "fajr-yaseen-aassaf",
    name: "Fajr — Sheikh Yaseen Al-Aassaf",
    nameAr: "ياسين العساف — فجر العراق",
    reciter: "Sheikh Yaseen Al-Aassaf",
    reciterAr: "الشيخ ياسين العساف",
    origin: "Iraq",
    region: "fajr",
    maqam: "Saba",
    isFajrVariant: true,
    phrasePattern: "fajr-14",
    trimStartSec: 0.38,
    trimEndSec: 215.07,
    durationHintSec: 215,
    phraseCues: [0, 18.48, 35.68, 55, 74.08, 91.68, 110.54, 128.52, 146.08, 160.9, 176.56, 186.12, 196.38, 204.86],
    streamUrl: "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Yaseen_Al_Aassaf_2_-_Fajr_Iraq_%28%D9%8A%D8%A7%D8%B3%D9%8A%D9%86_%D8%A7%D9%84%D8%A3%D8%B3%D9%81_-_%D9%81%D8%AC%D8%B1_%D8%A7%D9%84%D8%B9%D8%B1%D8%A7%D9%82%29.mp3",
    description: "Authentic Fajr call including \"As-salatu khayrun minan-nawm\" by Sheikh Yaseen Al-Aassaf (Iraq).",
  },
];

const PHRASE_TAKBIR_PAIR: AzanPhrase = {
  arabic: 'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ',
  transliteration: 'Allahu Akbar, Allahu Akbar',
  english: 'Allah is the Greatest, Allah is the Greatest',
  weight: 1.15,
};

const PHRASE_TAKBIR_SINGLE: AzanPhrase = {
  arabic: 'اللَّهُ أَكْبَرُ',
  transliteration: 'Allahu Akbar',
  english: 'Allah is the Greatest',
  weight: 0.9,
};

const PHRASE_SHAHADA_ALLAH: AzanPhrase = {
  arabic: 'أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا اللَّهُ',
  transliteration: 'Ashhadu an la ilaha illallah',
  english: 'I bear witness that there is no deity except Allah',
  weight: 1.3,
};

const PHRASE_SHAHADA_RASUL: AzanPhrase = {
  arabic: 'أَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ',
  transliteration: 'Ashhadu anna Muhammadan Rasulullah',
  english: 'I bear witness that Muhammad is the Messenger of Allah',
  weight: 1.4,
};

const PHRASE_HAYYA_SALAH: AzanPhrase = {
  arabic: 'حَيَّ عَلَى الصَّلَاةِ',
  transliteration: 'Hayya ala as-Salah',
  english: 'Hasten to prayer',
  weight: 1.1,
};

const PHRASE_HAYYA_FALAH: AzanPhrase = {
  arabic: 'حَيَّ عَلَى الْفَلَاحِ',
  transliteration: 'Hayya ala al-Falah',
  english: 'Hasten to success',
  weight: 1.1,
};

const PHRASE_FAJR_TATHWEEB: AzanPhrase = {
  arabic: 'الصَّلَاةُ خَيْرٌ مِنَ النَّوْمِ',
  transliteration: 'As-salatu khayrun minan-nawm',
  english: 'Prayer is better than sleep',
  weight: 1.25,
};

const PHRASE_TAKBIR_CLOSING_PAIR: AzanPhrase = {
  arabic: 'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ',
  transliteration: 'Allahu Akbar, Allahu Akbar',
  english: 'Allah is the Greatest, Allah is the Greatest',
  weight: 1.0,
};

const PHRASE_TAHLIL: AzanPhrase = {
  arabic: 'لَا إِلَٰهَ إِلَّا اللَّهُ',
  transliteration: 'La ilaha illallah',
  english: 'There is no deity except Allah',
  weight: 1.25,
};

const PHRASE_POST_AZAN_DUA_STANDARD: AzanPhrase = {
  arabic:
    'اللَّهُمَّ رَبَّ هَٰذِهِ الدَّعْوَةِ التَّامَّةِ، وَالصَّلَاةِ الْقَائِمَةِ، آتِ مُحَمَّدًا الْوَسِيلَةَ وَالْفَضِيلَةَ، وَابْعَثْهُ مَقَامًا مَحْمُودًا الَّذِي وَعَدْتَهُ',
  transliteration:
    "Allahumma Rabba hadhihi ad-da'wati at-tammah, was-salati al-qa'imah, ati Muhammadan al-wasilata wal-fadilah, wab'ath-hu maqaman mahmudan alladhi wa'adtah",
  english:
    'O Allah, Lord of this perfect call and established prayer, grant Muhammad al-Wasilah (the highest station in Paradise) and virtue, and raise him to the praised station that You have promised him.',
  weight: 1.6,
  isPostDua: true,
};

const PHRASE_POST_AZAN_DUA_ALLAHUMMA: AzanPhrase = {
  arabic:
    'اللَّهُمَّ رَبَّ هَٰذِهِ الدَّعْوَةِ التَّامَّةِ، وَالصَّلَاةِ الْقَائِمَةِ، آتِ مُحَمَّدًا الْوَسِيلَةَ وَالْفَضِيلَةَ، وَابْعَثْهُ اللَّهُمَّ الْمَقَامَ الْمَحْمُودَ الَّذِي وَعَدْتَهُ',
  transliteration:
    "Allahumma Rabba hadhihi ad-da'wati at-tammah, was-salati al-qa'imah, ati Muhammadan al-wasilata wal-fadilah, wab'ath-hu Allahumma al-maqama al-mahmuda alladhi wa'adtah",
  english:
    'O Allah, Lord of this perfect call and established prayer, grant Muhammad al-Wasilah (the highest station in Paradise) and virtue, and raise him, O Allah, to the praised station that You have promised him.',
  weight: 1.6,
  isPostDua: true,
};

export const STANDARD_AZAN_PHRASES: AzanPhrase[] = [
  PHRASE_TAKBIR_PAIR,
  PHRASE_TAKBIR_PAIR,
  PHRASE_SHAHADA_ALLAH,
  PHRASE_SHAHADA_ALLAH,
  PHRASE_SHAHADA_RASUL,
  PHRASE_SHAHADA_RASUL,
  PHRASE_HAYYA_SALAH,
  PHRASE_HAYYA_SALAH,
  PHRASE_HAYYA_FALAH,
  PHRASE_HAYYA_FALAH,
  PHRASE_TAKBIR_CLOSING_PAIR,
  PHRASE_TAHLIL,
];

export const MALIKI_AZAN_PHRASES: AzanPhrase[] = [
  PHRASE_TAKBIR_PAIR,
  PHRASE_SHAHADA_ALLAH,
  PHRASE_SHAHADA_ALLAH,
  PHRASE_SHAHADA_RASUL,
  PHRASE_SHAHADA_RASUL,
  PHRASE_HAYYA_SALAH,
  PHRASE_HAYYA_SALAH,
  PHRASE_HAYYA_FALAH,
  PHRASE_HAYYA_FALAH,
  PHRASE_TAKBIR_CLOSING_PAIR,
  PHRASE_TAHLIL,
];

export const STANDARD_DUA_AZAN_PHRASES: AzanPhrase[] = [
  ...STANDARD_AZAN_PHRASES,
  PHRASE_POST_AZAN_DUA_STANDARD,
];

export const STANDARD_DUA_ALLAHUMMA_AZAN_PHRASES: AzanPhrase[] = [
  ...STANDARD_AZAN_PHRASES,
  PHRASE_POST_AZAN_DUA_ALLAHUMMA,
];

export const FAJR_AZAN_PHRASES: AzanPhrase[] = [
  ...STANDARD_AZAN_PHRASES.slice(0, 10),
  PHRASE_FAJR_TATHWEEB,
  PHRASE_FAJR_TATHWEEB,
  PHRASE_TAKBIR_CLOSING_PAIR,
  PHRASE_TAHLIL,
];

export const FAJR_SPLIT_TAKBIR_AZAN_PHRASES: AzanPhrase[] = [
  ...STANDARD_AZAN_PHRASES.slice(0, 10),
  PHRASE_FAJR_TATHWEEB,
  PHRASE_FAJR_TATHWEEB,
  PHRASE_TAKBIR_SINGLE,
  PHRASE_TAKBIR_SINGLE,
  PHRASE_TAHLIL,
];

export function getAzanPhrasesForPattern(pattern: AzanPhrasePattern): AzanPhrase[] {
  switch (pattern) {
    case 'maliki-11':
      return MALIKI_AZAN_PHRASES;
    case 'standard-dua-13':
      return STANDARD_DUA_AZAN_PHRASES;
    case 'standard-dua-allahumma-13':
      return STANDARD_DUA_ALLAHUMMA_AZAN_PHRASES;
    case 'fajr-14':
      return FAJR_AZAN_PHRASES;
    case 'fajr-split-takbir-15':
      return FAJR_SPLIT_TAKBIR_AZAN_PHRASES;
    case 'standard-12':
    default:
      return STANDARD_AZAN_PHRASES;
  }
}

export function getSyncedAzanPhraseState(
  trackId: string | null | undefined,
  currentTimeSec: number,
  progress: number,
  sourceMode: 'stream' | 'silent-offline',
  fallbackIsFajr = false
): {
  track: AzanTrack | undefined;
  phrases: AzanPhrase[];
  activeIndex: number;
  activePhrase: AzanPhrase;
  nextPhrase: AzanPhrase | null;
  isFajrText: boolean;
} {
  const track = trackId
    ? PREDEFINED_AZAN_TRACKS.find((t) => t.id === trackId)
    : undefined;
  const isFajrText = track ? Boolean(track.isFajrVariant) : fallbackIsFajr;
  const phrases = track
    ? getAzanPhrasesForPattern(track.phrasePattern)
    : fallbackIsFajr
      ? FAJR_AZAN_PHRASES
      : STANDARD_AZAN_PHRASES;

  let activeIndex = 0;
  if (
    sourceMode === 'stream' &&
    track &&
    track.phraseCues.length === phrases.length
  ) {
    const t = Math.max(0, currentTimeSec) + 0.06;
    for (let i = 0; i < track.phraseCues.length; i += 1) {
      if (t >= track.phraseCues[i]) {
        activeIndex = i;
      } else {
        break;
      }
    }
  } else {
    const totalWeight = phrases.reduce((acc, p) => acc + p.weight, 0);
    const target = Math.max(0, Math.min(1, progress)) * totalWeight;
    let running = 0;
    for (let i = 0; i < phrases.length; i += 1) {
      running += phrases[i].weight;
      if (target <= running) {
        activeIndex = i;
        break;
      }
    }
  }

  return {
    track,
    phrases,
    activeIndex,
    activePhrase: phrases[activeIndex] ?? phrases[0],
    nextPhrase: phrases[activeIndex + 1] ?? null,
    isFajrText,
  };
}

export const POST_AZAN_DUA = {
  arabic:
    'اللَّهُمَّ رَبَّ هَٰذِهِ الدَّعْوَةِ التَّامَّةِ، وَالصَّلَاةِ الْقَائِمَةِ، آتِ مُحَمَّدًا الْوَسِيلَةَ وَالْفَضِيلَةَ، وَابْعَثْهُ مَقَامًا مَحْمُودًا الَّذِي وَعَدْتَهُ',
  english:
    'O Allah, Lord of this perfect call and established prayer, grant Muhammad al-Wasilah (the highest station in Paradise) and virtue, and raise him to the praised station that You have promised him.',
};

export const UNLOCK_PHRASE_ARABIC = 'الحمد لله على نعمة الصلاة';
export const UNLOCK_PHRASE_ENGLISH = 'Praise be to Allah for the blessing of prayer';

const AZAN_REPO_COMMIT = 'b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b';
const RAW_GH_PREFIX = `https://raw.githubusercontent.com/Kiwifu/adhan-mp3/${AZAN_REPO_COMMIT}/`;
const FASTLY_JSD_PREFIX = `https://fastly.jsdelivr.net/gh/Kiwifu/adhan-mp3@${AZAN_REPO_COMMIT}/`;
const CDN_JSD_PREFIX = `https://cdn.jsdelivr.net/gh/Kiwifu/adhan-mp3@${AZAN_REPO_COMMIT}/`;

export function getAzanStreamMirrors(primaryUrl: string): string[] {
  if (primaryUrl.startsWith(RAW_GH_PREFIX)) {
    const rel = primaryUrl.slice(RAW_GH_PREFIX.length);
    return [primaryUrl, FASTLY_JSD_PREFIX + rel, CDN_JSD_PREFIX + rel];
  }
  return [primaryUrl];
}
