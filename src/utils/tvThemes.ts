import {
  APPLE_THEMES,
  EXPORTED_THEMES,
  WEATHER_ATMOSPHERE_PRESETS,
  type AppleTvTheme,
  type ExportedThemeId,
  type ExportedThemeDefinition,
  type ParticleStyle,
  type WeatherCondition,
} from '../components/MasjidThemePack';

import {
  APPLE_LIQUID_THEMES,
  APPLE_WATCH_DIAL_MODES,
  loadAppleLiquidDialStyle,
  type AppleLiquidGlassTheme,
  type AppleLiquidThemeId,
  type AppleWatchDialStyle,
} from '../themes/appleThemes';

import {
  MASJID_HORIZON_VARIANTS,
  MASJID_HORIZON_VARIANT_ORDER,
  type MasjidHorizonPhaseOverride,
  type MasjidHorizonSpec,
  type MasjidHorizonVariant,
} from './masjidHorizonTheme';

import { resolveHorizonPrayerBadgeStyle } from './horizonBadgeStyle';
import {
  THEME5_PHASE_SPECS,
  buildTheme5LiquidSpecialTheme,
  isValidTheme5DayPhase,
  type Theme5DayPhase,
  type Theme5DayPhaseOverride,
  type Theme5PhaseSpec,
} from './theme5DynamicGlass';
import {
  BOTANICAL_VELVET_DUST,
  BOTANICAL_VELVET_PALETTE,
  buildBotanicalLiquidSpecialTheme,
} from './theme5BotanicalTheme';
import {
  COLD_FUSION_PREVIEW_GRADIENT,
  COLD_FUSION_THEME_ID,
  resolveColdFusionActiveThemeId,
  type ColdFusionScheduleInput,
} from './theme5ColdFusion';
import {
  MISTY_CANOPY_DUST,
  MISTY_CANOPY_PALETTE,
  MISTY_CANOPY_THEME_ID,
  buildMistyCanopyAmbientVariant,
  buildMistyCanopyLiquidSpecialTheme,
} from './theme5MistyCanopy';

export type {
  AppleTvTheme,
  AppleLiquidGlassTheme,
  AppleLiquidThemeId,
  AppleWatchDialStyle,
  ExportedThemeId,
  ExportedThemeDefinition,
  ParticleStyle,
  WeatherCondition,
};

export {
  APPLE_THEMES,
  APPLE_LIQUID_THEMES,
  APPLE_WATCH_DIAL_MODES,
  EXPORTED_THEMES,
  WEATHER_ATMOSPHERE_PRESETS,
};

export type TvThemeId =
  | 'gold-dust'
  | ExportedThemeId
  | AppleLiquidThemeId
  | 'masjid_horizon'
  | 'theme5_dynamic_glass'
  | 'theme5_botanical_velvet'
  | 'theme5_cold_fusion'
  | 'theme5_misty_canopy';
export type TvThemeSource =
  | 'builtin'
  | 'uploaded-pack'
  | 'liquid-glass-pack'
  | 'horizon-dynamic'
  | 'theme5-dynamic'
  | 'theme5-botanical-video'
  | 'theme5-cold-fusion'
  | 'theme5-misty-canopy';
export type TvThemeLayoutMode = 'standard' | 'presentation' | 'apple-liquid-glass';
export type TvWeatherConditionMode = 'auto' | WeatherCondition;
export type TvParticleMode = 'auto' | ParticleStyle;
export type TvClockFaceMode = 'theme-default' | 'pack-white' | 'classic-gold';

export const DEFAULT_TV_THEME_ID: TvThemeId = 'gold-dust';

export interface TvThemeOptions {
  weatherEffectsEnabled: boolean;
  weatherConditionMode: TvWeatherConditionMode;
  particleMode: TvParticleMode;
  autoTimeTheme: boolean;
  cardOpacity: number;
  clockStyle: TvClockFaceMode;
  appleDialStyle?: AppleWatchDialStyle;
  horizonPhaseOverride?: MasjidHorizonPhaseOverride;
  theme5PhaseOverride?: Theme5DayPhaseOverride;
}

export const DEFAULT_TV_THEME_OPTIONS: TvThemeOptions = {
  weatherEffectsEnabled: true,
  weatherConditionMode: 'auto',
  particleMode: 'auto',
  autoTimeTheme: false,
  cardOpacity: 78,
  clockStyle: 'theme-default',
  appleDialStyle: 'apple-smoked',
};

export const WEATHER_CONDITION_MODES: readonly {
  id: TvWeatherConditionMode;
  label: string;
  labelHi: string;
  icon: string;
}[] = [
  { id: 'auto', label: 'Auto (Live)', labelHi: 'ऑटो (लाइव)', icon: '🌐' },
  { id: 'clear', label: 'Clear Sky', labelHi: 'साफ़ आसमान', icon: '☀️' },
  { id: 'cloudy', label: 'Soft Clouds', labelHi: 'हल्के बादल', icon: '⛅' },
  { id: 'mist', label: 'Valley Mist', labelHi: 'सुबह की धुंध', icon: '☁️' },
  { id: 'rain', label: 'Gentle Rain', labelHi: 'बारिश', icon: '🌧️' },
  { id: 'storm', label: 'Thunderstorm', labelHi: 'आंधी-तूफ़ान', icon: '⛈️' },
  { id: 'snow', label: 'Winter Snow', labelHi: 'बर्फ़बारी', icon: '❄️' },
];

export const PARTICLE_MODES: readonly {
  id: TvParticleMode;
  label: string;
  labelHi: string;
}[] = [
  { id: 'auto', label: 'Theme Auto', labelHi: 'थीम डिफ़ॉल्ट' },
  { id: 'fireflies', label: 'Fireflies', labelHi: 'जुगनू (Fireflies)' },
  { id: 'both', label: 'Bokeh + Dust', labelHi: 'बोकेह + डस्ट' },
  { id: 'bokeh', label: 'Bokeh Only', labelHi: 'सिर्फ़ बोकेह' },
  { id: 'dust', label: 'Dust Only', labelHi: 'सिर्फ़ डस्ट' },
  { id: 'off', label: 'Off', labelHi: 'बंद (Off)' },
];

export const CLOCK_FACE_MODES: readonly {
  id: TvClockFaceMode;
  label: string;
  labelHi: string;
}[] = [
  { id: 'theme-default', label: 'Theme Original', labelHi: 'थीम ओरिजिनल' },
  { id: 'pack-white', label: 'White Dial', labelHi: 'सफ़ेद डायल' },
  { id: 'classic-gold', label: 'Gold Dial', labelHi: 'गोल्ड डायल' },
];

export interface TvThemeClockPalette {
  dialInner: string;
  dialOuter: string;
  outerBorder: string;
  numerals: string;
  hands: string;
  secondHand: string;
  centerOuter: string;
  centerInner: string;
}

export interface TvThemeDustPalette {
  bokehCoreRgb: string;
  bokehMidRgb: string;
  bokehOuterRgb: string;
  accentBokehCoreRgb?: string;
  accentBokehMidRgb?: string;
  accentBokehOuterRgb?: string;
  moteCoreRgb: string;
  moteMidRgb: string;
  moteOuterRgb: string;
  alphaMultiplier: number;
}

export interface TvThemeDefinition {
  id: TvThemeId;
  source: TvThemeSource;
  layoutMode: TvThemeLayoutMode;
  exportedId?: ExportedThemeId;
  exportedTheme?: ExportedThemeDefinition;
  appleTheme?: AppleTvTheme | null;
  liquidGlassTheme?: AppleLiquidGlassTheme | null;
  horizonSpec?: MasjidHorizonSpec | null;
  theme5Spec?: Theme5PhaseSpec | null;
  name: string;
  nameHi: string;
  tagline: string;
  taglineHi: string;
  isDefault?: boolean;
  defaultParticleStyle: ParticleStyle;
  defaultClockFace: 'classic-gold' | 'pack-white';
  useGlassCards: boolean;
  useSvgMosqueBackdrop: boolean;
  canvasBg: string;
  bgImageFilter: string;
  backdropOverlay: string;
  cardRgb: string;
  nextCardRgb: string;
  cardBorder: string;
  currentCardBorder: string;
  nextCardBorder: string;
  nextCardRing: string;
  sehriCardBorder: string;
  badgeBg: string;
  tickerLabelBg: string;
  accentPrimary: string;
  accentSoft: string;
  secondaryText: string;
  previewGradient: string;
  swatches: readonly [string, string, string];
  clock: TvThemeClockPalette;
  dust: TvThemeDustPalette;
}

const GOLD_DUST_THEME: TvThemeDefinition = {
  id: 'gold-dust',
  source: 'builtin',
  layoutMode: 'standard',
  name: 'Gold Dust',
  nameHi: 'गोल्ड डस्ट',
  tagline: 'Original emerald night mosque with floating golden dust',
  taglineHi: 'डिफ़ॉल्ट सुनहरी चमक और गहरे हरे बैकग्राउंड वाली थीम',
  isDefault: true,
  defaultParticleStyle: 'both',
  defaultClockFace: 'classic-gold',
  useGlassCards: false,
  useSvgMosqueBackdrop: false,
  canvasBg: '#030A07',
  bgImageFilter: 'none',
  backdropOverlay: 'rgba(4, 10, 7, 0.45)',
  cardRgb: '7, 24, 18',
  nextCardRgb: '27, 36, 12',
  cardBorder: 'rgba(255, 255, 255, 0.15)',
  currentCardBorder: 'rgba(47, 230, 161, 0.62)',
  nextCardBorder: '#FBBF24',
  nextCardRing: 'rgba(251, 191, 36, 0.30)',
  sehriCardBorder: 'rgba(245, 197, 24, 0.55)',
  badgeBg: '#07120D',
  tickerLabelBg: '#071812',
  accentPrimary: '#F5C518',
  accentSoft: '#FFE27A',
  secondaryText: '#CFD8D3',
  previewGradient: 'linear-gradient(135deg, #04150E 0%, #0A2E20 55%, #1E240B 100%)',
  swatches: ['#071812', '#F5C518', '#FFE27A'],
  clock: {
    dialInner: '#03120C',
    dialOuter: '#010806',
    outerBorder: '#C9A41C',
    numerals: '#E0B81A',
    hands: '#F0C419',
    secondHand: '#E53B3B',
    centerOuter: '#E0A800',
    centerInner: '#DD2222',
  },
  dust: {
    bokehCoreRgb: '255, 252, 228',
    bokehMidRgb: '255, 228, 122',
    bokehOuterRgb: '245, 197, 24',
    moteCoreRgb: '255, 255, 248',
    moteMidRgb: '255, 244, 182',
    moteOuterRgb: '245, 197, 24',
    alphaMultiplier: 1.0,
  },
};

const THEMES_1_UPLOADED_ORDER: readonly ExportedThemeId[] = [
  'midnight',
  'fajr',
  'dhuhr',
  'asr',
  'maghrib',
  'emerald',
  'obsidian',
  'classic',
  'ramadan',
  'eid_fitr',
  'eid_adha',
];

