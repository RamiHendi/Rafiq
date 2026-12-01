import { DuaItem, ROTATING_DUAS } from './spiritualContent';

export type DailyDhikrKind = 'quran-verse' | 'quranic-dua' | 'prophetic-dua' | 'prophets-dua';

export interface DailyDhikrEntry {
  id: string;
  kind: DailyDhikrKind;
  kindLabelEn: string;
  kindLabelAr: string;
  titleAr: string;
  arabic: string;
  english: string;
  reference: string;
}

const QURANIC_VERSES_OF_DHIKR: DailyDhikrEntry[] = [
  {
    id: 'verse-rad-28',
    kind: 'quran-verse',
    kindLabelEn: 'Quranic Verse',
    kindLabelAr: 'آية قرآنية',
    titleAr: 'طمأنينة القلوب بذكر الله',
    arabic: 'الَّذِينَ آمَنُوا وَتَطْمَئِنُّ قُلُوبُهُم بِذِكْرِ اللَّهِ ۗ أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
    english:
      'Those who have believed and whose hearts are assured by the remembrance of Allah. Unquestionably, by the remembrance of Allah hearts are assured.',
    reference: 'سورة الرعد 13:28 · Surah Ar-Ra‘d 13:28',
  },
  {
    id: 'verse-baqarah-152',
    kind: 'quran-verse',
    kindLabelEn: 'Quranic Verse',
    kindLabelAr: 'آية قرآنية',
    titleAr: 'فاذكروني أذكركم',
    arabic: 'فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ',
    english: 'So remember Me; I will remember you. And be grateful to Me and do not deny Me.',
    reference: 'سورة البقرة 2:152 · Surah Al-Baqarah 2:152',
  },
  {
    id: 'verse-baqarah-186',
    kind: 'quran-verse',
    kindLabelEn: 'Quranic Verse',
    kindLabelAr: 'آية قرآنية',
    titleAr: 'قرب الله واستجابة الدعاء',
    arabic: 'وَإِذَا سَأَلَكَ عِبَادِي عَنِّي فَإِنِّي قَرِيبٌ ۖ أُجِيبُ دَعْوَةَ الدَّاعِ إِذَا دَعَانِ',
    english:
      'And when My servants ask you concerning Me — indeed I am near. I respond to the invocation of the supplicant when he calls upon Me.',
    reference: 'سورة البقرة 2:186 · Surah Al-Baqarah 2:186',
  },
  {
    id: 'verse-sharh-5-6',
    kind: 'quran-verse',
    kindLabelEn: 'Quranic Verse',
    kindLabelAr: 'آية قرآنية',
    titleAr: 'إن مع العسر يسرًا',
    arabic: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا ۝ إِنَّ مَعَ الْعُسْرِ يُسْرًا',
    english: 'For indeed, with hardship comes ease. Indeed, with hardship comes ease.',
    reference: 'سورة الشرح 94:5–6 · Surah Ash-Sharh 94:5–6',
  },
  {
    id: 'verse-talaq-2-3',
    kind: 'quran-verse',
    kindLabelEn: 'Quranic Verse',
    kindLabelAr: 'آية قرآنية',
    titleAr: 'التقوى والتوكل على الله',
    arabic:
      'وَمَن يَتَّقِ اللَّهَ يَجْعَل لَّهُ مَخْرَجًا ۝ وَيَرْزُقْهُ مِنْ حَيْثُ لَا يَحْتَسِبُ ۚ وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ',
    english:
      'And whoever fears Allah — He will make for him a way out and will provide for him from where he does not expect. And whoever relies upon Allah — then He is sufficient for him.',
    reference: 'سورة الطلاق 65:2–3 · Surah At-Talaq 65:2–3',
  },
  {
    id: 'verse-baqarah-153',
    kind: 'quran-verse',
    kindLabelEn: 'Quranic Verse',
    kindLabelAr: 'آية قرآنية',
    titleAr: 'الاستعانة بالصبر والصلاة',
    arabic: 'يَا أَيُّهَا الَّذِينَ آمَنُوا اسْتَعِينُوا بِالصَّبْرِ وَالصَّلَاةِ ۚ إِنَّ اللَّهَ مَعَ الصَّابِرِينَ',
    english:
      'O you who have believed, seek help through patience and prayer. Indeed, Allah is with the patient.',
    reference: 'سورة البقرة 2:153 · Surah Al-Baqarah 2:153',
  },
  {
    id: 'verse-ahzab-41-42',
    kind: 'quran-verse',
    kindLabelEn: 'Quranic Verse',
    kindLabelAr: 'آية قرآنية',
    titleAr: 'الأمر بكثرة الذكر والتسبيح',
    arabic: 'يَا أَيُّهَا الَّذِينَ آمَنُوا اذْكُرُوا اللَّهَ ذِكْرًا كَثِيرًا ۝ وَسَبِّحُوهُ بُكْرَةً وَأَصِيلًا',
    english:
      'O you who have believed, remember Allah with much remembrance, and exalt Him morning and afternoon.',
    reference: 'سورة الأحزاب 33:41–42 · Surah Al-Ahzab 33:41–42',
  },
  {
    id: 'verse-zumar-53',
    kind: 'quran-verse',
    kindLabelEn: 'Quranic Verse',
    kindLabelAr: 'آية قرآنية',
    titleAr: 'سعة رحمة الله ومغفرته',
    arabic:
      'قُلْ يَا عِبَادِيَ الَّذِينَ أَسْرَفُوا عَلَىٰ أَنفُسِهِمْ لَا تَقْنَطُوا مِن رَّحْمَةِ اللَّهِ ۚ إِنَّ اللَّهَ يَغْفِرُ الذُّنُوبَ جَمِيعًا ۚ إِنَّهُ هُوَ الْغَفُورُ الرَّحِيمُ',
    english:
      'Say, "O My servants who have transgressed against themselves, do not despair of the mercy of Allah. Indeed, Allah forgives all sins. Indeed, it is He who is the Forgiving, the Merciful."',
    reference: 'سورة الزمر 39:53 · Surah Az-Zumar 39:53',
  },
  {
    id: 'verse-ankabut-45',
    kind: 'quran-verse',
    kindLabelEn: 'Quranic Verse',
    kindLabelAr: 'آية قرآنية',
    titleAr: 'ولذكر الله أكبر',
    arabic:
      'وَأَقِمِ الصَّلَاةَ ۖ إِنَّ الصَّلَاةَ تَنْهَىٰ عَنِ الْفَحْشَاءِ وَالْمُنكَرِ ۗ وَلَذِكْرُ اللَّهِ أَكْبَرُ ۗ وَاللَّهُ يَعْلَمُ مَا تَصْنَعُونَ',
    english:
      'And establish prayer. Indeed, prayer prohibits immorality and wrongdoing, and the remembrance of Allah is greater. And Allah knows that which you do.',
    reference: 'سورة العنكبوت 29:45 · Surah Al-‘Ankabut 29:45',
  },
  {
    id: 'verse-nahl-97',
    kind: 'quran-verse',
    kindLabelEn: 'Quranic Verse',
    kindLabelAr: 'آية قرآنية',
    titleAr: 'الحياة الطيبة للعمل الصالح',
    arabic:
      'مَنْ عَمِلَ صَالِحًا مِّن ذَكَرٍ أَوْ أُنثَىٰ وَهُوَ مُؤْمِنٌ فَلَنُحْيِيَنَّهُ حَيَاةً طَيِّبَةً ۖ وَلَنَجْزِيَنَّهُمْ أَجْرَهُم بِأَحْسَنِ مَا كَانُوا يَعْمَلُونَ',
    english:
      'Whoever does righteousness, whether male or female, while being a believer — We will surely cause them to live a good life, and We will surely give them their reward according to the best of what they used to do.',
    reference: 'سورة النحل 16:97 · Surah An-Nahl 16:97',
  },
  {
    id: 'verse-baqarah-286',
    kind: 'quran-verse',
    kindLabelEn: 'Quranic Verse',
    kindLabelAr: 'آية قرآنية',
    titleAr: 'لا يكلف الله نفسًا إلا وسعها',
    arabic: 'لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا ۚ لَهَا مَا كَسَبَتْ وَعَلَيْهَا مَا اكْتَسَبَتْ',
    english:
      'Allah does not charge a soul except with that within its capacity. It will have the consequence of what good it has gained, and it will bear the consequence of what evil it has earned.',
    reference: 'سورة البقرة 2:286 · Surah Al-Baqarah 2:286',
  },
  {
    id: 'verse-ghafir-60',
    kind: 'quran-verse',
    kindLabelEn: 'Quranic Verse',
    kindLabelAr: 'آية قرآنية',
    titleAr: 'ادعوني أستجب لكم',
    arabic: 'وَقَالَ رَبُّكُمُ ادْعُونِي أَسْتَجِبْ لَكُمْ',
    english: 'And your Lord says, "Call upon Me; I will respond to you."',
    reference: 'سورة غافر 40:60 · Surah Ghafir 40:60',
  },
  {
    id: 'verse-taha-14',
    kind: 'quran-verse',
    kindLabelEn: 'Quranic Verse',
    kindLabelAr: 'آية قرآنية',
    titleAr: 'أقم الصلاة لذكري',
    arabic: 'إِنَّنِي أَنَا اللَّهُ لَا إِلَٰهَ إِلَّا أَنَا فَاعْبُدْنِي وَأَقِمِ الصَّلَاةَ لِذِكْرِي',
    english:
      'Indeed, I am Allah. There is no deity except Me, so worship Me and establish prayer for My remembrance.',
    reference: 'سورة طه 20:14 · Surah Taha 20:14',
  },
  {
    id: 'verse-duha-4-5',
    kind: 'quran-verse',
    kindLabelEn: 'Quranic Verse',
    kindLabelAr: 'آية قرآنية',
    titleAr: 'ولسوف يعطيك ربك فترضى',
    arabic: 'وَلَلْآخِرَةُ خَيْرٌ لَّكَ مِنَ الْأُولَىٰ ۝ وَلَسَوْفَ يُعْطِيكَ رَبُّكَ فَتَرْضَىٰ',
    english:
      'And the Hereafter is better for you than the first life. And your Lord is going to give you, and you will be satisfied.',
    reference: 'سورة الضحى 93:4–5 · Surah Ad-Duha 93:4–5',
  },
  {
    id: 'verse-imran-139',
    kind: 'quran-verse',
    kindLabelEn: 'Quranic Verse',
    kindLabelAr: 'آية قرآنية',
    titleAr: 'الثبات وعلو الهمة بالإيمان',
    arabic: 'وَلَا تَهِنُوا وَلَا تَحْزَنُوا وَأَنتُمُ الْأَعْلَوْنَ إِن كُنتُم مُّؤْمِنِينَ',
    english: 'So do not weaken and do not grieve, and you will be superior if you are true believers.',
    reference: 'سورة آل عمران 3:139 · Surah Aal-‘Imran 3:139',
  },
  {
    id: 'verse-isra-82',
    kind: 'quran-verse',
    kindLabelEn: 'Quranic Verse',
    kindLabelAr: 'آية قرآنية',
    titleAr: 'القرآن شفاء ورحمة للمؤمنين',
    arabic: 'وَنُنَزِّلُ مِنَ الْقُرْآنِ مَا هُوَ شِفَاءٌ وَرَحْمَةٌ لِّلْمُؤْمِنِينَ',
    english: 'And We send down of the Quran that which is healing and mercy for the believers.',
    reference: 'سورة الإسراء 17:82 · Surah Al-Isra’ 17:82',
  },
  {
    id: 'verse-ibrahim-7',
    kind: 'quran-verse',
    kindLabelEn: 'Quranic Verse',
    kindLabelAr: 'آية قرآنية',
    titleAr: 'الشكر سبب زيادة النعم',
    arabic: 'وَإِذْ تَأَذَّنَ رَبُّكُمْ لَئِن شَكَرْتُمْ لَأَزِيدَنَّكُمْ',
    english: 'And remember when your Lord proclaimed, "If you are grateful, I will surely increase you in favor."',
    reference: 'سورة إبراهيم 14:7 · Surah Ibrahim 14:7',
  },
  {
    id: 'verse-anfal-2',
    kind: 'quran-verse',
    kindLabelEn: 'Quranic Verse',
    kindLabelAr: 'آية قرآنية',
    titleAr: 'صفات قلوب المؤمنين عند ذكر الله',
    arabic:
      'إِنَّمَا الْمُؤْمِنُونَ الَّذِينَ إِذَا ذُكِرَ اللَّهُ وَجِلَتْ قُلُوبُهُمْ وَإِذَا تُلِيَتْ عَلَيْهِمْ آيَاتُهُ زَادَتْهُمْ إِيمَانًا وَعَلَىٰ رَبِّهِمْ يَتَوَكَّلُونَ',
    english:
      'The believers are only those who, when Allah is mentioned, their hearts become fearful, and when His verses are recited to them, it increases them in faith; and upon their Lord they rely.',
    reference: 'سورة الأنفال 8:2 · Surah Al-Anfal 8:2',
  },
  {
    id: 'verse-hashr-22',
    kind: 'quran-verse',
    kindLabelEn: 'Quranic Verse',
    kindLabelAr: 'آية قرآنية',
    titleAr: 'الثناء على الله الرحمن الرحيم',
    arabic: 'هُوَ اللَّهُ الَّذِي لَا إِلَٰهَ إِلَّا هُوَ ۖ عَالِمُ الْغَيْبِ وَالشَّهَادَةِ ۖ هُوَ الرَّحْمَٰنُ الرَّحِيمُ',
    english:
      'He is Allah, other than whom there is no deity, Knower of the unseen and the witnessed. He is the Entirely Merciful, the Especially Merciful.',
    reference: 'سورة الحشر 59:22 · Surah Al-Hashr 59:22',
  },
  {
    id: 'verse-imran-173',
    kind: 'quran-verse',
    kindLabelEn: 'Quranic Verse',
    kindLabelAr: 'آية قرآنية',
    titleAr: 'حسبنا الله ونعم الوكيل',
    arabic: 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ',
    english: 'Sufficient for us is Allah, and He is the best Disposer of affairs.',
    reference: 'سورة آل عمران 3:173 · Surah Aal-‘Imran 3:173',
  },
];

