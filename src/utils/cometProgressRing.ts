/**
 * Pure geometry, gradient, interpolation, and Canvas 2D renderer for the
 * Comet Trail Countdown Progress Ring (Theme-2 & Theme-3 Countdown Clock Page).
 *
 * Visual anatomy:
 * 1. Subtle full base track circle (10% alpha).
 * 2. Full clockwise elapsed progress arc from 12 o'clock (-90deg) with an exponential
 *    sweep-gradient fade from dim tail (12% alpha) into luminous theme accent color.
 * 3. Distinct tapered Comet Tail Plume trailing behind the moving comet head:
 *    - Soft widening outer glow wake in theme accent color (0 -> 34% alpha)
 *    - Tapered saturated accent comet body
 *    - Tapered white-hot inner plasma core streak merging seamlessly into the comet head
 * 4. Blazing Comet Head at tipCenter: radial bloom + accent halo disc + pure white core.
 *
 * Android TV safe: zero SVG/CSS Gaussian blur filters, native createConicGradient
 * with automatic segmented-arc fallback for older Android WebViews (API 21+).
 */

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface CometGradientStop {
  offset: number;
  color: string;
}

export interface CometTipPosition {
  x: number;
  y: number;
  angleDeg: number;
  angleRad: number;
}

export interface CometRingGeometry {
  sizePx: number;
  centerX: number;
  centerY: number;
  strokeWidthPx: number;
  radiusPx: number;
  haloRadiusPx: number;
  outerGlowRadiusPx: number;
  coreRadiusPx: number;
}

export interface CometTailSegment {
  /** Normalized position along tail: 0 = dim tail end, 1 = blazing comet head */
  t: number;
  startRad: number;
  endRad: number;
  glowWidthPx: number;
  glowAlpha: number;
  bodyWidthPx: number;
  bodyAlpha: number;
  coreWidthPx: number;
  coreAlpha: number;
}

export interface CometDrawParams {
  /** Normalized ascending countdown progress in [0, 1] */
  progress: number;
  /** Theme accent color (e.g. theme.accentGold or final-minute #FB7185) */
  accentColor: string;
  /** Optional ending accent color for a solid vibrant two-color neon gradient arc (e.g. Neon Lime -> Neon Lemon) */
  accentEndColor?: string;
  /** True when rendering on a light theme (e.g. Daylight Ceramic White) */
  isLight?: boolean;
  /** Logical canvas size in CSS pixels (default 452px) */
  sizePx: number;
  /** Ring stroke width in CSS pixels (scaled from 920-space strokeWidth=24 -> ~11.79px) */
  strokeWidthPx: number;
  /** Ring radius in CSS pixels (scaled from 920-space radius=408 -> ~200.45px) */
  radiusPx: number;
  /** Optional subtle ambient breathing pulse in [0, 1] for luminous head modulation */
  pulse?: number;
}

export const COMET_MIN_VISIBLE_SWEEP_DEG = 0.5;
export const COMET_FALLBACK_SEGMENTS = 44;
export const COMET_TAIL_SEGMENTS = 22;

const DEFAULT_ACCENT_RGB: RgbColor = { r: 16, g: 185, b: 129 }; // #10B981

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

export function clampRange(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

/**
 * Parses #RGB, #RRGGBB, rgb(...), or rgba(...) CSS colors into RGB channels.
 */
export function parseCssColorToRgb(color: string, fallback: RgbColor = DEFAULT_ACCENT_RGB): RgbColor {
  if (typeof color !== 'string') return fallback;
  const trimmed = color.trim();

  const hexMatch = trimmed.match(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/);
  if (hexMatch) {
    const hex = hexMatch[1];
    if (hex.length === 3) {
      return {
        r: parseInt(hex[0] + hex[0], 16),
        g: parseInt(hex[1] + hex[1], 16),
        b: parseInt(hex[2] + hex[2], 16),
      };
    }
    return {
      r: parseInt(hex.slice(0, 2), 16),
      g: parseInt(hex.slice(2, 4), 16),
      b: parseInt(hex.slice(4, 6), 16),
    };
  }

  const rgbMatch = trimmed.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i);
  if (rgbMatch) {
    return {
      r: Math.round(clampRange(Number(rgbMatch[1]), 0, 255)),
      g: Math.round(clampRange(Number(rgbMatch[2]), 0, 255)),
      b: Math.round(clampRange(Number(rgbMatch[3]), 0, 255)),
    };
  }

  return fallback;
}

