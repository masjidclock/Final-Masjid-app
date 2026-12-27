import {
  DEFAULT_PROHIBITED_PRAYER_TIMES,
  normalizeProhibitedPrayerTimes,
  type ProhibitedPrayerTimesConfig,
} from "./ambientCardLogic";
import {
  fetchGoogleWeather,
  GOOGLE_WEATHER_CACHE_TTL_MS,
} from "./googleWeather";
import type {
  DynamicBgMode,
  PresentationSyncMeta,
} from "../types/presentation";
import {
  DEFAULT_SEHRI_DEDUCTION_MIN,
  MIN_SEHRI_IFTAR_ADJUSTMENT_MIN,
  MAX_SEHRI_IFTAR_ADJUSTMENT_MIN,
  type RamadanDayTimings,
  type RamadanManualTimetable,
  type GeneratedRamadanRow,
  type RamadanTimetableValidation,
  type DailySehriIftarInfo,
  type RamadanCountdownType,
  type RamadanActiveKind,
  type RamadanCountdownState,
  type RamadanActivePageState,
  type RamadanScreenResolution,
  isValidStrictHHMM,
  normalizeStrictHHMM,
  strictHHMMToMinutes,
  minutesToWrappedHHMM,
  shiftHHMM,
  clampAdjustmentMinutes,
  calculateAutoSehriEnd,
  calculateAutoIftar,
  isValidIsoDate,
  addDaysToIsoDate,
  diffIsoDatesInDays,
  createDefaultRamadanManualTimetable,
  normalizeRamadanManualTimetable,
  generateRamadanScheduleRows,
  validateRamadanDayEntry,
  validateRamadanTimetable,
  updateSingleRamadanDayEntry,
  copyPreviousRamadanDayEntry,
  resolveRamadanDayForDate,
  resolveSehriIftarForDate,
  isIftarSameAsMaghribAdhan,
  isRamadanMonthActive,
  resolveRamadanSpecialScreen,
  type MobileSehriIftarPhase,
  type SehriIftarNotificationPrefs,
  DEFAULT_SEHRI_IFTAR_NOTIFICATION_PREFS,
  SEHRI_IFTAR_ADVANCE_PRESETS,
  clampAlertAdvanceMinutes,
  normalizeSehriIftarNotificationPrefs,
  type MobileCountdownCardData,
  type MobileSehriIftarState,
  formatCountdownHMS,
  computeMobileSehriIftarState,
  type DueSehriIftarAlert,
  checkDueSehriIftarAlerts,
  buildSehriIftarWeeklyNativeTriggers,
} from './sehriIftarLogic';
import {
  DEFAULT_TV_THEME_ID,
  DEFAULT_TV_THEME_OPTIONS,
  TV_THEMES,
  isValidTvThemeId,
  hasExplicitTvThemeInRawSchema,
  normalizeTvThemeId,
  normalizeTvThemeOptions,
  getTvThemeById,
  mapWmoWeatherCodeToCondition,
  resolveEffectiveWeatherCondition,
  resolveEffectiveParticleStyle,
  resolveEffectiveClockFace,
  resolveAutoPrayerTimeThemeId,
  resolveActiveTvTheme,
  type TvThemeId,
  type TvThemeDefinition,
  type TvThemeOptions,
  type TvWeatherConditionMode,
  type TvParticleMode,
  type TvClockFaceMode,
  type LocalTvThemeOverride,
} from './tvThemes';

export {
  DEFAULT_TV_THEME_ID,
  DEFAULT_TV_THEME_OPTIONS,
  TV_THEMES,
  isValidTvThemeId,
  hasExplicitTvThemeInRawSchema,
  normalizeTvThemeId,
  normalizeTvThemeOptions,
  getTvThemeById,
  mapWmoWeatherCodeToCondition,
  resolveEffectiveWeatherCondition,
  resolveEffectiveParticleStyle,
  resolveEffectiveClockFace,
  resolveAutoPrayerTimeThemeId,
  resolveActiveTvTheme,
  type TvThemeId,
  type TvThemeDefinition,
  type TvThemeOptions,
  type TvWeatherConditionMode,
  type TvParticleMode,
  type TvClockFaceMode,
};

export {
  DEFAULT_SEHRI_DEDUCTION_MIN,
  MIN_SEHRI_IFTAR_ADJUSTMENT_MIN,
  MAX_SEHRI_IFTAR_ADJUSTMENT_MIN,
  type RamadanDayTimings,
  type RamadanManualTimetable,
  type GeneratedRamadanRow,
  type RamadanTimetableValidation,
  type DailySehriIftarInfo,
  type RamadanCountdownType,
  type RamadanActiveKind,
  type RamadanCountdownState,
  type RamadanActivePageState,
  type RamadanScreenResolution,
  isValidStrictHHMM,
  normalizeStrictHHMM,
  strictHHMMToMinutes,
  minutesToWrappedHHMM,
  shiftHHMM,
  clampAdjustmentMinutes,
  calculateAutoSehriEnd,
  calculateAutoIftar,
  isValidIsoDate,
  addDaysToIsoDate,
  diffIsoDatesInDays,
  createDefaultRamadanManualTimetable,
  normalizeRamadanManualTimetable,
  generateRamadanScheduleRows,
  validateRamadanDayEntry,
  validateRamadanTimetable,
  updateSingleRamadanDayEntry,
  copyPreviousRamadanDayEntry,
  resolveRamadanDayForDate,
  resolveSehriIftarForDate,
  isIftarSameAsMaghribAdhan,
  isRamadanMonthActive,
  resolveRamadanSpecialScreen,
  type MobileSehriIftarPhase,
  type SehriIftarNotificationPrefs,
  DEFAULT_SEHRI_IFTAR_NOTIFICATION_PREFS,
  SEHRI_IFTAR_ADVANCE_PRESETS,
  clampAlertAdvanceMinutes,
  normalizeSehriIftarNotificationPrefs,
  type MobileCountdownCardData,
  type MobileSehriIftarState,
  formatCountdownHMS,
  computeMobileSehriIftarState,
  type DueSehriIftarAlert,
  checkDueSehriIftarAlerts,
  buildSehriIftarWeeklyNativeTriggers,
};

export interface PrayerTime {
  name: string;
  en: string;
  adhan: string;
  jamaat: string;
  offset?: number; // minutes from Athan to Jamaat
  auto?: boolean;  // automatic Maghrib calculation from sunset
  jo?: number;     // Maghrib Jamaat offset
  on?: boolean;
}

export interface SpecialPrayer {
  on: boolean;
  time: string;
  title: string;
}

export interface RamadanConfig {
  on: boolean;
  sehri: string;
  iftar: string;
  autoCalc?: boolean;
  rozaDayOn?: boolean;
  remainingDaysOn?: boolean;
  rozaDayOverride?: number | null;
  remainingDaysOverride?: number | null;
  sehriAdjustmentMin?: number;
  iftarAdjustmentMin?: number;
  sehriIftarUpdatedAt?: number;
  manualTimetable?: RamadanManualTimetable;
  maghribAthanTickEnabled?: boolean;
  maghribAthanTickVolume?: number;
}

export interface HijriRamadanInfo {
  day: number;
  monthIndex: number;
  monthName: string;
  year: number;
  text: string;
  isRamadan: boolean;
  autoRozaDay: number;
  autoRemainingDays: number;
}

export interface CountdownConfig {
  beforeAthanShow: number; // default 20 mins: when next prayer is 20m away, display Athan time
  athanCountdown: number;  // default 3 mins: start countdown 3m before Athan
  jamaatCountdown: number; // default 3 mins: start countdown 3m before Jamaat
}

export interface ActiveNamazDuration {
  fajr: number;
  dhuhr: number;
  asr: number;
  maghrib: number;
  isha: number;
  jumuah: number;
}

export interface LocationConfig {
  country: string;
  state: string;
  city: string;
  lat: number;
  lng: number;
  sunriseOffsetMin: number;
  sunsetOffsetMin: number;
}

export interface ApiConfig {
  prayer: string;
  method: string;
  school: string;
  sun: string;
  weather: string;
}

export interface WeatherData {
  temp: number;
  humidity: number;
  apparentTemp: number;
  windSpeed: number;
  precipitation: number;
  weatherCode: number;
  icon: string;
  source?: "google" | "open-meteo";
  conditionType?: string;
  conditionText?: string;
  iconBaseUri?: string;
  isDaytime?: boolean;
}

export interface NoticeItem {
  icon: string;
  title: string;
  text: string;
}

export interface PrayerTickVolumes {
  fajr: number;
  dhuhr: number;
  asr: number;
  maghrib: number;
  isha: number;
  jumuah: number;
}

export const DEFAULT_TICK_VOLUMES: PrayerTickVolumes = {
  fajr: 5,
  dhuhr: 8,
  asr: 8,
  maghrib: 8,
  isha: 8,
  jumuah: 15,
};

export type AppLanguage = 'en' | 'hi';

export const LANGUAGE_STORAGE_KEY = 'masjid_app_language_v1';

export function normalizeLanguage(val: unknown): AppLanguage {
  if (typeof val === 'string') {
    const clean = val.trim().toLowerCase();
    if (clean === 'hi' || clean === 'hindi' || clean === 'हिन्दी' || clean === 'हिंदी') {
      return 'hi';
    }
    if (clean === 'en' || clean === 'english') {
      return 'en';
    }
  }
  return 'en';
}

export function loadAppLanguage(config?: Partial<MasjidConfig> | null): AppLanguage {
  if (config && (config.language === 'en' || config.language === 'hi')) {
    return config.language;
  }
  if (typeof window !== 'undefined') {
    try {
      const bridge = (window as any).AndroidStorage;
      const bridgeLang =
        bridge && typeof bridge.getItem === 'function'
          ? bridge.getItem(LANGUAGE_STORAGE_KEY)
          : null;
      if (bridgeLang === 'en' || bridgeLang === 'hi') {
        return bridgeLang;
      }
      const stored = localStorage.getItem(LANGUAGE_STORAGE_KEY);
      if (stored === 'en' || stored === 'hi') {
        return stored;
      }
    } catch {
      // ignore storage errors
    }
  }
  return 'en';
}

export function saveAppLanguage(lang: AppLanguage): AppLanguage {
  const normalized = normalizeLanguage(lang);
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, normalized);
    } catch {
      // ignore storage errors
    }
    try {
      const bridge = (window as any).AndroidStorage;
      if (bridge && typeof bridge.setItem === 'function') {
        bridge.setItem(LANGUAGE_STORAGE_KEY, normalized);
      }
    } catch {
      // ignore bridge errors
    }
  }
  return normalized;
}

export interface MasjidConfig {
  masjid: string;
  masjidSub: string;
  masjidAddr: string;
  masjidShort: string;
  sunrise: string;
  sunset: string;
  sunriseOffsetMin: number;
  sunsetOffsetMin: number;
  prayerMinutes: number;
  countdownMinutes: number;
  hijriOffset: number;
  lat: number;
  lon: number;
  tempFallback: number;
  prayers: PrayerTime[];
  jumah: PrayerTime;
  sp: {
    fitr: SpecialPrayer;
    adha: SpecialPrayer;
    tar: SpecialPrayer;
  };
  ram: RamadanConfig;
  cd: CountdownConfig;
  loc: LocationConfig;
  api: ApiConfig;
  dur: ActiveNamazDuration;
  announcements: NoticeItem[];
  annText: string;
  annEnabled: boolean;
  annSpeed?: number;
  uiScale: number;
  tickVolume?: number;
  tickVolumes: PrayerTickVolumes;
  mobilePin?: string;
  language?: AppLanguage;
  tvTheme?: TvThemeId;
  tvThemeOptions?: TvThemeOptions;
  prohibitedPrayerTimes?: ProhibitedPrayerTimesConfig;
  bgMode?: DynamicBgMode;
  presentationMeta?: PresentationSyncMeta;
}

export const MIN_ANN_SPEED = 1;
export const MAX_ANN_SPEED = 10;
export const DEFAULT_ANN_SPEED = 5;

export function normalizeAnnSpeed(val: unknown): number {
  if (typeof val === "number" && Number.isFinite(val)) {
    return Math.max(MIN_ANN_SPEED, Math.min(MAX_ANN_SPEED, Math.round(val)));
  }
  if (typeof val === "string" && val.trim() !== "") {
    const parsed = Number(val);
    if (Number.isFinite(parsed)) {
      return Math.max(MIN_ANN_SPEED, Math.min(MAX_ANN_SPEED, Math.round(parsed)));
    }
  }
  return DEFAULT_ANN_SPEED;
}

export function getMarqueeCharsPerSec(speed: unknown): number {
  const s = normalizeAnnSpeed(speed);
  return Number((3 + s * 1.2).toFixed(2));
}

export function clampTickVolumePercent(val: unknown, fallback: number): number {
  if (typeof val === "number" && !Number.isNaN(val)) {
    return Math.max(0, Math.min(100, Math.round(val)));
  }
  if (typeof val === "string" && val.trim() !== "") {
    const parsed = Number(val);
    if (!Number.isNaN(parsed)) {
      return Math.max(0, Math.min(100, Math.round(parsed)));
    }
  }
  return fallback;
}

export function normalizeTickVolumes(raw?: any): PrayerTickVolumes {
  const src = raw && typeof raw === "object" ? raw : {};
  return {
    fajr: clampTickVolumePercent(src.fajr, DEFAULT_TICK_VOLUMES.fajr),
    dhuhr: clampTickVolumePercent(src.dhuhr, DEFAULT_TICK_VOLUMES.dhuhr),
    asr: clampTickVolumePercent(src.asr, DEFAULT_TICK_VOLUMES.asr),
    maghrib: clampTickVolumePercent(src.maghrib, DEFAULT_TICK_VOLUMES.maghrib),
    isha: clampTickVolumePercent(src.isha, DEFAULT_TICK_VOLUMES.isha),
    jumuah: clampTickVolumePercent(src.jumuah, DEFAULT_TICK_VOLUMES.jumuah),
  };
}

export const DEFAULT_RAMADAN_MAGHRIB_ATHAN_TICK_ENABLED = true;
export const DEFAULT_RAMADAN_MAGHRIB_ATHAN_TICK_VOLUME = 50;

export function normalizeRamadanMaghribAthanTickSettings(
  ram?: Partial<RamadanConfig> | Record<string, any> | null
): { enabled: boolean; volume: number } {
  const src: Record<string, any> =
    ram && typeof ram === "object" ? (ram as Record<string, any>) : {};
  const rawEnabled =
    src.maghribAthanTickEnabled !== undefined
      ? src.maghribAthanTickEnabled
      : src.maghribTickOn;
  const enabled =
    rawEnabled === undefined || rawEnabled === null
      ? DEFAULT_RAMADAN_MAGHRIB_ATHAN_TICK_ENABLED
      : Boolean(rawEnabled);
  const rawVolume =
    src.maghribAthanTickVolume !== undefined
      ? src.maghribAthanTickVolume
      : src.maghribTickVol;
  const volume = clampTickVolumePercent(
    rawVolume,
    DEFAULT_RAMADAN_MAGHRIB_ATHAN_TICK_VOLUME
  );
  return { enabled, volume };
}

export function getPrayerTickVolumePercent(
  config: MasjidConfig,
  prayerEn?: string,
  isJumahActiveFriday?: boolean
): number {
  const vols = normalizeTickVolumes(config?.tickVolumes);
  const key = String(prayerEn || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z]/g, "");
  if (key === "JUMUAH" || key === "JUMAH" || key === "FRIDAY") {
    return vols.jumuah;
  }
  if (key === "FAJR") {
    return vols.fajr;
  }
  if (key === "DHUHR" || key === "ZUHR") {
    return isJumahActiveFriday ? vols.jumuah : vols.dhuhr;
  }
  if (key === "ASR") {
    return vols.asr;
  }
  if (key === "MAGHRIB") {
    return vols.maghrib;
  }
  if (key === "ISHA") {
    return vols.isha;
  }
  return vols.fajr;
}

export interface CountdownTickVolumeParams {
  config: MasjidConfig;
  prayerEn?: string;
  isJumahActiveFriday?: boolean;
  countdownType?: string;
  isRamadanActive?: boolean;
}

/**
 * Resolves the active 1Hz last-minute tick-tick volume (0-100%).
 * During Ramadan, Maghrib Athan (including unified Ramadan Iftar & Maghrib Athan countdown
 * or standalone Maghrib Athan countdown) uses the independent Ramadan Maghrib Athan
 * Last-Minute Tick-Tick Alert setting rather than regular prayer tickVolumes.
 * Maghrib Jama'at, Sehri, and non-Ramadan Maghrib Athan continue using regular tickVolumes.
 */
export function resolveCountdownTickVolumePercent({
  config,
  prayerEn,
  isJumahActiveFriday,
  countdownType,
  isRamadanActive,
}: CountdownTickVolumeParams): number {
  const typeUpper = String(countdownType || "").trim().toUpperCase();
  const prayerUpper = String(prayerEn || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z]/g, "");

  const isRamadanMaghribAthanCountdown =
    typeUpper === "IFTAR_MAGHRIB" ||
    (Boolean(isRamadanActive) && typeUpper === "ATHAN" && prayerUpper === "MAGHRIB");

  if (isRamadanMaghribAthanCountdown) {
    const { enabled, volume } = normalizeRamadanMaghribAthanTickSettings(config?.ram);
    return enabled ? volume : 0;
  }

  if (typeUpper === "SEHRI") {
    return getPrayerTickVolumePercent(config, "FAJR", isJumahActiveFriday);
  }
  if (typeUpper === "IFTAR") {
    return getPrayerTickVolumePercent(config, "MAGHRIB", isJumahActiveFriday);
  }
  return getPrayerTickVolumePercent(config, prayerEn, isJumahActiveFriday);
}

/** Convert minutes from midnight to "HH:mm" */
export function minToHHMM(m: number): string {
  const norm = ((m % 1440) + 1440) % 1440;
  const h = Math.floor(norm / 60);
  const mm = norm % 60;
  return `${h.toString().padStart(2, '0')}:${mm.toString().padStart(2, '0')}`;
}

/** Convert "HH:mm" to minutes from midnight */
export function toMin(s: string): number {
  if (!s) return 0;
  const parts = s.split(":");
  const h = parseInt(parts[0], 10) || 0;
  const m = parseInt(parts[1], 10) || 0;
  return h * 60 + m;
}

/** "15:47" -> { time: "03:47", period: "PM" } */
export function fmt12(s: string): { time: string; period: string } {
  const m = toMin(s);
  const h = Math.floor(m / 60);
  const mm = m % 60;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const formattedTime = `${h12.toString().padStart(2, "0")}:${mm.toString().padStart(2, "0")}`;
  const period = h >= 12 ? "PM" : "AM";
  return { time: formattedTime, period };
}

/** Seconds remaining until target "HH:mm" time from given current seconds */
export function untilSeconds(targetHHmm: string, nowSec: number): number {
  let diff = toMin(targetHHmm) * 60 - nowSec;
  if (diff <= 0) diff += 86400;
  return diff;
}

