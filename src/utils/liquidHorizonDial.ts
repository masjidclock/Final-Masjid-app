/**
 * Pure geometry, wave math, theme-adaptive color harmonization, visibility transition,
 * and Canvas 2D renderer for the Rain/Storm Liquid Horizon Countdown Dial Effect.
 *
 * Based on the LiquidHorizonProgressRing reference:
 * - Circular bowl clip (`bowlR`) nestled cleanly inside the Countdown Clock dial.
 * - Rising water horizon driven by ascending countdown progress (`0% -> 100%`).
 * - Smooth 1800ms-cycle harmonic wave oscillation (`sin(normX * 3.5 + wavePhase)`),
 *   layered with a subtle back depth wave, vertical liquid depth gradient, luminous
 *   theme-matched meniscus crest highlight, soft surface specular sheen, and curved
 *   inner glass bowl reflection.
 * - Activates automatically ONLY during Rain or Storm weather and fades out smoothly
 *   when weather changes to any other condition.
 * - Android TV safe: pure Canvas 2D, zero Gaussian blur filters, 30fps / 1.5x DPR cap on TV.
 */

import { clamp01, clampRange, formatRgba, parseCssColorToRgb, type RgbColor } from './cometProgressRing';

export interface LiquidHorizonPalette {
  waterTopColor: string;
  waterMidColor: string;
  waterBottomColor: string;
  backWaveColor: string;
  crestStrokeColor: string;
  crestGlowColor: string;
  surfaceReflectionColor: string;
  bowlRimColor: string;
  innerHighlightColor: string;
}

export interface LiquidHorizonPaletteInput {
  /** Primary theme water hue (e.g. theme.accentEmerald or theme accent) */
  waterAccentColor: string;
  /** Theme highlight color for the luminous wave crest (e.g. theme.accentGold) */
  crestHighlightColor: string;
  /** True on light themes (e.g. Daylight Ceramic White) */
  isLight?: boolean;
  /** True during final 60 seconds when countdown ring switches to urgent rose */
  isFinalMin?: boolean;
  /** True when active weather is Storm (slightly livelier specular energy) */
  isStorm?: boolean;
}

export interface LiquidHorizonDrawParams {
  /** Normalized ascending countdown progress in [0, 1] */
  progress: number;
  /** Current linear wave phase in radians [0, 2*PI) */
  wavePhaseRad: number;
  /** Smooth fade/presence factor in [0, 1] for entrance & disappearance transitions */
  visibility: number;
  /** Logical canvas square size in CSS pixels */
  sizePx: number;
  /** Circular inner bowl radius in CSS pixels (tucked inside progress ring) */
  bowlRadiusPx: number;
  /** Theme-adapted water palette */
  palette: LiquidHorizonPalette;
  /** Storm weather adds gently livelier wave amplitude */
  isStorm?: boolean;
  /** Light themes keep lower saturation/alpha so dark digits stay crisp */
  isLight?: boolean;
}

export const LIQUID_WAVE_CYCLE_MS = 1800;
export const LIQUID_STORM_WAVE_CYCLE_MS = 1480;
export const LIQUID_FADE_IN_MS = 650;
export const LIQUID_FADE_OUT_MS = 820;

const DEFAULT_WATER_RGB: RgbColor = { r: 16, g: 185, b: 129 }; // #10B981
const DEFAULT_CREST_RGB: RgbColor = { r: 245, g: 197, b: 24 }; // #F5C518
const FINAL_MIN_ROSE_RGB: RgbColor = { r: 251, g: 113, b: 133 }; // #FB7185

/**
 * Returns true ONLY when the active weather condition is Rain or Storm.
 */
export function isLiquidHorizonWeatherActive(weatherCondition: string | null | undefined): boolean {
  if (!weatherCondition) return false;
  const normalized = weatherCondition.trim().toLowerCase();
  return normalized === 'rain' || normalized === 'storm';
}

export function isLiquidHorizonStorm(weatherCondition: string | null | undefined): boolean {
  if (!weatherCondition) return false;
  return weatherCondition.trim().toLowerCase() === 'storm';
}

function mixRgb(a: RgbColor, b: RgbColor, t: number): RgbColor {
  const f = clamp01(t);
  return {
    r: Math.round(a.r + (b.r - a.r) * f),
    g: Math.round(a.g + (b.g - a.g) * f),
    b: Math.round(a.b + (b.b - a.b) * f),
  };
}

