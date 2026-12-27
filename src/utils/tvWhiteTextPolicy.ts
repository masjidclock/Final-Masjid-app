/**
 * Masjid Horizon Dynamic (Theme-4) white-text policy.
 * Forces every visible text element inside TV display screens to crisp pure white (#FFFFFF)
 * EXCLUSIVELY in the Masjid Horizon theme (all 5 dynamic prayer-time phases), while leaving
 * every other theme's original text colors, badges, and styling 100% untouched.
 */

export const TV_ALL_WHITE_TEXT_ENABLED = true;

export const TV_PURE_WHITE_TEXT = '#FFFFFF';

export function resolveTvWhiteTextActive(isMasjidHorizon: boolean): boolean {
  if (!TV_ALL_WHITE_TEXT_ENABLED) return false;
  return Boolean(isMasjidHorizon);
}

export interface WhiteTextPillSurface {
  backgroundColor: string;
  borderColor: string;
  color: string;
}

/**
 * Ensures solid accent badge pills maintain crisp high contrast when Masjid Horizon white-text mode is active.
 */
export function resolveWhiteTextPillSurface(
  accentBorderColor: string,
  darkBgFallback = 'rgba(7, 16, 28, 0.88)'
): WhiteTextPillSurface {
  return {
    backgroundColor: darkBgFallback,
    borderColor: accentBorderColor,
    color: TV_PURE_WHITE_TEXT,
  };
}

export type HorizonIslamicPhase = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

/** Distinct, sky-harmonized luminous Hijri calendar colors for all 5 Masjid Horizon Dynamic phases */
export const HORIZON_ISLAMIC_CALENDAR_COLORS: Record<HorizonIslamicPhase, string> = {
  fajr: '#C4B5FD',    // Dawn Lavender on indigo-violet dawn sky
  dhuhr: '#FFE066',   // Radiant Midday Sun Gold on bright sapphire sky
  asr: '#FDBA74',     // Warm Golden Afternoon Apricot
  maghrib: '#FDA4AF', // Luminous Sunset Rose Coral on crimson twilight sky
  isha: '#7DD3FC',    // Crisp Starlight Cyan on deep midnight sky
};

export function resolveIslamicCalendarColor(params: {
  themeId: string;
  horizonVariant?: HorizonIslamicPhase | null;
  themeAccentColor?: string;
}): string {
  // Sky-harmonized Hijri accent applies ONLY to Masjid Horizon Dynamic phases;
  // every other theme keeps its exact original themeAccentColor untouched.
  if (params.horizonVariant && HORIZON_ISLAMIC_CALENDAR_COLORS[params.horizonVariant]) {
    return HORIZON_ISLAMIC_CALENDAR_COLORS[params.horizonVariant];
  }
  const original = (params.themeAccentColor || '').trim();
  return original || '#F5C518';
}

