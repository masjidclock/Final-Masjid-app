import type { AppleLiquidGlassTheme } from '../themes/appleThemes';
import type { TvThemeDustPalette } from './tvThemes';

export const BOTANICAL_VIDEO_SRC: string = '';
export const BOTANICAL_COUNTDOWN_VIDEO_SRC: string = '';
export const BOTANICAL_VIDEO_NATIVE_WIDTH = 1280;
export const BOTANICAL_VIDEO_NATIVE_HEIGHT = 720;
/** Native 1.0x playback — ultra-slow, soft, gentle seamless ping-pong loops (4.5x slowed meadow / 2.8x slowed cherry blossom, 30fps CFR Main@L3.1, zero B-frames, ref=1) are pre-rendered into the MP4s for zero-lag Android TV hardware decoding. */
export const BOTANICAL_VIDEO_PLAYBACK_RATE = 1;

/** Twilight blossom-and-sky fallback gradient kept beneath the countdown video plane while loading or if decoding is blocked. */
export const BOTANICAL_COUNTDOWN_FALLBACK_GRADIENT =
  'radial-gradient(circle at 22% 28%, rgba(244, 169, 192, 0.34) 0%, transparent 42%), radial-gradient(circle at 76% 64%, rgba(249, 168, 212, 0.24) 0%, transparent 38%), linear-gradient(160deg, #0D2234 0%, #16364D 48%, #0A141E 100%)';

/** Single-pass darkened atmospheric scrim ensuring crisp white-text & lime-ring contrast over the bright blue sky cherry blossom countdown video. */
export const COMBINED_BOTANICAL_COUNTDOWN_SCRIM_BG = [
  'radial-gradient(circle at 50% 50%, rgba(5, 11, 18, 0.44) 0%, rgba(4, 9, 15, 0.32) 42%, rgba(3, 7, 12, 0.62) 100%)',
  'linear-gradient(180deg, rgba(4, 9, 16, 0.64) 0%, rgba(5, 12, 20, 0.24) 24%, rgba(5, 12, 20, 0.28) 76%, rgba(3, 7, 12, 0.68) 100%)',
  'radial-gradient(circle at 18% 20%, rgba(244, 169, 192, 0.12) 0%, transparent 36%)',
].join(', ');

export const BOTANICAL_STAGE_WIDTH = 960;
export const BOTANICAL_STAGE_HEIGHT = 540;

/**
 * Pure palette tokens for the Theme-5 "Botanical Velvet" 16:9 video theme.
 * Derived directly from the nocturnal cosmos meadow video:
 *  - 60% deep obsidian forest emerald ground
 *  - 30% smoked botanical frosted glass surfaces
 *  - 10% warm champagne-blush gold, garden sage/mint, and whisper-soft rose petal highlight
 */
