/**
 * Pure Aerial / Top-Down Weather Simulation Engine for Theme-5 "Botanical Velvet".
 *
 * Because the Botanical Velvet background video looks straight DOWN at cosmos
 * flowers blooming from the meadow floor, side-view cues (puffy top-edge clouds,
 * vertical sky-to-ground lightning bolts, horizontal fog stripes, diagonal side-view
 * rain lines with flat bottom ellipses, and ledge-piled snowdrifts) are physically
 * inconsistent.
 *
 * This module provides pure, deterministic, DOM-free physics & state for:
 *  - cloudy    -> Drifting overhead cloud-shadow gobos + subtle dappled skylight
 *  - rain      -> Perspective top-down depth raindrops + circular dew/puddle ripples
 *  - storm     -> Unseen overhead sheet-lightning canopy flashes + squall shadows +
 *                 intensified aerial rain/ripples + wind-swept petal flecks
 *  - mist      -> Organic rounded low-lying meadow mist pockets drifting diagonally
 *  - snow      -> 3D-depth perspective snowfall shrinking away from camera into frost glints
 *  - fireflies -> Gentle nocturnal meadow fireflies on overhead Lissajous paths
 */

import type { ActiveWeatherAnimation } from './weatherAnimationLogic';

export const AERIAL_STAGE_W = 960;
export const AERIAL_STAGE_H = 540;
export const AERIAL_VANISH_X = AERIAL_STAGE_W / 2;
export const AERIAL_VANISH_Y = AERIAL_STAGE_H / 2;

export interface AerialWeatherCapabilityProfile {
  animation: ActiveWeatherAnimation;
  label: string;
  usesSideViewClouds: false;
  usesVerticalLightningBolt: false;
  usesSideViewSnowDrifts: false;
  usesGravityGlassRunners: false;
  hasOverheadCloudShadows: boolean;
  hasRadialDepthRain: boolean;
  hasCircularMeadowRipples: boolean;
  hasOverheadSheetLightning: boolean;
  hasOrganicGroundMist: boolean;
  hasPerspectiveSnowDepth: boolean;
  hasMeadowFireflies: boolean;
}

export function resolveAerialWeatherProfile(
  animation: ActiveWeatherAnimation
): AerialWeatherCapabilityProfile {
  const base = {
    usesSideViewClouds: false as const,
    usesVerticalLightningBolt: false as const,
    usesSideViewSnowDrifts: false as const,
    usesGravityGlassRunners: false as const,
    hasOverheadCloudShadows: false,
    hasRadialDepthRain: false,
    hasCircularMeadowRipples: false,
    hasOverheadSheetLightning: false,
    hasOrganicGroundMist: false,
    hasPerspectiveSnowDepth: false,
    hasMeadowFireflies: false,
  };

  switch (animation) {
    case 'cloudy':
      return {
        ...base,
        animation,
        label: 'Overhead Cloud Shadows',
        hasOverheadCloudShadows: true,
      };
    case 'rain':
      return {
        ...base,
        animation,
        label: 'Aerial Rainfall & Dew Ripples',
        hasOverheadCloudShadows: true,
        hasRadialDepthRain: true,
        hasCircularMeadowRipples: true,
      };
    case 'storm':
      return {
        ...base,
        animation,
        label: 'Canopy Sheet Lightning & Squall',
        hasOverheadCloudShadows: true,
        hasRadialDepthRain: true,
        hasCircularMeadowRipples: true,
        hasOverheadSheetLightning: true,
      };
    case 'mist':
      return {
        ...base,
        animation,
        label: 'Low-Lying Meadow Mist',
        hasOrganicGroundMist: true,
      };
    case 'snow':
      return {
        ...base,
        animation,
        label: 'Aerial Perspective Snowfall',
        hasPerspectiveSnowDepth: true,
      };
    case 'fireflies':
      return {
        ...base,
        animation,
        label: 'Nocturnal Meadow Fireflies',
        hasMeadowFireflies: true,
      };
    default:
      return {
        ...base,
        animation: 'none',
        label: 'Clear Night Meadow',
      };
  }
}

/**
 * Resolves the active weather animation specifically for Botanical Velvet (and Cold Fusion's
 * Maghrib–Isha phase). Bypasses both `cloudy` and `mist` directly into the perch-aware
 * meadow `fireflies` animation so flowers stay vivid and uncluttered, while leaving
 * `rain`, `storm`, and `snow` untouched.
 */
export function resolveBotanicalEffectiveWeatherAnimation(params: {
  effectiveWeatherCondition: string;
  displayedWeatherAnimation: ActiveWeatherAnimation;
  allowBackgroundAnimations: boolean;
  enableDust: boolean;
  particleStyleOff: boolean;
}): {
  animation: ActiveWeatherAnimation;
  usesFireflyFallback: boolean;
} {
  const {
    effectiveWeatherCondition,
    displayedWeatherAnimation,
    allowBackgroundAnimations,
    enableDust,
    particleStyleOff,
  } = params;

  const isCloudyOrMist =
    effectiveWeatherCondition === 'cloudy' ||
    effectiveWeatherCondition === 'mist' ||
    displayedWeatherAnimation === 'cloudy' ||
    displayedWeatherAnimation === 'mist';

  const canShowFireflies =
    allowBackgroundAnimations && enableDust && !particleStyleOff;

  if (isCloudyOrMist) {
    return {
      animation: canShowFireflies ? 'fireflies' : 'none',
      usesFireflyFallback: canShowFireflies,
    };
  }

  if (
    effectiveWeatherCondition === 'clear' &&
    displayedWeatherAnimation === 'none' &&
    canShowFireflies
  ) {
    return {
      animation: 'fireflies',
      usesFireflyFallback: true,
    };
  }

  return {
    animation: displayedWeatherAnimation,
    usesFireflyFallback: false,
  };
}

