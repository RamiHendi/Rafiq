import { useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Moon } from 'lucide-react';
import {
  buildHijriMonthDays,
  getHijriParts,
  getUpcomingHolidaysForCountry,
  HIJRI_MONTHS,
  HijriCalendarDay,
  resolveCanonicalCountry,
} from '../data/hijriCalendarData';
import { AppSettings } from '../types/prayer';
import { computeDailySchedule, formatPrayerClock } from '../utils/prayerEngine';

interface HijriCalendarViewProps {
  now: Date;
  settings: AppSettings;
}

const WEEKDAYS = [
  { en: 'Sun', ar: 'الأحد' },
  { en: 'Mon', ar: 'الإثنين' },
  { en: 'Tue', ar: 'الثلاثاء' },
  { en: 'Wed', ar: 'الأربعاء' },
  { en: 'Thu', ar: 'الخميس' },
  { en: 'Fri', ar: 'الجمعة' },
  { en: 'Sat', ar: 'السبت' },
];

export function HijriCalendarView({
  now,
  settings,
}: HijriCalendarViewProps) {
  const todayHijri = useMemo(() => getHijriParts(now), [now]);
  const [viewYear, setViewYear] = useState<number>(todayHijri.year);
  const [viewMonth, setViewMonth] = useState<number>(todayHijri.month);
  const [selectedDayNum, setSelectedDayNum] = useState<number>(todayHijri.day);

  const resolvedCountry = useMemo(
    () =>
      resolveCanonicalCountry(settings.location.country, settings.location.timezone, {
        latitude: settings.location.latitude,
        longitude: settings.location.longitude,
      }),
    [
      settings.location.country,
      settings.location.timezone,
      settings.location.latitude,
      settings.location.longitude,
    ]
  );

  const monthDays = useMemo(
    () =>
      buildHijriMonthDays(viewYear, viewMonth, resolvedCountry, now, settings.location.timezone, {
        latitude: settings.location.latitude,
        longitude: settings.location.longitude,
      }),
    [
      viewYear,
      viewMonth,
      resolvedCountry,
      now,
      settings.location.timezone,
      settings.location.latitude,
      settings.location.longitude,
    ]
  );

  const upcomingHolidays = useMemo(
    () =>
      getUpcomingHolidaysForCountry(now, resolvedCountry, 12, settings.location.timezone, {
        latitude: settings.location.latitude,
        longitude: settings.location.longitude,
      }),
    [
      now,
      resolvedCountry,
      settings.location.timezone,
      settings.location.latitude,
      settings.location.longitude,
    ]
  );

  const currentMonthMeta =
    HIJRI_MONTHS[Math.max(0, Math.min(11, viewMonth - 1))] ?? HIJRI_MONTHS[0];

  const leadingEmptyCells = monthDays.length > 0 ? monthDays[0].weekday : 0;

  const selectedDay: HijriCalendarDay | null = useMemo(() => {
    if (monthDays.length === 0) return null;
    return (
      monthDays.find((d) => d.hijri.day === selectedDayNum) ??
      monthDays.find((d) => d.isToday) ??
      monthDays[0]
    );
  }, [monthDays, selectedDayNum]);

  const selectedDaySchedule = useMemo(() => {
    if (!selectedDay) return null;
    return computeDailySchedule(selectedDay.gregorian, settings);
  }, [selectedDay, settings]);

  const stepMonth = (delta: number) => {
    let nextMonth = viewMonth + delta;
    let nextYear = viewYear;
    if (nextMonth > 12) {
      nextMonth = 1;
      nextYear += 1;
    } else if (nextMonth < 1) {
      nextMonth = 12;
      nextYear -= 1;
    }
    setViewYear(nextYear);
    setViewMonth(nextMonth);
    setSelectedDayNum(1);
  };

  const jumpToToday = () => {
    setViewYear(todayHijri.year);
    setViewMonth(todayHijri.month);
    setSelectedDayNum(todayHijri.day);
  };

  const monthGregorianSpan = useMemo(() => {
    if (monthDays.length === 0) return '';
    const first = monthDays[0].gregorian;
    const last = monthDays[monthDays.length - 1].gregorian;
    const fmt = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric' });
    const a = fmt.format(first);
    const b = fmt.format(last);
    return a === b ? a : `${a} – ${b}`;
  }, [monthDays]);

  return (
    <div className="space-y-8">

      <section className="bg-white dark:bg-[#11171F] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>Umm al-Qura Hijri Calendar</span>
              <span aria-hidden="true">·</span>
              <span>Vacations tailored for {resolvedCountry}</span>
              <span aria-hidden="true">·</span>
              <span>{monthGregorianSpan}</span>
            </div>
            <div className="flex flex-wrap items-baseline gap-3 mt-1">
              <h2 className="font-arabic text-3xl font-bold text-slate-900 dark:text-[#E2C275]">
                {currentMonthMeta.nameAr} {viewYear} هـ
              </h2>
              <span className="text-base font-semibold text-slate-700 dark:text-slate-200">
                {currentMonthMeta.nameEn} {viewYear} AH
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => stepMonth(-1)}
              aria-label="Previous Hijri month"
              className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={jumpToToday}
              className="h-9 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => stepMonth(1)}
              aria-label="Next Hijri month"
              className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-12 gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800/80">
          {HIJRI_MONTHS.map((m) => {
            const isSelected = m.num === viewMonth;
            const isRamadan = m.num === 9;
            return (
              <button
                key={m.num}
                type="button"
                onClick={() => {
                  setViewMonth(m.num);
                  setSelectedDayNum(1);
                }}
                className={`px-2 py-2 rounded-lg text-center transition-colors ${
                  isSelected
                    ? 'bg-[#0F4C4C] dark:bg-[#C8A24E] text-white dark:text-[#0B0F14]'
                    : isRamadan
                    ? 'bg-[#0F4C4C]/[0.07] dark:bg-[#C8A24E]/[0.12] text-[#0F4C4C] dark:text-[#E2C275] hover:bg-[#0F4C4C]/15'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                }`}
              >
                <span className="block font-arabic text-sm font-bold leading-tight truncate">
                  {m.nameAr}
                </span>
                <span className="block font-mono text-[10px] opacity-75 mt-0.5">
                  {String(m.num).padStart(2, '0')}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

        <section className="lg:col-span-8 bg-white dark:bg-[#11171F] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          {viewMonth === 9 && (
            <div className="px-5 py-3 bg-[#0C1821] text-white flex flex-wrap items-center justify-between gap-3 border-b border-slate-800">
              <div className="flex items-center gap-2 text-xs sm:text-sm">
                <Moon className="w-4 h-4 text-[#E2C275] shrink-0" />
                <span className="font-arabic text-lg text-[#E2C275]">شهر رمضان المعظم</span>
                <span className="text-slate-300">· Blessed Month of Fasting, Taraweeh &amp; Quran</span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-7 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40">
            {WEEKDAYS.map((wd) => (
              <div
                key={wd.en}
                className="py-2.5 px-2 text-center border-r last:border-r-0 border-slate-100 dark:border-slate-800/70"
              >
                <span className="block font-arabic text-xs font-bold text-slate-700 dark:text-slate-200">
                  {wd.ar}
                </span>
                <span className="block text-[10px] text-slate-400">{wd.en}</span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7">
            {Array.from({ length: leadingEmptyCells }).map((_, idx) => (
              <div
                key={`empty-${idx}`}
                className="min-h-[82px] sm:min-h-[92px] border-b border-r border-slate-100 dark:border-slate-800/60 bg-slate-50/30 dark:bg-slate-950/20"
              />
            ))}

            {monthDays.map((day) => {
              const isSelected = selectedDay?.hijri.day === day.hijri.day;
              const hasVacation = day.holidays.some((h) => h.isOfficialVacation);
              const hasIslamic = day.holidays.some((h) => h.category === 'islamic');
              const isFriday = day.weekday === 5;
              const gShort = new Intl.DateTimeFormat('en-US', {
                month: 'short',
                day: 'numeric',
              }).format(day.gregorian);

              return (
                <button
                  key={day.hijri.day}
                  type="button"
                  onClick={() => setSelectedDayNum(day.hijri.day)}
                  className={`min-h-[82px] sm:min-h-[92px] p-2 text-left flex flex-col justify-between border-b border-r border-slate-100 dark:border-slate-800/70 transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#0F4C4C] ${
                    isSelected
                      ? 'bg-[#0F4C4C]/[0.08] dark:bg-[#C8A24E]/[0.14]'
                      : hasVacation
                      ? 'bg-emerald-600/[0.04] dark:bg-emerald-500/[0.06] hover:bg-emerald-600/[0.08]'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-1">
                    <span
                      className={`font-mono text-base sm:text-lg font-semibold tabular-nums leading-none ${
                        day.isToday
                          ? 'text-[#0F4C4C] dark:text-[#E2C275] underline decoration-2 underline-offset-4'
                          : isFriday
                          ? 'text-[#0F4C4C] dark:text-[#C8A24E]'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {day.hijri.day}
                    </span>
                    <span className="font-mono text-[10px] tabular-nums text-slate-400 dark:text-slate-500">
                      {gShort}
                    </span>
                  </div>

                  <div className="mt-1 space-y-0.5 overflow-hidden">
                    {day.holidays.length > 0 ? (
                      <p
                        className={`text-[10px] sm:text-[11px] font-medium leading-tight truncate ${
                          hasVacation
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : hasIslamic
                            ? 'text-[#0F4C4C] dark:text-[#E2C275]'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {day.holidays[0].nameAr}
                      </p>
                    ) : day.isToday ? (
                      <p className="text-[10px] font-medium text-[#0F4C4C] dark:text-[#C8A24E]">
                        Today
                      </p>
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <aside className="lg:col-span-4 bg-white dark:bg-[#11171F] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          {selectedDay && selectedDaySchedule && (
            <>
              <div className="space-y-1">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Selected Date · {settings.location.city}
                </p>
                <h3 className="font-arabic text-2xl font-bold text-slate-900 dark:text-[#E2C275]">
                  {selectedDay.hijri.day} {selectedDay.hijri.monthNameAr} {selectedDay.hijri.year} هـ
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  {new Intl.DateTimeFormat('en-US', {
                    weekday: 'long',
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric',
                  }).format(selectedDay.gregorian)}
                </p>
              </div>

              {selectedDay.holidays.length > 0 && (
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Occasions &amp; Vacations ({resolvedCountry})
                  </p>
                  {selectedDay.holidays.map((h) => (
                    <div key={h.id} className="space-y-1">
                      <p className="font-arabic text-lg font-bold text-slate-900 dark:text-slate-100">
                        {h.nameAr}
                      </p>
                      <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                        {h.nameEn} ·{' '}
                        <span
                          className={
                            h.isOfficialVacation
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-slate-500 dark:text-slate-400'
                          }
                        >
                          {h.isOfficialVacation ? 'Official Public Vacation' : 'Islamic Observance'}
                        </span>
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {h.description}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Prayer Times on This Date
                </p>
                <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {selectedDaySchedule.prayers.map((p) => (
                    <div
                      key={p.id}
                      className="py-2 flex items-center justify-between text-sm"
                    >
                      <div className="flex items-baseline gap-2">
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {p.nameEn}
                        </span>
                        <span className="font-arabic text-base text-slate-500 dark:text-slate-400">
                          {p.nameAr}
                        </span>
                      </div>
                      <span className="font-mono text-sm tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                        {formatPrayerClock(
                          p.time,
                          settings.timeFormat,
                          settings.location.timezone
                        )}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </aside>
      </div>

      <section className="bg-white dark:bg-[#11171F] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <CalendarDays className="w-4 h-4 text-[#0F4C4C] dark:text-[#C8A24E]" />
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                Upcoming Holidays &amp; Official Vacations · {resolvedCountry}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Automatically customized from your selected location
              </p>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-900/40">
                <th className="py-3 px-6">Occasion</th>
                <th className="py-3 px-4">Hijri Date</th>
                <th className="py-3 px-4">Gregorian Date</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-6 text-right">In</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-sm">
              {upcomingHolidays.map((entry) => (
                <tr
                  key={`${entry.holiday.id}-${entry.gregorian.toISOString()}`}
                  onClick={() => {
                    setViewYear(entry.hijri.year);
                    setViewMonth(entry.hijri.month);
                    setSelectedDayNum(entry.hijri.day);
                  }}
                  className="cursor-pointer hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors"
                >
                  <td className="py-3.5 px-6">
                    <p className="font-arabic text-base font-bold text-slate-900 dark:text-slate-100">
                      {entry.holiday.nameAr}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {entry.holiday.nameEn}
                    </p>
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap font-arabic text-base text-slate-700 dark:text-slate-300">
                    {entry.hijri.day} {entry.hijri.monthNameAr} {entry.hijri.year}
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400">
                    {new Intl.DateTimeFormat('en-US', {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    }).format(entry.gregorian)}
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap text-xs">
                    <span
                      className={
                        entry.holiday.isOfficialVacation
                          ? 'font-medium text-emerald-700 dark:text-emerald-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }
                    >
                      {entry.holiday.isOfficialVacation
                        ? `Official Vacation (${entry.holiday.category === 'national' ? resolvedCountry : 'Islamic'})`
                        : 'Islamic Observance'}
                    </span>
                  </td>
                  <td className="py-3.5 px-6 text-right whitespace-nowrap font-mono text-xs tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                    {entry.daysUntil === 0 ? 'Today' : `${entry.daysUntil}d`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
