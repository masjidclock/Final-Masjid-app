/**
 * Ambient Card Notification, Prohibited Prayer Time & Scheduling Engine
 * Pure, deterministic logic decoupled from React UI for Android TV reliability & unit testing.
 */

export type DailyPrayerKey = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
export type ProhibitedPeriodKey = 'sunrise' | 'zawal' | 'sunset';

export interface ProhibitedPeriodConfig {
  key: ProhibitedPeriodKey;
  labelEn: string;
  labelHi: string;
  enabled: boolean;
  /** "HH:mm" (24-hour) */
  startTime: string;
  /** "HH:mm" (24-hour) */
  endTime: string;
  /** Duration in minutes (1..120), synced with startTime & endTime */
  durationMin: number;
}

export interface ProhibitedPrayerTimesConfig {
  enabled: boolean;
  periods: Record<ProhibitedPeriodKey, ProhibitedPeriodConfig>;
}

export type PrayerChangeSource = 'manual' | 'auto';
export type PrayerChangeTriggerPhase = 'pre_athan' | 'post_namaz' | 'preview';

export interface PrayerTimeChangeRecord {
  id: string;
  prayerKey: DailyPrayerKey;
  prayerNameEn: string;
  prayerNameHi: string;
  field: 'adhan' | 'jamaat';
  oldTime: string;
  newTime: string;
  changedAtMs: number;
  /** Local calendar date "YYYY-MM-DD" when the change was recorded */
  dateKey: string;
  /** Minutes from midnight (0..1439) at the time the change was recorded */
  changedAtMin: number;
  /** Origin of the change — only genuine 'manual' prayer changes trigger alerts */
  source?: PrayerChangeSource;
  /** Exact epoch ms of the single affected prayer's upcoming Athan for this one-time cycle */
  targetAthanEpochMs?: number;
  /** Countdown-driven expiry epoch ms (once the 5 pre-Athan notifications finish during the preceding prayer) */
  expiresAtMs?: number;
  /** Local calendar date "YYYY-MM-DD" of targetAthanEpochMs */
  targetDateKey?: string;
  /** Stable change signature used to prevent expired changes from ever reactivating */
  signature?: string;
  /** Explicitly marked true once the one-time cycle completes and expires */
  expired?: boolean;
  /** Epoch ms when the record was marked expired */
  expiredAtMs?: number;
}

export type AmbientCardNotificationKind = 'none' | 'reflection' | 'prayer_change' | 'prohibited';

export interface PrayerFieldChangeDelta {
  oldTime: string;
  newTime: string;
}

export interface ActivePrayerChangePayload {
  record: PrayerTimeChangeRecord;
  /** Non-null when this prayer's Adhan time changed */
  adhanChange?: PrayerFieldChangeDelta | null;
  /** Non-null when this prayer's Jama'at time changed */
  jamaatChange?: PrayerFieldChangeDelta | null;
  /** Current scheduled Adhan time ("HH:mm") for this prayer */
  currentAdhanTime?: string;
  /** Current scheduled Jama'at time ("HH:mm") for this prayer */
  currentJamaatTime?: string;
  /** Trigger phase: 'pre_athan' (15m before Athan, 1m x 5), 'post_namaz' (20m after Active Namaz, every 2m), or 'preview' */
  triggerPhase?: PrayerChangeTriggerPhase;
  /** Remaining countdown seconds until the affected prayer's Athan for this cycle */
  countdownToAthanSec?: number;
  /** 1-based repetition number inside Pre-Athan (1..5) when triggerPhase === 'pre_athan' */
  repetitionNumber?: number;
  /** Maximum repetitions inside Pre-Athan (5) when triggerPhase === 'pre_athan' */
  maxRepetitions?: number;
  cycleIndex: number;
  remainingWindowSec: number;
  remainingDisplaySec: number;
}

export interface ActiveProhibitedPayload {
  period: ProhibitedPeriodConfig;
  remainingPeriodSec: number;
  remainingDisplaySec: number;
}

export interface AmbientCardEvaluation {
  open: boolean;
  kind: AmbientCardNotificationKind;
  prayerChange: ActivePrayerChangePayload | null;
  prohibited: ActiveProhibitedPayload | null;
  /** True when suppressed because Active Namaz or another higher-priority screen is active */
  suppressedByPriorityScreen: boolean;
  /** Seconds until the next interval appearance (0 while open, null when no pending cycle) */
  nextAppearanceInSec?: number | null;
}

export interface MinimalPrayerScheduleItem {
  en?: string;
  name?: string;
  adhan: string;
  jamaat: string;
  jamaatOffset?: number;
  jamaatOffsetMin?: number;
  on?: boolean;
  /** True when prayer time is auto-derived from daily sunrise/sunset (e.g., Maghrib auto mode) */
  auto?: boolean;
  /** Offset from sunset in minutes for auto-calculated prayers */
  offset?: number;
  /** Jama'at offset in minutes */
  jo?: number;
}

/** 1-minute repeat interval (60 seconds) — used by Prohibited periods & Pre-Athan prayer alerts */
export const AMBIENT_NOTIFICATION_INTERVAL_SEC = 60;
/** Each prohibited notification stays visible for 12 seconds */
export const AMBIENT_NOTIFICATION_DISPLAY_SEC = 12;
/** Each Time Change Alert Card appearance stays visible for 15 seconds */
export const PRAYER_CHANGE_DISPLAY_SEC = 15;
/** Initial delay before starting to display the Time Change Alert Card (5 minutes = 300 seconds) */
export const PRAYER_CHANGE_INITIAL_DELAY_SEC = 300;
/** All-day prayer time change interval: every 2 minutes (120 seconds) */
export const PRAYER_CHANGE_ALL_DAY_INTERVAL_SEC = 120;
/** Legacy post-Active Namaz window constant kept for backwards compatibility */
export const PRAYER_CHANGE_POST_NAMAZ_DURATION_SEC = 1200;
/** Prayer time change display interval: every 2 minutes (120 seconds) throughout the entire day */
export const PRAYER_CHANGE_POST_NAMAZ_INTERVAL_SEC = PRAYER_CHANGE_ALL_DAY_INTERVAL_SEC;
/** Alias for total post-Active-Namaz prayer change window duration (1200s = 20 minutes) */
export const PRAYER_CHANGE_TOTAL_DURATION_SEC = PRAYER_CHANGE_POST_NAMAZ_DURATION_SEC;
/** Pre-Athan prayer time change starts 15 minutes (900 seconds) before affected prayer's Athan */
export const PRAYER_CHANGE_PRE_ATHAN_LEAD_SEC = 900;
/** Pre-Athan prayer time change repeats every 1 minute (60 seconds) */
export const PRAYER_CHANGE_PRE_ATHAN_INTERVAL_SEC = 60;
/** Pre-Athan prayer time change stops automatically after 5 repetitions */
export const PRAYER_CHANGE_PRE_ATHAN_MAX_REPS = 5;
/** Total active span of the 5 pre-Athan repetitions: (5 - 1) * 60 + 15 = 255 seconds */
export const PRAYER_CHANGE_PRE_ATHAN_SEQUENCE_SPAN_SEC =
  (PRAYER_CHANGE_PRE_ATHAN_MAX_REPS - 1) * PRAYER_CHANGE_PRE_ATHAN_INTERVAL_SEC +
  PRAYER_CHANGE_DISPLAY_SEC;
