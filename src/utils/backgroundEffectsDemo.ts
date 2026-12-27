import type { Theme5DayPhase } from './theme5DynamicGlass';

export type DemoEffectId =
  | 'star-twinkle'
  | 'shooting-star'
  | 'breathing-glow'
  | 'hanging-lanterns'
  | 'drifting-clouds'
  | 'sunbeams'
  | 'golden-motes'
  | 'arabesque-watermark'
  | 'lit-minarets'
  | 'weather-overlay'
  | 'special-days';

export type DemoEffectGroup = 'night-fajr' | 'day-evening' | 'mosque-spiritual';
export type DemoIntensity = 'subtle' | 'balanced' | 'vivid';
export type DemoWeatherVariant = 'rain' | 'mist' | 'shimmer';
export type DemoSpecialDayVariant = 'jumuah' | 'ramadan';

export interface DemoEffectItem {
  id: DemoEffectId;
  number: number;
  title: string;
  shortDesc: string;
  group: DemoEffectGroup;
  recommendedPhase: Theme5DayPhase;
  bestPhases: readonly Theme5DayPhase[];
}

export interface DemoPreset {
  id: string;
  label: string;
  phase: Theme5DayPhase;
  effects: readonly DemoEffectId[];
  weatherVariant?: DemoWeatherVariant;
  specialDayVariant?: DemoSpecialDayVariant;
}

export interface DemoEffectsState {
  activePhase: Theme5DayPhase;
  activeEffects: readonly DemoEffectId[];
  intensity: DemoIntensity;
  weatherVariant: DemoWeatherVariant;
  specialDayVariant: DemoSpecialDayVariant;
  showTvCards: boolean;
  motionPaused: boolean;
}

export const DEMO_EFFECT_GROUPS: readonly { id: DemoEffectGroup; label: string }[] = [
  { id: 'night-fajr', label: 'Night & Fajr (Pre-Dawn)' },
  { id: 'day-evening', label: 'Morning, Afternoon & Evening' },
  { id: 'mosque-spiritual', label: 'Mosque & Spiritual Touches' },
] as const;

export const DEMO_EFFECT_CATALOG: readonly DemoEffectItem[] = [
  {
    id: 'star-twinkle',
    number: 1,
    title: 'Gentle Star Twinkle',
    shortDesc: 'Soft staggered star shimmer across the upper night and pre-dawn sky.',
    group: 'night-fajr',
    recommendedPhase: 'night',
    bestPhases: ['night', 'fajr', 'evening'],
  },
  {
    id: 'shooting-star',
    number: 2,
    title: 'Occasional Shooting Star',
    shortDesc: 'Rare, faint silver-gold streak gliding quietly across the upper sky.',
    group: 'night-fajr',
    recommendedPhase: 'night',
    bestPhases: ['night', 'fajr'],
  },
  {
    id: 'breathing-glow',
    number: 3,
    title: 'Breathing Lunar Halo & Fajr Horizon',
    shortDesc: 'Slow, calm breathing aura around the crescent moon and Fajr dawn horizon.',
    group: 'night-fajr',
    recommendedPhase: 'fajr',
    bestPhases: ['fajr', 'night', 'morning', 'evening'],
  },
  {
    id: 'hanging-lanterns',
    number: 4,
    title: 'Swaying Hanging Lanterns (Fanoos)',
    shortDesc: 'Softly glowing Islamic lanterns gently swaying from the upper corners.',
    group: 'night-fajr',
    recommendedPhase: 'night',
    bestPhases: ['night', 'fajr', 'evening'],
  },
  {
    id: 'drifting-clouds',
    number: 5,
    title: 'Slow Drifting Mist & Soft Clouds',
    shortDesc: 'Translucent wispy clouds gliding smoothly across the sky band.',
    group: 'day-evening',
    recommendedPhase: 'morning',
    bestPhases: ['morning', 'afternoon', 'asr', 'evening', 'fajr'],
  },
  {
    id: 'sunbeams',
    number: 6,
    title: 'Diagonal Sunbeams (God Rays)',
    shortDesc: 'Warm, faint shafts of sunlight slanting down from the upper sky.',
    group: 'day-evening',
    recommendedPhase: 'morning',
    bestPhases: ['morning', 'afternoon', 'asr', 'evening'],
  },
  {
    id: 'golden-motes',
    number: 7,
    title: 'Floating Golden Dust Motes',
    shortDesc: 'Tiny luminous particles rising slowly during Fajr dawn and Maghrib dusk.',
    group: 'day-evening',
    recommendedPhase: 'evening',
    bestPhases: ['fajr', 'morning', 'asr', 'evening', 'night'],
  },
  {
    id: 'arabesque-watermark',
    number: 8,
    title: 'Soft Geometric Arabesque Watermark',
    shortDesc: 'Subtle Islamic 12-point geometric rosette turning imperceptibly slowly.',
    group: 'mosque-spiritual',
    recommendedPhase: 'afternoon',
    bestPhases: ['fajr', 'morning', 'afternoon', 'asr', 'evening', 'night'],
  },
  {
    id: 'lit-minarets',
    number: 9,
    title: 'Warm Lit Minaret & Dome Accents',
    shortDesc: 'Golden arched minaret windows and softly illuminated dome finials.',
    group: 'mosque-spiritual',
    recommendedPhase: 'night',
    bestPhases: ['night', 'fajr', 'evening'],
  },
  {
    id: 'weather-overlay',
    number: 10,
    title: 'Live Weather Overlay',
    shortDesc: 'Gentle rain streaks, drifting mist, or clear sky shimmer synced to weather.',
    group: 'mosque-spiritual',
    recommendedPhase: 'evening',
    bestPhases: ['fajr', 'morning', 'afternoon', 'asr', 'evening', 'night'],
  },
  {
    id: 'special-days',
    number: 11,
    title: "Special Day Modes (Jumu'ah & Ramadan)",
    shortDesc: 'Emerald-gold Friday radiance or serene Ramadan crescent & lantern glow.',
    group: 'mosque-spiritual',
    recommendedPhase: 'night',
    bestPhases: ['fajr', 'morning', 'afternoon', 'asr', 'evening', 'night'],
  },
] as const;

