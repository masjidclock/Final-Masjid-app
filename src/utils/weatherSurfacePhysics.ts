/**
 * Pure Card-Interactive Weather Physics & Geometry Engine
 *
 * Powers realistic, theme-safe, Android-TV-optimized interaction between
 * live weather effects (Rain/Storm and Snowfall) and actual MasjidTV card surfaces:
 *  - Rain / Storm: glossy wet glass sheen, beaded surface droplets, slow surface-tension
 *    sliding water runners with glistening trails, and top-edge rain impact micro-splashes.
 *  - Snowfall: gradual snow accumulation along card top edges, wind-swept corners,
 *    circular clock arcs, and stadium capsules that visibly thickens over time,
 *    cleanly frames centered badges, and melts smoothly when weather clears.
 *
 * Strictly zero DOM dependencies so all math is fast, deterministic, and unit-tested.
 */

import type { ActiveWeatherAnimation } from './weatherAnimationLogic';

export type WeatherSurfaceKind =
  | 'header-pill'
  | 'prayer-card'
  | 'side-card'
  | 'center-wing'
  | 'center-clock'
  | 'liquid-capsule'
  | 'ambient-card'
  | 'countdown-card'
  | 'active-namaz-card'
  | 'ticker';

export type WeatherSurfaceShape = 'rounded-rect' | 'circle' | 'stadium-left';

export type WeatherSurfaceMode = 'none' | 'rain' | 'snow';

export interface TrackedCardSurface {
  id: string;
  kind: WeatherSurfaceKind;
  x: number;
  y: number;
  w: number;
  h: number;
  radiusTopLeft: number;
  radiusTopRight: number;
  radiusBottomRight: number;
  radiusBottomLeft: number;
  shape: WeatherSurfaceShape;
  hasTopCenterBadge: boolean;
  badgeWidth: number;
  isHighlighted: boolean;
}

export interface WeatherSurfacePerfBudget {
  canvasWidth: number;
  canvasHeight: number;
  maxFps: number;
  maxTotalDroplets: number;
  dropletsPerPrayerCard: number;
  dropletsPerHeaderPill: number;
  dropletsPerLargeCard: number;
  runnerRatio: number;
  maxSplashes: number;
  maxFlakeImpacts: number;
  snowCacheRedrawDelta: number;
}

export interface CardRainDroplet {
  id: number;
  cardId: string;
  /** Local coordinates inside the card (0..w, 0..h) */
  lx: number;
  ly: number;
  /** Base radius in logical 960x540 px */
  r: number;
  /** Current visual radius (swells subtly as rain hits) */
  curR: number;
  /** True if this droplet slowly slides down the glass surface */
  isRunner: boolean;
  /** Current downward speed in logical px/sec */
  vy: number;
  /** Base runner speed when moving */
  baseVy: number;
  /** Seconds remaining in stick-slip surface-tension pause */
  pauseTimer: number;
  /** Seconds remaining in active sliding burst */
  slideTimer: number;
  /** Gentle horizontal meander phase */
  wobblePhase: number;
  /** Length of the glistening wet trail left behind a sliding runner */
  trailLen: number;
  /** Recent trail points (local x offsets along the vertical trail) */
  trailWobble: number;
  /** Visual sprite index (0..3) */
  spriteIdx: number;
  /** Base opacity multiplier */
  alpha: number;
  /** Progressive appear threshold (0..1 wetness) so beads appear organically */
  appearAt: number;
}

export interface CardTopSplash {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
}

export interface CardSnowFlakeImpact {
  x: number;
  y: number;
  r: number;
  age: number;
  maxAge: number;
}

export interface CardSnowDriftProfile {
  cardId: string;
  seed: number;
  /** Corner drift fullness multipliers (0.85..1.35) */
  leftCornerBoost: number;
  rightCornerBoost: number;
  /** Organic harmonic wave parameters for natural wind-sculpted crest */
  waveFreqA: number;
  waveFreqB: number;
  wavePhaseA: number;
  wavePhaseB: number;
  /** Subtle overhang scallop seed */
  overhangPhase: number;
  /** Pre-seeded frosted corner crystal specks in normalized [0..1] card space */
  frostSpecks: Array<{ nx: number; ny: number; r: number; alpha: number }>;
}

export interface SnowDriftContourPoint {
  x: number;
  y: number;
}

export interface SnowDriftContour {
  /** Upper sky-facing snow crest points left-to-right (in logical 960x540 space) */
  topRidge: SnowDriftContourPoint[];
  /** Lower card-hugging overhang edge right-to-left (in logical 960x540 space) */
  bottomEdge: SnowDriftContourPoint[];
  /** Corner wrap depth on left and right sides in px */
  leftWrapPx: number;
  rightWrapPx: number;
  /** Maximum crest height above card top in px */
  maxCrestHeight: number;
}

export interface CircularSnowShoulderTuft {
  x: number;
  y: number;
  rx: number;
  ry: number;
  angleRad: number;
  alpha: number;
}

export interface CircularSnowPowderGrain {
  x: number;
  y: number;
  r: number;
  alpha: number;
}

export interface CircularSnowDriftContour {
  cx: number;
  cy: number;
  radius: number;
  maxThickness: number;
  /** Upper sky-facing puffy snow crest left-to-right */
  outerRidge: SnowDriftContourPoint[];
  /** Soft secondary fluffy highlight ridge inset slightly below the crest */
  highlightRidge: SnowDriftContourPoint[];
  /** Lower rim-draping scalloped overhang right-to-left */
  innerDrape: SnowDriftContourPoint[];
  /** Small organic clinging snow patches along the steeper bezel shoulders */
  shoulderTufts: CircularSnowShoulderTuft[];
  /** Sparkling powdery snow grains scattered across the drift & rim */
  powderGrains: CircularSnowPowderGrain[];
}

