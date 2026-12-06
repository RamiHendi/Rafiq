import { AzanPhrase, AzanTrack } from '../data/azanTracks';
import { DailyDhikrEntry, DAILY_DHIKR_POOL } from '../data/dailyDhikr';
import {
  AzkarPeriod,
  DuaCategory,
  DuaItem,
  EVENING_AZKAR,
  MORNING_AZKAR,
  NIGHT_AZKAR,
  ROTATING_DUAS,
  ZikrItem,
} from '../data/spiritualContent';
import { getDictionary, toArabicNumerals } from './LanguageContext';
import { AppLanguage } from './types';

export interface LocalizedZikr {
  id: string;
  text: string;
  arabicText?: string;
  repeat: number;
  virtue: string;
}

export interface LocalizedDua {
  id: string;
  category: DuaCategory;
  title: string;
  arabicTitle?: string;
  text: string;
  arabicText?: string;
  reference: string;
}

export interface LocalizedDailyDhikr {
  id: string;
  kindLabel: string;
  title: string;
  arabicTitle?: string;
  text: string;
  arabicText?: string;
  reference: string;
}

const MAQAM_LABELS: Record<AppLanguage, Record<string, string>> = {
  default: {
    Hijaz: 'Hijaz',
    Bayati: 'Bayati',
    Saba: 'Saba',
    Rast: 'Rast',
    Nahawand: 'Nahawand',
    Ajam: 'Ajam',
    Sikah: 'Sikah',
    Kurd: 'Kurd',
  },
  en: {
    Hijaz: 'Hijaz',
    Bayati: 'Bayati',
    Saba: 'Saba',
    Rast: 'Rast',
    Nahawand: 'Nahawand',
    Ajam: 'Ajam',
    Sikah: 'Sikah',
    Kurd: 'Kurd',
  },
  ar: {
    Hijaz: 'الحجاز',
    Bayati: 'البياتي',
    Saba: 'الصبا',
    Rast: 'الرست',
    Nahawand: 'النهاوند',
    Ajam: 'العجم',
    Sikah: 'السيكاه',
    Kurd: 'الكرد',
  },
  fr: {
    Hijaz: 'Hijaz',
    Bayati: 'Bayati',
    Saba: 'Saba',
    Rast: 'Rast',
    Nahawand: 'Nahawand',
    Ajam: 'Ajam',
    Sikah: 'Sikah',
    Kurd: 'Kurd',
  },
  es: {
    Hijaz: 'Hiyaz',
    Bayati: 'Bayati',
    Saba: 'Saba',
    Rast: 'Rast',
    Nahawand: 'Nahawand',
    Ajam: 'Ayam',
    Sikah: 'Sikah',
    Kurd: 'Kurd',
  },
  ru: {
    Hijaz: 'Хиджаз',
    Bayati: 'Баяти',
    Saba: 'Саба',
    Rast: 'Раст',
    Nahawand: 'Нахаванд',
    Ajam: 'Аджам',
    Sikah: 'Сика',
    Kurd: 'Курд',
  },
  fa: {
    Hijaz: 'حجاز',
    Bayati: 'بیاتی',
    Saba: 'صبا',
    Rast: 'راست',
    Nahawand: 'نهاوند',
    Ajam: 'عجم',
    Sikah: 'سه‌گاه',
    Kurd: 'کرد',
  },
};

const ORIGIN_TRANSLATIONS: Record<AppLanguage, Record<string, string>> = {
  default: {},
  en: {},
  ar: {
    'Cairo, Egypt': 'القاهرة، مصر',
    Egypt: 'مصر',
    'Makkah, Saudi Arabia': 'مكة المكرمة، السعودية',
    'Madinah, Saudi Arabia': 'المدينة المنورة، السعودية',
    'Riyadh, Saudi Arabia': 'الرياض، السعودية',
    'Najran, Saudi Arabia': 'نجران، السعودية',
    'Saudi Arabia': 'المملكة العربية السعودية',
    'Al-Quds, Palestine': 'القدس، فلسطين',
    Palestine: 'فلسطين',
    'Kuwait City, Kuwait': 'مدينة الكويت، الكويت',
    Kuwait: 'الكويت',
    Qatar: 'قطر',
    'United Arab Emirates': 'الإمارات',
    Bahrain: 'البحرين',
    Oman: 'عُمان',
    Yemen: 'اليمن',
    Iraq: 'العراق',
    'Amman, Jordan': 'عمّان، الأردن',
    Jordan: 'الأردن',
    Levant: 'بلاد الشام',
    Syria: 'سوريا',
    Algeria: 'الجزائر',
    Morocco: 'المغرب',
    'Istanbul, Turkey': 'إسطنبول، تركيا',
    Turkey: 'تركيا',
    Malaysia: 'ماليزيا',
    Indonesia: 'إندونيسيا',
    Bosnia: 'البوسنة',
  },
  fr: {
    'Cairo, Egypt': 'Le Caire, Égypte',
    Egypt: 'Égypte',
    'Makkah, Saudi Arabia': 'La Mecque, Arabie saoudite',
    'Madinah, Saudi Arabia': 'Médine, Arabie saoudite',
    'Saudi Arabia': 'Arabie saoudite',
    'Al-Quds, Palestine': 'Al-Qods, Palestine',
    Palestine: 'Palestine',
    Kuwait: 'Koweït',
    Qatar: 'Qatar',
    'United Arab Emirates': 'Émirats arabes unis',
    Bahrain: 'Bahreïn',
    Oman: 'Oman',
    Yemen: 'Yémen',
    Iraq: 'Irak',
    'Amman, Jordan': 'Amman, Jordanie',
    Jordan: 'Jordanie',
    Levant: 'Levant',
    Syria: 'Syrie',
    Algeria: 'Algérie',
    Morocco: 'Maroc',
    'Istanbul, Turkey': 'Istanbul, Turquie',
    Turkey: 'Turquie',
  },
  es: {
    'Cairo, Egypt': 'El Cairo, Egipto',
    Egypt: 'Egipto',
    'Makkah, Saudi Arabia': 'La Meca, Arabia Saudí',
    'Madinah, Saudi Arabia': 'Medina, Arabia Saudí',
    'Saudi Arabia': 'Arabia Saudí',
    'Al-Quds, Palestine': 'Al-Quds, Palestina',
    Palestine: 'Palestina',
    Kuwait: 'Kuwait',
    Qatar: 'Catar',
    'United Arab Emirates': 'Emiratos Árabes Unidos',
    Bahrain: 'Baréin',
    Oman: 'Omán',
    Yemen: 'Yemen',
    Iraq: 'Irak',
    'Amman, Jordan': 'Amán, Jordania',
    Jordan: 'Jordania',
    Levant: 'Levante',
    Syria: 'Siria',
    Algeria: 'Argelia',
    Morocco: 'Marruecos',
    'Istanbul, Turkey': 'Estambul, Turquía',
    Turkey: 'Turquía',
  },
  ru: {
    'Cairo, Egypt': 'Каир, Египет',
    Egypt: 'Египет',
    'Makkah, Saudi Arabia': 'Мекка, Саудовская Аравия',
    'Madinah, Saudi Arabia': 'Медина, Саудовская Аравия',
    'Saudi Arabia': 'Саудовская Аравия',
    'Al-Quds, Palestine': 'Иерусалим, Палестина',
    Palestine: 'Палестина',
    Kuwait: 'Кувейт',
    Qatar: 'Катар',
    'United Arab Emirates': 'ОАЭ',
    Bahrain: 'Бахрейн',
    Oman: 'Оман',
    Yemen: 'Йемен',
    Iraq: 'Ирак',
    'Amman, Jordan': 'Амман, Иордания',
    Jordan: 'Иордания',
    Levant: 'Левант',
    Syria: 'Сирия',
    Algeria: 'Алжир',
    Morocco: 'Марокко',
    'Istanbul, Turkey': 'Стамбул, Турция',
    Turkey: 'Турция',
  },
  fa: {
    'Cairo, Egypt': 'قاهره، مصر',
    Egypt: 'مصر',
    'Makkah, Saudi Arabia': 'مکه، عربستان سعودی',
    'Madinah, Saudi Arabia': 'مدینه، عربستان سعودی',
    'Saudi Arabia': 'عربستان سعودی',
    'Al-Quds, Palestine': 'قدس، فلسطین',
    Palestine: 'فلسطین',
    Kuwait: 'کویت',
    Qatar: 'قطر',
    'United Arab Emirates': 'امارات متحده عربی',
    Bahrain: 'بحرین',
    Oman: 'عمان',
    Yemen: 'یمن',
    Iraq: 'عراق',
    'Amman, Jordan': 'امان، اردن',
    Jordan: 'اردن',
    Levant: 'شام',
    Syria: 'سوریه',
    Algeria: 'الجزایر',
    Morocco: 'مراکش',
    'Istanbul, Turkey': 'استانبول، ترکیه',
    Turkey: 'ترکیه',
  },
};

export function localizeAzanTrack(
  track: AzanTrack,
  lang: AppLanguage
): {
  name: string;
  reciter: string;
  origin: string;
  maqam: string;
} {
  const origin = ORIGIN_TRANSLATIONS[lang]?.[track.origin] ?? track.origin;
  const maqam = MAQAM_LABELS[lang]?.[track.maqam] ?? track.maqam;
  if (lang === 'ar' || lang === 'fa') {
    return {
      name: track.nameAr,
      reciter: track.reciterAr,
      origin,
      maqam,
    };
  }
  return {
    name: track.name,
    reciter: track.reciter,
    origin,
    maqam,
  };
}

