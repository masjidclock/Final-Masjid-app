import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  COMET_MIN_VISIBLE_SWEEP_DEG,
  computeCometGradientStops,
  computeCometInterpolatedProgress,
  computeCometRingGeometry,
  computeCometTailSegments,
  computeCometTailSpanDeg,
  computeCometTipPosition,
  computeTaperedCometRibbonPoints,
  drawCometTrailProgressRing,
  lerpRgbColor,
  parseCssColorToRgb,
  resolveCometPerformanceBudget,
} from './cometProgressRing';

test('parseCssColorToRgb parses 3-digit hex, 6-digit hex, rgb(), rgba(), and safe fallback', () => {
  assert.deepEqual(parseCssColorToRgb('#10B981'), { r: 16, g: 185, b: 129 });
  assert.deepEqual(parseCssColorToRgb('#f0a'), { r: 255, g: 0, b: 170 });
  assert.deepEqual(parseCssColorToRgb('rgb(251, 191, 36)'), { r: 251, g: 191, b: 36 });
  assert.deepEqual(parseCssColorToRgb('rgba(251, 113, 133, 0.9)'), { r: 251, g: 113, b: 133 });
  assert.deepEqual(parseCssColorToRgb('invalid'), { r: 16, g: 185, b: 129 });
});

test('computeCometTipPosition starts at 12 oclock (-90deg) and sweeps clockwise accurately', () => {
  const cx = 226;
  const cy = 226;
  const r = 200;

  const at0 = computeCometTipPosition(0, cx, cy, r);
  assert.ok(Math.abs(at0.x - cx) < 1e-6);
  assert.ok(Math.abs(at0.y - (cy - r)) < 1e-6);

  const at25 = computeCometTipPosition(0.25, cx, cy, r);
  assert.ok(Math.abs(at25.x - (cx + r)) < 1e-6);
  assert.ok(Math.abs(at25.y - cy) < 1e-6);

  const at50 = computeCometTipPosition(0.5, cx, cy, r);
  assert.ok(Math.abs(at50.x - cx) < 1e-6);
  assert.ok(Math.abs(at50.y - (cy + r)) < 1e-6);

  const at75 = computeCometTipPosition(0.75, cx, cy, r);
  assert.ok(Math.abs(at75.x - (cx - r)) < 1e-6);
  assert.ok(Math.abs(at75.y - cy) < 1e-6);

  const at100 = computeCometTipPosition(1, cx, cy, r);
  assert.ok(Math.abs(at100.x - cx) < 1e-6);
  assert.ok(Math.abs(at100.y - (cy - r)) < 1e-6);
});

test('computeCometGradientStops produces exponential comet ramp and protects 12-oclock round tail cap from white seam', () => {
  const accent = { r: 16, g: 185, b: 129 };
  const stopsMid = computeCometGradientStops(0.5, accent, false);
  assert.equal(stopsMid[0].offset, 0);
  assert.equal(stopsMid[0].color, 'rgba(16, 185, 129, 0.12)');
  assert.ok(Math.abs(stopsMid[2].offset - 0.425) < 1e-6);
  assert.equal(stopsMid[2].color, 'rgba(16, 185, 129, 1)');
  assert.equal(stopsMid[3].offset, 0.5);
  assert.equal(stopsMid[3].color, '#FFFFFF');
  // Tail wrap guard at 1.0 must return to dim tail color so round start cap never turns white
  assert.equal(stopsMid[stopsMid.length - 1].offset, 1);
  assert.equal(stopsMid[stopsMid.length - 1].color, 'rgba(16, 185, 129, 0.12)');

  // Near completion (reference example: 57799 / 60000 = 0.9633)
  const stopsNearEnd = computeCometGradientStops(57799 / 60000, accent, false);
  assert.ok(stopsNearEnd[2].offset > 0.8 && stopsNearEnd[2].offset <= 0.98);
  assert.equal(stopsNearEnd[3].color, '#FFFFFF');
  for (let i = 1; i < stopsNearEnd.length; i++) {
    assert.ok(stopsNearEnd[i].offset >= stopsNearEnd[i - 1].offset, 'Gradient stops must be monotonically ordered');
  }
});

