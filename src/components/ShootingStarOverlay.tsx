import React, { useEffect, useState } from 'react';
import {
  SHOOTING_STAR_DURATION_MS,
  SHOOTING_STAR_INITIAL_DELAY_MS,
  SHOOTING_STAR_REPEAT_INTERVAL_MS,
  getShootingStarPalette,
  getTrajectoryForCycle,
  type ShootingStarPhase,
} from '../utils/shootingStar';

export interface ShootingStarOverlayProps {
  enabled: boolean;
  phase: ShootingStarPhase | null;
  paused?: boolean;
  repeatIntervalMs?: number;
}

export const ShootingStarOverlay: React.FC<ShootingStarOverlayProps> = ({
  enabled,
  phase,
  paused = false,
  repeatIntervalMs = SHOOTING_STAR_REPEAT_INTERVAL_MS,
}) => {
  const [cycle, setCycle] = useState(0);
  const [isStreaking, setIsStreaking] = useState(false);

  useEffect(() => {
    if (!enabled || !phase || paused) {
      setIsStreaking(false);
      return;
    }

    let hideTimer: number | null = null;
    let nextRepeatTimer: number | null = null;

    const triggerStreak = () => {
      setCycle((prev) => prev + 1);
      setIsStreaking(true);
      if (hideTimer !== null) window.clearTimeout(hideTimer);
      hideTimer = window.setTimeout(() => {
        setIsStreaking(false);
        if (nextRepeatTimer !== null) window.clearTimeout(nextRepeatTimer);
        nextRepeatTimer = window.setTimeout(triggerStreak, repeatIntervalMs);
      }, SHOOTING_STAR_DURATION_MS);
    };

    const initialTimer = window.setTimeout(triggerStreak, SHOOTING_STAR_INITIAL_DELAY_MS);

    return () => {
      window.clearTimeout(initialTimer);
      if (hideTimer !== null) window.clearTimeout(hideTimer);
      if (nextRepeatTimer !== null) window.clearTimeout(nextRepeatTimer);
    };
  }, [enabled, phase, paused, repeatIntervalMs]);

  if (!enabled || !phase) {
    return (
      <div
        data-testid="shooting-star-overlay"
        data-shooting-star-enabled="false"
        data-shooting-star-active="false"
        data-shooting-star-phase="none"
        data-shooting-star-cycle={cycle}
        data-repeat-interval-ms={repeatIntervalMs}
        data-repeat-mode="after-finish"
        aria-hidden="true"
        className="hidden"
      />
    );
  }

  const palette = getShootingStarPalette(phase);
  const trajectory = getTrajectoryForCycle(Math.max(0, cycle - 1));

  return (
    <div
      data-testid="shooting-star-overlay"
      data-shooting-star-enabled="true"
      data-shooting-star-active={isStreaking ? 'true' : 'false'}
      data-shooting-star-phase={phase}
      data-shooting-star-cycle={cycle}
      data-repeat-interval-ms={repeatIntervalMs}
      data-repeat-mode="after-finish"
      aria-hidden="true"
      className="absolute inset-0 z-[3] pointer-events-none overflow-hidden"
    >
      {isStreaking && (
        <div
          key={`${phase}-${cycle}`}
          data-testid="shooting-star-streak"
          style={
            {
              left: `${trajectory.startX}px`,
              top: `${trajectory.startY}px`,
              width: `${trajectory.length}px`,
              height: '3px',
              marginLeft: `-${trajectory.length}px`,
              transformOrigin: '100% 50%',
              '--ss-dx': `${trajectory.travelX}px`,
              '--ss-dy': `${trajectory.travelY}px`,
              '--ss-angle': `${trajectory.angleDeg}deg`,
              '--ss-dur': `${SHOOTING_STAR_DURATION_MS}ms`,
            } as React.CSSProperties
          }
          className="absolute animate-shooting-star"
        >
          {/* Tapered Luminous Tail */}
          <div
            style={{
              background: `linear-gradient(90deg, rgba(255,255,255,0) 0%, ${palette.tailMid} 42%, ${palette.tailStart} 84%, ${palette.headCore} 100%)`,
              boxShadow: `0 0 10px ${palette.tailMid}`,
            }}
            className="w-full h-full rounded-full"
          />
          {/* Leading Meteor Core & Subtle Halo */}
          <div
            style={{
              right: '-3px',
              top: '50%',
              transform: 'translateY(-50%)',
              backgroundColor: palette.headCore,
              boxShadow: `0 0 10px 3px ${palette.headGlow}, 0 0 22px 5px ${palette.tailMid}`,
            }}
            className="absolute w-[6px] h-[6px] rounded-full"
          />
        </div>
      )}
    </div>
  );
};
