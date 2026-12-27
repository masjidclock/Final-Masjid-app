export const DEFAULT_SEHRI_DEDUCTION_MIN = 3;
export const MIN_SEHRI_IFTAR_ADJUSTMENT_MIN = -60;
export const MAX_SEHRI_IFTAR_ADJUSTMENT_MIN = 60;

export interface RamadanDayTimings {
  sehriEnd: string; // Strict 24h "HH:MM" or "" when not yet entered
  iftar: string;    // Strict 24h "HH:MM" or "" when not yet entered
}

export interface RamadanManualTimetable {
  enabled: boolean;
  hijriYear: number;
  startDate: string; // Gregorian "YYYY-MM-DD"
  totalDays: 29 | 30;
  entries: Record<string, RamadanDayTimings>; // Keyed by Gregorian "YYYY-MM-DD"
  updatedAt: number;
}

export interface GeneratedRamadanRow {
  day: number;
  date: string; // "YYYY-MM-DD"
  isLastDay: boolean;
  sehriEnd: string;
  iftar: string;
  missingSehri: boolean;
  missingIftar: boolean;
  invalidSehri: boolean;
  invalidIftar: boolean;
  isComplete: boolean;
}

export interface RamadanTimetableValidation {
  valid: boolean;
  totalDays: number;
  completedDays: number;
  missingDates: Array<{
    day: number;
    date: string;
    missingSehri: boolean;
    missingIftar: boolean;
  }>;
  invalidDates: Array<{
    day: number;
    date: string;
    field: 'sehriEnd' | 'iftar';
    value: string;
  }>;
  errors: string[];
}

export interface DailySehriIftarInfo {
  sehriEnd: string; // "HH:MM", or "" when manual mode has a missing entry for today
  iftar: string;    // "HH:MM", or "" when manual mode has a missing entry for today
  mode: 'automatic' | 'ramadan_manual';
  isRamadan: boolean;
  rozaDay: number | null;
  source: 'automatic' | 'ramadan_manual' | 'ramadan_manual_missing';
  missingManualEntry: boolean;
  missingFields: Array<'sehriEnd' | 'iftar'>;
  missingReason?: string;
  activeDateKey: string;
}

/** Validate strict 24-hour HH:MM time string (00:00 - 23:59). Rejects empty, malformed, or out-of-range values. */
export function isValidStrictHHMM(val: unknown): boolean {
  if (typeof val !== 'string') return false;
  const trimmed = val.trim();
  const match = /^(\d{1,2}):(\d{2})$/.exec(trimmed);
  if (!match) return false;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  return (
    Number.isInteger(hours) &&
    Number.isInteger(minutes) &&
    hours >= 0 &&
    hours <= 23 &&
    minutes >= 0 &&
    minutes <= 59
  );
}

/** Normalize a valid 24-hour time string to zero-padded "HH:MM". Returns "" if invalid. */
export function normalizeStrictHHMM(val: unknown): string {
  if (!isValidStrictHHMM(val)) return '';
  const [hStr, mStr] = String(val).trim().split(':');
  return `${String(Number(hStr)).padStart(2, '0')}:${String(Number(mStr)).padStart(2, '0')}`;
}

/** Convert "HH:MM" to minutes since 00:00 (0..1439). Returns null if invalid. */
export function strictHHMMToMinutes(val: unknown): number | null {
  const norm = normalizeStrictHHMM(val);
  if (!norm) return null;
  const [h, m] = norm.split(':').map(Number);
  return h * 60 + m;
}

/** Convert minutes to wrapped "HH:MM" across midnight (0..1439). */
export function minutesToWrappedHHMM(totalMinutes: number): string {
  const wrapped = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Shift a valid "HH:MM" by deltaMinutes, handling hour and midnight transitions cleanly. */
export function shiftHHMM(hhmm: string, deltaMinutes: number): string {
  const baseMin = strictHHMMToMinutes(hhmm);
  if (baseMin === null) return '';
  const delta = Number.isFinite(deltaMinutes) ? Math.round(deltaMinutes) : 0;
  return minutesToWrappedHHMM(baseMin + delta);
}

/** Clamp independent admin Sehri/Iftar adjustment to safe integer minute range [-60, +60]. */
export function clampAdjustmentMinutes(val: unknown): number {
  const n = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(n)) return 0;
  return Math.max(
    MIN_SEHRI_IFTAR_ADJUSTMENT_MIN,
    Math.min(MAX_SEHRI_IFTAR_ADJUSTMENT_MIN, Math.round(n))
  );
}

/**
 * Automatic Sehri End Calculation:
 * Final Sehri End = Fajr Adhan - 3 minutes + Sehri Adjustment
 * Handles hour and midnight wraparound cleanly using existing Fajr Adhan timetable.
 */
export function calculateAutoSehriEnd(
  fajrAdhan: string,
  sehriAdjustmentMin: number = 0
): string {
  const fajrMin = strictHHMMToMinutes(fajrAdhan);
  if (fajrMin === null) return '';
  const adj = clampAdjustmentMinutes(sehriAdjustmentMin);
  return minutesToWrappedHHMM(fajrMin - DEFAULT_SEHRI_DEDUCTION_MIN + adj);
}

/**
 * Automatic Iftar Calculation:
 * Final Iftar = Maghrib Adhan + Iftar Adjustment
 * Uses existing Maghrib Adhan time strictly (never Maghrib Jamaat).
 */
export function calculateAutoIftar(
  maghribAdhan: string,
  iftarAdjustmentMin: number = 0
): string {
  const maghribMin = strictHHMMToMinutes(maghribAdhan);
  if (maghribMin === null) return '';
  const adj = clampAdjustmentMinutes(iftarAdjustmentMin);
  return minutesToWrappedHHMM(maghribMin + adj);
}

/** Validate a strict Gregorian calendar ISO date "YYYY-MM-DD" (checks real month lengths and leap years). */
export function isValidIsoDate(dateStr: unknown): boolean {
  if (typeof dateStr !== 'string') return false;
  const trimmed = dateStr.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 2000 || year > 2150 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

/** Add an integer offset of days to a valid "YYYY-MM-DD" date using UTC calendar arithmetic (DST-safe). */
export function addDaysToIsoDate(dateStr: string, offsetDays: number): string {
  if (!isValidIsoDate(dateStr)) return '';
  const [y, m, d] = dateStr.trim().split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + Math.trunc(offsetDays)));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

/** Compute exact integer day difference (targetDate - startDate). Returns null if either date is invalid. */
export function diffIsoDatesInDays(startDate: string, targetDate: string): number | null {
  if (!isValidIsoDate(startDate) || !isValidIsoDate(targetDate)) return null;
  const [sy, sm, sd] = startDate.trim().split('-').map(Number);
  const [ty, tm, td] = targetDate.trim().split('-').map(Number);
  const startUtc = Date.UTC(sy, sm - 1, sd);
  const targetUtc = Date.UTC(ty, tm - 1, td);
  return Math.round((targetUtc - startUtc) / 86400000);
}

