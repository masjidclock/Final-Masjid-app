import React, { useEffect, useRef } from 'react';
import { computeAscendingCountdownProgress } from '../themes/appleThemes';
import { isAndroidTvWebViewRuntime } from '../utils/marqueeScrollLogic';
import {
  computeCometInterpolatedProgress,
  drawCometTrailProgressRing,
  resolveCometPerformanceBudget,
} from '../utils/cometProgressRing';
import {
  computeVsyncSafeGateMs,
  getRuntimeTvAnimationProfile,
  recordTvRuntimeFrameDelta,
} from '../utils/tvPerformanceProfile';
import { computeBreathingPulse } from '../utils/smoothCountdownProgress';

export interface CometTrailProgressRingProps {
  /** Remaining whole seconds in the active countdown */
  secondsRemaining: number;
  /** Total span of the countdown in seconds */
  spanSeconds: number;
  /** Theme accent color (e.g., theme.accentGold or final-minute #FB7185) */
  accentColor: string;
  /** Optional ending accent color for a two-color neon gradient sweep (e.g. Neon Lime -> Neon Lemon) */
  accentEndColor?: string;
  /** True for light themes so base track and comet contrast adapt seamlessly */
  isLight?: boolean;
  /** Whether the Countdown Clock Page is currently visible/active (pauses rAF when false) */
  active: boolean;
  /** Logical display size in CSS px (default 452 matching AppleLiquidCountdownTakeover circle) */
  sizePx?: number;
  /** Stroke width in 920-space units (default 24 -> scaled cleanly to sizePx) */
  strokeWidth920?: number;
  /** Ring radius in 920-space units (default 408 -> scaled cleanly to sizePx) */
  radius920?: number;
}

/**
 * Hardware-friendly Canvas 2D Comet Trail Progress Ring for Theme-2 & Theme-3 Countdown Clock pages.
 * - Preserves exact ascending countdown progress math (computeAscendingCountdownProgress).
 * - Uses a single zero-teardown requestAnimationFrame loop while active with monotonic sub-second
 *   interpolation so the comet glides smoothly without 1Hz jumps or backward snaps.
 * - Completely halts requestAnimationFrame when inactive (0% idle CPU on Main Screen).
 * - Automatically caps DPR & frame rate on Android TV WebViews to prevent lag/flicker.
 */
