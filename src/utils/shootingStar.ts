import type { DynamicBgMode } from '../types/masjidHorizonTypes';
import type { MasjidHorizonPhaseOverride, MasjidHorizonVariant } from './masjidHorizonTheme';

export const SHOOTING_STAR_REPEAT_INTERVAL_MS = 45_000; // 45 seconds
export const SHOOTING_STAR_INITIAL_DELAY_MS = 650;
export const SHOOTING_STAR_DURATION_MS = 1450;

export type ShootingStarPhase = 'isha' | 'fajr';

export type ShootingStarWeatherCondition =
  | 'clear'
  | 'cloudy'
  | 'mist'
  | 'rain'
  | 'storm'
  | 'snow';

export interface ShootingStarInput {
  bgMode?: DynamicBgMode;
  resolvedThemeId: Exclude<DynamicBgMode, 'auto'>;
  horizonVariant?: MasjidHorizonVariant | null;
  horizonPhaseOverride?: MasjidHorizonPhaseOverride;
  currentPrayerIndex: number;
  activePrayerEn?: string;
  /** Resolved sky weather condition; weather takes priority and disables shooting stars whenever not 'clear' */
  weatherCondition?: ShootingStarWeatherCondition | null;
}

export type ShootingStarResolution =
  | { enabled: true; phase: ShootingStarPhase }
  | { enabled: false; phase: null };

export interface ShootingStarTrajectory {
  id: string;
  startX: number;
  startY: number;
  travelX: number;
  travelY: number;
  length: number;
  angleDeg: number;
}

export const SHOOTING_STAR_TRAJECTORIES: readonly ShootingStarTrajectory[] = [
  {
    id: 'zenith-moon-glide',
    startX: 375,
    startY: 16,
    travelX: 140,
    travelY: 40,
    length: 112,
    angleDeg: Number(((Math.atan2(40, 140) * 180) / Math.PI).toFixed(2)),
  },
  {
    id: 'east-horizon-arc',
    startX: 730,
    startY: 80,
    travelX: 190,
    travelY: 56,
    length: 122,
    angleDeg: Number(((Math.atan2(56, 190) * 180) / Math.PI).toFixed(2)),
  },
  {
    id: 'crescent-zenith-drop',
    startX: 515,
    startY: 16,
    travelX: -140,
    travelY: 40,
    length: 110,
    angleDeg: Number(((Math.atan2(40, -140) * 180) / Math.PI).toFixed(2)),
  },
  {
    id: 'reverse-starlight-sweep',
    startX: 925,
    startY: 82,
    travelX: -190,
    travelY: 54,
    length: 120,
    angleDeg: Number(((Math.atan2(54, -190) * 180) / Math.PI).toFixed(2)),
  },
] as const;

export interface ShootingStarPalette {
  headCore: string;
  headGlow: string;
  tailStart: string;
  tailMid: string;
}

export function getShootingStarPalette(phase: ShootingStarPhase): ShootingStarPalette {
  if (phase === 'fajr') {
    return {
      headCore: '#FFFBEB',
      headGlow: 'rgba(253, 224, 138, 0.92)',
      tailStart: 'rgba(254, 240, 138, 0.85)',
      tailMid: 'rgba(253, 164, 175, 0.34)',
    };
  }
  return {
    headCore: '#FFFFFF',
    headGlow: 'rgba(186, 230, 253, 0.95)',
    tailStart: 'rgba(186, 230, 253, 0.88)',
    tailMid: 'rgba(125, 211, 252, 0.34)',
  };
}

export function getTrajectoryForCycle(cycleIndex: number): ShootingStarTrajectory {
  const safe = Math.abs(Math.floor(cycleIndex));
  return SHOOTING_STAR_TRAJECTORIES[safe % SHOOTING_STAR_TRAJECTORIES.length];
}

const FAJR_THEMES = new Set<Exclude<DynamicBgMode, 'auto'>>(['fajr', 'fajr_rose_gold']);
const ISHA_NIGHT_THEMES = new Set<Exclude<DynamicBgMode, 'auto'>>([
  'isha',
  'midnight',
  'tahajjud_indigo_aerial',
  'midnight_anodized_blue',
]);

function normalizePrayerPhase(prayerEn?: string): ShootingStarPhase | null {
  const norm = (prayerEn || '').trim().toLowerCase();
  if (norm === 'fajr' || norm === 'fajar') return 'fajr';
  if (norm === 'isha') return 'isha';
  return null;
}

export function resolveShootingStarState(input: ShootingStarInput): ShootingStarResolution {
  // Weather priority rule: Shooting Star appears ONLY when the sky is completely clear
  if (input.weatherCondition && input.weatherCondition !== 'clear') {
    return { enabled: false, phase: null };
  }

  if (input.resolvedThemeId === 'masjid_horizon') {
    if (input.horizonVariant === 'isha') return { enabled: true, phase: 'isha' };
    if (input.horizonVariant === 'fajr') return { enabled: true, phase: 'fajr' };
    return { enabled: false, phase: null };
  }

  if (FAJR_THEMES.has(input.resolvedThemeId)) {
    return { enabled: true, phase: 'fajr' };
  }

  if (ISHA_NIGHT_THEMES.has(input.resolvedThemeId)) {
    return { enabled: true, phase: 'isha' };
  }

  // Auto / Presentation emerald (e.g. Ramadan nights) remains eligible only during Isha / Fajr prayer windows
  const isAutoOrPres =
    !input.bgMode || input.bgMode === 'auto' || input.bgMode === 'presentation';
  if (isAutoOrPres && input.resolvedThemeId === 'emerald') {
    const byName = normalizePrayerPhase(input.activePrayerEn);
    if (byName) return { enabled: true, phase: byName };
    if (input.currentPrayerIndex === 4) return { enabled: true, phase: 'isha' };
    if (input.currentPrayerIndex === 0) return { enabled: true, phase: 'fajr' };
  }

  return { enabled: false, phase: null };
}