const THEMES_2_UPLOADED_ORDER: readonly ExportedThemeId[] = [
  'electric_purple',
  'tvos_dark_glass',
  'visionos_clear_frost',
  'standby_night_red',
  'daylight_ceramic_white',
  'macos_tahoe_emerald',
  'natural_titanium',
  'desert_titanium_gold',
  'space_black_macbook',
  'midnight_anodized_blue',
  'watch_ultra_wayfinder',
  'tahajjud_indigo_aerial',
  'fajr_rose_gold',
  'asr_golden_warmth',
  'maghrib_twilight_violet',
  'makkah_kiswah_gold',
  'alaqsa_cobalt_gold',
  'apple_park_sage',
  'hig_contrast_dark',
];

const THEMES_2_ID_SET = new Set<string>(THEMES_2_UPLOADED_ORDER);

function buildUploadedThemeDefinition(id: ExportedThemeId): TvThemeDefinition {
  const exp = EXPORTED_THEMES[id];
  const cp = exp.cardPalette;
  const apple = exp.appleTheme ?? null;
  const isClassicPhoto = id === 'classic';
  const defaultParticles: ParticleStyle =
    exp.kind === 'svg-mosque' && exp.showStars ? 'fireflies' : 'both';

  if (apple) {
    const glowSwatch = apple.glow1 === '#000000' ? '#0D1117' : apple.glow1;
    return {
      id,
      source: 'uploaded-pack',
      layoutMode: 'standard',
      exportedId: id,
      exportedTheme: exp,
      appleTheme: apple,
      name: exp.label,
      nameHi: exp.hiLabel,
      tagline: exp.subtitle,
      taglineHi: exp.hiLabel,
      defaultParticleStyle: defaultParticles,
      defaultClockFace: 'pack-white',
      useGlassCards: true,
      useSvgMosqueBackdrop: false,
      canvasBg: apple.isLight ? '#F5F3EE' : '#05070A',
      bgImageFilter: 'none',
      backdropOverlay: 'none',
      cardRgb: cp.cardRgb,
      nextCardRgb: cp.nextCardRgb,
      cardBorder: apple.cardBorder,
      currentCardBorder: apple.activeBorder,
      nextCardBorder: apple.nextBorder,
      nextCardRing: cp.nextRingColor,
      sehriCardBorder: apple.activeBorder,
      badgeBg: apple.badgeTextDark,
      tickerLabelBg: apple.nextBorder,
      accentPrimary: apple.accentGold,
      accentSoft: apple.accentGold,
      secondaryText: apple.isLight ? 'rgba(17, 24, 39, 0.68)' : 'rgba(248, 250, 252, 0.72)',
      previewGradient: apple.bg,
      swatches: [glowSwatch, apple.accentGold, apple.accentEmerald],
      clock: {
        dialInner: cp.badgeBg,
        dialOuter: exp.skyStops[0],
        outerBorder: apple.nextBorder,
        numerals: apple.accentGold,
        hands: apple.accentGold,
        secondHand: '#E53B3B',
        centerOuter: apple.nextBorder,
        centerInner: '#E53B3B',
      },
      dust: GOLD_DUST_THEME.dust,
    };
  }

  return {
    id,
    source: 'uploaded-pack',
    layoutMode: 'standard',
    exportedId: id,
    exportedTheme: exp,
    appleTheme: null,
    name: exp.label,
    nameHi: exp.hiLabel,
    tagline: exp.subtitle,
    taglineHi: exp.hiLabel,
    defaultParticleStyle: defaultParticles,
    defaultClockFace: 'pack-white',
    useGlassCards: true,
    useSvgMosqueBackdrop: !isClassicPhoto,
    canvasBg: exp.skyStops[0],
    bgImageFilter: 'none',
    backdropOverlay: exp.overlayGradient,
    cardRgb: cp.cardRgb,
    nextCardRgb: cp.nextCardRgb,
    cardBorder: cp.borderColor,
    currentCardBorder: cp.currentBorderColor,
    nextCardBorder: cp.nextBorderColor,
    nextCardRing: cp.nextRingColor,
    sehriCardBorder: cp.currentBorderColor,
    badgeBg: cp.badgeBg,
    tickerLabelBg: cp.badgeBg,
    accentPrimary: cp.accentColor,
    accentSoft: cp.accentColor,
    secondaryText: '#DCE6F2',
    previewGradient: `linear-gradient(180deg, ${exp.skyStops[0]} 0%, ${exp.skyStops[1]} 35%, ${exp.skyStops[2]} 65%, ${exp.skyStops[3]} 88%, ${exp.skyStops[4]} 100%)`,
    swatches: [exp.skyStops[2], cp.accentColor, cp.nextBorderColor],
    clock: {
      dialInner: cp.badgeBg,
      dialOuter: exp.skyStops[0],
      outerBorder: cp.nextBorderColor,
      numerals: cp.accentColor,
      hands: cp.accentColor,
      secondHand: '#E53B3B',
      centerOuter: cp.nextBorderColor,
      centerInner: '#E53B3B',
    },
    dust: GOLD_DUST_THEME.dust,
  };
}

function buildLiquidGlassThemeDefinition(lg: AppleLiquidGlassTheme): TvThemeDefinition {
  const glowSwatch = lg.glow1 === '#000000' ? '#0D1117' : lg.glow1;
  const compatAppleTheme: AppleTvTheme = {
    id: lg.index + 1,
    name: lg.name,
    bg: lg.bg,
    glow1: lg.glow1,
    glow2: lg.glow2,
    cardBg: lg.cardBg,
    cardBorder: lg.cardBorder,
    nextBg: lg.nextBg,
    nextBorder: lg.nextBorder,
    activeBg: lg.activeBg,
    activeBorder: lg.activeBorder,
    centerBg: lg.centerBg,
    centerBorder: lg.centerBorder,
    textMain: lg.textMain,
    accentGold: lg.accentGold,
    accentEmerald: lg.accentEmerald,
    badgeTextDark: lg.badgeTextDark,
    tickerBg: lg.tickerBg,
    isLight: lg.isLight,
  };
  return {
    id: lg.id,
    source: 'liquid-glass-pack',
    layoutMode: 'apple-liquid-glass',
    appleTheme: compatAppleTheme,
    liquidGlassTheme: lg,
    name: lg.name,
    nameHi: lg.nameHi,
    tagline: lg.subtitle,
    taglineHi: lg.nameHi,
    defaultParticleStyle: 'both',
    defaultClockFace: 'pack-white',
    useGlassCards: true,
    useSvgMosqueBackdrop: false,
    canvasBg: lg.isLight ? '#F5F3EE' : '#05070A',
    bgImageFilter: 'none',
    backdropOverlay: 'none',
    cardRgb: lg.isLight ? '255, 255, 255' : '18, 28, 36',
    nextCardRgb: lg.isLight ? '255, 251, 235' : '32, 42, 52',
    cardBorder: lg.cardBorder,
    currentCardBorder: lg.activeBorder,
    nextCardBorder: lg.nextBorder,
    nextCardRing: lg.centerBorder,
    sehriCardBorder: lg.cardBorder,
    badgeBg: lg.badgeTextDark,
    tickerLabelBg: lg.accentGold,
    accentPrimary: lg.accentGold,
    accentSoft: lg.accentGold,
    secondaryText: lg.isLight ? 'rgba(17, 24, 39, 0.68)' : 'rgba(248, 250, 252, 0.72)',
    previewGradient: lg.bg,
    swatches: [glowSwatch, lg.accentGold, lg.accentEmerald],
    clock: {
      dialInner: lg.isLight ? '#FDFCF8' : '#1B222C',
      dialOuter: lg.isLight ? '#E4DDD0' : '#080B10',
      outerBorder: lg.centerBorder,
      numerals: lg.textMain,
      hands: lg.textMain,
      secondHand: '#FF7A00',
      centerOuter: '#FF7A00',
      centerInner: lg.isLight ? '#FFFFFF' : '#0B0D10',
    },
    dust: GOLD_DUST_THEME.dust,
  };
}

const HORIZON_BASE_SPEC = MASJID_HORIZON_VARIANTS.isha;

export const MASJID_HORIZON_DYNAMIC_THEME: TvThemeDefinition = {
  id: 'masjid_horizon',
  source: 'horizon-dynamic',
  layoutMode: 'standard',
  name: 'Masjid Horizon Dynamic',
  nameHi: 'मस्जिद होराइज़न डायनामिक',
  tagline: 'Dynamic 5-phase sky (Isha, Fajr, Dhuhr, Asr, Maghrib) with shooting stars & daytime propeller airplanes',
  taglineHi: '5-फ़ेज़ डायनामिक आसमान, शूटिंग स्टार्स और दिन के हवाई जहाज़ के साथ',
  defaultParticleStyle: 'both',
  defaultClockFace: 'pack-white',
  useGlassCards: true,
  useSvgMosqueBackdrop: false,
  canvasBg: HORIZON_BASE_SPEC.skyStops[0],
  bgImageFilter: 'none',
  backdropOverlay: 'none',
  cardRgb: HORIZON_BASE_SPEC.cardPalette.cardRgb,
  nextCardRgb: HORIZON_BASE_SPEC.cardPalette.nextCardRgb,
  cardBorder: HORIZON_BASE_SPEC.edgeBorder,
  currentCardBorder: HORIZON_BASE_SPEC.cardPalette.currentBorderColor,
  nextCardBorder: HORIZON_BASE_SPEC.highlightBorder,
  nextCardRing: HORIZON_BASE_SPEC.cardPalette.nextRingColor,
  sehriCardBorder: HORIZON_BASE_SPEC.edgeBorder,
  badgeBg: HORIZON_BASE_SPEC.cardPalette.badgeBg,
  tickerLabelBg: HORIZON_BASE_SPEC.cardPalette.badgeBg,
  accentPrimary: HORIZON_BASE_SPEC.cardPalette.accentColor,
  accentSoft: HORIZON_BASE_SPEC.highlightAccent,
  secondaryText: '#DCEAFF',
  previewGradient: `linear-gradient(180deg, ${HORIZON_BASE_SPEC.skyStops[0]} 0%, ${HORIZON_BASE_SPEC.skyStops[1]} 34%, ${HORIZON_BASE_SPEC.skyStops[2]} 60%, ${HORIZON_BASE_SPEC.skyStops[3]} 100%)`,
  swatches: ['#08194a', '#7DD9FF', '#ffe285'],
  clock: {
    dialInner: '#0A1C3D',
    dialOuter: '#040A22',
    outerBorder: '#7DD9FF',
    numerals: '#7DD3FC',
    hands: '#B5EAFF',
    secondHand: '#E53B3B',
    centerOuter: '#7DD9FF',
    centerInner: '#091E50',
  },
  dust: {
    bokehCoreRgb: '125, 211, 252',
    bokehMidRgb: '56, 189, 248',
    bokehOuterRgb: '14, 165, 233',
    moteCoreRgb: '232, 244, 255',
    moteMidRgb: '186, 230, 253',
    moteOuterRgb: '96, 165, 250',
    alphaMultiplier: 0.9,
  },
};

const THEME5_BASE_SPEC = THEME5_PHASE_SPECS.night;