/** Default Ramadan Manual Timetable configuration (disabled by default until admin configures and enables it). */
export function createDefaultRamadanManualTimetable(
  hijriYear: number = 1448,
  startDate: string = '2027-02-08'
): RamadanManualTimetable {
  return {
    enabled: false,
    hijriYear: Number.isInteger(hijriYear) && hijriYear >= 1400 && hijriYear <= 1600 ? hijriYear : 1448,
    startDate: isValidIsoDate(startDate) ? startDate : '2027-02-08',
    totalDays: 30,
    entries: {},
    updatedAt: 0,
  };
}

/** Normalize raw persisted Ramadan manual timetable safely without dropping preserved historical date entries. */
export function normalizeRamadanManualTimetable(raw: any): RamadanManualTimetable {
  const base = createDefaultRamadanManualTimetable();
  if (!raw || typeof raw !== 'object') return base;

  const hijriYearNum = Number(raw.hijriYear ?? raw.year);
  const hijriYear =
    Number.isInteger(hijriYearNum) && hijriYearNum >= 1400 && hijriYearNum <= 1600
      ? hijriYearNum
      : base.hijriYear;

  const startDateRaw = typeof raw.startDate === 'string' ? raw.startDate.trim() : '';
  const startDate = isValidIsoDate(startDateRaw) ? startDateRaw : base.startDate;

  const totalDays: 29 | 30 = Number(raw.totalDays ?? raw.days) === 29 ? 29 : 30;
  const enabled = Boolean(raw.enabled);
  const updatedAt = typeof raw.updatedAt === 'number' && Number.isFinite(raw.updatedAt) ? raw.updatedAt : 0;

  const entries: Record<string, RamadanDayTimings> = {};
  if (raw.entries && typeof raw.entries === 'object' && !Array.isArray(raw.entries)) {
    for (const [dateKey, val] of Object.entries(raw.entries)) {
      if (!isValidIsoDate(dateKey) || !val || typeof val !== 'object') continue;
      const obj = val as Record<string, unknown>;
      const rawSehri = typeof obj.sehriEnd === 'string' ? obj.sehriEnd.trim() : typeof obj.s === 'string' ? obj.s.trim() : '';
      const rawIftar = typeof obj.iftar === 'string' ? obj.iftar.trim() : typeof obj.i === 'string' ? obj.i.trim() : '';
      // Preserve normalized valid HH:MM or "" (never silently coerce invalid time to a fake valid time)
      const sehriEnd = rawSehri === '' ? '' : normalizeStrictHHMM(rawSehri) || rawSehri;
      const iftar = rawIftar === '' ? '' : normalizeStrictHHMM(rawIftar) || rawIftar;
      if (sehriEnd !== '' || iftar !== '') {
        entries[dateKey] = { sehriEnd, iftar };
      }
    }
  }

  return {
    enabled,
    hijriYear,
    startDate,
    totalDays,
    entries,
    updatedAt,
  };
}

/** Generate all 29 or 30 rows for the configured Ramadan start date and duration. */
export function generateRamadanScheduleRows(
  timetable: RamadanManualTimetable
): GeneratedRamadanRow[] {
  if (!isValidIsoDate(timetable.startDate)) return [];
  const totalDays: 29 | 30 = timetable.totalDays === 29 ? 29 : 30;
  const rows: GeneratedRamadanRow[] = [];

  for (let i = 0; i < totalDays; i++) {
    const day = i + 1;
    const date = addDaysToIsoDate(timetable.startDate, i);
    const saved = timetable.entries?.[date];
    const rawSehri = typeof saved?.sehriEnd === 'string' ? saved.sehriEnd.trim() : '';
    const rawIftar = typeof saved?.iftar === 'string' ? saved.iftar.trim() : '';
    const missingSehri = rawSehri === '';
    const missingIftar = rawIftar === '';
    const invalidSehri = !missingSehri && !isValidStrictHHMM(rawSehri);
    const invalidIftar = !missingIftar && !isValidStrictHHMM(rawIftar);

    rows.push({
      day,
      date,
      isLastDay: day === totalDays,
      sehriEnd: rawSehri,
      iftar: rawIftar,
      missingSehri,
      missingIftar,
      invalidSehri,
      invalidIftar,
      isComplete: !missingSehri && !missingIftar && !invalidSehri && !invalidIftar,
    });
  }

  return rows;
}

/** Validate a single Ramadan day entry (rejects missing or malformed HH:MM values). */
export function validateRamadanDayEntry(
  entry: Partial<RamadanDayTimings> | null | undefined,
  dayLabel: string = 'Selected day'
): {
  valid: boolean;
  errors: string[];
  missingSehri: boolean;
  missingIftar: boolean;
  invalidSehri: boolean;
  invalidIftar: boolean;
} {
  const rawSehri = typeof entry?.sehriEnd === 'string' ? entry.sehriEnd.trim() : '';
  const rawIftar = typeof entry?.iftar === 'string' ? entry.iftar.trim() : '';
  const missingSehri = rawSehri === '';
  const missingIftar = rawIftar === '';
  const invalidSehri = !missingSehri && !isValidStrictHHMM(rawSehri);
  const invalidIftar = !missingIftar && !isValidStrictHHMM(rawIftar);
  const errors: string[] = [];

  if (missingSehri) {
    errors.push(`${dayLabel}: Sehri End time is missing.`);
  } else if (invalidSehri) {
    errors.push(`${dayLabel}: Sehri End "${rawSehri}" is invalid (expected HH:MM, 00:00–23:59).`);
  }
  if (missingIftar) {
    errors.push(`${dayLabel}: Iftar time is missing.`);
  } else if (invalidIftar) {
    errors.push(`${dayLabel}: Iftar "${rawIftar}" is invalid (expected HH:MM, 00:00–23:59).`);
  }

  return {
    valid: errors.length === 0,
    errors,
    missingSehri,
    missingIftar,
    invalidSehri,
    invalidIftar,
  };
}

/**
 * Validate the complete Ramadan Manual Timetable.
 * - Always rejects invalid startDate, invalid Hijri year, or invalid HH:MM formats.
 * - When `requireAllDaysComplete` is true (default when `timetable.enabled` is true),
 *   rejects saving if any day in the 29/30-day range is missing Sehri End or Iftar.
 */
