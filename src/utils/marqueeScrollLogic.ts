import { normalizeAnnSpeed } from './prayerLogic';

export interface SmoothMarqueeTiming {
  shiftPx: number;
  pxPerSec: number;
  durationMs: number;
}

/**
 * Computes a consistent physical scroll velocity in unscaled TV CSS pixels/sec.
 * At default speed 5, returns 60 px/sec (exactly 1.00 px/frame on 60Hz displays),
 * minimizing fractional-pixel judder on Android TV panels and desktop monitors.
 */
export function getMarqueePixelsPerSec(speed: unknown): number {
  const norm = normalizeAnnSpeed(speed);
  return Number((20 + norm * 8).toFixed(2));
}

/**
 * Computes exact pixel shift and linear duration for a compositor-thread
 * Web Animation loop (`translate3d(0px, 0, 0)` -> `translate3d(-shiftPx, 0, 0)`).
 */
export function computeSmoothMarqueeTiming(
  halfWidthPx: number,
  speed: unknown,
  fallbackDurationSec: number
): SmoothMarqueeTiming {
  const pxPerSec = getMarqueePixelsPerSec(speed);
  if (!Number.isFinite(halfWidthPx) || halfWidthPx <= 10) {
    const safeFallbackMs = Math.max(4000, Math.round((Number.isFinite(fallbackDurationSec) ? fallbackDurationSec : 24) * 1000));
    return {
      shiftPx: 0,
      pxPerSec,
      durationMs: safeFallbackMs,
    };
  }
  const shiftPx = Number(halfWidthPx.toFixed(2));
  const durationMs = Math.max(4000, Math.round((shiftPx / pxPerSec) * 1000));
  return {
    shiftPx,
    pxPerSec,
    durationMs,
  };
}

/**
 * Preserves the normalized scroll progress [0..1) when an active marquee
 * re-measures (for example after webfont loading or speed changes), preventing
 * abrupt jumps back to x = 0.
 */
export function computeSeamlessProgressMs(
  prevCurrentTimeMs: number | null | undefined,
  prevDurationMs: number,
  nextDurationMs: number
): number {
  if (
    prevCurrentTimeMs == null ||
    !Number.isFinite(prevCurrentTimeMs) ||
    !Number.isFinite(prevDurationMs) ||
    prevDurationMs <= 0 ||
    !Number.isFinite(nextDurationMs) ||
    nextDurationMs <= 0
  ) {
    return 0;
  }
  const normalized = (((prevCurrentTimeMs % prevDurationMs) + prevDurationMs) % prevDurationMs) / prevDurationMs;
  return Number((normalized * nextDurationMs).toFixed(2));
}

/**
 * Splits a doubled marquee item list into two identical halves so the DOM
 * can measure the exact sub-pixel width of one complete cycle.
 */
export function splitMarqueeHalves<T>(items: readonly T[]): { firstHalf: T[]; secondHalf: T[] } {
  const halfLen = Math.max(1, Math.floor(items.length / 2));
  const firstHalf = items.slice(0, halfLen);
  const secondHalf = items.length >= halfLen * 2 ? items.slice(halfLen, halfLen * 2) : [...firstHalf];
  return { firstHalf, secondHalf };
}

/**
 * Prevents unnecessary Web Animation cancel/restart hitches when ResizeObserver
 * or font-ready callbacks fire with effectively identical loop dimensions.
 */
export function shouldRestartMarqueeAnimation(
  prevShiftPx: number,
  prevDurationMs: number,
  nextShiftPx: number,
  nextDurationMs: number,
  hasActiveAnim: boolean
): boolean {
  if (!hasActiveAnim || prevShiftPx <= 0 || prevDurationMs <= 0) {
    return true;
  }
  return (
    Math.abs(nextShiftPx - prevShiftPx) >= 0.75 ||
    Math.abs(nextDurationMs - prevDurationMs) >= 16
  );
}

