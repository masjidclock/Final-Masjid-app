import type { AppleTvTheme } from '../components/MasjidThemePack';
import type { AppleLiquidGlassTheme } from '../themes/appleThemes';

/**
 * Theme-5 Dynamic Ambient Glass — Prayer-Schedule Time-of-Day Engine
 *
 * Built strictly upon Theme-2's Apple TV frosted-glass design concept, layout,
 * and visual aesthetics without modifying or overwriting any existing Theme-2 theme.
 * Automatically adapts across six distinct prayer-timing phases with zero gaps/overlaps:
 *   1. Fajr      (Isha End / Fajr Start → Fajr End / Sunrise): Deep Pre-Dawn Darkness & First Horizon Light
 *   2. Morning   (Fajr End / Sunrise → Dhuhr Start): Vibrant Sunlit Emerald-Jade & Golden Sunrise
 *   3. Afternoon (Dhuhr Start → Dhuhr End / Asr Start): Sunlit Azure & Clear Frost
 *   4. Asr       (Dhuhr End / Asr Start → Asr End / Maghrib Start): Warm Honey-Amber Late Afternoon Bridging Daylight & Dusk
 *   5. Evening   (Maghrib Start → Maghrib End / Isha Start): Golden Hour Amber & Twilight Violet
 *   6. Night     (Isha Start → Isha End / Fajr Start across midnight): Deep Teal-Indigo Starlight Glass
 */

export type Theme5DayPhase = 'fajr' | 'morning' | 'afternoon' | 'asr' | 'evening' | 'night';
export type Theme5DayPhaseOverride = 'auto' | Theme5DayPhase;

export const THEME5_DAY_PHASE_ORDER: readonly Theme5DayPhase[] = [
  'fajr',
  'morning',
  'afternoon',
  'asr',
  'evening',
  'night',
] as const;

export const THEME5_DEMO_INTERVAL_MS = 3500;

export interface Theme5PhaseLightingSpec {
  /** Primary ambient aura orb position & sizing (% of 960x540 stage) */
  orb1Top: string;
  orb1Left: string;
  orb1Opacity: number;
  /** Secondary ambient aura orb position & sizing */
  orb2Bottom: string;
  orb2Right: string;
  orb2Opacity: number;
  /** Soft directional atmospheric light wash (e.g. dawn rise, zenith sun, sunset rim, moonlight mist) */
  ambientWash: string;
  /** Subtle horizon glow behind the architectural mosque watermark */
  horizonMist: string;
  /** Subtle celestial accent kind */
  celestialKind: 'fajr-horizon' | 'dawn-rise' | 'midday-sun' | 'asr-sun' | 'sunset-glow' | 'night-crescent';
  /** Celestial accent color */
  celestialColor: string;
  /** Mosque silhouette gradient stops (top -> bottom) */
  mosqueTopColor: string;
  mosqueTopOpacity: number;
  mosqueBottomColor: string;
  mosqueBottomOpacity: number;
  /** Whether sparse starlight dots are visible in this phase */
  showStars: boolean;
  starsOpacity: number;
}

export interface Theme5DustPalette {
  bokehCoreRgb: string;
  bokehMidRgb: string;
  bokehOuterRgb: string;
  accentBokehCoreRgb: string;
  accentBokehMidRgb: string;
  accentBokehOuterRgb: string;
  moteCoreRgb: string;
  moteMidRgb: string;
  moteOuterRgb: string;
  alphaMultiplier: number;
}

export interface Theme5PhaseSpec {
  phase: Theme5DayPhase;
  label: string;
  labelHi: string;
  shortLabel: string;
  icon: string;
  timeWindowLabel: string;
  subtitle: string;
  subtitleHi: string;
  canvasBg: string;
  cardRgb: string;
  nextCardRgb: string;
  nextRingColor: string;
  swatches: readonly [string, string, string];
  /** Full Theme-2 AppleTvTheme token set for seamless Theme-2 glass rendering */
  appleTheme: AppleTvTheme;
  /** GPU-composited atmospheric lighting & ambient effects for Theme5DynamicBackground */
  lighting: Theme5PhaseLightingSpec;
  /** Ambient dust/bokeh tint matched to the time-of-day atmosphere */
  dust: Theme5DustPalette;
}