test('computeCometTailSpanDeg, computeTaperedCometRibbonPoints, and computeCometTailSegments generate a seamless tapered wake', () => {
  assert.equal(computeCometTailSpanDeg(0.2), 0);
  assert.equal(computeCometTailSpanDeg(15), 15, 'Short arc must not extend tail backward past 12 oclock');
  const midSpan = computeCometTailSpanDeg(180);
  assert.ok(midSpan >= 100 && midSpan <= 125, `Mid-countdown tail span should be generous (${midSpan}deg)`);

  // Seamless tapered crescent ribbon widens smoothly from pointed tail tip to head without canvas clipping
  const ribbon = computeTaperedCometRibbonPoints({
    centerX: 226,
    centerY: 226,
    radiusPx: 200.4,
    endRad: Math.PI / 4,
    spanDeg: midSpan,
    startWidthPx: 2.2,
    endWidthPx: 26,
    widthExponent: 1.15,
    steps: 36,
  });
  assert.equal(ribbon.outerPoints.length, 37);
  assert.equal(ribbon.innerPoints.length, 37);
  const startThickness = Math.hypot(
    ribbon.outerPoints[0].x - ribbon.innerPoints[0].x,
    ribbon.outerPoints[0].y - ribbon.innerPoints[0].y
  );
  const endThickness = Math.hypot(
    ribbon.outerPoints[36].x - ribbon.innerPoints[36].x,
    ribbon.outerPoints[36].y - ribbon.innerPoints[36].y
  );
  assert.ok(Math.abs(startThickness - 2.2) < 1e-4, 'Tail tip must taper sharply');
  assert.ok(Math.abs(endThickness - 26) < 1e-4, 'Head end of ribbon must reach full glow width');
  for (const pt of ribbon.outerPoints) {
    assert.ok(pt.x >= 0 && pt.x <= 452 && pt.y >= 0 && pt.y <= 452, 'Ribbon outer edge must stay inside 452px canvas');
  }

  // Legacy fallback segments must be contiguous (zero overlap -> zero banding)
  const segs = computeCometTailSegments(0.6, 11.8, false);
  assert.ok(segs.length >= 16);
  for (let i = 1; i < segs.length; i++) {
    assert.ok(Math.abs(segs[i].startRad - segs[i - 1].endRad) < 1e-9, 'Legacy tail segments must butt-join with zero overlap');
  }
  const tailEnd = segs[0];
  const headEnd = segs[segs.length - 1];
  assert.ok(headEnd.glowWidthPx > tailEnd.glowWidthPx * 4, 'Outer glow wake must visibly widen toward comet head');
  assert.ok(headEnd.glowAlpha > tailEnd.glowAlpha * 10, 'Outer glow wake must brighten exponentially toward head');
  assert.ok(headEnd.coreAlpha > 0.85 && tailEnd.coreAlpha < 0.05, 'White-hot inner plasma core must trail cleanly behind head');
});

test('computeCometRingGeometry keeps outer comet glow strictly inside canvas bounds without clipping', () => {
  const geom = computeCometRingGeometry(452, (24 * 452) / 920, (408 * 452) / 920);
  assert.ok(geom.radiusPx + geom.outerGlowRadiusPx <= geom.sizePx / 2, 'Outer comet glow must never clip canvas edge');
  assert.ok(geom.haloRadiusPx > geom.coreRadiusPx, 'Halo must be larger than core');
  assert.ok(geom.coreRadiusPx >= 5, 'White comet core must be clearly visible on TV');
});

