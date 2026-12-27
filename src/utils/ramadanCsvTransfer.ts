import {
  DEFAULT_CLOUD_SYNC_URL,
  generateRamadanScheduleRows,
  normalizeStrictHHMM,
  type RamadanManualTimetable,
} from './prayerLogic';
import {
  buildRamadanCsvTemplate,
  RAMADAN_CSV_TEMPLATE_HEADERS,
} from './ramadanCsvLogic';
import { openExternalBrowserUrl } from './delegatedAccessLogic';
import { parseIsoDate } from './calendarLogic';

export type CsvDownloadMethod =
  | 'android-native'
  | 'android-external-browser'
  | 'http-attachment'
  | 'blob';

export interface CsvDownloadResult {
  ok: boolean;
  method: CsvDownloadMethod;
  filename: string;
  csvContent: string;
  error?: string;
}

export interface CsvDownloadRuntimeEnv {
  isNativeApk?: boolean;
  protocol?: string;
  origin?: string;
  onLine?: boolean;
  cloudSyncUrl?: string;
  androidStorage?: {
    saveTextFile?: (fileName: string, content: string) => string | boolean | void;
    openExternalUrl?: (url: string) => void;
  } | null;
  openExternalUrl?: (url: string) => boolean;
  triggerAnchorDownload?: (href: string, filename: string, isBlob: boolean) => void;
}

/** Sanitize Hijri year into a safe CSV template filename */
export function buildRamadanCsvFilename(hijriYear: number): string {
  const safeYear =
    Number.isFinite(hijriYear) && hijriYear >= 1400 && hijriYear <= 1600
      ? Math.trunc(hijriYear)
      : 1448;
  return `Ramadan-${safeYear}-Sehri-Iftar-Template.csv`;
}

/**
 * Compactly encode up to 30 Ramadan daily entries (HHMM-HHMM per day, comma-separated)
 * so the HTTPS /api/ramadan-csv-template endpoint preserves any already-entered timings
 * in a short, URL-safe query parameter (~300 bytes max).
 */
export function encodeCompactTimetableEntries(timetable: RamadanManualTimetable): string {
  const rows = generateRamadanScheduleRows(timetable);
  const tokens = rows.map((row) => {
    const s = normalizeStrictHHMM(row.sehriEnd).replace(':', '');
    const i = normalizeStrictHHMM(row.iftar).replace(':', '');
    if (!s && !i) return '';
    return `${s}-${i}`;
  });
  // Trim trailing empty slots so blank templates keep URLs minimal
  while (tokens.length > 0 && tokens[tokens.length - 1] === '') {
    tokens.pop();
  }
  return tokens.join(',');
}

/** Decode compact URL entry tokens back onto a RamadanManualTimetable */
export function decodeCompactTimetableEntries(
  encoded: string,
  startDate: string,
  totalDays: 29 | 30
): Record<string, { sehriEnd: string; iftar: string }> {
  const result: Record<string, { sehriEnd: string; iftar: string }> = {};
  const raw = String(encoded || '').trim();
  if (!raw || !parseIsoDate(startDate)) return result;

  const baseRows = generateRamadanScheduleRows({
    enabled: false,
    hijriYear: 1448,
    startDate,
    totalDays,
    entries: {},
    updatedAt: 0,
  });

  const tokens = raw.split(',').slice(0, totalDays);
  const expandHHMM = (digits: string): string => {
    const clean = digits.replace(/\D/g, '');
    if (clean.length !== 4) return '';
    return normalizeStrictHHMM(`${clean.slice(0, 2)}:${clean.slice(2, 4)}`);
  };

  tokens.forEach((tok, idx) => {
    const row = baseRows[idx];
    if (!row || !tok) return;
    const [rawS = '', rawI = ''] = tok.split('-');
    const sehriEnd = expandHHMM(rawS);
    const iftar = expandHHMM(rawI);
    if (sehriEnd || iftar) {
      result[row.date] = { sehriEnd, iftar };
    }
  });
  return result;
}

/** Strip trailing /api/config to obtain the cloud portal origin */
export function resolveCloudPortalOrigin(cloudSyncUrl?: string): string {
  const raw = String(cloudSyncUrl || DEFAULT_CLOUD_SYNC_URL).trim();
  const stripped = raw.replace(/\/api\/config\/?$/i, '').replace(/\/+$/, '');
  return /^https?:\/\//i.test(stripped)
    ? stripped
    : DEFAULT_CLOUD_SYNC_URL.replace(/\/api\/config\/?$/i, '');
}

