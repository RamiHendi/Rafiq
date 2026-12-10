export type AppLanguage = 'default' | 'en' | 'ar' | 'fr' | 'es' | 'ru' | 'fa';

export interface LanguageOption {
  code: AppLanguage;
  nativeName: string;
  englishName: string;
  dir: 'ltr' | 'rtl';
  bcp47: string;
  scriptTag: string;
}

export const DEFAULT_LANGUAGE: AppLanguage = 'default';

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  {
    code: 'default',
    nativeName: 'Default',
    englishName: 'Default (English / Arabic)',
    dir: 'ltr',
    bcp47: 'en-US',
    scriptTag: 'EN / AR',
  },
  {
    code: 'en',
    nativeName: 'English',
    englishName: 'English',
    dir: 'ltr',
    bcp47: 'en-US',
    scriptTag: 'EN',
  },
  {
    code: 'ar',
    nativeName: 'العربية',
    englishName: 'Arabic',
    dir: 'rtl',
    bcp47: 'ar-EG',
    scriptTag: 'عربي',
  },
  {
    code: 'fr',
    nativeName: 'Français',
    englishName: 'French',
    dir: 'ltr',
    bcp47: 'fr-FR',
    scriptTag: 'FR',
  },
  {
    code: 'es',
    nativeName: 'Español',
    englishName: 'Spanish',
    dir: 'ltr',
    bcp47: 'es-ES',
    scriptTag: 'ES',
  },
  {
    code: 'ru',
    nativeName: 'Русский',
    englishName: 'Russian',
    dir: 'ltr',
    bcp47: 'ru-RU',
    scriptTag: 'RU',
  },
  {
    code: 'fa',
    nativeName: 'فارسی',
    englishName: 'Persian',
    dir: 'rtl',
    bcp47: 'fa-IR',
    scriptTag: 'فا',
  },
];

export const LANGUAGE_STORAGE_KEY = 'rafiq_language_v1';
const SETTINGS_STORAGE_KEY = 'mawqit_settings_v1';

export function isValidLanguage(value: unknown): value is AppLanguage {
  return (
    value === 'default' ||
    value === 'en' ||
    value === 'ar' ||
    value === 'fr' ||
    value === 'es' ||
    value === 'ru' ||
    value === 'fa'
  );
}

export function isRtlLanguage(lang: AppLanguage): boolean {
  return lang === 'ar' || lang === 'fa';
}

export function getLanguageOption(lang: AppLanguage): LanguageOption {
  return SUPPORTED_LANGUAGES.find((item) => item.code === lang) ?? SUPPORTED_LANGUAGES[0];
}

export function resolveStoredLanguage(): AppLanguage {
  try {
    const direct = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (isValidLanguage(direct)) return direct;
    const rawSettings = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (rawSettings) {
      const parsed = JSON.parse(rawSettings);
      if (isValidLanguage(parsed?.language) && parsed.language !== 'en') {
        return parsed.language;
      }
    }
  } catch {
  }
  return DEFAULT_LANGUAGE;
}

export function persistLanguageSelection(lang: AppLanguage): void {
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
    const rawSettings = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (rawSettings) {
      const parsed = JSON.parse(rawSettings);
      parsed.language = lang;
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(parsed));
    }
  } catch {
  }
}

export function applyDocumentLanguage(lang: AppLanguage): void {
  const option = getLanguageOption(lang);
  if (typeof document !== 'undefined') {
    document.documentElement.lang = option.code === 'default' ? 'en' : option.code;
    document.documentElement.dir = option.dir;
  }
}