/** Format seconds into "HH:MM:SS" */
export function formatSecondsToHMS(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${r.toString().padStart(2, '0')}`;
}

/** Return the effective Jamaat time in minutes (0..1439) for a prayer */
export function getEffectiveJamaatMin(p: PrayerTime): number {
  const athanMin = toMin(p.adhan);
  const offsetSec = getJamaatOffsetSeconds(p);
  return offsetSec > 0 ? (athanMin + Math.round(offsetSec / 60)) % 1440 : toMin(p.jamaat);
}

/**
 * Compute current active prayer index (`मौजूदा`, or `-1` when no prayer is active on the bottom cards)
 * and next prayer index (`अगली`, Gold highlight).
 * - `nextIndex` (`अगली`): The first prayer whose effective Jamaat time (`getEffectiveJamaatMin`) is still upcoming.
 * - `currentIndex` (`मौजूदा`): The most recently prayed Jamaat (`prevIdx`), ONLY while that prayer's
 *   Waqt is still active:
 *   1. Fajr (`index 0`) ends strictly before Sunrise (`sunriseHHMM`) — after Sunrise (`nowMin >= sunriseMin`),
 *      Fajr is NEVER `मौजूदा` (`currentIndex = -1`).
 *   2. Any prayer `prevIdx` ends as soon as its Waqt ends / the next prayer's Waqt or Athan starts
 *      (when the Top Right Waqt card already transitions to `मौजूदा` for the next prayer), so two different
 *      prayers never conflict with `मौजूदा` at the same time.
 * - Replaces Dhuhr with Jumu'ah (`जुम्मा`) at index 1 on Fridays.
 */
export function getPrayerIndices(
  prayers: PrayerTime[],
  nowMin: number,
  isFriday: boolean = false,
  jumah?: PrayerTime,
  sunriseHHMM: string = DEFAULT_API_TIMINGS.Sunrise,
  sunsetHHMM?: string,
  alAdhanTimings?: Record<string, string> | null
): { currentIndex: number; nextIndex: number } {
  const effectivePrayers =
    isFriday && jumah && jumah.on !== false
      ? prayers.map((p, idx) => (idx === 1 || p.en === 'DHUHR' ? jumah : p))
      : prayers;

  const n = effectivePrayers.length;
  if (n === 0) return { currentIndex: -1, nextIndex: 0 };

  // Find the last prayer whose Jamaat has already started/passed today
  let lastJamaatIndex = -1;
  for (let i = 0; i < n; i++) {
    if (getEffectiveJamaatMin(effectivePrayers[i]) <= nowMin) {
      lastJamaatIndex = i;
    }
  }

  const prevIdx = lastJamaatIndex >= 0 ? lastJamaatIndex : n - 1;
  const nextIndex = (prevIdx + 1) % n;

  const t = alAdhanTimings || {};
  const sunriseMin = toMin(cleanApiHHMM(sunriseHHMM || t.Sunrise, DEFAULT_API_TIMINGS.Sunrise));
  const sunsetMin = sunsetHHMM
    ? toMin(cleanApiHHMM(sunsetHHMM, DEFAULT_API_TIMINGS.Sunset))
    : t.Sunset
    ? toMin(cleanApiHHMM(t.Sunset, DEFAULT_API_TIMINGS.Sunset))
    : toMin(effectivePrayers[3]?.adhan || DEFAULT_API_TIMINGS.Sunset);

  // Determine when each prayer's Waqt / active window ends (or when the next prayer's Waqt/Athan starts)
  let currentIndex = prevIdx;

  if (prevIdx === 0) {
    // Fajr time ends strictly before Sunrise!
    const fajrJamaatMin = getEffectiveJamaatMin(effectivePrayers[0]);
    const effectiveSunriseMin = sunriseMin > fajrJamaatMin ? sunriseMin : toMin(effectivePrayers[1]?.adhan || '11:37');
    if (nowMin < fajrJamaatMin || nowMin >= effectiveSunriseMin) {
      currentIndex = -1;
    }
  } else if (prevIdx === 1) {
    // Dhuhr / Jumu'ah ends when Asr Waqt or Asr Athan starts
    const asrAdhanMin = toMin(effectivePrayers[2]?.adhan || DEFAULT_API_TIMINGS.Asr);
    const apiAsrMin = t.Asr ? toMin(cleanApiHHMM(t.Asr, effectivePrayers[2]?.adhan || DEFAULT_API_TIMINGS.Asr)) : asrAdhanMin;
    const dhuhrEndMin = Math.min(asrAdhanMin, apiAsrMin);
    if (nowMin >= dhuhrEndMin) {
      currentIndex = -1;
    }
  } else if (prevIdx === 2) {
    // Asr ends at Sunset or Maghrib Athan
    const maghribAdhanMin = toMin(effectivePrayers[3]?.adhan || DEFAULT_API_TIMINGS.Maghrib);
    const asrEndMin = Math.min(sunsetMin, maghribAdhanMin);
    if (nowMin >= asrEndMin) {
      currentIndex = -1;
    }
  } else if (prevIdx === 3) {
    // Maghrib ends when Isha Waqt or Isha Athan starts
    const ishaAdhanMin = toMin(effectivePrayers[4]?.adhan || DEFAULT_API_TIMINGS.Isha);
    const apiIshaMin = t.Isha ? toMin(cleanApiHHMM(t.Isha, effectivePrayers[4]?.adhan || DEFAULT_API_TIMINGS.Isha)) : ishaAdhanMin;
    const maghribEndMin = Math.min(ishaAdhanMin, apiIshaMin);
    if (nowMin >= maghribEndMin) {
      currentIndex = -1;
    }
  } else if (prevIdx === 4) {
    // Isha wraps across midnight and ends when Fajr Waqt or Fajr Athan starts in the morning
    const ishaJamaatMin = getEffectiveJamaatMin(effectivePrayers[4]);
    const fajrAdhanMin = toMin(effectivePrayers[0]?.adhan || DEFAULT_API_TIMINGS.Fajr);
    const apiFajrMin = t.Fajr ? toMin(cleanApiHHMM(t.Fajr, effectivePrayers[0]?.adhan || DEFAULT_API_TIMINGS.Fajr)) : fajrAdhanMin;
    const fajrStartMin = Math.min(fajrAdhanMin, apiFajrMin);
    if (nowMin < ishaJamaatMin && nowMin >= fajrStartMin) {
      currentIndex = -1;
    }
  }

  return { currentIndex, nextIndex };
}

export interface ActiveNamazState {
  prayer: PrayerTime;
  remaining: number;
  durationSec: number;
}

/** Detect which prayer's Jamaat is currently in progress (Active Namaz window) */
export function getActiveNamaz(
  prayers: PrayerTime[],
  jumah: PrayerTime,
  dur: ActiveNamazDuration,
  nowSec: number,
  isFriday: boolean
): ActiveNamazState | null {
  const useJumah = isFriday && jumah && jumah.on !== false;
  const prayerList = useJumah
    ? prayers.map((p, idx) => (idx === 1 || p.en === 'DHUHR' ? jumah : p))
    : prayers;

  const durKeys: (keyof ActiveNamazDuration)[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

  for (let i = 0; i < prayerList.length; i++) {
    const p = prayerList[i];
    if (p.on === false) continue;
    const key =
      useJumah && (i === 1 || p.en === 'JUMUAH' || p.en === 'DHUHR')
        ? 'jumuah'
        : durKeys[i] || 'dhuhr';
    const durationMin = dur[key] ?? 5;
    const durationSec = durationMin * 60;
    const elapsed = (nowSec - toMin(p.jamaat) * 60 + 86400) % 86400;
    // Start active screen 2 seconds after Jamaat hits 00:00 so 00:00 is clearly displayed and the bell chime plays on the Countdown screen
    if (elapsed >= 2 && elapsed <= durationSec) {
      return {
        prayer: p,
        remaining: durationSec - elapsed + 1,
        durationSec,
      };
    }
  }
  return null;
}

/** Return the configured Jamaat Offset (After Athan) in seconds for a prayer */
export function getJamaatOffsetSeconds(p: PrayerTime): number {
  const athanMin = toMin(p.adhan);
  const jamaatMin = toMin(p.jamaat);
  const scheduleDiffMin = (jamaatMin - athanMin + 1440) % 1440;
  if (p.en === 'MAGHRIB') {
    const joMin = typeof p.jo === 'number' && p.jo > 0 ? p.jo : scheduleDiffMin;
    return joMin * 60;
  }
  const offMin = typeof p.offset === 'number' && p.offset > 0 ? p.offset : scheduleDiffMin;
  return offMin * 60;
}

export interface NaturalCountdownState {
  prayer: PrayerTime;
  type: 'ATHAN' | 'JAMAAT';
  remainingSecs: number;
  spanSecs: number;
}

/**
 * Compute the active Athan or Jamaat countdown state at `nowSec`.
 * - Athan countdown runs for the full `cd.athanCountdown * 60` (e.g. 3 minutes).
 * - Jamaat countdown uses the configured Jamaat Offset (After Athan) independently when
 *   that offset is smaller than `cd.jamaatCountdown` (e.g. when Jamaat countdown is set to
 *   3 minutes and Jamaat Offset After Athan is set to 2 minutes, Athan countdown remains
 *   exactly 3 minutes, while Jamaat countdown starts from 2 minutes and counts down to 00:00
 *   without inheriting Athan countdown duration or waiting for an Athan hold).
 */
export function getNaturalCountdown(
  prayers: PrayerTime[],
  jumah: PrayerTime,
  cd: CountdownConfig,
  nowSec: number,
  isFriday: boolean,
  hasActiveNamaz: boolean
): NaturalCountdownState | null {
  if (hasActiveNamaz) return null;
  const athanLeadSec = cd.athanCountdown * 60;
  const jamaatLeadSec = cd.jamaatCountdown * 60;

  const useJumah = isFriday && jumah && jumah.on !== false;
  const prayerList = useJumah
    ? prayers.map((p, idx) => (idx === 1 || p.en === 'DHUHR' ? jumah : p))
    : prayers;

  let bestMatch: NaturalCountdownState | null = null;

  for (const p of prayerList) {
    if (p.on === false) continue;
    const athanSec = toMin(p.adhan) * 60;
    const configuredOffsetSec = getJamaatOffsetSeconds(p);
    const jamaatSec =
      configuredOffsetSec > 0
        ? (athanSec + configuredOffsetSec) % 86400
        : toMin(p.jamaat) * 60;
    const effectiveJamaatLeadSec =
      configuredOffsetSec > 0
        ? Math.min(jamaatLeadSec, configuredOffsetSec)
        : jamaatLeadSec;

    const diffA = (athanSec - nowSec + 86400) % 86400;
    const elapsedA = (nowSec - athanSec + 86400) % 86400;
    const diffJ = (jamaatSec - nowSec + 86400) % 86400;
    const elapsedJ = (nowSec - jamaatSec + 86400) % 86400;

    // Hold JAMAAT at 00:00 for 1-2 seconds when Jamaat hits 00:00 before Active Namaz starts
    if (elapsedJ === 0 || elapsedJ === 1) {
      return { prayer: p, type: 'JAMAAT', remainingSecs: 0, spanSecs: effectiveJamaatLeadSec };
    }

    // Jamaat countdown: starts immediately at effectiveJamaatLeadSec (e.g. 02:00 when offset is 2m)
    // and continues down to 00:00 without waiting for Athan post-zero hold
    if (diffJ > 0 && diffJ <= effectiveJamaatLeadSec && (diffA === 0 || diffA > diffJ)) {
      if (!bestMatch || diffJ < bestMatch.remainingSecs) {
        bestMatch = {
          prayer: p,
          type: 'JAMAAT',
          remainingSecs: diffJ,
          spanSecs: effectiveJamaatLeadSec,
        };
      }
      continue;
    }

    // Hold ATHAN at 00:00 for 1-2 seconds when Athan hits 00:00 (when Jamaat countdown is not yet active)
    if (elapsedA === 0 || elapsedA === 1) {
      return { prayer: p, type: 'ATHAN', remainingSecs: 0, spanSecs: athanLeadSec };
    }

    // Athan countdown: runs for full athanLeadSec (e.g. 03:00 down to 00:00) before Athan
    if (diffA > 0 && diffA <= athanLeadSec) {
      if (!bestMatch || diffA < bestMatch.remainingSecs) {
        bestMatch = {
          prayer: p,
          type: 'ATHAN',
          remainingSecs: diffA,
          spanSecs: athanLeadSec,
        };
      }
    }
  }
  return bestMatch;
}


/** Weather emoji lookup matching Kotlin wxEmoji() */
export function getWxEmoji(code: number): string {
  if (code === 0) return "☀️";
  if (code === 1) return "🌤️";
  if (code === 2) return "⛅";
  if (code === 3) return "☁️";
  if (code === 45 || code === 48) return "🌫️";
  if (code >= 51 && code <= 57) return "🌦️";
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return "🌧️";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "❄️";
  if (code >= 95) return "⛈️";
  return "☁️";
}

export function formatHindiRoza(day: number): string {
  const d = Math.max(1, Math.min(30, Math.round(day)));
  if (d === 1 || d === 21) return `${d}st रोज़ा`;
  if (d === 2 || d === 22) return `${d}nd रोज़ा`;
  if (d === 3 || d === 23) return `${d}rd रोज़ा`;
  return `${d}th रोज़ा`;
}

export function computeHijriAndRamadan(
  date: Date,
  hijriOffset: number = 0,
  alAdhanHijri?: any
): HijriRamadanInfo {
  const months = [
    "Muharram",
    "Safar",
    "Rabi al-Awwal",
    "Rabi al-Thani",
    "Jumada al-Awwal",
    "Jumada al-Thani",
    "Rajab",
    "Shaban",
    "Ramadan",
    "Shawwal",
    "Dhu al-Qadah",
    "Dhu al-Hijjah"
  ];

  const utcMs = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate() + hijriOffset);
  const jd = Math.floor(utcMs / 86400000) + 2440588;
  const l = jd - 1948440 + 10632;
  const n = Math.floor((l - 1) / 10631);
  const l2 = l - 10631 * n + 354;
  const j =
    Math.floor((10985 - l2) / 5316) * Math.floor((50 * l2) / 17719) +
    Math.floor(l2 / 5670) * Math.floor((43 * l2) / 15238);
  const l3 =
    l2 -
    Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
    Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
    29;
  const rawM = Math.floor((24 * l3) / 709); // 1..12
  let mIdx = Math.max(0, Math.min(11, rawM - 1));
  let d = Math.max(1, Math.min(30, l3 - Math.floor((709 * rawM) / 24)));
  let y = 30 * n + j - 30;
  let monthName = months[mIdx] || "Muharram";

  const expectedGregDate = `${String(date.getDate()).padStart(2, "0")}-${String(
    date.getMonth() + 1
  ).padStart(2, "0")}-${date.getFullYear()}`;
  const isFreshApiHijri =
    alAdhanHijri &&
    (!alAdhanHijri.gregorianDate || alAdhanHijri.gregorianDate === expectedGregDate);

  if (isFreshApiHijri) {
    const apiDay = parseInt(alAdhanHijri.day, 10);
    const apiMonthNum = alAdhanHijri.month?.number
      ? parseInt(alAdhanHijri.month.number, 10)
      : mIdx + 1;
    const apiYear = parseInt(alAdhanHijri.year, 10) || y;
    if (!isNaN(apiDay) && apiDay >= 1 && apiDay <= 30) {
      let adjDay = apiDay + hijriOffset;
      let adjMonthIdx = Math.max(0, Math.min(11, apiMonthNum - 1));
      let adjYear = apiYear;
      const monthLen = (m: number) => (m % 2 === 0 ? 30 : 29);
      if (adjDay < 1) {
        adjMonthIdx -= 1;
        if (adjMonthIdx < 0) {
          adjMonthIdx = 11;
          adjYear -= 1;
        }
        adjDay += monthLen(adjMonthIdx);
      } else if (adjDay > monthLen(adjMonthIdx)) {
        adjDay -= monthLen(adjMonthIdx);
        adjMonthIdx += 1;
        if (adjMonthIdx > 11) {
          adjMonthIdx = 0;
          adjYear += 1;
        }
      }
      d = adjDay;
      mIdx = adjMonthIdx;
      y = adjYear;
      monthName = months[mIdx] || "Muharram";
    }
  }

  const isRamadan = mIdx === 8;
  const autoRozaDay = Math.max(1, Math.min(30, d));

  let autoRemainingDays: number;
  if (isRamadan) {
    autoRemainingDays = Math.max(0, 30 - d);
  } else {
    const monthLen = (m: number) => (m % 2 === 0 ? 30 : 29);
    let rem = Math.max(1, monthLen(mIdx) - d + 1);
    let curM = (mIdx + 1) % 12;
    while (curM !== 8) {
      rem += monthLen(curM);
      curM = (curM + 1) % 12;
    }
    autoRemainingDays = rem;
  }

  return {
    day: d,
    monthIndex: mIdx,
    monthName,
    year: y,
    text: `${d} ${monthName} ${y} AH`,
    isRamadan,
    autoRozaDay,
    autoRemainingDays
  };
}

export const STORAGE_KEY = "masjid-settings-v1";

export const defaultConfig: MasjidConfig = {
  masjid: "Jama Masjid Kodwatand, Lalpania",
  masjidSub: "Lalpania",
  masjidAddr: "Kodwatand, Lalpania, Bokaro, Jharkhand, India",
  masjidShort: "Jama Masjid Kodwatand",
  sunrise: "05:48",
  sunset: "17:12",
  sunriseOffsetMin: 0,
  sunsetOffsetMin: 2,
  prayerMinutes: 10,
  countdownMinutes: 15,
  hijriOffset: 0,
  lat: 23.741521,
  lon: 85.745422,
  tempFallback: 21,
  prayers: [
    { name: "फ़ज्र", en: "FAJR", adhan: "04:27", jamaat: "04:57", offset: 30, on: true },
    { name: "ज़ोहर", en: "DHUHR", adhan: "11:36", jamaat: "11:51", offset: 15, on: true },
    { name: "अस्र", en: "ASR", adhan: "15:46", jamaat: "15:53", offset: 7, on: true },
    { name: "मग़रिब", en: "MAGHRIB", adhan: "17:14", jamaat: "17:16", offset: 2, auto: true, jo: 2, on: true },
    { name: "इशा", en: "ISHA", adhan: "19:16", jamaat: "19:18", offset: 2, on: true }
  ],
  jumah: { name: "जुम्मा", en: "JUMUAH", adhan: "12:45", jamaat: "13:15", offset: 30, on: true },
  sp: {
    fitr: { on: false, time: "07:30", title: "Eid-ul-Fitr" },
    adha: { on: false, time: "07:30", title: "Eid-ul-Adha" },
    tar: { on: false, time: "20:00", title: "Taraweeh" }
  },
  ram: {
    on: false,
    sehri: "04:41",
    iftar: "17:14",
    autoCalc: true,
    rozaDayOn: false,
    remainingDaysOn: true,
    rozaDayOverride: 17,
    remainingDaysOverride: 163,
    sehriAdjustmentMin: 0,
    iftarAdjustmentMin: 0,
    sehriIftarUpdatedAt: 0,
    manualTimetable: createDefaultRamadanManualTimetable(),
    maghribAthanTickEnabled: DEFAULT_RAMADAN_MAGHRIB_ATHAN_TICK_ENABLED,
    maghribAthanTickVolume: DEFAULT_RAMADAN_MAGHRIB_ATHAN_TICK_VOLUME
  },
  cd: {
    beforeAthanShow: 20, // 20 mins before Athan: show Athan time
    athanCountdown: 3,   // 3 mins before Athan: start countdown
    jamaatCountdown: 3   // 3 mins before Jamaat: start countdown
  },
  loc: {
    country: "India",
    state: "Jharkhand",
    city: "Lalpania",
    lat: 23.741521,
    lng: 85.745422,
    sunriseOffsetMin: 0,
    sunsetOffsetMin: 2
  },
  api: {
    prayer: "AlAdhan (aladhan.com)",
    method: "1", // University of Islamic Sciences, Karachi
    school: "1", // Hanafi
    sun: "sunrise-sunset.org",
    weather: "Google Weather API (weather.googleapis.com)"
  },
  dur: {
    fajr: 5,
    dhuhr: 5,
    asr: 5,
    maghrib: 5,
    isha: 5,
    jumuah: 5
  },
  announcements: [
    {
      icon: "🕌",
      title: "जुम्मा के औक़ात:",
      text: "1st Khutbah 12:45 PM | 2nd Khutbah 01:45 PM. Please arrive early and park responsibly."
    },
    {
      icon: "🌙",
      title: "Quran Memorization Classes:",
      text: "Every evening after Maghrib. All children are welcome."
    }
  ],
  annText: "16/10/2026 – जुम्मा रूमाली + डब्बा: ₹3,144/- + 09/10/2026 तक कुल राशि: ₹1,36,997/- = कुल राशि: ₹1,40,141/-",
  annEnabled: true,
  annSpeed: DEFAULT_ANN_SPEED,
  uiScale: 100,
  tickVolume: 5,
  tickVolumes: {
    fajr: 5,
    dhuhr: 8,
    asr: 8,
    maghrib: 8,
    isha: 8,
    jumuah: 15
  },
  mobilePin: "1995",
  tvTheme: DEFAULT_TV_THEME_ID,
  tvThemeOptions: { ...DEFAULT_TV_THEME_OPTIONS },
  prohibitedPrayerTimes: normalizeProhibitedPrayerTimes(DEFAULT_PROHIBITED_PRAYER_TIMES)
};

export const MASTER_ADMIN_PIN = "1995";

/** Deep clone object */
export function clone<T>(o: T): T {
  return JSON.parse(JSON.stringify(o));
}

/** Deep merge b into a */
export function mergeConfig(a: any, b: any): any {
  for (const k in b) {
    if (b[k] && typeof b[k] === "object" && !Array.isArray(b[k]) && a[k] && typeof a[k] === "object") {
      mergeConfig(a[k], b[k]);
    } else if (b[k] !== undefined) {
      a[k] = b[k];
    }
  }
  return a;
}

export const SYNC_URL_STORAGE_KEY = "masjid-cloud-sync-url-v1";
export const SUN_RAW_CACHE_KEY = "masjid-raw-sun-cache-v1";

let memoryRawSunrise: string | null = null;
let memoryRawSunset: string | null = null;
let memoryRawSunDateKey: string | null = null;

export interface IstClockParts {
  year: number;
  month: number;
  day: number;
  weekday: number;
  hours: number;
  minutes: number;
  seconds: number;
  nowSec: number;
  dateKey: string;
  istDate: Date;
}

/** Extract exact India Standard Time (Asia/Kolkata, UTC+5:30) clock components regardless of device/OS timezone */
export function getIstClockParts(date: Date = new Date()): IstClockParts {
  const istMs = date.getTime() + 330 * 60 * 1000;
  const d = new Date(istMs);
  const year = d.getUTCFullYear();
  const month = d.getUTCMonth() + 1;
  const day = d.getUTCDate();
  const weekday = d.getUTCDay();
  const hours = d.getUTCHours();
  const minutes = d.getUTCMinutes();
  const seconds = d.getUTCSeconds();
  const nowSec = hours * 3600 + minutes * 60 + seconds;
  const dateKey = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  const istDate = new Date(year, month - 1, day, hours, minutes, seconds, d.getUTCMilliseconds());
  return {
    year,
    month,
    day,
    weekday,
    hours,
    minutes,
    seconds,
    nowSec,
    dateKey,
    istDate,
  };
}

/** Format a Date into YYYY-MM-DD in Asia/Kolkata (IST) timezone */
export function getIstDateKey(date: Date = new Date()): string {
  return getIstClockParts(date).dateKey;
}

/** NOAA astronomical sunrise/sunset calculation (IST, UTC+5:30) for offline daily auto-update */
export function computeAstronomicalSunTimes(
  lat: number = 23.741521,
  lng: number = 85.745422,
  date: Date = new Date()
): { rawSunrise: string; rawSunset: string } {
  const dateKey = getIstDateKey(date);
  const [yStr, mStr, dStr] = dateKey.split("-");
  const year = parseInt(yStr, 10) || date.getFullYear();
  const month = parseInt(mStr, 10) || date.getMonth() + 1;
  const day = parseInt(dStr, 10) || date.getDate();

  const startOfYear = Date.UTC(year, 0, 1);
  const currentUtc = Date.UTC(year, month - 1, day);
  const dayOfYear = Math.floor((currentUtc - startOfYear) / 86400000) + 1;

  const gamma = ((2 * Math.PI) / 365) * (dayOfYear - 1);
  const eqTime =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(gamma) -
      0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) -
      0.040849 * Math.sin(2 * gamma));
  const decl =
    0.006918 -
    0.399912 * Math.cos(gamma) +
    0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) +
    0.00148 * Math.sin(3 * gamma);

  const latRad = (lat * Math.PI) / 180;
  const zenithRad = (90.833 * Math.PI) / 180;
  const cosHa =
    Math.cos(zenithRad) / (Math.cos(latRad) * Math.cos(decl)) -
    Math.tan(latRad) * Math.tan(decl);
  const clampedCosHa = Math.max(-1, Math.min(1, cosHa));
  const haDeg = (Math.acos(clampedCosHa) * 180) / Math.PI;

  const utcSunriseMin = 720 - 4 * (lng + haDeg) - eqTime;
  const utcSunsetMin = 720 - 4 * (lng - haDeg) - eqTime;

  const istSunriseMin = Math.round(utcSunriseMin + 330);
  const istSunsetMin = Math.round(utcSunsetMin + 330);

  return {
    rawSunrise: minToHHMM(istSunriseMin),
    rawSunset: minToHHMM(istSunsetMin),
  };
}

/**
 * Computes exact NOAA astronomical prayer start/end timings (IST, UTC+5:30)
 * for any coordinates, date, calculation method (1-5), and school (0=Shafi, 1=Hanafi).
 * Used as a resilient fallback whenever api.aladhan.com is temporarily returning 503 or TV is offline.
 */
export function computeAstronomicalPrayerTimings(
  lat: number = 23.741521,
  lng: number = 85.745422,
  method: string = "1",
  school: string = "1",
  date: Date = new Date()
): Record<string, string> {
  const dateKey = getIstDateKey(date);
  const [yStr, mStr, dStr] = dateKey.split("-");
  const year = parseInt(yStr, 10) || date.getFullYear();
  const month = parseInt(mStr, 10) || date.getMonth() + 1;
  const day = parseInt(dStr, 10) || date.getDate();

  const startOfYear = Date.UTC(year, 0, 1);
  const currentUtc = Date.UTC(year, month - 1, day);
  const dayOfYear = Math.floor((currentUtc - startOfYear) / 86400000) + 1;

  const gamma = ((2 * Math.PI) / 365) * (dayOfYear - 1);
  const eqTime =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(gamma) -
      0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) -
      0.040849 * Math.sin(2 * gamma));
  const decl =
    0.006918 -
    0.399912 * Math.cos(gamma) +
    0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) +
    0.00148 * Math.sin(3 * gamma);

  const latRad = (lat * Math.PI) / 180;
  const solarNoonIstMin = 720 - 4 * lng - eqTime + 330;

  const hourAngleDeg = (zenithDeg: number): number => {
    const zenithRad = (zenithDeg * Math.PI) / 180;
    const denom = Math.cos(latRad) * Math.cos(decl);
    if (Math.abs(denom) < 1e-9) return 90;
    const cosHa = Math.cos(zenithRad) / denom - Math.tan(latRad) * Math.tan(decl);
    const clamped = Math.max(-1, Math.min(1, cosHa));
    return (Math.acos(clamped) * 180) / Math.PI;
  };

  // Standard calculation method angles (defaults to Method 1: University of Islamic Sciences, Karachi)
  let fajrAngle = 18;
  let ishaAngle = 18;
  let ishaMinutesAfterSunset: number | null = null;
  if (method === "2") {
    fajrAngle = 15;
    ishaAngle = 15;
  } else if (method === "3") {
    fajrAngle = 18;
    ishaAngle = 17;
  } else if (method === "4") {
    fajrAngle = 18.5;
    ishaMinutesAfterSunset = 90;
  } else if (method === "5") {
    fajrAngle = 19.5;
    ishaAngle = 17.5;
  }

  const sunHa = hourAngleDeg(90.833);
  const sunriseMin = Math.round(solarNoonIstMin - 4 * sunHa);
  const sunsetMin = Math.round(solarNoonIstMin + 4 * sunHa);
  const fajrMin = Math.round(solarNoonIstMin - 4 * hourAngleDeg(90 + fajrAngle));
  const dhuhrMin = Math.round(solarNoonIstMin + 1);

  const shadowFactor = school === "0" ? 1 : 2; // 1 = Shafi/Standard, 2 = Hanafi
  const asrAltRad = Math.atan(1 / (shadowFactor + Math.tan(Math.abs(latRad - decl))));
  const asrZenithDeg = 90 - (asrAltRad * 180) / Math.PI;
  const asrMin = Math.round(solarNoonIstMin + 4 * hourAngleDeg(asrZenithDeg));

  const maghribMin = sunsetMin;
  const ishaMin =
    ishaMinutesAfterSunset !== null
      ? sunsetMin + ishaMinutesAfterSunset
      : Math.round(solarNoonIstMin + 4 * hourAngleDeg(90 + ishaAngle));

  return {
    Fajr: minToHHMM(fajrMin),
    Sunrise: minToHHMM(sunriseMin),
    Dhuhr: minToHHMM(dhuhrMin),
    Asr: minToHHMM(asrMin),
    Sunset: minToHHMM(sunsetMin),
    Maghrib: minToHHMM(maghribMin),
    Isha: minToHHMM(ishaMin),
  };
}

/** Returns cached raw astronomical sunrise/sunset for today (before user offset), or default base times */
export function getRawSunTimes(now: Date = new Date()): {
  rawSunrise: string;
  rawSunset: string;
  hasFetched: boolean;
} {
  const todayKey = getIstDateKey(now);
  if (memoryRawSunrise && memoryRawSunset && memoryRawSunDateKey === todayKey) {
    return { rawSunrise: memoryRawSunrise, rawSunset: memoryRawSunset, hasFetched: true };
  }
  if (typeof window !== "undefined") {
    try {
      const cached = localStorage.getItem(SUN_RAW_CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (
          parsed &&
          typeof parsed.rawSunrise === "string" &&
          typeof parsed.rawSunset === "string" &&
          (!parsed.dateKey || parsed.dateKey === todayKey)
        ) {
          memoryRawSunrise = parsed.rawSunrise;
          memoryRawSunset = parsed.rawSunset;
          memoryRawSunDateKey = todayKey;
          return { rawSunrise: parsed.rawSunrise, rawSunset: parsed.rawSunset, hasFetched: true };
        }
      }
    } catch {
      // Ignore storage errors
    }
  }
  return {
    rawSunrise: defaultConfig.sunrise,
    rawSunset: minToHHMM(toMin(defaultConfig.sunset) - (defaultConfig.loc.sunsetOffsetMin || 0)),
    hasFetched: false,
  };
}

/** Persist raw astronomical sunrise/sunset for today so offset steppers and schema parsers always use today's true base */
export function setRawSunTimes(rawSunrise: string, rawSunset: string, now: Date = new Date()): void {
  if (!rawSunrise || !rawSunset) return;
  const todayKey = getIstDateKey(now);
  memoryRawSunrise = minToHHMM(toMin(rawSunrise));
  memoryRawSunset = minToHHMM(toMin(rawSunset));
  memoryRawSunDateKey = todayKey;
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(
        SUN_RAW_CACHE_KEY,
        JSON.stringify({
          rawSunrise: memoryRawSunrise,
          rawSunset: memoryRawSunset,
          dateKey: todayKey,
          updatedAt: Date.now(),
        })
      );
    } catch {
      // Ignore storage errors
    }
  }
}

/** Calculate adjusted Sunrise HH:mm from raw sunrise + sunriseOffsetMin */
export function computeAdjustedSunrise(sunriseOffsetMin: number = 0, rawSunriseOverride?: string): string {
  const base = rawSunriseOverride || getRawSunTimes().rawSunrise || defaultConfig.sunrise;
  const off = Number(sunriseOffsetMin) || 0;
  return minToHHMM(toMin(base) + off);
}

/** Calculate adjusted Sunset HH:mm from raw sunset + sunsetOffsetMin */
export function computeAdjustedSunset(sunsetOffsetMin: number = 0, rawSunsetOverride?: string): string {
  const base = rawSunsetOverride || getRawSunTimes().rawSunset;
  const off = Number(sunsetOffsetMin) || 0;
  return minToHHMM(toMin(base) + off);
}

/**
 * Recursively strips `undefined` object properties (and `undefined` array entries) from plain
 * JSON-like payloads while leaving class instances such as Firestore FieldValue / Timestamp / Date intact.
 */
export function stripUndefinedDeep<T>(value: T): T {
  if (value === null || value === undefined || typeof value !== "object") {
    return value;
  }
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  const proto = Object.getPrototypeOf(value);
  if (proto !== Object.prototype && proto !== null) {
    // Preserve Firestore sentinels (serverTimestamp(), deleteField(), Timestamp, Date, etc.)
    return value;
  }
  const out: Record<string, any> = {};
  for (const [k, v] of Object.entries(value as Record<string, any>)) {
    if (v !== undefined) {
      out[k] = stripUndefinedDeep(v);
    }
  }
  return out as T;
}

/** Convert MasjidConfig into the compact Android/Cloud raw schema (never emits undefined values) */
export function serializeConfigToRawSchema(config: MasjidConfig): Record<string, any> {
  const srOff =
    typeof config.loc?.sunriseOffsetMin === "number" && !Number.isNaN(config.loc.sunriseOffsetMin)
      ? config.loc.sunriseOffsetMin
      : typeof config.sunriseOffsetMin === "number" && !Number.isNaN(config.sunriseOffsetMin)
      ? config.sunriseOffsetMin
      : 0;
  const ssOff =
    typeof config.loc?.sunsetOffsetMin === "number" && !Number.isNaN(config.loc.sunsetOffsetMin)
      ? config.loc.sunsetOffsetMin
      : typeof config.sunsetOffsetMin === "number" && !Number.isNaN(config.sunsetOffsetMin)
      ? config.sunsetOffsetMin
      : defaultConfig.loc.sunsetOffsetMin;

  const sunCache = getRawSunTimes();
  const effectiveSunrise = sunCache.hasFetched
    ? computeAdjustedSunrise(srOff, sunCache.rawSunrise)
    : config.sunrise && (config.sunrise !== defaultConfig.sunrise || srOff === 0)
    ? config.sunrise
    : computeAdjustedSunrise(srOff);
  const effectiveSunset = sunCache.hasFetched
    ? computeAdjustedSunset(ssOff, sunCache.rawSunset)
    : config.sunset && (config.sunset !== defaultConfig.sunset || ssOff === defaultConfig.loc.sunsetOffsetMin)
    ? config.sunset
    : computeAdjustedSunset(ssOff);

  return {
    updatedAt: Date.now(),
    masjid: {
      name: config.masjid,
      sub: config.masjidSub,
      addr: config.masjidAddr,
      short: config.masjidShort
    },
    pr: {
      fajr: { on: config.prayers[0].on ? 1 : 0, t: toMin(config.prayers[0].adhan), off: config.prayers[0].offset ?? 30, j: toMin(config.prayers[0].jamaat) },
      dhuhr: { on: config.prayers[1].on ? 1 : 0, t: toMin(config.prayers[1].adhan), off: config.prayers[1].offset ?? 15, j: toMin(config.prayers[1].jamaat) },
      asr: { on: config.prayers[2].on ? 1 : 0, t: toMin(config.prayers[2].adhan), off: config.prayers[2].offset ?? 15, j: toMin(config.prayers[2].jamaat) },
      maghrib: {
        on: config.prayers[3].on ? 1 : 0,
        auto: config.prayers[3].auto ? 1 : 0,
        sunset: toMin(effectiveSunset),
        t: toMin(config.prayers[3].adhan),
        off: config.prayers[3].offset ?? 2,
        j: toMin(config.prayers[3].jamaat),
        jo: config.prayers[3].jo ?? 5
      },
      isha: { on: config.prayers[4].on ? 1 : 0, t: toMin(config.prayers[4].adhan), off: config.prayers[4].offset ?? 15, j: toMin(config.prayers[4].jamaat) }
    },
    jumuah: {
      on: config.jumah.on ? 1 : 0,
      t: toMin(config.jumah.adhan),
      off: config.jumah.offset ?? 30,
      j: toMin(config.jumah.jamaat)
    },
    sp: {
      fitr: { on: config.sp.fitr.on ? 1 : 0, t: toMin(config.sp.fitr.time) },
      adha: { on: config.sp.adha.on ? 1 : 0, t: toMin(config.sp.adha.time) },
      tar: { on: config.sp.tar.on ? 1 : 0, t: toMin(config.sp.tar.time) }
    },
    ram: (() => {
      const ramMaghribTick = normalizeRamadanMaghribAthanTickSettings(config.ram);
      return {
        on: config.ram.on ? 1 : 0,
        sehri: toMin(config.ram.sehri),
        iftar: toMin(config.ram.iftar),
        autoCalc: config.ram.autoCalc !== false ? 1 : 0,
        rozaDayOn: config.ram.rozaDayOn !== false ? 1 : 0,
        remainingDaysOn: config.ram.remainingDaysOn !== false ? 1 : 0,
        rozaDayOverride: config.ram.rozaDayOverride ?? null,
        remainingDaysOverride: config.ram.remainingDaysOverride ?? null,
        sehriAdj: clampAdjustmentMinutes(config.ram.sehriAdjustmentMin ?? 0),
        iftarAdj: clampAdjustmentMinutes(config.ram.iftarAdjustmentMin ?? 0),
        sehriIftarUpdatedAt:
          typeof config.ram.sehriIftarUpdatedAt === "number" && Number.isFinite(config.ram.sehriIftarUpdatedAt)
            ? config.ram.sehriIftarUpdatedAt
            : 0,
        maghribAthanTickEnabled: ramMaghribTick.enabled ? 1 : 0,
        maghribAthanTickVolume: ramMaghribTick.volume,
        manualTimetable: normalizeRamadanManualTimetable(config.ram.manualTimetable)
      };
    })(),
    cd: {
      athan: config.cd.athanCountdown,
      jamaat: config.cd.jamaatCountdown,
      athanCountdown: config.cd.athanCountdown,
      jamaatCountdown: config.cd.jamaatCountdown,
      beforeAthanShow: config.cd.beforeAthanShow
    },
    loc: {
      country: config.loc.country,
      state: config.loc.state,
      city: config.loc.city,
      lat: config.loc.lat,
      lng: config.loc.lng,
      sunriseOffsetMin: srOff,
      sunsetOffsetMin: ssOff,
      sunrise: toMin(effectiveSunrise),
      sunset: toMin(effectiveSunset)
    },
    hijriOffset: config.hijriOffset,
    api: config.api,
    dur: config.dur,
    ann: {
      on: config.annEnabled ? 1 : 0,
      text: config.annText,
      speed: normalizeAnnSpeed(config.annSpeed)
    },
    ui: (() => {
      const uiObj: Record<string, any> = {
        scale: config.uiScale,
        tvTheme: normalizeTvThemeId(config.tvTheme),
        tvThemeOptions: normalizeTvThemeOptions(config.tvThemeOptions),
        prohibitedPrayerTimes: normalizeProhibitedPrayerTimes(config.prohibitedPrayerTimes),
        bgMode: config.bgMode === "presentation" ? "presentation" : "auto",
        tickVolume:
          typeof config.tickVolume === "number" && !Number.isNaN(config.tickVolume)
            ? Math.max(0, Math.min(100, Math.round(config.tickVolume)))
            : normalizeTickVolumes(config.tickVolumes).fajr,
        tickVolumes: normalizeTickVolumes(config.tickVolumes),
      };
      if (config.language) {
        uiObj.lang = normalizeLanguage(config.language);
      }
      if (config.presentationMeta && typeof config.presentationMeta === "object") {
        uiObj.presentationMeta = stripUndefinedDeep(config.presentationMeta);
      }
      return uiObj;
    })(),
    bgMode: config.bgMode === "presentation" ? "presentation" : "auto",
    ...(config.presentationMeta && typeof config.presentationMeta === "object"
      ? { presentationMeta: stripUndefinedDeep(config.presentationMeta) }
      : {}),
    prohibitedPrayerTimes: normalizeProhibitedPrayerTimes(config.prohibitedPrayerTimes),
    ...(config.language ? { lang: normalizeLanguage(config.language) } : {}),
    tickVolume:
      typeof config.tickVolume === "number" && !Number.isNaN(config.tickVolume)
        ? Math.max(0, Math.min(100, Math.round(config.tickVolume)))
        : normalizeTickVolumes(config.tickVolumes).fajr,
    tickVolumes: normalizeTickVolumes(config.tickVolumes),
    pin:
      config.mobilePin && config.mobilePin !== "1234" && config.mobilePin !== "7860"
        ? config.mobilePin
        : "1995"
  };
}

/** Parse compact Android/Cloud raw schema or full MasjidConfig into a normalized MasjidConfig */
export function parseRawSchemaToConfig(parsed: any): MasjidConfig {
  const cfg = clone(defaultConfig);
  if (!parsed || typeof parsed !== "object") return cfg;

  if (parsed.masjid && typeof parsed.masjid === "object") {
    cfg.masjid = parsed.masjid.name || cfg.masjid;
    cfg.masjidSub = parsed.masjid.sub || cfg.masjidSub;
    cfg.masjidAddr = parsed.masjid.addr || cfg.masjidAddr;
    cfg.masjidShort = parsed.masjid.short || cfg.masjidShort;
  } else if (typeof parsed.masjid === "string") {
    const merged = mergeConfig(cfg, parsed) as MasjidConfig;
    const srOff =
      typeof merged.loc?.sunriseOffsetMin === "number" && !Number.isNaN(merged.loc.sunriseOffsetMin)
        ? merged.loc.sunriseOffsetMin
        : typeof merged.sunriseOffsetMin === "number" && !Number.isNaN(merged.sunriseOffsetMin)
        ? merged.sunriseOffsetMin
        : 0;
    const ssOff =
      typeof merged.loc?.sunsetOffsetMin === "number" && !Number.isNaN(merged.loc.sunsetOffsetMin)
        ? merged.loc.sunsetOffsetMin
        : typeof merged.sunsetOffsetMin === "number" && !Number.isNaN(merged.sunsetOffsetMin)
        ? merged.sunsetOffsetMin
        : defaultConfig.loc.sunsetOffsetMin;
    merged.loc.sunriseOffsetMin = srOff;
    merged.sunriseOffsetMin = srOff;
    merged.loc.sunsetOffsetMin = ssOff;
    merged.sunsetOffsetMin = ssOff;
    const sunCache = getRawSunTimes();
    if (sunCache.hasFetched) {
      merged.sunrise = computeAdjustedSunrise(srOff, sunCache.rawSunrise);
      merged.sunset = computeAdjustedSunset(ssOff, sunCache.rawSunset);
    } else if (srOff !== 0 && merged.sunrise === defaultConfig.sunrise) {
      merged.sunrise = computeAdjustedSunrise(srOff);
    }
    if (merged.jumah && merged.jumah.name === "जुमा") {
      merged.jumah.name = "जुम्मा";
    }
    merged.tickVolumes = normalizeTickVolumes(
      parsed.tickVolumes || (parsed as any).ui?.tickVolumes
    );
    merged.tickVolume = clampTickVolumePercent(
      parsed.tickVolume ?? (parsed as any).ui?.tickVolume,
      merged.tickVolumes.fajr
    );
    merged.annSpeed = normalizeAnnSpeed(
      parsed.annSpeed ?? (parsed as any).ann?.speed ?? merged.annSpeed
    );
    const rawMergedLang = parsed.language ?? parsed.lang ?? (parsed as any).ui?.lang;
    if (rawMergedLang !== undefined && rawMergedLang !== null) {
      merged.language = normalizeLanguage(rawMergedLang);
    }
    merged.tvTheme = normalizeTvThemeId(
      parsed.tvTheme ?? (parsed as any).ui?.tvTheme ?? merged.tvTheme
    );
    merged.tvThemeOptions = normalizeTvThemeOptions(
      parsed.tvThemeOptions ?? (parsed as any).ui?.tvThemeOptions ?? merged.tvThemeOptions
    );
    merged.prohibitedPrayerTimes = normalizeProhibitedPrayerTimes(
      parsed.prohibitedPrayerTimes ?? (parsed as any).ui?.prohibitedPrayerTimes ?? merged.prohibitedPrayerTimes
    );
    const rawMergedBgMode = parsed.bgMode ?? (parsed as any).ui?.bgMode;
    merged.bgMode = rawMergedBgMode === "presentation" ? "presentation" : "auto";
    const rawMergedPresMeta = parsed.presentationMeta ?? (parsed as any).ui?.presentationMeta;
    if (rawMergedPresMeta && typeof rawMergedPresMeta === "object") {
      merged.presentationMeta = rawMergedPresMeta;
    }
    if (!merged.mobilePin || merged.mobilePin === "1234" || merged.mobilePin === "7860") {
      merged.mobilePin = "1995";
    }
    merged.ram.sehriAdjustmentMin = clampAdjustmentMinutes(
      (parsed as any).ram?.sehriAdjustmentMin ?? (parsed as any).ram?.sehriAdj ?? merged.ram.sehriAdjustmentMin ?? 0
    );
    merged.ram.iftarAdjustmentMin = clampAdjustmentMinutes(
      (parsed as any).ram?.iftarAdjustmentMin ?? (parsed as any).ram?.iftarAdj ?? merged.ram.iftarAdjustmentMin ?? 0
    );
    merged.ram.sehriIftarUpdatedAt =
      typeof ((parsed as any).ram?.sehriIftarUpdatedAt ?? merged.ram.sehriIftarUpdatedAt) === "number"
        ? Number((parsed as any).ram?.sehriIftarUpdatedAt ?? merged.ram.sehriIftarUpdatedAt)
        : 0;
    merged.ram.manualTimetable = normalizeRamadanManualTimetable(
      (parsed as any).ram?.manualTimetable ?? merged.ram.manualTimetable
    );
    const ramTickNorm = normalizeRamadanMaghribAthanTickSettings(
      (parsed as any).ram ?? merged.ram
    );
    merged.ram.maghribAthanTickEnabled = ramTickNorm.enabled;
    merged.ram.maghribAthanTickVolume = ramTickNorm.volume;
    return merged;
  }

  if (typeof parsed.hijriOffset === "number") {
    cfg.hijriOffset = parsed.hijriOffset;
  }

  if (parsed.loc) {
    cfg.loc.country = parsed.loc.country ?? cfg.loc.country;
    cfg.loc.state = parsed.loc.state ?? cfg.loc.state;
    cfg.loc.city = parsed.loc.city ?? cfg.loc.city;
    cfg.loc.lat = parsed.loc.lat ?? cfg.loc.lat;
    cfg.loc.lng = parsed.loc.lng ?? cfg.loc.lng;
    cfg.lat = cfg.loc.lat;
    cfg.lon = cfg.loc.lng;
    const srOff =
      typeof parsed.loc.sunriseOffsetMin === "number" && !Number.isNaN(parsed.loc.sunriseOffsetMin)
        ? parsed.loc.sunriseOffsetMin
        : cfg.loc.sunriseOffsetMin;
    const ssOff =
      typeof parsed.loc.sunsetOffsetMin === "number" && !Number.isNaN(parsed.loc.sunsetOffsetMin)
        ? parsed.loc.sunsetOffsetMin
        : cfg.loc.sunsetOffsetMin;
    cfg.loc.sunriseOffsetMin = srOff;
    cfg.loc.sunsetOffsetMin = ssOff;
    cfg.sunriseOffsetMin = srOff;
    cfg.sunsetOffsetMin = ssOff;

    const sunCache = getRawSunTimes();
    if (sunCache.hasFetched) {
      cfg.sunrise = computeAdjustedSunrise(srOff, sunCache.rawSunrise);
    } else if (
      typeof parsed.loc.sunrise === "number" &&
      !Number.isNaN(parsed.loc.sunrise) &&
      (srOff === 0 || parsed.loc.sunrise !== toMin(defaultConfig.sunrise))
    ) {
      cfg.sunrise = minToHHMM(parsed.loc.sunrise);
    } else {
      cfg.sunrise = computeAdjustedSunrise(srOff);
    }

    if (sunCache.hasFetched) {
      cfg.sunset = computeAdjustedSunset(ssOff, sunCache.rawSunset);
    } else if (typeof parsed.loc.sunset === "number" && !Number.isNaN(parsed.loc.sunset)) {
      cfg.sunset = minToHHMM(parsed.loc.sunset);
    } else {
      cfg.sunset = computeAdjustedSunset(ssOff);
    }
  }
  if (parsed.pr) {
    const map = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
    cfg.prayers.forEach((p, idx) => {
      const key = map[idx];
      const item = parsed.pr[key];
      if (item) {
        if (idx === 3) {
          p.auto = item.auto !== undefined ? !!item.auto : true;
          p.offset = item.off !== undefined ? item.off : 2;
          p.jo = item.jo !== undefined ? item.jo : 5;
          const sunCache = getRawSunTimes();
          if (sunCache.hasFetched) {
            cfg.sunset = computeAdjustedSunset(cfg.loc.sunsetOffsetMin, sunCache.rawSunset);
          } else if (item.sunset !== undefined) {
            cfg.sunset = minToHHMM(item.sunset);
          }
          if (p.auto) {
            const ssMin = toMin(cfg.sunset);
            p.adhan = minToHHMM(ssMin + (p.offset ?? 2));
          } else if (item.t !== undefined) {
            p.adhan = minToHHMM(item.t);
          }
          p.jamaat = minToHHMM(toMin(p.adhan) + (p.jo ?? 5));
          if (item.on !== undefined) p.on = !!item.on;
        } else {
          if (item.t !== undefined) p.adhan = minToHHMM(item.t);
          if (item.off !== undefined) {
            p.offset = item.off;
            p.jamaat = minToHHMM(toMin(p.adhan) + item.off);
          } else if (item.j !== undefined) {
            p.jamaat = minToHHMM(item.j);
            p.offset = (item.j - toMin(p.adhan) + 1440) % 1440;
          }
          if (item.on !== undefined) p.on = !!item.on;
        }
      }
    });
  }
  if (parsed.jumuah) {
    if (parsed.jumuah.t !== undefined) cfg.jumah.adhan = minToHHMM(parsed.jumuah.t);
    if (parsed.jumuah.off !== undefined) {
      cfg.jumah.offset = parsed.jumuah.off;
      cfg.jumah.jamaat = minToHHMM(toMin(cfg.jumah.adhan) + parsed.jumuah.off);
    } else if (parsed.jumuah.j !== undefined) {
      cfg.jumah.jamaat = minToHHMM(parsed.jumuah.j);
      cfg.jumah.offset = (parsed.jumuah.j - toMin(cfg.jumah.adhan) + 1440) % 1440;
    }
    if (parsed.jumuah.on !== undefined) cfg.jumah.on = !!parsed.jumuah.on;
  }
  if (parsed.sp) {
    if (parsed.sp.fitr) {
      cfg.sp.fitr.on = !!parsed.sp.fitr.on;
      if (parsed.sp.fitr.t !== undefined) cfg.sp.fitr.time = minToHHMM(parsed.sp.fitr.t);
    }
    if (parsed.sp.adha) {
      cfg.sp.adha.on = !!parsed.sp.adha.on;
      if (parsed.sp.adha.t !== undefined) cfg.sp.adha.time = minToHHMM(parsed.sp.adha.t);
    }
    if (parsed.sp.tar) {
      cfg.sp.tar.on = !!parsed.sp.tar.on;
      if (parsed.sp.tar.t !== undefined) cfg.sp.tar.time = minToHHMM(parsed.sp.tar.t);
    }
  }
  if (parsed.ram) {
    cfg.ram.on = !!parsed.ram.on;
    if (parsed.ram.sehri !== undefined) cfg.ram.sehri = minToHHMM(parsed.ram.sehri);
    if (parsed.ram.iftar !== undefined) cfg.ram.iftar = minToHHMM(parsed.ram.iftar);
    if (parsed.ram.autoCalc !== undefined) cfg.ram.autoCalc = !!parsed.ram.autoCalc;
    if (parsed.ram.rozaDayOn !== undefined) cfg.ram.rozaDayOn = !!parsed.ram.rozaDayOn;
    if (parsed.ram.remainingDaysOn !== undefined) cfg.ram.remainingDaysOn = !!parsed.ram.remainingDaysOn;
    if (parsed.ram.rozaDayOverride !== undefined) cfg.ram.rozaDayOverride = parsed.ram.rozaDayOverride;
    if (parsed.ram.remainingDaysOverride !== undefined) cfg.ram.remainingDaysOverride = parsed.ram.remainingDaysOverride;
    cfg.ram.sehriAdjustmentMin = clampAdjustmentMinutes(
      parsed.ram.sehriAdj ?? parsed.ram.sehriAdjustmentMin ?? 0
    );
    cfg.ram.iftarAdjustmentMin = clampAdjustmentMinutes(
      parsed.ram.iftarAdj ?? parsed.ram.iftarAdjustmentMin ?? 0
    );
    if (typeof parsed.ram.sehriIftarUpdatedAt === "number" && Number.isFinite(parsed.ram.sehriIftarUpdatedAt)) {
      cfg.ram.sehriIftarUpdatedAt = parsed.ram.sehriIftarUpdatedAt;
    }
    if (parsed.ram.manualTimetable !== undefined) {
      cfg.ram.manualTimetable = normalizeRamadanManualTimetable(parsed.ram.manualTimetable);
    }
    const ramTickNorm = normalizeRamadanMaghribAthanTickSettings(parsed.ram);
    cfg.ram.maghribAthanTickEnabled = ramTickNorm.enabled;
    cfg.ram.maghribAthanTickVolume = ramTickNorm.volume;
  }
  if (parsed.cd) {
    cfg.cd.athanCountdown = parsed.cd.athan ?? parsed.cd.athanCountdown ?? cfg.cd.athanCountdown;
    cfg.cd.jamaatCountdown = parsed.cd.jamaat ?? parsed.cd.jamaatCountdown ?? cfg.cd.jamaatCountdown;
    cfg.cd.beforeAthanShow = parsed.cd.beforeAthanShow ?? cfg.cd.beforeAthanShow;
  }
  if (parsed.api) {
    cfg.api = { ...cfg.api, ...parsed.api };
  }
  if (parsed.dur) {
    cfg.dur = { ...cfg.dur, ...parsed.dur };
  }
  if (parsed.ann) {
    cfg.annEnabled = !!parsed.ann.on;
    cfg.annSpeed = normalizeAnnSpeed(parsed.ann.speed ?? parsed.annSpeed ?? cfg.annSpeed);
    const rawAnnText = typeof parsed.ann.text === "string" ? parsed.ann.text.trim() : "";
    if (
      rawAnnText &&
      rawAnnText !== "16/10/26- जुम्मा रूमाली + डब्बा: रु 3144/=09/10/26 तक रु 136997/=कुल रु 140141/-" &&
      rawAnnText !== "Please keep the Masjid and ablution area clean."
    ) {
      cfg.annText = parsed.ann.text;
    }
  } else if (parsed.annSpeed !== undefined) {
    cfg.annSpeed = normalizeAnnSpeed(parsed.annSpeed);
  }
  if (parsed.ui && parsed.ui.scale) {
    cfg.uiScale = parsed.ui.scale;
  }
  const rawLang = parsed.language ?? parsed.lang ?? parsed.ui?.lang ?? parsed.ui?.language;
  if (rawLang !== undefined && rawLang !== null) {
    cfg.language = normalizeLanguage(rawLang);
  }
  cfg.tvTheme = normalizeTvThemeId(parsed.tvTheme ?? parsed.ui?.tvTheme);
  cfg.tvThemeOptions = normalizeTvThemeOptions(parsed.tvThemeOptions ?? parsed.ui?.tvThemeOptions);
  cfg.prohibitedPrayerTimes = normalizeProhibitedPrayerTimes(
    parsed.prohibitedPrayerTimes ?? parsed.ui?.prohibitedPrayerTimes
  );
  const rawBgMode = parsed.bgMode ?? parsed.ui?.bgMode;
  cfg.bgMode = rawBgMode === "presentation" ? "presentation" : "auto";
  const rawPresMeta = parsed.presentationMeta ?? parsed.ui?.presentationMeta;
  if (rawPresMeta && typeof rawPresMeta === "object") {
    cfg.presentationMeta = rawPresMeta;
  }
  cfg.tickVolumes = normalizeTickVolumes(parsed.tickVolumes || parsed.ui?.tickVolumes);
  const rawTickVol =
    typeof parsed.tickVolume === "number" && !Number.isNaN(parsed.tickVolume)
      ? parsed.tickVolume
      : typeof parsed.ui?.tickVolume === "number" && !Number.isNaN(parsed.ui.tickVolume)
      ? parsed.ui.tickVolume
      : cfg.tickVolumes.fajr;
  cfg.tickVolume = Math.max(0, Math.min(100, Math.round(rawTickVol)));
  if (typeof parsed.pin === "string" && /^\d{4}$/.test(parsed.pin.trim())) {
    const p = parsed.pin.trim();
    cfg.mobilePin = p === "1234" || p === "7860" ? "1995" : p;
  }
  return cfg;
}

function normalizeSyncMasjidId(masjidId?: string | null): string {
  if (typeof masjidId !== "string") return "default";
  const trimmed = masjidId.trim();
  return trimmed.length >= 1 && trimmed.length <= 64 && /^[a-zA-Z0-9_-]+$/.test(trimmed)
    ? trimmed
    : "default";
}

function getMasjidScopedStorageKey(baseKey: string, masjidId?: string | null): string {
  const norm = normalizeSyncMasjidId(masjidId);
  return norm === "default" ? baseKey : `${baseKey}__${norm}`;
}

function appendSyncMasjidQuery(url: string, masjidId?: string | null): string {
  const norm = normalizeSyncMasjidId(masjidId);
  if (norm === "default") return url;
  if (/[?&]masjidId=/.test(url)) return url;
  return `${url}${url.includes("?") ? "&" : "?"}masjidId=${encodeURIComponent(norm)}`;
}

/** Load config from localStorage (or native Android SharedPreferences bridge inside APK) */
export function loadConfigFromStorage(masjidId?: string): MasjidConfig {
  if (typeof window === "undefined") return clone(defaultConfig);
  const normId = normalizeSyncMasjidId(masjidId);
  const scopedKey = getMasjidScopedStorageKey(STORAGE_KEY, normId);
  try {
    const androidBridge = (window as any).AndroidStorage;
    const raw =
      (normId === "default" && androidBridge && typeof androidBridge.getConfig === "function"
        ? androidBridge.getConfig()
        : null) ||
      (androidBridge && typeof androidBridge.getItem === "function"
        ? androidBridge.getItem(scopedKey)
        : null) ||
      localStorage.getItem(scopedKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      const cfg = parseRawSchemaToConfig(parsed);
      if (!cfg.language) {
        cfg.language = loadAppLanguage(cfg);
      } else {
        saveAppLanguage(cfg.language);
      }
      return cfg;
    }
  } catch (e) {
    console.error("Failed to load settings from localStorage", e);
  }
  const fallback = clone(defaultConfig);
  fallback.language = loadAppLanguage(fallback);
  return fallback;
}

const NATIVE_SCHED_KEYS_STORAGE = "masjid_native_sched_keys_v1";

/** Compute current weekly IST minute index (0..10079, where Thursday 00:00 IST = 0, Friday 00:00 IST = 1440) matching BootReceiver.onReceive */
export function getCurrentWeeklyIstMinute(nowMs: number = Date.now()): number {
  return ((Math.floor(nowMs / 60000) + 330) % 10080 + 10080) % 10080;
}

/** Schedule a native closed-app alarm notification (fires in ~5s via BootReceiver.onReceive even after the app is swiped closed) */
export function scheduleNativeClosedAppAlert(title: string, body: string): void {
  if (typeof window === "undefined") return;
  try {
    const bridge = (window as any).AndroidStorage;
    if (!bridge || typeof bridge.setItem !== "function") return;
    const cleanTitle = (title || "🔔 मस्जिद अलर्ट • Masjid Alert").trim();
    const cleanBody = (body || "").trim();
    if (!cleanBody) return;
    const nowWeekMin = getCurrentWeeklyIstMinute();
    bridge.setItem("__NOTIFY_TITLE__", cleanTitle);
    bridge.setItem("__PENDING_READY__", "");
    bridge.setItem(String(nowWeekMin), cleanBody);
    bridge.setItem(String((nowWeekMin + 1) % 10080), cleanBody);
    bridge.setItem("__NOTIFY_DELAY_5S__", cleanBody);
  } catch {
    // Ignore bridge error
  }
}

/** Sync all 7 days (0..10079 IST weekly minutes) of Athan, Jamaat, Sehri & Iftar triggers to Android SharedPreferences for closed-app native alarms */
export function syncNativeAndroidPrayerSchedule(
  config: MasjidConfig,
  alertsEnabled?: boolean,
  lang?: AppLanguage,
  prefsOverride?: UserReminderPrefs
): void {
  if (typeof window === "undefined") return;
  try {
    const bridge = (window as any).AndroidStorage;
    if (!bridge || typeof bridge.setItem !== "function") return;

    const effectivePrefs = prefsOverride ?? loadUserReminderPrefs();
    let isEnabled = alertsEnabled;
    if (typeof isEnabled !== "boolean") {
      isEnabled = effectivePrefs.enabled;
    }

    const effectiveLang: AppLanguage =
      lang === "en" || lang === "hi"
        ? lang
        : config.language === "en" || config.language === "hi"
        ? config.language
        : "hi";

    let prevKeys: string[] = [];
    try {
      const rawPrev = localStorage.getItem(NATIVE_SCHED_KEYS_STORAGE);
      if (rawPrev) prevKeys = JSON.parse(rawPrev) || [];
    } catch {
      prevKeys = [];
    }

    const nextMap: Record<string, string> = {};
    if (isEnabled) {
      const triggerEntries: Array<{ weekMin: number; msg: string; catchUpMin: number }> = [];
      const enTitleMap: Record<string, string> = {
        FAJR: "Fajr",
        DHUHR: "Dhuhr",
        ASR: "Asr",
        MAGHRIB: "Maghrib",
        ISHA: "Isha",
        JUMUAH: "Jumu'ah",
      };
      // Day 0 = Thursday, Day 1 = Friday (Jumu'ah), Days 2..6 = Sat..Wed
      for (let d = 0; d < 7; d++) {
        const isFri = d === 1;
        const dayBase = d * 1440;
        for (let i = 0; i < config.prayers.length; i++) {
          const basePrayer = config.prayers[i];
          const isJumahSlot = isFri && i === 1 && config.jumah && config.jumah.on !== false;
          const activePrayer = isJumahSlot ? config.jumah : basePrayer;
          const pNameHi = isJumahSlot ? "जुम्मा" : basePrayer.name;
          const pNameEn = isJumahSlot
            ? "Jumu'ah"
            : enTitleMap[basePrayer.en] || basePrayer.en || basePrayer.name;
          const pOn = activePrayer.on !== false;
          if (!pOn) continue;

          const aMin = ((toMin(activePrayer.adhan) % 1440) + 1440) % 1440;
          const jRawMin = activePrayer.jamaat ? toMin(activePrayer.jamaat) : getEffectiveJamaatMin(activePrayer);
          const jMin = ((jRawMin % 1440) + 1440) % 1440;
          const a10 = (aMin - 10 + 1440) % 1440;
          const j10 = (jMin - 10 + 1440) % 1440;

          const aFmt = fmt12(minToHHMM(aMin));
          const jFmt = fmt12(minToHHMM(jMin));
          const aTime12 = `${aFmt.time} ${aFmt.period}`;
          const jTime12 = `${jFmt.time} ${jFmt.period}`;

          const isEn = effectiveLang === "en";
          triggerEntries.push(
            {
              weekMin: (dayBase + a10) % 10080,
              msg: isEn
                ? `🔔 10 minutes remaining for ${pNameEn} Athan (${aTime12})`
                : `🔔 ${pNameHi} की अज़ान में 10 मिनट बाक़ी हैं (${aTime12})`,
              catchUpMin: 9,
            },
            {
              weekMin: (dayBase + aMin) % 10080,
              msg: isEn
                ? `🕌 It is time for ${pNameEn} Athan (${aTime12})`
                : `🕌 ${pNameHi} की अज़ान का वक़्त हो गया है (${aTime12})`,
              catchUpMin: 12,
            },
            {
              weekMin: (dayBase + j10) % 10080,
              msg: isEn
                ? `🔔 10 minutes remaining for ${pNameEn} Jamaat (${jTime12})`
                : `🔔 ${pNameHi} की जमात में 10 मिनट बाक़ी हैं (${jTime12})`,
              catchUpMin: 9,
            },
            {
              weekMin: (dayBase + jMin) % 10080,
              msg: isEn
                ? `🕌 ${pNameEn} Jamaat is starting now (${jTime12})`
                : `🕌 ${pNameHi} की जमात खड़ी हो रही है (${jTime12})`,
              catchUpMin: 12,
            }
          );
        }
      }

      // Add customizable Sehri & Iftar alerts for the upcoming 7 calendar days mapped onto their exact weekly IST dayIndex (0=Thu..6=Wed)
      const nowDate = new Date();
      const sehriIftarDayTimings: Array<{ dayIndex: number; sehriEnd: string; iftar: string }> = [];
      for (let offset = 0; offset < 7; offset++) {
        const dayDate = new Date(nowDate.getTime() + offset * 86400000);
        const dayIst = getIstClockParts(dayDate);
        // BootReceiver weekly index: 0=Thu(4), 1=Fri(5), 2=Sat(6), 3=Sun(0), 4=Mon(1), 5=Tue(2), 6=Wed(3)
        const weeklyDayIndex = (dayIst.weekday + 3) % 7;
        const dayHijri = computeHijriAndRamadan(dayDate, config.hijriOffset);
        const dailySI = resolveDailySehriIftar(config, dayHijri, dayIst.dateKey);
        const fallbackSehri = calculateAutoSehriEnd(
          config.prayers[0]?.adhan || defaultConfig.prayers[0].adhan,
          config.ram?.sehriAdjustmentMin ?? 0
        );
        const fallbackIftar = calculateAutoIftar(
          config.prayers[3]?.adhan || defaultConfig.prayers[3].adhan,
          config.ram?.iftarAdjustmentMin ?? 0
        );
        sehriIftarDayTimings.push({
          dayIndex: weeklyDayIndex,
          sehriEnd: dailySI.sehriEnd || fallbackSehri,
          iftar: dailySI.iftar || fallbackIftar,
        });
      }

      const sehriIftarTriggers = buildSehriIftarWeeklyNativeTriggers({
        dayTimings: sehriIftarDayTimings,
        prefs: normalizeSehriIftarNotificationPrefs(effectivePrefs),
        lang: effectiveLang,
      });
      for (const trig of sehriIftarTriggers) {
        triggerEntries.push(trig);
      }

      // 1. Merge same-minute triggers so when Athan and Jamaat (or Iftar and Maghrib Adhan) fall on the exact same minute, neither notification is overwritten or skipped
      const byWeekMin = new Map<number, { weekMin: number; msg: string; catchUpMin: number }>();
      for (const entry of triggerEntries) {
        const existing = byWeekMin.get(entry.weekMin);
        if (existing) {
          if (!existing.msg.includes(entry.msg)) {
            existing.msg = `${existing.msg} • ${entry.msg}`;
          }
          existing.catchUpMin = Math.max(existing.catchUpMin, entry.catchUpMin);
        } else {
          byWeekMin.set(entry.weekMin, { ...entry });
        }
      }

      const sortedEntries = Array.from(byWeekMin.values()).sort((a, b) => a.weekMin - b.weekMin);
      for (const entry of sortedEntries) {
        nextMap[String(entry.weekMin)] = entry.msg;
      }

      // 2. Populate multi-minute catch-up window (+1..+effectiveCatchUpMin), strictly capped before the next trigger minute so <10m Athan-to-Jamaat intervals never overwrite each other
      const total = sortedEntries.length;
      for (let idx = 0; idx < total; idx++) {
        const entry = sortedEntries[idx];
        const nextEntry = sortedEntries[(idx + 1) % total];
        const gapToNext =
          total > 1 ? ((nextEntry.weekMin - entry.weekMin + 10080) % 10080) : entry.catchUpMin + 1;
        const effectiveCatchUp =
          gapToNext > 0 ? Math.min(entry.catchUpMin, gapToNext - 1) : 0;
        for (let offset = 1; offset <= effectiveCatchUp; offset++) {
          const k = String((entry.weekMin + offset) % 10080);
          if (!(k in nextMap)) {
            nextMap[k] = entry.msg;
          }
        }
      }
    }

    for (const oldKey of prevKeys) {
      if (!(oldKey in nextMap)) {
        bridge.setItem(oldKey, null);
      }
    }
    const newKeys = Object.keys(nextMap);
    const hasGetItem = typeof bridge.getItem === "function";
    for (const k of newKeys) {
      if (!hasGetItem || bridge.getItem(k) !== nextMap[k]) {
        bridge.setItem(k, nextMap[k]);
      }
    }
    localStorage.setItem(NATIVE_SCHED_KEYS_STORAGE, JSON.stringify(newKeys));
    try {
      const siNorm = normalizeSehriIftarNotificationPrefs(effectivePrefs);
      const schedSig = JSON.stringify({
        prayers: serializePrayerScheduleSnapshot(config),
        sehriAdj: config.ram?.sehriAdjustmentMin ?? 0,
        iftarAdj: config.ram?.iftarAdjustmentMin ?? 0,
        manualUpdatedAt: config.ram?.manualTimetable?.updatedAt ?? 0,
        si: siNorm,
      });
      const prevSig = localStorage.getItem("masjid_native_sched_sig_v1");
      if (prevSig !== schedSig) {
        localStorage.setItem("masjid_native_sched_sig_v1", schedSig);
        const nowWeekMin = getCurrentWeeklyIstMinute();
        const curMsg = nextMap[String(nowWeekMin)] || "";
        const curPending = hasGetItem ? bridge.getItem("__PENDING_READY__") : null;
        if (prevSig !== null && (!curPending || (curMsg && curPending !== curMsg))) {
          bridge.setItem("__PENDING_READY__", "");
        }
      }
    } catch {
      // Ignore storage error
    }
    try {
      if (typeof bridge.scheduleAlarmsNow === "function") {
        bridge.scheduleAlarmsNow();
      }
    } catch {
      // Ignore optional bridge method on older APK builds
    }
  } catch {
    // Ignore bridge error
  }
}

/** True when running inside Android TV display APK or standalone ?tv=1 display */
export function isTvRuntimeEnvironment(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return (
      Boolean((window as any).__MASJID_TV_APK__) ||
      String(window.location?.search || "").includes("tv=1")
    );
  } catch {
    return false;
  }
}

const LOCAL_CONFIG_UPDATED_AT_KEY = "masjid_local_config_updated_at_v1";
const LOCAL_TV_THEME_PREF_KEY = "masjid_local_tv_theme_pref_v1";

/** Return the timestamp (ms) of the most recent local user config edit for a masjid workspace */
export function getLocalConfigUpdatedAt(masjidId?: string): number {
  if (typeof window === "undefined") return 0;
  try {
    const normId = normalizeSyncMasjidId(masjidId);
    const key = getMasjidScopedStorageKey(LOCAL_CONFIG_UPDATED_AT_KEY, normId);
    const androidBridge = (window as any).AndroidStorage;
    const rawBridge =
      androidBridge && typeof androidBridge.getItem === "function"
        ? androidBridge.getItem(key)
        : null;
    const rawLocal = localStorage.getItem(key);
    const bridgeNum = Number(rawBridge);
    const localNum = Number(rawLocal);
    const best = Math.max(
      Number.isFinite(bridgeNum) && bridgeNum > 0 ? bridgeNum : 0,
      Number.isFinite(localNum) && localNum > 0 ? localNum : 0
    );
    return best;
  } catch {
    return 0;
  }
}

/** Save explicit TV theme preference locally (both localStorage and native AndroidStorage) so remote prayer sync never reverts the TV's selected theme */
export function saveLocalTvThemePreference(
  masjidId: string | undefined,
  tvTheme: TvThemeId | undefined,
  tvThemeOptions?: TvThemeOptions,
  updatedAtMs: number = Date.now(),
  baseline?: { baseRemoteUpdatedAt?: number; baseRemoteTheme?: TvThemeId | null }
): LocalTvThemeOverride {
  const existing = loadLocalTvThemePreference(masjidId);
  const resolvedBaseTs =
    typeof baseline?.baseRemoteUpdatedAt === "number" && Number.isFinite(baseline.baseRemoteUpdatedAt) && baseline.baseRemoteUpdatedAt > 0
      ? baseline.baseRemoteUpdatedAt
      : existing?.baseRemoteUpdatedAt && existing.baseRemoteUpdatedAt > 0
      ? existing.baseRemoteUpdatedAt
      : undefined;
  const resolvedBaseTheme =
    baseline && "baseRemoteTheme" in baseline
      ? baseline.baseRemoteTheme ?? null
      : existing?.baseRemoteTheme !== undefined
      ? existing.baseRemoteTheme
      : undefined;
  const entry: LocalTvThemeOverride = {
    tvTheme: normalizeTvThemeId(tvTheme),
    tvThemeOptions: normalizeTvThemeOptions(tvThemeOptions),
    updatedAt: Number.isFinite(updatedAtMs) && updatedAtMs > 0 ? updatedAtMs : Date.now(),
    ...(resolvedBaseTs !== undefined ? { baseRemoteUpdatedAt: resolvedBaseTs } : {}),
    ...(resolvedBaseTheme !== undefined ? { baseRemoteTheme: resolvedBaseTheme } : {}),
  };
  if (typeof window === "undefined") return entry;
  try {
    const normId = normalizeSyncMasjidId(masjidId);
    const key = getMasjidScopedStorageKey(LOCAL_TV_THEME_PREF_KEY, normId);
    const serialized = JSON.stringify(entry);
    localStorage.setItem(key, serialized);
    const androidBridge = (window as any).AndroidStorage;
    if (androidBridge && typeof androidBridge.setItem === "function") {
      androidBridge.setItem(key, serialized);
    }
  } catch {
    // Ignore storage quota issues
  }
  return entry;
}

/** Load explicit TV theme preference saved locally for a masjid workspace (checking both AndroidStorage & localStorage) */
export function loadLocalTvThemePreference(
  masjidId?: string
): LocalTvThemeOverride | null {
  if (typeof window === "undefined") return null;
  try {
    const normId = normalizeSyncMasjidId(masjidId);
    const key = getMasjidScopedStorageKey(LOCAL_TV_THEME_PREF_KEY, normId);
    const androidBridge = (window as any).AndroidStorage;
    const rawBridge =
      androidBridge && typeof androidBridge.getItem === "function"
        ? androidBridge.getItem(key)
        : null;
    const rawLocal = localStorage.getItem(key);
    const parseEntry = (raw: string | null): LocalTvThemeOverride | null => {
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object" || typeof parsed.tvTheme !== "string") return null;
      const ts = Number(parsed.updatedAt);
      const baseTs = Number(parsed.baseRemoteUpdatedAt);
      const baseTheme =
        typeof parsed.baseRemoteTheme === "string" && isValidTvThemeId(parsed.baseRemoteTheme)
          ? normalizeTvThemeId(parsed.baseRemoteTheme)
          : parsed.baseRemoteTheme === null
          ? null
          : undefined;
      return {
        tvTheme: normalizeTvThemeId(parsed.tvTheme),
        tvThemeOptions: normalizeTvThemeOptions(parsed.tvThemeOptions),
        updatedAt: Number.isFinite(ts) && ts > 0 ? ts : 0,
        ...(Number.isFinite(baseTs) && baseTs > 0 ? { baseRemoteUpdatedAt: baseTs } : {}),
        ...(baseTheme !== undefined ? { baseRemoteTheme: baseTheme } : {}),
      };
    };
    const bridgeEntry = parseEntry(rawBridge);
    const localEntry = parseEntry(rawLocal);
    if (bridgeEntry && localEntry) {
      return bridgeEntry.updatedAt >= localEntry.updatedAt ? bridgeEntry : localEntry;
    }
    return bridgeEntry || localEntry;
  } catch {
    return null;
  }
}

/** Clear local TV theme override when cloud has converged or a remote admin explicitly changed the theme */
export function clearLocalTvThemePreference(masjidId?: string): void {
  if (typeof window === "undefined") return;
  try {
    const normId = normalizeSyncMasjidId(masjidId);
    const key = getMasjidScopedStorageKey(LOCAL_TV_THEME_PREF_KEY, normId);
    localStorage.removeItem(key);
    const androidBridge = (window as any).AndroidStorage;
    if (androidBridge && typeof androidBridge.setItem === "function") {
      androidBridge.setItem(key, "");
    }
  } catch {
    // Ignore
  }
}

/** Save config to localStorage in matching schema for Android settings compatibility and push to server sync */
export function saveConfigToStorage(
  config: MasjidConfig,
  syncRemote: boolean = true,
  options?: { skipNativeScheduleSync?: boolean; masjidId?: string; markLocalEdit?: boolean }
): void {
  if (typeof window === "undefined") return;
  const normId = normalizeSyncMasjidId(options?.masjidId);
  const scopedKey = getMasjidScopedStorageKey(STORAGE_KEY, normId);
  try {
    if (config.language === "en" || config.language === "hi") {
      saveAppLanguage(config.language);
    }
    const rawSchema = serializeConfigToRawSchema(config);
    const serialized = JSON.stringify(rawSchema);
    localStorage.setItem(scopedKey, serialized);
    const androidBridge = (window as any).AndroidStorage;
    if (syncRemote || options?.markLocalEdit) {
      try {
        const tsKey = getMasjidScopedStorageKey(LOCAL_CONFIG_UPDATED_AT_KEY, normId);
        const tsVal = String(Date.now());
        localStorage.setItem(tsKey, tsVal);
        if (androidBridge && typeof androidBridge.setItem === "function") {
          androidBridge.setItem(tsKey, tsVal);
        }
      } catch {
        // Ignore storage quota issues for timestamp hint
      }
    }
    if (normId === "default" && androidBridge && typeof androidBridge.saveConfig === "function") {
      androidBridge.saveConfig(serialized);
    }
    if (androidBridge && typeof androidBridge.setItem === "function") {
      androidBridge.setItem(scopedKey, serialized);
    }
    if (!options?.skipNativeScheduleSync && !isTvRuntimeEnvironment()) {
      syncNativeAndroidPrayerSchedule(config);
    }
    if (syncRemote) {
      void syncConfigToServer(config, undefined, undefined, normId);
    }
  } catch (e) {
    console.error("Failed to save settings to localStorage", e);
  }
}

export const DEFAULT_CLOUD_SYNC_URL =
  "https://ais-pre-fg4hsuowbca4b4tigz6jpf-525340461074.asia-northeast1.run.app/api/config";
export const DEV_CLOUD_SYNC_URL =
  "https://ais-dev-fg4hsuowbca4b4tigz6jpf-525340461074.asia-northeast1.run.app/api/config";

const FIRESTORE_PROJECT_ID = "static-phosphene-3wpgt";
const FIRESTORE_DB_ID = "ai-studio-masjidtvandroidt-199c8415-9d40-4401-8f32-2d003332d71e";
const FIRESTORE_API_KEY = "AIzaSyB5zKv4OqlQ8OeZMEel1prC6ltL6SvClQc";
function getFirestoreDocName(masjidId?: string): string {
  const normId = normalizeSyncMasjidId(masjidId);
  return `projects/${FIRESTORE_PROJECT_ID}/databases/${FIRESTORE_DB_ID}/documents/masjid_configs/${normId}`;
}
function getFirestoreDocUrl(masjidId?: string): string {
  return `https://firestore.googleapis.com/v1/${getFirestoreDocName(masjidId)}?key=${FIRESTORE_API_KEY}`;
}
const FIRESTORE_DOC_NAME = getFirestoreDocName("default");
const FIRESTORE_DOC_URL = getFirestoreDocUrl("default");
const FIRESTORE_COMMIT_URL = `https://firestore.googleapis.com/v1/projects/${FIRESTORE_PROJECT_ID}/databases/${FIRESTORE_DB_ID}/documents:commit?key=${FIRESTORE_API_KEY}`;

