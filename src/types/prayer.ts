import { AppLanguage } from '../i18n/types';

export type ObligatoryPrayerId = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
export type PrayerTimelineId = ObligatoryPrayerId | 'sunrise';

export type CalculationMethodId =
  | 'Egyptian'
  | 'UmmAlQura'
  | 'MuslimWorldLeague'
  | 'NorthAmerica'
  | 'Karachi'
  | 'Dubai'
  | 'Qatar'
  | 'Kuwait'
  | 'Turkey'
  | 'Singapore'
  | 'Tehran'
  | 'MoonsightingCommittee';

export type MadhabId = 'Shafi' | 'Hanafi';

export type NavSection =
  | 'schedule'
  | 'calendar'
  | 'azkar'
  | 'lock'
  | 'azan'
  | 'location'
  | 'language';

export type RamadanMoodId =
  | 'egypt-levant'
  | 'gulf-haramain'
  | 'maghreb-andalus'
  | 'anatolia-asia'
  | 'global-classic';

export interface RamadanConfig {
  mode: 'auto' | 'off';
  mood: 'auto' | RamadanMoodId;
  taraweehDelayMinutes: number;
  taraweehReminderEnabled: boolean;
  quranReminderEnabled: boolean;
}

export interface LocationConfig {
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  timezone: string;
  source: 'preset' | 'gps' | 'manual';
}

export interface PrayerAdjustments {
  fajr: number;
  sunrise: number;
  dhuhr: number;
  asr: number;
  maghrib: number;
  isha: number;
}

export interface LockConfig {
  enabled: boolean;
  leadMinutes: number;
  enterBrowserFullscreen: boolean;
  coverAllMonitorsWindows: boolean;
  launchAtWindowsStartup: boolean;
  startMinimizedToTray: boolean;
  topCenterGadgetEnabled: boolean;
  preventMuteDuringAzan: boolean;
  smartActivityReminderEnabled: boolean;
  earlyReminderMinutesBeforeLock: number;
  gpuLoadThresholdPercent: number;
  pauseMediaBeforeLockAndAzan: boolean;
  enabledPrayers: Record<ObligatoryPrayerId, boolean>;
}

export interface AudioConfig {
  selectedTrackId: string;
  fajrTrackId: string;
  useSeparateFajrAzan: boolean;
  volume: number;
  fadeInSeconds: number;
  favoriteTrackIds: string[];
}

export interface AppSettings {
  location: LocationConfig;
  method: CalculationMethodId;
  madhab: MadhabId;
  adjustments: PrayerAdjustments;
  lock: LockConfig;
  audio: AudioConfig;
  ramadan: RamadanConfig;
  timeFormat: '12h' | '24h';
  theme: 'light' | 'dark';
  language: AppLanguage;
}

export interface ComputedPrayerEntry {
  id: PrayerTimelineId;
  nameEn: string;
  nameAr: string;
  time: Date;
  lockTime: Date | null;
  isObligatory: boolean;
  sunnahNote: string;
}

export interface DailyPrayerSchedule {
  date: Date;
  hijriEn: string;
  hijriAr: string;
  gregorianEn: string;
  prayers: ComputedPrayerEntry[];
  qiblaDegrees: number;
  middleOfNight: Date;
  lastThirdOfNight: Date;
}

export interface NextPrayerInfo {
  prayer: ComputedPrayerEntry;
  isTomorrow: boolean;
  msUntilPrayer: number;
  msUntilLock: number;
  lockStartsAt: Date;
  isInsideLockWindow: boolean;
}

export type LockPhase =
  | 'pre-prayer'
  | 'azan-playing'
  | 'awaiting-confirmation';

export interface LockSessionDua {
  id: string;
  category?: 'prophetic' | 'prophets' | 'quranic';
  titleAr?: string;
  arabic: string;
  english: string;
  reference: string;
}

export interface ActiveLockSession {
  prayerId: ObligatoryPrayerId;
  prayerNameEn: string;
  prayerNameAr: string;
  prayerTime: Date;
  phase: LockPhase;
  remainingSecondsBeforeAzan: number;
  totalLeadSeconds: number;
  startedAt: number;
  azanEndedAt?: number;
  newDua: LockSessionDua;
}

export interface PrayerLogRecord {
  dateKey: string;
  completed: Partial<Record<ObligatoryPrayerId, string>>;
  missed?: Partial<Record<ObligatoryPrayerId, string>>;
}

export interface PrayerCheckInPayload {
  prayerId: ObligatoryPrayerId;
  prayerNameAr: string;
  prayerNameEn: string;
  prayerNameLocalized?: string;
  dateKey: string;
  theme: 'light' | 'dark';
  language?: AppLanguage;
  dir?: 'ltr' | 'rtl';
  badgeText?: string;
  questionText?: string;
  yesLabel?: string;
  noLabel?: string;
  reminderNote?: string;
  isAfterSunrise?: boolean;
  fajrPassedNotice?: string;
}

export interface PrayerCheckInResponse {
  prayerId: ObligatoryPrayerId;
  dateKey: string;
  answer: 'prayed' | 'not-yet';
}

export interface PendingPrayerCheckIn {
  prayerId: ObligatoryPrayerId;
  prayerNameAr: string;
  prayerNameEn: string;
  dateKey: string;
  nextReminderAt: number | null;
  isPopupOpen: boolean;
}

export type ActivityCategory = 'game' | 'movie' | 'render' | 'none';

export interface DetectedActivityState {
  active: boolean;
  category: ActivityCategory;
  appName: string;
  windowTitle: string;
  isFullscreen: boolean;
  gpuLoadPct: number;
  reason: string;
  checkedAt: number;
}

export interface FloatingEarlyAlertPayload {
  prayerNameAr: string;
  prayerNameEn: string;
  prayerNameLocalized?: string;
  minutesUntilLock: number;
  lockClock: string;
  prayerClock: string;
  activityCategory: Exclude<ActivityCategory, 'none'>;
  appName: string;
  gpuLoadPct: number;
  pauseMediaEnabled: boolean;
  language?: AppLanguage;
  dir?: 'ltr' | 'rtl';
  titleText?: string;
  bodyText?: string;
  pauseMediaText?: string;
  dismissLabel?: string;
}