export const THEME5_PHASE_SPECS: Record<Theme5DayPhase, Theme5PhaseSpec> = {
  fajr: {
    phase: 'fajr',
    label: 'Fajr Pre-Dawn',
    labelHi: 'फ़ज्र • सुब्ह-ए-सादिक़ (सवेरे से पहले)',
    shortLabel: 'Fajr',
    icon: '🌄',
    timeWindowLabel: 'Isha End – Fajr End',
    subtitle: 'Still dark pre-dawn sky with lingering stars and the first warm glow breaking low on the horizon before sunrise',
    subtitleHi: 'ऊपर गहरा रात का अंधेरा और सितारे, नीचे उफ़ुक़ पर सूरज निकलने से पहले की पहली हल्की रोशनी',
    canvasBg: '#050816',
    cardRgb: '11, 20, 44',
    nextCardRgb: '24, 34, 68',
    nextRingColor: 'rgba(252, 211, 77, 0.40)',
    swatches: ['#09122B', '#6A4452', '#FCD34D'],
    appleTheme: {
      id: 500,
      name: 'Dynamic Ambient Glass — Fajr',
      bg: 'linear-gradient(180deg, #030612 0%, #081026 30%, #111D42 54%, #252B59 73%, #523C59 87%, #8B5652 96%, #B47558 100%)',
      glow1: '#3B5BDB',
      glow2: '#F59E0B',
      cardBg: 'rgba(11, 20, 44, 0.58)',
      cardBorder: 'rgba(191, 209, 255, 0.22)',
      nextBg: 'rgba(26, 36, 72, 0.76)',
      nextBorder: '#FCD34D',
      activeBg: 'rgba(14, 46, 62, 0.76)',
      activeBorder: '#38BDF8',
      centerBg: 'rgba(14, 24, 52, 0.70)',
      centerBorder: 'rgba(252, 211, 77, 0.52)',
      textMain: '#F8FAFC',
      accentGold: '#FCD34D',
      accentEmerald: '#38BDF8',
      badgeTextDark: '#081024',
      tickerBg: 'rgba(6, 11, 26, 0.90)',
      isLight: false,
    },
    lighting: {
      orb1Top: '-145px',
      orb1Left: '10%',
      orb1Opacity: 0.24,
      orb2Bottom: '-115px',
      orb2Right: '18%',
      orb2Opacity: 0.42,
      ambientWash:
        'radial-gradient(ellipse 92% 48% at 50% 100%, rgba(251, 182, 102, 0.36) 0%, rgba(224, 126, 146, 0.20) 44%, rgba(56, 74, 138, 0.12) 72%, transparent 88%)',
      horizonMist:
        'linear-gradient(180deg, transparent 0%, rgba(236, 148, 114, 0.18) 54%, rgba(253, 212, 134, 0.30) 100%)',
      celestialKind: 'fajr-horizon',
      celestialColor: '#FDE68A',
      mosqueTopColor: '#FDE8D0',
      mosqueTopOpacity: 0.24,
      mosqueBottomColor: '#040714',
      mosqueBottomOpacity: 0.78,
      showStars: true,
      starsOpacity: 0.48,
    },
    dust: {
      bokehCoreRgb: '254, 243, 199',
      bokehMidRgb: '251, 191, 36',
      bokehOuterRgb: '217, 119, 6',
      accentBokehCoreRgb: '199, 210, 254',
      accentBokehMidRgb: '129, 140, 248',
      accentBokehOuterRgb: '67, 56, 202',
      moteCoreRgb: '241, 245, 249',
      moteMidRgb: '191, 219, 254',
      moteOuterRgb: '253, 186, 116',
      alphaMultiplier: 0.76,
    },
  },

  morning: {
    phase: 'morning',
    label: 'Morning Golden Sunrise',
    labelHi: 'सुबह • सुनहरा सवेरा फ़्रॉस्ट',
    shortLabel: 'Morning',
    icon: '🌅',
    timeWindowLabel: 'Fajr End – Dhuhr Start',
    subtitle: 'Vibrant sunlit emerald-jade morning sky warmed by radiant golden sunrise light',
    subtitleHi: 'सुबह का ताज़ा चमकीला एमेरल्ड आसमान और सुनहरी सूरज की रोशनी',
    canvasBg: '#063834',
    cardRgb: '8, 56, 52',
    nextCardRgb: '14, 78, 66',
    nextRingColor: 'rgba(253, 224, 71, 0.44)',
    swatches: ['#0E7C6B', '#FDE047', '#5EEAD4'],
    appleTheme: {
      id: 501,
      name: 'Dynamic Ambient Glass — Morning',
      bg: 'linear-gradient(148deg, #063834 0%, #0D6B5E 44%, #14967E 80%, #094D46 100%)',
      glow1: '#FDE047',
      glow2: '#34D399',
      cardBg: 'rgba(7, 52, 48, 0.50)',
      cardBorder: 'rgba(167, 243, 208, 0.30)',
      nextBg: 'rgba(16, 76, 62, 0.72)',
      nextBorder: '#FDE047',
      activeBg: 'rgba(10, 74, 72, 0.74)',
      activeBorder: '#67E8F9',
      centerBg: 'rgba(9, 62, 56, 0.66)',
      centerBorder: 'rgba(253, 224, 71, 0.62)',
      textMain: '#FFFFFF',
      accentGold: '#FDE047',
      accentEmerald: '#67E8F9',
      badgeTextDark: '#042622',
      tickerBg: 'rgba(5, 36, 33, 0.86)',
      isLight: false,
    },
    lighting: {
      orb1Top: '-125px',
      orb1Left: '6%',
      orb1Opacity: 0.56,
      orb2Bottom: '-65px',
      orb2Right: '10%',
      orb2Opacity: 0.44,
      ambientWash:
        'radial-gradient(ellipse 72% 54% at 16% 12%, rgba(254, 240, 138, 0.34) 0%, rgba(251, 191, 36, 0.16) 44%, transparent 78%)',
      horizonMist:
        'linear-gradient(180deg, transparent 0%, rgba(253, 224, 71, 0.22) 60%, rgba(52, 211, 153, 0.16) 100%)',
      celestialKind: 'dawn-rise',
      celestialColor: '#FEF08A',
      mosqueTopColor: '#FEF9C3',
      mosqueTopOpacity: 0.32,
      mosqueBottomColor: '#042622',
      mosqueBottomOpacity: 0.56,
      showStars: false,
      starsOpacity: 0,
    },
    dust: {
      bokehCoreRgb: '254, 249, 195',
      bokehMidRgb: '253, 224, 71',
      bokehOuterRgb: '250, 204, 21',
      accentBokehCoreRgb: '167, 243, 208',
      accentBokehMidRgb: '52, 211, 153',
      accentBokehOuterRgb: '16, 185, 129',
      moteCoreRgb: '255, 255, 245',
      moteMidRgb: '254, 240, 138',
      moteOuterRgb: '103, 232, 249',
      alphaMultiplier: 0.9,
    },
  },

  afternoon: {
    phase: 'afternoon',
    label: 'Afternoon Azure Frost',
    labelHi: 'दोपहर • अज़्यूर फ़्रॉस्ट',
    shortLabel: 'Afternoon',
    icon: '☀️',
    timeWindowLabel: 'Dhuhr Start – Dhuhr End',
    subtitle: 'Sunlit cerulean spatial frost with crisp daylight brilliance and radiant gold accents',
    subtitleHi: 'उजला नीला दिन का आसमान, साफ़ फ़्रॉस्ट ग्लास और सुनहरा नूर',
    canvasBg: '#09233D',
    cardRgb: '14, 48, 78',
    nextCardRgb: '20, 66, 104',
    nextRingColor: 'rgba(253, 224, 71, 0.38)',
    swatches: ['#10456E', '#FDE047', '#34D399'],
    appleTheme: {
      id: 502,
      name: 'Dynamic Ambient Glass — Afternoon',
      bg: 'linear-gradient(148deg, #09233D 0%, #10456E 46%, #176690 80%, #071D34 100%)',
      glow1: '#38BDF8',
      glow2: '#FDE047',
      cardBg: 'rgba(14, 48, 78, 0.54)',
      cardBorder: 'rgba(186, 230, 253, 0.28)',
      nextBg: 'rgba(20, 68, 106, 0.74)',
      nextBorder: '#FDE047',
      activeBg: 'rgba(12, 68, 74, 0.74)',
      activeBorder: '#34D399',
      centerBg: 'rgba(16, 56, 92, 0.68)',
      centerBorder: 'rgba(253, 224, 71, 0.56)',
      textMain: '#F8FCFF',
      accentGold: '#FDE047',
      accentEmerald: '#34D399',
      badgeTextDark: '#061B2E',
      tickerBg: 'rgba(7, 28, 48, 0.86)',
      isLight: false,
    },
    lighting: {
      orb1Top: '-165px',
      orb1Left: '32%',
      orb1Opacity: 0.48,
      orb2Bottom: '-70px',
      orb2Right: '12%',
      orb2Opacity: 0.32,
      ambientWash:
        'radial-gradient(ellipse 74% 52% at 54% 6%, rgba(254, 249, 195, 0.22) 0%, rgba(56, 189, 248, 0.16) 46%, transparent 78%)',
      horizonMist:
        'linear-gradient(180deg, transparent 0%, rgba(125, 211, 252, 0.18) 65%, rgba(52, 211, 153, 0.10) 100%)',
      celestialKind: 'midday-sun',
      celestialColor: '#FEF9C3',
      mosqueTopColor: '#E0F2FE',
      mosqueTopOpacity: 0.28,
      mosqueBottomColor: '#051629',
      mosqueBottomOpacity: 0.58,
      showStars: false,
      starsOpacity: 0,
    },
    dust: {
      bokehCoreRgb: '240, 249, 255',
      bokehMidRgb: '125, 211, 252',
      bokehOuterRgb: '56, 189, 248',
      accentBokehCoreRgb: '254, 249, 195',
      accentBokehMidRgb: '253, 224, 71',
      accentBokehOuterRgb: '250, 204, 21',
      moteCoreRgb: '248, 252, 255',
      moteMidRgb: '186, 230, 253',
      moteOuterRgb: '56, 189, 248',
      alphaMultiplier: 0.85,
    },
  },

  asr: {
    phase: 'asr',
    label: 'Asr Golden Afternoon',
    labelHi: 'अस्र • सुनहरी दोपहर और अंबर',
    shortLabel: 'Asr',
    icon: '🌤️',
    timeWindowLabel: 'Dhuhr End – Asr End',
    subtitle: 'Warm honey-amber late afternoon sunlight bridging crisp azure daylight and twilight dusk',
    subtitleHi: 'दोपहर की नीली धूप और शाम के शफ़क़ के बीच की सुनहरी अंबर रोशनी',
    canvasBg: '#132842',
    cardRgb: '28, 34, 52',
    nextCardRgb: '66, 44, 24',
    nextRingColor: 'rgba(252, 211, 77, 0.42)',
    swatches: ['#1F4063', '#D97706', '#FDE047'],
    appleTheme: {
      id: 505,
      name: 'Dynamic Ambient Glass — Asr',
      bg: 'linear-gradient(150deg, #132842 0%, #24476B 34%, #615049 68%, #8F5E38 88%, #281B25 100%)',
      glow1: '#F59E0B',
      glow2: '#60A5FA',
      cardBg: 'rgba(28, 34, 52, 0.56)',
      cardBorder: 'rgba(253, 224, 172, 0.28)',
      nextBg: 'rgba(68, 44, 22, 0.76)',
      nextBorder: '#FCD34D',
      activeBg: 'rgba(18, 56, 66, 0.74)',
      activeBorder: '#5EEAD4',
      centerBg: 'rgba(34, 38, 56, 0.70)',
      centerBorder: 'rgba(252, 211, 77, 0.58)',
      textMain: '#FFFDF7',
      accentGold: '#FCD34D',
      accentEmerald: '#5EEAD4',
      badgeTextDark: '#1C140A',
      tickerBg: 'rgba(18, 22, 34, 0.88)',
      isLight: false,
    },
    lighting: {
      orb1Top: '-135px',
      orb1Left: '46%',
      orb1Opacity: 0.46,
      orb2Bottom: '-55px',
      orb2Right: '10%',
      orb2Opacity: 0.42,
      ambientWash:
        'radial-gradient(ellipse 74% 52% at 72% 24%, rgba(251, 191, 36, 0.28) 0%, rgba(245, 158, 11, 0.16) 46%, transparent 78%)',
      horizonMist:
        'linear-gradient(180deg, transparent 0%, rgba(251, 191, 36, 0.22) 60%, rgba(217, 119, 6, 0.16) 100%)',
      celestialKind: 'asr-sun',
      celestialColor: '#FDE68A',
      mosqueTopColor: '#FEF3C7',
      mosqueTopOpacity: 0.30,
      mosqueBottomColor: '#1A121A',
      mosqueBottomOpacity: 0.64,
      showStars: false,
      starsOpacity: 0,
    },
    dust: {
      bokehCoreRgb: '254, 243, 199',
      bokehMidRgb: '251, 191, 36',
      bokehOuterRgb: '217, 119, 6',
      accentBokehCoreRgb: '191, 219, 254',
      accentBokehMidRgb: '96, 165, 250',
      accentBokehOuterRgb: '37, 99, 235',
      moteCoreRgb: '255, 251, 235',
      moteMidRgb: '253, 224, 138',
      moteOuterRgb: '245, 158, 11',
      alphaMultiplier: 0.88,
    },
  },

  evening: {
    phase: 'evening',
    label: 'Evening Sunset Dusk',
    labelHi: 'शाम • सुनहरी शाम और शफ़क़',
    shortLabel: 'Evening',
    icon: '🌇',
    timeWindowLabel: 'Maghrib Start – Maghrib End',
    subtitle: 'Golden hour amber and twilight violet glass illuminated by warm dusk light',
    subtitleHi: 'ग़ुरूब-ए-आफ़ताब की सुनहरी और बैंगनी रोशनी वाला एम्बिएंट ग्लास',
    canvasBg: '#190F29',
    cardRgb: '48, 25, 48',
    nextCardRgb: '76, 39, 44',
    nextRingColor: 'rgba(251, 191, 36, 0.40)',
    swatches: ['#5D273A', '#FBBF24', '#38BDF8'],
    appleTheme: {
      id: 503,
      name: 'Dynamic Ambient Glass — Evening',
      bg: 'linear-gradient(152deg, #190F29 0%, #3A1D3E 42%, #6B2E36 78%, #22121D 100%)',
      glow1: '#C084FC',
      glow2: '#FB923C',
      cardBg: 'rgba(48, 25, 48, 0.58)',
      cardBorder: 'rgba(253, 214, 176, 0.25)',
      nextBg: 'rgba(78, 40, 46, 0.76)',
      nextBorder: '#FBBF24',
      activeBg: 'rgba(26, 52, 70, 0.74)',
      activeBorder: '#38BDF8',
      centerBg: 'rgba(58, 30, 52, 0.72)',
      centerBorder: 'rgba(251, 191, 36, 0.56)',
      textMain: '#FFF9F2',
      accentGold: '#FBBF24',
      accentEmerald: '#38BDF8',
      badgeTextDark: '#1C0E22',
      tickerBg: 'rgba(24, 13, 30, 0.90)',
      isLight: false,
    },
    lighting: {
      orb1Top: '-145px',
      orb1Left: '16%',
      orb1Opacity: 0.42,
      orb2Bottom: '-45px',
      orb2Right: '14%',
      orb2Opacity: 0.48,
      ambientWash:
        'radial-gradient(ellipse 72% 48% at 78% 72%, rgba(251, 146, 60, 0.28) 0%, rgba(244, 114, 182, 0.14) 48%, transparent 78%)',
      horizonMist:
        'linear-gradient(180deg, transparent 0%, rgba(251, 146, 60, 0.22) 60%, rgba(245, 158, 11, 0.16) 100%)',
      celestialKind: 'sunset-glow',
      celestialColor: '#FDBA74',
      mosqueTopColor: '#FFEDD5',
      mosqueTopOpacity: 0.28,
      mosqueBottomColor: '#160918',
      mosqueBottomOpacity: 0.68,
      showStars: true,
      starsOpacity: 0.35,
    },
    dust: {
      bokehCoreRgb: '254, 215, 170',
      bokehMidRgb: '251, 146, 60',
      bokehOuterRgb: '234, 88, 12',
      accentBokehCoreRgb: '233, 213, 255',
      accentBokehMidRgb: '192, 132, 252',
      accentBokehOuterRgb: '147, 51, 234',
      moteCoreRgb: '255, 247, 237',
      moteMidRgb: '253, 186, 116',
      moteOuterRgb: '251, 146, 60',
      alphaMultiplier: 0.9,
    },
  },

  night: {
    phase: 'night',
    label: 'Night Starlight Glass',
    labelHi: 'रात • स्टारलाइट डार्क ग्लास',
    shortLabel: 'Night',
    icon: '🌙',
    timeWindowLabel: 'Isha Start – Isha End',
    subtitle: 'Tranquil deep teal-indigo night glass with emerald moonlight glow and quiet starlight',
    subtitleHi: 'सुकून भरी रात का गहरा टील-इंडिगो ग्लास, चाँदनी और सितारों की चमक',
    canvasBg: '#040914',
    cardRgb: '14, 28, 44',
    nextCardRgb: '22, 42, 62',
    nextRingColor: 'rgba(251, 191, 36, 0.38)',
    swatches: ['#0B2236', '#FBBF24', '#34D399'],
    appleTheme: {
      id: 504,
      name: 'Dynamic Ambient Glass — Night',
      bg: 'linear-gradient(148deg, #040914 0%, #091B2C 48%, #0F213B 82%, #030710 100%)',
      glow1: '#10B981',
      glow2: '#6366F1',
      cardBg: 'rgba(14, 28, 44, 0.60)',
      cardBorder: 'rgba(199, 224, 255, 0.20)',
      nextBg: 'rgba(24, 44, 64, 0.76)',
      nextBorder: '#FBBF24',
      activeBg: 'rgba(14, 48, 48, 0.76)',
      activeBorder: '#34D399',
      centerBg: 'rgba(16, 34, 52, 0.72)',
      centerBorder: 'rgba(251, 191, 36, 0.54)',
      textMain: '#F8FAFC',
      accentGold: '#FBBF24',
      accentEmerald: '#34D399',
      badgeTextDark: '#050C16',
      tickerBg: 'rgba(6, 14, 24, 0.90)',
      isLight: false,
    },
    lighting: {
      orb1Top: '-155px',
      orb1Left: '14%',
      orb1Opacity: 0.40,
      orb2Bottom: '-60px',
      orb2Right: '10%',
      orb2Opacity: 0.36,
      ambientWash:
        'radial-gradient(ellipse 62% 44% at 84% 14%, rgba(165, 180, 252, 0.16) 0%, rgba(16, 185, 129, 0.10) 48%, transparent 76%)',
      horizonMist:
        'linear-gradient(180deg, transparent 0%, rgba(16, 185, 129, 0.12) 66%, rgba(99, 102, 241, 0.10) 100%)',
      celestialKind: 'night-crescent',
      celestialColor: '#FEF3C7',
      mosqueTopColor: '#E2E8F0',
      mosqueTopOpacity: 0.22,
      mosqueBottomColor: '#02060D',
      mosqueBottomOpacity: 0.70,
      showStars: true,
      starsOpacity: 0.85,
    },
    dust: {
      bokehCoreRgb: '167, 243, 208',
      bokehMidRgb: '52, 211, 153',
      bokehOuterRgb: '16, 185, 129',
      accentBokehCoreRgb: '254, 240, 138',
      accentBokehMidRgb: '251, 191, 36',
      accentBokehOuterRgb: '245, 158, 11',
      moteCoreRgb: '248, 250, 252',
      moteMidRgb: '186, 230, 253',
      moteOuterRgb: '99, 102, 241',
      alphaMultiplier: 0.86,
    },
  },
};