export const CometTrailProgressRing: React.FC<CometTrailProgressRingProps> = React.memo(
  ({
    secondsRemaining,
    spanSeconds,
    accentColor,
    accentEndColor,
    isLight = false,
    active,
    sizePx = 452,
    strokeWidth920 = 24,
    radius920 = 408,
  }) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    const clampedCd = Math.max(0, Math.floor(secondsRemaining));
    const baseProgress = computeAscendingCountdownProgress(clampedCd, spanSeconds);
    const nextTickProgress = computeAscendingCountdownProgress(Math.max(0, clampedCd - 1), spanSeconds);

    const stateRef = useRef({
      secondsRemaining: clampedCd,
      spanSeconds,
      startProgress: baseProgress,
      nextTickProgress,
      tickStartMs: typeof performance !== 'undefined' ? performance.now() : Date.now(),
      estimatedTickDurationMs: 1000,
      accentColor,
      accentEndColor,
      isLight,
      active,
      sizePx,
      strokeWidthPx: (strokeWidth920 * sizePx) / 920,
      radiusPx: (radius920 * sizePx) / 920,
      lastRenderedProgress: -1,
      lastRenderedPulse: -1,
      lastAccentColor: '',
      lastAccentEndColor: undefined as string | undefined,
      lastIsLight: false,
      needsRepaint: true,
    });

    const prev = stateRef.current;
    const nowPerf = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const isTickStepDown =
      prev.active &&
      active &&
      prev.spanSeconds === spanSeconds &&
      clampedCd < prev.secondsRemaining &&
      prev.secondsRemaining - clampedCd <= 2;

    if (
      prev.secondsRemaining !== clampedCd ||
      prev.spanSeconds !== spanSeconds ||
      prev.active !== active
    ) {
      if (isTickStepDown) {
        const stepCount = prev.secondsRemaining - clampedCd;
        const perTickMs = (nowPerf - prev.tickStartMs) / Math.max(1, stepCount);
        if (perTickMs >= 700 && perTickMs <= 1400) {
          const blended = prev.estimatedTickDurationMs * 0.7 + perTickMs * 0.3;
          prev.estimatedTickDurationMs = Math.max(880, Math.min(1120, blended));
        }
      } else {
        prev.estimatedTickDurationMs = 1000;
      }
      prev.secondsRemaining = clampedCd;
      prev.spanSeconds = spanSeconds;
      // On normal countdown progression, prevent any tiny backward snap from sub-second timer jitter
      prev.startProgress =
        isTickStepDown && prev.lastRenderedProgress >= 0 && prev.lastRenderedProgress <= nextTickProgress
          ? Math.max(baseProgress, prev.lastRenderedProgress)
          : baseProgress;
      prev.nextTickProgress = nextTickProgress;
      prev.tickStartMs = nowPerf;
      prev.needsRepaint = true;
    }

    if (
      prev.accentColor !== accentColor ||
      prev.accentEndColor !== accentEndColor ||
      prev.isLight !== isLight ||
      prev.sizePx !== sizePx
    ) {
      prev.needsRepaint = true;
    }

    prev.accentColor = accentColor;
    prev.accentEndColor = accentEndColor;
    prev.isLight = isLight;
    prev.active = active;
    prev.sizePx = sizePx;
    prev.strokeWidthPx = (strokeWidth920 * sizePx) / 920;
    prev.radiusPx = (radius920 * sizePx) / 920;

    // Single zero-teardown rAF loop active ONLY while Countdown Clock Page is visible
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

      const targetWidth = Math.round(sizePx * dpr);
      const targetHeight = Math.round(sizePx * dpr);
      if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        stateRef.current.needsRepaint = true;
      }

      const paintAt = (progressToDraw: number, pulseToDraw: number) => {
        const s = stateRef.current;
        if (
          !s.needsRepaint &&
          Math.abs(progressToDraw - s.lastRenderedProgress) < 0.00001 &&
          Math.abs(pulseToDraw - s.lastRenderedPulse) < 0.008 &&
          s.accentColor === s.lastAccentColor &&
          s.accentEndColor === s.lastAccentEndColor &&
          s.isLight === s.lastIsLight
        ) {
          return;
        }
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        drawCometTrailProgressRing(ctx, {
          progress: progressToDraw,
          accentColor: s.accentColor,
          accentEndColor: s.accentEndColor,
          isLight: s.isLight,
          sizePx: s.sizePx,
          strokeWidthPx: s.strokeWidthPx,
          radiusPx: s.radiusPx,
          pulse: pulseToDraw,
        });
        ctx.restore();
        s.lastRenderedProgress = progressToDraw;
        s.lastRenderedPulse = pulseToDraw;
        s.lastAccentColor = s.accentColor;
        s.lastAccentEndColor = s.accentEndColor;
        s.lastIsLight = s.isLight;
        s.needsRepaint = false;
      };

      const initialNow = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const initialProgress = computeCometInterpolatedProgress({
        baseProgress: stateRef.current.startProgress,
        nextTickProgress: stateRef.current.nextTickProgress,
        elapsedSinceTickMs: active ? initialNow - stateRef.current.tickStartMs : 0,
        tickDurationMs: stateRef.current.estimatedTickDurationMs,
        active,
        secondsRemaining: stateRef.current.secondsRemaining,
      });
      paintAt(initialProgress, active ? computeBreathingPulse(initialNow, 2600) : 0.5);

      // Zero background CPU usage when Countdown Clock Page is hidden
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
          const s = stateRef.current;
          const visualProgress = computeCometInterpolatedProgress({
            baseProgress: s.startProgress,
            nextTickProgress: s.nextTickProgress,
            elapsedSinceTickMs: frameNow - s.tickStartMs,
            tickDurationMs: s.estimatedTickDurationMs,
            active: s.active,
            secondsRemaining: s.secondsRemaining,
          });
          const pulse = computeBreathingPulse(frameNow, s.secondsRemaining <= 60 ? 1600 : 2600);
          paintAt(visualProgress, pulse);
        }
      };

      rafId = requestAnimationFrame(loop);
      return () => {
        if (rafId) cancelAnimationFrame(rafId);
      };
    }, [active, sizePx]);

    return (
      <canvas
        ref={canvasRef}
        data-testid="tv-liquid-countdown-arc"
        data-comet-effect="true"
        data-comet-accent={accentColor}
        data-comet-accent-end={accentEndColor || undefined}
        data-progress-direction="ascending"
        width={sizePx}
        height={sizePx}
        aria-hidden="true"
        style={{
          width: `${sizePx}px`,
          height: `${sizePx}px`,
        }}
        className="absolute inset-0 w-full h-full pointer-events-none z-[2]"
      />
    );
  }
);

CometTrailProgressRing.displayName = 'CometTrailProgressRing';
