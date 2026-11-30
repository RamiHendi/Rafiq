import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Check, Copy, RotateCcw, Search, Shuffle } from 'lucide-react';
import {
  AzkarPeriod,
  DuaCategory,
  EVENING_AZKAR,
  MORNING_AZKAR,
  NIGHT_AZKAR,
  resolveActiveAzkarPeriod,
  ROTATING_DUAS,
  ZikrItem,
} from '../data/spiritualContent';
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

const DUA_CATEGORY_META: Record<
  DuaCategory | 'all',
  { labelAr: string; labelEn: string }
> = {
  all: { labelAr: 'كل الأدعية', labelEn: 'All Duas' },
  prophetic: { labelAr: 'أدعية النبي ﷺ', labelEn: 'Prophet Muhammad ﷺ' },
  prophets: { labelAr: 'أدعية الأنبياء', labelEn: 'All Prophets (AS)' },
  quranic: { labelAr: 'أدعية قرآنية', labelEn: 'Quranic Rabbana' },
};

export function AzkarView({ now, schedule }: AzkarViewProps) {
  const fajr = schedule.prayers.find((p) => p.id === 'fajr')!.time;
  const dhuhr = schedule.prayers.find((p) => p.id === 'dhuhr')!.time;
  const asr = schedule.prayers.find((p) => p.id === 'asr')!.time;
  const maghrib = schedule.prayers.find((p) => p.id === 'maghrib')!.time;
  const isha = schedule.prayers.find((p) => p.id === 'isha')!.time;

  const autoPeriod = resolveActiveAzkarPeriod(now, { fajr, dhuhr, asr, maghrib, isha });
  const [selectedTab, setSelectedTab] = useState<AzkarPeriod | 'auto' | 'duas'>('auto');
  const [counts, setCounts] = useState<Record<string, number>>(loadTodayAzkarCounts);

  const [duaCategory, setDuaCategory] = useState<DuaCategory | 'all'>('all');
  const [duaQuery, setDuaQuery] = useState('');
  const [spotlightIndex, setSpotlightIndex] = useState<number>(() =>
    Math.floor(Date.now() / 3600000) % ROTATING_DUAS.length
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

  const activeItems: ZikrItem[] =
    selectedTab === 'auto'
      ? autoPeriod.items
      : effectivePeriod === 'morning'
      ? MORNING_AZKAR
      : effectivePeriod === 'evening'
      ? EVENING_AZKAR
      : NIGHT_AZKAR;

  const headerTitleAr =
    selectedTab === 'duas'
      ? 'موسوعة الأدعية المأثورة'
      : effectivePeriod === 'morning'
      ? 'أذكار الصباح'
      : effectivePeriod === 'evening'
      ? 'أذكار المساء'
      : 'أذكار المساء والنوم';

  const headerTitleEn =
    selectedTab === 'duas'
      ? 'Prophetic & Prophets Duas Treasury'
      : effectivePeriod === 'morning'
      ? 'Morning Azkar'
      : effectivePeriod === 'evening'
      ? 'Evening Azkar'
      : 'Night & Sleep Azkar';

  const completedItems = activeItems.filter(
    (item) => (counts[item.id] ?? 0) >= item.repeat
  ).length;

  const duaCounts = useMemo(() => {
    let prophetic = 0;
    let prophets = 0;
    let quranic = 0;
    for (const d of ROTATING_DUAS) {
      if (d.category === 'prophetic') prophetic += 1;
      else if (d.category === 'prophets') prophets += 1;
      else quranic += 1;
    }
    return { all: ROTATING_DUAS.length, prophetic, prophets, quranic };
  }, []);

  const filteredDuas = useMemo(() => {
    const q = duaQuery.trim().toLowerCase();
    return ROTATING_DUAS.filter((d) => {
      if (duaCategory !== 'all' && d.category !== duaCategory) return false;
      if (!q) return true;
      return (
        d.titleAr.toLowerCase().includes(q) ||
        d.arabic.toLowerCase().includes(q) ||
        d.english.toLowerCase().includes(q) ||
        d.reference.toLowerCase().includes(q)
      );
    });
  }, [duaCategory, duaQuery]);

  const spotlightDua = ROTATING_DUAS[spotlightIndex % ROTATING_DUAS.length];

  const incrementZikr = (item: ZikrItem) => {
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

  const copyDuaText = (id: string, arabic: string, reference: string) => {
    if (!navigator.clipboard) return;
    navigator.clipboard
      .writeText(`${arabic}\n(${reference})`)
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
    setSpotlightIndex((prev) => {
      let next = Math.floor(Math.random() * ROTATING_DUAS.length);
      if (next === prev) next = (prev + 1) % ROTATING_DUAS.length;
      return next;
    });
  };

  return (
    <div className="space-y-6 max-w-4xl">

      <section className="bg-white dark:bg-[#11171F] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              {selectedTab === 'duas' ? (
                <>
                  <span>Authentic Duas from Prophet Muhammad ﷺ, All Prophets &amp; Holy Quran</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {ROTATING_DUAS.length} verified duas
                  </span>
                </>
              ) : (
                <>
                  <span>{autoPeriod.windowNote}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {completedItems} / {activeItems.length} completed
                  </span>
                </>
              )}
            </div>
            <div className="flex flex-wrap items-baseline gap-3 mt-1.5">
              <h2 className="font-arabic text-3xl font-bold text-slate-900 dark:text-[#E2C275]">
                {headerTitleAr}
              </h2>
              <span className="text-base font-semibold text-slate-700 dark:text-slate-200">
                {headerTitleEn}
              </span>
            </div>
          </div>

          {selectedTab === 'duas' ? (
            <button
              type="button"
              onClick={pickRandomDua}
              className="h-9 px-3.5 inline-flex items-center gap-1.5 rounded-lg bg-[#0F4C4C] hover:bg-[#0C3D3D] dark:bg-[#C8A24E] dark:hover:bg-[#B8923E] text-white dark:text-[#0B0F14] text-xs font-medium whitespace-nowrap self-start sm:self-center transition-colors"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>دعاء جديد · Random Du&apos;a</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={resetCurrentSet}
              className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap self-start sm:self-center"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Counts</span>
            </button>
          )}
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg">
          {(
            [
              { id: 'auto', label: `Auto (${autoPeriod.titleEn})` },
              { id: 'morning', label: 'Morning · الصباح' },
              { id: 'evening', label: 'Evening · المساء' },
              { id: 'night', label: 'Night · النوم' },
              { id: 'duas', label: `Duas Treasury · الأدعية (${ROTATING_DUAS.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedTab(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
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

      {selectedTab === 'duas' ? (
        <>

          <section className="bg-white dark:bg-[#11171F] border border-[#0F4C4C]/25 dark:border-[#C8A24E]/35 rounded-xl p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-medium text-[#0F4C4C] dark:text-[#E2C275]">
                <BookOpen className="w-3.5 h-3.5" />
                <span className="font-arabic text-base font-bold">{spotlightDua.titleAr}</span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                <span>{DUA_CATEGORY_META[spotlightDua.category].labelAr}</span>
              </div>
              <button
                type="button"
                onClick={() =>
                  copyDuaText(spotlightDua.id, spotlightDua.arabic, spotlightDua.reference)
                }
                className="h-8 px-2.5 inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                {copiedId === spotlightDua.id ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
            <p
              className="font-arabic text-2xl sm:text-[26px] leading-[2] text-slate-900 dark:text-white text-right"
              dir="rtl"
            >
              {spotlightDua.arabic}
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {spotlightDua.english}
            </p>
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
                    className={`h-8 px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                      duaCategory === cat
                        ? 'bg-[#0F4C4C] dark:bg-[#C8A24E] text-white dark:text-[#0B0F14]'
                        : 'border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span>{DUA_CATEGORY_META[cat].labelAr}</span>
                    <span className="ml-1.5 font-mono opacity-80">({duaCounts[cat]})</span>
                  </button>
                ))}
              </div>

              <div className="relative flex-1 min-w-[220px] max-w-xs">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={duaQuery}
                  onChange={(e) => setDuaQuery(e.target.value)}
                  placeholder="ابحث في الأدعية أو اسم النبي..."
                  aria-label="Search duas"
                  className="w-full h-9 pl-8 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0D131A] text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#0F4C4C] dark:focus:border-[#C8A24E]"
                />
              </div>
            </div>
          </section>

          <section className="bg-white dark:bg-[#11171F] border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800/80 overflow-hidden">
            {filteredDuas.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                No supplications matched &ldquo;{duaQuery}&rdquo;.
              </div>
            ) : (
              filteredDuas.map((dua, index) => (
                <div key={dua.id} className="p-6 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono text-slate-400 dark:text-slate-500 tabular-nums">
                        #{index + 1}
                      </span>
                      <span className="font-arabic text-base font-bold text-[#0F4C4C] dark:text-[#E2C275]">
                        {dua.titleAr}
                      </span>
                      <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                      <span className="text-slate-500 dark:text-slate-400">
                        {DUA_CATEGORY_META[dua.category].labelEn}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => copyDuaText(dua.id, dua.arabic, dua.reference)}
                      className="h-7 px-2.5 inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      {copiedId === dua.id ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-500" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>

                  <p
                    className="font-arabic text-2xl sm:text-[26px] leading-[2] text-slate-900 dark:text-slate-100 text-right"
                    dir="rtl"
                  >
                    {dua.arabic}
                  </p>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {dua.english}
                  </p>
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
                  <div className="space-y-3 flex-1 min-w-0">
                    <p
                      className="font-arabic text-2xl sm:text-[26px] leading-[2] text-slate-900 dark:text-slate-100 text-right"
                      dir="rtl"
                    >
                      {item.arabic}
                    </p>
                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {item.english}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-500">
                      {item.virtue} · Repeat {item.repeat}×
                    </p>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0 pt-2 sm:pt-0">
                    <button
                      type="button"
                      onClick={() => incrementZikr(item)}
                      disabled={done}
                      className={`min-w-[96px] h-11 px-4 inline-flex items-center justify-center gap-2 rounded-lg font-mono text-sm font-semibold tabular-nums transition-colors ${
                        done
                          ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-400 border border-emerald-600/25 cursor-default'
                          : 'bg-[#0F4C4C] hover:bg-[#0C3D3D] dark:bg-[#C8A24E] dark:hover:bg-[#B8923E] text-white dark:text-[#0B0F14] cursor-pointer'
                      }`}
                    >
                      {done && <Check className="w-4 h-4" />}
                      <span>
                        {current} / {item.repeat}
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