export const THEME5_DYNAMIC_GLASS_THEME: TvThemeDefinition = {
  id: 'theme5_dynamic_glass',
  source: 'theme5-dynamic',
  layoutMode: 'standard',
  appleTheme: THEME5_BASE_SPEC.appleTheme,
  theme5Spec: THEME5_BASE_SPEC,
  name: 'Dynamic Ambient Glass',
  nameHi: 'डायनामिक एम्बिएंट ग्लास',
  tagline: 'Theme-2 inspired frosted glass that smoothly adapts across Fajr, Morning, Afternoon, Evening & Night',
  taglineHi: 'थीम-2 स्टाइल फ़्रॉस्टेड ग्लास जो फ़ज्र, सुबह, दोपहर, शाम और रात के अनुसार अपने आप बदलता है',
  defaultParticleStyle: 'both',
  defaultClockFace: 'pack-white',
  useGlassCards: true,
  useSvgMosqueBackdrop: false,
  canvasBg: THEME5_BASE_SPEC.canvasBg,
  bgImageFilter: 'none',
  backdropOverlay: 'none',
  cardRgb: THEME5_BASE_SPEC.cardRgb,
  nextCardRgb: THEME5_BASE_SPEC.nextCardRgb,
  cardBorder: THEME5_BASE_SPEC.appleTheme.cardBorder,
  currentCardBorder: THEME5_BASE_SPEC.appleTheme.activeBorder,
  nextCardBorder: THEME5_BASE_SPEC.appleTheme.nextBorder,
  nextCardRing: THEME5_BASE_SPEC.nextRingColor,
  sehriCardBorder: THEME5_BASE_SPEC.appleTheme.activeBorder,
  badgeBg: THEME5_BASE_SPEC.appleTheme.badgeTextDark,
  tickerLabelBg: THEME5_BASE_SPEC.appleTheme.nextBorder,
  accentPrimary: THEME5_BASE_SPEC.appleTheme.accentGold,
  accentSoft: THEME5_BASE_SPEC.appleTheme.accentGold,
  secondaryText: 'rgba(248, 250, 252, 0.72)',
  previewGradient: THEME5_BASE_SPEC.appleTheme.bg,
  swatches: THEME5_BASE_SPEC.swatches,
  clock: {
    dialInner: '#FFFFFF',
    dialOuter: '#E2E8F0',
    outerBorder: THEME5_BASE_SPEC.appleTheme.nextBorder,
    numerals: THEME5_BASE_SPEC.appleTheme.accentGold,
    hands: THEME5_BASE_SPEC.appleTheme.accentGold,
    secondHand: '#E53B3B',
    centerOuter: THEME5_BASE_SPEC.appleTheme.nextBorder,
    centerInner: '#E53B3B',
  },
  dust: THEME5_BASE_SPEC.dust,
};

export const THEMES_1_LIST: readonly TvThemeDefinition[] = [
  GOLD_DUST_THEME,
  ...THEMES_1_UPLOADED_ORDER.map(buildUploadedThemeDefinition),
];

export const THEMES_2_LIST: readonly TvThemeDefinition[] =
  THEMES_2_UPLOADED_ORDER.map(buildUploadedThemeDefinition);

export const THEMES_3_LIST: readonly TvThemeDefinition[] =
  APPLE_LIQUID_THEMES.map(buildLiquidGlassThemeDefinition);

export const THEMES_4_LIST: readonly TvThemeDefinition[] = [
  MASJID_HORIZON_DYNAMIC_THEME,
];

export const THEME5_BOTANICAL_VELVET_THEME: TvThemeDefinition = {
  id: 'theme5_botanical_velvet',
  source: 'theme5-botanical-video',
  layoutMode: 'standard',
  name: 'Botanical Velvet',
  nameHi: 'बोटैनिकल वेल्वेट',
  tagline: 'Full-bleed 16:9 living cosmos meadow video beneath smoked obsidian glass, champagne gold & sage mint',
  taglineHi: 'फ़ुल-ब्लीड 16:9 कॉसमॉस गार्डन वीडियो, स्मोक्ड ऑब्सीडियन ग्लास, शैम्पेन गोल्ड और सेज मिंट के साथ',
  defaultParticleStyle: 'both',
  defaultClockFace: 'pack-white',
  useGlassCards: true,
  useSvgMosqueBackdrop: false,
  canvasBg: BOTANICAL_VELVET_PALETTE.obsidianBg,
  bgImageFilter: 'none',
  backdropOverlay: 'none',
  cardRgb: BOTANICAL_VELVET_PALETTE.cardRgb,
  nextCardRgb: BOTANICAL_VELVET_PALETTE.nextCardRgb,
  cardBorder: BOTANICAL_VELVET_PALETTE.cardBorder,
  currentCardBorder: BOTANICAL_VELVET_PALETTE.currentCardBorder,
  nextCardBorder: BOTANICAL_VELVET_PALETTE.nextCardBorder,
  nextCardRing: BOTANICAL_VELVET_PALETTE.nextCardRing,
  sehriCardBorder: 'rgba(110, 231, 183, 0.34)',
  badgeBg: BOTANICAL_VELVET_PALETTE.badgeDarkText,
  tickerLabelBg: BOTANICAL_VELVET_PALETTE.accentChampagne,
  accentPrimary: BOTANICAL_VELVET_PALETTE.accentChampagne,
  accentSoft: BOTANICAL_VELVET_PALETTE.accentChampagne,
  secondaryText: BOTANICAL_VELVET_PALETTE.textMuted,
  previewGradient: BOTANICAL_VELVET_PALETTE.previewGradient,
  swatches: [
    BOTANICAL_VELVET_PALETTE.obsidianBg,
    BOTANICAL_VELVET_PALETTE.accentChampagne,
    BOTANICAL_VELVET_PALETTE.accentPetalRose,
  ],
  clock: {
    dialInner: '#0C1B15',
    dialOuter: '#060F0B',
    outerBorder: BOTANICAL_VELVET_PALETTE.accentChampagne,
    numerals: BOTANICAL_VELVET_PALETTE.accentChampagne,
    hands: BOTANICAL_VELVET_PALETTE.accentChampagne,
    secondHand: BOTANICAL_VELVET_PALETTE.accentPetalRose,
    centerOuter: BOTANICAL_VELVET_PALETTE.accentChampagne,
    centerInner: BOTANICAL_VELVET_PALETTE.accentPetalRose,
  },
  dust: BOTANICAL_VELVET_DUST,
};

export const THEME5_COLD_FUSION_THEME: TvThemeDefinition = {
  id: COLD_FUSION_THEME_ID,
  source: 'theme5-cold-fusion',
  layoutMode: 'standard',
  name: 'Cold Fusion',
  nameHi: 'कोल्ड फ़्यूज़न',
  tagline: 'Auto-switches between Classic Dust (Fajr–Asr) and Botanical Velvet (Maghrib–Isha) with all original effects intact',
  taglineHi: 'फ़ज्र से अस्र तक क्लासिक डस्ट और मग़रिब व इशा में बोटैनिकल वेल्वेट — दोनों थीम के मूल इफ़ेक्ट्स के साथ ऑटो-स्विच',
  defaultParticleStyle: 'both',
  defaultClockFace: 'classic-gold',
  useGlassCards: true,
  useSvgMosqueBackdrop: false,
  canvasBg: BOTANICAL_VELVET_PALETTE.obsidianBg,
  bgImageFilter: 'none',
  backdropOverlay: 'none',
  cardRgb: BOTANICAL_VELVET_PALETTE.cardRgb,
  nextCardRgb: BOTANICAL_VELVET_PALETTE.nextCardRgb,
  cardBorder: BOTANICAL_VELVET_PALETTE.cardBorder,
  currentCardBorder: BOTANICAL_VELVET_PALETTE.currentCardBorder,
  nextCardBorder: '#D4AF37',
  nextCardRing: 'rgba(212, 175, 55, 0.28)',
  sehriCardBorder: 'rgba(139, 201, 30, 0.34)',
  badgeBg: '#0A1405',
  tickerLabelBg: '#D4AF37',
  accentPrimary: '#D4AF37',
  accentSoft: BOTANICAL_VELVET_PALETTE.accentLime,
  secondaryText: BOTANICAL_VELVET_PALETTE.textMuted,
  previewGradient: COLD_FUSION_PREVIEW_GRADIENT,
  swatches: ['#D4AF37', '#1E293B', BOTANICAL_VELVET_PALETTE.accentLime],
  clock: {
    dialInner: '#0C1B15',
    dialOuter: '#060F0B',
    outerBorder: '#D4AF37',
    numerals: '#F7AA03',
    hands: '#F7AA03',
    secondHand: BOTANICAL_VELVET_PALETTE.accentLime,
    centerOuter: '#D4AF37',
    centerInner: BOTANICAL_VELVET_PALETTE.accentLime,
  },
  dust: BOTANICAL_VELVET_DUST,
};

export const THEME5_MISTY_CANOPY_THEME: TvThemeDefinition = {
  id: MISTY_CANOPY_THEME_ID,
  source: 'theme5-misty-canopy',
  layoutMode: 'standard',
  name: 'Misty Canopy',
  nameHi: 'मिस्टी कैनोपी',
  tagline: 'Redesigned open asymmetric layout with sunlit pine forest wallpaper, sanctuary glass rail & horizontal 5-prayer dock',
  taglineHi: 'नया ओपन लेआउट — सुनहरी धुंध भरी देवदार की वादी, सैंक्चुअरी ग्लास रेल और 5-नमाज़ हॉरिज़न डॉक के साथ',
  defaultParticleStyle: 'both',
  defaultClockFace: 'pack-white',
  useGlassCards: true,
  useSvgMosqueBackdrop: false,
  canvasBg: MISTY_CANOPY_PALETTE.canvasBg,
  bgImageFilter: 'none',
  backdropOverlay: 'none',
  cardRgb: MISTY_CANOPY_PALETTE.cardRgb,
  nextCardRgb: MISTY_CANOPY_PALETTE.nextCardRgb,
  cardBorder: MISTY_CANOPY_PALETTE.glassBorder,
  currentCardBorder: MISTY_CANOPY_PALETTE.currentCardBorder,
  nextCardBorder: MISTY_CANOPY_PALETTE.nextCardBorder,
  nextCardRing: MISTY_CANOPY_PALETTE.nextCardRing,
  sehriCardBorder: 'rgba(124, 232, 198, 0.34)',
  badgeBg: MISTY_CANOPY_PALETTE.badgeDarkText,
  tickerLabelBg: MISTY_CANOPY_PALETTE.sunGold,
  accentPrimary: MISTY_CANOPY_PALETTE.sunGold,
  accentSoft: MISTY_CANOPY_PALETTE.mistMint,
  secondaryText: MISTY_CANOPY_PALETTE.textMuted,
  previewGradient: MISTY_CANOPY_PALETTE.previewGradient,
  swatches: [
    MISTY_CANOPY_PALETTE.pineMid,
    MISTY_CANOPY_PALETTE.mistMint,
    MISTY_CANOPY_PALETTE.sunGold,
  ],
  clock: {
    dialInner: '#071F19',
    dialOuter: '#04110E',
    outerBorder: MISTY_CANOPY_PALETTE.sunGold,
    numerals: MISTY_CANOPY_PALETTE.textMain,
    hands: MISTY_CANOPY_PALETTE.sunGold,
    secondHand: MISTY_CANOPY_PALETTE.mistMint,
    centerOuter: MISTY_CANOPY_PALETTE.sunGold,
    centerInner: MISTY_CANOPY_PALETTE.autumnAmber,
  },
  dust: MISTY_CANOPY_DUST,
};

