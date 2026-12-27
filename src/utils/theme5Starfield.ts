/**
 * Theme-5 Celestial Starfield Orbit Spec
 *
 * Pure, deterministic orbital starfield generator for Theme-5 (Fajr, Evening, Night)
 * and BackgroundEffectsDemo. Stars are placed in polar coordinates relative to the
 * upper-center celestial pole (pivotX, pivotY) across three concentric spherical shells
 * so rotating each <g> around (0, 0) produces smooth, uniform 360deg orbital revolution
 * across the entire sky without overlapping the crescent moon.
 */

export interface Theme5OrbitStar {
  /** X offset in SVG user units relative to (pivotX, pivotY) */
  x: number;
  /** Y offset in SVG user units relative to (pivotX, pivotY) */
  y: number;
  /** Orbital distance from celestial pivot */
  orbitRadius: number;
  /** Core star radius */
  r: number;
  /** Base opacity (0..1) */
  opacity: number;
  /** Subtle warm/cool starlight tint */
  tint: string;
  /** Whether to draw a soft stellar halo + cross glint */
  isBright: boolean;
}

export interface Theme5OrbitRingSpec {
  id: 'inner' | 'mid' | 'outer';
  cssClass: string;
  periodSec: number;
  /** Symmetric bounding radius so CSS fill-box center locks strictly to (0, 0) */
  boundRadius: number;
  stars: readonly Theme5OrbitStar[];
}

export const THEME5_STARFIELD_PIVOT = {
  x: 474,
  y: 56,
} as const;

/** Safe exclusion radius around the night crescent moon center (474, 48) relative to pivot */
export const THEME5_MOON_CLEARANCE_PX = 40;

const STAR_TINTS: readonly string[] = [
  '#FFFFFF',
  '#FFFDF2',
  '#E0F2FE',
  '#FEF3C7',
  '#F8FAFC',
];

function createSeededRng(seed: number): () => number {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildRingStars(params: {
  count: number;
  minOrbitR: number;
  maxOrbitR: number;
  minStarR: number;
  maxStarR: number;
  minOpacity: number;
  maxOpacity: number;
  brightEvery: number;
  seed: number;
}): Theme5OrbitStar[] {
  const rng = createSeededRng(params.seed);
  const stars: Theme5OrbitStar[] = [];
  const baseStep = (Math.PI * 2) / params.count;

  for (let i = 0; i < params.count; i++) {
    const jitterAngle = (rng() - 0.5) * baseStep * 0.55;
    const angle = i * baseStep + jitterAngle;
    const radialFraction = (i % 3) / 2.2 + rng() * 0.35;
    const orbitRadius = Number(
      Math.max(
        THEME5_MOON_CLEARANCE_PX,
        Math.min(
          params.maxOrbitR,
          params.minOrbitR + (params.maxOrbitR - params.minOrbitR) * Math.min(1, radialFraction)
        )
      ).toFixed(1)
    );
    const x = Number((Math.cos(angle) * orbitRadius).toFixed(1));
    const y = Number((Math.sin(angle) * orbitRadius).toFixed(1));
    const r = Number((params.minStarR + rng() * (params.maxStarR - params.minStarR)).toFixed(2));
    const opacity = Number(
      (params.minOpacity + rng() * (params.maxOpacity - params.minOpacity)).toFixed(2)
    );
    const tint = STAR_TINTS[(i + Math.floor(rng() * STAR_TINTS.length)) % STAR_TINTS.length];
    const isBright = params.brightEvery > 0 && i % params.brightEvery === 0;

    stars.push({
      x,
      y,
      orbitRadius,
      r,
      opacity,
      tint,
      isBright,
    });
  }

  return stars;
}

export const THEME5_STARFIELD_RINGS: readonly Theme5OrbitRingSpec[] = [
  {
    id: 'inner',
    cssClass: 'tv-star-orbit-inner',
    periodSec: 42,
    boundRadius: 150,
    stars: buildRingStars({
      count: 10,
      minOrbitR: 54,
      maxOrbitR: 136,
      minStarR: 1.05,
      maxStarR: 1.55,
      minOpacity: 0.62,
      maxOpacity: 0.92,
      brightEvery: 3,
      seed: 107,
    }),
  },
  {
    id: 'mid',
    cssClass: 'tv-star-orbit-mid',
    periodSec: 60,
    boundRadius: 340,
    stars: buildRingStars({
      count: 16,
      minOrbitR: 158,
      maxOrbitR: 326,
      minStarR: 0.95,
      maxStarR: 1.5,
      minOpacity: 0.52,
      maxOpacity: 0.88,
      brightEvery: 4,
      seed: 211,
    }),
  },
  {
    id: 'outer',
    cssClass: 'tv-star-orbit-outer',
    periodSec: 84,
    boundRadius: 510,
    stars: buildRingStars({
      count: 16,
      minOrbitR: 346,
      maxOrbitR: 496,
      minStarR: 0.85,
      maxStarR: 1.35,
      minOpacity: 0.44,
      maxOpacity: 0.78,
      brightEvery: 5,
      seed: 313,
    }),
  },
] as const;
