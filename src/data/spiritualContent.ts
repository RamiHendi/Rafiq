import { ObligatoryPrayerId } from '../types/prayer';

export interface PrayerSunnahInfo {
  titleAr: string;
  beforeAr: string;
  afterAr: string;
  virtueAr: string;
  summaryEn: string;
  reference: string;
}

export type DuaCategory = 'prophetic' | 'prophets' | 'quranic';

export interface DuaItem {
  id: string;
  category: DuaCategory;
  titleAr: string;
  arabic: string;
  english: string;
  reference: string;
}

export interface ZikrItem {
  id: string;
  arabic: string;
  english: string;
  repeat: number;
  virtue: string;
}

export type AzkarPeriod = 'morning' | 'evening' | 'night';

export const PRAYER_SUNNAH_GUIDE: Record<ObligatoryPrayerId, PrayerSunnahInfo> = {
  fajr: {
    titleAr: 'سنة صلاة الفجر',
    beforeAr: 'ركعتان مؤكدتان قبل الفرض',
    afterAr: 'لا توجد سنة راتبة بعد الفجر',
    virtueAr: '«رَكْعَتَا الْفَجْرِ خَيْرٌ مِنَ الدُّنْيَا وَمَا فِيهَا»',
    summaryEn: '2 confirmed Sunnah rak‘ahs before Fajr — better than the world and all within it.',
    reference: 'Sahih Muslim 725',
  },
  dhuhr: {
    titleAr: 'سنة صلاة الظهر',
    beforeAr: 'أربع ركعات (مثنى مثنى) قبل الفرض',
    afterAr: 'ركعتان مؤكدتان (أو أربع) بعد الفرض',
    virtueAr: '«مَنْ حَافَظَ عَلَى أَرْبَعِ رَكَعَاتٍ قَبْلَ الظُّهْرِ وَأَرْبَعٍ بَعْدَهَا حَرَّمَهُ اللَّهُ عَلَى النَّارِ»',
    summaryEn: '4 Sunnah rak‘ahs (2+2) before Dhuhr and 2 confirmed (or 4) after Dhuhr.',
    reference: 'Sunan Abi Dawud 1269',
  },
  asr: {
    titleAr: 'سنة صلاة العصر',
    beforeAr: 'أربع ركعات (مثنى مثنى) قبل الفرض — سنة مستحبة',
    afterAr: 'لا توجد سنة راتبة بعد العصر',
    virtueAr: '«رَحِمَ اللَّهُ امْرَأً صَلَّى قَبْلَ الْعَصْرِ أَرْبَعًا»',
    summaryEn: '4 recommended Sunnah rak‘ahs (2+2) before Asr — invokes Allah’s mercy.',
    reference: 'Sunan Abi Dawud 1271',
  },
  maghrib: {
    titleAr: 'سنة صلاة المغرب',
    beforeAr: 'ركعتان خفيفتان قبل الفرض (مستحبة لمن شاء)',
    afterAr: 'ركعتان مؤكدتان بعد الفرض',
    virtueAr: '«صَلُّوا قَبْلَ صَلَاةِ الْمَغْرِبِ» — قَالَ فِي الثَّالِثَةِ: «لِمَنْ شَاءَ» · وركعتان راتبتان بعدها',
    summaryEn: '2 light optional rak‘ahs before Maghrib, and 2 confirmed Sunnah rak‘ahs after.',
    reference: 'Sahih al-Bukhari 1183',
  },
  isha: {
    titleAr: 'سنة صلاة العشاء',
    beforeAr: 'ركعتان بين الأذان والإقامة (مستحبة)',
    afterAr: 'ركعتان مؤكدتان بعد الفرض · ثم صلاة الوتر',
    virtueAr: '«اجْعَلُوا آخِرَ صَلَاتِكُمْ بِاللَّيْلِ وِتْرًا»',
    summaryEn: '2 confirmed Sunnah rak‘ahs after Isha, followed by Witr as your final night prayer.',
    reference: 'Sahih al-Bukhari 998',
  },
};