export function isValidTheme5DayPhase(value: unknown): value is Theme5DayPhase {
  return (
    typeof value === 'string' &&
    (value === 'fajr' ||
      value === 'morning' ||
      value === 'afternoon' ||
      value === 'asr' ||
      value === 'evening' ||
      value === 'night')
  );
}

export interface Theme5PrayerScheduleInput {
  Fajr?: string;
  Sunrise?: string;
  Dhuhr?: string;
  Asr?: string;
  Sunset?: string;
  Maghrib?: string;
  Isha?: string;
}

export interface Theme5PrayerWindows {
  fajrStartMin: number;
  fajrEndMin: number;
  dhuhrStartMin: number;
  asrStartMin: number;
  asrEndMin: number;
  maghribStartMin: number;
  ishaStartMin: number;
}

const DEFAULT_THEME5_FALLBACK_TIMINGS: Required<Theme5PrayerScheduleInput> = {
  Fajr: '04:26',
  Sunrise: '05:48',
  Dhuhr: '11:37',
  Asr: '15:47',
  Sunset: '17:29',
  Maghrib: '17:31',
  Isha: '18:41',
};

/** Parse HH:mm or 'HH:mm (IST)' into minutes from midnight [0, 1439]. */
export function parseTheme5HHMMToMin(val: string | undefined, fallbackMin: number): number {
  if (typeof val === 'string') {
    const match = val.match(/(\d{1,2})\s*:\s*(\d{2})/);
    if (match) {
      const h = parseInt(match[1], 10);
      const m = parseInt(match[2], 10);
      if (Number.isFinite(h) && Number.isFinite(m)) {
        return (((h * 60 + m) % 1440) + 1440) % 1440;
      }
    }
  }
  return ((Math.floor(fallbackMin) % 1440) + 1440) % 1440;
}

