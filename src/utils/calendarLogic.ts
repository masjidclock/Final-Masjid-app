import { computeHijriAndRamadan, getIstClockParts } from './prayerLogic';

export const CALENDAR_WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
export const CALENDAR_WEEKDAYS_FULL = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

export const CALENDAR_MONTHS_EN = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export const CALENDAR_MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export interface IslamicFestivalMarker {
  id: string;
  nameEn: string;
  nameHi: string;
}

/** Key Islamic festivals keyed by `${hijriMonth1Based}-${hijriDay}` */
export const ISLAMIC_FESTIVALS_BY_HIJRI_KEY: Record<string, IslamicFestivalMarker> = {
  '1-1': { id: 'islamic-new-year', nameEn: 'Islamic New Year', nameHi: 'इस्लामी नया साल' },
  '1-10': { id: 'ashura-muharram', nameEn: 'Youm-e-Ashura', nameHi: 'यौम-ए-आशूरा' },
  '3-12': { id: 'milad-un-nabi', nameEn: 'Eid Milad-un-Nabi', nameHi: 'ईद मिलाद-उन-नबी' },
  '7-27': { id: 'shab-e-meraj', nameEn: 'Shab-e-Meraj', nameHi: 'शब-ए-मेराज' },
  '8-15': { id: 'shab-e-barat', nameEn: 'Shab-e-Barat', nameHi: 'शब-ए-बरात' },
  '9-1': { id: 'ramadan-start', nameEn: '1st Ramadan', nameHi: '1 रमज़ान-उल-मुबारक' },
  '9-27': { id: 'laylatul-qadr', nameEn: 'Laylatul Qadr', nameHi: 'शब-ए-क़द्र' },
  '10-1': { id: 'eid-ul-fitr', nameEn: 'Eid-ul-Fitr', nameHi: 'ईद-उल-फ़ित्र' },
  '12-9': { id: 'youm-e-arafah', nameEn: 'Day of Arafah', nameHi: 'यौम-ए-अरफ़ा' },
  '12-10': { id: 'eid-ul-adha', nameEn: 'Eid-ul-Adha', nameHi: 'ईद-उल-अज़हा' },
};

export interface CalendarDayCell {
  isoDate: string;
  year: number;
  monthIndex0: number;
  day: number;
  weekdayIndex: number; // 0 = Sun .. 6 = Sat
  inCurrentMonth: boolean;
  isToday: boolean;
  isFriday: boolean;
  hijriDay: number;
  hijriMonthIndex: number; // 0..11
  hijriMonthName: string;
  hijriYear: number;
  hijriText: string;
  festival: IslamicFestivalMarker | null;
}

export interface MonthCalendarGrid {
  year: number;
  monthIndex0: number;
  monthName: string;
  monthTitle: string;
  hijriSpanLabel: string;
  cells: CalendarDayCell[];
}

/** Standard Gregorian leap year calculation (handles century & 400-year rules) */
export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/** Normalize any (year, monthIndex0) pair into a canonical year + 0..11 month index */
export function normalizeYearMonth(
  year: number,
  monthIndex0: number
): { year: number; monthIndex0: number } {
  const totalMonths = year * 12 + monthIndex0;
  const normYear = Math.floor(totalMonths / 12);
  const normMonth = ((totalMonths % 12) + 12) % 12;
  return { year: normYear, monthIndex0: normMonth };
}

/** Shift a (year, monthIndex0) by deltaMonths (positive or negative) without Date overflow bugs */
export function shiftCalendarMonth(
  year: number,
  monthIndex0: number,
  deltaMonths: number
): { year: number; monthIndex0: number } {
  return normalizeYearMonth(year, monthIndex0 + deltaMonths);
}

/** Exact number of days in any Gregorian month (monthIndex0 is 0=Jan .. 11=Dec) */
export function getDaysInMonth(year: number, monthIndex0: number): number {
  const norm = normalizeYearMonth(year, monthIndex0);
  switch (norm.monthIndex0) {
    case 1:
      return isLeapYear(norm.year) ? 29 : 28;
    case 3:
    case 5:
    case 8:
    case 10:
      return 30;
    default:
      return 31;
  }
}