export function localizeAzanPhrase(phrase: AzanPhrase, lang: AppLanguage): string {
  const p = getDictionary(lang).azanPhrases;
  if (phrase.isPostDua) {
    if (phrase.arabic.includes('اللَّهُمَّ الْمَقَامَ')) {
      return p.postDuaAllahumma;
    }
    return p.postDuaStandard;
  }
  if (phrase.arabic.includes('الصَّلَاةُ خَيْرٌ')) return p.fajrTathweeb;
  if (phrase.arabic.includes('حَيَّ عَلَى الصَّلَاةِ')) return p.hayyaSalah;
  if (phrase.arabic.includes('حَيَّ عَلَى الْفَلَاحِ')) return p.hayyaFalah;
  if (phrase.arabic.includes('مُحَمَّدًا رَسُولُ')) return p.shahadaRasul;
  if (phrase.arabic.includes('أَشْهَدُ أَنْ لَا إِلَٰهَ')) return p.shahadaAllah;
  if (phrase.arabic.includes('لَا إِلَٰهَ إِلَّا اللَّهُ')) return p.tahlil;
  if (phrase.arabic.includes('،')) return p.takbirPair;
  return p.takbirSingle;
}

export function localizeReference(ref: string, lang: AppLanguage): string {
  const parts = ref.split('·').map((s) => s.trim()).filter(Boolean);
  const arabicPart = parts.find((part) => /[\u0600-\u06FF]/.test(part));
  const latinPart = parts.find((part) => !/[\u0600-\u06FF]/.test(part));

  if (lang === 'ar') {
    const resolved = arabicPart ?? translateReferenceSimple(ref, 'ar');
    return toArabicNumerals(resolved);
  }
  if (lang === 'fa') {
    const base = arabicPart ?? ref;
    return base
      .replace(/^سورة /, 'سوره ')
      .replace(/Sahih al-Bukhari/gi, 'صحیح بخاری')
      .replace(/Sahih Muslim/gi, 'صحیح مسلم')
      .replace(/Sunan Abi Dawud/gi, 'سنن ابوداوود')
      .replace(/Jami at-Tirmidhi/gi, 'جامع ترمذی')
      .replace(/Sunan an-Nasa.?i/gi, 'سنن نسایی')
      .replace(/Sunan Ibn Majah/gi, 'سنن ابن ماجه')
      .replace(/Musnad Ahmad/gi, 'مسند احمد')
      .replace(/Surah /gi, 'سوره ');
  }

  const baseLatin = latinPart ?? ref;
  if (lang === 'en' || lang === 'default') return baseLatin;
  return translateReferenceSimple(baseLatin, lang);
}

function translateReferenceSimple(ref: string, lang: AppLanguage): string {
  if (lang === 'ar') {
    return ref
      .replace(/Sahih al-Bukhari/gi, 'صحيح البخاري')
      .replace(/Sahih Muslim/gi, 'صحيح مسلم')
      .replace(/Sunan Abi Dawud/gi, 'سنن أبي داود')
      .replace(/Jami at-Tirmidhi/gi, 'جامع الترمذي')
      .replace(/Sunan an-Nasa.?i/gi, 'سنن النسائي')
      .replace(/Sunan Ibn Majah/gi, 'سنن ابن ماجه')
      .replace(/Musnad Ahmad/gi, 'مسند أحمد')
      .replace(/Surah /gi, 'سورة ');
  }
  if (lang === 'fr') {
    return ref
      .replace(/Surah /gi, 'Sourate ')
      .replace(/Sahih al-Bukhari/gi, 'Sahih al-Boukhari')
      .replace(/Sahih Muslim/gi, 'Sahih Mouslim')
      .replace(/Sunan Abi Dawud/gi, 'Sounan Abou Dawoud')
      .replace(/Jami at-Tirmidhi/gi, 'Jami at-Tirmidhi')
      .replace(/Sunan an-Nasa.?i/gi, "Sounan an-Nasa'i")
      .replace(/Sunan Ibn Majah/gi, 'Sounan Ibn Majah');
  }
  if (lang === 'es') {
    return ref
      .replace(/Surah /gi, 'Sura ')
      .replace(/Sahih al-Bukhari/gi, 'Sahih al-Bujari')
      .replace(/Sahih Muslim/gi, 'Sahih Muslim')
      .replace(/Sunan Abi Dawud/gi, 'Sunan Abi Dawud')
      .replace(/Jami at-Tirmidhi/gi, 'Yami at-Tirmidhi');
  }
  if (lang === 'ru') {
    return ref
      .replace(/Surah /gi, 'Сура ')
      .replace(/Sahih al-Bukhari/gi, 'Сахих аль-Бухари')
      .replace(/Sahih Muslim/gi, 'Сахих Муслим')
      .replace(/Sunan Abi Dawud/gi, 'Сунан Абу Дауда')
      .replace(/Jami at-Tirmidhi/gi, 'Джами ат-Тирмизи')
      .replace(/Sunan an-Nasa.?i/gi, 'Сунан ан-Насаи')
      .replace(/Sunan Ibn Majah/gi, 'Сунан Ибн Маджи')
      .replace(/Musnad Ahmad/gi, 'Муснад Ахмада');
  }
  return ref;
}

const AZKAR_TRANSLATIONS: Record<
  Exclude<AppLanguage, 'en' | 'default'>,
  Record<string, { text?: string; virtue: string }>
