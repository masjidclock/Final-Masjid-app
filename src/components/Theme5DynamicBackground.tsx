import React, { useId } from 'react';
import {
  THEME5_DAY_PHASE_ORDER,
  THEME5_PHASE_SPECS,
  type Theme5DayPhase,
} from '../utils/theme5DynamicGlass';
import { useTvAnimationProfile } from '../hooks/useTvAnimationProfile';
import { getTvSafeTransition } from '../utils/tvAnimationEngine';
import {
  THEME5_STARFIELD_PIVOT,
  THEME5_STARFIELD_RINGS,
} from '../utils/theme5Starfield';

interface Theme5DynamicBackgroundProps {
  activePhase: Theme5DayPhase;
  compact?: boolean;
  motionPaused?: boolean;
  className?: string;
}

/**
 * Theme-5 Dynamic Ambient Glass Background
 *
 * Architectural design:
 * - Faithfully mirrors Theme-2's AppleTvBackground visual identity (luminous gradient canvas,
 *   dual soft radial ambient aura orbs, architectural mosque dome & twin-minaret watermark).
 * - Renders all 6 time-of-day atmospheric layers (Fajr, Morning, Afternoon, Asr, Evening, Night) stacked
 *   and crossfades ONLY GPU-composited `opacity` with `translate3d(0, 0, 0)`.
 * - Zero animated backdrop-filter, zero per-frame JS overhead, and zero repaint jank on Android TV.
 */