export function validateRamadanTimetable(
  timetable: RamadanManualTimetable,
  options?: { requireAllDaysComplete?: boolean }
): RamadanTimetableValidation {
  const errors: string[] = [];
  const totalDays: 29 | 30 = timetable.totalDays === 29 ? 29 : 30;

  if (!Number.isInteger(timetable.hijriYear) || timetable.hijriYear < 1400 || timetable.hijriYear > 1600) {
    errors.push('Ramadan Hijri year must be a valid year between 1400 and 1600.');
  }
  if (!isValidIsoDate(timetable.startDate)) {
    errors.push('Ramadan start date must be a valid Gregorian date (YYYY-MM-DD).');
  }

  const rows = generateRamadanScheduleRows(timetable);
  const missingDates: RamadanTimetableValidation['missingDates'] = [];
  const invalidDates: RamadanTimetableValidation['invalidDates'] = [];
  let completedDays = 0;

  for (const row of rows) {
    if (row.isComplete) {
      completedDays += 1;
    }
    if (row.missingSehri || row.missingIftar) {
      missingDates.push({
        day: row.day,
        date: row.date,
        missingSehri: row.missingSehri,
        missingIftar: row.missingIftar,
      });
    }
    if (row.invalidSehri) {
      invalidDates.push({
        day: row.day,
        date: row.date,
        field: 'sehriEnd',
        value: row.sehriEnd,
      });
      errors.push(`Ramadan ${row.day} (${row.date}): Invalid Sehri End "${row.sehriEnd}".`);
    }
    if (row.invalidIftar) {
      invalidDates.push({
        day: row.day,
        date: row.date,
        field: 'iftar',
        value: row.iftar,
      });
      errors.push(`Ramadan ${row.day} (${row.date}): Invalid Iftar "${row.iftar}".`);
    }
  }

  const requireAll =
    options?.requireAllDaysComplete !== undefined
      ? options.requireAllDaysComplete
      : Boolean(timetable.enabled);

  if (requireAll && missingDates.length > 0) {
    const preview = missingDates
      .slice(0, 5)
      .map((m) => `Day ${m.day} (${m.date})`)
      .join(', ');
    const more = missingDates.length > 5 ? ` and ${missingDates.length - 5} more` : '';
    errors.push(
      `Missing Sehri/Iftar entries for ${missingDates.length} day(s): ${preview}${more}.`
    );
  }

  return {
    valid: errors.length === 0,
    totalDays,
    completedDays,
    missingDates,
    invalidDates,
    errors,
  };
}

/**
 * Update a single Ramadan day entry immutably without modifying or overwriting any other dates.
 * Rejects invalid or missing entries so bad data is never silently stored.
 */
export function updateSingleRamadanDayEntry(
  timetable: RamadanManualTimetable,
  dateKey: string,
  entry: RamadanDayTimings,
  nowMs: number = Date.now()
): { ok: boolean; timetable?: RamadanManualTimetable; errors: string[] } {
  if (!isValidIsoDate(dateKey)) {
    return { ok: false, errors: [`Invalid date key "${dateKey}". Expected YYYY-MM-DD.`] };
  }
  const check = validateRamadanDayEntry(entry, `Date ${dateKey}`);
  if (!check.valid) {
    return { ok: false, errors: check.errors };
  }

  return {
    ok: true,
    errors: [],
    timetable: {
      ...timetable,
      entries: {
        ...timetable.entries,
        [dateKey]: {
          sehriEnd: normalizeStrictHHMM(entry.sehriEnd),
          iftar: normalizeStrictHHMM(entry.iftar),
        },
      },
      updatedAt: nowMs,
    },
  };
}

/** Return the previous day's saved timings for convenient copying into the next row. */
export function copyPreviousRamadanDayEntry(
  timetable: RamadanManualTimetable,
  targetDateKey: string
): RamadanDayTimings | null {
  if (!isValidIsoDate(targetDateKey)) return null;
  const prevDateKey = addDaysToIsoDate(targetDateKey, -1);
  const prev = timetable.entries?.[prevDateKey];
  if (!prev) return null;
  const sehriEnd = normalizeStrictHHMM(prev.sehriEnd);
  const iftar = normalizeStrictHHMM(prev.iftar);
  if (!sehriEnd && !iftar) return null;
  return { sehriEnd, iftar };
}

/** Resolve whether a Gregorian dateKey falls inside the configured Ramadan manual date range (Day 1..29/30). */
export function resolveRamadanDayForDate(
  timetable: RamadanManualTimetable | null | undefined,
  dateKey: string
): {
  inRange: boolean;
  dayNumber: number | null;
  totalDays: 29 | 30;
  entry: RamadanDayTimings | null;
} {
  const totalDays: 29 | 30 = timetable?.totalDays === 29 ? 29 : 30;
  if (!timetable || !isValidIsoDate(timetable.startDate) || !isValidIsoDate(dateKey)) {
    return { inRange: false, dayNumber: null, totalDays, entry: null };
  }
  const diff = diffIsoDatesInDays(timetable.startDate, dateKey);
  if (diff === null || diff < 0 || diff >= totalDays) {
    return { inRange: false, dayNumber: null, totalDays, entry: null };
  }
  const dayNumber = diff + 1;
  const entry = timetable.entries?.[dateKey] ?? null;
  return { inRange: true, dayNumber, totalDays, entry };
}

/**
 * Resolve final TV Sehri End & Iftar timings for a specific date using strict Mode Priority:
 * - Mode 2 (Ramadan Manual Mode): When enabled AND currentDateKey is inside [startDate, startDate + totalDays - 1],
 *   uses manually entered timings as FINAL values (never applies automatic adjustments).
 *   If either Sehri End or Iftar is missing/invalid for that Ramadan date, flags `missingManualEntry: true`
 *   and does NOT silently substitute an incorrect automatic time.
 * - Mode 1 (Automatic Mode): Used whenever Ramadan Manual Mode is disabled or outside the Ramadan date range.
 *   Sehri End = Fajr Adhan - 3 minutes + sehriAdjustmentMin
 *   Iftar     = Maghrib Adhan + iftarAdjustmentMin
 */
export function resolveSehriIftarForDate(params: {
  fajrAdhan: string;
  maghribAdhan: string;
  sehriAdjustmentMin?: number;
  iftarAdjustmentMin?: number;
  manualTimetable?: RamadanManualTimetable | null;
  currentDateKey: string;
  hijriInfo: { isRamadan: boolean; autoRozaDay: number };
  rozaDayOverride?: number | null;
  autoCalcHijri?: boolean;
}): DailySehriIftarInfo {
  const {
    fajrAdhan,
    maghribAdhan,
    sehriAdjustmentMin = 0,
    iftarAdjustmentMin = 0,
    manualTimetable,
    currentDateKey,
    hijriInfo,
    rozaDayOverride,
    autoCalcHijri = true,
  } = params;

  // Mode 2 Priority: Ramadan Manual Timetable during configured Ramadan date range
  if (manualTimetable?.enabled) {
    const match = resolveRamadanDayForDate(manualTimetable, currentDateKey);
    if (match.inRange && match.dayNumber !== null) {
      const validSehri = normalizeStrictHHMM(match.entry?.sehriEnd);
      const validIftar = normalizeStrictHHMM(match.entry?.iftar);
      const missingFields: Array<'sehriEnd' | 'iftar'> = [];
      if (!validSehri) missingFields.push('sehriEnd');
      if (!validIftar) missingFields.push('iftar');

      if (missingFields.length > 0) {
        return {
          sehriEnd: validSehri,
          iftar: validIftar,
          mode: 'ramadan_manual',
          isRamadan: true,
          rozaDay: match.dayNumber,
          source: 'ramadan_manual_missing',
          missingManualEntry: true,
          missingFields,
          missingReason: `Manual ${missingFields
            .map((f) => (f === 'sehriEnd' ? 'Sehri End' : 'Iftar'))
            .join(' & ')} entry missing for Ramadan Day ${match.dayNumber} (${currentDateKey})`,
          activeDateKey: currentDateKey,
        };
      }

      // Final values directly from manual timetable — NEVER apply automatic adjustments!
      return {
        sehriEnd: validSehri,
        iftar: validIftar,
        mode: 'ramadan_manual',
        isRamadan: true,
        rozaDay: match.dayNumber,
        source: 'ramadan_manual',
        missingManualEntry: false,
        missingFields: [],
        activeDateKey: currentDateKey,
      };
    }
  }

  // Mode 1: Automatic Mode
  const autoSehri = calculateAutoSehriEnd(fajrAdhan, sehriAdjustmentMin);
  const autoIftar = calculateAutoIftar(maghribAdhan, iftarAdjustmentMin);
  const isRamadan = Boolean(hijriInfo.isRamadan);
  const rozaDay = isRamadan
    ? !autoCalcHijri && rozaDayOverride != null
      ? rozaDayOverride
      : hijriInfo.autoRozaDay
    : null;

  return {
    sehriEnd: autoSehri,
    iftar: autoIftar,
    mode: 'automatic',
    isRamadan,
    rozaDay,
    source: 'automatic',
    missingManualEntry: false,
    missingFields: [],
    activeDateKey: currentDateKey,
  };
}