> = {
  ar: {
    'm-kursi': { virtue: 'حفظ من كل سوء حتى المساء' },
    'm-asbahna': { virtue: 'صحيح مسلم ٢٧٢٣' },
    'm-sayyid': { virtue: 'سيد الاستغفار · صحيح البخاري ٦٣٠٦' },
    'm-bismillah': { virtue: '٣ مرات صباحاً — لا يضره شيء' },
    'm-raditu': { virtue: '٣ مرات — حق على الله أن يرضيه' },
    'm-hayy': { virtue: 'سنن النسائي' },
    'm-subhanallah': { virtue: '١٠٠ مرة — حُطّت خطاياه وإن كانت مثل زبد البحر' },
    'e-kursi': { virtue: 'حفظ من كل سوء حتى الصباح' },
    'e-amsayna': { virtue: 'صحيح مسلم ٢٧٢٣' },
    'e-sayyid': { virtue: 'سيد الاستغفار · صحيح البخاري ٦٣٠٦' },
    'e-kalimat': { virtue: '٣ مرات مساءً للتحصين' },
    'e-bismillah': { virtue: '٣ مرات مساءً — لا يضره شيء' },
    'e-hasbi': { virtue: '٧ مرات — كفاه الله ما أهمه' },
    'e-subhanallah': { virtue: '١٠٠ مرة — حُطّت خطاياه وإن كانت مثل زبد البحر' },
    'n-baqarah': { virtue: 'من قرأهما في ليلة كفتاه · صحيح البخاري ٥٠٠٩' },
    'n-bismika': { virtue: 'صحيح البخاري ٦٣٢٤' },
    'n-qini': { virtue: '٣ مرات قبل النوم' },
    'n-tasbih': { virtue: 'صحيح البخاري ٦٣١٨' },
  },
  fr: {
    'm-kursi': {
      text: "Dieu ! Point de divinité à part Lui, le Vivant, Celui qui subsiste par Lui-même. Ni somnolence ni sommeil ne Le saisissent. À Lui appartient tout ce qui est dans les cieux et sur la terre. Son Trône déborde les cieux et la terre, dont la garde ne Lui coûte aucune peine. Et Il est le Très Haut, le Très Grand.",
      virtue: "Protégé jusqu'au soir",
    },
    'm-asbahna': {
      text: "Nous voici au matin et la royauté appartient à Dieu, et louange à Dieu. Nulle divinité n'est digne d'adoration sauf Dieu seul, sans associé. Seigneur, je Te demande le bien de ce jour et de ce qui le suit, et je cherche refuge auprès de Toi contre le mal de ce jour et de ce qui le suit.",
      virtue: 'Sahih Mouslim 2723',
    },
    'm-sayyid': {
      text: "Ô Dieu, Tu es mon Seigneur, il n'y a de divinité que Toi. Tu m'as créé et je suis Ton serviteur. Je reconnais Tes bienfaits envers moi et je reconnais mes péchés ; pardonne-moi car nul autre que Toi ne pardonne les péchés.",
      virtue: 'Maîtresse demande de pardon · Sahih al-Boukhari 6306',
    },
    'm-bismillah': {
      text: "Au nom de Dieu, avec le nom duquel rien sur terre ni dans le ciel ne peut nuire, et Il est l'Audient, l'Omniscient.",
      virtue: '3 fois le matin',
    },
    'm-raditu': {
      text: "Je suis satisfait de Dieu comme Seigneur, de l'Islam comme religion et de Mouhammad comme Prophète.",
      virtue: '3 fois — Agrément de Dieu',
    },
    'm-hayy': {
      text: "Ô Vivant, ô Subsistant par Toi-même, par Ta miséricorde j'implore secours ; réforme toutes mes affaires et ne m'abandonne pas à moi-même le temps d'un clin d'œil.",
      virtue: "Sounan an-Nasa'i",
    },
    'm-subhanallah': {
      text: 'Gloire et louange à Dieu.',
      virtue: '100 fois — Péchés pardonnés',
    },
    'e-kursi': {
      text: "Dieu ! Point de divinité à part Lui, le Vivant, Celui qui subsiste par Lui-même. Ni somnolence ni sommeil ne Le saisissent. À Lui appartient tout ce qui est dans les cieux et sur la terre. Son Trône déborde les cieux et la terre, et Il est le Très Haut, le Très Grand.",
      virtue: "Protégé jusqu'au matin",
    },
    'e-amsayna': {
      text: "Nous voici au soir et la royauté appartient à Dieu, et louange à Dieu. Seigneur, je Te demande le bien de cette nuit et de ce qui la suit, et je cherche refuge auprès de Toi contre le mal de cette nuit et de ce qui la suit.",
      virtue: 'Sahih Mouslim 2723',
    },
    'e-sayyid': {
      text: "Ô Dieu, Tu es mon Seigneur, il n'y a de divinité que Toi. Tu m'as créé et je suis Ton serviteur. Je reconnais Tes bienfaits et mes péchés ; pardonne-moi car nul autre que Toi ne pardonne les péchés.",
      virtue: 'Sahih al-Boukhari 6306',
    },
    'e-kalimat': {
      text: 'Je cherche refuge auprès des paroles parfaites de Dieu contre le mal de ce qu’Il a créé.',
      virtue: '3 fois le soir',
    },
    'e-bismillah': {
      text: "Au nom de Dieu, avec le nom duquel rien sur terre ni dans le ciel ne peut nuire, et Il est l'Audient, l'Omniscient.",
      virtue: '3 fois le soir',
    },
    'e-hasbi': {
      text: "Dieu me suffit ; il n'y a de divinité que Lui. En Lui je place ma confiance, et Il est le Seigneur du Trône immense.",
      virtue: '7 fois — Dieu suffit contre tout souci',
    },
    'e-subhanallah': {
      text: 'Gloire et louange à Dieu.',
      virtue: '100 fois — Péchés pardonnés',
    },
    'n-baqarah': {
      text: 'Les deux derniers versets de la sourate Al-Baqarah : Le Messager a cru en ce qu’on a fait descendre vers lui de la part de son Seigneur, ainsi que les croyants. Dieu n’impose à aucune âme une charge supérieure à sa capacité. Seigneur, pardonne-nous et fais-nous miséricorde.',
      virtue: 'Suffisent pour la nuit · Sahih al-Boukhari 5009',
    },
    'n-bismika': {
      text: 'En Ton nom, ô Dieu, je meurs (m’endors) et je vis (me réveille).',
      virtue: 'Sahih al-Boukhari 6324',
    },
    'n-qini': {
      text: 'Ô Dieu, préserve-moi de Ton châtiment le jour où Tu ressusciteras Tes serviteurs.',
      virtue: '3 fois avant de dormir',
    },
    'n-tasbih': {
      text: 'Gloire à Dieu (33) · Louange à Dieu (33) · Dieu est le Plus Grand (34).',
      virtue: 'Sahih al-Boukhari 6318',
    },
  },
  es: {
    'm-kursi': {
      text: 'Dios: no hay divinidad sino Él, el Viviente, el Sustentador. No le vence la somnolencia ni el sueño. Suyo es cuanto hay en los cielos y en la tierra. Su Trono abarca los cielos y la tierra, y su preservación no le fatiga. Él es el Altísimo, el Grandioso.',
      virtue: 'Protección hasta la tarde',
    },
    'm-asbahna': {
      text: 'Hemos amanecido y la soberanía pertenece a Dios, y toda alabanza es para Dios. Señor mío, Te pido el bien de este día y el de lo que le sigue, y me refugio en Ti del mal de este día y de lo que le sigue.',
      virtue: 'Sahih Muslim 2723',
    },
    'm-sayyid': {
      text: 'Oh Dios, Tú eres mi Señor, no hay divinidad sino Tú. Me creaste y soy Tu siervo. Reconozco Tus bendiciones sobre mí y reconozco mis faltas; perdóname, pues nadie perdona los pecados sino Tú.',
      virtue: 'Súplica principal de perdón · Sahih al-Bujari 6306',
    },
    'm-bismillah': {
      text: 'En el nombre de Dios, con cuyo Nombre nada en la tierra ni en el cielo puede causar daño, y Él es Quien todo lo oye y todo lo sabe.',
      virtue: '3 veces por la mañana',
    },
    'm-raditu': {
      text: 'Estoy satisfecho con Dios como Señor, con el Islam como religión y con Muhammad como Profeta.',
      virtue: '3 veces — Complacencia de Dios',
    },
    'm-hayy': {
      text: 'Oh Viviente, oh Sustentador, en Tu misericordia busco auxilio; corrige todos mis asuntos y no me dejes a merced de mí mismo ni por un parpadeo.',
      virtue: 'Sunan an-Nasai',
    },
    'm-subhanallah': {
      text: 'Gloria y alabanza sean dadas a Dios.',
      virtue: '100 veces — Perdón de las faltas',
    },
    'e-kursi': {
      text: 'Dios: no hay divinidad sino Él, el Viviente, el Sustentador. No le vence la somnolencia ni el sueño. Suyo es cuanto hay en los cielos y en la tierra, y Él es el Altísimo, el Grandioso.',
      virtue: 'Protección hasta la mañana',
    },
    'e-amsayna': {
      text: 'Hemos llegado al anochecer y la soberanía pertenece a Dios, y toda alabanza es para Dios. Señor mío, Te pido el bien de esta noche y el de lo que le sigue, y me refugio en Ti de su mal.',
      virtue: 'Sahih Muslim 2723',
    },
    'e-sayyid': {
      text: 'Oh Dios, Tú eres mi Señor, no hay divinidad sino Tú. Me creaste y soy Tu siervo. Reconozco Tus bendiciones y mis faltas; perdóname, pues nadie perdona sino Tú.',
      virtue: 'Sahih al-Bujari 6306',
    },
    'e-kalimat': {
      text: 'Me refugio en las palabras perfectas de Dios del mal de cuanto ha creado.',
      virtue: '3 veces al anochecer',
    },
    'e-bismillah': {
      text: 'En el nombre de Dios, con cuyo Nombre nada en la tierra ni en el cielo puede causar daño, y Él es Quien todo lo oye y todo lo sabe.',
      virtue: '3 veces al anochecer',
    },
    'e-hasbi': {
      text: 'Dios me basta; no hay divinidad sino Él. En Él confío, y Él es el Señor del Trono inmenso.',
      virtue: '7 veces — Dios basta para toda preocupación',
    },
    'e-subhanallah': {
      text: 'Gloria y alabanza sean dadas a Dios.',
      virtue: '100 veces — Perdón de las faltas',
    },
    'n-baqarah': {
      text: 'Últimos dos versículos de la sura Al-Baqara: El Mensajero cree en lo que le ha sido revelado por su Señor, y también los creyentes. Dios no impone a ninguna alma una carga superior a su capacidad. Señor, perdónanos y ten misericordia de nosotros.',
      virtue: 'Bastan para la noche · Sahih al-Bujari 5009',
    },
    'n-bismika': {
      text: 'En Tu nombre, oh Dios, muero (duermo) y vivo (despierto).',
      virtue: 'Sahih al-Bujari 6324',
    },
    'n-qini': {
      text: 'Oh Dios, protégeme de Tu castigo el día en que resucites a Tus siervos.',
      virtue: '3 veces antes de dormir',
    },
    'n-tasbih': {
      text: 'Gloria a Dios (33) · Alabanza a Dios (33) · Dios es el Más Grande (34).',
      virtue: 'Sahih al-Bujari 6318',
    },
  },
  ru: {
    'm-kursi': {
      text: 'Аллах — нет божества, кроме Него, Живого, Вседержителя. Им не овладевают ни дремота, ни сон. Ему принадлежит то, что на небесах, и то, что на земле. Трон Его объемлет небеса и землю, и не тяготит Его оберегание их. Он — Возвышенный, Великий.',
      virtue: 'Защита до вечера',
    },
    'm-asbahna': {
      text: 'Мы дожили до утра, и власть принадлежит Аллаху, и хвала Аллаху. Господь мой, прошу Тебя о благе этого дня и того, что за ним, и прибегаю к Тебе от зла этого дня и того, что за ним.',
      virtue: 'Сахих Муслим 2723',
    },
    'm-sayyid': {
      text: 'О Аллах, Ты — Господь мой, нет божества, кроме Тебя. Ты сотворил меня, и я — раб Твой. Я признаю Твои милости ко мне и признаю свой грех; прости же меня, ибо никто не прощает грехи, кроме Тебя.',
      virtue: 'Господин покаяния · Сахих аль-Бухари 6306',
    },
    'm-bismillah': {
      text: 'С именем Аллаха, с именем Которого ничто не причинит вреда ни на земле, ни на небе, ведь Он — Слышащий, Знающий.',
      virtue: '3 раза утром',
    },
    'm-raditu': {
      text: 'Я доволен Аллахом как Господом, Исламом как религией и Мухаммадом как Пророком.',
      virtue: '3 раза — Довольство Аллаха',
    },
    'm-hayy': {
      text: 'О Живой, о Вседержитель, к милости Твоей взываю о помощи; приведи в порядок все мои дела и не доверяй меня душе моей даже на мгновение ока.',
      virtue: 'Сунан ан-Насаи',
    },
    'm-subhanallah': {
      text: 'Пречист Аллах и хвала Ему.',
      virtue: '100 раз — Прощение грехов',
    },
    'e-kursi': {
      text: 'Аллах — нет божества, кроме Него, Живого, Вседержителя. Им не овладевают ни дремота, ни сон. Ему принадлежит всё на небесах и на земле, и Он — Возвышенный, Великий.',
      virtue: 'Защита до утра',
    },
    'e-amsayna': {
      text: 'Мы дожили до вечера, и власть принадлежит Аллаху, и хвала Аллаху. Господь мой, прошу Тебя о благе этой ночи и того, что за ней, и прибегаю к Тебе от зла этой ночи.',
      virtue: 'Сахих Муслим 2723',
    },
    'e-sayyid': {
      text: 'О Аллах, Ты — Господь мой, нет божества, кроме Тебя. Ты сотворил меня, и я — раб Твой. Признаю Твои милости и свои грехи; прости меня, ибо никто не прощает грехи, кроме Тебя.',
      virtue: 'Сахих аль-Бухари 6306',
    },
    'e-kalimat': {
      text: 'Прибегаю к совершенным словам Аллаха от зла того, что Он сотворил.',
      virtue: '3 раза вечером',
    },
    'e-bismillah': {
      text: 'С именем Аллаха, с именем Которого ничто не причинит вреда ни на земле, ни на небе, ведь Он — Слышащий, Знающий.',
      virtue: '3 раза вечером',
    },
    'e-hasbi': {
      text: 'Достаточно мне Аллаха, нет божества, кроме Него. На Него я уповаю, и Он — Господь Великого Трона.',
      virtue: '7 раз — Аллах избавит от забот',
    },
    'e-subhanallah': {
      text: 'Пречист Аллах и хвала Ему.',
      virtue: '100 раз — Прощение грехов',
    },
    'n-baqarah': {
      text: 'Два последних аята суры аль-Бакара: Посланник и верующие уверовали в то, что ниспослано ему от Господа. Аллах не возлагает на душу сверх её возможностей. Господь наш, прости нас и помилуй нас.',
      virtue: 'Достаточно для защиты в ночь · Сахих аль-Бухари 5009',
    },
    'n-bismika': {
      text: 'С именем Твоим, о Аллах, я умираю (засыпаю) и оживаю (просыпаюсь).',
      virtue: 'Сахих аль-Бухари 6324',
    },
    'n-qini': {
      text: 'О Аллах, защити меня от Твоего наказания в День, когда Ты воскресишь Своих рабов.',
      virtue: '3 раза перед сном',
    },
    'n-tasbih': {
      text: 'Пречист Аллах (33) · Хвала Аллаху (33) · Аллах Велик (34).',
      virtue: 'Сахих аль-Бухари 6318',
    },
  },
  fa: {
    'm-kursi': {
      text: 'آیت‌الکرسی: خداوند است که هیچ معبودی جز او نیست؛ زنده و پاینده است. نه خواب سبک و نه خواب سنگین او را فرا می‌گیرد. آنچه در آسمان‌ها و زمین است از آنِ اوست، و او بلندمرتبه و باعظمت است.',
      virtue: 'حفاظت تا شامگاه',
    },
    'm-asbahna': {
      text: 'صبح کردیم در حالی که پادشاهی از آنِ خداوند است و سپاس ویژه اوست. پروردگارا، خیر این روز و آنچه پس از آن است را از تو می‌خواهم و از شر این روز و پس از آن به تو پناه می‌برم.',
      virtue: 'صحیح مسلم ۲۷۲۳',
    },
    'm-sayyid': {
      text: 'بارالها، تو پروردگار منی و معبودی جز تو نیست. مرا آفریدی و من بنده توام. به نعمت‌هایت و گناهانم اقرار دارم؛ پس مرا بیامرز که جز تو کسی گناهان را نمی‌آمرزد.',
      virtue: 'سیدالاستغفار · صحیح بخاری ۶۳۰۶',
    },
    'm-bismillah': {
      text: 'به نام خدایی که با نام او هیچ چیزی در زمین و آسمان زیان نمی‌رساند و او شنوا و داناست.',
      virtue: '۳ بار در صبحگاه',
    },
    'm-raditu': {
      text: 'خشنودم به پروردگاری خداوند، به اسلام به‌عنوان دین و به پیامبری حضرت محمد.',
      virtue: '۳ بار — خشنودی خداوند',
    },
    'm-hayy': {
      text: 'ای زنده پاینده، به رحمت تو پناه می‌آورم؛ همه کارهایم را اصلاح کن و حتی یک چشم بر هم زدن مرا به خودم وامگذار.',
      virtue: 'سنن نسایی',
    },
    'm-subhanallah': {
      text: 'پاک و منزه است خداوند و ستایش ویژه اوست.',
      virtue: '۱۰۰ بار — آمرزش گناهان',
    },
    'e-kursi': {
      text: 'آیت‌الکرسی: خداوند است که معبودی جز او نیست؛ زنده و پاینده است. آنچه در آسمان‌ها و زمین است از آنِ اوست و او بلندمرتبه و باعظمت است.',
      virtue: 'حفاظت تا صبحگاه',
    },
    'e-amsayna': {
      text: 'شام کردیم در حالی که پادشاهی از آنِ خداوند است و سپاس ویژه اوست. پروردگارا، خیر این شب و پس از آن را از تو می‌خواهم و از شر آن به تو پناه می‌برم.',
      virtue: 'صحیح مسلم ۲۷۲۳',
    },
    'e-sayyid': {
      text: 'بارالها، تو پروردگار منی و معبودی جز تو نیست. به نعمت‌هایت و گناهانم اقرار دارم؛ مرا بیامرز که جز تو آمرزنده‌ای نیست.',
      virtue: 'صحیح بخاری ۶۳۰۶',
    },
    'e-kalimat': {
      text: 'به کلمات کامل خداوند از شر آنچه آفریده است پناه می‌برم.',
      virtue: '۳ بار در شامگاه',
    },
    'e-bismillah': {
      text: 'به نام خدایی که با نام او هیچ چیزی در زمین و آسمان زیان نمی‌رساند و او شنوا و داناست.',
      virtue: '۳ بار در شامگاه',
    },
    'e-hasbi': {
      text: 'خداوند مرا بس است، معبودی جز او نیست؛ بر او توکل کردم و او پروردگار عرش بزرگ است.',
      virtue: '۷ بار — کفایت همه اندوه‌ها',
    },
    'e-subhanallah': {
      text: 'پاک و منزه است خداوند و ستایش ویژه اوست.',
      virtue: '۱۰۰ بار — آمرزش گناهان',
    },
    'n-baqarah': {
      text: 'دو آیه پایانی سوره بقره: پیامبر و مؤمنان به آنچه از سوی پروردگار نازل شده ایمان آورده‌اند. خداوند هیچ‌کس را جز به اندازه توانش تکلیف نمی‌کند. پروردگارا، ما را بیامرز و بر ما رحم کن.',
      virtue: 'برای شب کفایت می‌کند · صحیح بخاری ۵۰۰۹',
    },
    'n-bismika': {
      text: 'بارالها، به نام تو می‌خوابم و به نام تو برمی‌خیزم.',
      virtue: 'صحیح بخاری ۶۳۲۴',
    },
    'n-qini': {
      text: 'بارالها، مرا در روزی که بندگانت را برمی‌انگیزی از عذابت نگاه دار.',
      virtue: '۳ بار پیش از خواب',
    },
    'n-tasbih': {
      text: 'سبحان‌الله (۳۳) · الحمدلله (۳۳) · الله‌اکبر (۳۴).',
      virtue: 'صحیح بخاری ۶۳۱۸',
    },
  },
};