test('computeCometInterpolatedProgress glides smoothly between ticks, freezes when inactive, and never overshoots', () => {
  assert.equal(
    computeCometInterpolatedProgress({
      baseProgress: 0.5,
      nextTickProgress: 0.52,
      elapsedSinceTickMs: 500,
      active: true,
      secondsRemaining: 30,
    }),
    0.51
  );
  // Clamps at nextTickProgress when tick slightly lags past 1000ms
  assert.equal(
    computeCometInterpolatedProgress({
      baseProgress: 0.5,
      nextTickProgress: 0.52,
      elapsedSinceTickMs: 1400,
      active: true,
      secondsRemaining: 30,
    }),
    0.52
  );
  // Freezes cleanly when inactive or at 00:00
  assert.equal(
    computeCometInterpolatedProgress({
      baseProgress: 0.4,
      nextTickProgress: 0.45,
      elapsedSinceTickMs: 500,
      active: false,
      secondsRemaining: 30,
    }),
    0.4
  );
  assert.equal(
    computeCometInterpolatedProgress({
      baseProgress: 1,
      nextTickProgress: 1,
      elapsedSinceTickMs: 500,
      active: true,
      secondsRemaining: 0,
    }),
    1
  );
});

test('resolveCometPerformanceBudget throttles frame rate and caps DPR on Android TV', () => {
  const tvBudget = resolveCometPerformanceBudget(true, 3);
  assert.equal(tvBudget.frameIntervalMs, 33);
  assert.equal(tvBudget.dpr, 1.5);

  const desktopBudget = resolveCometPerformanceBudget(false, 3);
  assert.equal(desktopBudget.frameIntervalMs, 16);
  assert.equal(desktopBudget.dpr, 2);
});

test('drawCometTrailProgressRing renders track-only below 0.5deg and renders seamless conic comet ribbons + comet head (plus legacy fallback)', () => {
  function createMockCtx(withConic: boolean) {
    const ops: string[] = [];
    const gradientStops: Array<{ offset: number; color: string }> = [];
    const ctx: any = {
      strokeStyle: '',
      fillStyle: '',
      lineWidth: 0,
      lineCap: 'butt',
      clearRect: () => ops.push('clearRect'),
      save: () => ops.push('save'),
      restore: () => ops.push('restore'),
      beginPath: () => ops.push('beginPath'),
      moveTo: () => ops.push('moveTo'),
      lineTo: () => ops.push('lineTo'),
      closePath: () => ops.push('closePath'),
      arc: (...args: number[]) => ops.push(`arc:${args.length}`),
      stroke: () => ops.push(`stroke:${ctx.strokeStyle}`),
      fill: () => ops.push(`fill:${typeof ctx.fillStyle === 'string' ? ctx.fillStyle : 'gradient'}`),
      createRadialGradient: () => ({
        addColorStop: () => {},
      }),
    };
    if (withConic) {
      ctx.createConicGradient = () => {
        ops.push('createConicGradient');
        return {
          addColorStop: (offset: number, color: string) => gradientStops.push({ offset, color }),
        };
      };
    }
    return { ctx: ctx as CanvasRenderingContext2D, ops, gradientStops };
  }

  // Below visibility threshold (<= 0.5deg) -> draws only base track, no comet arc or head
  const atZero = createMockCtx(true);
  drawCometTrailProgressRing(atZero.ctx, {
    progress: (COMET_MIN_VISIBLE_SWEEP_DEG * 0.5) / 360,
    accentColor: '#FBBF24',
    isLight: false,
    sizePx: 452,
    strokeWidthPx: 11.8,
    radiusPx: 200.4,
  });
  assert.equal(atZero.ops.filter((o) => o.startsWith('stroke:')).length, 1);
  assert.equal(atZero.ops.filter((o) => o.startsWith('fill:')).length, 0);

  // Active sweep with native createConicGradient:
  // 2 strokes (base track + base elapsed conic arc) + 6 fills (3 seamless tapered comet tail ribbons + 3 head layers)
  const activeConic = createMockCtx(true);
  drawCometTrailProgressRing(activeConic.ctx, {
    progress: 0.72,
    accentColor: '#FBBF24',
    isLight: false,
    sizePx: 452,
    strokeWidthPx: 11.8,
    radiusPx: 200.4,
  });
  assert.equal(
    activeConic.ops.filter((o) => o === 'createConicGradient').length,
    4,
    'Must use native conic gradients for base arc + 3 seamless comet tail ribbons (zero banding)'
  );
  assert.equal(activeConic.ops.filter((o) => o.startsWith('stroke:')).length, 2);
  assert.equal(
    activeConic.ops.filter((o) => o.startsWith('fill:')).length,
    6,
    'Must fill 3 tapered comet tail ribbons (outer glow, body, white plasma core) + 3 comet head layers'
  );
  assert.ok(activeConic.ops.includes('fill:#FFFFFF'));
  assert.ok(
    activeConic.gradientStops.some((s) => s.color.startsWith('rgba(255, 255, 255,')),
    'Comet tail must render seamless white-hot inner plasma core ribbon'
  );

  // Legacy WebView fallback (without createConicGradient) -> segmented smooth arc + tapered comet tail + comet head
  const legacy = createMockCtx(false);
  drawCometTrailProgressRing(legacy.ctx, {
    progress: 0.72,
    accentColor: '#10B981',
    isLight: true,
    sizePx: 452,
    strokeWidthPx: 11.8,
    radiusPx: 200.4,
  });
  assert.ok(legacy.ops.filter((o) => o.startsWith('stroke:')).length > 35, 'Legacy fallback must draw smooth gradient + comet tail segments');
  assert.ok(legacy.ops.includes('fill:#FFFFFF'), 'Legacy fallback must draw white comet head');
});

