import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ActiveWeatherAnimation } from '../utils/weatherAnimationLogic';
import { isAndroidTvWebViewRuntime } from '../utils/marqueeScrollLogic';
import type { TrackedCardSurface } from '../utils/weatherSurfacePhysics';
import {
  buildDropletCssVars,
  buildIterationUpdateCssVars,
  generateCardRainParticles,
  generateRandomDropletPath,
  type CssRainDropletParticle,
} from '../utils/cssRainDropletPaths';
import { measureTrackedSurfaces } from './WeatherCardInteractionOverlay';
import { useTvAnimationProfile } from '../hooks/useTvAnimationProfile';

interface CssRainDropletOverlayProps {
  /** Parent 960x540 TV stage element containing [data-weather-surface] cards */
  stageRef: React.RefObject<HTMLDivElement | null>;
  /** Active exclusive weather animation from WeatherAnimationTransitionController */
  displayedAnimation: ActiveWeatherAnimation;
  /** Whether the current theme uses a light card surface */
  isLightTheme?: boolean;
  /** Pause/unmount during splash, settings overlay, or presentation mode */
  paused?: boolean;
  /** Key triggering DOM card re-measurement when theme, screen, or layout changes */
  layoutKey?: string;
  /** Optional smooth opacity transition synced with WeatherAnimationTransitionController */
  layerOpacity?: number;
  transitionDurationMs?: number;
}

interface MeasuredSurfaceBatch {
  surfaces: TrackedCardSurface[];
  particles: CssRainDropletParticle[];
}

function buildSurfaceSignature(surfaces: TrackedCardSurface[]): string {
  return surfaces
    .map(
      (s) =>
        `${s.id}:${Math.round(s.x)},${Math.round(s.y)},${Math.round(s.w)},${Math.round(s.h)},${s.shape}`
    )
    .join('|');
}

/**
 * Pure rectangular/rounded clip matching the card's exact geometry.
 * Intentionally avoids `mask-image: radial-gradient(...)` on `center-wing` because
 * CSS masks force an offscreen GPU render-surface pass on every animated frame on
 * Android TV WebViews; `getCardDropletHorizontalBounds` already keeps `center-wing`
 * droplets strictly clear of the 101px circular clock cutout (`minX >= 106`).
 */
function getCardClipStyle(surface: TrackedCardSurface): React.CSSProperties {
  const borderRadius =
    surface.shape === 'circle'
      ? '9999px'
      : `${surface.radiusTopLeft}px ${surface.radiusTopRight}px ${surface.radiusBottomRight}px ${surface.radiusBottomLeft}px`;

  return {
    left: `${surface.x}px`,
    top: `${surface.y}px`,
    width: `${surface.w}px`,
    height: `${surface.h}px`,
    borderRadius,
  };
}

/**
 * Pure CSS-based droplet particle animation system for MasjidTV card surfaces.
 *
 * Android TV zero-lag engineering:
 * - Only compositor properties (`transform: translate3d/scale` & `opacity`) animate.
 * - Single GPU layer per droplet (trailing streak sits inside parent layer, no mask surfaces).
 * - Android TV hardware profile (`.tv-css-rain-tv`) enforces tight droplet count (26–32),
 *   zero blurred `box-shadow`, and 1 keyframe animation per droplet.
 * - `onAnimationIteration` updates are batched into a single `requestAnimationFrame` and
 *   never mutate `--drop-dur` / `--drop-delay` (preventing mid-cycle jump/re-parse stutter).
 * - Automatically pauses animations when `document.hidden` and unmounts completely on Clear.
 */