export function localizeZikrItem(item: ZikrItem, lang: AppLanguage): LocalizedZikr {
  if (lang === 'default') {
    return {
      id: item.id,
      arabicText: item.arabic,
      text: item.english,
      repeat: item.repeat,
      virtue: item.virtue,
    };
  }
  if (lang === 'en') {
    return {
      id: item.id,
      text: item.english.replace(/ﷺ/g, '').replace(/\s{2,}/g, ' ').trim(),
      repeat: item.repeat,
      virtue: item.virtue,
    };
  }
  if (lang === 'ar') {
    return {
      id: item.id,
      text: toArabicNumerals(item.arabic),
      repeat: item.repeat,
      virtue: toArabicNumerals(
        AZKAR_TRANSLATIONS.ar[item.id]?.virtue ?? localizeReference(item.virtue, 'ar')
      ),
    };
  }
  const translated = AZKAR_TRANSLATIONS[lang]?.[item.id];
  return {
    id: item.id,
    text: translated?.text ?? item.english,
    repeat: item.repeat,
    virtue: translated?.virtue ?? localizeReference(item.virtue, lang),
  };
}

export function getLocalizedAzkarForPeriod(
  period: AzkarPeriod,
  lang: AppLanguage
): LocalizedZikr[] {
  const source =
    period === 'morning'
      ? MORNING_AZKAR
      : period === 'evening'
        ? EVENING_AZKAR
        : [...EVENING_AZKAR.slice(0, 4), ...NIGHT_AZKAR];
  return source.map((item) => localizeZikrItem(item, lang));
}

const QURAN_VERSE_TITLES_EN: Record<string, string> = {
  'verse-rad-28': 'Tranquility of Hearts Through Remembrance',
  'verse-baqarah-152': 'Remember Me and I Will Remember You',
  'verse-baqarah-186': 'Nearness of God and Answered Prayer',
  'verse-sharh-5-6': 'With Hardship Comes Ease',
  'verse-talaq-2-3': 'Mindfulness and Reliance Upon God',
  'verse-baqarah-153': 'Seeking Help Through Patience and Prayer',
  'verse-ahzab-41-42': 'Abundant Remembrance Morning and Evening',
  'verse-zumar-53': 'Boundless Mercy and Forgiveness',
  'verse-ankabut-45': 'Remembrance of God Is Greatest',
  'verse-nahl-97': 'A Good Life for Righteous Deeds',
  'verse-baqarah-286': 'No Soul Is Burdened Beyond Capacity',
  'verse-ghafir-60': 'Call Upon Me and I Will Respond',
  'verse-taha-14': 'Establish Prayer for My Remembrance',
  'verse-duha-4-5': 'Your Lord Will Give You Until Satisfied',
  'verse-imran-139': 'Steadfastness Through Faith',
  'verse-isra-82': 'The Quran as Healing and Mercy',
  'verse-ibrahim-7': 'Gratitude Brings Increase',
  'verse-anfal-2': 'Qualities of Believing Hearts',
  'verse-hashr-22': 'Praise of the Merciful Creator',
  'verse-imran-173': 'Sufficient for Us Is God',
};