function scaleRgb(rgb: RgbColor, factor: number): RgbColor {
  return {
    r: Math.round(clampRange(rgb.r * factor, 0, 255)),
    g: Math.round(clampRange(rgb.g * factor, 0, 255)),
    b: Math.round(clampRange(rgb.b * factor, 0, 255)),
  };
}

/**
 * Automatically derives water fill gradient, deeper back-wave tone, meniscus crest highlight,
 * specular reflection, and bowl rim tint from the active theme's color palette.
 */
export function resolveLiquidHorizonPalette(input: LiquidHorizonPaletteInput): LiquidHorizonPalette {
  const isLight = Boolean(input.isLight);
  const isFinalMin = Boolean(input.isFinalMin);
  const isStorm = Boolean(input.isStorm);

  const rawWater = parseCssColorToRgb(input.waterAccentColor, DEFAULT_WATER_RGB);
  const rawCrest = parseCssColorToRgb(input.crestHighlightColor, DEFAULT_CREST_RGB);

  // Keep liquid water body vibrant and true to the active theme (avoid muddying green + pink into grey),
  // while smoothly harmonizing the luminous wave crest & subtle rim during the final minute.
  const waterRgb = rawWater;
  const crestRgb = isFinalMin ? mixRgb(rawCrest, FINAL_MIN_ROSE_RGB, 0.38) : rawCrest;

  // Deepen the lower liquid depth and back wave for natural underwater dimensionality
  const deepWaterRgb = isLight ? mixRgb(waterRgb, { r: 15, g: 45, b: 65 }, 0.18) : scaleRgb(waterRgb, 0.60);
  const backWaveRgb = isLight ? mixRgb(waterRgb, { r: 30, g: 64, b: 96 }, 0.24) : scaleRgb(waterRgb, 0.76);
  const shimmerRgb = mixRgb(crestRgb, { r: 255, g: 255, b: 255 }, isLight ? 0.55 : 0.45);
  const rimRgb = isFinalMin ? mixRgb(waterRgb, FINAL_MIN_ROSE_RGB, 0.28) : waterRgb;

  const alphaBoost = isStorm ? 1.06 : 1.0;

  return {
    waterTopColor: formatRgba(waterRgb, (isLight ? 0.24 : 0.40) * alphaBoost),
    waterMidColor: formatRgba(waterRgb, (isLight ? 0.30 : 0.46) * alphaBoost),
    waterBottomColor: formatRgba(deepWaterRgb, (isLight ? 0.36 : 0.58) * alphaBoost),
    backWaveColor: formatRgba(backWaveRgb, (isLight ? 0.16 : 0.26) * alphaBoost),
    crestStrokeColor: formatRgba(crestRgb, isLight ? 0.84 : 0.92),
    crestGlowColor: formatRgba(crestRgb, isLight ? 0.22 : 0.30),
    surfaceReflectionColor: formatRgba(shimmerRgb, isLight ? 0.26 : 0.24),
    bowlRimColor: formatRgba(rimRgb, isLight ? 0.48 : 0.56),
    innerHighlightColor: isLight ? 'rgba(255, 255, 255, 0.45)' : 'rgba(255, 255, 255, 0.16)',
  };
}

/**
 * Computes exact wall-clock transition visibility [0..1] from transition start timestamp so
 * fade-in (650ms) and smooth disappearance (800ms) always complete on time regardless of
 * frame rate or Android TV rAF throttling.
 */
export function computeLiquidVisibilityAtTime(params: {
  startVisibility: number;
  targetActive: boolean;
  elapsedMs: number;
}): number {
  const start = clamp01(params.startVisibility);
  const elapsed = Math.max(0, Number.isFinite(params.elapsedMs) ? params.elapsedMs : 0);
  if (params.targetActive) {
    return clamp01(start + elapsed / LIQUID_FADE_IN_MS);
  }
  return clamp01(start - elapsed / LIQUID_FADE_OUT_MS);
}

/**
 * Advances smooth visibility [0..1] toward Rain/Storm presence for discrete step callers.
 */
export function advanceLiquidVisibility(
  currentVisibility: number,
  targetActive: boolean,
  dtMs: number
): number {
  return computeLiquidVisibilityAtTime({
    startVisibility: currentVisibility,
    targetActive,
    elapsedMs: dtMs,
  });
}

/**
 * Computes water horizon Y and harmonic front/back wave surface coordinates matching
 * the reference `sin(normX * 3.5 + wavePhase) * 6dp` specification, with smooth edge
 * damping near 0% and 100% progress so the wave blends naturally with the circular bowl.
 */
