/**
 * Unified TV-Safe Animation Engine & Style Primitives
 *
 * Standard reusable foundation for ALL current and future animations across MasjidTV.
 * Guarantees smooth, stutter-free playback on constrained 4K Android TV WebViews
 * (TCL T6D / Mali-G31 / Realtek / MediaTek) while preserving full fidelity on
 * TCL T6C (`tv-standard`) and desktop displays.
 *
 * Every new canvas, SVG, or CSS animation should use:
 * - `createTvAnimationLoop(...)` for rAF loops (VSync-safe gating, hidden-tab pause,
 *   phase interleaving, clamped dt, and passive frame-time governor sampling).
 * - `useTvAnimationProfile()` (in `src/hooks/useTvAnimationProfile.ts`) for reactive
 *   tier budgets inside React components.
 * - `getTvSafeGlassOverlayStyle(...)` / `getTvSafeTransition(...)` for GPU-safe styling.
 */

import type React from 'react';
import {
  computeVsyncSafeGateMs,
  getRuntimeTvAnimationProfile,
  recordTvRuntimeFrameDelta,
  shouldDrawOnInterleavedSlot,
  type TvAnimationProfile,
} from './tvPerformanceProfile';

export interface TvAnimationFrameContext {
  /** Monotonic high-resolution timestamp in ms (from rAF) */
  nowMs: number;
  /** Clamped delta seconds since previous drawn frame (never > maxDtSec) */
  dtSec: number;
  /** Elapsed milliseconds since previous drawn frame */
  elapsedMs: number;
  /** Monotonic rAF tick counter */
  rafTick: number;
  /** Active TV animation profile snapshot */
  profile: TvAnimationProfile;
}

export interface TvAnimationLoopOptions {
  /** Called only when a frame passes VSync-safe gating, visibility, and slot interleaving */
  onFrame: (ctx: TvAnimationFrameContext) => void;
  /** Optional dynamic pause predicate; when true, loop stops cleanly without burning CPU */
  isPaused?: () => boolean;
  /** Optional override for target frame interval in ms (automatically passed through computeVsyncSafeGateMs) */
  getMinFrameMs?: (profile: TvAnimationProfile) => number;
  /** Optional VSync slot index (0..totalSlots-1) for staggering simultaneous canvases on Android TV */
  slotIndex?: number;
  /** Total interleaved slots when slotIndex is specified (default 2) */
  totalSlots?: number;
  /** When true, only interleave if profile.staggerCanvasPhases is true (default true) */
  interleaveOnlyOnTv?: boolean;
  /** Feed raw rAF-to-rAF deltas into the live adaptive TV governor (use on primary loops only) */
  sampleGovernor?: boolean;
  /** Maximum physics step in seconds (default 0.06s) */
  maxDtSec?: number;
  /** Optional callback invoked when loop halts due to isPaused() */
  onPauseClear?: () => void;
}

export interface TvAnimationLoopHandle {
  start: () => void;
  stop: () => void;
  isRunning: () => boolean;
}

/**
 * Creates a VSync-safe, TV-optimized requestAnimationFrame controller.
 *
 * Key guarantees:
 * 1. Always converts target frame intervals via `computeVsyncSafeGateMs` (never hits 32/33ms 60Hz beat-stutter).
 * 2. Pauses cleanly on `document.hidden` and resets timestamps on resume (zero physics jumps).
 * 3. Samples raw rAF-to-rAF delta (NOT drawn-frame delta) when `sampleGovernor` is enabled.
 * 4. Interleaves simultaneous canvases onto alternating VSync ticks on Android TV.
 */
