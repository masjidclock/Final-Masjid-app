import { useCallback, useEffect, useRef, useState } from 'react';

export type MobilePageDirection = 'forward' | 'backward' | 'none';

/**
 * Pure helper determining directional slide animation between two indexed mobile pages/tabs.
 */
export function resolveMobileTabTransitionDirection(
  prevIndex: number,
  nextIndex: number
): MobilePageDirection {
  if (
    !Number.isFinite(prevIndex) ||
    !Number.isFinite(nextIndex) ||
    prevIndex < 0 ||
    nextIndex < 0 ||
    prevIndex === nextIndex
  ) {
    return 'none';
  }
  return nextIndex > prevIndex ? 'forward' : 'backward';
}

/**
 * Pure helper clamping vertical bottom-sheet drag offset.
 * Applies tight rubber-band resistance above 0px and 1:1 tracking downward.
 */
export function clampSheetDragOffset(deltaY: number, maxRubberUpPx = -16): number {
  if (!Number.isFinite(deltaY)) return 0;
  if (deltaY < 0) {
    return Math.max(maxRubberUpPx, Math.round(deltaY * 0.22));
  }
  return Math.round(deltaY);
}

/**
 * Pure helper deciding whether a bottom-sheet release should dismiss the sheet
 * based on distance dragged or downward release velocity.
 */
export function shouldDismissSheetSwipe(
  offsetY: number,
  velocityPxPerMs: number,
  thresholdPx = 85,
  velocityThreshold = 0.45
): boolean {
  if (!Number.isFinite(offsetY) || offsetY <= 0) return false;
  if (offsetY >= thresholdPx) return true;
  return Number.isFinite(velocityPxPerMs) && velocityPxPerMs >= velocityThreshold && offsetY >= 24;
}

/**
 * Pure helper computing smooth backdrop opacity fade during interactive sheet drag.
 */
export function computeBackdropOpacityFromDrag(offsetY: number, maxDragPx = 340): number {
  if (!Number.isFinite(offsetY) || offsetY <= 0) return 1;
  const ratio = 1 - offsetY / Math.max(1, maxDragPx);
  return Math.max(0.22, Math.min(1, Number(ratio.toFixed(3))));
}

/**
 * Checks whether the user has reduced motion enabled.
 */
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export interface AnimatedPresenceState {
  shouldRender: boolean;
  isEntered: boolean;
  isExiting: boolean;
}

/**
 * Manages mount -> enter frame -> exit animation -> unmount lifecycle
 * so overlays, bottom sheets, and drawers animate smoothly on BOTH open and close.
 */
export function useAnimatedPresence(
  isOpen: boolean,
  durationMs = 280
): AnimatedPresenceState {
  const [shouldRender, setShouldRender] = useState<boolean>(isOpen);
  const [isEntered, setIsEntered] = useState<boolean>(isOpen);
  const [isExiting, setIsExiting] = useState<boolean>(false);

  const shouldRenderRef = useRef<boolean>(isOpen);
  const exitTimerRef = useRef<number | null>(null);

  // Lifecycle effect: handles mounting on open and delayed unmounting on close
  useEffect(() => {
    if (exitTimerRef.current !== null) {
      window.clearTimeout(exitTimerRef.current);
      exitTimerRef.current = null;
    }

    if (isOpen) {
      const wasMounted = shouldRenderRef.current;
      shouldRenderRef.current = true;
      setShouldRender(true);
      setIsExiting(false);
      if (prefersReducedMotion()) {
        setIsEntered(true);
      } else if (!wasMounted) {
        // Fresh mount starts in exited state before entering on next painted frame
        setIsEntered(false);
      }
    } else if (shouldRenderRef.current) {
      setIsEntered(false);
      if (prefersReducedMotion()) {
        shouldRenderRef.current = false;
        setIsExiting(false);
        setShouldRender(false);
        return;
      }
      setIsExiting(true);
      exitTimerRef.current = window.setTimeout(() => {
        shouldRenderRef.current = false;
        setShouldRender(false);
        setIsExiting(false);
        exitTimerRef.current = null;
      }, durationMs);
    }

    return () => {
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
        exitTimerRef.current = null;
      }
    };
  }, [isOpen, durationMs]);

  // Enter transition effect: runs only once the overlay DOM node is mounted (shouldRender === true)
  useEffect(() => {
    if (!isOpen || !shouldRender) return;
    if (prefersReducedMotion()) {
      setIsEntered(true);
      return;
    }
    let rafOne: number | null = null;
    let rafTwo: number | null = null;
    let safetyTimer: number | null = null;
    let committed = false;

    const commitEnter = () => {
      if (committed) return;
      committed = true;
      setIsEntered(true);
    };

    rafOne = window.requestAnimationFrame(() => {
      rafTwo = window.requestAnimationFrame(commitEnter);
    });
    safetyTimer = window.setTimeout(commitEnter, 45);

    return () => {
      if (rafOne !== null) window.cancelAnimationFrame(rafOne);
      if (rafTwo !== null) window.cancelAnimationFrame(rafTwo);
      if (safetyTimer !== null) window.clearTimeout(safetyTimer);
    };
  }, [isOpen, shouldRender]);

  return { shouldRender, isEntered, isExiting };
}

