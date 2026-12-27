import {
  generateRamadanScheduleRows,
  isValidStrictHHMM,
  normalizeStrictHHMM,
  toMin,
  type RamadanManualTimetable,
} from './prayerLogic';
import { formatIsoDate, parseIsoDate } from './calendarLogic';

export const RAMADAN_CSV_TEMPLATE_HEADERS = [
  'Date',
  'Sehri End Time',
  'Iftar Time',
] as const;

export const MAX_RAMADAN_CSV_BYTES = 256 * 1024; // 256 KB cap for lightweight mobile/desktop uploads

export interface ParsedRawCsv {
  headers: string[];
  rows: string[][];
  delimiter: ',' | ';';
}

export interface CsvColumnMapping {
  dateCol: number;
  sehriCol: number;
  iftarCol: number;
}

export type CsvRowIssueCode =
  | 'invalid_date'
  | 'invalid_sehri'
  | 'invalid_iftar'
  | 'invalid_order'
  | 'duplicate_date';

export interface CsvPreviewRow {
  rowId: string;
  sourceRowNumber: number;
  rawDate: string;
  rawSehri: string;
  rawIftar: string;
  normalizedDate: string | null; // YYYY-MM-DD
  normalizedSehri: string | null; // HH:MM
  normalizedIftar: string | null; // HH:MM
  issues: CsvRowIssueCode[];
  issueMessages: string[];
}

export interface RamadanCsvImportAnalysis {
  rows: CsvPreviewRow[];
  validCount: number;
  errorRowCount: number;
  duplicateDates: string[];
  missingDates: string[];
  expectedDates: string[];
  effectiveStartDate: string;
  effectiveTotalDays: 29 | 30;
  canConfirmImport: boolean;
}

const MONTH_NAME_MAP: Record<string, number> = {
  jan: 0, january: 0,
  feb: 1, february: 1,
  mar: 2, march: 2,
  apr: 3, april: 3,
  may: 4,
  jun: 5, june: 5,
  jul: 6, july: 6,
  aug: 7, august: 7,
  sep: 8, sept: 8, september: 8,
  oct: 9, october: 9,
  nov: 10, november: 10,
  dec: 11, december: 11,
};

/** Escape a single CSV cell per RFC 4180 */
function escapeCsvCell(value: string): string {
  const s = String(value ?? '');
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

/**
 * Generate a UTF-8 (with BOM) CSV template containing exact columns:
 * Date, Sehri End Time, Iftar Time
 * Pre-populated with all 29/30 Ramadan dates starting from timetable.startDate
 * (preserving any existing timings already entered).
 */
export function buildRamadanCsvTemplate(timetable: RamadanManualTimetable): string {
  const rows = generateRamadanScheduleRows(timetable);
  const lines: string[] = [RAMADAN_CSV_TEMPLATE_HEADERS.map(escapeCsvCell).join(',')];
  for (const row of rows) {
    lines.push(
      [row.date, row.sehriEnd || '', row.iftar || ''].map(escapeCsvCell).join(',')
    );
  }
  // Prefix UTF-8 BOM (\uFEFF) so Excel, Google Sheets & Android viewers preserve UTF-8 text cleanly
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}

/** Parse a single CSV line supporting RFC 4180 quotes and escaped double quotes */
function parseCsvLine(line: string, delimiter: ',' | ';'): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      fields.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current.trim());
  return fields;
}