const CURATED_DUAS_BY_LANG: Record<'fr' | 'es' | 'ru' | 'fa', LocalizedDua[]> = {
  fr: [
    {
      id: 'prophetic-1',
      category: 'prophetic',
      title: 'Maîtresse demande de pardon',
      text: "Ô Dieu, Tu es mon Seigneur, il n'y a de divinité que Toi. Tu m'as créé et je suis Ton serviteur. Je reconnais Tes bienfaits envers moi et mes fautes ; pardonne-moi, car nul autre que Toi ne pardonne les péchés.",
      reference: 'Sahih al-Boukhari 6306',
    },
    {
      id: 'prophetic-2',
      category: 'prophetic',
      title: 'Aide au souvenir et à la gratitude',
      text: "Ô Dieu, aide-moi à T'évoquer, à Te remercier et à T'adorer de la meilleure manière.",
      reference: 'Sounan Abou Dawoud 1522',
    },
    {
      id: 'prophetic-3',
      category: 'prophetic',
      title: 'Fermeté du cœur sur la foi',
      text: 'Ô Celui qui retourne les cœurs, affermis mon cœur sur Ta religion.',
      reference: 'Jami at-Tirmidhi 2140',
    },
    {
      id: 'prophetic-5',
      category: 'prophetic',
      title: 'Guidance, piété et chasteté',
      text: 'Ô Dieu, je Te demande la guidance, la piété, la pudeur et la suffisance.',
      reference: 'Sahih Mouslim 2721',
    },
    {
      id: 'prophetic-8',
      category: 'prophetic',
      title: 'Pardon et clémence',
      text: 'Ô Dieu, Tu es Indulgent et Tu aimes le pardon, alors pardonne-moi.',
      reference: 'Jami at-Tirmidhi 3513',
    },
    {
      id: 'prophetic-9',
      category: 'prophetic',
      title: 'Science bénéfique et subsistance licite',
      text: 'Ô Dieu, je Te demande une science bénéfique, une subsistance pure et une œuvre agréée.',
      reference: 'Sounan Ibn Majah 925',
    },
    {
      id: 'prophetic-10',
      category: 'prophetic',
      title: 'Réforme de la religion et de la vie',
      text: 'Ô Dieu, réforme pour moi ma religion qui est la sauvegarde de mes affaires, réforme ma vie ici-bas et réforme mon Au-delà.',
      reference: 'Sahih Mouslim 2720',
    },
    {
      id: 'prophetic-11',
      category: 'prophetic',
      title: 'Refuge contre le souci et la tristesse',
      text: "Ô Dieu, je cherche refuge auprès de Toi contre le souci et la tristesse, l'incapacité et la paresse, l'avarice et la lâcheté.",
      reference: 'Sahih al-Boukhari 6369',
    },
    {
      id: 'prophet-adam-1',
      category: 'prophets',
      title: 'Invocation du Prophète Adam — Repentir',
      text: 'Seigneur, nous nous sommes fait tort à nous-mêmes. Si Tu ne nous pardonnes pas et ne nous fais pas miséricorde, nous serons assurément parmi les perdants.',
      reference: 'Sourate Al-Araf 7:23',
    },
    {
      id: 'prophet-ibrahim-1',
      category: 'prophets',
      title: 'Invocation du Prophète Ibrahim — Assiduité à la prière',
      text: 'Seigneur, fais que j’accomplisse assidûment la prière ainsi qu’une partie de ma descendance ; exauce ma prière, ô notre Seigneur.',
      reference: 'Sourate Ibrahim 14:40',
    },
    {
      id: 'prophet-musa-1',
      category: 'prophets',
      title: 'Invocation du Prophète Moussa — Apaisement et facilité',
      text: 'Seigneur, ouvre-moi ma poitrine, facilite ma mission et dénoue un nœud en ma langue afin qu’ils comprennent mes paroles.',
      reference: 'Sourate Taha 20:25-28',
    },
    {
      id: 'prophet-yunus-1',
      category: 'prophets',
      title: 'Invocation du Prophète Younous — Dans l’épreuve',
      text: "Nulle divinité à part Toi ! Pureté à Toi ! J'ai vraiment été du nombre des injustes.",
      reference: 'Sourate Al-Anbiya 21:87',
    },
    {
      id: 'prophet-ayyub-1',
      category: 'prophets',
      title: 'Invocation du Prophète Ayyub — Guérison',
      text: "Le mal m'a touché, mais Tu es le plus Miséricordieux des miséricordieux.",
      reference: 'Sourate Al-Anbiya 21:83',
    },
    {
      id: 'prophet-muhammad-q1',
      category: 'prophets',
      title: 'Accroissement du savoir',
      text: 'Seigneur, accrois mes connaissances.',
      reference: 'Sourate Taha 20:114',
    },
    {
      id: 'quranic-1',
      category: 'quranic',
      title: 'Bien dans ce monde et dans l’Au-delà',
      text: "Seigneur, accorde-nous belle part ici-bas, et belle part aussi dans l'Au-delà ; et protège-nous du châtiment du Feu.",
      reference: 'Sourate Al-Baqarah 2:201',
    },
    {
      id: 'quranic-2',
      category: 'quranic',
      title: 'Stabilité du cœur après la guidance',
      text: 'Seigneur, ne laisse pas dévier nos cœurs après que Tu nous aies guidés ; et accorde-nous Ta miséricorde. C’est Toi le Grand Donateur.',
      reference: 'Sourate Al-Imran 3:8',
    },
    {
      id: 'quranic-3',
      category: 'quranic',
      title: 'Joie des yeux dans la famille',
      text: 'Seigneur, donne-nous en nos épouses et nos descendants la joie des yeux, et fais de nous un guide pour les pieux.',
      reference: 'Sourate Al-Fourqan 25:74',
    },
    {
      id: 'quranic-10',
      category: 'quranic',
      title: 'Miséricorde et droiture',
      text: 'Notre Seigneur, donne-nous de Ta part une miséricorde et assure-nous la droiture dans tout ce qui nous concerne.',
      reference: 'Sourate Al-Kahf 18:10',
    },
    {
      id: 'quranic-11',
      category: 'quranic',
      title: 'Miséricorde pour les parents',
      text: "Seigneur, fais-leur miséricorde à tous deux comme ils m'ont élevé tout petit.",
      reference: 'Sourate Al-Isra 17:24',
    },
    {
      id: 'quranic-15',
      category: 'quranic',
      title: 'Pureté du cœur et pardon',
      text: "Seigneur, pardonne-nous ainsi qu'à nos frères qui nous ont précédés dans la foi, et ne mets dans nos cœurs aucune rancœur envers les croyants.",
      reference: 'Sourate Al-Hachr 59:10',
    },
  ],
  es: [
    {
      id: 'prophetic-1',
      category: 'prophetic',
      title: 'Súplica principal de perdón',
      text: 'Oh Dios, Tú eres mi Señor, no hay divinidad sino Tú. Me creaste y soy Tu siervo. Reconozco Tus favores y mis pecados; perdóname, pues nadie perdona los pecados sino Tú.',
      reference: 'Sahih al-Bujari 6306',
    },
    {
      id: 'prophetic-2',
      category: 'prophetic',
      title: 'Ayuda en el recuerdo y la gratitud',
      text: 'Oh Dios, ayúdame a recordarte, a agradecerte y a adorarte de la mejor manera.',
      reference: 'Sunan Abi Dawud 1522',
    },
    {
      id: 'prophetic-3',
      category: 'prophetic',
      title: 'Firmeza del corazón en la fe',
      text: 'Oh Quien hace girar los corazones, afirma mi corazón en Tu religión.',
      reference: 'Yami at-Tirmidhi 2140',
    },
    {
      id: 'prophetic-5',
      category: 'prophetic',
      title: 'Guía, piedad y suficiencia',
      text: 'Oh Dios, Te pido guía, piedad, castidad y suficiencia.',
      reference: 'Sahih Muslim 2721',
    },
    {
      id: 'prophetic-8',
      category: 'prophetic',
      title: 'Indulgencia y perdón',
      text: 'Oh Dios, Tú eres Indulgente y amas perdonar, así que perdóname.',
      reference: 'Yami at-Tirmidhi 3513',
    },
    {
      id: 'prophetic-9',
      category: 'prophetic',
      title: 'Conocimiento útil y sustento lícito',
      text: 'Oh Dios, Te pido conocimiento beneficioso, sustento puro y obras aceptadas.',
      reference: 'Sunan Ibn Majah 925',
    },
    {
      id: 'prophetic-10',
      category: 'prophetic',
      title: 'Bienestar espiritual y mundano',
      text: 'Oh Dios, corrige para mí mi religión que protege mis asuntos, mejora mi vida en este mundo y mejora mi Más Allá.',
      reference: 'Sahih Muslim 2720',
    },
    {
      id: 'prophetic-11',
      category: 'prophetic',
      title: 'Refugio ante la tristeza y la ansiedad',
      text: 'Oh Dios, me refugio en Ti de la preocupación y la tristeza, de la incapacidad y la pereza, de la avaricia y la cobardía.',
      reference: 'Sahih al-Bujari 6369',
    },
    {
      id: 'prophet-adam-1',
      category: 'prophets',
      title: 'Súplica del Profeta Adán — Arrepentimiento',
      text: 'Señor nuestro, hemos sido injustos con nosotros mismos. Si no nos perdonas y tienes misericordia de nosotros, estaremos entre los perdedores.',
      reference: 'Sura Al-Araf 7:23',
    },
    {
      id: 'prophet-ibrahim-1',
      category: 'prophets',
      title: 'Súplica del Profeta Ibrahim — Constancia en la oración',
      text: 'Señor mío, haz que yo y mi descendencia seamos constantes en la oración; Señor nuestro, acepta mi súplica.',
      reference: 'Sura Ibrahim 14:40',
    },
    {
      id: 'prophet-musa-1',
      category: 'prophets',
      title: 'Súplica del Profeta Moisés — Serenidad y facilidad',
      text: 'Señor mío, ensancha mi pecho, facilita mi tarea y desata el nudo de mi lengua para que comprendan mis palabras.',
      reference: 'Sura Taha 20:25-28',
    },
    {
      id: 'prophet-yunus-1',
      category: 'prophets',
      title: 'Súplica del Profeta Jonás — En la aflicción',
      text: 'No hay divinidad sino Tú, gloria a Ti. Ciertamente he sido de los injustos.',
      reference: 'Sura Al-Anbiya 21:87',
    },
    {
      id: 'prophet-ayyub-1',
      category: 'prophets',
      title: 'Súplica del Profeta Job — Sanación',
      text: 'La adversidad me ha alcanzado, y Tú eres el Más Misericordioso de los misericordiosos.',
      reference: 'Sura Al-Anbiya 21:83',
    },
    {
      id: 'prophet-muhammad-q1',
      category: 'prophets',
      title: 'Aumento del conocimiento',
      text: 'Señor mío, auméntame en conocimiento.',
      reference: 'Sura Taha 20:114',
    },
    {
      id: 'quranic-1',
      category: 'quranic',
      title: 'Bien en este mundo y en el Más Allá',
      text: 'Señor nuestro, concédenos el bien en esta vida y el bien en la Otra, y protégenos del castigo del Fuego.',
      reference: 'Sura Al-Baqara 2:201',
    },
    {
      id: 'quranic-2',
      category: 'quranic',
      title: 'Firmeza del corazón tras la guía',
      text: 'Señor nuestro, no desvíes nuestros corazones después de habernos guiado y concédenos Tu misericordia.',
      reference: 'Sura Al-Imran 3:8',
    },
    {
      id: 'quranic-3',
      category: 'quranic',
      title: 'Alegría en la familia',
      text: 'Señor nuestro, concédenos en nuestros cónyuges y descendientes alegría para nuestros ojos y haznos ejemplo para los piadosos.',
      reference: 'Sura Al-Furqan 25:74',
    },
    {
      id: 'quranic-10',
      category: 'quranic',
      title: 'Misericordia y recta dirección',
      text: 'Señor nuestro, concédenos misericordia de Tu parte y dispón rectitud en nuestro asunto.',
      reference: 'Sura Al-Kahf 18:10',
    },
    {
      id: 'quranic-11',
      category: 'quranic',
      title: 'Misericordia para los padres',
      text: 'Señor mío, ten misericordia de ambos tal como me criaron cuando era pequeño.',
      reference: 'Sura Al-Isra 17:24',
    },
    {
      id: 'quranic-15',
      category: 'quranic',
      title: 'Pureza del corazón y perdón',
      text: 'Señor nuestro, perdónanos a nosotros y a nuestros hermanos que nos precedieron en la fe, y no pongas rencor en nuestros corazones hacia los creyentes.',
      reference: 'Sura Al-Hashr 59:10',
    },
  ],
  ru: [
    {
      id: 'prophetic-1',
      category: 'prophetic',
      title: 'Господин мольбы о прощении',
      text: 'О Аллах, Ты — Господь мой, нет божества, кроме Тебя. Ты сотворил меня, и я — раб Твой. Признаю Твои милости и свой грех; прости меня, ибо никто не прощает грехи, кроме Тебя.',
      reference: 'Сахих аль-Бухари 6306',
    },
    {
      id: 'prophetic-2',
      category: 'prophetic',
      title: 'Помощь в поминании и благодарности',
      text: 'О Аллах, помоги мне поминать Тебя, благодарить Тебя и должным образом поклоняться Тебе.',
      reference: 'Сунан Абу Дауда 1522',
    },
    {
      id: 'prophetic-3',
      category: 'prophetic',
      title: 'Стойкость сердца в вере',
      text: 'О Переворачивающий сердца, укрепи моё сердце на Твоей религии.',
      reference: 'Джами ат-Тирмизи 2140',
    },
    {
      id: 'prophetic-5',
      category: 'prophetic',
      title: 'Наставление, богобоязненность и достаток',
      text: 'О Аллах, прошу Тебя о верном руководстве, богобоязненности, целомудрии и достатке.',
      reference: 'Сахих Муслим 2721',
    },
    {
      id: 'prophetic-8',
      category: 'prophetic',
      title: 'Мольба о прощении',
      text: 'О Аллах, поистине Ты — Прощающий, любишь прощать, так прости же меня.',
      reference: 'Джами ат-Тирмизи 3513',
    },
    {
      id: 'prophetic-9',
      category: 'prophetic',
      title: 'Полезное знание и благой удел',
      text: 'О Аллах, прошу Тебя о полезном знании, благом уделе и деянии, которое будет принято.',
      reference: 'Сунан Ибн Маджи 925',
    },
    {
      id: 'prophetic-10',
      category: 'prophetic',
      title: 'Благополучие в религии и обоих мирах',
      text: 'О Аллах, приведи в порядок мою религию, которая служит защитой всех моих дел, и приведи в порядок мою мирскую жизнь и мою Вечную жизнь.',
      reference: 'Сахих Муслим 2720',
    },
    {
      id: 'prophetic-11',
      category: 'prophetic',
      title: 'Защита от тревоги и печали',
      text: 'О Аллах, прибегаю к Тебе от тревоги и печали, от слабости и лени, от скупости и малодушия.',
      reference: 'Сахих аль-Бухари 6369',
    },
    {
      id: 'prophet-adam-1',
      category: 'prophets',
      title: 'Мольба Пророка Адама — Покаяние',
      text: 'Господь наш, мы поступили несправедливо по отношению к себе, и если Ты не простишь нас и не смилуешься над нами, то мы непременно окажемся среди потерпевших убыток.',
      reference: 'Сура аль-Араф 7:23',
    },
    {
      id: 'prophet-ibrahim-1',
      category: 'prophets',
      title: 'Мольба Пророка Ибрахима — Постоянство в молитве',
      text: 'Господь мой, включи меня и часть моего потомства в число совершающих молитву. Господь наш, прими мою мольбу.',
      reference: 'Сура Ибрахим 14:40',
    },
    {
      id: 'prophet-musa-1',
      category: 'prophets',
      title: 'Мольба Пророка Мусы — Спокойствие и лёгкость',
      text: 'Господь мой, раскрой для меня мою грудь, облегчи моё дело и развяжи узел на моём языке, чтобы они понимали мою речь.',
      reference: 'Сура Та Ха 20:25-28',
    },
    {
      id: 'prophet-yunus-1',
      category: 'prophets',
      title: 'Мольба Пророка Юнуса — В трудности',
      text: 'Нет божества, кроме Тебя! Пречист Ты! Воистину, я был одним из беззаконников.',
      reference: 'Сура аль-Анбия 21:87',
    },
    {
      id: 'prophet-ayyub-1',
      category: 'prophets',
      title: 'Мольба Пророка Айюба — Исцеление',
      text: 'Воистину, меня коснулось зло, а ведь Ты — Милосерднейший из милосердных.',
      reference: 'Сура аль-Анбия 21:83',
    },
    {
      id: 'prophet-muhammad-q1',
      category: 'prophets',
      title: 'Умножение знания',
      text: 'Господь мой, приумножь мои знания.',
      reference: 'Сура Та Ха 20:114',
    },
    {
      id: 'quranic-1',
      category: 'quranic',
      title: 'Благо в этом мире и Вечности',
      text: 'Господь наш, одари нас добром в этом мире и добром в Вечной жизни и защити нас от мучений в Огне.',
      reference: 'Сура аль-Бакара 2:201',
    },
    {
      id: 'quranic-2',
      category: 'quranic',
      title: 'Твёрдость сердца после наставления',
      text: 'Господь наш, не уклоняй наши сердца в сторону после того, как Ты наставил нас на прямой путь, и даруй нам милость от Себя.',
      reference: 'Сура Аль Имран 3:8',
    },
    {
      id: 'quranic-3',
      category: 'quranic',
      title: 'Отрада глаз в семье',
      text: 'Господь наш, даруй нам отраду глаз в наших супругах и потомках и сделай нас образцом для богобоязненных.',
      reference: 'Сура аль-Фуркан 25:74',
    },
    {
      id: 'quranic-10',
      category: 'quranic',
      title: 'Милость и верный путь',
      text: 'Господь наш, даруй нам милость от Себя и устрой наше дело наилучшим образом.',
      reference: 'Сура аль-Кахф 18:10',
    },
    {
      id: 'quranic-11',
      category: 'quranic',
      title: 'Милость к родителям',
      text: 'Господь мой, помилуй их обоих, ведь они растили меня, когда я был маленьким.',
      reference: 'Сура аль-Исра 17:24',
    },
    {
      id: 'quranic-15',
      category: 'quranic',
      title: 'Чистота сердца и прощение',
      text: 'Господь наш, прости нас и наших братьев, опередивших нас в вере, и не вселяй в наши сердца ненависти к верующим.',
      reference: 'Сура аль-Хашр 59:10',
    },
  ],
  fa: [
    {
      id: 'prophetic-1',
      category: 'prophetic',
      title: 'سیدالاستغفار — برترین دعای آمرزش',
      text: 'بارالها، تو پروردگار منی و معبودی جز تو نیست. مرا آفریدی و من بنده توام. به نعمت‌هایت و گناهانم اقرار دارم؛ پس مرا بیامرز که جز تو آمرزنده‌ای نیست.',
      reference: 'صحیح بخاری ۶۳۰۶',
    },
    {
      id: 'prophetic-2',
      category: 'prophetic',
      title: 'یاری در ذکر و شکرگزاری',
      text: 'بارالها، مرا بر یاد خود، سپاسگزاری از خود و نیکو عبادت کردنت یاری فرما.',
      reference: 'سنن ابوداوود ۱۵۲۲',
    },
    {
      id: 'prophetic-3',
      category: 'prophetic',
      title: 'استواری دل بر ایمان',
      text: 'ای دگرگون‌کننده دل‌ها، دل مرا بر دین خود استوار بدار.',
      reference: 'جامع ترمذی ۲۱۴۰',
    },
    {
      id: 'prophetic-5',
      category: 'prophetic',
      title: 'هدایت، تقوا و بی‌نیازی',
      text: 'بارالها، هدایت، پرهیزگاری، پاکدامنی و بی‌نیازی را از تو درخواست می‌کنم.',
      reference: 'صحیح مسلم ۲۷۲۱',
    },
    {
      id: 'prophetic-8',
      category: 'prophetic',
      title: 'دعای عفو و بخشش',
      text: 'بارالها، تو بسیار بخشنده‌ای و بخشش را دوست داری، پس از من درگذر.',
      reference: 'جامع ترمذی ۳۵۱۳',
    },
    {
      id: 'prophetic-9',
      category: 'prophetic',
      title: 'دانش سودمند و روزی پاک',
      text: 'بارالها، دانش سودمند، روزی پاکیزه و عمل پذیرفته‌شده از تو می‌خواهم.',
      reference: 'سنن ابن ماجه ۹۲۵',
    },
    {
      id: 'prophetic-10',
      category: 'prophetic',
      title: 'اصلاح دین و دنیا و آخرت',
      text: 'بارالها، دینم را که مایه حفظ کارهایم است و دنیایم را که در آن زندگی می‌کنم و آخرتم را که بازگشتم به سوی آن است اصلاح فرما.',
      reference: 'صحیح مسلم ۲۷۲۰',
    },
    {
      id: 'prophetic-11',
      category: 'prophetic',
      title: 'پناه بردن از اندوه و نگرانی',
      text: 'بارالها، از اندوه و غم، ناتوانی و تنبلی، بخل و ترس به تو پناه می‌آورم.',
      reference: 'صحیح بخاری ۶۳۶۹',
    },
    {
      id: 'prophet-adam-1',
      category: 'prophets',
      title: 'دعای حضرت آدم — توبه و بازگشت',
      text: 'پروردگارا، ما بر خویشتن ستم کردیم و اگر ما را نیامرزی و بر ما رحم نکنی، بی‌گمان از زیانکاران خواهیم بود.',
      reference: 'سوره اعراف ۷:۲۳',
    },
    {
      id: 'prophet-ibrahim-1',
      category: 'prophets',
      title: 'دعای حضرت ابراهیم — پایداری در نماز',
      text: 'پروردگارا، مرا و فرزندانم را از برپادارندگان نماز قرار ده؛ پروردگارا، دعای مرا بپذیر.',
      reference: 'سوره ابراهیم ۱۴:۴۰',
    },
    {
      id: 'prophet-musa-1',
      category: 'prophets',
      title: 'دعای حضرت موسی — گشایش سینه و آسانی کار',
      text: 'پروردگارا، سینه‌ام را گشاده گردان و کارم را آسان کن و گره از زبانم بگشا تا سخنم را دریابند.',
      reference: 'سوره طه ۲۰:۲۵-۲۸',
    },
    {
      id: 'prophet-yunus-1',
      category: 'prophets',
      title: 'دعای حضرت یونس — در سختی‌ها',
      text: 'معبودی جز تو نیست، پاک و منزهی تو؛ بی‌گمان من از ستمکاران بودم.',
      reference: 'سوره انبیاء ۲۱:۸۷',
    },
    {
      id: 'prophet-ayyub-1',
      category: 'prophets',
      title: 'دعای حضرت ایوب — شفا و رفع رنج',
      text: 'بیماری و رنج به من رسیده است و تو مهربان‌ترین مهربانانی.',
      reference: 'سوره انبیاء ۲۱:۸۳',
    },
    {
      id: 'prophet-muhammad-q1',
      category: 'prophets',
      title: 'افزونی دانش',
      text: 'پروردگارا، دانش مرا بیفزا.',
      reference: 'سوره طه ۲۰:۱۱۴',
    },
    {
      id: 'quranic-1',
      category: 'quranic',
      title: 'نیکی دنیا و آخرت',
      text: 'پروردگارا، به ما در دنیا نیکی و در آخرت نیز نیکی عطا فرما و ما را از عذاب آتش نگاه دار.',
      reference: 'سوره بقره ۲:۲۰۱',
    },
    {
      id: 'quranic-2',
      category: 'quranic',
      title: 'ثبات دل پس از هدایت',
      text: 'پروردگارا، دل‌های ما را پس از آنکه هدایتمان کردی منحرف مساز و از سوی خود رحمتی به ما ببخش.',
      reference: 'سوره آل عمران ۳:۸',
    },
    {
      id: 'quranic-3',
      category: 'quranic',
      title: 'روشنی چشم در خانواده',
      text: 'پروردگارا، از همسران و فرزندانمان مایه روشنی چشم ما قرار ده و ما را پیشوای پرهیزگاران گردان.',
      reference: 'سوره فرقان ۲۵:۷۴',
    },
    {
      id: 'quranic-10',
      category: 'quranic',
      title: 'رحمت و راهیابی درست',
      text: 'پروردگارا، از سوی خود به ما رحمتی عطا کن و در کارمان راه رشد و درستی فراهم ساز.',
      reference: 'سوره کهف ۱۸:۱۰',
    },
    {
      id: 'quranic-11',
      category: 'quranic',
      title: 'رحمت برای پدر و مادر',
      text: 'پروردگارا، بر آن دو رحم فرما چنان‌که مرا در خردسالی پرورش دادند.',
      reference: 'سوره اسراء ۱۷:۲۴',
    },
    {
      id: 'quranic-15',
      category: 'quranic',
      title: 'پاکی دل و آمرزش برای مؤمنان',
      text: 'پروردگارا، ما و برادرانمان را که در ایمان بر ما پیشی گرفتند بیامرز و در دل‌های ما کینه‌ای نسبت به مؤمنان قرار مده.',
      reference: 'سوره حشر ۵۹:۱۰',
    },
  ],
};

