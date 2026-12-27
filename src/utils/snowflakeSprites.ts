/**
 * Pure 6-Fold Symmetric Crystalline Snowflake Geometry & Pre-Rendered Sprite Bank
 *
 * Generates intricate hexagonal snowflake crystal line segments (dendrite, star-plate,
 * and fern-crystal variants) and pre-renders them across discrete rotation steps within
 * their 60-degree symmetry period so Android TV WebViews can render gently tumbling
 * crystalline snowflakes with a single flat `ctx.drawImage()` per flake (zero per-frame
 * vector strokes, zero `ctx.rotate()` matrix churn, 60fps locked).
 */

export type SnowflakeVariant = 0 | 1 | 2;

export interface SnowflakeSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  /** Relative stroke weight multiplier (1.0 = main arm, <1 = fine branch) */
  weight: number;
}

export const SNOWFLAKE_VARIANT_COUNT = 3;
/** 8 discrete angles across 60° symmetry (7.5° steps) gives smooth tumble with zero ctx.rotate() */
export const SNOWFLAKE_ROTATION_STEPS = 8;
export const SNOWFLAKE_SYMMETRY_DEG = 60;

/**
 * Pure math generator for 6-fold symmetric crystalline snowflake geometry in unit radius [-1, 1].
 * Strictly zero DOM dependencies so it can be unit-tested deterministically.
 */
export function buildSnowflakeGeometry(variant: SnowflakeVariant): SnowflakeSegment[] {
  const segments: SnowflakeSegment[] = [];
  const arms = 6;

  for (let a = 0; a < arms; a++) {
    const theta = (a * Math.PI) / 3; // 60° spacing
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);

    // Primary crystal arm from center to outer tip
    segments.push({
      x1: 0,
      y1: 0,
      x2: cosT * 0.94,
      y2: sinT * 0.94,
      weight: 1.0,
    });

    const addBranchPair = (dist: number, len: number, angleRad: number, weight: number) => {
      const bx = cosT * dist;
      const by = sinT * dist;
      for (const side of [-1, 1] as const) {
        const bAngle = theta + side * angleRad;
        segments.push({
          x1: bx,
          y1: by,
          x2: bx + Math.cos(bAngle) * len,
          y2: by + Math.sin(bAngle) * len,
          weight,
        });
      }
    };

    if (variant === 0) {
      // Classic Stellar Dendrite: hexagonal center ring + 2 bold chevron branch tiers
      const nextTheta = ((a + 1) * Math.PI) / 3;
      segments.push({
        x1: cosT * 0.24,
        y1: sinT * 0.24,
        x2: Math.cos(nextTheta) * 0.24,
        y2: Math.sin(nextTheta) * 0.24,
        weight: 0.72,
      });
      addBranchPair(0.45, 0.34, Math.PI / 3.1, 0.78);
      addBranchPair(0.72, 0.22, Math.PI / 3.2, 0.68);
    } else if (variant === 1) {
      // Star-Plate Crystal: crisp inner hexagon + mid-spoke diamond barbs + tip fork
      const nextTheta = ((a + 1) * Math.PI) / 3;
      segments.push({
        x1: cosT * 0.36,
        y1: sinT * 0.36,
        x2: Math.cos(nextTheta) * 0.36,
        y2: Math.sin(nextTheta) * 0.36,
        weight: 0.85,
      });
      addBranchPair(0.58, 0.26, Math.PI / 3.0, 0.76);
      addBranchPair(0.78, 0.16, Math.PI / 3.4, 0.64);
    } else {
      // Fern-Crystal Showcase Flake: 3 delicate ascending chevron tiers
      addBranchPair(0.32, 0.28, Math.PI / 3.0, 0.74);
      addBranchPair(0.56, 0.30, Math.PI / 3.1, 0.76);
      addBranchPair(0.76, 0.18, Math.PI / 3.3, 0.65);
    }
  }

  return segments;
}

/** Map any continuous angle in degrees to its pre-rendered rotation bucket within 60° symmetry */
export function resolveSnowflakeRotationIndex(
  angleDeg: number,
  steps: number = SNOWFLAKE_ROTATION_STEPS
): number {
  const safeSteps = Math.max(1, Math.floor(steps));
  const wrapped = ((angleDeg % SNOWFLAKE_SYMMETRY_DEG) + SNOWFLAKE_SYMMETRY_DEG) % SNOWFLAKE_SYMMETRY_DEG;
  return Math.min(safeSteps - 1, Math.floor((wrapped / SNOWFLAKE_SYMMETRY_DEG) * safeSteps));
}

/**
 * Draw a single crisp crystalline snowflake onto a 2D canvas context centered at `(cx, cy)`.
 * Renders a soft icy halo + cool frost edge (for light-theme legibility) + bright white core.
 */