export const THEMES_5_LIST: readonly TvThemeDefinition[] = [
  THEME5_DYNAMIC_GLASS_THEME,
  THEME5_BOTANICAL_VELVET_THEME,
  THEME5_COLD_FUSION_THEME,
  THEME5_MISTY_CANOPY_THEME,
];

export const TV_THEMES: readonly TvThemeDefinition[] = [
  ...THEMES_1_LIST,
  ...THEMES_2_LIST,
  ...THEMES_3_LIST,
  ...THEMES_4_LIST,
  ...THEMES_5_LIST,
];

export type TvThemeSubmenuId = 'themes-1' | 'themes-2' | 'themes-3' | 'themes-4' | 'themes-5';

export interface TvThemeSubmenuDefinition {
  id: TvThemeSubmenuId;
  label: string;
  labelHi: string;
  subtitle: string;
  subtitleHi: string;
  themes: readonly TvThemeDefinition[];
}

export const DEFAULT_TV_THEME_SUBMENU_ID: TvThemeSubmenuId = 'themes-1';

export const TV_THEME_SUBMENUS: readonly TvThemeSubmenuDefinition[] = [
  {
    id: 'themes-1',
    label: 'Themes-1',
    labelHi: 'थीम्स-1 (Themes-1)',
    subtitle: 'Gold Dust + all original mosque & prayer themes.',
    subtitleHi: 'गोल्ड डस्ट और सभी मूल मस्जिद व नमाज़ थीम्स।',
    themes: THEMES_1_LIST,
  },
  {
    id: 'themes-2',
    label: 'Themes-2',
    labelHi: 'थीम्स-2 (Themes-2)',
    subtitle: 'Electric Purple + 18 Apple TV inspired glass, titanium & OLED themes.',
    subtitleHi: 'इलेक्ट्रिक पर्पल और 18 एप्पल टीवी ग्लास, टाइटेनियम व OLED थीम्स।',
    themes: THEMES_2_LIST,
  },
  {
    id: 'themes-3',
    label: 'Themes-3',
    labelHi: 'थीम्स-3 (Themes-3)',
    subtitle: '18 Apple tvOS 26 / visionOS Liquid Glass themes with fused watch capsule & sanctuary takeover.',
    subtitleHi: '18 एप्पल tvOS 26 / visionOS लिक्विड ग्लास थीम्स, फ़्यूज़्ड वॉच कैप्सूल व सैंक्चुअरी टेकओवर के साथ।',
    themes: THEMES_3_LIST,
  },
  {
    id: 'themes-4',
    label: 'Theme-4',
    labelHi: 'थीम-4 (Theme-4)',
    subtitle: 'Masjid Horizon Dynamic — 5-phase sky with shooting stars & daytime propeller airplanes.',
    subtitleHi: 'मस्जिद होराइज़न डायनामिक — 5-फ़ेज़ आसमान, शूटिंग स्टार्स और दिन के हवाई जहाज़।',
    themes: THEMES_4_LIST,
  },
  {
    id: 'themes-5',
    label: 'Theme-5',
    labelHi: 'थीम-5 (Theme-5)',
    subtitle: 'Dynamic Ambient Glass, Botanical Velvet, Cold Fusion & Misty Canopy (redesigned forest horizon layout).',
    subtitleHi: 'डायनामिक एम्बिएंट ग्लास, बोटैनिकल वेल्वेट, कोल्ड फ़्यूज़न और मिस्टी कैनोपी (नया फ़ॉरेस्ट हॉरिज़न लेआउट)।',
    themes: THEMES_5_LIST,
  },
];

export function getTvThemeSubmenuById(id: TvThemeSubmenuId): TvThemeSubmenuDefinition {
  return TV_THEME_SUBMENUS.find((sub) => sub.id === id) ?? TV_THEME_SUBMENUS[0];
}

export function getThemesForSubmenu(id: TvThemeSubmenuId): readonly TvThemeDefinition[] {
  return getTvThemeSubmenuById(id).themes;
}

export function getSubmenuIdForTheme(themeId: unknown): TvThemeSubmenuId {
  const normalized = normalizeTvThemeId(themeId);
  for (const sub of TV_THEME_SUBMENUS) {
    if (sub.themes.some((t) => t.id === normalized)) {
      return sub.id;
    }
  }
  return DEFAULT_TV_THEME_SUBMENU_ID;
}

const THEME_MAP = new Map<TvThemeId, TvThemeDefinition>(
  TV_THEMES.map((theme) => [theme.id, theme])
);

const LEGACY_THEME_ALIASES: Record<string, TvThemeId> = {
  'royal-midnight': 'midnight',
  'madinah-emerald': 'emerald',
  'kaaba-obsidian': 'obsidian',
  'andalus-amber': 'asr',
  'fajr-sapphire': 'fajr',
};

const VALID_WEATHER_MODES = new Set<string>(WEATHER_CONDITION_MODES.map((m) => m.id));
const VALID_PARTICLE_MODES = new Set<string>(PARTICLE_MODES.map((m) => m.id));
const VALID_CLOCK_MODES = new Set<string>(CLOCK_FACE_MODES.map((m) => m.id));

export function isValidTvThemeId(value: unknown): value is TvThemeId {
  return typeof value === 'string' && THEME_MAP.has(value as TvThemeId);
}

export function normalizeTvThemeId(value: unknown): TvThemeId {
  if (typeof value === 'string') {
    const cleaned = value.trim().toLowerCase();
    if (THEME_MAP.has(cleaned as TvThemeId)) {
      return cleaned as TvThemeId;
    }
    if (cleaned in LEGACY_THEME_ALIASES) {
      return LEGACY_THEME_ALIASES[cleaned];
    }
  }
  return DEFAULT_TV_THEME_ID;
}

export function getTvThemeById(value: unknown): TvThemeDefinition {
  const id = normalizeTvThemeId(value);
  return THEME_MAP.get(id) ?? GOLD_DUST_THEME;
}

export function clampThemeCardOpacity(value: unknown, fallback = DEFAULT_TV_THEME_OPTIONS.cardOpacity): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.max(55, Math.min(95, Math.round(value)));
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
      return Math.max(55, Math.min(95, Math.round(parsed)));
    }
  }
  return fallback;
}

export function normalizeTvThemeOptions(raw: unknown): TvThemeOptions {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_TV_THEME_OPTIONS };
  }
  const obj = raw as Record<string, unknown>;
  const weatherConditionMode =
    typeof obj.weatherConditionMode === 'string' && VALID_WEATHER_MODES.has(obj.weatherConditionMode)
      ? (obj.weatherConditionMode as TvWeatherConditionMode)
      : DEFAULT_TV_THEME_OPTIONS.weatherConditionMode;
  const particleMode =
    typeof obj.particleMode === 'string' && VALID_PARTICLE_MODES.has(obj.particleMode)
      ? (obj.particleMode as TvParticleMode)
      : DEFAULT_TV_THEME_OPTIONS.particleMode;
  const clockStyle =
    typeof obj.clockStyle === 'string' && VALID_CLOCK_MODES.has(obj.clockStyle)
      ? (obj.clockStyle as TvClockFaceMode)
      : DEFAULT_TV_THEME_OPTIONS.clockStyle;

  const appleDialStyle: AppleWatchDialStyle =
    obj.appleDialStyle === 'meridian-ivory' || obj.appleDialStyle === 'apple-smoked'
      ? obj.appleDialStyle
      : loadAppleLiquidDialStyle();

  const rawHorizonOverride =
    typeof obj.horizonPhaseOverride === 'string'
      ? obj.horizonPhaseOverride.trim().toLowerCase()
      : '';
  const validHorizonVariant = MASJID_HORIZON_VARIANT_ORDER.includes(
    rawHorizonOverride as MasjidHorizonVariant
  )
    ? (rawHorizonOverride as MasjidHorizonVariant)
    : undefined;

  const rawTheme5Override =
    typeof obj.theme5PhaseOverride === 'string'
      ? obj.theme5PhaseOverride.trim().toLowerCase()
      : '';
  const validTheme5Phase: Theme5DayPhase | undefined = isValidTheme5DayPhase(rawTheme5Override)
    ? rawTheme5Override
    : undefined;

  return {
    weatherEffectsEnabled:
      typeof obj.weatherEffectsEnabled === 'boolean'
        ? obj.weatherEffectsEnabled
        : DEFAULT_TV_THEME_OPTIONS.weatherEffectsEnabled,
    weatherConditionMode,
    particleMode,
    autoTimeTheme:
      typeof obj.autoTimeTheme === 'boolean'
        ? obj.autoTimeTheme
        : DEFAULT_TV_THEME_OPTIONS.autoTimeTheme,
    cardOpacity: clampThemeCardOpacity(obj.cardOpacity, DEFAULT_TV_THEME_OPTIONS.cardOpacity),
    clockStyle,
    appleDialStyle,
    ...(validHorizonVariant ? { horizonPhaseOverride: validHorizonVariant } : {}),
    ...(validTheme5Phase ? { theme5PhaseOverride: validTheme5Phase } : {}),
  };
}

/** Map Open-Meteo WMO weather_code into WeatherAtmosphereOverlay condition */
export function mapWmoWeatherCodeToCondition(weatherCode?: number | null): WeatherCondition {
  if (typeof weatherCode !== 'number' || !Number.isFinite(weatherCode)) {
    return 'clear';
  }
  const code = Math.round(weatherCode);
  if (code === 95 || code === 96 || code === 99) return 'storm';
  if (
    (code >= 71 && code <= 77) ||
    code === 85 ||
    code === 86
  ) {
    return 'snow';
  }
  if (
    (code >= 51 && code <= 67) ||
    (code >= 80 && code <= 82)
  ) {
    return 'rain';
  }
  if (code === 45 || code === 48) return 'mist';
  if (code >= 1 && code <= 3) return 'cloudy';
  return 'clear';
}

/** Automatic snowfall temperature threshold in degrees Celsius (<= 12°C activates snowfall) */
export const SNOWFALL_TEMP_THRESHOLD_C = 12;

export function resolveEffectiveWeatherCondition(
  options: TvThemeOptions,
  liveWeatherCode?: number | null,
  temperatureCelsius?: number | null
): WeatherCondition {
  if (options.weatherConditionMode !== 'auto') {
    return options.weatherConditionMode;
  }
  if (
    typeof temperatureCelsius === 'number' &&
    Number.isFinite(temperatureCelsius) &&
    temperatureCelsius <= SNOWFALL_TEMP_THRESHOLD_C
  ) {
    return 'snow';
  }
  return mapWmoWeatherCodeToCondition(liveWeatherCode);
}

export function resolveEffectiveParticleStyle(
  theme: TvThemeDefinition,
  options: TvThemeOptions
): ParticleStyle {
  if (options.particleMode !== 'auto') {
    return options.particleMode;
  }
  return theme.defaultParticleStyle;
}

