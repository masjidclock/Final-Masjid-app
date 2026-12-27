/**
 * Unified Ambient Card Timer & Transition Manager
 *
 * Centralizes:
 * - 12-second display duration & 1-minute (60s) repeat interval scheduling
 * - Synchronized center-expand ('entering' -> 'open') & shrink-to-center ('closing' -> 'hidden') lifecycle
 * - Re-entry interruption handling (cancels pending unmount when reopened mid-close)
 * - Priority screen suppression (Active Namaz / Countdown / Splash / Settings)
 * - Synchronized 5-second right-panel alternation (eliminating stray component setIntervals)
 * - Zero-churn UI thread responsiveness (suppresses subscriber notifications when visible state is unchanged)
 */

import {
  AMBIENT_NOTIFICATION_DISPLAY_SEC,
  AMBIENT_NOTIFICATION_INTERVAL_SEC,
  PRAYER_CHANGE_DISPLAY_SEC,
  PRAYER_CHANGE_INITIAL_DELAY_SEC,
  PRAYER_CHANGE_POST_NAMAZ_DURATION_SEC,
  PRAYER_CHANGE_POST_NAMAZ_INTERVAL_SEC,
  PRAYER_CHANGE_PRE_ATHAN_INTERVAL_SEC,
  PRAYER_CHANGE_PRE_ATHAN_LEAD_SEC,
  PRAYER_CHANGE_PRE_ATHAN_MAX_REPS,
  PRAYER_CHANGE_TOTAL_DURATION_SEC,
  computeIntervalCycleWindow,
  evaluateAmbientCardState,
  type AmbientCardEvaluation,
  type AmbientCardNotificationKind,
  type MinimalPrayerScheduleItem,
  type PrayerTimeChangeRecord,
  type ProhibitedPrayerTimesConfig,
} from './ambientCardLogic';

export { computeIntervalCycleWindow };

export const AMBIENT_TIMER_CONFIG = {
  /** Visible duration of each prohibited notification cycle in seconds (12s) */
  displayDurationSec: AMBIENT_NOTIFICATION_DISPLAY_SEC,
  /** Visible duration of each Time Change Alert Card appearance in seconds (15s) */
  prayerChangeDisplayDurationSec: PRAYER_CHANGE_DISPLAY_SEC,
  /** Initial delay before displaying the Time Change Alert Card in seconds (5 minutes = 300s) */
  prayerChangeInitialDelaySec: PRAYER_CHANGE_INITIAL_DELAY_SEC,
  /** Base interval for prohibited periods & pre-Athan alerts in seconds (1 minute) */
  intervalSec: AMBIENT_NOTIFICATION_INTERVAL_SEC,
  /** All-day prayer time change repeat interval in seconds (2 minutes = 120s) */
  prayerChangePostNamazIntervalSec: PRAYER_CHANGE_POST_NAMAZ_INTERVAL_SEC,
  /** Total post-Active-Namaz prayer change cycle window in seconds (20 minutes) */
  prayerChangeTotalWindowSec: PRAYER_CHANGE_TOTAL_DURATION_SEC,
  /** Post-Active-Namaz prayer change window duration in seconds (20 minutes) */
  prayerChangePostNamazDurationSec: PRAYER_CHANGE_POST_NAMAZ_DURATION_SEC,
  /** Pre-Athan lead window in seconds (15 minutes before affected prayer Athan) */
  prayerChangePreAthanLeadSec: PRAYER_CHANGE_PRE_ATHAN_LEAD_SEC,
  /** Pre-Athan repeat interval in seconds (1 minute) */
  prayerChangePreAthanIntervalSec: PRAYER_CHANGE_PRE_ATHAN_INTERVAL_SEC,
  /** Pre-Athan total repetition cap (5 repetitions) */
  prayerChangePreAthanMaxReps: PRAYER_CHANGE_PRE_ATHAN_MAX_REPS,
  /** CSS opening expand duration in ms (matches .tv-ambient-stage) */
  openTransitionMs: 580,
  /** CSS closing shrink duration in ms (matches .tv-ambient-stage-closed) */
  closeTransitionMs: 1150,
  /** Safety buffer after CSS close finishes before DOM unmount */
  closeUnmountBufferMs: 90,
  /** Synchronized right-panel toggle cadence (next_prayer <-> jumuah) in seconds while visible */
  rightPanelFlipSec: 5,
  /** Animation frames waited in 'entering' so browser paints closed transform before expanding */
  enterAnimationFrames: 2,
} as const;