export const ROTATING_DUAS: DuaItem[] = [

  {
    id: 'prophetic-1',
    category: 'prophetic',
    titleAr: 'سيد الاستغفار',
    arabic:
      'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَٰهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ',
    english:
      'O Allah, You are my Lord, none has the right to be worshipped except You. You created me and I am Your servant, and I abide by Your covenant and promise as best I can. I seek refuge in You from the evil of what I have done. I acknowledge Your favor upon me and I acknowledge my sin, so forgive me, for none forgives sins except You.',
    reference: 'صحيح البخاري 6306 · Sahih al-Bukhari 6306',
  },
  {
    id: 'prophetic-2',
    category: 'prophetic',
    titleAr: 'دعاء العون على الذكر والعبادة',
    arabic: 'اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ',
    english:
      'O Allah, help me to remember You, to give thanks to You, and to worship You in the best of manners.',
    reference: 'سنن أبي داود 1522 · Sunan Abi Dawud 1522',
  },
  {
    id: 'prophetic-3',
    category: 'prophetic',
    titleAr: 'دعاء الثبات على الدين',
    arabic: 'يَا مُقَلِّبَ الْقُلُوبِ ثَبِّتْ قَلْبِي عَلَى دِينِكَ',
    english: 'O Turner of hearts, keep my heart steadfast upon Your religion.',
    reference: 'جامع الترمذي 2140 · Jami at-Tirmidhi 2140',
  },
  {
    id: 'prophetic-4',
    category: 'prophetic',
    titleAr: 'دعاء تصريف القلوب إلى الطاعة',
    arabic: 'اللَّهُمَّ مُصَرِّفَ الْقُلُوبِ صَرِّفْ قُلُوبَنَا عَلَى طَاعَتِكَ',
    english: 'O Allah, Director of hearts, direct our hearts to Your obedience.',
    reference: 'صحيح مسلم 2654 · Sahih Muslim 2654',
  },
  {
    id: 'prophetic-5',
    category: 'prophetic',
    titleAr: 'دعاء الهدى والتقى والعفاف والغنى',
    arabic: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ الْهُدَى وَالتُّقَى وَالْعَفَافَ وَالْغِنَى',
    english: 'O Allah, I ask You for guidance, piety, chastity, and self-sufficiency.',
    reference: 'صحيح مسلم 2721 · Sahih Muslim 2721',
  },
  {
    id: 'prophetic-6',
    category: 'prophetic',
    titleAr: 'دعاء المغفرة الشاملة للذنوب',
    arabic:
      'اللَّهُمَّ اغْفِرْ لِي ذَنْبِي كُلَّهُ، دِقَّهُ وَجِلَّهُ، وَأَوَّلَهُ وَآخِرَهُ، وَعَلَانِيَتَهُ وَسِرَّهُ',
    english:
      'O Allah, forgive all of my sins — the small and the great, the first and the last, the open and the secret.',
    reference: 'صحيح مسلم 483 · Sahih Muslim 483',
  },
  {
    id: 'prophetic-7',
    category: 'prophetic',
    titleAr: 'دعاء الاستعاذة من الهم والدين',
    arabic:
      'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ، وَالْعَجْزِ وَالْكَسَلِ، وَالْبُخْلِ وَالْجُبْنِ، وَضَلَعِ الدَّيْنِ وَغَلَبَةِ الرِّجَالِ',
    english:
      'O Allah, I seek refuge in You from anxiety and grief, weakness and laziness, miserliness and cowardice, the burden of debt and being overpowered by men.',
    reference: 'صحيح البخاري 6369 · Sahih al-Bukhari 6369',
  },
  {
    id: 'prophetic-8',
    category: 'prophetic',
    titleAr: 'دعاء العفو (دعاء ليلة القدر)',
    arabic: 'اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي',
    english: 'O Allah, You are Most Forgiving and You love to forgive, so forgive me.',
    reference: 'جامع الترمذي 3513 · Jami at-Tirmidhi 3513',
  },
  {
    id: 'prophetic-9',
    category: 'prophetic',
    titleAr: 'دعاء العلم النافع والرزق الطيب',
    arabic: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا، وَرِزْقًا طَيِّبًا، وَعَمَلًا مُتَقَبَّلًا',
    english:
      'O Allah, I ask You for beneficial knowledge, pure provision, and deeds that are accepted.',
    reference: 'سنن ابن ماجه 925 · Sunan Ibn Majah 925',
  },
  {
    id: 'prophetic-10',
    category: 'prophetic',
    titleAr: 'دعاء صلاح الدين والدنيا والآخرة',
    arabic:
      'اللَّهُمَّ أَصْلِحْ لِي دِينِي الَّذِي هُوَ عِصْمَةُ أَمْرِي، وَأَصْلِحْ لِي دُنْيَايَ الَّتِي فِيهَا مَعَاشِي، وَأَصْلِحْ لِي آخِرَتِي الَّتِي فِيهَا مَعَادِي، وَاجْعَلِ الْحَيَاةَ زِيَادَةً لِي فِي كُلِّ خَيْرٍ، وَاجْعَلِ الْمَوْتَ رَاحَةً لِي مِنْ كُلِّ شَرٍّ',
    english:
      'O Allah, set right my religion which is the safeguard of my affairs, set right my worldly life wherein is my livelihood, set right my Hereafter to which is my return, make life an increase for me in every good, and make death a relief for me from every evil.',
    reference: 'صحيح مسلم 2720 · Sahih Muslim 2720',
  },
  {
    id: 'prophetic-11',
    category: 'prophetic',
    titleAr: 'دعاء قضاء الدين والغنى بالحلال',
    arabic: 'اللَّهُمَّ اكْفِنِي بِحَلَالِكَ عَنْ حَرَامِكَ، وَأَغْنِنِي بِفَضْلِكَ عَمَّنْ سِوَاكَ',
    english:
      'O Allah, suffice me with what You have made lawful over what You have forbidden, and enrich me by Your grace above all others.',
    reference: 'جامع الترمذي 3563 · Jami at-Tirmidhi 3563',
  },
  {
    id: 'prophetic-12',
    category: 'prophetic',
    titleAr: 'دعاء العافية في البدن والسمع والبصر',
    arabic:
      'اللَّهُمَّ عَافِنِي فِي بَدَنِي، اللَّهُمَّ عَافِنِي فِي سَمْعِي، اللَّهُمَّ عَافِنِي فِي بَصَرِي، لَا إِلَٰهَ إِلَّا أَنْتَ',
    english:
      'O Allah, grant well-being to my body, my hearing, and my sight. None has the right to be worshipped except You.',
    reference: 'سنن أبي داود 5090 · Sunan Abi Dawud 5090',
  },
  {
    id: 'prophetic-13',
    category: 'prophetic',
    titleAr: 'دعاء الكرب العظيم',
    arabic:
      'لَا إِلَٰهَ إِلَّا اللَّهُ الْعَظِيمُ الْحَلِيمُ، لَا إِلَٰهَ إِلَّا اللَّهُ رَبُّ الْعَرْشِ الْعَظِيمِ، لَا إِلَٰهَ إِلَّا اللَّهُ رَبُّ السَّمَاوَاتِ وَرَبُّ الْأَرْضِ وَرَبُّ الْعَرْشِ الْكَرِيمِ',
    english:
      'None has the right to be worshipped except Allah, the Tremendous, the Forbearing; none has the right to be worshipped except Allah, Lord of the Magnificent Throne; none has the right to be worshipped except Allah, Lord of the heavens, Lord of the earth, and Lord of the Noble Throne.',
    reference: 'صحيح البخاري 6346 · Sahih al-Bukhari 6346',
  },
  {
    id: 'prophetic-14',
    category: 'prophetic',
    titleAr: 'دعاء تفريج الهم والحزن',
    arabic:
      'اللَّهُمَّ إِنِّي عَبْدُكَ، وَابْنُ عَبْدِكَ، وَابْنُ أَمَتِكَ، نَاصِيَتِي بِيَدِكَ، مَاضٍ فِيَّ حُكْمُكَ، عَدْلٌ فِيَّ قَضَاؤُكَ، أَسْأَلُكَ بِكُلِّ اسْمٍ هُوَ لَكَ سَمَّيْتَ بِهِ نَفْسَكَ أَوْ عَلَّمْتَهُ أَحَدًا مِنْ خَلْقِكَ أَوْ أَنْزَلْتَهُ فِي كِتَابِكَ أَوِ اسْتَأْثَرْتَ بِهِ فِي عِلْمِ الْغَيْبِ عِنْدَكَ، أَنْ تَجْعَلَ الْقُرْآنَ رَبِيعَ قَلْبِي، وَنُورَ صَدْرِي، وَجَلَاءَ حُزْنِي، وَذَهَابَ هَمِّي',
    english:
      'O Allah, I am Your servant, son of Your servant and son of Your maidservant. My forelock is in Your hand; Your command over me is forever executed and Your decree over me is just. I ask You by every Name belonging to You which You have named Yourself with, or taught to any of Your creation, or revealed in Your Book, or preserved in the knowledge of the unseen with You, that You make the Quran the spring of my heart, the light of my chest, the banisher of my sadness, and the reliever of my distress.',
    reference: 'مسند أحمد 3712 (صحيح) · Musnad Ahmad 3712',
  },
  {
    id: 'prophetic-15',
    category: 'prophetic',
    titleAr: 'دعاء المكروب ورجاء الرحمة',
    arabic:
      'اللَّهُمَّ رَحْمَتَكَ أَرْجُو فَلَا تَكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ، وَأَصْلِحْ لِي شَأْنِي كُلَّهُ، لَا إِلَٰهَ إِلَّا أَنْتَ',
    english:
      'O Allah, it is Your mercy that I hope for, so do not leave me in charge of my affairs even for a blink of an eye, and rectify all of my affairs. None has the right to be worshipped except You.',
    reference: 'سنن أبي داود 5090 · Sunan Abi Dawud 5090',
  },
  {
    id: 'prophetic-16',
    category: 'prophetic',
    titleAr: 'دعاء الاستغاثة بالحي القيوم',
    arabic:
      'يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ، أَصْلِحْ لِي شَأْنِي كُلَّهُ وَلَا تَكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ',
    english:
      'O Ever-Living, O Sustainer, in Your mercy I seek relief; rectify all of my affairs and do not leave me to myself even for the blink of an eye.',
    reference: 'السنن الكبرى للنسائي 10405 · Sunan an-Nasa’i',
  },
  {
    id: 'prophetic-17',
    category: 'prophetic',
    titleAr: 'جوامع الخير كله عاجله وآجله',
    arabic:
      'اللَّهُمَّ إِنِّي أَسْأَلُكَ مِنَ الْخَيْرِ كُلِّهِ عَاجِلِهِ وَآجِلِهِ، مَا عَلِمْتُ مِنْهُ وَمَا لَمْ أَعْلَمْ، وَأَعُوذُ بِكَ مِنَ الشَّرِّ كُلِّهِ عَاجِلِهِ وَآجِلِهِ، مَا عَلِمْتُ مِنْهُ وَمَا لَمْ أَعْلَمْ، اللَّهُمَّ إِنِّي أَسْأَلُكَ مِنْ خَيْرِ مَا سَأَلَكَ عَبْدُكَ وَنَبِيُّكَ، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا عَاذَ بِهِ عَبْدُكَ وَنَبِيُّكَ',
    english:
      'O Allah, I ask You for all that is good, in this world and in the Hereafter, what I know and what I do not know. I seek refuge in You from all evil, in this world and the Hereafter, what I know and what I do not know. I ask You for the good that Your servant and Prophet asked You for, and seek refuge from the evil from which he sought refuge.',
    reference: 'سنن ابن ماجه 3846 · Sunan Ibn Majah 3846',
  },
  {
    id: 'prophetic-18',
    category: 'prophetic',
    titleAr: 'دعاء العفو والعافية والحفظ',
    arabic:
      'اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ فِي الدُّنْيَا وَالْآخِرَةِ، اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ فِي دِينِي وَدُنْيَايَ وَأَهْلِي وَمَالِي، اللَّهُمَّ اسْتُرْ عَوْرَاتِي وَآمِنْ رَوْعَاتِي، وَاحْفَظْنِي مِنْ بَيْنِ يَدَيَّ وَمِنْ خَلْفِي وَعَنْ يَمِينِي وَعَنْ شِمَالِي وَمِنْ فَوْقِي، وَأَعُوذُ بِعَظَمَتِكَ أَنْ أُغْتَالَ مِنْ تَحْتِي',
    english:
      'O Allah, I ask You for pardon and well-being in this life and the next, in my religion, my worldly affairs, my family, and my wealth. Conceal my faults, calm my fears, protect me from before me, behind me, my right, my left, and above me, and I seek refuge in Your greatness from being seized unexpectedly from beneath me.',
    reference: 'سنن أبي داود 5074 · Sunan Abi Dawud 5074',
  },
  {
    id: 'prophetic-19',
    category: 'prophetic',
    titleAr: 'دعاء طلب الجنة والنجاة من النار',
    arabic:
      'اللَّهُمَّ إِنِّي أَسْأَلُكَ الْجَنَّةَ وَمَا قَرَّبَ إِلَيْهَا مِنْ قَوْلٍ أَوْ عَمَلٍ، وَأَعُوذُ بِكَ مِنَ النَّارِ وَمَا قَرَّبَ إِلَيْهَا مِنْ قَوْلٍ أَوْ عَمَلٍ، وَأَسْأَلُكَ أَنْ تَجْعَلَ كُلَّ قَضَاءٍ قَضَيْتَهُ لِي خَيْرًا',
    english:
      'O Allah, I ask You for Paradise and every word or deed that brings me closer to it, and I seek refuge in You from the Fire and every word or deed that brings me closer to it, and I ask You to make every decree You have ordained for me good.',
    reference: 'سنن ابن ماجه 3846 · Sunan Ibn Majah 3846',
  },
  {
    id: 'prophetic-20',
    category: 'prophetic',
    titleAr: 'دعاء الاستعاذة من زوال النعمة',
    arabic:
      'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ زَوَالِ نِعْمَتِكَ، وَتَحَوُّلِ عَافِيَتِكَ، وَفُجَاءَةِ نِقْمَتِكَ، وَجَمِيعِ سَخَطِكَ',
    english:
      'O Allah, I seek refuge in You from the withdrawal of Your blessing, the change of Your protection, the suddenness of Your wrath, and all of Your displeasure.',
    reference: 'صحيح مسلم 2739 · Sahih Muslim 2739',
  },
  {
    id: 'prophetic-21',
    category: 'prophetic',
    titleAr: 'الاستعاذة من أربع (العلم والقلب والنفس والدعوة)',
    arabic:
      'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ عِلْمٍ لَا يَنْفَعُ، وَمِنْ قَلْبٍ لَا يَخْشَعُ، وَمِنْ نَفْسٍ لَا تَشْبَعُ، وَمِنْ دَعْوَةٍ لَا يُسْتَجَابُ لَهَا',
    english:
      'O Allah, I seek refuge in You from knowledge that does not benefit, from a heart that does not humble itself, from a soul that is never satisfied, and from a supplication that is not answered.',
    reference: 'صحيح مسلم 2722 · Sahih Muslim 2722',
  },
  {
    id: 'prophetic-22',
    category: 'prophetic',
    titleAr: 'الاستعاذة من جهد البلاء وسوء القضاء',
    arabic:
      'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ جَهْدِ الْبَلَاءِ، وَدَرَكِ الشَّقَاءِ، وَسُوءِ الْقَضَاءِ، وَشَمَاتَةِ الْأَعْدَاءِ',
    english:
      'O Allah, I seek refuge in You from severe calamity, overtaking misery, an evil decree, and the gloating of enemies.',
    reference: 'صحيح البخاري 6347 · Sahih al-Bukhari 6347',
  },
  {
    id: 'prophetic-23',
    category: 'prophetic',
    titleAr: 'دعاء الاستخارة المبارك',
    arabic:
      'اللَّهُمَّ إِنِّي أَسْتَخِيرُكَ بِعِلْمِكَ، وَأَسْتَقْدِرُكَ بِقُدْرَتِكَ، وَأَسْأَلُكَ مِنْ فَضْلِكَ الْعَظِيمِ، فَإِنَّكَ تَقْدِرُ وَلَا أَقْدِرُ، وَتَعْلَمُ وَلَا أَعْلَمُ، وَأَنْتَ عَلَّامُ الْغُيُوبِ، اللَّهُمَّ إِنْ كُنْتَ تَعْلَمُ أَنَّ هَٰذَا الْأَمْرَ خَيْرٌ لِي فِي دِينِي وَمَعَاشِي وَعَاقِبَةِ أَمْرِي فَاقْدُرْهُ لِي وَيَسِّرْهُ لِي ثُمَّ بَارِكْ لِي فِيهِ، وَإِنْ كُنْتَ تَعْلَمُ أَنَّ هَٰذَا الْأَمْرَ شَرٌّ لِي فِي دِينِي وَمَعَاشِي وَعَاقِبَةِ أَمْرِي فَاصْرِفْهُ عَنِّي وَاصْرِفْنِي عَنْهُ وَاقْدُرْ لِيَ الْخَيْرَ حَيْثُ كَانَ ثُمَّ أَرْضِنِي بِهِ',
    english:
      'O Allah, I seek Your guidance through Your knowledge, and Your strength through Your power, and I ask You from Your immense favor; for You have power and I do not, You know and I do not, and You are the Knower of the unseen. O Allah, if You know this matter is good for me in my religion, my livelihood, and the outcome of my affairs, then ordain it for me, make it easy for me, and bless it for me. And if You know this matter is harmful for me in my religion, my livelihood, and the outcome of my affairs, then turn it away from me and turn me away from it, ordain for me the good wherever it may be, and make me content with it.',
    reference: 'صحيح البخاري 1166 · Sahih al-Bukhari 1166',
  },
  {
    id: 'prophetic-24',
    category: 'prophetic',
    titleAr: 'دعاء القنوت',
    arabic:
      'اللَّهُمَّ اهْدِنِي فِيمَنْ هَدَيْتَ، وَعَافِنِي فِيمَنْ عَافَيْتَ، وَتَوَلَّنِي فِيمَنْ تَوَلَّيْتَ، وَبَارِكْ لِي فِيمَا أَعْطَيْتَ، وَقِنِي شَرَّ مَا قَضَيْتَ، فَإِنَّكَ تَقْضِي وَلَا يُقْضَى عَلَيْكَ، وَإِنَّهُ لَا يَذِلُّ مَنْ وَالَيْتَ، وَلَا يَعِزُّ مَنْ عَادَيْتَ، تَبَارَكْتَ رَبَّنَا وَتَعَالَيْتَ',
    english:
      'O Allah, guide me among those You have guided, grant me well-being among those You have granted well-being, take me into Your care among those You have taken into Your care, bless me in what You have given, and protect me from the evil of what You have decreed. Indeed, You decree and none can decree over You; surely he whom You befriend is never humiliated, and he whom You take as an enemy is never honored. Blessed and Exalted are You, our Lord.',
    reference: 'سنن أبي داود 1425 · Sunan Abi Dawud 1425',
  },
  {
    id: 'prophetic-25',
    category: 'prophetic',
    titleAr: 'دعاء النور في القلب والسمع والبصر',
    arabic:
      'اللَّهُمَّ اجْعَلْ فِي قَلْبِي نُورًا، وَفِي لِسَانِي نُورًا، وَاجْعَلْ فِي سَمْعِي نُورًا، وَاجْعَلْ فِي بَصَرِي نُورًا، وَاجْعَلْ مِنْ خَلْفِي نُورًا وَمِنْ أَمَامِي نُورًا، وَاجْعَلْ مِنْ فَوْقِي نُورًا وَمِنْ تَحْتِي نُورًا، اللَّهُمَّ أَعْطِنِي نُورًا',
    english:
      'O Allah, place light in my heart, light upon my tongue, light in my hearing, light in my sight, light behind me, light before me, light above me, and light beneath me. O Allah, grant me light.',
    reference: 'صحيح مسلم 763 · Sahih Muslim 763',
  },
  {
    id: 'prophetic-26',
    category: 'prophetic',
    titleAr: 'دعاء بين السجدتين',
    arabic:
      'اللَّهُمَّ اغْفِرْ لِي، وَارْحَمْنِي، وَاهْدِنِي، وَاجْبُرْنِي، وَعَافِنِي، وَارْزُقْنِي، وَارْفَعْنِي',
    english:
      'O Allah, forgive me, have mercy on me, guide me, mend my brokenness, grant me well-being, provide for me, and elevate my rank.',
    reference: 'سنن أبي داود 850 والترمذي 284 · Abu Dawud 850',
  },
  {
    id: 'prophetic-27',
    category: 'prophetic',
    titleAr: 'دعاء الاستعاذة بعد التشهد الأخير',
    arabic:
      'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ عَذَابِ جَهَنَّمَ، وَمِنْ عَذَابِ الْقَبْرِ، وَمِنْ فِتْنَةِ الْمَحْيَا وَالْمَمَاتِ، وَمِنْ شَرِّ فِتْنَةِ الْمَسِيحِ الدَّجَّالِ',
    english:
      'O Allah, I seek refuge in You from the punishment of Hellfire, from the punishment of the grave, from the trials of life and death, and from the evil trial of the False Messiah.',
    reference: 'صحيح مسلم 588 · Sahih Muslim 588',
  },
  {
    id: 'prophetic-28',
    category: 'prophetic',
    titleAr: 'دعاء الصديق الذي علمه النبي ﷺ',
    arabic:
      'اللَّهُمَّ إِنِّي ظَلَمْتُ نَفْسِي ظُلْمًا كَثِيرًا، وَلَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ، فَاغْفِرْ لِي مَغْفِرَةً مِنْ عِنْدِكَ وَارْحَمْنِي إِنَّكَ أَنْتَ الْغَفُورُ الرَّحِيمُ',
    english:
      'O Allah, I have greatly wronged myself, and none forgives sins except You. Grant me forgiveness from Yourself and have mercy upon me, for You are the Oft-Forgiving, the Most Merciful.',
    reference: 'صحيح البخاري 834 · Sahih al-Bukhari 834',
  },
  {
    id: 'prophetic-29',
    category: 'prophetic',
    titleAr: 'دعاء محبة الله ومحبة من يحبه',
    arabic:
      'اللَّهُمَّ إِنِّي أَسْأَلُكَ حُبَّكَ، وَحُبَّ مَنْ يُحِبُّكَ، وَالْعَمَلَ الَّذِي يُبَلِّغُنِي حُبَّكَ، اللَّهُمَّ اجْعَلْ حُبَّكَ أَحَبَّ إِلَيَّ مِنْ نَفْسِي وَأَهْلِي وَمِنَ الْمَاءِ الْبَارِدِ',
    english:
      'O Allah, I ask You for Your love, the love of those who love You, and the deeds that bring me to Your love. Make Your love dearer to me than myself, my family, and cool water.',
    reference: 'جامع الترمذي 3490 · Jami at-Tirmidhi 3490',
  },
  {
    id: 'prophetic-30',
    category: 'prophetic',
    titleAr: 'دعاء الشفاء من كل داء',
    arabic:
      'اللَّهُمَّ رَبَّ النَّاسِ أَذْهِبِ الْبَأْسَ، اشْفِ وَأَنْتَ الشَّافِي، لَا شِفَاءَ إِلَّا شِفَاؤُكَ، شِفَاءً لَا يُغَادِرُ سَقَمًا',
    english:
      'O Allah, Lord of mankind, remove the affliction and heal, for You are the Healer. There is no healing except Your healing — a healing that leaves behind no illness.',
    reference: 'صحيح البخاري 5675 · Sahih al-Bukhari 5675',
  },
  {
    id: 'prophetic-31',
    category: 'prophetic',
    titleAr: 'دعاء تيسير الأمور الصعبة',
    arabic: 'اللَّهُمَّ لَا سَهْلَ إِلَّا مَا جَعَلْتَهُ سَهْلًا، وَأَنْتَ تَجْعَلُ الْحَزْنَ إِذَا شِئْتَ سَهْلًا',
    english:
      'O Allah, nothing is easy except what You make easy, and You make the difficult easy whenever You will.',
    reference: 'صحيح ابن حبان 974 · Sahih Ibn Hibban 974',
  },
  {
    id: 'prophetic-32',
    category: 'prophetic',
    titleAr: 'دعاء الخشية والرضا والعيش الهنيء',
    arabic:
      'اللَّهُمَّ إِنِّي أَسْأَلُكَ خَشْيَتَكَ فِي الْغَيْبِ وَالشَّهَادَةِ، وَأَسْأَلُكَ كَلِمَةَ الْحَقِّ فِي الرِّضَا وَالْغَضَبِ، وَأَسْأَلُكَ الْقَصْدَ فِي الْفَقْرِ وَالْغِنَى، وَأَسْأَلُكَ نَعِيمًا لَا يَنْفَدُ، وَأَسْأَلُكَ قُرَّةَ عَيْنٍ لَا تَنْقَطِعُ، وَأَسْأَلُكَ الرِّضَاءَ بَعْدَ الْقَضَاءِ، وَأَسْأَلُكَ بَرْدَ الْعَيْشِ بَعْدَ الْمَوْتِ، وَأَسْأَلُكَ لَذَّةَ النَّظَرِ إِلَى وَجْهِكَ وَالشَّوْقَ إِلَى لِقَائِكَ فِي غَيْرِ ضَرَّاءَ مُضِرَّةٍ وَلَا فِتْنَةٍ مُضِلَّةٍ',
    english:
      'O Allah, I ask You for fear of You in private and public, the word of truth in contentment and anger, moderation in poverty and wealth, unending bliss, everlasting comfort of the eyes, contentment after decree, a pleasant life after death, the joy of gazing upon Your Face, and longing to meet You without harmful adversity or misleading trial.',
    reference: 'سنن النسائي 1305 · Sunan an-Nasa’i 1305',
  },
  {
    id: 'prophetic-33',
    category: 'prophetic',
    titleAr: 'دعاء تقوى النفس وتزكيتها',
    arabic:
      'اللَّهُمَّ آتِ نَفْسِي تَقْوَاهَا، وَزَكِّهَا أَنْتَ خَيْرُ مَنْ زَكَّاهَا، أَنْتَ وَلِيُّهَا وَمَوْلَاهَا',
    english:
      'O Allah, grant my soul its piety and purify it, for You are the best to purify it; You are its Guardian and Master.',
    reference: 'صحيح مسلم 2722 · Sahih Muslim 2722',
  },
  {
    id: 'prophetic-34',
    category: 'prophetic',
    titleAr: 'دعاء سعة الدار والبركة في الرزق',
    arabic: 'اللَّهُمَّ اغْفِرْ لِي ذَنْبِي، وَوَسِّعْ لِي فِي دَارِي، وَبَارِكْ لِي فِي رِزْقِي',
    english: 'O Allah, forgive my sin, expand my home for me, and bless me in my provision.',
    reference: 'جامع الترمذي 3500 · Jami at-Tirmidhi 3500',
  },
  {
    id: 'prophetic-35',
    category: 'prophetic',
    titleAr: 'دعاء الهداية لأحسن الأخلاق',
    arabic:
      'اللَّهُمَّ اهْدِنِي لِأَحْسَنِ الْأَخْلَاقِ لَا يَهْدِي لِأَحْسَنِهَا إِلَّا أَنْتَ، وَاصْرِفْ عَنِّي سَيِّئَهَا لَا يَصْرِفُ عَنِّي سَيِّئَهَا إِلَّا أَنْتَ',
    english:
      'O Allah, guide me to the finest character, for none guides to the finest character except You; and turn away from me bad character, for none turns it away except You.',
    reference: 'صحيح مسلم 771 · Sahih Muslim 771',
  },
  {
    id: 'prophetic-36',
    category: 'prophetic',
    titleAr: 'دعاء حسن العاقبة في الأمور كلها',
    arabic:
      'اللَّهُمَّ أَحْسِنْ عَاقِبَتَنَا فِي الْأُمُورِ كُلِّهَا، وَأَجِرْنَا مِنْ خِزْيِ الدُّنْيَا وَعَذَابِ الْآخِرَةِ',
    english:
      'O Allah, grant us a good outcome in all our affairs, and protect us from disgrace in this world and punishment in the Hereafter.',
    reference: 'مسند أحمد 17628 · Musnad Ahmad 17628',
  },
  {
    id: 'prophetic-37',
    category: 'prophetic',
    titleAr: 'دعاء الخشية واليقين والعافية',
    arabic:
      'اللَّهُمَّ اقْسِمْ لَنَا مِنْ خَشْيَتِكَ مَا يَحُولُ بَيْنَنَا وَبَيْنَ مَعَاصِيكَ، وَمِنْ طَاعَتِكَ مَا تُبَلِّغُنَا بِهِ جَنَّتَكَ، وَمِنَ الْيَقِينِ مَا تُهَوِّنُ بِهِ عَلَيْنَا مُصِيبَاتِ الدُّنْيَا، وَمَتِّعْنَا بِأَسْمَاعِنَا وَأَبْصَارِنَا وَقُوَّتِنَا مَا أَحْيَيْتَنَا، وَلَا تَجْعَلْ مُصِيبَتَنَا فِي دِينِنَا، وَلَا تَجْعَلِ الدُّنْيَا أَكْبَرَ هَمِّنَا وَلَا مَبْلَغَ عِلْمِنَا',
    english:
      'O Allah, apportion for us fear of You that keeps us from disobeying You, obedience to You that leads us to Your Paradise, and certainty that makes worldly hardships easy. Grant us enjoyment of our hearing, our sight, and our strength as long as You keep us alive. Do not place our affliction in our religion, nor make this world our greatest concern or the extent of our knowledge.',
    reference: 'جامع الترمذي 3502 · Jami at-Tirmidhi 3502',
  },
  {
    id: 'prophetic-38',
    category: 'prophetic',
    titleAr: 'دعاء المغفرة والرحمة والهدى والرزق',
    arabic: 'اللَّهُمَّ اغْفِرْ لِي، وَارْحَمْنِي، وَاهْدِنِي، وَعَافِنِي، وَارْزُقْنِي',
    english: 'O Allah, forgive me, have mercy on me, guide me, grant me well-being, and provide for me.',
    reference: 'صحيح مسلم 2697 · Sahih Muslim 2697',
  },
  {
    id: 'prophetic-39',
    category: 'prophetic',
    titleAr: 'دعاء الهدى والسداد',
    arabic: 'اللَّهُمَّ اهْدِنِي وَسَدِّدْنِي، اللَّهُمَّ إِنِّي أَسْأَلُكَ الْهُدَى وَالسَّدَادَ',
    english: 'O Allah, guide me and keep me upright; O Allah, I ask You for guidance and right direction.',
    reference: 'صحيح مسلم 2725 · Sahih Muslim 2725',
  },
  {
    id: 'prophetic-40',
    category: 'prophetic',
    titleAr: 'دعاء النصر والهداية وتيسير الهدى',
    arabic:
      'رَبِّ أَعِنِّي وَلَا تُعِنْ عَلَيَّ، وَانْصُرْنِي وَلَا تَنْصُرْ عَلَيَّ، وَامْكُرْ لِي وَلَا تَمْكُرْ عَلَيَّ، وَاهْدِنِي وَيَسِّرِ الْهُدَى لِي، وَانْصُرْنِي عَلَى مَنْ بَغَى عَلَيَّ، رَبِّ اجْعَلْنِي لَكَ شَكَّارًا، لَكَ ذَكَّارًا، لَكَ رَهَّابًا، لَكَ مِطْوَاعًا، إِلَيْكَ مُخْبِتًا أَوَّاهًا مُنِيبًا',
    english:
      'My Lord, aid me and do not aid against me, grant me victory and do not grant victory against me, plan for me and do not plan against me, guide me and make guidance easy for me, and grant me victory over those who transgress against me. My Lord, make me ever-grateful to You, ever-mindful of You, deeply reverent of You, obedient to You, humble before You, sighing in devotion, and turning back to You in repentance.',
    reference: 'جامع الترمذي 3551 · Jami at-Tirmidhi 3551',
  },
  {
    id: 'prophetic-41',
    category: 'prophetic',
    titleAr: 'دعاء دخول المسجد والخروج منه',
    arabic: 'اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ · اللَّهُمَّ إِنِّي أَسْأَلُكَ مِنْ فَضْلِكَ',
    english: 'O Allah, open for me the doors of Your mercy (on entering) · O Allah, I ask You from Your bounty (on leaving).',
    reference: 'صحيح مسلم 713 · Sahih Muslim 713',
  },
  {
    id: 'prophetic-42',
    category: 'prophetic',
    titleAr: 'دعاء بعد الوضوء',
    arabic:
      'أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ، اللَّهُمَّ اجْعَلْنِي مِنَ التَّوَّابِينَ وَاجْعَلْنِي مِنَ الْمُتَطَهِّرِينَ',
    english:
      'I bear witness that none has the right to be worshipped except Allah alone without partner, and that Muhammad is His servant and Messenger. O Allah, make me among those who constantly repent and those who purify themselves.',
    reference: 'صحيح مسلم 234 والترمذي 55 · Muslim 234',
  },
  {
    id: 'prophetic-43',
    category: 'prophetic',
    titleAr: 'دعاء الخروج من المنزل',
    arabic:
      'بِسْمِ اللَّهِ، تَوَكَّلْتُ عَلَى اللَّهِ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ، اللَّهُمَّ إِنِّي أَعُوذُ بِكَ أَنْ أَضِلَّ أَوْ أُضَلَّ، أَوْ أَزِلَّ أَوْ أُزَلَّ، أَوْ أَظْلِمَ أَوْ أُظْلَمَ، أَوْ أَجْهَلَ أَوْ يُجْهَلَ عَلَيَّ',
    english:
      'In the Name of Allah, I place my trust in Allah, and there is no power nor might except through Allah. O Allah, I seek refuge in You lest I stray or be led astray, slip or be made to slip, wrong or be wronged, or act foolishly or have folly acted against me.',
    reference: 'سنن أبي داود 5094-5095 · Sunan Abi Dawud 5094',
  },
  {
    id: 'prophetic-44',
    category: 'prophetic',
    titleAr: 'دعاء السفر والركوب',
    arabic:
      'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ، سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَٰذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ وَإِنَّا إِلَىٰ رَبِّنَا لَمُنقَلِبُونَ، اللَّهُمَّ إِنَّا نَسْأَلُكَ فِي سَفَرِنَا هَٰذَا الْبِرَّ وَالتَّقْوَى، وَمِنَ الْعَمَلِ مَا تَرْضَى، اللَّهُمَّ هَوِّنْ عَلَيْنَا سَفَرَنَا هَٰذَا وَاطْوِ عَنَّا بُعْدَهُ',
    english:
      'Allah is Greatest (3×). Glory be to Him who has subjected this to us, though we could never have subdued it by ourselves, and indeed to our Lord we shall return. O Allah, we ask You on this journey for righteousness, piety, and deeds pleasing to You; ease our journey and shorten its distance for us.',
    reference: 'صحيح مسلم 1342 · Sahih Muslim 1342',
  },
  {
    id: 'prophetic-45',
    category: 'prophetic',
    titleAr: 'دعاء نزول المطر',
    arabic: 'اللَّهُمَّ صَيِّبًا نَافِعًا · مُطِرْنَا بِفَضْلِ اللَّهِ وَرَحْمَتِهِ',
    english: 'O Allah, make it a beneficial downpour (when rain falls) · We have been blessed with rain by the grace and mercy of Allah (after rain).',
    reference: 'صحيح البخاري 1032 و 846 · Sahih al-Bukhari 1032',
  },
  {
    id: 'prophetic-46',
    category: 'prophetic',
    titleAr: 'دعاء عند هبوب الريح',
    arabic:
      'اللَّهُمَّ إِنِّي أَسْأَلُكَ خَيْرَهَا، وَخَيْرَ مَا فِيهَا، وَخَيْرَ مَا أُرْسِلَتْ بِهِ، وَأَعُوذُ بِكَ مِنْ شَرِّهَا، وَشَرِّ مَا فِيهَا، وَشَرِّ مَا أُرْسِلَتْ بِهِ',
    english:
      'O Allah, I ask You for its good, the good within it, and the good with which it was sent; and I seek refuge in You from its evil, the evil within it, and the evil with which it was sent.',
    reference: 'صحيح مسلم 899 · Sahih Muslim 899',
  },
  {
    id: 'prophetic-47',
    category: 'prophetic',
    titleAr: 'دعاء رؤية الهلال',
    arabic:
      'اللَّهُ أَكْبَرُ، اللَّهُمَّ أَهِلَّهُ عَلَيْنَا بِالْأَمْنِ وَالْإِيمَانِ، وَالسَّلَامَةِ وَالْإِسْلَامِ، وَالتَّوْفِيقِ لِمَا يُحِبُّ رَبُّنَا وَيَرْضَى، رَبُّنَا وَرَبُّكَ اللَّهُ',
    english:
      'Allah is Greatest. O Allah, bring this crescent upon us with security and faith, safety and Islam, and success in what our Lord loves and approves. Our Lord and your Lord is Allah.',
    reference: 'جامع الترمذي 3451 · Jami at-Tirmidhi 3451',
  },
  {
    id: 'prophetic-48',
    category: 'prophetic',
    titleAr: 'دعاء الفزع والقلق في النوم',
    arabic:
      'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ غَضَبِهِ وَعِقَابِهِ وَشَرِّ عِبَادِهِ، وَمِنْ هَمَزَاتِ الشَّيَاطِينِ وَأَنْ يَحْضُرُونِ',
    english:
      'I seek refuge in the perfect words of Allah from His anger and punishment, from the evil of His servants, and from the promptings of devils and their presence.',
    reference: 'سنن أبي داود 3893 · Sunan Abi Dawud 3893',
  },
  {
    id: 'prophetic-49',
    category: 'prophetic',
    titleAr: 'دعاء الاستيقاظ من النوم',
    arabic: 'الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ',
    english: 'All praise is due to Allah who gave us life after causing us to die (sleep), and unto Him is the resurrection.',
    reference: 'صحيح البخاري 6312 · Sahih al-Bukhari 6312',
  },
  {
    id: 'prophetic-50',
    category: 'prophetic',
    titleAr: 'دعاء الاسترجاع عند المصيبة',
    arabic: 'إِنَّا لِلَّهِ وَإِنَّا إِلَيْهِ رَاجِعُونَ، اللَّهُمَّ أْجُرْنِي فِي مُصِيبَتِي وَأَخْلِفْ لِي خَيْرًا مِنْهَا',
    english:
      'Indeed we belong to Allah and to Him we shall return. O Allah, reward me in my affliction and replace it for me with something better.',
    reference: 'صحيح مسلم 918 · Sahih Muslim 918',
  },
  {
    id: 'prophetic-51',
    category: 'prophetic',
    titleAr: 'دعاء كفارة المجلس',
    arabic: 'سُبْحَانَكَ اللَّهُمَّ وَبِحَمْدِكَ، أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا أَنْتَ، أَسْتَغْفِرُكَ وَأَتُوبُ إِلَيْكَ',
    english:
      'Glory be to You, O Allah, and praise be to You. I bear witness that none has the right to be worshipped except You; I seek Your forgiveness and repent to You.',
    reference: 'جامع الترمذي 3433 · Jami at-Tirmidhi 3433',
  },
  {
    id: 'prophetic-52',
    category: 'prophetic',
    titleAr: 'دعاء سؤال الفردوس الأعلى',
    arabic: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ الْفِرْدَوْسَ الْأَعْلَى مِنَ الْجَنَّةِ',
    english: 'O Allah, I ask You for Al-Firdaws, the highest level of Paradise.',
    reference: 'صحيح البخاري 2790 · Sahih al-Bukhari 2790',
  },
  {
    id: 'prophetic-53',
    category: 'prophetic',
    titleAr: 'دعاء التوسل بالاسم الأعظم',
    arabic:
      'اللَّهُمَّ إِنِّي أَسْأَلُكَ بِأَنَّ لَكَ الْحَمْدَ لَا إِلَٰهَ إِلَّا أَنْتَ وَحْدَكَ لَا شَرِيكَ لَكَ، الْمَنَّانُ، بَدِيعُ السَّمَاوَاتِ وَالْأَرْضِ، يَا ذَا الْجَلَالِ وَالْإِكْرَامِ، يَا حَيُّ يَا قَيُّومُ، إِنِّي أَسْأَلُكَ الْجَنَّةَ وَأَعُوذُ بِكَ مِنَ النَّارِ',
    english:
      'O Allah, I ask You by virtue of all praise being Yours — none has the right to be worshipped except You alone, the Bestower of favors, Originator of the heavens and earth, O Possessor of Majesty and Honor, O Ever-Living, O Sustainer — I ask You for Paradise and seek refuge in You from the Fire.',
    reference: 'سنن أبي داود 1495 · Sunan Abi Dawud 1495',
  },
  {
    id: 'prophetic-54',
    category: 'prophetic',
    titleAr: 'دعاء الوقاية من سيئ الأسقام',
    arabic: 'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْبَرَصِ، وَالْجُنُونِ، وَالْجُذَامِ، وَمِنْ سَيِّئِ الْأَسْقَامِ',
    english: 'O Allah, I seek refuge in You from leprosy, madness, elephantiasis, and from all evil diseases.',
    reference: 'سنن أبي داود 1554 · Sunan Abi Dawud 1554',
  },
  {
    id: 'prophetic-55',
    category: 'prophetic',
    titleAr: 'دعاء التسليم والتوكل على الحي القيوم',
    arabic:
      'اللَّهُمَّ لَكَ أَسْلَمْتُ، وَبِكَ آمَنْتُ، وَعَلَيْكَ تَوَكَّلْتُ، وَإِلَيْكَ أَنَبْتُ، وَبِكَ خَاصَمْتُ، اللَّهُمَّ إِنِّي أَعُوذُ بِعِزَّتِكَ لَا إِلَٰهَ إِلَّا أَنْتَ أَنْ تُضِلَّنِي، أَنْتَ الْحَيُّ الَّذِي لَا يَمُوتُ وَالْجِنُّ وَالْإِنْسُ يَمُوتُونَ',
    english:
      'O Allah, to You I have submitted, in You I believe, upon You I rely, to You I turn in repentance, and by Your help I contend. O Allah, I seek refuge in Your might — none has the right to be worshipped except You — lest You let me go astray; You are the Ever-Living who never dies, while jinn and mankind die.',
    reference: 'صحيح مسلم 2717 · Sahih Muslim 2717',
  },
  {
    id: 'prophetic-56',
    category: 'prophetic',
    titleAr: 'دعاء جامع في قيام الليل',
    arabic:
      'اللَّهُمَّ رَبَّ جِبْرَائِيلَ وَمِيكَائِيلَ وَإِسْرَافِيلَ، فَاطِرَ السَّمَاوَاتِ وَالْأَرْضِ، عَالِمَ الْغَيْبِ وَالشَّهَادَةِ، أَنْتَ تَحْكُمُ بَيْنَ عِبَادِكَ فِيمَا كَانُوا فِيهِ يَخْتَلِفُونَ، اهْدِنِي لِمَا اخْتُلِفَ فِيهِ مِنَ الْحَقِّ بِإِذْنِكَ إِنَّكَ تَهْدِي مَنْ تَشَاءُ إِلَى صِرَاطٍ مُسْتَقِيمٍ',
    english:
      'O Allah, Lord of Jibril, Mika’il, and Israfil, Creator of the heavens and the earth, Knower of the unseen and the seen, You judge between Your servants concerning that over which they used to differ; guide me by Your permission to the truth in that wherein people differed. Indeed, You guide whom You will to a straight path.',
    reference: 'صحيح مسلم 770 · Sahih Muslim 770',
  },

  {
    id: 'prophet-adam-1',
    category: 'prophets',
    titleAr: 'دعاء سيدنا آدم وحواء عليهما السلام',
    arabic:
      'رَبَّنَا ظَلَمْنَا أَنفُسَنَا وَإِن لَّمْ تَغْفِرْ لَنَا وَتَرْحَمْنَا لَنَكُونَنَّ مِنَ الْخَاسِرِينَ',
    english:
      'Our Lord, we have wronged ourselves, and if You do not forgive us and have mercy upon us, we will surely be among the losers.',
    reference: 'سورة الأعراف 23 · Prophet Adam (AS) — 7:23',
  },
  {
    id: 'prophet-nuh-1',
    category: 'prophets',
    titleAr: 'دعاء سيدنا نوح عليه السلام — طلب المغفرة والرحمة',
    arabic:
      'رَبِّ إِنِّي أَعُوذُ بِكَ أَنْ أَسْأَلَكَ مَا لَيْسَ لِي بِهِ عِلْمٌ ۖ وَإِلَّا تَغْفِرْ لِي وَتَرْحَمْنِي أَكُن مِّنَ الْخَاسِرِينَ',
    english:
      'My Lord, I seek refuge in You from asking You that of which I have no knowledge. And unless You forgive me and have mercy upon me, I will be among the losers.',
    reference: 'سورة هود 47 · Prophet Nuh (AS) — 11:47',
  },
  {
    id: 'prophet-nuh-2',
    category: 'prophets',
    titleAr: 'دعاء سيدنا نوح عليه السلام — للوالدين والمؤمنين',
    arabic:
      'رَبِّ اغْفِرْ لِي وَلِوَالِدَيَّ وَلِمَن دَخَلَ بَيْتِيَ مُؤْمِنًا وَلِلْمُؤْمِنِينَ وَالْمُؤْمِنَاتِ',
    english:
      'My Lord, forgive me and my parents and whoever enters my house a believer, and the believing men and believing women.',
    reference: 'سورة نوح 28 · Prophet Nuh (AS) — 71:28',
  },
  {
    id: 'prophet-nuh-3',
    category: 'prophets',
    titleAr: 'دعاء سيدنا نوح عليه السلام — المنزل المبارك',
    arabic: 'رَبِّ أَنزِلْنِي مُنزَلًا مُّبَارَكًا وَأَنتَ خَيْرُ الْمُنزِلِينَ',
    english: 'My Lord, let me land at a blessed landing place, and You are the best to accommodate.',
    reference: 'سورة المؤمنون 29 · Prophet Nuh (AS) — 23:29',
  },
  {
    id: 'prophet-nuh-4',
    category: 'prophets',
    titleAr: 'دعاء سيدنا نوح عليه السلام — طلب النصر',
    arabic: 'أَنِّي مَغْلُوبٌ فَانتَصِرْ',
    english: 'Indeed, I am overpowered, so help and grant victory.',
    reference: 'سورة القمر 10 · Prophet Nuh (AS) — 54:10',
  },
  {
    id: 'prophet-ibrahim-1',
    category: 'prophets',
    titleAr: 'دعاء سيدنا إبراهيم وإسماعيل عليهما السلام — تقبّل العمل',
    arabic:
      'رَبَّنَا تَقَبَّلْ مِنَّا ۖ إِنَّكَ أَنتَ السَّمِيعُ الْعَلِيمُ ۝ رَبَّنَا وَاجْعَلْنَا مُسْلِمَيْنِ لَكَ وَمِن ذُرِّيَّتِنَا أُمَّةً مُّسْلِمَةً لَّكَ وَأَرِنَا مَنَاسِكَنَا وَتُبْ عَلَيْنَا ۖ إِنَّكَ أَنتَ التَّوَّابُ الرَّحِيمُ',
    english:
      'Our Lord, accept this from us; indeed You are the Hearing, the Knowing. Our Lord, make us Muslims in submission to You and from our descendants a Muslim nation, show us our rites, and accept our repentance. Indeed, You are the Accepting of repentance, the Merciful.',
    reference: 'سورة البقرة 127-128 · Prophets Ibrahim & Ismail (AS) — 2:127-128',
  },
  {
    id: 'prophet-ibrahim-2',
    category: 'prophets',
    titleAr: 'دعاء سيدنا إبراهيم عليه السلام — إقامة الصلاة والذرية',
    arabic:
      'رَبِّ اجْعَلْنِي مُقِيمَ الصَّلَاةِ وَمِن ذُرِّيَّتِي ۚ رَبَّنَا وَتَقَبَّلْ دُعَاءِ ۝ رَبَّنَا اغْفِرْ لِي وَلِوَالِدَيَّ وَلِلْمُؤْمِنِينَ يَوْمَ يَقُومُ الْحِسَابُ',
    english:
      'My Lord, make me an establisher of prayer, and from my descendants. Our Lord, accept my supplication. Our Lord, forgive me, my parents, and the believers the Day the account is established.',
    reference: 'سورة إبراهيم 40-41 · Prophet Ibrahim (AS) — 14:40-41',
  },
  {
    id: 'prophet-ibrahim-3',
    category: 'prophets',
    titleAr: 'دعاء سيدنا إبراهيم عليه السلام — الحكم والصالحين وجنة النعيم',
    arabic:
      'رَبِّ هَبْ لِي حُكْمًا وَأَلْحِقْنِي بِالصَّالِحِينَ ۝ وَاجْعَل لِّي لِسَانَ صِدْقٍ فِي الْآخِرِينَ ۝ وَاجْعَلْنِي مِن وَرَثَةِ جَنَّةِ النَّعِيمِ',
    english:
      'My Lord, grant me wisdom and join me with the righteous. Grant me a reputation of honor among later generations, and place me among the inheritors of the Garden of Pleasure.',
    reference: 'سورة الشعراء 83-85 · Prophet Ibrahim (AS) — 26:83-85',
  },
  {
    id: 'prophet-ibrahim-4',
    category: 'prophets',
    titleAr: 'دعاء سيدنا إبراهيم عليه السلام — الذرية الصالحة',
    arabic: 'رَبِّ هَبْ لِي مِنَ الصَّالِحِينَ',
    english: 'My Lord, grant me a child from among the righteous.',
    reference: 'سورة الصافات 100 · Prophet Ibrahim (AS) — 37:100',
  },
  {
    id: 'prophet-ibrahim-5',
    category: 'prophets',
    titleAr: 'دعاء سيدنا إبراهيم عليه السلام — التوكل والإنابة',
    arabic:
      'رَبَّنَا عَلَيْكَ تَوَكَّلْنَا وَإِلَيْكَ أَنَبْنَا وَإِلَيْكَ الْمَصِيرُ ۝ رَبَّنَا لَا تَجْعَلْنَا فِتْنَةً لِّلَّذِينَ كَفَرُوا وَاغْفِرْ لَنَا رَبَّنَا ۖ إِنَّكَ أَنتَ الْعَزِيزُ الْحَكِيمُ',
    english:
      'Our Lord, upon You we have relied, to You we have returned, and to You is the destination. Our Lord, make us not a trial for those who disbelieve, and forgive us, our Lord. Indeed, You are the Exalted in Might, the Wise.',
    reference: 'سورة الممتحنة 4-5 · Prophet Ibrahim (AS) — 60:4-5',
  },
  {
    id: 'prophet-ibrahim-6',
    category: 'prophets',
    titleAr: 'دعاء سيدنا إبراهيم عليه السلام — أمن البلد والرزق',
    arabic:
      'رَبِّ اجْعَلْ هَٰذَا بَلَدًا آمِنًا وَارْزُقْ أَهْلَهُ مِنَ الثَّمَرَاتِ مَنْ آمَنَ مِنْهُم بِاللَّهِ وَالْيَوْمِ الْآخِرِ',
    english:
      'My Lord, make this a secure city and provide its people with fruits — whoever of them believes in Allah and the Last Day.',
    reference: 'سورة البقرة 126 · Prophet Ibrahim (AS) — 2:126',
  },
  {
    id: 'prophet-lut-1',
    category: 'prophets',
    titleAr: 'دعاء سيدنا لوط عليه السلام — النجاة للأهل',
    arabic: 'رَبِّ نَجِّنِي وَأَهْلِي مِمَّا يَعْمَلُونَ',
    english: 'My Lord, save me and my family from what they do.',
    reference: 'سورة الشعراء 169 · Prophet Lut (AS) — 26:169',
  },
  {
    id: 'prophet-lut-2',
    category: 'prophets',
    titleAr: 'دعاء سيدنا لوط عليه السلام — النصر على المفسدين',
    arabic: 'رَبِّ انصُرْنِي عَلَى الْقَوْمِ الْمُفْسِدِينَ',
    english: 'My Lord, support me against the corrupting people.',
    reference: 'سورة العنكبوت 30 · Prophet Lut (AS) — 29:30',
  },
  {
    id: 'prophet-yaqub-1',
    category: 'prophets',
    titleAr: 'دعاء سيدنا يعقوب عليه السلام — الشكوى إلى الله وحده',
    arabic: 'إِنَّمَا أَشْكُو بَثِّي وَحُزْنِي إِلَى اللَّهِ وَأَعْلَمُ مِنَ اللَّهِ مَا لَا تَعْلَمُونَ',
    english:
      'I only complain of my suffering and my grief to Allah, and I know from Allah that which you do not know.',
    reference: 'سورة يوسف 86 · Prophet Ya‘qub (AS) — 12:86',
  },
  {
    id: 'prophet-yusuf-1',
    category: 'prophets',
    titleAr: 'دعاء سيدنا يوسف عليه السلام — حسن الخاتمة والولاية',
    arabic:
      'فَاطِرَ السَّمَاوَاتِ وَالْأَرْضِ أَنتَ وَلِيِّي فِي الدُّنْيَا وَالْآخِرَةِ ۖ تَوَفَّنِي مُسْلِمًا وَأَلْحِقْنِي بِالصَّالِحِينَ',
    english:
      'Creator of the heavens and earth, You are my Protector in this world and in the Hereafter. Cause me to die a Muslim and join me with the righteous.',
    reference: 'سورة يوسف 101 · Prophet Yusuf (AS) — 12:101',
  },
  {
    id: 'prophet-ayyub-1',
    category: 'prophets',
    titleAr: 'دعاء سيدنا أيوب عليه السلام — كشف الضر والشفاء',
    arabic: 'أَنِّي مَسَّنِيَ الضُّرُّ وَأَنتَ أَرْحَمُ الرَّاحِمِينَ',
    english: 'Indeed, adversity has touched me, and You are the Most Merciful of the merciful.',
    reference: 'سورة الأنبياء 83 · Prophet Ayyub (AS) — 21:83',
  },
  {
    id: 'prophet-shuayb-1',
    category: 'prophets',
    titleAr: 'دعاء سيدنا شعيب عليه السلام — الفتح بالحق والتوكل',
    arabic:
      'وَسِعَ رَبُّنَا كُلَّ شَيْءٍ عِلْمًا ۚ عَلَى اللَّهِ تَوَكَّلْنَا ۚ رَبَّنَا افْتَحْ بَيْنَنَا وَبَيْنَ قَوْمِنَا بِالْحَقِّ وَأَنتَ خَيْرُ الْفَاتِحِينَ',
    english:
      'Our Lord has encompassed all things in knowledge. Upon Allah we have relied. Our Lord, decide between us and our people in truth, and You are the best of those who give decision.',
    reference: 'سورة الأعراف 89 · Prophet Shu‘ayb (AS) — 7:89',
  },
  {
    id: 'prophet-musa-1',
    category: 'prophets',
    titleAr: 'دعاء سيدنا موسى عليه السلام — شرح الصدر وتيسير الأمر',
    arabic:
      'رَبِّ اشْرَحْ لِي صَدْرِي ۝ وَيَسِّرْ لِي أَمْرِي ۝ وَاحْلُلْ عُقْدَةً مِّن لِّسَانِي ۝ يَفْقَهُوا قَوْلِي',
    english:
      'My Lord, expand for me my chest, ease for me my task, and untie the knot from my tongue so they may understand my speech.',
    reference: 'سورة طه 25-28 · Prophet Musa (AS) — 20:25-28',
  },
  {
    id: 'prophet-musa-2',
    category: 'prophets',
    titleAr: 'دعاء سيدنا موسى عليه السلام — طلب الخير والرزق',
    arabic: 'رَبِّ إِنِّي لِمَا أَنزَلْتَ إِلَيَّ مِنْ خَيْرٍ فَقِيرٌ',
    english: 'My Lord, indeed I am, for whatever good You would send down to me, in need.',
    reference: 'سورة القصص 24 · Prophet Musa (AS) — 28:24',
  },
  {
    id: 'prophet-musa-3',
    category: 'prophets',
    titleAr: 'دعاء سيدنا موسى عليه السلام — التوبة والمغفرة',
    arabic: 'رَبِّ إِنِّي ظَلَمْتُ نَفْسِي فَاغْفِرْ لِي',
    english: 'My Lord, indeed I have wronged myself, so forgive me.',
    reference: 'سورة القصص 16 · Prophet Musa (AS) — 28:16',
  },
  {
    id: 'prophet-musa-4',
    category: 'prophets',
    titleAr: 'دعاء سيدنا موسى عليه السلام — النجاة من الظالمين',
    arabic: 'رَبِّ نَجِّنِي مِنَ الْقَوْمِ الظَّالِمِينَ',
    english: 'My Lord, save me from the wrongdoing people.',
    reference: 'سورة القصص 21 · Prophet Musa (AS) — 28:21',
  },
  {
    id: 'prophet-musa-5',
    category: 'prophets',
    titleAr: 'دعاء سيدنا موسى عليه السلام — الرحمة والمغفرة له ولأخيه',
    arabic: 'رَبِّ اغْفِرْ لِي وَلِأَخِي وَأَدْخِلْنَا فِي رَحْمَتِكَ ۖ وَأَنتَ أَرْحَمُ الرَّاحِمِينَ',
    english:
      'My Lord, forgive me and my brother and admit us into Your mercy, for You are the Most Merciful of the merciful.',
    reference: 'سورة الأعراف 151 · Prophet Musa (AS) — 7:151',
  },
  {
    id: 'prophet-musa-6',
    category: 'prophets',
    titleAr: 'دعاء سيدنا موسى عليه السلام — الولاية وحسنة الدارين',
    arabic:
      'أَنتَ وَلِيُّنَا فَاغْفِرْ لَنَا وَارْحَمْنَا ۖ وَأَنتَ خَيْرُ الْغَافِرِينَ ۝ وَاكْتُبْ لَنَا فِي هَٰذِهِ الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ إِنَّا هُدْنَا إِلَيْكَ',
    english:
      'You are our Protector, so forgive us and have mercy upon us; You are the best of forgivers. And decree for us in this world that which is good and also in the Hereafter; indeed, we have turned back to You.',
    reference: 'سورة الأعراف 155-156 · Prophet Musa (AS) — 7:155-156',
  },
  {
    id: 'prophet-musa-7',
    category: 'prophets',
    titleAr: 'دعاء سيدنا موسى عليه السلام — البراءة من المجرمين',
    arabic: 'رَبِّ بِمَا أَنْعَمْتَ عَلَيَّ فَلَنْ أَكُونَ ظَهِيرًا لِّلْمُجْرِمِينَ',
    english: 'My Lord, for the favor You bestowed upon me, I will never be an assistant to the criminals.',
    reference: 'سورة القصص 17 · Prophet Musa (AS) — 28:17',
  },
  {
    id: 'prophet-dawud-1',
    category: 'prophets',
    titleAr: 'دعاء المؤمنين مع طالوت وسيدنا داود عليه السلام — الصبر والثبات',
    arabic: 'رَبَّنَا أَفْرِغْ عَلَيْنَا صَبْرًا وَثَبِّتْ أَقْدَامَنَا وَانصُرْنَا عَلَى الْقَوْمِ الْكَافِرِينَ',
    english:
      'Our Lord, pour upon us patience and plant firmly our feet and give us victory over the disbelieving people.',
    reference: 'سورة البقرة 250 · Talut & Prophet Dawud (AS) — 2:250',
  },
  {
    id: 'prophet-sulayman-1',
    category: 'prophets',
    titleAr: 'دعاء سيدنا سليمان عليه السلام — شكر النعمة والعمل الصالح',
    arabic:
      'رَبِّ أَوْزِعْنِي أَنْ أَشْكُرَ نِعْمَتَكَ الَّتِي أَنْعَمْتَ عَلَيَّ وَعَلَىٰ وَالِدَيَّ وَأَنْ أَعْمَلَ صَالِحًا تَرْضَاهُ وَأَدْخِلْنِي بِرَحْمَتِكَ فِي عِبَادِكَ الصَّالِحِينَ',
    english:
      'My Lord, enable me to be grateful for Your favor which You have bestowed upon me and upon my parents, and to do righteousness of which You approve. And admit me by Your mercy into the ranks of Your righteous servants.',
    reference: 'سورة النمل 19 · Prophet Sulayman (AS) — 27:19',
  },
  {
    id: 'prophet-sulayman-2',
    category: 'prophets',
    titleAr: 'دعاء سيدنا سليمان عليه السلام — المغفرة والفضل',
    arabic: 'رَبِّ اغْفِرْ لِي وَهَبْ لِي مُلْكًا لَّا يَنبَغِي لِأَحَدٍ مِّن بَعْدِي ۖ إِنَّكَ أَنتَ الْوَهَّابُ',
    english:
      'My Lord, forgive me and grant me a kingdom such as will not belong to anyone after me. Indeed, You are the Bestower.',
    reference: 'سورة ص 35 · Prophet Sulayman (AS) — 38:35',
  },
  {
    id: 'prophet-yunus-1',
    category: 'prophets',
    titleAr: 'دعاء سيدنا يونس عليه السلام — دعاء ذي النون',
    arabic: 'لَا إِلَٰهَ إِلَّا أَنتَ سُبْحَانَكَ إِنِّي كُنتُ مِنَ الظَّالِمِينَ',
    english:
      'There is no deity except You; exalted are You. Indeed, I have been of the wrongdoers.',
    reference: 'سورة الأنبياء 87 · Prophet Yunus (AS) — 21:87',
  },
  {
    id: 'prophet-zakariya-1',
    category: 'prophets',
    titleAr: 'دعاء سيدنا زكريا عليه السلام — الذرية الطيبة',
    arabic: 'رَبِّ هَبْ لِي مِن لَّدُنكَ ذُرِّيَّةً طَيِّبَةً ۖ إِنَّكَ سَمِيعُ الدُّعَاءِ',
    english: 'My Lord, grant me from Yourself a good offspring. Indeed, You are the Hearer of supplication.',
    reference: 'سورة آل عمران 38 · Prophet Zakariya (AS) — 3:38',
  },
  {
    id: 'prophet-zakariya-2',
    category: 'prophets',
    titleAr: 'دعاء سيدنا زكريا عليه السلام — دعاء الخلف الصالح',
    arabic: 'رَبِّ لَا تَذَرْنِي فَرْدًا وَأَنتَ خَيْرُ الْوَارِثِينَ',
    english: 'My Lord, do not leave me alone without an heir, while You are the best of inheritors.',
    reference: 'سورة الأنبياء 89 · Prophet Zakariya (AS) — 21:89',
  },
  {
    id: 'prophet-isa-1',
    category: 'prophets',
    titleAr: 'دعاء سيدنا عيسى عليه السلام — الرزق والبركة',
    arabic:
      'اللَّهُمَّ رَبَّنَا أَنزِلْ عَلَيْنَا مَائِدَةً مِّنَ السَّمَاءِ تَكُونُ لَنَا عِيدًا لِّأَوَّلِنَا وَآخِرِنَا وَآيَةً مِّنكَ ۖ وَارْزُقْنَا وَأَنتَ خَيْرُ الرَّازِقِينَ',
    english:
      'O Allah, our Lord, send down to us a table spread with sustenance from the heaven to be for us a festival for the first of us and the last of us and a sign from You. And provide for us, and You are the best of providers.',
    reference: 'سورة المائدة 114 · Prophet ‘Isa (AS) — 5:114',
  },
  {
    id: 'prophet-muhammad-q1',
    category: 'prophets',
    titleAr: 'دعاء سيدنا محمد ﷺ في القرآن — زيادة العلم',
    arabic: 'رَبِّ زِدْنِي عِلْمًا',
    english: 'My Lord, increase me in knowledge.',
    reference: 'سورة طه 114 · Prophet Muhammad ﷺ — 20:114',
  },
  {
    id: 'prophet-muhammad-q2',
    category: 'prophets',
    titleAr: 'دعاء سيدنا محمد ﷺ في القرآن — مدخل الصدق والسلطان النصير',
    arabic:
      'رَبِّ أَدْخِلْنِي مُدْخَلَ صِدْقٍ وَأَخْرِجْنِي مُخْرَجَ صِدْقٍ وَاجْعَل لِّي مِن لَّدُنكَ سُلْطَانًا نَّصِيرًا',
    english:
      'My Lord, cause me to enter a sound entrance and to exit a sound exit and grant me from Yourself a supporting authority.',
    reference: 'سورة الإسراء 80 · Prophet Muhammad ﷺ — 17:80',
  },
  {
    id: 'prophet-muhammad-q3',
    category: 'prophets',
    titleAr: 'دعاء سيدنا محمد ﷺ في القرآن — الاستعاذة من الشياطين',
    arabic: 'رَبِّ أَعُوذُ بِكَ مِنْ هَمَزَاتِ الشَّيَاطِينِ ۝ وَأَعُوذُ بِكَ رَبِّ أَن يَحْضُرُونِ',
    english:
      'My Lord, I seek refuge in You from the incitements of the devils, and I seek refuge in You, my Lord, lest they be present with me.',
    reference: 'سورة المؤمنون 97-98 · Prophet Muhammad ﷺ — 23:97-98',
  },
  {
    id: 'prophet-muhammad-q4',
    category: 'prophets',
    titleAr: 'دعاء سيدنا محمد ﷺ في القرآن — المغفرة والرحمة',
    arabic: 'رَبِّ اغْفِرْ وَارْحَمْ وَأَنتَ خَيْرُ الرَّاحِمِينَ',
    english: 'My Lord, forgive and have mercy, and You are the best of the merciful.',
    reference: 'سورة المؤمنون 118 · Prophet Muhammad ﷺ — 23:118',
  },
  {
    id: 'prophet-muhammad-q5',
    category: 'prophets',
    titleAr: 'دعاء سيدنا محمد ﷺ في القرآن — اللهم مالك الملك',
    arabic:
      'اللَّهُمَّ مَالِكَ الْمُلْكِ تُؤْتِي الْمُلْكَ مَن تَشَاءُ وَتَنزِعُ الْمُلْكَ مِمَّن تَشَاءُ وَتُعِزُّ مَن تَشَاءُ وَتُذِلُّ مَن تَشَاءُ ۖ بِيَدِكَ الْخَيْرُ ۖ إِنَّكَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ',
    english:
      'O Allah, Owner of Sovereignty, You give sovereignty to whom You will and take sovereignty away from whom You will. You honor whom You will and humble whom You will. In Your hand is all good; indeed You are over all things competent.',
    reference: 'سورة آل عمران 26 · Prophet Muhammad ﷺ — 3:26',
  },

  {
    id: 'quranic-1',
    category: 'quranic',
    titleAr: 'دعاء حسنة الدنيا والآخرة',
    arabic: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
    english:
      'Our Lord, grant us good in this world and good in the Hereafter, and protect us from the punishment of the Fire.',
    reference: 'سورة البقرة 201 · Surah Al-Baqarah 2:201',
  },
  {
    id: 'quranic-2',
    category: 'quranic',
    titleAr: 'دعاء ثبات القلوب والرحمة',
    arabic: 'رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِن لَّدُنكَ رَحْمَةً ۚ إِنَّكَ أَنتَ الْوَهَّابُ',
    english:
      'Our Lord, let not our hearts deviate after You have guided us, and grant us mercy from Yourself. Indeed, You are the Bestower.',
    reference: 'سورة آل عمران 8 · Surah Aal-Imran 3:8',
  },
  {
    id: 'quranic-3',
    category: 'quranic',
    titleAr: 'دعاء قرة العين في الأزواج والذرية',
    arabic: 'رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ وَاجْعَلْنَا لِلْمُتَّقِينَ إِمَامًا',
    english:
      'Our Lord, grant us from among our spouses and offspring comfort to our eyes, and make us an example for the righteous.',
    reference: 'سورة الفرقان 74 · Surah Al-Furqan 25:74',
  },
  {
    id: 'quranic-4',
    category: 'quranic',
    titleAr: 'دعاء خواتيم سورة البقرة',
    arabic:
      'رَبَّنَا لَا تُؤَاخِذْنَا إِن نَّسِينَا أَوْ أَخْطَأْنَا ۚ رَبَّنَا وَلَا تَحْمِلْ عَلَيْنَا إِصْرًا كَمَا حَمَلْتَهُ عَلَى الَّذِينَ مِن قَبْلِنَا ۚ رَبَّنَا وَلَا تُحَمِّلْنَا مَا لَا طَاقَةَ لَنَا بِهِ ۖ وَاعْفُ عَنَّا وَاغْفِرْ لَنَا وَارْحَمْنَا ۚ أَنتَ مَوْلَانَا فَانصُرْنَا عَلَى الْقَوْمِ الْكَافِرِينَ',
    english:
      'Our Lord, do not impose blame upon us if we have forgotten or erred. Our Lord, lay not upon us a burden like that upon those before us, nor burden us with what we cannot bear. Pardon us, forgive us, and have mercy upon us. You are our Protector, so give us victory over the disbelieving people.',
    reference: 'سورة البقرة 286 · Surah Al-Baqarah 2:286',
  },
  {
    id: 'quranic-5',
    category: 'quranic',
    titleAr: 'دعاء الإيمان والمغفرة',
    arabic: 'رَبَّنَا إِنَّنَا آمَنَّا فَاغْفِرْ لَنَا ذُنُوبَنَا وَقِنَا عَذَابَ النَّارِ',
    english: 'Our Lord, indeed we have believed, so forgive us our sins and protect us from the punishment of the Fire.',
    reference: 'سورة آل عمران 16 · Surah Aal-Imran 3:16',
  },
  {
    id: 'quranic-6',
    category: 'quranic',
    titleAr: 'دعاء المغفرة وتثبيت الأقدام',
    arabic:
      'رَبَّنَا اغْفِرْ لَنَا ذُنُوبَنَا وَإِسْرَافَنَا فِي أَمْرِنَا وَثَبِّتْ أَقْدَامَنَا وَانصُرْنَا عَلَى الْقَوْمِ الْكَافِرِينَ',
    english:
      'Our Lord, forgive us our sins and the excess in our affairs, plant firmly our feet, and give us victory over the disbelieving people.',
    reference: 'سورة آل عمران 147 · Surah Aal-Imran 3:147',
  },
  {
    id: 'quranic-7',
    category: 'quranic',
    titleAr: 'دعاء أولي الألباب',
    arabic:
      'رَبَّنَا إِنَّنَا سَمِعْنَا مُنَادِيًا يُنَادِي لِلْإِيمَانِ أَنْ آمِنُوا بِرَبِّكُمْ فَآمَنَّا ۚ رَبَّنَا فَاغْفِرْ لَنَا ذُنُوبَنَا وَكَفِّرْ عَنَّا سَيِّئَاتِنَا وَتَوَفَّنَا مَعَ الْأَبْرَارِ',
    english:
      'Our Lord, indeed we have heard a caller calling to faith, saying, "Believe in your Lord," and we have believed. Our Lord, so forgive us our sins and remove from us our misdeeds and cause us to die with the righteous.',
    reference: 'سورة آل عمران 193 · Surah Aal-Imran 3:193',
  },
  {
    id: 'quranic-8',
    category: 'quranic',
    titleAr: 'دعاء عدم الخزي يوم القيامة',
    arabic: 'رَبَّنَا وَآتِنَا مَا وَعَدتَّنَا عَلَىٰ رُسُلِكَ وَلَا تُخْزِنَا يَوْمَ الْقِيَامَةِ ۗ إِنَّكَ لَا تُخْلِفُ الْمِيعَادَ',
    english:
      'Our Lord, grant us what You promised us through Your messengers and do not disgrace us on the Day of Resurrection. Indeed, You do not fail in Your promise.',
    reference: 'سورة آل عمران 194 · Surah Aal-Imran 3:194',
  },
  {
    id: 'quranic-9',
    category: 'quranic',
    titleAr: 'دعاء الصبر والوفاة على الإسلام',
    arabic: 'رَبَّنَا أَفْرِغْ عَلَيْنَا صَبْرًا وَتَوَفَّنَا مُسْلِمِينَ',
    english: 'Our Lord, pour upon us patience and let us die as Muslims in submission to You.',
    reference: 'سورة الأعراف 126 · Surah Al-A‘raf 7:126',
  },
  {
    id: 'quranic-10',
    category: 'quranic',
    titleAr: 'دعاء أصحاب الكهف — الرحمة والرشد',
    arabic: 'رَبَّنَا آتِنَا مِن لَّدُنكَ رَحْمَةً وَهَيِّئْ لَنَا مِنْ أَمْرِنَا رَشَدًا',
    english: 'Our Lord, grant us from Yourself mercy and prepare for us from our affair right guidance.',
    reference: 'سورة الكهف 10 · Surah Al-Kahf 18:10',
  },
  {
    id: 'quranic-11',
    category: 'quranic',
    titleAr: 'دعاء الرحمة للوالدين',
    arabic: 'رَبِّ ارْحَمْهُمَا كَمَا رَبَّيَانِي صَغِيرًا',
    english: 'My Lord, have mercy upon them as they brought me up when I was small.',
    reference: 'سورة الإسراء 24 · Surah Al-Isra 17:24',
  },
  {
    id: 'quranic-12',
    category: 'quranic',
    titleAr: 'دعاء المؤمنين بالرحمة والمغفرة',
    arabic: 'رَبَّنَا آمَنَّا فَاغْفِرْ لَنَا وَارْحَمْنَا وَأَنتَ خَيْرُ الرَّاحِمِينَ',
    english: 'Our Lord, we have believed, so forgive us and have mercy upon us, and You are the best of the merciful.',
    reference: 'سورة المؤمنون 109 · Surah Al-Mu’minun 23:109',
  },
  {
    id: 'quranic-13',
    category: 'quranic',
    titleAr: 'دعاء عباد الرحمن — صرف عذاب جهنم',
    arabic: 'رَبَّنَا اصْرِفْ عَنَّا عَذَابَ جَهَنَّمَ ۖ إِنَّ عَذَابَهَا كَانَ غَرَامًا',
    english: 'Our Lord, avert from us the punishment of Hell. Indeed, its punishment is ever adhering.',
    reference: 'سورة الفرقان 65 · Surah Al-Furqan 25:65',
  },
  {
    id: 'quranic-14',
    category: 'quranic',
    titleAr: 'دعاء حملة العرش للمؤمنين',
    arabic:
      'رَبَّنَا وَسِعْتَ كُلَّ شَيْءٍ رَّحْمَةً وَعِلْمًا فَاغْفِرْ لِلَّذِينَ تَابُوا وَاتَّبَعُوا سَبِيلَكَ وَقِهِمْ عَذَابَ الْجَحِيمِ',
    english:
      'Our Lord, You have encompassed all things in mercy and knowledge, so forgive those who have repented and followed Your way and protect them from the punishment of Hellfire.',
    reference: 'سورة غافر 7 · Surah Ghafir 40:7',
  },
  {
    id: 'quranic-15',
    category: 'quranic',
    titleAr: 'دعاء سلامة الصدر والمغفرة للمؤمنين',
    arabic:
      'رَبَّنَا اغْفِرْ لَنَا وَلِإِخْوَانِنَا الَّذِينَ سَبَقُونَا بِالْإِيمَانِ وَلَا تَجْعَلْ فِي قُلُوبِنَا غِلًّا لِّلَّذِينَ آمَنُوا رَبَّنَا إِنَّكَ رَءُوفٌ رَّحِيمٌ',
    english:
      'Our Lord, forgive us and our brothers who preceded us in faith and put not in our hearts any resentment toward those who have believed. Our Lord, indeed You are Kind and Merciful.',
    reference: 'سورة الحشر 10 · Surah Al-Hashr 59:10',
  },
  {
    id: 'quranic-16',
    category: 'quranic',
    titleAr: 'دعاء إتمام النور والمغفرة',
    arabic: 'رَبَّنَا أَتْمِمْ لَنَا نُورَنَا وَاغْفِرْ لَنَا ۖ إِنَّكَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ',
    english: 'Our Lord, perfect for us our light and forgive us. Indeed, You are over all things competent.',
    reference: 'سورة التحريم 8 · Surah At-Tahrim 66:8',
  },
  {
    id: 'quranic-17',
    category: 'quranic',
    titleAr: 'دعاء شكر النعمة وإصلاح الذرية',
    arabic:
      'رَبِّ أَوْزِعْنِي أَنْ أَشْكُرَ نِعْمَتَكَ الَّتِي أَنْعَمْتَ عَلَيَّ وَعَلَىٰ وَالِدَيَّ وَأَنْ أَعْمَلَ صَالِحًا تَرْضَاهُ وَأَصْلِحْ لِي فِي ذُرِّيَّتِي ۖ إِنِّي تُبْتُ إِلَيْكَ وَإِنِّي مِنَ الْمُسْلِمِينَ',
    english:
      'My Lord, enable me to be grateful for Your favor upon me and my parents, to work righteousness You approve, and make righteous for me my offspring. Indeed, I have repented to You and I am of the Muslims.',
    reference: 'سورة الأحقاف 15 · Surah Al-Ahqaf 46:15',
  },
  {
    id: 'quranic-18',
    category: 'quranic',
    titleAr: 'دعاء النجاة من القوم الظالمين',
    arabic:
      'عَلَى اللَّهِ تَوَكَّلْنَا رَبَّنَا لَا تَجْعَلْنَا فِتْنَةً لِّلْقَوْمِ الظَّالِمِينَ ۝ وَنَجِّنَا بِرَحْمَتِكَ مِنَ الْقَوْمِ الْكَافِرِينَ',
    english:
      'Upon Allah we rely. Our Lord, make us not a trial for the wrongdoing people, and save us by Your mercy from the disbelieving people.',
    reference: 'سورة يونس 85-86 · Surah Yunus 10:85-86',
  },
];