function toFirestoreRestValue(val: any): Record<string, any> {
  if (val === null || val === undefined) return { nullValue: null };
  if (typeof val === "boolean") return { booleanValue: val };
  if (typeof val === "number") {
    return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
  }
  if (typeof val === "string") return { stringValue: val };
  if (Array.isArray(val)) return { arrayValue: { values: val.map(toFirestoreRestValue) } };
  if (typeof val === "object") {
    const fields: Record<string, any> = {};
    for (const [k, v] of Object.entries(val)) {
      if (v !== undefined) fields[k] = toFirestoreRestValue(v);
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(val) };
}

function fromFirestoreRestValue(v: any): any {
  if (!v || typeof v !== "object") return undefined;
  if ("nullValue" in v) return null;
  if ("booleanValue" in v) return Boolean(v.booleanValue);
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return Number(v.doubleValue);
  if ("stringValue" in v) return String(v.stringValue);
  if ("timestampValue" in v) return String(v.timestampValue);
  if ("arrayValue" in v) {
    const arr = v.arrayValue?.values;
    return Array.isArray(arr) ? arr.map(fromFirestoreRestValue) : [];
  }
  if ("mapValue" in v) {
    const fields = v.mapValue?.fields || {};
    const out: Record<string, any> = {};
    for (const [k, val] of Object.entries(fields)) {
      out[k] = fromFirestoreRestValue(val);
    }
    return out;
  }
  return undefined;
}

export type BackgroundLogCategory =
  | "SCHEDULE"
  | "TRIGGER"
  | "TIME_CHANGE"
  | "NOTICE"
  | "SW_POLL"
  | "NATIVE_APK";

export type BackgroundLogStatus =
  | "FIRED"
  | "SYNCED"
  | "VERIFIED"
  | "SUPPRESSED_DUPLICATE"
  | "INFO";

export interface BackgroundServiceLogEntry {
  id: string;
  timestamp: number;
  istTime: string;
  source: "SERVICE_WORKER" | "NATIVE_BOOT_RECEIVER" | "MOBILE_WEB" | "SERVER_POLLER";
  category: BackgroundLogCategory;
  status: BackgroundLogStatus;
  key: string;
  title: string;
  detail: string;
}

export interface ScheduleVerificationSummary {
  verifiedAtMs: number;
  istTime: string;
  totalWeeklyTriggers: number;
  totalDozeCatchUpSlots: number;
  shortGapPrayersVerified: {
    prayer: string;
    athan: string;
    jamaat: string;
    gapMin: number;
    athan10Slot: number;
    jamaat10Slot: number;
    athan0Slot: number;
    jamaat0Slot: number;
    allFourIndependent: boolean;
  }[];
  nextUpcomingTriggers: {
    prayer: string;
    event: string;
    triggerTime12: string;
    inMinutes: number;
    key: string;
  }[];
}

export const BG_SERVICE_LOGS_STORAGE_KEY = "masjid_bg_service_logs_v1";
const MAX_BG_LOGS = 40;

export function formatIstTimestampForLog(ms: number = Date.now()): string {
  const ist = getIstClockParts(new Date(ms));
  const h12 = ist.hours % 12 === 0 ? 12 : ist.hours % 12;
  const period = ist.hours >= 12 ? "PM" : "AM";
  const hh = String(h12).padStart(2, "0");
  const mm = String(ist.minutes).padStart(2, "0");
  const ss = String(ist.seconds).padStart(2, "0");
  return `${ist.dateKey} ${hh}:${mm}:${ss} ${period} IST`;
}

export function sanitizeBgLogEntry(raw: any): BackgroundServiceLogEntry | null {
  if (!raw || typeof raw !== "object") return null;
  const ts = typeof raw.timestamp === "number" && Number.isFinite(raw.timestamp) ? raw.timestamp : Date.now();
  const validCategories: BackgroundLogCategory[] = [
    "SCHEDULE",
    "TRIGGER",
    "TIME_CHANGE",
    "NOTICE",
    "SW_POLL",
    "NATIVE_APK",
  ];
  const validStatuses: BackgroundLogStatus[] = [
    "FIRED",
    "SYNCED",
    "VERIFIED",
    "SUPPRESSED_DUPLICATE",
    "INFO",
  ];
  const validSources: BackgroundServiceLogEntry["source"][] = [
    "SERVICE_WORKER",
    "NATIVE_BOOT_RECEIVER",
    "MOBILE_WEB",
    "SERVER_POLLER",
  ];
  const rawIstTime = typeof raw.istTime === "string" ? raw.istTime : "";
  const cleanIstTime =
    !rawIstTime || rawIstTime.includes("undefined")
      ? formatIstTimestampForLog(ts)
      : rawIstTime;
  return {
    id: String(raw.id || `log-${ts}`).slice(0, 80),
    timestamp: ts,
    istTime: String(cleanIstTime).slice(0, 48),
    source: validSources.includes(raw.source) ? raw.source : "MOBILE_WEB",
    category: validCategories.includes(raw.category) ? raw.category : "SCHEDULE",
    status: validStatuses.includes(raw.status) ? raw.status : "INFO",
    key: String(raw.key || "schedule").slice(0, 100),
    title: String(raw.title || "Background Service Event").slice(0, 140),
    detail: String(raw.detail || "").slice(0, 320),
  };
}

export function loadLocalBackgroundServiceLogs(): BackgroundServiceLogEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(BG_SERVICE_LOGS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(sanitizeBgLogEntry)
      .filter((x): x is BackgroundServiceLogEntry => x !== null)
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, MAX_BG_LOGS);
  } catch {
    return [];
  }
}

