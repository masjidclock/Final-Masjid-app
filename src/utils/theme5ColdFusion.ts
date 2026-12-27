import { BOTANICAL_VELVET_PALETTE } from './theme5BotanicalTheme';

export const COLD_FUSION_THEME_ID = 'theme5_cold_fusion' as const;
export const COLD_FUSION_CLASSIC_THEME_ID = 'classic' as const;
export const COLD_FUSION_BOTANICAL_THEME_ID = 'theme5_botanical_velvet' as const;

export type ColdFusionPhaseOverride = 'auto' | 'classic' | 'botanical';
export type ColdFusionResolvedThemeId =
  | typeof COLD_FUSION_CLASSIC_THEME_ID
  | typeof COLD_FUSION_BOTANICAL_THEME_ID;

export interface ColdFusionScheduleInput {
  /** Current minute of day in 0..1439 */
  nowMin?: number | null;
  /** Configured Fajr Adhan HH:MM (24h) */
  fajrAdhan?: string | null;
  /** Configured Maghrib Adhan HH:MM (24h) */
  maghribAdhan?: string | null;
  /** Optional AlAdhan API Fajr HH:MM (24h) */
  apiFajr?: string | null;
  /** Optional Sunset / AlAdhan Sunset HH:MM (24h) */
  sunset?: string | null;
  /** Fallback prayer index (0=Fajr, 1=Dhuhr, 2=Asr, 3=Maghrib, 4=Isha, -1=between windows) */
  curPrayerIndex?: number;
  /** Optional manual preview override ('auto' follows real prayer schedule) */
  override?: ColdFusionPhaseOverride | null;
}

function parseHHMMToMinutes(raw: string | null | undefined): number | null {
  if (typeof raw !== 'string') return null;
  const match = raw.trim().match(/^(\d{1,2}):(\d{2})/);
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (!Number.isFinite(h) || !Number.isFinite(m) || h < 0 || h > 23 || m < 0 || m > 59) {
    return null;
  }
  return h * 60 + m;
}

/**
 * Resolves which underlying theme Cold Fusion activates at a given moment:
 *  - Classic Dust ('classic'): from the start of Fajr through the end of Asr
 *    (strictly up until Maghrib / Sunset begins), including Sunrise -> Dhuhr
 *    and Adhan -> Jamaat gaps with zero flicker.
 *  - Botanical Velvet ('theme5_botanical_velvet'): from the start of Maghrib
 *    through Isha, wrapping seamlessly across midnight until Fajr begins.
 */
export function resolveColdFusionActiveThemeId(
  input: ColdFusionScheduleInput
): ColdFusionResolvedThemeId {
  if (input.override === 'classic') {
    return COLD_FUSION_CLASSIC_THEME_ID;
  }
  if (input.override === 'botanical') {
    return COLD_FUSION_BOTANICAL_THEME_ID;
  }

  const nowMin =
    typeof input.nowMin === 'number' && Number.isFinite(input.nowMin)
      ? ((input.nowMin % 1440) + 1440) % 1440
      : null;

  const fajrAdhanMin = parseHHMMToMinutes(input.fajrAdhan);
  const apiFajrMin = parseHHMMToMinutes(input.apiFajr);
  const maghribAdhanMin = parseHHMMToMinutes(input.maghribAdhan);
  const sunsetMin = parseHHMMToMinutes(input.sunset);

  const fajrStartMin =
    fajrAdhanMin !== null && apiFajrMin !== null
      ? Math.min(fajrAdhanMin, apiFajrMin)
      : fajrAdhanMin ?? apiFajrMin;

  const maghribStartMin =
    maghribAdhanMin !== null && sunsetMin !== null
      ? Math.min(maghribAdhanMin, sunsetMin)
      : maghribAdhanMin ?? sunsetMin;

  if (
    nowMin !== null &&
    fajrStartMin !== null &&
    maghribStartMin !== null &&
    fajrStartMin < maghribStartMin
  ) {
    return nowMin >= fajrStartMin && nowMin < maghribStartMin
      ? COLD_FUSION_CLASSIC_THEME_ID
      : COLD_FUSION_BOTANICAL_THEME_ID;
  }

  // Fallback when prayer times aren't available: Fajr (0), Dhuhr (1), Asr (2) -> Classic Dust
  const idx = input.curPrayerIndex;
  if (idx === 0 || idx === 1 || idx === 2) {
    return COLD_FUSION_CLASSIC_THEME_ID;
  }
  return COLD_FUSION_BOTANICAL_THEME_ID;
}

export function isColdFusionClassicActive(input: ColdFusionScheduleInput): boolean {
  return resolveColdFusionActiveThemeId(input) === COLD_FUSION_CLASSIC_THEME_ID;
}

export function getColdFusionPhaseLabel(
  resolvedId: ColdFusionResolvedThemeId,
  isHi: boolean = false
): string {
  if (resolvedId === COLD_FUSION_CLASSIC_THEME_ID) {
    return isHi ? 'क्लासिक डस्ट (फ़ज्र–अस्र)' : 'Classic Dust (Fajr–Asr)';
  }
  return isHi ? 'बोटैनिकल वेल्वेट (मग़रिब–इशा)' : 'Botanical Velvet (Maghrib–Isha)';
}

export const COLD_FUSION_PREVIEW_GRADIENT = `linear-gradient(108deg, #10201C 0%, #1F352E 34%, #5A4B22 49%, #0A1B14 51%, ${BOTANICAL_VELVET_PALETTE.obsidianBg} 100%)`;