const CURATED_VERSES_BY_LANG: Record<'fr' | 'es' | 'ru' | 'fa', LocalizedDailyDhikr[]> = {
  fr: [
    {
      id: 'verse-rad-28',
      kindLabel: 'Verset coranique',
      title: 'Apaisement des cœurs par le souvenir de Dieu',
      text: "N'est-ce point par l'évocation de Dieu que se tranquillisent les cœurs ?",
      reference: 'Sourate Ar-Rad 13:28',
    },
    {
      id: 'verse-baqarah-152',
      kindLabel: 'Verset coranique',
      title: 'Souvenez-vous de Moi',
      text: 'Souvenez-vous de Moi donc, Je Me souviendrai de vous. Remerciez-Moi et ne soyez pas ingrats envers Moi.',
      reference: 'Sourate Al-Baqarah 2:152',
    },
    {
      id: 'verse-baqarah-186',
      kindLabel: 'Verset coranique',
      title: 'Proximité de Dieu et réponse à l’appel',
      text: "Et quand Mes serviteurs t'interrogent sur Moi, alors Je suis tout proche : Je réponds à l'appel de celui qui Me prie quand il Me prie.",
      reference: 'Sourate Al-Baqarah 2:186',
    },
    {
      id: 'verse-sharh-5-6',
      kindLabel: 'Verset coranique',
      title: 'À côté de la difficulté est une facilité',
      text: 'À côté de la difficulté est, certes, une facilité ! Oui, à côté de la difficulté est une facilité.',
      reference: 'Sourate Ach-Charh 94:5-6',
    },
    {
      id: 'verse-baqarah-153',
      kindLabel: 'Verset coranique',
      title: 'Endurance et prière',
      text: "Ô les croyants ! Cherchez secours dans l'endurance et la prière. Car Dieu est avec ceux qui sont endurants.",
      reference: 'Sourate Al-Baqarah 2:153',
    },
    {
      id: 'verse-ghafir-60',
      kindLabel: 'Verset coranique',
      title: 'Appelez-Moi, Je vous répondrai',
      text: 'Et votre Seigneur dit : « Appelez-Moi, Je vous répondrai. »',
      reference: 'Sourate Ghafir 40:60',
    },
  ],
  es: [
    {
      id: 'verse-rad-28',
      kindLabel: 'Versículo coránico',
      title: 'Serenidad de los corazones',
      text: '¿Acaso no es con el recuerdo de Dios que se sosiegan los corazones?',
      reference: 'Sura Ar-Rad 13:28',
    },
    {
      id: 'verse-baqarah-152',
      kindLabel: 'Versículo coránico',
      title: 'Recordadme y os recordaré',
      text: 'Recordadme, pues, y Yo os recordaré. Agradecedme y no seáis ingratos conmigo.',
      reference: 'Sura Al-Baqara 2:152',
    },
    {
      id: 'verse-baqarah-186',
      kindLabel: 'Versículo coránico',
      title: 'Cercanía de Dios y respuesta a la súplica',
      text: 'Y cuando Mis siervos te pregunten por Mí, en verdad estoy cerca: respondo a la súplica de quien Me invoca.',
      reference: 'Sura Al-Baqara 2:186',
    },
    {
      id: 'verse-sharh-5-6',
      kindLabel: 'Versículo coránico',
      title: 'Con la dificultad viene la facilidad',
      text: 'Ciertamente, con la dificultad viene la facilidad. En verdad, con la dificultad viene la facilidad.',
      reference: 'Sura Ash-Sharh 94:5-6',
    },
    {
      id: 'verse-baqarah-153',
      kindLabel: 'Versículo coránico',
      title: 'Paciencia y oración',
      text: '¡Oh creyentes! Buscad ayuda en la paciencia y la oración. En verdad, Dios está con los pacientes.',
      reference: 'Sura Al-Baqara 2:153',
    },
    {
      id: 'verse-ghafir-60',
      kindLabel: 'Versículo coránico',
      title: 'Invocadme y os responderé',
      text: 'Y dice vuestro Señor: «Invocadme y os responderé.»',
      reference: 'Sura Gafir 40:60',
    },
  ],
  ru: [
    {
      id: 'verse-rad-28',
      kindLabel: 'Аят Корана',
      title: 'Успокоение сердец поминанием Аллаха',
      text: 'Разве не поминанием Аллаха успокаиваются сердца?',
      reference: 'Сура ар-Раад 13:28',
    },
    {
      id: 'verse-baqarah-152',
      kindLabel: 'Аят Корана',
      title: 'Поминайте Меня',
      text: 'Поминайте Меня, и Я буду помнить о вас. Благодарите Меня и не будьте неблагодарны Мне.',
      reference: 'Сура аль-Бакара 2:152',
    },
    {
      id: 'verse-baqarah-186',
      kindLabel: 'Аят Корана',
      title: 'Близость Аллаха и ответ на мольбу',
      text: 'Если Мои рабы спросят тебя обо Мне, то ведь Я близок и отвечаю на зов молящегося, когда он взывает ко Мне.',
      reference: 'Сура аль-Бакара 2:186',
    },
    {
      id: 'verse-sharh-5-6',
      kindLabel: 'Аят Корана',
      title: 'За тяготой приходит облегчение',
      text: 'Воистину, за каждой тяготой наступает облегчение. За каждой тяготой наступает облегчение.',
      reference: 'Сура аш-Шарх 94:5-6',
    },
    {
      id: 'verse-baqarah-153',
      kindLabel: 'Аят Корана',
      title: 'Терпение и молитва',
      text: 'О те, которые уверовали! Обратитесь за помощью к терпению и молитве. Воистину, Аллах — с терпеливыми.',
      reference: 'Сура аль-Бакара 2:153',
    },
    {
      id: 'verse-ghafir-60',
      kindLabel: 'Аят Корана',
      title: 'Взывайте ко Мне, и Я отвечу вам',
      text: 'Ваш Господь сказал: «Взывайте ко Мне, и Я отвечу вам.»',
      reference: 'Сура Гафир 40:60',
    },
  ],
  fa: [
    {
      id: 'verse-rad-28',
      kindLabel: 'آیه قرآنی',
      title: 'آرامش دل‌ها با یاد خدا',
      text: 'آگاه باشید که تنها با یاد خداوند دل‌ها آرامش می‌یابد.',
      reference: 'سوره رعد ۱۳:۲۸',
    },
    {
      id: 'verse-baqarah-152',
      kindLabel: 'آیه قرآنی',
      title: 'مرا یاد کنید تا شما را یاد کنم',
      text: 'پس مرا یاد کنید تا شما را یاد کنم، و شکر مرا به جای آورید و ناسپاسی نکنید.',
      reference: 'سوره بقره ۲:۱۵۲',
    },
    {
      id: 'verse-baqarah-186',
      kindLabel: 'آیه قرآنی',
      title: 'نزدیکی خداوند و استجابت دعا',
      text: 'و هنگامی که بندگانم از تو درباره من بپرسند، بی‌گمان من نزدیکم و دعای دعاکننده را هنگامی که مرا بخواند اجابت می‌کنم.',
      reference: 'سوره بقره ۲:۱۸۶',
    },
    {
      id: 'verse-sharh-5-6',
      kindLabel: 'آیه قرآنی',
      title: 'همراه دشواری آسانی است',
      text: 'بی‌گمان با دشواری آسانی است؛ آری، همراه دشواری آسانی است.',
      reference: 'سوره شرح ۹۴:۵-۶',
    },
    {
      id: 'verse-baqarah-153',
      kindLabel: 'آیه قرآنی',
      title: 'یاری جستن از صبر و نماز',
      text: 'ای کسانی که ایمان آورده‌اید، از صبر و نماز یاری بجویید؛ بی‌گمان خداوند با شکیبایان است.',
      reference: 'سوره بقره ۲:۱۵۳',
    },
    {
      id: 'verse-ghafir-60',
      kindLabel: 'آیه قرآنی',
      title: 'مرا بخوانید تا اجابتتان کنم',
      text: 'و پروردگارتان فرمود: مرا بخوانید تا شما را اجابت کنم.',
      reference: 'سوره غافر ۴۰:۶۰',
    },
  ],
};