export const MORNING_AZKAR: ZikrItem[] = [
  {
    id: 'm-kursi',
    arabic:
      'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ',
    english: 'Ayat al-Kursi — Protection from harm until evening.',
    repeat: 1,
    virtue: 'Protected until evening',
  },
  {
    id: 'm-asbahna',
    arabic:
      'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَٰذَا الْيَوْمِ وَخَيْرَ مَا بَعْدَهُ، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَٰذَا الْيَوْمِ وَشَرِّ مَا بَعْدَهُ',
    english:
      'We have reached the morning and at this very time all sovereignty belongs to Allah, and all praise is for Allah. None has the right to be worshipped except Allah alone, without partner; to Him belongs all sovereignty and praise, and He is over all things omnipotent. My Lord, I ask You for the good of this day and the good of what follows it, and I seek refuge in You from the evil of this day and the evil of what follows it.',
    repeat: 1,
    virtue: 'Sahih Muslim 2723',
  },
  {
    id: 'm-sayyid',
    arabic:
      'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَٰهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ',
    english: 'Sayyid al-Istighfar — Master supplication for seeking forgiveness.',
    repeat: 1,
    virtue: 'Sahih al-Bukhari 6306',
  },
  {
    id: 'm-bismillah',
    arabic:
      'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ',
    english: 'In the Name of Allah, with whose Name nothing on earth or in heaven can cause harm, and He is the All-Hearing, All-Knowing.',
    repeat: 3,
    virtue: '3 times in the morning',
  },
  {
    id: 'm-raditu',
    arabic: 'رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ ﷺ نَبِيًّا',
    english: 'I am pleased with Allah as my Lord, Islam as my religion, and Muhammad ﷺ as my Prophet.',
    repeat: 3,
    virtue: '3 times — Allah’s pleasure on Judgment Day',
  },
  {
    id: 'm-hayy',
    arabic: 'يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ، أَصْلِحْ لِي شَأْنِي كُلَّهُ وَلَا تَكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ',
    english: 'O Ever-Living, O Sustainer, in Your mercy I seek relief; rectify all of my affairs and do not leave me to myself even for the blink of an eye.',
    repeat: 1,
    virtue: 'Sunan an-Nasa’i',
  },
  {
    id: 'm-subhanallah',
    arabic: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
    english: 'Glory be to Allah and praise be to Him.',
    repeat: 100,
    virtue: 'Sins forgiven even if like sea foam',
  },
];

