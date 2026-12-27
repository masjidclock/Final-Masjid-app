/**
 * Unified Weather-Based Animation Rules & Exclusive Transition Controller
 *
 * Enforces all weather & prayer-time animation rules deterministically:
 * 1. Firefly Effect: Active ONLY during clear-sky conditions AND strictly during Maghrib, Isha, or Fajr
 *    (disabled during Dhuhr/Jumu'ah and Asr, and strictly off during rain, storm, snow, cloudy, or mist).
 * 2. Snowfall Effect: Automatically activates whenever temperature reaches 12°C or below.
 * 3. Single Exclusive Animation: At most ONE weather animation plays at any instant (zero overlap).
 * 4. Smooth Non-Interrupting Transitions: Fade-out -> atomic swap -> fade-in prevents visual overlap or glitches,
 *    while identical poll updates never interrupt a currently running animation.
 */

import type { ParticleStyle, WeatherCondition } from '../components/MasjidThemePack';
import {
  SNOWFALL_TEMP_THRESHOLD_C,
  mapWmoWeatherCodeToCondition,
  type TvWeatherConditionMode,
} from './tvThemes';

export { SNOWFALL_TEMP_THRESHOLD_C };

/** Automatic Open-Meteo weather polling interval (5 minutes) */
export const WEATHER_POLL_INTERVAL_MS = 5 * 60 * 1000;

/** Smooth fade durations (ms) for sequential non-overlapping animation swaps */
export const WEATHER_TRANSITION_TIMING = {
  fadeOutMs: 280,
  fadeInMs: 360,
} as const;

/** Exclusive union of all possible weather animations (strictly one active at a time) */
export type ActiveWeatherAnimation =
  | 'none'
  | 'fireflies'
  | 'snow'
  | 'rain'
  | 'storm'
  | 'cloudy'
  | 'mist';

export type WeatherTransitionPhase = 'steady' | 'fading-out' | 'fading-in';

export type PrayerPhaseKey = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export interface WeatherAnimationResolutionInput {
  /** Master Weather Effects toggle from TV Theme settings */
  weatherEffectsEnabled: boolean;
  /** Settings condition mode ('auto' uses live weather code + temperature; explicit condition overrides) */
  weatherConditionMode: TvWeatherConditionMode;
  /** Live Open-Meteo WMO weather code */
  liveWeatherCode?: number | null;
  /** Live (or simulated) ambient temperature in °C */
  temperatureCelsius?: number | null;
  /** Effective theme particle style */
  particleStyle: ParticleStyle;
  /** Global ambient particle toggle (emulator Dust toggle / master enable) */
  enableDust?: boolean;
  /** Optional emulator weather demo override */
  manualDemoCondition?: WeatherCondition | null;
  /** Active Masjid Horizon 5-phase variant (live or demo override) */
  horizonPhase?: PrayerPhaseKey | null;
  /** Active prayer name in English (e.g., 'Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha') */
  activePrayerEn?: string | null;
  /** Active prayer index (0=Fajr, 1=Dhuhr, 2=Asr, 3=Maghrib, 4=Isha) */
  currentPrayerIndex?: number | null;
}

export interface WeatherAnimationResolution {
  /** Resolved weather condition after WMO mapping + <=12°C snowfall rule */
  resolvedCondition: WeatherCondition;
  /** Single exclusive animation allowed to render right now */
  activeAnimation: ActiveWeatherAnimation;
  /** True ONLY when activeAnimation === 'fireflies' (clear-sky exclusively) */
  isFirefliesActive: boolean;
  /** True ONLY when activeAnimation === 'snow' */
  isSnowfallActive: boolean;
  /** True when automatic temperature <= 12°C triggered snowfall */
  triggeredByColdTemperature: boolean;
  /** Strict invariant count: 0 when 'none', 1 when any single animation is active */
  activeAnimationCount: 0 | 1;
}

/** Pure predicate for the <= 12°C automatic snowfall rule */
export function isSnowfallTemperature(temperatureCelsius?: number | null): boolean {
  return (
    typeof temperatureCelsius === 'number' &&
    Number.isFinite(temperatureCelsius) &&
    temperatureCelsius <= SNOWFALL_TEMP_THRESHOLD_C
  );
}

/**
 * Prayer-time gate for the Firefly effect:
 * - Strictly OFF during Dhuhr (including Jumu'ah) and Asr.
 * - Allowed ONLY during Maghrib, Isha, and Fajr.
 */
