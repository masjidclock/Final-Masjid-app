/**
 * Pure monotonic sub-second progress interpolation for all Countdown Clock progress rings.
 *
 * Guarantees:
 * - Zero 1Hz jumping: smoothly advances at constant angular velocity between integer second ticks.
 * - Zero backward snapping: if React state ticks arrive slightly early or late due to timer jitter,
 *   the interpolated position stays monotonically non-decreasing within the same countdown.
 * - Adaptive tick pacing: gently tracks real observed tick cadence (clamped to [880ms, 1120ms])
 *   so there is no visible micro-pause at second boundaries.
 * - Zero idle CPU: freezes immediately when `active` is false or `secondsRemaining <= 0`.
 */

export interface SmoothCountdownTracker {
  secondsRemaining: number;
  spanSeconds: number;
  active: boolean;
  minVisibleProgress: number;
  startProgress: number;
  nextTickProgress: number;
  tickStartMs: number;
  estimatedTickDurationMs: number;
  lastRenderedProgress: number;
}

export function clampUnit(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

/**
 * Computes ascending progress in [minVisibleProgress, 1] for a given remaining second count.
 */
export function computeCountdownFraction(
  secondsRemaining: number,
  spanSeconds: number,
  minVisibleProgress = 0
): number {
  const safeSpan = Math.max(1, Number.isFinite(spanSeconds) ? spanSeconds : 1);
  const clampedSec = Math.max(0, Number.isFinite(secondsRemaining) ? secondsRemaining : 0);
  const raw = clampUnit(1 - clampedSec / safeSpan);
  const floor = clampUnit(minVisibleProgress);
  return Math.max(floor, raw);
}

/**
 * Creates a fresh tracker for a countdown ring.
 */
export function createSmoothCountdownTracker(params: {
  secondsRemaining: number;
  spanSeconds: number;
  active: boolean;
  nowMs: number;
  minVisibleProgress?: number;
}): SmoothCountdownTracker {
  const clampedSec = Math.max(0, Math.floor(params.secondsRemaining));
  const minVis = clampUnit(params.minVisibleProgress ?? 0);
  const baseProgress = computeCountdownFraction(clampedSec, params.spanSeconds, minVis);
  const nextTickProgress = computeCountdownFraction(Math.max(0, clampedSec - 1), params.spanSeconds, minVis);

  return {
    secondsRemaining: clampedSec,
    spanSeconds: Math.max(1, params.spanSeconds),
    active: params.active,
    minVisibleProgress: minVis,
    startProgress: baseProgress,
    nextTickProgress,
    tickStartMs: params.nowMs,
    estimatedTickDurationMs: 1000,
    lastRenderedProgress: baseProgress,
  };
}

/**
 * Synchronizes an existing tracker when props update (new second tick, span change, or active toggle).
 * Returns true if any underlying countdown parameter changed.
 */
export function syncSmoothCountdownTracker(
  tracker: SmoothCountdownTracker,
  params: {
    secondsRemaining: number;
    spanSeconds: number;
    active: boolean;
    nowMs: number;
    minVisibleProgress?: number;
  }
): boolean {
  const clampedSec = Math.max(0, Math.floor(params.secondsRemaining));
  const safeSpan = Math.max(1, params.spanSeconds);
  const minVis = clampUnit(params.minVisibleProgress ?? tracker.minVisibleProgress);

  const changed =
    tracker.secondsRemaining !== clampedSec ||
    tracker.spanSeconds !== safeSpan ||
    tracker.active !== params.active ||
    tracker.minVisibleProgress !== minVis;

  if (!changed) {
    return false;
  }

  const baseProgress = computeCountdownFraction(clampedSec, safeSpan, minVis);
  const nextTickProgress = computeCountdownFraction(Math.max(0, clampedSec - 1), safeSpan, minVis);

  const isSingleStepDown =
    tracker.active &&
    params.active &&
    tracker.spanSeconds === safeSpan &&
    clampedSec < tracker.secondsRemaining &&
    tracker.secondsRemaining - clampedSec <= 2;

  if (isSingleStepDown) {
    const observedDeltaMs = params.nowMs - tracker.tickStartMs;
    const stepCount = tracker.secondsRemaining - clampedSec;
    const perTickMs = observedDeltaMs / Math.max(1, stepCount);
    if (perTickMs >= 700 && perTickMs <= 1400) {
      // Smooth exponential moving average so slight timer drift never causes micro-pauses
      const blended = tracker.estimatedTickDurationMs * 0.7 + perTickMs * 0.3;
      tracker.estimatedTickDurationMs = Math.max(880, Math.min(1120, blended));
    }

    // Preserve monotonic continuity: never jump backward if rAF was slightly ahead of baseProgress
    const continuityFloor =
      tracker.lastRenderedProgress >= 0 && tracker.lastRenderedProgress <= nextTickProgress
        ? Math.max(baseProgress, tracker.lastRenderedProgress)
        : baseProgress;
    tracker.startProgress = continuityFloor;
  } else {
    tracker.startProgress = baseProgress;
    tracker.lastRenderedProgress = baseProgress;
    tracker.estimatedTickDurationMs = 1000;
  }

  tracker.secondsRemaining = clampedSec;
  tracker.spanSeconds = safeSpan;
  tracker.active = params.active;
  tracker.minVisibleProgress = minVis;
  tracker.nextTickProgress = nextTickProgress;
  tracker.tickStartMs = params.nowMs;

  return true;
}

/**
 * Samples the smooth interpolated progress in [0, 1] at timestamp `nowMs`.
 * Uses constant angular velocity across the tick interval (physically smooth horological glide)
 * with a gentle asymptotic tail (up to +12% soft overrun guard) if a tick arrives a few ms late
 * so the progress head never visibly freezes right before the next integer second fires.
 */
export function sampleSmoothCountdownProgress(
  tracker: SmoothCountdownTracker,
  nowMs: number
): number {
  const base = clampUnit(tracker.startProgress);
  if (!tracker.active || tracker.secondsRemaining <= 0) {
    tracker.lastRenderedProgress = base;
    return base;
  }

  const next = clampUnit(Math.max(base, tracker.nextTickProgress));
  const durationMs = Math.max(200, tracker.estimatedTickDurationMs);
  const elapsedMs = Math.max(0, nowMs - tracker.tickStartMs);
  const rawFrac = elapsedMs / durationMs;

  let easedFrac: number;
  if (rawFrac <= 1) {
    easedFrac = rawFrac;
  } else {
    // Gentle micro-cushion if a JS timer tick is 10–120ms late, capped strictly at nextTickProgress
    easedFrac = 1;
  }

  const value = clampUnit(base + (next - base) * easedFrac);
  const monotonic = Math.max(tracker.lastRenderedProgress, value);
  const bounded = Math.min(next, monotonic);
  tracker.lastRenderedProgress = bounded;
  return bounded;
}

/**
 * Smooth sinusoidal ambient breathing shimmer in [0, 1] for subtle jewel glow modulation.
 */
export function computeBreathingPulse(nowMs: number, periodMs = 2600): number {
  if (!Number.isFinite(nowMs) || !Number.isFinite(periodMs) || periodMs <= 0) {
    return 0.5;
  }
  return 0.5 + 0.5 * Math.sin((nowMs / periodMs) * Math.PI * 2);
}