export interface WeatherSurfaceSimulationState {
  mode: WeatherSurfaceMode;
  isStorm: boolean;
  isAndroidTv: boolean;
  budget: WeatherSurfacePerfBudget;
  /** Wetness intensity 0..1 (ramps up in rain/storm, dries to 0 when clear) */
  wetness: number;
  /** Snow accumulation depth 0..1 (starts with light dusting, thickens over time, melts to 0 when clear) */
  snowDepth: number;
  /** Total continuous snowfall seconds for telemetry/curve inspection */
  elapsedSnowSec: number;
  /** Internal clock in seconds */
  timeSec: number;
  /** Cooldown accumulator for top-edge rain splashes */
  splashSpawnAcc: number;
  /** Cooldown accumulator for snow landing sparkles */
  flakeImpactAcc: number;
  /** Deterministic PRNG state */
  rngState: number;
  surfaces: TrackedCardSurface[];
  droplets: CardRainDroplet[];
  splashes: CardTopSplash[];
  flakeImpacts: CardSnowFlakeImpact[];
  driftProfiles: Map<string, CardSnowDriftProfile>;
}

/** Deterministic fast LCG PRNG for reproducible tests and zero-jitter layout profiles */
export function nextDeterministicRand(seed: number): { value: number; nextSeed: number } {
  const nextSeed = (Math.imul(seed >>> 0, 1664525) + 1013904223) >>> 0;
  return { value: nextSeed / 4294967296, nextSeed };
}

export function hashSurfaceId(id: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h || 1337;
}

/**
 * Resolve which interactive card-surface weather effect should be active
 * strictly from the unified exclusive weather animation state.
 */
export function resolveWeatherSurfaceMode(
  displayedAnimation: ActiveWeatherAnimation
): WeatherSurfaceMode {
  if (displayedAnimation === 'rain' || displayedAnimation === 'storm') {
    return 'rain';
  }
  if (displayedAnimation === 'snow') {
    return 'snow';
  }
  return 'none';
}

/**
 * Hardware-tuned budgets: crisp full 960x540 on desktop/high-end displays,
 * 720x405 @ 30fps on standard Android TVs (TCL T6C), and lean 576x324 @ 24fps
 * on constrained 4K Android TVs (TCL T6D / eco-smooth tier).
 */
export function getWeatherSurfacePerfBudget(
  isAndroidTv: boolean,
  ecoSmooth = false
): WeatherSurfacePerfBudget {
  if (isAndroidTv && ecoSmooth) {
    return {
      canvasWidth: 576,
      canvasHeight: 324,
      maxFps: 24,
      maxTotalDroplets: 56,
      dropletsPerPrayerCard: 6,
      dropletsPerHeaderPill: 3,
      dropletsPerLargeCard: 10,
      runnerRatio: 0.28,
      maxSplashes: 10,
      maxFlakeImpacts: 10,
      snowCacheRedrawDelta: 0.032,
    };
  }
  if (isAndroidTv) {
    return {
      canvasWidth: 720,
      canvasHeight: 405,
      maxFps: 30,
      maxTotalDroplets: 88,
      dropletsPerPrayerCard: 8,
      dropletsPerHeaderPill: 4,
      dropletsPerLargeCard: 14,
      runnerRatio: 0.32,
      maxSplashes: 16,
      maxFlakeImpacts: 14,
      snowCacheRedrawDelta: 0.022,
    };
  }
  return {
    canvasWidth: 960,
    canvasHeight: 540,
    maxFps: 60,
    maxTotalDroplets: 148,
    dropletsPerPrayerCard: 13,
    dropletsPerHeaderPill: 6,
    dropletsPerLargeCard: 22,
    runnerRatio: 0.34,
    maxSplashes: 28,
    maxFlakeImpacts: 24,
    snowCacheRedrawDelta: 0.014,
  };
}

/**
 * Smoothly advance card wetness (0..1) during rain/storm and evaporate cleanly when rain ends.
 */
export function advanceWetnessLevel(
  current: number,
  rainActive: boolean,
  isStorm: boolean,
  dtSec: number
): number {
  const dt = Math.max(0, Math.min(dtSec, 0.25));
  const clamped = Math.max(0, Math.min(1, current));
  if (rainActive) {
    // Immediate misting kick in the first second, then rich saturation over ~5-6s
    const rate = isStorm ? 0.34 : 0.24;
    const boost = clamped < 0.25 ? 1.55 : 1.0;
    return Math.min(1, clamped + rate * boost * dt);
  }
  // Smooth natural drying when rain stops (~3.2s)
  return Math.max(0, clamped - 0.32 * dt);
}

/**
 * Smoothly advance progressive snow accumulation depth (0..1):
 * - Starts visibly dusting top edges & corners within the first 2-3 seconds (~0.18-0.25).
 * - Continues steadily thickening as snowfall persists (~0.55 at 15s, ~0.82 at 30s, ~0.96+ at 50s).
 * - Melts cleanly back to 0 when snowfall ends or temperature rises above 12°C.
 */
export function advanceSnowAccumulation(
  current: number,
  snowActive: boolean,
  dtSec: number
): number {
  const dt = Math.max(0, Math.min(dtSec, 0.25));
  const clamped = Math.max(0, Math.min(1, current));
  if (snowActive) {
    if (clamped < 0.22) {
      // Early visible light dusting phase (~2.5s to reach 0.22)
      return Math.min(1, clamped + 0.092 * dt);
    }
    // Progressive asymptotic thickening as snowfall continues
    const remaining = 1 - clamped;
    const buildRate = 0.015 + remaining * 0.052;
    return Math.min(1, clamped + buildRate * dt);
  }
  // Gentle melting/evaporation when snowfall stops (~3.2s)
  return Math.max(0, clamped - 0.31 * dt);
}