export function isFireflyPrayerTimeAllowed(options: {
  horizonPhase?: PrayerPhaseKey | null;
  activePrayerEn?: string | null;
  currentPrayerIndex?: number | null;
}): boolean {
  if (options.horizonPhase) {
    return (
      options.horizonPhase === 'maghrib' ||
      options.horizonPhase === 'isha' ||
      options.horizonPhase === 'fajr'
    );
  }

  const norm = (options.activePrayerEn || '').trim().toLowerCase();
  if (norm) {
    if (
      norm === 'dhuhr' ||
      norm === 'duhar' ||
      norm === 'duhur' ||
      norm === 'zuhr' ||
      norm === 'zohar' ||
      norm === 'jumuah' ||
      norm === "jumu'ah" ||
      norm === 'jumah' ||
      norm === 'jumma' ||
      norm === 'asr' ||
      norm === 'asar'
    ) {
      return false;
    }
    if (
      norm === 'maghrib' ||
      norm === 'magrib' ||
      norm === 'isha' ||
      norm === 'fajr' ||
      norm === 'fajar'
    ) {
      return true;
    }
  }

  if (
    typeof options.currentPrayerIndex === 'number' &&
    Number.isFinite(options.currentPrayerIndex)
  ) {
    return (
      options.currentPrayerIndex === 0 ||
      options.currentPrayerIndex === 3 ||
      options.currentPrayerIndex === 4
    );
  }

  return true;
}

/**
 * Pure, deterministic weather animation resolver.
 * Guarantees:
 * - Snowfall activates automatically whenever temperature <= 12°C (in auto mode or when weather effects are enabled).
 * - Fireflies activate ONLY when resolved condition is 'clear' AND prayer time is Maghrib, Isha, or Fajr
 *   (never during Dhuhr/Asr, and never during rain, storm, snow, cloudy, or mist).
 * - Strictly ONE animation is returned at a time (activeAnimationCount is always 0 or 1).
 */
export function resolveSingleWeatherAnimation(
  input: WeatherAnimationResolutionInput
): WeatherAnimationResolution {
  const enableDust = input.enableDust ?? true;
  const hasDemoOverride = input.manualDemoCondition != null;
  const isWeatherOverlayEnabled = hasDemoOverride || input.weatherEffectsEnabled;
  const isAutoMode = !hasDemoOverride && input.weatherConditionMode === 'auto';
  const coldTriggered = isAutoMode && isSnowfallTemperature(input.temperatureCelsius);

  let resolvedCondition: WeatherCondition;
  if (hasDemoOverride) {
    resolvedCondition = input.manualDemoCondition!;
  } else if (input.weatherConditionMode !== 'auto') {
    resolvedCondition = input.weatherConditionMode;
  } else if (coldTriggered) {
    resolvedCondition = 'snow';
  } else {
    resolvedCondition = mapWmoWeatherCodeToCondition(input.liveWeatherCode);
  }

  let activeAnimation: ActiveWeatherAnimation = 'none';

  if (resolvedCondition === 'clear') {
    // Rules 1 & 2: Firefly effect is enabled ONLY during completely clear sky AND Maghrib/Isha/Fajr
    const prayerTimeAllowsFireflies = isFireflyPrayerTimeAllowed({
      horizonPhase: input.horizonPhase,
      activePrayerEn: input.activePrayerEn,
      currentPrayerIndex: input.currentPrayerIndex,
    });
    const firefliesAllowed =
      prayerTimeAllowsFireflies &&
      enableDust &&
      input.particleStyle !== 'off' &&
      (isWeatherOverlayEnabled || input.particleStyle === 'fireflies');
    activeAnimation = firefliesAllowed ? 'fireflies' : 'none';
  } else if (isWeatherOverlayEnabled) {
    // Weather takes priority: play strictly the single active weather effect (snow, rain, storm, cloudy, or mist)
    // and ensure Fireflies are completely OFF
    activeAnimation = resolvedCondition;
  } else {
    // Even if weather overlays are disabled, Fireflies stay strictly OFF in non-clear conditions
    activeAnimation = 'none';
  }

  return {
    resolvedCondition,
    activeAnimation,
    isFirefliesActive: activeAnimation === 'fireflies',
    isSnowfallActive: activeAnimation === 'snow',
    triggeredByColdTemperature: coldTriggered && activeAnimation === 'snow',
    activeAnimationCount: activeAnimation === 'none' ? 0 : 1,
  };
}

export interface WeatherTransitionSnapshot {
  /** Desired animation from the latest weather/temperature check */
  targetAnimation: ActiveWeatherAnimation;
  /** Currently mounted/rendering animation (ONLY ONE animation is ever mounted at a time) */
  displayedAnimation: ActiveWeatherAnimation;
  /** Current transition phase */
  phase: WeatherTransitionPhase;
  /** Opacity target (0 during fade-out or 'none', 1 during steady/fade-in) */
  opacity: number;
  /** CSS opacity transition duration in ms synchronized with the current phase */
  transitionDurationMs: number;
}