export function drawSnowflakeCrystal(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  variant: SnowflakeVariant,
  rotationRad: number = 0,
  isLightTheme: boolean = false
): void {
  const segments = buildSnowflakeGeometry(variant);
  const cosR = Math.cos(rotationRad);
  const sinR = Math.sin(rotationRad);

  // 1. Subtle frosty aura around the crystal core
  const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius * 0.86);
  if (isLightTheme) {
    halo.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
    halo.addColorStop(0.45, 'rgba(186, 230, 253, 0.42)');
    halo.addColorStop(1, 'rgba(147, 197, 253, 0)');
  } else {
    halo.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
    halo.addColorStop(0.42, 'rgba(224, 242, 254, 0.24)');
    halo.addColorStop(1, 'rgba(186, 230, 253, 0)');
  }
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.86, 0, Math.PI * 2);
  ctx.fill();

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const strokePass = (color: string, widthScale: number) => {
    ctx.strokeStyle = color;
    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      const rx1 = seg.x1 * cosR - seg.y1 * sinR;
      const ry1 = seg.x1 * sinR + seg.y1 * cosR;
      const rx2 = seg.x2 * cosR - seg.y2 * sinR;
      const ry2 = seg.x2 * sinR + seg.y2 * cosR;
      ctx.lineWidth = Math.max(0.75, radius * 0.088 * seg.weight * widthScale);
      ctx.beginPath();
      ctx.moveTo(cx + rx1 * radius, cy + ry1 * radius);
      ctx.lineTo(cx + rx2 * radius, cy + ry2 * radius);
      ctx.stroke();
    }
  };

  // 2. Cool ice-blue outline pass so snowflake crystals pop crisply on light AND dark cards
  strokePass(
    isLightTheme ? 'rgba(56, 114, 178, 0.64)' : 'rgba(147, 197, 253, 0.52)',
    1.85
  );

  // 3. Razor-crisp pure white crystalline arms
  strokePass('#FFFFFF', 1.0);

  // 4. Tiny glistening center ice facet
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(cx, cy, Math.max(1.1, radius * 0.11), 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Pre-render a bank of `[variant][rotationStep]` offscreen snowflake sprites ONCE.
 * Drawing via `ctx.drawImage(bank[variant][rotIdx], ...)` keeps Android TV at a steady 60fps.
 */
export function buildSnowflakeSpriteBank(
  spriteSize: number = 44,
  isLightTheme: boolean = false
): HTMLCanvasElement[][] {
  const bank: HTMLCanvasElement[][] = [];
  const half = spriteSize * 0.5;
  const radius = spriteSize * 0.43;

  for (let v = 0; v < SNOWFLAKE_VARIANT_COUNT; v++) {
    const frames: HTMLCanvasElement[] = [];
    for (let step = 0; step < SNOWFLAKE_ROTATION_STEPS; step++) {
      const c = document.createElement('canvas');
      c.width = spriteSize;
      c.height = spriteSize;
      const g = c.getContext('2d');
      if (g) {
        const angleRad = ((step * SNOWFLAKE_SYMMETRY_DEG) / SNOWFLAKE_ROTATION_STEPS) * (Math.PI / 180);
        drawSnowflakeCrystal(g, half, half, radius, v as SnowflakeVariant, angleRad, isLightTheme);
      }
      frames.push(c);
    }
    bank.push(frames);
  }

  return bank;
}

export type SnowParticleKind = 'flake' | 'dot';

/**
 * Deterministic depth-of-field snow mix: ~40% detailed 6-pointed crystalline snowflakes
 * paired with ~60% soft powdery snow dots for natural atmospheric depth.
 */
export function resolveSnowParticleKind(index: number): SnowParticleKind {
  const mod = ((index % 5) + 5) % 5;
  return mod === 0 || mod === 2 ? 'flake' : 'dot';
}

/**
 * Pre-render a soft powdery snow-dot sprite ONCE (single hardware drawImage per dot).
 */
export function buildSnowDotSprite(isLightTheme: boolean = false): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 16;
  const g = c.getContext('2d');
  if (g) {
    const sg = g.createRadialGradient(8, 8, 0.5, 8, 8, 7.6);
    if (isLightTheme) {
      sg.addColorStop(0, 'rgba(255, 255, 255, 1)');
      sg.addColorStop(0.5, 'rgba(205, 232, 255, 0.92)');
      sg.addColorStop(0.82, 'rgba(125, 175, 224, 0.45)');
      sg.addColorStop(1, 'rgba(147, 197, 253, 0)');
    } else {
      sg.addColorStop(0, 'rgba(255, 255, 255, 1)');
      sg.addColorStop(0.52, 'rgba(240, 249, 255, 0.92)');
      sg.addColorStop(1, 'rgba(224, 242, 254, 0)');
    }
    g.fillStyle = sg;
    g.fillRect(0, 0, 16, 16);
  }
  return c;
}

/**
 * Pre-render a mixed set of tiny crystalline snowflakes and powdery snow puffs for card-top landing impacts.
 */
export function buildLandingSnowflakeSprites(isLightTheme: boolean = false): HTMLCanvasElement[] {
  const dot = buildSnowDotSprite(isLightTheme);
  const crystals = ([0, 1, 2] as SnowflakeVariant[]).map((v) => {
    const c = document.createElement('canvas');
    c.width = 32;
    c.height = 32;
    const g = c.getContext('2d');
    if (g) {
      drawSnowflakeCrystal(g, 16, 16, 13.5, v, (v * Math.PI) / 9, isLightTheme);
    }
    return c;
  });
  return [crystals[0], dot, crystals[1], dot, crystals[2]];
}