/**
 * Taper droplet opacity gently over the central text/digit core of cards so
 * prayer names, Athan/Jamaat times, and countdown digits remain effortlessly readable
 * across every theme while rims, top bands, and corners glisten richly.
 */
export function computeReadabilityAlphaFactor(
  normX: number,
  normY: number,
  kind: WeatherSurfaceKind
): number {
  const nx = Math.max(0, Math.min(1, normX));
  const ny = Math.max(0, Math.min(1, normY));

  if (kind === 'ticker') {
    // Keep ticker text lane clear; droplets hug the upper/lower trim
    return ny < 0.28 || ny > 0.78 ? 0.9 : 0.28;
  }

  if (kind === 'header-pill') {
    return ny < 0.26 || nx < 0.14 || nx > 0.86 ? 0.95 : 0.42;
  }

  if (kind === 'center-clock') {
    const dx = nx - 0.5;
    const dy = ny - 0.5;
    const dist = Math.hypot(dx, dy) * 2; // 0 at center, 1 at rim
    return dist > 0.62 ? 0.98 : 0.36 + dist * 0.48;
  }

  if (kind === 'countdown-card') {
    const dx = nx - 0.5;
    const dy = ny - 0.5;
    const dist = Math.hypot(dx, dy) * 2; // 0 at center, 1 at rim
    return dist > 0.64 ? 0.98 : 0.24 + dist * 0.48;
  }

  if (kind === 'ambient-card') {
    // Keep outer vertical rails & hairline top rim glossy while gently protecting the wide
    // center notification badge, enlarged time boxes, and description text
    if (nx < 0.06 || nx > 0.94 || ny < 0.07) {
      return 0.94;
    }
    if (nx >= 0.20 && nx <= 0.78 && ny >= 0.07 && ny <= 0.94) {
      return 0.30;
    }
    return 0.56;
  }

  // Prayer cards, side cards, center wing, active-namaz cards:
  // Full visibility along top 24%, bottom 14%, and outer 16% vertical rails; soft taper in text center
  const nearTop = ny < 0.24;
  const nearBottom = ny > 0.86;
  const nearSide = nx < 0.16 || nx > 0.84;
  if (nearTop || nearBottom || nearSide) {
    return 0.96;
  }

  const dx = Math.abs(nx - 0.5) * 2; // 0 at horizontal center, 1 at edge
  const dy = Math.abs(ny - 0.54) * 2;
  const radial = Math.min(1, Math.hypot(dx * 0.85, dy * 0.85));
  return 0.38 + radial * 0.52;
}

/** Build a deterministic per-card snowdrift personality profile */
export function createSnowDriftProfile(surface: TrackedCardSurface): CardSnowDriftProfile {
  let seed = hashSurfaceId(surface.id);
  const rand = () => {
    const r = nextDeterministicRand(seed);
    seed = r.nextSeed;
    return r.value;
  };

  const speckCount =
    surface.kind === 'ticker'
      ? 10
      : surface.kind === 'header-pill'
      ? 5
      : surface.kind === 'center-wing' || surface.kind === 'liquid-capsule'
      ? 14
      : 10;

  const frostSpecks: CardSnowDriftProfile['frostSpecks'] = [];
  for (let i = 0; i < speckCount; i++) {
    // Cluster frost specks near top corners and top/bottom edges, avoiding center text
    const isCorner = i < Math.ceil(speckCount * 0.65);
    let nx: number;
    let ny: number;
    if (isCorner) {
      const leftSide = i % 2 === 0;
      nx = leftSide ? 0.03 + rand() * 0.22 : 0.75 + rand() * 0.22;
      ny = 0.04 + rand() * 0.26;
    } else {
      nx = 0.08 + rand() * 0.84;
      ny = rand() < 0.72 ? 0.03 + rand() * 0.14 : 0.88 + rand() * 0.09;
    }
    frostSpecks.push({
      nx,
      ny,
      r: 0.8 + rand() * 1.45,
      alpha: 0.35 + rand() * 0.5,
    });
  }

  return {
    cardId: surface.id,
    seed,
    leftCornerBoost: 0.95 + rand() * 0.38,
    rightCornerBoost: 0.95 + rand() * 0.38,
    waveFreqA: 1.5 + rand() * 1.4,
    waveFreqB: 3.1 + rand() * 1.8,
    wavePhaseA: rand() * Math.PI * 2,
    wavePhaseB: rand() * Math.PI * 2,
    overhangPhase: rand() * Math.PI * 2,
    frostSpecks,
  };
}

/**
 * Compute organic, multi-lobe snowdrift contour points along a card's top edge and corners.
 * Smoothly thickens with `depth` (0..1) and parts cleanly around top-center badges
 * (NEXT / CURRENT / RAMADAN) so badge labels remain 100% crisp and readable.
 */