/**
 * Computes monotonic, gap-free, overlap-free daily transition boundaries (in minutes from midnight)
 * directly from the daily prayer schedule (`Fajr`, `Sunrise`, `Dhuhr`, `Asr`, `Sunset`, `Maghrib`, `Isha`).
 */
export function resolveTheme5PrayerWindows(params?: {
  prayerTimings?: Theme5PrayerScheduleInput | null;
  rawSunrise?: string;
  rawSunset?: string;
  sunriseMin?: number;
}): Theme5PrayerWindows {
  const t = params?.prayerTimings || {};

  const defFajr = parseTheme5HHMMToMin(DEFAULT_THEME5_FALLBACK_TIMINGS.Fajr, 266);
  const defSunrise = parseTheme5HHMMToMin(DEFAULT_THEME5_FALLBACK_TIMINGS.Sunrise, 348);
  const defDhuhr = parseTheme5HHMMToMin(DEFAULT_THEME5_FALLBACK_TIMINGS.Dhuhr, 697);
  const defAsr = parseTheme5HHMMToMin(DEFAULT_THEME5_FALLBACK_TIMINGS.Asr, 947);
  const defSunset = parseTheme5HHMMToMin(DEFAULT_THEME5_FALLBACK_TIMINGS.Sunset, 1049);
  const defMaghrib = parseTheme5HHMMToMin(DEFAULT_THEME5_FALLBACK_TIMINGS.Maghrib, 1051);
  const defIsha = parseTheme5HHMMToMin(DEFAULT_THEME5_FALLBACK_TIMINGS.Isha, 1121);

  const rawFajr = parseTheme5HHMMToMin(t.Fajr, defFajr);
  const explicitSunriseMin =
    typeof params?.sunriseMin === 'number' &&
    Number.isFinite(params.sunriseMin) &&
    params.sunriseMin >= 0 &&
    params.sunriseMin < 1440
      ? Math.floor(params.sunriseMin)
      : undefined;
  const rawSunriseMin = t.Sunrise
    ? parseTheme5HHMMToMin(t.Sunrise, defSunrise)
    : explicitSunriseMin !== undefined
    ? explicitSunriseMin
    : parseTheme5HHMMToMin(params?.rawSunrise, defSunrise);
  const rawDhuhr = parseTheme5HHMMToMin(t.Dhuhr, defDhuhr);
  const rawAsr = parseTheme5HHMMToMin(t.Asr, defAsr);
  const rawSunsetMin = parseTheme5HHMMToMin(t.Sunset || params?.rawSunset || t.Maghrib, defSunset);
  const rawMaghrib = parseTheme5HHMMToMin(t.Maghrib || t.Sunset || params?.rawSunset, defMaghrib);
  const rawIsha = parseTheme5HHMMToMin(t.Isha, defIsha);

  // Enforce strict monotonic ordering across [0, 1439] so there are never gaps or overlaps
  const fajrStartMin = Math.max(0, Math.min(1434, rawFajr));
  const fajrEndMin = Math.max(fajrStartMin, Math.min(1435, rawSunriseMin));
  const dhuhrStartMin = Math.max(fajrEndMin, Math.min(1436, rawDhuhr));
  const asrStartMin = Math.max(dhuhrStartMin, Math.min(1437, rawAsr));
  const maghribStartMin = Math.max(asrStartMin, Math.min(1438, rawMaghrib));
  const asrEndMin = Math.max(asrStartMin, Math.min(maghribStartMin, rawSunsetMin));
  const ishaStartMin = Math.max(maghribStartMin, Math.min(1439, rawIsha));

  return {
    fajrStartMin,
    fajrEndMin,
    dhuhrStartMin,
    asrStartMin,
    asrEndMin,
    maghribStartMin,
    ishaStartMin,
  };
}