/** Format Gregorian Y, M(0-based), D into YYYY-MM-DD */
export function formatIsoDate(year: number, monthIndex0: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${String(monthIndex0 + 1).padStart(2, '0')}-${String(
    day
  ).padStart(2, '0')}`;
}

/** Strictly parse & validate a YYYY-MM-DD date string (rejects invalid dates like 2026-02-29) */
export function parseIsoDate(
  isoDate: string
): { year: number; monthIndex0: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec((isoDate || '').trim());
  if (!match) return null;
  const year = parseInt(match[1], 10);
  const month1 = parseInt(match[2], 10);
  const day = parseInt(match[3], 10);
  if (month1 < 1 || month1 > 12) return null;
  const maxDays = getDaysInMonth(year, month1 - 1);
  if (day < 1 || day > maxDays) return null;
  return { year, monthIndex0: month1 - 1, day };
}

/** Pure UTC weekday index (0 = Sunday .. 6 = Saturday) immune to local timezone/DST shifts */
export function getWeekdayIndex(year: number, monthIndex0: number, day: number): number {
  return new Date(Date.UTC(year, monthIndex0, day)).getUTCDay();
}

/** Short weekday label ('Sun'..'Sat') for a YYYY-MM-DD string */
export function getWeekdayShortForIsoDate(isoDate: string): string {
  const parsed = parseIsoDate(isoDate);
  if (!parsed) return '';
  return CALENDAR_WEEKDAYS_SHORT[getWeekdayIndex(parsed.year, parsed.monthIndex0, parsed.day)];
}

/** Full weekday label ('Sunday'..'Saturday') for a YYYY-MM-DD string */
export function getWeekdayFullForIsoDate(isoDate: string): string {
  const parsed = parseIsoDate(isoDate);
  if (!parsed) return '';
  return CALENDAR_WEEKDAYS_FULL[getWeekdayIndex(parsed.year, parsed.monthIndex0, parsed.day)];
}

/** Readable Gregorian date label, e.g. "Friday, 4 Dec 2026" */
export function formatReadableGregorianDate(isoDate: string): string {
  const parsed = parseIsoDate(isoDate);
  if (!parsed) return isoDate;
  const wd = CALENDAR_WEEKDAYS_FULL[getWeekdayIndex(parsed.year, parsed.monthIndex0, parsed.day)];
  const mon = CALENDAR_MONTHS_SHORT[parsed.monthIndex0];
  return `${wd}, ${parsed.day} ${mon} ${parsed.year}`;
}

/** Short Gregorian date label, e.g. "4 Dec 2026" */
export function formatShortGregorianDate(isoDate: string): string {
  const parsed = parseIsoDate(isoDate);
  if (!parsed) return isoDate;
  return `${parsed.day} ${CALENDAR_MONTHS_SHORT[parsed.monthIndex0]} ${parsed.year}`;
}

/**
 * Construct a wall-clock noon Date matching the current IST (Asia/Kolkata) calendar date.
 * Passing this to `computeHijriAndRamadan` ensures the Hijri date never lags behind IST
 * when the browser or OS timezone is west of UTC+5:30.
 */
export function getIstWallClockNoonDate(date: Date = new Date()): Date {
  const ist = getIstClockParts(date);
  return new Date(ist.year, ist.month - 1, ist.day, 12, 0, 0);
}

/** Construct a calendar cell for an exact (year, monthIndex0, day) */
function buildCalendarDayCell(
  year: number,
  monthIndex0: number,
  day: number,
  inCurrentMonth: boolean,
  todayIso: string,
  hijriOffset: number
): CalendarDayCell {
  const isoDate = formatIsoDate(year, monthIndex0, day);
  const weekdayIndex = getWeekdayIndex(year, monthIndex0, day);
  const wallNoon = new Date(year, monthIndex0, day, 12, 0, 0);
  const hijri = computeHijriAndRamadan(wallNoon, hijriOffset);
  const festKey = `${hijri.monthIndex + 1}-${hijri.day}`;

  return {
    isoDate,
    year,
    monthIndex0,
    day,
    weekdayIndex,
    inCurrentMonth,
    isToday: isoDate === todayIso,
    isFriday: weekdayIndex === 5,
    hijriDay: hijri.day,
    hijriMonthIndex: hijri.monthIndex,
    hijriMonthName: hijri.monthName,
    hijriYear: hijri.year,
    hijriText: hijri.text,
    festival: ISLAMIC_FESTIVALS_BY_HIJRI_KEY[festKey] || null,
  };
}

/**
 * Build a complete Sunday–Saturday monthly Gregorian + Hijri calendar grid.
 * Uses pure UTC date arithmetic so DST transitions and non-IST device timezones
 * never cause duplicate, skipped, or shifted dates.
 */
export function buildMonthCalendarGrid(
  year: number,
  monthIndex0: number,
  todayIso: string,
  hijriOffset: number = 0
): MonthCalendarGrid {
  const norm = normalizeYearMonth(year, monthIndex0);
  const curYear = norm.year;
  const curMonth = norm.monthIndex0;

  const daysInCurrent = getDaysInMonth(curYear, curMonth);
  const firstWeekday = getWeekdayIndex(curYear, curMonth, 1); // 0=Sun..6=Sat

  const prevYM = shiftCalendarMonth(curYear, curMonth, -1);
  const daysInPrev = getDaysInMonth(prevYM.year, prevYM.monthIndex0);

  const nextYM = shiftCalendarMonth(curYear, curMonth, 1);

  const cells: CalendarDayCell[] = [];

  // Leading days from previous month to align Day 1 to its exact weekday column
  for (let i = firstWeekday - 1; i >= 0; i--) {
    const dayNum = daysInPrev - i;
    cells.push(
      buildCalendarDayCell(prevYM.year, prevYM.monthIndex0, dayNum, false, todayIso, hijriOffset)
    );
  }

  // All days in current month
  for (let d = 1; d <= daysInCurrent; d++) {
    cells.push(buildCalendarDayCell(curYear, curMonth, d, true, todayIso, hijriOffset));
  }

  // Trailing days from next month to finish the final Sun–Sat row cleanly
  const remainder = cells.length % 7;
  const trailingCount = remainder === 0 ? 0 : 7 - remainder;
  for (let d = 1; d <= trailingCount; d++) {
    cells.push(
      buildCalendarDayCell(nextYM.year, nextYM.monthIndex0, d, false, todayIso, hijriOffset)
    );
  }

  // Build Hijri span subtitle across the visible days of the current Gregorian month
  const firstOfMonthCell = cells[firstWeekday];
  const lastOfMonthCell = cells[firstWeekday + daysInCurrent - 1];
  let hijriSpanLabel = '';
  if (firstOfMonthCell && lastOfMonthCell) {
    if (firstOfMonthCell.hijriYear === lastOfMonthCell.hijriYear) {
      if (firstOfMonthCell.hijriMonthIndex === lastOfMonthCell.hijriMonthIndex) {
        hijriSpanLabel = `${firstOfMonthCell.hijriMonthName} ${firstOfMonthCell.hijriYear} AH`;
      } else {
        hijriSpanLabel = `${firstOfMonthCell.hijriMonthName} – ${lastOfMonthCell.hijriMonthName} ${firstOfMonthCell.hijriYear} AH`;
      }
    } else {
      hijriSpanLabel = `${firstOfMonthCell.hijriMonthName} ${firstOfMonthCell.hijriYear} – ${lastOfMonthCell.hijriMonthName} ${lastOfMonthCell.hijriYear} AH`;
    }
  }

  const monthName = CALENDAR_MONTHS_EN[curMonth];

  return {
    year: curYear,
    monthIndex0: curMonth,
    monthName,
    monthTitle: `${monthName} ${curYear}`,
    hijriSpanLabel,
    cells,
  };
}
