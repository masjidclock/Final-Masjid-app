import React, { useEffect, useRef } from 'react';
import type { ActiveWeatherAnimation } from '../utils/weatherAnimationLogic';
import { isAndroidTvWebViewRuntime } from '../utils/marqueeScrollLogic';
import { buildLandingSnowflakeSprites } from '../utils/snowflakeSprites';
import {
  buildCircularSnowDriftContour,
  buildSnowDriftContour,
  computeReadabilityAlphaFactor,
  createSurfaceSimulation,
  resolveWeatherSurfaceMode,
  stepSurfaceSimulation,
  syncSimulationSurfaces,
  type TrackedCardSurface,
  type WeatherSurfaceKind,
  type WeatherSurfaceMode,
  type WeatherSurfaceShape,
} from '../utils/weatherSurfacePhysics';
import { computeVsyncSafeGateMs } from '../utils/tvPerformanceProfile';
import { useTvAnimationProfile } from '../hooks/useTvAnimationProfile';

interface WeatherCardInteractionOverlayProps {
  /** Parent 960x540 TV stage element containing [data-weather-surface] cards */
  stageRef: React.RefObject<HTMLDivElement | null>;
  /** Active exclusive weather animation from WeatherAnimationTransitionController */
  displayedAnimation: ActiveWeatherAnimation;
  /** Whether the current theme uses a light card surface (adapts droplet/snow contrast) */
  isLightTheme?: boolean;
  /** Pause animation (e.g. splash screen, settings overlay, or presentation mode) */
  paused?: boolean;
  /** Key that triggers DOM card re-measurement when screens, themes, or layout toggle */
  layoutKey?: string;
  /** Whether to draw canvas sliding runners & trails (set false when CssRainDropletOverlay drives sliding paths) */
  renderSlidingRunners?: boolean;
}

const LOGICAL_W = 960;
const LOGICAL_H = 540;

const VALID_KINDS = new Set<WeatherSurfaceKind>([
  'header-pill',
  'prayer-card',
  'side-card',
  'center-wing',
  'center-clock',
  'liquid-capsule',
  'ambient-card',
  'countdown-card',
  'active-namaz-card',
  'ticker',
]);

function isElementVisiblyRendered(el: HTMLElement, stopAt: HTMLElement): boolean {
  const occludedLayer = el.closest<HTMLElement>('[data-weather-surface-occluded="true"]');
  if (occludedLayer && stopAt.contains(occludedLayer)) {
    return false;
  }

  const screenLayer = el.closest<HTMLElement>('[data-weather-screen-active]');
  if (screenLayer && stopAt.contains(screenLayer)) {
    if (screenLayer.dataset.weatherScreenActive === 'false') return false;
  }

  let cur: HTMLElement | null = el;
  while (cur && cur !== stopAt) {
    const cs = window.getComputedStyle(cur);
    if (cs.display === 'none') return false;
    // Skip transient opacity/visibility fade checks on the active .tv-screen-layer itself
    // (and inherited visibility on its children while the 550ms CSS crossfade ramps in)
    if (cur !== screenLayer) {
      if (!screenLayer && cs.visibility === 'hidden') return false;
      const op = parseFloat(cs.opacity || '1');
      if (Number.isFinite(op) && op < 0.08) return false;
    }
    cur = cur.parentElement;
  }
  return true;
}

function parseRadiusPx(raw: string | null | undefined, maxR: number): number {
  if (!raw) return 0;
  const parsed = parseFloat(raw);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return Math.min(maxR, parsed);
}

export function measureTrackedSurfaces(stageEl: HTMLElement): TrackedCardSurface[] {
  const stageRect = stageEl.getBoundingClientRect();
  if (stageRect.width < 40 || stageRect.height < 40) return [];

  const scaleX = LOGICAL_W / stageRect.width;
  const scaleY = LOGICAL_H / stageRect.height;

  const nodes = stageEl.querySelectorAll<HTMLElement>('[data-weather-surface]');
  const result: TrackedCardSurface[] = [];

  nodes.forEach((el, idx) => {
    const rawKind = (el.dataset.weatherSurface || '') as WeatherSurfaceKind;
    if (!VALID_KINDS.has(rawKind)) return;
    if (!isElementVisiblyRendered(el, stageEl)) return;

    const rect = el.getBoundingClientRect();
    const w = rect.width * scaleX;
    const h = rect.height * scaleY;
    if (w < 16 || h < 16) return;

    // Skip cards currently mid-scale animation (e.g. ambient-card expanding from scaleX(0.16)
    // or middle-row cards restoring from scale(0.94)) so snow/rain never lock onto shrunk rects
    if (el.offsetWidth >= 16 && el.offsetHeight >= 16) {
      if (w / el.offsetWidth < 0.97 || h / el.offsetHeight < 0.97) return;
    }

    const x = (rect.left - stageRect.left) * scaleX;
    const y = (rect.top - stageRect.top) * scaleY;
    // Ignore off-stage elements
    if (x + w < 0 || y + h < 0 || x > LOGICAL_W || y > LOGICAL_H) return;

    const cs = window.getComputedStyle(el);
    const rawShape = el.dataset.weatherShape as WeatherSurfaceShape | undefined;
    const shape: WeatherSurfaceShape =
      rawShape === 'circle' || rawShape === 'stadium-left' || rawShape === 'rounded-rect'
        ? rawShape
        : rawKind === 'center-clock'
        ? 'circle'
        : rawKind === 'liquid-capsule'
        ? 'stadium-left'
        : 'rounded-rect';

    // Inset circular dials whose outer container includes glow/padding around the actual metallic bezel
    const rawCircleInset = shape === 'circle' ? Number(el.dataset.weatherCircleInset) || 0 : 0;
    const circleInset =
      rawCircleInset > 0 && rawCircleInset < Math.min(w, h) * 0.25 ? rawCircleInset : 0;
    const adjX = x + circleInset;
    const adjY = y + circleInset;
    const adjW = w - circleInset * 2;
    const adjH = h - circleInset * 2;
    const maxR = Math.min(adjW, adjH) * 0.5;

    const radiusTopLeft =
      shape === 'circle'
        ? maxR
        : shape === 'stadium-left'
        ? maxR
        : parseRadiusPx(cs.borderTopLeftRadius, maxR);
    const radiusTopRight =
      shape === 'circle' ? maxR : parseRadiusPx(cs.borderTopRightRadius, maxR);
    const radiusBottomRight =
      shape === 'circle' ? maxR : parseRadiusPx(cs.borderBottomRightRadius, maxR);
    const radiusBottomLeft =
      shape === 'circle'
        ? maxR
        : shape === 'stadium-left'
        ? maxR
        : parseRadiusPx(cs.borderBottomLeftRadius, maxR);

    const id =
      el.dataset.weatherSurfaceId ||
      el.dataset.testid ||
      `${rawKind}-${idx}`;

    const hasTopCenterBadge = el.dataset.weatherHasBadge === 'true';
    const badgeWidth = Number(el.dataset.weatherBadgeWidth) || 68;
    const isHighlighted = el.dataset.weatherHighlight === 'true';

    result.push({
      id,
      kind: rawKind,
      x: adjX,
      y: adjY,
      w: adjW,
      h: adjH,
      radiusTopLeft,
      radiusTopRight,
      radiusBottomRight,
      radiusBottomLeft,
      shape,
      hasTopCenterBadge,
      badgeWidth,
      isHighlighted,
    });
  });

  return result;
}