function cleanEnglishDuaTitle(dua: DuaItem): string {
  const categoryPrefix =
    dua.category === 'prophetic'
      ? 'Prophetic Supplication'
      : dua.category === 'prophets'
        ? "Prophets' Supplication"
        : 'Quranic Supplication';
  const ref = localizeReference(dua.reference, 'en');
  return `${categoryPrefix} · ${ref}`;
}

export function getLocalizedDuas(lang: AppLanguage): LocalizedDua[] {
  if (lang === 'default') {
    return ROTATING_DUAS.map((d) => ({
      id: d.id,
      category: d.category,
      title: cleanEnglishDuaTitle(d),
      arabicTitle: d.titleAr,
      arabicText: d.arabic,
      text: d.english,
      reference: d.reference,
    }));
  }
  if (lang === 'ar') {
    return ROTATING_DUAS.map((d) => ({
      id: d.id,
      category: d.category,
      title: d.titleAr,
      text: d.arabic,
      reference: localizeReference(d.reference, 'ar'),
    }));
  }
  if (lang === 'en') {
    return ROTATING_DUAS.map((d) => ({
      id: d.id,
      category: d.category,
      title: cleanEnglishDuaTitle(d),
      text: d.english,
      reference: localizeReference(d.reference, 'en'),
    }));
  }
  return CURATED_DUAS_BY_LANG[lang];
}