export type AmbientTransitionPhase = 'hidden' | 'entering' | 'open' | 'closing';
export type AmbientRightPanelMode = 'next_prayer' | 'jumuah';

export interface AmbientTimerContext {
  nowDate: Date;
  prayers: MinimalPrayerScheduleItem[];
  prohibitedConfig?: ProhibitedPrayerTimesConfig;
  prayerChanges: PrayerTimeChangeRecord[];
  expiredSignatures?: ReadonlySet<string> | readonly string[];
  lastActiveNamazFinishedAtMs: number;
  isPriorityScreenActive: boolean;
}

export interface AmbientTimerSnapshot {
  /** Live logical evaluation for the current instant */
  evaluation: AmbientCardEvaluation;
  /** Payload rendered inside AmbientCard (preserved during 'closing' so shrink-out never flashes blank) */
  renderedEvaluation: AmbientCardEvaluation;
  /** Synchronized visual transition phase */
  phase: AmbientTransitionPhase;
  /** True whenever AmbientCard should stay mounted in the DOM ('entering' | 'open' | 'closing') */
  isMounted: boolean;
  /** True only when the CSS open transform class should be applied ('open') */
  isStageOpen: boolean;
  /** Current manual preview mode ('none' | 'reflection' | 'prayer_change' | 'prohibited') */
  previewKind: AmbientCardNotificationKind;
  /** Epoch ms when the current manual preview started (0 when none) */
  previewStartedAtMs: number;
  /** Active countdown seconds remaining in the 12-second display window (0 when not timed/open) */
  remainingDisplaySec: number;
  /** Normalized remaining display progress in [0..1] */
  displayProgress: number;
  /** Seconds until the next 1-minute interval appearance (0 when open, null when idle/expired) */
  nextAppearanceInSec: number | null;
  /** Current 0-based repeat cycle index */
  cycleIndex: number;
  /** Synchronized right-panel mode driven by this manager (frozen while hidden to avoid idle renders) */
  rightPanelMode: AmbientRightPanelMode;
}

export interface AmbientTimerSchedulerAdapter {
  now: () => number;
  setTimeout: (cb: () => void, delayMs: number) => unknown;
  clearTimeout: (handle: unknown) => void;
  requestAnimationFrame: (cb: () => void) => unknown;
  cancelAnimationFrame: (handle: unknown) => void;
}

export interface AmbientCardTimerManagerOptions {
  /** Custom timing overrides (primarily for testing) */
  closeUnmountDelayMs?: number;
  enterAnimationFrames?: number;
  rightPanelFlipSec?: number;
  /**
   * When true, the manager maintains its own whole-second aligned timeout for standalone usage.
   * Keep false when driven by an external clock (e.g. TvSimulator's IST clock) to avoid duplicate timers.
   */
  enableAutoTick?: boolean;
  /** Injectable scheduler adapter for deterministic unit testing */
  scheduler?: Partial<AmbientTimerSchedulerAdapter>;
}

const EMPTY_EVALUATION: AmbientCardEvaluation = {
  open: false,
  kind: 'none',
  prayerChange: null,
  prohibited: null,
  suppressedByPriorityScreen: false,
  nextAppearanceInSec: null,
};

function createDefaultScheduler(): AmbientTimerSchedulerAdapter {
  const hasWindow = typeof globalThis !== 'undefined';
  const g = globalThis as unknown as {
    setTimeout?: typeof setTimeout;
    clearTimeout?: typeof clearTimeout;
    requestAnimationFrame?: (cb: () => void) => number;
    cancelAnimationFrame?: (id: number) => void;
  };
  const st = (cb: () => void, delayMs: number) =>
    hasWindow && typeof g.setTimeout === 'function' ? g.setTimeout(cb, delayMs) : 0;
  const ct = (handle: unknown) => {
    if (hasWindow && typeof g.clearTimeout === 'function') {
      g.clearTimeout(handle as ReturnType<typeof setTimeout>);
    }
  };
  return {
    now: () => Date.now(),
    setTimeout: st,
    clearTimeout: ct,
    requestAnimationFrame: (cb: () => void) => {
      if (hasWindow && typeof g.requestAnimationFrame === 'function') {
        return g.requestAnimationFrame(cb);
      }
      return st(cb, 16);
    },
    cancelAnimationFrame: (handle: unknown) => {
      if (hasWindow && typeof g.cancelAnimationFrame === 'function') {
        g.cancelAnimationFrame(handle as number);
        return;
      }
      ct(handle);
    },
  };
}