export interface WeatherTransitionScheduler {
  setTimeout: (cb: () => void, delayMs: number) => unknown;
  clearTimeout: (handle: unknown) => void;
  requestAnimationFrame: (cb: () => void) => unknown;
  cancelAnimationFrame: (handle: unknown) => void;
}

function createDefaultWeatherScheduler(): WeatherTransitionScheduler {
  const g = globalThis as unknown as {
    setTimeout?: typeof setTimeout;
    clearTimeout?: typeof clearTimeout;
    requestAnimationFrame?: (cb: () => void) => number;
    cancelAnimationFrame?: (id: number) => void;
  };
  const st = (cb: () => void, delayMs: number) =>
    typeof g.setTimeout === 'function' ? g.setTimeout(cb, delayMs) : 0;
  const ct = (handle: unknown) => {
    if (typeof g.clearTimeout === 'function') {
      g.clearTimeout(handle as ReturnType<typeof setTimeout>);
    }
  };
  return {
    setTimeout: st,
    clearTimeout: ct,
    requestAnimationFrame: (cb: () => void) =>
      typeof g.requestAnimationFrame === 'function' ? g.requestAnimationFrame(cb) : st(cb, 16),
    cancelAnimationFrame: (handle: unknown) => {
      if (typeof g.cancelAnimationFrame === 'function') {
        g.cancelAnimationFrame(handle as number);
        return;
      }
      ct(handle);
    },
  };
}

/**
 * Sequential Fade-Out -> Atomic Swap -> Fade-In Transition Controller.
 *
 * Guarantees:
 * - Zero overlapping weather animations (outgoing effect unmounts completely at opacity 0 before incoming mounts).
 * - Smooth visual handoff with no abrupt pop or flicker.
 * - No-op when weather polling reports the same animation (zero unnecessary interruptions).
 * - Rapid switching while fading out simply retargets cleanly without restarting timers or leaking handles.
 */
export class WeatherAnimationTransitionController {
  private readonly scheduler: WeatherTransitionScheduler;
  private readonly fadeOutMs: number;
  private readonly fadeInMs: number;

  private targetAnimation: ActiveWeatherAnimation;
  private displayedAnimation: ActiveWeatherAnimation;
  private phase: WeatherTransitionPhase = 'steady';
  private opacity: number;

  private fadeOutHandle: unknown = null;
  private fadeInRafHandle: unknown = null;
  private fadeInDoneHandle: unknown = null;
  private disposed = false;

  private listeners = new Set<() => void>();
  private snapshot: WeatherTransitionSnapshot;

  constructor(
    initialAnimation: ActiveWeatherAnimation = 'none',
    options?: {
      fadeOutMs?: number;
      fadeInMs?: number;
      scheduler?: Partial<WeatherTransitionScheduler>;
    }
  ) {
    const defaults = createDefaultWeatherScheduler();
    this.scheduler = {
      setTimeout: options?.scheduler?.setTimeout ?? defaults.setTimeout,
      clearTimeout: options?.scheduler?.clearTimeout ?? defaults.clearTimeout,
      requestAnimationFrame:
        options?.scheduler?.requestAnimationFrame ?? defaults.requestAnimationFrame,
      cancelAnimationFrame:
        options?.scheduler?.cancelAnimationFrame ?? defaults.cancelAnimationFrame,
    };
    this.fadeOutMs = Math.max(0, options?.fadeOutMs ?? WEATHER_TRANSITION_TIMING.fadeOutMs);
    this.fadeInMs = Math.max(0, options?.fadeInMs ?? WEATHER_TRANSITION_TIMING.fadeInMs);

    this.targetAnimation = initialAnimation;
    this.displayedAnimation = initialAnimation;
    this.opacity = initialAnimation === 'none' ? 0 : 1;
    this.snapshot = this.buildSnapshot();
  }

  public getSnapshot = (): WeatherTransitionSnapshot => this.snapshot;

  public subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  public activate(): void {
    this.disposed = false;
  }

  public deactivate(): void {
    this.cancelTimers();
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.cancelTimers();
    this.listeners.clear();
  }