export function buildSnowDriftContour(
  surface: TrackedCardSurface,
  depth: number,
  profile: CardSnowDriftProfile
): SnowDriftContour {
  const d = Math.max(0, Math.min(1, depth));
  const isTicker = surface.kind === 'ticker';
  const isHeaderPill = surface.kind === 'header-pill';
  const isAmbientCard = surface.kind === 'ambient-card';
  const isLarge =
    surface.kind === 'center-wing' ||
    surface.kind === 'liquid-capsule' ||
    isAmbientCard ||
    surface.kind === 'countdown-card' ||
    surface.kind === 'active-namaz-card';

  const baseMaxCrest = isTicker ? 4.4 : isHeaderPill ? 7.6 : isAmbientCard ? 11.4 : isLarge ? 13.5 : 12.2;
  const baseMaxHang = isTicker ? 2.6 : isHeaderPill ? 5.2 : isAmbientCard ? 4.8 : isLarge ? 8.8 : 8.2;

  // Ease-out thickness curve so early snow is gently visible and continuous snowfall builds lush pillows
  const thicknessFactor = Math.pow(d, 0.72);
  const maxCrestHeight = baseMaxCrest * thicknessFactor;
  const maxHangDepth = baseMaxHang * thicknessFactor;

  const segments = Math.max(12, Math.min(34, Math.round(surface.w / 14)));
  const topRidge: SnowDriftContourPoint[] = [];
  const bottomEdge: SnowDriftContourPoint[] = [];

  // For stadium-left (Themes-3 liquid capsule), snow starts gracefully along the curved upper watch shoulder.
  // For center-wing (Themes-1/2), snow starts right where the wing roof emerges from the circular clock bezel.
  const startInset =
    surface.shape === 'stadium-left'
      ? Math.min(surface.h * 0.24, 34)
      : surface.kind === 'center-wing'
      ? Math.min(
          surface.w * 0.45,
          Math.sqrt(Math.max(0, 101 * 101 - Math.pow(surface.h * 0.5, 2))) + 5
        )
      : Math.max(1, surface.radiusTopLeft * 0.22);
  const endInset = Math.max(1, surface.radiusTopRight * 0.22);

  const spanW = Math.max(8, surface.w - startInset - endInset);
  const centerX = surface.x + surface.w * 0.5;
  const badgeHalf = surface.hasTopCenterBadge
    ? Math.max(22, Math.min(surface.w * 0.34, (surface.badgeWidth || 66) * 0.5 + 4))
    : 0;

  for (let i = 0; i <= segments; i++) {
    const u = i / segments; // 0..1 across snow span
    const px = surface.x + startInset + u * spanW;

    // Taper softly right at the outer corners so snow wraps naturally around the border radius
    const edgeTaper = Math.sin(u * Math.PI);
    const smoothEnd = Math.pow(Math.max(0, edgeTaper), 0.38);

    // Wind-swept corner pileup boosts (fuller pillow mounds near left & right corners)
    const leftCornerWeight = Math.exp(-Math.pow((u - 0.12) / 0.17, 2)) * 0.44 * profile.leftCornerBoost;
    const rightCornerWeight = Math.exp(-Math.pow((u - 0.88) / 0.17, 2)) * 0.44 * profile.rightCornerBoost;

    // Multi-harmonic natural drift pillows (organic soft mounds, never flat stripes)
    const wave =
      0.66 +
      0.24 * Math.sin(u * Math.PI * profile.waveFreqA + profile.wavePhaseA) +
      0.16 * Math.cos(u * Math.PI * profile.waveFreqB + profile.wavePhaseB);

    // Smooth dip around top-center badge (NEXT / CURRENT / RAMADAN) so badge stays completely legible
    let badgeCarve = 1;
    if (badgeHalf > 0) {
      const distFromCenter = Math.abs(px - centerX);
      if (distFromCenter < badgeHalf + 12) {
        const norm = Math.min(1, distFromCenter / (badgeHalf + 12));
        // Inside badge span, pinch drift down to a tiny soft shoulder (~10%) so it frames the badge cleanly
        badgeCarve = 0.08 + 0.92 * Math.pow(norm, 2.2);
      }
    }

    // Stadium-left curvature drop on left end
    let roofY = surface.y;
    if (surface.shape === 'stadium-left') {
      const leftR = surface.h * 0.5;
      const localX = px - surface.x;
      if (localX < leftR) {
        const dx = leftR - localX;
        const arcOffset = leftR - Math.sqrt(Math.max(0, leftR * leftR - dx * dx));
        roofY = surface.y + arcOffset;
      }
    }

    const crestH =
      maxCrestHeight *
      smoothEnd *
      (wave + leftCornerWeight + rightCornerWeight) *
      badgeCarve;

    const scallop =
      0.66 +
      0.26 * Math.sin(u * Math.PI * (profile.waveFreqB + 2.2) + profile.overhangPhase) +
      0.14 * Math.cos(u * Math.PI * 5.4 + profile.wavePhaseA);

    const hangH =
      maxHangDepth *
      smoothEnd *
      (scallop + (leftCornerWeight + rightCornerWeight) * 0.65) *
      badgeCarve;

    topRidge.push({ x: px, y: roofY - crestH });
    bottomEdge.push({ x: px, y: roofY + hangH });
  }

  // Reverse bottomEdge so polygon path closes smoothly left->right along topRidge then right->left along bottomEdge
  bottomEdge.reverse();

  return {
    topRidge,
    bottomEdge,
    leftWrapPx: (isTicker ? 2 : isHeaderPill ? 5 : 10) * thicknessFactor * profile.leftCornerBoost,
    rightWrapPx: (isTicker ? 2 : isHeaderPill ? 5 : 10) * thicknessFactor * profile.rightCornerBoost,
    maxCrestHeight,
  };
}

/**
 * Compute natural, gravity-accurate circular snow accumulation resting directly on a dial bezel:
 * - Thickest organic pillow mounds settle across the flatter top crown (11:00–1:00).
 * - Smoothly feathers into the metallic rim along the steeper shoulders (no sharp crescent horns).
 * - Lower edge drapes softly with natural snow scallops instead of a rigid concentric arc.
 * - Includes small clinging shoulder tufts & powdery crystal grains for authentic winter realism.
 */