// ============================================================================
// Ramadan Sehri, Iftar & Maghrib Adhan Overlap Countdown + Dedicated Page Logic
// ============================================================================

export type RamadanCountdownType = 'SEHRI' | 'IFTAR_MAGHRIB' | 'IFTAR';
export type RamadanActiveKind = 'SEHRI' | 'IFTAR';

export interface RamadanCountdownState {
  kind: RamadanCountdownType;
  targetHHMM: string;
  remainingSecs: number;
  spanSecs: number;
  overlapsMaghribAdhan: boolean;
  rozaDay: number | null;
  secondaryTimeHHMM?: string;
  secondaryKind?: 'FAJR_ADHAN' | 'MAGHRIB_JAMAAT';
}

export interface RamadanActivePageState {
  kind: RamadanActiveKind;
  eventHHMM: string;
  remainingSecs: number;
  durationSec: number;
  overlapsMaghribAdhan: boolean;
  rozaDay: number | null;
  nextEventKind: 'FAJR_ADHAN' | 'MAGHRIB_JAMAAT';
  nextEventHHMM: string;
  nextEventInSecs: number;
}

export interface RamadanScreenResolution {
  countdown: RamadanCountdownState | null;
  activePage: RamadanActivePageState | null;
  suppressPrayerAthanCountdown: boolean;
  suppressPrayerJamaatCountdown: boolean;
  iftarOverlapsMaghribAdhan: boolean;
}

function forwardGapSec(fromSec: number, toSec: number): number {
  return (((toSec - fromSec) % 86400) + 86400) % 86400;
}

function circularAbsDiffSec(aSec: number, bSec: number): number {
  const diff = Math.abs(aSec - bSec) % 86400;
  return Math.min(diff, 86400 - diff);
}

/**
 * Returns true when Iftar time and Maghrib Adhan occur at the same time
 * (exact match or within toleranceSec, default 60s).
 */
export function isIftarSameAsMaghribAdhan(
  iftarHHMM: string | null | undefined,
  maghribAdhanHHMM: string | null | undefined,
  toleranceSec: number = 60
): boolean {
  const validIftar = normalizeStrictHHMM(iftarHHMM);
  const validMaghrib = normalizeStrictHHMM(maghribAdhanHHMM);
  if (!validIftar || !validMaghrib) return false;
  const iftarMin = strictHHMMToMinutes(validIftar);
  const maghribMin = strictHHMMToMinutes(validMaghrib);
  if (iftarMin === null || maghribMin === null) return false;
  return circularAbsDiffSec(iftarMin * 60, maghribMin * 60) <= Math.max(0, toleranceSec);
}

/**
 * Returns true ONLY during the actual Ramadan month (Hijri month 9 = Ramadan,
 * or within an enabled 29/30-day Ramadan Manual Timetable date range).
 * During the rest of the year, Sehri/Iftar countdown clocks and bells stay completely silent.
 */
export function isRamadanMonthActive(
  dailyInfo: Pick<DailySehriIftarInfo, 'isRamadan'> | null | undefined
): boolean {
  return Boolean(dailyInfo?.isRamadan);
}

/**
 * Pure state machine resolving Ramadan Sehri End & Iftar countdowns and dedicated
 * full-screen Sehri/Iftar pages while seamlessly handling the Ramadan Iftar === Maghrib Adhan
 * overlap without duplicate timers, duplicate bells, or skipped Fajr Adhan / Maghrib Jama'at handoffs.
 */