export const CssRainDropletOverlay = React.memo(function CssRainDropletOverlay({
  stageRef,
  displayedAnimation,
  isLightTheme = false,
  paused = false,
  layoutKey = '',
  layerOpacity = 1,
  transitionDurationMs = 900,
}: CssRainDropletOverlayProps) {
  const isRainActive =
    !paused && (displayedAnimation === 'rain' || displayedAnimation === 'storm');
  const isStorm = displayedAnimation === 'storm';
  const isAndroidTv = useMemo(() => isAndroidTvWebViewRuntime(), []);
  const { profile: tvProfile } = useTvAnimationProfile();

  const [batch, setBatch] = useState<MeasuredSurfaceBatch>({
    surfaces: [],
    particles: [],
  });
  const [isDocHidden, setIsDocHidden] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.hidden : false
  );

  const lastSignatureRef = useRef<string>('');
  const isStormRef = useRef<boolean>(isStorm);
  isStormRef.current = isStorm;

  const surfaceMapRef = useRef<Map<string, TrackedCardSurface>>(new Map());
  const pendingUpdatesRef = useRef<
    Map<HTMLSpanElement, { cardId: string; dropletId: string }>
  >(new Map());
  const flushRafRef = useRef<number>(0);

  // Pause CSS animations automatically when the browser tab / WebView goes to background
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onVisChange = () => setIsDocHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisChange);
    return () => document.removeEventListener('visibilitychange', onVisChange);
  }, []);

  const refreshSurfaces = useCallback(
    (forceRegenerate: boolean) => {
      if (!isRainActive) return;
      const stageEl = stageRef.current;
      if (!stageEl) return;

      const measured = measureTrackedSurfaces(stageEl);
      const sig = `${isStorm ? 'storm' : 'rain'}|${buildSurfaceSignature(measured)}`;
      if (!forceRegenerate && sig === lastSignatureRef.current && measured.length > 0) {
        return;
      }

      lastSignatureRef.current = sig;
      const nextMap = new Map<string, TrackedCardSurface>();
      for (const s of measured) {
        nextMap.set(s.id, s);
      }
      surfaceMapRef.current = nextMap;

      const particles = generateCardRainParticles(measured, {
        isAndroidTv,
        isStorm,
        ecoSmooth: tvProfile.ecoSmooth,
      });

      setBatch({ surfaces: measured, particles });
    },
    [isAndroidTv, isRainActive, isStorm, stageRef, tvProfile.ecoSmooth]
  );

  // Measure cards and generate random droplet paths when rain activates or layout changes
  useEffect(() => {
    if (!isRainActive) {
      lastSignatureRef.current = '';
      surfaceMapRef.current = new Map();
      pendingUpdatesRef.current.clear();
      if (flushRafRef.current) {
        cancelAnimationFrame(flushRafRef.current);
        flushRafRef.current = 0;
      }
      setBatch((prev) =>
        prev.particles.length === 0 && prev.surfaces.length === 0
          ? prev
          : { surfaces: [], particles: [] }
      );
      return;
    }

    refreshSurfaces(true);
    const raf1 = requestAnimationFrame(() => refreshSurfaces(false));
    const t1 = window.setTimeout(() => refreshSurfaces(false), 420);
    const t2 = window.setTimeout(() => refreshSurfaces(false), 640);
    const t3 = window.setTimeout(() => refreshSurfaces(false), 1180);

    // Avoid ResizeObserver layout churn on fixed-resolution Android TV WebViews
    const stageEl = stageRef.current;
    let ro: ResizeObserver | null = null;
    if (!isAndroidTv && stageEl && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => refreshSurfaces(false));
      ro.observe(stageEl);
    }

    return () => {
      cancelAnimationFrame(raf1);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      if (ro) ro.disconnect();
      if (flushRafRef.current) {
        cancelAnimationFrame(flushRafRef.current);
        flushRafRef.current = 0;
      }
      pendingUpdatesRef.current.clear();
    };
  }, [isAndroidTv, isRainActive, isStorm, layoutKey, isLightTheme, refreshSurfaces, stageRef]);

  // Flush queued path re-randomizations in a single rAF batch (1 style write per frame max)
  const flushPendingIterations = useCallback(() => {
    flushRafRef.current = 0;
    const queue = pendingUpdatesRef.current;
    if (queue.size === 0) return;

    const stormNow = isStormRef.current;
    const surfMap = surfaceMapRef.current;
    queue.forEach(({ cardId, dropletId }, el) => {
      if (!el.isConnected) return;
      const surface = surfMap.get(cardId);
      if (!surface) return;
      const nextPath = generateRandomDropletPath(surface, dropletId, {
        isStorm: stormNow,
        distributeInitialDelay: false,
      });
      const vars = buildIterationUpdateCssVars(nextPath);
      const style = el.style;
      for (const key in vars) {
        style.setProperty(key, vars[key]);
      }
    });
    queue.clear();
  }, []);

  // Re-randomize each droplet's sliding path on CSS animation iteration (zero React re-renders)
  const handleDropletIteration = useCallback(
    (e: React.AnimationEvent<HTMLSpanElement>) => {
      if (e.animationName && !e.animationName.includes('tvCssDropletSlide')) return;
      const el = e.currentTarget;
      const cardId = el.dataset.cardId;
      const dropletId = el.dataset.dropletId || 'drop';
      if (!cardId) return;

      pendingUpdatesRef.current.set(el, { cardId, dropletId });
      if (!flushRafRef.current) {
        flushRafRef.current = requestAnimationFrame(flushPendingIterations);
      }
    },
    [flushPendingIterations]
  );

  const particlesByCard = useMemo(() => {
    const grouped = new Map<string, CssRainDropletParticle[]>();
    for (const p of batch.particles) {
      let list = grouped.get(p.cardId);
      if (!list) {
        list = [];
        grouped.set(p.cardId, list);
      }
      list.push(p);
    }
    return grouped;
  }, [batch.particles]);

  // Completely unmounted (0 DOM nodes) whenever rain/storm is inactive or paused
  if (!isRainActive) {
    return null;
  }

  return (
    <div
      data-testid="tv-css-rain-particle-layer"
      data-rain-active="true"
      data-storm-mode={isStorm ? 'true' : 'false'}
      data-tv-optimized={isAndroidTv ? 'true' : 'false'}
      data-droplet-count={batch.particles.length}
      data-card-count={batch.surfaces.length}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-[23] overflow-hidden ${
        isLightTheme ? 'tv-css-rain-light' : 'tv-css-rain-dark'
      }${isAndroidTv ? ' tv-css-rain-tv' : ''}${isDocHidden ? ' tv-css-rain-paused' : ''}`}
      style={{
        opacity: layerOpacity,
        transition: `opacity ${transitionDurationMs}ms ease-in-out`,
        contain: 'layout style paint',
      }}
    >
      {batch.surfaces.map((surface) => {
        const drops = particlesByCard.get(surface.id);
        if (!drops || drops.length === 0) return null;

        return (
          <div
            key={surface.id}
            data-weather-css-card={surface.id}
            className="tv-css-rain-card-clip"
            style={getCardClipStyle(surface)}
          >
            {drops.map((drop) => (
              <span
                key={drop.id}
                data-card-id={drop.cardId}
                data-droplet-id={drop.id}
                className="tv-css-rain-droplet"
                style={buildDropletCssVars(drop) as React.CSSProperties}
                onAnimationIteration={handleDropletIteration}
              />
            ))}
          </div>
        );
      })}
    </div>
  );
});