/**
 * Pure prayer-timing-driven Theme-5 resolver (zero fixed clock rules, zero gaps, zero overlaps):
 *   1. Fajr      : [fajrStartMin .. fajrEndMin)       — Immediately after Isha ends until Fajr ends
 *   2. Morning   : [fajrEndMin .. dhuhrStartMin)     — As soon as Fajr ends until Dhuhr starts
 *   3. Afternoon : [dhuhrStartMin .. asrStartMin)    — As soon as Dhuhr starts until Dhuhr ends
 *   4. Asr       : [asrStartMin .. maghribStartMin)  — Immediately after Dhuhr ends until Asr ends / Maghrib starts
 *   5. Evening   : [maghribStartMin .. ishaStartMin) — As soon as Maghrib starts until Maghrib ends
 *   6. Night     : [ishaStartMin .. fajrStartMin)    — As soon as Isha starts until Isha ends (wraps midnight)
 * Manual phase overrides take precedence when valid and not 'auto'.
 */
export function resolveTheme5DayPhase(params: {
  nowMin?: number;
  hour?: number;
  minute?: number;
  prayerTimings?: Theme5PrayerScheduleInput | null;
  rawSunrise?: string;
  rawSunset?: string;
  sunriseMin?: number;
  override?: Theme5DayPhaseOverride | null;
}): Theme5DayPhase {
  if (params.override && params.override !== 'auto' && isValidTheme5DayPhase(params.override)) {
    return params.override;
  }

  let m: number;
  if (typeof params.nowMin === 'number' && Number.isFinite(params.nowMin)) {
    m = ((params.nowMin % 1440) + 1440) % 1440;
  } else {
    const h = ((Math.floor(Number.isFinite(params.hour) ? (params.hour as number) : 0) % 24) + 24) % 24;
    const min =
      typeof params.minute === 'number' && Number.isFinite(params.minute)
        ? Math.max(0, Math.min(59, Math.floor(params.minute)))
        : 0;
    m = h * 60 + min;
  }

  const w = resolveTheme5PrayerWindows({
    prayerTimings: params.prayerTimings,
    rawSunrise: params.rawSunrise,
    rawSunset: params.rawSunset,
    sunriseMin: params.sunriseMin,
  });

  if (m >= w.ishaStartMin || m < w.fajrStartMin) return 'night';
  if (m < w.fajrEndMin) return 'fajr';
  if (m < w.dhuhrStartMin) return 'morning';
  if (m < w.asrStartMin) return 'afternoon';
  if (m < w.maghribStartMin) return 'asr';
  return 'evening';
}

