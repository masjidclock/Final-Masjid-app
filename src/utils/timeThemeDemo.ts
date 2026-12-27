import type { MasjidHorizonVariant, MasjidHorizonPhaseOverride } from './masjidHorizonTheme';

/**
 * Chronological 5-prayer cycle for the live Time Theme Demo Mode.
 * Walks from dawn (Fajr) through midday (Dhuhr), afternoon (Asr),
 * sunset (Maghrib), and night (Isha), then wraps cleanly back to Fajr.
 */
export const TIME_THEME_DEMO_ORDER: readonly MasjidHorizonVariant[] = [
  'fajr',
  'dhuhr',
  'asr',
  'maghrib',
  'isha',
] as const;

/** Dwell duration per prayer phase while Time Theme Demo Mode is playing. */
export const TIME_THEME_DEMO_INTERVAL_MS = 3500;

export interface TimeThemeDemoMeta {
  id: MasjidHorizonVariant;
  prayerIndex: number;
  icon: string;
  label: string;
  labelHi: string;
}

export const TIME_THEME_DEMO_META: readonly TimeThemeDemoMeta[] = [
  { id: 'fajr', prayerIndex: 0, icon: '🌅', label: 'Fajr', labelHi: 'फ़ज्र' },
  { id: 'dhuhr', prayerIndex: 1, icon: '☀️', label: 'Dhuhr', labelHi: 'ज़ोहर' },
  { id: 'asr', prayerIndex: 2, icon: '🌤️', label: 'Asr', labelHi: 'अस्र' },
  { id: 'maghrib', prayerIndex: 3, icon: '🌇', label: 'Maghrib', labelHi: 'मग़रिब' },
  { id: 'isha', prayerIndex: 4, icon: '🌙', label: 'Isha', labelHi: 'इशा' },
] as const;

/**
 * Returns the next prayer phase in the 5-time chronological demo cycle.
 * If currently on 'auto' or null/undefined, starts cleanly at 'fajr'.
 */
export function getNextTimeThemeDemoPhase(
  current: MasjidHorizonPhaseOverride | null | undefined
): MasjidHorizonVariant {
  if (!current || current === 'auto') {
    return TIME_THEME_DEMO_ORDER[0];
  }
  const idx = TIME_THEME_DEMO_ORDER.indexOf(current);
  if (idx < 0) {
    return TIME_THEME_DEMO_ORDER[0];
  }
  return TIME_THEME_DEMO_ORDER[(idx + 1) % TIME_THEME_DEMO_ORDER.length];
}

/**
 * Maps a demo phase to its corresponding 0..4 prayer index (Fajr=0..Isha=4),
 * or null when in live 'auto' mode.
 */
export function getPrayerIndexForDemoPhase(
  phase: MasjidHorizonPhaseOverride | null | undefined
): number | null {
  if (!phase || phase === 'auto') return null;
  const idx = TIME_THEME_DEMO_ORDER.indexOf(phase);
  return idx >= 0 ? idx : null;
}