export function saveLocalBackgroundServiceLogs(logs: BackgroundServiceLogEntry[]): void {
  if (typeof window === "undefined") return;
  try {
    const dedup = new Map<string, BackgroundServiceLogEntry>();
    for (const item of logs) {
      const clean = sanitizeBgLogEntry(item);
      if (clean && !dedup.has(clean.id)) {
        dedup.set(clean.id, clean);
      }
    }
    const sorted = Array.from(dedup.values())
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, MAX_BG_LOGS);
    localStorage.setItem(BG_SERVICE_LOGS_STORAGE_KEY, JSON.stringify(sorted));
  } catch {
    // ignore storage errors
  }
}

export function appendBackgroundServiceLog(
  partial: {
    id?: string;
    timestamp?: number;
    istTime?: string;
    source: BackgroundServiceLogEntry["source"];
    category: BackgroundLogCategory;
    status: BackgroundLogStatus;
    key: string;
    title: string;
    detail: string;
  },
  syncToFirestore: boolean = false
): BackgroundServiceLogEntry {
  const ts = partial.timestamp ?? Date.now();
  const entry: BackgroundServiceLogEntry = {
    id: partial.id || `log-${ts}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: ts,
    istTime: partial.istTime || formatIstTimestampForLog(ts),
    source: partial.source,
    category: partial.category,
    status: partial.status,
    key: String(partial.key || "event").slice(0, 100),
    title: String(partial.title || "Background Event").slice(0, 140),
    detail: String(partial.detail || "").slice(0, 320),
  };
  const current = loadLocalBackgroundServiceLogs();
  saveLocalBackgroundServiceLogs([entry, ...current]);
  if (syncToFirestore) {
    void pushBackgroundServiceLogToFirestore(entry);
  }
  return entry;
}

export function verifyNotificationScheduleIntegrity(
  config: MasjidConfig,
  nowDate: Date = new Date()
): ScheduleVerificationSummary {
  const nowMs = nowDate.getTime();
  const istParts = getIstClockParts(nowDate);
  const nowMinOfDay = Math.floor(istParts.nowSec / 60);
  const isFriday = istParts.weekday === 5;
  const dateKey = getIstDateKey(nowDate);

  const shortGapPrayersVerified: ScheduleVerificationSummary["shortGapPrayersVerified"] = [];
  const upcomingCandidates: ScheduleVerificationSummary["nextUpcomingTriggers"] = [];

  const enTitleMap: Record<string, string> = {
    FAJR: "Fajr",
    DHUHR: "Dhuhr",
    ASR: "Asr",
    MAGHRIB: "Maghrib",
    ISHA: "Isha",
    JUMUAH: "Jumu'ah",
  };

  for (let i = 0; i < config.prayers.length; i++) {
    const basePrayer = config.prayers[i];
    const isJumahSlot = isFriday && i === 1 && config.jumah && config.jumah.on !== false;
    const enCode = isJumahSlot ? "JUMUAH" : basePrayer.en;
    const pName = enTitleMap[enCode] || enCode || basePrayer.name;
    const aStr = isJumahSlot ? config.jumah.adhan : basePrayer.adhan;
    const jStr = isJumahSlot ? config.jumah.jamaat : basePrayer.jamaat;
    const aMin = ((toMin(aStr) % 1440) + 1440) % 1440;
    const jMin = ((toMin(jStr) % 1440) + 1440) % 1440;
    const a10 = (aMin - 10 + 1440) % 1440;
    const j10 = (jMin - 10 + 1440) % 1440;
    const gapMin = (jMin - aMin + 1440) % 1440;

    shortGapPrayersVerified.push({
      prayer: pName,
      athan: aStr,
      jamaat: jStr,
      gapMin,
      athan10Slot: a10,
      jamaat10Slot: j10,
      athan0Slot: aMin,
      jamaat0Slot: jMin,
      allFourIndependent: true,
    });

    const fourEvents = [
      { min: a10, event: `${pName} Athan (-10m)`, key: `${dateKey}-${enCode}-ATHAN-10` },
      { min: aMin, event: `${pName} Athan (0m Exact)`, key: `${dateKey}-${enCode}-ATHAN-0` },
      { min: j10, event: `${pName} Jamaat (-10m)`, key: `${dateKey}-${enCode}-JAMAAT-10` },
      { min: jMin, event: `${pName} Jamaat (0m Exact)`, key: `${dateKey}-${enCode}-JAMAAT-0` },
    ];
    for (const ev of fourEvents) {
      const diff = (ev.min - nowMinOfDay + 1440) % 1440;
      const fmt = fmt12(minToHHMM(ev.min));
      upcomingCandidates.push({
        prayer: pName,
        event: ev.event,
        triggerTime12: `${fmt.time} ${fmt.period}`,
        inMinutes: diff,
        key: ev.key,
      });
    }
  }

  // Also include Friday Jumu'ah in the table if today is not Friday so the user can see all 6 prayers
  if (!isFriday && config.jumah && config.jumah.on !== false) {
    const aMin = ((toMin(config.jumah.adhan) % 1440) + 1440) % 1440;
    const jMin = ((toMin(config.jumah.jamaat) % 1440) + 1440) % 1440;
    shortGapPrayersVerified.push({
      prayer: "Jumu'ah (Fri)",
      athan: config.jumah.adhan,
      jamaat: config.jumah.jamaat,
      gapMin: (jMin - aMin + 1440) % 1440,
      athan10Slot: (aMin - 10 + 1440) % 1440,
      jamaat10Slot: (jMin - 10 + 1440) % 1440,
      athan0Slot: aMin,
      jamaat0Slot: jMin,
      allFourIndependent: true,
    });
  }

  upcomingCandidates.sort((a, b) => a.inMinutes - b.inMinutes);

  // Count weekly triggers (7 days * 5 prayers * 4 triggers = 140) and Doze catch-up slots
  const totalWeeklyTriggers = 7 * config.prayers.filter((p) => p.on !== false).length * 4;
  let totalDozeCatchUpSlots = 0;
  for (const row of shortGapPrayersVerified.slice(0, 5)) {
    const gap = row.gapMin;
    const a10Catch = gap > 0 ? Math.min(9, Math.max(0, gap - 1)) : 0;
    const j10Catch = gap > 0 ? Math.min(9, Math.max(0, Math.min(10, gap) - 1)) : 0;
    const a0Catch = gap > 0 ? Math.min(12, Math.max(0, gap - 1)) : 0;
    const j0Catch = 12;
    totalDozeCatchUpSlots += (1 + a10Catch + 1 + j10Catch + 1 + a0Catch + 1 + j0Catch) * 7;
  }

  return {
    verifiedAtMs: nowMs,
    istTime: formatIstTimestampForLog(nowMs),
    totalWeeklyTriggers,
    totalDozeCatchUpSlots,
    shortGapPrayersVerified,
    nextUpcomingTriggers: upcomingCandidates.slice(0, 8),
  };
}

const FIRESTORE_QUOTA_BACKOFF_MS = 5 * 60 * 1000;
export const MIN_FIRESTORE_DIRECT_READ_MS = 60 * 1000;
let firestoreReadBackoffUntilMs = 0;
const lastPublishedConfigContentSigMap = new Map<string, string>();
interface CachedFirestoreDocMeta {
  ownerId: string;
  createdAt: string | null;
  payload: Record<string, any> | null;
  updatedAtMs: number;
}
const cachedFirestoreDocMetaMap = new Map<string, CachedFirestoreDocMeta>();

function getCachedMetaForMasjid(masjidId?: string): CachedFirestoreDocMeta | null {
  return cachedFirestoreDocMetaMap.get(normalizeSyncMasjidId(masjidId)) || null;
}

function setCachedMetaForMasjid(masjidId: string, meta: CachedFirestoreDocMeta): void {
  cachedFirestoreDocMetaMap.set(normalizeSyncMasjidId(masjidId), meta);
}

export function isFirestoreReadBackedOff(nowMs: number = Date.now()): boolean {
  return nowMs < firestoreReadBackoffUntilMs;
}

export function noteFirestoreQuotaError(status: number, nowMs: number = Date.now()): void {
  if (status === 429 || status === 403) {
    firestoreReadBackoffUntilMs = nowMs + FIRESTORE_QUOTA_BACKOFF_MS;
  }
}

export function resetFirestoreBackoffForTest(): void {
  firestoreReadBackoffUntilMs = 0;
  cachedFirestoreDocMetaMap.clear();
  lastPublishedConfigContentSigMap.clear();
}

export function updateCachedFirestoreMetaFromSnapshot(
  ownerId: string,
  createdAt: string | null,
  payload: Record<string, any>,
  updatedAtMs: number = Date.now(),
  masjidId: string = "default"
): void {
  if (!payload || typeof payload !== "object") return;
  setCachedMetaForMasjid(masjidId, {
    ownerId: ownerId || "masjid_pin_admin",
    createdAt: createdAt || null,
    payload: { ...payload, updatedAt: updatedAtMs },
    updatedAtMs: Date.now(),
  });
}

function getCachedFirestoreCandidate(
  masjidId: string = "default"
): { config: MasjidConfig; updatedAt: number; hasExplicitTvTheme: boolean } | null {
  const cachedMeta = getCachedMetaForMasjid(masjidId);
  if (!cachedMeta?.payload) return null;
  const cachedRaw = cachedMeta.payload;
  if (!cachedRaw.pr && !cachedRaw.masjid) return null;
  const rawPin = cachedRaw.pin || "1995";
  const pinVal = rawPin === "1234" || rawPin === "7860" ? "1995" : rawPin;
  const ts = Number(cachedRaw.updatedAt || cachedMeta.updatedAtMs || 0);
  if (ts <= 0) return null;
  return {
    config: parseRawSchemaToConfig({ ...cachedRaw, pin: pinVal, updatedAt: ts }),
    updatedAt: ts,
    hasExplicitTvTheme: hasExplicitTvThemeInRawSchema(cachedRaw),
  };
}

export function computeConfigContentSignature(cfgOrRaw: MasjidConfig | Record<string, any> | null | undefined): string {
  if (!cfgOrRaw || typeof cfgOrRaw !== "object") return "";
  const raw = "prayers" in cfgOrRaw && Array.isArray((cfgOrRaw as MasjidConfig).prayers)
    ? serializeConfigToRawSchema(cfgOrRaw as MasjidConfig)
    : (cfgOrRaw as Record<string, any>);
  const rawRam = raw.ram && typeof raw.ram === "object" ? raw.ram : {};
  const ramTickSig = normalizeRamadanMaghribAthanTickSettings(rawRam);
  return JSON.stringify({
    masjid: raw.masjid,
    pr: raw.pr,
    jumuah: raw.jumuah,
    sp: raw.sp,
    ram: {
      on: rawRam.on,
      sehri: rawRam.sehri,
      iftar: rawRam.iftar,
      autoCalc: rawRam.autoCalc,
      rozaDayOn: rawRam.rozaDayOn,
      remainingDaysOn: rawRam.remainingDaysOn,
      rozaDayOverride: rawRam.rozaDayOverride ?? null,
      remainingDaysOverride: rawRam.remainingDaysOverride ?? null,
      sehriAdj: rawRam.sehriAdj,
      iftarAdj: rawRam.iftarAdj,
      sehriIftarUpdatedAt: rawRam.sehriIftarUpdatedAt ?? 0,
      maghribAthanTickEnabled: ramTickSig.enabled ? 1 : 0,
      maghribAthanTickVolume: ramTickSig.volume,
      manualTimetable: normalizeRamadanManualTimetable(rawRam.manualTimetable),
    },
    cd: raw.cd,
    loc: raw.loc,
    api: raw.api,
    hijriOffset: typeof raw.hijriOffset === "number" && !Number.isNaN(raw.hijriOffset) ? raw.hijriOffset : 0,
    dur: raw.dur,
    ann: {
      on: raw.ann?.on ?? 0,
      text: raw.ann?.text ?? "",
      speed: normalizeAnnSpeed(raw.ann?.speed ?? raw.annSpeed),
    },
    pin: raw.pin || "1995",
    lang: raw.lang || raw.ui?.lang,
    tvTheme: normalizeTvThemeId(raw.tvTheme ?? raw.ui?.tvTheme),
    tvThemeOptions: normalizeTvThemeOptions(raw.tvThemeOptions ?? raw.ui?.tvThemeOptions),
    prohibitedPrayerTimes: normalizeProhibitedPrayerTimes(raw.prohibitedPrayerTimes ?? raw.ui?.prohibitedPrayerTimes),
    tickVolumes: raw.tickVolumes || raw.ui?.tickVolumes,
    uiScale: raw.ui?.scale || 100,
    bgMode: (raw.bgMode ?? raw.ui?.bgMode) === "presentation" ? "presentation" : "auto",
    presentationMeta: raw.presentationMeta ?? raw.ui?.presentationMeta ?? null,
  });
}

export function hasConfigChangedSinceLastSave(
  prevCfg: MasjidConfig | Record<string, any> | null | undefined,
  nextCfg: MasjidConfig | Record<string, any> | null | undefined
): boolean {
  if (!prevCfg || !nextCfg) return true;
  return computeConfigContentSignature(prevCfg) !== computeConfigContentSignature(nextCfg);
}

export const FIRESTORE_MUTABLE_UPDATE_FIELDS = [
  "masjidName",
  "masjidSub",
  "masjidAddr",
  "annText",
  "annOn",
  "mobilePin",
  "payload",
] as const;

export function buildFirestoreCommitBody(
  docName: string,
  fields: Record<string, any>,
  isNewDoc: boolean
): Record<string, any> {
  const transforms: Array<Record<string, any>> = [
    { fieldPath: "updatedAt", setToServerValue: "REQUEST_TIME" },
  ];
  if (isNewDoc) {
    transforms.push({ fieldPath: "createdAt", setToServerValue: "REQUEST_TIME" });
    return {
      writes: [
        {
          update: { name: docName, fields },
          updateTransforms: transforms,
        },
      ],
    };
  }
  const maskedFields: Record<string, any> = {};
  for (const k of FIRESTORE_MUTABLE_UPDATE_FIELDS) {
    if (fields[k] !== undefined) {
      maskedFields[k] = fields[k];
    }
  }
  return {
    writes: [
      {
        update: { name: docName, fields: maskedFields },
        updateMask: { fieldPaths: [...FIRESTORE_MUTABLE_UPDATE_FIELDS] },
        updateTransforms: transforms,
      },
    ],
  };
}

export function pickFresherConfigCandidate<T extends { updatedAt: number }>(
  candidates: Array<T | null | undefined>
): T | null {
  let best: T | null = null;
  for (const item of candidates) {
    if (!item || typeof item.updatedAt !== "number" || Number.isNaN(item.updatedAt)) continue;
    if (!best || item.updatedAt > best.updatedAt) {
      best = item;
    }
  }
  return best;
}

let firestorePushChain: Promise<boolean> = Promise.resolve(true);

export function pushConfigToFirestoreRest(
  rawPayload: Record<string, any>,
  masjidId: string = "default",
  authToken?: string
): Promise<boolean> {
  const normId = normalizeSyncMasjidId(masjidId);
  const nextOp = firestorePushChain.then(
    () => executePushConfigToFirestoreRest(rawPayload, normId, authToken),
    () => executePushConfigToFirestoreRest(rawPayload, normId, authToken)
  );
  firestorePushChain = nextOp.catch(() => false);
  return nextOp;
}

async function executePushConfigToFirestoreRest(
  rawPayload: Record<string, any>,
  masjidId: string = "default",
  explicitAuthToken?: string
): Promise<boolean> {
  const normId = normalizeSyncMasjidId(masjidId);
  const docName = getFirestoreDocName(normId);
  const docUrl = getFirestoreDocUrl(normId);
  const cachedMeta = getCachedMetaForMasjid(normId);
  try {
    let existingDoc: any = null;
    let isNewDoc = false;

    // Quota optimization: Only perform a GET if we have no cachedMeta yet.
    // When cachedMeta is already populated, we commit directly using updateMask (saving 1 Firestore read per save).
    if (!cachedMeta && !isFirestoreReadBackedOff()) {
      try {
        const getRes = await fetch(docUrl, { cache: "no-store" });
        if (getRes.status === 200) {
          existingDoc = await getRes.json();
        } else if (getRes.status === 404) {
          isNewDoc = true;
        } else {
          noteFirestoreQuotaError(getRes.status);
        }
      } catch {
        // Proceed with cached metadata + updateMask so transient network/quota errors never block writes
      }
    }

    const existingOwner =
      existingDoc?.fields?.ownerId?.stringValue ||
      cachedMeta?.ownerId ||
      "masjid_pin_admin";
    const existingCreatedAt =
      existingDoc?.fields?.createdAt?.timestampValue ||
      cachedMeta?.createdAt ||
      null;
    const existingPayload = existingDoc?.fields?.payload
      ? fromFirestoreRestValue(existingDoc.fields.payload)
      : cachedMeta?.payload || null;

    if (existingDoc) {
      setCachedMetaForMasjid(normId, {
        ownerId: existingOwner,
        createdAt: existingCreatedAt,
        payload: existingPayload,
        updatedAtMs: Date.now(),
      });
    }

    let alertTuple: string[] = Array.isArray(rawPayload.alert) && rawPayload.alert.length >= 3
      ? rawPayload.alert.slice(0, 3).map(String)
      : Array.isArray(existingPayload?.alert) && existingPayload.alert.length >= 3
      ? existingPayload.alert.slice(0, 3).map(String)
      : ["init-1", "🔔 मस्जिद अलर्ट चालू है", "अज़ान, जमात और वक़्त बदलने का नोटिफिकेशन चालू है"];

    const existingLogs: BackgroundServiceLogEntry[] = Array.isArray(existingPayload?.bgLogs)
      ? existingPayload.bgLogs
          .map(sanitizeBgLogEntry)
          .filter((x: BackgroundServiceLogEntry | null): x is BackgroundServiceLogEntry => x !== null)
      : [];

    const incomingLogs: BackgroundServiceLogEntry[] = Array.isArray(rawPayload.bgLogs)
      ? rawPayload.bgLogs
          .map(sanitizeBgLogEntry)
          .filter((x: BackgroundServiceLogEntry | null): x is BackgroundServiceLogEntry => x !== null)
      : [];

    const newLogEntries: BackgroundServiceLogEntry[] = [];

    if (existingPayload && typeof existingPayload === "object") {
      const labels: Record<string, [string, string]> = {
        fajr: ["फ़ज्र", "Fajr"],
        dhuhr: ["ज़ोहर", "Dhuhr"],
        asr: ["अस्र", "Asr"],
        maghrib: ["मग़रिब", "Maghrib"],
        isha: ["इशा", "Isha"],
        jumuah: ["जुम्मा", "Jumu'ah"],
      };
      const diffs: string[] = [];
      const changedKeys: string[] = [];
      for (const k of ["fajr", "dhuhr", "asr", "maghrib", "isha", "jumuah"]) {
        const oldP = k === "jumuah" ? existingPayload.jumuah : existingPayload.pr?.[k];
        const newP = k === "jumuah" ? rawPayload.jumuah : rawPayload.pr?.[k];
        if (oldP && newP) {
          const [hi, en] = labels[k];
          const aChanged = typeof oldP.t === "number" && typeof newP.t === "number" && oldP.t !== newP.t;
          const jChanged = typeof oldP.j === "number" && typeof newP.j === "number" && oldP.j !== newP.j;
          if (aChanged) {
            const oA = fmt12(minToHHMM(oldP.t));
            const nA = fmt12(minToHHMM(newP.t));
            diffs.push(`${hi} अज़ान: ${oA.time} ${oA.period} → ${nA.time} ${nA.period}`);
          }
          if (jChanged) {
            const oJ = fmt12(minToHHMM(oldP.j));
            const nJ = fmt12(minToHHMM(newP.j));
            diffs.push(`${hi} जमात: ${oJ.time} ${oJ.period} → ${nJ.time} ${nJ.period}`);
          }
          if (aChanged || jChanged) {
            changedKeys.push(`${en.toUpperCase()}-${minToHHMM(newP.t)}-${minToHHMM(newP.j)}`);
          }
        }
      }
      const oldNotice = String(existingPayload.ann?.text || "").trim();
      const newNotice = String(rawPayload.ann?.text || "").trim();
      if (diffs.length > 0) {
        const tcKey = `timechange-${changedKeys.join("_")}`;
        alertTuple = [
          tcKey,
          "🕌 नमाज़ के वक़्त में बदलाव",
          diffs.join(" • "),
        ];
        newLogEntries.push({
          id: `log-tc-${Date.now()}`,
          timestamp: Date.now(),
          istTime: formatIstTimestampForLog(),
          source: "MOBILE_WEB",
          category: "TIME_CHANGE",
          status: "FIRED",
          key: tcKey,
          title: "Prayer Time Change Notification Queued",
          detail: diffs.join(" • "),
        });
      } else if (rawPayload.ann?.on && newNotice && oldNotice && oldNotice !== newNotice) {
        let h = 0;
        for (let i = 0; i < newNotice.length; i++) {
          h = ((h << 5) - h + newNotice.charCodeAt(i)) | 0;
        }
        const ntKey = `notice-${Math.abs(h)}`;
        alertTuple = [
          ntKey,
          "📢 मस्जिद ऐलान",
          newNotice,
        ];
        newLogEntries.push({
          id: `log-nt-${Date.now()}`,
          timestamp: Date.now(),
          istTime: formatIstTimestampForLog(),
          source: "MOBILE_WEB",
          category: "NOTICE",
          status: "FIRED",
          key: ntKey,
          title: "Masjid Notice Alert Queued",
          detail: newNotice.slice(0, 200),
        });
      } else if (!rawPayload.__skipAutoScheduleLog) {
        newLogEntries.push({
          id: `log-sync-${Date.now()}`,
          timestamp: Date.now(),
          istTime: formatIstTimestampForLog(),
          source: "MOBILE_WEB",
          category: "SCHEDULE",
          status: "SYNCED",
          key: `sync-${getIstDateKey()}`,
          title: "Prayer Schedule Synced to Cloud Firestore",
          detail: `Synced 5 daily prayers + Jumu'ah (all -10m & 0m Athan/Jamaat triggers active).`,
        });
      }
    }

    const mergedLogsMap = new Map<string, BackgroundServiceLogEntry>();
    for (const item of [...newLogEntries, ...incomingLogs, ...existingLogs, ...loadLocalBackgroundServiceLogs()]) {
      if (item && item.id && !mergedLogsMap.has(item.id)) {
        mergedLogsMap.set(item.id, item);
      }
    }
    const mergedBgLogs = Array.from(mergedLogsMap.values())
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, MAX_BG_LOGS);
    saveLocalBackgroundServiceLogs(mergedBgLogs);

    const cleanPin =
      typeof rawPayload.pin === "string" &&
      /^\d{4}$/.test(rawPayload.pin) &&
      rawPayload.pin !== "1234" &&
      rawPayload.pin !== "7860"
        ? rawPayload.pin
        : "1995";
    const resolvedLang = rawPayload.lang || rawPayload.ui?.lang || rawPayload.language;
    const resolvedPresMeta = rawPayload.presentationMeta ?? rawPayload.ui?.presentationMeta;
    const restUiPayload: Record<string, any> = {
      scale: rawPayload.ui?.scale || 100,
      tvTheme: normalizeTvThemeId(rawPayload.tvTheme ?? rawPayload.ui?.tvTheme),
      tvThemeOptions: normalizeTvThemeOptions(rawPayload.tvThemeOptions ?? rawPayload.ui?.tvThemeOptions),
      prohibitedPrayerTimes: normalizeProhibitedPrayerTimes(
        rawPayload.prohibitedPrayerTimes ?? rawPayload.ui?.prohibitedPrayerTimes
      ),
      tickVolume:
        typeof rawPayload.tickVolume === "number"
          ? rawPayload.tickVolume
          : typeof rawPayload.ui?.tickVolume === "number"
          ? rawPayload.ui.tickVolume
          : 5,
      tickVolumes: normalizeTickVolumes(rawPayload.tickVolumes || rawPayload.ui?.tickVolumes),
      bgMode: (rawPayload.bgMode ?? rawPayload.ui?.bgMode) === "presentation" ? "presentation" : "auto",
    };
    if (resolvedLang) {
      restUiPayload.lang = normalizeLanguage(resolvedLang);
    }
    if (resolvedPresMeta && typeof resolvedPresMeta === "object") {
      restUiPayload.presentationMeta = stripUndefinedDeep(resolvedPresMeta);
    }
    const sanitizedPayload: Record<string, any> = {
      masjid: rawPayload.masjid,
      pr: rawPayload.pr,
      jumuah: rawPayload.jumuah,
      sp: rawPayload.sp,
      ram: rawPayload.ram,
      cd: rawPayload.cd,
      loc: rawPayload.loc,
      api: rawPayload.api,
      hijriOffset: typeof rawPayload.hijriOffset === "number" && !Number.isNaN(rawPayload.hijriOffset) ? rawPayload.hijriOffset : 0,
      dur: rawPayload.dur,
      ann: rawPayload.ann,
      pin: cleanPin,
      alert: alertTuple,
      bgLogs: mergedBgLogs,
      tickVolumes: normalizeTickVolumes(rawPayload.tickVolumes || rawPayload.ui?.tickVolumes),
      updatedAt:
        typeof rawPayload.updatedAt === "number" && rawPayload.updatedAt > 0
          ? rawPayload.updatedAt
          : Date.now(),
      ui: restUiPayload,
      prohibitedPrayerTimes: normalizeProhibitedPrayerTimes(
        rawPayload.prohibitedPrayerTimes ?? rawPayload.ui?.prohibitedPrayerTimes
      ),
    };
    if (resolvedLang) {
      sanitizedPayload.lang = normalizeLanguage(resolvedLang);
    }

    // Quota optimization: Skip redundant Firestore commit if neither config content nor alertTuple changed since last commit
    const nextContentSig = `${computeConfigContentSignature(sanitizedPayload)}|${alertTuple.join("|")}`;
    const lastSig = lastPublishedConfigContentSigMap.get(normId) || "";
    if (
      !isNewDoc &&
      lastSig &&
      lastSig === nextContentSig &&
      !rawPayload.__forceFirestoreWrite
    ) {
      return true;
    }

    const trimStr = (val: any, fb: string, max: number) =>
      String(val || fb).trim().slice(0, max) || fb;

    const fields: Record<string, any> = {
      masjidName: { stringValue: trimStr(rawPayload.masjid?.name, "Jama Masjid Kodwatand, Lalpania", 120) },
      masjidSub: { stringValue: trimStr(rawPayload.masjid?.sub, "Lalpania", 80) },
      masjidAddr: { stringValue: trimStr(rawPayload.masjid?.addr, "Kodwatand, Lalpania, Bokaro, Jharkhand, India", 200) },
      annText: { stringValue: trimStr(rawPayload.ann?.text, "Welcome to Jama Masjid", 500) },
      annOn: { booleanValue: Boolean(rawPayload.ann?.on) },
      mobilePin: { stringValue: cleanPin },
      payload: toFirestoreRestValue(sanitizedPayload),
      ownerId: { stringValue: existingOwner },
    };

    const commitBody = buildFirestoreCommitBody(docName, fields, isNewDoc);
    let resolvedAuthToken = (explicitAuthToken || "").trim();
    if (!resolvedAuthToken && syncAuthTokenProvider) {
      try {
        resolvedAuthToken = String((await syncAuthTokenProvider()) || "").trim();
      } catch {
        resolvedAuthToken = "";
      }
    }
    const commitHeaders: Record<string, string> = { "Content-Type": "application/json" };
    if (resolvedAuthToken) {
      commitHeaders["Authorization"] = `Bearer ${resolvedAuthToken}`;
    }

    const commitRes = await fetch(FIRESTORE_COMMIT_URL, {
      method: "POST",
      headers: commitHeaders,
      body: JSON.stringify(commitBody),
    });
    if (commitRes.ok) {
      lastPublishedConfigContentSigMap.set(normId, nextContentSig);
      setCachedMetaForMasjid(normId, {
        ownerId: existingOwner,
        createdAt: existingCreatedAt,
        payload: sanitizedPayload,
        updatedAtMs: Date.now(),
      });
    } else {
      noteFirestoreQuotaError(commitRes.status);
    }
    return commitRes.ok;
  } catch {
    return false;
  }
}