export function computeLiquidWaveMetrics(params: {
  progress: number;
  centerY: number;
  bowlRadiusPx: number;
  visibility: number;
  isStorm?: boolean;
}): {
  waterY: number;
  waveAmplitudePx: number;
  effectiveProgress: number;
} {
  const vis = clamp01(params.visibility);
  // Symmetric smoothstep for silky water arrival and smooth draining disappearance
  const easedVis = vis * vis * (3 - 2 * vis);
  const rawProgress = clamp01(params.progress);
  // Subtle baseline water presence (at least 6% visible surface when countdown just started)
  // multiplied by eased visibility so water smoothly rises from the bottom when rain starts
  const effectiveProgress = clamp01(Math.max(0.06, rawProgress) * easedVis);

  const bowlR = Math.max(1, params.bowlRadiusPx);
  const waterY = params.centerY + bowlR - effectiveProgress * (bowlR * 2);

  // Reference 6dp wave amplitude scaled proportionally to bowlR (~152dp reference -> ~0.0395 * bowlR)
  const baseAmp = bowlR * 0.0395 * (params.isStorm ? 1.24 : 1.0);
  // Taper wave amplitude smoothly near empty (0) and completely full (1) edges of the circle
  const edgeDamp = Math.sin(clamp01(effectiveProgress) * Math.PI);
  const waveAmplitudePx = baseAmp * Math.max(0.18, edgeDamp) * easedVis;

  return {
    waterY,
    waveAmplitudePx,
    effectiveProgress,
  };
}

export function sampleLiquidWaveY(
  normX: number,
  waterY: number,
  waveAmplitudePx: number,
  wavePhaseRad: number,
  layer: 'front' | 'back'
): number {
  if (layer === 'back') {
    return (
      waterY -
      waveAmplitudePx * 0.36 +
      Math.sin(normX * 2.85 - wavePhaseRad * 0.76 + 1.85) * (waveAmplitudePx * 0.82)
    );
  }
  return (
    waterY +
    Math.sin(normX * 3.5 + wavePhaseRad) * waveAmplitudePx +
    Math.cos(normX * 6.0 - wavePhaseRad * 0.62) * (waveAmplitudePx * 0.16)
  );
}

/**
 * Adaptive frame interval & DPR cap so Android TV stays smooth with minimal GPU/CPU load.
 */
export function resolveLiquidDialPerformanceBudget(
  isAndroidTv: boolean,
  devicePixelRatio = 1
): {
  frameIntervalMs: number;
  dpr: number;
  sampleStepPx: number;
} {
  const safeDpr = Number.isFinite(devicePixelRatio) && devicePixelRatio > 0 ? devicePixelRatio : 1;
  if (isAndroidTv) {
    return {
      frameIntervalMs: 33, // ~30fps on Android TV WebView
      dpr: Math.min(safeDpr, 1.5),
      sampleStepPx: 5,
    };
  }
  return {
    frameIntervalMs: 16, // ~60fps on desktop/modern displays
    dpr: Math.min(safeDpr, 2),
    sampleStepPx: 4,
  };
}

/**
 * Draws the theme-adapted Liquid Horizon Water Effect onto a Canvas 2D context.
 */
