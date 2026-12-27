import React, { useMemo } from 'react';
import type { MasjidHorizonSpec, MasjidHorizonVariant } from '../utils/masjidHorizonTheme';
import { resolveHorizonCountdownLabelPalette } from '../utils/countdownLabelPalette';
import { LiquidHorizonDialEffect } from './LiquidHorizonDialEffect';
import { HorizonSmoothProgressRing } from './HorizonSmoothProgressRing';

export interface HorizonCountdownProgressPalette {
  gradientStops: [string, string, string];
  glowColor: string;
  tipCoreColor: string;
  accentColor: string;
  isUrgent: boolean;
}

/**
 * Resolves the countdown progress arc palette according to the active prayer phase
 * (Fajr, Dhuhr, Asr, Maghrib, Isha), switching to the unified final-minute (<= 60s)
 * fiery crimson-orange-gold urgency palette matching all other themes.
 */
export function resolveHorizonCountdownProgressPalette(
  variant: MasjidHorizonVariant,
  isFinalMin: boolean
): HorizonCountdownProgressPalette {
  if (isFinalMin) {
    return {
      gradientStops: ['#F43F5E', '#FB923C', '#FACC15'],
      glowColor: '#FB7185',
      tipCoreColor: '#FACC15',
      accentColor: '#FB7185',
      isUrgent: true,
    };
  }
  switch (variant) {
    case 'fajr':
      return {
        gradientStops: ['#D946EF', '#F472B6', '#FFCF9E'],
        glowColor: '#F472B6',
        tipCoreColor: '#FDE68A',
        accentColor: '#F9A8D4',
        isUrgent: false,
      };
    case 'dhuhr':
      return {
        gradientStops: ['#F59E0B', '#FFD65A', '#FEF08A'],
        glowColor: '#FFD65A',
        tipCoreColor: '#FDE047',
        accentColor: '#FFD65A',
        isUrgent: false,
      };
    case 'asr':
      return {
        gradientStops: ['#EA580C', '#FB923C', '#FDE68A'],
        glowColor: '#FB923C',
        tipCoreColor: '#FDBA74',
        accentColor: '#FDBA74',
        isUrgent: false,
      };
    case 'maghrib':
      return {
        gradientStops: ['#E11D48', '#F5684D', '#FFB888'],
        glowColor: '#F5684D',
        tipCoreColor: '#FDA4AF',
        accentColor: '#FB7185',
        isUrgent: false,
      };
    case 'isha':
    default:
      return {
        gradientStops: ['#0EA5E9', '#38BDF8', '#BAE6FD'],
        glowColor: '#7DD3FC',
        tipCoreColor: '#7DD3FC',
        accentColor: '#7DD3FC',
        isUrgent: false,
      };
  }
}

export interface MasjidHorizonCountdownScreenProps {
  spec: MasjidHorizonSpec;
  masjidName: string;
  gregText: string;
  hijriText: string;
  hijriColor?: string;
  sunriseTime: string;
  sunsetTime: string;
  sunriseIconNode: React.ReactNode;
  sunsetIconNode: React.ReactNode;
  weatherIcon: string;
  tempC: number | string;
  isEn: boolean;
  countdownType: string;
  prayerNameHindi: string;
  prayerNameEn: string;
  /** Optional Ramadan mode fields */
  ramadanKind?: 'SEHRI' | 'IFTAR' | 'IFTAR_MAGHRIB' | null;
  ramadanTargetTime?: string | null;
  ramadanTargetPeriod?: string | null;
  ramadanSecondaryKind?: 'FAJR_ADHAN' | 'MAGHRIB_JAMAAT' | null;
  ramadanSecondaryTime?: string | null;
  ramadanSecondaryPeriod?: string | null;
  ramadanRozaLabel?: string | null;
  secondsRemaining: number;
  spanSeconds: number;
  active: boolean;
  localTimeStr: string;
  /** Active displayed weather condition (activates Liquid Horizon water fill during Rain / Storm) */
  weatherCondition?: string | null;
}

/**
 * Generates a smooth 12-lobe scalloped Islamic rosette path centered at (cx, cy).
 * Matches the signature Masjid Horizon Dynamic countdown medallion silhouette.
 */