function getEvaluationVisualKey(ev: AmbientCardEvaluation): string {
  if (!ev.open) {
    return `closed:${ev.suppressedByPriorityScreen ? 1 : 0}`;
  }
  if (ev.kind === 'prayer_change' && ev.prayerChange) {
    const pc = ev.prayerChange;
    return [
      'pc',
      pc.record.id,
      pc.record.prayerKey,
      pc.triggerPhase ?? '',
      pc.adhanChange ? `${pc.adhanChange.oldTime}-${pc.adhanChange.newTime}` : 'na',
      pc.jamaatChange ? `${pc.jamaatChange.oldTime}-${pc.jamaatChange.newTime}` : 'nj',
      pc.currentAdhanTime ?? '',
      pc.currentJamaatTime ?? '',
      pc.cycleIndex,
      pc.remainingDisplaySec,
    ].join('|');
  }
  if (ev.kind === 'prohibited' && ev.prohibited) {
    const pr = ev.prohibited;
    return [
      'pr',
      pr.period.key,
      pr.period.startTime,
      pr.period.endTime,
      pr.period.durationMin,
      pr.remainingDisplaySec,
      pr.remainingPeriodSec,
    ].join('|');
  }
  return `open:${ev.kind}`;
}

/**
 * Compares two snapshots for UI-relevant differences.
 * Intentionally ignores idle-only fields (like nextAppearanceInSec while hidden) so
 * waiting between 1-minute intervals triggers ZERO redundant React renders.
 */
export function hasAmbientSnapshotChanged(
  prev: AmbientTimerSnapshot,
  next: AmbientTimerSnapshot
): boolean {
  if (prev === next) return false;
  if (
    prev.phase !== next.phase ||
    prev.isMounted !== next.isMounted ||
    prev.isStageOpen !== next.isStageOpen ||
    prev.previewKind !== next.previewKind ||
    prev.remainingDisplaySec !== next.remainingDisplaySec ||
    prev.cycleIndex !== next.cycleIndex ||
    prev.rightPanelMode !== next.rightPanelMode
  ) {
    return true;
  }
  if (
    prev.evaluation.open !== next.evaluation.open ||
    prev.evaluation.kind !== next.evaluation.kind ||
    prev.evaluation.suppressedByPriorityScreen !== next.evaluation.suppressedByPriorityScreen
  ) {
    return true;
  }
  // While mounted (entering, open, closing), compare rendered payload keys for countdown/content updates
  if (prev.isMounted || next.isMounted) {
    if (getEvaluationVisualKey(prev.renderedEvaluation) !== getEvaluationVisualKey(next.renderedEvaluation)) {
      return true;
    }
  }
  return false;
}

export class AmbientCardTimerManager {
  private readonly scheduler: AmbientTimerSchedulerAdapter;
  private readonly closeUnmountDelayMs: number;
  private readonly enterAnimationFrames: number;
  private readonly rightPanelFlipSec: number;
  private readonly enableAutoTick: boolean;

  private context: AmbientTimerContext | null = null;
  private previewKind: AmbientCardNotificationKind = 'none';
  private previewStartedAtMs = 0;

  private phase: AmbientTransitionPhase = 'hidden';
  private lastOpenEvaluation: AmbientCardEvaluation | null = null;
  private openedAtSec = 0;
  private rightPanelMode: AmbientRightPanelMode = 'next_prayer';
  private prevPriorityActive = false;

  private enterRafHandle: unknown = null;
  private closeTimeoutHandle: unknown = null;
  private autoTickHandle: unknown = null;
  private disposed = false;