export function resolveRamadanSpecialScreen(params: {
  isRamadanActive: boolean;
  sehriEndHHMM: string | null | undefined;
  iftarHHMM: string | null | undefined;
  fajrAdhanHHMM: string | null | undefined;
  maghribAdhanHHMM: string | null | undefined;
  maghribJamaatHHMM: string | null | undefined;
  nowSec: number;
  athanCountdownMin?: number;
  jamaatCountdownMin?: number;
  rozaDay?: number | null;
  isActiveNamaz?: boolean;
}): RamadanScreenResolution {
  const {
    isRamadanActive,
    sehriEndHHMM,
    iftarHHMM,
    fajrAdhanHHMM,
    maghribAdhanHHMM,
    maghribJamaatHHMM,
    nowSec: rawNowSec,
    athanCountdownMin = 3,
    jamaatCountdownMin = 3,
    rozaDay = null,
    isActiveNamaz = false,
  } = params;

  const validSehri = normalizeStrictHHMM(sehriEndHHMM);
  const validIftar = normalizeStrictHHMM(iftarHHMM);
  const validFajrAdhan = normalizeStrictHHMM(fajrAdhanHHMM);
  const validMaghribAdhan = normalizeStrictHHMM(maghribAdhanHHMM);
  const validMaghribJamaat = normalizeStrictHHMM(maghribJamaatHHMM);

  const iftarOverlapsMaghribAdhan = isIftarSameAsMaghribAdhan(validIftar, validMaghribAdhan);

  const emptyResult: RamadanScreenResolution = {
    countdown: null,
    activePage: null,
    suppressPrayerAthanCountdown: false,
    suppressPrayerJamaatCountdown: false,
    iftarOverlapsMaghribAdhan,
  };

  if (!isRamadanActive || isActiveNamaz) {
    return emptyResult;
  }

  const nowSec = ((Math.floor(rawNowSec) % 86400) + 86400) % 86400;
  const leadSec = Math.max(60, Math.round((athanCountdownMin || 3) * 60));
  const jamaatLeadSec = Math.max(60, Math.round((jamaatCountdownMin || 3) * 60));

  // --------------------------------------------------------------------------
  // 1. EVENING TIMELINE: Iftar & Maghrib Adhan (Unified when same time)
  // --------------------------------------------------------------------------
  const iftarMin = validIftar ? strictHHMMToMinutes(validIftar) : null;
  if (validIftar && iftarMin !== null) {
    const iftarSec = iftarMin * 60;
    const maghribJamaatMin = validMaghribJamaat ? strictHHMMToMinutes(validMaghribJamaat) : null;
    const maghribJamaatSec = maghribJamaatMin !== null ? maghribJamaatMin * 60 : null;
    const untilIftar = forwardGapSec(nowSec, iftarSec);
    const elapsedSinceIftar = forwardGapSec(iftarSec, nowSec);

    // 1a. Iftar / Unified Iftar & Maghrib Adhan Countdown (with 2s 00:00 chime hold at elapsed = 0, 1)
    const inIftarCountdown =
      (untilIftar > 0 && untilIftar <= leadSec) ||
      elapsedSinceIftar === 0 ||
      elapsedSinceIftar === 1;

    if (inIftarCountdown) {
      // If Iftar differs from Maghrib Adhan, never override the final 60s of Maghrib Jama'at countdown
      const untilMaghribJamaat =
        maghribJamaatSec !== null ? forwardGapSec(nowSec, maghribJamaatSec) : 86400;
      const shouldYieldToJamaat =
        !iftarOverlapsMaghribAdhan && untilMaghribJamaat > 0 && untilMaghribJamaat <= 60;

      if (!shouldYieldToJamaat) {
        return {
          countdown: {
            kind: iftarOverlapsMaghribAdhan ? 'IFTAR_MAGHRIB' : 'IFTAR',
            targetHHMM: validIftar,
            remainingSecs: elapsedSinceIftar <= 1 ? 0 : untilIftar,
            spanSecs: leadSec,
            overlapsMaghribAdhan: iftarOverlapsMaghribAdhan,
            rozaDay,
            secondaryTimeHHMM: validMaghribJamaat || undefined,
            secondaryKind: validMaghribJamaat ? 'MAGHRIB_JAMAAT' : undefined,
          },
          activePage: null,
          suppressPrayerAthanCountdown: true,
          suppressPrayerJamaatCountdown: false,
          iftarOverlapsMaghribAdhan,
        };
      }
    }

    // 1b. Dedicated Iftar Active Page (immediately after 2s 00:00 hold, with smart Maghrib Jama'at handoff)
    const gapToMaghribJamaat =
      maghribJamaatSec !== null ? forwardGapSec(iftarSec, maghribJamaatSec) : 3600;
    let iftarActiveDurationSec = 180;
    if (gapToMaghribJamaat > 0 && gapToMaghribJamaat <= 7200) {
      let reservedForJamaatCd: number;
      if (gapToMaghribJamaat >= jamaatLeadSec + 122) {
        reservedForJamaatCd = jamaatLeadSec;
      } else if (gapToMaghribJamaat >= 120) {
        reservedForJamaatCd = Math.min(
          jamaatLeadSec,
          Math.max(60, Math.floor(gapToMaghribJamaat * 0.5))
        );
      } else {
        reservedForJamaatCd = Math.min(30, Math.floor(gapToMaghribJamaat * 0.5));
      }
      const maxAllowed = Math.max(0, gapToMaghribJamaat - reservedForJamaatCd - 2);
      iftarActiveDurationSec = Math.min(180, maxAllowed);
    }

    const elapsedActive = elapsedSinceIftar - 2;
    if (iftarActiveDurationSec >= 15 && elapsedActive >= 0 && elapsedActive < iftarActiveDurationSec) {
      const nextEventInSecs =
        maghribJamaatSec !== null ? forwardGapSec(nowSec, maghribJamaatSec) : 0;
      return {
        countdown: null,
        activePage: {
          kind: 'IFTAR',
          eventHHMM: validIftar,
          remainingSecs: iftarActiveDurationSec - elapsedActive,
          durationSec: iftarActiveDurationSec,
          overlapsMaghribAdhan: iftarOverlapsMaghribAdhan,
          rozaDay,
          nextEventKind: 'MAGHRIB_JAMAAT',
          nextEventHHMM: validMaghribJamaat || validMaghribAdhan || validIftar,
          nextEventInSecs,
        },
        suppressPrayerAthanCountdown: true,
        suppressPrayerJamaatCountdown: true,
        iftarOverlapsMaghribAdhan,
      };
    }
  }

  // --------------------------------------------------------------------------
  // 2. MORNING TIMELINE: Sehri End Countdown -> Dedicated Sehri Ended Page -> Fajr Adhan
  // --------------------------------------------------------------------------
  const sehriMin = validSehri ? strictHHMMToMinutes(validSehri) : null;
  if (validSehri && sehriMin !== null) {
    const sehriSec = sehriMin * 60;
    const fajrAdhanMin = validFajrAdhan ? strictHHMMToMinutes(validFajrAdhan) : null;
    const fajrAdhanSec = fajrAdhanMin !== null ? fajrAdhanMin * 60 : null;
    const untilSehri = forwardGapSec(nowSec, sehriSec);
    const elapsedSinceSehri = forwardGapSec(sehriSec, nowSec);

    // 2a. Sehri End Countdown (with 2s 00:00 hold at elapsed = 0, 1)
    if (
      (untilSehri > 0 && untilSehri <= leadSec) ||
      elapsedSinceSehri === 0 ||
      elapsedSinceSehri === 1
    ) {
      return {
        countdown: {
          kind: 'SEHRI',
          targetHHMM: validSehri,
          remainingSecs: elapsedSinceSehri <= 1 ? 0 : untilSehri,
          spanSecs: leadSec,
          overlapsMaghribAdhan: false,
          rozaDay,
          secondaryTimeHHMM: validFajrAdhan || undefined,
          secondaryKind: validFajrAdhan ? 'FAJR_ADHAN' : undefined,
        },
        activePage: null,
        suppressPrayerAthanCountdown: true,
        suppressPrayerJamaatCountdown: false,
        iftarOverlapsMaghribAdhan,
      };
    }

    // 2b. Dedicated Sehri Ended Page (with smart Fajr Adhan Countdown handoff)
    const gapToFajrAdhan =
      fajrAdhanSec !== null ? forwardGapSec(sehriSec, fajrAdhanSec) : 3600;
    let sehriActiveDurationSec = 120;
    if (gapToFajrAdhan === 0) {
      sehriActiveDurationSec = 60;
    } else if (gapToFajrAdhan > 0 && gapToFajrAdhan <= 7200) {
      if (gapToFajrAdhan >= 300) {
        sehriActiveDurationSec = 120;
      } else if (gapToFajrAdhan >= 120) {
        sehriActiveDurationSec = 60;
      } else {
        const reservedForFajr = Math.min(30, Math.floor(gapToFajrAdhan * 0.5));
        sehriActiveDurationSec = Math.max(15, gapToFajrAdhan - reservedForFajr - 2);
      }
    }

    const elapsedActive = elapsedSinceSehri - 2;
    if (sehriActiveDurationSec >= 15 && elapsedActive >= 0 && elapsedActive < sehriActiveDurationSec) {
      const nextEventInSecs =
        fajrAdhanSec !== null ? forwardGapSec(nowSec, fajrAdhanSec) : 0;
      return {
        countdown: null,
        activePage: {
          kind: 'SEHRI',
          eventHHMM: validSehri,
          remainingSecs: sehriActiveDurationSec - elapsedActive,
          durationSec: sehriActiveDurationSec,
          overlapsMaghribAdhan: false,
          rozaDay,
          nextEventKind: 'FAJR_ADHAN',
          nextEventHHMM: validFajrAdhan || validSehri,
          nextEventInSecs,
        },
        suppressPrayerAthanCountdown: true,
        suppressPrayerJamaatCountdown: false,
        iftarOverlapsMaghribAdhan,
      };
    }
  }

  return emptyResult;
}