export const BOTANICAL_VELVET_PALETTE = {
  obsidianBg: '#050C09',
  deepForest: '#07140F',
  cardRgb: '8, 13, 10',
  nextCardRgb: '13, 22, 8',
  cardBg: 'rgba(8, 13, 10, 0.64)',
  cardBgFallback: 'rgba(8, 13, 10, 0.80)',
  cardBorder: 'rgba(255, 255, 255, 0.18)',
  cardShadow:
    '0 18px 40px -10px rgba(0, 0, 0, 0.66), inset 0 1px 0 rgba(255, 255, 255, 0.16), inset 0 -1px 0 rgba(0, 0, 0, 0.34)',
  cardSurfaceGradient:
    'linear-gradient(155deg, rgba(255, 255, 255, 0.065) 0%, rgba(139, 201, 30, 0.025) 44%, rgba(2, 7, 5, 0.28) 100%)',
  nextCardBg: 'rgba(13, 22, 8, 0.70)',
  nextCardBorder: '#8BC91E',
  nextCardRing: 'rgba(139, 201, 30, 0.24)',
  nextCardShadow:
    '0 20px 44px -8px rgba(0, 0, 0, 0.72), 0 0 26px rgba(139, 201, 30, 0.24), inset 0 1px 0 rgba(210, 255, 140, 0.26), inset 0 -1px 0 rgba(0, 0, 0, 0.34)',
  nextCardGradient:
    'radial-gradient(130% 90% at 50% 0%, rgba(139, 201, 30, 0.18) 0%, rgba(41, 186, 134, 0.06) 46%, rgba(5, 13, 10, 0.26) 100%)',
  currentCardBg: 'rgba(6, 20, 14, 0.66)',
  currentCardBorder: 'rgba(41, 186, 134, 0.74)',
  currentCardShadow:
    '0 18px 40px -8px rgba(0, 0, 0, 0.66), 0 0 22px rgba(41, 186, 134, 0.16), inset 0 1px 0 rgba(167, 243, 208, 0.24), inset 0 -1px 0 rgba(0, 0, 0, 0.30)',
  currentCardGradient:
    'linear-gradient(160deg, rgba(41, 186, 134, 0.12) 0%, rgba(255, 255, 255, 0.025) 48%, rgba(2, 7, 5, 0.26) 100%)',
  centerWingBg: 'rgba(8, 13, 10, 0.68)',
  centerWingBorder: 'rgba(255, 255, 255, 0.18)',
  tickerBg: 'rgba(6, 11, 8, 0.80)',
  tickerBorder: 'rgba(139, 201, 30, 0.36)',
  badgeDarkText: '#0A1405',
  textMain: '#FFFFFF',
  textMuted: 'rgba(232, 238, 228, 0.80)',
  accentChampagne: '#F7AA03',
  accentAmber: '#F7AA03',
  accentLime: '#8BC91E',
  accentLimeDate: '#7EA83E',
  accentHijri: '#F7BE3B',
  accentPetalRose: '#83AE42',
  accentSageMint: '#29BA86',
  accentMarigold: '#FBAE06',
  countdownProgressRing: '#52FF00',
  countdownProgressRingEnd: '#F6FF00',
  scrimBase:
    'radial-gradient(ellipse 92% 84% at 50% 48%, rgba(5, 12, 9, 0.10) 0%, rgba(5, 12, 9, 0.34) 62%, rgba(3, 8, 6, 0.64) 100%)',
  scrimVertical:
    'linear-gradient(180deg, rgba(4, 10, 8, 0.56) 0%, rgba(4, 10, 8, 0.10) 22%, rgba(4, 10, 8, 0.10) 74%, rgba(3, 8, 6, 0.62) 100%)',
  previewGradient:
    'radial-gradient(circle at 18% 24%, rgba(244, 114, 182, 0.34) 0%, transparent 26%), radial-gradient(circle at 78% 28%, rgba(251, 146, 60, 0.28) 0%, transparent 22%), radial-gradient(circle at 64% 74%, rgba(167, 139, 250, 0.28) 0%, transparent 24%), radial-gradient(circle at 30% 78%, rgba(248, 113, 113, 0.24) 0%, transparent 22%), linear-gradient(160deg, #040B08 0%, #091811 52%, #040A07 100%)',
  backdropFilter: 'blur(10px) saturate(132%)',
  backdropFilterWing: 'blur(12px) saturate(135%)',
  frameFiligreeColor: 'rgba(139, 201, 30, 0.26)',
} as const;

export const BOTANICAL_VELVET_DUST: TvThemeDustPalette = {
  bokehCoreRgb: '247, 170, 3',
  bokehMidRgb: '139, 201, 30',
  bokehOuterRgb: '41, 186, 134',
  accentBokehCoreRgb: '255, 232, 168',
  accentBokehMidRgb: '247, 170, 3',
  accentBokehOuterRgb: '139, 201, 30',
  moteCoreRgb: '255, 250, 235',
  moteMidRgb: '139, 201, 30',
  moteOuterRgb: '41, 186, 134',
  alphaMultiplier: 0.72,
};