  private listeners = new Set<() => void>();
  private snapshot: AmbientTimerSnapshot;

  constructor(options: AmbientCardTimerManagerOptions = {}) {
    const defaults = createDefaultScheduler();
    this.scheduler = {
      now: options.scheduler?.now ?? defaults.now,
      setTimeout: options.scheduler?.setTimeout ?? defaults.setTimeout,
      clearTimeout: options.scheduler?.clearTimeout ?? defaults.clearTimeout,
      requestAnimationFrame:
        options.scheduler?.requestAnimationFrame ?? defaults.requestAnimationFrame,
      cancelAnimationFrame:
        options.scheduler?.cancelAnimationFrame ?? defaults.cancelAnimationFrame,
    };
    this.closeUnmountDelayMs = Math.max(
      0,
      options.closeUnmountDelayMs ??
        AMBIENT_TIMER_CONFIG.closeTransitionMs + AMBIENT_TIMER_CONFIG.closeUnmountBufferMs
    );
    this.enterAnimationFrames = Math.max(
      1,
      Math.floor(options.enterAnimationFrames ?? AMBIENT_TIMER_CONFIG.enterAnimationFrames)
    );
    this.rightPanelFlipSec = Math.max(
      1,
      Math.floor(options.rightPanelFlipSec ?? AMBIENT_TIMER_CONFIG.rightPanelFlipSec)
    );
    this.enableAutoTick = options.enableAutoTick ?? false;

    this.snapshot = this.buildSnapshot(EMPTY_EVALUATION);
  }

  public getSnapshot = (): AmbientTimerSnapshot => {
    return this.snapshot;
  };

  public subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  /**
   * Synchronize external schedule context (IST clock, prayer schedules, prohibited config,
   * active prayer changes, priority screens) and reconcile timers & transitions.
   */
  public syncContext(ctx: AmbientTimerContext): AmbientTimerSnapshot {
    if (this.disposed) return this.snapshot;
    this.context = ctx;
    return this.evaluateAndReconcile();
  }

  /** Start a manual preview mode ('reflection', 'prayer_change', 'prohibited', or 'none') */
  public startPreview(kind: AmbientCardNotificationKind, nowMsOverride?: number): AmbientTimerSnapshot {
    if (this.disposed) return this.snapshot;
    this.previewKind = kind;
    const baseMs = nowMsOverride ?? this.context?.nowDate.getTime() ?? this.scheduler.now();
    this.previewStartedAtMs =
      kind === 'none' ? 0 : Math.floor(baseMs / 1000) * 1000;
    return this.evaluateAndReconcile();
  }

  /** Toggle a manual preview mode on/off (matches Emulator Preview button behavior) */
  public togglePreview(kind: Exclude<AmbientCardNotificationKind, 'none'>, nowMsOverride?: number): AmbientTimerSnapshot {
    if (this.previewKind === kind) {
      return this.stopPreview();
    }
    return this.startPreview(kind, nowMsOverride);
  }

  /** Stop any active manual preview and smoothly shrink the Ambient Card back to center */
  public stopPreview(): AmbientTimerSnapshot {
    if (this.disposed) return this.snapshot;
    this.previewKind = 'none';
    this.previewStartedAtMs = 0;
    return this.evaluateAndReconcile();
  }

  /** Re-enable manager timers (supports React StrictMode double-mount cleanly) */
  public activate(): void {
    this.disposed = false;
  }

  /** Pause and cancel all pending timers & animation frames without dropping subscribers */
  public deactivate(): void {
    this.cancelEnterAnimation();
    this.cancelCloseUnmountTimer();
    this.cancelAutoTick();
  }