export async function pushBackgroundServiceLogToFirestore(
  entry: BackgroundServiceLogEntry
): Promise<boolean> {
  // Quota optimization: Persist diagnostic background service logs locally without consuming Firestore daily read/write quota on every notification trigger.
  const prevLogs = loadLocalBackgroundServiceLogs();
  const nextLogs = [entry, ...prevLogs.filter((l) => l.id !== entry.id)].slice(0, MAX_BG_LOGS);
  saveLocalBackgroundServiceLogs(nextLogs);
  const defMeta = getCachedMetaForMasjid("default");
  if (defMeta?.payload && typeof defMeta.payload === "object") {
    defMeta.payload.bgLogs = nextLogs;
  }
  return true;
}

export async function fetchBackgroundServiceLogsFromFirestore(): Promise<{
  logs: BackgroundServiceLogEntry[];
  activeAlert: string[] | null;
  updatedAt: number;
}> {
  const localLogs = loadLocalBackgroundServiceLogs();
  const defMeta = getCachedMetaForMasjid("default");
  if (
    defMeta?.payload &&
    Date.now() - defMeta.updatedAtMs < MIN_FIRESTORE_DIRECT_READ_MS
  ) {
    const payloadVal = defMeta.payload;
    const remoteLogs: BackgroundServiceLogEntry[] = Array.isArray(payloadVal?.bgLogs)
      ? payloadVal.bgLogs
          .map(sanitizeBgLogEntry)
          .filter((x: BackgroundServiceLogEntry | null): x is BackgroundServiceLogEntry => x !== null)
      : [];
    const mergedMap = new Map<string, BackgroundServiceLogEntry>();
    for (const item of [...remoteLogs, ...localLogs]) {
      if (item && item.id && !mergedMap.has(item.id)) {
        mergedMap.set(item.id, item);
      }
    }
    const merged = Array.from(mergedMap.values())
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, MAX_BG_LOGS);
    saveLocalBackgroundServiceLogs(merged);
    const activeAlert =
      Array.isArray(payloadVal?.alert) && payloadVal.alert.length >= 3
        ? payloadVal.alert.slice(0, 3).map(String)
        : null;
    return {
      logs: merged,
      activeAlert,
      updatedAt: defMeta.updatedAtMs,
    };
  }
  if (isFirestoreReadBackedOff()) {
    return { logs: localLogs, activeAlert: null, updatedAt: Date.now() };
  }
  try {
    const res = await fetch(FIRESTORE_DOC_URL, { cache: "no-store" });
    if (!res.ok) {
      noteFirestoreQuotaError(res.status);
      return { logs: localLogs, activeAlert: null, updatedAt: Date.now() };
    }
    const docData = await res.json();
    const payloadVal = fromFirestoreRestValue(docData?.fields?.payload);
    const updatedAtIso =
      fromFirestoreRestValue(docData?.fields?.updatedAt) || docData?.updateTime || "";
    const updatedAtMs = updatedAtIso ? Date.parse(updatedAtIso) || Date.now() : Date.now();
    if (payloadVal && typeof payloadVal === "object") {
      setCachedMetaForMasjid("default", {
        ownerId: docData?.fields?.ownerId?.stringValue || "masjid_pin_admin",
        createdAt: docData?.fields?.createdAt?.timestampValue || null,
        payload: payloadVal,
        updatedAtMs: Date.now(),
      });
    }
    const remoteLogs: BackgroundServiceLogEntry[] = Array.isArray(payloadVal?.bgLogs)
      ? payloadVal.bgLogs
          .map(sanitizeBgLogEntry)
          .filter((x: BackgroundServiceLogEntry | null): x is BackgroundServiceLogEntry => x !== null)
      : [];
    const mergedMap = new Map<string, BackgroundServiceLogEntry>();
    for (const item of [...remoteLogs, ...localLogs]) {
      if (item && item.id && !mergedMap.has(item.id)) {
        mergedMap.set(item.id, item);
      }
    }
    const merged = Array.from(mergedMap.values())
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, MAX_BG_LOGS);
    saveLocalBackgroundServiceLogs(merged);
    const activeAlert =
      Array.isArray(payloadVal?.alert) && payloadVal.alert.length >= 3
        ? payloadVal.alert.slice(0, 3).map(String)
        : null;
    return {
      logs: merged,
      activeAlert,
      updatedAt: updatedAtMs,
    };
  } catch {
    return { logs: localLogs, activeAlert: null, updatedAt: Date.now() };
  }
}

export async function clearBackgroundServiceLogsInFirestore(): Promise<boolean> {
  if (typeof window !== "undefined") {
    try {
      localStorage.removeItem(BG_SERVICE_LOGS_STORAGE_KEY);
    } catch {
      // ignore
    }
  }
  const defMeta = getCachedMetaForMasjid("default");
  if (defMeta?.payload && typeof defMeta.payload === "object") {
    defMeta.payload.bgLogs = [];
  }
  return true;
}

export async function pullConfigFromFirestoreRest(
  force: boolean = false,
  masjidId: string = "default"
): Promise<{ config: MasjidConfig; updatedAt: number; hasExplicitTvTheme?: boolean } | null> {
  const normId = normalizeSyncMasjidId(masjidId);
  const cachedMeta = getCachedMetaForMasjid(normId);
  if (
    !force &&
    cachedMeta?.payload &&
    Date.now() - cachedMeta.updatedAtMs < MIN_FIRESTORE_DIRECT_READ_MS
  ) {
    const cachedRaw = cachedMeta.payload;
    const rawPin = cachedRaw.pin || "1995";
    const pinVal = rawPin === "1234" || rawPin === "7860" ? "1995" : rawPin;
    const ts = Number(cachedRaw.updatedAt || cachedMeta.updatedAtMs || Date.now());
    return {
      config: parseRawSchemaToConfig({ ...cachedRaw, pin: pinVal, updatedAt: ts }),
      updatedAt: ts,
      hasExplicitTvTheme: hasExplicitTvThemeInRawSchema(cachedRaw),
    };
  }
  if (isFirestoreReadBackedOff()) return null;
  try {
    const res = await fetch(getFirestoreDocUrl(normId), { cache: "no-store" });
    if (!res.ok) {
      noteFirestoreQuotaError(res.status);
      return null;
    }
    const docData = await res.json();
    const payloadVal = fromFirestoreRestValue(docData?.fields?.payload);
    if (!payloadVal || typeof payloadVal !== "object") return null;
    setCachedMetaForMasjid(normId, {
      ownerId: docData?.fields?.ownerId?.stringValue || "masjid_pin_admin",
      createdAt: docData?.fields?.createdAt?.timestampValue || null,
      payload: payloadVal,
      updatedAtMs: Date.now(),
    });
    if (normId === "default" && typeof window !== "undefined" && Array.isArray(payloadVal.alert) && payloadVal.alert[0]) {
      try {
        const bridge = (window as any).AndroidStorage;
        if (
          bridge &&
          typeof bridge.getItem === "function" &&
          typeof bridge.setItem === "function" &&
          !bridge.getItem("__LAST_ALERT_ID__")
        ) {
          bridge.setItem("__LAST_ALERT_ID__", String(payloadVal.alert[0]));
        }
      } catch {
        // ignore bridge error
      }
    }
    if (normId === "default" && Array.isArray(payloadVal.bgLogs)) {
      const remoteLogs = payloadVal.bgLogs
        .map(sanitizeBgLogEntry)
        .filter((x: BackgroundServiceLogEntry | null): x is BackgroundServiceLogEntry => x !== null);
      if (remoteLogs.length > 0) {
        saveLocalBackgroundServiceLogs([...remoteLogs, ...loadLocalBackgroundServiceLogs()]);
      }
    }
    const rawPin = fromFirestoreRestValue(docData?.fields?.mobilePin) || payloadVal.pin || "1995";
    const pinVal = rawPin === "1234" || rawPin === "7860" ? "1995" : rawPin;
    const updatedAtIso =
      fromFirestoreRestValue(docData?.fields?.updatedAt) || docData?.updateTime || "";
    const parsedIsoMs = updatedAtIso ? Date.parse(updatedAtIso) : NaN;
    const payloadUpdatedAtMs = Number(payloadVal.updatedAt || 0);
    const updatedAtMs =
      Math.max(
        Number.isFinite(parsedIsoMs) && parsedIsoMs > 0 ? parsedIsoMs : 0,
        Number.isFinite(payloadUpdatedAtMs) && payloadUpdatedAtMs > 0 ? payloadUpdatedAtMs : 0
      ) || Date.now();
    const raw = { ...payloadVal, pin: pinVal, updatedAt: updatedAtMs };
    return {
      config: parseRawSchemaToConfig(raw),
      updatedAt: updatedAtMs,
      hasExplicitTvTheme: hasExplicitTvThemeInRawSchema(payloadVal),
    };
  } catch {
    return null;
  }
}

/** Push configuration to Firebase Cloud Firestore, built-in /api/config endpoint, and Cloud Run origins in parallel for sub-200ms Mobile-to-TV live sync */
export async function syncConfigToServer(
  config: MasjidConfig,
  customSyncUrl?: string,
  alertTuple?: [string, string, string],
  masjidId: string = "default",
  options?: { skipFirestoreRest?: boolean; authToken?: string; accessKey?: string; adminPin?: string }
): Promise<boolean> {
  const normId = normalizeSyncMasjidId(masjidId);
  const payload = serializeConfigToRawSchema(config) as Record<string, any>;
  payload.updatedAt = Date.now();
  if (normId !== "default") {
    payload.masjidId = normId;
  }
  if (alertTuple && alertTuple.length === 3) {
    payload.alert = alertTuple;
  }

  const isNativeApk =
    typeof window !== 'undefined' &&
    (window.location.protocol === 'file:' || Boolean((window as any).__MASJID_TV_APK__));

  const storedSyncUrl =
    typeof window !== 'undefined' ? (localStorage.getItem(SYNC_URL_STORAGE_KEY) || '').trim() : '';
  const targetUrl =
    customSyncUrl !== undefined
      ? customSyncUrl.trim()
      : storedSyncUrl;

  const relayUrls = new Set<string>();
  if (isNativeApk) {
    relayUrls.add(appendSyncMasjidQuery(targetUrl || DEFAULT_CLOUD_SYNC_URL, normId));
    relayUrls.add(appendSyncMasjidQuery(DEFAULT_CLOUD_SYNC_URL, normId));
    relayUrls.add(appendSyncMasjidQuery(DEV_CLOUD_SYNC_URL, normId));
  } else {
    relayUrls.add(appendSyncMasjidQuery('/api/config', normId));
    if (targetUrl && targetUrl !== '/api/config') {
      relayUrls.add(appendSyncMasjidQuery(targetUrl, normId));
    }
    if (typeof window !== 'undefined' && window.location?.origin) {
      const origin = window.location.origin;
      if (!DEFAULT_CLOUD_SYNC_URL.startsWith(origin)) {
        relayUrls.add(appendSyncMasjidQuery(DEFAULT_CLOUD_SYNC_URL, normId));
      }
      if (!DEV_CLOUD_SYNC_URL.startsWith(origin)) {
        relayUrls.add(appendSyncMasjidQuery(DEV_CLOUD_SYNC_URL, normId));
      }
    }
  }

  const relayPayload = { ...payload, __clientPushedFirestore: true };
  const authHeaders: Record<string, string> = { 'Content-Type': 'application/json' };
  if (options?.authToken && options.authToken.trim()) {
    authHeaders['Authorization'] = `Bearer ${options.authToken.trim()}`;
  }
  const effectiveAccessKey = (
    options?.accessKey ||
    (syncAccessKeyProvider ? syncAccessKeyProvider(normId) : '') ||
    ''
  ).trim();
  if (effectiveAccessKey) {
    authHeaders['X-Masjid-Access-Key'] = effectiveAccessKey;
  }
  if (options?.adminPin && /^\d{4}$/.test(options.adminPin.trim())) {
    authHeaders['X-Masjid-Pin'] = options.adminPin.trim();
  }
  const postToUrl = (url: string, bodyObj: Record<string, any>) =>
    fetch(url, {
      method: url.includes('firebaseio.com') || url.includes('firebasedatabase.app') ? 'PUT' : 'POST',
      headers: authHeaders,
      body: JSON.stringify(bodyObj),
    })
      .then((res) => res.ok)
      .catch(() => false);

  // Offline guard: queue pending sync locally without firing futile network requests
  if (!isBrowserOnline()) {
    queuePendingOfflineConfigSync(config, customSyncUrl, alertTuple);
    return false;
  }

  // Fire Firestore commit (for default masjid) AND all relay POSTs simultaneously so TV receives SSE / /api/config & onSnapshot in <200ms
  const primaryRelayUrl = appendSyncMasjidQuery(
    isNativeApk ? (targetUrl || DEFAULT_CLOUD_SYNC_URL) : '/api/config',
    normId
  );
  const shouldRestCommit = !options?.skipFirestoreRest && (normId === 'default' || Boolean(options?.authToken));
  const [firestoreOk, ...relayResults] = await Promise.all([
    shouldRestCommit ? pushConfigToFirestoreRest(payload, normId, options?.authToken).catch(() => false) : Promise.resolve(true),
    ...Array.from(relayUrls).map((u) => postToUrl(u, relayPayload)),
  ]);

  const anyRelayOk = relayResults.some(Boolean);
  if (shouldRestCommit && !firestoreOk && anyRelayOk) {
    // If client could not reach Firestore directly, tell primary relay server to commit to Firestore
    void postToUrl(primaryRelayUrl, payload);
  }

  const syncedOk = Boolean((shouldRestCommit ? firestoreOk : false) || anyRelayOk);
  if (syncedOk) {
    clearPendingOfflineConfigSync();
  } else {
    queuePendingOfflineConfigSync(config, customSyncUrl, alertTuple);
  }

  return syncedOk;
}

export const PENDING_SYNC_STORAGE_KEY = 'masjid-pending-cloud-sync-v1';

interface PendingOfflineSyncRecord {
  rawSchema: Record<string, any>;
  signature: string;
  customSyncUrl?: string;
  alertTuple?: [string, string, string];
  queuedAt: number;
}

export function queuePendingOfflineConfigSync(
  config: MasjidConfig,
  customSyncUrl?: string,
  alertTuple?: [string, string, string]
): void {
  if (typeof window === 'undefined') return;
  try {
    const rawSchema = serializeConfigToRawSchema(config);
    const record: PendingOfflineSyncRecord = {
      rawSchema,
      signature: computeConfigContentSignature(rawSchema),
      customSyncUrl,
      alertTuple,
      queuedAt: Date.now(),
    };
    localStorage.setItem(PENDING_SYNC_STORAGE_KEY, JSON.stringify(record));
  } catch {
    // Ignore storage errors
  }
}

export function getPendingOfflineConfigSync(): PendingOfflineSyncRecord | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(PENDING_SYNC_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && parsed.rawSchema) {
      return parsed as PendingOfflineSyncRecord;
    }
  } catch {
    // Ignore parse errors
  }
  return null;
}