/**
 * Detects Android TV APK / embedded TV WebView runtimes where heavy per-frame
 * CSS `backdrop-filter: blur(22px–30px)` readbacks over animated canvases choke
 * budget Mali/PowerVR TV GPUs to 12–15fps. Returns false in desktop browsers & Node tests.
 */
export function isAndroidTvWebViewRuntime(
  win?: { __MASJID_TV_APK__?: unknown; navigator?: { userAgent?: string } } | null
): boolean {
  const target =
    win !== undefined
      ? win
      : typeof window !== 'undefined'
      ? (window as unknown as { __MASJID_TV_APK__?: unknown; navigator?: { userAgent?: string } })
      : null;
  if (!target) return false;
  if (Boolean(target.__MASJID_TV_APK__)) return true;
  const ua = typeof target.navigator?.userAgent === 'string' ? target.navigator.userAgent : '';
  return /Android.*(?:TV|AFT|BRAVIA|SHIELD|MIBOX|TCL|GoogleTV|SMART-TV|\bwv\b)/i.test(ua);
}

/**
 * Computes the minimal number of copies per marquee half required to guarantee
 * zero blank gaps across the viewport while keeping the total DOM track compact
 * enough to fit within Android TV GPU single-texture limits (<= 4096px scaled).
 */
export function computeCompactMarqueeCopies(
  textLength: number,
  viewportWidthPx: number = 860,
  gapChars: number = 8,
  avgCharPx: number = 7.4
): number {
  const safeLen = Math.max(1, Number.isFinite(textLength) ? textLength : 1);
  const safeGap = Math.max(0, Number.isFinite(gapChars) ? gapChars : 8);
  const safeViewport = Math.max(320, Number.isFinite(viewportWidthPx) ? viewportWidthPx : 860);
  const safeCharPx = Math.max(4, Number.isFinite(avgCharPx) ? avgCharPx : 7.4);
  const estimatedSingleCopyPx = (safeLen + safeGap) * safeCharPx;
  // Ensure one half is always comfortably wider than the viewport (+80px safety margin)
  // while capping repetition so long notices never bloat GPU tile memory.
  const minCopiesForViewport = Math.ceil((safeViewport + 80) / estimatedSingleCopyPx);
  return Math.max(1, Math.min(8, minCopiesForViewport));
}

/**
 * Aligns logical CSS marquee speed (px/sec) on Android TV panels so that the
 * scaled physical pixel advance per 60Hz VSync lands on an exact integer pixel
 * step (1, 2, 3... physical px/frame), eliminating 1px/2px pulldown judder and
 * temporal sub-pixel stroke shimmer on 720p, 1080p, and 4K TV displays.
 */
export function snapTvMarqueeVelocity(
  rawCssPxPerSec: number,
  stageScale: number,
  refreshHz: number = 60
): number {
  if (
    !Number.isFinite(rawCssPxPerSec) ||
    rawCssPxPerSec <= 0 ||
    !Number.isFinite(stageScale) ||
    stageScale <= 0.1 ||
    !Number.isFinite(refreshHz) ||
    refreshHz <= 0
  ) {
    return rawCssPxPerSec;
  }
  const rawPhysicalPxPerFrame = (rawCssPxPerSec * stageScale) / refreshHz;
  const snappedPhysicalStep = Math.max(1, Math.round(rawPhysicalPxPerFrame));
  return Number(((snappedPhysicalStep * refreshHz) / stageScale).toFixed(2));
}

export interface MarqueeBitmapTilePlan {
  rasterScale: number;
  tileWidthPx: number;
  firstHalfTiles: number;
  secondHalfTiles: number;
  canUseBitmap: boolean;
}

/**
 * Plans a compact, single-texture pre-rasterized bitmap strip for Android TV
 * WebView scrolling. All repeated <img> tiles share one single decoded GPU
 * texture (strictly <= 3840px wide, well within Mali 4096px texture limits),
 * eliminating per-frame HarfBuzz shaping and Skia Devanagari tile eviction.
 */