export function buildCircularSnowDriftContour(
  surface: TrackedCardSurface,
  depth: number,
  profile: CardSnowDriftProfile
): CircularSnowDriftContour {
  const d = Math.max(0, Math.min(1, depth));
  const cx = surface.x + surface.w * 0.5;
  const cy = surface.y + surface.h * 0.5;
  const radius = Math.min(surface.w, surface.h) * 0.5;

  const thicknessPow = Math.pow(d, 0.72);
  const isLargeDial = radius > 140;
  const isCountdownDial = surface.kind === 'countdown-card';
  const radiusScale = Math.min(1.52, Math.max(0.88, radius / 135));
  const maxThickness = (4.2 + 11.2 * thicknessPow) * radiusScale;

  // Natural gravity-supported dome arc (thickest on flatter top crown 10:30-1:30, feathers on steeper slopes)
  const startAng = isLargeDial ? -Math.PI * 0.79 : -Math.PI * 0.81;
  const endAng = isLargeDial ? -Math.PI * 0.21 : -Math.PI * 0.19;
  const steps = isLargeDial ? 56 : 38;

  const outerRidge: SnowDriftContourPoint[] = [];
  const highlightRidge: SnowDriftContourPoint[] = [];
  const innerDrape: SnowDriftContourPoint[] = [];

  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const ang = startAng + u * (endAng - startAng);
    const cosA = Math.cos(ang);
    const sinA = Math.sin(ang);

    // Smooth bell-shaped gravity envelope (zero sharp banana/crescent tips at endpoints)
    const sinU = Math.max(0, Math.sin(u * Math.PI));
    const gravityHold = Math.pow(sinU, 1.24);
    // Natural wind drift asymmetry so left and right drifts never look mirrored/synthetic
    const windBias = 0.86 + 0.24 * Math.sin(u * Math.PI * 1.35 + profile.wavePhaseA);
    // Pronounced multi-harmonic rolling snow pillows along the upper crest
    const mounds = Math.max(
      0.34,
      0.78 +
        0.27 * Math.sin(u * Math.PI * 3.1 + profile.wavePhaseA) +
        0.18 * Math.cos(u * Math.PI * 5.7 + profile.wavePhaseB) +
        0.09 * Math.sin(u * Math.PI * 9.1 + profile.overhangPhase)
    );

    // Real snow piles predominantly UPWARD against gravity (-Y) with gentle outward fullness,
    // creating organic snow hills instead of a concentric rubber ring around the bezel
    const pile = maxThickness * 0.92 * gravityHold * windBias * mounds;
    const baseX = cx + cosA * radius;
    const baseY = cy + sinA * radius;
    const outerX = baseX + cosA * (pile * 0.30);
    const outerY = baseY + sinA * (pile * 0.30) - pile * 0.74;

    if (isCountdownDial) {
      // Countdown dials have a glowing circular progress bar right along the bezel rim:
      // seat the snow base strictly flush along the OUTER bezel perimeter (zero inward cover over progress arc)
      outerRidge.push({ x: outerX, y: outerY });
      innerDrape.push({ x: baseX, y: baseY });
    } else {
      // Analog clocks have no perimeter progress bar, so a gentle organic bezel lip drape looks natural
      const drapeScallop =
        0.58 +
        0.28 * Math.sin(u * Math.PI * 4.3 + profile.overhangPhase) +
        0.16 * Math.cos(u * Math.PI * 7.8 + profile.wavePhaseB);
      const maxDrape = isLargeDial ? Math.min(7.8, maxThickness * 0.36) : Math.min(5.2, maxThickness * 0.38);
      const drapeDepth = maxDrape * Math.pow(sinU, 0.95) * drapeScallop;
      const innerX = baseX - cosA * (drapeDepth * 0.55);
      const innerY = baseY - sinA * (drapeDepth * 0.55) + drapeDepth * 0.52;

      outerRidge.push({ x: outerX, y: outerY });
      innerDrape.push({ x: innerX, y: innerY });
    }

    if (u >= 0.08 && u <= 0.92) {
      const hiPile = pile * 0.62;
      highlightRidge.push({
        x: baseX + cosA * (hiPile * 0.28),
        y: baseY + sinA * (hiPile * 0.28) - hiPile * 0.72,
      });
    }
  }

  innerDrape.reverse();

  // Organic clinging snow tufts & tiny drifted snow patches along the steeper left & right bezel shoulders
  let seed = hashSurfaceId(`${profile.cardId}:circle-tufts`);
  const rand = () => {
    const r = nextDeterministicRand(seed);
    seed = r.nextSeed;
    return r.value;
  };

  const shoulderTufts: CircularSnowShoulderTuft[] = [];
  if (d > 0.14) {
    const tuftAngles = isLargeDial
      ? [-Math.PI * 0.85, -Math.PI * 0.822, -Math.PI * 0.798, -Math.PI * 0.202, -Math.PI * 0.176, -Math.PI * 0.148]
      : [-Math.PI * 0.855, -Math.PI * 0.825, -Math.PI * 0.175, -Math.PI * 0.145];
    for (const baseAng of tuftAngles) {
      const ang = baseAng + (rand() - 0.5) * 0.018;
      const rx = (isLargeDial ? 5.2 + rand() * 5.8 : 3.2 + rand() * 3.0) * (0.55 + 0.45 * thicknessPow);
      const ry = (isLargeDial ? 2.1 + rand() * 1.9 : 1.3 + rand() * 1.2) * (0.55 + 0.45 * thicknessPow);
      // On countdown dials, place tufts strictly on the outer bezel rim so they never overlap the progress bar
      const rPos = isCountdownDial ? radius + ry * 0.78 : radius + ry * 0.12;
      shoulderTufts.push({
        x: cx + Math.cos(ang) * rPos,
        y: cy + Math.sin(ang) * rPos,
        rx,
        ry,
        angleRad: ang + Math.PI * 0.5,
        alpha: Math.min(0.88, (0.42 + rand() * 0.36) * Math.min(1, d * 1.25)),
      });
    }
  }

  // Delicate crystalline snow powder grains & soft snowy micro-specks across crest & rim shoulders
  const grainCount = isLargeDial ? 32 : 16;
  const powderGrains: CircularSnowPowderGrain[] = [];
  for (let i = 0; i < grainCount; i++) {
    const u = 0.02 + rand() * 0.96;
    const ang = startAng + u * (endAng - startAng) + (rand() - 0.5) * 0.10;
    const env = Math.sin(u * Math.PI);
    const upJitter = rand() * maxThickness * 0.78 * env;
    const radialJitter = isCountdownDial ? 0.8 + rand() * 2.4 : (rand() - 0.5) * 3.5;
    const gx = cx + Math.cos(ang) * (radius + radialJitter);
    const gy = cy + Math.sin(ang) * (radius + radialJitter) - upJitter * 0.65;
    powderGrains.push({
      x: gx,
      y: gy,
      r: 0.7 + rand() * 1.35,
      alpha: Math.min(0.92, (0.34 + rand() * 0.54) * Math.min(1, d * 1.3)),
    });
  }

  return {
    cx,
    cy,
    radius,
    maxThickness,
    outerRidge,
    highlightRidge,
    innerDrape,
    shoulderTufts,
    powderGrains,
  };
}

