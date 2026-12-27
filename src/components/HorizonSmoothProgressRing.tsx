import React, { useEffect, useRef } from 'react';
import {
  clamp01,
  clampRange,
  computeTaperedCometRibbonPoints,
  formatRgba,
  parseCssColorToRgb,
  resolveCometPerformanceBudget,
  type RgbColor,
} from '../utils/cometProgressRing';
import {
  computeBreathingPulse,
  createSmoothCountdownTracker,
  sampleSmoothCountdownProgress,
  syncSmoothCountdownTracker,
} from '../utils/smoothCountdownProgress';
import { isAndroidTvWebViewRuntime } from '../utils/marqueeScrollLogic';
import {
  computeVsyncSafeGateMs,
  getRuntimeTvAnimationProfile,
  recordTvRuntimeFrameDelta,
} from '../utils/tvPerformanceProfile';

export interface HorizonSmoothProgressRingProps {
  /** Remaining whole seconds in the active countdown */
  secondsRemaining: number;
  /** Total span of the countdown in seconds */
  spanSeconds: number;
  /** Whether the Countdown Clock Page is currently active (halts rAF when false) */
  active: boolean;
  /** Three phase-harmonized gradient stops [start, mid, lead] */
  gradientStops: [string, string, string];
  /** Ambient halo glow color */
  glowColor: string;
  /** Radiant jewel core tint color */
  tipCoreColor: string;
  /** True during final 60 seconds */
  isFinalMin: boolean;
  /** Logical dial size in CSS px (default 442) */
  dialSizePx?: number;
  /** Bezel circle radius in CSS px (default 207) */
  bezelRadiusPx?: number;
}

const BLEED_PX = 28;
const MIN_VISIBLE_PROGRESS = 0.012;

function mixRgb(a: RgbColor, b: RgbColor, t: number): RgbColor {
  const f = clamp01(t);
  return {
    r: Math.round(a.r + (b.r - a.r) * f),
    g: Math.round(a.g + (b.g - a.g) * f),
    b: Math.round(a.b + (b.b - a.b) * f),
  };
}