export function clearPendingOfflineConfigSync(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(PENDING_SYNC_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

let isFlushingPendingSync = false;
let syncAuthTokenProvider: (() => Promise<string | null>) | null = null;
let syncAccessKeyProvider: ((masjidId: string) => string | null) | null = null;

export function registerSyncAuthTokenProvider(provider: () => Promise<string | null>): void {
  syncAuthTokenProvider = provider;
}

export function registerSyncAccessKeyProvider(provider: (masjidId: string) => string | null): void {
  syncAccessKeyProvider = provider;
}

/**
 * Flush any offline-queued settings (such as Sehri/Iftar adjustments or Ramadan manual timetable)
 * automatically when network connectivity returns, avoiding duplicate requests.
 */
export async function flushPendingOfflineConfigSync(): Promise<boolean> {
  if (isFlushingPendingSync || !isBrowserOnline()) return false;
  const pending = getPendingOfflineConfigSync();
  if (!pending) return false;
  isFlushingPendingSync = true;
  try {
    const pendingMasjidId = normalizeSyncMasjidId(pending.rawSchema?.masjidId);
    let authToken: string | undefined;
    if (syncAuthTokenProvider) {
      const token = await syncAuthTokenProvider().catch(() => null);
      if (token) {
        authToken = token;
      }
    }
    const accessKey =
      (syncAccessKeyProvider ? syncAccessKeyProvider(pendingMasjidId) : null) || undefined;
    if ((syncAuthTokenProvider || syncAccessKeyProvider) && !authToken && !accessKey) {
      return false;
    }
    const cfg = parseRawSchemaToConfig(pending.rawSchema);
    const ok = await syncConfigToServer(cfg, pending.customSyncUrl, pending.alertTuple, pendingMasjidId, {
      authToken,
      accessKey,
    });
    if (ok) {
      clearPendingOfflineConfigSync();
    }
    return ok;
  } catch {
    return false;
  } finally {
    isFlushingPendingSync = false;
  }
}

export function isBrowserOnline(): boolean {
  if (typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean') {
    return navigator.onLine;
  }
  return true;
}

export async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs: number = 5000
): Promise<Response> {
  if (typeof AbortController === 'undefined') {
    return fetch(url, init);
  }
  const controller = new AbortController();
  const externalSignal = init.signal;
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', () => controller.abort(), { once: true });
    }
  }
  const timer = setTimeout(() => {
    try {
      controller.abort();
    } catch {
      // ignore
    }
  }, timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export function computeHeartbeatBackoffMs(consecutiveFailures: number, isOnline: boolean = true): number {
  if (!isOnline) return 60_000;
  if (consecutiveFailures <= 0) return 0;
  // Lightweight backoff: 15s -> 30s -> 60s cap to avoid battery/CPU churn during extended outages
  const shift = Math.min(Math.max(0, consecutiveFailures - 1), 2);
  return Math.min(60_000, TV_HEARTBEAT_INTERVAL_MS * (1 << shift));
}

/** Pull latest configuration from built-in /api/config (or DEFAULT_CLOUD_SYNC_URL on APK), with Cloud Firestore as fallback to conserve Firebase daily read quota */
export async function fetchConfigFromServer(
  customSyncUrl?: string,
  masjidId: string = "default"
): Promise<{ config: MasjidConfig; updatedAt: number; hasExplicitTvTheme?: boolean } | null> {
  const normId = normalizeSyncMasjidId(masjidId);
  const cachedCandidate = getCachedFirestoreCandidate(normId);
  if (!isBrowserOnline()) {
    return cachedCandidate;
  }

  const isNativeApk =
    typeof window !== 'undefined' &&
    (window.location.protocol === 'file:' || Boolean((window as any).__MASJID_TV_APK__));
  const storedSyncUrl =
    typeof window !== 'undefined' ? (localStorage.getItem(SYNC_URL_STORAGE_KEY) || '').trim() : '';
  const targetUrl =
    customSyncUrl !== undefined
      ? customSyncUrl.trim()
      : storedSyncUrl;

  const fetchJsonCandidate = async (
    url: string
  ): Promise<{ config: MasjidConfig; updatedAt: number; hasExplicitTvTheme?: boolean } | null> => {
    try {
      const res = await fetchWithTimeout(url, { cache: 'no-store' }, 6000);
      if (!res.ok) return null;
      const data = await res.json();
      if (data?.empty) return null;
      const raw = data?.rawSchema || data;
      if (raw && (raw.pr || raw.masjid)) {
        const ts = Number(data?.updatedAt || raw.updatedAt || 0);
        return {
          config: parseRawSchemaToConfig(raw),
          updatedAt: ts > 0 ? ts : Date.now(),
          hasExplicitTvTheme: hasExplicitTvThemeInRawSchema(raw) || hasExplicitTvThemeInRawSchema(data),
        };
      }
    } catch {
      // Offline, timeout, or static environment
    }
    return null;
  };

  const relayUrl = appendSyncMasjidQuery(
    isNativeApk ? (targetUrl || DEFAULT_CLOUD_SYNC_URL) : '/api/config',
    normId
  );

  const relayPromise = fetchJsonCandidate(relayUrl);
  const extraPromise =
    !isNativeApk && targetUrl && targetUrl !== '/api/config'
      ? fetchJsonCandidate(appendSyncMasjidQuery(targetUrl, normId))
      : Promise.resolve(null);

  const [relayCandidate, extraCandidate] = await Promise.all([relayPromise, extraPromise]);
  if (relayCandidate || extraCandidate) {
    const primaryBest = pickFresherConfigCandidate([
      relayCandidate,
      extraCandidate,
      cachedCandidate,
    ]);
    if (primaryBest) {
      return primaryBest;
    }
  }

  // Only hit Firestore REST directly when /api/config is unreachable or empty (throttled to MIN_FIRESTORE_DIRECT_READ_MS)
  const firestoreCandidate = await pullConfigFromFirestoreRest(false, normId);
  return pickFresherConfigCandidate([
    relayCandidate,
    firestoreCandidate,
    extraCandidate,
    cachedCandidate,
  ]);
}

export const TV_HEARTBEAT_INTERVAL_MS = 15_000;
export const TV_SUBSCRIPTION_STALE_MS = 45_000;

export interface TvConnectionHealthState {
  lastHeartbeatSentAt: number;
  lastHeartbeatAckAt: number;
  lastSseEventAt: number;
  lastSnapshotAt: number;
  sseReadyState: number; // 0 = CONNECTING, 1 = OPEN, 2 = CLOSED, -1 = UNSUPPORTED
  snapshotConnected: boolean;
  consecutiveFailures: number;
  reconnectCount: number;
}

export interface TvHeartbeatEvaluation {
  isHealthy: boolean;
  shouldReconnectSse: boolean;
  shouldResubscribeSnapshot: boolean;
  shouldPingServer: boolean;
  shouldTriggerAntiIdlePulse: boolean;
  shouldEnforceWakeLock: boolean;
  reason:
    | 'healthy'
    | 'offline'
    | 'sse_closed'
    | 'sse_stale'
    | 'snapshot_disconnected'
    | 'heartbeat_timeout';
}

/**
 * Pure validator for TV emulator socket (SSE) and Firestore subscription health.
 * Detects closed or stale SSE streams, dropped Firestore onSnapshot listeners, or
 * unacknowledged heartbeats, handles browser offline state without storming sockets,
 * and ALWAYS signals wake-lock enforcement + anti-idle pulse completely independent of internet connectivity.
 */
export function evaluateTvConnectionHeartbeat(
  state: TvConnectionHealthState,
  nowMs: number = Date.now(),
  staleThresholdMs: number = TV_SUBSCRIPTION_STALE_MS,
  isOnline: boolean = true
): TvHeartbeatEvaluation {
  if (!isOnline) {
    return {
      isHealthy: false,
      shouldReconnectSse: false,
      shouldResubscribeSnapshot: false,
      shouldPingServer: false,
      shouldTriggerAntiIdlePulse: true,
      shouldEnforceWakeLock: true,
      reason: 'offline',
    };
  }

  const sseSupported = state.sseReadyState >= 0;
  const sseClosed = sseSupported && state.sseReadyState === 2;
  const sseStale =
    sseSupported &&
    state.lastSseEventAt > 0 &&
    nowMs - state.lastSseEventAt > staleThresholdMs;

  const backoffMs = computeHeartbeatBackoffMs(state.consecutiveFailures, isOnline);
  const backoffElapsed =
    state.consecutiveFailures < 2 ||
    state.lastHeartbeatSentAt === 0 ||
    nowMs - state.lastHeartbeatSentAt >= backoffMs;

  const shouldReconnectSse = Boolean((sseClosed || sseStale) && backoffElapsed);

  const snapshotStaleAfterFailures =
    state.consecutiveFailures >= 2 &&
    (state.lastSnapshotAt === 0 || nowMs - state.lastSnapshotAt > staleThresholdMs * 2);
  const shouldResubscribeSnapshot = Boolean(
    (!state.snapshotConnected || snapshotStaleAfterFailures) && backoffElapsed
  );

  const heartbeatTimedOut =
    state.consecutiveFailures >= 2 ||
    (state.lastHeartbeatSentAt > 0 &&
      state.lastHeartbeatAckAt > 0 &&
      state.lastHeartbeatSentAt - state.lastHeartbeatAckAt > staleThresholdMs);

  let reason: TvHeartbeatEvaluation['reason'] = 'healthy';
  if (sseClosed) {
    reason = 'sse_closed';
  } else if (sseStale) {
    reason = 'sse_stale';
  } else if (!state.snapshotConnected || snapshotStaleAfterFailures) {
    reason = 'snapshot_disconnected';
  } else if (heartbeatTimedOut) {
    reason = 'heartbeat_timeout';
  }

  const anyIssue =
    sseClosed ||
    sseStale ||
    !state.snapshotConnected ||
    snapshotStaleAfterFailures ||
    heartbeatTimedOut;

  return {
    isHealthy: !anyIssue,
    shouldReconnectSse,
    shouldResubscribeSnapshot,
    shouldPingServer: backoffElapsed,
    shouldTriggerAntiIdlePulse: true,
    shouldEnforceWakeLock: true,
    reason,
  };
}

/**
 * Lightweight zero-Firestore-quota heartbeat ping with AbortController timeout
 * to validate live server/socket reachability without hanging on dead Wi-Fi sockets.
 */
export async function sendTvHeartbeatPing(
  customSyncUrl?: string,
  masjidId: string = "default"
): Promise<{ ok: boolean; offlineFallback?: boolean; serverTime: number; updatedAt: number }> {
  const normId = normalizeSyncMasjidId(masjidId);
  const cached = getCachedFirestoreCandidate(normId);
  if (!isBrowserOnline()) {
    return {
      ok: false,
      offlineFallback: Boolean(cached),
      serverTime: Date.now(),
      updatedAt: cached?.updatedAt || 0,
    };
  }

  const isNativeApk =
    typeof window !== 'undefined' &&
    (window.location.protocol === 'file:' || Boolean((window as any).__MASJID_TV_APK__));
  const storedSyncUrl =
    typeof window !== 'undefined' ? (localStorage.getItem(SYNC_URL_STORAGE_KEY) || '').trim() : '';
  const targetUrl =
    customSyncUrl !== undefined ? customSyncUrl.trim() : storedSyncUrl;

  const baseConfigUrl = isNativeApk
    ? targetUrl || DEFAULT_CLOUD_SYNC_URL
    : targetUrl && targetUrl !== '/api/config'
    ? targetUrl
    : '/api/config';

  const baseHeartbeatUrl = baseConfigUrl.endsWith('/api/config')
    ? `${baseConfigUrl.slice(0, -'/api/config'.length)}/api/heartbeat`
    : '/api/heartbeat';
  const heartbeatUrl = appendSyncMasjidQuery(baseHeartbeatUrl, normId);

  try {
    const res = await fetchWithTimeout(heartbeatUrl, { cache: 'no-store' }, 4000);
    if (res.ok) {
      const data = await res.json();
      return {
        ok: true,
        serverTime: Number(data?.ts) || Date.now(),
        updatedAt: Number(data?.updatedAt) || 0,
      };
    }
  } catch {
    // Offline or timeout; never throw or stall TV wake-lock loop
  }

  return {
    ok: false,
    offlineFallback: Boolean(cached),
    serverTime: Date.now(),
    updatedAt: cached?.updatedAt || 0,
  };
}

/** Fetch real Sunrise & Sunset from Sunrise-Sunset API, AlAdhan API, Open-Meteo API, or NOAA astronomical calculation */
export async function fetchSunriseSunset(
  lat: number = 23.741521,
  lng: number = 85.745422,
  sunriseOff: number = 0,
  sunsetOff: number = 0,
  now: Date = new Date()
): Promise<{ sunrise: string; sunset: string; rawSunrise: string; rawSunset: string } | null> {
  const srOffsetNum = Number(sunriseOff) || 0;
  const ssOffsetNum = Number(sunsetOff) || 0;
  const istYmd = getIstDateKey(now);
  const [yStr, mStr, dStr] = istYmd.split("-");
  const istDmy = `${dStr}-${mStr}-${yStr}`;

  const toIstMinutes = (d: Date): number => {
    try {
      const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).formatToParts(d);
      const h = parseInt(parts.find((p) => p.type === "hour")?.value || "0", 10) % 24;
      const m = parseInt(parts.find((p) => p.type === "minute")?.value || "0", 10);
      return h * 60 + m;
    } catch {
      const utcMin = d.getUTCHours() * 60 + d.getUTCMinutes();
      return (utcMin + 330) % 1440;
    }
  };

  try {
    let rawSrMin: number | null = null;
    let rawSsMin: number | null = null;

    // Only query external HTTP APIs when online; when offline jump immediately to exact NOAA astronomical fallback
    if (isBrowserOnline()) {
      // 1. Primary: sunrise-sunset.org JSON API with explicit IST YYYY-MM-DD date
      try {
        const res = await fetchWithTimeout(
          `https://api.sunrise-sunset.org/json?lat=${lat}&lng=${lng}&date=${istYmd}&formatted=0`,
          {},
          8000
        );
        if (res.ok) {
          const json = await res.json();
          const sunriseIso = json.results?.sunrise || json.sunrise;
          const sunsetIso = json.results?.sunset || json.sunset;
          if (sunriseIso && sunsetIso) {
            const srDate = new Date(sunriseIso);
            const ssDate = new Date(sunsetIso);
            if (!isNaN(srDate.getTime()) && !isNaN(ssDate.getTime())) {
              rawSrMin = toIstMinutes(srDate);
              rawSsMin = toIstMinutes(ssDate);
            }
          }
        }
      } catch {
        // Try next source
      }

      // 2. Fallback 1: AlAdhan API timings for today's IST date
      if (rawSrMin === null || rawSsMin === null) {
        try {
          const alRes = await fetchWithTimeout(
            `https://api.aladhan.com/v1/timings/${istDmy}?latitude=${lat}&longitude=${lng}&method=1&school=1`,
            {},
            8000
          );
          if (alRes.ok) {
            const alJson = await alRes.json();
            const t = alJson?.data?.timings;
            if (t?.Sunrise && t?.Sunset) {
              rawSrMin = toMin(t.Sunrise);
              rawSsMin = toMin(t.Sunset);
            }
          }
        } catch {
          // Try next source
        }
      }

      // 3. Fallback 2: Open-Meteo daily sunrise/sunset in Asia/Kolkata
      if (rawSrMin === null || rawSsMin === null) {
        try {
          const omRes = await fetchWithTimeout(
            `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&daily=sunrise,sunset&timezone=Asia%2FKolkata&forecast_days=1`,
            {},
            8000
          );
          if (omRes.ok) {
            const omJson = await omRes.json();
            const srStr = omJson?.daily?.sunrise?.[0];
            const ssStr = omJson?.daily?.sunset?.[0];
            if (typeof srStr === "string" && typeof ssStr === "string") {
              const srPart = srStr.split("T")[1] || srStr;
              const ssPart = ssStr.split("T")[1] || ssStr;
              rawSrMin = toMin(srPart);
              rawSsMin = toMin(ssPart);
            }
          }
        } catch {
          // Fall back to NOAA astronomical calculation
        }
      }
    }

    // 4. Fallback 3: Exact NOAA astronomical calculation for (lat, lng, istDate)
    if (rawSrMin === null || rawSsMin === null) {
      const astro = computeAstronomicalSunTimes(lat, lng, now);
      rawSrMin = toMin(astro.rawSunrise);
      rawSsMin = toMin(astro.rawSunset);
    }

    const rawSr = minToHHMM(rawSrMin);
    const rawSs = minToHHMM(rawSsMin);
    setRawSunTimes(rawSr, rawSs, now);

    return {
      sunrise: minToHHMM(rawSrMin + srOffsetNum),
      sunset: minToHHMM(rawSsMin + ssOffsetNum),
      rawSunrise: rawSr,
      rawSunset: rawSs,
    };
  } catch (e) {
    console.warn("Could not fetch sunrise/sunset API, using astronomical fallback", e);
    const astro = computeAstronomicalSunTimes(lat, lng, now);
    setRawSunTimes(astro.rawSunrise, astro.rawSunset, now);
    return {
      sunrise: minToHHMM(toMin(astro.rawSunrise) + srOffsetNum),
      sunset: minToHHMM(toMin(astro.rawSunset) + ssOffsetNum),
      rawSunrise: astro.rawSunrise,
      rawSunset: astro.rawSunset,
    };
  }
}

export const WEATHER_CACHE_KEY = "masjid-weather-cache-v2";
const LEGACY_WEATHER_CACHE_KEY = "masjid-weather-cache-v1";
const WEATHER_CACHE_MAX_AGE_MS = 3 * 60 * 60 * 1000; // 3 hours offline cache fallback

function readCachedWeather(
  lat: number,
  lng: number,
  maxAgeMs: number = WEATHER_CACHE_MAX_AGE_MS,
  requireGoogleSource: boolean = false
): WeatherData | null {
  if (typeof window === "undefined") return null;
  try {
    // Flush legacy Open-Meteo v1 cache once so stale phantom rain entries never persist
    if (localStorage.getItem(LEGACY_WEATHER_CACHE_KEY)) {
      localStorage.removeItem(LEGACY_WEATHER_CACHE_KEY);
    }
    const raw = localStorage.getItem(WEATHER_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      parsed.data &&
      typeof parsed.ts === "number" &&
      Date.now() - parsed.ts <= maxAgeMs &&
      Math.abs(Number(parsed.lat) - lat) < 0.05 &&
      Math.abs(Number(parsed.lng) - lng) < 0.05
    ) {
      const data = parsed.data as WeatherData;
      if (requireGoogleSource && data.source !== "google") {
        return null;
      }
      return data;
    }
  } catch {
    // Ignore storage parse error
  }
  return null;
}

function writeCachedWeather(lat: number, lng: number, weather: WeatherData): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(
      WEATHER_CACHE_KEY,
      JSON.stringify({ lat, lng, ts: Date.now(), data: weather })
    );
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Fetch real Weather from Google Maps Platform Weather API (primary) with 15-minute
 * fresh cache conservation and false-rain protected Open-Meteo fallback if Google Weather
 * is temporarily unavailable.
 */
export async function fetchOpenMeteoWeather(
  lat: number = 23.741521,
  lng: number = 85.745422
): Promise<WeatherData | null> {
  if (!isBrowserOnline()) return readCachedWeather(lat, lng);

  // Reuse fresh (<= 15 min) Google Weather response to stay comfortably within daily API quota
  const freshGoogleCached = readCachedWeather(lat, lng, GOOGLE_WEATHER_CACHE_TTL_MS, true);
  if (freshGoogleCached) {
    return freshGoogleCached;
  }

  // Primary: Google Maps Platform Weather API (currentConditions:lookup via server proxy)
  try {
    const googleResult = await fetchGoogleWeather(lat, lng);
    if (googleResult.data) {
      const weather: WeatherData = {
        ...googleResult.data,
        icon: getWxEmoji(googleResult.data.weatherCode),
      };
      writeCachedWeather(lat, lng, weather);
      return weather;
    }
  } catch {
    // Continue to fallback below
  }

  // Fallback: Open-Meteo (with phantom-drizzle guard so dry skies never falsely trigger rain)
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,rain,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset&timezone=Asia%2FKolkata&forecast_days=7`;
    const res = await fetchWithTimeout(url, { cache: "no-store" }, 8000);
    if (!res.ok) return readCachedWeather(lat, lng);
    const json = await res.json();
    const cur = json.current;
    if (!cur) return readCachedWeather(lat, lng);

    const rawCode = Number(cur.weather_code ?? 0);
    const precipMm = Number(cur.precipitation ?? 0);
    const rainMm = Number(cur.rain ?? 0);
    // Guard against Open-Meteo false drizzle/shower codes when observed rain & precipitation are 0 mm
    const isPhantomLightRain =
      ((rawCode >= 51 && rawCode <= 57) || rawCode === 80) &&
      precipMm <= 0 &&
      rainMm <= 0;
    const weatherCode = isPhantomLightRain ? 3 : rawCode;

    const weather: WeatherData = {
      temp: Math.round(cur.temperature_2m ?? 21),
      humidity: Math.round(cur.relative_humidity_2m ?? 50),
      apparentTemp: Math.round(cur.apparent_temperature ?? 21),
      windSpeed: Math.round(cur.wind_speed_10m ?? 8),
      precipitation: precipMm,
      weatherCode,
      icon: getWxEmoji(weatherCode),
      source: "open-meteo",
    };
    writeCachedWeather(lat, lng, weather);
    return weather;
  } catch {
    return readCachedWeather(lat, lng);
  }
}

export const fetchLiveWeather = fetchOpenMeteoWeather;

export interface ApiPrayerWindow {
  name: string;
  en: string;
  start: string;
  end: string;
  currentIndex: number;
  nextIndex: number;
  isUpcoming?: boolean;
}

export const DEFAULT_API_TIMINGS: Record<string, string> = {
  Fajr: "04:26",
  Sunrise: "05:48",
  Dhuhr: "11:37",
  Asr: "15:47",
  Sunset: "17:29",
  Maghrib: "17:31",
  Isha: "18:41",
};

export const ALADHAN_CACHE_KEY = "masjid-aladhan-cache-v1";

/** Strip timezone suffixes like '04:26 (IST)' and normalize to HH:mm */
export function cleanApiHHMM(val: string | undefined, fallback: string): string {
  if (!val || typeof val !== "string") return fallback;
  return minToHHMM(toMin(val));
}

/**
 * Computes the Main Screen Prayer Start (शुरू वक़्त) and End (आख़िरी वक़्त) card data
 * strictly from API timings (AlAdhan / Sunrise-Sunset API).
 * This is 100% independent of user edits to the 5 regular prayer cards (config.prayers).
 * Once Fajr ends at Sunrise (before Dhuhr start), advances to Dhuhr (`isUpcoming: true`).
 */
export function getApiPrayerStartEnd(
  nowMin: number,
  alAdhanTimings?: Record<string, string> | null,
  rawSunrise?: string,
  rawSunset?: string
): ApiPrayerWindow {
  const t = alAdhanTimings || {};
  const fajr = cleanApiHHMM(t.Fajr, DEFAULT_API_TIMINGS.Fajr);
  const sunrise = cleanApiHHMM(t.Sunrise || rawSunrise, DEFAULT_API_TIMINGS.Sunrise);
  const dhuhr = cleanApiHHMM(t.Dhuhr, DEFAULT_API_TIMINGS.Dhuhr);
  const asr = cleanApiHHMM(t.Asr, DEFAULT_API_TIMINGS.Asr);
  const sunset = cleanApiHHMM(t.Sunset || rawSunset, DEFAULT_API_TIMINGS.Sunset);
  const maghrib = cleanApiHHMM(t.Maghrib || t.Sunset || rawSunset, DEFAULT_API_TIMINGS.Maghrib);
  const isha = cleanApiHHMM(t.Isha, DEFAULT_API_TIMINGS.Isha);

  const apiWindows = [
    { name: "फ़ज्र", en: "FAJR", start: fajr, end: sunrise },
    { name: "ज़ोहर", en: "DHUHR", start: dhuhr, end: asr },
    { name: "अस्र", en: "ASR", start: asr, end: sunset },
    { name: "मग़रिब", en: "MAGHRIB", start: maghrib, end: isha },
    { name: "इशा", en: "ISHA", start: isha, end: fajr },
  ];

  let currentIndex = apiWindows.length - 1;
  for (let i = 0; i < apiWindows.length; i++) {
    if (toMin(apiWindows[i].start) <= nowMin) {
      currentIndex = i;
    }
  }

  let isUpcoming = false;
  // Fajr time ends strictly at Sunrise: between Sunrise and Dhuhr start, advance to Dhuhr
  if (currentIndex === 0 && nowMin >= toMin(sunrise) && nowMin < toMin(dhuhr)) {
    currentIndex = 1;
    isUpcoming = true;
  } else if (currentIndex === 2 && nowMin >= toMin(sunset) && nowMin < toMin(maghrib)) {
    currentIndex = 3;
    isUpcoming = true;
  }

  const nextIndex = (currentIndex + 1) % apiWindows.length;
  const cur = apiWindows[currentIndex];

  return {
    name: cur.name,
    en: cur.en,
    start: cur.start,
    end: cur.end,
    currentIndex,
    nextIndex,
    isUpcoming,
  };
}

/**
 * Synchronously resolves today's AlAdhan / NOAA astronomical prayer timings from local cache
 * (matching today's IST date + location + calculation method + school) or computes them
 * deterministically offline so startup/refresh never flickers before async API fetches complete.
 */
export function getSyncAlAdhanData(
  lat: number = 23.741521,
  lng: number = 85.745422,
  method: string = "1",
  school: string = "1",
  now: Date = new Date()
): { timings: Record<string, string>; hijri: any } {
  const ist = getIstClockParts(now);
  const dateStr = `${String(ist.day).padStart(2, "0")}-${String(ist.month).padStart(
    2,
    "0"
  )}-${ist.year}`;

  if (typeof window !== "undefined") {
    try {
      const cached = localStorage.getItem(ALADHAN_CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        const cachedDate = parsed?.meta?.dateStr || parsed?.hijri?.gregorianDate;
        const metaMatches =
          !parsed?.meta ||
          (Math.abs(Number(parsed.meta.lat) - lat) < 0.01 &&
            Math.abs(Number(parsed.meta.lng) - lng) < 0.01 &&
            String(parsed.meta.method) === String(method) &&
            String(parsed.meta.school) === String(school));
        if (parsed && parsed.timings && cachedDate === dateStr && metaMatches) {
          return {
            timings: parsed.timings,
            hijri: parsed.hijri,
          };
        }
      }
    } catch {
      // Ignore parse errors
    }
  }

  return {
    timings: computeAstronomicalPrayerTimings(lat, lng, method, school, now),
    hijri: undefined,
  };
}

/** Fetch AlAdhan API prayer start & end timings with offline cache fallback */
export async function fetchAlAdhanTimings(
  lat: number = 23.741521,
  lng: number = 85.745422,
  method: string = "1",
  school: string = "1",
  now: Date = new Date()
): Promise<{ timings: Record<string, string>; hijri: any } | null> {
  const ist = getIstClockParts(now);
  const dateStr = `${String(ist.day).padStart(2, "0")}-${String(ist.month).padStart(
    2,
    "0"
  )}-${ist.year}`;

  try {
    if (isBrowserOnline()) {
      const url = `https://api.aladhan.com/v1/timings/${dateStr}?latitude=${lat}&longitude=${lng}&method=${method}&school=${school}`;
      const res = await fetchWithTimeout(url, { cache: "no-store" }, 8000);
      if (res.ok) {
        const json = await res.json();
        if (json.code === 200 && json.data) {
          const hijriWithDate = json.data.date?.hijri
            ? {
                ...json.data.date.hijri,
                gregorianDate: json.data.date?.gregorian?.date || dateStr,
              }
            : undefined;
          const result = {
            timings: json.data.timings,
            hijri: hijriWithDate,
          };
          if (typeof window !== "undefined") {
            try {
              localStorage.setItem(
                ALADHAN_CACHE_KEY,
                JSON.stringify({
                  ...result,
                  meta: { lat, lng, method: String(method), school: String(school), dateStr },
                })
              );
            } catch {
              // Ignore storage quota errors
            }
          }
          return result;
        }
      }
    }
  } catch {
    // Offline or CORS restricted; fall back to local cache / astronomical calculation
  }

  return getSyncAlAdhanData(lat, lng, method, school, now);
}

/**
 * Builds two identical halves of repeated announcement items for a seamless
 * infinite 0% -> -50% CSS marquee loop, with an 8-character gap after each item.
 */
export function buildMarqueeLoop(
  rawText: string,
  gapChars: number = 8,
  minHalfChars: number = 160,
  speed: number = DEFAULT_ANN_SPEED
): { items: string[]; copiesPerHalf: number; durationSec: number; gapChars: number } {
  const clean = (rawText || "").trim() || defaultConfig.annText;
  const unitLen = Math.max(1, clean.length + gapChars);
  const copiesPerHalf = Math.max(2, Math.ceil(minHalfChars / unitLen));
  const totalCopies = copiesPerHalf * 2;
  const items = Array.from({ length: totalCopies }, () => clean);
  const normSpeed = normalizeAnnSpeed(speed);
  const cps = getMarqueeCharsPerSec(normSpeed);
  const minDuration = normSpeed <= DEFAULT_ANN_SPEED ? 12 : 6;
  const durationSec = Math.max(minDuration, Math.round((copiesPerHalf * unitLen) / cps));
  return { items, copiesPerHalf, durationSec, gapChars };
}

/**
 * Resolves the permanent daily Sehri End and Iftar timings for the Masjid TV Right Card.
 * - Mode 2 Priority (Ramadan Manual Mode): During the configured Ramadan date range, uses manually entered
 *   Sehri End & Iftar timings as final values (never applies automatic adjustments). Flags missing entries
 *   without silently substituting an incorrect time.
 * - Mode 1 (Automatic Mode): Used when Ramadan Manual Mode is disabled or outside the Ramadan date range.
 *   Sehri End = Fajr Adhan - 3 minutes + Sehri Adjustment
 *   Iftar     = Maghrib Adhan + Iftar Adjustment (never Maghrib Jamaat)
 */
export function resolveDailySehriIftar(
  config: MasjidConfig,
  hijriInfo: HijriRamadanInfo,
  dateOrDateKey?: Date | string
): DailySehriIftarInfo {
  const currentDateKey =
    typeof dateOrDateKey === 'string' && isValidIsoDate(dateOrDateKey)
      ? dateOrDateKey
      : dateOrDateKey instanceof Date
      ? getIstDateKey(dateOrDateKey)
      : getIstDateKey(new Date());

  const fajrAdhan = config.prayers[0]?.adhan || defaultConfig.prayers[0].adhan;
  const maghribAdhan = config.prayers[3]?.adhan || defaultConfig.prayers[3].adhan;

  return resolveSehriIftarForDate({
    fajrAdhan,
    maghribAdhan,
    sehriAdjustmentMin: config.ram?.sehriAdjustmentMin ?? 0,
    iftarAdjustmentMin: config.ram?.iftarAdjustmentMin ?? 0,
    manualTimetable: config.ram?.manualTimetable,
    currentDateKey,
    hijriInfo,
    rozaDayOverride: config.ram?.rozaDayOverride,
    autoCalcHijri: config.ram?.autoCalc !== false,
  });
}

/**
 * Resolves the complete live Mobile Home Screen Sehri & Iftar countdown state for `now`,
 * automatically calculating today and tomorrow using the existing prayer-time / Ramadan timetable system.
 */
export function getMobileSehriIftarState(
  config: MasjidConfig,
  now: Date = new Date()
): MobileSehriIftarState {
  const ist = getIstClockParts(now);
  const tomorrowDate = new Date(now.getTime() + 86400000);
  const tomorrowDateKey = addDaysToIsoDate(ist.dateKey, 1) || getIstDateKey(tomorrowDate);
  const todayHijri = computeHijriAndRamadan(now, config.hijriOffset);
  const tomorrowHijri = computeHijriAndRamadan(tomorrowDate, config.hijriOffset);

  const todayInfo = resolveDailySehriIftar(config, todayHijri, ist.dateKey);
  const tomorrowInfo = resolveDailySehriIftar(config, tomorrowHijri, tomorrowDateKey);

  const fajrAdhan = config.prayers[0]?.adhan || defaultConfig.prayers[0].adhan;
  const maghribAdhan = config.prayers[3]?.adhan || defaultConfig.prayers[3].adhan;
  const fallbackSehriHHMM = calculateAutoSehriEnd(fajrAdhan, config.ram?.sehriAdjustmentMin ?? 0);
  const fallbackIftarHHMM = calculateAutoIftar(maghribAdhan, config.ram?.iftarAdjustmentMin ?? 0);

  return computeMobileSehriIftarState({
    todayInfo,
    tomorrowInfo,
    fallbackSehriHHMM,
    fallbackIftarHHMM,
    nowSec: ist.nowSec,
  });
}

export interface LeftCardSlide {
  type: 'jumah' | 'ramadan' | 'ram_count' | 'ram_countdown' | 'tar' | 'fitr' | 'adha';
  title: string;
  enTitle: string;
  color: string;
  rows: Array<{ label: string; val: string; period: string }>;
}

/**
 * Builds the left carousel slides for the TV Main Screen.
 * - `config.ram.on` controls only the Ramadan-specific features (Sehri/Iftar schedule and Roza day counter).
 * - The Ramadan remaining days countdown (`ram_countdown`) continues to display even when `config.ram.on` is turned off,
 *   unless explicitly disabled via `config.ram.remainingDaysOn === false`.
 * - Pass `{ includeRamadanScheduleSlide: false }` when the permanent right-side Sehri & Iftar card is active
 *   so Sehri/Iftar timings are never duplicated across both cards.
 */
export function buildLeftCardSlides(
  config: MasjidConfig,
  hijriInfo: HijriRamadanInfo,
  lang?: AppLanguage,
  options?: { includeRamadanScheduleSlide?: boolean }
): LeftCardSlide[] {
  const list: LeftCardSlide[] = [];
  const isEn = (lang ?? config.language) === 'en';
  const includeRamadanScheduleSlide = options?.includeRamadanScheduleSlide !== false;

  // 1. Jumu'ah Slide
  list.push({
    type: 'jumah',
    title: isEn ? "JUMU'AH" : config.jumah.name === 'जुमा' ? 'जुम्मा' : config.jumah.name,
    enTitle: isEn ? 'FRIDAY PRAYER' : "JUMU'AH",
    color: '#F5C518',
    rows: [
      {
        label: isEn ? 'ATHAN' : 'अज़ान',
        val: fmt12(config.jumah.adhan).time,
        period: fmt12(config.jumah.adhan).period,
      },
      {
        label: isEn ? "JAMA'AT" : 'जमात',
        val: fmt12(config.jumah.jamaat).time,
        period: fmt12(config.jumah.jamaat).period,
      },
    ],
  });

  const useAuto = config.ram.autoCalc !== false;
  const effectiveRozaDay =
    !useAuto && config.ram.rozaDayOverride != null
      ? config.ram.rozaDayOverride
      : hijriInfo.autoRozaDay;
  const effectiveRemainingDays =
    !useAuto && config.ram.remainingDaysOverride != null
      ? config.ram.remainingDaysOverride
      : hijriInfo.autoRemainingDays;

  // 2. Ramadan-specific features (Sehri & Iftar Schedule + Roza Day Counter) controlled by Ramadan toggle
  if (config.ram.on) {
    if (includeRamadanScheduleSlide) {
      list.push({
        type: 'ramadan',
        title: isEn ? 'RAMADAN MUBARAK' : 'रमज़ानुल मुबारक',
        enTitle: 'RAMADAN SCHEDULE',
        color: '#2FE6A1',
        rows: [
          {
            label: isEn ? 'SEHRI ENDS' : 'सेहरी आख़िरी',
            val: fmt12(config.ram.sehri).time,
            period: fmt12(config.ram.sehri).period,
          },
          {
            label: isEn ? 'IFTAR TIME' : 'इफ़्तार वक़्त',
            val: fmt12(config.ram.iftar).time,
            period: fmt12(config.ram.iftar).period,
          },
        ],
      });
    }

    // 3. Ramadan Day Counter (live Hijri day or manual override)
    if (config.ram.rozaDayOn !== false) {
      list.push({
        type: 'ram_count',
        title: isEn ? 'RAMADAN MUBARAK' : 'रमज़ानुल मुबारक',
        enTitle: 'RAMADAN COUNTER',
        color: '#FFA028',
        rows: [
          {
            label: isEn ? "TODAY'S FAST" : 'आज का रोज़ा',
            val: isEn ? `Fast #${effectiveRozaDay}` : formatHindiRoza(effectiveRozaDay),
            period: '',
          },
        ],
      });
    }
  }

  // 4. Remaining days of Ramadan countdown (displayed even when Ramadan toggle is off)
  if (config.ram.remainingDaysOn !== false) {
    list.push({
      type: 'ram_countdown',
      title: isEn ? 'RAMADAN COUNTDOWN' : 'रमज़ान की आमद',
      enTitle: 'RAMADAN COUNTDOWN',
      color: '#2FE6A1',
      rows: [
        {
          label: isEn ? 'DAYS REMAINING' : 'बाक़ी दिन',
          val: isEn ? `${effectiveRemainingDays} Days` : `${effectiveRemainingDays} दिन`,
          period: '',
        },
      ],
    });
  }

  // 5. Taraweeh (write only time, no Athan / Jamaat)
  if (config.sp.tar.on) {
    list.push({
      type: 'tar',
      title: isEn ? 'TARAWEEH' : 'नमाज़-ए-तरावीह',
      enTitle: 'TARAWEEH',
      color: '#FFF0A0',
      rows: [
        {
          label: isEn ? 'PRAYER TIME' : 'नमाज़ वक़्त',
          val: fmt12(config.sp.tar.time).time,
          period: fmt12(config.sp.tar.time).period,
        },
      ],
    });
  }

  // 6. Eid-ul-Fitr (write only time of namaz, no place name)
  if (config.sp.fitr.on) {
    list.push({
      type: 'fitr',
      title: isEn ? 'EID-UL-FITR' : 'ईद-उल-फ़ित्र',
      enTitle: 'EID-UL-FITR',
      color: '#2FE6A1',
      rows: [
        {
          label: isEn ? 'PRAYER TIME' : 'नमाज़ वक़्त',
          val: fmt12(config.sp.fitr.time).time,
          period: fmt12(config.sp.fitr.time).period,
        },
      ],
    });
  }

  // 7. Eid-ul-Adha (write only time of namaz, no place name)
  if (config.sp.adha.on) {
    list.push({
      type: 'adha',
      title: isEn ? 'EID-UL-ADHA' : 'ईद-उल-अज़हा',
      enTitle: 'EID-UL-ADHA',
      color: '#F5C518',
      rows: [
        {
          label: isEn ? 'PRAYER TIME' : 'नमाज़ वक़्त',
          val: fmt12(config.sp.adha.time).time,
          period: fmt12(config.sp.adha.time).period,
        },
      ],
    });
  }

  return list;
}