/** Detect whether code is currently running inside the native Android Mobile/TV APK WebView */
export function isNativeAndroidApkRuntime(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as Record<string, unknown>;
  return Boolean(
    w.__MASJID_FORCE_MOBILE__ ||
      w.__MASJID_TV_APK__ ||
      window.location?.protocol === 'file:' ||
      w.AndroidStorage
  );
}

/** Build the server-side HTTPS direct download URL for the Ramadan CSV template */
export function buildRamadanCsvTemplateDownloadUrl(
  timetable: RamadanManualTimetable,
  baseOrigin?: string
): string {
  const params = new URLSearchParams();
  const safeYear =
    Number.isFinite(timetable.hijriYear) && timetable.hijriYear >= 1400 && timetable.hijriYear <= 1600
      ? Math.trunc(timetable.hijriYear)
      : 1448;
  params.set('hijriYear', String(safeYear));
  if (parseIsoDate(timetable.startDate)) {
    params.set('startDate', timetable.startDate);
  }
  params.set('totalDays', timetable.totalDays === 29 ? '29' : '30');
  const compactEntries = encodeCompactTimetableEntries(timetable);
  if (compactEntries && compactEntries.length <= 1200) {
    params.set('e', compactEntries);
  }
  const cleanBase = (baseOrigin || '').replace(/\/+$/, '');
  return `${cleanBase}/api/ramadan-csv-template?${params.toString()}`;
}

/**
 * Resolve the /api/ai/recognize-ramadan-csv endpoint for both Web (same-origin)
 * and Android Mobile APK (file:// WebView -> HTTPS cloud origin).
 */
export function resolveRamadanCsvAiEndpoint(opts?: {
  isNativeApk?: boolean;
  protocol?: string;
  cloudSyncUrl?: string;
}): string {
  const protocol =
    opts?.protocol ??
    (typeof window !== 'undefined' ? window.location?.protocol || '' : '');
  const isNative = opts?.isNativeApk ?? isNativeAndroidApkRuntime();
  if (!isNative && (protocol === 'http:' || protocol === 'https:')) {
    return '/api/ai/recognize-ramadan-csv';
  }
  return `${resolveCloudPortalOrigin(opts?.cloudSyncUrl)}/api/ai/recognize-ramadan-csv`;
}

/**
 * Returns true when CSV headers exactly match our canonical template headers
 * ("Date", "Sehri End Time", "Iftar Time") so re-uploading a downloaded template
 * opens the editable preview instantaneously without waiting on an AI round-trip.
 */
export function isExactCanonicalRamadanTemplateHeaders(headers: string[]): boolean {
  if (headers.length < 3) return false;
  const norm = (s: string) =>
    String(s || '')
      .replace(/^\uFEFF/, '')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, ' ');
  return (
    norm(headers[0]) === norm(RAMADAN_CSV_TEMPLATE_HEADERS[0]) &&
    norm(headers[1]) === norm(RAMADAN_CSV_TEMPLATE_HEADERS[1]) &&
    norm(headers[2]) === norm(RAMADAN_CSV_TEMPLATE_HEADERS[2])
  );
}

/**
 * Read a selected File as UTF-8 text safely across Android 5–15 WebViews, iOS Safari,
 * and modern desktop/mobile browsers (falls back to FileReader when file.text() is missing).
 */