/**
 * Countdown threshold (seconds remaining to affected prayer's Athan) at which the one-time
 * prayer change cycle completes and expires (during the preceding prayer, right after the 5th pre-Athan alert).
 * 900 - 255 = 645 seconds (10m 45s before Athan).
 */
export const PRAYER_CHANGE_PRE_ATHAN_EXPIRY_COUNTDOWN_SEC =
  PRAYER_CHANGE_PRE_ATHAN_LEAD_SEC - PRAYER_CHANGE_PRE_ATHAN_SEQUENCE_SPAN_SEC;

export interface DetectPrayerTimeChangesOptions {
  /** When true (automatic daily timetable/sunrise-sunset refresh or initial hydration), returns [] */
  isAutomaticUpdate?: boolean;
  /** Already-expired change signatures so completed cycles never reactivate */
  expiredSignatures?: ReadonlySet<string> | readonly string[];
  /** When true, skips prayers whose `auto` flag stayed enabled and whose manual offsets did not change */
  ignoreAutoSyncedPrayers?: boolean;
  /** Optional previous & next sunset strings ("HH:mm") to detect routine daily sunset drift */
  prevSunset?: string;
  nextSunset?: string;
}

export interface IntervalCycleWindowOptions {
  /** Visible display window per cycle in seconds (defaults to AMBIENT_NOTIFICATION_DISPLAY_SEC = 12) */
  displayDurationSec?: number;
  /** Repeat interval cadence in seconds (defaults to AMBIENT_NOTIFICATION_INTERVAL_SEC = 60) */
  intervalSec?: number;
  /** Optional hard total window duration in seconds (e.g. 1200s for post-Namaz prayer changes or period duration for prohibited) */
  totalDurationSec?: number | null;
  /** When false, runs a single displayDurationSec appearance and then expires (used for manual previews) */
  repeat?: boolean;
}

export interface IntervalCycleWindow {
  /** True while inside the active display window (0 <= secInInterval < displayDurationSec) */
  isActive: boolean;
  /** True once totalDurationSec (or single-shot displayDurationSec) has been exhausted */
  isExpired: boolean;
  /** 0-based cycle number (0 = minute 0, 1 = minute 1, ...) */
  cycleIndex: number;
  /** Elapsed seconds within the current 1-minute interval (0..intervalSec-1) */
  secInInterval: number;
  /** Remaining visible seconds in the current 12s display window (0 when inactive) */
  remainingDisplaySec: number;
  /** Remaining seconds in totalDurationSec (null when unbounded) */
  remainingTotalSec: number | null;
  /** Seconds until the next 1-minute appearance begins (0 when active, null when expired or no next cycle fits) */
  nextAppearanceInSec: number | null;
  /** Normalized remaining display progress in [0..1] */
  displayProgress: number;
}

/**
 * Pure, deterministic calculator for Ambient Card 12-second display & 1-minute interval cycles.
 * Shared by prohibited prayer periods, post-Active-Namaz prayer change cycles, and timed previews.
 */
export function computeIntervalCycleWindow(
  elapsedSecRaw: number,
  options: IntervalCycleWindowOptions = {}
): IntervalCycleWindow {
  const displayDurationSec = Math.max(
    1,
    Math.floor(options.displayDurationSec ?? AMBIENT_NOTIFICATION_DISPLAY_SEC)
  );
  const intervalSec = Math.max(
    displayDurationSec,
    Math.floor(options.intervalSec ?? AMBIENT_NOTIFICATION_INTERVAL_SEC)
  );
  const repeat = options.repeat ?? true;
  const effectiveTotalSec =
    repeat
      ? options.totalDurationSec != null && Number.isFinite(options.totalDurationSec)
        ? Math.max(0, Math.floor(options.totalDurationSec))
        : null
      : displayDurationSec;

  const elapsedSec = Math.max(0, Math.floor(elapsedSecRaw));

  if (effectiveTotalSec !== null && elapsedSec >= effectiveTotalSec) {
    return {
      isActive: false,
      isExpired: true,
      cycleIndex: repeat ? Math.floor(effectiveTotalSec / intervalSec) : 0,
      secInInterval: 0,
      remainingDisplaySec: 0,
      remainingTotalSec: 0,
      nextAppearanceInSec: null,
      displayProgress: 0,
    };
  }

  const remainingTotalSec = effectiveTotalSec !== null ? Math.max(0, effectiveTotalSec - elapsedSec) : null;
  const cycleIndex = repeat ? Math.floor(elapsedSec / intervalSec) : 0;
  const secInInterval = repeat ? elapsedSec % intervalSec : elapsedSec;

  if (secInInterval < displayDurationSec) {
    const rawRemaining = displayDurationSec - secInInterval;
    const remainingDisplaySec =
      remainingTotalSec !== null ? Math.min(rawRemaining, remainingTotalSec) : rawRemaining;
    return {
      isActive: remainingDisplaySec > 0,
      isExpired: false,
      cycleIndex,
      secInInterval,
      remainingDisplaySec,
      remainingTotalSec,
      nextAppearanceInSec: 0,
      displayProgress: Math.max(0, Math.min(1, remainingDisplaySec / displayDurationSec)),
    };
  }

  const waitSec = intervalSec - secInInterval;
  const hasNextCycle =
    repeat && (remainingTotalSec === null || waitSec < remainingTotalSec);

  return {
    isActive: false,
    isExpired: false,
    cycleIndex,
    secInInterval,
    remainingDisplaySec: 0,
    remainingTotalSec,
    nextAppearanceInSec: hasNextCycle ? waitSec : null,
    displayProgress: 0,
  };
}

export const MIN_PROHIBITED_DURATION_MIN = 1;
export const MAX_PROHIBITED_DURATION_MIN = 120;

export const DAILY_PRAYER_META: Record<DailyPrayerKey, { en: string; hi: string; index: number }> = {
  fajr: { en: 'Fajr', hi: 'फ़ज्र', index: 0 },
  dhuhr: { en: 'Dhuhr', hi: 'ज़ोहर', index: 1 },
  asr: { en: 'Asr', hi: 'अस्र', index: 2 },
  maghrib: { en: 'Maghrib', hi: 'मग़रिब', index: 3 },
  isha: { en: 'Isha', hi: 'इशा', index: 4 },
};

export const PROHIBITED_PERIOD_ORDER: ProhibitedPeriodKey[] = ['sunrise', 'zawal', 'sunset'];

export const DEFAULT_PROHIBITED_PRAYER_TIMES: ProhibitedPrayerTimesConfig = {
  enabled: true,
  periods: {
    sunrise: {
      key: 'sunrise',
      labelEn: 'Sunrise (Tulu-e-Aftab)',
      labelHi: 'तुलू-ए-आफ़ताब (सूर्योदय)',
      enabled: true,
      startTime: '06:08',
      endTime: '06:23',
      durationMin: 15,
    },
    zawal: {
      key: 'zawal',
      labelEn: 'Zawal (Solar Noon)',
      labelHi: 'ज़वाल (दोपहर निस्फ़ुन्नहार)',
      enabled: true,
      startTime: '11:50',
      endTime: '12:05',
      durationMin: 15,
    },
    sunset: {
      key: 'sunset',
      labelEn: 'Sunset (Ghurub-e-Aftab)',
      labelHi: 'ग़ुरूब-ए-आफ़ताब (सूर्यास्त)',
      enabled: true,
      startTime: '16:46',
      endTime: '17:01',
      durationMin: 15,
    },
  },
};