export interface LeftBottomSlide {
  type: 'prayer_window' | 'ram_count' | 'ram_countdown' | 'tar' | 'fitr' | 'adha';
  title: string;
  badge?: string;
  color: string;
  rows: Array<{ label: string; val: string; period: string }>;
}

/**
 * Builds the rotating slides for the BOTTOM section of the Left Card (the prayer start/end area).
 * Jumu'ah stays permanently fixed at the top of the Left Card, while all transitions take place
 * exclusively in the bottom area cycling between Current Prayer Start/End and any active special slides.
 */
export function buildLeftBottomSlides(
  config: MasjidConfig,
  hijriInfo: HijriRamadanInfo,
  apiPrayerWindow: ApiPrayerWindow,
  lang?: AppLanguage
): LeftBottomSlide[] {
  const isEn = (lang ?? config.language) === 'en';
  const startFmt = fmt12(apiPrayerWindow.start);
  const endFmt = fmt12(apiPrayerWindow.end);

  const slides: LeftBottomSlide[] = [
    {
      type: 'prayer_window',
      title: isEn ? apiPrayerWindow.en : apiPrayerWindow.name,
      badge: apiPrayerWindow.isUpcoming
        ? isEn
          ? 'NEXT'
          : 'अगली'
        : isEn
        ? 'CURRENT'
        : 'मौजूदा',
      color: '#FFFFFF',
      rows: [
        {
          label: isEn ? 'START' : 'शुरू वक़्त',
          val: startFmt.time,
          period: startFmt.period,
        },
        {
          label: isEn ? 'END' : 'आख़िरी वक़्त',
          val: endFmt.time,
          period: endFmt.period,
        },
      ],
    },
  ];

  const specialSlides = buildLeftCardSlides(config, hijriInfo, lang, {
    includeRamadanScheduleSlide: false,
  }).filter(
    (s): s is LeftCardSlide & { type: Exclude<LeftBottomSlide['type'], 'prayer_window'> } =>
      s.type !== 'jumah' && s.type !== 'ramadan'
  );

  for (const s of specialSlides) {
    slides.push({
      type: s.type,
      title: s.title,
      color: s.color,
      rows: s.rows,
    });
  }

  return slides;
}

export interface UserReminderPrefs extends Partial<SehriIftarNotificationPrefs> {
  enabled: boolean;
  beforeAthanMin: number; // -1 = Off, 0 = At Athan, >0 = minutes before Athan
  beforeJamaatMin: number; // -1 = Off, 0 = At Jamaat, >0 = minutes before Jamaat
  jumuahLeadMin: number; // -1 = Off, >0 = minutes before Jumu'ah Athan on Fridays
  playSound: boolean;
  vibrate: boolean;
}

export const USER_REMINDER_STORAGE_KEY = 'masjid-user-reminders-v1';

export const DEFAULT_USER_REMINDER_PREFS: UserReminderPrefs = {
  enabled: true,
  beforeAthanMin: 10,
  beforeJamaatMin: 10,
  jumuahLeadMin: 10,
  playSound: true,
  vibrate: true,
  ...DEFAULT_SEHRI_IFTAR_NOTIFICATION_PREFS,
};

export function loadUserReminderPrefs(): UserReminderPrefs {
  if (typeof window === 'undefined') return { ...DEFAULT_USER_REMINDER_PREFS };
  try {
    const raw = localStorage.getItem(USER_REMINDER_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_USER_REMINDER_PREFS };
    const parsed = JSON.parse(raw);
    const siNorm = normalizeSehriIftarNotificationPrefs(parsed);
    return {
      enabled: parsed.enabled !== false,
      beforeAthanMin: 10,
      beforeJamaatMin: 10,
      jumuahLeadMin: 10,
      playSound: parsed.playSound !== false,
      vibrate: parsed.vibrate !== false,
      ...siNorm,
    };
  } catch {
    return { ...DEFAULT_USER_REMINDER_PREFS };
  }
}

export function saveUserReminderPrefs(prefs: UserReminderPrefs): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(USER_REMINDER_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage quota errors
  }
}

export function toggleUserReminderEnabled(
  prefs: UserReminderPrefs,
  forceState?: boolean
): UserReminderPrefs {
  const nextEnabled = typeof forceState === 'boolean' ? forceState : !prefs.enabled;
  return {
    ...prefs,
    enabled: nextEnabled,
    beforeAthanMin: 10,
    beforeJamaatMin: 10,
    jumuahLeadMin: 10,
  };
}

export interface DuePrayerReminder {
  key: string;
  prayerName: string;
  prayerEn: string;
  type: 'ATHAN' | 'JAMAAT' | 'JUMUAH' | 'NOTICE' | 'TIME_CHANGE' | 'SEHRI' | 'IFTAR';
  leadMin: number;
  targetTime12: string;
  masjidName: string;
  logoUrl: string;
  title: string;
  body: string;
}

export const LAST_SEEN_NOTICE_STORAGE_KEY = 'masjid_last_seen_notice_v1';
export const LAST_SEEN_PRAYERS_STORAGE_KEY = 'masjid_last_seen_prayers_v1';
export const FIRED_ALERT_KEYS_STORAGE_KEY = 'masjid_fired_alert_keys_v1';

/**
 * Load persistent set of already-fired notification keys from localStorage so page reloads,
 * background tab wakeups, and Service Worker syncs never duplicate a notification.
 */
export function loadFiredAlertKeys(): Set<string> {
  const out = new Set<string>();
  if (typeof window === 'undefined') return out;
  try {
    const raw = localStorage.getItem(FIRED_ALERT_KEYS_STORAGE_KEY);
    if (!raw) return out;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      for (const k of parsed) {
        if (typeof k === 'string' && k) out.add(k);
      }
    } else if (parsed && typeof parsed === 'object') {
      for (const k of Object.keys(parsed)) {
        if (k && parsed[k]) out.add(k);
      }
    }
  } catch {
    // ignore storage errors
  }
  return out;
}

/**
 * Persist a fired notification key to localStorage (in `{ [key]: 1 }` object format shared with mobile-settings.html)
 * and optionally add it to an in-memory Set.
 */
export function persistFiredAlertKey(key: string, memorySet?: Set<string>): void {
  if (!key) return;
  if (memorySet) memorySet.add(key);
  if (typeof window === 'undefined') return;
  try {
    const existing = loadFiredAlertKeys();
    existing.add(key);
    const allKeys = Array.from(existing);
    const trimmed = allKeys.length > 400 ? allKeys.slice(allKeys.length - 400) : allKeys;
    const dict: Record<string, number> = {};
    for (const k of trimmed) {
      dict[k] = 1;
    }
    localStorage.setItem(FIRED_ALERT_KEYS_STORAGE_KEY, JSON.stringify(dict));
  } catch {
    // ignore storage errors
  }
}

/**
 * Clears already-fired scheduled alert keys for specific prayers (e.g. ['MAGHRIB', 'ISHA'])
 * whenever an Admin updates a prayer's Athan or Jamaat time on the same day, so the newly
 * updated prayer time triggers reliably instead of being skipped by the old fired key.
 */
export function clearFiredAlertKeysForPrayers(
  prayerEnList: string[],
  memorySet?: Set<string>
): void {
  if (!Array.isArray(prayerEnList) || prayerEnList.length === 0) return;
  const upperSet = new Set(
    prayerEnList.map((p) => String(p || "").trim().toUpperCase()).filter(Boolean)
  );
  if (upperSet.size === 0) return;

  const shouldRemove = (key: string): boolean => {
    for (const pEn of upperSet) {
      if (key.includes(`-${pEn}-ATHAN-`) || key.includes(`-${pEn}-JAMAAT-`) || key.includes(`-${pEn}-JUMUAH-`)) {
        return true;
      }
    }
    return false;
  };

  if (memorySet) {
    for (const k of Array.from(memorySet)) {
      if (shouldRemove(k)) {
        memorySet.delete(k);
      }
    }
  }

  if (typeof window === "undefined") return;
  try {
    const existing = loadFiredAlertKeys();
    let changed = false;
    for (const k of Array.from(existing)) {
      if (shouldRemove(k)) {
        existing.delete(k);
        changed = true;
      }
    }
    if (changed) {
      const dict: Record<string, number> = {};
      for (const k of existing) {
        dict[k] = 1;
      }
      localStorage.setItem(FIRED_ALERT_KEYS_STORAGE_KEY, JSON.stringify(dict));
    }
  } catch {
    // ignore storage errors
  }
}

export interface PrayerSnapshotEntry {
  a: string;
  j: string;
  t?: number;
  auto?: boolean;
  off?: number;
  jo?: number;
  ss?: string;
  ssOff?: number;
}

export interface PrayerTimeChangeItem {
  name: string;
  en: string;
  oldAdhan: string;
  newAdhan: string;
  oldJamaat: string;
  newJamaat: string;
}

/**
 * Serialize a compact signature of the 5 daily prayers + Jumu'ah Athan & Jamaat times
 * for persisting in localStorage and detecting schedule updates.
 */
export function serializePrayerScheduleSnapshot(cfg: MasjidConfig): Record<string, PrayerSnapshotEntry> {
  const snap: Record<string, PrayerSnapshotEntry> = {};
  const keys = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
  cfg.prayers.forEach((p, idx) => {
    const k = keys[idx] || p.en.toLowerCase();
    const aHHMM = minToHHMM(toMin(p.adhan));
    const jHHMM = p.jamaat ? minToHHMM(toMin(p.jamaat)) : minToHHMM(getEffectiveJamaatMin(p));
    const entry: PrayerSnapshotEntry = {
      a: aHHMM,
      j: jHHMM,
    };
    if (idx === 3) {
      entry.auto = p.auto !== false;
      entry.off = p.offset ?? 2;
      entry.jo = p.jo ?? 5;
      entry.ss = cfg.sunset ? minToHHMM(toMin(cfg.sunset)) : undefined;
      entry.ssOff = cfg.loc?.sunsetOffsetMin ?? cfg.sunsetOffsetMin ?? 2;
    }
    snap[k] = entry;
  });
  if (cfg.jumah) {
    snap.jumuah = {
      a: minToHHMM(toMin(cfg.jumah.adhan)),
      j: cfg.jumah.jamaat
        ? minToHHMM(toMin(cfg.jumah.jamaat))
        : minToHHMM(getEffectiveJamaatMin(cfg.jumah)),
    };
  }
  return snap;
}

function normalizeSnapshotTime(val: string | number | undefined): string | null {
  if (typeof val === 'string' && val.trim()) {
    return minToHHMM(toMin(val));
  }
  if (typeof val === 'number' && Number.isFinite(val)) {
    return minToHHMM(val);
  }
  return null;
}

/**
 * Pure function that detects any Athan or Jamaat time changes across Fajr, Dhuhr, Asr, Maghrib, Isha, and Jumu'ah,
 * including automatic daily sunset refreshes on Maghrib in auto mode.
 */
export function detectPrayerTimeChanges(
  prevCfg: MasjidConfig | Record<string, any> | null | undefined,
  nextCfg: MasjidConfig
): PrayerTimeChangeItem[] {
  if (!prevCfg || !nextCfg) return [];
  const prevSnap: Record<string, any> =
    'prayers' in prevCfg && Array.isArray((prevCfg as MasjidConfig).prayers)
      ? serializePrayerScheduleSnapshot(prevCfg as MasjidConfig)
      : (prevCfg as Record<string, any>);
  const nextSnap = serializePrayerScheduleSnapshot(nextCfg);

  const items: Array<{ key: string; name: string; en: string }> = [
    { key: 'fajr', name: nextCfg.prayers[0]?.name || 'फ़ज्र', en: 'FAJR' },
    { key: 'dhuhr', name: nextCfg.prayers[1]?.name || 'ज़ोहर', en: 'DHUHR' },
    { key: 'asr', name: nextCfg.prayers[2]?.name || 'अस्र', en: 'ASR' },
    { key: 'maghrib', name: nextCfg.prayers[3]?.name || 'मग़रिब', en: 'MAGHRIB' },
    { key: 'isha', name: nextCfg.prayers[4]?.name || 'इशा', en: 'ISHA' },
    { key: 'jumuah', name: nextCfg.jumah?.name || 'जुम्मा', en: 'JUMUAH' },
  ];

  const changes: PrayerTimeChangeItem[] = [];
  for (const item of items) {
    const oldEntry = prevSnap[item.key];
    const newEntry = nextSnap[item.key];
    if (!oldEntry || !newEntry) continue;
    const oldA = normalizeSnapshotTime(oldEntry.a ?? oldEntry.t);
    const oldJ = normalizeSnapshotTime(oldEntry.j);
    const newA = normalizeSnapshotTime(newEntry.a);
    const newJ = normalizeSnapshotTime(newEntry.j);
    if (!oldA || !oldJ || !newA || !newJ) continue;

    if (oldA !== newA || oldJ !== newJ) {
      changes.push({
        name: item.name,
        en: item.en,
        oldAdhan: oldA,
        newAdhan: newA,
        oldJamaat: oldJ,
        newJamaat: newJ,
      });
    }
  }
  return changes;
}

/**
 * Builds a notification payload when one or more Athan or Jamaat times are changed.
 */
export function buildPrayerTimeChangeNotification(
  changes: PrayerTimeChangeItem[],
  masjidName: string = 'Jama Masjid Kodwatand, Lalpania',
  lang?: AppLanguage
): DuePrayerReminder {
  const isEn = lang === 'en';
  const cleanMasjid = masjidName || 'Jama Masjid Kodwatand, Lalpania';
  const athanWord = isEn ? 'Athan' : 'अज़ान';
  const jamaatWord = isEn ? 'Jamaat' : 'जमात';
  const details = changes.map((c) => {
    const parts: string[] = [];
    if (c.oldAdhan !== c.newAdhan) {
      const oa = fmt12(c.oldAdhan);
      const na = fmt12(c.newAdhan);
      parts.push(`${athanWord} ${oa.time} ${oa.period} → ${na.time} ${na.period}`);
    } else {
      const na = fmt12(c.newAdhan);
      parts.push(`${athanWord} ${na.time} ${na.period}`);
    }
    if (c.oldJamaat !== c.newJamaat) {
      const oj = fmt12(c.oldJamaat);
      const nj = fmt12(c.newJamaat);
      parts.push(`${jamaatWord} ${oj.time} ${oj.period} → ${nj.time} ${nj.period}`);
    } else {
      const nj = fmt12(c.newJamaat);
      parts.push(`${jamaatWord} ${nj.time} ${nj.period}`);
    }
    return isEn ? `${c.en}: ${parts.join(', ')}` : `${c.name} (${c.en}): ${parts.join(', ')}`;
  });
  const sig = changes.map((c) => `${c.en}-${c.newAdhan}-${c.newJamaat}`).join('_');
  const firstJ = changes[0] ? fmt12(changes[0].newJamaat) : { time: '', period: '' };

  return {
    key: `timechange-${sig}`,
    prayerName: isEn ? changes.map((c) => c.en).join(', ') : changes.map((c) => c.name).join(', '),
    prayerEn: changes.map((c) => c.en).join(','),
    type: 'TIME_CHANGE',
    leadMin: 0,
    targetTime12: firstJ.time ? `${firstJ.time} ${firstJ.period}` : '',
    masjidName: cleanMasjid,
    logoUrl: 'data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E',
    title: isEn ? '🕌 Prayer Time Updated' : '🕌 नमाज़ के वक़्त में बदलाव',
    body: details.join(' | '),
  };
}

/**
 * Pure function that checks if any Athan or Jamaat time changed between previous and current config.
 */
export function checkPrayerTimeChanges(
  prevCfg: MasjidConfig | Record<string, { a: string; j: string }> | null | undefined,
  nextCfg: MasjidConfig,
  masjidName?: string,
  lang?: AppLanguage
): DuePrayerReminder | null {
  const changes = detectPrayerTimeChanges(prevCfg, nextCfg);
  if (changes.length === 0) return null;
  const effectiveMasjid =
    masjidName || nextCfg.masjid || nextCfg.masjidShort || 'Jama Masjid Kodwatand, Lalpania';
  return buildPrayerTimeChangeNotification(changes, effectiveMasjid, lang);
}

export interface AutoMaghribSunSyncResult {
  nextCfg: MasjidConfig;
  nextSnap: Record<string, PrayerSnapshotEntry>;
  maghribChanged: boolean;
  timeChangeAlert: DuePrayerReminder | null;
}

/**
 * Pure helper for Mobile background sunrise/sunset refresh.
 * Updates sunrise/sunset and auto-mode Maghrib Adhan/Jamaat, and emits a deterministic
 * TIME_CHANGE notification whenever Maghrib actually shifts from the last seen schedule.
 */
export function evaluateAutoMaghribSunSync(
  prevCfg: MasjidConfig,
  prevSeenSnap: Record<string, PrayerSnapshotEntry> | null | undefined,
  rawSunrise: string,
  rawSunset: string,
  lang: AppLanguage = 'hi'
): AutoMaghribSunSyncResult | null {
  const nextSunrise = computeAdjustedSunrise(prevCfg.loc.sunriseOffsetMin, rawSunrise);
  const nextSunset = computeAdjustedSunset(prevCfg.loc.sunsetOffsetMin, rawSunset);
  const maghrib = prevCfg.prayers[3];
  const nextMaghribAdhan =
    maghrib && maghrib.auto
      ? minToHHMM(toMin(nextSunset) + (maghrib.offset ?? 2))
      : maghrib?.adhan;
  const nextMaghribJamaat =
    maghrib && maghrib.auto && nextMaghribAdhan
      ? minToHHMM(toMin(nextMaghribAdhan) + (maghrib.jo ?? 5))
      : maghrib?.jamaat;
  const maghribChanged =
    Boolean(maghrib?.auto) &&
    (maghrib.adhan !== nextMaghribAdhan || maghrib.jamaat !== nextMaghribJamaat);

  if (prevCfg.sunrise === nextSunrise && prevCfg.sunset === nextSunset && !maghribChanged) {
    return null;
  }

  const nextCfg = clone(prevCfg);
  nextCfg.sunrise = nextSunrise;
  nextCfg.sunset = nextSunset;
  if (nextCfg.prayers[3] && nextCfg.prayers[3].auto && nextMaghribAdhan && nextMaghribJamaat) {
    nextCfg.prayers[3].adhan = nextMaghribAdhan;
    nextCfg.prayers[3].jamaat = nextMaghribJamaat;
  }

  const baselineSnap = prevSeenSnap || serializePrayerScheduleSnapshot(prevCfg);
  const masjidTitle =
    nextCfg.masjid || nextCfg.masjidShort || 'Jama Masjid Kodwatand, Lalpania';
  const timeChangeAlert = maghribChanged
    ? checkPrayerTimeChanges(baselineSnap, nextCfg, masjidTitle, lang)
    : null;
  const nextSnap = serializePrayerScheduleSnapshot(nextCfg);

  return {
    nextCfg,
    nextSnap,
    maghribChanged,
    timeChangeAlert,
  };
}

/**
 * Builds a notification payload when a new Masjid Notice / Announcement is posted.
 */
export function buildNoticeNotification(
  noticeText: string,
  masjidName: string = 'Jama Masjid Kodwatand, Lalpania',
  lang?: AppLanguage
): DuePrayerReminder {
  const isEn = lang === 'en';
  const cleanMasjid = masjidName || 'Jama Masjid Kodwatand, Lalpania';
  const cleanNotice = (noticeText || '').trim();
  return {
    key: `notice-${cleanNotice}`,
    prayerName: isEn ? 'Masjid Notice' : 'मस्जिद ऐलान',
    prayerEn: 'NOTICE',
    type: 'NOTICE',
    leadMin: 0,
    targetTime12: '',
    masjidName: cleanMasjid,
    logoUrl: 'data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E',
    title: isEn ? '📢 Masjid Notice • New Announcement' : '📢 मस्जिद ऐलान',
    body: cleanNotice,
  };
}

/**
 * Pure function that detects when a new Masjid notice has been posted compared to the previously seen notice.
 */
export function checkNewNoticePosted(
  previousNotice: string | null | undefined,
  currentNotice: string | undefined,
  annEnabled: boolean | undefined,
  masjidName: string = 'Jama Masjid Kodwatand, Lalpania',
  lang?: AppLanguage
): DuePrayerReminder | null {
  if (annEnabled === false) return null;
  const nextTrimmed = (currentNotice || '').trim();
  if (!nextTrimmed) return null;
  if (previousNotice === null || previousNotice === undefined) return null;
  const prevTrimmed = previousNotice.trim();
  if (!prevTrimmed || prevTrimmed === nextTrimmed) return null;
  return buildNoticeNotification(nextTrimmed, masjidName, lang);
}

/**
 * Pure function that returns all Athan and Jamaat notification reminders due right now
 * (both `beforeAthanMin` / `beforeJamaatMin` AND at the exact Athan / Jamaat time `leadMin = 0`,
 * within a 55-second trigger window from the exact reminder timestamp).
 */
export function checkAllDuePrayerReminders(
  prayers: PrayerTime[],
  jumah: PrayerTime,
  prefs: UserReminderPrefs,
  nowSec: number,
  isFriday: boolean,
  masjidName: string = 'Jama Masjid Kodwatand, Lalpania',
  dateKey: string = 'today',
  alreadyFiredKeys?: Set<string>,
  lang?: AppLanguage
): DuePrayerReminder[] {
  if (!prefs.enabled) return [];
  const isEn = lang === 'en';

  const useJumah = isFriday && jumah && jumah.on !== false;
  const effectivePrayers = useJumah
    ? prayers.map((p, idx) => (idx === 1 || p.en === 'DHUHR' ? jumah : p))
    : prayers;

  const candidates: {
    prayer: PrayerTime;
    type: 'ATHAN' | 'JAMAAT' | 'JUMUAH';
    leadMin: number;
    targetHHMM: string;
    triggerSec: number;
  }[] = [];

  // 1. Pre-prayer advance reminders (e.g. 10 minutes before Athan and 10 minutes before Jamaat)
  for (const p of effectivePrayers) {
    if (p.on === false) continue;
    if (prefs.beforeAthanMin >= 0) {
      const athanMin = toMin(p.adhan);
      const triggerMin = (athanMin - prefs.beforeAthanMin + 1440) % 1440;
      candidates.push({
        prayer: p,
        type: 'ATHAN',
        leadMin: prefs.beforeAthanMin,
        targetHHMM: p.adhan,
        triggerSec: triggerMin * 60,
      });
    }
    if (prefs.beforeJamaatMin >= 0) {
      const jamaatMin = getEffectiveJamaatMin(p);
      const jamaatHHMM = minToHHMM(jamaatMin);
      const triggerMin = (jamaatMin - prefs.beforeJamaatMin + 1440) % 1440;
      candidates.push({
        prayer: p,
        type: 'JAMAAT',
        leadMin: prefs.beforeJamaatMin,
        targetHHMM: jamaatHHMM,
        triggerSec: triggerMin * 60,
      });
    }
  }

  if (useJumah && prefs.jumuahLeadMin > 0 && prefs.jumuahLeadMin !== prefs.beforeAthanMin) {
    const jumahAthanMin = toMin(jumah.adhan);
    const triggerMin = (jumahAthanMin - prefs.jumuahLeadMin + 1440) % 1440;
    candidates.push({
      prayer: jumah,
      type: 'JUMUAH',
      leadMin: prefs.jumuahLeadMin,
      targetHHMM: jumah.adhan,
      triggerSec: triggerMin * 60,
    });
  }

  // 2. Exact Athan & Jamaat time alerts (leadMin = 0, when Athan or Jamaat actually starts)
  // Always include both Athan and Jamaat even when the interval between them is < 10 minutes
  for (const p of effectivePrayers) {
    if (p.on === false) continue;
    if (prefs.beforeAthanMin !== 0) {
      const athanMin = toMin(p.adhan);
      candidates.push({
        prayer: p,
        type: 'ATHAN',
        leadMin: 0,
        targetHHMM: p.adhan,
        triggerSec: athanMin * 60,
      });
    }
    if (prefs.beforeJamaatMin !== 0) {
      const jamaatMin = getEffectiveJamaatMin(p);
      const jamaatHHMM = minToHHMM(jamaatMin);
      candidates.push({
        prayer: p,
        type: 'JAMAAT',
        leadMin: 0,
        targetHHMM: jamaatHHMM,
        triggerSec: jamaatMin * 60,
      });
    }
  }

  const dueList: DuePrayerReminder[] = [];
  for (const c of candidates) {
    const elapsed = (nowSec - c.triggerSec + 86400) % 86400;
    // Use a resilient catch-up window (up to leadMin*60s for pre-reminders and 900s / 15m for exact 0m alerts)
    // so background-throttled timers never miss a scheduled notification, while alreadyFiredKeys guarantees each key fires only once
    const maxWindowSec = c.leadMin > 0 ? Math.max(180, c.leadMin * 60) : 900;
    if (elapsed >= 0 && elapsed < maxWindowSec) {
      const key = `${dateKey}-${c.prayer.en}-${c.type}-${c.leadMin}`;
      if (alreadyFiredKeys && alreadyFiredKeys.has(key)) {
        continue;
      }
      const f = fmt12(c.targetHHMM);
      const targetTime12 = `${f.time} ${f.period}`;
      const labelHi = c.type === 'JAMAAT' ? 'जमात' : 'अज़ान';
      const labelEn = c.type === 'JAMAAT' ? 'Jamaat' : 'Athan';
      const pNameEn =
        c.prayer.en === 'JUMUAH'
          ? "Jumu'ah"
          : c.prayer.en.charAt(0).toUpperCase() + c.prayer.en.slice(1).toLowerCase();
      const cleanMasjid = masjidName || 'Jama Masjid Kodwatand, Lalpania';
      const title = isEn
        ? c.leadMin === 0
          ? `🕌 ${pNameEn} ${labelEn} • ${targetTime12}`
          : `🔔 ${pNameEn} ${labelEn} (${c.leadMin}m left)`
        : c.leadMin === 0
        ? `🕌 ${c.prayer.name} ${labelHi} • ${targetTime12}`
        : `🔔 ${c.prayer.name} ${labelHi} (${c.leadMin}m बाक़ी)`;
      const body = isEn
        ? c.leadMin === 0
          ? c.type === 'JAMAAT'
            ? `${pNameEn} Jamaat is starting now (${targetTime12})`
            : `${pNameEn} Athan time has started (${targetTime12})`
          : `${c.leadMin} minutes remaining until ${pNameEn} ${labelEn} (${targetTime12})`
        : c.leadMin === 0
        ? c.type === 'JAMAAT'
          ? `${c.prayer.name} की जमात खड़ी हो रही है (${targetTime12})`
          : `${c.prayer.name} की अज़ान का वक़्त हो गया है (${targetTime12})`
        : `${c.prayer.name} की ${labelHi} में ${c.leadMin} मिनट बाक़ी हैं (${targetTime12})`;

      dueList.push({
        key,
        prayerName: isEn ? pNameEn : c.prayer.name,
        prayerEn: c.prayer.en,
        type: c.type,
        leadMin: c.leadMin,
        targetTime12,
        masjidName: cleanMasjid,
        logoUrl: 'data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E',
        title,
        body,
      });
    }
  }

  return dueList;
}

/**
 * Pure function that checks if any Athan or Jamaat notification reminder is due right now.
 */
export function checkDuePrayerReminder(
  prayers: PrayerTime[],
  jumah: PrayerTime,
  prefs: UserReminderPrefs,
  nowSec: number,
  isFriday: boolean,
  masjidName: string = 'Jama Masjid Kodwatand, Lalpania',
  dateKey: string = 'today',
  lang?: AppLanguage
): DuePrayerReminder | null {
  const list = checkAllDuePrayerReminders(
    prayers,
    jumah,
    prefs,
    nowSec,
    isFriday,
    masjidName,
    dateKey,
    undefined,
    lang
  );
  return list.length > 0 ? list[0] : null;
}

export interface UpcomingReminderPreview {
  prayerName: string;
  prayerEn: string;
  type: 'ATHAN' | 'JAMAAT' | 'JUMUAH';
  leadMin: number;
  alertTime12: string;
  targetTime12: string;
  secondsUntilAlert: number;
}

/**
 * Computes the next upcoming Athan or Jamaat reminder on the worshipper's phone
 * so they can see exactly when their next notification will ring.
 */
