import type { MasjidHorizonVariant } from './masjidHorizonTheme';
import type { Theme5DayPhase } from './theme5DynamicGlass';

export interface CountdownLabelPalette {
  /** Line 1: Prayer Name (e.g., अस्र / ASR / सेहरी) */
  prayerNameColor: string;
  /** Line 2: Prayer Kind (e.g., जमात / अज़ान / JAMAAT) */
  prayerKindColor: string;
  /** Line 3: Countdown Lead-In (e.g., शुरू होने में / IN) */
  leadInColor: string;
  /** Live pulse dot color next to Line 3 */
  dotColor: string;
  /** Soft halo glow for the pulse dot */
  dotGlow: string;
  /** Decorative fading hairline rule directly beneath the label stack */
  ruleGradient: string;
  /** Crisp legibility text shadow for primary headline lines */
  primaryShadow: string;
  /** Crisp legibility text shadow for lead-in line */
  secondaryShadow: string;
}

const DARK_PRIMARY_SHADOW =
  '0 3px 16px rgba(0, 0, 0, 0.62), 0 1px 3px rgba(0, 0, 0, 0.52)';
const DARK_SECONDARY_SHADOW =
  '0 2px 12px rgba(0, 0, 0, 0.58), 0 1px 2px rgba(0, 0, 0, 0.48)';
const LIGHT_PRIMARY_SHADOW = '0 1px 2px rgba(255, 255, 255, 0.72)';
const LIGHT_SECONDARY_SHADOW = '0 1px 2px rgba(255, 255, 255, 0.65)';

/**
 * Resolves harmonious, high-visibility countdown label colors matched to each
 * Masjid Horizon (Theme-4) prayer sky phase (Fajr, Dhuhr, Asr, Maghrib, Isha).
 */
export function resolveHorizonCountdownLabelPalette(
  variant: MasjidHorizonVariant
): CountdownLabelPalette {
  switch (variant) {
    case 'fajr':
      return {
        prayerNameColor: '#FFF7F2',
        prayerKindColor: '#FFD199',
        leadInColor: '#F9A8D4',
        dotColor: '#F472B6',
        dotGlow: 'rgba(244, 114, 182, 0.72)',
        ruleGradient: 'linear-gradient(90deg, #FFD199 0%, #F472B6 56%, transparent 100%)',
        primaryShadow: '0 3px 16px rgba(10, 6, 30, 0.78), 0 1px 3px rgba(0, 0, 0, 0.62)',
        secondaryShadow: '0 2px 12px rgba(10, 6, 30, 0.75), 0 1px 2px rgba(0, 0, 0, 0.58)',
      };
    case 'dhuhr':
      return {
        prayerNameColor: '#FFFFFF',
        prayerKindColor: '#FFE57F',
        leadInColor: '#D6F3FF',
        dotColor: '#FFD65A',
        dotGlow: 'rgba(255, 214, 90, 0.78)',
        ruleGradient: 'linear-gradient(90deg, #FFE57F 0%, #BAE6FD 60%, transparent 100%)',
        primaryShadow: '0 3px 16px rgba(4, 22, 64, 0.84), 0 1px 4px rgba(2, 16, 48, 0.76)',
        secondaryShadow: '0 2px 12px rgba(4, 22, 64, 0.82), 0 1px 3px rgba(2, 16, 48, 0.72)',
      };
    case 'asr':
      return {
        prayerNameColor: '#FFFDF7',
        prayerKindColor: '#FFD166',
        leadInColor: '#FDBA74',
        dotColor: '#FB923C',
        dotGlow: 'rgba(251, 146, 60, 0.78)',
        ruleGradient: 'linear-gradient(90deg, #FFD166 0%, #FB923C 58%, transparent 100%)',
        primaryShadow: '0 3px 16px rgba(16, 18, 28, 0.80), 0 1px 3px rgba(0, 0, 0, 0.65)',
        secondaryShadow: '0 2px 12px rgba(16, 18, 28, 0.76), 0 1px 3px rgba(0, 0, 0, 0.60)',
      };
    case 'maghrib':
      return {
        prayerNameColor: '#FFF7F5',
        prayerKindColor: '#FFC98B',
        leadInColor: '#FDA4AF',
        dotColor: '#FB7185',
        dotGlow: 'rgba(251, 113, 133, 0.78)',
        ruleGradient: 'linear-gradient(90deg, #FFC98B 0%, #FB7185 58%, transparent 100%)',
        primaryShadow: '0 3px 16px rgba(22, 6, 28, 0.82), 0 1px 3px rgba(0, 0, 0, 0.65)',
        secondaryShadow: '0 2px 12px rgba(22, 6, 28, 0.78), 0 1px 3px rgba(0, 0, 0, 0.60)',
      };
    case 'isha':
    default:
      return {
        prayerNameColor: '#F8FAFC',
        prayerKindColor: '#BAE6FD',
        leadInColor: '#7DD3FC',
        dotColor: '#38BDF8',
        dotGlow: 'rgba(56, 189, 248, 0.78)',
        ruleGradient: 'linear-gradient(90deg, #BAE6FD 0%, #38BDF8 58%, transparent 100%)',
        primaryShadow: '0 3px 16px rgba(2, 8, 28, 0.82), 0 1px 3px rgba(0, 0, 0, 0.65)',
        secondaryShadow: '0 2px 12px rgba(2, 8, 28, 0.78), 0 1px 3px rgba(0, 0, 0, 0.60)',
      };
  }
}

