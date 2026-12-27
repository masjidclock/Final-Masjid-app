/**
 * Pure Random CSS Droplet Sliding Path Generator
 *
 * Generates randomized, stick-slip curved sliding paths (as CSS Custom Properties)
 * for pure CSS-animated water droplet particles on MasjidTV card surfaces during
 * Rain and Storm conditions.
 *
 * Strictly zero DOM dependencies so path math, containment, randomness, and
 * Android TV DOM node budgets are fast, clean, and unit-tested.
 */

import {
  computeReadabilityAlphaFactor,
  type TrackedCardSurface,
} from './weatherSurfacePhysics';

export interface CssRainDropletWaypoint {
  x: number;
  y: number;
}

export interface CssRainDropletParticle {
  id: string;
  cardId: string;
  /** 6 sequential waypoints forming an organic meandering stick-slip descent */
  waypoints: readonly [
    CssRainDropletWaypoint,
    CssRainDropletWaypoint,
    CssRainDropletWaypoint,
    CssRainDropletWaypoint,
    CssRainDropletWaypoint,
    CssRainDropletWaypoint,
  ];
  /** Droplet width in logical px */
  widthPx: number;
  /** Droplet height in logical px (slightly taller teardrop proportion) */
  heightPx: number;
  /** Wet trail height trailing behind the droplet in logical px */
  trailHeightPx: number;
  /** Full animation cycle duration in seconds */
  durationSec: number;
  /** Initial animation delay in seconds (negative delays distribute particles immediately on mount) */
  delaySec: number;
  /** Base opacity respecting card readability taper */
  alpha: number;
}

export interface CssRainParticleBudget {
  maxTotalDroplets: number;
  perPrayerCard: number;
  perSideCard: number;
  perLargeCard: number;
  perCountdownDial: number;
  perHeaderPill: number;
  perClock: number;
  perTicker: number;
}

export function getCssRainParticleBudget(
  isAndroidTv: boolean,
  isStorm: boolean,
  ecoSmooth = false
): CssRainParticleBudget {
  if (isAndroidTv && ecoSmooth) {
    return {
      maxTotalDroplets: isStorm ? 20 : 16,
      perPrayerCard: 2,
      perSideCard: 1,
      perLargeCard: isStorm ? 4 : 3,
      perCountdownDial: isStorm ? 7 : 6,
      perHeaderPill: 1,
      perClock: 1,
      perTicker: 1,
    };
  }
  if (isAndroidTv) {
    return {
      maxTotalDroplets: isStorm ? 32 : 26,
      perPrayerCard: isStorm ? 3 : 2,
      perSideCard: 2,
      perLargeCard: isStorm ? 5 : 4,
      perCountdownDial: isStorm ? 10 : 8,
      perHeaderPill: 1,
      perClock: 2,
      perTicker: isStorm ? 2 : 1,
    };
  }
  return {
    maxTotalDroplets: isStorm ? 80 : 64,
    perPrayerCard: isStorm ? 6 : 5,
    perSideCard: isStorm ? 6 : 5,
    perLargeCard: isStorm ? 9 : 7,
    perCountdownDial: isStorm ? 20 : 16,
    perHeaderPill: 2,
    perClock: 4,
    perTicker: 3,
  };
}

