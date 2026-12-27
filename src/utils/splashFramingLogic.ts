export type SplashFramingPhase = 'intro' | 'settled';

export interface SplashFramingConfig {
  /** Video timestamp (in seconds) when the camera smoothly pulls back to frame the logo & title text. */
  pullbackStartSec: number;
  /** Final scale factor applied to the splash video so the full logo and title text fit cleanly inside TV safe zones. */
  settledScale: number;
  /** Vertical offset (px) at settled scale to visually balance the minaret top and bottom title text. */
  settledTranslateYPx: number;
  /** Maximum fallback timeout (ms) in case video playback stalls in offline/headless environments. */
  fallbackDismissMs: number;
}

export const DEFAULT_SPLASH_FRAMING_CONFIG: SplashFramingConfig = {
  pullbackStartSec: 4.85,
  settledScale: 1,
  settledTranslateYPx: 0,
  fallbackDismissMs: 10600,
};

/**
 * Resolves whether the splash video should be in its full-bleed intro phase
 * or smoothly pulled back ('settled') so the final logo and bottom title text
 * remain completely unobstructed, uncropped, and easy to read.
 */
export function resolveSplashFramingPhase(
  currentTimeSec: number,
  config: SplashFramingConfig = DEFAULT_SPLASH_FRAMING_CONFIG
): SplashFramingPhase {
  if (!Number.isFinite(currentTimeSec) || currentTimeSec < config.pullbackStartSec) {
    return 'intro';
  }
  return 'settled';
}
