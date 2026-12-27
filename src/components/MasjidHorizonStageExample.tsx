import React, { useMemo } from 'react';
import { MasjidHorizonBackground } from './MasjidHorizonBackground';
import { ShootingStarOverlay } from './ShootingStarOverlay';
import { DaytimeAirplaneOverlay } from './DaytimeAirplaneOverlay';
import {
  getMasjidHorizonSpec,
  resolveMasjidHorizonVariant,
  type MasjidHorizonPhaseOverride,
} from '../utils/masjidHorizonTheme';
import { resolveShootingStarState } from '../utils/shootingStar';
import { resolveDaytimeAirplaneState } from '../utils/daytimeAirplane';

export interface MasjidHorizonStageExampleProps {
  nextPrayerEn: string;
  activePrayerEn?: string;
  currentPrayerIndex: number;
  isFriday?: boolean;
  phaseOverride?: MasjidHorizonPhaseOverride;
  isCountdown?: boolean;
  isActiveNamaz?: boolean;
  paused?: boolean;
  weatherCondition?: 'clear' | 'cloudy' | 'mist' | 'rain' | 'storm' | 'snow';
  children?: React.ReactNode;
}

export const MasjidHorizonStageExample: React.FC<MasjidHorizonStageExampleProps> = ({
  nextPrayerEn,
  activePrayerEn,
  currentPrayerIndex,
  isFriday = false,
  phaseOverride = 'auto',
  isCountdown = false,
  isActiveNamaz = false,
  paused = false,
  weatherCondition = 'clear',
  children,
}) => {
  const variant = useMemo(
    () =>
      resolveMasjidHorizonVariant({
        nextPrayerEn,
        isFriday,
        override: phaseOverride,
      }),
    [nextPrayerEn, isFriday, phaseOverride]
  );

  const spec = useMemo(() => getMasjidHorizonSpec(variant), [variant]);

  const shootingStarState = useMemo(
    () =>
      resolveShootingStarState({
        bgMode: 'masjid_horizon',
        resolvedThemeId: 'masjid_horizon',
        horizonVariant: variant,
        horizonPhaseOverride: phaseOverride,
        currentPrayerIndex,
        activePrayerEn,
        weatherCondition,
      }),
    [variant, phaseOverride, currentPrayerIndex, activePrayerEn, weatherCondition]
  );

  const daytimeAirplaneState = useMemo(
    () =>
      resolveDaytimeAirplaneState({
        bgMode: 'masjid_horizon',
        resolvedThemeId: 'masjid_horizon',
        horizonVariant: variant,
        horizonPhaseOverride: phaseOverride,
        currentPrayerIndex,
        activePrayerEn,
        weatherCondition,
      }),
    [variant, phaseOverride, currentPrayerIndex, activePrayerEn, weatherCondition]
  );

  // Regular glass card styling for Dashboard / Countdown / Active Namaz
  const cardBgStyle: React.CSSProperties = {
    backgroundImage: spec.glassBackground,
    borderColor: spec.edgeBorder,
    backdropFilter: 'blur(8px) saturate(150%)',
    WebkitBackdropFilter: 'blur(8px) saturate(150%)',
    boxShadow: '0 10px 26px rgba(0, 0, 12, 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.16)',
  };

  // Highlighted "Next / Agli" card with darker-from-center contrast scrim
  const nextCardBgStyle: React.CSSProperties = {
    backgroundImage: spec.highlightBackground,
    borderColor: spec.highlightBorder,
    boxShadow: spec.highlightShadow,
    backdropFilter: 'blur(8px) saturate(160%)',
    WebkitBackdropFilter: 'blur(8px) saturate(160%)',
  };

  return (
    <div
      className="relative w-[960px] h-[540px] overflow-hidden select-none"
      data-horizon-card-bg={cardBgStyle.backgroundImage}
      data-horizon-next-bg={nextCardBgStyle.backgroundImage}
    >
      {/* z-0: Dynamic 5-phase SVG horizon scene */}
      <MasjidHorizonBackground spec={spec} />

      {/* z-[2]: Countdown backdrop blur sits BELOW sky overlays so stars & planes stay sharp */}
      <div
        style={{
          backdropFilter: isCountdown ? 'blur(12px) saturate(135%)' : 'none',
          WebkitBackdropFilter: isCountdown ? 'blur(12px) saturate(135%)' : 'none',
          opacity: isCountdown ? 1 : 0,
        }}
        className="w-full h-full absolute inset-0 z-[2] pointer-events-none bg-gradient-to-br from-[#071812]/45 via-[#030A07]/35 to-[#071812]/50 transition-opacity duration-500"
      />

      {/* z-[3]: Crisp falling star (Isha & Fajr, repeats after 45s) and single plane (Dhuhr & Asr, repeats after 45s) */}
      <ShootingStarOverlay
        enabled={shootingStarState.enabled}
        phase={shootingStarState.phase}
        paused={paused}
      />

      <DaytimeAirplaneOverlay
        enabled={daytimeAirplaneState.enabled}
        phase={daytimeAirplaneState.phase}
        paused={paused}
        yOffset={isActiveNamaz ? -35 : 0}
      />

      {/* z-20: Foreground dashboard, countdown, or active namaz cards */}
      <div className="relative z-20 w-full h-full">{children}</div>
    </div>
  );
};