export interface TranslationDict {
  brandName: string;
  brandTagline: string;
  nav: {
    schedule: string;
    calendar: string;
    azkar: string;
    settings: string;
    lock: string;
    azan: string;
    location: string;
    language: string;
    currentVersion: string;
    nextPrayer: string;
    lockIn: string;
    openMenu: string;
    closeMenu: string;
  };
  topBar: {
    downloadWindowsZip: string;
    packaging: string;
    newVersionAvailable: string;
    upToDate: string;
    switchToLight: string;
    switchToDark: string;
    downloadTitle: string;
    openLatestRelease: string;
    upToDateTitle: string;
  };
  prayers: {
    fajr: string;
    sunrise: string;
    dhuhr: string;
    asr: string;
    maghrib: string;
    isha: string;
    prayerSuffix: string;
    sunnahShort: {
      fajr: string;
      sunrise: string;
      dhuhr: string;
      asr: string;
      maghrib: string;
      isha: string;
    };
  };
  schedule: {
    enableAudioTitle: string;
    enableAudioDesc: string;
    enableAudioButton: string;
    upcomingTomorrow: string;
    nextObligatoryPrayer: string;
    timeUntilAzan: string;
    minLockStarts: string;
    lockDisabled: string;
    prayersLoggedToday: string;
    qiblaDirection: string;
    lastThirdOfNight: string;
    calculationAuthority: string;
    fromTrueNorth: string;
    tahajjudWindow: string;
    madhabLabel: string;
    timetableTitle: string;
    lockLeadBadge: string;
    lockOffBadge: string;
    colPrayer: string;
    colScreenLock: string;
    colAzanTime: string;
    colSunnah: string;
    colStatus: string;
    sunriseLabel: string;
    nextBadge: string;
    lockOffLabel: string;
    disabledLabel: string;
    statusPrayed: string;
    statusMissed: string;
    statusUpcoming: string;
    statusPassed: string;
    statusUnlogged: string;
    tooltipUpcoming: string;
    tooltipToggleStatus: string;
    openFullAzkar: string;
    repeatCount: string;
    autoSynced: string;
    azkarMorningTitle: string;
    azkarEveningTitle: string;
    azkarNightTitle: string;
    azkarMorningWindow: string;
    azkarEveningWindow: string;
    azkarNightWindow: string;
  };
  dailyDhikr: {
    badge: string;
    nextDhikr: string;
    nextDhikrTitle: string;
    kindQuranVerse: string;
    kindQuranicDua: string;
    kindPropheticDua: string;
    kindProphetsDua: string;
  };
  ramadan: {
    activeTag: string;
    dayOfRamadan: string;
    untilIftar: string;
    untilFajrSuhoor: string;
    imsakSuhoor: string;
    iftarMaghrib: string;
    taraweeh: string;
    taraweehPrayedTonight: string;
    markTaraweehPrayed: string;
    autoDelayNote: string;
    bestQuranTimes: string;
    moodLabel: string;
    taraweehReminderTitle: string;
    taraweehReminderSubtitle: string;
    dismiss: string;
    disableRamadanBanner: string;
    enableRamadanBanner: string;
    quranWindow1Label: string;
    quranWindow1Note: string;
    quranWindow2Label: string;
    quranWindow2Note: string;
    quranWindow3Label: string;
    quranWindow3Note: string;
    quranWindow4Label: string;
    quranWindow4Note: string;
    quranWindow5Label: string;
    quranWindow5Note: string;
    quranWindow6Label: string;
    quranWindow6Note: string;
    quranHadith: string;
    quranHadithSource: string;
  };
  calendar: {
    title: string;
    subtitle: string;
    hijriYearSuffix: string;
    previousMonth: string;
    nextMonth: string;
    todayButton: string;
    selectedDayLabel: string;
    gregorianLabel: string;
    officialVacationBadge: string;
    islamicObservanceBadge: string;
    noOccasionsDay: string;
    upcomingTitle: string;
    upcomingSubtitle: string;
    colOccasion: string;
    colHijriDate: string;
    colGregorianDate: string;
    colType: string;
    colCountdown: string;
    typeOfficialCountry: string;
    typeIslamicObservance: string;
    todayTag: string;
    tomorrowTag: string;
    inDaysTag: string;
    legendToday: string;
    legendOfficialVacation: string;
    legendIslamicObservance: string;
  };
  azkar: {
    title: string;
    subtitle: string;
    tabMorning: string;
    tabEvening: string;
    tabNight: string;
    tabDuas: string;
    activeNow: string;
    resetCounters: string;
    completedCount: string;
    randomDua: string;
    searchPlaceholder: string;
    categoryAll: string;
    categoryProphetic: string;
    categoryProphets: string;
    categoryQuranic: string;
    showingCount: string;
    noResults: string;
    resetFilter: string;
    tapToCount: string;
    completedLabel: string;
    repeatTimes: string;
  };
  lockConfig: {
    title: string;
    subtitle: string;
    previewLockButton: string;
    enableLockTitle: string;
    enableLockDesc: string;
    leadTimeTitle: string;
    leadTimeDesc: string;
    leadTimeUnit: string;
    enabledPrayersTitle: string;
    enabledPrayersDesc: string;
    unlockPhraseTitle: string;
    unlockPhraseDesc: string;
    unlockPhrase: string;
    windowsDesktopTitle: string;
    coverAllMonitorsTitle: string;
    coverAllMonitorsDesc: string;
    startupTitle: string;
    startupDesc: string;
    startMinimizedTitle: string;
    startMinimizedDesc: string;
    topGadgetTitle: string;
    topGadgetDesc: string;
    preventMuteTitle: string;
    preventMuteDesc: string;
    smartActivityTitle: string;
    smartActivityDesc: string;
    earlyReminderTitle: string;
    earlyReminderDesc: string;
    earlyReminderUnit: string;
    gpuThresholdTitle: string;
    gpuThresholdDesc: string;
    pauseMediaTitle: string;
    pauseMediaDesc: string;
    liveSensorTitle: string;
    liveSensorWebHint: string;
    sensorIdle: string;
    sensorActive: string;
    sensorTestAlert: string;
    sensorChecking: string;
  };
  azanAudio: {
    title: string;
    subtitle: string;
    previewingLabel: string;
    stopPreview: string;
    testSelected: string;
    selectedMuezzin: string;
    fajrMuezzin: string;
    useSeparateFajrTitle: string;
    useSeparateFajrDesc: string;
    playbackVolume: string;
    fadeInDuration: string;
    secondsShort: string;
    catalogTitle: string;
    searchPlaceholder: string;
    regionAll: string;
    regionFavorites: string;
    regionEgypt: string;
    regionHaramain: string;
    regionGulf: string;
    regionLevant: string;
    regionGlobal: string;
    regionFajr: string;
    playingNow: string;
    selectedBadge: string;
    fajrBadge: string;
    setDefault: string;
    setFajr: string;
    previewButton: string;
    stopButton: string;
    favoriteAdd: string;
    favoriteRemove: string;
    fajrVariantTag: string;
    postDuaTag: string;
    postAzanDuaHeader: string;
    livePhraseHeader: string;
    maqamLabel: string;
    noTracksFound: string;
    clearFilters: string;
    assignModeDefault: string;
    assignModeFajr: string;
  };
  locationMethod: {
    title: string;
    subtitle: string;
    currentLocationTitle: string;
    detectGpsButton: string;
    detectingGps: string;
    searchCityPlaceholder: string;
    noCitiesFound: string;
    manualCoordsTitle: string;
    cityLabel: string;
    countryLabel: string;
    latitudeLabel: string;
    longitudeLabel: string;
    timezoneLabel: string;
    applyCoordinates: string;
    qiblaTitle: string;
    qiblaSubtitle: string;
    bearingFromNorth: string;
    cardinalN: string;
    cardinalE: string;
    cardinalS: string;
    cardinalW: string;
    methodTitle: string;
    methodSubtitle: string;
    madhabTitle: string;
    madhabShafi: string;
    madhabShafiDesc: string;
    madhabHanafi: string;
    madhabHanafiDesc: string;
    clockFormatTitle: string;
    clock12h: string;
    clock24h: string;
    adjustmentsTitle: string;
    adjustmentsSubtitle: string;
    resetAdjustments: string;
    minutesUnit: string;
    gpsSuccess: string;
    gpsFallbackSuccess: string;
    gpsPermissionDenied: string;
    gpsDisabled: string;
    gpsUnavailable: string;
    manualSaved: string;
    invalidCoords: string;
    ramadanSettingsTitle: string;
    ramadanModeAuto: string;
    ramadanModeOff: string;
    ramadanMoodTitle: string;
    ramadanMoodAuto: string;
    taraweehDelayTitle: string;
    taraweehReminderToggle: string;
    quranReminderToggle: string;
  };
  languageControl: {
    title: string;
    subtitle: string;
    currentLanguageLabel: string;
    layoutDirectionLabel: string;
    dirLtr: string;
    dirRtl: string;
    selectLanguageTitle: string;
    selectLanguageDesc: string;
    activeBadge: string;
    selectButton: string;
    restartNoteTitle: string;
    restartNoteDesc: string;
    modalTitle: string;
    modalMessage: string;
    modalCurrentToTarget: string;
    modalCancel: string;
    modalConfirmRestart: string;
    restartingStatus: string;
  };
  lockOverlay: {
    lockBadge: string;
    phasePrePrayer: string;
    phaseAzanPlaying: string;
    phaseAwaitingConfirm: string;
    prayerTitle: string;
    prepareHint: string;
    azanProgressHint: string;
    confirmedReadyHint: string;
    remainingUntilAzan: string;
    scheduledTime: string;
    sunnahTitle: string;
    sunnahBefore: string;
    sunnahAfter: string;
    duaTitle: string;
    azanLiveHeader: string;
    postAzanDuaHeader: string;
    unlockButtonLabel: string;
    unlockSubtext: string;
    waitingUnlockNote: string;
    audioVolumeLabel: string;
    replayAzan: string;
    secondaryMonitorTitle: string;
    secondaryMonitorSubtitle: string;
  };
  checkIn: {
    badge: string;
    question: string;
    yesButton: string;
    noButton: string;
    reminderNote: string;
    subhPrayerName: string;
    fajrPassedNotice: string;
  };
  gadget: {
    nextPrayer: string;
    lockStartsAt: string;
    lockOff: string;
    openApp: string;
    gamingReminderTitle: string;
    movieReminderTitle: string;
    renderReminderTitle: string;
    reminderBody: string;
    pauseMediaActive: string;
    dismissReminder: string;
  };
  tray: {
    openApp: string;
    topCenterGadget: string;
    runAtStartup: string;
    quitApp: string;
    tooltipFormat: string;
  };
  weekdaysShort: [string, string, string, string, string, string, string];
  hijriMonths: [string, string, string, string, string, string, string, string, string, string, string, string];
  calculationMethods: Record<string, { label: string; region: string; angles: string }>;
  ramadanMoods: Record<string, { name: string; regions: string; greeting: string; tradition: string; taraweehStyle: string }>;
  azanPhrases: {
    takbirPair: string;
    takbirSingle: string;
    shahadaAllah: string;
    shahadaRasul: string;
    hayyaSalah: string;
    hayyaFalah: string;
    fajrTathweeb: string;
    tahlil: string;
    postDuaStandard: string;
    postDuaAllahumma: string;
  };
  sunnahGuides: Record<
    'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha',
    { title: string; before: string; after: string; virtue: string; summary: string; reference: string }
  >;
  holidays: Record<string, { name: string; description: string }>;
  countries: Record<string, string>;
}