/**
 * Resolves harmonious, high-visibility countdown label colors matched to each
 * Theme-5 (Dynamic Ambient Glass) time-of-day phase.
 */
export function resolveTheme5CountdownLabelPalette(
  phase: Theme5DayPhase
): CountdownLabelPalette {
  switch (phase) {
    case 'fajr':
      return {
        prayerNameColor: '#F8FAFC',
        prayerKindColor: '#FCD34D',
        leadInColor: '#FDBA74',
        dotColor: '#F59E0B',
        dotGlow: 'rgba(245, 158, 11, 0.72)',
        ruleGradient: 'linear-gradient(90deg, #FCD34D 0%, #FDBA74 58%, transparent 100%)',
        primaryShadow: '0 3px 16px rgba(3, 6, 18, 0.84), 0 1px 3px rgba(0, 0, 0, 0.65)',
        secondaryShadow: '0 2px 12px rgba(3, 6, 18, 0.80), 0 1px 3px rgba(0, 0, 0, 0.60)',
      };
    case 'morning':
      return {
        prayerNameColor: '#FFFFFF',
        prayerKindColor: '#FEF08A',
        leadInColor: '#D1FAE5',
        dotColor: '#FDE047',
        dotGlow: 'rgba(253, 224, 71, 0.75)',
        ruleGradient: 'linear-gradient(90deg, #FEF08A 0%, #A7F3D0 58%, transparent 100%)',
        primaryShadow: '0 3px 16px rgba(2, 34, 24, 0.78), 0 1px 4px rgba(2, 24, 18, 0.72)',
        secondaryShadow: '0 2px 12px rgba(2, 34, 24, 0.76), 0 1px 3px rgba(2, 24, 18, 0.68)',
      };
    case 'afternoon':
      return {
        prayerNameColor: '#FFFFFF',
        prayerKindColor: '#FDE68A',
        leadInColor: '#E0F2FE',
        dotColor: '#FCD34D',
        dotGlow: 'rgba(252, 211, 77, 0.78)',
        ruleGradient: 'linear-gradient(90deg, #FDE68A 0%, #BAE6FD 58%, transparent 100%)',
        primaryShadow: '0 3px 16px rgba(5, 28, 62, 0.80), 0 1px 4px rgba(4, 20, 48, 0.72)',
        secondaryShadow: '0 2px 12px rgba(5, 28, 62, 0.78), 0 1px 3px rgba(4, 20, 48, 0.68)',
      };
    case 'asr':
      return {
        prayerNameColor: '#FFFDF7',
        prayerKindColor: '#FCD34D',
        leadInColor: '#FDBA74',
        dotColor: '#F59E0B',
        dotGlow: 'rgba(245, 158, 11, 0.78)',
        ruleGradient: 'linear-gradient(90deg, #FCD34D 0%, #FDBA74 58%, transparent 100%)',
        primaryShadow: '0 3px 16px rgba(24, 16, 8, 0.82), 0 1px 4px rgba(18, 12, 6, 0.74)',
        secondaryShadow: '0 2px 12px rgba(24, 16, 8, 0.78), 0 1px 3px rgba(18, 12, 6, 0.70)',
      };
    case 'evening':
      return {
        prayerNameColor: '#FFF7ED',
        prayerKindColor: '#FDBA74',
        leadInColor: '#FDA4AF',
        dotColor: '#FB7185',
        dotGlow: 'rgba(251, 113, 133, 0.75)',
        ruleGradient: 'linear-gradient(90deg, #FDBA74 0%, #FB7185 58%, transparent 100%)',
        primaryShadow: '0 3px 16px rgba(26, 8, 22, 0.82), 0 1px 3px rgba(0, 0, 0, 0.64)',
        secondaryShadow: '0 2px 12px rgba(26, 8, 22, 0.78), 0 1px 3px rgba(0, 0, 0, 0.60)',
      };
    case 'night':
    default:
      return {
        prayerNameColor: '#F8FAFC',
        prayerKindColor: '#FCD34D',
        leadInColor: '#6EE7B7',
        dotColor: '#34D399',
        dotGlow: 'rgba(52, 211, 153, 0.75)',
        ruleGradient: 'linear-gradient(90deg, #FCD34D 0%, #34D399 58%, transparent 100%)',
        primaryShadow: '0 3px 16px rgba(2, 10, 22, 0.82), 0 1px 3px rgba(0, 0, 0, 0.64)',
        secondaryShadow: '0 2px 12px rgba(2, 10, 22, 0.78), 0 1px 3px rgba(0, 0, 0, 0.60)',
      };
  }
}