  /**
   * Update the desired single weather animation.
   * Identical targets are ignored with zero interruption or re-render.
   */
  public setTarget(nextAnimation: ActiveWeatherAnimation): WeatherTransitionSnapshot {
    if (this.disposed) return this.snapshot;

    // Identical target while already steady or fading in -> complete no-op!
    if (
      nextAnimation === this.targetAnimation &&
      (this.phase === 'steady' || this.phase === 'fading-in')
    ) {
      return this.snapshot;
    }

    this.targetAnimation = nextAnimation;

    // If user switches back to the currently displayed animation mid fade-out, smoothly recover!
    if (this.phase === 'fading-out' && nextAnimation === this.displayedAnimation) {
      this.cancelTimers();
      if (this.displayedAnimation === 'none') {
        this.phase = 'steady';
        this.opacity = 0;
      } else {
        this.phase = 'fading-in';
        this.opacity = 1;
        this.scheduleFadeInComplete();
      }
      this.emit();
      return this.snapshot;
    }

    // If already fading out to a different target, just update targetAnimation without resetting fade-out timer
    if (this.phase === 'fading-out') {
      this.emit();
      return this.snapshot;
    }

    // Nothing currently displayed -> swap immediately and fade in smoothly
    if (this.displayedAnimation === 'none') {
      this.cancelTimers();
      this.displayedAnimation = nextAnimation;
      if (nextAnimation === 'none') {
        this.phase = 'steady';
        this.opacity = 0;
        this.emit();
        return this.snapshot;
      }
      this.phase = 'fading-in';
      this.opacity = 0;
      this.emit();
      this.scheduleFadeInReveal();
      return this.snapshot;
    }

    // Currently displaying A and switching to B (B !== A):
    // Step 1: Fade out A smoothly to 0 BEFORE mounting B (guarantees zero overlap!)
    this.cancelTimers();
    this.phase = 'fading-out';
    this.opacity = 0;
    this.emit();

    this.fadeOutHandle = this.scheduler.setTimeout(() => {
      this.fadeOutHandle = null;
      if (this.disposed) return;
      // Step 2: Atomic swap at opacity 0
      this.displayedAnimation = this.targetAnimation;
      if (this.displayedAnimation === 'none') {
        this.phase = 'steady';
        this.opacity = 0;
        this.emit();
        return;
      }
      // Step 3: Mount B at opacity 0 and fade in smoothly on next animation frame
      this.phase = 'fading-in';
      this.opacity = 0;
      this.emit();
      this.scheduleFadeInReveal();
    }, this.fadeOutMs);

    return this.snapshot;
  }

  private scheduleFadeInReveal(): void {
    this.cancelFadeIn();
    this.fadeInRafHandle = this.scheduler.requestAnimationFrame(() => {
      this.fadeInRafHandle = null;
      if (this.disposed || this.phase !== 'fading-in') return;
      this.opacity = 1;
      this.emit();
      this.scheduleFadeInComplete();
    });
  }

  private scheduleFadeInComplete(): void {
    if (this.fadeInDoneHandle !== null) {
      this.scheduler.clearTimeout(this.fadeInDoneHandle);
      this.fadeInDoneHandle = null;
    }
    this.fadeInDoneHandle = this.scheduler.setTimeout(() => {
      this.fadeInDoneHandle = null;
      if (this.disposed || this.phase !== 'fading-in') return;
      this.phase = 'steady';
      this.opacity = this.displayedAnimation === 'none' ? 0 : 1;
      this.emit();
    }, this.fadeInMs);
  }

  private cancelFadeIn(): void {
    if (this.fadeInRafHandle !== null) {
      this.scheduler.cancelAnimationFrame(this.fadeInRafHandle);
      this.fadeInRafHandle = null;
    }
    if (this.fadeInDoneHandle !== null) {
      this.scheduler.clearTimeout(this.fadeInDoneHandle);
      this.fadeInDoneHandle = null;
    }
  }

  private cancelTimers(): void {
    if (this.fadeOutHandle !== null) {
      this.scheduler.clearTimeout(this.fadeOutHandle);
      this.fadeOutHandle = null;
    }
    this.cancelFadeIn();
  }

  private buildSnapshot(): WeatherTransitionSnapshot {
    return {
      targetAnimation: this.targetAnimation,
      displayedAnimation: this.displayedAnimation,
      phase: this.phase,
      opacity: this.opacity,
      transitionDurationMs:
        this.phase === 'fading-out' ? this.fadeOutMs : this.fadeInMs,
    };
  }

  private emit(): void {
    const next = this.buildSnapshot();
    if (
      next.targetAnimation === this.snapshot.targetAnimation &&
      next.displayedAnimation === this.snapshot.displayedAnimation &&
      next.phase === this.snapshot.phase &&
      next.opacity === this.snapshot.opacity &&
      next.transitionDurationMs === this.snapshot.transitionDurationMs
    ) {
      return;
    }
    this.snapshot = next;
    for (const listener of this.listeners) {
      listener();
    }
  }
}