export const EVENING_AZKAR: ZikrItem[] = [
  {
    id: 'e-kursi',
    arabic:
      'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ',
    english: 'Ayat al-Kursi — Protection throughout the evening and night.',
    repeat: 1,
    virtue: 'Protected until morning',
  },
  {
    id: 'e-amsayna',
    arabic:
      'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَٰذِهِ اللَّيْلَةِ وَخَيْرَ مَا بَعْدَهَا، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَٰذِهِ اللَّيْلَةِ وَشَرِّ مَا بَعْدَهَا',
    english:
      'We have reached the evening and at this very time all sovereignty belongs to Allah, and all praise is for Allah. None has the right to be worshipped except Allah alone, without partner; to Him belongs all sovereignty and praise, and He is over all things omnipotent. My Lord, I ask You for the good of this night and the good of what follows it, and I seek refuge in You from the evil of this night and the evil of what follows it.',
    repeat: 1,
    virtue: 'Sahih Muslim 2723',
  },
  {
    id: 'e-sayyid',
    arabic:
      'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَٰهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ',
    english: 'Sayyid al-Istighfar — Master supplication for seeking forgiveness.',
    repeat: 1,
    virtue: 'Sahih al-Bukhari 6306',
  },
  {
    id: 'e-kalimat',
    arabic: 'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ',
    english: 'I seek refuge in the perfect words of Allah from the evil of what He has created.',
    repeat: 3,
    virtue: '3 times in the evening',
  },
  {
    id: 'e-bismillah',
    arabic:
      'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ',
    english: 'In the Name of Allah, with whose Name nothing on earth or in heaven can cause harm, and He is the All-Hearing, All-Knowing.',
    repeat: 3,
    virtue: '3 times in the evening',
  },
  {
    id: 'e-hasbi',
    arabic: 'حَسْبِيَ اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ',
    english: 'Allah is sufficient for me; none has the right to be worshipped except Him. Upon Him I rely, and He is Lord of the Mighty Throne.',
    repeat: 7,
    virtue: '7 times — Allah suffices all concerns',
  },
  {
    id: 'e-subhanallah',
    arabic: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
    english: 'Glory be to Allah and praise be to Him.',
    repeat: 100,
    virtue: 'Sins forgiven even if like sea foam',
  },
];