function getDropletQuotaForSurface(
  surface: TrackedCardSurface,
  budget: WeatherSurfacePerfBudget
): number {
  switch (surface.kind) {
    case 'header-pill':
      return budget.dropletsPerHeaderPill;
    case 'ticker':
      return Math.max(4, Math.round(budget.dropletsPerHeaderPill * 1.1));
    case 'countdown-card':
      return Math.round(budget.dropletsPerLargeCard * 1.45);
    case 'center-wing':
    case 'liquid-capsule':
    case 'ambient-card':
    case 'active-namaz-card':
      return budget.dropletsPerLargeCard;
    case 'center-clock':
      return Math.max(7, Math.round(budget.dropletsPerPrayerCard * 0.85));
    case 'side-card':
    case 'prayer-card':
    default:
      return budget.dropletsPerPrayerCard;
  }
}

function createDropletsForSurface(
  surface: TrackedCardSurface,
  quota: number,
  runnerRatio: number,
  startId: number
): CardRainDroplet[] {
  let seed = hashSurfaceId(`${surface.id}:rain`);
  const rand = () => {
    const r = nextDeterministicRand(seed);
    seed = r.nextSeed;
    return r.value;
  };

  const droplets: CardRainDroplet[] = [];
  const wingCarveInset = surface.kind === 'center-wing' ? Math.min(surface.w * 0.35, 104) : 0;
  const padX = Math.min(10, surface.w * 0.08);
  const padY = Math.min(10, surface.h * 0.08);
  const leftMinX = padX + wingCarveInset;
  const usableW = Math.max(6, surface.w - leftMinX - padX);
  const usableH = Math.max(6, surface.h - padY * 2);

  for (let i = 0; i < quota; i++) {
    const isRunner = rand() < runnerRatio && surface.h >= 42;
    let lx: number;
    let ly: number;

    if (surface.shape === 'circle') {
      // Sample inside circular clock glass, weighted slightly toward outer rim & upper hemisphere
      const angle = rand() * Math.PI * 2;
      const radial = 0.25 + Math.sqrt(rand()) * 0.68;
      lx = surface.w * 0.5 + Math.cos(angle) * (surface.w * 0.5) * radial;
      ly = surface.h * 0.5 + Math.sin(angle) * (surface.h * 0.5) * radial;
    } else if (isRunner) {
      // Runners start spread vertically so rain looks alive immediately, slightly biased to sides/upper
      lx = leftMinX + rand() * usableW;
      ly = padY + rand() * usableH * 0.88;
    } else {
      // Static beads bias toward upper 32% & vertical edges where real exposed objects catch more spray
      const edgeBias = rand();
      if (edgeBias < 0.42) {
        lx = leftMinX + rand() * usableW;
        ly = padY + rand() * usableH * 0.34;
      } else if (edgeBias < 0.72) {
        const leftSide = rand() < 0.5;
        lx = leftSide
          ? leftMinX + rand() * usableW * 0.22
          : leftMinX + usableW * (0.78 + rand() * 0.22);
        ly = padY + rand() * usableH;
      } else {
        lx = leftMinX + rand() * usableW;
        ly = padY + rand() * usableH;
      }
    }

    const baseR = isRunner ? 2.85 + rand() * 1.75 : 1.55 + rand() * 1.95;
    const baseVy = isRunner ? 12 + rand() * 21 : 0;

    droplets.push({
      id: startId + i,
      cardId: surface.id,
      lx,
      ly,
      r: baseR,
      curR: baseR,
      isRunner,
      vy: isRunner && rand() < 0.62 ? baseVy : 0,
      baseVy,
      pauseTimer: isRunner ? rand() * 2.0 : 0,
      slideTimer: isRunner ? 1.4 + rand() * 2.8 : 0,
      wobblePhase: rand() * Math.PI * 2,
      trailLen: isRunner ? 12 + rand() * 26 : 0,
      trailWobble: (rand() - 0.5) * 2.1,
      spriteIdx: i % 4,
      alpha: 0.82 + rand() * 0.18,
      appearAt: Math.min(0.84, (i / Math.max(1, quota)) * 0.72 + rand() * 0.12),
    });
  }

  return droplets;
}

export function createSurfaceSimulation(
  isAndroidTv: boolean,
  ecoSmooth = false
): WeatherSurfaceSimulationState {
  const budget = getWeatherSurfacePerfBudget(isAndroidTv, ecoSmooth);
  return {
    mode: 'none',
    isStorm: false,
    isAndroidTv,
    budget,
    wetness: 0,
    snowDepth: 0,
    elapsedSnowSec: 0,
    timeSec: 0,
    splashSpawnAcc: 0,
    flakeImpactAcc: 0,
    rngState: 0x51a7c3d9,
    surfaces: [],
    droplets: [],
    splashes: [],
    flakeImpacts: [],
    driftProfiles: new Map(),
  };
}