/**
 * Computes exact CSS dimensions for rotating a portrait 9:16 overhead video
 * by 90 degrees so it seamlessly fills any 16:9 container with zero black bars
 * and zero aspect-ratio distortion.
 *
 * For a 16:9 container (W x H):
 *   pre-rotation width  = H / W = 9/16 = 56.25%
 *   pre-rotation height = W / H = 16/9 = 177.7778%
 * After rotating 90deg around center:
 *   visual width  = pre-rotation height * H = (W/H)*H = W (100% exact)
 *   visual height = pre-rotation width  * W = (H/W)*W = H (100% exact)
 */
export function resolveBotanicalVideoRotationGeometry(
  nativeWidth = BOTANICAL_VIDEO_NATIVE_WIDTH,
  nativeHeight = BOTANICAL_VIDEO_NATIVE_HEIGHT,
  stageWidth = BOTANICAL_STAGE_WIDTH,
  stageHeight = BOTANICAL_STAGE_HEIGHT
): {
  rotateDeg: number;
  widthPercent: number;
  heightPercent: number;
  baseScale: number;
  visualAspectAfterRotation: number;
  stageAspect: number;
} {
  const isPortrait = nativeHeight > nativeWidth;
  const rotateDeg = isPortrait ? 90 : 0;
  const visualAspectAfterRotation = isPortrait
    ? nativeHeight / nativeWidth
    : nativeWidth / nativeHeight;
  const stageAspect = stageWidth / stageHeight;

  const widthPercent = isPortrait ? (stageHeight / stageWidth) * 100 : 100;
  const heightPercent = isPortrait ? (stageWidth / stageHeight) * 100 : 100;

  // Guard against tiny aspect mismatches + leave generous edge bleed for gentle breathing zoom
  const fitRatio = Math.max(
    stageAspect / visualAspectAfterRotation,
    visualAspectAfterRotation / stageAspect,
    1
  );
  const baseScale = Number((fitRatio * 1.05).toFixed(4));

  return {
    rotateDeg,
    widthPercent: Number(widthPercent.toFixed(4)),
    heightPercent: Number(heightPercent.toFixed(4)),
    baseScale,
    visualAspectAfterRotation: Number(visualAspectAfterRotation.toFixed(4)),
    stageAspect: Number(stageAspect.toFixed(4)),
  };
}

export interface BotanicalDewMote {
  id: string;
  leftPct: number;
  topPct: number;
  sizePx: number;
  color: string;
  opacity: number;
  durationSec: number;
  delaySec: number;
}

/** Deterministic ambient dewlight motes — slow, soft, gentle GPU compositor motion. */
export const BOTANICAL_DEW_MOTES: readonly BotanicalDewMote[] = [
  { id: 'm1', leftPct: 8, topPct: 22, sizePx: 3, color: '#F7AA03', opacity: 0.28, durationSec: 52, delaySec: -4 },
  { id: 'm2', leftPct: 16, topPct: 68, sizePx: 2.5, color: '#8BC91E', opacity: 0.24, durationSec: 62, delaySec: -14 },
  { id: 'm3', leftPct: 26, topPct: 14, sizePx: 2, color: '#29BA86', opacity: 0.24, durationSec: 56, delaySec: -9 },
  { id: 'm4', leftPct: 34, topPct: 84, sizePx: 3.5, color: '#F7AA03', opacity: 0.20, durationSec: 70, delaySec: -20 },
  { id: 'm5', leftPct: 48, topPct: 18, sizePx: 2.5, color: '#FFF6EB', opacity: 0.24, durationSec: 54, delaySec: -11 },
  { id: 'm6', leftPct: 58, topPct: 76, sizePx: 2.5, color: '#8BC91E', opacity: 0.22, durationSec: 66, delaySec: -24 },
  { id: 'm7', leftPct: 67, topPct: 26, sizePx: 3, color: '#F7AA03', opacity: 0.26, durationSec: 58, delaySec: -7 },
  { id: 'm8', leftPct: 76, topPct: 62, sizePx: 2, color: '#29BA86', opacity: 0.22, durationSec: 50, delaySec: -16 },
  { id: 'm9', leftPct: 84, topPct: 16, sizePx: 3, color: '#8BC91E', opacity: 0.24, durationSec: 72, delaySec: -19 },
  { id: 'm10', leftPct: 92, topPct: 48, sizePx: 2.5, color: '#FFF6EB', opacity: 0.22, durationSec: 56, delaySec: -12 },
  { id: 'm11', leftPct: 42, topPct: 46, sizePx: 2, color: '#FBAE06', opacity: 0.18, durationSec: 68, delaySec: -26 },
  { id: 'm12', leftPct: 88, topPct: 82, sizePx: 3, color: '#8BC91E', opacity: 0.20, durationSec: 64, delaySec: -6 },
];