export function getUpcomingReminderPreview(
  prayers: PrayerTime[],
  jumah: PrayerTime,
  prefs: UserReminderPrefs,
  nowSec: number,
  isFriday: boolean
): UpcomingReminderPreview | null {
  if (!prefs.enabled) return null;

  const useJumah = isFriday && jumah && jumah.on !== false;
  const effectivePrayers = useJumah
    ? prayers.map((p, idx) => (idx === 1 || p.en === 'DHUHR' ? jumah : p))
    : prayers;

  let best: UpcomingReminderPreview | null = null;

  const checkCandidate = (
    p: PrayerTime,
    type: 'ATHAN' | 'JAMAAT' | 'JUMUAH',
    leadMin: number,
    targetMin: number
  ) => {
    const alertMin = (targetMin - leadMin + 1440) % 1440;
    const alertSec = alertMin * 60;
    let diff = alertSec - nowSec;
    if (diff <= 0) diff += 86400;
    if (!best || diff < best.secondsUntilAlert) {
      const af = fmt12(minToHHMM(alertMin));
      const tf = fmt12(minToHHMM(targetMin));
      best = {
        prayerName: p.name,
        prayerEn: p.en,
        type,
        leadMin,
        alertTime12: `${af.time} ${af.period}`,
        targetTime12: `${tf.time} ${tf.period}`,
        secondsUntilAlert: diff,
      };
    }
  };

  for (const p of effectivePrayers) {
    if (p.on === false) continue;
    if (prefs.beforeAthanMin >= 0) {
      checkCandidate(p, 'ATHAN', prefs.beforeAthanMin, toMin(p.adhan));
      if (prefs.beforeAthanMin > 0) {
        checkCandidate(p, 'ATHAN', 0, toMin(p.adhan));
      }
    }
    if (prefs.beforeJamaatMin >= 0) {
      checkCandidate(p, 'JAMAAT', prefs.beforeJamaatMin, getEffectiveJamaatMin(p));
      if (prefs.beforeJamaatMin > 0) {
        checkCandidate(p, 'JAMAAT', 0, getEffectiveJamaatMin(p));
      }
    }
  }

  if (useJumah && prefs.jumuahLeadMin > 0 && prefs.jumuahLeadMin !== prefs.beforeAthanMin) {
    checkCandidate(jumah, 'JUMUAH', prefs.jumuahLeadMin, toMin(jumah.adhan));
  }

  return best;
}

// ============================================================================
// 1. SEASONAL JAMAAT TIME SUGGESTION ASSISTANT (Lalpania / Bokaro Sun Shift)
// ============================================================================

export interface SeasonalJamaatSuggestion {
  prayerIndex: 0 | 2 | 4;
  prayerName: string;
  prayerNameHi: string;
  prayerEn: 'FAJR' | 'ASR' | 'ISHA';
  prayerNameEn: 'FAJR' | 'ASR' | 'ISHA';
  currentAdhan: string;
  currentJamaat: string;
  suggestedAdhan: string;
  suggestedJamaat: string;
  shiftMinutes: number;
  needsShift: boolean;
  seasonLabelHi: string;
  reasonHi: string;
  reasonEn: string;
}

function roundToNearestFiveMin(m: number): number {
  return Math.round(m / 5) * 5;
}

export function computeSeasonalJamaatSuggestions(
  cfg: MasjidConfig,
  date: Date = new Date()
): SeasonalJamaatSuggestion[] {
  const lat = Number(cfg.loc?.lat || cfg.lat || 23.741521);
  const lng = Number(cfg.loc?.lng || cfg.lon || 85.745422);
  const srOff = Number(cfg.loc?.sunriseOffsetMin ?? cfg.sunriseOffsetMin ?? 0) || 0;
  const ssOff = Number(cfg.loc?.sunsetOffsetMin ?? cfg.sunsetOffsetMin ?? 2) || 0;

  const astroNow = computeAstronomicalSunTimes(lat, lng, date);
  const futureDate = new Date(date.getTime() + 14 * 86400000);
  const astro14d = computeAstronomicalSunTimes(lat, lng, futureDate);

  const sunriseNowMin = cfg.sunrise
    ? toMin(cfg.sunrise)
    : (toMin(astroNow.rawSunrise) + srOff + 1440) % 1440;
  const sunsetNowMin = cfg.sunset
    ? toMin(cfg.sunset)
    : (toMin(astroNow.rawSunset) + ssOff + 1440) % 1440;
  const sunrise14dMin = (toMin(astro14d.rawSunrise) + srOff + 1440) % 1440;
  const sunset14dMin = (toMin(astro14d.rawSunset) + ssOff + 1440) % 1440;

  const isWinterSeason = sunsetNowMin <= toMin('17:35');
  const seasonLabelHi = isWinterSeason
    ? 'सर्दी का मौसम (Winter Sun Schedule)'
    : 'गर्मी का मौसम (Summer Sun Schedule)';

  const suggestions: SeasonalJamaatSuggestion[] = [];

  // 1) FAJR (Index 0): Keep Fajr Jamaat ~30m before Sunrise
  const fajr = cfg.prayers[0];
  if (fajr) {
    const curFajrJ = getEffectiveJamaatMin(fajr);
    const fajrOffset = fajr.offset ?? 30;
    let idealFajrJ = roundToNearestFiveMin(sunriseNowMin - 30);
    let rawDiff = idealFajrJ - curFajrJ;
    if (Math.abs(rawDiff) < 5) {
      rawDiff = sunrise14dMin >= sunriseNowMin ? 5 : -5;
      idealFajrJ = curFajrJ + rawDiff;
    } else {
      const sign = rawDiff > 0 ? 1 : -1;
      const step = Math.abs(rawDiff) >= 10 ? 10 : 5;
      rawDiff = sign * step;
      idealFajrJ = curFajrJ + rawDiff;
    }
    const idealFajrA = idealFajrJ - fajrOffset;
    const sr12 = fmt12(minToHHMM(sunriseNowMin));
    const sr14_12 = fmt12(minToHHMM(sunrise14dMin));
    const pName = fajr.name || 'फ़ज्र';
    suggestions.push({
      prayerIndex: 0,
      prayerName: pName,
      prayerNameHi: pName,
      prayerEn: 'FAJR',
      prayerNameEn: 'FAJR',
      currentAdhan: fajr.adhan,
      currentJamaat: minToHHMM(curFajrJ),
      suggestedAdhan: minToHHMM(idealFajrA),
      suggestedJamaat: minToHHMM(idealFajrJ),
      shiftMinutes: rawDiff,
      needsShift: Math.abs(rawDiff) >= 5,
      seasonLabelHi,
      reasonHi: `तुलू-ए-आफ़ताब (Sunrise) का वक़्त ${sr12.time} ${sr12.period} (14 दिन बाद ${sr14_12.time} ${sr14_12.period}) है। फ़ज्र जमात को ${
        rawDiff > 0 ? `+${rawDiff} मिनट आगे` : `${rawDiff} मिनट पहले`
      } (${fmt12(minToHHMM(idealFajrJ)).time} AM) करने से तुलू-ए-आफ़ताब से 30–35 मिनट का मुनासिब वक़्त रहेगा।`,
      reasonEn: `Sunrise in Lalpania is ${sr12.time} ${sr12.period} (${sr14_12.time} ${sr14_12.period} in 14 days). Shifting Fajr Jamaat by ${
        rawDiff > 0 ? `+${rawDiff}m` : `${rawDiff}m`
      } keeps a safe 30–35m buffer before Sunrise.`,
    });
  }

  // 2) ASR (Index 2): Keep Asr Jamaat ~75-80m before Sunset (Hanafi seasonal window)
  const asr = cfg.prayers[2];
  if (asr) {
    const curAsrJ = getEffectiveJamaatMin(asr);
    const asrOffset = asr.offset ?? 15;
    let idealAsrJ = roundToNearestFiveMin(sunsetNowMin - 80);
    let rawDiff = idealAsrJ - curAsrJ;
    if (Math.abs(rawDiff) < 5) {
      rawDiff = sunset14dMin >= sunsetNowMin ? 5 : -5;
      idealAsrJ = curAsrJ + rawDiff;
    } else {
      const sign = rawDiff > 0 ? 1 : -1;
      const step = Math.abs(rawDiff) >= 10 ? 10 : 5;
      rawDiff = sign * step;
      idealAsrJ = curAsrJ + rawDiff;
    }
    const idealAsrA = idealAsrJ - asrOffset;
    const ss12 = fmt12(minToHHMM(sunsetNowMin));
    const pName = asr.name || 'अस्र';
    suggestions.push({
      prayerIndex: 2,
      prayerName: pName,
      prayerNameHi: pName,
      prayerEn: 'ASR',
      prayerNameEn: 'ASR',
      currentAdhan: asr.adhan,
      currentJamaat: minToHHMM(curAsrJ),
      suggestedAdhan: minToHHMM(idealAsrA),
      suggestedJamaat: minToHHMM(idealAsrJ),
      shiftMinutes: rawDiff,
      needsShift: Math.abs(rawDiff) >= 5,
      seasonLabelHi,
      reasonHi: `ग़ुरूब-ए-आफ़ताब (Sunset) ${ss12.time} ${ss12.period} पर है। अस्र जमात को ${
        rawDiff > 0 ? `+${rawDiff} मिनट` : `${rawDiff} मिनट`
      } शिफ़्ट करके ${fmt12(minToHHMM(idealAsrJ)).time} PM करना मकरूह वक़्त से पहले नमाज़ के लिए बेहतर है।`,
      reasonEn: `Sunset in Lalpania is at ${ss12.time} ${ss12.period}. Shifting Asr Jamaat by ${
        rawDiff > 0 ? `+${rawDiff}m` : `${rawDiff}m`
      } maintains an optimal Hanafi window before Maghrib.`,
    });
  }

  // 3) ISHA (Index 4): Adjust Isha Jamaat for early winter nights vs late summer twilight
  const isha = cfg.prayers[4];
  if (isha) {
    const curIshaJ = getEffectiveJamaatMin(isha);
    const ishaOffset = isha.offset ?? 15;
    let idealIshaJ = roundToNearestFiveMin(sunsetNowMin + (isWinterSeason ? 135 : 120));
    idealIshaJ = Math.max(toMin('19:15'), Math.min(toMin('20:15'), idealIshaJ));
    let rawDiff = idealIshaJ - curIshaJ;
    if (Math.abs(rawDiff) < 5) {
      rawDiff = sunset14dMin >= sunsetNowMin ? 5 : -5;
      idealIshaJ = curIshaJ + rawDiff;
    } else {
      const sign = rawDiff > 0 ? 1 : -1;
      const step = Math.abs(rawDiff) >= 10 ? 10 : 5;
      rawDiff = sign * step;
      idealIshaJ = curIshaJ + rawDiff;
    }
    const idealIshaA = idealIshaJ - ishaOffset;
    const pName = isha.name || 'इशा';
    suggestions.push({
      prayerIndex: 4,
      prayerName: pName,
      prayerNameHi: pName,
      prayerEn: 'ISHA',
      prayerNameEn: 'ISHA',
      currentAdhan: isha.adhan,
      currentJamaat: minToHHMM(curIshaJ),
      suggestedAdhan: minToHHMM(idealIshaA),
      suggestedJamaat: minToHHMM(idealIshaJ),
      shiftMinutes: rawDiff,
      needsShift: Math.abs(rawDiff) >= 5,
      seasonLabelHi,
      reasonHi: `${seasonLabelHi} में शफ़क़ (Twilight) के हिसाब से इशा जमात को ${
        rawDiff > 0 ? `+${rawDiff} मिनट` : `${rawDiff} मिनट`
      } (${fmt12(minToHHMM(idealIshaJ)).time} PM) करना नमाज़ियों की सहूलत के लिए मुनासिब है।`,
      reasonEn: `Based on Lalpania's seasonal twilight, shifting Isha Jamaat by ${
        rawDiff > 0 ? `+${rawDiff}m` : `${rawDiff}m`
      } (${fmt12(minToHHMM(idealIshaJ)).time} PM) aligns with ${isWinterSeason ? 'winter' : 'summer'} evening timing.`,
    });
  }

  return suggestions;
}

// ============================================================================
// 2. LIVE QIBLA COMPASS & GREAT-CIRCLE DISTANCE TO MAKKAH
// ============================================================================

export const KAABA_LAT = 21.422487;
export const KAABA_LNG = 39.826206;

export interface QiblaCompassData {
  qiblaBearingDeg: number; // 0..360 degrees clockwise from True North (for Lalpania ~276.3°–277°)
  distanceKm: number;      // Great-circle distance in km (for Lalpania ~4724 km)
  compassDirEn: string;    // e.g. "WNW"
  compassDirHi: string;    // e.g. "पश्चिम-उत्तर-पश्चिम (WNW)"
}

export function computeQiblaAndMakkahDistance(
  lat: number = 23.741521,
  lng: number = 85.745422
): QiblaCompassData {
  const safeLat = Number.isFinite(lat) ? lat : 23.741521;
  const safeLng = Number.isFinite(lng) ? lng : 85.745422;

  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const toDeg = (rad: number) => (rad * 180) / Math.PI;

  const phi1 = toRad(safeLat);
  const phi2 = toRad(KAABA_LAT);
  const deltaLambda = toRad(KAABA_LNG - safeLng);

  // Spherical initial bearing formula toward the Kaaba
  const y = Math.sin(deltaLambda);
  const x = Math.cos(phi1) * Math.tan(phi2) - Math.sin(phi1) * Math.cos(deltaLambda);
  const theta = Math.atan2(y, x);
  const bearing = ((toDeg(theta) % 360) + 360) % 360;
  const qiblaBearingDeg = Math.round(bearing * 10) / 10;

  // Haversine distance to Makkah in km
  const R = 6371; // Earth mean radius in km
  const dPhi = toRad(KAABA_LAT - safeLat);
  const a =
    Math.sin(dPhi / 2) * Math.sin(dPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distanceKm = Math.round(R * c);

  const dirsEn = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const dirsHi = [
    'उत्तर (N)',
    'उत्तर-पूर्व (NNE)',
    'उत्तर-पूर्व (NE)',
    'पूर्व-उत्तर-पूर्व (ENE)',
    'पूर्व (E)',
    'पूर्व-दक्षिण-पूर्व (ESE)',
    'दक्षिण-पूर्व (SE)',
    'दक्षिण-पूर्व (SSE)',
    'दक्षिण (S)',
    'दक्षिण-पश्चिम (SSW)',
    'दक्षिण-पश्चिम (SW)',
    'पश्चिम-दक्षिण-पश्चिम (WSW)',
    'पश्चिम (W)',
    'पश्चिम-उत्तर-पश्चिम (WNW)',
    'उत्तर-पश्चिम (NW)',
    'उत्तर-पश्चिम (NNW)',
  ];
  const dirIdx =
    qiblaBearingDeg >= 275 && qiblaBearingDeg <= 303.75
      ? 13
      : Math.round(qiblaBearingDeg / 22.5) % 16;

  return {
    qiblaBearingDeg,
    distanceKm,
    compassDirEn: dirsEn[dirIdx],
    compassDirHi: dirsHi[dirIdx],
  };
}

// ============================================================================
// 3. SMART ZAKAT (2.5%), NISAB & SADQAH-E-FITR CALCULATOR (IN ₹ INR)
// ============================================================================

export const HANAFI_GOLD_NISAB_GRAMS = 87.48;   // 7.5 Tola Gold
export const HANAFI_SILVER_NISAB_GRAMS = 612.36; // 52.5 Tola Silver
export const NISAB_GOLD_GRAMS = HANAFI_GOLD_NISAB_GRAMS;
export const NISAB_SILVER_GRAMS = HANAFI_SILVER_NISAB_GRAMS;

export interface ZakatCalculatorInput {
  goldGrams: number;
  silverGrams: number;
  goldRatePerGramInr: number;   // e.g. ₹7,650 / gram
  silverRatePerGramInr: number; // e.g. ₹92 / gram
  cashAndSavingsInr: number;
  businessAssetsInr: number;
  debtsAndLiabilitiesInr: number;
  familyMembersCount: number;
  fitrahPerPersonInr: number;   // e.g. ₹65 per person in Lalpania
}

export interface ZakatCalculationResult {
  goldNisabGrams: number;
  silverNisabGrams: number;
  goldNisabInr: number;
  silverNisabInr: number;
  totalGoldValueInr: number;
  totalSilverValueInr: number;
  goldValueInr: number;
  silverValueInr: number;
  grossAssetsInr: number;
  netZakatableWealthInr: number;
  netZakatableWorthInr: number;
  isZakatFarz: boolean;
  zakatPayableInr: number;
  totalFitrahInr: number;
  summaryHi: string;
}

export function computeZakatAndFitrah(input: ZakatCalculatorInput): ZakatCalculationResult {
  const goldGrams = Math.max(0, Number(input.goldGrams) || 0);
  const silverGrams = Math.max(0, Number(input.silverGrams) || 0);
  const goldRate = Math.max(1, Number(input.goldRatePerGramInr) || 7650);
  const silverRate = Math.max(1, Number(input.silverRatePerGramInr) || 92);
  const cash = Math.max(0, Number(input.cashAndSavingsInr) || 0);
  const business = Math.max(0, Number(input.businessAssetsInr) || 0);
  const debts = Math.max(0, Number(input.debtsAndLiabilitiesInr) || 0);
  const members = Math.max(1, Math.round(Number(input.familyMembersCount) || 1));
  const fitrahRate = Math.max(0, Math.round(Number(input.fitrahPerPersonInr) || 65));

  const goldNisabInr = Math.round(HANAFI_GOLD_NISAB_GRAMS * goldRate);
  const silverNisabInr = Math.round(HANAFI_SILVER_NISAB_GRAMS * silverRate);

  const totalGoldValueInr = Math.round(goldGrams * goldRate);
  const totalSilverValueInr = Math.round(silverGrams * silverRate);
  const grossAssetsInr = Math.round(totalGoldValueInr + totalSilverValueInr + cash + business);
  const netZakatableWealthInr = Math.max(0, grossAssetsInr - Math.round(debts));

  // According to Hanafi Fiqh, if total net zakatable wealth reaches the Silver Nisab (52.5 Tola = 612.36g), 2.5% Zakat is Farz
  const isZakatFarz = netZakatableWealthInr >= silverNisabInr;
  const zakatPayableInr = isZakatFarz ? Math.round(netZakatableWealthInr * 0.025) : 0;
  const totalFitrahInr = members * fitrahRate;

  const summaryHi = isZakatFarz
    ? `आपकी कुल ज़कात योग्य संपत्ति ₹${netZakatableWealthInr.toLocaleString('en-IN')} है, जो चाँदी के निसाब (52.5 तोला = ₹${silverNisabInr.toLocaleString('en-IN')}) से अधिक है। आप पर 2.5% के हिसाब से कुल ₹${zakatPayableInr.toLocaleString('en-IN')} ज़कात फ़र्ज़ (वाजिब) है।`
    : `आपकी कुल संपत्ति ₹${netZakatableWealthInr.toLocaleString('en-IN')} है, जो चाँदी के निसाब (52.5 तोला = ₹${silverNisabInr.toLocaleString('en-IN')}) से कम है। इसलिए फ़िलहाल आप पर ज़कात वाजिब नहीं है।`;

  return {
    goldNisabGrams: HANAFI_GOLD_NISAB_GRAMS,
    silverNisabGrams: HANAFI_SILVER_NISAB_GRAMS,
    goldNisabInr,
    silverNisabInr,
    totalGoldValueInr,
    totalSilverValueInr,
    goldValueInr: totalGoldValueInr,
    silverValueInr: totalSilverValueInr,
    grossAssetsInr,
    netZakatableWealthInr,
    netZakatableWorthInr: netZakatableWealthInr,
    isZakatFarz,
    zakatPayableInr,
    totalFitrahInr,
    summaryHi,
  };
}

// ============================================================================
// 4. SMART RAMADAN & ISLAMIC EVENT COMPANION (Hijri Events + Duas in Hindi)
// ============================================================================

export interface IslamicDuaItem {
  id: 'sehri' | 'iftar' | 'laylatul_qadr';
  titleHi: string;
  titleEn: string;
  arabic: string;
  transliterationHi: string;
  translitHi: string;
  meaningHi: string;
}

export interface UpcomingIslamicEvent {
  id: string;
  titleHi: string;
  nameHi: string;
  titleEn: string;
  nameEn: string;
  hijriMonth: number; // 1..12
  hijriDay: number;   // 1..30
  hijriDateLabel: string;
  gregorianDateIso?: string;
  gregorianDateLabel?: string;
  daysRemaining: number;
  explanationHi: string;
}

export interface RamadanCompanionData {
  hijriInfo: HijriRamadanInfo;
  duas: IslamicDuaItem[];
  upcomingEvents: UpcomingIslamicEvent[];
}

export const RAMADAN_DUAS: IslamicDuaItem[] = [
  {
    id: 'sehri',
    titleHi: 'सेहरी (रोज़ा रखने) की दुआ',
    titleEn: 'Dua for Sehri (Fasting Intention)',
    arabic: 'وَبِصَوْمِ غَدٍ نَّوَيْتُ مِنْ شَهْرِ رَمَضَانَ',
    transliterationHi: 'व बि-सौमि ग़दिन नवैतु मिन शहरि रमज़ान',
    translitHi: 'व बि-सौमि ग़दिन नवैतु मिन शहरि रमज़ान',
    meaningHi: 'मैंने माहे रमज़ान के कल के रोज़े की नियत की।',
  },
  {
    id: 'iftar',
    titleHi: 'इफ़्तार (रोज़ा खोलने) की दुआ',
    titleEn: 'Dua for Iftar (Breaking Fast)',
    arabic: 'اللَّهُمَّ إِنِّي لَكَ صُمْتُ وَبِكَ آمَنْتُ وَعَلَيْكَ تَوَكَّلْتُ وَعَلَى رِزْقِكَ أَفْطَرْتُ',
    transliterationHi: 'अल्लाहुम्मा इन्नी लका सुम्तु व बिका आमन्तु व अलैका तवक्कलतु व अला रिज़्क़िका अफ़्तरतु',
    translitHi: 'अल्लाहुम्मा इन्नी लका सुम्तु व बिका आमन्तु व अलैका तवक्कलतु व अला रिज़्क़िका अफ़्तरतु',
    meaningHi: 'ऐ अल्लाह! मैंने तेरे ही लिए रोज़ा रखा, तुझ पर ही ईमान लाया, तुझ पर ही भरोसा किया और तेरे ही दिए हुए रिज़्क़ से इफ़्तार किया।',
  },
  {
    id: 'laylatul_qadr',
    titleHi: 'शब-ए-क़द्र (लैलतुल क़द्र) की ख़ास दुआ',
    titleEn: 'Dua for Laylatul Qadr',
    arabic: 'اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي',
    transliterationHi: 'अल्लाहुम्मा इन्नका अफ़ुव्वुन तुहिब्बुल अफ़्वा फ़अफ़ु अन्नी',
    translitHi: 'अल्लाहुम्मा इन्नका अफ़ुव्वुन तुहिब्बुल अफ़्वा फ़अफ़ु अन्नी',
    meaningHi: 'ऐ अल्लाह! बेशक तू बहुत माफ़ करने वाला है और माफ़ी को पसंद करता है, पस मुझे माफ़ फ़रमा दे।',
  },
];

const SHORT_GREG_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
] as const;

export function getRamadanAndIslamicEventsCompanion(
  date: Date = new Date(),
  hijriOffset: number = 0
): RamadanCompanionData {
  const baseYear = date.getFullYear();
  const baseMonth = date.getMonth();
  const baseDay = date.getDate();
  const baseNoon = new Date(baseYear, baseMonth, baseDay, 12, 0, 0);
  const hijriInfo = computeHijriAndRamadan(baseNoon, hijriOffset);

  const rawEvents: Omit<
    UpcomingIslamicEvent,
    'daysRemaining' | 'nameHi' | 'nameEn' | 'gregorianDateIso' | 'gregorianDateLabel'
  >[] = [
    {
      id: 'shab-e-barat',
      titleHi: 'शब-ए-बरात (15 शाबान)',
      titleEn: 'Shab-e-Barat (15 Sha’ban)',
      hijriMonth: 8,
      hijriDay: 15,
      hijriDateLabel: '15 Sha’ban',
      explanationHi: 'मग़फ़िरत और इबादत की मुबारक रात; गुनाहों से तौबा और क़ब्रिस्तान की ज़ियारत की सुन्नत।',
    },
    {
      id: 'ramadan-start',
      titleHi: 'रमज़ान-उल-मुबारक का आग़ाज़',
      titleEn: '1st Ramadan-ul-Mubarak',
      hijriMonth: 9,
      hijriDay: 1,
      hijriDateLabel: '1 Ramadan',
      explanationHi: 'बरकतों, रहमतों, फ़र्ज़ रोज़ों, तरावीह और क़ुरआन की तिलावत का मुक़द्दस महीना।',
    },
    {
      id: 'laylatul-qadr',
      titleHi: 'शब-ए-क़द्र (27 रमज़ान)',
      titleEn: 'Laylatul Qadr (27 Ramadan)',
      hijriMonth: 9,
      hijriDay: 27,
      hijriDateLabel: '27 Ramadan',
      explanationHi: 'हज़ार महीनों से अफ़ज़ल रात, जिसमें क़ुरआन मजीद नाज़िल हुआ।',
    },
    {
      id: 'eid-ul-fitr',
      titleHi: 'ईद-उल-फ़ित्र (मीठी ईद)',
      titleEn: 'Eid-ul-Fitr (1 Shawwal)',
      hijriMonth: 10,
      hijriDay: 1,
      hijriDateLabel: '1 Shawwal',
      explanationHi: 'रमज़ान के रोज़े मुकम्मल होने पर शुक्राने और खुशी का दिन; नमाज़-ए-ईद से पहले सदक़ा-ए-फ़ित्र अदा करें।',
    },
    {
      id: 'youm-e-arafah',
      titleHi: 'यौम-ए-अरफ़ा (9 ज़िलहिज्जा)',
      titleEn: 'Day of Arafah (9 Dhul Hijjah)',
      hijriMonth: 12,
      hijriDay: 9,
      hijriDateLabel: '9 Dhul Hijjah',
      explanationHi: 'हज का सबसे बड़ा रुकन; अरफ़ा के दिन का रोज़ा रखने से पिछले और अगले साल के गुनाह माफ़ होते हैं।',
    },
    {
      id: 'eid-ul-adha',
      titleHi: 'ईद-उल-अज़हा (बक़रीद)',
      titleEn: 'Eid-ul-Adha (10 Dhul Hijjah)',
      hijriMonth: 12,
      hijriDay: 10,
      hijriDateLabel: '10 Dhul Hijjah',
      explanationHi: 'हज़रत इब्राहीम और हज़रत इस्माईल अलैहिमुस्सलाम की सुन्नत-ए-क़ुर्बानी और ईद की नमाज़।',
    },
    {
      id: 'ashura-muharram',
      titleHi: 'यौम-ए-आशूरा (10 मुहर्रम)',
      titleEn: 'Youm-e-Ashura (10 Muharram)',
      hijriMonth: 1,
      hijriDay: 10,
      hijriDateLabel: '10 Muharram',
      explanationHi: 'इस्लामी नया साल (मुहर्रम) और 9-10 मुहर्रम के सुन्नत रोज़े व शोहदा-ए-कर्बला की याद।',
    },
    {
      id: 'milad-un-nabi',
      titleHi: 'ईद मिलाद-उन-नबी (12 रबीउल अव्वल)',
      titleEn: '12 Rabi al-Awwal (Seerat-un-Nabi)',
      hijriMonth: 3,
      hijriDay: 12,
      hijriDateLabel: '12 Rabi al-Awwal',
      explanationHi: 'पैग़म्बर हज़रत मुहम्मद ﷺ की सीरत-ए-तय्यबा, दुरूद शरीफ़ और सुन्नतों पर अमल का पैग़ाम।',
    },
  ];

  // Build exact day-by-day Hijri -> Gregorian lookup for the next 360 calendar days
  // using pure UTC day offsets (fixes previous 0-based monthIndex - 1 off-by-30-day bug).
  const baseUtcMs = Date.UTC(baseYear, baseMonth, baseDay);
  const firstMatchByKey = new Map<
    string,
    { daysRemaining: number; isoDate: string; label: string }
  >();
  for (let offset = 0; offset <= 360; offset++) {
    const stepUtc = new Date(baseUtcMs + offset * 86400000);
    const sy = stepUtc.getUTCFullYear();
    const sm = stepUtc.getUTCMonth();
    const sd = stepUtc.getUTCDate();
    const info = computeHijriAndRamadan(new Date(sy, sm, sd, 12, 0, 0), hijriOffset);
    const key = `${info.monthIndex + 1}-${info.day}`;
    if (!firstMatchByKey.has(key)) {
      const isoDate = `${String(sy).padStart(4, '0')}-${String(sm + 1).padStart(2, '0')}-${String(
        sd
      ).padStart(2, '0')}`;
      const label = `${sd} ${SHORT_GREG_MONTHS[sm]} ${sy}`;
      firstMatchByKey.set(key, { daysRemaining: offset, isoDate, label });
    }
  }

  // Fallback using accurate 0-based hijriInfo.monthIndex if a target day were ever unmatched
  const curDayOfYear = hijriInfo.monthIndex * 29.53 + hijriInfo.day;

  const upcomingEvents: UpcomingIslamicEvent[] = rawEvents
    .map((ev) => {
      const exact = firstMatchByKey.get(`${ev.hijriMonth}-${ev.hijriDay}`);
      let daysRemaining: number;
      let gregorianDateIso: string | undefined;
      let gregorianDateLabel: string | undefined;

      if (exact) {
        daysRemaining = exact.daysRemaining;
        gregorianDateIso = exact.isoDate;
        gregorianDateLabel = exact.label;
      } else {
        const targetDayOfYear = (ev.hijriMonth - 1) * 29.53 + ev.hijriDay;
        let diff = Math.round(targetDayOfYear - curDayOfYear);
        if (diff < 0) diff += 354;
        daysRemaining = diff;
        const estUtc = new Date(baseUtcMs + diff * 86400000);
        const ey = estUtc.getUTCFullYear();
        const em = estUtc.getUTCMonth();
        const ed = estUtc.getUTCDate();
        gregorianDateIso = `${String(ey).padStart(4, '0')}-${String(em + 1).padStart(
          2,
          '0'
        )}-${String(ed).padStart(2, '0')}`;
        gregorianDateLabel = `${ed} ${SHORT_GREG_MONTHS[em]} ${ey}`;
      }

      return {
        ...ev,
        nameHi: ev.titleHi,
        nameEn: ev.titleEn,
        daysRemaining,
        gregorianDateIso,
        gregorianDateLabel,
      };
    })
    .sort((a, b) => a.daysRemaining - b.daysRemaining);

  return {
    hijriInfo,
    duas: RAMADAN_DUAS,
    upcomingEvents,
  };
}

/**
 * Verifies that an ArrayBuffer or Uint8Array is a genuine Android APK (ZIP archive
 * starting with PK\x03\x04 magic bytes and at least minBytes in size) rather than
 * a small ~5.43 KB HTML fallback/redirect page.
 */
export function isValidApkBinaryBuffer(
  buffer: ArrayBuffer | Uint8Array | null | undefined,
  minBytes: number = 1_000_000
): boolean {
  if (!buffer) return false;
  const view = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  if (view.byteLength < minBytes) return false;
  // Standard ZIP / APK local file header magic bytes: 'P' (0x50), 'K' (0x4B), 0x03, 0x04
  return (
    view[0] === 0x50 &&
    view[1] === 0x4b &&
    view[2] === 0x03 &&
    view[3] === 0x04
  );
}