/**
 * Resolves countdown label colors for Theme-2, Theme-3 (Apple / Liquid Glass),
 * and Theme-5 when rendered through AppleLiquidCountdownTakeover.
 */
export function resolveLiquidCountdownLabelPalette(
  theme: {
    isLight?: boolean;
    textMain: string;
    accentGold: string;
    accentEmerald: string;
  },
  theme5Phase?: Theme5DayPhase | null
): CountdownLabelPalette {
  if (theme5Phase) {
    return resolveTheme5CountdownLabelPalette(theme5Phase);
  }
  const isLight = Boolean(theme.isLight);
  const prayerNameColor = isLight ? theme.textMain : '#FFFDF7';
  const prayerKindColor = theme.accentGold;
  const leadInColor = theme.accentEmerald;
  return {
    prayerNameColor,
    prayerKindColor,
    leadInColor,
    dotColor: leadInColor,
    dotGlow: leadInColor,
    ruleGradient: `linear-gradient(90deg, ${prayerKindColor} 0%, ${leadInColor} 58%, transparent 100%)`,
    primaryShadow: isLight ? LIGHT_PRIMARY_SHADOW : DARK_PRIMARY_SHADOW,
    secondaryShadow: isLight ? LIGHT_SECONDARY_SHADOW : DARK_SECONDARY_SHADOW,
  };
}

/**
 * Resolves countdown label colors for Theme-1 Classic & Pack Countdown screens.
 */
export function resolveClassicCountdownLabelPalette(opts?: {
  accentColor?: string | null;
  emeraldColor?: string | null;
  textMain?: string | null;
  isLight?: boolean;
}): CountdownLabelPalette {
  const isLight = Boolean(opts?.isLight);
  const prayerNameColor = isLight ? opts?.textMain || '#0F172A' : opts?.textMain || '#FFFDF5';
  const prayerKindColor = opts?.accentColor || '#FACC15';
  const leadInColor = opts?.emeraldColor || (isLight ? '#047857' : '#5EEAD4');
  return {
    prayerNameColor,
    prayerKindColor,
    leadInColor,
    dotColor: leadInColor,
    dotGlow: leadInColor,
    ruleGradient: `linear-gradient(90deg, ${prayerKindColor} 0%, ${leadInColor} 58%, transparent 100%)`,
    primaryShadow: isLight ? LIGHT_PRIMARY_SHADOW : DARK_PRIMARY_SHADOW,
    secondaryShadow: isLight ? LIGHT_SECONDARY_SHADOW : DARK_SECONDARY_SHADOW,
  };
}