/**
 * Synchronize newly measured DOM card surfaces into the simulation without resetting
 * accumulated wetness, snowDepth, or existing per-card droplets whose cardId persists.
 */
export function syncSimulationSurfaces(
  state: WeatherSurfaceSimulationState,
  nextSurfaces: TrackedCardSurface[]
): void {
  state.surfaces = nextSurfaces;
  const nextIds = new Set(nextSurfaces.map((s) => s.id));

  // Keep existing droplets for surviving cards; clamp positions if dimensions changed slightly
  const surfaceMap = new Map(nextSurfaces.map((s) => [s.id, s]));
  const existingCounts = new Map<string, number>();
  const keptDroplets: CardRainDroplet[] = [];

  for (const drop of state.droplets) {
    const surf = surfaceMap.get(drop.cardId);
    if (!surf) continue;
    drop.lx = Math.max(3, Math.min(surf.w - 3, drop.lx));
    drop.ly = Math.max(3, Math.min(surf.h - 3, drop.ly));
    keptDroplets.push(drop);
    existingCounts.set(drop.cardId, (existingCounts.get(drop.cardId) ?? 0) + 1);
  }

  let nextId = keptDroplets.reduce((m, d) => Math.max(m, d.id), 0) + 1;
  for (const surf of nextSurfaces) {
    if (!state.driftProfiles.has(surf.id)) {
      state.driftProfiles.set(surf.id, createSnowDriftProfile(surf));
    }
    if ((existingCounts.get(surf.id) ?? 0) === 0 && keptDroplets.length < state.budget.maxTotalDroplets) {
      const remainingCap = state.budget.maxTotalDroplets - keptDroplets.length;
      const quota = Math.min(remainingCap, getDropletQuotaForSurface(surf, state.budget));
      const created = createDropletsForSurface(surf, quota, state.budget.runnerRatio, nextId);
      nextId += created.length;
      keptDroplets.push(...created);
    }
  }

  // Prune stale drift profiles
  for (const id of Array.from(state.driftProfiles.keys())) {
    if (!nextIds.has(id)) {
      state.driftProfiles.delete(id);
    }
  }

  state.droplets = keptDroplets;
}

/**
 * Advance card weather physics by `dtSec` seconds.
 * Handles rain droplet stick-slip sliding, top-edge splashes, snow accumulation/melting,
 * and landing snowflake puffs.
 */