export const NIGHT_AZKAR: ZikrItem[] = [
  {
    id: 'n-baqarah',
    arabic:
      'آمَنَ الرَّسُولُ بِمَا أُنزِلَ إِلَيْهِ مِن رَّبِّهِ وَالْمُؤْمِنُونَ ۚ كُلٌّ آمَنَ بِاللَّهِ وَمَلَائِكَتِهِ وَكُتُبِهِ وَرُسُلِهِ لَا نُفَرِّقُ بَيْنَ أَحَدٍ مِّن رُّسُلِهِ ۚ وَقَالُوا سَمِعْنَا وَأَطَعْنَا ۖ غُفْرَانَكَ رَبَّنَا وَإِلَيْكَ الْمَصِيرُ ۝ لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا ۚ لَهَا مَا كَسَبَتْ وَعَلَيْهَا مَا اكْتَسَبَتْ ۗ رَبَّنَا لَا تُؤَاخِذْنَا إِن نَّسِينَا أَوْ أَخْطَأْنَا ۚ رَبَّنَا وَلَا تَحْمِلْ عَلَيْنَا إِصْرًا كَمَا حَمَلْتَهُ عَلَى الَّذِينَ مِن قَبْلِنَا ۚ رَبَّنَا وَلَا تُحَمِّلْنَا مَا لَا طَاقَةَ لَنَا بِهِ ۖ وَاعْفُ عَنَّا وَاغْفِرْ لَنَا وَارْحَمْنَا ۚ أَنتَ مَوْلَانَا فَانصُرْنَا عَلَى الْقَوْمِ الْكَافِرِينَ',
    english: 'Last two verses of Surah Al-Baqarah — whoever recites them at night, they will suffice him.',
    repeat: 1,
    virtue: 'Sahih al-Bukhari 5009',
  },
  {
    id: 'n-bismika',
    arabic: 'بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا',
    english: 'In Your Name, O Allah, I die (sleep) and I live (wake).',
    repeat: 1,
    virtue: 'Sahih al-Bukhari 6324',
  },
  {
    id: 'n-qini',
    arabic: 'اللَّهُمَّ قِنِي عَذَابَكَ يَوْمَ تَبْعَثُ عِبَادَكَ',
    english: 'O Allah, protect me from Your punishment on the Day You resurrect Your servants.',
    repeat: 3,
    virtue: '3 times before sleep',
  },
  {
    id: 'n-tasbih',
    arabic: 'سُبْحَانَ اللَّهِ (٣٣) · الْحَمْدُ لِلَّهِ (٣٣) · اللَّهُ أَكْبَرُ (٣٤)',
    english: 'SubhanAllah (33), Alhamdulillah (33), Allahu Akbar (34) before sleep.',
    repeat: 1,
    virtue: 'Sahih al-Bukhari 6318',
  },
];