export function buildScallopedRosettePath(
  cx: number,
  cy: number,
  baseRadius: number,
  amplitude: number,
  lobes = 12,
  samples = 180
): string {
  const parts: string[] = [];
  for (let i = 0; i < samples; i++) {
    const theta = (i / samples) * Math.PI * 2 - Math.PI / 2;
    const r = baseRadius + amplitude * Math.cos(lobes * (theta + Math.PI / 2));
    const x = cx + r * Math.cos(theta);
    const y = cy + r * Math.sin(theta);
    parts.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`);
  }
  parts.push('Z');
  return parts.join(' ');
}

const DIAL_SIZE = 442;
const DIAL_CENTER = DIAL_SIZE / 2; // 221
const BEZEL_RADIUS = 207;
const ROSETTE_PATH = buildScallopedRosettePath(DIAL_CENTER, DIAL_CENTER, 152, 13.5, 12, 180);

const INTERMEDIATE_HOUR_ANGLES = [30, 60, 120, 150, 210, 240, 300, 330];

export const MasjidHorizonCountdownScreen: React.FC<MasjidHorizonCountdownScreenProps> = React.memo(
  ({
    spec,
    masjidName,
    gregText,
    hijriText,
    hijriColor,
    sunriseTime,
    sunsetTime,
    sunriseIconNode,
    sunsetIconNode,
    weatherIcon,
    tempC,
    isEn,
    countdownType,
    prayerNameHindi,
    prayerNameEn,
    ramadanKind,
    ramadanTargetTime,
    ramadanTargetPeriod,
    ramadanSecondaryKind,
    ramadanSecondaryTime,
    ramadanSecondaryPeriod,
    ramadanRozaLabel,
    secondsRemaining,
    spanSeconds,
    active,
    localTimeStr,
    weatherCondition,
  }) => {
    const accentHex = spec.cardPalette.accentColor;

    const clampedSeconds = Math.max(0, Math.floor(secondsRemaining));
    const isFinalMin = active && clampedSeconds <= 60;
    const progressPalette = useMemo(
      () => resolveHorizonCountdownProgressPalette(spec.variant, isFinalMin),
      [spec.variant, isFinalMin]
    );
    const labelPalette = useMemo(
      () => resolveHorizonCountdownLabelPalette(spec.variant),
      [spec.variant]
    );
    const dialAccent = progressPalette.accentColor;
    const isHours = clampedSeconds >= 3600;
    const primaryDigits = String(
      isHours ? Math.floor(clampedSeconds / 3600) : Math.floor(clampedSeconds / 60)
    ).padStart(2, '0');
    const secondaryDigits = String(
      isHours ? Math.floor((clampedSeconds % 3600) / 60) : clampedSeconds % 60
    ).padStart(2, '0');
    const primaryUnit = isHours ? 'HR' : 'MIN';
    const secondaryUnit = isHours ? 'MIN' : 'SEC';

    const safeSpan = Math.max(1, spanSeconds);
    const rawProgress = active
      ? Math.max(0, Math.min(1, 1 - clampedSeconds / safeSpan))
      : 0.16;
    // Keep a subtle visible starting arc from 12 o'clock so hour markers & bezel read clearly
    const arcProgress = Math.max(0.012, Math.min(1, rawProgress));
    const sweptDeg = arcProgress * 360;

    const headerPillStyle = useMemo<React.CSSProperties>(
      () => ({
        height: '36px',
        borderRadius: '9px',
        backgroundImage: spec.glassBackground,
        border: `1px solid ${spec.edgeBorder}`,
        boxShadow: '0 4px 16px rgba(0, 0, 0, 0.22)',
        color: '#FFFFFF',
        overflow: 'hidden',
      }),
      [spec.glassBackground, spec.edgeBorder]
    );

    const uid = `mh-cd-${spec.variant}`;

    return (
      <div
        data-testid="masjid-horizon-countdown-screen"
        className="relative z-20 flex flex-col justify-between w-full h-full select-none"
      >
        {/* Top Header Bar (Exact match in content, size & position with all other themes) */}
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
              <h1 style={{ fontSize: '18px' }} className="text-white font-bold truncate max-w-[440px]">
                {masjidName}
              </h1>
              <div className="flex items-center gap-[6px] text-[11px] font-semibold">
                <span className="text-[#CFD8D3]">{gregText}</span>
                <span data-tv-hijri-accent="true" style={{ color: hijriColor || accentHex }} className="font-semibold">
                  {hijriText}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-[8px]">
            <div
              data-weather-surface="header-pill"
              data-weather-surface-id="countdown-horizon-sunrise"
              style={{ minWidth: '104px', ...headerPillStyle }}
              className="px-2.5 flex items-center justify-center gap-2"
            >
              {sunriseIconNode}
              <span className="android-num font-bold text-[16px] leading-none whitespace-nowrap">
                {sunriseTime}
              </span>
            </div>
            <div
              data-weather-surface="header-pill"
              data-weather-surface-id="countdown-horizon-sunset"
              style={{ minWidth: '104px', ...headerPillStyle }}
              className="px-2.5 flex items-center justify-center gap-2"
            >
              {sunsetIconNode}
              <span className="android-num font-bold text-[16px] leading-none whitespace-nowrap">
                {sunsetTime}
              </span>
            </div>
            <div
              data-weather-surface="header-pill"
              data-weather-surface-id="countdown-horizon-weather"
              style={{ minWidth: '96px', ...headerPillStyle }}
              className="px-2.5 flex items-center justify-center gap-1.5"
            >
              <span className="text-[19px] leading-none shrink-0">{weatherIcon}</span>
              <span className="android-num font-bold text-[16px] leading-none whitespace-nowrap">
                {tempC}°C
              </span>
            </div>
          </div>
        </div>

        {/* Main Countdown Stage: Standard Left-Centered Prayer Label + Dead-Center Masjid Horizon Scalloped Dial + Bottom-Left Digital Time */}
        <div className="relative z-20 flex-1 flex items-center justify-center min-h-0">
          {/* Left Side Label — Vertically centered at left-[28px], matching all other themes */}
          <div
            style={{ top: 'calc(50% - 14px)' }}
            className="absolute left-[26px] -translate-y-1/2 flex flex-col items-start text-left max-w-[232px]"
            data-testid="tv-countdown-label"
            data-countdown-kind={countdownType}
          >
            {ramadanKind ? (
              <>
                <div
                  data-tv-countdown-accent="true"
                  style={{
                    fontSize: ramadanKind === 'IFTAR_MAGHRIB' ? '26px' : '36px',
                    lineHeight: ramadanKind === 'IFTAR_MAGHRIB' ? '1.18' : '1.16',
                    letterSpacing: isEn ? '0.04em' : '0.01em',
                    color: labelPalette.prayerNameColor,
                    textShadow: labelPalette.primaryShadow,
                  }}
                  className="font-black"
                >
                  {ramadanKind === 'SEHRI'
                    ? isEn
                      ? 'SEHRI'
                      : 'सेहरी'
                    : ramadanKind === 'IFTAR_MAGHRIB'
                    ? isEn
                      ? 'IFTAR & MAGHRIB'
                      : 'इफ़्तार व मग़रिब'
                    : isEn
                    ? 'IFTAR'
                    : 'इफ़्तार'}
                </div>
                <div
                  data-tv-countdown-accent="true"
                  style={{
                    fontSize: isEn ? '23px' : '27px',
                    lineHeight: '1.22',
                    letterSpacing: isEn ? '0.09em' : '0.02em',
                    color: labelPalette.prayerKindColor,
                    textShadow: labelPalette.primaryShadow,
                  }}
                  className="font-extrabold mt-1"
                >
                  {ramadanKind === 'SEHRI'
                    ? isEn
                      ? 'ENDS'
                      : 'समाप्त'
                    : ramadanKind === 'IFTAR_MAGHRIB'
                    ? isEn
                      ? 'ADHAN'
                      : 'अज़ान'
                    : isEn
                    ? 'TIME'
                    : 'वक़्त'}
                </div>
                <div className="flex items-center gap-2.5 mt-2">
                  <span
                    data-tv-countdown-accent="true"
                    style={{
                      fontSize: !isEn && ramadanKind === 'IFTAR_MAGHRIB' ? '20px' : '22px',
                      lineHeight: '1.28',
                      letterSpacing: isEn ? '0.14em' : '0.015em',
                      color: labelPalette.leadInColor,
                      textShadow: labelPalette.secondaryShadow,
                    }}
                    className="font-extrabold whitespace-nowrap"
                  >
                    {isEn
                      ? 'IN'
                      : ramadanKind === 'IFTAR_MAGHRIB'
                      ? 'शुरू होने में'
                      : 'में'}
                  </span>
                  <div
                    style={{
                      backgroundColor: labelPalette.dotColor,
                      boxShadow: `0 0 10px ${labelPalette.dotGlow}`,
                    }}
                    className="w-[8px] h-[8px] rounded-full shrink-0"
                  />
                </div>
                <div
                  style={{ background: labelPalette.ruleGradient }}
                  className="mt-2.5 w-[152px] h-[2px] rounded-full opacity-90"
                />
                {ramadanTargetTime && (
                  <div className="mt-2.5 flex flex-col gap-1">
                    <div
                      data-weather-surface="header-pill"
                      data-weather-surface-id="countdown-horizon-ramadan-badge"
                      style={{ borderRadius: '8px' }}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#071812]/80 border border-amber-400/40 w-fit"
                    >
                      <span className="text-[12px] leading-none">
                        {ramadanKind === 'SEHRI' ? '🌙' : '🌅'}
                      </span>
                      <span className="text-[#FFF0A0] font-extrabold text-[13px] android-num">
                        {ramadanTargetTime} {ramadanTargetPeriod}
                      </span>
                    </div>
                    {ramadanRozaLabel && (
                      <span className="text-[#9FF7D2] text-[12px] font-bold tracking-wide">
                        {ramadanRozaLabel}
                      </span>
                    )}
                    {ramadanSecondaryTime && (
                      <span className="text-[#D3DCD7] text-[11.5px] font-semibold">
                        {ramadanSecondaryKind === 'FAJR_ADHAN'
                          ? isEn
                            ? `Fajr Adhan: ${ramadanSecondaryTime} ${ramadanSecondaryPeriod ?? ''}`
                            : `फ़ज्र अज़ान: ${ramadanSecondaryTime} ${ramadanSecondaryPeriod ?? ''}`
                          : isEn
                          ? `Maghrib Jamaat: ${ramadanSecondaryTime} ${ramadanSecondaryPeriod ?? ''}`
                          : `मग़रिब जमात: ${ramadanSecondaryTime} ${ramadanSecondaryPeriod ?? ''}`}
                      </span>
                    )}
                  </div>
                )}
              </>
            ) : (
              <>
                <div
                  data-tv-countdown-accent="true"
                  style={{
                    fontSize: isEn ? '36px' : '40px',
                    lineHeight: '1.16',
                    letterSpacing: isEn ? '0.04em' : '0.01em',
                    color: labelPalette.prayerNameColor,
                    textShadow: labelPalette.primaryShadow,
                  }}
                  className="font-black"
                >
                  {isEn ? prayerNameEn : prayerNameHindi.replace(/ज़ुहर/g, 'ज़ोहर')}
                </div>
                <div
                  data-tv-countdown-accent="true"
                  style={{
                    fontSize: isEn ? '23px' : '27px',
                    lineHeight: '1.22',
                    letterSpacing: isEn ? '0.10em' : '0.02em',
                    color: labelPalette.prayerKindColor,
                    textShadow: labelPalette.primaryShadow,
                  }}
                  className="font-extrabold mt-1"
                >
                  {isEn ? countdownType : countdownType === 'ATHAN' ? 'अज़ान' : 'जमात'}
                </div>
                <div className="flex items-center gap-2.5 mt-2">
                  <span
                    data-tv-countdown-accent="true"
                    style={{
                      fontSize: !isEn ? '20px' : '22px',
                      lineHeight: '1.28',
                      letterSpacing: isEn ? '0.15em' : '0.015em',
                      color: labelPalette.leadInColor,
                      textShadow: labelPalette.secondaryShadow,
                    }}
                    className="font-extrabold whitespace-nowrap"
                  >
                    {isEn ? 'IN' : 'शुरू होने में'}
                  </span>
                  <div
                    style={{
                      backgroundColor: labelPalette.dotColor,
                      boxShadow: `0 0 10px ${labelPalette.dotGlow}`,
                    }}
                    className="w-[8px] h-[8px] rounded-full shrink-0"
                  />
                </div>
                <div
                  style={{ background: labelPalette.ruleGradient }}
                  className="mt-2.5 w-[152px] h-[2px] rounded-full opacity-90"
                />
              </>
            )}
          </div>

          {/* Dead-Center 442px Masjid Horizon Scalloped Horological Countdown Dial */}
          <div
            data-weather-surface="countdown-card"
            data-weather-shape="circle"
            data-weather-circle-inset="10"
            data-weather-surface-id="countdown-horizon-dial"
            data-progress-phase={spec.variant}
            data-final-minute={isFinalMin ? 'true' : 'false'}
            style={{
              width: DIAL_SIZE,
              height: DIAL_SIZE,
            }}
            className="relative flex items-center justify-center shrink-0"
          >
            {/* Soft Ambient Phase Halo Behind the Dial (turns rose-red in final 60s) */}
            <div
              style={{
                background: isFinalMin
                  ? 'radial-gradient(circle at 50% 42%, rgba(244, 63, 94, 0.30) 0%, rgba(251, 113, 133, 0.12) 42%, transparent 74%)'
                  : `radial-gradient(circle at 55% 18%, ${progressPalette.glowColor}2E 0%, ${progressPalette.glowColor}0E 38%, transparent 72%)`,
              }}
              className="absolute -inset-6 rounded-full pointer-events-none"
            />

            {/* Outer Perimeter Shadow Ring (never darkens the translucent dial interior) */}
            <div
              style={{
                width: BEZEL_RADIUS * 2,
                height: BEZEL_RADIUS * 2,
                borderRadius: '50%',
                boxShadow: isFinalMin
                  ? '0 20px 52px rgba(0, 8, 32, 0.48), 0 0 46px rgba(244, 63, 94, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.28)'
                  : '0 18px 44px rgba(0, 8, 32, 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.28)',
              }}
              className="absolute pointer-events-none"
            />

            {/* Precision SVG Dial: Metallic Rim, Luminous Sapphire Disc, 12-Lobe Scalloped Rosette, Cardinal Ticks, Glowing Arc */}
            <svg
              width={DIAL_SIZE}
              height={DIAL_SIZE}
              viewBox={`0 0 ${DIAL_SIZE} ${DIAL_SIZE}`}
              className="absolute inset-0 pointer-events-none overflow-visible"
              aria-hidden="true"
            >
              <defs>
                {/* Luminous Translucent Royal-Sapphire Glass Disc (airy see-through glass) */}
                <linearGradient id={`${uid}-disc`} x1="50%" y1="0%" x2="50%" y2="100%">
                  <stop offset="0%" stopColor="rgba(44, 108, 198, 0.40)" />
                  <stop offset="48%" stopColor="rgba(26, 74, 150, 0.44)" />
                  <stop offset="100%" stopColor="rgba(10, 32, 82, 0.54)" />
                </linearGradient>

                {/* Soft Top Glass Specular Sheen */}
                <linearGradient id={`${uid}-sheen`} x1="50%" y1="0%" x2="50%" y2="48%">
                  <stop offset="0%" stopColor="rgba(255, 255, 255, 0.18)" />
                  <stop offset="55%" stopColor="rgba(165, 210, 255, 0.05)" />
                  <stop offset="100%" stopColor="rgba(255, 255, 255, 0)" />
                </linearGradient>

                {/* Scalloped Rosette Translucent Sapphire Medallion */}
                <linearGradient id={`${uid}-rosette`} x1="50%" y1="0%" x2="50%" y2="100%">
                  <stop offset="0%" stopColor="rgba(18, 52, 118, 0.22)" />
                  <stop offset="100%" stopColor="rgba(9, 28, 76, 0.30)" />
                </linearGradient>

                {/* Outer Metallic Rim Gradient */}
                <linearGradient id={`${uid}-rim`} x1="15%" y1="0%" x2="85%" y2="100%">
                  <stop offset="0%" stopColor="rgba(235, 241, 248, 0.78)" />
                  <stop offset="35%" stopColor="rgba(165, 182, 206, 0.50)" />
                  <stop offset="70%" stopColor="rgba(215, 224, 236, 0.66)" />
                  <stop offset="100%" stopColor="rgba(158, 174, 198, 0.54)" />
                </linearGradient>
              </defs>

              {/* Main Luminous Sapphire Dial Body */}
              <circle
                cx={DIAL_CENTER}
                cy={DIAL_CENTER}
                r={BEZEL_RADIUS - 1}
                fill={`url(#${uid}-disc)`}
              />

              {/* Top Frosted Glass Specular Sheen */}
              <circle
                cx={DIAL_CENTER}
                cy={DIAL_CENTER}
                r={BEZEL_RADIUS - 2}
                fill={`url(#${uid}-sheen)`}
              />

              {/* Subtle Top Rim Glass Highlight */}
              <circle
                cx={DIAL_CENTER}
                cy={DIAL_CENTER}
                r={BEZEL_RADIUS - 4}
                fill="none"
                stroke={isFinalMin ? 'rgba(251, 113, 133, 0.42)' : 'rgba(210, 232, 255, 0.26)'}
                strokeWidth="1.25"
              />

              {/* 12-Lobe Scalloped Islamic Rosette Medallion */}
              <path
                d={ROSETTE_PATH}
                fill={`url(#${uid}-rosette)`}
                stroke={isFinalMin ? 'rgba(251, 113, 133, 0.34)' : 'rgba(205, 228, 255, 0.24)'}
                strokeWidth="1.35"
              />

              {/* Outer Metallic Bezel Ring */}
              <circle
                cx={DIAL_CENTER}
                cy={DIAL_CENTER}
                r={BEZEL_RADIUS}
                fill="none"
                stroke={`url(#${uid}-rim)`}
                strokeWidth="6.5"
              />

              {/* 4 Cardinal Hour Ticks (12 in Dynamic/Urgent Accent, 3/6/9 in Silver-White) */}
              <line
                x1={DIAL_CENTER}
                y1={DIAL_CENTER - BEZEL_RADIUS + 14}
                x2={DIAL_CENTER}
                y2={DIAL_CENTER - BEZEL_RADIUS + 28}
                stroke={dialAccent}
                strokeWidth="3.5"
                strokeLinecap="round"
              />
              <line
                x1={DIAL_CENTER + BEZEL_RADIUS - 14}
                y1={DIAL_CENTER}
                x2={DIAL_CENTER + BEZEL_RADIUS - 28}
                y2={DIAL_CENTER}
                stroke={isFinalMin ? 'rgba(251, 113, 133, 0.72)' : 'rgba(255, 255, 255, 0.44)'}
                strokeWidth="3"
                strokeLinecap="round"
              />
              <line
                x1={DIAL_CENTER}
                y1={DIAL_CENTER + BEZEL_RADIUS - 14}
                x2={DIAL_CENTER}
                y2={DIAL_CENTER + BEZEL_RADIUS - 28}
                stroke={isFinalMin ? 'rgba(251, 113, 133, 0.72)' : 'rgba(255, 255, 255, 0.44)'}
                strokeWidth="3"
                strokeLinecap="round"
              />
              <line
                x1={DIAL_CENTER - BEZEL_RADIUS + 14}
                y1={DIAL_CENTER}
                x2={DIAL_CENTER - BEZEL_RADIUS + 28}
                y2={DIAL_CENTER}
                stroke={isFinalMin ? 'rgba(251, 113, 133, 0.72)' : 'rgba(255, 255, 255, 0.44)'}
                strokeWidth="3"
                strokeLinecap="round"
              />

              {/* Intermediate Hour Dot Markers (Illuminate in Prayer-Time or Final-Minute Color as Arc Sweeps Past) */}
              {INTERMEDIATE_HOUR_ANGLES.map((deg) => {
                const rad = ((deg - 90) * Math.PI) / 180;
                const rDot = BEZEL_RADIUS - 20;
                const dx = DIAL_CENTER + rDot * Math.cos(rad);
                const dy = DIAL_CENTER + rDot * Math.sin(rad);
                const lit = sweptDeg >= deg;
                return (
                  <circle
                    key={deg}
                    cx={dx}
                    cy={dy}
                    r={lit ? 2.6 : 1.8}
                    fill={lit ? dialAccent : 'rgba(255, 255, 255, 0.22)'}
                  />
                );
              })}
            </svg>

            {/* Silky Sub-Second Horological Progress Ring with Angular Sweep & Tapered Comet Wake */}
            <HorizonSmoothProgressRing
              secondsRemaining={clampedSeconds}
              spanSeconds={safeSpan}
              active={active}
              gradientStops={progressPalette.gradientStops}
              glowColor={progressPalette.glowColor}
              tipCoreColor={progressPalette.tipCoreColor}
              isFinalMin={isFinalMin}
              dialSizePx={DIAL_SIZE}
              bezelRadiusPx={BEZEL_RADIUS}
            />

            {/* Rain/Storm-only Liquid Horizon Container Filling Effect tucked inside the 442px bezel */}
            <LiquidHorizonDialEffect
              weatherCondition={weatherCondition}
              secondsRemaining={clampedSeconds}
              spanSeconds={safeSpan}
              active={active}
              waterAccentColor={progressPalette.gradientStops[0]}
              crestHighlightColor={progressPalette.gradientStops[2]}
              isLight={false}
              isFinalMin={isFinalMin}
              sizePx={DIAL_SIZE}
              bowlRadiusPx={201}
              className="z-[2]"
            />

            {/* Foreground Digital Countdown + MIN / SEC Capsule Pills */}
            <div className="relative z-10 flex flex-col items-center justify-center mt-[20px]">
              <div className="flex items-center justify-center gap-[18px]">
                {/* Primary Digits Column (MIN / HR) */}
                <div className="flex flex-col items-center">
                  <span
                    style={{
                      fontSize: '116px',
                      lineHeight: '104px',
                      textShadow: isFinalMin
                        ? '0 8px 32px rgba(244, 63, 94, 0.45), 0 6px 20px rgba(0, 0, 12, 0.45)'
                        : '0 6px 20px rgba(0, 0, 12, 0.45)',
                    }}
                    className="android-num font-black text-white tracking-[-0.02em]"
                  >
                    {primaryDigits}
                  </span>
                  <div
                    style={{
                      backgroundColor: isFinalMin
                        ? 'rgba(159, 18, 57, 0.48)'
                        : 'rgba(155, 195, 248, 0.20)',
                      border: `1px solid ${
                        isFinalMin ? 'rgba(251, 113, 133, 0.55)' : 'rgba(215, 232, 255, 0.22)'
                      }`,
                      boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.18)',
                    }}
                    className="mt-[22px] w-[76px] h-[28px] rounded-full flex items-center justify-center"
                  >
                    <span
                      style={{ color: isFinalMin ? '#FECDD3' : dialAccent }}
                      className="text-[12px] font-extrabold tracking-[0.22em] leading-none"
                    >
                      {primaryUnit}
                    </span>
                  </div>
                </div>

                {/* Glowing Stacked Accent Colon Dots */}
                <div className="flex flex-col items-center justify-center gap-[18px] mb-[48px]">
                  <span
                    style={{
                      backgroundColor: dialAccent,
                      boxShadow: `0 0 14px ${dialAccent}, 0 0 26px ${dialAccent}99`,
                    }}
                    className="w-[11px] h-[11px] rounded-full block"
                  />
                  <span
                    style={{
                      backgroundColor: dialAccent,
                      boxShadow: `0 0 14px ${dialAccent}, 0 0 26px ${dialAccent}99`,
                    }}
                    className="w-[11px] h-[11px] rounded-full block"
                  />
                </div>

                {/* Secondary Digits Column (SEC / MIN) */}
                <div className="flex flex-col items-center">
                  <span
                    style={{
                      fontSize: '116px',
                      lineHeight: '104px',
                      textShadow: isFinalMin
                        ? '0 8px 32px rgba(244, 63, 94, 0.45), 0 6px 20px rgba(0, 0, 12, 0.45)'
                        : '0 6px 20px rgba(0, 0, 12, 0.45)',
                    }}
                    className="android-num font-black text-white tracking-[-0.02em]"
                  >
                    {secondaryDigits}
                  </span>
                  <div
                    style={{
                      backgroundColor: isFinalMin
                        ? 'rgba(159, 18, 57, 0.48)'
                        : 'rgba(155, 195, 248, 0.20)',
                      border: `1px solid ${
                        isFinalMin ? 'rgba(251, 113, 133, 0.55)' : 'rgba(215, 232, 255, 0.22)'
                      }`,
                      boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.18)',
                    }}
                    className="mt-[22px] w-[76px] h-[28px] rounded-full flex items-center justify-center"
                  >
                    <span
                      style={{ color: isFinalMin ? '#FECDD3' : dialAccent }}
                      className="text-[12px] font-extrabold tracking-[0.22em] leading-none"
                    >
                      {secondaryUnit}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Left Digital Time — Exact match in content & position with all other themes */}
          <div
            style={{
              position: 'absolute',
              bottom: '2px',
              left: '8px',
              right: '24px',
            }}
            className="flex items-center justify-between"
          >
            <span
              style={{ fontSize: '38px', lineHeight: '38px' }}
              className="text-white font-extrabold android-num"
            >
              {localTimeStr}
            </span>
          </div>
        </div>
      </div>
    );
  }
);

MasjidHorizonCountdownScreen.displayName = 'MasjidHorizonCountdownScreen';