/** Trace a card's exact border path (rounded-rect, circle, or stadium-left) for clipping or rim highlights */
function traceSurfacePath(ctx: CanvasRenderingContext2D, s: TrackedCardSurface): void {
  ctx.beginPath();
  if (s.shape === 'circle') {
    const r = Math.min(s.w, s.h) * 0.5;
    ctx.arc(s.x + s.w * 0.5, s.y + s.h * 0.5, r, 0, Math.PI * 2);
    ctx.closePath();
    return;
  }

  // Center countdown wing is radially carved around the 202px circular clock at (s.x, s.y + s.h/2)
  if (s.kind === 'center-wing') {
    const halfH = s.h * 0.5;
    const carveR = 101;
    const sinA = Math.min(0.99, halfH / carveR);
    const angle = Math.asin(sinA);
    const meetX = s.x + Math.cos(angle) * carveR;
    const tr = Math.min(s.radiusTopRight, s.w * 0.5, halfH);
    const br = Math.min(s.radiusBottomRight, s.w * 0.5, halfH);

    ctx.moveTo(meetX, s.y);
    ctx.lineTo(s.x + s.w - tr, s.y);
    if (tr > 0) ctx.quadraticCurveTo(s.x + s.w, s.y, s.x + s.w, s.y + tr);
    ctx.lineTo(s.x + s.w, s.y + s.h - br);
    if (br > 0) ctx.quadraticCurveTo(s.x + s.w, s.y + s.h, s.x + s.w - br, s.y + s.h);
    ctx.lineTo(meetX, s.y + s.h);
    // Concave arc hugging the circular clock bezel back up to (meetX, s.y)
    ctx.arc(s.x, s.y + halfH, carveR, angle, -angle, true);
    ctx.closePath();
    return;
  }

  const tl = Math.min(s.radiusTopLeft, s.w * 0.5, s.h * 0.5);
  const tr = Math.min(s.radiusTopRight, s.w * 0.5, s.h * 0.5);
  const br = Math.min(s.radiusBottomRight, s.w * 0.5, s.h * 0.5);
  const bl = Math.min(s.radiusBottomLeft, s.w * 0.5, s.h * 0.5);

  ctx.moveTo(s.x + tl, s.y);
  ctx.lineTo(s.x + s.w - tr, s.y);
  if (tr > 0) ctx.quadraticCurveTo(s.x + s.w, s.y, s.x + s.w, s.y + tr);
  ctx.lineTo(s.x + s.w, s.y + s.h - br);
  if (br > 0) ctx.quadraticCurveTo(s.x + s.w, s.y + s.h, s.x + s.w - br, s.y + s.h);
  ctx.lineTo(s.x + bl, s.y + s.h);
  if (bl > 0) ctx.quadraticCurveTo(s.x, s.y + s.h, s.x, s.y + s.h - bl);
  ctx.lineTo(s.x, s.y + tl);
  if (tl > 0) ctx.quadraticCurveTo(s.x, s.y, s.x + tl, s.y);
  ctx.closePath();
}

/**
 * Pre-render 4 photorealistic water-droplet sprites onto tiny offscreen canvases ONCE.
 * Drawing via `ctx.drawImage(sprite, ...)` avoids per-frame gradient allocations and stays
 * buttery smooth even on budget Android TV WebViews.
 */
function buildDropletSprites(isLightTheme: boolean): HTMLCanvasElement[] {
  const variants = [
    { rx: 10.5, ry: 10.5, specX: -3.2, specY: -3.4 },
    { rx: 9.8, ry: 11.2, specX: -2.9, specY: -3.6 },
    { rx: 11.0, ry: 9.8, specX: -3.4, specY: -3.0 },
    { rx: 9.2, ry: 12.0, specX: -2.6, specY: -4.0 },
  ];

  return variants.map((v) => {
    const c = document.createElement('canvas');
    c.width = 32;
    c.height = 32;
    const g = c.getContext('2d');
    if (!g) return c;

    const cx = 16;
    const cy = 15.5;

    // 1. Soft bottom-right contact drop shadow for true 3D bead relief
    g.save();
    g.beginPath();
    g.ellipse(cx + 1.5, cy + 2.6, v.rx * 1.02, v.ry * 0.96, 0, 0, Math.PI * 2);
    g.fillStyle = isLightTheme ? 'rgba(15, 23, 42, 0.30)' : 'rgba(2, 6, 23, 0.68)';
    g.fill();
    g.restore();

    // 2. Translucent water lens body (darker upper internal refraction -> luminous lower caustic)
    g.save();
    g.beginPath();
    g.ellipse(cx, cy, v.rx, v.ry, 0, 0, Math.PI * 2);
    const bodyGrad = g.createRadialGradient(
      cx + v.rx * 0.14,
      cy + v.ry * 0.44,
      v.rx * 0.08,
      cx,
      cy,
      Math.max(v.rx, v.ry) * 1.05
    );
    if (isLightTheme) {
      bodyGrad.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
      bodyGrad.addColorStop(0.42, 'rgba(205, 234, 255, 0.62)');
      bodyGrad.addColorStop(0.78, 'rgba(78, 130, 178, 0.46)');
      bodyGrad.addColorStop(1, 'rgba(30, 58, 95, 0.56)');
    } else {
      bodyGrad.addColorStop(0, 'rgba(232, 248, 255, 0.94)');
      bodyGrad.addColorStop(0.42, 'rgba(186, 230, 253, 0.38)');
      bodyGrad.addColorStop(0.80, 'rgba(12, 25, 42, 0.34)');
      bodyGrad.addColorStop(1, 'rgba(240, 249, 255, 0.72)');
    }
    g.fillStyle = bodyGrad;
    g.fill();

    // Crisp outer meniscus rim
    g.lineWidth = 1.45;
    g.strokeStyle = isLightTheme ? 'rgba(51, 85, 125, 0.58)' : 'rgba(224, 242, 254, 0.68)';
    g.stroke();

    // 3. Refracted lower caustic crescent (signature physics of a water bead on glass)
    g.beginPath();
    g.arc(cx, cy + v.ry * 0.14, v.rx * 0.74, Math.PI * 0.16, Math.PI * 0.84);
    g.strokeStyle = isLightTheme ? 'rgba(255, 255, 255, 1)' : 'rgba(236, 248, 255, 0.96)';
    g.lineWidth = 2.3;
    g.lineCap = 'round';
    g.stroke();

    // 4. Razor-sharp top-left primary specular highlight pinpoint
    g.beginPath();
    g.ellipse(cx + v.specX, cy + v.specY, v.rx * 0.32, v.ry * 0.23, -0.55, 0, Math.PI * 2);
    g.fillStyle = 'rgba(255, 255, 255, 1)';
    g.fill();

    // Tiny secondary lower-right glint
    g.beginPath();
    g.arc(cx + v.rx * 0.34, cy + v.ry * 0.34, 1.75, 0, Math.PI * 2);
    g.fillStyle = 'rgba(255, 255, 255, 0.88)';
    g.fill();
    g.restore();

    return c;
  });
}