export const DEMO_PRESETS: readonly DemoPreset[] = [
  {
    id: 'serene-night',
    label: 'Serene Night',
    phase: 'night',
    effects: ['star-twinkle', 'breathing-glow', 'lit-minarets', 'shooting-star'],
  },
  {
    id: 'sacred-fajr',
    label: 'Sacred Fajr',
    phase: 'fajr',
    effects: ['star-twinkle', 'breathing-glow', 'golden-motes', 'lit-minarets'],
  },
  {
    id: 'golden-morning',
    label: 'Golden Morning',
    phase: 'morning',
    effects: ['drifting-clouds', 'sunbeams', 'golden-motes'],
  },
  {
    id: 'maghrib-dusk',
    label: 'Maghrib Dusk',
    phase: 'evening',
    effects: ['drifting-clouds', 'golden-motes', 'lit-minarets', 'arabesque-watermark'],
  },
  {
    id: 'ramadan-night',
    label: 'Ramadan Night',
    phase: 'night',
    effects: ['star-twinkle', 'hanging-lanterns', 'lit-minarets', 'special-days'],
    specialDayVariant: 'ramadan',
  },
  {
    id: 'jumuah-blessing',
    label: "Jumu'ah Day",
    phase: 'morning',
    effects: ['sunbeams', 'arabesque-watermark', 'special-days'],
    specialDayVariant: 'jumuah',
  },
] as const;

export const INITIAL_DEMO_STATE: DemoEffectsState = {
  activePhase: 'night',
  activeEffects: ['star-twinkle', 'breathing-glow', 'lit-minarets'],
  intensity: 'balanced',
  weatherVariant: 'rain',
  specialDayVariant: 'ramadan',
  showTvCards: true,
  motionPaused: false,
};

export function getDemoEffectById(id: DemoEffectId): DemoEffectItem {
  return DEMO_EFFECT_CATALOG.find((item) => item.id === id) ?? DEMO_EFFECT_CATALOG[0];
}

export function toggleDemoEffect(
  state: DemoEffectsState,
  effectId: DemoEffectId
): DemoEffectsState {
  const exists = state.activeEffects.includes(effectId);
  const nextEffects = exists
    ? state.activeEffects.filter((id) => id !== effectId)
    : [...state.activeEffects, effectId];
  return {
    ...state,
    activeEffects: nextEffects,
  };
}

export function soloDemoEffect(
  state: DemoEffectsState,
  effectId: DemoEffectId
): DemoEffectsState {
  const meta = getDemoEffectById(effectId);
  return {
    ...state,
    activePhase: meta.recommendedPhase,
    activeEffects: [effectId],
  };
}

export function applyDemoPreset(
  state: DemoEffectsState,
  presetId: string
): DemoEffectsState {
  const preset = DEMO_PRESETS.find((p) => p.id === presetId);
  if (!preset) return state;
  return {
    ...state,
    activePhase: preset.phase,
    activeEffects: [...preset.effects],
    weatherVariant: preset.weatherVariant ?? state.weatherVariant,
    specialDayVariant: preset.specialDayVariant ?? state.specialDayVariant,
  };
}

export function clearAllDemoEffects(state: DemoEffectsState): DemoEffectsState {
  return {
    ...state,
    activeEffects: [],
  };
}

export function resolveIntensityMultiplier(intensity: DemoIntensity): number {
  if (intensity === 'subtle') return 0.62;
  if (intensity === 'vivid') return 1.32;
  return 1;
}
