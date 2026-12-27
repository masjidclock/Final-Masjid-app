import React, { useId } from 'react';
import type { Theme5DayPhase } from '../utils/theme5DynamicGlass';
import { THEME5_STARFIELD_PIVOT } from '../utils/theme5Starfield';
import {
  resolveIntensityMultiplier,
  type DemoEffectId,
  type DemoIntensity,
  type DemoSpecialDayVariant,
  type DemoWeatherVariant,
} from '../utils/backgroundEffectsDemo';

interface BackgroundEffectsDemoLayerProps {
  activePhase: Theme5DayPhase;
  activeEffects: readonly DemoEffectId[];
  intensity: DemoIntensity;
  weatherVariant: DemoWeatherVariant;
  specialDayVariant: DemoSpecialDayVariant;
  motionPaused: boolean;
}

const TWINKLE_STARS: readonly { x: number; y: number; r: number; dur: string; delay: string; cross?: boolean }[] = [
  { x: 64, y: 38, r: 1.8, dur: '3.6s', delay: '0s', cross: true },
  { x: 138, y: 74, r: 1.3, dur: '4.4s', delay: '-1.2s' },
  { x: 204, y: 32, r: 1.7, dur: '3.9s', delay: '-2.1s', cross: true },
  { x: 286, y: 54, r: 1.9, dur: '4.8s', delay: '-0.7s', cross: true },
  { x: 356, y: 92, r: 1.25, dur: '3.4s', delay: '-1.8s' },
  { x: 416, y: 30, r: 1.5, dur: '5.1s', delay: '-2.8s' },
  { x: 528, y: 36, r: 1.8, dur: '4.0s', delay: '-0.4s', cross: true },
  { x: 598, y: 76, r: 1.35, dur: '3.7s', delay: '-1.5s' },
  { x: 662, y: 38, r: 1.9, dur: '4.6s', delay: '-2.4s', cross: true },
  { x: 726, y: 88, r: 1.3, dur: '3.5s', delay: '-0.9s' },
  { x: 786, y: 44, r: 1.65, dur: '5.0s', delay: '-3.1s', cross: true },
  { x: 856, y: 32, r: 1.5, dur: '4.2s', delay: '-1.9s' },
  { x: 904, y: 78, r: 1.4, dur: '3.8s', delay: '-2.6s' },
  { x: 102, y: 128, r: 1.15, dur: '4.7s', delay: '-1.1s' },
  { x: 834, y: 118, r: 1.2, dur: '4.3s', delay: '-0.3s' },
];

const GOLDEN_MOTES: readonly { cx: number; cy: number; r: number; dur: string; delay: string; dx: string }[] = [
  { cx: 118, cy: 430, r: 2.2, dur: '8.5s', delay: '0s', dx: '18px' },
  { cx: 196, cy: 360, r: 1.7, dur: '10.2s', delay: '-3.1s', dx: '-14px' },
  { cx: 282, cy: 460, r: 2.5, dur: '9.4s', delay: '-1.8s', dx: '12px' },
  { cx: 368, cy: 390, r: 1.9, dur: '11.0s', delay: '-5.2s', dx: '-16px' },
  { cx: 452, cy: 472, r: 2.4, dur: '8.8s', delay: '-2.4s', dx: '20px' },
  { cx: 534, cy: 410, r: 1.8, dur: '10.6s', delay: '-6.0s', dx: '-12px' },
  { cx: 618, cy: 455, r: 2.6, dur: '9.1s', delay: '-4.2s', dx: '16px' },
  { cx: 706, cy: 382, r: 1.8, dur: '11.4s', delay: '-1.0s', dx: '-18px' },
  { cx: 788, cy: 448, r: 2.2, dur: '8.9s', delay: '-3.8s', dx: '14px' },
  { cx: 864, cy: 398, r: 2.0, dur: '9.8s', delay: '-5.6s', dx: '-15px' },
  { cx: 238, cy: 270, r: 1.5, dur: '10.8s', delay: '-7.1s', dx: '10px' },
  { cx: 668, cy: 288, r: 1.6, dur: '9.6s', delay: '-2.9s', dx: '-11px' },
];