export function getTheme5PhaseSpec(phase: Theme5DayPhase): Theme5PhaseSpec {
  return THEME5_PHASE_SPECS[phase] ?? THEME5_PHASE_SPECS.night;
}

export function getNextTheme5DemoPhase(
  current: Theme5DayPhaseOverride | null | undefined
): Theme5DayPhase {
  if (!current || current === 'auto' || !isValidTheme5DayPhase(current)) {
    return THEME5_DAY_PHASE_ORDER[0];
  }
  const idx = THEME5_DAY_PHASE_ORDER.indexOf(current);
  return THEME5_DAY_PHASE_ORDER[(idx + 1) % THEME5_DAY_PHASE_ORDER.length];
}

/**
 * Maps any Theme-5 phase spec cleanly into an AppleLiquidGlassTheme token object
 * so Theme-2's Liquid Glass Countdown Takeover & Sanctuary Active Namaz screens
 * stay 100% visually unified with the active time-of-day phase.
 */
export function buildTheme5LiquidSpecialTheme(spec: Theme5PhaseSpec): AppleLiquidGlassTheme {
  const a = spec.appleTheme;
  return {
    id: 'lg_tvos_dark_glass',
    index: THEME5_DAY_PHASE_ORDER.indexOf(spec.phase),
    name: spec.label,
    nameHi: spec.labelHi,
    subtitle: spec.subtitle,
    bg: a.bg,
    glow1: a.glow1,
    glow2: a.glow2,
    cardBg: a.cardBg,
    cardBorder: a.cardBorder,
    nextBg: a.nextBg,
    nextBorder: a.nextBorder,
    activeBg: a.activeBg,
    activeBorder: a.activeBorder,
    centerBg: a.centerBg,
    centerBorder: a.centerBorder,
    textMain: a.textMain,
    accentGold: a.accentGold,
    accentEmerald: a.accentEmerald,
    badgeTextDark: a.badgeTextDark,
    tickerBg: a.tickerBg,
    isLight: Boolean(a.isLight),
  };
}

