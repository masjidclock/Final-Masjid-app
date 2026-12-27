import React, { useEffect, useMemo, useRef, useState } from 'react';
import { computeAscendingCountdownProgress } from '../themes/appleThemes';
import { computeCometInterpolatedProgress } from '../utils/cometProgressRing';
import { isAndroidTvWebViewRuntime } from '../utils/marqueeScrollLogic';
import {
  LIQUID_STORM_WAVE_CYCLE_MS,
  LIQUID_WAVE_CYCLE_MS,
  computeLiquidVisibilityAtTime,
  drawLiquidHorizonDial,
  isLiquidHorizonStorm,
  isLiquidHorizonWeatherActive,
  resolveLiquidDialPerformanceBudget,
  resolveLiquidHorizonPalette,
} from '../utils/liquidHorizonDial';
import {
  computeVsyncSafeGateMs,
  getRuntimeTvAnimationProfile,
} from '../utils/tvPerformanceProfile';

export interface LiquidHorizonDialEffectProps {
  /** Active displayed weather condition — activates ONLY when 'rain' or 'storm' */
  weatherCondition: string | null | undefined;
  /** Integer seconds remaining in the active countdown */
  secondsRemaining: number;
  /** Total span of the countdown in seconds */
  spanSeconds: number;
  /** True only while the Countdown Clock page is actively visible */
  active: boolean;
  /** Primary theme water color (adapts automatically to active theme) */
  waterAccentColor: string;
  /** Theme highlight color for the luminous wave crest (e.g. theme.accentGold) */
  crestHighlightColor: string;
  /** True on light themes (e.g. Daylight Ceramic White) */
  isLight?: boolean;
  /** True during final 60 seconds */
  isFinalMin?: boolean;
  /** Square logical canvas size in CSS pixels */
  sizePx: number;
  /** Circular water bowl radius in CSS pixels (tucked neatly inside progress ring) */
  bowlRadiusPx: number;
  /** Optional className for z-index positioning inside the dial */
  className?: string;
}

/**
 * Rain/Storm-only Liquid Horizon Water Effect applied directly inside the Countdown Clock dial.
 *
 * - Activates automatically ONLY when weatherCondition is 'rain' or 'storm'.
 * - Adapts water fill, depth shading, wave crest highlight, reflections, and bowl rim
 *   automatically to the active theme palette (dark & light themes).
 * - Smoothly fades & drains away when weather switches to any non-rain condition, then
 *   halts its rAF loop completely for 0% idle CPU/GPU on Android TV.
 */