/** Parse raw UTF-8 CSV text into headers + non-empty data rows */
export function parseRawCsvText(rawText: string): ParsedRawCsv {
  const cleaned = String(rawText ?? '').replace(/^\uFEFF/, '');
  const rawLines = cleaned
    .split(/\r\n|\n|\r/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (rawLines.length === 0) {
    return { headers: [], rows: [], delimiter: ',' };
  }

  // Detect delimiter (comma by default; semicolon if header has semicolons and no commas)
  const firstLine = rawLines[0];
  const commaCount = (firstLine.match(/,/g) || []).length;
  const semiCount = (firstLine.match(/;/g) || []).length;
  const delimiter: ',' | ';' = semiCount > 0 && commaCount === 0 ? ';' : ',';

  const headers = parseCsvLine(firstLine, delimiter);
  const rows: string[][] = [];
  for (let i = 1; i < rawLines.length; i++) {
    const cols = parseCsvLine(rawLines[i], delimiter);
    if (cols.every((c) => c === '')) continue;
    rows.push(cols);
  }

  return { headers, rows, delimiter };
}

/**
 * Strictly parse flexible Gregorian date formats commonly produced by spreadsheets:
 *  - YYYY-MM-DD (or YYYY/MM/DD)
 *  - DD/MM/YYYY or DD-MM-YYYY or DD.MM.YYYY (Indian/international standard)
 *  - D MMM YYYY (e.g., "8 Feb 2027", "08-Feb-2027")
 *  - MMM D, YYYY (e.g., "Feb 8, 2027")
 * Always validates real calendar dates (rejects 2027-02-29, 2027-04-31, etc.).
 */
export function normalizeFlexibleCsvDate(rawDate: string): string | null {
  const s = String(rawDate ?? '').trim();
  if (!s) return null;

  // 1. YYYY-MM-DD or YYYY/MM/DD or YYYY.MM.DD
  let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(s);
  if (m) {
    const iso = formatIsoDate(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10));
    return parseIsoDate(iso) ? iso : null;
  }

  // 2. DD/MM/YYYY or DD-MM-YYYY or DD.MM.YYYY
  m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(s);
  if (m) {
    const first = parseInt(m[1], 10);
    const second = parseInt(m[2], 10);
    const year = parseInt(m[3], 10);
    // Prefer DD/MM/YYYY; if second > 12 and first <= 12, handle MM/DD/YYYY gracefully
    let day = first;
    let month1 = second;
    if (second > 12 && first <= 12) {
      month1 = first;
      day = second;
    }
    if (month1 < 1 || month1 > 12) return null;
    const iso = formatIsoDate(year, month1 - 1, day);
    return parseIsoDate(iso) ? iso : null;
  }

  // 3. D MMM YYYY or DD-MMM-YYYY (e.g., "8 Feb 2027", "08-Feb-2027")
  m = /^(\d{1,2})[\s,-]+([A-Za-z]+)[\s,-]+(\d{4})$/.exec(s);
  if (m) {
    const day = parseInt(m[1], 10);
    const mon = MONTH_NAME_MAP[m[2].toLowerCase()];
    const year = parseInt(m[3], 10);
    if (mon === undefined) return null;
    const iso = formatIsoDate(year, mon, day);
    return parseIsoDate(iso) ? iso : null;
  }

  // 4. MMM D, YYYY (e.g., "Feb 8, 2027")
  m = /^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})$/.exec(s);
  if (m) {
    const mon = MONTH_NAME_MAP[m[1].toLowerCase()];
    const day = parseInt(m[2], 10);
    const year = parseInt(m[3], 10);
    if (mon === undefined) return null;
    const iso = formatIsoDate(year, mon, day);
    return parseIsoDate(iso) ? iso : null;
  }

  return null;
}

/**
 * Parse flexible time strings (24-hour "04:45", "17:58", "17:58:00" or 12-hour "4:45 AM", "5:58 PM", "5.58 pm")
 * into strict 24-hour HH:MM format.
 */
export function normalizeFlexibleCsvTime(
  rawTime: string,
  kind: 'sehri' | 'iftar'
): string | null {
  const s = String(rawTime ?? '').trim().toUpperCase().replace(/\./g, ':');
  if (!s) return null;

  // Match HH:MM(:SS)? (AM|PM)?
  const m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?$/.exec(s);
  if (!m) return null;

  let hour = parseInt(m[1], 10);
  const minute = parseInt(m[2], 10);
  const seconds = m[3] !== undefined ? parseInt(m[3], 10) : 0;
  const meridiem = m[4] as 'AM' | 'PM' | undefined;

  if (minute < 0 || minute > 59 || seconds < 0 || seconds > 59) return null;

  if (meridiem) {
    if (hour < 1 || hour > 12) return null;
    if (meridiem === 'AM') {
      if (hour === 12) hour = 0;
    } else if (meridiem === 'PM') {
      if (hour < 12) hour += 12;
    }
  } else {
    if (hour < 0 || hour > 23) return null;
    // If user typed evening Iftar in 12h without PM (e.g., "5:58" or "6:12"), interpret as PM (17:58 / 18:12)
    if (kind === 'iftar' && hour >= 1 && hour <= 11) {
      hour += 12;
    }
  }

  const hhmm = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  return isValidStrictHHMM(hhmm) ? normalizeStrictHHMM(hhmm) : null;
}

/**
 * Deterministic column detector supporting English, Hindi, Urdu/Hinglish, and fuzzy column headers
 * plus cell-content scoring (used as offline fallback & validation check alongside Gemini AI).
 */