export async function readCsvFileAsUtf8Text(file: File): Promise<string> {
  if (typeof file.text === 'function') {
    try {
      return await file.text();
    } catch {
      // Fall through to FileReader fallback
    }
  }
  return new Promise<string>((resolve, reject) => {
    if (typeof FileReader === 'undefined') {
      reject(new Error('FileReader unavailable in this environment'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(reader.error || new Error('Failed to read CSV file'));
    reader.readAsText(file, 'utf-8');
  });
}

function defaultTriggerAnchorDownload(href: string, filename: string, isBlob: boolean): void {
  const a = document.createElement('a');
  a.href = href;
  a.download = filename;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  if (isBlob) {
    // Keep blob URL alive for 60s so slower Android/iOS mobile download dialogs never fail mid-read
    window.setTimeout(() => {
      try {
        URL.revokeObjectURL(href);
      } catch {
        // ignore revoke errors
      }
    }, 60_000);
  }
}

/**
 * Multi-tier CSV template download handler engineered for:
 *  1. Android Mobile APK (Android 10–15): Direct native save to phone Downloads/ via AndroidStorage.saveTextFile (works offline & online!)
 *  2. Android Mobile APK (Android 5–9 or older APK): Opens HTTPS /api/ramadan-csv-template in phone browser via openExternalBrowserUrl
 *  3. Mobile & Desktop Web Browsers (online): Real same-origin HTTP attachment download (/api/ramadan-csv-template)
 *  4. Offline Web Browsers: UTF-8 Blob download with extended 60s revoke window
 */
export function downloadRamadanCsvTemplateFile(
  timetable: RamadanManualTimetable,
  env?: CsvDownloadRuntimeEnv
): CsvDownloadResult {
  const filename = buildRamadanCsvFilename(timetable.hijriYear);
  const csvContent = buildRamadanCsvTemplate(timetable);

  const isNative = env?.isNativeApk ?? isNativeAndroidApkRuntime();
  const protocol =
    env?.protocol ?? (typeof window !== 'undefined' ? window.location?.protocol || '' : '');
  const onLine =
    env?.onLine ?? (typeof navigator !== 'undefined' ? navigator.onLine !== false : true);
  const bridge =
    env?.androidStorage !== undefined
      ? env.androidStorage
      : typeof window !== 'undefined'
      ? ((window as unknown as Record<string, unknown>).AndroidStorage as CsvDownloadRuntimeEnv['androidStorage'])
      : null;

  // Tier 1: Native Android APK direct MediaStore Downloads save (works 100% offline & online)
  if (isNative && bridge && typeof bridge.saveTextFile === 'function') {
    try {
      const saveRes = bridge.saveTextFile(filename, csvContent);
      const savedOk =
        saveRes === true ||
        (typeof saveRes === 'string' && saveRes.startsWith('SAVED_'));
      if (savedOk) {
        return {
          ok: true,
          method: 'android-native',
          filename,
          csvContent,
        };
      }
    } catch {
      // Fall through to Tier 2 external browser download
    }
  }

  // Tier 2: Native Android APK fallback via Chrome / system browser HTTPS attachment download
  if (isNative) {
    const cloudOrigin = resolveCloudPortalOrigin(env?.cloudSyncUrl);
    const httpsDownloadUrl = buildRamadanCsvTemplateDownloadUrl(timetable, cloudOrigin);
    const opener = env?.openExternalUrl ?? openExternalBrowserUrl;
    if (opener(httpsDownloadUrl)) {
      return {
        ok: true,
        method: 'android-external-browser',
        filename,
        csvContent,
      };
    }
    return {
      ok: false,
      method: 'android-external-browser',
      filename,
      csvContent,
      error: 'Native file download unavailable on this device.',
    };
  }

  const triggerAnchor = env?.triggerAnchorDownload ?? defaultTriggerAnchorDownload;

  // Tier 3: Standard Mobile / Desktop Web Browser (online) -> real HTTP Content-Disposition: attachment
  if (onLine && (protocol === 'http:' || protocol === 'https:')) {
    try {
      const relativeUrl = buildRamadanCsvTemplateDownloadUrl(timetable, '');
      triggerAnchor(relativeUrl, filename, false);
      return {
        ok: true,
        method: 'http-attachment',
        filename,
        csvContent,
      };
    } catch {
      // Fall through to Blob download
    }
  }

  // Tier 4: Offline Web Browser / Blob fallback (60s revoke window for mobile download managers)
  try {
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const blobUrl = URL.createObjectURL(blob);
    triggerAnchor(blobUrl, filename, true);
    return {
      ok: true,
      method: 'blob',
      filename,
      csvContent,
    };
  } catch (err) {
    return {
      ok: false,
      method: 'blob',
      filename,
      csvContent,
      error: err instanceof Error ? err.message : 'Download failed',
    };
  }
}

/**
 * Build a validated UTF-8 BOM Ramadan CSV template on the server from query parameters
 * for GET /api/ramadan-csv-template.
 */
export function buildRamadanCsvTemplateFromQuery(query: {
  hijriYear?: unknown;
  startDate?: unknown;
  totalDays?: unknown;
  e?: unknown;
}): { filename: string; csvContent: string } {
  const parsedYear = Number.parseInt(String(query.hijriYear ?? '1448'), 10);
  const hijriYear =
    Number.isFinite(parsedYear) && parsedYear >= 1400 && parsedYear <= 1600
      ? parsedYear
      : 1448;
  const rawStart = String(query.startDate ?? '').trim();
  const startDate = parseIsoDate(rawStart) ? rawStart : '2027-02-08';
  const totalDays: 29 | 30 = String(query.totalDays ?? '30') === '29' ? 29 : 30;
  const encodedEntries = typeof query.e === 'string' ? query.e.slice(0, 1400) : '';
  const entries = decodeCompactTimetableEntries(encodedEntries, startDate, totalDays);

  const timetable: RamadanManualTimetable = {
    enabled: false,
    hijriYear,
    startDate,
    totalDays,
    entries,
    updatedAt: 0,
  };

  return {
    filename: buildRamadanCsvFilename(hijriYear),
    csvContent: buildRamadanCsvTemplate(timetable),
  };
}