export const LiquidHorizonDialEffect: React.FC<LiquidHorizonDialEffectProps> = React.memo(
  ({
    weatherCondition,
    secondsRemaining,
    spanSeconds,
    active,
    waterAccentColor,
    crestHighlightColor,
    isLight = false,
    isFinalMin = false,
    sizePx,
    bowlRadiusPx,
    className = 'z-[2]',
  }) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const isRainOrStorm = isLiquidHorizonWeatherActive(weatherCondition);
    const isStorm = isLiquidHorizonStorm(weatherCondition);
    const shouldRenderActive = Boolean(active && isRainOrStorm);

    // Keep component mounted during smooth fade-out when weather leaves Rain/Storm
    const [hasVisibleWater, setHasVisibleWater] = useState<boolean>(shouldRenderActive);
    const visibilityRef = useRef<number>(shouldRenderActive ? 1 : 0);
    const phaseRef = useRef<number>(0);

    const clampedSeconds = Math.max(0, Math.floor(secondsRemaining));
    const safeSpan = Math.max(1, spanSeconds);
    const baseProgress = computeAscendingCountdownProgress(clampedSeconds, safeSpan);
    const nextTickProgress =
      clampedSeconds > 0
        ? computeAscendingCountdownProgress(Math.max(0, clampedSeconds - 1), safeSpan)
        : 1;

    const palette = useMemo(
      () =>
        resolveLiquidHorizonPalette({
          waterAccentColor,
          crestHighlightColor,
          isLight,
          isFinalMin,
          isStorm,
        }),
      [waterAccentColor, crestHighlightColor, isLight, isFinalMin, isStorm]
    );

    const stateRef = useRef({
      baseProgress,
      nextTickProgress,
      secondsRemaining: clampedSeconds,
      active,
      targetActive: shouldRenderActive,
      isStorm,
      isLight,
      sizePx,
      bowlRadiusPx,
      palette,
      tickAnchorMs: typeof performance !== 'undefined' ? performance.now() : Date.now(),
      lastSeconds: clampedSeconds,
      lastSpan: safeSpan,
    });

    const transitionRef = useRef({
      startVis: shouldRenderActive ? 1 : 0,
      startMs: typeof performance !== 'undefined' ? performance.now() : Date.now(),
      targetActive: shouldRenderActive,
    });

    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (transitionRef.current.targetActive !== shouldRenderActive) {
      transitionRef.current = {
        startVis: visibilityRef.current,
        startMs: nowMs,
        targetActive: shouldRenderActive,
      };
    }

    if (
      stateRef.current.lastSeconds !== clampedSeconds ||
      stateRef.current.lastSpan !== safeSpan
    ) {
      stateRef.current.tickAnchorMs = nowMs;
      stateRef.current.lastSeconds = clampedSeconds;
      stateRef.current.lastSpan = safeSpan;
    }

    stateRef.current.baseProgress = baseProgress;
    stateRef.current.nextTickProgress = nextTickProgress;
    stateRef.current.secondsRemaining = clampedSeconds;
    stateRef.current.active = active;
    stateRef.current.targetActive = shouldRenderActive;
    stateRef.current.isStorm = isStorm;
    stateRef.current.isLight = isLight;
    stateRef.current.sizePx = sizePx;
    stateRef.current.bowlRadiusPx = bowlRadiusPx;
    stateRef.current.palette = palette;

    // Wake up renderer whenever Rain/Storm becomes active on the Countdown screen
    useEffect(() => {
      if (shouldRenderActive) {
        setHasVisibleWater(true);
      }
    }, [shouldRenderActive]);

    // If countdown screen itself hides, immediately zero visibility and stop rAF
    useEffect(() => {
      if (!active) {
        visibilityRef.current = 0;
        setHasVisibleWater(false);
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, sizePx, sizePx);
        }
      }
    }, [active, sizePx]);

    useEffect(() => {
      if (!active || !hasVisibleWater) {
        return;
      }

      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const isAndroidTv =
        isAndroidTvWebViewRuntime() ||
        (typeof window !== 'undefined' &&
          Boolean((window as unknown as Record<string, unknown>).MasjidTVNative));
      const tvProfile = getRuntimeTvAnimationProfile();
      const rawBudget = resolveLiquidDialPerformanceBudget(
        isAndroidTv,
        typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1
      );
      const budget = tvProfile.ecoSmooth
        ? {
            frameIntervalMs: rawBudget.frameIntervalMs,
            dpr: Math.min(rawBudget.dpr, 1),
            sampleStepPx: Math.max(rawBudget.sampleStepPx, 7),
          }
        : rawBudget;
      const frameGateMs = computeVsyncSafeGateMs(budget.frameIntervalMs);

      const backingSize = Math.max(1, Math.round(sizePx * budget.dpr));
      if (canvas.width !== backingSize || canvas.height !== backingSize) {
        canvas.width = backingSize;
        canvas.height = backingSize;
      }

      let rafId = 0;
      let lastFrameMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
      let lastPaintMs = 0;

      const paint = (frameNow: number, dtMs: number) => {
        const s = stateRef.current;
        const tr = transitionRef.current;
        const nextVis = computeLiquidVisibilityAtTime({
          startVisibility: tr.startVis,
          targetActive: tr.targetActive,
          elapsedMs: frameNow - tr.startMs,
        });
        visibilityRef.current = nextVis;

        const cycleMs = s.isStorm ? LIQUID_STORM_WAVE_CYCLE_MS : LIQUID_WAVE_CYCLE_MS;
        phaseRef.current = (phaseRef.current + (dtMs / cycleMs) * Math.PI * 2) % (Math.PI * 2);

        const visualProgress = computeCometInterpolatedProgress({
          baseProgress: s.baseProgress,
          nextTickProgress: s.nextTickProgress,
          elapsedSinceTickMs: frameNow - s.tickAnchorMs,
          active: s.active,
          secondsRemaining: s.secondsRemaining,
        });

        ctx.setTransform(budget.dpr, 0, 0, budget.dpr, 0, 0);
        drawLiquidHorizonDial(
          ctx,
          {
            progress: visualProgress,
            wavePhaseRad: phaseRef.current,
            visibility: nextVis,
            sizePx: s.sizePx,
            bowlRadiusPx: s.bowlRadiusPx,
            palette: s.palette,
            isStorm: s.isStorm,
            isLight: s.isLight,
          },
          budget.sampleStepPx
        );

        return nextVis;
      };

      // Paint immediately on activation/resize so there is zero blank first frame
      paint(lastFrameMs, 16);

      const loop = (frameNow: number) => {
        if (typeof document !== 'undefined' && document.hidden) {
          lastFrameMs = frameNow;
          lastPaintMs = frameNow;
          rafId = window.requestAnimationFrame(loop);
          return;
        }
        const elapsedPaint = frameNow - lastPaintMs;
        if (frameGateMs === 0 || elapsedPaint >= frameGateMs) {
          const dtMs = Math.max(0, Math.min(100, frameNow - lastFrameMs));
          lastFrameMs = frameNow;
          lastPaintMs = frameNow;
          const curVis = paint(frameNow, dtMs);

          // Stop rAF completely once smooth exit transition reaches 0 -> 0% idle CPU
          if (!stateRef.current.targetActive && curVis <= 0.002) {
            ctx.setTransform(budget.dpr, 0, 0, budget.dpr, 0, 0);
            ctx.clearRect(0, 0, stateRef.current.sizePx, stateRef.current.sizePx);
            setHasVisibleWater(false);
            return;
          }
        }
        rafId = window.requestAnimationFrame(loop);
      };

      rafId = window.requestAnimationFrame(loop);
      return () => {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
        }
      };
    }, [active, hasVisibleWater, sizePx]);

    return (
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        data-testid="tv-countdown-liquid-horizon"
        data-liquid-horizon-active={shouldRenderActive ? 'true' : 'false'}
        data-liquid-horizon-visible={hasVisibleWater && active ? 'true' : 'false'}
        data-liquid-horizon-weather={weatherCondition || 'none'}
        style={{
          width: `${sizePx}px`,
          height: `${sizePx}px`,
          transform: 'translateZ(0)',
        }}
        className={`absolute inset-0 pointer-events-none rounded-full ${className}`}
      />
    );
  }
);

LiquidHorizonDialEffect.displayName = 'LiquidHorizonDialEffect';
