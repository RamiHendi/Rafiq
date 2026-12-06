import { TranslationDict } from '../types';
import { en } from './en';

/**
 * Original Rafiq English/Arabic bilingual UI dictionary ("Default" mode).
 * Preserves the classic English interface paired with authentic Arabic Islamic texts,
 * prayer names, unlock confirmation phrase, and post-prayer check-in dialog.
 */
export const defaultLocale: TranslationDict = {
  ...en,
  languageControl: {
    ...en.languageControl,
    selectLanguageDesc:
      'Choose Default for the original English & Arabic experience, or pick a single pure language for every menu, schedule, calendar, lock screen, desktop gadget, and reminder.',
  },
  lockConfig: {
    ...en.lockConfig,
    unlockPhrase: 'الحمد لله على نعمة الصلاة',
  },
  lockOverlay: {
    ...en.lockOverlay,
    azanProgressHint: 'Azan in Progress · استمع وردد وراء المؤذن',
    unlockButtonLabel: 'الحمد لله على نعمة الصلاة',
    unlockSubtext: 'Click to exit fullscreen lock and minimize Rafiq',
    postAzanDuaHeader: 'Post-Azan Supplication · دعاء ما بعد الأذان',
  },
  checkIn: {
    badge: 'Prayer Check-In',
    question: 'هل أديت صلاة {prayer}؟',
    yesButton: 'نعم صليت والحمد لله',
    noButton: 'لا',
    reminderNote:
      'Choosing "لا" will gently remind you again every 15 minutes until confirmed.',
  },
};
