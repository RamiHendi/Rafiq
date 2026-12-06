import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Check, Copy, RotateCcw, Search, Shuffle } from 'lucide-react';
import {
  AzkarPeriod,
  DuaCategory,
  resolveActiveAzkarPeriod,
} from '../data/spiritualContent';
import { useI18n } from '../i18n/LanguageContext';
import {
  getLocalizedAzkarForPeriod,
  getLocalizedDuas,
  LocalizedZikr,
} from '../i18n/spiritualLocales';
import { DailyPrayerSchedule } from '../types/prayer';
import { getLocalDateKey } from '../utils/prayerEngine';

interface AzkarViewProps {
  now: Date;
  schedule: DailyPrayerSchedule;
}

const AZKAR_PROGRESS_KEY = 'mawqit_azkar_counts_v1';

interface StoredAzkarProgress {
  dateKey: string;
  counts: Record<string, number>;
}

function loadTodayAzkarCounts(): Record<string, number> {
  const todayKey = getLocalDateKey(new Date());
  try {
    const raw = localStorage.getItem(AZKAR_PROGRESS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as StoredAzkarProgress;
    if (parsed.dateKey !== todayKey) return {};
    return parsed.counts || {};
  } catch {
    return {};
  }
}

export function AzkarView({ now, schedule }: AzkarViewProps) {
  const { lang, dir, isRtl, t, format, formatDigits } = useI18n();
  const fajr = schedule.prayers.find((p) => p.id === 'fajr')!.time;
  const dhuhr = schedule.prayers.find((p) => p.id === 'dhuhr')!.time;
  const asr = schedule.prayers.find((p) => p.id === 'asr')!.time;
  const maghrib = schedule.prayers.find((p) => p.id === 'maghrib')!.time;
  const isha = schedule.prayers.find((p) => p.id === 'isha')!.time;

  const autoPeriod = resolveActiveAzkarPeriod(now, { fajr, dhuhr, asr, maghrib, isha });
  const [selectedTab, setSelectedTab] = useState<AzkarPeriod | 'auto' | 'duas'>('auto');
  const [counts, setCounts] = useState<Record<string, number>>(loadTodayAzkarCounts);

  const localizedDuas = useMemo(() => getLocalizedDuas(lang), [lang]);

  const [duaCategory, setDuaCategory] = useState<DuaCategory | 'all'>('all');
  const [duaQuery, setDuaQuery] = useState('');
  const [spotlightIndex, setSpotlightIndex] = useState<number>(() =>
    Math.floor(Date.now() / 3600000) % Math.max(1, localizedDuas.length)
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    try {
      const payload: StoredAzkarProgress = {
        dateKey: getLocalDateKey(now),
        counts,
      };
      localStorage.setItem(AZKAR_PROGRESS_KEY, JSON.stringify(payload));
    } catch {
    }
  }, [counts, now]);

  const effectivePeriod: AzkarPeriod =
    selectedTab === 'auto' || selectedTab === 'duas' ? autoPeriod.period : selectedTab;

  const activeItems: LocalizedZikr[] = useMemo(
    () => getLocalizedAzkarForPeriod(effectivePeriod, lang),
    [effectivePeriod, lang]
  );

  const periodTitleMap: Record<AzkarPeriod, string> = {
    morning: t.schedule.azkarMorningTitle,
    evening: t.schedule.azkarEveningTitle,
    night: t.schedule.azkarNightTitle,
  };

  const periodWindowMap: Record<AzkarPeriod, string> = {
    morning: t.schedule.azkarMorningWindow,
    evening: t.schedule.azkarEveningWindow,
    night: t.schedule.azkarNightWindow,
  };

  const headerTitle =
    selectedTab === 'duas' ? t.azkar.tabDuas : periodTitleMap[effectivePeriod];

  const completedItems = activeItems.filter(
    (item) => (counts[item.id] ?? 0) >= item.repeat
  ).length;

  const categoryLabels: Record<DuaCategory | 'all', string> = {
    all: t.azkar.categoryAll,
    prophetic: t.azkar.categoryProphetic,
    prophets: t.azkar.categoryProphets,
    quranic: t.azkar.categoryQuranic,
  };

  const duaCounts = useMemo(() => {
    let prophetic = 0;
    let prophets = 0;
    let quranic = 0;
    for (const d of localizedDuas) {
      if (d.category === 'prophetic') prophetic += 1;
      else if (d.category === 'prophets') prophets += 1;
      else quranic += 1;
    }
    return { all: localizedDuas.length, prophetic, prophets, quranic };
  }, [localizedDuas]);

  const filteredDuas = useMemo(() => {
    const q = duaQuery.trim().toLowerCase();
    return localizedDuas.filter((d) => {
      if (duaCategory !== 'all' && d.category !== duaCategory) return false;
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        (d.arabicTitle?.toLowerCase().includes(q) ?? false) ||
        d.text.toLowerCase().includes(q) ||
        (d.arabicText?.toLowerCase().includes(q) ?? false) ||
        d.reference.toLowerCase().includes(q)
      );
    });
  }, [localizedDuas, duaCategory, duaQuery]);

  const spotlightDua =
    localizedDuas[spotlightIndex % Math.max(1, localizedDuas.length)] ?? localizedDuas[0];

  const incrementZikr = (item: LocalizedZikr) => {
    setCounts((prev) => {
      const current = prev[item.id] ?? 0;
      if (current >= item.repeat) return prev;
      return { ...prev, [item.id]: current + 1 };
    });
  };

  const resetCurrentSet = () => {
    setCounts((prev) => {
      const next = { ...prev };
      activeItems.forEach((item) => {
        delete next[item.id];
      });
      return next;
    });
  };

  const copyDuaText = (id: string, text: string, reference: string) => {
    if (!navigator.clipboard) return;
    navigator.clipboard
      .writeText(`${text}\n(${reference})`)
      .then(() => {
        setCopiedId(id);
        if (copyTimerRef.current !== null) {
          window.clearTimeout(copyTimerRef.current);
        }
        copyTimerRef.current = window.setTimeout(() => {
          setCopiedId((cur) => (cur === id ? null : cur));
          copyTimerRef.current = null;
        }, 1800);
      })
      .catch(() => undefined);
  };

  const pickRandomDua = () => {
    if (localizedDuas.length <= 1) return;
    setSpotlightIndex((prev) => {
      let next = Math.floor(Math.random() * localizedDuas.length);
      if (next === prev) next = (prev + 1) % localizedDuas.length;
      return next;
    });
  };

  return (
    <div className="space-y-6">
      <section className="bg-white dark:bg-[#11171F] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              {selectedTab === 'duas' ? (
                <>
                  <span>{t.azkar.subtitle}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {format(t.azkar.showingCount, { count: localizedDuas.length })}
                  </span>
                </>
              ) : (
                <>
                  <span>{periodWindowMap[effectivePeriod]}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {format(t.azkar.completedCount, {
                      done: completedItems,
                      total: activeItems.length,
                    })}
                  </span>
                </>
              )}
            </div>
            <h2
              className={`mt-1.5 text-2xl sm:text-3xl font-bold text-slate-900 dark:text-[#E2C275] ${
                isRtl ? 'font-arabic' : ''
              }`}
            >
              {headerTitle}
            </h2>
          </div>

          {selectedTab === 'duas' ? (
            <button
              type="button"
              onClick={pickRandomDua}
              className="h-9 px-3.5 inline-flex items-center gap-1.5 rounded-lg bg-[#0F4C4C] hover:bg-[#0C3D3D] dark:bg-[#C8A24E] dark:hover:bg-[#B8923E] text-white dark:text-[#0B0F14] text-xs font-medium whitespace-nowrap self-start sm:self-center transition-colors cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>{t.azkar.randomDua}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={resetCurrentSet}
              className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap self-start sm:self-center cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t.azkar.resetCounters}</span>
            </button>
          )}
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg">
          {(
            [
              {
                id: 'auto',
                label: `${t.azkar.activeNow} (${periodTitleMap[autoPeriod.period]})`,
              },
              { id: 'morning', label: t.azkar.tabMorning },
              { id: 'evening', label: t.azkar.tabEvening },
              { id: 'night', label: t.azkar.tabNight },
              { id: 'duas', label: `${t.azkar.tabDuas} (${formatDigits(localizedDuas.length)})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedTab(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                selectedTab === tab.id
                  ? 'bg-white dark:bg-[#161F2A] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </section>

      {selectedTab === 'duas' && spotlightDua ? (
        <>
          <section className="bg-white dark:bg-[#11171F] border border-[#0F4C4C]/25 dark:border-[#C8A24E]/35 rounded-xl p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#0F4C4C] dark:text-[#E2C275]">
                <BookOpen className="w-3.5 h-3.5 shrink-0" />
                <span className={`font-semibold ${isRtl ? 'font-arabic text-base' : 'text-sm'}`}>
                  {spotlightDua.title}
                </span>
                {spotlightDua.arabicTitle && (
                  <>
                    <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                    <span dir="rtl" className="font-arabic text-base font-bold">
                      {spotlightDua.arabicTitle}
                    </span>
                  </>
                )}
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                <span>{categoryLabels[spotlightDua.category]}</span>
              </div>
              <button
                type="button"
                onClick={() =>
                  copyDuaText(
                    spotlightDua.id,
                    spotlightDua.arabicText
                      ? `${spotlightDua.arabicText}\n\n${spotlightDua.text}`
                      : spotlightDua.text,
                    spotlightDua.reference
                  )
                }
                aria-label={spotlightDua.title}
                className="h-8 w-8 inline-flex items-center justify-center rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                {copiedId === spotlightDua.id ? (
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
            {spotlightDua.arabicText ? (
              <>
                <p
                  dir="rtl"
                  className="font-arabic text-2xl sm:text-[26px] leading-[2] text-slate-900 dark:text-white text-right"
                >
                  {spotlightDua.arabicText}
                </p>
                <p className="text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-300">
                  {spotlightDua.text}
                </p>
              </>
            ) : (
              <p
                dir={dir}
                className={`text-slate-900 dark:text-white ${
                  isRtl
                    ? 'font-arabic text-2xl sm:text-[26px] leading-[2] text-start'
                    : 'text-lg sm:text-xl leading-relaxed font-medium'
                }`}
              >
                {spotlightDua.text}
              </p>
            )}
            <p className="text-xs text-slate-500 dark:text-slate-500">{spotlightDua.reference}</p>
          </section>

          <section className="bg-white dark:bg-[#11171F] border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {(['all', 'prophetic', 'prophets', 'quranic'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setDuaCategory(cat)}
                    className={`h-8 px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      duaCategory === cat
                        ? 'bg-[#0F4C4C] dark:bg-[#C8A24E] text-white dark:text-[#0B0F14]'
                        : 'border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span>{categoryLabels[cat]}</span>
                    <span className="ms-1.5 font-mono opacity-80">({formatDigits(duaCounts[cat])})</span>
                  </button>
                ))}
              </div>

              <div className="relative flex-1 min-w-[220px] max-w-xs">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={duaQuery}
                  onChange={(e) => setDuaQuery(e.target.value)}
                  placeholder={t.azkar.searchPlaceholder}
                  aria-label={t.azkar.searchPlaceholder}
                  className="w-full h-9 ps-8 pe-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0D131A] text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#0F4C4C] dark:focus:border-[#C8A24E]"
                />
              </div>
            </div>
          </section>

          <section className="bg-white dark:bg-[#11171F] border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800/80 overflow-hidden">
            {filteredDuas.length === 0 ? (
              <div className="p-8 text-center space-y-3">
                <p className="text-sm text-slate-500 dark:text-slate-400">{t.azkar.noResults}</p>
                <button
                  type="button"
                  onClick={() => {
                    setDuaQuery('');
                    setDuaCategory('all');
                  }}
                  className="h-8 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {t.azkar.resetFilter}
                </button>
              </div>
            ) : (
              filteredDuas.map((dua, index) => (
                <div key={dua.id} className="p-6 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono text-slate-400 dark:text-slate-500 tabular-nums" dir="ltr">
                        #{formatDigits(index + 1)}
                      </span>
                      <span
                        className={`font-bold text-[#0F4C4C] dark:text-[#E2C275] ${
                          isRtl ? 'font-arabic text-base' : 'text-sm'
                        }`}
                      >
                        {dua.title}
                      </span>
                      {dua.arabicTitle && (
                        <>
                          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                          <span dir="rtl" className="font-arabic text-base font-bold text-[#0F4C4C] dark:text-[#E2C275]">
                            {dua.arabicTitle}
                          </span>
                        </>
                      )}
                      <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                      <span className="text-slate-500 dark:text-slate-400">
                        {categoryLabels[dua.category]}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        copyDuaText(
                          dua.id,
                          dua.arabicText ? `${dua.arabicText}\n\n${dua.text}` : dua.text,
                          dua.reference
                        )
                      }
                      aria-label={dua.title}
                      className="h-7 w-7 inline-flex items-center justify-center rounded-md border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      {copiedId === dua.id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>

                  {dua.arabicText ? (
                    <>
                      <p
                        dir="rtl"
                        className="font-arabic text-2xl sm:text-[26px] leading-[2] text-slate-900 dark:text-slate-100 text-right"
                      >
                        {dua.arabicText}
                      </p>
                      <p className="text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-300">
                        {dua.text}
                      </p>
                    </>
                  ) : (
                    <p
                      dir={dir}
                      className={`text-slate-900 dark:text-slate-100 ${
                        isRtl
                          ? 'font-arabic text-2xl sm:text-[26px] leading-[2] text-start'
                          : 'text-base sm:text-lg leading-relaxed'
                      }`}
                    >
                      {dua.text}
                    </p>
                  )}
                  <p className="text-xs text-slate-500 dark:text-slate-500">{dua.reference}</p>
                </div>
              ))
            )}
          </section>
        </>
      ) : (
        <section className="bg-white dark:bg-[#11171F] border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800/80 overflow-hidden">
          {activeItems.map((item) => {
            const current = counts[item.id] ?? 0;
            const done = current >= item.repeat;

            return (
              <div
                key={item.id}
                className={`p-6 transition-colors ${
                  done ? 'bg-emerald-600/[0.03] dark:bg-emerald-500/[0.05]' : ''
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-5">
                  <div className="space-y-2.5 flex-1 min-w-0">
                    {item.arabicText ? (
                      <>
                        <p
                          dir="rtl"
                          className="font-arabic text-2xl sm:text-[26px] leading-[2] text-slate-900 dark:text-slate-100 text-right"
                        >
                          {item.arabicText}
                        </p>
                        <p className="text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-300">
                          {item.text}
                        </p>
                      </>
                    ) : (
                      <p
                        dir={dir}
                        className={`text-slate-900 dark:text-slate-100 ${
                          isRtl
                            ? 'font-arabic text-2xl sm:text-[26px] leading-[2] text-start'
                            : 'text-base sm:text-lg leading-relaxed font-medium'
                        }`}
                      >
                        {item.text}
                      </p>
                    )}
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {item.virtue} · {format(t.azkar.repeatTimes, { count: item.repeat })}
                    </p>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0 pt-2 sm:pt-0">
                    <button
                      type="button"
                      onClick={() => incrementZikr(item)}
                      disabled={done}
                      title={done ? t.azkar.completedLabel : t.azkar.tapToCount}
                      className={`min-w-[96px] h-11 px-4 inline-flex items-center justify-center gap-2 rounded-lg font-mono text-sm font-semibold tabular-nums transition-colors ${
                        done
                          ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-400 border border-emerald-600/25 cursor-default'
                          : 'bg-[#0F4C4C] hover:bg-[#0C3D3D] dark:bg-[#C8A24E] dark:hover:bg-[#B8923E] text-white dark:text-[#0B0F14] cursor-pointer'
                      }`}
                    >
                      {done && <Check className="w-4 h-4 shrink-0" />}
                      <span dir="ltr">
                        {formatDigits(`${current} / ${item.repeat}`)}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
}