/**
 * Rule 1: Firefly effect is enabled ONLY during clear-sky conditions.
 * Automatically turns off whenever weather is rain, storm, snow, cloudy, or mist.
 */
export function resolveClearSkyFirefliesActive(
  weatherEffectsActive: boolean,
  effectiveWeatherCondition: WeatherCondition,
  effectiveParticleStyle: ParticleStyle,
  enableDust: boolean = true
): boolean {
  if (!enableDust || effectiveParticleStyle === 'off') return false;
  if (effectiveWeatherCondition !== 'clear') return false;
  return weatherEffectsActive || effectiveParticleStyle === 'fireflies';
}

export function resolveEffectiveClockFace(
  theme: TvThemeDefinition,
  options: TvThemeOptions
): 'classic-gold' | 'pack-white' {
  if (options.clockStyle === 'classic-gold' || options.clockStyle === 'pack-white') {
    return options.clockStyle;
  }
  return theme.defaultClockFace;
}

/** Map current prayer index (0=Fajr, 1=Dhuhr, 2=Asr, 3=Maghrib, 4=Isha) to its prayer-time sky theme */
export function resolveAutoPrayerTimeThemeId(curPrayerIndex: number): ExportedThemeId {
  switch (curPrayerIndex) {
    case 0:
      return 'fajr';
    case 1:
      return 'dhuhr';
    case 2:
      return 'asr';
    case 3:
      return 'maghrib';
    default:
      return 'midnight';
  }
}

export function resolveActiveTvTheme(
  configuredThemeId: unknown,
  options: TvThemeOptions,
  curPrayerIndex: number,
  coldFusionSchedule?: ColdFusionScheduleInput | null
): TvThemeDefinition {
  if (options.autoTimeTheme) {
    return getTvThemeById(resolveAutoPrayerTimeThemeId(curPrayerIndex));
  }
  const normalizedId = normalizeTvThemeId(configuredThemeId);
  if (normalizedId === COLD_FUSION_THEME_ID) {
    const resolvedId = resolveColdFusionActiveThemeId({
      curPrayerIndex,
      ...(coldFusionSchedule ?? {}),
    });
    return getTvThemeById(resolvedId);
  }
  return getTvThemeById(normalizedId);
}

export type TvCountdownPageStyle = 'pack-horological' | 'gold-dust' | 'apple-liquid-glass';
export type TvActiveNamazPageStyle = 'pack-glass' | 'gold-dust' | 'apple-liquid-glass';

export interface TvSpecialPagesThemeConfig {
  countdownStyle: TvCountdownPageStyle;
  activeNamazStyle: TvActiveNamazPageStyle;
  /** Uploaded pack theme palette driving Countdown & Active Namaz pages, or null for legacy photo/Liquid Glass pages */
  specialPagesPackThemeId: ExportedThemeId | null;
  /** True when Countdown & Active Namaz pages render bg-countdown.jpg / bg-namaz.jpg and legacy overlay tints */
  useLegacyPhotoBackdrops: boolean;
}

/**
 * Resolves the Liquid Glass palette for Countdown Clock & Active Namaz takeover screens.
 * Active for both Themes-3 (18 Liquid Glass themes) and Themes-2 (19 themes: Electric Purple + 18 Apple TV themes).
 * Returns null for Themes-1 so all 12 original Themes-1 themes remain 100% unchanged.
 */