/**
 * Retains the most recent non-null value so closing sheets keep rendering
 * their content throughout the exit slide animation.
 */
export function useStickySnapshot<T>(value: T | null): T | null {
  const [snapshot, setSnapshot] = useState<T | null>(value);

  useEffect(() => {
    if (value !== null) {
      setSnapshot(value);
    }
  }, [value]);

  return value !== null ? value : snapshot;
}

export interface UseSwipeToDismissSheetOptions {
  isOpen: boolean;
  onClose: () => void;
  scrollContainerRef?: React.RefObject<HTMLElement | null>;
}

export function useSwipeToDismissSheet({
  isOpen,
  onClose,
  scrollContainerRef,
}: UseSwipeToDismissSheetOptions) {
  const [dragOffsetY, setDragOffsetY] = useState<number>(0);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const startYRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const dragOffsetRef = useRef<number>(0);
  const allowDragRef = useRef<boolean>(false);

  useEffect(() => {
    if (!isOpen) {
      startYRef.current = null;
      allowDragRef.current = false;
      dragOffsetRef.current = 0;
      setDragOffsetY(0);
      setIsDragging(false);
    }
  }, [isOpen]);

  const handleTouchStart = useCallback(
    (e: React.TouchEvent<HTMLElement>) => {
      if (!isOpen || e.touches.length !== 1) return;
      const scroller = scrollContainerRef?.current;
      const scrollTop = scroller ? scroller.scrollTop : 0;
      const target = e.target as HTMLElement | null;
      const isHandleArea = Boolean(target?.closest('[data-sheet-drag-handle="true"]'));
      if (!isHandleArea && scrollTop > 4) {
        allowDragRef.current = false;
        return;
      }
      allowDragRef.current = true;
      startYRef.current = e.touches[0].clientY;
      startTimeRef.current = Date.now();
      dragOffsetRef.current = 0;
      setIsDragging(false);
    },
    [isOpen, scrollContainerRef]
  );

  const handleTouchMove = useCallback((e: React.TouchEvent<HTMLElement>) => {
    if (!allowDragRef.current || startYRef.current === null || e.touches.length !== 1) return;
    const rawDelta = e.touches[0].clientY - startYRef.current;
    // Only engage drag-to-dismiss once user pulls downward > 6px (unless grabbing handle)
    const target = e.target as HTMLElement | null;
    const isHandleArea = Boolean(target?.closest('[data-sheet-drag-handle="true"]'));
    if (rawDelta <= 6 && !isHandleArea && dragOffsetRef.current <= 0) {
      return;
    }
    const clamped = clampSheetDragOffset(rawDelta);
    dragOffsetRef.current = clamped;
    setIsDragging(true);
    setDragOffsetY(clamped);
  }, []);

  const handleTouchEnd = useCallback(() => {
    if (!allowDragRef.current || startYRef.current === null) return;
    const offset = dragOffsetRef.current;
    const elapsedMs = Math.max(16, Date.now() - startTimeRef.current);
    const velocity = offset / elapsedMs;

    allowDragRef.current = false;
    startYRef.current = null;
    dragOffsetRef.current = 0;
    setIsDragging(false);

    if (shouldDismissSheetSwipe(offset, velocity)) {
      setDragOffsetY(0);
      onClose();
    } else {
      setDragOffsetY(0);
    }
  }, [onClose]);

  return {
    dragOffsetY,
    isDragging,
    backdropOpacityFactor: isDragging ? computeBackdropOpacityFromDrag(dragOffsetY) : 1,
    sheetTouchHandlers: {
      onTouchStart: handleTouchStart,
      onTouchMove: handleTouchMove,
      onTouchEnd: handleTouchEnd,
      onTouchCancel: handleTouchEnd,
    },
  };
}