/** Draw smooth quadratic midpoint spline through contour points */
function traceSmoothChain(
  ctx: CanvasRenderingContext2D,
  pts: Array<{ x: number; y: number }>,
  moveToFirst: boolean
): void {
  if (pts.length === 0) return;
  if (moveToFirst) {
    ctx.moveTo(pts[0].x, pts[0].y);
  } else {
    ctx.lineTo(pts[0].x, pts[0].y);
  }
  if (pts.length === 1) return;
  for (let i = 1; i < pts.length - 1; i++) {
    const xc = (pts[i].x + pts[i + 1].x) * 0.5;
    const yc = (pts[i].y + pts[i + 1].y) * 0.5;
    ctx.quadraticCurveTo(pts[i].x, pts[i].y, xc, yc);
  }
  const last = pts[pts.length - 1];
  ctx.lineTo(last.x, last.y);
}

/**
 * Render the offscreen-cached progressive snowdrifts across all tracked cards.
 * Called only when snowDepth advances noticeably (every ~1.5% delta), making
 * continuous snow rendering virtually free on Android TV.
 */
function rasterizeSnowCache(
  cacheCtx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  surfaces: TrackedCardSurface[],
  driftProfiles: Map<string, ReturnType<typeof import('../utils/weatherSurfacePhysics').createSnowDriftProfile>>,
  snowDepth: number,
  isLightTheme: boolean
): void {
  cacheCtx.setTransform(canvasW / LOGICAL_W, 0, 0, canvasH / LOGICAL_H, 0, 0);
  cacheCtx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);

  if (snowDepth <= 0.008 || surfaces.length === 0) return;

  const thicknessPow = Math.pow(snowDepth, 0.78);

  for (const s of surfaces) {
    const profile = driftProfiles.get(s.id);
    if (!profile) continue;

    // 1. Subtle frosted corner glaze + delicate lower ledge frost (clipped inside card, ultra-light so text stays crisp)
    // Skip inner rim frost & frost specks on circular countdown dials so the glowing perimeter progress bar stays 100% uncovered
    if (!(s.shape === 'circle' && s.kind === 'countdown-card')) {
      cacheCtx.save();
      traceSurfacePath(cacheCtx, s);
      cacheCtx.clip();

      if (s.shape === 'circle') {
        // Soft curved rim frost mist hugging the inner upper glass curve (never a flat rectangle bar)
        const cx = s.x + s.w * 0.5;
        const cy = s.y + s.h * 0.5;
        const r = Math.min(s.w, s.h) * 0.5;
        const rimFrost = cacheCtx.createRadialGradient(
          cx,
          cy + r * 0.14,
          r * 0.72,
          cx,
          cy,
          r * 1.02
        );
        rimFrost.addColorStop(0, 'rgba(255, 255, 255, 0)');
        rimFrost.addColorStop(
          0.65,
          isLightTheme
            ? `rgba(219, 234, 254, ${(0.10 * snowDepth).toFixed(3)})`
            : `rgba(224, 242, 254, ${(0.08 * snowDepth).toFixed(3)})`
        );
        rimFrost.addColorStop(
          1,
          isLightTheme
            ? `rgba(219, 234, 254, ${(0.24 * snowDepth).toFixed(3)})`
            : `rgba(240, 249, 255, ${(0.20 * snowDepth).toFixed(3)})`
        );
        cacheCtx.fillStyle = rimFrost;
        cacheCtx.fillRect(s.x, s.y, s.w, s.h * 0.42);
      } else {
        const topFrostH = Math.min(s.h * 0.24, 6 + snowDepth * 16);
        const frostGrad = cacheCtx.createLinearGradient(s.x, s.y, s.x, s.y + topFrostH);
        frostGrad.addColorStop(
          0,
          isLightTheme
            ? `rgba(219, 234, 254, ${(0.34 * snowDepth).toFixed(3)})`
            : `rgba(240, 249, 255, ${(0.22 * snowDepth).toFixed(3)})`
        );
        frostGrad.addColorStop(
          0.55,
          isLightTheme
            ? `rgba(224, 242, 254, ${(0.12 * snowDepth).toFixed(3)})`
            : `rgba(224, 242, 254, ${(0.07 * snowDepth).toFixed(3)})`
        );
        frostGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        cacheCtx.fillStyle = frostGrad;
        cacheCtx.fillRect(s.x, s.y, s.w, topFrostH);
      }

      // Subtle icy rim on lower inner edge as snow deepens
      if (snowDepth > 0.22 && s.kind !== 'ticker' && s.shape !== 'circle') {
        const botAlpha = Math.min(0.28, (snowDepth - 0.22) * 0.34);
        const botGrad = cacheCtx.createLinearGradient(s.x, s.y + s.h - 7, s.x, s.y + s.h);
        botGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
        botGrad.addColorStop(
          1,
          isLightTheme
            ? `rgba(186, 220, 250, ${botAlpha.toFixed(3)})`
            : `rgba(224, 242, 254, ${botAlpha.toFixed(3)})`
        );
        cacheCtx.fillStyle = botGrad;
        cacheCtx.fillRect(s.x, s.y + s.h - 7, s.w, 7);
      }

      // Fine crystalline snow specks clinging near corners & upper rim
      for (const speck of profile.frostSpecks) {
        const sx = s.x + speck.nx * s.w;
        const sy = s.y + speck.ny * s.h;
        const sr = speck.r * (0.65 + thicknessPow * 0.55);
        cacheCtx.globalAlpha = Math.min(0.85, speck.alpha * snowDepth);
        cacheCtx.fillStyle = isLightTheme ? '#E0F2FE' : '#F8FAFC';
        cacheCtx.beginPath();
        cacheCtx.arc(sx, sy, sr, 0, Math.PI * 2);
        cacheCtx.fill();
      }
      cacheCtx.globalAlpha = 1;
      cacheCtx.restore();
    }

    // 2. Sculpted 3D Snow Cap resting ON TOP of card edge & corners
    if (s.shape === 'circle') {
      // Circular clock / countdown dial: natural gravity-settled powdery snowdrifts hugging the bezel
      const circ = buildCircularSnowDriftContour(s, snowDepth, profile);
      if (circ.outerRidge.length < 3) continue;

      const { cx, cy, radius: r, maxThickness } = circ;
      const isCountdownDial = s.kind === 'countdown-card';

      cacheCtx.save();

      // For countdown dials, strictly exclude the circular progress bar & interior disc so
      // zero snow or shadow pixels ever obscure the glowing progress arc
      if (isCountdownDial) {
        cacheCtx.beginPath();
        cacheCtx.rect(0, 0, LOGICAL_W, LOGICAL_H);
        cacheCtx.arc(cx, cy, Math.max(1, r - 0.25), 0, Math.PI * 2);
        cacheCtx.clip('evenodd');
      }

      // Pass 1: Soft diffused ambient-occlusion contact shadow directly on the metallic bezel
      cacheCtx.save();
      cacheCtx.shadowColor = isLightTheme
        ? `rgba(30, 58, 95, ${(0.28 * Math.min(1, snowDepth * 1.2)).toFixed(3)})`
        : `rgba(2, 10, 28, ${(0.62 * Math.min(1, snowDepth * 1.25)).toFixed(3)})`;
      cacheCtx.shadowBlur = r > 140 ? 8 : 5;
      cacheCtx.shadowOffsetX = 0;
      cacheCtx.shadowOffsetY = isCountdownDial ? 1.0 : r > 140 ? 3.5 : 2.2;

      cacheCtx.beginPath();
      traceSmoothChain(cacheCtx, circ.outerRidge, true);
      traceSmoothChain(cacheCtx, circ.innerDrape, false);
      cacheCtx.closePath();

      // Pass 2: Volumetric powdery snow gradient (pure sunlit white crest -> soft blue-tinted snowbank shadow)
      const snowTopY = cy - r - maxThickness * 1.1;
      const snowBotY = cy - r + maxThickness * 1.9;
      const cg = cacheCtx.createLinearGradient(cx, snowTopY, cx, snowBotY);
      cg.addColorStop(0, '#FFFFFF');
      cg.addColorStop(0.38, '#F7FBFF');
      cg.addColorStop(0.72, isLightTheme ? '#D6E9FA' : '#D8ECFC');
      cg.addColorStop(1, isLightTheme ? '#A3C6E7' : '#9CC1E4');
      cacheCtx.fillStyle = cg;
      cacheCtx.fill();
      cacheCtx.restore();

      // Pass 2b: Clipped inner sculpted snow-fold underside shadow (gives natural pillowy 3D snowbank volume)
      cacheCtx.save();
      cacheCtx.beginPath();
      traceSmoothChain(cacheCtx, circ.outerRidge, true);
      traceSmoothChain(cacheCtx, circ.innerDrape, false);
      cacheCtx.closePath();
      cacheCtx.clip();

      if (circ.highlightRidge.length >= 3) {
        // Subtle cool winter-blue shadow nestled beneath the fluffy upper snow crest
        cacheCtx.beginPath();
        traceSmoothChain(cacheCtx, circ.highlightRidge, true);
        cacheCtx.lineCap = 'round';
        cacheCtx.lineWidth = Math.max(2.2, maxThickness * 0.34);
        cacheCtx.strokeStyle = isLightTheme
          ? `rgba(148, 190, 228, ${(0.24 * Math.min(1, snowDepth * 1.2)).toFixed(3)})`
          : `rgba(130, 178, 222, ${(0.28 * Math.min(1, snowDepth * 1.2)).toFixed(3)})`;
        cacheCtx.shadowColor = 'rgba(130, 178, 222, 0.35)';
        cacheCtx.shadowBlur = 4;
        cacheCtx.save();
        cacheCtx.translate(0, Math.max(2.2, maxThickness * 0.28));
        cacheCtx.stroke();
        cacheCtx.restore();
      }
      cacheCtx.restore();

      // Pass 3: Soft feathery powdery rim glow + sunlit top crest bloom (eliminates razor vector look)
      cacheCtx.save();
      cacheCtx.beginPath();
      traceSmoothChain(cacheCtx, circ.outerRidge, true);
      cacheCtx.lineCap = 'round';
      cacheCtx.lineWidth = Math.max(1.4, maxThickness * 0.14);
      cacheCtx.strokeStyle = `rgba(255, 255, 255, ${(0.58 * Math.min(1, snowDepth * 1.2)).toFixed(3)})`;
      cacheCtx.shadowColor = 'rgba(240, 249, 255, 0.72)';
      cacheCtx.shadowBlur = r > 140 ? 4.5 : 3;
      cacheCtx.stroke();
      cacheCtx.restore();

      if (circ.highlightRidge.length >= 3) {
        cacheCtx.save();
        cacheCtx.beginPath();
        traceSmoothChain(cacheCtx, circ.highlightRidge, true);
        cacheCtx.lineCap = 'round';
        cacheCtx.lineWidth = Math.max(1.5, maxThickness * 0.24);
        cacheCtx.strokeStyle = `rgba(255, 255, 255, ${(0.82 * Math.min(1, snowDepth * 1.2)).toFixed(3)})`;
        cacheCtx.shadowColor = 'rgba(255, 255, 255, 0.70)';
        cacheCtx.shadowBlur = 4;
        cacheCtx.stroke();
        cacheCtx.restore();
      }

      // Pass 4: Clinging shoulder snow tufts hugging the steeper left & right bezel arcs
      for (const tuft of circ.shoulderTufts) {
        cacheCtx.save();
        cacheCtx.translate(tuft.x, tuft.y);
        cacheCtx.rotate(tuft.angleRad);
        cacheCtx.globalAlpha = tuft.alpha;
        cacheCtx.shadowColor = isLightTheme
          ? 'rgba(30, 58, 95, 0.22)'
          : 'rgba(2, 10, 28, 0.48)';
        cacheCtx.shadowBlur = 3.5;
        cacheCtx.shadowOffsetY = 1.6;

        const tg = cacheCtx.createLinearGradient(0, -tuft.ry, 0, tuft.ry);
        tg.addColorStop(0, '#FFFFFF');
        tg.addColorStop(0.58, '#EEF7FF');
        tg.addColorStop(1, '#A9CBE9');
        cacheCtx.fillStyle = tg;
        cacheCtx.beginPath();
        cacheCtx.ellipse(0, 0, tuft.rx, tuft.ry, 0, 0, Math.PI * 2);
        cacheCtx.fill();
        // Tiny overlapping secondary snow puff for irregular organic tuft shape
        cacheCtx.beginPath();
        cacheCtx.ellipse(tuft.rx * 0.35, -tuft.ry * 0.22, tuft.rx * 0.52, tuft.ry * 0.72, 0, 0, Math.PI * 2);
        cacheCtx.fill();
        cacheCtx.restore();
      }

      // Pass 5: Fine sparkling snow powder crystals settled across the crest & bezel shoulder
      for (const grain of circ.powderGrains) {
        cacheCtx.globalAlpha = grain.alpha;
        cacheCtx.fillStyle = '#FFFFFF';
        cacheCtx.beginPath();
        cacheCtx.arc(grain.x, grain.y, grain.r, 0, Math.PI * 2);
        cacheCtx.fill();
      }
      cacheCtx.globalAlpha = 1;
      cacheCtx.restore();
      continue;
    }

    // Rounded-rect / stadium-left cards: organic multi-lobe top-edge + plush rounded corner snowdrifts
    const contour = buildSnowDriftContour(s, snowDepth, profile);
    if (contour.topRidge.length < 3) continue;

    // A. Soft rounded corner snow pillows curving seamlessly around top-left & top-right radii
    if (s.kind !== 'ticker' && s.shape !== 'stadium-left' && snowDepth > 0.12) {
      const drawCornerPillow = (isLeft: boolean, wrapPx: number) => {
        if (wrapPx < 1.5) return;
        const cornerR = Math.max(8, isLeft ? s.radiusTopLeft : s.radiusTopRight);
        const arcCx = isLeft ? s.x + cornerR : s.x + s.w - cornerR;
        const arcCy = s.y + cornerR;
        const startA = isLeft ? -Math.PI * 0.52 : -Math.PI * 0.48;
        const endA = isLeft
          ? -Math.PI * (0.96 + Math.min(0.11, snowDepth * 0.11))
          : Math.PI * (0.04 + Math.min(0.11, snowDepth * 0.11));
        const thick = 2.6 + wrapPx * 0.42;

        cacheCtx.save();
        cacheCtx.beginPath();
        cacheCtx.arc(arcCx, arcCy, cornerR + thick * 0.25, startA, endA, isLeft);
        cacheCtx.lineCap = 'round';
        cacheCtx.lineWidth = thick;
        cacheCtx.strokeStyle = isLightTheme
          ? 'rgba(232, 244, 255, 0.96)'
          : 'rgba(244, 250, 255, 0.94)';
        cacheCtx.stroke();
        cacheCtx.restore();
      };
      if (s.kind !== 'center-wing') {
        drawCornerPillow(true, contour.leftWrapPx);
      }
      drawCornerPillow(false, contour.rightWrapPx);
    }

    // B. Soft underside contact shadow + C. Sculpted snowdrift body + D. Top-ridge highlight
    // On badged cards (NEXT / CURRENT / RAMADAN), clip out the badge box so snow frames the badge cleanly without crossing text
    cacheCtx.save();
    if (s.hasTopCenterBadge) {
      const badgeW = Math.max(48, Math.min(s.w * 0.56, (s.badgeWidth || 72) + 8));
      const badgeLeft = s.x + (s.w - badgeW) * 0.5;
      cacheCtx.beginPath();
      cacheCtx.rect(0, 0, LOGICAL_W, LOGICAL_H);
      cacheCtx.rect(badgeLeft, s.y - 18, badgeW, 30);
      cacheCtx.clip('evenodd');
    }

    cacheCtx.beginPath();
    traceSmoothChain(
      cacheCtx,
      contour.topRidge.map((p) => ({ x: p.x, y: p.y + 1.8 })),
      true
    );
    traceSmoothChain(
      cacheCtx,
      contour.bottomEdge.map((p) => ({ x: p.x, y: p.y + 2.6 })),
      false
    );
    cacheCtx.closePath();
    cacheCtx.fillStyle = isLightTheme
      ? `rgba(30, 58, 95, ${(0.28 * Math.min(1, snowDepth * 1.35)).toFixed(3)})`
      : `rgba(2, 6, 23, ${(0.52 * Math.min(1, snowDepth * 1.35)).toFixed(3)})`;
    cacheCtx.fill();

    // C. Main sculpted snowdrift body with powdery white crest & cool icy underside shading
    cacheCtx.beginPath();
    traceSmoothChain(cacheCtx, contour.topRidge, true);
    traceSmoothChain(cacheCtx, contour.bottomEdge, false);
    cacheCtx.closePath();

    const gradTop = s.y - contour.maxCrestHeight - 1;
    const gradBot = s.y + contour.maxCrestHeight + 2;
    const snowGrad = cacheCtx.createLinearGradient(s.x, gradTop, s.x, gradBot);
    snowGrad.addColorStop(0, '#FFFFFF');
    snowGrad.addColorStop(0.52, '#F2F9FF');
    snowGrad.addColorStop(0.80, isLightTheme ? '#CBE2F8' : '#D6EBFF');
    snowGrad.addColorStop(1, isLightTheme ? '#9EC3E6' : '#AECFE9');
    cacheCtx.fillStyle = snowGrad;
    cacheCtx.fill();

    // Crisp icy contour outline so white snow reads cleanly even against ceramic white cards
    cacheCtx.lineWidth = isLightTheme ? 1.05 : 0.7;
    cacheCtx.strokeStyle = isLightTheme
      ? 'rgba(71, 108, 145, 0.42)'
      : 'rgba(255, 255, 255, 0.78)';
    cacheCtx.stroke();

    // D. Luminous powdery top-ridge highlight ribbon
    cacheCtx.beginPath();
    traceSmoothChain(
      cacheCtx,
      contour.topRidge.map((p) => ({ x: p.x, y: p.y + 1.0 })),
      true
    );
    cacheCtx.lineWidth = Math.max(1.0, 1.65 * thicknessPow);
    cacheCtx.lineCap = 'round';
    cacheCtx.strokeStyle = 'rgba(255, 255, 255, 0.98)';
    cacheCtx.stroke();
    cacheCtx.restore();
  }
}

