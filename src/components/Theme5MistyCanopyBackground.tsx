import React, { useState } from 'react';
import {
  MISTY_CANOPY_MOTES,
  MISTY_CANOPY_PALETTE,
  MISTY_CANOPY_WALLPAPER_SRC,
} from '../utils/theme5MistyCanopy';

export interface Theme5MistyCanopyBackgroundProps {
  className?: string;
  /** Lightweight thumbnail preview mode for the Settings Theme-5 gallery tile. */
  compact?: boolean;
  /** Pauses subtle GPU ambient motion (e.g., Presentation Mode or reduced motion). */
  motionPaused?: boolean;
  /** Slightly darkens wallpaper on takeover pages (Countdown / Active Namaz) for maximum digit contrast. */
  dimmed?: boolean;
}

/**
 * Full-bleed atmospheric backdrop for Theme-5 "Misty Canopy".
 * Renders the attached misty pine & autumn forest sunbeam wallpaper with
 * GPU-only breathing drift, subtle diagonal crepuscular light shimmer,
 * drifting pollen motes, and measured edge scrims that leave the central sunbeams clear.
 */
export const Theme5MistyCanopyBackground: React.FC<Theme5MistyCanopyBackgroundProps> =
  React.memo(function Theme5MistyCanopyBackground({
    className = '',
    compact = false,
    motionPaused = false,
    dimmed = false,
  }) {
    const [imgFailed, setImgFailed] = useState(false);

    if (compact) {
      return (
        <div
          data-testid="theme5-misty-canopy-preview-bg"
          aria-hidden="true"
          className={`absolute inset-0 overflow-hidden pointer-events-none select-none ${className}`}
          style={{ background: MISTY_CANOPY_PALETTE.previewGradient }}
        >
          {!imgFailed && (
            <img
              src={MISTY_CANOPY_WALLPAPER_SRC}
              alt=""
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
          )}
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(3, 13, 11, 0.34) 0%, rgba(3, 13, 11, 0.08) 46%, rgba(2, 10, 8, 0.72) 100%)',
            }}
          />
          {/* Mini signature layout hint: asymmetric hero clock + horizontal 5-slot dock */}
          <div className="relative z-10 w-full h-full flex flex-col justify-between p-2">
            <div className="flex items-center justify-between">
              <div className="h-[4px] w-16 rounded-sm bg-white/75" />
              <div className="h-[4px] w-8 rounded-sm bg-[#7CE8C6]/70" />
            </div>
            <div className="flex items-end justify-between gap-2 mb-1">
              <div className="flex flex-col gap-1">
                <div className="h-[14px] w-14 rounded-sm bg-white/90" />
                <div className="h-[2px] w-16 rounded-full bg-gradient-to-r from-[#7CE8C6] to-[#F4D372]" />
              </div>
              <div className="w-[36%] h-[30px] rounded-[5px] border border-[#BEEEDC]/30 bg-[#04100D]/60" />
            </div>
            <div className="grid grid-cols-5 gap-[2px] h-[14px]">
              {[0, 1, 2, 3, 4].map((slot) => (
                <div
                  key={slot}
                  className="rounded-[2px] border"
                  style={{
                    background:
                      slot === 3 ? 'rgba(244, 211, 114, 0.28)' : 'rgba(5, 20, 16, 0.68)',
                    borderColor:
                      slot === 3 ? 'rgba(244, 211, 114, 0.85)' : 'rgba(190, 238, 220, 0.22)',
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      );
    }

    return (
      <div
        data-testid="theme5-misty-canopy-bg"
        aria-hidden="true"
        className={`absolute inset-0 overflow-hidden pointer-events-none select-none ${className}`}
        style={{ background: MISTY_CANOPY_PALETTE.previewGradient }}
      >
        {/* Full-bleed wallpaper with ultra-subtle GPU-only breathing drift */}
        {!imgFailed && (
          <img
            src={MISTY_CANOPY_WALLPAPER_SRC}
            alt=""
            decoding="async"
            loading="eager"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className={`absolute inset-0 w-full h-full object-cover object-center ${
              motionPaused ? '' : 'theme5-misty-breathe'
            }`}
            style={{
              transform: 'scale(1.04) translate3d(0, 0, 0)',
            }}
          />
        )}

        {/* Subtle diagonal crepuscular sunbeam shimmer aligned with the forest rays (pure alpha compositing, no mix-blend-mode readback) */}
        <div
          className={`absolute -inset-[20%] ${motionPaused ? '' : 'theme5-misty-beam'}`}
          style={{
            background:
              'linear-gradient(128deg, transparent 18%, rgba(124, 232, 198, 0.085) 30%, transparent 40%, rgba(244, 211, 114, 0.065) 52%, transparent 64%, rgba(232, 137, 75, 0.04) 74%, transparent 86%)',
            opacity: dimmed ? 0.38 : 0.72,
          }}
        />

        {/* Measured top/bottom & focal-side scrims keeping the middle canopy glowing */}
        <div
          className="absolute inset-0"
          style={{
            background: `${MISTY_CANOPY_PALETTE.scrimRadial}, ${MISTY_CANOPY_PALETTE.scrimTopBottom}`,
            transform: 'translateZ(0)',
          }}
        />

        {/* Extra calm veil when used behind Countdown or Active Namaz takeover screens */}
        {dimmed && (
          <div
            className="absolute inset-0"
            style={{ background: 'rgba(3, 12, 10, 0.48)' }}
          />
        )}

        {/* Delicate forest pollen motes drifting along the diagonal sunbeams (zero box-shadow raster cost) */}
        {!dimmed && (
          <div className="absolute inset-0 overflow-hidden" style={{ contain: 'layout style paint' }}>
            {MISTY_CANOPY_MOTES.map((mote) => (
              <span
                key={mote.id}
                className={`absolute rounded-full ${motionPaused ? '' : 'theme5-misty-mote'}`}
                style={{
                  left: `${mote.leftPct}%`,
                  top: `${mote.topPct}%`,
                  width: `${mote.sizePx * 3}px`,
                  height: `${mote.sizePx * 3}px`,
                  backgroundImage: `radial-gradient(circle, ${mote.color} 0%, ${mote.color}88 30%, transparent 72%)`,
                  opacity: mote.opacity,
                  animationDuration: `${mote.durationSec}s`,
                  animationDelay: `${mote.delaySec}s`,
                }}
              />
            ))}
          </div>
        )}
      </div>
    );
  });