function drawHorizonSmoothProgress(
  ctx: CanvasRenderingContext2D,
  params: {
    progress: number;
    pulse: number;
    canvasSizePx: number;
    bezelRadiusPx: number;
    stop0: RgbColor;
    stop1: RgbColor;
    stop2: RgbColor;
    glowRgb: RgbColor;
    tipRgb: RgbColor;
    isFinalMin: boolean;
  }
): void {
  const { canvasSizePx, bezelRadiusPx, stop0, stop1, stop2, glowRgb, tipRgb, isFinalMin, pulse } = params;
  const center = canvasSizePx / 2;
  const progress = clampRange(params.progress, MIN_VISIBLE_PROGRESS, 1);
  const sweepRad = progress * Math.PI * 2;
  const sweepDeg = progress * 360;
  const startRad = -Math.PI / 2;
  const endRad = startRad + sweepRad;
  const whiteRgb: RgbColor = { r: 255, g: 255, b: 255 };
  const warmPearlRgb = mixRgb(stop2, whiteRgb, 0.72);
  const hasConic = typeof ctx.createConicGradient === 'function';

  ctx.clearRect(0, 0, canvasSizePx, canvasSizePx);

  // 1. Subtle Recessed Horological Bezel Channel (gives the glowing arc a precision track to glide inside)
  ctx.save();
  ctx.beginPath();
  ctx.arc(center, center, bezelRadiusPx, 0, Math.PI * 2);
  ctx.strokeStyle = isFinalMin ? 'rgba(38, 8, 22, 0.34)' : 'rgba(4, 14, 42, 0.32)';
  ctx.lineWidth = 10.5;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(center, center, bezelRadiusPx + 5.2, 0, Math.PI * 2);
  ctx.strokeStyle = isFinalMin ? 'rgba(255, 200, 212, 0.16)' : 'rgba(225, 240, 255, 0.18)';
  ctx.lineWidth = 0.9;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(center, center, bezelRadiusPx - 5.2, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.10)';
  ctx.lineWidth = 0.85;
  ctx.stroke();
  ctx.restore();

  // Helper to build a true clockwise angular sweep gradient aligned to 12 o'clock
  const makeSweepGradient = (alphaScale: number, tailAlpha: number): CanvasGradient | string => {
    if (!hasConic) {
      return formatRgba(stop1, alphaScale);
    }
    const grad = ctx.createConicGradient(startRad, center, center);
    const p = clampRange(progress, 0.02, 1);
    const sMid1 = clampRange(p * 0.36, 0.005, 0.92);
    const sMid2 = clampRange(p * 0.74, Math.max(sMid1 + 0.004, 0.01), 0.96);
    const sTip = clampRange(p, Math.max(sMid2 + 0.004, 0.02), 1);

    grad.addColorStop(0, formatRgba(stop0, tailAlpha * alphaScale));
    grad.addColorStop(sMid1, formatRgba(stop0, 0.76 * alphaScale));
    grad.addColorStop(sMid2, formatRgba(stop1, 0.96 * alphaScale));
    grad.addColorStop(sTip, formatRgba(stop2, 1.0 * alphaScale));

    // Wrap guard so the rounded start cap at 12 o'clock never samples the bright leading tip
    if (sTip < 0.955) {
      const capGuard = Math.min(0.97, sTip + 0.022);
      const drop = Math.min(0.985, capGuard + 0.012);
      grad.addColorStop(capGuard, formatRgba(stop2, 1.0 * alphaScale));
      grad.addColorStop(drop, formatRgba(stop0, tailAlpha * alphaScale));
      grad.addColorStop(1, formatRgba(stop0, tailAlpha * alphaScale));
    } else if (sTip < 1) {
      grad.addColorStop(1, formatRgba(stop2, 1.0 * alphaScale));
    }
    return grad;
  };

  // 2. Zero-Blur Dual-Layer Soft Ambient Halo Along the Swept Arc
  ctx.save();
  ctx.lineCap = 'round';
  const outerHaloAlpha = (isFinalMin ? 0.24 : 0.20) + pulse * 0.05;
  ctx.beginPath();
  ctx.arc(center, center, bezelRadiusPx, startRad, endRad, false);
  ctx.strokeStyle = makeSweepGradient(outerHaloAlpha, 0.22);
  ctx.lineWidth = isFinalMin ? 22 : 19;
  ctx.stroke();

  const innerHaloAlpha = (isFinalMin ? 0.42 : 0.36) + pulse * 0.06;
  ctx.beginPath();
  ctx.arc(center, center, bezelRadiusPx, startRad, endRad, false);
  ctx.strokeStyle = makeSweepGradient(innerHaloAlpha, 0.30);
  ctx.lineWidth = isFinalMin ? 13.5 : 12.2;
  ctx.stroke();
  ctx.restore();

  // 3. Main Luminous Angular-Sweep Core Arc
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineWidth = isFinalMin ? 8.2 : 7.4;
  if (hasConic) {
    ctx.beginPath();
    ctx.arc(center, center, bezelRadiusPx, startRad, endRad, false);
    ctx.strokeStyle = makeSweepGradient(1, 0.38);
    ctx.stroke();
  } else {
    // Smooth segmented fallback for older WebViews without createConicGradient
    const segs = Math.max(10, Math.round(48 * Math.max(0.25, progress)));
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs;
      const t1 = (i + 1) / segs;
      const tm = (t0 + t1) * 0.5;
      const c = tm < 0.5 ? mixRgb(stop0, stop1, tm * 2) : mixRgb(stop1, stop2, (tm - 0.5) * 2);
      ctx.beginPath();
      ctx.arc(center, center, bezelRadiusPx, startRad + sweepRad * t0, startRad + sweepRad * t1, false);
      ctx.lineCap = i === 0 || i === segs - 1 ? 'round' : 'butt';
      ctx.strokeStyle = formatRgba(c, 0.42 + 0.58 * Math.pow(tm, 0.85));
      ctx.stroke();
    }
  }
  ctx.restore();

  // 4. Tapered Luminous Comet Wake & Pearl-White Core Streak Trailing Behind the Leading Jewel
  const tailSpanDeg = Math.min(sweepDeg, Math.max(18, Math.min(96, sweepDeg * 0.65)));
  if (hasConic && tailSpanDeg > 1.2) {
    ctx.save();
    const fillRibbon = (
      spanDeg: number,
      startW: number,
      endW: number,
      widthExp: number,
      steps: number,
      rgb: RgbColor,
      alphaStops: ReadonlyArray<readonly [number, number]>
    ) => {
      const ribbon = computeTaperedCometRibbonPoints({
        centerX: center,
        centerY: center,
        radiusPx: bezelRadiusPx,
        endRad,
        spanDeg,
        startWidthPx: startW,
        endWidthPx: endW,
        widthExponent: widthExp,
        steps,
      });
      const spanFrac = clampRange(ribbon.spanDeg / 360, 0.004, 0.96);
      const grad = ctx.createConicGradient(ribbon.tailStartRad, center, center);
      for (const [lt, a] of alphaStops) {
        grad.addColorStop(clampRange(lt * spanFrac, 0, 0.97), formatRgba(rgb, a));
      }
      const endA = alphaStops[alphaStops.length - 1]?.[1] ?? 1;
      const capGuard = Math.min(0.985, spanFrac + 0.03);
      const dropGuard = Math.min(0.992, capGuard + 0.008);
      if (capGuard < 0.985) {
        grad.addColorStop(capGuard, formatRgba(rgb, endA));
        grad.addColorStop(dropGuard, formatRgba(rgb, 0));
        grad.addColorStop(1, formatRgba(rgb, 0));
      } else {
        grad.addColorStop(1, formatRgba(rgb, endA));
      }

      ctx.beginPath();
      ctx.moveTo(ribbon.outerPoints[0].x, ribbon.outerPoints[0].y);
      for (let i = 1; i < ribbon.outerPoints.length; i++) {
        ctx.lineTo(ribbon.outerPoints[i].x, ribbon.outerPoints[i].y);
      }
      if (ribbon.endHalfWidthPx > 0.25) {
        ctx.arc(ribbon.tipX, ribbon.tipY, ribbon.endHalfWidthPx, ribbon.endRad, ribbon.endRad + Math.PI, false);
      }
      for (let i = ribbon.innerPoints.length - 1; i >= 0; i--) {
        ctx.lineTo(ribbon.innerPoints[i].x, ribbon.innerPoints[i].y);
      }
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();
    };

    // Soft glowing comet wake in phase highlight hue
    fillRibbon(tailSpanDeg, 1.4, isFinalMin ? 15.5 : 13.5, 1.2, 56, glowRgb, [
      [0, 0],
      [0.35, 0.08],
      [0.72, 0.24],
      [1, 0.42 + pulse * 0.06],
    ]);

    // Tapered pearl-white crystal filament merging smoothly into the leading jewel
    fillRibbon(tailSpanDeg * 0.78, 0.6, isFinalMin ? 4.4 : 3.9, 1.35, 44, warmPearlRgb, [
      [0, 0],
      [0.3, 0.14],
      [0.68, 0.56],
      [0.92, 0.88],
      [1, 0.96],
    ]);
    ctx.restore();
  }

  // 5. Crisp Glass-Specular Highlight Filament Along Entire Swept Arc
  ctx.save();
  ctx.beginPath();
  ctx.arc(center, center, bezelRadiusPx, startRad, endRad, false);
  ctx.lineCap = 'round';
  ctx.lineWidth = 1.7;
  ctx.strokeStyle = hasConic
    ? (() => {
        const g = ctx.createConicGradient(startRad, center, center);
        const p = clampRange(progress, 0.02, 1);
        g.addColorStop(0, 'rgba(255, 254, 248, 0.14)');
        g.addColorStop(clampRange(p * 0.65, 0.01, 0.94), 'rgba(255, 254, 248, 0.44)');
        g.addColorStop(p, 'rgba(255, 255, 255, 0.82)');
        if (p < 0.96) {
          g.addColorStop(Math.min(0.98, p + 0.02), 'rgba(255, 254, 248, 0.14)');
          g.addColorStop(1, 'rgba(255, 254, 248, 0.14)');
        }
        return g;
      })()
    : 'rgba(255, 254, 248, 0.48)';
  ctx.stroke();
  ctx.restore();

  // 6. Jewel-Crafted Leading Orb (Silky Multi-Stop Optical Bloom + Pearl Core + Subtle 4-Point Glint)
  const tipX = center + bezelRadiusPx * Math.cos(endRad);
  const tipY = center + bezelRadiusPx * Math.sin(endRad);
  const bloomR = (isFinalMin ? 24.5 : 22.0) + pulse * 2.2;
  const haloR = (isFinalMin ? 11.8 : 10.6) + pulse * 0.8;
  const coreR = (isFinalMin ? 4.9 : 4.5) + pulse * 0.32;

  ctx.save();
  // Outer silky radial bloom (4 smooth stops -> zero hard edge)
  const outerBloom = ctx.createRadialGradient(tipX, tipY, coreR * 0.3, tipX, tipY, bloomR);
  outerBloom.addColorStop(0, formatRgba(tipRgb, 0.68 + pulse * 0.08));
  outerBloom.addColorStop(0.32, formatRgba(glowRgb, 0.40 + pulse * 0.06));
  outerBloom.addColorStop(0.68, formatRgba(glowRgb, 0.12));
  outerBloom.addColorStop(1, formatRgba(glowRgb, 0));
  ctx.beginPath();
  ctx.arc(tipX, tipY, bloomR, 0, Math.PI * 2);
  ctx.fillStyle = outerBloom;
  ctx.fill();

  // Inner luminous pearl aura
  const innerAura = ctx.createRadialGradient(tipX, tipY, coreR * 0.45, tipX, tipY, haloR);
  innerAura.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
  innerAura.addColorStop(0.48, formatRgba(tipRgb, 0.66));
  innerAura.addColorStop(1, formatRgba(tipRgb, 0));
  ctx.beginPath();
  ctx.arc(tipX, tipY, haloR, 0, Math.PI * 2);
  ctx.fillStyle = innerAura;
  ctx.fill();

  // Subtle 4-point horological star glint aligned to the arc tangent/normal
  const glintLen = (isFinalMin ? 14.5 : 13.0) + pulse * 2.4;
  const glintAlpha = 0.42 + pulse * 0.22;
  ctx.translate(tipX, tipY);
  ctx.rotate(endRad);
  for (let axis = 0; axis < 2; axis++) {
    ctx.rotate(axis === 0 ? 0 : Math.PI / 2);
    const rayLen = axis === 0 ? glintLen * 0.78 : glintLen;
    const rayGrad = ctx.createLinearGradient(-rayLen, 0, rayLen, 0);
    rayGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
    rayGrad.addColorStop(0.5, `rgba(255, 255, 255, ${glintAlpha.toFixed(3)})`);
    rayGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.beginPath();
    ctx.moveTo(-rayLen, 0);
    ctx.lineTo(rayLen, 0);
    ctx.strokeStyle = rayGrad;
    ctx.lineWidth = 1.35;
    ctx.stroke();
  }
  ctx.restore();

  // Pure white pearl core
  ctx.save();
  ctx.beginPath();
  ctx.arc(tipX, tipY, coreR, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();
}