export function localizeSingleDua(
  dua: { id: string; category?: DuaCategory; titleAr?: string; arabic: string; english: string; reference: string },
  lang: AppLanguage
): LocalizedDua {
  if (lang === 'default') {
    return {
      id: dua.id,
      category: dua.category ?? 'prophetic',
      title: localizeReference(dua.reference, 'en'),
      arabicTitle: dua.titleAr,
      arabicText: dua.arabic,
      text: dua.english,
      reference: dua.reference,
    };
  }
  if (lang === 'ar') {
    return {
      id: dua.id,
      category: dua.category ?? 'prophetic',
      title: dua.titleAr ?? 'دعاء مأثور',
      text: dua.arabic,
      reference: localizeReference(dua.reference, 'ar'),
    };
  }
  if (lang === 'en') {
    return {
      id: dua.id,
      category: dua.category ?? 'prophetic',
      title: localizeReference(dua.reference, 'en'),
      text: dua.english,
      reference: localizeReference(dua.reference, 'en'),
    };
  }
  const pool = CURATED_DUAS_BY_LANG[lang];
  const exact = pool.find((item) => item.id === dua.id);
  if (exact) return exact;
  let hash = 0;
  for (let i = 0; i < dua.id.length; i += 1) {
    hash = (hash * 31 + dua.id.charCodeAt(i)) >>> 0;
  }
  return pool[hash % pool.length] ?? pool[0];
}

export function getLocalizedDailyDhikrPool(lang: AppLanguage): LocalizedDailyDhikr[] {
  const dict = getDictionary(lang);
  if (lang === 'default') {
    return DAILY_DHIKR_POOL.map((entry: DailyDhikrEntry) => ({
      id: entry.id,
      kindLabel: entry.kindLabelEn,
      title:
        QURAN_VERSE_TITLES_EN[entry.id] ??
        localizeReference(entry.reference, 'en'),
      arabicTitle: entry.titleAr,
      arabicText: entry.arabic,
      text: entry.english,
      reference: entry.reference,
    }));
  }
  if (lang === 'ar') {
    return DAILY_DHIKR_POOL.map((entry: DailyDhikrEntry) => ({
      id: entry.id,
      kindLabel: entry.kindLabelAr,
      title: entry.titleAr,
      text: entry.arabic,
      reference: localizeReference(entry.reference, 'ar'),
    }));
  }
  if (lang === 'en') {
    return DAILY_DHIKR_POOL.map((entry: DailyDhikrEntry) => ({
      id: entry.id,
      kindLabel: entry.kindLabelEn,
      title:
        QURAN_VERSE_TITLES_EN[entry.id] ??
        localizeReference(entry.reference, 'en'),
      text: entry.english,
      reference: localizeReference(entry.reference, 'en'),
    }));
  }
  const verses = CURATED_VERSES_BY_LANG[lang];
  const duas = CURATED_DUAS_BY_LANG[lang].map<LocalizedDailyDhikr>((d) => ({
    id: d.id,
    kindLabel:
      d.category === 'quranic'
        ? dict.dailyDhikr.kindQuranicDua
        : d.category === 'prophets'
          ? dict.dailyDhikr.kindProphetsDua
          : dict.dailyDhikr.kindPropheticDua,
    title: d.title,
    text: d.text,
    reference: d.reference,
  }));
  return [...verses, ...duas];
}

export function getLocalizedDailyDhikrForDate(
  dateKey: string,
  lang: AppLanguage
): LocalizedDailyDhikr {
  const pool = getLocalizedDailyDhikrPool(lang);
  let hash = 0x811c9dc5;
  const salted = `rafiq-daily-dhikr:${dateKey}`;
  for (let i = 0; i < salted.length; i += 1) {
    hash ^= salted.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  const idx = (hash >>> 0) % pool.length;
  return pool[idx] ?? pool[0];
}

export function getLocalizedRandomDailyDhikr(
  lang: AppLanguage,
  excludeId?: string
): LocalizedDailyDhikr {
  const pool = getLocalizedDailyDhikrPool(lang);
  const candidates = excludeId ? pool.filter((e) => e.id !== excludeId) : pool;
  return candidates[Math.floor(Math.random() * candidates.length)] ?? pool[0];
}