export function drawLiquidHorizonDial(
  ctx: CanvasRenderingContext2D,
  params: LiquidHorizonDrawParams,
  sampleStepPx = 4
): void {
  const size = Math.max(1, params.sizePx);
  ctx.clearRect(0, 0, size, size);

  const vis = clamp01(params.visibility);
  if (vis <= 0.002) {
    return;
  }

  const easedAlpha = vis * vis * (3 - 2 * vis);
  const cx = size / 2;
  const cy = size / 2;
  const bowlR = Math.min(Math.max(8, params.bowlRadiusPx), size / 2 - 2);
  const step = Math.max(2, Math.floor(sampleStepPx));

  const { waterY, waveAmplitudePx } = computeLiquidWaveMetrics({
    progress: params.progress,
    centerY: cy,
    bowlRadiusPx: bowlR,
    visibility: vis,
    isStorm: params.isStorm,
  });

  const leftX = cx - bowlR;
  const rightX = cx + bowlR;
  const bottomY = cy + bowlR + 2;

  ctx.save();
  ctx.globalAlpha = easedAlpha;

  // Clip strictly inside the circular bowl
  ctx.beginPath();
  ctx.arc(cx, cy, bowlR, 0, Math.PI * 2);
  ctx.clip();

  // 1. Back Translucent Depth Wave (counter-drifting for liquid dimensionality)
  ctx.beginPath();
  ctx.moveTo(leftX, bottomY);
  for (let dx = -bowlR; dx <= bowlR; dx += step) {
    const normX = dx / bowlR;
    const wy = sampleLiquidWaveY(normX, waterY, waveAmplitudePx, params.wavePhaseRad, 'back');
    ctx.lineTo(cx + dx, wy);
  }
  ctx.lineTo(
    rightX,
    sampleLiquidWaveY(1, waterY, waveAmplitudePx, params.wavePhaseRad, 'back')
  );
  ctx.lineTo(rightX, bottomY);
  ctx.closePath();
  ctx.fillStyle = params.palette.backWaveColor;
  ctx.fill();

  // 2. Front Rich Liquid Fill with Vertical Depth Gradient
  const frontPoints: Array<{ x: number; y: number }> = [];
  for (let dx = -bowlR; dx <= bowlR; dx += step) {
    const normX = dx / bowlR;
    frontPoints.push({
      x: cx + dx,
      y: sampleLiquidWaveY(normX, waterY, waveAmplitudePx, params.wavePhaseRad, 'front'),
    });
  }
  if (frontPoints[frontPoints.length - 1]?.x < rightX) {
    frontPoints.push({
      x: rightX,
      y: sampleLiquidWaveY(1, waterY, waveAmplitudePx, params.wavePhaseRad, 'front'),
    });
  }

  ctx.beginPath();
  ctx.moveTo(leftX, bottomY);
  for (let i = 0; i < frontPoints.length; i++) {
    ctx.lineTo(frontPoints[i].x, frontPoints[i].y);
  }
  ctx.lineTo(rightX, bottomY);
  ctx.closePath();

  const gradTop = Math.max(cy - bowlR, waterY - waveAmplitudePx);
  const liquidGrad = ctx.createLinearGradient(0, gradTop, 0, cy + bowlR);
  liquidGrad.addColorStop(0, params.palette.waterTopColor);
  liquidGrad.addColorStop(0.45, params.palette.waterMidColor);
  liquidGrad.addColorStop(1, params.palette.waterBottomColor);
  ctx.fillStyle = liquidGrad;
  ctx.fill();

  // 3. Soft Underwater Specular Reflection Ribbon just beneath the front wave surface
  ctx.beginPath();
  for (let i = 0; i < frontPoints.length; i++) {
    const pt = frontPoints[i];
    if (i === 0) ctx.moveTo(pt.x, pt.y + 4);
    else ctx.lineTo(pt.x, pt.y + 4);
  }
  ctx.lineWidth = Math.max(4, bowlR * 0.045);
  ctx.lineCap = 'round';
  ctx.strokeStyle = params.palette.surfaceReflectionColor;
  ctx.stroke();

  // 4. Luminous Meniscus Horizon Crest Highlight (matching the golden crest line in reference)
  ctx.beginPath();
  for (let i = 0; i < frontPoints.length; i++) {
    const pt = frontPoints[i];
    if (i === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  }
  ctx.lineWidth = Math.max(4.5, bowlR * 0.032);
  ctx.lineCap = 'round';
  ctx.strokeStyle = params.palette.crestGlowColor;
  ctx.stroke();

  ctx.beginPath();
  for (let i = 0; i < frontPoints.length; i++) {
    const pt = frontPoints[i];
    if (i === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  }
  ctx.lineWidth = Math.max(1.8, bowlR * 0.0115);
  ctx.strokeStyle = params.palette.crestStrokeColor;
  ctx.stroke();

  // 5. Subtle Curved Lower-Bowl Glass Caustic Reflection inside the submerged region
  const lowerGlow = ctx.createRadialGradient(
    cx,
    cy + bowlR * 0.78,
    bowlR * 0.08,
    cx,
    cy + bowlR * 0.85,
    bowlR * 0.65
  );
  lowerGlow.addColorStop(0, params.palette.innerHighlightColor);
  lowerGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = lowerGlow;
  ctx.fillRect(leftX, Math.max(cy - bowlR, waterY), bowlR * 2, bottomY - Math.max(cy - bowlR, waterY));

  ctx.restore();

  // 6. Clean Circular Bowl Rim Accent Stroke (matching reference 4dp stroke scaled proportionally)
  ctx.save();
  ctx.globalAlpha = easedAlpha;
  ctx.beginPath();
  ctx.arc(cx, cy, bowlR, 0, Math.PI * 2);
  ctx.lineWidth = Math.max(1.8, bowlR * 0.016);
  ctx.strokeStyle = params.palette.bowlRimColor;
  ctx.stroke();
  ctx.restore();
}