function hash01(seed: number): number {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

// ---------------------------------------------------------------------------
// 1. CLOUDY: Overhead Cloud-Shadow Gobos & Dappled Cool Skylight Patches
// ---------------------------------------------------------------------------
export interface CloudShadowGobo {
  id: number;
  kind: 'shadow' | 'dapple';
  x: number;
  y: number;
  rx: number;
  ry: number;
  angleRad: number;
  vx: number;
  vy: number;
  alpha: number;
  phase: number;
}

export function buildCloudShadowGobos(isStormSquall = false): CloudShadowGobo[] {
  const speedMul = isStormSquall ? 2.6 : 1.0;
  const shadowCount = isStormSquall ? 6 : 6;
  const dappleCount = isStormSquall ? 0 : 4;
  const list: CloudShadowGobo[] = [];

  for (let i = 0; i < shadowCount; i++) {
    const h1 = hash01(i + 1.3);
    const h2 = hash01(i + 11.7);
    const h3 = hash01(i + 23.1);
    list.push({
      id: i,
      kind: 'shadow',
      x: h1 * (AERIAL_STAGE_W + 460) - 230,
      y: h2 * (AERIAL_STAGE_H + 280) - 140,
      rx: 220 + h3 * 185,
      ry: 135 + hash01(i + 37.9) * 110,
      angleRad: -0.46 + (h1 - 0.5) * 0.24,
      vx: (15 + h2 * 11) * speedMul,
      vy: (7 + h3 * 6) * speedMul,
      alpha: (isStormSquall ? 0.42 : 0.36) + h3 * 0.14,
      phase: i * 1.15,
    });
  }

  for (let i = 0; i < dappleCount; i++) {
    const seed = i + 50;
    const h1 = hash01(seed + 2.1);
    const h2 = hash01(seed + 13.4);
    const h3 = hash01(seed + 29.8);
    list.push({
      id: 100 + i,
      kind: 'dapple',
      x: h1 * AERIAL_STAGE_W,
      y: h2 * AERIAL_STAGE_H,
      rx: 170 + h3 * 130,
      ry: 115 + hash01(seed + 41.2) * 85,
      angleRad: -0.42 + (h2 - 0.5) * 0.2,
      vx: 18 + h3 * 10,
      vy: 8 + h1 * 5,
      alpha: 0.115 + h2 * 0.055,
      phase: i * 1.7 + 0.4,
    });
  }

  return list;
}

export function stepCloudShadowGobos(gobos: CloudShadowGobo[], dtSec: number): void {
  const padX = 360;
  const padY = 240;
  for (let i = 0; i < gobos.length; i++) {
    const g = gobos[i];
    g.x += g.vx * dtSec;
    g.y += g.vy * dtSec;
    if (g.x > AERIAL_STAGE_W + padX) {
      g.x = -padX;
      g.y = ((g.y + AERIAL_STAGE_H) % (AERIAL_STAGE_H + padY)) - padY * 0.5;
    }
    if (g.y > AERIAL_STAGE_H + padY) {
      g.y = -padY;
    }
  }
}

// ---------------------------------------------------------------------------
// 2. RAIN & STORM: Radial Top-Down Perspective Raindrops + Circular Ripples
// ---------------------------------------------------------------------------
export interface AerialRainDrop {
  /** Normalized landing coordinate on meadow plane (0..960, 0..540) */
  landX: number;
  landY: number;
  /** Depth progress: 0 = near overhead lens, 1 = meadow impact plane */
  z: number;
  /** Speed in depth units per second */
  vz: number;
  /** Subtle streak length multiplier */
  lenScale: number;
  /** Subtle wind vector across frame */
  windX: number;
  windY: number;
  alpha: number;
  seed: number;
}

export interface AerialCircularRipple {
  x: number;
  y: number;
  progress: number; // 0..1
  speed: number;
  maxRadius: number;
  alpha: number;
  doubleRing: boolean;
}

export interface ProjectedRainSegment {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  width: number;
  alpha: number;
}

export function projectAerialRainDrop(drop: AerialRainDrop): ProjectedRainSegment {
  const dx = drop.landX - AERIAL_VANISH_X;
  const dy = drop.landY - AERIAL_VANISH_Y;
  // Drops closer to camera (z=0) appear farther out radially from center,
  // zooming inward slightly toward their landing point as they descend away from the camera.
  const zHead = Math.min(1, drop.z);
  const zTail = Math.max(0, drop.z - 0.14 * drop.lenScale);

  const scaleHead = 1 + (1 - zHead) * 0.42;
  const scaleTail = 1 + (1 - zTail) * 0.42;

  const windLead = 1 - zHead;
  const windBack = 1 - zTail;

  const x1 = AERIAL_VANISH_X + dx * scaleHead - drop.windX * windLead;
  const y1 = AERIAL_VANISH_Y + dy * scaleHead - drop.windY * windLead;
  const x0 = AERIAL_VANISH_X + dx * scaleTail - drop.windX * windBack;
  const y0 = AERIAL_VANISH_Y + dy * scaleTail - drop.windY * windBack;

  // Slightly thicker & softer near camera lens, finer & crisper at meadow impact
  const width = 0.85 + (1 - zHead) * 1.15;
  const fadeIn = Math.min(1, zHead * 3.8);
  const fadeOut = Math.min(1, (1 - zHead) * 4.2 + 0.35);
  const alpha = drop.alpha * fadeIn * fadeOut;

  return { x0, y0, x1, y1, width, alpha };
}

export function buildAerialRainDrops(count: number, isStorm: boolean): AerialRainDrop[] {
  const safeCount = Math.max(12, Math.min(240, Math.round(count)));
  return Array.from({ length: safeCount }, (_, i) => {
    const h1 = hash01(i + 3.7);
    const h2 = hash01(i + 17.3);
    const h3 = hash01(i + 43.9);
    const h4 = hash01(i + 71.1);
    return {
      landX: h1 * AERIAL_STAGE_W,
      landY: h2 * AERIAL_STAGE_H,
      z: h3,
      vz: (isStorm ? 1.55 : 1.05) + h4 * (isStorm ? 0.95 : 0.65),
      lenScale: (isStorm ? 1.25 : 0.92) + h3 * 0.55,
      windX: isStorm ? 46 + h4 * 22 : 10 + h4 * 6,
      windY: isStorm ? 22 + h3 * 12 : 4 + h3 * 3,
      alpha: (isStorm ? 0.52 : 0.42) + h4 * 0.24,
      seed: i + 1,
    };
  });
}

export function buildAerialCircularRipples(count: number, isStorm: boolean): AerialCircularRipple[] {
  const safeCount = Math.max(6, Math.min(80, Math.round(count)));
  return Array.from({ length: safeCount }, (_, i) => {
    const h1 = hash01(i + 9.2);
    const h2 = hash01(i + 27.6);
    const h3 = hash01(i + 53.4);
    return {
      x: 24 + h1 * (AERIAL_STAGE_W - 48),
      y: 22 + h2 * (AERIAL_STAGE_H - 44),
      progress: h3,
      speed: (isStorm ? 0.85 : 0.58) + h1 * 0.38,
      maxRadius: (isStorm ? 21 : 16) + h2 * 16,
      alpha: (isStorm ? 0.52 : 0.42) + h3 * 0.16,
      doubleRing: i % 3 === 0,
    };
  });
}

export function stepAerialRainAndRipples(
  drops: AerialRainDrop[],
  ripples: AerialCircularRipple[],
  dtSec: number,
  isStorm: boolean
): void {
  let rippleCursor = 0;
  for (let i = 0; i < drops.length; i++) {
    const d = drops[i];
    d.z += d.vz * dtSec;
    if (d.z >= 1) {
      // Spawn a circular meadow impact ripple at the drop's landing spot
      if (ripples.length > 0 && rippleCursor < 4) {
        const idx = (i * 7 + rippleCursor * 13) % ripples.length;
        const rp = ripples[idx];
        if (rp.progress > 0.72) {
          rp.x = d.landX;
          rp.y = d.landY;
          rp.progress = 0;
          rp.maxRadius = (isStorm ? 18 : 13) + hash01(d.seed + d.landX) * 16;
          rippleCursor++;
        }
      }
      d.z = d.z - 1;
      d.seed += 1.37;
      d.landX = hash01(d.seed * 3.1 + i) * AERIAL_STAGE_W;
      d.landY = hash01(d.seed * 5.7 + i * 2) * AERIAL_STAGE_H;
    }
  }

  for (let i = 0; i < ripples.length; i++) {
    const rp = ripples[i];
    rp.progress += rp.speed * dtSec;
    if (rp.progress >= 1) {
      rp.progress %= 1;
      const salt = rp.progress * 100 + i * 19.3 + rp.x * 0.13;
      rp.x = 24 + hash01(salt + 1.1) * (AERIAL_STAGE_W - 48);
      rp.y = 22 + hash01(salt + 7.4) * (AERIAL_STAGE_H - 44);
    }
  }
}

// ---------------------------------------------------------------------------
// 3. STORM: Overhead Unseen Sheet-Lightning Canopy Illumination + Wind Petals
// ---------------------------------------------------------------------------
export interface SheetLightningState {
  active: boolean;
  flashAlpha: number;
  glowX: number;
  glowY: number;
  glowRadius: number;
  tintRgb: string;
}

/**
 * Computes periodic overhead cloud-to-cloud sheet lightning that illuminates
 * the whole flower meadow from above (zero vertical sky lightning bolts).
 */
export function resolveOverheadSheetLightning(elapsedSec: number): SheetLightningState {
  const cycleSec = 6.8;
  const cycleIndex = Math.floor(elapsedSec / cycleSec);
  const local = elapsedSec - cycleIndex * cycleSec;

  // Trigger a realistic double-pulse sheet flash around 1.1s into each cycle
  const pulseStart = 1.0 + hash01(cycleIndex * 4.3 + 1.7) * 2.2;
  const dt = local - pulseStart;

  if (dt < 0 || dt > 0.92) {
    return {
      active: false,
      flashAlpha: 0,
      glowX: AERIAL_VANISH_X,
      glowY: AERIAL_VANISH_Y,
      glowRadius: 720,
      tintRgb: '214, 228, 255',
    };
  }

  // First crisp overhead pulse + secondary echoing rumble glow
  let intensity = 0;
  if (dt < 0.14) {
    intensity = Math.sin((dt / 0.14) * Math.PI) * 0.95;
  } else if (dt >= 0.2 && dt < 0.56) {
    const p = (dt - 0.2) / 0.36;
    intensity = Math.pow(1 - p, 1.8) * 0.72;
  } else if (dt >= 0.56 && dt <= 0.92) {
    const p = (dt - 0.56) / 0.36;
    intensity = Math.pow(1 - p, 2.1) * 0.26;
  }

  const glowX = 180 + hash01(cycleIndex * 9.7 + 2.3) * 600;
  const glowY = 90 + hash01(cycleIndex * 14.1 + 5.9) * 340;
  const glowRadius = 560 + hash01(cycleIndex * 3.9 + 8.1) * 240;

  return {
    active: intensity > 0.01,
    flashAlpha: Math.min(0.42, intensity * 0.38),
    glowX,
    glowY,
    glowRadius,
    tintRgb: dt < 0.22 ? '230, 238, 255' : '156, 178, 246',
  };
}

export interface StormPetalSpeck {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vRot: number;
  color: string;
  alpha: number;
}

const PETAL_COLORS = ['#F4A9C0', '#FB7185', '#FBBF24', '#E2E8F0', '#C4B5FD'];

export function buildStormPetalSpecks(count = 14): StormPetalSpeck[] {
  return Array.from({ length: count }, (_, i) => {
    const h1 = hash01(i + 5.1);
    const h2 = hash01(i + 19.7);
    const h3 = hash01(i + 31.3);
    return {
      x: h1 * AERIAL_STAGE_W,
      y: h2 * AERIAL_STAGE_H,
      vx: -(110 + h3 * 95),
      vy: 42 + h2 * 48,
      size: 2.2 + h3 * 2.8,
      rot: h1 * Math.PI * 2,
      vRot: (i % 2 === 0 ? 1 : -1) * (2.6 + h2 * 3.8),
      color: PETAL_COLORS[i % PETAL_COLORS.length],
      alpha: 0.42 + h3 * 0.30,
    };
  });
}

export function stepStormPetalSpecks(specks: StormPetalSpeck[], dtSec: number): void {
  for (let i = 0; i < specks.length; i++) {
    const p = specks[i];
    p.x += p.vx * dtSec;
    p.y += p.vy * dtSec;
    p.rot += p.vRot * dtSec;
    if (p.x < -20) p.x = AERIAL_STAGE_W + 20;
    if (p.y > AERIAL_STAGE_H + 20) p.y = -20;
  }
}

// ---------------------------------------------------------------------------
// 4. MIST: Organic Rounded Low-Lying Meadow Mist Pockets
// ---------------------------------------------------------------------------
export interface MeadowMistPocket {
  x: number;
  y: number;
  radiusX: number;
  radiusY: number;
  angleRad: number;
  vx: number;
  vy: number;
  alpha: number;
  phase: number;
}

export function buildMeadowMistPockets(count = 14): MeadowMistPocket[] {
  return Array.from({ length: count }, (_, i) => {
    const h1 = hash01(i + 2.7);
    const h2 = hash01(i + 15.9);
    const h3 = hash01(i + 33.4);
    const dir = i % 2 === 0 ? 1 : -0.65;
    return {
      x: h1 * (AERIAL_STAGE_W + 260) - 130,
      y: h2 * (AERIAL_STAGE_H + 200) - 100,
      radiusX: 115 + h3 * 125,
      radiusY: 95 + hash01(i + 47.2) * 105,
      angleRad: h1 * Math.PI,
      vx: dir * (7 + h2 * 7.5),
      vy: (h3 - 0.35) * 9,
      alpha: 0.14 + h3 * 0.11,
      phase: i * 0.9,
    };
  });
}

export function stepMeadowMistPockets(pockets: MeadowMistPocket[], dtSec: number): void {
  const padX = 220;
  const padY = 180;
  for (let i = 0; i < pockets.length; i++) {
    const m = pockets[i];
    m.x += m.vx * dtSec;
    m.y += m.vy * dtSec;
    if (m.x > AERIAL_STAGE_W + padX) m.x = -padX;
    if (m.x < -padX) m.x = AERIAL_STAGE_W + padX;
    if (m.y > AERIAL_STAGE_H + padY) m.y = -padY;
    if (m.y < -padY) m.y = AERIAL_STAGE_H + padY;
  }
}

// ---------------------------------------------------------------------------
// 5. SNOW: Aerial 3D-Depth Perspective Snowfall Shrinking Away From Camera
// ---------------------------------------------------------------------------
export interface AerialSnowFlake {
  /** Meadow landing position (0..960, 0..540) */
  landX: number;
  landY: number;
  /** Depth: 0 = soft bokeh near overhead lens, 1 = meadow floor */
  z: number;
  vz: number;
  baseSize: number;
  swirlPhase: number;
  swirlAmp: number;
  rotDeg: number;
  spinSpeed: number;
  variant: number;
  alpha: number;
}

export interface ProjectedSnowFlake {
  x: number;
  y: number;
  diameter: number;
  alpha: number;
  isNearLensBokeh: boolean;
}

export function projectAerialSnowFlake(sf: AerialSnowFlake, elapsedSec: number): ProjectedSnowFlake {
  const dx = sf.landX - AERIAL_VANISH_X;
  const dy = sf.landY - AERIAL_VANISH_Y;
  // Perspective projection: flakes close to the camera (z near 0) spread slightly outward
  // and appear larger & softly blurred, shrinking cleanly as they drop onto the flowers.
  const scale = 1 + (1 - sf.z) * 0.36;
  const driftX = Math.sin(elapsedSec * 0.72 + sf.swirlPhase) * sf.swirlAmp * (1.2 - sf.z * 0.7);
  const driftY = Math.cos(elapsedSec * 0.56 + sf.swirlPhase * 1.3) * sf.swirlAmp * 0.65 * (1.2 - sf.z * 0.7);

  const x = AERIAL_VANISH_X + dx * scale + driftX;
  const y = AERIAL_VANISH_Y + dy * scale + driftY;

  const isNearLensBokeh = sf.z < 0.28;
  const diameter = sf.baseSize * (0.42 + (1 - sf.z) * 1.45);
  const fadeIn = Math.min(1, sf.z * 5.0);
  const fadeOut = sf.z > 0.84 ? Math.max(0, 1 - (sf.z - 0.84) / 0.16) : 1;
  const alpha = sf.alpha * fadeIn * fadeOut * (isNearLensBokeh ? 0.55 : 0.92);

  return { x, y, diameter, alpha, isNearLensBokeh };
}

export function buildAerialSnowFlakes(count: number, variantCount = 6): AerialSnowFlake[] {
  const safeCount = Math.max(16, Math.min(160, Math.round(count)));
  return Array.from({ length: safeCount }, (_, i) => {
    const h1 = hash01(i + 4.3);
    const h2 = hash01(i + 18.1);
    const h3 = hash01(i + 39.6);
    const h4 = hash01(i + 63.2);
    return {
      landX: h1 * AERIAL_STAGE_W,
      landY: h2 * AERIAL_STAGE_H,
      z: h3,
      vz: 0.085 + h4 * 0.095,
      baseSize: 6.5 + h4 * 9.5,
      swirlPhase: i * 0.83,
      swirlAmp: 12 + h3 * 24,
      rotDeg: h1 * 60,
      spinSpeed: (i % 2 === 0 ? 1 : -1) * (10 + h2 * 18),
      variant: i % Math.max(1, variantCount),
      alpha: 0.62 + h3 * 0.34,
    };
  });
}

export function stepAerialSnowFlakes(flakes: AerialSnowFlake[], dtSec: number): void {
  for (let i = 0; i < flakes.length; i++) {
    const sf = flakes[i];
    sf.z += sf.vz * dtSec;
    sf.rotDeg = (sf.rotDeg + sf.spinSpeed * dtSec) % 60;
    if (sf.z >= 1) {
      sf.z -= 1;
      const salt = i * 11.7 + sf.landX * 0.09 + sf.swirlPhase;
      sf.landX = hash01(salt + 2.2) * AERIAL_STAGE_W;
      sf.landY = hash01(salt + 8.8) * AERIAL_STAGE_H;
    }
  }
}

// ---------------------------------------------------------------------------
// 6. CLEAR NIGHT: Perch-Aware Meadow Firefly Ecosystem (Flying + Resting on
//    Real Cosmos Flowers & Fern Leaves Measured From theme5-botanical-smooth.mp4)
// ---------------------------------------------------------------------------

export interface BotanicalPerchAnchor {
  id: string;
  /** Exact 960x540 meadow coordinate sampled from theme5-botanical-smooth.mp4 */
  x: number;
  y: number;
  kind: 'flower' | 'leaf';
  /** Subtle bounce tint when the resting firefly lights up the petal/leaf beneath it */
  surfaceTintRgb: string;
  /** Ambient video breeze sway amplitude (px) */
  swayAmp: number;
  swayPhase: number;
}

/**
 * Exact flower petal and green fern-leaf perches sampled directly from the
 * landscape 960x540 frame of public/assets/theme5-botanical-smooth.mp4.
 */
export const BOTANICAL_MEADOW_PERCHES: readonly BotanicalPerchAnchor[] = [
  // Open meadow lanes & prominent cosmos blooms
  { id: 'f_pink_center', x: 426, y: 302, kind: 'flower', surfaceTintRgb: '244, 152, 192', swayAmp: 2.2, swayPhase: 0.4 },
  { id: 'f_white_mid', x: 556, y: 225, kind: 'flower', surfaceTintRgb: '232, 242, 246', swayAmp: 2.4, swayPhase: 1.1 },
  { id: 'f_pink_top', x: 335, y: 29, kind: 'flower', surfaceTintRgb: '235, 145, 185', swayAmp: 2.0, swayPhase: 2.0 },
  { id: 'f_magenta_tr', x: 644, y: 160, kind: 'flower', surfaceTintRgb: '236, 72, 140', swayAmp: 2.5, swayPhase: 0.8 },
  { id: 'f_red_bot', x: 350, y: 490, kind: 'flower', surfaceTintRgb: '220, 68, 52', swayAmp: 2.0, swayPhase: 3.1 },
  { id: 'f_violet_bl', x: 227, y: 432, kind: 'flower', surfaceTintRgb: '148, 122, 232', swayAmp: 2.1, swayPhase: 1.6 },
  { id: 'f_pink_right', x: 816, y: 376, kind: 'flower', surfaceTintRgb: '242, 102, 158', swayAmp: 2.3, swayPhase: 2.6 },
  { id: 'f_orange_mid', x: 270, y: 331, kind: 'flower', surfaceTintRgb: '245, 130, 56', swayAmp: 2.2, swayPhase: 0.2 },
  { id: 'f_gold_left', x: 180, y: 275, kind: 'flower', surfaceTintRgb: '246, 190, 62', swayAmp: 2.0, swayPhase: 2.9 },
  { id: 'f_violet_mid', x: 585, y: 379, kind: 'flower', surfaceTintRgb: '158, 138, 240', swayAmp: 2.2, swayPhase: 1.9 },
  { id: 'f_orange_right', x: 627, y: 368, kind: 'flower', surfaceTintRgb: '246, 128, 64', swayAmp: 2.0, swayPhase: 0.6 },
  { id: 'f_gold_upper', x: 366, y: 136, kind: 'flower', surfaceTintRgb: '240, 182, 58', swayAmp: 2.1, swayPhase: 1.3 },
  { id: 'f_white_right', x: 758, y: 275, kind: 'flower', surfaceTintRgb: '226, 240, 248', swayAmp: 2.2, swayPhase: 2.3 },
  { id: 'f_pink_mr', x: 668, y: 315, kind: 'flower', surfaceTintRgb: '238, 154, 186', swayAmp: 2.1, swayPhase: 0.9 },
  { id: 'f_magenta_far', x: 893, y: 65, kind: 'flower', surfaceTintRgb: '224, 86, 146', swayAmp: 1.9, swayPhase: 1.7 },
  { id: 'f_violet_bot', x: 551, y: 455, kind: 'flower', surfaceTintRgb: '142, 118, 224', swayAmp: 2.0, swayPhase: 2.7 },
  { id: 'f_violet_br', x: 671, y: 507, kind: 'flower', surfaceTintRgb: '148, 124, 228', swayAmp: 2.0, swayPhase: 0.5 },
  { id: 'f_pink_tc', x: 601, y: 33, kind: 'flower', surfaceTintRgb: '236, 124, 162', swayAmp: 1.8, swayPhase: 3.4 },
  { id: 'f_red_upper', x: 454, y: 83, kind: 'flower', surfaceTintRgb: '202, 60, 52', swayAmp: 2.0, swayPhase: 1.4 },
  // Visible green fern fronds & foliage leaves
  { id: 'l_upper_mid', x: 416, y: 91, kind: 'leaf', surfaceTintRgb: '132, 196, 110', swayAmp: 2.6, swayPhase: 0.7 },
  { id: 'l_mid_fern', x: 370, y: 166, kind: 'leaf', surfaceTintRgb: '116, 184, 96', swayAmp: 2.6, swayPhase: 1.5 },
  { id: 'l_center_tip', x: 474, y: 214, kind: 'leaf', surfaceTintRgb: '126, 192, 108', swayAmp: 2.8, swayPhase: 2.2 },
  { id: 'l_left_fern', x: 303, y: 238, kind: 'leaf', surfaceTintRgb: '118, 180, 122', swayAmp: 2.5, swayPhase: 0.3 },
  { id: 'l_right_fern', x: 774, y: 235, kind: 'leaf', surfaceTintRgb: '110, 172, 104', swayAmp: 2.5, swayPhase: 1.8 },
  { id: 'l_far_right', x: 814, y: 163, kind: 'leaf', surfaceTintRgb: '98, 168, 122', swayAmp: 2.4, swayPhase: 2.8 },
  { id: 'l_top_left', x: 153, y: 49, kind: 'leaf', surfaceTintRgb: '134, 188, 128', swayAmp: 2.1, swayPhase: 1.0 },
  { id: 'l_mid_right_bot', x: 456, y: 181, kind: 'leaf', surfaceTintRgb: '118, 174, 104', swayAmp: 2.4, swayPhase: 3.0 },
  { id: 'l_far_left', x: 40, y: 247, kind: 'leaf', surfaceTintRgb: '108, 170, 118', swayAmp: 2.2, swayPhase: 2.1 },
];

export type BotanicalFireflyBehavior = 'resting' | 'taking-off' | 'flying' | 'landing';

export type BotanicalFireflyHue = 'honey' | 'amber' | 'lime';

export interface FireflyTrailPoint {
  x: number;
  y: number;
}

export interface BotanicalFirefly {
  id: number;
  layer: 'back' | 'front';
  behavior: BotanicalFireflyBehavior;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Target point during flying/landing */
  targetX: number;
  targetY: number;
  /** Index inside BOTANICAL_MEADOW_PERCHES when resting, taking off, or landing */
  perchIndex: number | null;
  /** Timer inside current behavior state */
  stateTimer: number;
  stateDuration: number;
  /** Body facing angle (rad) */
  heading: number;
  /** Resting body tilt on the flower/leaf */
  restHeading: number;
  /** Smooth curve wander seed */
  wanderPhase: number;
  wanderSpeed: number;
  /** Wing animation (0 folded while resting -> 1 full flutter in flight) */
  wingSpread: number;
  wingPhase: number;
  /** Bioluminescent lantern pulse */
  pulsePhase: number;
  pulseFreq: number;
  glow: number;
  /** Visual styling */
  hue: BotanicalFireflyHue;
  bodyScale: number;
  /** Fading light wake trail while flying */
  trail: FireflyTrailPoint[];
  trailSampleAcc: number;
  /** If true, this firefly is a dedicated free cruiser that gently roams open air */
  freeCruiser: boolean;
}

const MAX_FIREFLY_TRAIL_POINTS = 12;

export function getPerchPositionAtTime(
  perch: BotanicalPerchAnchor,
  elapsedSec: number
): { x: number; y: number } {
  return {
    x: perch.x + Math.sin(elapsedSec * 0.42 + perch.swayPhase) * perch.swayAmp,
    y: perch.y + Math.cos(elapsedSec * 0.34 + perch.swayPhase * 1.3) * (perch.swayAmp * 0.55),
  };
}

function pickAvailablePerchIndex(
  occupied: Set<number>,
  currentIdx: number | null,
  seed: number
): number {
  const total = BOTANICAL_MEADOW_PERCHES.length;
  const start = Math.floor(hash01(seed) * total);
  for (let offset = 0; offset < total; offset++) {
    const idx = (start + offset) % total;
    if (idx !== currentIdx && !occupied.has(idx)) {
      return idx;
    }
  }
  return start;
}

function collectOccupiedPerches(fireflies: readonly BotanicalFirefly[], excludeId?: number): Set<number> {
  const used = new Set<number>();
  for (let i = 0; i < fireflies.length; i++) {
    const f = fireflies[i];
    if (f.id !== excludeId && f.perchIndex !== null) {
      used.add(f.perchIndex);
    }
  }
  return used;
}

function lerpAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

/** Smooth biological firefly glow wave (slow inhale -> luminous peak -> calm dark pause). */
export function computeFireflyGlowPulse(phase: number, isResting: boolean): number {
  const s = Math.sin(phase);
  const shaped = Math.pow(Math.max(0, (s + 0.32) / 1.32), isResting ? 2.4 : 1.75);
  return isResting ? 0.14 + shaped * 0.86 : 0.24 + shaped * 0.76;
}

export function buildBotanicalFireflies(options?: {
  backCount?: number;
  frontCount?: number;
}): { back: BotanicalFirefly[]; front: BotanicalFirefly[] } {
  const backCount = Math.max(12, Math.min(34, Math.round(options?.backCount ?? 22)));
  const frontCount = Math.max(4, Math.min(10, Math.round(options?.frontCount ?? 6)));
  const hues: BotanicalFireflyHue[] = ['honey', 'honey', 'amber', 'lime'];

  const back: BotanicalFirefly[] = [];
  const usedPerches = new Set<number>();

  for (let i = 0; i < backCount; i++) {
    const h1 = hash01(i + 7.3);
    const h2 = hash01(i + 23.1);
    const h3 = hash01(i + 41.9);
    const h4 = hash01(i + 67.5);
    // ~50% start resting right on real flowers/leaves, ~50% gently cruising the meadow
    const startsResting = i % 2 === 0 && usedPerches.size < BOTANICAL_MEADOW_PERCHES.length;
    const freeCruiser = !startsResting && i % 4 === 3;
    const perchIndex = startsResting
      ? pickAvailablePerchIndex(usedPerches, null, i * 3.7 + 1.1)
      : null;

    if (perchIndex !== null) {
      usedPerches.add(perchIndex);
    }

    const perch = perchIndex !== null ? BOTANICAL_MEADOW_PERCHES[perchIndex] : null;
    const x = perch ? perch.x : 44 + h1 * (AERIAL_STAGE_W - 88);
    const y = perch ? perch.y : 34 + h2 * (AERIAL_STAGE_H - 68);
    const restHeading = h3 * Math.PI * 2;

    back.push({
      id: i,
      layer: 'back',
      behavior: startsResting ? 'resting' : 'flying',
      x,
      y,
      vx: startsResting ? 0 : (h1 - 0.5) * 32,
      vy: startsResting ? 0 : (h2 - 0.5) * 24,
      targetX: 60 + h3 * (AERIAL_STAGE_W - 120),
      targetY: 45 + h4 * (AERIAL_STAGE_H - 90),
      perchIndex,
      stateTimer: h4 * 3.2,
      stateDuration: startsResting ? 5.2 + h3 * 6.5 : 3.6 + h2 * 4.4,
      heading: restHeading,
      restHeading,
      wanderPhase: i * 1.37,
      wanderSpeed: 0.6 + h2 * 0.65,
      wingSpread: startsResting ? 0 : 1,
      wingPhase: i * 2.1,
      pulsePhase: i * 1.63,
      pulseFreq: startsResting ? 1.05 + h3 * 0.55 : 1.35 + h4 * 0.75,
      glow: computeFireflyGlowPulse(i * 1.63, startsResting),
      hue: hues[i % hues.length],
      bodyScale: 0.85 + h4 * 0.42,
      trail: [],
      trailSampleAcc: 0,
      freeCruiser,
    });
  }

  // Front layer: gentle free-floating ambient fireflies closer to the overhead camera lens
  const front: BotanicalFirefly[] = [];
  for (let i = 0; i < frontCount; i++) {
    const seed = 100 + i;
    const h1 = hash01(seed + 4.9);
    const h2 = hash01(seed + 19.3);
    const h3 = hash01(seed + 37.7);
    const h4 = hash01(seed + 59.1);
    front.push({
      id: seed,
      layer: 'front',
      behavior: 'flying',
      x: 64 + h1 * (AERIAL_STAGE_W - 128),
      y: 48 + h2 * (AERIAL_STAGE_H - 96),
      vx: (h3 - 0.5) * 34,
      vy: (h4 - 0.5) * 26,
      targetX: 80 + h2 * (AERIAL_STAGE_W - 160),
      targetY: 56 + h1 * (AERIAL_STAGE_H - 112),
      perchIndex: null,
      stateTimer: 0,
      stateDuration: 5 + h3 * 5,
      heading: h4 * Math.PI * 2,
      restHeading: h4 * Math.PI * 2,
      wanderPhase: seed * 0.91,
      wanderSpeed: 0.55 + h3 * 0.5,
      wingSpread: 1,
      wingPhase: i * 1.7,
      pulsePhase: i * 2.09,
      pulseFreq: 1.2 + h1 * 0.6,
      glow: computeFireflyGlowPulse(i * 2.09, false),
      hue: hues[(i + 1) % hues.length],
      bodyScale: 0.96 + h4 * 0.26,
      trail: [],
      trailSampleAcc: 0,
      freeCruiser: true,
    });
  }

  return { back, front };
}

export function stepBotanicalFireflies(
  fireflies: BotanicalFirefly[],
  dtSec: number,
  elapsedSec: number
): void {
  const safeDt = Math.max(0, Math.min(0.1, dtSec));

  for (let i = 0; i < fireflies.length; i++) {
    const ff = fireflies[i];
    ff.stateTimer += safeDt;
    ff.pulsePhase += ff.pulseFreq * safeDt;
    const isResting = ff.behavior === 'resting';
    ff.glow = computeFireflyGlowPulse(ff.pulsePhase, isResting);

    if (ff.behavior === 'resting') {
      const perch =
        ff.perchIndex !== null
          ? BOTANICAL_MEADOW_PERCHES[ff.perchIndex]
          : BOTANICAL_MEADOW_PERCHES[0];
      const pos = getPerchPositionAtTime(perch, elapsedSec);
      ff.x = pos.x;
      ff.y = pos.y;
      ff.vx = 0;
      ff.vy = 0;
      // Wings neatly fold while perched on a petal or fern leaf
      ff.wingSpread = Math.max(0, ff.wingSpread - safeDt * 4.5);
      // Gentle breeze micro-turn
      ff.heading = lerpAngle(
        ff.heading,
        ff.restHeading + Math.sin(elapsedSec * 0.55 + ff.wanderPhase) * 0.08,
        Math.min(1, safeDt * 4)
      );
      // Dissolve residual wake trail smoothly
      ff.trailSampleAcc += safeDt;
      if (ff.trailSampleAcc >= 0.06 && ff.trail.length > 0) {
        ff.trail.shift();
        ff.trailSampleAcc = 0;
      }

      if (ff.stateTimer >= ff.stateDuration) {
        ff.behavior = 'taking-off';
        ff.stateTimer = 0;
        ff.stateDuration = 0.55;
        const takeoffAngle = ff.restHeading + (hash01(elapsedSec + ff.id * 7.1) - 0.5) * 1.1;
        ff.vx = Math.cos(takeoffAngle) * 18;
        ff.vy = Math.sin(takeoffAngle) * 18;
      }
      continue;
    }

    if (ff.behavior === 'taking-off') {
      const p = Math.min(1, ff.stateTimer / ff.stateDuration);
      ff.wingSpread = Math.min(1, p * 1.4);
      ff.wingPhase += safeDt * 48;
      ff.glow = Math.max(ff.glow, 0.55 + Math.sin(p * Math.PI) * 0.42);
      ff.vx *= 1 + safeDt * 0.85;
      ff.vy *= 1 + safeDt * 0.85;
      ff.x += ff.vx * safeDt;
      ff.y += ff.vy * safeDt;
      ff.heading = lerpAngle(ff.heading, Math.atan2(ff.vy, ff.vx), Math.min(1, safeDt * 6));

      ff.trailSampleAcc += safeDt;
      if (ff.trailSampleAcc >= 0.045) {
        ff.trail.push({ x: ff.x, y: ff.y });
        if (ff.trail.length > MAX_FIREFLY_TRAIL_POINTS) ff.trail.shift();
        ff.trailSampleAcc = 0;
      }

      if (ff.stateTimer >= ff.stateDuration) {
        ff.behavior = 'flying';
        ff.stateTimer = 0;
        ff.stateDuration = 3.2 + hash01(elapsedSec + ff.id * 11.3) * 4.2;
        ff.targetX = 56 + hash01(elapsedSec * 1.7 + ff.id * 5.9) * (AERIAL_STAGE_W - 112);
        ff.targetY = 42 + hash01(elapsedSec * 1.3 + ff.id * 8.3) * (AERIAL_STAGE_H - 84);
        ff.perchIndex = null;
      }
      continue;
    }

    if (ff.behavior === 'landing' && ff.perchIndex !== null) {
      const perch = BOTANICAL_MEADOW_PERCHES[ff.perchIndex];
      const targetPos = getPerchPositionAtTime(perch, elapsedSec);
      const dx = targetPos.x - ff.x;
      const dy = targetPos.y - ff.y;
      const dist = Math.hypot(dx, dy);

      ff.wingPhase += safeDt * 42;
      ff.wingSpread = dist < 18 ? Math.max(0.1, dist / 18) : 0.92;
      const approachSpeed = Math.max(12, Math.min(54, dist * 2.2));
      const nx = dist > 0.001 ? dx / dist : 0;
      const ny = dist > 0.001 ? dy / dist : 0;
      ff.vx = nx * approachSpeed;
      ff.vy = ny * approachSpeed;
      ff.x += ff.vx * safeDt;
      ff.y += ff.vy * safeDt;
      if (dist > 2) {
        ff.heading = lerpAngle(ff.heading, Math.atan2(ny, nx), Math.min(1, safeDt * 7));
      }

      ff.trailSampleAcc += safeDt;
      if (ff.trailSampleAcc >= 0.05) {
        if (dist > 14) {
          ff.trail.push({ x: ff.x, y: ff.y });
          if (ff.trail.length > MAX_FIREFLY_TRAIL_POINTS) ff.trail.shift();
        } else if (ff.trail.length > 0) {
          ff.trail.shift();
        }
        ff.trailSampleAcc = 0;
      }

      if (dist <= 3.5 || ff.stateTimer >= ff.stateDuration + 1.8) {
        ff.behavior = 'resting';
        ff.stateTimer = 0;
        ff.stateDuration = 5.4 + hash01(elapsedSec + ff.id * 17.7) * 6.8;
        ff.x = targetPos.x;
        ff.y = targetPos.y;
        ff.vx = 0;
        ff.vy = 0;
        ff.restHeading = ff.heading;
      }
      continue;
    }

    // 'flying': gentle meandering meadow flight with organic sinusoidal weave
    ff.wingSpread = Math.min(1, ff.wingSpread + safeDt * 4);
    ff.wingPhase += safeDt * 46;

    const dx = ff.targetX - ff.x;
    const dy = ff.targetY - ff.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 28) {
      ff.targetX = 56 + hash01(elapsedSec * 2.1 + ff.id * 9.7) * (AERIAL_STAGE_W - 112);
      ff.targetY = 42 + hash01(elapsedSec * 1.9 + ff.id * 13.1) * (AERIAL_STAGE_H - 84);
    }

    const baseDirX = dist > 0.001 ? dx / dist : 1;
    const baseDirY = dist > 0.001 ? dy / dist : 0;
    const weave = Math.sin(elapsedSec * ff.wanderSpeed + ff.wanderPhase);
    const perpX = -baseDirY;
    const perpY = baseDirX;
    const cruiseSpeed = ff.layer === 'front' ? 30 : 25;

    const desiredVx = (baseDirX + perpX * weave * 0.65) * cruiseSpeed;
    const desiredVy = (baseDirY + perpY * weave * 0.65) * cruiseSpeed;
    ff.vx += (desiredVx - ff.vx) * Math.min(1, safeDt * 2.2);
    ff.vy += (desiredVy - ff.vy) * Math.min(1, safeDt * 2.2);
    ff.x += ff.vx * safeDt;
    ff.y += ff.vy * safeDt;

    // Soft wrap-back margins
    if (ff.x < 18) ff.vx += 18 * safeDt;
    if (ff.x > AERIAL_STAGE_W - 18) ff.vx -= 18 * safeDt;
    if (ff.y < 18) ff.vy += 18 * safeDt;
    if (ff.y > AERIAL_STAGE_H - 18) ff.vy -= 18 * safeDt;

    if (Math.hypot(ff.vx, ff.vy) > 1.2) {
      ff.heading = lerpAngle(ff.heading, Math.atan2(ff.vy, ff.vx), Math.min(1, safeDt * 6.5));
    }

    ff.trailSampleAcc += safeDt;
    if (ff.trailSampleAcc >= 0.05) {
      ff.trail.push({ x: ff.x, y: ff.y });
      if (ff.trail.length > MAX_FIREFLY_TRAIL_POINTS) ff.trail.shift();
      ff.trailSampleAcc = 0;
    }

    // Back-layer non-cruiser fireflies periodically glide in to rest on an open flower or leaf
    if (!ff.freeCruiser && ff.layer === 'back' && ff.stateTimer >= ff.stateDuration) {
      const occupied = collectOccupiedPerches(fireflies, ff.id);
      const nextPerchIdx = pickAvailablePerchIndex(
        occupied,
        ff.perchIndex,
        elapsedSec * 3.3 + ff.id * 15.1
      );
      ff.perchIndex = nextPerchIdx;
      ff.behavior = 'landing';
      ff.stateTimer = 0;
      ff.stateDuration = 2.6;
    }
  }
}

export type MeadowFirefly = BotanicalFirefly;

/** Backwards-compatible wrapper used by existing aerial weather tests. */
export function buildMeadowFireflies(count = 24): Array<{
  baseX: number;
  baseY: number;
  ampX: number;
  ampY: number;
  freqX: number;
  freqY: number;
  phase: number;
  pulseFreq: number;
  radius: number;
  color: string;
}> {
  const safeCount = Math.max(8, Math.min(48, Math.round(count)));
  return Array.from({ length: safeCount }, (_, i) => {
    const perch = BOTANICAL_MEADOW_PERCHES[i % BOTANICAL_MEADOW_PERCHES.length];
    const h1 = hash01(i + 6.4);
    const h2 = hash01(i + 21.8);
    const h3 = hash01(i + 44.5);
    return {
      baseX: perch.x,
      baseY: perch.y,
      ampX: 16 + h3 * 36,
      ampY: 12 + h1 * 28,
      freqX: 0.16 + h2 * 0.18,
      freqY: 0.14 + h3 * 0.17,
      phase: i * 1.13,
      pulseFreq: 0.45 + h3 * 0.65,
      radius: 2.0 + h2 * 2.2,
      color: i % 4 === 0 ? '#BEF264' : '#FDE68A',
    };
  });
}
