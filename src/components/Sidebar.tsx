import { useEffect, useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  ChevronDown,
  Clock,
  Compass,
  Languages,
  Lock,
  Settings,
  Volume2,
  X,
} from 'lucide-react';
import { AppSettings, NavSection, NextPrayerInfo } from '../types/prayer';
import { formatCountdownHMS } from '../utils/prayerEngine';
import { useI18n } from '../i18n/LanguageContext';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  nextPrayer: NextPrayerInfo;
  settings: AppSettings;
  appVersion: string;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavItem {
  id: NavSection;
  label: string;
  icon: typeof Clock;
}

const SETTINGS_SECTION_IDS = new Set<NavSection>([
  'lock',
  'azan',
  'location',
  'language',
]);

export function Sidebar({
  activeSection,
  onSelectSection,
  nextPrayer,
  settings,
  appVersion,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const { t, isBilingualDefault, formatDigits, getPrayerName, localizeVersion, formatClock } = useI18n();
  const isSettingsActive = SETTINGS_SECTION_IDS.has(activeSection);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(isSettingsActive);

  useEffect(() => {
    if (isSettingsActive) {
      setSettingsOpen(true);
    }
  }, [isSettingsActive]);

  const primaryNavItems: NavItem[] = [
    { id: 'schedule', label: t.nav.schedule, icon: Clock },
    { id: 'calendar', label: t.nav.calendar, icon: CalendarDays },
    { id: 'azkar', label: t.nav.azkar, icon: BookOpen },
  ];

  const settingsChildItems: NavItem[] = [
    { id: 'lock', label: t.nav.lock, icon: Lock },
    { id: 'azan', label: t.nav.azan, icon: Volume2 },
    { id: 'location', label: t.nav.location, icon: Compass },
    { id: 'language', label: t.nav.language, icon: Languages },
  ];

  const handleSelect = (id: NavSection) => {
    onSelectSection(id);
    onCloseMobile();
  };

  const renderNavButton = (item: NavItem, nested = false) => {
    const Icon = item.icon;
    const isActive = activeSection === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => handleSelect(item.id)}
        className={`w-full flex items-center gap-3 rounded-lg text-sm font-medium transition-colors whitespace-nowrap text-start focus-visible:outline-2 focus-visible:outline-[#0F4C4C] dark:focus-visible:outline-[#C8A24E] ${
          nested ? 'px-3 py-2 text-[13px]' : 'px-3 py-2.5'
        } ${
          isActive
            ? 'bg-slate-100 dark:bg-slate-800/80 text-slate-950 dark:text-white'
            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/40 hover:text-slate-900 dark:hover:text-slate-100'
        }`}
      >
        <Icon
          className={`w-4 h-4 shrink-0 ${
            isActive
              ? 'text-[#0F4C4C] dark:text-[#C8A24E]'
              : 'text-slate-400 dark:text-slate-500'
          }`}
        />
        <span className="truncate">{item.label}</span>
      </button>
    );
  };

  const nextPrayerLocalized = getPrayerName(nextPrayer.prayer.id);
  const nextPrayerClock = formatClock(
    nextPrayer.prayer.time,
    settings.timeFormat,
    settings.location.timezone
  );

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white dark:bg-[#10161D] border-e border-slate-200 dark:border-slate-800/90">
      <div className="flex items-center justify-between h-20 px-5 border-b border-slate-200 dark:border-slate-800/90 shrink-0">
        <div className="flex items-center gap-3.5 min-w-0">
          <img
            src="/assets/aistudio/Rafiq_Icon_b1df2eb7.png"
            alt={t.brandName}
            className="w-12 h-12 rounded-xl object-contain shrink-0"
          />
          <span className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap">
            {t.brandName}
          </span>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label={t.nav.closeMenu}
          className="lg:hidden p-2 -me-2 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 rounded-md focus-visible:outline-2 focus-visible:outline-[#0F4C4C]"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav aria-label={t.brandName} className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
        {primaryNavItems.map((item) => renderNavButton(item))}

        <div className="pt-0.5">
          <button
            type="button"
            aria-expanded={settingsOpen}
            aria-controls="sidebar-settings-submenu"
            onClick={() => setSettingsOpen((open) => !open)}
            className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#0F4C4C] dark:focus-visible:outline-[#C8A24E] ${
              isSettingsActive
                ? 'text-slate-950 dark:text-white bg-slate-50 dark:bg-slate-800/40'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/40 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <span className="flex items-center gap-3 min-w-0">
              <Settings
                className={`w-4 h-4 shrink-0 ${
                  isSettingsActive
                    ? 'text-[#0F4C4C] dark:text-[#C8A24E]'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
              />
              <span className="truncate">{t.nav.settings}</span>
            </span>
            <ChevronDown
              className={`w-4 h-4 shrink-0 text-slate-400 dark:text-slate-500 transition-transform duration-150 ${
                settingsOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {settingsOpen && (
            <div
              id="sidebar-settings-submenu"
              className="mt-1 ms-4 ps-2.5 border-s border-slate-200 dark:border-slate-800 space-y-0.5"
            >
              {settingsChildItems.map((item) => renderNavButton(item, true))}
            </div>
          )}
        </div>
      </nav>

      <div className="px-5 py-2 text-[11px] font-medium text-slate-400 dark:text-slate-500 flex items-center justify-between gap-2">
        <span>{t.nav.currentVersion}</span>
        <span dir="ltr" className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
          {localizeVersion(appVersion)}
        </span>
      </div>

      <div className="px-5 py-4 border-t border-slate-200 dark:border-slate-800/90 space-y-2">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.nav.nextPrayer}
          </span>
        </div>
        <div className="flex items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-1.5 min-w-0">
            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              {nextPrayerLocalized}
            </span>
            {isBilingualDefault && (
              <span
                dir="rtl"
                className="font-arabic text-base font-bold text-[#0F4C4C] dark:text-[#E2C275] shrink-0"
              >
                {nextPrayer.prayer.nameAr}
              </span>
            )}
          </div>
          <span dir="ltr" className="font-mono text-sm font-medium tabular-nums text-slate-900 dark:text-slate-100">
            {nextPrayerClock}
          </span>
        </div>
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800/70 flex items-baseline justify-between gap-2 text-xs">
          <span className="text-slate-500 dark:text-slate-400">
            {t.nav.lockIn}
          </span>
          <span dir="ltr" className="font-mono tabular-nums text-[#0F4C4C] dark:text-[#C8A24E] font-medium">
            {formatDigits(formatCountdownHMS(nextPrayer.msUntilLock))}
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-[248px] shrink-0 h-screen sticky top-0">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative w-[264px] max-w-[82vw] h-full z-10">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