const RAIN_STREAKS: readonly { x: number; len: number; dur: string; delay: string; opacity: number }[] = [
  { x: 68, len: 42, dur: '1.35s', delay: '0s', opacity: 0.42 },
  { x: 132, len: 54, dur: '1.55s', delay: '-0.6s', opacity: 0.34 },
  { x: 198, len: 38, dur: '1.25s', delay: '-1.1s', opacity: 0.46 },
  { x: 266, len: 48, dur: '1.48s', delay: '-0.3s', opacity: 0.38 },
  { x: 334, len: 40, dur: '1.32s', delay: '-0.9s', opacity: 0.42 },
  { x: 402, len: 56, dur: '1.62s', delay: '-0.2s', opacity: 0.32 },
  { x: 468, len: 44, dur: '1.40s', delay: '-0.8s', opacity: 0.45 },
  { x: 536, len: 50, dur: '1.50s', delay: '-1.2s', opacity: 0.36 },
  { x: 604, len: 38, dur: '1.28s', delay: '-0.4s', opacity: 0.44 },
  { x: 672, len: 52, dur: '1.58s', delay: '-1.0s', opacity: 0.35 },
  { x: 740, len: 46, dur: '1.42s', delay: '-0.5s', opacity: 0.40 },
  { x: 808, len: 42, dur: '1.36s', delay: '-1.3s', opacity: 0.44 },
  { x: 874, len: 54, dur: '1.52s', delay: '-0.7s', opacity: 0.36 },
  { x: 928, len: 40, dur: '1.30s', delay: '-0.1s', opacity: 0.42 },
];

function clampOpacity(base: number, mult: number): number {
  return Math.min(1, Math.max(0.05, Number((base * mult).toFixed(3))));
}

function renderHangingLantern(opts: {
  x: number;
  cordLen: number;
  scale: number;
  swayDur: string;
  swayDelay: string;
  glowId: string;
}) {
  const { x, cordLen, scale, swayDur, swayDelay, glowId } = opts;
  return (
    <g transform={`translate(${x}, 0)`}>
      <g
        className="bgfx-demo-lantern-sway"
        style={
          {
            '--sway-dur': swayDur,
            '--sway-delay': swayDelay,
          } as React.CSSProperties
        }
      >
        {/* Suspension chain / cord */}
        <line x1="0" y1="0" x2="0" y2={cordLen} stroke="#FDE68A" strokeWidth="1.2" strokeOpacity="0.62" />
        <g transform={`translate(0, ${cordLen}) scale(${scale})`}>
          {/* Warm ambient halo */}
          <circle cx="0" cy="24" r="34" fill={`url(#${glowId})`} className="bgfx-demo-candle" />
          {/* Top ring & finial */}
          <circle cx="0" cy="3" r="3" stroke="#FCD34D" strokeWidth="1.2" fill="none" opacity="0.88" />
          <path d="M -9 12 Q 0 3 9 12 Z" fill="#F59E0B" fillOpacity="0.72" stroke="#FDE68A" strokeWidth="0.9" />
          {/* Ornate lantern body */}
          <path
            d="M -11 12 L 11 12 L 13 24 L 8 38 L -8 38 L -13 24 Z"
            fill="#1E1B16"
            fillOpacity="0.52"
            stroke="#FDE68A"
            strokeWidth="1.15"
            strokeOpacity="0.88"
          />
          {/* Inner arched light pane */}
          <path
            d="M -6.5 34 L -6.5 22 Q 0 14.5 6.5 22 L 6.5 34 Z"
            fill="#FEF08A"
            fillOpacity="0.88"
            className="bgfx-demo-candle"
          />
          {/* Center lattice bar */}
          <line x1="0" y1="16" x2="0" y2="35" stroke="#B45309" strokeWidth="0.9" strokeOpacity="0.6" />
          {/* Bottom pointed base & tassel */}
          <path d="M -8 38 L 8 38 L 0 46 Z" fill="#F59E0B" fillOpacity="0.75" stroke="#FDE68A" strokeWidth="0.9" />
          <line x1="0" y1="46" x2="0" y2="54" stroke="#FDE68A" strokeWidth="1.1" strokeOpacity="0.7" />
          <circle cx="0" cy="55" r="1.8" fill="#FDE68A" opacity="0.82" />
        </g>
      </g>
    </g>
  );
}