export function detectCsvColumnsDeterministic(
  headers: string[],
  sampleRows: string[][]
): CsvColumnMapping {
  let dateCol = -1;
  let sehriCol = -1;
  let iftarCol = -1;

  const normHeaders = headers.map((h) =>
    String(h || '')
      .toLowerCase()
      .replace(/[_\-./()]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  );

  // Pass 1: Header keyword matching
  normHeaders.forEach((h, idx) => {
    if (
      dateCol === -1 &&
      (/\b(date|tarikh|tareekh|gregorian|day date|roza date)\b/.test(h) ||
        /तारीख|दिनांक|तिथि/.test(h))
    ) {
      dateCol = idx;
    }
    if (
      sehriCol === -1 &&
      (/\b(sehri|sehrii|suhoor|suhur|sahur|sahri|sahr|imsak|fajr|subh)\b/.test(h) ||
        /सेहरी|सहरी|सहर|फ़ज्र/.test(h))
    ) {
      sehriCol = idx;
    }
    if (
      iftarCol === -1 &&
      (/\b(iftar|iftaar|iftaari|iftari|maghrib|magrib|sunset|aftaar|aftar)\b/.test(h) ||
        /इफ़्तार|इफ्तार|अफ़्तार|मग़रिब/.test(h))
    ) {
      iftarCol = idx;
    }
  });

  // Pass 2: Content-based scoring for any column not yet identified by header name
  const sample = sampleRows.slice(0, 10);
  if (sample.length > 0) {
    if (dateCol === -1) {
      let bestIdx = -1;
      let bestScore = 0;
      for (let c = 0; c < headers.length; c++) {
        if (c === sehriCol || c === iftarCol) continue;
        const score = sample.filter((r) => normalizeFlexibleCsvDate(r[c] || '') !== null).length;
        if (score > bestScore) {
          bestScore = score;
          bestIdx = c;
        }
      }
      if (bestScore > 0) dateCol = bestIdx;
    }

    // Identify remaining time columns by average minute-of-day (earlier = Sehri, later = Iftar)
    if (sehriCol === -1 || iftarCol === -1) {
      const timeCandidates: Array<{ col: number; avgMin: number; hits: number }> = [];
      for (let c = 0; c < headers.length; c++) {
        if (c === dateCol || c === sehriCol || c === iftarCol) continue;
        const mins: number[] = [];
        for (const r of sample) {
          const t = normalizeFlexibleCsvTime(r[c] || '', 'sehri');
          if (t) mins.push(toMin(t));
        }
        if (mins.length > 0) {
          const avgMin = mins.reduce((a, b) => a + b, 0) / mins.length;
          timeCandidates.push({ col: c, avgMin, hits: mins.length });
        }
      }
      timeCandidates.sort((a, b) => a.avgMin - b.avgMin);
      if (sehriCol === -1 && timeCandidates.length > 0) {
        sehriCol = timeCandidates.shift()!.col;
      }
      if (iftarCol === -1 && timeCandidates.length > 0) {
        iftarCol = timeCandidates[timeCandidates.length - 1].col;
      }
    }
  }

  return { dateCol, sehriCol, iftarCol };
}

/** Generate N consecutive ISO dates starting from startDate (YYYY-MM-DD) */
function buildExpectedDateRange(startDate: string, totalDays: 29 | 30): string[] {
  const parsed = parseIsoDate(startDate);
  if (!parsed) return [];
  const baseUtc = Date.UTC(parsed.year, parsed.monthIndex0, parsed.day);
  const result: string[] = [];
  for (let i = 0; i < totalDays; i++) {
    const d = new Date(baseUtc + i * 86400000);
    result.push(formatIsoDate(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  }
  return result;
}

/** Validate an array of editable CSV preview rows (called on initial parse and after every user edit) */
export function revalidateCsvPreviewRows(
  inputRows: Array<{
    rowId: string;
    sourceRowNumber: number;
    rawDate: string;
    rawSehri: string;
    rawIftar: string;
  }>,
  fallbackStartDate: string,
  fallbackTotalDays: 29 | 30
): RamadanCsvImportAnalysis {
  const dateCounts = new Map<string, number>();

  const preliminary = inputRows.map((item) => {
    const normalizedDate = normalizeFlexibleCsvDate(item.rawDate);
    const normalizedSehri = normalizeFlexibleCsvTime(item.rawSehri, 'sehri');
    const normalizedIftar = normalizeFlexibleCsvTime(item.rawIftar, 'iftar');
    if (normalizedDate) {
      dateCounts.set(normalizedDate, (dateCounts.get(normalizedDate) || 0) + 1);
    }
    return {
      ...item,
      normalizedDate,
      normalizedSehri,
      normalizedIftar,
    };
  });

  const duplicateDates = Array.from(dateCounts.entries())
    .filter(([, count]) => count > 1)
    .map(([iso]) => iso)
    .sort();
  const duplicateSet = new Set(duplicateDates);

  const rows: CsvPreviewRow[] = preliminary.map((item) => {
    const issues: CsvRowIssueCode[] = [];
    const issueMessages: string[] = [];

    if (!item.normalizedDate) {
      issues.push('invalid_date');
      issueMessages.push('Invalid date (use YYYY-MM-DD)');
    } else if (duplicateSet.has(item.normalizedDate)) {
      issues.push('duplicate_date');
      issueMessages.push(`Duplicate date (${item.normalizedDate})`);
    }

    if (!item.normalizedSehri) {
      issues.push('invalid_sehri');
      issueMessages.push('Invalid Sehri time (use HH:MM)');
    }

    if (!item.normalizedIftar) {
      issues.push('invalid_iftar');
      issueMessages.push('Invalid Iftar time (use HH:MM)');
    }

    if (
      item.normalizedSehri &&
      item.normalizedIftar &&
      toMin(item.normalizedSehri) >= toMin(item.normalizedIftar)
    ) {
      issues.push('invalid_order');
      issueMessages.push('Sehri End must be before Iftar');
    }

    return {
      rowId: item.rowId,
      sourceRowNumber: item.sourceRowNumber,
      rawDate: item.rawDate,
      rawSehri: item.rawSehri,
      rawIftar: item.rawIftar,
      normalizedDate: item.normalizedDate,
      normalizedSehri: item.normalizedSehri,
      normalizedIftar: item.normalizedIftar,
      issues,
      issueMessages,
    };
  });

  // Determine effective Ramadan start date and total days (29 or 30)
  const validUniqueDates = Array.from(dateCounts.keys()).sort();
  const effectiveStartDate =
    validUniqueDates.length > 0 ? validUniqueDates[0] : fallbackStartDate;
  const effectiveTotalDays: 29 | 30 =
    validUniqueDates.length === 29
      ? 29
      : validUniqueDates.length >= 30
      ? 30
      : fallbackTotalDays;

  const expectedDates = buildExpectedDateRange(effectiveStartDate, effectiveTotalDays);
  const presentDateSet = new Set(validUniqueDates);
  const missingDates = expectedDates.filter((d) => !presentDateSet.has(d));

  const validCount = rows.filter((r) => r.issues.length === 0).length;
  const errorRowCount = rows.length - validCount;
  const canConfirmImport = rows.length > 0 && errorRowCount === 0 && duplicateDates.length === 0;

  return {
    rows,
    validCount,
    errorRowCount,
    duplicateDates,
    missingDates,
    expectedDates,
    effectiveStartDate,
    effectiveTotalDays,
    canConfirmImport,
  };
}

/** Build initial editable preview analysis from parsed CSV + resolved column mapping */
export function buildCsvImportPreview(
  parsed: ParsedRawCsv,
  mapping: CsvColumnMapping,
  fallbackStartDate: string,
  fallbackTotalDays: 29 | 30
): RamadanCsvImportAnalysis {
  const inputRows = parsed.rows.map((cols, idx) => ({
    rowId: `csv-row-${idx + 1}`,
    sourceRowNumber: idx + 2, // 1-based line number including header row
    rawDate: mapping.dateCol >= 0 ? cols[mapping.dateCol] || '' : '',
    rawSehri: mapping.sehriCol >= 0 ? cols[mapping.sehriCol] || '' : '',
    rawIftar: mapping.iftarCol >= 0 ? cols[mapping.iftarCol] || '' : '',
  }));

  return revalidateCsvPreviewRows(inputRows, fallbackStartDate, fallbackTotalDays);
}

/** Apply confirmed validated CSV rows onto a RamadanManualTimetable */
export function applyCsvPreviewToTimetable(
  current: RamadanManualTimetable,
  analysis: RamadanCsvImportAnalysis,
  options?: { enableManualMode?: boolean }
): RamadanManualTimetable {
  const nextEntries = { ...current.entries };
  for (const row of analysis.rows) {
    if (
      row.issues.length === 0 &&
      row.normalizedDate &&
      row.normalizedSehri &&
      row.normalizedIftar
    ) {
      nextEntries[row.normalizedDate] = {
        sehriEnd: row.normalizedSehri,
        iftar: row.normalizedIftar,
      };
    }
  }

  return {
    ...current,
    enabled: options?.enableManualMode ?? current.enabled,
    startDate: analysis.effectiveStartDate || current.startDate,
    totalDays: analysis.effectiveTotalDays,
    entries: nextEntries,
    updatedAt: Date.now(),
  };
}
