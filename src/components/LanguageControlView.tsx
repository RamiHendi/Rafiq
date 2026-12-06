import React, { useState } from 'react';
import {
  Check,
  Globe,
  RotateCcw,
  ArrowLeftRight,
  AlertCircle,
} from 'lucide-react';
import {
  AppLanguage,
  LanguageOption,
  SUPPORTED_LANGUAGES,
  getLanguageOption,
} from '../i18n/types';
import {
  ARABIC_LANGUAGE_NAMES,
  ARABIC_LANGUAGE_TAGS,
  useI18n,
} from '../i18n/LanguageContext';

interface LanguageControlViewProps {
  currentLanguage: AppLanguage;
  onConfirmLanguageRestart: (nextLang: AppLanguage) => Promise<void> | void;
}

export const LanguageControlView: React.FC<LanguageControlViewProps> = ({
  currentLanguage,
  onConfirmLanguageRestart,
}) => {
  const { lang, t, format } = useI18n();
  const [pendingOption, setPendingOption] = useState<LanguageOption | null>(null);
  const [isRestarting, setIsRestarting] = useState(false);

  const activeOption = getLanguageOption(currentLanguage);

  const getOptionDisplayName = (option: LanguageOption): string =>
    lang === 'ar' ? ARABIC_LANGUAGE_NAMES[option.code] : option.nativeName;

  const getOptionTag = (option: LanguageOption): string =>
    lang === 'ar' ? ARABIC_LANGUAGE_TAGS[option.code] : option.scriptTag;

  const handleSelectClick = (option: LanguageOption) => {
    if (option.code === currentLanguage || isRestarting) return;
    setPendingOption(option);
  };

  const handleConfirmRestart = async () => {
    if (!pendingOption || isRestarting) return;
    setIsRestarting(true);
    try {
      await onConfirmLanguageRestart(pendingOption.code);
    } catch {
      setIsRestarting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-[1200px] mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#111827] dark:text-[#F1F5F9] tracking-tight">
            {t.languageControl.title}
          </h1>
          <p className="text-sm text-[#4B5563] dark:text-[#94A3B8] mt-1">
            {t.languageControl.subtitle}
          </p>
        </div>
      </div>

      <section className="bg-white dark:bg-[#131922] border border-[#E5E7EB] dark:border-[#1E2736] rounded-xl grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x rtl:sm:divide-x-reverse divide-[#E5E7EB] dark:divide-[#1E2736]">
        <div className="p-5 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-[#0F4C4C]/10 dark:bg-[#C8A24E]/15 text-[#0F4C4C] dark:text-[#E6BF63] flex items-center justify-center shrink-0">
            <Globe className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] dark:text-[#94A3B8]">
              {t.languageControl.currentLanguageLabel}
            </div>
            <div className="text-base font-bold text-[#111827] dark:text-[#F1F5F9] mt-0.5">
              {getOptionDisplayName(activeOption)}
            </div>
          </div>
        </div>

        <div className="p-5 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-[#F6F7F8] dark:bg-[#0B0F14] border border-[#E5E7EB] dark:border-[#1E2736] text-[#4B5563] dark:text-[#94A3B8] flex items-center justify-center shrink-0">
            <ArrowLeftRight className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] dark:text-[#94A3B8]">
              {t.languageControl.layoutDirectionLabel}
            </div>
            <div className="text-base font-bold text-[#111827] dark:text-[#F1F5F9] mt-0.5">
              {activeOption.dir === 'rtl'
                ? t.languageControl.dirRtl
                : t.languageControl.dirLtr}
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white dark:bg-[#131922] border border-[#E5E7EB] dark:border-[#1E2736] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E5E7EB] dark:border-[#1E2736]">
          <h2 className="text-sm font-bold text-[#111827] dark:text-[#F1F5F9]">
            {t.languageControl.selectLanguageTitle}
          </h2>
          <p className="text-xs text-[#6B7280] dark:text-[#94A3B8] mt-1">
            {t.languageControl.selectLanguageDesc}
          </p>
        </div>

        <div className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {SUPPORTED_LANGUAGES.map((option) => {
            const isActive = option.code === currentLanguage;
            return (
              <button
                key={option.code}
                type="button"
                onClick={() => handleSelectClick(option)}
                disabled={isActive || isRestarting}
                className={`text-start p-4 rounded-xl border transition-colors flex flex-col justify-between gap-4 ${
                  isActive
                    ? 'border-[#0F4C4C] dark:border-[#C8A24E] bg-[#0F4C4C]/[0.05] dark:bg-[#C8A24E]/[0.08] cursor-default'
                    : 'border-[#E5E7EB] dark:border-[#1E2736] bg-[#F9FAFB] dark:bg-[#0E131B] hover:border-[#0F4C4C]/60 dark:hover:border-[#C8A24E]/60 hover:bg-white dark:hover:bg-[#161E2B] cursor-pointer'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div
                      dir={lang === 'ar' ? 'rtl' : option.dir}
                      className="text-base font-bold text-[#111827] dark:text-[#F1F5F9]"
                    >
                      {getOptionDisplayName(option)}
                    </div>
                    <div className="text-xs text-[#6B7280] dark:text-[#94A3B8] mt-1">
                      {option.code === 'default'
                        ? lang === 'ar'
                          ? 'الواجهة الأصلية (إنجليزي / عربي)'
                          : `English / Arabic · ${t.languageControl.dirLtr}`
                        : option.dir === 'rtl'
                          ? t.languageControl.dirRtl
                          : t.languageControl.dirLtr}
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[11px] font-semibold tracking-wide border ${
                      isActive
                        ? 'bg-[#0F4C4C] text-white border-[#0F4C4C] dark:bg-[#C8A24E] dark:text-[#0B0F14] dark:border-[#C8A24E]'
                        : 'bg-white dark:bg-[#131922] text-[#4B5563] dark:text-[#94A3B8] border-[#E5E7EB] dark:border-[#243044]'
                    }`}
                  >
                    {getOptionTag(option)}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[#E5E7EB]/80 dark:border-[#1E2736]/80">
                  {isActive ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F4C4C] dark:text-[#E6BF63]">
                      <Check className="w-3.5 h-3.5" />
                      {t.languageControl.activeBadge}
                    </span>
                  ) : (
                    <span className="text-xs font-medium text-[#4B5563] dark:text-[#CBD5E1]">
                      {t.languageControl.selectButton}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <section className="bg-white dark:bg-[#131922] border border-[#E5E7EB] dark:border-[#1E2736] rounded-xl p-5 flex items-start gap-3.5">
        <div className="w-9 h-9 rounded-lg bg-[#C8A24E]/15 text-[#9A7420] dark:text-[#E6BF63] flex items-center justify-center shrink-0 mt-0.5">
          <AlertCircle className="w-4.5 h-4.5" />
        </div>
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-[#111827] dark:text-[#F1F5F9]">
            {t.languageControl.restartNoteTitle}
          </h3>
          <p className="text-xs text-[#6B7280] dark:text-[#94A3B8] mt-1 leading-relaxed">
            {t.languageControl.restartNoteDesc}
          </p>
        </div>
      </section>

      {pendingOption && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md bg-white dark:bg-[#131922] border border-[#E5E7EB] dark:border-[#243044] rounded-2xl shadow-2xl overflow-hidden"
          >
            <div className="p-6 space-y-4">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#0F4C4C]/10 dark:bg-[#C8A24E]/15 text-[#0F4C4C] dark:text-[#E6BF63] flex items-center justify-center shrink-0">
                  <RotateCcw className={`w-5 h-5 ${isRestarting ? 'animate-spin' : ''}`} />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-[#111827] dark:text-[#F1F5F9]">
                    {t.languageControl.modalTitle}
                  </h3>
                  <p className="text-xs text-[#4B5563] dark:text-[#94A3B8] mt-1.5 leading-relaxed">
                    {format(t.languageControl.modalMessage, {
                      target: getOptionDisplayName(pendingOption),
                    })}
                  </p>
                </div>
              </div>

              <div className="rounded-lg bg-[#F6F7F8] dark:bg-[#0B0F14] border border-[#E5E7EB] dark:border-[#1E2736] px-4 py-3 text-center">
                <span className="text-sm font-semibold text-[#111827] dark:text-[#F1F5F9]">
                  {format(t.languageControl.modalCurrentToTarget, {
                    current: getOptionDisplayName(activeOption),
                    target: getOptionDisplayName(pendingOption),
                  })}
                </span>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={isRestarting}
                  onClick={() => setPendingOption(null)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold border border-[#E5E7EB] dark:border-[#243044] text-[#4B5563] dark:text-[#CBD5E1] hover:bg-[#F6F7F8] dark:hover:bg-[#1B2432] transition-colors disabled:opacity-50"
                >
                  {t.languageControl.modalCancel}
                </button>
                <button
                  type="button"
                  disabled={isRestarting}
                  onClick={handleConfirmRestart}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-[#0F4C4C] hover:bg-[#145C5C] text-white dark:bg-[#C8A24E] dark:hover:bg-[#D4B05D] dark:text-[#0B0F14] transition-colors disabled:opacity-70"
                >
                  <RotateCcw className={`w-3.5 h-3.5 ${isRestarting ? 'animate-spin' : ''}`} />
                  {isRestarting
                    ? t.languageControl.restartingStatus
                    : t.languageControl.modalConfirmRestart}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
