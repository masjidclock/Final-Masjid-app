import type { CardThemePalette, ParticlePalette } from '../types/masjidHorizonTypes';

export type MasjidHorizonVariant = 'isha' | 'fajr' | 'dhuhr' | 'asr' | 'maghrib';
export type MasjidHorizonPhaseOverride = 'auto' | MasjidHorizonVariant;

export const MASJID_HORIZON_VARIANT_ORDER: readonly MasjidHorizonVariant[] = [
  'isha',
  'fajr',
  'dhuhr',
  'asr',
  'maghrib',
] as const;

export interface MasjidHorizonSpec {
  variant: MasjidHorizonVariant;
  label: string;
  hiLabel: string;
  celestialLabel: string;
  skyStops: [string, string, string, string];
  glowStops: [string, string, string];
  glassA: string;
  glassB: string;
  glassBackground: string;
  edgeBorder: string;
  highlightBackground: string;
  highlightBorder: string;
  highlightShadow: string;
  highlightText: string;
  highlightAccent: string;
  highlightTextSoft: string;
  highlightRule: string;
  highlightUsesDarkText: boolean;
  celestialMode: 'moonFull' | 'moonCrescent' | 'sunDhuhr' | 'sunAsr' | 'sunMaghrib';
  showStarsFull: boolean;
  showStarsDim: boolean;
  cardPalette: CardThemePalette;
  particlePalette: ParticlePalette;
}

const SHARED_GLASS_A = 'rgba(30, 76, 146, 0.62)';
const SHARED_GLASS_B = 'rgba(9, 30, 80, 0.74)';
const SHARED_EDGE = 'rgba(110, 165, 255, 0.38)';

const SHARED_PARTICLES_COOL: ParticlePalette = {
  bokehCore: 'rgba(125, 211, 252, 0.34)',
  bokehRim: 'rgba(56, 189, 248, 0.24)',
  bokehGlow: 'rgba(14, 165, 233, 0.08)',
  accentBokehCore: 'rgba(254, 240, 138, 0.28)',
  accentBokehRim: 'rgba(250, 204, 21, 0.18)',
  dustCore: 'rgba(232, 244, 255, 0.94)',
  dustGlow: 'rgba(96, 165, 250, 0.42)',
};

const SHARED_PARTICLES_WARM: ParticlePalette = {
  bokehCore: 'rgba(253, 224, 138, 0.36)',
  bokehRim: 'rgba(245, 158, 11, 0.25)',
  bokehGlow: 'rgba(217, 119, 6, 0.08)',
  accentBokehCore: 'rgba(191, 219, 254, 0.26)',
  accentBokehRim: 'rgba(96, 165, 250, 0.18)',
  dustCore: 'rgba(255, 248, 228, 0.96)',
  dustGlow: 'rgba(245, 158, 11, 0.42)',
};