function parseHHMMToMin(val: unknown, fallbackMin: number): number {
  if (typeof val !== 'string') return fallbackMin;
  const m = val.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return fallbackMin;
  const h = parseInt(m[1], 10);
  const mm = parseInt(m[2], 10);
  if (!Number.isFinite(h) || !Number.isFinite(mm) || h < 0 || h > 23 || mm < 0 || mm > 59) {
    return fallbackMin;
  }
  return h * 60 + mm;
}

function formatMinToHHMM(totalMin: number): string {
  const norm = ((Math.round(totalMin) % 1440) + 1440) % 1440;
  const h = Math.floor(norm / 60);
  const m = norm % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function clampProhibitedDuration(val: unknown, fallback = 15): number {
  const n = typeof val === 'number' ? val : typeof val === 'string' && val.trim() !== '' ? Number(val) : NaN;
  if (!Number.isFinite(n)) return fallback;
  return Math.max(MIN_PROHIBITED_DURATION_MIN, Math.min(MAX_PROHIBITED_DURATION_MIN, Math.round(n)));
}

export function normalizeProhibitedPrayerTimes(raw?: unknown): ProhibitedPrayerTimesConfig {
  const src = raw && typeof raw === 'object' ? (raw as Record<string, any>) : {};
  const rawPeriods = src.periods && typeof src.periods === 'object' ? src.periods : {};
  const enabled = typeof src.enabled === 'boolean' ? src.enabled : DEFAULT_PROHIBITED_PRAYER_TIMES.enabled;

  const periods = {} as Record<ProhibitedPeriodKey, ProhibitedPeriodConfig>;
  for (const key of PROHIBITED_PERIOD_ORDER) {
    const def = DEFAULT_PROHIBITED_PRAYER_TIMES.periods[key];
    const rp = rawPeriods[key] && typeof rawPeriods[key] === 'object' ? rawPeriods[key] : {};
    const startMin = parseHHMMToMin(rp.startTime, parseHHMMToMin(def.startTime, 0));
    const hasExplicitEnd = typeof rp.endTime === 'string' && /^\d{1,2}:\d{2}$/.test(rp.endTime.trim());
    const hasExplicitDur = typeof rp.durationMin === 'number' && Number.isFinite(rp.durationMin);

    let durationMin: number;
    let endMin: number;
    if (hasExplicitEnd) {
      endMin = parseHHMMToMin(rp.endTime, (startMin + def.durationMin) % 1440);
      const diff = (endMin - startMin + 1440) % 1440;
      durationMin = clampProhibitedDuration(diff > 0 ? diff : def.durationMin, def.durationMin);
      endMin = (startMin + durationMin) % 1440;
    } else if (hasExplicitDur) {
      durationMin = clampProhibitedDuration(rp.durationMin, def.durationMin);
      endMin = (startMin + durationMin) % 1440;
    } else {
      durationMin = def.durationMin;
      endMin = (startMin + durationMin) % 1440;
    }

    periods[key] = {
      key,
      labelEn: typeof rp.labelEn === 'string' && rp.labelEn.trim() ? rp.labelEn.trim() : def.labelEn,
      labelHi: typeof rp.labelHi === 'string' && rp.labelHi.trim() ? rp.labelHi.trim() : def.labelHi,
      enabled: typeof rp.enabled === 'boolean' ? rp.enabled : def.enabled,
      startTime: formatMinToHHMM(startMin),
      endTime: formatMinToHHMM(endMin),
      durationMin,
    };
  }

  return { enabled, periods };
}

/** Update start time while preserving configured duration (auto-shifts endTime) */
export function updateProhibitedPeriodStart(
  period: ProhibitedPeriodConfig,
  nextStartHHMM: string
): ProhibitedPeriodConfig {
  const startMin = parseHHMMToMin(nextStartHHMM, parseHHMMToMin(period.startTime, 0));
  const dur = clampProhibitedDuration(period.durationMin, 15);
  return {
    ...period,
    startTime: formatMinToHHMM(startMin),
    endTime: formatMinToHHMM((startMin + dur) % 1440),
    durationMin: dur,
  };
}

/** Update end time and automatically recalculate duration (clamped 1..120 min) */
export function updateProhibitedPeriodEnd(
  period: ProhibitedPeriodConfig,
  nextEndHHMM: string
): ProhibitedPeriodConfig {
  const startMin = parseHHMMToMin(period.startTime, 0);
  const rawEndMin = parseHHMMToMin(nextEndHHMM, (startMin + period.durationMin) % 1440);
  const diff = (rawEndMin - startMin + 1440) % 1440;
  const dur = clampProhibitedDuration(diff > 0 ? diff : MIN_PROHIBITED_DURATION_MIN, period.durationMin);
  return {
    ...period,
    endTime: formatMinToHHMM((startMin + dur) % 1440),
    durationMin: dur,
  };
}

/** Update duration (minutes) and automatically recalculate endTime from startTime */
export function updateProhibitedPeriodDuration(
  period: ProhibitedPeriodConfig,
  nextDurationMin: number
): ProhibitedPeriodConfig {
  const startMin = parseHHMMToMin(period.startTime, 0);
  const dur = clampProhibitedDuration(nextDurationMin, period.durationMin);
  return {
    ...period,
    durationMin: dur,
    endTime: formatMinToHHMM((startMin + dur) % 1440),
  };
}

export function formatLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getNextDateKey(dateKey: string): string {
  const parts = dateKey.split('-').map((n) => parseInt(n, 10));
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return dateKey;
  const dt = new Date(parts[0], parts[1] - 1, parts[2] + 1);
  return formatLocalDateKey(dt);
}

export function resolveDailyPrayerKey(prayer: MinimalPrayerScheduleItem | undefined, index: number): DailyPrayerKey | null {
  const en = String(prayer?.en || '').trim().toUpperCase();
  if (en === 'FAJR') return 'fajr';
  if (en === 'DHUHR' || en === 'ZUHR') return 'dhuhr';
  if (en === 'ASR') return 'asr';
  if (en === 'MAGHRIB') return 'maghrib';
  if (en === 'ISHA') return 'isha';
  const byIdx: DailyPrayerKey[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
  return index >= 0 && index < byIdx.length ? byIdx[index] : null;
}

function resolveEffectiveJamaatHHMM(p: MinimalPrayerScheduleItem): string {
  const offsetMin =
    typeof p.jamaatOffsetMin === 'number' && p.jamaatOffsetMin > 0
      ? p.jamaatOffsetMin
      : typeof p.jamaatOffset === 'number' && p.jamaatOffset > 0
      ? p.jamaatOffset
      : 0;
  if (offsetMin > 0) {
    return formatMinToHHMM(parseHHMMToMin(p.adhan, 0) + offsetMin);
  }
  return formatMinToHHMM(parseHHMMToMin(p.jamaat, 0));
}

export interface PrayerChangeCycleWindow {
  targetAthanEpochMs: number;
  expiresAtMs: number;
  targetDateKey: string;
}

/**
 * Compute the exact single-cycle target Athan epoch and countdown-driven expiry epoch
 * for any of the 5 daily prayers (Fajr, Dhuhr, Asr, Maghrib, Isha).
 *
 * Example (Maghrib): if changed during Maghrib/Isha, targets tomorrow's Maghrib Athan so the alert
 * appears during Isha, next day's Fajr, Dhuhr, and Asr, fires 5 pre-Athan notifications starting
 * 15m before Maghrib Athan, and expires during Asr right after the 5th pre-Athan notification.
 */
export function computePrayerChangeCycleWindow(
  prayerKey: DailyPrayerKey,
  prayers: MinimalPrayerScheduleItem[],
  changedAtDate: Date
): PrayerChangeCycleWindow {
  const meta = DAILY_PRAYER_META[prayerKey];
  const prayerItem = meta ? prayers[meta.index] : undefined;
  const adhanMin = parseHHMMToMin(prayerItem?.adhan, 0);
  const adhanH = Math.floor(adhanMin / 60);
  const adhanM = adhanMin % 60;

  const changedAtMs = changedAtDate.getTime();
  const todayTarget = new Date(
    changedAtDate.getFullYear(),
    changedAtDate.getMonth(),
    changedAtDate.getDate(),
    adhanH,
    adhanM,
    0,
    0
  );
  const todayTargetMs = todayTarget.getTime();
  const todayExpiresAtMs =
    todayTargetMs - PRAYER_CHANGE_PRE_ATHAN_EXPIRY_COUNTDOWN_SEC * 1000;

  if (changedAtMs < todayExpiresAtMs) {
    return {
      targetAthanEpochMs: todayTargetMs,
      expiresAtMs: todayExpiresAtMs,
      targetDateKey: formatLocalDateKey(todayTarget),
    };
  }

  const tomorrowTarget = new Date(
    changedAtDate.getFullYear(),
    changedAtDate.getMonth(),
    changedAtDate.getDate() + 1,
    adhanH,
    adhanM,
    0,
    0
  );
  const tomorrowTargetMs = tomorrowTarget.getTime();
  return {
    targetAthanEpochMs: tomorrowTargetMs,
    expiresAtMs: tomorrowTargetMs - PRAYER_CHANGE_PRE_ATHAN_EXPIRY_COUNTDOWN_SEC * 1000,
    targetDateKey: formatLocalDateKey(tomorrowTarget),
  };
}

export function buildPrayerChangeSignature(params: {
  prayerKey: DailyPrayerKey;
  field: 'adhan' | 'jamaat';
  oldTime: string;
  newTime: string;
  targetDateKey: string;
}): string {
  return `${params.prayerKey}:${params.field}:${params.oldTime}->${params.newTime}:${params.targetDateKey}`;
}

function toExpiredSignatureSet(
  expiredSignatures?: ReadonlySet<string> | readonly string[]
): ReadonlySet<string> | null {
  if (!expiredSignatures) return null;
  if (expiredSignatures instanceof Set) return expiredSignatures;
  if (Array.isArray(expiredSignatures)) return new Set(expiredSignatures);
  return expiredSignatures as ReadonlySet<string>;
}

/**
 * Resolve the single-cycle target Athan epoch and countdown-driven expiry epoch for a record
 * (supports both newly created records and legacy stored records without targetAthanEpochMs).
 */
export function resolveRecordCycleWindow(
  record: PrayerTimeChangeRecord,
  prayers: MinimalPrayerScheduleItem[]
): PrayerChangeCycleWindow {
  if (
    typeof record.targetAthanEpochMs === 'number' &&
    Number.isFinite(record.targetAthanEpochMs) &&
    record.targetAthanEpochMs > 0
  ) {
    const expiresAtMs =
      typeof record.expiresAtMs === 'number' && Number.isFinite(record.expiresAtMs)
        ? record.expiresAtMs
        : record.targetAthanEpochMs - PRAYER_CHANGE_PRE_ATHAN_EXPIRY_COUNTDOWN_SEC * 1000;
    const targetDateKey =
      record.targetDateKey || formatLocalDateKey(new Date(record.targetAthanEpochMs));
    return {
      targetAthanEpochMs: record.targetAthanEpochMs,
      expiresAtMs,
      targetDateKey,
    };
  }
  return computePrayerChangeCycleWindow(
    record.prayerKey,
    prayers,
    new Date(record.changedAtMs)
  );
}

/**
 * Compute live countdown seconds remaining until the affected prayer's Athan for this one-time cycle.
 */
export function getPrayerChangeCountdownSec(
  record: PrayerTimeChangeRecord,
  prayers: MinimalPrayerScheduleItem[],
  nowDate: Date
): number {
  const { targetAthanEpochMs } = resolveRecordCycleWindow(record, prayers);
  return Math.floor((targetAthanEpochMs - nowDate.getTime()) / 1000);
}

/**
 * Diff previous vs next 5 daily prayer schedules and generate PrayerTimeChangeRecord entries
 * for manual and automatic prayer time changes (e.g., daily Maghrib sunset adjustments).
 * Callers can suppress alerts during hydration with `isAutomaticUpdate: true`, or explicitly
 * skip unchanged auto-synced prayers with `ignoreAutoSyncedPrayers: true`.
 */
export function detectPrayerTimeChanges(
  prevPrayers: MinimalPrayerScheduleItem[],
  nextPrayers: MinimalPrayerScheduleItem[],
  nowDate: Date = new Date(),
  options: DetectPrayerTimeChangesOptions = {}
): PrayerTimeChangeRecord[] {
  const changes: PrayerTimeChangeRecord[] = [];
  if (options.isAutomaticUpdate) return changes;
  if (!Array.isArray(prevPrayers) || !Array.isArray(nextPrayers)) return changes;

  const expiredSet = toExpiredSignatureSet(options.expiredSignatures);
  const nowMs = nowDate.getTime();
  const dateKey = formatLocalDateKey(nowDate);
  const changedAtMin = nowDate.getHours() * 60 + nowDate.getMinutes();

  const count = Math.min(5, prevPrayers.length, nextPrayers.length);
  for (let i = 0; i < count; i++) {
    const prev = prevPrayers[i];
    const next = nextPrayers[i];
    if (!prev || !next) continue;
    const prayerKey = resolveDailyPrayerKey(next, i);
    if (!prayerKey) continue;

    // Only skip unchanged auto-synced shifts when a caller explicitly opts out via ignoreAutoSyncedPrayers.
    const stayedAuto = prev.auto === true && next.auto === true;
    const offsetsUnchanged =
      (prev.offset ?? null) === (next.offset ?? null) &&
      (prev.jo ?? null) === (next.jo ?? null) &&
      (prev.jamaatOffset ?? null) === (next.jamaatOffset ?? null) &&
      (prev.jamaatOffsetMin ?? null) === (next.jamaatOffsetMin ?? null);
    if (stayedAuto && offsetsUnchanged && options.ignoreAutoSyncedPrayers === true) {
      continue;
    }

    const meta = DAILY_PRAYER_META[prayerKey];
    const cycleWindow = computePrayerChangeCycleWindow(prayerKey, nextPrayers, nowDate);

    const oldAdhan = formatMinToHHMM(parseHHMMToMin(prev.adhan, 0));
    const newAdhan = formatMinToHHMM(parseHHMMToMin(next.adhan, 0));
    if (oldAdhan !== newAdhan) {
      const signature = buildPrayerChangeSignature({
        prayerKey,
        field: 'adhan',
        oldTime: oldAdhan,
        newTime: newAdhan,
        targetDateKey: cycleWindow.targetDateKey,
      });
      if (!expiredSet?.has(signature)) {
        changes.push({
          id: `${prayerKey}-adhan-${nowMs}-${newAdhan}`,
          prayerKey,
          prayerNameEn: meta.en,
          prayerNameHi: next.name || meta.hi,
          field: 'adhan',
          oldTime: oldAdhan,
          newTime: newAdhan,
          changedAtMs: nowMs,
          dateKey,
          changedAtMin,
          source: 'manual',
          targetAthanEpochMs: cycleWindow.targetAthanEpochMs,
          expiresAtMs: cycleWindow.expiresAtMs,
          targetDateKey: cycleWindow.targetDateKey,
          signature,
          expired: false,
        });
      }
    }

    const oldJamaat = resolveEffectiveJamaatHHMM(prev);
    const newJamaat = resolveEffectiveJamaatHHMM(next);
    if (oldJamaat !== newJamaat) {
      const signature = buildPrayerChangeSignature({
        prayerKey,
        field: 'jamaat',
        oldTime: oldJamaat,
        newTime: newJamaat,
        targetDateKey: cycleWindow.targetDateKey,
      });
      if (!expiredSet?.has(signature)) {
        changes.push({
          id: `${prayerKey}-jamaat-${nowMs}-${newJamaat}`,
          prayerKey,
          prayerNameEn: meta.en,
          prayerNameHi: next.name || meta.hi,
          field: 'jamaat',
          oldTime: oldJamaat,
          newTime: newJamaat,
          changedAtMs: nowMs,
          dateKey,
          changedAtMin,
          source: 'manual',
          targetAthanEpochMs: cycleWindow.targetAthanEpochMs,
          expiresAtMs: cycleWindow.expiresAtMs,
          targetDateKey: cycleWindow.targetDateKey,
          signature,
          expired: false,
        });
      }
    }
  }

  return changes;
}

/**
 * Merge newly detected changes into existing pending records, replacing any older record
 * for the exact same (prayerKey, field) so duplicate stale alerts never stack.
 */
export function mergePrayerTimeChangeRecords(
  existing: PrayerTimeChangeRecord[],
  incoming: PrayerTimeChangeRecord[]
): PrayerTimeChangeRecord[] {
  if (!incoming.length) return existing;
  const map = new Map<string, PrayerTimeChangeRecord>();
  for (const rec of existing) {
    map.set(`${rec.prayerKey}:${rec.field}`, rec);
  }
  for (const rec of incoming) {
    map.set(`${rec.prayerKey}:${rec.field}`, rec);
  }
  return Array.from(map.values()).sort((a, b) => b.changedAtMs - a.changedAtMs);
}

/**
 * Persist genuine manual prayer time changes into the TV's masjid-scoped localStorage queue
 * so edits made while TvSimulator is unmounted (e.g. Mobile Web tab or Config Studio tab)
 * immediately trigger the Time Change Alert Card when returning to Live TV.
 */
export function persistManualPrayerTimeChangesToStorage(
  masjidId: string,
  prevPrayers: MinimalPrayerScheduleItem[],
  nextPrayers: MinimalPrayerScheduleItem[],
  nowDate: Date = new Date()
): PrayerTimeChangeRecord[] {
  if (typeof window === 'undefined' || !masjidId) return [];
  const changesKey = `masjid_ambient_prayer_changes_${masjidId}`;
  const expiredKey = `masjid_expired_prayer_changes_${masjidId}`;

  let existing: PrayerTimeChangeRecord[] = [];
  let expiredSigs: string[] = [];
  try {
    const raw = localStorage.getItem(changesKey);
    const parsed = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) existing = parsed;
  } catch {
    existing = [];
  }
  try {
    const rawExpired = localStorage.getItem(expiredKey);
    const parsedExpired = rawExpired ? JSON.parse(rawExpired) : [];
    if (Array.isArray(parsedExpired)) {
      expiredSigs = parsedExpired.filter((s): s is string => typeof s === 'string');
    }
  } catch {
    expiredSigs = [];
  }

  const alignedNowDate = new Date(Math.floor(nowDate.getTime() / 1000) * 1000);
  const detected = detectPrayerTimeChanges(prevPrayers, nextPrayers, alignedNowDate, {
    isAutomaticUpdate: false,
    expiredSignatures: expiredSigs,
    ignoreAutoSyncedPrayers: false,
  });
  if (detected.length === 0) return existing;

  const merged = mergePrayerTimeChangeRecords(existing, detected);
  const { active, newlyExpired } = partitionPrayerChangesByExpiry(
    merged,
    nextPrayers,
    alignedNowDate,
    expiredSigs
  );
  if (newlyExpired.length > 0) {
    const nextExpired = Array.from(
      new Set([
        ...expiredSigs,
        ...newlyExpired
          .map((r) => r.signature)
          .filter((s): s is string => typeof s === 'string' && s.length > 0),
      ])
    ).slice(-120);
    try {
      localStorage.setItem(expiredKey, JSON.stringify(nextExpired));
    } catch {}
  }
  try {
    localStorage.setItem(changesKey, JSON.stringify(active));
  } catch {}
  return active;
}

/**
 * Countdown-Driven, One-Time Cycle Expiry Logic (applies to ALL 5 daily prayers):
 * - Automatic / non-genuine records (`source === 'auto'`) are never active.
 * - Explicitly expired records or previously completed signatures stay expired forever (no daily repetition).
 * - Expiration follows the live countdown timer to the affected prayer's single-cycle Athan:
 *   once the countdown reaches or passes the post-5th-repetition expiry point (648s before Athan,
 *   during the preceding prayer such as Asr for a Maghrib change), the record permanently expires.
 */
export function isPrayerChangeExpired(
  record: PrayerTimeChangeRecord,
  prayers: MinimalPrayerScheduleItem[],
  nowDate: Date,
  expiredSignatures?: ReadonlySet<string> | readonly string[]
): boolean {
  if (record.source === 'auto' || record.expired === true) return true;
  const meta = DAILY_PRAYER_META[record.prayerKey];
  if (!meta) return true;
  const prayerItem = prayers[meta.index];
  if (!prayerItem) return true;

  const expiredSet = toExpiredSignatureSet(expiredSignatures);
  if (expiredSet) {
    if (record.signature && expiredSet.has(record.signature)) return true;
    if (expiredSet.has(record.id)) return true;
  }

  const nowMs = nowDate.getTime();
  const { targetAthanEpochMs, expiresAtMs } = resolveRecordCycleWindow(record, prayers);
  if (nowMs >= expiresAtMs) return true;

  const countdownSec = Math.floor((targetAthanEpochMs - nowMs) / 1000);
  return countdownSec <= PRAYER_CHANGE_PRE_ATHAN_EXPIRY_COUNTDOWN_SEC;
}

export interface PrunePrayerChangesResult {
  active: PrayerTimeChangeRecord[];
  newlyExpired: PrayerTimeChangeRecord[];
}

export function partitionPrayerChangesByExpiry(
  records: PrayerTimeChangeRecord[],
  prayers: MinimalPrayerScheduleItem[],
  nowDate: Date,
  expiredSignatures?: ReadonlySet<string> | readonly string[]
): PrunePrayerChangesResult {
  const active: PrayerTimeChangeRecord[] = [];
  const newlyExpired: PrayerTimeChangeRecord[] = [];
  const nowMs = nowDate.getTime();
  for (const rec of records) {
    if (isPrayerChangeExpired(rec, prayers, nowDate, expiredSignatures)) {
      const cycle = resolveRecordCycleWindow(rec, prayers);
      const signature =
        rec.signature ??
        buildPrayerChangeSignature({
          prayerKey: rec.prayerKey,
          field: rec.field,
          oldTime: rec.oldTime,
          newTime: rec.newTime,
          targetDateKey: cycle.targetDateKey,
        });
      newlyExpired.push({
        ...rec,
        signature,
        expired: true,
        expiredAtMs: rec.expiredAtMs ?? nowMs,
      });
    } else {
      active.push(rec);
    }
  }
  return { active, newlyExpired };
}

export function pruneExpiredPrayerChanges(
  records: PrayerTimeChangeRecord[],
  prayers: MinimalPrayerScheduleItem[],
  nowDate: Date,
  expiredSignatures?: ReadonlySet<string> | readonly string[]
): PrayerTimeChangeRecord[] {
  return records.filter((rec) => !isPrayerChangeExpired(rec, prayers, nowDate, expiredSignatures));
}

/**
 * Check if `nowSec` (0..86399) falls inside any enabled prohibited prayer period.
 */
export function getActiveProhibitedPeriod(
  prohibitedConfig: ProhibitedPrayerTimesConfig | undefined,
  nowSec: number
): { period: ProhibitedPeriodConfig; elapsedSec: number; remainingSec: number } | null {
  const cfg = normalizeProhibitedPrayerTimes(prohibitedConfig);
  if (!cfg.enabled) return null;

  const normNowSec = ((Math.floor(nowSec) % 86400) + 86400) % 86400;

  for (const key of PROHIBITED_PERIOD_ORDER) {
    const period = cfg.periods[key];
    if (!period.enabled) continue;
    const startSec = parseHHMMToMin(period.startTime, 0) * 60;
    const durationSec = clampProhibitedDuration(period.durationMin, 15) * 60;
    const endSec = (startSec + durationSec) % 86400;

    let isInside = false;
    if (startSec < endSec) {
      isInside = normNowSec >= startSec && normNowSec < endSec;
    } else if (startSec > endSec) {
      // Crosses midnight
      isInside = normNowSec >= startSec || normNowSec < endSec;
    }

    if (isInside) {
      const elapsedSec = (normNowSec - startSec + 86400) % 86400;
      const remainingSec = Math.max(0, durationSec - elapsedSec);
      if (remainingSec > 0) {
        return { period, elapsedSec, remainingSec };
      }
    }
  }

  return null;
}

export interface AmbientCardScheduleInput {
  nowDate: Date;
  prayers: MinimalPrayerScheduleItem[];
  prohibitedConfig?: ProhibitedPrayerTimesConfig;
  prayerChanges: PrayerTimeChangeRecord[];
  /** Optional persisted set of already-expired change signatures so expired cycles never reactivate */
  expiredSignatures?: ReadonlySet<string> | readonly string[];
  /** Epoch ms when the most recent Active Namaz page finished (0 if none finished yet) */
  lastActiveNamazFinishedAtMs: number;
  /** True when Active Namaz, Countdown, Ramadan Active, Splash, or Settings is currently active */
  isPriorityScreenActive: boolean;
  /** Optional emulator/manual preview override (never overlaps priority screens) */
  manualPreviewKind?: AmbientCardNotificationKind;
  /** Epoch ms when manual preview started so 12s countdown & auto-close run live */
  manualPreviewStartedAtMs?: number;
}

function buildGroupedPrayerChangePayload(
  selectedPrayerKey: DailyPrayerKey,
  sourceRecords: PrayerTimeChangeRecord[],
  prayers: MinimalPrayerScheduleItem[],
  nowDate: Date,
  params: {
    triggerPhase: PrayerChangeTriggerPhase;
    cycleIndex: number;
    remainingWindowSec: number;
    remainingDisplaySec: number;
    repetitionNumber?: number;
    maxRepetitions?: number;
  }
): ActivePrayerChangePayload {
  const groupRecords = sourceRecords.filter((r) => r.prayerKey === selectedPrayerKey);
  const adhanRec = groupRecords.find((r) => r.field === 'adhan') ?? null;
  const jamaatRec = groupRecords.find((r) => r.field === 'jamaat') ?? null;
  const selectedRecord = adhanRec ?? jamaatRec ?? groupRecords[0];
  const meta = DAILY_PRAYER_META[selectedPrayerKey];
  const prayerItem = meta ? prayers[meta.index] : undefined;
  const currentAdhanTime = prayerItem
    ? formatMinToHHMM(parseHHMMToMin(prayerItem.adhan, 0))
    : adhanRec?.newTime;
  const currentJamaatTime = prayerItem
    ? resolveEffectiveJamaatHHMM(prayerItem)
    : jamaatRec?.newTime;
  const countdownToAthanSec = Math.max(
    0,
    getPrayerChangeCountdownSec(selectedRecord, prayers, nowDate)
  );

  return {
    record: selectedRecord,
    adhanChange: adhanRec
      ? { oldTime: adhanRec.oldTime, newTime: currentAdhanTime ?? adhanRec.newTime }
      : null,
    jamaatChange: jamaatRec
      ? { oldTime: jamaatRec.oldTime, newTime: currentJamaatTime ?? jamaatRec.newTime }
      : null,
    currentAdhanTime,
    currentJamaatTime,
    triggerPhase: params.triggerPhase,
    countdownToAthanSec,
    repetitionNumber: params.repetitionNumber,
    maxRepetitions: params.maxRepetitions,
    cycleIndex: params.cycleIndex,
    remainingWindowSec: params.remainingWindowSec,
    remainingDisplaySec: params.remainingDisplaySec,
  };
}

/**
 * Unified, non-overlapping Ambient Card scheduler & priority arbiter.
 * Enforces:
 * 1. Active Namaz & priority screens ALWAYS take precedence (never interrupted).
 * 2. Prohibited Prayer notifications: 12s visible every 1 min, continuously until the prohibited period ends.
 * 3. Pre-Athan Prayer Time Change notifications: starting 15 minutes (900s) before the affected
 *    prayer's Athan, 15s visible at 1-minute (60s) intervals for a total of 5 repetitions, then
 *    automatically stopping and expiring the one-time cycle based on the countdown timer.
 * 4. All-Day Prayer Time Change notifications: displays throughout the entire day at 2-minute (120s)
 *    intervals (15s visible each appearance) until expiry, while still respecting the 5-minute (300s)
 *    initial quiet buffer right after Active Namaz finishes.
 * 5. Zero overlap & zero daily repetition: once expired, a prayer time change never reactivates.
 */
export function evaluateAmbientCardState(input: AmbientCardScheduleInput): AmbientCardEvaluation {
  const {
    nowDate,
    prayers,
    prohibitedConfig,
    prayerChanges,
    expiredSignatures,
    lastActiveNamazFinishedAtMs,
    isPriorityScreenActive,
    manualPreviewKind = 'none',
    manualPreviewStartedAtMs = 0,
  } = input;

  // Priority Rule: Active Namaz / Countdown / Splash / Settings ALWAYS take priority
  if (isPriorityScreenActive) {
    return {
      open: false,
      kind: 'none',
      prayerChange: null,
      prohibited: null,
      suppressedByPriorityScreen: true,
      nextAppearanceInSec: null,
    };
  }

  const nowMs = nowDate.getTime();
  const nowSec = nowDate.getHours() * 3600 + nowDate.getMinutes() * 60 + nowDate.getSeconds();

  // Manual preview mode (from Emulator Preview buttons for instant testing)
  if (manualPreviewKind === 'reflection') {
    return {
      open: true,
      kind: 'reflection',
      prayerChange: null,
      prohibited: null,
      suppressedByPriorityScreen: false,
      nextAppearanceInSec: 0,
    };
  }
  if (manualPreviewKind === 'prohibited') {
    const elapsedPreviewSec =
      manualPreviewStartedAtMs > 0
        ? Math.max(0, Math.floor((nowMs - manualPreviewStartedAtMs) / 1000))
        : 0;
    const previewCycle = computeIntervalCycleWindow(elapsedPreviewSec, {
      displayDurationSec: AMBIENT_NOTIFICATION_DISPLAY_SEC,
      intervalSec: AMBIENT_NOTIFICATION_INTERVAL_SEC,
      repeat: false,
    });
    if (!previewCycle.isActive) {
      return {
        open: false,
        kind: 'none',
        prayerChange: null,
        prohibited: null,
        suppressedByPriorityScreen: false,
        nextAppearanceInSec: null,
      };
    }
    const normProhib = normalizeProhibitedPrayerTimes(prohibitedConfig);
    const activeNow = getActiveProhibitedPeriod(normProhib, nowSec);
    const previewPeriod =
      activeNow?.period ??
      PROHIBITED_PERIOD_ORDER.map((k) => normProhib.periods[k]).find((p) => p.enabled) ??
      normProhib.periods.zawal;
    return {
      open: true,
      kind: 'prohibited',
      prayerChange: null,
      prohibited: {
        period: previewPeriod,
        remainingPeriodSec: activeNow
          ? activeNow.remainingSec
          : Math.max(0, previewPeriod.durationMin * 60 - elapsedPreviewSec),
        remainingDisplaySec: previewCycle.remainingDisplaySec,
      },
      suppressedByPriorityScreen: false,
      nextAppearanceInSec: 0,
    };
  }
  if (manualPreviewKind === 'prayer_change') {
    const elapsedPreviewSec =
      manualPreviewStartedAtMs > 0
        ? Math.max(0, Math.floor((nowMs - manualPreviewStartedAtMs) / 1000))
        : 0;
    const previewCycle = computeIntervalCycleWindow(elapsedPreviewSec, {
      displayDurationSec: PRAYER_CHANGE_DISPLAY_SEC,
      intervalSec: AMBIENT_NOTIFICATION_INTERVAL_SEC,
      repeat: false,
    });
    if (!previewCycle.isActive) {
      return {
        open: false,
        kind: 'none',
        prayerChange: null,
        prohibited: null,
        suppressedByPriorityScreen: false,
        nextAppearanceInSec: null,
      };
    }
    const validChanges = pruneExpiredPrayerChanges(prayerChanges, prayers, nowDate, expiredSignatures);
    if (validChanges.length > 0) {
      const primary = validChanges[0];
      return {
        open: true,
        kind: 'prayer_change',
        prayerChange: buildGroupedPrayerChangePayload(
          primary.prayerKey,
          validChanges,
          prayers,
          nowDate,
          {
            triggerPhase: 'preview',
            cycleIndex: 0,
            remainingWindowSec: Math.max(0, PRAYER_CHANGE_POST_NAMAZ_DURATION_SEC - elapsedPreviewSec),
            remainingDisplaySec: previewCycle.remainingDisplaySec,
          }
        ),
        prohibited: null,
        suppressedByPriorityScreen: false,
        nextAppearanceInSec: 0,
      };
    }

    const maghribAdhanNew = formatMinToHHMM(parseHHMMToMin(prayers[3]?.adhan, 17 * 60 + 3));
    const maghribAdhanOld = formatMinToHHMM(parseHHMMToMin(maghribAdhanNew, 17 * 60 + 3) - 5);
    const maghribJamaatNew = prayers[3]
      ? resolveEffectiveJamaatHHMM(prayers[3])
      : '17:05';
    const maghribJamaatOld = formatMinToHHMM(parseHHMMToMin(maghribJamaatNew, 17 * 60 + 5) - 5);
    const previewRecord: PrayerTimeChangeRecord = {
      id: 'preview-maghrib-adhan-jamaat',
      prayerKey: 'maghrib',
      prayerNameEn: 'Maghrib',
      prayerNameHi: prayers[3]?.name || 'मग़रिब',
      field: 'adhan',
      oldTime: maghribAdhanOld,
      newTime: maghribAdhanNew,
      changedAtMs: nowMs,
      dateKey: formatLocalDateKey(nowDate),
      changedAtMin: nowDate.getHours() * 60 + nowDate.getMinutes(),
      source: 'manual',
    };
    return {
      open: true,
      kind: 'prayer_change',
      prayerChange: {
        record: previewRecord,
        adhanChange: { oldTime: maghribAdhanOld, newTime: maghribAdhanNew },
        jamaatChange: { oldTime: maghribJamaatOld, newTime: maghribJamaatNew },
        currentAdhanTime: maghribAdhanNew,
        currentJamaatTime: maghribJamaatNew,
        triggerPhase: 'preview',
        cycleIndex: 0,
        remainingWindowSec: Math.max(0, PRAYER_CHANGE_POST_NAMAZ_DURATION_SEC - elapsedPreviewSec),
        remainingDisplaySec: previewCycle.remainingDisplaySec,
      },
      prohibited: null,
      suppressedByPriorityScreen: false,
      nextAppearanceInSec: 0,
    };
  }

  let nextAppearanceInSec: number | null = null;
  const recordNextAppearance = (candidate: number | null) => {
    if (candidate === null || candidate <= 0) return;
    if (nextAppearanceInSec === null || candidate < nextAppearanceInSec) {
      nextAppearanceInSec = candidate;
    }
  };

  // 1. Prohibited Prayer Time Scheduling (12s every 1 minute, continuous until prohibited period ends)
  const activeProhibited = getActiveProhibitedPeriod(prohibitedConfig, nowSec);
  if (activeProhibited) {
    const periodTotalSec = activeProhibited.elapsedSec + activeProhibited.remainingSec;
    const prohibCycle = computeIntervalCycleWindow(activeProhibited.elapsedSec, {
      displayDurationSec: AMBIENT_NOTIFICATION_DISPLAY_SEC,
      intervalSec: AMBIENT_NOTIFICATION_INTERVAL_SEC,
      totalDurationSec: periodTotalSec,
      repeat: true,
    });
    if (prohibCycle.isActive) {
      return {
        open: true,
        kind: 'prohibited',
        prayerChange: null,
        prohibited: {
          period: activeProhibited.period,
          remainingPeriodSec: activeProhibited.remainingSec,
          remainingDisplaySec: prohibCycle.remainingDisplaySec,
        },
        suppressedByPriorityScreen: false,
        nextAppearanceInSec: 0,
      };
    }
    recordNextAppearance(prohibCycle.nextAppearanceInSec);
  }

  // Gather all genuinely active, non-expired prayer changes (countdown-driven expiry)
  const validChanges = pruneExpiredPrayerChanges(prayerChanges, prayers, nowDate, expiredSignatures);

  // 2. Pre-Athan Prayer Time Change Scheduling:
  //    - Starts 15 minutes (900s) before the affected prayer's Athan
  //    - 1-minute (60s) intervals, visible for 12s, for a total of 5 repetitions (cycleIndex 0..4)
  //    - Automatically stops after the 5th repetition and expires via countdown logic
  if (validChanges.length > 0) {
    // Group non-expired changes by prayerKey and sort soonest countdown first
    const byPrayer = new Map<DailyPrayerKey, { countdownSec: number; records: PrayerTimeChangeRecord[] }>();
    for (const rec of validChanges) {
      const countdownSec = getPrayerChangeCountdownSec(rec, prayers, nowDate);
      const entry = byPrayer.get(rec.prayerKey);
      if (!entry) {
        byPrayer.set(rec.prayerKey, { countdownSec, records: [rec] });
      } else {
        entry.records.push(rec);
        if (countdownSec < entry.countdownSec) {
          entry.countdownSec = countdownSec;
        }
      }
    }

    const sortedPrayers = Array.from(byPrayer.entries()).sort(
      (a, b) => a[1].countdownSec - b[1].countdownSec
    );

    for (const [prayerKey, entry] of sortedPrayers) {
      const { countdownSec, records } = entry;
      if (countdownSec > PRAYER_CHANGE_PRE_ATHAN_LEAD_SEC) {
        // Schedule wakeup right when the 15-minute Pre-Athan window opens
        recordNextAppearance(countdownSec - PRAYER_CHANGE_PRE_ATHAN_LEAD_SEC);
        continue;
      }

      if (countdownSec > PRAYER_CHANGE_PRE_ATHAN_EXPIRY_COUNTDOWN_SEC) {
        const preAthanElapsedSec = PRAYER_CHANGE_PRE_ATHAN_LEAD_SEC - countdownSec;
        const preAthanCycle = computeIntervalCycleWindow(preAthanElapsedSec, {
          displayDurationSec: PRAYER_CHANGE_DISPLAY_SEC,
          intervalSec: PRAYER_CHANGE_PRE_ATHAN_INTERVAL_SEC,
          totalDurationSec: PRAYER_CHANGE_PRE_ATHAN_SEQUENCE_SPAN_SEC,
          repeat: true,
        });

        if (
          !preAthanCycle.isExpired &&
          preAthanCycle.cycleIndex < PRAYER_CHANGE_PRE_ATHAN_MAX_REPS
        ) {
          if (preAthanCycle.isActive) {
            return {
              open: true,
              kind: 'prayer_change',
              prayerChange: buildGroupedPrayerChangePayload(
                prayerKey,
                records,
                prayers,
                nowDate,
                {
                  triggerPhase: 'pre_athan',
                  cycleIndex: preAthanCycle.cycleIndex,
                  repetitionNumber: preAthanCycle.cycleIndex + 1,
                  maxRepetitions: PRAYER_CHANGE_PRE_ATHAN_MAX_REPS,
                  remainingWindowSec:
                    preAthanCycle.remainingTotalSec ??
                    Math.max(0, PRAYER_CHANGE_PRE_ATHAN_SEQUENCE_SPAN_SEC - preAthanElapsedSec),
                  remainingDisplaySec: preAthanCycle.remainingDisplaySec,
                }
              ),
              prohibited: null,
              suppressedByPriorityScreen: false,
              nextAppearanceInSec: 0,
            };
          }
          recordNextAppearance(preAthanCycle.nextAppearanceInSec);
        }
      }
    }
  }

  // 3. All-Day Prayer Time Change Scheduling (2-minute intervals throughout the entire day):
  //    - Runs continuously throughout the entire day for all non-expired genuine manual prayer changes
  //      until they enter Pre-Athan (15m before Athan) and expire under the existing countdown expiry rules
  //    - Still respects the existing 5-minute (300s) initial quiet buffer right after Active Namaz finishes
  //    - Displays for 15s every 2 minutes (120s) continuously all day (no 20-minute cap)
  if (validChanges.length > 0) {
    const eligibleChanges = validChanges.filter((rec) => {
      if (rec.changedAtMs > nowMs) return false;
      // Records already inside their 15-min Pre-Athan window are governed strictly by Pre-Athan (5 reps x 1 min)
      const countdownSec = getPrayerChangeCountdownSec(rec, prayers, nowDate);
      return countdownSec > PRAYER_CHANGE_PRE_ATHAN_LEAD_SEC;
    });
    if (eligibleChanges.length > 0) {
      let elapsedForCycleSec: number | null = null;

      const latestChangedAtMs = eligibleChanges.reduce(
        (max, rec) => (rec.changedAtMs > max ? rec.changedAtMs : max),
        eligibleChanges[0].changedAtMs
      );
      const quietBufferEndMs =
        lastActiveNamazFinishedAtMs > 0
          ? lastActiveNamazFinishedAtMs + PRAYER_CHANGE_INITIAL_DELAY_SEC * 1000
          : 0;

      if (
        lastActiveNamazFinishedAtMs > 0 &&
        nowMs >= lastActiveNamazFinishedAtMs &&
        nowMs < quietBufferEndMs
      ) {
        recordNextAppearance(Math.ceil((quietBufferEndMs - nowMs) / 1000));
      } else if (
        lastActiveNamazFinishedAtMs > 0 &&
        nowMs >= quietBufferEndMs &&
        latestChangedAtMs <= quietBufferEndMs
      ) {
        elapsedForCycleSec = Math.floor((nowMs - quietBufferEndMs) / 1000);
      } else {
        elapsedForCycleSec = Math.max(0, Math.floor((nowMs - latestChangedAtMs) / 1000));
      }

      if (elapsedForCycleSec !== null) {
        const changeCycle = computeIntervalCycleWindow(elapsedForCycleSec, {
          displayDurationSec: PRAYER_CHANGE_DISPLAY_SEC,
          intervalSec: PRAYER_CHANGE_ALL_DAY_INTERVAL_SEC,
          totalDurationSec: null,
          repeat: true,
        });
        if (!changeCycle.isExpired) {
          if (changeCycle.isActive) {
            // Group companion Adhan + Jama'at changes for the same prayer into one unified alert
            const uniquePrayerKeys: DailyPrayerKey[] = [];
            for (const rec of eligibleChanges) {
              if (!uniquePrayerKeys.includes(rec.prayerKey)) {
                uniquePrayerKeys.push(rec.prayerKey);
              }
            }
            const selectedPrayerKey =
              uniquePrayerKeys[changeCycle.cycleIndex % uniquePrayerKeys.length];
            const selectedRec =
              eligibleChanges.find((r) => r.prayerKey === selectedPrayerKey) ?? eligibleChanges[0];
            const selectedCountdownSec = getPrayerChangeCountdownSec(selectedRec, prayers, nowDate);
            const remainingWindowSec = Math.max(
              0,
              selectedCountdownSec - PRAYER_CHANGE_PRE_ATHAN_EXPIRY_COUNTDOWN_SEC
            );
            return {
              open: true,
              kind: 'prayer_change',
              prayerChange: buildGroupedPrayerChangePayload(
                selectedPrayerKey,
                eligibleChanges,
                prayers,
                nowDate,
                {
                  triggerPhase: 'post_namaz',
                  cycleIndex: changeCycle.cycleIndex,
                  remainingWindowSec,
                  remainingDisplaySec: changeCycle.remainingDisplaySec,
                }
              ),
              prohibited: null,
              suppressedByPriorityScreen: false,
              nextAppearanceInSec: 0,
            };
          }
          recordNextAppearance(changeCycle.nextAppearanceInSec);
        }
      }
    }
  }

  return {
    open: false,
    kind: 'none',
    prayerChange: null,
    prohibited: null,
    suppressedByPriorityScreen: false,
    nextAppearanceInSec,
  };
}