export function createTvAnimationLoop(options: TvAnimationLoopOptions): TvAnimationLoopHandle {
  const maxDtSec = options.maxDtSec ?? 0.06;
  const totalSlots = Math.max(1, options.totalSlots ?? 2);
  const hasSlot = typeof options.slotIndex === 'number' && totalSlots > 1;
  const interleaveOnlyOnTv = options.interleaveOnlyOnTv !== false;

  let rafId = 0;
  let running = false;
  let lastDrawMs = 0;
  let lastRafMs = 0;
  let rafTick = 0;

  const getNow = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

  const tick = (nowMs: number) => {
    if (!running) {
      rafId = 0;
      return;
    }
    if (options.isPaused && options.isPaused()) {
      running = false;
      rafId = 0;
      options.onPauseClear?.();
      return;
    }

    rafId = requestAnimationFrame(tick);

    if (typeof document !== 'undefined' && document.hidden) {
      lastDrawMs = nowMs;
      lastRafMs = nowMs;
      return;
    }

    const profile = getRuntimeTvAnimationProfile();

    if (options.sampleGovernor && profile.isAndroidTv && lastRafMs > 0) {
      recordTvRuntimeFrameDelta(nowMs - lastRafMs);
    }
    lastRafMs = nowMs;
    rafTick += 1;

    if (hasSlot) {
      const shouldInterleave = interleaveOnlyOnTv ? profile.staggerCanvasPhases : true;
      if (
        shouldInterleave &&
        lastDrawMs > 0 &&
        !shouldDrawOnInterleavedSlot(rafTick, options.slotIndex!, totalSlots, true)
      ) {
        return;
      }
    }

    const rawTargetMs = options.getMinFrameMs
      ? options.getMinFrameMs(profile)
      : profile.canvasMinFrameMs;
    const minFrameMs = rawTargetMs <= 0 ? 0 : computeVsyncSafeGateMs(rawTargetMs);

    if (lastDrawMs === 0) {
      lastDrawMs = nowMs;
      options.onFrame({
        nowMs,
        dtSec: 1 / 60,
        elapsedMs: 16.67,
        rafTick,
        profile,
      });
      return;
    }

    const elapsedMs = nowMs - lastDrawMs;
    if (minFrameMs > 0 && elapsedMs < minFrameMs) {
      return;
    }

    const dtSec = Math.min(Math.max(elapsedMs / 1000, 0), maxDtSec);
    lastDrawMs = nowMs;
    if (dtSec <= 0) return;

    options.onFrame({
      nowMs,
      dtSec,
      elapsedMs,
      rafTick,
      profile,
    });
  };

  return {
    start: () => {
      if (running) return;
      if (options.isPaused && options.isPaused()) {
        options.onPauseClear?.();
        return;
      }
      running = true;
      const startNow = getNow();
      lastDrawMs = startNow;
      lastRafMs = startNow;
      rafTick = 0;
      rafId = requestAnimationFrame(tick);
    },
    stop: () => {
      running = false;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    },
    isRunning: () => running,
  };
}

/**
 * Standard backing-buffer resolver for future canvas animations so every new
 * effect automatically scales GPU texture upload bandwidth on TCL T6D vs T6C/desktop.
 */
export function resolveTvBackingCanvasSize(
  logicalWidth: number,
  logicalHeight: number,
  profile: TvAnimationProfile,
  kind: 'ambient' | 'weather' | 'surface' | 'ring' = 'ambient'
): { width: number; height: number; scaleX: number; scaleY: number } {
  const safeW = Math.max(1, Math.round(logicalWidth));
  const safeH = Math.max(1, Math.round(logicalHeight));

  let scale = 1;
  if (kind === 'ambient') {
    scale = profile.ecoSmooth ? 0.4 : 0.5;
  } else if (kind === 'weather') {
    scale = profile.ecoSmooth ? 0.5 : 2 / 3;
  } else if (kind === 'surface') {
    scale = profile.ecoSmooth ? 0.6 : profile.isAndroidTv ? 0.75 : 1;
  } else if (kind === 'ring') {
    scale = profile.ecoSmooth ? 1 : profile.isAndroidTv ? 1.25 : 1.5;
  }

  const width = Math.max(1, Math.round(safeW * scale));
  const height = Math.max(1, Math.round(safeH * scale));
  return {
    width,
    height,
    scaleX: width / safeW,
    scaleY: height / safeH,
  };
}

/**
 * Returns backdrop-filter style when full-screen blur is enabled by the active profile.
 */
export function getTvSafeGlassOverlayStyle(
  profile: TvAnimationProfile,
  blurFilter: string
): React.CSSProperties {
  if (!profile.allowFullScreenBackdropBlur) {
    return {};
  }
  return {
    backdropFilter: blurFilter,
    WebkitBackdropFilter: blurFilter,
  };
}

/**
 * Returns a smooth CSS transition string (preserves full transitions in standard/desktop quality).
 */
export function getTvSafeTransition(
  profile: TvAnimationProfile,
  fullTransition: string,
  ecoTransition: string = 'none'
): string {
  return profile.ecoSmooth ? ecoTransition : fullTransition;
}
