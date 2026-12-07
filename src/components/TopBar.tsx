import { memo } from 'react';
import { ArrowUpCircle, CheckCircle2, Download, Menu, Moon, Sun } from 'lucide-react';
import { NavSection } from '../types/prayer';
import { GitHubUpdateInfo } from '../utils/updateChecker';
import { useI18n } from '../i18n/LanguageContext';

interface TopBarProps {
  activeSection: NavSection;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenMobileMenu: () => void;
  availableUpdate?: GitHubUpdateInfo | null;
  onOpenUpdateRelease?: (url: string) => void;
  onDownloadWindowsPackage?: () => void;
  downloadingWindowsPackage?: boolean;
}

const SETTINGS_SECTIONS = new Set<NavSection>([
  'lock',
  'azan',
  'location',
  'language',
]);

export const TopBar = memo(function TopBar({
  activeSection,
  theme,
  onToggleTheme,
  onOpenMobileMenu,
  availableUpdate,
  onOpenUpdateRelease,
  onDownloadWindowsPackage,
  downloadingWindowsPackage = false,
}: TopBarProps) {
  const { t, localizeVersion } = useI18n();
  const isSettingsChild = SETTINGS_SECTIONS.has(activeSection);

  const sectionLabels: Record<NavSection, string> = {
    schedule: t.nav.schedule,
    calendar: t.nav.calendar,
    azkar: t.nav.azkar,
    lock: t.nav.lock,
    azan: t.nav.azan,
    location: t.nav.location,
    language: t.nav.language,
  };

  return (
    <header className="sticky top-0 z-20 h-20 bg-white dark:bg-[#10161D] border-b border-slate-200 dark:border-slate-800/90 px-4 sm:px-8 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label={t.nav.openMenu}
          className="lg:hidden p-2 -ms-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-md focus-visible:outline-2 focus-visible:outline-[#0F4C4C]"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-3 min-w-0">
          <img
            src="/assets/aistudio/Rafiq_Icon_b1df2eb7.png"
            alt={t.brandName}
            className="lg:hidden w-10 h-10 rounded-xl object-contain shrink-0"
          />
          <span className="text-lg font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap hidden sm:inline">
            {t.brandName}
          </span>
          <span className="text-base text-slate-300 dark:text-slate-600 hidden sm:inline" aria-hidden="true">
            /
          </span>
          {isSettingsChild && (
            <>
              <span className="text-base text-slate-500 dark:text-slate-400 whitespace-nowrap">
                {t.nav.settings}
              </span>
              <span className="text-base text-slate-300 dark:text-slate-600" aria-hidden="true">
                /
              </span>
            </>
          )}
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 truncate">
            {sectionLabels[activeSection]}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        {onDownloadWindowsPackage && (
          <button
            type="button"
            disabled={downloadingWindowsPackage}
            onClick={onDownloadWindowsPackage}
            title={t.topBar.downloadTitle}
            className="h-10 px-4 inline-flex items-center gap-2 rounded-lg bg-[#0F4C4C] hover:bg-[#0C3D3D] dark:bg-[#C8A24E] dark:hover:bg-[#B8923E] text-white dark:text-[#0B0F14] text-sm font-medium transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F4C4C]"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>
              {downloadingWindowsPackage
                ? t.topBar.packaging
                : t.topBar.downloadWindowsZip}
            </span>
          </button>
        )}

        {availableUpdate?.hasUpdate ? (
          <a
            href={availableUpdate.releaseUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => {
              if (onOpenUpdateRelease) {
                e.preventDefault();
                onOpenUpdateRelease(availableUpdate.releaseUrl);
              }
            }}
            title={t.topBar.openLatestRelease}
            className="update-available-glow h-10 px-3.5 inline-flex items-center gap-2 rounded-lg border border-red-400/80 dark:border-red-400/70 bg-red-600 hover:bg-red-500 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500"
          >
            <ArrowUpCircle className="w-4 h-4 shrink-0" />
            <span>
              {t.topBar.newVersionAvailable}{' '}
              <span dir="ltr">{localizeVersion(availableUpdate.latestVersion)}</span>
            </span>
          </a>
        ) : (
          <button
            type="button"
            disabled
            aria-disabled="true"
            title={t.topBar.upToDateTitle}
            className="h-10 px-3.5 inline-flex items-center gap-2 rounded-lg border border-emerald-600/35 dark:border-emerald-400/35 bg-emerald-600/12 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-default select-none"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{t.topBar.upToDate}</span>
          </button>
        )}

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={
            theme === 'dark' ? t.topBar.switchToLight : t.topBar.switchToDark
          }
          className="relative h-10 w-10 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-[#0F4C4C]"
        >
          <Sun
            aria-hidden="true"
            data-theme-icon=""
            className={`w-4 h-4 absolute transition-all duration-300 ease-out ${
              theme === 'dark'
                ? 'opacity-100 rotate-0 scale-100'
                : 'opacity-0 -rotate-90 scale-75 pointer-events-none'
            }`}
          />
          <Moon
            aria-hidden="true"
            data-theme-icon=""
            className={`w-4 h-4 absolute transition-all duration-300 ease-out ${
              theme === 'dark'
                ? 'opacity-0 rotate-90 scale-75 pointer-events-none'
                : 'opacity-100 rotate-0 scale-100'
            }`}
          />
        </button>
      </div>
    </header>
  );
});
