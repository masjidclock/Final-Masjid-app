import type { DynamicBgMode } from '../types/masjidHorizonTypes';
import type { MasjidHorizonPhaseOverride, MasjidHorizonVariant } from './masjidHorizonTheme';

export const DAYTIME_AIRPLANE_COUNT = 1;
export const DAYTIME_AIRPLANE_INITIAL_DELAY_MS = 650;
export const DAYTIME_AIRPLANE_FLIGHT_DURATION_MS = 11_500;
export const DAYTIME_AIRPLANE_REPEAT_INTERVAL_MS = 45_000; // Repeats 45 seconds after flight completes

export type DaytimeAirplanePhase = 'dhuhr' | 'asr';

export type DaytimeAirplaneWeatherCondition =
  | 'clear'
  | 'cloudy'
  | 'mist'
  | 'rain'
  | 'storm'
  | 'snow';

export interface DaytimeAirplaneInput {
  bgMode?: DynamicBgMode;
  resolvedThemeId: Exclude<DynamicBgMode, 'auto'>;
  horizonVariant?: MasjidHorizonVariant | null;
  horizonPhaseOverride?: MasjidHorizonPhaseOverride;
  currentPrayerIndex: number;
  activePrayerEn?: string;
  /** Resolved sky weather condition; weather takes priority and disables the plane whenever not 'clear' */
  weatherCondition?: DaytimeAirplaneWeatherCondition | null;
}

export type DaytimeAirplaneResolution =
  | { enabled: true; phase: DaytimeAirplanePhase }
  | { enabled: false; phase: null };

export interface DaytimeAirplaneFlight {
  id: string;
  startX: number;
  endX: number;
  startY: number;
  endY: number;
  arcLift: number;
  scale: number;
  delayMs: number;
}

export const DAYTIME_AIRPLANE_FLIGHTS: readonly DaytimeAirplaneFlight[] = [
  {
    id: 'midday-east-solo',
    startX: -75,
    endX: 1045,
    startY: 71,
    endY: 68,
    arcLift: -2,
    scale: 0.36,
    delayMs: 0,
  },
  {
    id: 'afternoon-west-solo',
    startX: 1045,
    endX: -75,
    startY: 69,
    endY: 73,
    arcLift: -2,
    scale: 0.36,
    delayMs: 0,
  },
  {
    id: 'upper-sky-climb-solo',
    startX: -75,
    endX: 1045,
    startY: 74,
    endY: 68,
    arcLift: -2,
    scale: 0.34,
    delayMs: 0,
  },
] as const;

export interface DaytimeAirplanePalette {
  fuselageTop: string;
  fuselageBottom: string;
  wingFill: string;
  stripeColor: string;
  cockpitFill: string;
  tailFinFill: string;
  propellerBlade: string;
  propellerBladeTip: string;
  propellerHub: string;
  propellerBlur: string;
  smokeCoreRgb: string;
  smokeEdgeRgb: string;
}

export function getDaytimeAirplanePalette(phase: DaytimeAirplanePhase): DaytimeAirplanePalette {
  if (phase === 'asr') {
    return {
      fuselageTop: '#FFFBEB',
      fuselageBottom: '#FDE68A',
      wingFill: '#F59E0B',
      stripeColor: '#B45309',
      cockpitFill: '#1E293B',
      tailFinFill: '#D97706',
      propellerBlade: '#1E293B',
      propellerBladeTip: '#FBBF24',
      propellerHub: '#92400E',
      propellerBlur: 'rgba(255, 251, 235, 0.54)',
      smokeCoreRgb: '255, 252, 240',
      smokeEdgeRgb: '253, 224, 155',
    };
  }

  return {
    fuselageTop: '#FFFFFF',
    fuselageBottom: '#E2E8F0',
    wingFill: '#0284C7',
    stripeColor: '#F59E0B',
    cockpitFill: '#0F172A',
    tailFinFill: '#0369A1',
    propellerBlade: '#0F172A',
    propellerBladeTip: '#F59E0B',
    propellerHub: '#1E3A8A',
    propellerBlur: 'rgba(255, 255, 255, 0.56)',
    smokeCoreRgb: '255, 255, 255',
    smokeEdgeRgb: '203, 233, 255',
  };
}

export function getFlightForCycle(cycleIndex: number): DaytimeAirplaneFlight {
  const safe = Math.abs(Math.floor(cycleIndex));
  return DAYTIME_AIRPLANE_FLIGHTS[safe % DAYTIME_AIRPLANE_FLIGHTS.length];
}