export const BackgroundEffectsDemoLayer: React.FC<BackgroundEffectsDemoLayerProps> = ({
  activePhase,
  activeEffects,
  intensity,
  weatherVariant,
  specialDayVariant,
  motionPaused,
}) => {
  const uid = useId().replace(/:/g, '');
  const mult = resolveIntensityMultiplier(intensity);
  const has = (id: DemoEffectId) => activeEffects.includes(id);

  const cloudTint =
    activePhase === 'morning'
      ? '#FEF3C7'
      : activePhase === 'afternoon'
      ? '#E0F2FE'
      : activePhase === 'asr'
      ? '#FDE68A'
      : activePhase === 'evening'
      ? '#FDBA74'
      : activePhase === 'fajr'
      ? '#C7D2FE'
      : '#94A3B8';

  const sunbeamColor =
    activePhase === 'morning'
      ? '#FEF08A'
      : activePhase === 'afternoon'
      ? '#E0F2FE'
      : activePhase === 'asr'
      ? '#FCD34D'
      : activePhase === 'evening'
      ? '#FDBA74'
      : activePhase === 'fajr'
      ? '#FDE68A'
      : '#99F6E4';

  const moteColor =
    activePhase === 'afternoon'
      ? '#E0F2FE'
      : activePhase === 'night'
      ? '#A7F3D0'
      : '#FDE68A';

  return (
    <div
      data-testid="bgfx-demo-layer"
      data-active-effects={activeEffects.join(',')}
      data-intensity={intensity}
      className={motionPaused ? 'bgfx-demo-paused' : undefined}
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        overflow: 'hidden',
      }}
      aria-hidden="true"
    >
      {/* Main 960x540 atmospheric effects SVG */}
      <svg
        viewBox="0 0 960 540"
        preserveAspectRatio="xMidYMid slice"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
        fill="none"
      >
        <defs>
          <radialGradient id={`lanternGlow_${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.65" />
            <stop offset="45%" stopColor="#F59E0B" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
          </radialGradient>

          <linearGradient id={`shootGrad_${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
            <stop offset="30%" stopColor="#FEF08A" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#FEF08A" stopOpacity="0" />
          </linearGradient>

          <linearGradient id={`sunbeamGrad_${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={sunbeamColor} stopOpacity="0.34" />
            <stop offset="55%" stopColor={sunbeamColor} stopOpacity="0.11" />
            <stop offset="100%" stopColor={sunbeamColor} stopOpacity="0" />
          </linearGradient>

          <radialGradient id={`breathMoon_${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FEF3C7" stopOpacity="0.46" />
            <stop offset="50%" stopColor="#FDE68A" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#FDE68A" stopOpacity="0" />
          </radialGradient>

          <radialGradient id={`breathFajr_${uid}`} cx="50%" cy="100%" r="72%">
            <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.56" />
            <stop offset="45%" stopColor="#FB923C" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#FB923C" stopOpacity="0" />
          </radialGradient>

          <radialGradient id={`jumuahGlow_${uid}`} cx="50%" cy="16%" r="65%">
            <stop offset="0%" stopColor="#34D399" stopOpacity="0.30" />
            <stop offset="52%" stopColor="#FCD34D" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
          </radialGradient>

          <radialGradient id={`ramadanGlow_${uid}`} cx="50%" cy="12%" r="60%">
            <stop offset="0%" stopColor="#FCD34D" stopOpacity="0.34" />
            <stop offset="50%" stopColor="#F59E0B" stopOpacity="0.13" />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
          </radialGradient>

          <linearGradient id={`rainGrad_${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#E0F2FE" stopOpacity="0" />
            <stop offset="65%" stopColor="#BAE6FD" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.92" />
          </linearGradient>
        </defs>

        {/* 8. Soft Geometric Arabesque Watermark */}
        {has('arabesque-watermark') && (
          <g
            data-testid="effect-arabesque-watermark"
            opacity={clampOpacity(0.18, mult)}
            transform="translate(480, 265)"
          >
            <g className="bgfx-demo-arabesque">
              {/* Outer double ring */}
              <circle cx="0" cy="0" r="228" stroke="#FDE68A" strokeWidth="1.2" strokeDasharray="6 6" />
              <circle cx="0" cy="0" r="204" stroke="#FDE68A" strokeWidth="1" />
              <circle cx="0" cy="0" r="142" stroke="#FDE68A" strokeWidth="0.9" />
              {/* 12-point rotating geometric star petals */}
              {Array.from({ length: 12 }).map((_, i) => (
                <g key={i} transform={`rotate(${i * 30})`}>
                  <path
                    d="M 0 -204 L 24 -142 L 0 -84 L -24 -142 Z"
                    stroke="#FEF3C7"
                    strokeWidth="1.1"
                    fill="#FEF3C7"
                    fillOpacity="0.06"
                  />
                  <line x1="0" y1="-228" x2="0" y2="-48" stroke="#FDE68A" strokeWidth="0.6" opacity="0.55" />
                </g>
              ))}
              {/* Inner 6-point rosette */}
              <polygon
                points="0,-90 78,-45 78,45 0,90 -78,45 -78,-45"
                stroke="#FDE68A"
                strokeWidth="1.1"
                fill="none"
              />
              <polygon
                points="0,-90 78,-45 78,45 0,90 -78,45 -78,-45"
                transform="rotate(30)"
                stroke="#FDE68A"
                strokeWidth="1.1"
                fill="none"
              />
            </g>
          </g>
        )}

        {/* 11. Special Day Modes (Jumu'ah & Ramadan) */}
        {has('special-days') && (
          <g data-testid="effect-special-days" data-variant={specialDayVariant}>
            {specialDayVariant === 'jumuah' ? (
              <g opacity={clampOpacity(0.95, mult)}>
                <rect x="0" y="0" width="960" height="540" fill={`url(#jumuahGlow_${uid})`} className="bgfx-demo-special" />
                {/* Subtle emerald-gold arch framing at top center */}
                <path
                  d="M 270 0 Q 480 96 690 0"
                  stroke="#34D399"
                  strokeWidth="1.6"
                  strokeOpacity="0.42"
                  fill="none"
                />
                <path
                  d="M 320 0 Q 480 74 640 0"
                  stroke="#FCD34D"
                  strokeWidth="1"
                  strokeOpacity="0.52"
                  strokeDasharray="4 5"
                  fill="none"
                />
                {/* Delicate 8-point emerald-gold stars */}
                {[
                  { x: 356, y: 42, s: 7 },
                  { x: 604, y: 42, s: 7 },
                  { x: 480, y: 76, s: 9 },
                ].map((pt, idx) => (
                  <g key={idx} transform={`translate(${pt.x}, ${pt.y})`} className="bgfx-demo-star" style={{ '--twinkle-dur': `${4 + idx}s` } as React.CSSProperties}>
                    <path
                      d={`M 0 ${-pt.s} L ${pt.s * 0.28} ${-pt.s * 0.28} L ${pt.s} 0 L ${pt.s * 0.28} ${pt.s * 0.28} L 0 ${pt.s} L ${-pt.s * 0.28} ${pt.s * 0.28} L ${-pt.s} 0 L ${-pt.s * 0.28} ${-pt.s * 0.28} Z`}
                      fill="#FDE68A"
                      opacity="0.72"
                    />
                  </g>
                ))}
              </g>
            ) : (
              <g opacity={clampOpacity(0.95, mult)}>
                <rect x="0" y="0" width="960" height="540" fill={`url(#ramadanGlow_${uid})`} className="bgfx-demo-special" />
                {/* Delicate Ramadan crescent filigree garlands along upper sky */}
                <path
                  d="M 0 18 Q 140 72 280 22 Q 480 86 680 22 Q 820 72 960 18"
                  stroke="#FCD34D"
                  strokeWidth="1.15"
                  strokeOpacity="0.45"
                  fill="none"
                />
                {/* Hanging micro-crescents & star charms along the garland */}
                {[
                  { x: 140, y: 46 },
                  { x: 280, y: 22 },
                  { x: 680, y: 22 },
                  { x: 820, y: 46 },
                ].map((pt, idx) => (
                  <g key={idx} transform={`translate(${pt.x}, ${pt.y})`}>
                    <line x1="0" y1="0" x2="0" y2="18" stroke="#FDE68A" strokeWidth="0.85" opacity="0.55" />
                    <path
                      d="M 4.5 23 A 5.5 5.5 0 1 1 -0.5 14 A 4.8 4.8 0 0 0 4.5 23 Z"
                      fill="#FDE68A"
                      opacity="0.82"
                    />
                  </g>
                ))}
              </g>
            )}
          </g>
        )}

        {/* 6. Diagonal Sunbeams (God Rays) */}
        {has('sunbeams') && (
          <g data-testid="effect-sunbeams" opacity={clampOpacity(0.86, mult)}>
            <g className="bgfx-demo-sunbeam">
              <polygon points="150,-20 265,-20 470,540 300,540" fill={`url(#sunbeamGrad_${uid})`} />
              <polygon points="340,-20 445,-20 675,540 535,540" fill={`url(#sunbeamGrad_${uid})`} opacity="0.78" />
              <polygon points="520,-20 605,-20 845,540 730,540" fill={`url(#sunbeamGrad_${uid})`} opacity="0.55" />
              <polygon points="20,-20 96,-20 265,540 155,540" fill={`url(#sunbeamGrad_${uid})`} opacity="0.52" />
            </g>
          </g>
        )}

        {/* 5. Slow Drifting Mist & Soft Clouds */}
        {has('drifting-clouds') && (
          <g data-testid="effect-drifting-clouds" opacity={clampOpacity(0.26, mult)}>
            <g className="bgfx-demo-cloud-slow">
              <ellipse cx="220" cy="108" rx="145" ry="28" fill={cloudTint} opacity="0.55" />
              <ellipse cx="278" cy="96" rx="92" ry="24" fill={cloudTint} opacity="0.45" />
              <ellipse cx="730" cy="132" rx="165" ry="30" fill={cloudTint} opacity="0.48" />
              <ellipse cx="672" cy="118" rx="102" ry="22" fill={cloudTint} opacity="0.40" />
            </g>
            <g className="bgfx-demo-cloud-rev">
              <ellipse cx="485" cy="164" rx="190" ry="26" fill={cloudTint} opacity="0.34" />
              <ellipse cx="148" cy="186" rx="132" ry="22" fill={cloudTint} opacity="0.30" />
              <ellipse cx="842" cy="196" rx="142" ry="24" fill={cloudTint} opacity="0.32" />
            </g>
          </g>
        )}

        {/* 3. Breathing Lunar Halo & Fajr Horizon */}
        {has('breathing-glow') && (
          <g data-testid="effect-breathing-glow" opacity={clampOpacity(0.95, mult)}>
            {activePhase === 'fajr' ? (
              <ellipse
                cx="480"
                cy="532"
                rx="410"
                ry="152"
                fill={`url(#breathFajr_${uid})`}
                className="bgfx-demo-breath"
              />
            ) : activePhase === 'night' ? (
              <g className="bgfx-demo-breath">
                <circle cx="474" cy="48" r="96" fill={`url(#breathMoon_${uid})`} />
                <circle cx="474" cy="48" r="46" fill="#FEF3C7" opacity="0.16" />
              </g>
            ) : activePhase === 'asr' ? (
              <circle
                cx="626"
                cy="86"
                r="122"
                fill={`url(#breathMoon_${uid})`}
                className="bgfx-demo-breath"
              />
            ) : activePhase === 'evening' ? (
              <circle
                cx="764"
                cy="348"
                r="138"
                fill={`url(#breathFajr_${uid})`}
                className="bgfx-demo-breath"
              />
            ) : (
              <circle
                cx={activePhase === 'morning' ? 448 : 512}
                cy={activePhase === 'morning' ? 40 : 48}
                r="116"
                fill={`url(#breathMoon_${uid})`}
                className="bgfx-demo-breath"
              />
            )}
          </g>
        )}

        {/* 1. Gentle Revolving Star Twinkle */}
        {has('star-twinkle') && (
          <g
            data-testid="effect-star-twinkle"
            opacity={clampOpacity(activePhase === 'morning' || activePhase === 'afternoon' || activePhase === 'asr' ? 0.52 : 0.96, mult)}
            transform={`translate(${THEME5_STARFIELD_PIVOT.x}, ${THEME5_STARFIELD_PIVOT.y})`}
          >
            <g className="tv-star-orbit-mid">
              <rect x="-460" y="-460" width="920" height="920" fill="#000000" fillOpacity="0" />
              {TWINKLE_STARS.map((pt, idx) => {
                const ox = pt.x - THEME5_STARFIELD_PIVOT.x;
                const oy = pt.y - THEME5_STARFIELD_PIVOT.y;
                return (
                  <g
                    key={idx}
                    className="bgfx-demo-star"
                    style={
                      {
                        '--twinkle-dur': pt.dur,
                        '--twinkle-delay': pt.delay,
                      } as React.CSSProperties
                    }
                  >
                    <circle cx={ox} cy={oy} r={pt.r * 2.2} fill="#FEF3C7" opacity="0.22" />
                    <circle cx={ox} cy={oy} r={pt.r} fill="#FFFFFF" />
                    {pt.cross && (
                      <g stroke="#FEF3C7" strokeWidth="0.7" opacity="0.75">
                        <line x1={ox - 4.8} y1={oy} x2={ox + 4.8} y2={oy} />
                        <line x1={ox} y1={oy - 4.8} x2={ox} y2={oy + 4.8} />
                      </g>
                    )}
                  </g>
                );
              })}
            </g>
          </g>
        )}

        {/* 2. Occasional Shooting Star */}
        {has('shooting-star') && (
          <g data-testid="effect-shooting-star" opacity={clampOpacity(0.95, mult)}>
            <g transform="translate(835, 42)">
              <g className="bgfx-demo-shooting-a">
                <rect x="0" y="-1.3" width="118" height="2.6" rx="1.3" fill={`url(#shootGrad_${uid})`} />
                <circle cx="1.5" cy="0" r="2.6" fill="#FFFFFF" />
                <circle cx="1.5" cy="0" r="6" fill="#FEF08A" opacity="0.38" />
              </g>
            </g>
            <g transform="translate(390, 28)">
              <g className="bgfx-demo-shooting-b">
                <rect x="0" y="-1" width="92" height="2" rx="1" fill={`url(#shootGrad_${uid})`} />
                <circle cx="1.2" cy="0" r="2" fill="#FFFFFF" />
              </g>
            </g>
          </g>
        )}

        {/* 7. Floating Golden Dust Motes */}
        {has('golden-motes') && (
          <g data-testid="effect-golden-motes" opacity={clampOpacity(0.92, mult)}>
            {GOLDEN_MOTES.map((m, idx) => (
              <g
                key={idx}
                className="bgfx-demo-mote"
                style={
                  {
                    '--mote-dur': m.dur,
                    '--mote-delay': m.delay,
                    '--mote-dx': m.dx,
                  } as React.CSSProperties
                }
              >
                <circle cx={m.cx} cy={m.cy} r={m.r * 2.8} fill={moteColor} opacity="0.20" />
                <circle cx={m.cx} cy={m.cy} r={m.r} fill={moteColor} opacity="0.88" />
              </g>
            ))}
          </g>
        )}

        {/* 4. Swaying Hanging Lanterns (Fanoos) — Framed cleanly in the open sky flanking the crescent moon */}
        {has('hanging-lanterns') && (
          <g data-testid="effect-hanging-lanterns" opacity={clampOpacity(0.94, mult)}>
            {renderHangingLantern({
              x: 368,
              cordLen: 36,
              scale: 0.86,
              swayDur: '7.4s',
              swayDelay: '0s',
              glowId: `lanternGlow_${uid}`,
            })}
            {renderHangingLantern({
              x: 414,
              cordLen: 18,
              scale: 0.64,
              swayDur: '6.2s',
              swayDelay: '-2.1s',
              glowId: `lanternGlow_${uid}`,
            })}
            {renderHangingLantern({
              x: 544,
              cordLen: 18,
              scale: 0.64,
              swayDur: '6.6s',
              swayDelay: '-3.0s',
              glowId: `lanternGlow_${uid}`,
            })}
            {renderHangingLantern({
              x: 590,
              cordLen: 36,
              scale: 0.86,
              swayDur: '7.8s',
              swayDelay: '-1.4s',
              glowId: `lanternGlow_${uid}`,
            })}
          </g>
        )}

        {/* 10. Live Weather Overlay (Rain / Mist / Clear Shimmer) */}
        {has('weather-overlay') && (
          <g data-testid="effect-weather-overlay" data-variant={weatherVariant}>
            {weatherVariant === 'rain' && (
              <g opacity={clampOpacity(0.88, mult)}>
                {RAIN_STREAKS.map((drop, idx) => (
                  <g
                    key={idx}
                    className="bgfx-demo-rain"
                    style={
                      {
                        '--rain-dur': drop.dur,
                        '--rain-delay': drop.delay,
                      } as React.CSSProperties
                    }
                  >
                    <line
                      x1={drop.x}
                      y1="0"
                      x2={drop.x - 7}
                      y2={drop.len}
                      stroke={`url(#rainGrad_${uid})`}
                      strokeWidth="1.25"
                      strokeLinecap="round"
                      opacity={drop.opacity}
                    />
                  </g>
                ))}
                {/* Soft low rain mist along bottom horizon */}
                <rect x="0" y="425" width="960" height="115" fill="#BAE6FD" opacity="0.09" />
              </g>
            )}

            {weatherVariant === 'mist' && (
              <g opacity={clampOpacity(0.45, mult)}>
                <g className="bgfx-demo-mist">
                  <ellipse cx="260" cy="462" rx="340" ry="74" fill="#E2E8F0" opacity="0.34" />
                  <ellipse cx="700" cy="472" rx="360" ry="82" fill="#CBD5E1" opacity="0.32" />
                </g>
                <g className="bgfx-demo-cloud-rev">
                  <ellipse cx="480" cy="396" rx="420" ry="58" fill="#F1F5F9" opacity="0.22" />
                </g>
              </g>
            )}

            {weatherVariant === 'shimmer' && (
              <g opacity={clampOpacity(0.88, mult)}>
                {[
                  { x: 184, y: 112, dur: '3.2s', delay: '0s' },
                  { x: 342, y: 84, dur: '4.1s', delay: '-1.3s' },
                  { x: 618, y: 92, dur: '3.7s', delay: '-2.0s' },
                  { x: 764, y: 124, dur: '4.4s', delay: '-0.8s' },
                  { x: 486, y: 132, dur: '3.5s', delay: '-1.7s' },
                ].map((sp, idx) => (
                  <g
                    key={idx}
                    transform={`translate(${sp.x}, ${sp.y})`}
                    className="bgfx-demo-star"
                    style={{ '--twinkle-dur': sp.dur, '--twinkle-delay': sp.delay } as React.CSSProperties}
                  >
                    <path d="M 0 -9 L 1.8 -1.8 L 9 0 L 1.8 1.8 L 0 9 L -1.8 1.8 L -9 0 L -1.8 -1.8 Z" fill="#FFFFFF" opacity="0.72" />
                  </g>
                ))}
              </g>
            )}
          </g>
        )}
      </svg>

      {/* 9. Warm Lit Minaret & Dome Accents — Aligned 1:1 with Theme5DynamicBackground's minimalist mosque */}
      {has('lit-minarets') && (
        <svg
          data-testid="effect-lit-minarets"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            opacity: clampOpacity(0.95, mult),
            transform: 'translate3d(0, 0, 0)',
          }}
          viewBox="0 0 960 540"
          fill="none"
          preserveAspectRatio="xMidYMid slice"
        >
          <defs>
            <radialGradient id={`finialGlow_${uid}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.92" />
              <stop offset="45%" stopColor="#F59E0B" stopOpacity="0.38" />
              <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`domeRim_${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.78" />
              <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.06" />
            </linearGradient>
          </defs>

          <g className="bgfx-demo-minaret-glow">
            {/* Glowing crescent/spire finials (aligned 1:1 with Jumu'ah Emerald Sanctuary) */}
            <circle cx="12" cy="130" r="7" fill={`url(#finialGlow_${uid})`} />
            <circle cx="12" cy="130" r="1.8" fill="#FEF9C3" />

            <circle cx="948" cy="130" r="7" fill={`url(#finialGlow_${uid})`} />
            <circle cx="948" cy="130" r="1.8" fill="#FEF9C3" />

            <circle cx="222.5" cy="78" r="10.5" fill={`url(#finialGlow_${uid})`} />
            <circle cx="222.5" cy="78" r="2.4" fill="#FEF9C3" />

            <circle cx="741.5" cy="60" r="11" fill={`url(#finialGlow_${uid})`} />
            <circle cx="741.5" cy="60" r="2.5" fill="#FEF9C3" />

            <circle cx="548" cy="146" r="14" fill={`url(#finialGlow_${uid})`} />
            <circle cx="548" cy="146" r="3" fill="#FEF9C3" />

            {/* Double Sherefe balcony collars & upper gallery lights */}
            <rect x="213.7" y="115.4" width="17.6" height="2.6" rx="0.6" fill="#FEF08A" opacity="0.88" />
            <rect x="213.7" y="159.4" width="17.6" height="2.6" rx="0.6" fill="#34D399" opacity="0.82" />
            <rect x="732.3" y="97.4" width="18.4" height="2.6" rx="0.6" fill="#FEF08A" opacity="0.90" />
            <rect x="732.3" y="147.4" width="18.4" height="2.6" rx="0.6" fill="#34D399" opacity="0.84" />
            <path
              d="M 221.6 115 L 221.6 108 Q 222.5 105.5 223.4 108 L 223.4 115 Z"
              fill="#FEF08A"
              opacity="0.92"
            />
            <path
              d="M 740.6 97 L 740.6 90 Q 741.5 87.5 742.4 90 L 742.4 97 Z"
              fill="#FEF08A"
              opacity="0.94"
            />

            {/* Golden rim light tracing Green Dome & glowing Bab as-Salam portal */}
            <path
              d="M 474 226 C 474 186 504 168 548 160 C 592 168 622 186 622 226"
              stroke={`url(#domeRim_${uid})`}
              strokeWidth="2.1"
              fill="none"
            />
            <path
              d="M 521 304 L 521 280 Q 528 265 548 260 Q 568 265 575 280 L 575 304 Z"
              stroke="#FEF08A"
              strokeWidth="1.5"
              fill="#34D399"
              fillOpacity="0.24"
              opacity="0.90"
            />
            <circle cx="548" cy="286" r="7" fill={`url(#finialGlow_${uid})`} />
          </g>
        </svg>
      )}
    </div>
  );
};