export function computeBitmapTilePlan(
  singleTileWidthCss: number,
  viewportWidthCss: number = 860,
  stageScale: number = 2,
  devicePixelRatio: number = 1,
  maxTexturePx: number = 3840
): MarqueeBitmapTilePlan {
  const safeTileW = Number.isFinite(singleTileWidthCss) ? Math.ceil(singleTileWidthCss) : 0;
  const safeVpW = Math.max(320, Number.isFinite(viewportWidthCss) ? viewportWidthCss : 860);
  const safeStageScale = Number.isFinite(stageScale) && stageScale > 0.25 ? stageScale : 2;
  const safeDpr = Number.isFinite(devicePixelRatio) && devicePixelRatio > 0.5 ? devicePixelRatio : 1;
  const safeMaxTex = Math.max(1024, Number.isFinite(maxTexturePx) ? maxTexturePx : 3840);

  if (safeTileW <= 16 || safeTileW > 2400) {
    return {
      rasterScale: 1,
      tileWidthPx: 0,
      firstHalfTiles: 1,
      secondHalfTiles: 1,
      canUseBitmap: false,
    };
  }

  const desiredScale = Math.min(3, Math.max(2, Math.ceil(safeStageScale * safeDpr)));
  const maxAllowedScale = Math.floor((safeMaxTex / safeTileW) * 100) / 100;
  const rasterScale = Number(Math.max(1.25, Math.min(desiredScale, maxAllowedScale)).toFixed(2));
  const tileWidthPx = Math.min(safeMaxTex, Math.ceil(safeTileW * rasterScale));

  // Ensure firstHalf stride is >= 420 CSS px so short notices never hit the 4000ms duration floor,
  // while keeping normal notices (>= 420px) at a minimal 1-tile stride.
  const firstHalfTiles = Math.max(1, Math.ceil(420 / safeTileW));
  // secondHalf must cover the entire viewport width (+48px safety margin) for bit-exact seamless wrap
  const secondHalfTiles = Math.max(firstHalfTiles, Math.ceil((safeVpW + 48) / safeTileW));

  return {
    rasterScale,
    tileWidthPx,
    firstHalfTiles,
    secondHalfTiles,
    canUseBitmap: tileWidthPx <= safeMaxTex && tileWidthPx >= 32,
  };
}

/**
 * Inside the native Android TV APK, MainActivity already holds FLAG_KEEP_SCREEN_ON,
 * FULL_WAKE_LOCK, and an active MediaSession via AndroidStorage.keepScreenAwake().
 * Skipping the redundant 320x240 captureStream(15) <video> overlay avoids forcing
 * MediaTek/TCL SurfaceFlinger into slow GLES CLIENT composition while preserving
 * full web/PWA keep-awake behavior in browsers.
 */
export function shouldSkipWebKeepAwakeVideo(
  win?: {
    __MASJID_TV_APK__?: unknown;
    AndroidStorage?: { keepScreenAwake?: unknown };
  } | null
): boolean {
  const target =
    win !== undefined
      ? win
      : typeof window !== 'undefined'
      ? (window as unknown as {
          __MASJID_TV_APK__?: unknown;
          AndroidStorage?: { keepScreenAwake?: unknown };
        })
      : null;
  if (!target) return false;
  return Boolean(target.__MASJID_TV_APK__) && typeof target.AndroidStorage?.keepScreenAwake === 'function';
}

/**
 * Converts translucent `rgba(r, g, b, a)` ticker bar fills to opaque `rgb(r, g, b)`
 * on Android TV WebViews so the scrolling announcement track never forces per-frame
 * video/canvas-through-alpha readbacks across the bottom 32px strip.
 */
export function toOpaqueTickerBg(color: string): string {
  if (typeof color !== 'string') return '#07110E';
  const trimmed = color.trim();
  const match = trimmed.match(/^rgba\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*[\d.]+\s*\)$/i);
  if (match) {
    return `rgb(${match[1]}, ${match[2]}, ${match[3]})`;
  }
  return trimmed;
}