/** Deterministic mini cosmos flower accents used inside the compact Settings preview card. */
export const BOTANICAL_MINI_BLOOMS: ReadonlyArray<{
  cx: number;
  cy: number;
  r: number;
  color: string;
  core: string;
}> = [
  { cx: 28, cy: 20, r: 6.5, color: '#F472B6', core: '#FDE68A' },
  { cx: 64, cy: 66, r: 5.5, color: '#FB7185', core: '#FEF3C7' },
  { cx: 98, cy: 26, r: 5, color: '#FFFFFF', core: '#FBBF24' },
  { cx: 146, cy: 18, r: 6, color: '#FB923C', core: '#FEF08A' },
  { cx: 176, cy: 62, r: 6.5, color: '#A78BFA', core: '#FDE68A' },
  { cx: 208, cy: 30, r: 5.5, color: '#F9A8D4', core: '#FCD34D' },
  { cx: 128, cy: 76, r: 5, color: '#EF4444', core: '#FDE68A' },
  { cx: 42, cy: 48, r: 4, color: '#FACC15', core: '#B45309' },
  { cx: 220, cy: 74, r: 4.5, color: '#C084FC', core: '#FEF3C7' },
];

/**
 * Builds the cohesive Botanical Velvet Liquid Glass theme token object
 * for Countdown Takeover and Active Namaz Sanctuary screens.
 */
export function buildBotanicalLiquidSpecialTheme(): AppleLiquidGlassTheme {
  return {
    id: 'lg_tvos_dark_glass',
    index: 4,
    name: 'Botanical Velvet',
    nameHi: 'बोटैनिकल वेल्वेट',
    subtitle: 'Nocturnal cosmos meadow live video behind smoked botanical glass',
    bg: BOTANICAL_VELVET_PALETTE.previewGradient,
    glow1: '#F4A9C0',
    glow2: '#134E3A',
    cardBg: BOTANICAL_VELVET_PALETTE.cardBg,
    cardBorder: BOTANICAL_VELVET_PALETTE.cardBorder,
    nextBg: BOTANICAL_VELVET_PALETTE.nextCardBg,
    nextBorder: BOTANICAL_VELVET_PALETTE.nextCardBorder,
    activeBg: BOTANICAL_VELVET_PALETTE.currentCardBg,
    activeBorder: BOTANICAL_VELVET_PALETTE.currentCardBorder,
    centerBg: BOTANICAL_VELVET_PALETTE.centerWingBg,
    centerBorder: BOTANICAL_VELVET_PALETTE.centerWingBorder,
    textMain: BOTANICAL_VELVET_PALETTE.textMain,
    accentGold: BOTANICAL_VELVET_PALETTE.accentChampagne,
    accentEmerald: BOTANICAL_VELVET_PALETTE.accentSageMint,
    badgeTextDark: BOTANICAL_VELVET_PALETTE.badgeDarkText,
    tickerBg: BOTANICAL_VELVET_PALETTE.tickerBg,
    isLight: false,
  };
}