export interface AirplanePose {
  x: number;
  y: number;
  direction: 1 | -1;
  pitchDeg: number;
  tailX: number;
  tailY: number;
  propellerX: number;
  propellerY: number;
}

export function sampleAirplanePose(
  flight: DaytimeAirplaneFlight,
  rawProgress: number,
  yOffset = 0
): AirplanePose {
  const t = Math.max(0, Math.min(1, rawProgress));
  const direction: 1 | -1 = flight.endX >= flight.startX ? 1 : -1;

  const x = flight.startX + (flight.endX - flight.startX) * t;
  const arcOffset = 4 * flight.arcLift * t * (1 - t);
  const y = flight.startY + (flight.endY - flight.startY) * t + arcOffset + yOffset;

  const dxDt = flight.endX - flight.startX;
  const dyDt = flight.endY - flight.startY + 4 * flight.arcLift * (1 - 2 * t);
  const forwardDx = Math.abs(dxDt) || 1;
  const pitchRad = Math.atan2(dyDt, forwardDx);
  const pitchDeg = Number(((pitchRad * 180) / Math.PI).toFixed(2));

  const tailOffsetLocalX = -32 * flight.scale;
  const propOffsetLocalX = 28 * flight.scale;
  const cos = Math.cos(pitchRad);
  const sin = Math.sin(pitchRad);

  const tailX = x + direction * tailOffsetLocalX * cos;
  const tailY = y + tailOffsetLocalX * sin;

  const propellerX = x + direction * propOffsetLocalX * cos;
  const propellerY = y + propOffsetLocalX * sin;

  return {
    x,
    y,
    direction,
    pitchDeg,
    tailX,
    tailY,
    propellerX,
    propellerY,
  };
}

const EXPLICIT_NON_DAYTIME_AIRPLANE_THEMES = new Set<Exclude<DynamicBgMode, 'auto'>>([
  'isha',
  'fajr',
  'maghrib',
  'midnight',
  'tahajjud_indigo_aerial',
  'fajr_rose_gold',
  'maghrib_twilight_violet',
  'standby_night_red',
  'midnight_anodized_blue',
]);

function normalizeDaytimeAirplanePhase(prayerEn?: string): DaytimeAirplanePhase | null {
  const norm = (prayerEn || '').trim().toLowerCase();
  if (
    norm === 'dhuhr' ||
    norm === 'duhar' ||
    norm === 'duhur' ||
    norm === 'zuhr' ||
    norm === 'zohar' ||
    norm === 'jumuah' ||
    norm === "jumu'ah" ||
    norm === 'jumah' ||
    norm === 'jumma'
  ) {
    return 'dhuhr';
  }
  if (norm === 'asr' || norm === 'asar') {
    return 'asr';
  }
  return null;
}

export function resolveDaytimeAirplaneState(
  input: DaytimeAirplaneInput
): DaytimeAirplaneResolution {
  // Weather priority rule: Plane appears ONLY when the sky is completely clear
  if (input.weatherCondition && input.weatherCondition !== 'clear') {
    return { enabled: false, phase: null };
  }

  if (input.resolvedThemeId === 'masjid_horizon') {
    if (input.horizonVariant === 'dhuhr') return { enabled: true, phase: 'dhuhr' };
    if (input.horizonVariant === 'asr') return { enabled: true, phase: 'asr' };
    return { enabled: false, phase: null };
  }

  if (input.resolvedThemeId === 'dhuhr') {
    return { enabled: true, phase: 'dhuhr' };
  }

  if (input.resolvedThemeId === 'asr' || input.resolvedThemeId === 'asr_golden_warmth') {
    return { enabled: true, phase: 'asr' };
  }

  if (input.bgMode && EXPLICIT_NON_DAYTIME_AIRPLANE_THEMES.has(input.bgMode as Exclude<DynamicBgMode, 'auto'>)) {
    return { enabled: false, phase: null };
  }

  if (EXPLICIT_NON_DAYTIME_AIRPLANE_THEMES.has(input.resolvedThemeId)) {
    return { enabled: false, phase: null };
  }

  // Auto, Presentation, Ramadan daylight hours, or neutral daylight themes during Dhuhr/Asr windows
  const byName = normalizeDaytimeAirplanePhase(input.activePrayerEn);
  if (byName) return { enabled: true, phase: byName };

  if (input.currentPrayerIndex === 1) return { enabled: true, phase: 'dhuhr' };
  if (input.currentPrayerIndex === 2) return { enabled: true, phase: 'asr' };

  return { enabled: false, phase: null };
}