export function getSurfaceCssDropletQuota(
  surface: TrackedCardSurface,
  budget: CssRainParticleBudget
): number {
  switch (surface.kind) {
    case 'header-pill':
      return budget.perHeaderPill;
    case 'ticker':
      return budget.perTicker;
    case 'center-clock':
      return budget.perClock;
    case 'countdown-card':
      return budget.perCountdownDial;
    case 'center-wing':
    case 'liquid-capsule':
    case 'ambient-card':
    case 'active-namaz-card':
      return budget.perLargeCard;
    case 'side-card':
      return budget.perSideCard;
    case 'prayer-card':
    default:
      return budget.perPrayerCard;
  }
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

/**
 * Compute valid horizontal spawn/travel boundaries for a card surface,
 * respecting rounded corners and the center-wing circular clock cutout.
 */
export function getCardDropletHorizontalBounds(surface: TrackedCardSurface): {
  minX: number;
  maxX: number;
} {
  const padRight = Math.min(10, Math.max(5, surface.w * 0.05));
  if (surface.kind === 'center-wing') {
    const carveMinX = Math.min(surface.w * 0.36, 106);
    return {
      minX: carveMinX,
      maxX: Math.max(carveMinX + 8, surface.w - padRight - 4),
    };
  }
  if (surface.shape === 'circle') {
    const inset = surface.w * 0.16;
    return {
      minX: inset,
      maxX: Math.max(inset + 8, surface.w - inset),
    };
  }
  const padLeft = Math.min(10, Math.max(5, surface.w * 0.05));
  return {
    minX: padLeft,
    maxX: Math.max(padLeft + 8, surface.w - padRight),
  };
}

/**
 * Generate a single randomized, stick-slip curved sliding path across a card surface.
 * Uses an injectable `rand` function (defaults to `Math.random`) so runtime paths are
 * genuinely random on every rain session and iteration while tests remain deterministic.
 */
export function generateRandomDropletPath(
  surface: TrackedCardSurface,
  particleId: string,
  options?: {
    isStorm?: boolean;
    distributeInitialDelay?: boolean;
    rand?: () => number;
  }
): CssRainDropletParticle {
  const rand = options?.rand ?? Math.random;
  const isStorm = Boolean(options?.isStorm);
  const { minX, maxX } = getCardDropletHorizontalBounds(surface);
  const spanX = Math.max(6, maxX - minX);

  // Bias ~58% of droplets slightly toward left/right flanks for crisp center text readability
  let startX: number;
  const laneRoll = rand();
  if (laneRoll < 0.29) {
    startX = minX + rand() * spanX * 0.28;
  } else if (laneRoll < 0.58) {
    startX = minX + spanX * (0.72 + rand() * 0.28);
  } else {
    startX = minX + rand() * spanX;
  }

  // Start near upper 4%..26% of card, end near lower 76%..97% of card
  // For circular dials, clamp vertically to the exact chord at startX so droplets always spawn & slide inside the glass
  let startY: number;
  let endY: number;
  if (surface.shape === 'circle') {
    const r = Math.min(surface.w, surface.h) * 0.5;
    const cx = surface.w * 0.5;
    const cy = surface.h * 0.5;
    const dx = Math.min(r * 0.88, Math.abs(startX - cx));
    const halfChord = Math.sqrt(Math.max(16, r * r - dx * dx));
    const chordTop = clamp(cy - halfChord + 8, 4, cy - 8);
    const chordBottom = clamp(cy + halfChord - 8, cy + 8, surface.h - 4);
    const chordSpan = Math.max(16, chordBottom - chordTop);
    startY = chordTop + rand() * chordSpan * 0.24;
    endY = chordTop + chordSpan * (0.76 + rand() * 0.20);
  } else {
    startY = clamp(
      surface.h * (0.04 + rand() * 0.22),
      3,
      Math.max(4, surface.h * 0.36)
    );
    endY = clamp(
      surface.h * (0.78 + rand() * 0.19),
      Math.min(surface.h - 3, startY + Math.max(14, surface.h * 0.38)),
      Math.max(6, surface.h - 2)
    );
  }
  const travelY = Math.max(10, endY - startY);

  // Organic lateral wind + glass-micro-imperfection drift across the 6 stick-slip milestones
  const driftBias = (rand() - 0.52) * (isStorm ? 9.5 : 5.5);
  const jitterAmp = Math.min(12, Math.max(3.2, spanX * 0.08));

  // Non-uniform vertical progress creates realistic stick-slip hesitation (bead -> slip -> pause -> accelerate)
  const f1 = 0.15 + rand() * 0.12; // First slip
  const f2 = f1 + 0.04 + rand() * 0.09; // Brief surface-tension pause
  const f3 = f2 + 0.22 + rand() * 0.16; // Gravity catch & main slide
  const f4 = clamp(f3 + 0.18 + rand() * 0.15, f3 + 0.08, 0.94); // Lower run

  let curX = startX;
  const stepX = (weight: number) => {
    const delta = driftBias * weight + (rand() - 0.5) * 2 * jitterAmp * weight;
    curX = clamp(curX + delta, minX, maxX);
    return round1(curX);
  };

  const w0: CssRainDropletWaypoint = { x: round1(startX), y: round1(startY) };
  const w1: CssRainDropletWaypoint = { x: stepX(0.55), y: round1(startY + travelY * f1) };
  const w2: CssRainDropletWaypoint = { x: stepX(0.35), y: round1(startY + travelY * f2) };
  const w3: CssRainDropletWaypoint = { x: stepX(0.85), y: round1(startY + travelY * f3) };
  const w4: CssRainDropletWaypoint = { x: stepX(0.75), y: round1(startY + travelY * f4) };
  const w5: CssRainDropletWaypoint = { x: stepX(0.45), y: round1(endY) };

  // Realistic teardrop droplet dimensions (small beads to heavier sliding tears)
  const sizeRoll = rand();
  const widthPx = round1(
    surface.kind === 'header-pill' || surface.kind === 'ticker'
      ? 3.2 + sizeRoll * 2.2
      : 4.0 + sizeRoll * 3.4
  );
  const heightPx = round1(widthPx * (1.28 + rand() * 0.26));
  const trailHeightPx = round1(
    clamp(travelY * (0.16 + rand() * 0.16), 10, surface.h < 60 ? 18 : 38)
  );

  // Heavier droplets slide noticeably faster than tiny ones; storm accelerates overall cadence
  const heightFactor = clamp(surface.h / 180, 0.48, 1.25);
  const speedScale = isStorm ? 0.72 : 1.0;
  const durationSec = round1(
    clamp((4.4 + (1 - sizeRoll) * 3.8 + rand() * 1.6) * heightFactor * speedScale, 2.4, 10.5)
  );

  // Negative delay distributes initial droplets mid-slide immediately when rain activates
  const delaySec = options?.distributeInitialDelay
    ? round1(-rand() * durationSec)
    : 0;

  // Preserve crisp readability across center digits while keeping edges glossy
  const normX = startX / Math.max(1, surface.w);
  const normY = (startY + endY) * 0.5 / Math.max(1, surface.h);
  const readFactor = computeReadabilityAlphaFactor(normX, normY, surface.kind);
  const alpha = Number(clamp((0.68 + rand() * 0.3) * Math.min(1, readFactor * 1.12), 0.38, 0.96).toFixed(2));

  return {
    id: particleId,
    cardId: surface.id,
    waypoints: [w0, w1, w2, w3, w4, w5],
    widthPx,
    heightPx,
    trailHeightPx,
    durationSec,
    delaySec,
    alpha,
  };
}

/** Generate a complete budgeted batch of randomized CSS droplet particles for all visible cards */
export function generateCardRainParticles(
  surfaces: TrackedCardSurface[],
  options?: {
    isAndroidTv?: boolean;
    isStorm?: boolean;
    ecoSmooth?: boolean;
    rand?: () => number;
  }
): CssRainDropletParticle[] {
  const isAndroidTv = Boolean(options?.isAndroidTv);
  const isStorm = Boolean(options?.isStorm);
  const ecoSmooth = Boolean(options?.ecoSmooth);
  const rand = options?.rand ?? Math.random;
  const budget = getCssRainParticleBudget(isAndroidTv, isStorm, ecoSmooth);

  const particles: CssRainDropletParticle[] = [];
  for (const surf of surfaces) {
    if (particles.length >= budget.maxTotalDroplets) break;
    if (surf.w < 20 || surf.h < 20) continue;

    const quota = Math.min(
      budget.maxTotalDroplets - particles.length,
      getSurfaceCssDropletQuota(surf, budget)
    );
    for (let i = 0; i < quota; i++) {
      particles.push(
        generateRandomDropletPath(surf, `${surf.id}-cssdrop-${i}`, {
          isStorm,
          distributeInitialDelay: true,
          rand,
        })
      );
    }
  }

  return particles;
}

/** Convert a CssRainDropletParticle into CSS custom property variables for compositor-only keyframes */
export function buildDropletCssVars(
  particle: CssRainDropletParticle
): Record<string, string> {
  const [w0, w1, w2, w3, w4, w5] = particle.waypoints;
  return {
    '--drop-x0': `${w0.x}px`,
    '--drop-y0': `${w0.y}px`,
    '--drop-x1': `${w1.x}px`,
    '--drop-y1': `${w1.y}px`,
    '--drop-x2': `${w2.x}px`,
    '--drop-y2': `${w2.y}px`,
    '--drop-x3': `${w3.x}px`,
    '--drop-y3': `${w3.y}px`,
    '--drop-x4': `${w4.x}px`,
    '--drop-y4': `${w4.y}px`,
    '--drop-x5': `${w5.x}px`,
    '--drop-y5': `${w5.y}px`,
    '--drop-w': `${particle.widthPx}px`,
    '--drop-h': `${particle.heightPx}px`,
    '--trail-h': `${particle.trailHeightPx}px`,
    '--drop-dur': `${particle.durationSec}s`,
    '--drop-delay': `${particle.delaySec}s`,
    '--drop-alpha': `${particle.alpha}`,
  };
}

/**
 * Subset of CSS variables safe to mutate on `onAnimationIteration`.
 * Intentionally omits `--drop-dur` and `--drop-delay` so Chromium never recalculates
 * elapsed animation progress mid-loop (which would cause a visible jump/stutter).
 */
export function buildIterationUpdateCssVars(
  particle: CssRainDropletParticle
): Record<string, string> {
  const [w0, w1, w2, w3, w4, w5] = particle.waypoints;
  return {
    '--drop-x0': `${w0.x}px`,
    '--drop-y0': `${w0.y}px`,
    '--drop-x1': `${w1.x}px`,
    '--drop-y1': `${w1.y}px`,
    '--drop-x2': `${w2.x}px`,
    '--drop-y2': `${w2.y}px`,
    '--drop-x3': `${w3.x}px`,
    '--drop-y3': `${w3.y}px`,
    '--drop-x4': `${w4.x}px`,
    '--drop-y4': `${w4.y}px`,
    '--drop-x5': `${w5.x}px`,
    '--drop-y5': `${w5.y}px`,
    '--drop-alpha': `${particle.alpha}`,
  };
}