test('Comet Effect is wired strictly for Theme-2 and Theme-3 Countdown Clock Page and never modifies Theme-1', async () => {
  await import('./prayerLogic');
  const { THEMES_1_LIST, THEMES_2_LIST, THEMES_3_LIST, resolveLiquidSpecialPageTheme } = await import('./tvThemes');
  const appleCompSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/AppleLiquidGlassComponents.tsx'),
    'utf8'
  );
  const tvSimSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/TvSimulator.tsx'),
    'utf8'
  );

  // Theme-2 & Theme-3 share AppleLiquidCountdownTakeover, which mounts CometTrailProgressRing
  assert.ok(appleCompSrc.includes('<CometTrailProgressRing'));
  assert.equal(appleCompSrc.includes('feGaussianBlur'), false, 'Countdown ring must not use heavy SVG feGaussianBlur on TV');
  assert.equal(tvSimSrc.includes('CometTrailProgressRing'), false, 'Theme-1 countdown path in TvSimulator must stay untouched');

  // Double-check every Theme-1 theme bypasses Liquid Glass / Comet takeover, while all Theme-2 & Theme-3 themes use it
  for (const t1 of THEMES_1_LIST) {
    assert.equal(resolveLiquidSpecialPageTheme(t1), null, `Theme-1 (${t1.id}) must remain untouched`);
  }
  for (const t2 of THEMES_2_LIST) {
    assert.ok(resolveLiquidSpecialPageTheme(t2), `Theme-2 (${t2.id}) must resolve Liquid Glass takeover with Comet Effect`);
  }
  for (const t3 of THEMES_3_LIST) {
    assert.ok(resolveLiquidSpecialPageTheme(t3), `Theme-3 (${t3.id}) must resolve Liquid Glass takeover with Comet Effect`);
  }
});