export function stepSurfaceSimulation(
  state: WeatherSurfaceSimulationState,
  dtSec: number,
  targetMode: WeatherSurfaceMode,
  isStorm: boolean
): void {
  const dt = Math.max(0, Math.min(dtSec, 0.1));
  if (dt === 0) return;

  state.mode = targetMode;
  state.isStorm = isStorm;
  state.timeSec += dt;

  const rainActive = targetMode === 'rain';
  const snowActive = targetMode === 'snow';

  state.wetness = advanceWetnessLevel(state.wetness, rainActive, isStorm, dt);
  state.snowDepth = advanceSnowAccumulation(state.snowDepth, snowActive, dt);
  if (snowActive) {
    state.elapsedSnowSec += dt;
  } else if (state.snowDepth <= 0.001) {
    state.elapsedSnowSec = 0;
  }

  const rand = () => {
    const r = nextDeterministicRand(state.rngState);
    state.rngState = r.nextSeed;
    return r.value;
  };

  const surfaceById = new Map(state.surfaces.map((s) => [s.id, s]));

  // 1. Update rain droplets & sliding runners whenever card wetness is visible
  if (state.wetness > 0.01) {
    const stormMul = isStorm ? 1.38 : 1.0;

    for (let i = 0; i < state.droplets.length; i++) {
      const d = state.droplets[i];
      const surf = surfaceById.get(d.cardId);
      if (!surf) continue;

      if (!d.isRunner) {
        // Gentle breathing/swelling as moisture beads on glass
        const swell = 1 + 0.08 * Math.sin(state.timeSec * 0.7 + d.wobblePhase) * state.wetness;
        d.curR = d.r * swell;
        continue;
      }

      // Gravity runner with authentic stick-slip surface tension
      if (d.pauseTimer > 0) {
        d.pauseTimer -= dt * stormMul;
        d.vy = Math.max(0, d.vy - 42 * dt);
        d.trailLen = Math.max(2, d.trailLen - 9 * dt);
        // Bead swells subtly while gathering water before breaking surface tension
        d.curR = Math.min(d.r * 1.24, d.curR + 0.18 * dt * state.wetness);
        if (d.pauseTimer <= 0) {
          d.slideTimer = 1.1 + rand() * 2.4;
          d.vy = d.baseVy * (0.65 + rand() * 0.55) * stormMul;
        }
      } else {
        d.slideTimer -= dt;
        // Slight gravity acceleration + subtle surface meander
        const targetVy = d.baseVy * (0.85 + (d.curR / 3.4) * 0.45) * stormMul;
        d.vy += (targetVy - d.vy) * Math.min(1, dt * 3.5);
        const dy = d.vy * dt;
        d.ly += dy;
        d.lx += Math.sin(state.timeSec * 2.1 + d.wobblePhase + d.ly * 0.07) * 3.2 * dt;
        const minLx = surf.kind === 'center-wing' ? Math.min(surf.w * 0.35, 104) : 4;
        d.lx = Math.max(minLx, Math.min(surf.w - 4, d.lx));
        d.trailLen = Math.min(44, d.trailLen + dy * 0.85);

        if (d.slideTimer <= 0) {
          d.pauseTimer = 0.65 + rand() * 2.2;
        }
      }

      // Keep circular clock droplets inside circular radius
      if (surf.shape === 'circle') {
        const cx = surf.w * 0.5;
        const cy = surf.h * 0.5;
        const maxR = Math.min(cx, cy) - 5;
        const dist = Math.hypot(d.lx - cx, d.ly - cy);
        if (dist > maxR && d.ly > cy) {
          // Respawn along upper dome of clock glass
          const angle = -Math.PI * (0.18 + rand() * 0.64);
          const spawnR = maxR * (0.28 + rand() * 0.62);
          d.lx = cx + Math.cos(angle) * spawnR;
          d.ly = cy + Math.sin(angle) * spawnR;
          d.trailLen = 0;
          d.pauseTimer = 0.5 + rand() * 1.8;
          d.curR = d.r;
        }
      } else if (d.ly > surf.h - 4) {
        // Dripped off the bottom edge of the card -> respawn organically near upper edge
        const minLx = surf.kind === 'center-wing' ? Math.min(surf.w * 0.35, 104) : 6;
        d.ly = 4 + rand() * Math.min(28, surf.h * 0.25);
        d.lx = minLx + rand() * Math.max(6, surf.w - minLx - 6);
        d.trailLen = 0;
        d.pauseTimer = 0.5 + rand() * 1.9;
        d.curR = d.r;
      }
    }
  }

  // 2. Spawn & integrate top-edge rain impact splashes on cards
  if (rainActive && state.surfaces.length > 0) {
    const spawnInterval = isStorm ? 0.045 : 0.085;
    state.splashSpawnAcc += dt;
    while (
      state.splashSpawnAcc >= spawnInterval &&
      state.splashes.length < state.budget.maxSplashes
    ) {
      state.splashSpawnAcc -= spawnInterval;
      const surf = state.surfaces[Math.floor(rand() * state.surfaces.length)];
      if (!surf || surf.w < 24) continue;
      const inset =
        surf.shape === 'circle'
          ? surf.w * 0.24
          : surf.kind === 'center-wing'
          ? Math.min(surf.w * 0.45, 70)
          : Math.max(6, surf.radiusTopLeft * 0.5);
      const rightInset = surf.shape === 'circle' ? surf.w * 0.24 : Math.max(6, surf.radiusTopRight * 0.5);
      const sx = surf.x + inset + rand() * Math.max(4, surf.w - inset - rightInset);
      let sy = surf.y + 0.5;
      if (surf.shape === 'circle') {
        const r = Math.min(surf.w, surf.h) * 0.5;
        const dx = sx - (surf.x + surf.w * 0.5);
        sy = surf.y + surf.h * 0.5 - Math.sqrt(Math.max(0, r * r - dx * dx)) + 1.5;
      }

      // Launch 2 delicate opposing micro-droplets off the card's top rim
      const dropletsToSpawn = Math.min(2, state.budget.maxSplashes - state.splashes.length);
      for (let k = 0; k < dropletsToSpawn; k++) {
        const dir = k === 0 ? -1 : 1;
        state.splashes.push({
          x: sx,
          y: sy,
          vx: dir * (14 + rand() * 28) + (isStorm ? -10 : -4),
          vy: -(28 + rand() * 34),
          r: 1.25 + rand() * 1.15,
          life: 0,
          maxLife: 0.26 + rand() * 0.22,
        });
      }
    }
  }

  for (let i = state.splashes.length - 1; i >= 0; i--) {
    const sp = state.splashes[i];
    sp.life += dt;
    if (sp.life >= sp.maxLife) {
      state.splashes.splice(i, 1);
      continue;
    }
    sp.vy += 175 * dt; // Gravity pulling micro-splash back down
    sp.x += sp.vx * dt;
    sp.y += sp.vy * dt;
  }

  // 3. Spawn & integrate snowflake landing sparkles along card top edges
  if (snowActive && state.surfaces.length > 0) {
    const impactInterval = 0.11;
    state.flakeImpactAcc += dt;
    while (
      state.flakeImpactAcc >= impactInterval &&
      state.flakeImpacts.length < state.budget.maxFlakeImpacts
    ) {
      state.flakeImpactAcc -= impactInterval;
      const surf = state.surfaces[Math.floor(rand() * state.surfaces.length)];
      if (!surf || surf.w < 24) continue;
      const inset =
        surf.shape === 'circle'
          ? surf.w * 0.22
          : surf.kind === 'center-wing'
          ? Math.min(surf.w * 0.45, 70)
          : Math.max(4, surf.radiusTopLeft * 0.35);
      const rightInset = surf.shape === 'circle' ? surf.w * 0.22 : Math.max(4, surf.radiusTopRight * 0.35);
      const fx = surf.x + inset + rand() * Math.max(4, surf.w - inset - rightInset);
      let fy = surf.y - Math.min(7, state.snowDepth * 5.5) * rand();
      if (surf.shape === 'circle') {
        const r = Math.min(surf.w, surf.h) * 0.5;
        const dx = fx - (surf.x + surf.w * 0.5);
        const arcY = surf.y + surf.h * 0.5 - Math.sqrt(Math.max(0, r * r - dx * dx));
        fy = arcY - Math.min(8, state.snowDepth * 6.5) * rand();
      }
      state.flakeImpacts.push({
        x: fx,
        y: fy,
        r: 1.4 + rand() * 2.1,
        age: 0,
        maxAge: 0.55 + rand() * 0.55,
      });
    }
  }

  for (let i = state.flakeImpacts.length - 1; i >= 0; i--) {
    const fi = state.flakeImpacts[i];
    fi.age += dt;
    if (fi.age >= fi.maxAge) {
      state.flakeImpacts.splice(i, 1);
    }
  }
}