// ============================================================================
// Mobile Main Screen: Dual Sehri & Iftar Live Countdown + Separate Alerts
// ============================================================================

export type MobileSehriIftarPhase = 'BEFORE_SEHRI' | 'FASTING_TO_IFTAR' | 'AFTER_IFTAR';

export interface SehriIftarNotificationPrefs {
  sehriEnabled: boolean;
  sehriAdvanceMin: number; // 0 = no advance alert (only exact if enabled), 1..120 = minutes before Sehri ends
  sehriAtEndTime: boolean; // exact 0m alert when Sehri ends
  iftarEnabled: boolean;
  iftarAdvanceMin: number; // 0 = no advance alert (only exact if enabled), 1..120 = minutes before Iftar begins
  iftarAtStartTime: boolean; // exact 0m alert when Iftar begins
}

export const DEFAULT_SEHRI_IFTAR_NOTIFICATION_PREFS: SehriIftarNotificationPrefs = {
  sehriEnabled: true,
  sehriAdvanceMin: 15,
  sehriAtEndTime: true,
  iftarEnabled: true,
  iftarAdvanceMin: 10,
  iftarAtStartTime: true,
};

export const SEHRI_IFTAR_ADVANCE_PRESETS = [0, 5, 10, 15, 30, 45, 60] as const;

export function clampAlertAdvanceMinutes(val: unknown, fallback: number): number {
  const n = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(120, Math.round(n)));
}

export function normalizeSehriIftarNotificationPrefs(
  raw: Partial<SehriIftarNotificationPrefs> | Record<string, unknown> | null | undefined
): SehriIftarNotificationPrefs {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_SEHRI_IFTAR_NOTIFICATION_PREFS };
  }
  const r = raw as Record<string, unknown>;
  return {
    sehriEnabled: r.sehriEnabled !== false,
    sehriAdvanceMin: clampAlertAdvanceMinutes(
      r.sehriAdvanceMin,
      DEFAULT_SEHRI_IFTAR_NOTIFICATION_PREFS.sehriAdvanceMin
    ),
    sehriAtEndTime: r.sehriAtEndTime !== false,
    iftarEnabled: r.iftarEnabled !== false,
    iftarAdvanceMin: clampAlertAdvanceMinutes(
      r.iftarAdvanceMin,
      DEFAULT_SEHRI_IFTAR_NOTIFICATION_PREFS.iftarAdvanceMin
    ),
    iftarAtStartTime: r.iftarAtStartTime !== false,
  };
}

export interface MobileCountdownCardData {
  kind: 'SEHRI' | 'IFTAR';
  targetHHMM: string; // HH:MM of the active countdown target (today or tomorrow)
  todayHHMM: string; // Today's HH:MM for reference
  remainingSecs: number; // 0..86400+ live countdown seconds
  isHighlighted: boolean; // True for the next upcoming event
  isCompletedToday: boolean; // True once today's event has passed
  isNextDayTarget: boolean; // True when countdown targets tomorrow's date
  targetDateKey: string; // "YYYY-MM-DD" of the target event
  progressRatio: number; // 0..1 visual progress fill
  statusEn: string;
  statusHi: string;
}

export interface MobileSehriIftarState {
  phase: MobileSehriIftarPhase;
  activeEvent: 'SEHRI' | 'IFTAR';
  isRamadan: boolean;
  rozaDay: number | null;
  todayDateKey: string;
  tomorrowDateKey: string;
  sehri: MobileCountdownCardData;
  iftar: MobileCountdownCardData;
}

export function formatCountdownHMS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/**
 * Pure state machine computing both Sehri and Iftar live countdown cards for the Mobile Home Screen:
 * - Before Sehri: Highlights Sehri (today), shows Iftar (today) alongside.
 * - After Sehri & Before Iftar: Marks Sehri as ended and targets Tomorrow's Sehri; highlights Iftar (today) with fasting progress.
 * - After Iftar: Marks Iftar as begun and targets Tomorrow's Iftar; highlights Tomorrow's Sehri with automatic date rollover.
 */