export const MASJID_HORIZON_VARIANTS: Record<MasjidHorizonVariant, MasjidHorizonSpec> = {
  isha: {
    variant: 'isha',
    label: 'Isha Starlight',
    hiLabel: 'इशा • चांदनी रात',
    celestialLabel: 'Full Moon & 190 Stars',
    skyStops: ['#040a22', '#08194a', '#123a86', '#0a1c3d'],
    glowStops: ['rgba(255, 214, 148, 0.5)', 'rgba(70, 119, 204, 0.25)', 'rgba(30, 70, 160, 0)'],
    glassA: SHARED_GLASS_A,
    glassB: SHARED_GLASS_B,
    glassBackground:
      'linear-gradient(180deg, rgba(255, 255, 255, 0.14) 0%, rgba(255, 255, 255, 0) 26%), linear-gradient(180deg, rgba(30, 76, 146, 0.56) 0%, rgba(9, 30, 80, 0.68) 100%)',
    edgeBorder: SHARED_EDGE,
    highlightBackground:
      'radial-gradient(78% 70% at 50% 54%, rgba(1, 6, 22, 0.94) 0%, rgba(4, 18, 52, 0.74) 56%, rgba(21, 89, 194, 0) 100%), linear-gradient(180deg, rgba(255, 255, 255, 0.18) 0%, rgba(255, 255, 255, 0) 28%), linear-gradient(160deg, #318cf8 0%, #175cc9 52%, #0c3b8c 100%)',
    highlightBorder: '#7DD9FF',
    highlightShadow:
      'inset 0 1px 0 rgba(255, 255, 255, 0.42), inset 0 0 28px rgba(96, 198, 255, 0.36), 0 0 28px rgba(56, 178, 255, 0.48), 0 12px 28px rgba(0, 6, 28, 0.48)',
    highlightText: '#FFFFFF',
    highlightAccent: '#B5EAFF',
    highlightTextSoft: 'rgba(226, 244, 255, 0.94)',
    highlightRule: 'rgba(165, 228, 255, 0.34)',
    highlightUsesDarkText: false,
    celestialMode: 'moonFull',
    showStarsFull: true,
    showStarsDim: false,
    cardPalette: {
      cardRgb: '12, 32, 74',
      nextCardRgb: '12, 42, 92',
      badgeBg: '#092B68',
      borderColor: 'rgba(110, 165, 255, 0.42)',
      currentBorderColor: 'rgba(111, 208, 255, 0.72)',
      nextBorderColor: '#7DD9FF',
      nextRingColor: 'rgba(64, 170, 255, 0.42)',
      accentColor: '#7DD3FC',
      dialCenter: '#FFFFFF',
      dialEdge: '#EAEFF6',
      dialAccent: '#091E50',
    },
    particlePalette: SHARED_PARTICLES_COOL,
  },
  fajr: {
    variant: 'fajr',
    label: 'Fajr Dawn',
    hiLabel: 'फ़ज्र • भोर का आसमान',
    celestialLabel: 'Crescent Moon & Dim Stars',
    skyStops: ['#161033', '#2c2a5c', '#48538f', '#7a8bb3'],
    glowStops: ['rgba(255, 207, 158, 0.45)', 'rgba(143, 124, 203, 0.25)', 'rgba(58, 63, 138, 0)'],
    glassA: SHARED_GLASS_A,
    glassB: SHARED_GLASS_B,
    glassBackground:
      'linear-gradient(180deg, rgba(255, 255, 255, 0.14) 0%, rgba(255, 255, 255, 0) 26%), linear-gradient(180deg, rgba(30, 76, 146, 0.56) 0%, rgba(9, 30, 80, 0.68) 100%)',
    edgeBorder: SHARED_EDGE,
    highlightBackground:
      'radial-gradient(78% 70% at 50% 54%, rgba(3, 6, 28, 0.94) 0%, rgba(12, 22, 68, 0.74) 56%, rgba(36, 77, 179, 0) 100%), linear-gradient(180deg, rgba(255, 255, 255, 0.18) 0%, rgba(255, 255, 255, 0) 28%), linear-gradient(160deg, #4785f0 0%, #2952ba 52%, #172e78 100%)',
    highlightBorder: '#7CD0FF',
    highlightShadow:
      'inset 0 1px 0 rgba(255, 255, 255, 0.40), inset 0 0 28px rgba(110, 185, 255, 0.34), 0 0 28px rgba(86, 165, 255, 0.44), 0 12px 28px rgba(6, 8, 30, 0.48)',
    highlightText: '#FFFFFF',
    highlightAccent: '#C4E0FF',
    highlightTextSoft: 'rgba(230, 238, 255, 0.94)',
    highlightRule: 'rgba(184, 218, 255, 0.34)',
    highlightUsesDarkText: false,
    celestialMode: 'moonCrescent',
    showStarsFull: false,
    showStarsDim: true,
    cardPalette: {
      cardRgb: '14, 30, 74',
      nextCardRgb: '16, 36, 94',
      badgeBg: '#16286B',
      borderColor: 'rgba(130, 176, 255, 0.42)',
      currentBorderColor: 'rgba(111, 208, 255, 0.72)',
      nextBorderColor: '#7CD0FF',
      nextRingColor: 'rgba(64, 170, 255, 0.42)',
      accentColor: '#93C5FD',
      dialCenter: '#FFFFFF',
      dialEdge: '#EDF2F8',
      dialAccent: '#151946',
    },
    particlePalette: SHARED_PARTICLES_COOL,
  },
  dhuhr: {
    variant: 'dhuhr',
    label: 'Dhuhr Midday Gold',
    hiLabel: 'ज़ुहर • नीला आसमान व सुनहरा कार्ड',
    celestialLabel: '12-Ray Sun & Gold Tile',
    skyStops: ['#0f5fb0', '#2f8fe0', '#79c4f2', '#cdeaff'],
    glowStops: ['rgba(255, 246, 216, 0.6)', 'rgba(191, 225, 255, 0.3)', 'rgba(143, 196, 240, 0)'],
    glassA: 'rgba(22, 68, 138, 0.72)',
    glassB: 'rgba(9, 30, 78, 0.84)',
    glassBackground:
      'linear-gradient(180deg, rgba(255, 255, 255, 0.14) 0%, rgba(255, 255, 255, 0) 26%), linear-gradient(180deg, rgba(22, 68, 138, 0.66) 0%, rgba(9, 30, 78, 0.78) 100%)',
    edgeBorder: 'rgba(148, 198, 255, 0.45)',
    highlightBackground:
      'radial-gradient(78% 70% at 50% 54%, rgba(18, 9, 1, 0.94) 0%, rgba(56, 30, 3, 0.72) 56%, rgba(224, 167, 46, 0) 100%), linear-gradient(180deg, rgba(255, 252, 224, 0.24) 0%, rgba(255, 255, 255, 0) 28%), linear-gradient(160deg, #ffe285 0%, #e0a72e 52%, #b57214 100%)',
    highlightBorder: '#FBE094',
    highlightShadow:
      'inset 0 1px 0 rgba(255, 252, 230, 0.68), inset 0 0 24px rgba(255, 230, 148, 0.42), 0 0 30px rgba(255, 194, 48, 0.56), 0 12px 28px rgba(0, 12, 42, 0.42)',
    highlightText: '#FFFFFF',
    highlightAccent: '#FFE899',
    highlightTextSoft: 'rgba(255, 247, 222, 0.94)',
    highlightRule: 'rgba(255, 227, 128, 0.38)',
    highlightUsesDarkText: false,
    celestialMode: 'sunDhuhr',
    showStarsFull: false,
    showStarsDim: false,
    cardPalette: {
      cardRgb: '12, 36, 78',
      nextCardRgb: '68, 40, 6',
      badgeBg: '#7A5008',
      borderColor: 'rgba(148, 198, 255, 0.45)',
      currentBorderColor: 'rgba(125, 211, 252, 0.82)',
      nextBorderColor: '#FBE094',
      nextRingColor: 'rgba(255, 183, 20, 0.46)',
      accentColor: '#FFD65A',
      dialCenter: '#FFFFFF',
      dialEdge: '#EFF6FF',
      dialAccent: '#091E4E',
    },
    particlePalette: SHARED_PARTICLES_WARM,
  },
  asr: {
    variant: 'asr',
    label: 'Asr Golden Afternoon',
    hiLabel: 'अस्र • सुनहरी दोपहर',
    celestialLabel: '8-Ray Amber Sun',
    skyStops: ['#2f5fa0', '#7391c2', '#e3a34a', '#ffdd99'],
    glowStops: ['rgba(255, 230, 176, 0.6)', 'rgba(255, 184, 92, 0.3)', 'rgba(201, 124, 46, 0)'],
    glassA: 'rgba(24, 62, 122, 0.72)',
    glassB: 'rgba(9, 28, 74, 0.82)',
    glassBackground:
      'linear-gradient(180deg, rgba(255, 255, 255, 0.14) 0%, rgba(255, 255, 255, 0) 26%), linear-gradient(180deg, rgba(24, 62, 122, 0.64) 0%, rgba(9, 28, 74, 0.76) 100%)',
    edgeBorder: 'rgba(148, 194, 255, 0.42)',
    highlightBackground:
      'radial-gradient(78% 70% at 50% 54%, rgba(20, 8, 1, 0.94) 0%, rgba(62, 26, 3, 0.72) 56%, rgba(212, 109, 20, 0) 100%), linear-gradient(180deg, rgba(255, 246, 224, 0.20) 0%, rgba(255, 255, 255, 0) 28%), linear-gradient(160deg, #faa83c 0%, #d46d14 52%, #924008 100%)',
    highlightBorder: '#FFD88A',
    highlightShadow:
      'inset 0 1px 0 rgba(255, 245, 218, 0.50), inset 0 0 26px rgba(255, 178, 64, 0.36), 0 0 28px rgba(245, 158, 11, 0.50), 0 12px 28px rgba(18, 8, 2, 0.44)',
    highlightText: '#FFFFFF',
    highlightAccent: '#FFD898',
    highlightTextSoft: 'rgba(255, 242, 220, 0.94)',
    highlightRule: 'rgba(255, 208, 133, 0.36)',
    highlightUsesDarkText: false,
    celestialMode: 'sunAsr',
    showStarsFull: false,
    showStarsDim: false,
    cardPalette: {
      cardRgb: '14, 34, 76',
      nextCardRgb: '64, 28, 4',
      badgeBg: '#8A3E08',
      borderColor: 'rgba(148, 194, 255, 0.42)',
      currentBorderColor: 'rgba(253, 224, 71, 0.72)',
      nextBorderColor: '#FFD88A',
      nextRingColor: 'rgba(255, 150, 20, 0.46)',
      accentColor: '#FDBA74',
      dialCenter: '#FFFFFF',
      dialEdge: '#FEF3C7',
      dialAccent: '#0E2452',
    },
    particlePalette: SHARED_PARTICLES_WARM,
  },
  maghrib: {
    variant: 'maghrib',
    label: 'Maghrib Crimson Sunset',
    hiLabel: 'मग़रिब • संध्या सूर्यास्त',
    celestialLabel: 'Crimson Setting Sun',
    skyStops: ['#3a1240', '#7c2540', '#d1512f', '#ffb15c'],
    glowStops: ['rgba(255, 207, 158, 0.65)', 'rgba(255, 122, 77, 0.35)', 'rgba(193, 67, 47, 0)'],
    glassA: 'rgba(28, 58, 118, 0.72)',
    glassB: 'rgba(10, 24, 68, 0.82)',
    glassBackground:
      'linear-gradient(180deg, rgba(255, 255, 255, 0.14) 0%, rgba(255, 255, 255, 0) 26%), linear-gradient(180deg, rgba(28, 58, 118, 0.64) 0%, rgba(10, 24, 68, 0.76) 100%)',
    edgeBorder: 'rgba(148, 184, 255, 0.4)',
    highlightBackground:
      'radial-gradient(78% 70% at 50% 54%, rgba(20, 3, 7, 0.94) 0%, rgba(62, 12, 18, 0.72) 56%, rgba(199, 53, 48, 0) 100%), linear-gradient(180deg, rgba(255, 240, 232, 0.18) 0%, rgba(255, 255, 255, 0) 28%), linear-gradient(160deg, #f5684d 0%, #c73530 52%, #821b28 100%)',
    highlightBorder: '#FFB888',
    highlightShadow:
      'inset 0 1px 0 rgba(255, 236, 224, 0.46), inset 0 0 26px rgba(255, 108, 68, 0.36), 0 0 28px rgba(244, 86, 56, 0.48), 0 12px 28px rgba(20, 4, 12, 0.46)',
    highlightText: '#FFFFFF',
    highlightAccent: '#FFCCB4',
    highlightTextSoft: 'rgba(255, 240, 234, 0.94)',
    highlightRule: 'rgba(255, 193, 166, 0.36)',
    highlightUsesDarkText: false,
    celestialMode: 'sunMaghrib',
    showStarsFull: false,
    showStarsDim: false,
    cardPalette: {
      cardRgb: '16, 30, 72',
      nextCardRgb: '64, 16, 20',
      badgeBg: '#7A1D24',
      borderColor: 'rgba(148, 184, 255, 0.40)',
      currentBorderColor: 'rgba(251, 146, 60, 0.76)',
      nextBorderColor: '#FFB888',
      nextRingColor: 'rgba(255, 90, 40, 0.46)',
      accentColor: '#FDBA74',
      dialCenter: '#FFFFFF',
      dialEdge: '#FFE4E6',
      dialAccent: '#2B1035',
    },
    particlePalette: SHARED_PARTICLES_WARM,
  },
};