export function formatRgba(rgb: RgbColor, alpha: number): string {
  const a = Math.round(clamp01(alpha) * 1000) / 1000;
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${a})`;
}

export function lerpRgbColor(start: RgbColor, end: RgbColor, t: number): RgbColor {
  const clamped = clamp01(t);
  return {
    r: Math.round(start.r + (end.r - start.r) * clamped),
    g: Math.round(start.g + (end.g - start.g) * clamped),
    b: Math.round(start.b + (end.b - start.b) * clamped),
  };
}

/**
 * Derives scaled Comet ring dimensions proportional to the 340dp reference specification:
 * - strokePx ~ 10dp / 340dp
 * - haloRadius ~ 16dp (1.6x stroke)
 * - coreRadius ~ 5dp (0.5x stroke)
 */
export function computeCometRingGeometry(
  sizePx: number,
  strokeWidthPx: number,
  radiusPx: number
): CometRingGeometry {
  const safeSize = Math.max(1, sizePx);
  const safeStroke = Math.max(1, strokeWidthPx);
  const center = safeSize / 2;
  const maxSafeRadius = Math.max(1, center - safeStroke * 0.6);
  const safeRadius = Math.min(Math.max(1, radiusPx), maxSafeRadius);
  const availableEdgeMargin = Math.max(safeStroke, center - safeRadius);

  const haloRadiusPx = Math.min(safeStroke * 1.48, availableEdgeMargin * 0.82);
  const outerGlowRadiusPx = Math.min(safeStroke * 2.15, availableEdgeMargin * 0.96);
  const coreRadiusPx = Math.max(2, safeStroke * 0.54);

  return {
    sizePx: safeSize,
    centerX: center,
    centerY: center,
    strokeWidthPx: safeStroke,
    radiusPx: safeRadius,
    haloRadiusPx,
    outerGlowRadiusPx,
    coreRadiusPx,
  };
}

/**
 * Computes the clockwise sweep angle (0..360 deg) and comet head coordinates starting from 12 o'clock (-90deg).
 */
export function computeCometTipPosition(
  progress: number,
  centerX: number,
  centerY: number,
  radiusPx: number
): CometTipPosition {
  const p = clamp01(progress);
  const sweepAngle = 360 * p;
  const angleDeg = -90 + sweepAngle;
  const angleRad = (angleDeg * Math.PI) / 180;
  return {
    x: centerX + radiusPx * Math.cos(angleRad),
    y: centerY + radiusPx * Math.sin(angleRad),
    angleDeg,
    angleRad,
  };
}

export interface CometRibbonPoint {
  x: number;
  y: number;
}

export interface CometRibbonGeometry {
  outerPoints: CometRibbonPoint[];
  innerPoints: CometRibbonPoint[];
  tailStartRad: number;
  endRad: number;
  spanDeg: number;
  tipX: number;
  tipY: number;
  endHalfWidthPx: number;
}

/**
 * Computes the trailing luminous comet tail arc length in degrees (never exceeding the swept arc).
 * Sweeps up to 125deg behind the comet head so the luminous tapered tail is unmistakable
 * across early, mid, and final-minute countdown progress.
 */
export function computeCometTailSpanDeg(sweepDeg: number): number {
  const clamped = clampRange(sweepDeg, 0, 360);
  if (clamped <= COMET_MIN_VISIBLE_SWEEP_DEG) return 0;
  const desired = Math.max(28, Math.min(125, clamped * 0.72));
  return Math.min(clamped, desired);
}

/**
 * Computes tapered comet tail segments from back-of-tail (t=0) to blazing head (t=1).
 * Used for legacy Android WebViews without createConicGradient (butt-joined with zero overlap
 * so semi-transparent strokes never create double-alpha banding) and for tail profile inspection.
 */
export function computeCometTailSegments(
  progress: number,
  strokeWidthPx: number,
  isLight = false,
  segmentCount = COMET_TAIL_SEGMENTS
): CometTailSegment[] {
  const sweepDeg = 360 * clamp01(progress);
  const tailSpanDeg = computeCometTailSpanDeg(sweepDeg);
  if (tailSpanDeg <= 0) return [];

  const count = Math.max(6, Math.floor(segmentCount));
  const startRad = -Math.PI / 2;
  const endRad = startRad + (sweepDeg * Math.PI) / 180;
  const tailSpanRad = (tailSpanDeg * Math.PI) / 180;
  const tailStartRad = endRad - tailSpanRad;

  const segments: CometTailSegment[] = [];
  for (let i = 0; i < count; i++) {
    const t0 = i / count;
    const t1 = (i + 1) / count;
    const tMid = (t0 + t1) * 0.5;
    const easeQuad = tMid * tMid;
    const easeCubic = easeQuad * tMid;

    // White-hot inner plasma core streaks along the front 78% of the comet tail
    const coreLocal = clamp01((tMid - 0.22) / 0.78);
    const coreEase = coreLocal * coreLocal;

    segments.push({
      t: tMid,
      startRad: tailStartRad + tailSpanRad * t0,
      endRad: tailStartRad + tailSpanRad * t1,
      glowWidthPx: strokeWidthPx * (0.20 + 2.15 * Math.pow(tMid, 1.15)),
      glowAlpha: (isLight ? 0.44 : 0.42) * easeQuad,
      bodyWidthPx: strokeWidthPx * (0.22 + 0.90 * Math.pow(tMid, 0.9)),
      bodyAlpha: 0.12 + 0.88 * easeQuad,
      coreWidthPx: strokeWidthPx * (0.06 + 0.56 * coreLocal),
      coreAlpha: (isLight ? 0.92 : 0.98) * coreEase + 0.04 * easeCubic,
    });
  }

  return segments;
}

/**
 * Generates the exact outer & inner boundary curves of a single smooth tapered crescent ribbon
 * trailing clockwise behind the comet head. Filling this single closed path with a native
 * conic gradient eliminates overlapping-segment alpha striping completely.
 */
export function computeTaperedCometRibbonPoints(params: {
  centerX: number;
  centerY: number;
  radiusPx: number;
  endRad: number;
  spanDeg: number;
  startWidthPx: number;
  endWidthPx: number;
  widthExponent?: number;
  steps?: number;
}): CometRibbonGeometry {
  const safeSpanDeg = clampRange(params.spanDeg, 0, 355);
  const spanRad = (safeSpanDeg * Math.PI) / 180;
  const tailStartRad = params.endRad - spanRad;
  const count = Math.max(12, Math.floor(params.steps ?? 36));
  const exp = params.widthExponent ?? 1.0;

  const outerPoints: CometRibbonPoint[] = [];
  const innerPoints: CometRibbonPoint[] = [];

  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const angle = tailStartRad + spanRad * t;
    const widthT = Math.pow(t, exp);
    const halfW = (params.startWidthPx + (params.endWidthPx - params.startWidthPx) * widthT) * 0.5;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);

    outerPoints.push({
      x: params.centerX + (params.radiusPx + halfW) * cosA,
      y: params.centerY + (params.radiusPx + halfW) * sinA,
    });
    innerPoints.push({
      x: params.centerX + Math.max(1, params.radiusPx - halfW) * cosA,
      y: params.centerY + Math.max(1, params.radiusPx - halfW) * sinA,
    });
  }

  return {
    outerPoints,
    innerPoints,
    tailStartRad,
    endRad: params.endRad,
    spanDeg: safeSpanDeg,
    tipX: params.centerX + params.radiusPx * Math.cos(params.endRad),
    tipY: params.centerY + params.radiusPx * Math.sin(params.endRad),
    endHalfWidthPx: params.endWidthPx * 0.5,
  };
}

/**
 * Computes the base swept progress gradient stops matching the reference CometTrailProgressRing,
 * keeping the earlier elapsed arc clearly readable while ramping exponentially into the
 * luminous comet tail & white head.
 *
 * Includes a seamless wrap guard past the front round cap so the round tail cap
 * poking slightly counter-clockwise past 12 o'clock never samples the white head color.
 */
export function computeCometGradientStops(
  progress: number,
  accentRgb: RgbColor,
  isLight = false,
  accentEndRgb?: RgbColor
): CometGradientStop[] {
  const p = clamp01(progress);
  const tailAlpha = isLight ? 0.16 : accentEndRgb ? 0.14 : 0.12;
  const tailColor = formatRgba(accentRgb, tailAlpha);
  const midRgb = accentEndRgb ? lerpRgbColor(accentRgb, accentEndRgb, 0.35) : accentRgb;
  const midLowColor = formatRgba(midRgb, isLight ? 0.30 : accentEndRgb ? 0.28 : 0.26);
  const bodyColor = formatRgba(accentEndRgb ?? accentRgb, 1);
  const headColor = '#FFFFFF';

  const midStop = clampRange(p * 0.50, 0.006, 0.94);
  const bodyStop = clampRange(p * 0.85, Math.max(0.01, midStop + 0.004), 0.98);
  const headStop = clampRange(p, Math.max(0.02, bodyStop + 0.005), 1.0);

  const stops: CometGradientStop[] = [
    { offset: 0, color: tailColor },
    { offset: midStop, color: midLowColor },
    { offset: bodyStop, color: bodyColor },
    { offset: headStop, color: headColor },
  ];

  // Protect the rounded head cap just past `headStop` while keeping the wrap-around
  // region near 1.0 matched to `tailColor` so the rounded start cap at 12 o'clock stays dim.
  if (headStop < 0.95) {
    const headCapGuard = Math.min(0.96, headStop + 0.025);
    const tailDrop = Math.min(0.975, headCapGuard + 0.01);
    stops.push({ offset: headCapGuard, color: headColor });
    stops.push({ offset: tailDrop, color: tailColor });
    stops.push({ offset: 1, color: tailColor });
  } else if (headStop < 1) {
    stops.push({ offset: 1, color: headColor });
  }

  return stops;
}

/**
 * Computes smooth sub-second visual progress between 1-second integer countdown ticks
 * without altering the underlying countdown timing or exceeding the next second's bound.
 */
export function computeCometInterpolatedProgress(params: {
  baseProgress: number;
  nextTickProgress: number;
  elapsedSinceTickMs: number;
  tickDurationMs?: number;
  active: boolean;
  secondsRemaining: number;
}): number {
  const base = clamp01(params.baseProgress);
  if (!params.active || params.secondsRemaining <= 0) {
    return base;
  }
  const next = clamp01(Math.max(base, params.nextTickProgress));
  const durationMs = Math.max(100, params.tickDurationMs ?? 1000);
  const frac = clamp01(params.elapsedSinceTickMs / durationMs);
  return clamp01(base + (next - base) * frac);
}

/**
 * Adaptive frame interval & DPR cap so Android TV stays silky smooth with minimal CPU/GPU load.
 */
export function resolveCometPerformanceBudget(isAndroidTv: boolean, devicePixelRatio = 1): {
  frameIntervalMs: number;
  dpr: number;
} {
  const safeDpr = Number.isFinite(devicePixelRatio) && devicePixelRatio > 0 ? devicePixelRatio : 1;
  if (isAndroidTv) {
    return {
      frameIntervalMs: 33, // ~30fps on Android TV WebView: smooth motion, half the GPU bandwidth
      dpr: Math.min(safeDpr, 1.5),
    };
  }
  return {
    frameIntervalMs: 16, // ~60fps on desktop/modern displays
    dpr: Math.min(safeDpr, 2),
  };
}

function interpolateSegmentColor(
  t: number,
  accentRgb: RgbColor,
  tailAlpha: number,
  accentEndRgb?: RgbColor
): string {
  const clamped = clamp01(t);
  if (clamped <= 0.85) {
    const rawT = clamped / 0.85;
    const localT = Math.pow(rawT, 1.8);
    const alpha = tailAlpha + (1 - tailAlpha) * localT;
    const segRgb = accentEndRgb ? lerpRgbColor(accentRgb, accentEndRgb, Math.pow(rawT, 1.35)) : accentRgb;
    return formatRgba(segRgb, alpha);
  }
  const localT = (clamped - 0.85) / 0.15;
  const tipBase = accentEndRgb ?? accentRgb;
  const r = Math.round(tipBase.r + (255 - tipBase.r) * localT);
  const g = Math.round(tipBase.g + (255 - tipBase.g) * localT);
  const b = Math.round(tipBase.b + (255 - tipBase.b) * localT);
  return `rgba(${r}, ${g}, ${b}, 1)`;
}

/**
 * Traces and fills a single seamless tapered comet ribbon with a native conic gradient.
 * Zero overlapping strokes -> zero alpha-accumulation banding, silky-smooth glow plume.
 * When `endRgb` is provided, the shooting star tail sweeps smoothly from `rgb` to `endRgb`.
 */
function fillTaperedCometRibbon(
  ctx: CanvasRenderingContext2D,
  geom: CometRingGeometry,
  ribbon: CometRibbonGeometry,
  rgb: RgbColor,
  alphaStops: ReadonlyArray<readonly [number, number]>,
  endRgb?: RgbColor
): void {
  if (ribbon.spanDeg <= 0.25 || ribbon.outerPoints.length < 2) return;

  const spanFrac = clampRange(ribbon.spanDeg / 360, 0.004, 0.96);
  const grad = ctx.createConicGradient(ribbon.tailStartRad, geom.centerX, geom.centerY);

  for (const [localT, alpha] of alphaStops) {
    const offset = clampRange(localT * spanFrac, 0, 0.97);
    const stopRgb = endRgb ? lerpRgbColor(rgb, endRgb, Math.pow(clamp01(localT), 1.35)) : rgb;
    grad.addColorStop(offset, formatRgba(stopRgb, alpha));
  }

  // Keep the leading semicircle cap matching the blazing head stop while protecting the
  // pointed tail tip at 0 / 1.0 from ever sampling bright alpha across the wrap boundary.
  const endAlpha = alphaStops[alphaStops.length - 1]?.[1] ?? 1;
  const headRgb = endRgb ?? rgb;
  const capGuard = Math.min(0.985, spanFrac + 0.03);
  const dropGuard = Math.min(0.992, capGuard + 0.008);
  if (capGuard < 0.985) {
    grad.addColorStop(capGuard, formatRgba(headRgb, endAlpha));
    grad.addColorStop(dropGuard, formatRgba(rgb, 0));
    grad.addColorStop(1, formatRgba(rgb, 0));
  } else {
    grad.addColorStop(1, formatRgba(headRgb, endAlpha));
  }

  ctx.beginPath();
  ctx.moveTo(ribbon.outerPoints[0].x, ribbon.outerPoints[0].y);
  for (let i = 1; i < ribbon.outerPoints.length; i++) {
    ctx.lineTo(ribbon.outerPoints[i].x, ribbon.outerPoints[i].y);
  }
  // Smooth leading semicircle cap around the comet head
  if (ribbon.endHalfWidthPx > 0.25) {
    ctx.arc(ribbon.tipX, ribbon.tipY, ribbon.endHalfWidthPx, ribbon.endRad, ribbon.endRad + Math.PI, false);
  }
  for (let i = ribbon.innerPoints.length - 1; i >= 0; i--) {
    ctx.lineTo(ribbon.innerPoints[i].x, ribbon.innerPoints[i].y);
  }
  ctx.closePath();

  ctx.fillStyle = grad;
  ctx.fill();
}

/**
 * Draws the complete Comet Trail Progress Ring onto a Canvas 2D context.
 * Combines:
 * - Base track circle (10% alpha)
 * - Subtle exponential elapsed sweep arc from 12 o'clock
 * - Seamless tapered luminous comet tail plume (outer glow wake + saturated accent body + white-hot inner plasma core)
 * - Blazing comet head (radial bloom + accent halo disc + pure white core)
 */
export function drawCometTrailProgressRing(
  ctx: CanvasRenderingContext2D,
  params: CometDrawParams
): void {
  const progress = clamp01(params.progress);
  const sweepDeg = 360 * progress;
  const isLight = Boolean(params.isLight);
  const accentRgb = parseCssColorToRgb(params.accentColor);
  const accentEndRgb =
    typeof params.accentEndColor === 'string' && params.accentEndColor.trim().length > 0
      ? parseCssColorToRgb(params.accentEndColor, accentRgb)
      : undefined;
  const headAccentRgb = accentEndRgb ?? accentRgb;
  const geom = computeCometRingGeometry(params.sizePx, params.strokeWidthPx, params.radiusPx);

  ctx.clearRect(0, 0, geom.sizePx, geom.sizePx);

  // 1. Subtle Full Base Track Circle (10% alpha matching reference)
  ctx.save();
  ctx.beginPath();
  ctx.arc(geom.centerX, geom.centerY, geom.radiusPx, 0, Math.PI * 2);
  ctx.strokeStyle = isLight ? 'rgba(15, 23, 42, 0.10)' : 'rgba(255, 255, 255, 0.10)';
  ctx.lineWidth = geom.strokeWidthPx;
  ctx.stroke();
  ctx.restore();

  if (sweepDeg <= COMET_MIN_VISIBLE_SWEEP_DEG) {
    return;
  }

  const startRad = -Math.PI / 2;
  const sweepRad = (sweepDeg * Math.PI) / 180;
  const endRad = startRad + sweepRad;
  const hasConicGradient = typeof ctx.createConicGradient === 'function';

  // 2. Full Elapsed Progress Arc (exponential shooting-star fade from 12 o'clock into blazing accent)
  ctx.save();
  ctx.lineWidth = geom.strokeWidthPx * 0.86;
  ctx.lineCap = 'round';

  if (hasConicGradient) {
    const gradient = ctx.createConicGradient(startRad, geom.centerX, geom.centerY);
    const stops = computeCometGradientStops(progress, accentRgb, isLight, accentEndRgb);
    for (const stop of stops) {
      gradient.addColorStop(stop.offset, stop.color);
    }
    ctx.beginPath();
    ctx.arc(geom.centerX, geom.centerY, geom.radiusPx, startRad, endRad, false);
    ctx.strokeStyle = gradient;
    ctx.stroke();
  } else {
    // Fallback for legacy Android WebViews without createConicGradient (zero overlap -> zero banding)
    const tailAlpha = isLight ? 0.16 : accentEndRgb ? 0.14 : 0.12;
    const segments = Math.max(8, Math.round(COMET_FALLBACK_SEGMENTS * Math.max(0.25, progress)));
    for (let i = 0; i < segments; i++) {
      const t0 = i / segments;
      const t1 = (i + 1) / segments;
      const segStart = startRad + sweepRad * t0;
      const segEnd = startRad + sweepRad * t1;
      ctx.beginPath();
      ctx.arc(geom.centerX, geom.centerY, geom.radiusPx, segStart, segEnd, false);
      ctx.lineCap = i === 0 || i === segments - 1 ? 'round' : 'butt';
      ctx.strokeStyle = interpolateSegmentColor((t0 + t1) * 0.5, accentRgb, tailAlpha, accentEndRgb);
      ctx.stroke();
    }
  }
  ctx.restore();

  // 3. Seamless Tapered Luminous Shooting Star / Comet Tail Plume trailing behind the moving head
  const tailSpanDeg = computeCometTailSpanDeg(sweepDeg);
  if (tailSpanDeg > 0) {
    ctx.save();
    if (hasConicGradient) {
      const maxEdgeMargin = Math.max(geom.strokeWidthPx, geom.centerX - geom.radiusPx);
      const maxGlowWidth = Math.min(geom.strokeWidthPx * 2.35, maxEdgeMargin * 1.84);
      const whiteRgb: RgbColor = { r: 255, g: 255, b: 255 };

      const pulse = clamp01(params.pulse ?? 0.5);

      // 3a. Soft widening outer luminous glow wake (sweeps Neon Lime -> Neon Lemon when accentEndRgb is set)
      const outerGlowRibbon = computeTaperedCometRibbonPoints({
        centerX: geom.centerX,
        centerY: geom.centerY,
        radiusPx: geom.radiusPx,
        endRad,
        spanDeg: tailSpanDeg,
        startWidthPx: geom.strokeWidthPx * 0.16,
        endWidthPx: maxGlowWidth,
        widthExponent: 1.22,
        steps: 64,
      });
      fillTaperedCometRibbon(
        ctx,
        geom,
        outerGlowRibbon,
        accentRgb,
        [
          [0, 0],
          [0.24, isLight ? 0.05 : 0.04],
          [0.56, isLight ? 0.17 : 0.15],
          [0.84, isLight ? 0.34 : 0.32],
          [1, (isLight ? 0.46 : 0.42) + pulse * 0.06],
        ],
        accentEndRgb
      );

      // 3b. Tapered saturated comet body ribbon (sweeps Neon Lime -> Chartreuse -> Neon Lemon when accentEndRgb is set)
      const bodyRibbon = computeTaperedCometRibbonPoints({
        centerX: geom.centerX,
        centerY: geom.centerY,
        radiusPx: geom.radiusPx,
        endRad,
        spanDeg: tailSpanDeg,
        startWidthPx: geom.strokeWidthPx * 0.20,
        endWidthPx: geom.strokeWidthPx * 1.15,
        widthExponent: 0.94,
        steps: 64,
      });
      fillTaperedCometRibbon(
        ctx,
        geom,
        bodyRibbon,
        accentRgb,
        [
          [0, 0],
          [0.24, 0.20],
          [0.56, 0.60],
          [0.84, 0.94],
          [1, 1],
        ],
        accentEndRgb
      );

      // 3c. Tapered white-hot inner plasma core streak along front 80% of tail (single seamless high-res fill)
      const coreRibbon = computeTaperedCometRibbonPoints({
        centerX: geom.centerX,
        centerY: geom.centerY,
        radiusPx: geom.radiusPx,
        endRad,
        spanDeg: tailSpanDeg * 0.80,
        startWidthPx: geom.strokeWidthPx * 0.05,
        endWidthPx: geom.strokeWidthPx * 0.62,
        widthExponent: 1.28,
        steps: 44,
      });
      fillTaperedCometRibbon(ctx, geom, coreRibbon, whiteRgb, [
        [0, 0],
        [0.30, isLight ? 0.10 : 0.12],
        [0.64, isLight ? 0.46 : 0.50],
        [0.88, isLight ? 0.84 : 0.88],
        [1, isLight ? 0.96 : 0.99],
      ]);
    } else {
      // Legacy Android WebView fallback (butt-joined non-overlapping segments)
      const tailSegments = computeCometTailSegments(progress, geom.strokeWidthPx, isLight);
      ctx.lineCap = 'butt';
      for (const seg of tailSegments) {
        if (seg.glowAlpha < 0.01) continue;
        const segRgb = accentEndRgb ? lerpRgbColor(accentRgb, accentEndRgb, Math.pow(seg.t, 1.35)) : accentRgb;
        ctx.beginPath();
        ctx.arc(geom.centerX, geom.centerY, geom.radiusPx, seg.startRad, seg.endRad, false);
        ctx.lineWidth = seg.glowWidthPx;
        ctx.strokeStyle = formatRgba(segRgb, seg.glowAlpha);
        ctx.stroke();
      }
      for (let i = 0; i < tailSegments.length; i++) {
        const seg = tailSegments[i];
        const segRgb = accentEndRgb ? lerpRgbColor(accentRgb, accentEndRgb, Math.pow(seg.t, 1.35)) : accentRgb;
        ctx.beginPath();
        ctx.arc(geom.centerX, geom.centerY, geom.radiusPx, seg.startRad, seg.endRad, false);
        ctx.lineWidth = seg.bodyWidthPx;
        ctx.lineCap = i === tailSegments.length - 1 ? 'round' : 'butt';
        ctx.strokeStyle = formatRgba(segRgb, seg.bodyAlpha);
        ctx.stroke();
      }
      for (let i = 0; i < tailSegments.length; i++) {
        const seg = tailSegments[i];
        if (seg.coreAlpha < 0.03) continue;
        ctx.beginPath();
        ctx.arc(geom.centerX, geom.centerY, geom.radiusPx, seg.startRad, seg.endRad, false);
        ctx.lineWidth = seg.coreWidthPx;
        ctx.lineCap = i === tailSegments.length - 1 ? 'round' : 'butt';
        ctx.strokeStyle = `rgba(255, 255, 255, ${Math.round(clamp01(seg.coreAlpha) * 1000) / 1000})`;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // 4. Blazing Comet Head (Silky Multi-Stop Radial Bloom + Soft Luminous Accent Aura + Pure White Core)
  const tip = computeCometTipPosition(progress, geom.centerX, geom.centerY, geom.radiusPx);
  const headPulse = clamp01(params.pulse ?? 0.5);
  const outerBloomR = Math.min(
    geom.outerGlowRadiusPx * (0.97 + headPulse * 0.05),
    Math.max(geom.strokeWidthPx, geom.centerX - geom.radiusPx) * 0.98
  );
  const innerAuraR = Math.min(geom.haloRadiusPx * 1.12, outerBloomR * 0.88);
  const coreR = geom.coreRadiusPx * (0.96 + headPulse * 0.07);

  ctx.save();
  // 4a. Silky optical outer bloom (4-stop Gaussian-like falloff, zero hard ring edge)
  const haloGrad = ctx.createRadialGradient(
    tip.x,
    tip.y,
    coreR * 0.32,
    tip.x,
    tip.y,
    outerBloomR
  );
  haloGrad.addColorStop(0, formatRgba(headAccentRgb, (isLight ? 0.68 : 0.64) + headPulse * 0.06));
  haloGrad.addColorStop(0.32, formatRgba(headAccentRgb, isLight ? 0.40 : 0.36));
  haloGrad.addColorStop(0.68, formatRgba(headAccentRgb, isLight ? 0.14 : 0.12));
  haloGrad.addColorStop(1, formatRgba(headAccentRgb, 0));
  ctx.beginPath();
  ctx.arc(tip.x, tip.y, outerBloomR, 0, Math.PI * 2);
  ctx.fillStyle = haloGrad;
  ctx.fill();

  // 4b. Soft feathered accent halo aura (eliminates hard flat circular edge around white core)
  const innerHaloGrad = ctx.createRadialGradient(
    tip.x,
    tip.y,
    coreR * 0.45,
    tip.x,
    tip.y,
    innerAuraR
  );
  innerHaloGrad.addColorStop(0, 'rgba(255, 255, 255, 0.82)');
  innerHaloGrad.addColorStop(0.42, formatRgba(headAccentRgb, isLight ? 0.62 : 0.58));
  innerHaloGrad.addColorStop(0.76, formatRgba(headAccentRgb, isLight ? 0.20 : 0.18));
  innerHaloGrad.addColorStop(1, formatRgba(headAccentRgb, 0));
  ctx.beginPath();
  ctx.arc(tip.x, tip.y, innerAuraR, 0, Math.PI * 2);
  ctx.fillStyle = innerHaloGrad;
  ctx.fill();

  // 4c. Pure white comet core (proportional to 5dp, crisp luminous jewel center)
  ctx.beginPath();
  ctx.arc(tip.x, tip.y, coreR, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();
}