export function computeMobileSehriIftarState(params: {
  todayInfo: DailySehriIftarInfo;
  tomorrowInfo: DailySehriIftarInfo;
  fallbackSehriHHMM: string;
  fallbackIftarHHMM: string;
  nowSec: number; // 0..86399 IST seconds since midnight
}): MobileSehriIftarState {
  const {
    todayInfo,
    tomorrowInfo,
    fallbackSehriHHMM,
    fallbackIftarHHMM,
    nowSec: rawNowSec,
  } = params;

  const nowSec = ((Math.floor(rawNowSec) % 86400) + 86400) % 86400;
  const todayDateKey = todayInfo.activeDateKey;
  const tomorrowDateKey = tomorrowInfo.activeDateKey || addDaysToIsoDate(todayDateKey, 1);

  const todaySehriHHMM =
    normalizeStrictHHMM(todayInfo.sehriEnd) || normalizeStrictHHMM(fallbackSehriHHMM) || '05:00';
  const todayIftarHHMM =
    normalizeStrictHHMM(todayInfo.iftar) || normalizeStrictHHMM(fallbackIftarHHMM) || '18:00';

  const tomorrowSehriHHMM =
    normalizeStrictHHMM(tomorrowInfo.sehriEnd) || todaySehriHHMM;
  const tomorrowIftarHHMM =
    normalizeStrictHHMM(tomorrowInfo.iftar) || todayIftarHHMM;

  const todaySehriSec = (strictHHMMToMinutes(todaySehriHHMM) ?? 300) * 60;
  const todayIftarSec = (strictHHMMToMinutes(todayIftarHHMM) ?? 1080) * 60;
  const tomorrowSehriSec = (strictHHMMToMinutes(tomorrowSehriHHMM) ?? 300) * 60;
  const tomorrowIftarSec = (strictHHMMToMinutes(tomorrowIftarHHMM) ?? 1080) * 60;

  let phase: MobileSehriIftarPhase;
  if (nowSec < todaySehriSec) {
    phase = 'BEFORE_SEHRI';
  } else if (nowSec < todayIftarSec) {
    phase = 'FASTING_TO_IFTAR';
  } else {
    phase = 'AFTER_IFTAR';
  }

  const clamp01 = (v: number) => Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0));

  if (phase === 'BEFORE_SEHRI') {
    const sehriRemaining = todaySehriSec - nowSec;
    const iftarRemaining = todayIftarSec - nowSec;
    // Night window from yesterday's Iftar to today's Sehri
    const nightSpan = Math.max(1, 86400 - todayIftarSec + todaySehriSec);
    const sehriProgress = clamp01(1 - sehriRemaining / nightSpan);
    const daySpan = Math.max(1, todayIftarSec - todaySehriSec);
    const iftarProgress = clamp01(1 - iftarRemaining / (daySpan + nightSpan));

    return {
      phase,
      activeEvent: 'SEHRI',
      isRamadan: Boolean(todayInfo.isRamadan),
      rozaDay: todayInfo.rozaDay,
      todayDateKey,
      tomorrowDateKey,
      sehri: {
        kind: 'SEHRI',
        targetHHMM: todaySehriHHMM,
        todayHHMM: todaySehriHHMM,
        remainingSecs: sehriRemaining,
        isHighlighted: true,
        isCompletedToday: false,
        isNextDayTarget: false,
        targetDateKey: todayDateKey,
        progressRatio: sehriProgress,
        statusEn: 'Ends at Fajr',
        statusHi: 'सेहरी जारी',
      },
      iftar: {
        kind: 'IFTAR',
        targetHHMM: todayIftarHHMM,
        todayHHMM: todayIftarHHMM,
        remainingSecs: iftarRemaining,
        isHighlighted: false,
        isCompletedToday: false,
        isNextDayTarget: false,
        targetDateKey: todayDateKey,
        progressRatio: iftarProgress,
        statusEn: 'Today at Maghrib',
        statusHi: 'आज का इफ़्तार',
      },
    };
  }

  if (phase === 'FASTING_TO_IFTAR') {
    const iftarRemaining = todayIftarSec - nowSec;
    const nextSehriRemaining = 86400 - nowSec + tomorrowSehriSec;
    const fastingSpan = Math.max(1, todayIftarSec - todaySehriSec);
    const iftarProgress = clamp01((nowSec - todaySehriSec) / fastingSpan);
    const fullCycle = Math.max(1, 86400 - todaySehriSec + tomorrowSehriSec);
    const sehriProgress = clamp01(1 - nextSehriRemaining / fullCycle);

    return {
      phase,
      activeEvent: 'IFTAR',
      isRamadan: Boolean(todayInfo.isRamadan),
      rozaDay: todayInfo.rozaDay,
      todayDateKey,
      tomorrowDateKey,
      sehri: {
        kind: 'SEHRI',
        targetHHMM: tomorrowSehriHHMM,
        todayHHMM: todaySehriHHMM,
        remainingSecs: nextSehriRemaining,
        isHighlighted: false,
        isCompletedToday: true,
        isNextDayTarget: true,
        targetDateKey: tomorrowDateKey,
        progressRatio: sehriProgress,
        statusEn: 'Ended · Next Tomorrow',
        statusHi: 'सेहरी समाप्त · कल',
      },
      iftar: {
        kind: 'IFTAR',
        targetHHMM: todayIftarHHMM,
        todayHHMM: todayIftarHHMM,
        remainingSecs: iftarRemaining,
        isHighlighted: true,
        isCompletedToday: false,
        isNextDayTarget: false,
        targetDateKey: todayDateKey,
        progressRatio: iftarProgress,
        statusEn: 'Begins at Maghrib',
        statusHi: 'रोज़ा जारी · अगला',
      },
    };
  }

  // phase === 'AFTER_IFTAR' -> auto-focus Tomorrow's Sehri
  const nextSehriRemaining = 86400 - nowSec + tomorrowSehriSec;
  const nextIftarRemaining = 86400 - nowSec + tomorrowIftarSec;
  const nightSpan = Math.max(1, 86400 - todayIftarSec + tomorrowSehriSec);
  const sehriProgress = clamp01((nowSec - todayIftarSec) / nightSpan);
  const iftarCycle = Math.max(1, 86400 - todayIftarSec + tomorrowIftarSec);
  const iftarProgress = clamp01((nowSec - todayIftarSec) / iftarCycle);

  return {
    phase,
    activeEvent: 'SEHRI',
    isRamadan: Boolean(todayInfo.isRamadan || tomorrowInfo.isRamadan),
    rozaDay: tomorrowInfo.rozaDay ?? todayInfo.rozaDay,
    todayDateKey,
    tomorrowDateKey,
    sehri: {
      kind: 'SEHRI',
      targetHHMM: tomorrowSehriHHMM,
      todayHHMM: todaySehriHHMM,
      remainingSecs: nextSehriRemaining,
      isHighlighted: true,
      isCompletedToday: true,
      isNextDayTarget: true,
      targetDateKey: tomorrowDateKey,
      progressRatio: sehriProgress,
      statusEn: 'Tomorrow · Ends at Fajr',
      statusHi: 'कल की सेहरी · अगला',
    },
    iftar: {
      kind: 'IFTAR',
      targetHHMM: tomorrowIftarHHMM,
      todayHHMM: todayIftarHHMM,
      remainingSecs: nextIftarRemaining,
      isHighlighted: false,
      isCompletedToday: true,
      isNextDayTarget: true,
      targetDateKey: tomorrowDateKey,
      progressRatio: iftarProgress,
      statusEn: 'Iftar Begun · Next Tomorrow',
      statusHi: 'इफ़्तार मुबारक · कल',
    },
  };
}

export interface DueSehriIftarAlert {
  key: string;
  eventKind: 'SEHRI' | 'IFTAR';
  leadMin: number;
  targetHHMM: string;
  targetTime12: string;
  title: string;
  body: string;
}