/**
 * Offscreen-cache the static wet glass sheen, perimeter specular rims, and stationary
 * condensation beads when sliding droplets are handled by the GPU-composited CSS layer.
 * Eliminates 26+ per-frame CanvasGradient allocations & 13 clip paths on Android TV!
 */
function rasterizeWetCache(
  cacheCtx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  surfaces: TrackedCardSurface[],
  droplets: ReturnType<typeof createSurfaceSimulation>['droplets'],
  dropSprites: HTMLCanvasElement[],
  wLevel: number,
  isLightTheme: boolean
): void {
  cacheCtx.setTransform(canvasW / LOGICAL_W, 0, 0, canvasH / LOGICAL_H, 0, 0);
  cacheCtx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);

  if (wLevel <= 0.005 || surfaces.length === 0) return;

  const staticByCard = new Map<string, typeof droplets>();
  for (let i = 0; i < droplets.length; i++) {
    const d = droplets[i];
    if (d.isRunner) continue;
    if (wLevel < d.appearAt * 0.72) continue;
    let list = staticByCard.get(d.cardId);
    if (!list) {
      list = [];
      staticByCard.set(d.cardId, list);
    }
    list.push(d);
  }

  for (const s of surfaces) {
    cacheCtx.save();
    traceSurfacePath(cacheCtx, s);
    cacheCtx.clip();

    // Glossy upper wet sheen band
    const sheenH = Math.min(s.h * 0.36, 48);
    const sheenGrad = cacheCtx.createLinearGradient(s.x, s.y, s.x, s.y + sheenH);
    sheenGrad.addColorStop(
      0,
      isLightTheme
        ? `rgba(147, 197, 253, ${(0.30 * wLevel).toFixed(3)})`
        : `rgba(224, 242, 254, ${(0.24 * wLevel).toFixed(3)})`
    );
    sheenGrad.addColorStop(
      0.38,
      isLightTheme
        ? `rgba(186, 230, 253, ${(0.11 * wLevel).toFixed(3)})`
        : `rgba(186, 230, 253, ${(0.075 * wLevel).toFixed(3)})`
    );
    sheenGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    cacheCtx.fillStyle = sheenGrad;
    cacheCtx.fillRect(s.x, s.y, s.w, sheenH);

    // Crisp damp bottom rim reflection
    if (s.kind !== 'ticker') {
      const botGrad = cacheCtx.createLinearGradient(s.x, s.y + s.h - 12, s.x, s.y + s.h);
      botGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
      botGrad.addColorStop(
        1,
        isLightTheme
          ? `rgba(96, 165, 250, ${(0.22 * wLevel).toFixed(3)})`
          : `rgba(186, 230, 253, ${(0.18 * wLevel).toFixed(3)})`
      );
      cacheCtx.fillStyle = botGrad;
      cacheCtx.fillRect(s.x, s.y + s.h - 12, s.w, 12);
    }

    // Glossy wet hairline specular bevel
    traceSurfacePath(cacheCtx, s);
    cacheCtx.lineWidth = 1.75;
    cacheCtx.strokeStyle = isLightTheme
      ? `rgba(59, 130, 246, ${(0.42 * wLevel).toFixed(3)})`
      : `rgba(224, 242, 254, ${(0.46 * wLevel).toFixed(3)})`;
    cacheCtx.stroke();

    // Static condensation beads clipped to the card
    const drops = staticByCard.get(s.id);
    if (drops && drops.length > 0) {
      for (let i = 0; i < drops.length; i++) {
        const d = drops[i];
        const appearFade = Math.min(1, Math.max(0, (wLevel - d.appearAt * 0.7) / 0.28));
        if (appearFade <= 0.02) continue;

        const normX = d.lx / Math.max(1, s.w);
        const normY = d.ly / Math.max(1, s.h);
        const readFactor = computeReadabilityAlphaFactor(normX, normY, s.kind);
        const alpha = Math.min(
          1,
          d.alpha * appearFade * Math.min(1, readFactor * 1.15) * (0.55 + wLevel * 0.45)
        );
        const gx = s.x + d.lx;
        const gy = s.y + d.ly;
        const drawSize = d.curR * 2.85;

        cacheCtx.globalAlpha = alpha;
        cacheCtx.drawImage(
          dropSprites[d.spriteIdx % dropSprites.length],
          gx - drawSize * 0.5,
          gy - drawSize * 0.5,
          drawSize,
          drawSize
        );
      }
      cacheCtx.globalAlpha = 1;
    }

    cacheCtx.restore();
  }
}