export function resolveMasjidHorizonVariant(params: {
  nextPrayerEn?: string;
  isFriday?: boolean;
  override?: MasjidHorizonPhaseOverride;
}): MasjidHorizonVariant {
  if (params.override && params.override !== 'auto') {
    return params.override;
  }
  const normalized = (params.nextPrayerEn || '').trim().toLowerCase();
  if (normalized === 'fajr') return 'fajr';
  if (normalized === 'dhuhr' || normalized === 'jumuah' || normalized === "jumu'ah") {
    return 'dhuhr';
  }
  if (normalized === 'asr') return 'asr';
  if (normalized === 'maghrib') return 'maghrib';
  if (normalized === 'isha') return 'isha';
  return params.isFriday ? 'dhuhr' : 'isha';
}

export function getMasjidHorizonSpec(variant: MasjidHorizonVariant): MasjidHorizonSpec {
  return MASJID_HORIZON_VARIANTS[variant] || MASJID_HORIZON_VARIANTS.isha;
}

export function getNextHorizonPhase(current: MasjidHorizonVariant): MasjidHorizonVariant {
  const idx = MASJID_HORIZON_VARIANT_ORDER.indexOf(current);
  if (idx === -1) return MASJID_HORIZON_VARIANT_ORDER[0];
  return MASJID_HORIZON_VARIANT_ORDER[(idx + 1) % MASJID_HORIZON_VARIANT_ORDER.length];
}