const DUA_INDEX_KEY = 'mawqit_next_dua_index_v1';

export function claimNextRotatingDua(): DuaItem {
  let idx = 0;
  try {
    const raw = localStorage.getItem(DUA_INDEX_KEY);
    if (raw !== null) {
      const parsed = Number(raw);
      if (Number.isInteger(parsed) && parsed >= 0) {
        idx = parsed % ROTATING_DUAS.length;
      }
    }
    localStorage.setItem(DUA_INDEX_KEY, String((idx + 1) % ROTATING_DUAS.length));
  } catch {
    idx = Math.floor(Date.now() / 60000) % ROTATING_DUAS.length;
  }
  return ROTATING_DUAS[idx];
}

export function peekCurrentDua(): DuaItem {
  try {
    const raw = localStorage.getItem(DUA_INDEX_KEY);
    const idx = raw !== null ? Number(raw) % ROTATING_DUAS.length : 0;
    return ROTATING_DUAS[Number.isFinite(idx) && idx >= 0 ? idx : 0];
  } catch {
    return ROTATING_DUAS[0];
  }
}

export function resolveActiveAzkarPeriod(
  now: Date,
  prayerTimes: { fajr: Date; dhuhr: Date; asr: Date; maghrib: Date; isha: Date }
): {
  period: AzkarPeriod;
  titleAr: string;
  titleEn: string;
  windowNote: string;
  items: ZikrItem[];
} {
  const nowMs = now.getTime();
  const fajrMs = prayerTimes.fajr.getTime();
  const asrMs = prayerTimes.asr.getTime();
  const ishaMs = prayerTimes.isha.getTime();

  if (nowMs >= fajrMs && nowMs < asrMs) {
    return {
      period: 'morning',
      titleAr: 'أذكار الصباح',
      titleEn: 'Morning Azkar',
      windowNote: 'Active automatically from Fajr until Asr',
      items: MORNING_AZKAR,
    };
  }

  if (nowMs >= asrMs && nowMs < ishaMs) {
    return {
      period: 'evening',
      titleAr: 'أذكار المساء',
      titleEn: 'Evening Azkar',
      windowNote: 'Active automatically from Asr through Sunset',
      items: EVENING_AZKAR,
    };
  }

  return {
    period: 'night',
    titleAr: 'أذكار المساء والنوم',
    titleEn: 'Night & Evening Azkar',
    windowNote: 'Active automatically after Isha until Fajr',
    items: [...EVENING_AZKAR.slice(0, 4), ...NIGHT_AZKAR],
  };
}
