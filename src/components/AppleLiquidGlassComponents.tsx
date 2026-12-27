import React, { useEffect, useId, useRef } from 'react';
import {
  computeAscendingCountdownProgress,
  type AppleLiquidGlassTheme,
  type AppleWatchDialStyle,
} from '../themes/appleThemes';
import { isAndroidTvWebViewRuntime } from '../utils/marqueeScrollLogic';
import { createTvAnimationLoop } from '../utils/tvAnimationEngine';
import { CometTrailProgressRing } from './CometTrailProgressRing';
import { LiquidHorizonDialEffect } from './LiquidHorizonDialEffect';
import { resolveLiquidCountdownLabelPalette } from '../utils/countdownLabelPalette';
import type { Theme5DayPhase } from '../utils/theme5DynamicGlass';

/**
 * Apple tvOS 26 / visionOS Liquid Glass UI components exclusively for Themes-3.
 * All measurements are density-scaled 1:2 from the 1920x1080 Full HD specification onto the 960x540 DP TV canvas.
 */

export const APPLE_LIQUID_GLASS_FILTER = 'blur(24px) saturate(180%)';

const HOUR_NUMERALS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] as const;

function parseColorToRgb(color: string): [number, number, number] | null {
  const trimmed = color.trim();
  if (trimmed.startsWith('#')) {
    const hex = trimmed.slice(1);
    if (hex.length === 3) {
      return [
        parseInt(hex[0] + hex[0], 16),
        parseInt(hex[1] + hex[1], 16),
        parseInt(hex[2] + hex[2], 16),
      ];
    }
    if (hex.length >= 6) {
      return [
        parseInt(hex.slice(0, 2), 16),
        parseInt(hex.slice(2, 4), 16),
        parseInt(hex.slice(4, 6), 16),
      ];
    }
  }
  const match = trimmed.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i);
  if (match) {
    return [Number(match[1]), Number(match[2]), Number(match[3])];
  }
  return null;
}

function buildOpaqueTintedColor(
  accentColor: string,
  baseColor: string,
  accentWeight: number
): string {
  const a = parseColorToRgb(accentColor);
  const b = parseColorToRgb(baseColor);
  if (!a || !b) return baseColor;
  const w = Math.max(0, Math.min(1, accentWeight));
  const r = Math.round(a[0] * w + b[0] * (1 - w));
  const g = Math.round(a[1] * w + b[1] * (1 - w));
  const bl = Math.round(a[2] * w + b[2] * (1 - w));
  return `rgb(${r}, ${g}, ${bl})`;
}

interface AppleLiquidWatchDialProps {
  date: Date;
  dialStyle: AppleWatchDialStyle;
  size?: number;
  animateSweep?: boolean;
}