test('two-color neon gradient mode (accentEndColor) keeps full shooting-star effect sweeping from Neon Lime -> Chartreuse -> Neon Lemon', () => {
  const lime = parseCssColorToRgb('#52FF00');
  const lemon = parseCssColorToRgb('#F6FF00');

  assert.deepEqual(lerpRgbColor(lime, lemon, 0), lime);
  assert.deepEqual(lerpRgbColor(lime, lemon, 1), lemon);
  const mid = lerpRgbColor(lime, lemon, 0.5);
  assert.ok(mid.r > lime.r && mid.r < lemon.r && mid.g === 255 && mid.b === 0);

  // Conic gradient stops must start faint Neon Lime (shooting-star tail), ramp through chartreuse, hit Neon Lemon, and wrap back to faint Neon Lime
  const stops = computeCometGradientStops(0.5, lime, false, lemon);
  assert.equal(stops[0].offset, 0);
  assert.equal(stops[0].color, 'rgba(82, 255, 0, 0.14)');
  assert.ok(stops[1].color.includes('255, 0, 0.28'), 'Mid stop must be rising electric lime-yellow');
  assert.equal(stops[2].color, 'rgba(246, 255, 0, 1)');
  assert.equal(stops[3].color, '#FFFFFF');
  assert.equal(stops[stops.length - 1].offset, 1);
  assert.equal(stops[stops.length - 1].color, 'rgba(82, 255, 0, 0.14)');

  // Renderer draws exact shooting-star anatomy: 2 strokes (base track + exponential conic arc) + 6 fills (3 tapered ribbons + 3 head layers)
  function createMockCtx(withConic: boolean) {
    const ops: string[] = [];
    const gradientStops: Array<{ offset: number; color: string }> = [];
    const radialStops: Array<{ offset: number; color: string }> = [];
    const ctx: any = {
      strokeStyle: '',
      fillStyle: '',
      lineWidth: 0,
      lineCap: 'butt',
      clearRect: () => ops.push('clearRect'),
      save: () => ops.push('save'),
      restore: () => ops.push('restore'),
      beginPath: () => ops.push('beginPath'),
      moveTo: () => ops.push('moveTo'),
      lineTo: () => ops.push('lineTo'),
      closePath: () => ops.push('closePath'),
      arc: (...args: number[]) => ops.push(`arc:${args.length}`),
      stroke: () => ops.push(`stroke:${ctx.strokeStyle}`),
      fill: () => ops.push(`fill:${typeof ctx.fillStyle === 'string' ? ctx.fillStyle : 'gradient'}`),
      createRadialGradient: () => ({
        addColorStop: (offset: number, color: string) => radialStops.push({ offset, color }),
      }),
    };
    if (withConic) {
      ctx.createConicGradient = () => {
        ops.push('createConicGradient');
        return {
          addColorStop: (offset: number, color: string) => gradientStops.push({ offset, color }),
        };
      };
    }
    return { ctx: ctx as CanvasRenderingContext2D, ops, gradientStops, radialStops };
  }

  const conic = createMockCtx(true);
  drawCometTrailProgressRing(conic.ctx, {
    progress: 0.45,
    accentColor: '#52FF00',
    accentEndColor: '#F6FF00',
    isLight: false,
    sizePx: 452,
    strokeWidthPx: 11.8,
    radiusPx: 200.4,
  });
  assert.equal(conic.ops.filter((o) => o.startsWith('stroke:')).length, 2, 'Must draw base track + exponential shooting-star arc');
  assert.equal(conic.ops.filter((o) => o === 'createConicGradient').length, 4, 'Must use 4 conic gradients (base arc + 3 tapered shooting-star ribbons)');
  assert.equal(conic.ops.filter((o) => o.startsWith('fill:')).length, 6, 'Must fill 3 tapered ribbons + 3 head layers');
  assert.ok(conic.gradientStops.some((s) => s.color === 'rgba(82, 255, 0, 0.14)'));
  assert.ok(conic.gradientStops.some((s) => s.color === 'rgba(246, 255, 0, 1)'));
  assert.ok(conic.gradientStops.some((s) => s.color.startsWith('rgba(255, 255, 255,')), 'Must include white-hot inner plasma core ribbon');
  assert.ok(conic.radialStops.some((s) => s.color.startsWith('rgba(246, 255, 0,')), 'Head halo must glow in Neon Lemon');
  assert.ok(conic.ops.includes('fill:#FFFFFF'), 'Head core must stay pure white');

  // Legacy non-conic fallback must preserve exponential fade while blending RGB from lime to lemon
  const legacy = createMockCtx(false);
  drawCometTrailProgressRing(legacy.ctx, {
    progress: 0.45,
    accentColor: '#52FF00',
    accentEndColor: '#F6FF00',
    isLight: false,
    sizePx: 452,
    strokeWidthPx: 11.8,
    radiusPx: 200.4,
  });
  assert.ok(legacy.ops.some((o) => o.startsWith('stroke:rgba(8') && o.includes('255, 0')));
  assert.ok(legacy.ops.some((o) => o.startsWith('stroke:rgba(2') && o.includes('255, 0')));
  assert.ok(legacy.ops.includes('fill:#FFFFFF'));
});