function formatHHMMTo12h(hhmm: string): string {
  const m = strictHHMMToMinutes(hhmm);
  if (m === null) return hhmm;
  const h24 = Math.floor(m / 60);
  const mm = m % 60;
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, '0')}:${String(mm).padStart(2, '0')} ${h24 >= 12 ? 'PM' : 'AM'}`;
}

/**
 * Pure foreground/background due checker for customizable Sehri & Iftar notifications.
 * Respects independent Sehri and Iftar toggles, custom advance minutes (0..120), and exact time alerts.
 */
export function checkDueSehriIftarAlerts(params: {
  sehriEndHHMM: string;
  iftarHHMM: string;
  alertsMasterEnabled: boolean;
  prefs: SehriIftarNotificationPrefs;
  nowSec: number;
  dateKey: string;
  alreadyFiredKeys?: Set<string>;
  lang?: 'hi' | 'en';
}): DueSehriIftarAlert[] {
  const {
    sehriEndHHMM,
    iftarHHMM,
    alertsMasterEnabled,
    prefs,
    nowSec: rawNowSec,
    dateKey,
    alreadyFiredKeys,
    lang = 'hi',
  } = params;

  if (!alertsMasterEnabled) return [];
  const normPrefs = normalizeSehriIftarNotificationPrefs(prefs);
  const nowSec = ((Math.floor(rawNowSec) % 86400) + 86400) % 86400;
  const isEn = lang === 'en';
  const due: DueSehriIftarAlert[] = [];

  const evalAlert = (
    eventKind: 'SEHRI' | 'IFTAR',
    targetHHMM: string,
    leadMin: number
  ) => {
    const targetMin = strictHHMMToMinutes(targetHHMM);
    if (targetMin === null) return;
    const triggerMin = (targetMin - leadMin + 1440) % 1440;
    const triggerSec = triggerMin * 60;
    const elapsed = (nowSec - triggerSec + 86400) % 86400;
    const maxWindowSec = leadMin > 0 ? Math.min(900, Math.max(180, leadMin * 60)) : 900;
    if (elapsed < 0 || elapsed >= maxWindowSec) return;

    const tagSuffix = leadMin > 0 ? `ADV-${leadMin}` : 'EXACT-0';
    const key = `${dateKey}-${eventKind}-${tagSuffix}`;
    if (alreadyFiredKeys && alreadyFiredKeys.has(key)) return;

    const targetTime12 = formatHHMMTo12h(targetHHMM);
    let title: string;
    let body: string;

    if (eventKind === 'SEHRI') {
      if (leadMin > 0) {
        title = isEn
          ? `🌙 Sehri Ending in ${leadMin} min`
          : `🌙 सेहरी ख़त्म होने में ${leadMin} मिनट बाक़ी`;
        body = isEn
          ? `Sehri ends at ${targetTime12} (Fajr). Finish eating and make intention for fasting.`
          : `सेहरी का आख़िरी वक़्त ${targetTime12} (फ़ज्र) है — ${leadMin} मिनट बाक़ी हैं।`;
      } else {
        title = isEn
          ? `🌙 Sehri Time Ended • ${targetTime12}`
          : `🌙 सेहरी का वक़्त समाप्त • ${targetTime12}`;
        body = isEn
          ? `Sehri has ended (${targetTime12}). May Allah accept your fast.`
          : `सेहरी का वक़्त पूरा हो गया है (${targetTime12})। अल्लाह आपका रोज़ा क़बूल फ़रमाए।`;
      }
    } else {
      if (leadMin > 0) {
        title = isEn
          ? `🌅 Iftar in ${leadMin} min`
          : `🌅 इफ़्तार में ${leadMin} मिनट बाक़ी`;
        body = isEn
          ? `Iftar begins at ${targetTime12} (Maghrib). Prepare dates, water, and dua.`
          : `इफ़्तार का वक़्त ${targetTime12} (मग़रिब) है — ${leadMin} मिनट बाक़ी हैं।`;
      } else {
        title = isEn
          ? `🌅 Iftar Mubarak • ${targetTime12}`
          : `🌅 इफ़्तार मुबारक • ${targetTime12}`;
        body = isEn
          ? `It is time for Iftar (${targetTime12}, Maghrib). Break your fast and make dua.`
          : `इफ़्तार का वक़्त हो गया है (${targetTime12}, मग़रिब)। खजूर व पानी से इफ़्तार करें।`;
      }
    }

    due.push({
      key,
      eventKind,
      leadMin,
      targetHHMM: normalizeStrictHHMM(targetHHMM),
      targetTime12,
      title,
      body,
    });
  };

  if (normPrefs.sehriEnabled) {
    if (normPrefs.sehriAdvanceMin > 0) {
      evalAlert('SEHRI', sehriEndHHMM, normPrefs.sehriAdvanceMin);
    }
    if (normPrefs.sehriAtEndTime) {
      evalAlert('SEHRI', sehriEndHHMM, 0);
    }
  }

  if (normPrefs.iftarEnabled) {
    if (normPrefs.iftarAdvanceMin > 0) {
      evalAlert('IFTAR', iftarHHMM, normPrefs.iftarAdvanceMin);
    }
    if (normPrefs.iftarAtStartTime) {
      evalAlert('IFTAR', iftarHHMM, 0);
    }
  }

  return due;
}

/**
 * Builds native Android 7-day weekly IST minute triggers (0..10079) for Sehri & Iftar alerts,
 * ready to merge into MasjidTVPrefs so Android AlarmManager.setAlarmClock() fires them reliably
 * even when the app is closed or screen is off.
 */
export function buildSehriIftarWeeklyNativeTriggers(params: {
  dayTimings: Array<{ dayIndex: number; sehriEnd: string; iftar: string }>; // dayIndex 0=Thu..6=Wed
  prefs: SehriIftarNotificationPrefs;
  lang?: 'hi' | 'en';
}): Array<{ weekMin: number; msg: string; catchUpMin: number }> {
  const { dayTimings, prefs, lang = 'hi' } = params;
  const norm = normalizeSehriIftarNotificationPrefs(prefs);
  const isEn = lang === 'en';
  const out: Array<{ weekMin: number; msg: string; catchUpMin: number }> = [];

  for (const day of dayTimings) {
    const dayBase = (((Math.trunc(day.dayIndex) % 7) + 7) % 7) * 1440;
    const sehriMin = strictHHMMToMinutes(day.sehriEnd);
    const iftarMin = strictHHMMToMinutes(day.iftar);

    if (norm.sehriEnabled && sehriMin !== null) {
      const s12 = formatHHMMTo12h(day.sehriEnd);
      if (norm.sehriAdvanceMin > 0) {
        const advWeekMin = (dayBase + sehriMin - norm.sehriAdvanceMin + 10080) % 10080;
        out.push({
          weekMin: advWeekMin,
          msg: isEn
            ? `🌙 Sehri ends in ${norm.sehriAdvanceMin} min (${s12})`
            : `🌙 सेहरी ख़त्म होने में ${norm.sehriAdvanceMin} मिनट बाक़ी हैं (${s12})`,
          catchUpMin: Math.min(9, Math.max(1, norm.sehriAdvanceMin - 1)),
        });
      }
      if (norm.sehriAtEndTime) {
        out.push({
          weekMin: (dayBase + sehriMin) % 10080,
          msg: isEn
            ? `🌙 Sehri time ended (${s12})`
            : `🌙 सेहरी का वक़्त समाप्त हो गया है (${s12})`,
          catchUpMin: 10,
        });
      }
    }

    if (norm.iftarEnabled && iftarMin !== null) {
      const i12 = formatHHMMTo12h(day.iftar);
      if (norm.iftarAdvanceMin > 0) {
        const advWeekMin = (dayBase + iftarMin - norm.iftarAdvanceMin + 10080) % 10080;
        out.push({
          weekMin: advWeekMin,
          msg: isEn
            ? `🌅 Iftar in ${norm.iftarAdvanceMin} min (${i12})`
            : `🌅 इफ़्तार में ${norm.iftarAdvanceMin} मिनट बाक़ी हैं (${i12})`,
          catchUpMin: Math.min(9, Math.max(1, norm.iftarAdvanceMin - 1)),
        });
      }
      if (norm.iftarAtStartTime) {
        out.push({
          weekMin: (dayBase + iftarMin) % 10080,
          msg: isEn
            ? `🌅 Iftar Mubarak! Time to break fast (${i12})`
            : `🌅 इफ़्तार मुबारक! इफ़्तार का वक़्त हो गया है (${i12})`,
          catchUpMin: 12,
        });
      }
    }
  }

  return out;
}