export function resolveLiquidSpecialPageTheme(
  theme: TvThemeDefinition
): AppleLiquidGlassTheme | null {
  if (theme.source === 'liquid-glass-pack' && theme.liquidGlassTheme) {
    return theme.liquidGlassTheme;
  }
  if (theme.source === 'theme5-dynamic') {
    return buildTheme5LiquidSpecialTheme(theme.theme5Spec ?? THEME5_BASE_SPEC);
  }
  if (theme.source === 'theme5-botanical-video') {
    return buildBotanicalLiquidSpecialTheme();
  }
  if (theme.source === 'theme5-misty-canopy') {
    return buildMistyCanopyLiquidSpecialTheme();
  }
  if (!THEMES_2_ID_SET.has(theme.id)) {
    return null;
  }
  if (theme.appleTheme) {
    const a = theme.appleTheme;
    return {
      id: `lg_${theme.id}` as AppleLiquidGlassTheme['id'],
      index: Math.max(0, (a.id ?? 1) - 1),
      name: theme.name,
      nameHi: theme.nameHi,
      subtitle: theme.tagline,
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
  // Electric Purple (non-Apple theme in Themes-2) mapped cleanly to Liquid Glass tokens
  const exp = theme.exportedTheme;
  const cp = exp?.cardPalette;
  return {
    id: 'lg_tvos_dark_glass',
    index: 0,
    name: theme.name,
    nameHi: theme.nameHi,
    subtitle: theme.tagline,
    bg: theme.previewGradient,
    glow1: exp?.skyStops[2] ?? '#7E22CE',
    glow2: exp?.skyStops[1] ?? '#3B0764',
    cardBg: cp ? `rgba(${cp.cardRgb}, 0.62)` : 'rgba(24, 14, 54, 0.62)',
    cardBorder: cp?.borderColor ?? 'rgba(192, 132, 252, 0.28)',
    nextBg: cp ? `rgba(${cp.nextCardRgb}, 0.72)` : 'rgba(56, 26, 98, 0.72)',
    nextBorder: cp?.nextBorderColor ?? '#F5C518',
    activeBg: 'rgba(16, 185, 129, 0.16)',
    activeBorder: cp?.currentBorderColor ?? 'rgba(47, 230, 161, 0.56)',
    centerBg: cp ? `rgba(${cp.cardRgb}, 0.78)` : 'rgba(20, 11, 46, 0.78)',
    centerBorder: cp?.borderColor ?? 'rgba(192, 132, 252, 0.36)',
    textMain: '#FFFFFF',
    accentGold: cp?.accentColor ?? '#F5C518',
    accentEmerald: '#2FE6A1',
    badgeTextDark: '#0D081D',
    tickerBg: cp ? `rgba(${cp.cardRgb}, 0.88)` : 'rgba(14, 8, 34, 0.88)',
    isLight: false,
  };
}

/**
 * Resolves the Countdown Clock Page and Active Namaz Page designs for any active TV theme.
 * - Themes-3 (Apple Liquid Glass) and Themes-2 use the Liquid Glass circular Countdown Takeover & Sanctuary Active Namaz screen.
 * - Gold Dust ('gold-dust') uses Classic Dust's horological frosted-glass Countdown & Active Namaz pages.
 * - Classic Dust ('classic') uses Gold Dust's original Countdown & Active Namaz pages (with bg-countdown.jpg & bg-namaz.jpg).
 * - All other Themes-1 uploaded themes retain their own respective Countdown & Active Namaz designs unchanged.
 */
export function resolveSpecialPagesThemeConfig(
  theme: TvThemeDefinition
): TvSpecialPagesThemeConfig {
  if (
    (theme.source === 'liquid-glass-pack' && theme.liquidGlassTheme) ||
    THEMES_2_ID_SET.has(theme.id) ||
    theme.source === 'theme5-dynamic' ||
    theme.source === 'theme5-botanical-video' ||
    theme.source === 'theme5-misty-canopy'
  ) {
    return {
      countdownStyle: 'apple-liquid-glass',
      activeNamazStyle: 'apple-liquid-glass',
      specialPagesPackThemeId: null,
      useLegacyPhotoBackdrops: false,
    };
  }
  if (theme.id === 'gold-dust') {
    return {
      countdownStyle: 'pack-horological',
      activeNamazStyle: 'pack-glass',
      specialPagesPackThemeId: 'classic',
      useLegacyPhotoBackdrops: false,
    };
  }
  if (theme.id === 'classic') {
    return {
      countdownStyle: 'gold-dust',
      activeNamazStyle: 'gold-dust',
      specialPagesPackThemeId: null,
      useLegacyPhotoBackdrops: true,
    };
  }
  if (theme.source === 'horizon-dynamic') {
    return {
      countdownStyle: 'pack-horological',
      activeNamazStyle: 'pack-glass',
      specialPagesPackThemeId: null,
      useLegacyPhotoBackdrops: false,
    };
  }
  if (theme.source === 'uploaded-pack' && theme.exportedId) {
    return {
      countdownStyle: 'pack-horological',
      activeNamazStyle: 'pack-glass',
      specialPagesPackThemeId: theme.exportedId,
      useLegacyPhotoBackdrops: false,
    };
  }
  return {
    countdownStyle: 'gold-dust',
    activeNamazStyle: 'gold-dust',
    specialPagesPackThemeId: null,
    useLegacyPhotoBackdrops: true,
  };
}

export interface AmbientCardThemeVariant {
  family: 'theme-2' | 'theme-3' | 'theme-4';
  themeId: TvThemeId;
  themeLabel: string;
  isLight: boolean;
  useAppleWatchDial: boolean;
  showGeometricFiligree: boolean;
  outerRadiusPx: number;
  innerRadiusPx: number;
  backdropFilter: string;
  surfaceBg: string;
  surfaceGradient: string;
  surfaceBorder: string;
  cardShadow: string;
  alertBorder: string;
  alertShadow: string;
  alertBadgeBg: string;
  alertBadgeBorder: string;
  alertBadgeText: string;
  alertBoxBg: string;
  alertBoxBorder: string;
  alertBoxDivider: string;
  alertProgressGradient: string;
  prohibitedBorder: string;
  prohibitedShadow: string;
  prohibitedBadgeBg: string;
  prohibitedBadgeBorder: string;
  prohibitedBadgeText: string;
  prohibitedBoxBg: string;
  prohibitedBoxBorder: string;
  prohibitedBoxDivider: string;
  prohibitedAccent: string;
  prohibitedLabelText: string;
  prohibitedBodyText: string;
  prohibitedProgressGradient: string;
  glowPrimary: string;
  glowSecondary: string;
  textMain: string;
  textMuted: string;
  accentGold: string;
  accentEmerald: string;
  badgeTextDark: string;
  dividerColor: string;
  progressTrackBg: string;
  reflectionBadgeBg: string;
  reflectionBadgeBorder: string;
  reflectionBadgeText: string;
  rightPanelBg: string;
  rightPanelGradient: string;
  rightPanelBorder: string;
  rightPanelShadow: string;
  rightBadgeBg: string;
  rightBadgeBorder: string;
  rightBadgeText: string;
  subBoxBg: string;
  subBoxBorder: string;
  subBoxHighlightBorder: string;
  controlBg: string;
  controlBorder: string;
  dotInactiveBg: string;
  reflectionBadgeShadow?: string;
  alertBadgeShadow?: string;
  prohibitedBadgeShadow?: string;
  rightBadgeShadow?: string;
}

const HORIZON_ALERT_PROGRESS_GRADIENTS: Record<MasjidHorizonVariant, string> = {
  fajr: 'linear-gradient(90deg, #4F46E5 0%, #7CD0FF 100%)',
  dhuhr: 'linear-gradient(90deg, #D97706 0%, #FEF08A 100%)',
  asr: 'linear-gradient(90deg, #EA580C 0%, #FFD88A 100%)',
  maghrib: 'linear-gradient(90deg, #E11D48 0%, #FFB888 100%)',
  isha: 'linear-gradient(90deg, #0284C7 0%, #7DD9FF 100%)',
};

/**
 * Resolves theme-consistent styling for the Ambient Card, Time Alert Card, and Prohibited Prayer Time Card.
 * - Returns null for all 12 Themes-1 themes so Theme-1 remains 100% unchanged.
 * - Returns Theme-2 styling for all 19 Themes-2 themes (Electric Purple + 18 Apple TV themes).
 * - Returns Theme-3 Apple Liquid Glass 3D depth styling for all 18 Themes-3 themes.
 * - Returns Theme-4 Masjid Horizon Dynamic 5-phase sapphire frosted glass styling for Masjid Horizon Dynamic.
 */
export function resolveAmbientCardThemeStyle(
  theme: TvThemeDefinition,
  horizonSpecOverride?: MasjidHorizonSpec | null
): AmbientCardThemeVariant | null {
  const isTheme5 = theme.source === 'theme5-dynamic';
  const isTheme5Botanical = theme.source === 'theme5-botanical-video';
  const isTheme5MistyCanopy = theme.source === 'theme5-misty-canopy';
  const isTheme4 = theme.source === 'horizon-dynamic';
  const isTheme3 = theme.source === 'liquid-glass-pack' && Boolean(theme.liquidGlassTheme);
  const isTheme2 = THEMES_2_ID_SET.has(theme.id);
  if (!isTheme5 && !isTheme5Botanical && !isTheme5MistyCanopy && !isTheme4 && !isTheme3 && !isTheme2) {
    return null;
  }

  // Theme-5: Misty Canopy (smoked pine frosted glass + misty mint + sunlit gold)
  if (isTheme5MistyCanopy) {
    return buildMistyCanopyAmbientVariant(theme.id, theme.name);
  }

  // Theme-5: Botanical Velvet (smoked obsidian forest glass + champagne gold + petal rose + sage mint)
  if (isTheme5Botanical) {
    const bv = BOTANICAL_VELVET_PALETTE;
    return {
      family: 'theme-2',
      themeId: theme.id,
      themeLabel: theme.name,
      isLight: false,
      useAppleWatchDial: false,
      showGeometricFiligree: false,
      outerRadiusPx: 18,
      innerRadiusPx: 14,
      backdropFilter: bv.backdropFilter,
      surfaceBg: bv.cardBg,
      surfaceGradient: bv.cardSurfaceGradient,
      surfaceBorder: bv.cardBorder,
      cardShadow: bv.cardShadow,
      alertBorder: bv.nextCardBorder,
      alertShadow: bv.nextCardShadow,
      alertBadgeBg: 'rgba(245, 210, 168, 0.16)',
      alertBadgeBorder: bv.nextCardBorder,
      alertBadgeText: bv.accentChampagne,
      alertBoxBg: 'rgba(5, 13, 10, 0.72)',
      alertBoxBorder: 'rgba(245, 210, 168, 0.34)',
      alertBoxDivider: 'rgba(245, 210, 168, 0.20)',
      alertProgressGradient: `linear-gradient(90deg, ${bv.accentPetalRose} 0%, ${bv.accentChampagne} 55%, ${bv.accentSageMint} 100%)`,
      prohibitedBorder: 'rgba(251, 113, 133, 0.68)',
      prohibitedShadow:
        '0 18px 42px -6px rgba(0, 0, 0, 0.62), 0 0 26px rgba(244, 63, 94, 0.22), inset 0 1px 0 rgba(253, 164, 175, 0.24)',
      prohibitedBadgeBg: 'rgba(159, 18, 57, 0.44)',
      prohibitedBadgeBorder: 'rgba(251, 113, 133, 0.72)',
      prohibitedBadgeText: '#FECDD3',
      prohibitedBoxBg: 'rgba(69, 10, 26, 0.48)',
      prohibitedBoxBorder: 'rgba(251, 113, 133, 0.46)',
      prohibitedBoxDivider: 'rgba(251, 113, 133, 0.26)',
      prohibitedAccent: '#FB7185',
      prohibitedLabelText: '#FECDD3',
      prohibitedBodyText: '#FFE4E6',
      prohibitedProgressGradient: `linear-gradient(90deg, #F43F5E 0%, ${bv.accentChampagne} 100%)`,
      glowPrimary: bv.accentPetalRose,
      glowSecondary: bv.accentSageMint,
      textMain: bv.textMain,
      textMuted: bv.textMuted,
      accentGold: bv.accentChampagne,
      accentEmerald: bv.accentSageMint,
      badgeTextDark: bv.badgeDarkText,
      dividerColor: 'rgba(245, 210, 168, 0.20)',
      progressTrackBg: 'rgba(255, 248, 240, 0.14)',
      reflectionBadgeBg: 'rgba(110, 231, 183, 0.14)',
      reflectionBadgeBorder: bv.currentCardBorder,
      reflectionBadgeText: bv.accentSageMint,
      rightPanelBg: bv.nextCardBg,
      rightPanelGradient: bv.nextCardGradient,
      rightPanelBorder: bv.nextCardBorder,
      rightPanelShadow: bv.nextCardShadow,
      rightBadgeBg: bv.accentChampagne,
      rightBadgeBorder: bv.accentChampagne,
      rightBadgeText: bv.badgeDarkText,
      subBoxBg: 'rgba(5, 13, 10, 0.74)',
      subBoxBorder: bv.cardBorder,
      subBoxHighlightBorder: bv.nextCardBorder,
      controlBg: 'rgba(5, 13, 10, 0.72)',
      controlBorder: bv.cardBorder,
      dotInactiveBg: 'rgba(255, 248, 240, 0.30)',
    };
  }

  // Theme-4: Masjid Horizon Dynamic (5-phase sapphire frosted glass + luminous hero tile + jewel pills)
  if (isTheme4) {
    const spec = horizonSpecOverride ?? theme.horizonSpec ?? MASJID_HORIZON_VARIANTS.isha;
    const cp = spec.cardPalette;
    const nextBadge = resolveHorizonPrayerBadgeStyle(spec.variant, false);
    const alertProgressGradient = HORIZON_ALERT_PROGRESS_GRADIENTS[spec.variant];

    return {
      family: 'theme-4',
      themeId: theme.id,
      themeLabel: spec.label,
      isLight: false,
      useAppleWatchDial: false,
      showGeometricFiligree: false,
      outerRadiusPx: 14,
      innerRadiusPx: 12,
      backdropFilter: 'blur(12px) saturate(155%)',
      surfaceBg: 'rgba(6, 18, 52, 0.14)',
      surfaceGradient: spec.glassBackground,
      surfaceBorder: spec.edgeBorder,
      cardShadow:
        '0 12px 30px rgba(0, 0, 16, 0.44), inset 0 1px 0 rgba(255, 255, 255, 0.20)',
      alertBorder: spec.highlightBorder,
      alertShadow: `0 12px 32px rgba(0, 6, 28, 0.50), 0 0 28px ${cp.nextRingColor}, inset 0 1px 0 rgba(255, 255, 255, 0.26)`,
      alertBadgeBg: nextBadge.background,
      alertBadgeBorder: nextBadge.borderColor,
      alertBadgeText: '#FFFFFF',
      alertBadgeShadow: nextBadge.boxShadow,
      alertBoxBg: `rgba(${cp.cardRgb}, 0.72)`,
      alertBoxBorder: spec.highlightBorder,
      alertBoxDivider: spec.highlightRule,
      alertProgressGradient,
      prohibitedBorder: 'rgba(251, 113, 133, 0.86)',
      prohibitedShadow:
        '0 12px 32px rgba(20, 4, 14, 0.52), 0 0 28px rgba(244, 63, 94, 0.34), inset 0 1px 0 rgba(255, 228, 232, 0.28)',
      prohibitedBadgeBg: 'linear-gradient(135deg, #BE123C 0%, #881337 100%)',
      prohibitedBadgeBorder: '#FDA4AF',
      prohibitedBadgeText: '#FFFFFF',
      prohibitedBadgeShadow:
        '0 4px 14px rgba(190, 18, 60, 0.48), inset 0 1px 0 rgba(255, 255, 255, 0.30)',
      prohibitedBoxBg: 'rgba(69, 10, 26, 0.62)',
      prohibitedBoxBorder: 'rgba(251, 113, 133, 0.58)',
      prohibitedBoxDivider: 'rgba(253, 164, 175, 0.28)',
      prohibitedAccent: '#FDA4AF',
      prohibitedLabelText: '#FFE4E6',
      prohibitedBodyText: '#FFFFFF',
      prohibitedProgressGradient: 'linear-gradient(90deg, #F43F5E 0%, #FB923C 55%, #FDE047 100%)',
      glowPrimary: cp.accentColor,
      glowSecondary: spec.highlightBorder,
      textMain: '#FFFFFF',
      textMuted: spec.highlightTextSoft,
      accentGold: spec.highlightAccent,
      accentEmerald: cp.accentColor,
      badgeTextDark: cp.badgeBg,
      dividerColor: spec.edgeBorder,
      progressTrackBg: 'rgba(255, 255, 255, 0.18)',
      reflectionBadgeBg: nextBadge.background,
      reflectionBadgeBorder: nextBadge.borderColor,
      reflectionBadgeText: '#FFFFFF',
      reflectionBadgeShadow: nextBadge.boxShadow,
      rightPanelBg: 'transparent',
      rightPanelGradient: spec.highlightBackground,
      rightPanelBorder: spec.highlightBorder,
      rightPanelShadow: spec.highlightShadow,
      rightBadgeBg: nextBadge.background,
      rightBadgeBorder: nextBadge.borderColor,
      rightBadgeText: '#FFFFFF',
      rightBadgeShadow: nextBadge.boxShadow,
      subBoxBg: `rgba(${cp.cardRgb}, 0.68)`,
      subBoxBorder: spec.edgeBorder,
      subBoxHighlightBorder: spec.highlightBorder,
      controlBg: `rgba(${cp.cardRgb}, 0.64)`,
      controlBorder: spec.edgeBorder,
      dotInactiveBg: 'rgba(255, 255, 255, 0.34)',
    };
  }

  // Theme-3: Apple tvOS 26 / visionOS Liquid Glass (3D depth, 17px squircle, Apple Watch Dial)
  if (isTheme3 && theme.liquidGlassTheme) {
    const lg = theme.liquidGlassTheme;
    const isLight = Boolean(lg.isLight);
    const prohibitedAccent = isLight ? '#DC2626' : '#FB7185';
    return {
      family: 'theme-3',
      themeId: theme.id,
      themeLabel: lg.name,
      isLight,
      useAppleWatchDial: true,
      showGeometricFiligree: false,
      outerRadiusPx: 17,
      innerRadiusPx: 14,
      backdropFilter: 'blur(24px) saturate(180%)',
      surfaceBg: isLight ? 'rgba(255, 255, 255, 0.92)' : lg.centerBg,
      surfaceGradient: isLight
        ? 'linear-gradient(155deg, rgba(255, 255, 255, 0.78) 0%, rgba(255, 255, 255, 0.16) 48%, rgba(15, 23, 42, 0.03) 100%)'
        : 'linear-gradient(155deg, rgba(255, 255, 255, 0.09) 0%, rgba(255, 255, 255, 0.018) 44%, rgba(0, 0, 0, 0.18) 100%)',
      surfaceBorder: lg.centerBorder,
      cardShadow: isLight
        ? '0 16px 36px -6px rgba(15, 23, 42, 0.14), 0 4px 12px rgba(15, 23, 42, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.96), inset 0 -1px 0 rgba(15, 23, 42, 0.06)'
        : '0 18px 42px -6px rgba(0, 0, 0, 0.56), 0 4px 14px rgba(0, 0, 0, 0.34), inset 0 1px 0 rgba(255, 255, 255, 0.18), inset 0 -1px 0 rgba(0, 0, 0, 0.28)',
      alertBorder: lg.nextBorder,
      alertShadow: isLight
        ? '0 18px 38px -6px rgba(180, 83, 9, 0.18), 0 4px 12px rgba(15, 23, 42, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.96), inset 0 -1px 0 rgba(180, 83, 9, 0.10)'
        : '0 18px 44px -6px rgba(0, 0, 0, 0.58), 0 0 24px rgba(251, 191, 36, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.20), inset 0 -1px 0 rgba(0, 0, 0, 0.30)',
      alertBadgeBg: isLight ? 'rgba(217, 119, 6, 0.14)' : 'rgba(255, 255, 255, 0.08)',
      alertBadgeBorder: lg.nextBorder,
      alertBadgeText: lg.accentGold,
      alertBoxBg: lg.cardBg,
      alertBoxBorder: lg.centerBorder,
      alertBoxDivider: isLight ? 'rgba(15, 23, 42, 0.14)' : 'rgba(255, 255, 255, 0.14)',
      alertProgressGradient: `linear-gradient(90deg, ${lg.accentGold} 0%, ${lg.accentEmerald} 100%)`,
      prohibitedBorder: isLight ? 'rgba(220, 38, 38, 0.58)' : 'rgba(251, 113, 133, 0.62)',
      prohibitedShadow: isLight
        ? '0 18px 38px -6px rgba(220, 38, 38, 0.16), 0 4px 12px rgba(15, 23, 42, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.96), inset 0 -1px 0 rgba(220, 38, 38, 0.12)'
        : '0 18px 44px -6px rgba(0, 0, 0, 0.60), 0 0 26px rgba(244, 63, 94, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.16), inset 0 -1px 0 rgba(0, 0, 0, 0.32)',
      prohibitedBadgeBg: isLight ? 'rgba(220, 38, 38, 0.12)' : 'rgba(159, 18, 57, 0.42)',
      prohibitedBadgeBorder: isLight ? 'rgba(220, 38, 38, 0.48)' : 'rgba(251, 113, 133, 0.68)',
      prohibitedBadgeText: isLight ? '#991B1B' : '#FECDD3',
      prohibitedBoxBg: isLight ? 'rgba(220, 38, 38, 0.07)' : 'rgba(127, 29, 29, 0.34)',
      prohibitedBoxBorder: isLight ? 'rgba(220, 38, 38, 0.34)' : 'rgba(248, 113, 113, 0.44)',
      prohibitedBoxDivider: isLight ? 'rgba(220, 38, 38, 0.22)' : 'rgba(248, 113, 113, 0.28)',
      prohibitedAccent,
      prohibitedLabelText: isLight ? '#B91C1C' : '#FECDD3',
      prohibitedBodyText: isLight ? '#7F1D1D' : '#FFE4E6',
      prohibitedProgressGradient: `linear-gradient(90deg, ${prohibitedAccent} 0%, ${lg.accentGold} 100%)`,
      glowPrimary: lg.glow1 === '#000000' ? lg.accentEmerald : lg.glow1,
      glowSecondary: lg.glow2 === '#000000' ? lg.accentGold : lg.glow2,
      textMain: lg.textMain,
      textMuted: isLight ? 'rgba(17, 24, 39, 0.66)' : 'rgba(248, 250, 252, 0.72)',
      accentGold: lg.accentGold,
      accentEmerald: lg.accentEmerald,
      badgeTextDark: lg.badgeTextDark,
      dividerColor: lg.centerBorder,
      progressTrackBg: isLight ? 'rgba(15, 23, 42, 0.12)' : 'rgba(255, 255, 255, 0.14)',
      reflectionBadgeBg: isLight ? 'rgba(217, 119, 6, 0.12)' : 'rgba(255, 255, 255, 0.08)',
      reflectionBadgeBorder: lg.centerBorder,
      reflectionBadgeText: lg.accentGold,
      rightPanelBg: lg.nextBg,
      rightPanelGradient: isLight
        ? 'linear-gradient(160deg, rgba(255, 255, 255, 0.84) 0%, rgba(255, 255, 255, 0.20) 52%, rgba(180, 83, 9, 0.04) 100%)'
        : 'linear-gradient(160deg, rgba(255, 255, 255, 0.085) 0%, rgba(255, 255, 255, 0.015) 48%, rgba(0, 0, 0, 0.18) 100%)',
      rightPanelBorder: lg.nextBorder,
      rightPanelShadow: isLight
        ? '0 10px 24px -6px rgba(180, 83, 9, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.94)'
        : '0 12px 26px -6px rgba(0, 0, 0, 0.46), inset 0 1px 0 rgba(255, 255, 255, 0.16), inset 0 -1px 0 rgba(0, 0, 0, 0.24)',
      rightBadgeBg: lg.accentGold,
      rightBadgeBorder: lg.nextBorder,
      rightBadgeText: lg.badgeTextDark,
      subBoxBg: lg.cardBg,
      subBoxBorder: lg.cardBorder,
      subBoxHighlightBorder: lg.nextBorder,
      controlBg: isLight ? 'rgba(15, 23, 42, 0.07)' : 'rgba(255, 255, 255, 0.08)',
      controlBorder: lg.cardBorder,
      dotInactiveBg: isLight ? 'rgba(15, 23, 42, 0.22)' : 'rgba(255, 255, 255, 0.28)',
    };
  }

  // Theme-2: 18 Apple TV inspired glass, titanium & OLED themes
  if (theme.appleTheme) {
    const a = theme.appleTheme;
    const isLight = Boolean(a.isLight);
    const prohibitedAccent = isLight ? '#DC2626' : '#FB7185';
    return {
      family: 'theme-2',
      themeId: theme.id,
      themeLabel: a.name,
      isLight,
      useAppleWatchDial: false,
      showGeometricFiligree: false,
      outerRadiusPx: 14,
      innerRadiusPx: 12,
      backdropFilter: 'blur(22px) saturate(165%)',
      surfaceBg: isLight ? 'rgba(255, 255, 255, 0.92)' : a.cardBg,
      surfaceGradient: isLight
        ? 'linear-gradient(155deg, rgba(255, 255, 255, 0.65) 0%, rgba(255, 255, 255, 0.10) 100%)'
        : 'linear-gradient(155deg, rgba(255, 255, 255, 0.06) 0%, rgba(255, 255, 255, 0.0) 50%, rgba(0, 0, 0, 0.10) 100%)',
      surfaceBorder: a.cardBorder,
      cardShadow: isLight
        ? '0 10px 26px rgba(15, 23, 42, 0.10), inset 0 1px 0 rgba(255, 255, 255, 0.85)'
        : '0 10px 28px rgba(0, 0, 0, 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.10)',
      alertBorder: a.nextBorder,
      alertShadow: isLight
        ? '0 12px 28px rgba(180, 83, 9, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.88)'
        : '0 12px 30px rgba(0, 0, 0, 0.48), 0 0 18px rgba(251, 191, 36, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.12)',
      alertBadgeBg: isLight ? 'rgba(217, 119, 6, 0.14)' : 'rgba(255, 255, 255, 0.07)',
      alertBadgeBorder: a.nextBorder,
      alertBadgeText: a.accentGold,
      alertBoxBg: a.centerBg,
      alertBoxBorder: a.centerBorder,
      alertBoxDivider: isLight ? 'rgba(15, 23, 42, 0.14)' : 'rgba(255, 255, 255, 0.14)',
      alertProgressGradient: `linear-gradient(90deg, ${a.nextBorder} 0%, ${a.accentGold} 100%)`,
      prohibitedBorder: isLight ? 'rgba(220, 38, 38, 0.58)' : 'rgba(251, 113, 133, 0.65)',
      prohibitedShadow: isLight
        ? '0 12px 28px rgba(220, 38, 38, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.88)'
        : '0 12px 30px rgba(0, 0, 0, 0.48), 0 0 22px rgba(244, 63, 94, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.10)',
      prohibitedBadgeBg: isLight ? 'rgba(220, 38, 38, 0.12)' : 'rgba(159, 18, 57, 0.44)',
      prohibitedBadgeBorder: isLight ? 'rgba(220, 38, 38, 0.48)' : 'rgba(251, 113, 133, 0.68)',
      prohibitedBadgeText: isLight ? '#991B1B' : '#FECDD3',
      prohibitedBoxBg: isLight ? 'rgba(220, 38, 38, 0.07)' : 'rgba(127, 29, 29, 0.34)',
      prohibitedBoxBorder: isLight ? 'rgba(220, 38, 38, 0.34)' : 'rgba(248, 113, 113, 0.44)',
      prohibitedBoxDivider: isLight ? 'rgba(220, 38, 38, 0.22)' : 'rgba(248, 113, 113, 0.28)',
      prohibitedAccent,
      prohibitedLabelText: isLight ? '#B91C1C' : '#FECDD3',
      prohibitedBodyText: isLight ? '#7F1D1D' : '#FFE4E6',
      prohibitedProgressGradient: `linear-gradient(90deg, ${prohibitedAccent} 0%, ${a.accentGold} 100%)`,
      glowPrimary: a.glow1 === '#000000' ? a.accentEmerald : a.glow1,
      glowSecondary: a.glow2 === '#000000' ? a.accentGold : a.glow2,
      textMain: a.textMain,
      textMuted: isLight ? 'rgba(17, 24, 39, 0.66)' : 'rgba(248, 250, 252, 0.68)',
      accentGold: a.accentGold,
      accentEmerald: a.accentEmerald,
      badgeTextDark: a.badgeTextDark,
      dividerColor: isLight ? 'rgba(15, 23, 42, 0.14)' : 'rgba(255, 255, 255, 0.14)',
      progressTrackBg: isLight ? 'rgba(15, 23, 42, 0.12)' : 'rgba(255, 255, 255, 0.14)',
      reflectionBadgeBg: isLight ? 'rgba(5, 150, 105, 0.10)' : a.activeBg,
      reflectionBadgeBorder: a.activeBorder,
      reflectionBadgeText: a.accentEmerald,
      rightPanelBg: a.nextBg,
      rightPanelGradient: isLight
        ? 'linear-gradient(155deg, rgba(255, 255, 255, 0.72) 0%, rgba(255, 255, 255, 0.15) 100%)'
        : 'linear-gradient(155deg, rgba(255, 255, 255, 0.06) 0%, rgba(0, 0, 0, 0.12) 100%)',
      rightPanelBorder: a.nextBorder,
      rightPanelShadow: isLight
        ? '0 8px 20px rgba(180, 83, 9, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.88)'
        : '0 8px 22px rgba(0, 0, 0, 0.38), inset 0 1px 0 rgba(255, 255, 255, 0.10)',
      rightBadgeBg: a.nextBorder,
      rightBadgeBorder: a.nextBorder,
      rightBadgeText: a.badgeTextDark,
      subBoxBg: a.cardBg,
      subBoxBorder: a.cardBorder,
      subBoxHighlightBorder: a.nextBorder,
      controlBg: isLight ? 'rgba(15, 23, 42, 0.06)' : 'rgba(255, 255, 255, 0.08)',
      controlBorder: a.cardBorder,
      dotInactiveBg: isLight ? 'rgba(15, 23, 42, 0.22)' : 'rgba(255, 255, 255, 0.28)',
    };
  }

  // Theme-2: Electric Purple (60% Forest Green #1F3D2B, 30% Sand Beige #E8DCC4, 10% Electric Purple #8B5CF6)
  const exp = theme.exportedTheme;
  const cp = exp?.cardPalette;
  const cardRgb = cp?.cardRgb ?? '31, 61, 43';
  const nextRgb = cp?.nextCardRgb ?? '38, 74, 52';
  const sandBeige = '#E8DCC4';
  const electricPurple = cp?.nextBorderColor ?? '#8B5CF6';
  const badgeBg = cp?.badgeBg ?? '#152A1E';

  return {
    family: 'theme-2',
    themeId: theme.id,
    themeLabel: theme.name,
    isLight: false,
    useAppleWatchDial: false,
    showGeometricFiligree: true,
    outerRadiusPx: 14,
    innerRadiusPx: 12,
    backdropFilter: 'blur(22px) saturate(165%)',
    surfaceBg: `rgba(${cardRgb}, 0.78)`,
    surfaceGradient:
      'linear-gradient(155deg, rgba(232, 220, 196, 0.12) 0%, rgba(139, 92, 246, 0.05) 48%, rgba(17, 34, 24, 0.16) 100%)',
    surfaceBorder: cp?.borderColor ?? 'rgba(232, 220, 196, 0.34)',
    cardShadow:
      '0 12px 30px rgba(10, 22, 15, 0.52), 0 0 24px rgba(139, 92, 246, 0.16), inset 0 1px 0 rgba(232, 220, 196, 0.26)',
    alertBorder: electricPurple,
    alertShadow:
      '0 12px 32px rgba(10, 22, 15, 0.56), 0 0 28px rgba(139, 92, 246, 0.32), inset 0 1px 0 rgba(232, 220, 196, 0.30)',
    alertBadgeBg: 'rgba(139, 92, 246, 0.24)',
    alertBadgeBorder: electricPurple,
    alertBadgeText: '#DDD6FE',
    alertBoxBg: 'rgba(21, 42, 30, 0.74)',
    alertBoxBorder: 'rgba(139, 92, 246, 0.50)',
    alertBoxDivider: 'rgba(232, 220, 196, 0.22)',
    alertProgressGradient: 'linear-gradient(90deg, #8B5CF6 0%, #E8DCC4 100%)',
    prohibitedBorder: 'rgba(251, 113, 133, 0.74)',
    prohibitedShadow:
      '0 12px 32px rgba(10, 22, 15, 0.58), 0 0 26px rgba(244, 63, 94, 0.24), inset 0 1px 0 rgba(253, 164, 175, 0.24)',
    prohibitedBadgeBg: 'rgba(159, 18, 57, 0.44)',
    prohibitedBadgeBorder: 'rgba(251, 113, 133, 0.72)',
    prohibitedBadgeText: '#FECDD3',
    prohibitedBoxBg: 'rgba(69, 10, 26, 0.46)',
    prohibitedBoxBorder: 'rgba(251, 113, 133, 0.46)',
    prohibitedBoxDivider: 'rgba(251, 113, 133, 0.26)',
    prohibitedAccent: '#FB7185',
    prohibitedLabelText: '#FECDD3',
    prohibitedBodyText: '#FFE4E6',
    prohibitedProgressGradient: 'linear-gradient(90deg, #F43F5E 0%, #E8DCC4 100%)',
    glowPrimary: electricPurple,
    glowSecondary: sandBeige,
    textMain: '#F8F4EC',
    textMuted: 'rgba(232, 220, 196, 0.76)',
    accentGold: sandBeige,
    accentEmerald: '#C4B5FD',
    badgeTextDark: '#152A1E',
    dividerColor: 'rgba(232, 220, 196, 0.28)',
    progressTrackBg: 'rgba(232, 220, 196, 0.18)',
    reflectionBadgeBg: badgeBg,
    reflectionBadgeBorder: electricPurple,
    reflectionBadgeText: '#DDD6FE',
    rightPanelBg: `rgba(${nextRgb}, 0.88)`,
    rightPanelGradient:
      'linear-gradient(155deg, rgba(139, 92, 246, 0.14) 0%, rgba(232, 220, 196, 0.05) 55%, rgba(17, 34, 24, 0.18) 100%)',
    rightPanelBorder: electricPurple,
    rightPanelShadow:
      '0 10px 26px rgba(10, 22, 15, 0.46), 0 0 22px rgba(139, 92, 246, 0.26), inset 0 1px 0 rgba(232, 220, 196, 0.24)',
    rightBadgeBg: electricPurple,
    rightBadgeBorder: electricPurple,
    rightBadgeText: '#FFFFFF',
    subBoxBg: badgeBg,
    subBoxBorder: 'rgba(232, 220, 196, 0.28)',
    subBoxHighlightBorder: electricPurple,
    controlBg: badgeBg,
    controlBorder: 'rgba(232, 220, 196, 0.30)',
    dotInactiveBg: 'rgba(232, 220, 196, 0.32)',
  };
}

export interface LocalTvThemeOverride {
  tvTheme: TvThemeId;
  tvThemeOptions: TvThemeOptions;
  updatedAt: number;
  /** Remote cloud snapshot timestamp active when this TV theme was selected (immune to clock skew). */
  baseRemoteUpdatedAt?: number;
  /** Remote cloud theme active when this TV theme was selected. */
  baseRemoteTheme?: TvThemeId | null;
}

export const LOCAL_TV_THEME_INFLIGHT_GRACE_MS = 15_000;

/**
 * Returns true only when an incoming raw Firestore/server payload explicitly specifies
 * a valid TV theme (`ui.tvTheme` or top-level `tvTheme`). Legacy/mobile payloads that
 * omit `ui.tvTheme` must NOT be mistaken for an explicit switch back to Gold Dust.
 */
export function hasExplicitTvThemeInRawSchema(raw: unknown): boolean {
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.tvTheme === 'string' && isValidTvThemeId(obj.tvTheme.trim())) {
    return true;
  }
  const ui = obj.ui;
  if (ui && typeof ui === 'object') {
    const uiTheme = (ui as Record<string, unknown>).tvTheme;
    if (typeof uiTheme === 'string' && isValidTvThemeId(uiTheme.trim())) {
      return true;
    }
  }
  return false;
}

/**
 * Reconciles an incoming remote Firestore/relay config's TV theme with an explicit
 * local theme selection made on the TV (e.g., selecting Classic Dust in the APK).
 * Prevents missing remote ui.tvTheme fields, stale remote snapshots, extreme TV-vs-cloud
 * clock skew, or Mobile Admin prayer-time edits (carrying an unchanged older tvTheme)
 * from reverting the user's chosen TV theme back to Gold Dust, while still allowing an
 * intentional remote theme change by another admin to apply.
 */
export function reconcileRemoteTvTheme(params: {
  remoteTheme: unknown;
  remoteOptions: unknown;
  remoteUpdatedAt: number;
  previousRemoteTheme: TvThemeId | null;
  localOverride: LocalTvThemeOverride | null;
  canSyncTvToCloud: boolean;
  remoteHasExplicitTheme?: boolean;
  nowMs?: number;
}): {
  tvTheme: TvThemeId;
  tvThemeOptions: TvThemeOptions;
  keepLocalOverride: boolean;
} {
  const remoteTheme = normalizeTvThemeId(params.remoteTheme);
  const remoteOptions = normalizeTvThemeOptions(params.remoteOptions);
  const local = params.localOverride;
  if (!local) {
    return {
      tvTheme: remoteTheme,
      tvThemeOptions: remoteOptions,
      keepLocalOverride: false,
    };
  }

  const localTheme = normalizeTvThemeId(local.tvTheme);
  const localOptions = normalizeTvThemeOptions(local.tvThemeOptions);

  // If the remote cloud document does not even contain an explicit ui.tvTheme field
  // (e.g. legacy/mobile payload parsed into default 'gold-dust'), NEVER overwrite local selection.
  if (params.remoteHasExplicitTheme === false) {
    return {
      tvTheme: localTheme,
      tvThemeOptions: localOptions,
      keepLocalOverride: true,
    };
  }

  const optionsMatch =
    localOptions.weatherEffectsEnabled === remoteOptions.weatherEffectsEnabled &&
    localOptions.weatherConditionMode === remoteOptions.weatherConditionMode &&
    localOptions.particleMode === remoteOptions.particleMode &&
    localOptions.autoTimeTheme === remoteOptions.autoTimeTheme &&
    localOptions.cardOpacity === remoteOptions.cardOpacity &&
    localOptions.clockStyle === remoteOptions.clockStyle &&
    localOptions.appleDialStyle === remoteOptions.appleDialStyle &&
    (localOptions.horizonPhaseOverride ?? 'auto') === (remoteOptions.horizonPhaseOverride ?? 'auto') &&
    (localOptions.theme5PhaseOverride ?? 'auto') === (remoteOptions.theme5PhaseOverride ?? 'auto');

  if (remoteTheme === localTheme && optionsMatch) {
    return {
      tvTheme: remoteTheme,
      tvThemeOptions: remoteOptions,
      keepLocalOverride: false,
    };
  }

  // Compare against the remote snapshot baseline active when the local theme was selected,
  // making reconciliation immune to device-vs-server clock skew (even months apart).
  const baseRemoteTs =
    typeof local.baseRemoteUpdatedAt === 'number' &&
    Number.isFinite(local.baseRemoteUpdatedAt) &&
    local.baseRemoteUpdatedAt > 0
      ? local.baseRemoteUpdatedAt
      : 0;
  const baseRemoteTheme = local.baseRemoteTheme ?? params.previousRemoteTheme;
  const isStrictlyNewerThanBaseline =
    baseRemoteTs > 0
      ? params.remoteUpdatedAt > baseRemoteTs
      : params.remoteUpdatedAt > local.updatedAt;

  const remoteExplicitlyChangedTheme =
    baseRemoteTheme !== null &&
    baseRemoteTheme !== remoteTheme &&
    isStrictlyNewerThanBaseline;

  if (remoteExplicitlyChangedTheme) {
    return {
      tvTheme: remoteTheme,
      tvThemeOptions: remoteOptions,
      keepLocalOverride: false,
    };
  }

  return {
    tvTheme: localTheme,
    tvThemeOptions: localOptions,
    keepLocalOverride: true,
  };
}