/**
 * Silky 60fps (30fps Android TV) Canvas 2D horological progress ring for Masjid Horizon Countdown.
 * - Replaces 1Hz SVG stepping and heavy SVG feGaussianBlur with smooth sub-second motion.
 * - Zero 60Hz React re-renders; halts cleanly when inactive or backgrounded.
 */
export const HorizonSmoothProgressRing: React.FC<HorizonSmoothProgressRingProps> = React.memo(
  ({
    secondsRemaining,
    spanSeconds,
    active,
    gradientStops,
    glowColor,
    tipCoreColor,
    isFinalMin,
    dialSizePx = 442,
    bezelRadiusPx = 207,
  }) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const canvasSizePx = dialSizePx + BLEED_PX * 2;
    const nowInit = typeof performance !== 'undefined' ? performance.now() : Date.now();

    const trackerRef = useRef(
      createSmoothCountdownTracker({
        secondsRemaining,
        spanSeconds,
        active,
        nowMs: nowInit,
        minVisibleProgress: active ? MIN_VISIBLE_PROGRESS : 0.16,
      })
    );

    const visualRef = useRef({
      stop0: parseCssColorToRgb(gradientStops[0]),
      stop1: parseCssColorToRgb(gradientStops[1]),
      stop2: parseCssColorToRgb(gradientStops[2]),
      glowRgb: parseCssColorToRgb(glowColor),
      tipRgb: parseCssColorToRgb(tipCoreColor),
      paletteKey: `${gradientStops.join('|')}|${glowColor}|${tipCoreColor}|${isFinalMin}`,
      isFinalMin,
      active,
      bezelRadiusPx,
      canvasSizePx,
      needsRepaint: true,
    });

    const nowPerf = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const changed = syncSmoothCountdownTracker(trackerRef.current, {
      secondsRemaining: active ? secondsRemaining : Math.round(spanSeconds * 0.84),
      spanSeconds,
      active,
      nowMs: nowPerf,
      minVisibleProgress: active ? MIN_VISIBLE_PROGRESS : 0.16,
    });
    if (changed) {
      visualRef.current.needsRepaint = true;
    }

    const nextPaletteKey = `${gradientStops.join('|')}|${glowColor}|${tipCoreColor}|${isFinalMin}`;
    if (visualRef.current.paletteKey !== nextPaletteKey) {
      visualRef.current.stop0 = parseCssColorToRgb(gradientStops[0]);
      visualRef.current.stop1 = parseCssColorToRgb(gradientStops[1]);
      visualRef.current.stop2 = parseCssColorToRgb(gradientStops[2]);
      visualRef.current.glowRgb = parseCssColorToRgb(glowColor);
      visualRef.current.tipRgb = parseCssColorToRgb(tipCoreColor);
      visualRef.current.paletteKey = nextPaletteKey;
      visualRef.current.isFinalMin = isFinalMin;
      visualRef.current.needsRepaint = true;
    }
    visualRef.current.active = active;
    visualRef.current.bezelRadiusPx = bezelRadiusPx;
    visualRef.current.canvasSizePx = canvasSizePx;

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const isTv = isAndroidTvWebViewRuntime();
      const tvProfile = getRuntimeTvAnimationProfile();
      const rawDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
      const budget = resolveCometPerformanceBudget(isTv, rawDpr);
      const dpr = tvProfile.ecoSmooth ? Math.min(budget.dpr, 1) : budget.dpr;
      const frameGateMs = computeVsyncSafeGateMs(budget.frameIntervalMs);

      const targetW = Math.round(canvasSizePx * dpr);
      const targetH = Math.round(canvasSizePx * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
        visualRef.current.needsRepaint = true;
      }

      const paintFrame = (nowMs: number) => {
        const v = visualRef.current;
        const progress = v.active
          ? sampleSmoothCountdownProgress(trackerRef.current, nowMs)
          : 0.16;
        const pulse = v.active ? computeBreathingPulse(nowMs, v.isFinalMin ? 1500 : 2800) : 0.5;

        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        drawHorizonSmoothProgress(ctx, {
          progress,
          pulse,
          canvasSizePx: v.canvasSizePx,
          bezelRadiusPx: v.bezelRadiusPx,
          stop0: v.stop0,
          stop1: v.stop1,
          stop2: v.stop2,
          glowRgb: v.glowRgb,
          tipRgb: v.tipRgb,
          isFinalMin: v.isFinalMin,
        });
        ctx.restore();
        v.needsRepaint = false;
      };

      const initialNow = typeof performance !== 'undefined' ? performance.now() : Date.now();
      paintFrame(initialNow);

      if (!active) {
        return;
      }

      let rafId = 0;
      let lastDrawMs = initialNow;
      let lastRafMs = initialNow;

      const loop = (frameNow: number) => {
        rafId = requestAnimationFrame(loop);
        if (typeof document !== 'undefined' && document.hidden) {
          lastRafMs = frameNow;
          lastDrawMs = frameNow;
          return;
        }
        if (isTv) {
          recordTvRuntimeFrameDelta(frameNow - lastRafMs);
        }
        lastRafMs = frameNow;
        if (frameGateMs === 0 || frameNow - lastDrawMs >= frameGateMs) {
          lastDrawMs = frameNow;
          paintFrame(frameNow);
        }
      };

      rafId = requestAnimationFrame(loop);
      return () => {
        if (rafId) cancelAnimationFrame(rafId);
      };
    }, [active, canvasSizePx]);

    return (
      <canvas
        ref={canvasRef}
        data-testid="masjid-horizon-progress-ring"
        data-smooth-progress="true"
        width={canvasSizePx}
        height={canvasSizePx}
        aria-hidden="true"
        style={{
          width: `${canvasSizePx}px`,
          height: `${canvasSizePx}px`,
          left: `-${BLEED_PX}px`,
          top: `-${BLEED_PX}px`,
        }}
        className="absolute pointer-events-none z-[4]"
      />
    );
  }
);

HorizonSmoothProgressRing.displayName = 'HorizonSmoothProgressRing';