export const Theme5DynamicBackground = React.memo(function Theme5DynamicBackground({
  activePhase,
  compact = false,
  motionPaused = false,
  className = '',
}: Theme5DynamicBackgroundProps) {
  const uid = useId().replace(/:/g, '');
  const { profile } = useTvAnimationProfile();
  const activeSpec = THEME5_PHASE_SPECS[activePhase] ?? THEME5_PHASE_SPECS.night;

  // Compact preview cards (Settings gallery) only render the active phase layer to save DOM/GPU memory
  const phasesToRender: readonly Theme5DayPhase[] = compact
    ? [activePhase]
    : THEME5_DAY_PHASE_ORDER;

  const transitionCss = compact
    ? 'none'
    : getTvSafeTransition(profile, 'opacity 1400ms cubic-bezier(0.22, 1, 0.36, 1)', 'none');

  return (
    <div
      data-testid={compact ? undefined : 'tv-theme5-backdrop'}
      data-theme5-phase={activePhase}
      style={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        pointerEvents: 'none',
        backgroundColor: activeSpec.canvasBg,
      }}
      className={className}
      aria-hidden="true"
    >
      {/* Pre-painted GPU-composited phase layers — smooth opacity crossfade only */}
      {phasesToRender.map((phase) => {
        const spec = THEME5_PHASE_SPECS[phase];
        const a = spec.appleTheme;
        const l = spec.lighting;
        const isCurrent = phase === activePhase;

        return (
          <div
            key={phase}
            data-theme5-layer={phase}
            data-theme5-layer-active={isCurrent ? 'true' : 'false'}
            style={{
              position: 'absolute',
              inset: 0,
              background: a.bg,
              opacity: isCurrent ? 1 : 0,
              transition: transitionCss,
              transform: 'translate3d(0, 0, 0)',
              willChange: compact ? undefined : 'opacity',
            }}
          >
            {/* Theme-2 signature dual ambient radial glow orbs positioned by time of day */}
            <div
              style={{
                position: 'absolute',
                borderRadius: '9999px',
                background: `radial-gradient(ellipse at center, ${a.glow1} 0%, transparent 72%)`,
                width: compact ? '72%' : 620,
                height: compact ? '72%' : 420,
                top: compact ? '-28%' : l.orb1Top,
                left: l.orb1Left,
                opacity: l.orb1Opacity,
              }}
            />
            <div
              style={{
                position: 'absolute',
                borderRadius: '9999px',
                background: `radial-gradient(ellipse at center, ${a.glow2} 0%, transparent 72%)`,
                width: compact ? '68%' : 580,
                height: compact ? '68%' : 390,
                bottom: compact ? '-26%' : l.orb2Bottom,
                right: l.orb2Right,
                opacity: l.orb2Opacity,
              }}
            />

            {/* Directional time-of-day atmospheric light wash */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: l.ambientWash,
              }}
            />

            {/* Subtle horizon glow behind the architectural mosque silhouette */}
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 0,
                height: compact ? '58%' : '46%',
                background: l.horizonMist,
              }}
            />

            {/* Celestial sky layer matched to time of day */}
            {!compact && (
              <svg
                viewBox="0 0 960 540"
                preserveAspectRatio="xMidYMid slice"
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
                fill="none"
              >
                {/* Revolving celestial starfield for Evening dusk, Fajr pre-dawn, & Night */}
                {l.showStars && (
                  <g
                    data-testid={isCurrent ? 'theme5-revolving-starfield' : undefined}
                    opacity={l.starsOpacity}
                    transform={`translate(${THEME5_STARFIELD_PIVOT.x}, ${THEME5_STARFIELD_PIVOT.y})`}
                  >
                    {THEME5_STARFIELD_RINGS.map((ring) => (
                      <g
                        key={ring.id}
                        className={`${ring.cssClass}${!isCurrent || motionPaused ? ' tv-star-orbit-paused' : ''}`}
                      >
                        {/* Invisible symmetric bounds lock fill-box center strictly to (0, 0) */}
                        <rect
                          x={-ring.boundRadius}
                          y={-ring.boundRadius}
                          width={ring.boundRadius * 2}
                          height={ring.boundRadius * 2}
                          fill="#000000"
                          fillOpacity="0"
                        />
                        {ring.stars.map((pt, idx) => (
                          <g key={idx}>
                            {pt.isBright && (
                              <circle
                                cx={pt.x}
                                cy={pt.y}
                                r={pt.r * 2.3}
                                fill="#FEF3C7"
                                opacity={Number((pt.opacity * 0.24).toFixed(2))}
                              />
                            )}
                            <circle
                              cx={pt.x}
                              cy={pt.y}
                              r={pt.r}
                              fill={pt.tint}
                              opacity={pt.opacity}
                            />
                            {pt.isBright && (
                              <g
                                stroke="#FEF3C7"
                                strokeWidth="0.6"
                                opacity={Number((pt.opacity * 0.65).toFixed(2))}
                              >
                                <line x1={pt.x - 3.8} y1={pt.y} x2={pt.x + 3.8} y2={pt.y} />
                                <line x1={pt.x} y1={pt.y - 3.8} x2={pt.x} y2={pt.y + 3.8} />
                              </g>
                            )}
                          </g>
                        ))}
                      </g>
                    ))}
                  </g>
                )}

                {/* Fajr Pre-Dawn First Horizon Glow (Subh Sadiq breaking low behind the masjid) */}
                {l.celestialKind === 'fajr-horizon' && (
                  <g>
                    <ellipse cx="480" cy="516" rx="380" ry="122" fill="#FB923C" opacity="0.20" />
                    <ellipse cx="480" cy="526" rx="250" ry="76" fill={l.celestialColor} opacity="0.26" />
                    <ellipse cx="480" cy="536" rx="135" ry="36" fill="#FFF7ED" opacity="0.28" />
                  </g>
                )}

                {l.celestialKind === 'dawn-rise' && (
                  <g opacity="0.76">
                    <circle cx="448" cy="40" r="68" fill={l.celestialColor} opacity="0.16" />
                    <circle cx="448" cy="40" r="28" fill={l.celestialColor} opacity="0.26" />
                    <circle cx="448" cy="40" r="12" fill="#FFFFFF" opacity="0.34" />
                  </g>
                )}

                {l.celestialKind === 'midday-sun' && (
                  <g opacity="0.52">
                    <circle cx="512" cy="48" r="76" fill={l.celestialColor} opacity="0.14" />
                    <circle cx="512" cy="48" r="28" fill={l.celestialColor} opacity="0.22" />
                  </g>
                )}

                {l.celestialKind === 'asr-sun' && (
                  <g opacity="0.64">
                    <circle cx="626" cy="86" r="82" fill="#F59E0B" opacity="0.15" />
                    <circle cx="626" cy="86" r="36" fill={l.celestialColor} opacity="0.24" />
                    <circle cx="626" cy="86" r="14" fill="#FFFBEB" opacity="0.34" />
                  </g>
                )}

                {l.celestialKind === 'sunset-glow' && (
                  <g opacity="0.62">
                    <circle cx="764" cy="348" r="84" fill={l.celestialColor} opacity="0.18" />
                    <circle cx="764" cy="348" r="34" fill={l.celestialColor} opacity="0.24" />
                  </g>
                )}

                {l.celestialKind === 'night-crescent' && (
                  <g opacity="0.92" transform="translate(474, 48)">
                    <circle cx="0" cy="0" r="58" fill={l.celestialColor} opacity="0.14" />
                    <circle cx="0" cy="0" r="28" fill={l.celestialColor} opacity="0.22" />
                    <path
                      d="M 15.5 10.1 A 18.5 18.5 0 1 1 -1.0 -18.5 A 16.4 16.4 0 0 0 15.5 10.1 Z"
                      fill={l.celestialColor}
                      opacity="0.94"
                    />
                  </g>
                )}
              </svg>
            )}
          </div>
        );
      })}

      {/* Minimalistic Mosque Architecture — Jumu'ah Emerald-Gold Sanctuary (Ribbed Green Dome, Madinah Sherefe Minarets & Courtyard Umbrellas) */}
      <svg
        data-testid={compact ? undefined : 'theme5-minimal-mosque'}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          transform: 'translate3d(0, 0, 0)',
        }}
        viewBox="0 0 960 540"
        fill="none"
        preserveAspectRatio={compact ? 'xMidYMax slice' : 'xMidYMid slice'}
      >
        <defs>
          <radialGradient id={`theme5HorizonAura_${uid}`} cx="50%" cy="54%" r="54%">
            <stop offset="0%" stopColor="#10B981" stopOpacity="0.30" />
            <stop offset="42%" stopColor={activeSpec.lighting.celestialColor} stopOpacity="0.20" />
            <stop offset="76%" stopColor={activeSpec.lighting.mosqueTopColor} stopOpacity="0.08" />
            <stop offset="100%" stopColor={activeSpec.lighting.mosqueTopColor} stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`theme5JumuahEmeraldGlow_${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#34D399" stopOpacity="0.40" />
            <stop offset="48%" stopColor="#10B981" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#047857" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`theme5MosqueBody_${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={activeSpec.lighting.celestialColor} stopOpacity="0.38" />
            <stop offset="48%" stopColor="#34D399" stopOpacity="0.20" />
            <stop offset="86%" stopColor={activeSpec.lighting.mosqueTopColor} stopOpacity="0.07" />
            <stop offset="100%" stopColor={activeSpec.lighting.mosqueTopColor} stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`theme5GreenDome_${uid}`} x1="0.18" y1="0" x2="0.82" y2="1">
            <stop offset="0%" stopColor="#6EE7B7" stopOpacity="0.70" />
            <stop offset="38%" stopColor="#10B981" stopOpacity="0.54" />
            <stop offset="78%" stopColor="#047857" stopOpacity="0.38" />
            <stop offset="100%" stopColor={activeSpec.lighting.mosqueBottomColor} stopOpacity="0.14" />
          </linearGradient>
          <linearGradient id={`theme5UmbrellaCanopy_${uid}`} x1="0.5" y1="0" x2="0.5" y2="1">
            <stop offset="0%" stopColor={activeSpec.lighting.celestialColor} stopOpacity="0.46" />
            <stop offset="60%" stopColor="#34D399" stopOpacity="0.24" />
            <stop offset="100%" stopColor={activeSpec.lighting.mosqueTopColor} stopOpacity="0.08" />
          </linearGradient>
          <linearGradient id={`theme5MinaretShaft_${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={activeSpec.lighting.celestialColor} stopOpacity="0.54" />
            <stop offset="62%" stopColor="#6EE7B7" stopOpacity="0.22" />
            <stop offset="100%" stopColor={activeSpec.lighting.mosqueTopColor} stopOpacity="0.05" />
          </linearGradient>
          <linearGradient id={`theme5WaterReflect_${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#34D399" stopOpacity="0.28" />
            <stop offset="45%" stopColor={activeSpec.lighting.celestialColor} stopOpacity="0.16" />
            <stop offset="100%" stopColor={activeSpec.lighting.mosqueTopColor} stopOpacity="0" />
          </linearGradient>
          <radialGradient id={`theme5SoftHorizon_${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#34D399" stopOpacity="0.24" />
            <stop offset="55%" stopColor={activeSpec.lighting.celestialColor} stopOpacity="0.12" />
            <stop offset="100%" stopColor={activeSpec.lighting.mosqueTopColor} stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`theme5FinialGlow_${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.96" />
            <stop offset="42%" stopColor="#34D399" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`theme5DomeRim_${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.92" />
            <stop offset="58%" stopColor="#34D399" stopOpacity="0.56" />
            <stop offset="100%" stopColor={activeSpec.lighting.mosqueTopColor} stopOpacity="0.10" />
          </linearGradient>
          <clipPath id={`theme5GreenDomeClip_${uid}`}>
            <path d="M 474 226 C 474 186 504 168 548 160 C 592 168 622 186 622 226 Z" />
          </clipPath>
        </defs>

        <g transform={compact ? 'translate(480, 405) scale(0.84) translate(-510, -242)' : undefined}>
          {/* Lush Emerald-Gold Jumu'ah Horizon & Dome Radiance */}
          <ellipse cx="520" cy="252" rx="430" ry="136" fill={`url(#theme5HorizonAura_${uid})`} />
          <ellipse cx="548" cy="212" rx="150" ry="86" fill={`url(#theme5JumuahEmeraldGlow_${uid})`} />

          {/* Monumental Madinah Cylindrical Twin Minarets with Double Sherefe Balconies (Left cx=222.5, Right cx=741.5 — crisp inside open HUD gaps) */}
          {[
            { mx: 222.5, topY: 118, midBalcY: 162, spireTop: 88, finialY: 78, w: 5.2 },
            { mx: 741.5, topY: 100, midBalcY: 150, spireTop: 71, finialY: 60, w: 5.6 },
          ].map((tw) => {
            const left = tw.mx - tw.w;
            const spireW = tw.w * 0.85;
            return (
              <g key={`madinah-minaret-${tw.mx}`}>
                {/* Fluted cylindrical stone shaft */}
                <rect
                  x={left}
                  y={tw.topY}
                  width={tw.w * 2}
                  height={308 - tw.topY}
                  fill={`url(#theme5MinaretShaft_${uid})`}
                />
                <line x1={left} y1={tw.topY} x2={left} y2="308" stroke={`url(#theme5DomeRim_${uid})`} strokeWidth="0.85" opacity="0.65" />
                <line x1={tw.mx + tw.w} y1={tw.topY} x2={tw.mx + tw.w} y2="308" stroke={`url(#theme5DomeRim_${uid})`} strokeWidth="0.85" opacity="0.65" />
                {/* Vertical cylindrical flute highlights */}
                <line x1={tw.mx - 1.7} y1={tw.topY + 4} x2={tw.mx - 1.7} y2="304" stroke="#6EE7B7" strokeWidth="0.6" opacity="0.38" />
                <line x1={tw.mx + 1.7} y1={tw.topY + 4} x2={tw.mx + 1.7} y2="304" stroke="#FDE68A" strokeWidth="0.6" opacity="0.38" />

                {/* Double Sherefe (emerald-gold cantilevered balconies) + tiny Friday qandil teardrops */}
                {[tw.midBalcY, tw.topY].map((by, bIdx) => (
                  <g key={`sherefe-${tw.mx}-${bIdx}`}>
                    <path
                      d={`M ${tw.mx - tw.w - 3.6} ${by} L ${tw.mx + tw.w + 3.6} ${by} L ${tw.mx + tw.w + 1.4} ${by + 5} L ${tw.mx - tw.w - 1.4} ${by + 5} Z`}
                      fill="#10B981"
                      fillOpacity="0.48"
                      stroke="#FDE68A"
                      strokeWidth="0.85"
                    />
                    <rect
                      x={tw.mx - tw.w - 3.6}
                      y={by - 2.6}
                      width={tw.w * 2 + 7.2}
                      height="2.6"
                      rx="0.6"
                      fill="#FEF08A"
                      opacity="0.82"
                    />
                    {/* Twin tiny hanging qandil lamps under balcony */}
                    {[-tw.w - 1.8, tw.w + 1.8].map((lx, lIdx) => (
                      <g key={`qandil-${tw.mx}-${bIdx}-${lIdx}`}>
                        <line x1={tw.mx + lx} y1={by + 1} x2={tw.mx + lx} y2={by + 6} stroke="#FDE68A" strokeWidth="0.6" opacity="0.78" />
                        <circle cx={tw.mx + lx} cy={by + 7.2} r="1.3" fill="#FEF08A" opacity="0.92" />
                      </g>
                    ))}
                  </g>
                ))}

                {/* Upper lantern gallery arches */}
                <rect
                  x={tw.mx - spireW}
                  y={tw.spireTop + 16}
                  width={spireW * 2}
                  height={tw.topY - (tw.spireTop + 16)}
                  fill={`url(#theme5GreenDome_${uid})`}
                />
                {[-2.2, 0, 2.2].map((ax) => (
                  <path
                    key={`lantern-arch-${tw.mx}-${ax}`}
                    d={`M ${tw.mx + ax - 0.9} ${tw.topY - 3} L ${tw.mx + ax - 0.9} ${tw.spireTop + 21} Q ${tw.mx + ax} ${tw.spireTop + 18.5} ${tw.mx + ax + 0.9} ${tw.spireTop + 21} L ${tw.mx + ax + 0.9} ${tw.topY - 3} Z`}
                    fill="#FEF08A"
                    opacity="0.90"
                  />
                ))}

                {/* Fluted Madinah conical-bullet emerald-gold spire */}
                <path
                  d={`M ${tw.mx - spireW - 0.8} ${tw.spireTop + 16} Q ${tw.mx - spireW * 0.55} ${tw.spireTop + 5} ${tw.mx} ${tw.spireTop} Q ${tw.mx + spireW * 0.55} ${tw.spireTop + 5} ${tw.mx + spireW + 0.8} ${tw.spireTop + 16} Z`}
                  fill={`url(#theme5GreenDome_${uid})`}
                  stroke="#FDE68A"
                  strokeWidth="1.05"
                />
                {/* Crescent finial */}
                <rect x={tw.mx - 0.55} y={tw.finialY + 2} width="1.1" height={tw.spireTop - tw.finialY - 1} fill="#FDE68A" opacity="0.94" />
                <circle cx={tw.mx} cy={tw.finialY} r="10.5" fill={`url(#theme5FinialGlow_${uid})`} />
                <path
                  d={`M ${tw.mx + 1.2} ${tw.finialY - 2.9} A 3.2 3.2 0 1 0 ${tw.mx + 1.2} ${tw.finialY + 2.9} A 2.4 2.4 0 1 1 ${tw.mx + 1.2} ${tw.finialY - 2.9} Z`}
                  fill="#FEF9C3"
                />
              </g>
            );
          })}

          {/* Far-Left & Far-Right Border Sanctuary Minarets (cx=12 & cx=948) */}
          {[12, 948].map((px) => (
            <g key={`jumuah-edge-pier-${px}`}>
              <rect x={px - 4.5} y="152" width="9" height="156" fill={`url(#theme5MinaretShaft_${uid})`} />
              <rect x={px - 6.5} y="150" width="13" height="3" rx="0.8" fill="#34D399" opacity="0.72" />
              <path
                d={`M ${px - 4.5} 150 Q ${px - 2.5} 139 ${px} 136 Q ${px + 2.5} 139 ${px + 4.5} 150 Z`}
                fill={`url(#theme5GreenDome_${uid})`}
                stroke="#FDE68A"
                strokeWidth="0.9"
              />
              <circle cx={px} cy="130" r="6.5" fill={`url(#theme5FinialGlow_${uid})`} />
              <circle cx={px} cy="130" r="1.7" fill="#FEF9C3" opacity="0.92" />
            </g>
          ))}

          {/* Four Madinah Courtyard Shading Umbrella Canopies (Mizallat) — flanking Green Dome & wings cleanly below y=236 */}
          {[
            { ux: 114, topY: 238, span: 42 },
            { ux: 374, topY: 236, span: 38 },
            { ux: 682, topY: 236, span: 38 },
            { ux: 852, topY: 238, span: 42 },
          ].map((umb) => (
            <g key={`madinah-umbrella-${umb.ux}`}>
              {/* Slender courtyard canopy pillar */}
              <rect x={umb.ux - 1.6} y={umb.topY + 14} width="3.2" height={272 - (umb.topY + 14)} fill={`url(#theme5MinaretShaft_${uid})`} />
              {/* Inverted lotus shading canopy wings */}
              <path
                d={`M ${umb.ux - umb.span} ${umb.topY + 6} Q ${umb.ux - umb.span * 0.45} ${umb.topY + 14} ${umb.ux} ${umb.topY + 16} Q ${umb.ux + umb.span * 0.45} ${umb.topY + 14} ${umb.ux + umb.span} ${umb.topY + 6} L ${umb.ux + umb.span * 0.72} ${umb.topY} L ${umb.ux - umb.span * 0.72} ${umb.topY} Z`}
                fill={`url(#theme5UmbrellaCanopy_${uid})`}
                stroke="#34D399"
                strokeWidth="0.85"
                opacity="0.72"
              />
              {/* Fine golden structural umbrella ribs */}
              {[-umb.span * 0.65, 0, umb.span * 0.65].map((rx, rIdx) => (
                <line
                  key={`umb-rib-${umb.ux}-${rIdx}`}
                  x1={umb.ux}
                  y1={umb.topY + 16}
                  x2={umb.ux + rx}
                  y2={umb.topY + 2}
                  stroke="#FDE68A"
                  strokeWidth="0.7"
                  opacity="0.58"
                />
              ))}
            </g>
          ))}

          {/* Hero Centerpiece: Sacred Emerald Green Dome (Qubbat al-Khadra, cx=548 — crystal clear below Midday & Asr suns) */}
          {/* Octagonal limestone drum with 5 arched clerestory lights */}
          <rect
            x="472"
            y="226"
            width="152"
            height="32"
            fill={`url(#theme5MosqueBody_${uid})`}
            stroke={`url(#theme5DomeRim_${uid})`}
            strokeWidth="0.95"
          />
          {[498, 523, 548, 573, 598].map((dx) => (
            <line key={`drum-facet-${dx}`} x1={dx} y1="226" x2={dx} y2="258" stroke="#6EE7B7" strokeWidth="0.65" opacity="0.34" />
          ))}
          {[485, 510.5, 548, 585.5, 611].map((wx) => (
            <path
              key={`drum-win-${wx}`}
              d={`M ${wx - 4} 252 L ${wx - 4} 240 Q ${wx} 234.5 ${wx + 4} 240 L ${wx + 4} 252 Z`}
              fill="#FEF08A"
              opacity="0.58"
            />
          ))}
          {/* Green Dome body + golden rim + vertical scalloped ribs */}
          <path
            d="M 474 226 C 474 186 504 168 548 160 C 592 168 622 186 622 226 Z"
            fill={`url(#theme5GreenDome_${uid})`}
          />
          <g clipPath={`url(#theme5GreenDomeClip_${uid})`} opacity="0.46">
            {[-54, -36, -18, 0, 18, 36, 54].map((rx) => (
              <path
                key={`green-dome-rib-${rx}`}
                d={`M ${548 + rx * 1.28} 226 Q ${548 + rx * 0.72} 186 548 160`}
                stroke="#FDE68A"
                strokeWidth="0.85"
                fill="none"
              />
            ))}
          </g>
          <path
            d="M 474 226 C 474 186 504 168 548 160 C 592 168 622 186 622 226"
            stroke={`url(#theme5DomeRim_${uid})`}
            strokeWidth="2.1"
            fill="none"
          />
          {/* Green Dome golden crescent finial */}
          <rect x="547.2" y="148" width="1.6" height="13" rx="0.8" fill="#FDE68A" opacity="0.96" />
          <circle cx="548" cy="146" r="14" fill={`url(#theme5FinialGlow_${uid})`} />
          <path
            d="M 549.6 142.3 A 4.0 4.0 0 1 0 549.6 149.7 A 3.0 3.0 0 1 1 549.6 142.3 Z"
            fill="#FEF9C3"
          />

          {/* Panoramic Jumu'ah Sanctuary Facade & Illuminated Emerald-Gold Arcade (cleanly visible along open y=262..305 band) */}
          <path
            d="M 16 266 L 944 266 L 960 314 L 0 314 Z"
            fill={`url(#theme5MosqueBody_${uid})`}
          />
          {/* Delicate horizontal emerald-gold frieze crest line across full sanctuary */}
          <line x1="20" y1="266" x2="940" y2="266" stroke="#34D399" strokeWidth="1.2" opacity="0.68" />
          <line x1="20" y1="270" x2="940" y2="270" stroke="#FDE68A" strokeWidth="0.9" strokeDasharray="8 6" opacity="0.62" />

          {/* Rhythmic Pointed Friday Sanctuary Arches across wings & center corridor */}
          {[68, 152, 266, 338, 412, 684, 782, 858, 912].map((ax, idx) => (
            <g key={`jumuah-bay-${ax}`}>
              <path
                d={`M ${ax - 13} 303 L ${ax - 13} 285 Q ${ax - 8} 276 ${ax} 274 Q ${ax + 8} 276 ${ax + 13} 285 L ${ax + 13} 303 Z`}
                fill={idx % 2 === 0 ? '#10B981' : '#FDE68A'}
                fillOpacity={idx % 2 === 0 ? '0.26' : '0.20'}
                stroke={idx % 2 === 0 ? '#6EE7B7' : '#FDE68A'}
                strokeWidth="0.95"
                opacity="0.72"
              />
            </g>
          ))}

          {/* Grand Central Bab as-Salam Friday Portal & Glowing Suspended Sanctuary Lamp (cx=548, open y=279..304 strip!) */}
          <g>
            {/* Stepped Pishtaq rectangular frame */}
            <rect
              x="510"
              y="256"
              width="76"
              height="48"
              fill="#064E3B"
              fillOpacity="0.34"
              stroke="#FDE68A"
              strokeWidth="1.35"
              opacity="0.88"
            />
            {/* Pointed emerald-gold voussoir portal arch */}
            <path
              d="M 521 304 L 521 280 Q 528 265 548 260 Q 568 265 575 280 L 575 304 Z"
              fill="#10B981"
              fillOpacity="0.34"
              stroke="#FDE68A"
              strokeWidth="1.5"
            />
            {/* Inner warm golden mihrab glow */}
            <path
              d="M 530 304 L 530 284 Q 535 273 548 270 Q 561 273 566 284 L 566 304 Z"
              fill="#FEF08A"
              fillOpacity="0.36"
              stroke="#6EE7B7"
              strokeWidth="0.9"
            />
            {/* Hanging Friday Fanoos Lamp inside central Bab as-Salam arch */}
            <line x1="548" y1="270" x2="548" y2="282" stroke="#FEF08A" strokeWidth="0.9" opacity="0.9" />
            <polygon points="548,281 552,286 548,292 544,286" fill="#FEF9C3" opacity="0.94" />
            <circle cx="548" cy="286" r="7" fill={`url(#theme5FinialGlow_${uid})`} />
          </g>

          {/* Emerald-Gold Marble Forecourt Horizon Line & Shimmering Reflections */}
          <ellipse cx="520" cy="306" rx="435" ry="18" fill={`url(#theme5SoftHorizon_${uid})`} />
          <path d="M 508 306 L 588 306 L 568 344 L 528 344 Z" fill={`url(#theme5WaterReflect_${uid})`} />
          <path d="M 735 306 L 748 306 L 744.5 342 L 738.5 342 Z" fill={`url(#theme5WaterReflect_${uid})`} />
          <path d="M 216 306 L 229 306 L 225.5 338 L 219.5 338 Z" fill={`url(#theme5WaterReflect_${uid})`} />
        </g>
      </svg>
    </div>
  );
});