  /** Cancel all pending timers, animation frames, and listeners cleanly */
  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.deactivate();
    this.listeners.clear();
  }

  private evaluateAndReconcile(): AmbientTimerSnapshot {
    if (!this.context) {
      return this.snapshot;
    }

    const { nowDate } = this.context;
    let evaluation = evaluateAmbientCardState({
      nowDate,
      prayers: this.context.prayers,
      prohibitedConfig: this.context.prohibitedConfig,
      prayerChanges: this.context.prayerChanges,
      expiredSignatures: this.context.expiredSignatures,
      lastActiveNamazFinishedAtMs: this.context.lastActiveNamazFinishedAtMs,
      isPriorityScreenActive: this.context.isPriorityScreenActive,
      manualPreviewKind: this.previewKind,
      manualPreviewStartedAtMs: this.previewStartedAtMs,
    });

    const priorityJustActivated =
      this.context.isPriorityScreenActive && !this.prevPriorityActive;
    this.prevPriorityActive = this.context.isPriorityScreenActive;

    // Atomically clear timed previews once their 12-second display window finishes,
    // or clear any active preview when a priority screen interrupts it.
    if (priorityJustActivated && this.previewKind !== 'none') {
      this.previewKind = 'none';
      this.previewStartedAtMs = 0;
    } else if (
      (this.previewKind === 'prayer_change' || this.previewKind === 'prohibited') &&
      !evaluation.open &&
      !evaluation.suppressedByPriorityScreen
    ) {
      this.previewKind = 'none';
      this.previewStartedAtMs = 0;
      // Re-evaluate against live schedule in case a scheduled alert applies immediately
      evaluation = evaluateAmbientCardState({
        nowDate,
        prayers: this.context.prayers,
        prohibitedConfig: this.context.prohibitedConfig,
        prayerChanges: this.context.prayerChanges,
        expiredSignatures: this.context.expiredSignatures,
        lastActiveNamazFinishedAtMs: this.context.lastActiveNamazFinishedAtMs,
        isPriorityScreenActive: this.context.isPriorityScreenActive,
        manualPreviewKind: 'none',
        manualPreviewStartedAtMs: 0,
      });
    }

    // Reconcile synchronized transition phase
    const nowSecEpoch = Math.floor(nowDate.getTime() / 1000);
    if (evaluation.open) {
      const wasHidden = this.phase === 'hidden';
      this.lastOpenEvaluation = evaluation;
      this.cancelCloseUnmountTimer();

      if (wasHidden) {
        this.openedAtSec = nowSecEpoch;
        this.rightPanelMode = 'next_prayer';
        this.phase = 'entering';
        this.scheduleEnterToOpen(this.enterAnimationFrames);
      } else if (this.phase === 'closing') {
        // Smooth mid-flight re-entry without unmounting or restarting from hidden
        this.phase = 'open';
      }
      // Update synchronized 5-second right-panel flip ONLY while visible
      const elapsedOpenSec = Math.max(0, nowSecEpoch - this.openedAtSec);
      this.rightPanelMode =
        Math.floor(elapsedOpenSec / this.rightPanelFlipSec) % 2 === 0
          ? 'next_prayer'
          : 'jumuah';
    } else {
      if (this.phase === 'entering') {
        // Interrupted before expanding — snap cleanly to hidden without orphan rAF
        this.cancelEnterAnimation();
        this.cancelCloseUnmountTimer();
        this.phase = 'hidden';
      } else if (this.phase === 'open') {
        // Begin synchronized shrink-to-center closing transition while preserving lastOpenEvaluation
        this.cancelEnterAnimation();
        this.phase = 'closing';
        this.scheduleCloseToHidden();
      }
    }

    this.scheduleNextAutoTick(evaluation);
    this.commitSnapshot(evaluation);
    return this.snapshot;
  }

  private scheduleEnterToOpen(framesRemaining: number): void {
    this.cancelEnterAnimation();
    const step = (remaining: number) => {
      if (this.disposed || this.phase !== 'entering') return;
      if (remaining <= 1) {
        this.enterRafHandle = null;
        this.phase = 'open';
        this.commitSnapshot(this.snapshot.evaluation);
        return;
      }
      this.enterRafHandle = this.scheduler.requestAnimationFrame(() => step(remaining - 1));
    };
    this.enterRafHandle = this.scheduler.requestAnimationFrame(() => step(framesRemaining));
  }

  private cancelEnterAnimation(): void {
    if (this.enterRafHandle !== null) {
      this.scheduler.cancelAnimationFrame(this.enterRafHandle);
      this.enterRafHandle = null;
    }
  }

  private scheduleCloseToHidden(): void {
    this.cancelCloseUnmountTimer();
    this.closeTimeoutHandle = this.scheduler.setTimeout(() => {
      this.closeTimeoutHandle = null;
      if (this.disposed || this.phase !== 'closing') return;
      this.phase = 'hidden';
      this.commitSnapshot(this.snapshot.evaluation);
    }, this.closeUnmountDelayMs);
  }

  private cancelCloseUnmountTimer(): void {
    if (this.closeTimeoutHandle !== null) {
      this.scheduler.clearTimeout(this.closeTimeoutHandle);
      this.closeTimeoutHandle = null;
    }
  }

  /**
   * Adaptive whole-second aligned timer (only active when enableAutoTick is true).
   * Ticks at 1Hz during the 12s display window, sleeps cleanly until the next 1-minute
   * boundary during idle intervals, and stops completely when nothing is scheduled.
   */
  private scheduleNextAutoTick(evaluation: AmbientCardEvaluation): void {
    if (!this.enableAutoTick || this.disposed || !this.context) return;
    this.cancelAutoTick();

    const nowMs = this.scheduler.now();
    const msToNextWholeSec = Math.max(50, 1000 - (nowMs % 1000));

    let delayMs: number | null = null;
    if (evaluation.open) {
      // Tick cleanly on whole-second boundary while displaying 12s countdown or reflection
      delayMs = msToNextWholeSec;
    } else if (
      typeof evaluation.nextAppearanceInSec === 'number' &&
      evaluation.nextAppearanceInSec > 0
    ) {
      // Sleep directly until the next 1-minute interval appearance (keeps UI thread completely idle!)
      delayMs = (evaluation.nextAppearanceInSec - 1) * 1000 + msToNextWholeSec;
    }

    if (delayMs === null) return;

    this.autoTickHandle = this.scheduler.setTimeout(() => {
      this.autoTickHandle = null;
      if (this.disposed || !this.context) return;
      this.context = {
        ...this.context,
        nowDate: new Date(this.scheduler.now()),
      };
      this.evaluateAndReconcile();
    }, delayMs);
  }

  private cancelAutoTick(): void {
    if (this.autoTickHandle !== null) {
      this.scheduler.clearTimeout(this.autoTickHandle);
      this.autoTickHandle = null;
    }
  }

  private buildSnapshot(evaluation: AmbientCardEvaluation): AmbientTimerSnapshot {
    const renderedEvaluation = evaluation.open
      ? evaluation
      : this.lastOpenEvaluation ?? evaluation;

    const activeTimedRemaining =
      evaluation.open && evaluation.kind === 'prayer_change' && evaluation.prayerChange
        ? evaluation.prayerChange.remainingDisplaySec
        : evaluation.open && evaluation.kind === 'prohibited' && evaluation.prohibited
        ? evaluation.prohibited.remainingDisplaySec
        : 0;

    const cycleIndex =
      evaluation.open && evaluation.kind === 'prayer_change' && evaluation.prayerChange
        ? evaluation.prayerChange.cycleIndex
        : 0;

    const activeDisplayDurationSec =
      evaluation.kind === 'prayer_change'
        ? AMBIENT_TIMER_CONFIG.prayerChangeDisplayDurationSec
        : AMBIENT_TIMER_CONFIG.displayDurationSec;

    const displayProgress =
      activeTimedRemaining > 0
        ? Math.max(0, Math.min(1, activeTimedRemaining / activeDisplayDurationSec))
        : 0;

    return {
      evaluation,
      renderedEvaluation,
      phase: this.phase,
      isMounted: this.phase !== 'hidden',
      isStageOpen: this.phase === 'open',
      previewKind: this.previewKind,
      previewStartedAtMs: this.previewStartedAtMs,
      remainingDisplaySec: activeTimedRemaining,
      displayProgress,
      nextAppearanceInSec: evaluation.nextAppearanceInSec ?? null,
      cycleIndex,
      rightPanelMode: this.rightPanelMode,
    };
  }

  private commitSnapshot(evaluation: AmbientCardEvaluation): void {
    const next = this.buildSnapshot(evaluation);
    if (!hasAmbientSnapshotChanged(this.snapshot, next)) {
      return;
    }
    this.snapshot = next;
    for (const listener of this.listeners) {
      listener();
    }
  }
}