export const WeatherCardInteractionOverlay = React.memo(function WeatherCardInteractionOverlay({
  stageRef,
  displayedAnimation,
  isLightTheme = false,
  paused = false,
  layoutKey = '',
  renderSlidingRunners = true,
}: WeatherCardInteractionOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isAndroidTv = isAndroidTvWebViewRuntime();
  const { profile: tvProfile } = useTvAnimationProfile();
  const simRef = useRef(createSurfaceSimulation(isAndroidTv, tvProfile.ecoSmooth));

  const targetMode: WeatherSurfaceMode = resolveWeatherSurfaceMode(displayedAnimation);
  const isStorm = displayedAnimation === 'storm';

  const targetModeRef = useRef<WeatherSurfaceMode>(targetMode);
  targetModeRef.current = targetMode;
  const isStormRef = useRef<boolean>(isStorm);
  isStormRef.current = isStorm;
  const isLightRef = useRef<boolean>(isLightTheme);
  isLightRef.current = isLightTheme;
  const pausedRef = useRef<boolean>(paused);
  pausedRef.current = paused;
  const renderRunnersRef = useRef<boolean>(renderSlidingRunners);
  renderRunnersRef.current = renderSlidingRunners;

  const spritesRef = useRef<{ isLight: boolean; drops: HTMLCanvasElement[]; flakes: HTMLCanvasElement[] } | null>(null);
  const snowCacheRef = useRef<{
    canvas: HTMLCanvasElement;
    ctx: CanvasRenderingContext2D | null;
    cachedDepth: number;
    cachedLight: boolean;
    dirty: boolean;
  } | null>(null);
  const wetCacheRef = useRef<{
    canvas: HTMLCanvasElement;
    ctx: CanvasRenderingContext2D | null;
    cachedWetness: number;
    cachedLight: boolean;
    dirty: boolean;
  } | null>(null);

  const remeasureSurfaces = () => {
    const stageEl = stageRef.current;
    if (!stageEl) return;
    const measured = measureTrackedSurfaces(stageEl);
    syncSimulationSurfaces(simRef.current, measured);
    if (snowCacheRef.current) {
      snowCacheRef.current.dirty = true;
    }
    if (wetCacheRef.current) {
      wetCacheRef.current.dirty = true;
    }
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.dataset.trackedCards = String(measured.length);
    }
  };

  // Re-measure card bounding rects whenever layoutKey, screen, theme, or weather mode changes
  useEffect(() => {
    remeasureSurfaces();
    // Run follow-up passes through 550ms .tv-screen-layer, 580ms ambient expand, and 1050ms middle-row restore
    const raf1 = requestAnimationFrame(remeasureSurfaces);
    const t1 = window.setTimeout(remeasureSurfaces, 420);
    const t2 = window.setTimeout(remeasureSurfaces, 640);
    const t3 = window.setTimeout(remeasureSurfaces, 1180);

    const stageEl = stageRef.current;
    let ro: ResizeObserver | null = null;
    // Skip ResizeObserver churn on fixed-resolution Android TV WebViews
    if (!isAndroidTv && stageEl && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => remeasureSurfaces());
      ro.observe(stageEl);
    }

    return () => {
      cancelAnimationFrame(raf1);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      if (ro) ro.disconnect();
    };
  }, [layoutKey, targetMode, isLightTheme]);

  // Main lightweight animation loop (auto-sleeps at 0% CPU when weather is dry & melted)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const sim = simRef.current;
    const { canvasWidth, canvasHeight, maxFps, snowCacheRedrawDelta } = sim.budget;
    if (canvas.width !== canvasWidth) canvas.width = canvasWidth;
    if (canvas.height !== canvasHeight) canvas.height = canvasHeight;

    const releaseCache = (cacheRef: React.MutableRefObject<{ canvas: HTMLCanvasElement } | null>) => {
      if (cacheRef.current) {
        cacheRef.current.canvas.width = 0;
        cacheRef.current.canvas.height = 0;
        cacheRef.current = null;
      }
    };

    const ensureSnowCache = () => {
      if (!snowCacheRef.current) {
        const off = document.createElement('canvas');
        off.width = canvasWidth;
        off.height = canvasHeight;
        snowCacheRef.current = {
          canvas: off,
          ctx: off.getContext('2d'),
          cachedDepth: -1,
          cachedLight: isLightRef.current,
          dirty: true,
        };
      }
      return snowCacheRef.current;
    };

    const ensureWetCache = () => {
      if (!wetCacheRef.current) {
        const offWet = document.createElement('canvas');
        offWet.width = canvasWidth;
        offWet.height = canvasHeight;
        wetCacheRef.current = {
          canvas: offWet,
          ctx: offWet.getContext('2d'),
          cachedWetness: -1,
          cachedLight: isLightRef.current,
          dirty: true,
        };
      }
      return wetCacheRef.current;
    };

    const reducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // If paused or already completely clear/dry/melted, clear canvas, release offscreen GPU caches, and don't spin rAF
    const hasResidualEffect =
      sim.wetness > 0.004 ||
      sim.snowDepth > 0.004 ||
      sim.splashes.length > 0 ||
      sim.flakeImpacts.length > 0;

    if (paused || (targetMode === 'none' && !hasResidualEffect)) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvasWidth, canvasHeight);
      canvas.dataset.surfaceMode = 'none';
      canvas.dataset.wetness = '0.00';
      canvas.dataset.snowDepth = '0.00';
      releaseCache(snowCacheRef);
      releaseCache(wetCacheRef);
      return;
    }

    if (targetMode === 'snow' || sim.snowDepth > 0.005) {
      ensureSnowCache();
      if (sim.wetness <= 0.005) releaseCache(wetCacheRef);
    } else if (targetMode === 'rain' || sim.wetness > 0.005) {
      ensureWetCache();
      if (sim.snowDepth <= 0.005) releaseCache(snowCacheRef);
    }

    if (!spritesRef.current || spritesRef.current.isLight !== isLightRef.current) {
      spritesRef.current = {
        isLight: isLightRef.current,
        drops: buildDropletSprites(isLightRef.current),
        flakes: buildLandingSnowflakeSprites(isLightRef.current),
      };
      if (snowCacheRef.current) {
        snowCacheRef.current.dirty = true;
      }
      if (wetCacheRef.current) {
        wetCacheRef.current.dirty = true;
      }
    }

    // Ensure surfaces are measured right before starting
    if (sim.surfaces.length === 0) {
      remeasureSurfaces();
    }

    let rafId = 0;
    let prevNow = performance.now();
    let lastDrawNow = 0;
    let lastAttrSyncNow = 0;
    const minFrameMs = computeVsyncSafeGateMs(1000 / maxFps);
    let vsyncTick = 0;

    const drawFrame = (now: number) => {
      if (pausedRef.current) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvasWidth, canvasHeight);
        rafId = 0;
        return;
      }

      // Skip canvas draws completely while backgrounded (0% GPU/CPU)
      if (typeof document !== 'undefined' && document.hidden) {
        prevNow = now;
        rafId = requestAnimationFrame(drawFrame);
        return;
      }

      vsyncTick += 1;
      // Stagger surface canvas uploads onto odd VSync ticks on Android TV so it never collides with back weather canvas
      if (isAndroidTv && (vsyncTick & 1) === 0 && lastDrawNow > 0) {
        rafId = requestAnimationFrame(drawFrame);
        return;
      }

      // On Android TV with CSS driving sliding rain droplets, throttle steady-state splash-only
      // canvas blits with a VSync-safe 20fps gate so the TV GPU stays 100% free for 60fps CSS + ticker.
      const effectiveMinFrameMs =
        isAndroidTv &&
        !renderRunnersRef.current &&
        targetModeRef.current === 'rain' &&
        sim.wetness >= 0.985 &&
        sim.snowDepth <= 0.005
          ? computeVsyncSafeGateMs(50)
          : minFrameMs;

      const elapsedSinceDraw = now - lastDrawNow;
      if (lastDrawNow > 0 && effectiveMinFrameMs > 0 && elapsedSinceDraw < effectiveMinFrameMs) {
        rafId = requestAnimationFrame(drawFrame);
        return;
      }

      const rawDt = Math.min(Math.max((now - prevNow) / 1000, 0.004), 0.1);
      prevNow = now;
      lastDrawNow = now;

      const curMode = targetModeRef.current;
      const curStorm = isStormRef.current;
      const curLight = isLightRef.current;

      // Refresh sprites if theme lightness toggled dynamically
      if (!spritesRef.current || spritesRef.current.isLight !== curLight) {
        spritesRef.current = {
          isLight: curLight,
          drops: buildDropletSprites(curLight),
          flakes: buildLandingSnowflakeSprites(curLight),
        };
        if (snowCacheRef.current) snowCacheRef.current.dirty = true;
        if (wetCacheRef.current) wetCacheRef.current.dirty = true;
      }

      stepSurfaceSimulation(sim, reducedMotion ? rawDt * 0.25 : rawDt, curMode, curStorm);

      // Update inspection dataset attributes cleanly at ~4Hz (zero React re-renders)
      if (now - lastAttrSyncNow >= 250) {
        lastAttrSyncNow = now;
        const activeVisualMode: WeatherSurfaceMode =
          sim.snowDepth > 0.005
            ? 'snow'
            : sim.wetness > 0.005
            ? 'rain'
            : 'none';
        canvas.dataset.surfaceMode = activeVisualMode;
        canvas.dataset.wetness = sim.wetness.toFixed(2);
        canvas.dataset.snowDepth = sim.snowDepth.toFixed(2);
        canvas.dataset.trackedCards = String(sim.surfaces.length);
      }

      // Stop loop cleanly once dried & melted in 'none' mode
      const stillActive =
        curMode !== 'none' ||
        sim.wetness > 0.004 ||
        sim.snowDepth > 0.004 ||
        sim.splashes.length > 0 ||
        sim.flakeImpacts.length > 0;

      ctx.setTransform(canvasWidth / LOGICAL_W, 0, 0, canvasHeight / LOGICAL_H, 0, 0);
      ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);

      if (!stillActive) {
        canvas.dataset.surfaceMode = 'none';
        canvas.dataset.wetness = '0.00';
        canvas.dataset.snowDepth = '0.00';
        releaseCache(snowCacheRef);
        releaseCache(wetCacheRef);
        rafId = 0;
        return;
      }

      const surfaceById = new Map(sim.surfaces.map((s) => [s.id, s]));

      // ======================================================================
      // A. RAIN / STORM WET GLASS & SLIDING DROPLETS LAYER
      // ======================================================================
      if (sim.wetness > 0.005 && spritesRef.current) {
        const wLevel = sim.wetness;
        const dropSprites = spritesRef.current.drops;
        const drawRunners = renderRunnersRef.current;
        const wetCache = !drawRunners ? ensureWetCache() : wetCacheRef.current;
        const wetCacheCtx = wetCache?.ctx ?? null;

        if (!drawRunners && wetCache && wetCacheCtx) {
          // Ultra-fast Android TV path: offscreen-cached wet glass sheen + static beads (single GPU blit!)
          const needsWetRedraw =
            wetCache.dirty ||
            wetCache.cachedLight !== curLight ||
            Math.abs(wLevel - wetCache.cachedWetness) >= 0.025 ||
            (wLevel >= 0.995 && wetCache.cachedWetness < 0.995);

          if (needsWetRedraw) {
            rasterizeWetCache(
              wetCacheCtx,
              canvasWidth,
              canvasHeight,
              sim.surfaces,
              sim.droplets,
              dropSprites,
              wLevel,
              curLight
            );
            wetCache.cachedWetness = wLevel;
            wetCache.cachedLight = curLight;
            wetCache.dirty = false;
          }

          ctx.drawImage(wetCache.canvas, 0, 0, LOGICAL_W, LOGICAL_H);
        } else {
          // Full per-frame canvas path (used only when canvas also draws sliding runners)
          // 1. Subtle wet glass rim highlight & glistening upper moisture sheen per card
          for (const s of sim.surfaces) {
            ctx.save();
            traceSurfacePath(ctx, s);
            ctx.clip();

            const sheenH = Math.min(s.h * 0.36, 48);
            const sheenGrad = ctx.createLinearGradient(s.x, s.y, s.x, s.y + sheenH);
            sheenGrad.addColorStop(
              0,
              curLight
                ? `rgba(147, 197, 253, ${(0.30 * wLevel).toFixed(3)})`
                : `rgba(224, 242, 254, ${(0.24 * wLevel).toFixed(3)})`
            );
            sheenGrad.addColorStop(
              0.38,
              curLight
                ? `rgba(186, 230, 253, ${(0.11 * wLevel).toFixed(3)})`
                : `rgba(186, 230, 253, ${(0.075 * wLevel).toFixed(3)})`
            );
            sheenGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
            ctx.fillStyle = sheenGrad;
            ctx.fillRect(s.x, s.y, s.w, sheenH);

            if (s.kind !== 'ticker') {
              const botGrad = ctx.createLinearGradient(s.x, s.y + s.h - 12, s.x, s.y + s.h);
              botGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
              botGrad.addColorStop(
                1,
                curLight
                  ? `rgba(96, 165, 250, ${(0.22 * wLevel).toFixed(3)})`
                  : `rgba(186, 230, 253, ${(0.18 * wLevel).toFixed(3)})`
              );
              ctx.fillStyle = botGrad;
              ctx.fillRect(s.x, s.y + s.h - 12, s.w, 12);
            }

            traceSurfacePath(ctx, s);
            ctx.lineWidth = 1.75;
            ctx.strokeStyle = curLight
              ? `rgba(59, 130, 246, ${(0.42 * wLevel).toFixed(3)})`
              : `rgba(224, 242, 254, ${(0.46 * wLevel).toFixed(3)})`;
            ctx.stroke();

            ctx.restore();
          }

          // 2. Sliding droplet trails + realistic beaded droplets (grouped per card for crisp clipping)
          const dropsByCard = new Map<string, typeof sim.droplets>();
          for (let i = 0; i < sim.droplets.length; i++) {
            const d = sim.droplets[i];
            if (wLevel < d.appearAt * 0.72) continue;
            let list = dropsByCard.get(d.cardId);
            if (!list) {
              list = [];
              dropsByCard.set(d.cardId, list);
            }
            list.push(d);
          }

          for (const [cardId, drops] of dropsByCard.entries()) {
            const s = surfaceById.get(cardId);
            if (!s) continue;

            ctx.save();
            traceSurfacePath(ctx, s);
            ctx.clip();

            ctx.lineCap = 'round';
            for (let i = 0; i < drops.length; i++) {
              const d = drops[i];
              if (!d.isRunner || d.trailLen < 3) continue;
              const normX = d.lx / Math.max(1, s.w);
              const normY = d.ly / Math.max(1, s.h);
              const readFactor = computeReadabilityAlphaFactor(normX, normY, s.kind);
              const gx = s.x + d.lx;
              const gy = s.y + d.ly;
              const tailY = Math.max(s.y + 2, gy - d.trailLen);
              const trailAlpha = Math.min(0.82, wLevel * readFactor * 0.74);

              const tg = ctx.createLinearGradient(gx, tailY, gx, gy);
              tg.addColorStop(0, 'rgba(224, 242, 254, 0)');
              tg.addColorStop(
                0.55,
                curLight
                  ? `rgba(96, 155, 210, ${(trailAlpha * 0.65).toFixed(3)})`
                  : `rgba(186, 230, 253, ${(trailAlpha * 0.62).toFixed(3)})`
              );
              tg.addColorStop(
                1,
                curLight
                  ? `rgba(255, 255, 255, ${(trailAlpha * 0.96).toFixed(3)})`
                  : `rgba(240, 249, 255, ${(trailAlpha * 0.94).toFixed(3)})`
              );

              ctx.beginPath();
              ctx.moveTo(gx + d.trailWobble * 0.5, tailY);
              ctx.quadraticCurveTo(gx - d.trailWobble, (tailY + gy) * 0.5, gx, gy);
              ctx.strokeStyle = tg;
              ctx.lineWidth = Math.max(1.15, d.curR * 0.58);
              ctx.stroke();
            }

            for (let i = 0; i < drops.length; i++) {
              const d = drops[i];
              const appearFade = Math.min(1, Math.max(0, (wLevel - d.appearAt * 0.7) / 0.28));
              if (appearFade <= 0.02) continue;

              const normX = d.lx / Math.max(1, s.w);
              const normY = d.ly / Math.max(1, s.h);
              const readFactor = computeReadabilityAlphaFactor(normX, normY, s.kind);
              const alpha = Math.min(1, d.alpha * appearFade * Math.min(1, readFactor * 1.15) * (0.55 + wLevel * 0.45));

              const gx = s.x + d.lx;
              const gy = s.y + d.ly;
              const speedStretch = d.isRunner && d.vy > 3 ? Math.min(0.38, d.vy * 0.012) : 0;
              const drawW = d.curR * 2.85 * (1 - speedStretch * 0.22);
              const drawH = d.curR * 2.85 * (1 + speedStretch);

              ctx.globalAlpha = alpha;
              ctx.drawImage(
                dropSprites[d.spriteIdx % dropSprites.length],
                gx - drawW * 0.5,
                gy - drawH * 0.5,
                drawW,
                drawH
              );
            }
            ctx.globalAlpha = 1;
            ctx.restore();
          }
        }

        // 3. Top-edge raindrop impact splashes bouncing off card roofs
        if (sim.splashes.length > 0) {
          ctx.fillStyle = curLight ? '#38BDF8' : '#E0F2FE';
          for (let i = 0; i < sim.splashes.length; i++) {
            const sp = sim.splashes[i];
            const tNorm = sp.life / sp.maxLife;
            const alpha = (1 - tNorm) * 0.92 * wLevel;
            if (alpha <= 0.02) continue;
            ctx.globalAlpha = alpha;
            ctx.beginPath();
            ctx.arc(sp.x, sp.y, sp.r * (1 - tNorm * 0.28), 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        }
      }

      // ======================================================================
      // B. PROGRESSIVE SNOW ACCUMULATION & LANDING SPARKLES LAYER
      // ======================================================================
      if (sim.snowDepth > 0.008) {
        const cache = ensureSnowCache();
        const cacheCtx = cache?.ctx ?? null;
        if (cache && cacheCtx) {
        const needsRedraw =
          cache.dirty ||
          cache.cachedLight !== curLight ||
          Math.abs(sim.snowDepth - cache.cachedDepth) >= snowCacheRedrawDelta ||
          (sim.snowDepth >= 0.995 && cache.cachedDepth < 0.995);

        if (needsRedraw) {
          rasterizeSnowCache(
            cacheCtx,
            canvasWidth,
            canvasHeight,
            sim.surfaces,
            sim.driftProfiles,
            sim.snowDepth,
            curLight
          );
          cache.cachedDepth = sim.snowDepth;
          cache.cachedLight = curLight;
          cache.dirty = false;
        }

        // Single ultra-fast hardware blit of all sculpted card snowdrifts!
        ctx.drawImage(cache.canvas, 0, 0, LOGICAL_W, LOGICAL_H);

        // Live delicate crystalline snowflakes settling softly onto card top edges
        if (spritesRef.current && sim.flakeImpacts.length > 0) {
          const flakes = spritesRef.current.flakes;
          for (let i = 0; i < sim.flakeImpacts.length; i++) {
            const fi = sim.flakeImpacts[i];
            const p = fi.age / fi.maxAge;
            const fade = Math.sin(p * Math.PI);
            const size = fi.r * (3.8 + p * 2.2);
            const flakeSprite = flakes[i % flakes.length];
            ctx.globalAlpha = Math.min(0.92, fade * 0.85 * Math.min(1, 0.4 + sim.snowDepth));
            ctx.drawImage(flakeSprite, fi.x - size * 0.5, fi.y - size * 0.5, size, size);
          }
          ctx.globalAlpha = 1;
        }
        }
      }

      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [targetMode, paused, isLightTheme]);

  // Explicitly release all offscreen GPU surfaces & sprites on unmount
  useEffect(() => {
    return () => {
      if (snowCacheRef.current) {
        snowCacheRef.current.canvas.width = 0;
        snowCacheRef.current.canvas.height = 0;
        snowCacheRef.current = null;
      }
      if (wetCacheRef.current) {
        wetCacheRef.current.canvas.width = 0;
        wetCacheRef.current.canvas.height = 0;
        wetCacheRef.current = null;
      }
      if (spritesRef.current) {
        for (const c of spritesRef.current.drops) {
          c.width = 0;
          c.height = 0;
        }
        for (const c of spritesRef.current.flakes) {
          c.width = 0;
          c.height = 0;
        }
        spritesRef.current = null;
      }
    };
  }, []);

  const { canvasWidth, canvasHeight } = simRef.current.budget;

  return (
    <canvas
      ref={canvasRef}
      width={canvasWidth}
      height={canvasHeight}
      data-testid="tv-weather-card-interaction-layer"
      data-surface-mode={targetMode}
      data-wetness="0.00"
      data-snow-depth="0.00"
      data-tracked-cards="0"
      aria-hidden="true"
      className="pointer-events-none z-[23]"
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        opacity: paused ? 0 : 1,
        transform: 'translate3d(0, 0, 0)',
        backfaceVisibility: 'hidden',
        contain: 'strict',
      }}
    />
  );
});