const AppleLiquidWatchStaticFace = React.memo(function AppleLiquidWatchStaticFace({
  uid,
  isIvory,
}: {
  uid: string;
  isIvory: boolean;
}) {
  const dialGradInner = isIvory ? '#FDFCF8' : '#1B222C';
  const dialGradMid = isIvory ? '#F3EFE6' : '#10151D';
  const dialGradOuter = isIvory ? '#E4DDD0' : '#080B10';
  const rimStroke = isIvory ? 'rgba(15, 23, 42, 0.16)' : 'rgba(255, 255, 255, 0.18)';
  const innerRingStroke = isIvory ? 'rgba(15, 23, 42, 0.08)' : 'rgba(255, 255, 255, 0.08)';
  const numeralColor = isIvory ? '#181C24' : '#F4F7FA';
  const majorTickColor = isIvory ? '#1F2937' : 'rgba(248, 250, 252, 0.88)';
  const minorTickColor = isIvory ? 'rgba(15, 23, 42, 0.28)' : 'rgba(255, 255, 255, 0.25)';

  return (
    <>
      <defs>
        <radialGradient id={`dial-bg-${uid}`} cx="38%" cy="30%" r="72%">
          <stop offset="0%" stopColor={dialGradInner} />
          <stop offset="62%" stopColor={dialGradMid} />
          <stop offset="100%" stopColor={dialGradOuter} />
        </radialGradient>
        <linearGradient id={`dial-glint-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={isIvory ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.22)'} />
          <stop offset="45%" stopColor="rgba(255,255,255,0.02)" />
          <stop offset="100%" stopColor="rgba(0,0,0,0.12)" />
        </linearGradient>
      </defs>

      {/* Outer circular watch face */}
      <circle cx="100" cy="100" r="97" fill={`url(#dial-bg-${uid})`} stroke={rimStroke} strokeWidth="2" />
      <circle cx="100" cy="100" r="93" fill={`url(#dial-glint-${uid})`} stroke={innerRingStroke} strokeWidth="1" />

      {/* 60 Precision Minute & Hour Indices */}
      {Array.from({ length: 60 }, (_, idx) => {
        const isMajor = idx % 5 === 0;
        const angle = idx * 6;
        return (
          <line
            key={idx}
            x1="100"
            y1={isMajor ? 9 : 11}
            x2="100"
            y2={isMajor ? 18.5 : 15}
            stroke={isMajor ? majorTickColor : minorTickColor}
            strokeWidth={isMajor ? 2.4 : 1.1}
            strokeLinecap="round"
            transform={`rotate(${angle} 100 100)`}
          />
        );
      })}

      {/* Crisp Horological Numerals */}
      {HOUR_NUMERALS.map((num, idx) => {
        const rad = ((idx * 30 - 90) * Math.PI) / 180;
        const r = 71;
        const x = 100 + r * Math.cos(rad);
        const y = 100 + r * Math.sin(rad);
        const isCardinal = num === 12 || num === 3 || num === 6 || num === 9;
        return (
          <text
            key={num}
            x={x}
            y={y}
            textAnchor="middle"
            dominantBaseline="central"
            fill={numeralColor}
            fontSize={isCardinal ? '17.5' : '15'}
            fontWeight={isCardinal ? '800' : '700'}
            fontFamily="system-ui, -apple-system, sans-serif"
          >
            {num}
          </text>
        );
      })}
    </>
  );
});

export const AppleLiquidWatchDial: React.FC<AppleLiquidWatchDialProps> = React.memo(
  ({ date, dialStyle, size = 160, animateSweep = true }) => {
    const uid = useId().replace(/:/g, '');
    const secondHandRef = useRef<SVGGElement | null>(null);
    const isIvory = dialStyle === 'meridian-ivory';

    const hours = date.getHours();
    const minutes = date.getMinutes();
    const seconds = date.getSeconds();
    const ms = date.getMilliseconds();

    const hourAngle = ((hours % 12) + minutes / 60 + seconds / 3600) * 30;
    const minuteAngle = (minutes + seconds / 60) * 6;
    const initialSecondAngle = (seconds + ms / 1000) * 6;
    const ampm = hours >= 12 ? 'PM' : 'AM';

    const anchorRef = useRef<{ baseSecFloat: number; basePerfMs: number }>({
      baseSecFloat: seconds + ms / 1000,
      basePerfMs: typeof performance !== 'undefined' ? performance.now() : 0,
    });
    anchorRef.current.baseSecFloat = seconds + ms / 1000;
    anchorRef.current.basePerfMs = typeof performance !== 'undefined' ? performance.now() : 0;

    // Zero-teardown GPU-composited sweeping amber-orange second hand via unified createTvAnimationLoop
    useEffect(() => {
      if (!animateSweep) return;
      const loop = createTvAnimationLoop({
        getMinFrameMs: (p) => p.watchSweepMinFrameMs,
        onFrame: ({ nowMs }) => {
          const el = secondHandRef.current;
          if (el) {
            const anchor = anchorRef.current;
            const elapsedSec = Math.max(0, (nowMs - anchor.basePerfMs) / 1000);
            const sweepAngle = (((anchor.baseSecFloat + elapsedSec) % 60) * 6);
            el.style.transform = `rotate(${sweepAngle.toFixed(2)}deg)`;
          }
        },
      });
      loop.start();
      return () => loop.stop();
    }, [animateSweep]);

    const handPrimary = isIvory ? '#111827' : '#F8FAFC';
    const handFillCenter = isIvory ? '#374151' : '#CBD5E1';
    const ampmBg = isIvory ? 'rgba(15, 23, 42, 0.08)' : 'rgba(255, 255, 255, 0.09)';
    const ampmText = isIvory ? '#374151' : '#D1D5DB';
    const sweepColor = '#FF7A00';

    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 200 200"
        role="img"
        aria-label={isIvory ? 'Meridian Ivory Analog Watch' : 'Apple Smoked Analog Watch'}
        data-testid="tv-apple-watch-dial"
        data-dial-style={dialStyle}
        className="shrink-0 block select-none"
      >
        <AppleLiquidWatchStaticFace uid={uid} isIvory={isIvory} />

        {/* AM/PM Indicator Pill at 6 o'clock */}
        <rect x="85.5" y="131" width="29" height="15" rx="7.5" fill={ampmBg} />
        <text
          x="100"
          y="139"
          textAnchor="middle"
          dominantBaseline="central"
          fill={ampmText}
          fontSize="8.8"
          fontWeight="800"
          letterSpacing="0.06em"
          fontFamily="system-ui, -apple-system, sans-serif"
        >
          {ampm}
        </text>

        {/* Hour Hand (GPU-composited transform) */}
        <g style={{ transformOrigin: '100px 100px', transform: `rotate(${hourAngle.toFixed(2)}deg)` }}>
          <line x1="100" y1="100" x2="100" y2="54" stroke={handPrimary} strokeWidth="5.4" strokeLinecap="round" />
          <line x1="100" y1="90" x2="100" y2="57" stroke={handFillCenter} strokeWidth="2.1" strokeLinecap="round" />
        </g>

        {/* Minute Hand (GPU-composited transform) */}
        <g style={{ transformOrigin: '100px 100px', transform: `rotate(${minuteAngle.toFixed(2)}deg)` }}>
          <line x1="100" y1="100" x2="100" y2="32" stroke={handPrimary} strokeWidth="3.8" strokeLinecap="round" />
          <line x1="100" y1="90" x2="100" y2="36" stroke={handFillCenter} strokeWidth="1.4" strokeLinecap="round" />
        </g>

        {/* Smooth Sweeping Amber-Orange Second Hand (GPU-composited transform, zero SVG attr thrash) */}
        <g
          ref={secondHandRef}
          style={{
            transformOrigin: '100px 100px',
            transform: `rotate(${initialSecondAngle.toFixed(2)}deg)`,
            willChange: animateSweep ? 'transform' : undefined,
          }}
        >
          <line x1="100" y1="118" x2="100" y2="23" stroke={sweepColor} strokeWidth="1.9" strokeLinecap="round" />
          <circle cx="100" cy="100" r="4.6" fill={sweepColor} />
          <circle cx="100" cy="100" r="1.9" fill={isIvory ? '#FFFFFF' : '#0B0D10'} />
        </g>
      </svg>
    );
  }
);

AppleLiquidWatchDial.displayName = 'AppleLiquidWatchDial';

interface AppleLiquidCenterCapsuleProps {
  theme: AppleLiquidGlassTheme;
  dialStyle: AppleWatchDialStyle;
  date: Date;
  prayerName: string;
  eventTypeLabel: string;
  targetTime: string;
  targetPeriod: string;
  countdownHMS: string;
  isEn: boolean;
}

export const AppleLiquidCenterCapsule: React.FC<AppleLiquidCenterCapsuleProps> = React.memo(
  ({
    theme,
    dialStyle,
    date,
    prayerName,
    eventTypeLabel,
    targetTime,
    targetPeriod,
    countdownHMS,
    isEn,
  }) => {
    const isLight = Boolean(theme.isLight);
    const mutedText = isLight ? 'rgba(17, 24, 39, 0.66)' : 'rgba(248, 250, 252, 0.72)';

    return (
      <div
        data-testid="tv-liquid-center-capsule"
        data-weather-surface="liquid-capsule"
        data-weather-surface-id="liquid-center-capsule"
        data-weather-shape="stadium-left"
        style={{
          width: '510px',
          height: '184px',
          marginTop: '13px',
          marginBottom: '13px',
          borderTopLeftRadius: '92px',
          borderBottomLeftRadius: '92px',
          borderTopRightRadius: '19px',
          borderBottomRightRadius: '19px',
          backgroundColor: theme.centerBg,
          backgroundImage: isLight
            ? 'linear-gradient(155deg, rgba(255, 255, 255, 0.72) 0%, rgba(255, 255, 255, 0.14) 48%, rgba(15, 23, 42, 0.03) 100%)'
            : 'linear-gradient(155deg, rgba(255, 255, 255, 0.085) 0%, rgba(255, 255, 255, 0.015) 44%, rgba(0, 0, 0, 0.16) 100%)',
          borderColor: theme.centerBorder,
          borderStyle: 'solid',
          borderWidth: '1.5px',
          ...(isAndroidTvWebViewRuntime()
            ? {}
            : {
                backdropFilter: APPLE_LIQUID_GLASS_FILTER,
                WebkitBackdropFilter: APPLE_LIQUID_GLASS_FILTER,
              }),
          boxShadow: isLight
            ? '0 16px 36px -6px rgba(15, 23, 42, 0.14), 0 4px 12px rgba(15, 23, 42, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.96), inset 0 -1px 0 rgba(15, 23, 42, 0.06)'
            : '0 18px 42px -6px rgba(0, 0, 0, 0.54), 0 4px 14px rgba(0, 0, 0, 0.34), inset 0 1px 0 rgba(255, 255, 255, 0.18), inset 0 -1px 0 rgba(0, 0, 0, 0.28)',
        }}
        className="shrink-0 relative flex items-center overflow-hidden px-[10px]"
      >
        {/* Left: Embedded Circular Watch Dial inside the Stadium End */}
        <div className="shrink-0 flex items-center justify-center">
          <AppleLiquidWatchDial date={date} dialStyle={dialStyle} size={166} animateSweep />
        </div>

        {/* Thin Vertical Gradient Divider Line separating Watch Dial and Countdown Panel */}
        <div
          data-testid="tv-liquid-capsule-divider"
          aria-hidden="true"
          style={{
            width: '1px',
            height: '126px',
            marginLeft: '11px',
            marginRight: '8px',
            opacity: 0.34,
            background: `linear-gradient(180deg, transparent 0%, ${theme.centerBorder} 28%, ${theme.centerBorder} 72%, transparent 100%)`,
          }}
          className="shrink-0 rounded-full"
        />

        {/* Right: Next Prayer Countdown Panel */}
        <div className="flex-1 min-w-0 flex flex-col items-center justify-center text-center pr-1.5">
          {/* Row 1: Crescent + Prayer Name (in accentGold) + Jama'at/Athan Pill Badge */}
          <div className="flex items-center justify-center gap-2 max-w-full">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
              <path
                d="M19.2 14.8A7.8 7.8 0 0 1 9.2 4.8a8.2 8.2 0 1 0 10 10Z"
                fill={theme.accentGold}
              />
              <circle cx="17.5" cy="6.5" r="1.45" fill={theme.accentGold} />
            </svg>
            <span
              style={{
                fontSize: isEn ? '23px' : '28px',
                lineHeight: isEn ? '25px' : '30px',
                color: theme.accentGold,
                textShadow: isLight ? 'none' : '0 2px 14px rgba(0, 0, 0, 0.35)',
              }}
              className="font-extrabold tracking-tight whitespace-nowrap"
            >
              {prayerName}
            </span>
            <span
              data-testid="tv-center-prayer-badge"
              style={{
                color: theme.accentGold,
                backgroundColor: isLight ? 'rgba(180, 83, 9, 0.10)' : 'rgba(255, 255, 255, 0.06)',
                borderColor: theme.centerBorder,
              }}
              className="px-2.5 py-[3px] rounded-full border text-[11px] leading-[13px] font-bold tracking-wide uppercase whitespace-nowrap shrink-0"
            >
              {eventTypeLabel}
            </span>
          </div>

          {/* Row 2: Target Prayer Time */}
          <div
            style={{ color: theme.textMain, height: '21px' }}
            className="mt-1 flex items-baseline justify-center leading-none overflow-visible"
          >
            <span
              style={{
                color: theme.textMain,
                transform: 'translate3d(0, 5px, 0)',
              }}
              className="font-bold text-[26px] leading-none android-num tracking-tight"
            >
              {targetTime}
            </span>
            <span
              style={{
                color: mutedText,
                transform: 'translate3d(0, 5px, 0)',
              }}
              className="text-[15px] leading-none font-semibold ml-1.5 uppercase tracking-wide"
            >
              {targetPeriod}
            </span>
          </div>

          {/* Row 3: Extra-Large Tabular Countdown Digits */}
          <div
            data-testid="tv-center-countdown-digits"
            style={{
              fontSize: '58px',
              lineHeight: '1.14',
              paddingTop: '4px',
              paddingBottom: '2px',
              letterSpacing: '-0.03em',
              color: theme.accentGold,
              textShadow: isLight ? 'none' : '0 4px 22px rgba(0, 0, 0, 0.45)',
              overflow: 'visible',
              contain: 'layout style',
              transform: 'translate3d(0, 7px, 0)',
            }}
            className="mt-0.5 w-full text-center font-black android-num whitespace-nowrap"
          >
            {countdownHMS}
          </div>
        </div>
      </div>
    );
  }
);

AppleLiquidCenterCapsule.displayName = 'AppleLiquidCenterCapsule';

interface AppleLiquidCountdownTakeoverProps {
  theme: AppleLiquidGlassTheme;
  masjidName: string;
  gregText: string;
  hijriText: string;
  hijriColor?: string;
  progressRingColor?: string;
  progressRingEndColor?: string;
  sunriseText: string;
  sunsetText: string;
  weatherIcon: string;
  tempC: number;
  sunriseIconNode: React.ReactNode;
  sunsetIconNode: React.ReactNode;
  prayerLine1: string;
  prayerLine2: string;
  inWord: string;
  ramadanBadgeTime?: string | null;
  ramadanBadgeEmoji?: string;
  ramadanRozaLabel?: string | null;
  ramadanSecondaryLabel?: string | null;
  countdownType: string;
  secondsRemaining: number;
  spanSeconds: number;
  active: boolean;
  localTimeStr: string;
  weatherCondition?: string | null;
  theme5Phase?: Theme5DayPhase | null;
}

export const AppleLiquidCountdownTakeover: React.FC<AppleLiquidCountdownTakeoverProps> = React.memo(
  ({
    theme,
    masjidName,
    gregText,
    hijriText,
    hijriColor,
    progressRingColor,
    progressRingEndColor,
    sunriseText,
    sunsetText,
    weatherIcon,
    tempC,
    sunriseIconNode,
    sunsetIconNode,
    prayerLine1,
    prayerLine2,
    inWord,
    ramadanBadgeTime,
    ramadanBadgeEmoji,
    ramadanRozaLabel,
    ramadanSecondaryLabel,
    countdownType,
    secondsRemaining,
    spanSeconds,
    active,
    localTimeStr,
    weatherCondition,
    theme5Phase,
  }) => {
    const isLight = Boolean(theme.isLight);
    const mutedText = isLight ? 'rgba(17, 24, 39, 0.66)' : 'rgba(248, 250, 252, 0.72)';
    const labelPalette = resolveLiquidCountdownLabelPalette(theme, theme5Phase);

    const clampedCd = Math.max(0, Math.floor(secondsRemaining));
    const isHoursCd = clampedCd >= 3600;
    const primaryDigits = String(
      isHoursCd ? Math.floor(clampedCd / 3600) : Math.floor(clampedCd / 60)
    ).padStart(2, '0');
    const secondaryDigits = String(
      isHoursCd ? Math.floor((clampedCd % 3600) / 60) : clampedCd % 60
    ).padStart(2, '0');
    const primaryUnit = isHoursCd ? 'HR' : 'MIN';
    const secondaryUnit = isHoursCd ? 'MIN' : 'SEC';

    const isFinalMin = active && clampedCd <= 60;
    const ringColor = isFinalMin ? '#FB7185' : progressRingColor || theme.accentGold;
    const ringEndColor = isFinalMin ? undefined : progressRingEndColor;
    // Ascending progress ratio: 0% at countdown start -> 100% as countdown reaches 00:00
    const progressRatio = computeAscendingCountdownProgress(clampedCd, spanSeconds);
    const progressPctRounded = Math.round(progressRatio * 100);

    // 920x920 logical ring specification scaled 1:2 to 452x452px on our 960x540 DP canvas
    const strokeWidth = 24;
    const radius = 408;

    const pillStyle: React.CSSProperties = {
      height: '36px',
      borderRadius: '10px',
      backgroundColor: theme.cardBg,
      backgroundImage: isLight
        ? 'linear-gradient(180deg, rgba(255,255,255,0.75) 0%, rgba(255,255,255,0.15) 100%)'
        : 'linear-gradient(180deg, rgba(255,255,255,0.07) 0%, rgba(255,255,255,0.0) 100%)',
      borderColor: theme.cardBorder,
      borderStyle: 'solid',
      borderWidth: '1px',
      color: theme.textMain,
      boxShadow: isLight
        ? '0 6px 16px rgba(15, 23, 42, 0.08), inset 0 1px 0 rgba(255,255,255,0.90)'
        : '0 8px 20px rgba(0, 0, 0, 0.34), inset 0 1px 0 rgba(255,255,255,0.14)',
      overflow: 'hidden',
    };

    return (
      <>
        {/* Whisper-soft Architectural Minaret Silhouette Watermark (echoing Gemini reference depth) */}
        <svg
          viewBox="0 0 960 540"
          aria-hidden="true"
          className="absolute inset-0 w-full h-full pointer-events-none z-[6]"
          style={{ opacity: isLight ? 0.045 : 0.06 }}
        >
          {/* Left subtle minaret */}
          <path
            d="M148 540 L148 314 L144 314 L156 296 L168 314 L164 314 L164 540 Z"
            fill={isLight ? '#0F172A' : '#FFFFFF'}
          />
          {/* Right subtle minaret */}
          <path
            d="M796 540 L796 314 L792 314 L804 296 L816 314 L812 314 L812 540 Z"
            fill={isLight ? '#0F172A' : '#FFFFFF'}
          />
          {/* Subtle floating ambient bokeh orbs */}
          <circle cx="206" cy="282" r="10" fill={theme.accentGold} opacity="0.7" />
          <circle cx="748" cy="276" r="11" fill={theme.accentGold} opacity="0.6" />
          <circle cx="255" cy="355" r="6" fill={theme.accentEmerald} opacity="0.55" />
        </svg>

        {/* Top Header Bar */}
        <div className="relative z-20 flex items-center justify-between shrink-0 h-[48px]">
          <div className="flex items-center gap-[11px]">
            <img
              src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"
              
              alt="Logo"
              decoding="sync"
              loading="eager"
              className="h-[58px] w-auto aspect-[0.827] object-contain"
            />
            <div className="flex flex-col text-left">
              <h1 style={{ fontSize: '18px', color: theme.textMain }} className="font-bold truncate max-w-[440px]">
                {masjidName}
              </h1>
              <div className="flex items-center gap-[7px] text-[13px] font-semibold whitespace-nowrap">
                <span style={{ color: mutedText }}>{gregText}</span>
                <span data-tv-hijri-accent="true" style={{ color: hijriColor || theme.accentGold }} aria-hidden="true">•</span>
                <span data-tv-hijri-accent="true" style={{ color: hijriColor || theme.accentGold }} className="font-semibold">
                  {hijriText}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-[8px]">
            <div
              data-weather-surface="header-pill"
              data-weather-surface-id="countdown-liquid-sunrise"
              style={{ minWidth: '104px', ...pillStyle }}
              className="px-2.5 flex items-center justify-center gap-2"
            >
              {sunriseIconNode}
              <span className="android-num font-bold text-[16px] leading-none whitespace-nowrap">
                {sunriseText}
              </span>
            </div>
            <div
              data-weather-surface="header-pill"
              data-weather-surface-id="countdown-liquid-sunset"
              style={{ minWidth: '104px', ...pillStyle }}
              className="px-2.5 flex items-center justify-center gap-2"
            >
              {sunsetIconNode}
              <span className="android-num font-bold text-[16px] leading-none whitespace-nowrap">
                {sunsetText}
              </span>
            </div>
            <div
              data-weather-surface="header-pill"
              data-weather-surface-id="countdown-liquid-weather"
              style={{ minWidth: '96px', ...pillStyle }}
              className="px-2.5 flex items-center justify-center gap-1.5"
            >
              <span className="text-[19px] leading-none shrink-0">{weatherIcon}</span>
              <span className="android-num font-bold text-[16px] leading-none whitespace-nowrap">
                {tempC}°C
              </span>
            </div>
          </div>
        </div>

        {/* Center Stage: Left-Centre Stacked Label (matching Theme 1) + Centered 920-scaled Liquid Glass Circle + Bottom-Left 12h Clock */}
        <div
          data-testid="tv-liquid-countdown-takeover"
          className="relative z-20 flex-1 flex items-center justify-center min-h-0"
        >
          {/* Left-Centre Stacked Label: refined 3-tier theme-aware hierarchy */}
          <div
            style={{ top: 'calc(50% - 14px)' }}
            className="absolute left-[26px] -translate-y-1/2 flex flex-col items-start text-left max-w-[232px]"
            data-testid="tv-countdown-label"
            data-countdown-kind={countdownType}
          >
            <div
              data-tv-countdown-accent="true"
              style={{
                fontSize: prayerLine1.length > 10 ? '26px' : '40px',
                lineHeight: prayerLine1.length > 10 ? '1.18' : '1.16',
                letterSpacing: /^[A-Za-z0-9\s&]+$/.test(prayerLine1) ? '0.04em' : '0.01em',
                color: labelPalette.prayerNameColor,
                textShadow: labelPalette.primaryShadow,
              }}
              className="font-black"
            >
              {prayerLine1}
            </div>
            <div
              data-tv-countdown-accent="true"
              style={{
                fontSize: /^[A-Za-z0-9\s]+$/.test(prayerLine2) ? '23px' : '27px',
                lineHeight: '1.22',
                letterSpacing: /^[A-Za-z0-9\s]+$/.test(prayerLine2) ? '0.10em' : '0.02em',
                color: labelPalette.prayerKindColor,
                textShadow: labelPalette.primaryShadow,
              }}
              className="font-extrabold mt-1"
            >
              {prayerLine2}
            </div>
            <div className="flex items-center gap-2.5 mt-2">
              <span
                data-tv-countdown-accent="true"
                style={{
                  fontSize: inWord.length > 5 ? '20px' : '22px',
                  lineHeight: '1.28',
                  letterSpacing: /^[A-Za-z0-9\s]+$/.test(inWord) ? '0.15em' : '0.015em',
                  color: labelPalette.leadInColor,
                  textShadow: labelPalette.secondaryShadow,
                }}
                className="font-extrabold whitespace-nowrap"
              >
                {inWord}
              </span>
              <span className="relative flex items-center justify-center w-3.5 h-3.5 shrink-0">
                <span
                  style={{ backgroundColor: labelPalette.dotColor, opacity: 0.34 }}
                  className={`absolute inset-0 rounded-full ${active ? 'animate-jamaat-halo' : ''}`}
                />
                <span
                  data-testid="tv-liquid-countdown-emerald-dot"
                  style={{
                    backgroundColor: labelPalette.dotColor,
                    boxShadow: `0 0 11px ${labelPalette.dotGlow}`,
                  }}
                  className={`relative w-2 h-2 rounded-full ${active ? 'animate-jamaat-dot' : ''}`}
                />
              </span>
            </div>

            {/* Graceful Fading Theme-Accent Hairline Rule directly underneath */}
            <div
              style={{
                background: labelPalette.ruleGradient,
                opacity: 0.9,
              }}
              className="mt-2.5 w-[152px] h-[2px] rounded-full"
            />

            {ramadanBadgeTime && (
              <div className="mt-2.5 flex flex-col gap-1">
                <div
                  data-weather-surface="header-pill"
                  data-weather-surface-id="countdown-liquid-ramadan-badge"
                  style={{
                    borderRadius: '9px',
                    backgroundColor: theme.cardBg,
                    borderColor: theme.centerBorder,
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 border w-fit"
                >
                  <span className="text-[12px] leading-none">{ramadanBadgeEmoji || '🌙'}</span>
                  <span style={{ color: theme.accentGold }} className="font-extrabold text-[13px] android-num">
                    {ramadanBadgeTime}
                  </span>
                </div>
                {ramadanRozaLabel && (
                  <span style={{ color: theme.accentEmerald }} className="text-[12px] font-bold tracking-wide">
                    {ramadanRozaLabel}
                  </span>
                )}
                {ramadanSecondaryLabel && (
                  <span style={{ color: mutedText }} className="text-[11.5px] font-semibold">
                    {ramadanSecondaryLabel}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Dead-Center Liquid Glass Circle (920x920 scaled 1:2 to 452x452px) with 3D Depth, SVG Ring (strokeWidth="24") & Glowing Tip Knob */}
          <div
            data-testid="tv-liquid-countdown-circle"
            data-weather-surface="countdown-card"
            data-weather-shape="circle"
            data-weather-surface-id="countdown-liquid-dial"
            data-progress-direction="ascending"
            data-progress-pct={progressPctRounded}
            style={{
              width: '452px',
              height: '452px',
              backgroundColor: theme.centerBg,
              backgroundImage: isLight
                ? 'radial-gradient(circle at 32% 24%, rgba(255, 255, 255, 0.85) 0%, rgba(255, 255, 255, 0.20) 58%, rgba(15, 23, 42, 0.04) 100%)'
                : 'radial-gradient(circle at 32% 22%, rgba(255, 255, 255, 0.09) 0%, rgba(255, 255, 255, 0.015) 52%, rgba(0, 0, 0, 0.24) 100%)',
              borderColor: theme.centerBorder,
              borderStyle: 'solid',
              borderWidth: '1.5px',
              boxShadow: isLight
                ? '0 26px 64px -8px rgba(15, 23, 42, 0.18), 0 8px 20px rgba(15, 23, 42, 0.08), inset 0 2px 3px rgba(255, 255, 255, 0.96), inset 0 -2px 6px rgba(15, 23, 42, 0.06)'
                : isFinalMin
                ? '0 28px 72px rgba(0, 0, 0, 0.72), 0 0 54px rgba(251, 113, 133, 0.30), inset 0 1.5px 2px rgba(255, 255, 255, 0.20), inset 0 -3px 10px rgba(0, 0, 0, 0.45)'
                : '0 28px 72px rgba(0, 0, 0, 0.68), 0 8px 24px rgba(0, 0, 0, 0.44), inset 0 1.5px 2px rgba(255, 255, 255, 0.18), inset 0 -3px 10px rgba(0, 0, 0, 0.42)',
            }}
            className="relative aspect-square rounded-full flex flex-col items-center justify-center shrink-0 select-none"
          >
            {/* Rain/Storm-only Liquid Horizon Water Effect tucked inside the circular dial */}
            <LiquidHorizonDialEffect
              weatherCondition={weatherCondition}
              secondsRemaining={clampedCd}
              spanSeconds={spanSeconds}
              active={active}
              waterAccentColor={theme.accentEmerald}
              crestHighlightColor={theme.accentGold}
              isLight={isLight}
              isFinalMin={isFinalMin}
              sizePx={452}
              bowlRadiusPx={188}
              className="z-[1]"
            />

            {/* Comet Trail Circular Progress Ring (Theme-2 & Theme-3 exclusive, Canvas 2D sweep gradient + glowing comet head) */}
            <CometTrailProgressRing
              secondsRemaining={clampedCd}
              spanSeconds={spanSeconds}
              accentColor={ringColor}
              accentEndColor={ringEndColor}
              isLight={isLight}
              active={active}
              sizePx={452}
              strokeWidth920={strokeWidth}
              radius920={radius}
            />

            {/* Large Tabular MM:SS Digits (215px @ 1080p -> 108px @ 540dp) */}
            <div
              data-testid="tv-liquid-countdown-digits"
              style={{
                fontSize: '108px',
                lineHeight: '1.06',
                fontWeight: 900,
                letterSpacing: '-0.03em',
                color: theme.textMain,
                textShadow: isLight ? 'none' : '0 8px 28px rgba(0, 0, 0, 0.55)',
                contain: 'layout style',
                transform: 'translateZ(0)',
              }}
              className="relative z-10 flex items-center justify-center android-num"
            >
              <span>{primaryDigits}</span>
              <span
                style={{
                  color: ringColor,
                  fontSize: '92px',
                  lineHeight: 1,
                  margin: '0 4px',
                  transform: 'translateY(-5px)',
                }}
              >
                :
              </span>
              <span>{secondaryDigits}</span>
            </div>

            {/* MIN & SEC Emerald Glass Pills Underneath (matching Gemini reference) */}
            <div style={{ width: '240px', marginTop: '14px' }} className="relative z-10 flex items-center justify-between">
              {[primaryUnit, secondaryUnit].map((unit, uIdx) => (
                <div
                  key={`${unit}-${uIdx}`}
                  style={{
                    borderRadius: '10px',
                    padding: '5px 22px',
                    borderColor: isFinalMin ? 'rgba(251, 113, 133, 0.55)' : theme.activeBorder,
                    borderStyle: 'solid',
                    borderWidth: '1px',
                    backgroundColor: isFinalMin
                      ? 'rgba(159, 18, 57, 0.45)'
                      : theme.activeBg,
                    color: isFinalMin ? '#FECDD3' : theme.accentEmerald,
                    fontWeight: 900,
                    fontSize: '15px',
                    letterSpacing: '0.2em',
                    boxShadow: isLight
                      ? '0 4px 10px rgba(5, 150, 105, 0.10), inset 0 1px 0 rgba(255,255,255,0.75)'
                      : '0 6px 14px rgba(0, 0, 0, 0.28), inset 0 1px 0 rgba(255,255,255,0.10)',
                  }}
                >
                  {unit}
                </div>
              ))}
            </div>
          </div>

          {/* Bottom-Left Live 12-Hour Bold Clock (62px @ 1080p -> 31px @ 540dp) */}
          <div
            style={{
              position: 'absolute',
              bottom: '4px',
              left: '14px',
            }}
            className="flex items-center"
          >
            <span
              data-testid="tv-liquid-countdown-clock"
              style={{
                fontSize: '31px',
                lineHeight: '34px',
                color: theme.textMain,
                textShadow: isLight ? 'none' : '0 4px 16px rgba(0, 0, 0, 0.50)',
              }}
              className="font-extrabold android-num tracking-tight"
            >
              {localTimeStr}
            </span>
          </div>
        </div>
      </>
    );
  }
);

AppleLiquidCountdownTakeover.displayName = 'AppleLiquidCountdownTakeover';

interface AppleLiquidActiveNamazScreenProps {
  theme: AppleLiquidGlassTheme;
  masjidName: string;
  gregText: string;
  hijriText: string;
  hijriColor?: string;
  prayerDisplayTitle: string;
  activeRemainingMMSS: string;
  progressPct: number;
  isActiveNamazScreen: boolean;
  isEn: boolean;
  localTimeStr: string;
}

export const AppleLiquidActiveNamazScreen: React.FC<AppleLiquidActiveNamazScreenProps> = React.memo(
  ({
    theme,
    masjidName,
    gregText,
    hijriText,
    hijriColor,
    prayerDisplayTitle,
    activeRemainingMMSS,
    progressPct,
    isActiveNamazScreen,
    isEn,
    localTimeStr,
  }) => {
    const isLight = Boolean(theme.isLight);
    const mutedText = isLight ? 'rgba(17, 24, 39, 0.66)' : 'rgba(248, 250, 252, 0.72)';

    return (
      <>
        {/* Top Header (clean Masjid Identity & Date — matching Gemini reference) */}
        <div className="relative z-20 flex items-center justify-between shrink-0 h-[48px]">
          <div className="flex items-center gap-[11px]">
            <img
              src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"
              
              alt="Logo"
              decoding="sync"
              loading="eager"
              className="h-[58px] w-auto aspect-[0.827] object-contain"
            />
            <div className="flex flex-col text-left">
              <h1
                style={{ fontSize: '20px', lineHeight: '24px', color: theme.textMain }}
                className="font-bold tracking-tight"
              >
                {masjidName}
              </h1>
              <div className="flex items-center gap-[8px] text-[14px] leading-tight text-left font-semibold whitespace-nowrap">
                <span style={{ color: mutedText }}>{gregText}</span>
                <span data-tv-hijri-accent="true" style={{ color: hijriColor || theme.accentGold }} aria-hidden="true">•</span>
                <span data-tv-hijri-accent="true" style={{ color: hijriColor || theme.accentGold }} className="font-semibold">
                  {hijriText}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Single Full-Width Liquid Glass Sanctuary Frame (rounded-[38px] @ 1080p -> 19px @ 540dp) */}
        <div
          data-testid="tv-active-namaz-card"
          data-liquid-sanctuary="true"
          style={{
            borderRadius: '19px',
            backgroundColor: theme.centerBg,
            backgroundImage: isLight
              ? 'linear-gradient(160deg, rgba(255, 255, 255, 0.72) 0%, rgba(255, 255, 255, 0.16) 46%, rgba(15, 23, 42, 0.03) 100%)'
              : 'linear-gradient(160deg, rgba(255, 255, 255, 0.075) 0%, rgba(255, 255, 255, 0.015) 42%, rgba(0, 0, 0, 0.18) 100%)',
            borderColor: theme.centerBorder,
            borderStyle: 'solid',
            borderWidth: '1px',
            boxShadow: isLight
              ? '0 22px 52px -8px rgba(15, 23, 42, 0.14), 0 6px 18px rgba(15, 23, 42, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.94), inset 0 -1px 0 rgba(15, 23, 42, 0.06)'
              : '0 26px 60px -8px rgba(0, 0, 0, 0.56), 0 8px 20px rgba(0, 0, 0, 0.34), inset 0 1px 0 rgba(255, 255, 255, 0.16), inset 0 -1px 0 rgba(0, 0, 0, 0.30)',
          }}
          className="relative z-20 flex-1 w-full px-8 py-5 mt-2 mb-2 flex flex-col items-center justify-evenly"
        >
          {/* Top Status: जमात जारी है • JAMAAT IN PROGRESS in accentEmerald */}
          <div className="flex items-center gap-2.5">
            <div className="relative flex items-center justify-center w-3 h-3">
              <span
                style={{ backgroundColor: theme.accentEmerald, opacity: 0.34 }}
                className={`absolute inset-0 rounded-full ${isActiveNamazScreen ? 'animate-jamaat-halo' : ''}`}
              />
              <span
                style={{
                  backgroundColor: theme.accentEmerald,
                  boxShadow: `0 0 12px ${theme.accentEmerald}`,
                }}
                className={`relative w-2 h-2 rounded-full ${isActiveNamazScreen ? 'animate-jamaat-dot' : ''}`}
              />
            </div>
            <span
              style={{ color: theme.accentEmerald }}
              className="font-extrabold text-[16px] tracking-[0.12em] uppercase"
            >
              {isEn ? 'JAMAAT IN PROGRESS' : 'जमात जारी है • JAMAAT IN PROGRESS'}
            </span>
          </div>

          {/* Center: Prayer Name in 124px @ 1080p -> 62px @ 540dp accentGold */}
          <div
            data-testid="tv-liquid-active-prayer-name"
            style={{
              fontSize: '62px',
              lineHeight: '66px',
              color: theme.accentGold,
              letterSpacing: '0.01em',
              textShadow: isLight
                ? 'none'
                : '0 6px 26px rgba(0, 0, 0, 0.45), 0 0 32px rgba(245, 197, 24, 0.22)',
            }}
            className="font-black text-center"
          >
            {prayerDisplayTitle}
          </div>

          {/* Two Side-by-Side Solid Reminder Cards with Circular Vector SVG Icon Badges */}
          <div className="w-full max-w-[740px] flex items-center justify-center gap-5 h-[88px]">
            {/* Left: Mobile Silent Reminder in Solid Crimson */}
            <div
              data-testid="tv-liquid-reminder-mobile"
              style={{
                borderRadius: '14px',
                backgroundColor: isLight ? '#FEE2E2' : '#7F1D1D',
                backgroundImage: isLight
                  ? 'linear-gradient(180deg, rgba(255,255,255,0.35) 0%, rgba(220,38,38,0.04) 100%)'
                  : 'linear-gradient(180deg, rgba(255,255,255,0.06) 0%, rgba(0,0,0,0.16) 100%)',
                borderColor: isLight ? '#DC2626' : '#F87171',
                borderStyle: 'solid',
                borderWidth: '1.5px',
                boxShadow: isLight
                  ? '0 10px 22px rgba(220, 38, 38, 0.14), inset 0 1px 0 rgba(255,255,255,0.85)'
                  : '0 14px 28px rgba(0, 0, 0, 0.42), inset 0 1px 0 rgba(255,255,255,0.16)',
              }}
              className="flex-1 h-full px-5 flex items-center gap-3.5"
            >
              <div
                style={{
                  backgroundColor: isLight ? '#FECACA' : '#991B1B',
                  borderColor: isLight ? '#DC2626' : '#FCA5A5',
                }}
                className="w-[42px] h-[42px] rounded-full border flex items-center justify-center shrink-0"
                aria-hidden="true"
              >
                <svg width="21" height="21" viewBox="0 0 24 24" fill="none">
                  <rect
                    x="7"
                    y="3"
                    width="10"
                    height="18"
                    rx="2"
                    stroke={isLight ? '#991B1B' : '#FECACA'}
                    strokeWidth="1.9"
                  />
                  <line
                    x1="4"
                    y1="4"
                    x2="20"
                    y2="20"
                    stroke={isLight ? '#991B1B' : '#FECACA'}
                    strokeWidth="2.1"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
              <span
                style={{ color: isLight ? '#7F1D1D' : '#FFFFFF' }}
                className="font-extrabold text-[19px] leading-snug text-left"
              >
                {isEn
                  ? 'Please switch off or silence mobile phones.'
                  : 'मोबाइल बंद रखें या मोबाइल साइलेंट रखें।'}
              </span>
            </div>

            {/* Right: Straighten Rows Reminder in Solid Theme-Matched Surface */}
            <div
              data-testid="tv-liquid-reminder-rows"
              style={{
                borderRadius: '14px',
                backgroundColor: isLight
                  ? buildOpaqueTintedColor(theme.activeBorder, '#FFFFFF', 0.16)
                  : buildOpaqueTintedColor(theme.activeBorder, '#07140F', 0.44),
                backgroundImage: isLight
                  ? 'linear-gradient(180deg, rgba(255,255,255,0.35) 0%, rgba(0,0,0,0.03) 100%)'
                  : 'linear-gradient(180deg, rgba(255,255,255,0.06) 0%, rgba(0,0,0,0.16) 100%)',
                borderColor: buildOpaqueTintedColor(theme.activeBorder, isLight ? '#FFFFFF' : theme.activeBorder, 1),
                borderStyle: 'solid',
                borderWidth: '1.5px',
                boxShadow: isLight
                  ? '0 10px 22px rgba(5, 150, 105, 0.14), inset 0 1px 0 rgba(255,255,255,0.85)'
                  : '0 14px 28px rgba(0, 0, 0, 0.42), inset 0 1px 0 rgba(255,255,255,0.16)',
              }}
              className="flex-1 h-full px-5 flex items-center gap-3.5"
            >
              <div
                style={{
                  backgroundColor: isLight
                    ? buildOpaqueTintedColor(theme.activeBorder, '#FFFFFF', 0.28)
                    : buildOpaqueTintedColor(theme.activeBorder, '#07140F', 0.58),
                  borderColor: buildOpaqueTintedColor(theme.activeBorder, isLight ? '#FFFFFF' : theme.activeBorder, 1),
                }}
                className="w-[42px] h-[42px] rounded-full border flex items-center justify-center shrink-0"
                aria-hidden="true"
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                  <circle cx="9" cy="8.5" r="3" fill={isLight ? '#047857' : '#D1FAE5'} />
                  <path
                    d="M3.8 18.2c0-2.6 2.3-4.2 5.2-4.2s5.2 1.6 5.2 4.2"
                    fill={isLight ? '#047857' : '#D1FAE5'}
                  />
                  <circle cx="16.2" cy="9.2" r="2.4" fill={isLight ? '#047857' : '#D1FAE5'} opacity="0.82" />
                  <path
                    d="M14.2 18.2c.2-1.8 1.5-3.1 3.4-3.1 1.7 0 2.9 1.1 3.1 3.1"
                    fill={isLight ? '#047857' : '#D1FAE5'}
                    opacity="0.82"
                  />
                </svg>
              </div>
              <span
                style={{ color: theme.textMain }}
                className="font-extrabold text-[19px] leading-snug text-left"
              >
                {isEn
                  ? 'Please straighten and complete the rows.'
                  : 'सफ़ सीधी और मुकम्मल करें।'}
              </span>
            </div>
          </div>

          {/* Bottom: Gradient Progress Bar ON TOP + डैशबोर्ड पर वापस लौट रहे हैं: MM:SS UNDERNEATH (matching Gemini reference) */}
          <div className="flex flex-col items-center gap-2 w-full max-w-[360px]">
            <div
              style={{
                backgroundColor: isLight ? 'rgba(15, 23, 42, 0.12)' : 'rgba(255, 255, 255, 0.14)',
              }}
              className="w-full h-[5px] rounded-full overflow-hidden"
            >
              <div
                style={{
                  width: `${progressPct}%`,
                  background: `linear-gradient(90deg, ${theme.accentEmerald} 0%, ${theme.accentGold} 100%)`,
                }}
                className="h-full rounded-full transition-all duration-500"
              />
            </div>
            <span
              data-testid="tv-liquid-active-returning"
              style={{ color: mutedText }}
              className="text-[12.5px] font-bold tracking-wide android-num"
            >
              {isEn
                ? `Returning to dashboard in: ${activeRemainingMMSS}`
                : `डैशबोर्ड पर वापस लौट रहे हैं: ${activeRemainingMMSS}`}
            </span>
          </div>
        </div>

        {/* Bottom Footer Row: Live Clock Left + Masjid Credit Right (matching Gemini reference) */}
        <div
          data-testid="tv-liquid-active-footer"
          className="relative z-20 flex items-center justify-between shrink-0 h-[22px] px-1"
        >
          <div className="flex items-center gap-1.5">
            <span
              style={{ backgroundColor: mutedText }}
              className="w-2 h-2 rounded-full inline-block opacity-80"
              aria-hidden="true"
            />
            <span
              style={{ color: theme.textMain }}
              className="text-[13px] font-bold android-num tracking-tight"
            >
              {localTimeStr}
            </span>
          </div>
          <div style={{ color: mutedText }} className="text-[11.5px] font-semibold">
            Made with <span className="text-rose-500">♥</span> for {masjidName}.
          </div>
        </div>
      </>
    );
  }
);

AppleLiquidActiveNamazScreen.displayName = 'AppleLiquidActiveNamazScreen';
