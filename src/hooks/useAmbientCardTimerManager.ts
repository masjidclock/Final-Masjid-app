import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import type { AmbientCardNotificationKind } from '../utils/ambientCardLogic';
import {
  AmbientCardTimerManager,
  type AmbientTimerContext,
  type AmbientTimerSnapshot,
} from '../utils/ambientTimerManager';

export interface UseAmbientCardTimerManagerResult {
  snapshot: AmbientTimerSnapshot;
  startPreview: (kind: AmbientCardNotificationKind) => void;
  togglePreview: (kind: Exclude<AmbientCardNotificationKind, 'none'>) => void;
  stopPreview: () => void;
}

/**
 * React binding for the unified AmbientCardTimerManager.
 * Uses useSyncExternalStore so idle ticks between 1-minute intervals never trigger
 * unnecessary React re-renders, keeping the Android TV UI thread responsive.
 */
export function useAmbientCardTimerManager(
  context: AmbientTimerContext
): UseAmbientCardTimerManagerResult {
  const managerRef = useRef<AmbientCardTimerManager | null>(null);
  if (managerRef.current === null) {
    managerRef.current = new AmbientCardTimerManager({ enableAutoTick: false });
  }
  const manager = managerRef.current;

  const latestNowMsRef = useRef<number>(context.nowDate.getTime());
  latestNowMsRef.current = context.nowDate.getTime();

  // Keep timers StrictMode-safe and cancel all handles cleanly on unmount
  useEffect(() => {
    manager.activate();
    return () => {
      manager.deactivate();
    };
  }, [manager]);

  // Synchronize external IST clock, prayer schedules, prohibited windows & priority screens
  useEffect(() => {
    manager.syncContext(context);
  }, [
    manager,
    context.nowDate,
    context.prayers,
    context.prohibitedConfig,
    context.prayerChanges,
    context.expiredSignatures,
    context.lastActiveNamazFinishedAtMs,
    context.isPriorityScreenActive,
  ]);

  const snapshot = useSyncExternalStore(
    manager.subscribe,
    manager.getSnapshot,
    manager.getSnapshot
  );

  const startPreview = useCallback(
    (kind: AmbientCardNotificationKind) => {
      manager.startPreview(kind, latestNowMsRef.current);
    },
    [manager]
  );

  const togglePreview = useCallback(
    (kind: Exclude<AmbientCardNotificationKind, 'none'>) => {
      manager.togglePreview(kind, latestNowMsRef.current);
    },
    [manager]
  );

  const stopPreview = useCallback(() => {
    manager.stopPreview();
  }, [manager]);

  return {
    snapshot,
    startPreview,
    togglePreview,
    stopPreview,
  };
}