function mapDuaToDailyDhikr(dua: DuaItem): DailyDhikrEntry {
  if (dua.category === 'quranic') {
    return {
      id: dua.id,
      kind: 'quranic-dua',
      kindLabelEn: 'Quranic Supplication',
      kindLabelAr: 'دعاء قرآني',
      titleAr: dua.titleAr,
      arabic: dua.arabic,
      english: dua.english,
      reference: dua.reference,
    };
  }
  if (dua.category === 'prophets') {
    return {
      id: dua.id,
      kind: 'prophets-dua',
      kindLabelEn: "Prophets' Supplication",
      kindLabelAr: 'من أدعية الأنبياء',
      titleAr: dua.titleAr,
      arabic: dua.arabic,
      english: dua.english,
      reference: dua.reference,
    };
  }
  return {
    id: dua.id,
    kind: 'prophetic-dua',
    kindLabelEn: 'Prophetic Supplication',
    kindLabelAr: 'دعاء نبوي شريف',
    titleAr: dua.titleAr,
    arabic: dua.arabic,
    english: dua.english,
    reference: dua.reference,
  };
}

export const DAILY_DHIKR_POOL: DailyDhikrEntry[] = [
  ...QURANIC_VERSES_OF_DHIKR,
  ...ROTATING_DUAS.map(mapDuaToDailyDhikr),
];

function hashDateKey(dateKey: string): number {
  let hash = 0x811c9dc5;
  const salted = `rafiq-daily-dhikr:${dateKey}`;
  for (let i = 0; i < salted.length; i += 1) {
    hash ^= salted.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function getDailyDhikrForDate(dateKey: string): DailyDhikrEntry {
  const index = hashDateKey(dateKey) % DAILY_DHIKR_POOL.length;
  return DAILY_DHIKR_POOL[index] ?? DAILY_DHIKR_POOL[0];
}

export function getRandomDailyDhikr(excludeId?: string): DailyDhikrEntry {
  const candidates = excludeId
    ? DAILY_DHIKR_POOL.filter((entry) => entry.id !== excludeId)
    : DAILY_DHIKR_POOL;
  const pick = candidates[Math.floor(Math.random() * candidates.length)];
  return pick ?? DAILY_DHIKR_POOL[0];
}
