import React, { useMemo, useState } from 'react';
import {
  BOTANICAL_COUNTDOWN_FALLBACK_GRADIENT,
  BOTANICAL_COUNTDOWN_VIDEO_SRC,
  BOTANICAL_DEW_MOTES,
  BOTANICAL_MINI_BLOOMS,
  BOTANICAL_VELVET_PALETTE,
  BOTANICAL_VIDEO_PLAYBACK_RATE,
  BOTANICAL_VIDEO_SRC,
  COMBINED_BOTANICAL_COUNTDOWN_SCRIM_BG,
  resolveBotanicalVideoRotationGeometry,
} from '../utils/theme5BotanicalTheme';

export interface Theme5BotanicalVideoBackgroundProps {
  className?: string;
  /** Lightweight static preview mode for the Settings Theme-5 gallery thumbnail. */
  compact?: boolean;
  /** Pauses subtle GPU ambient motion (e.g. Presentation Mode or low-power motion pause). */
  motionPaused?: boolean;
  /** Freezes video playback when covered by Settings or splash screen. */
  videoPaused?: boolean;
  /** Selects the dedicated cherry blossom countdown video plane when on the Countdown screen. */
  variant?: 'default' | 'countdown';
}

const COMBINED_BOTANICAL_SCRIM_BG = [
  'radial-gradient(circle at 12% 16%, rgba(244, 169, 192, 0.08) 0%, transparent 34%), radial-gradient(circle at 88% 84%, rgba(110, 231, 183, 0.07) 0%, transparent 36%)',
  BOTANICAL_VELVET_PALETTE.scrimVertical,
  BOTANICAL_VELVET_PALETTE.scrimBase,
].join(', ');

/**
 * Full-bleed 16:9 looping video background for the Theme-5 "Botanical Velvet" theme.
 *
 * Pre-rendered at native 1280x720 (16:9), 30fps CFR, H.264 Main@L3.1 with zero B-frames
 * and ref=1 for instant, zero-stutter hardware decoding on Android TV WebViews.
 * Wrapped in React.memo so 1-second clock ticks never reconcile the video subtree.
 */
export const Theme5BotanicalVideoBackground: React.FC<Theme5BotanicalVideoBackgroundProps> =
  React.memo(function Theme5BotanicalVideoBackground({
    className = '',
    compact = false,
    motionPaused = false,
    videoPaused = false,
    variant = 'default',
  }) {
    const isCountdownVariant = variant === 'countdown';
    const activeVideoSrc = isCountdownVariant ? BOTANICAL_COUNTDOWN_VIDEO_SRC : BOTANICAL_VIDEO_SRC;
    const activeFallbackBg = isCountdownVariant
      ? BOTANICAL_COUNTDOWN_FALLBACK_GRADIENT
      : BOTANICAL_VELVET_PALETTE.previewGradient;
    const activeScrimBg = isCountdownVariant
      ? COMBINED_BOTANICAL_COUNTDOWN_SCRIM_BG
      : COMBINED_BOTANICAL_SCRIM_BG;

    const [videoFailed, setVideoFailed] = useState(false);
    const [videoReady, setVideoReady] = useState(false);
    const videoRef = React.useRef<HTMLVideoElement | null>(null);
    const prevVideoSrcRef = React.useRef(activeVideoSrc);

    const geometry = useMemo(() => resolveBotanicalVideoRotationGeometry(), []);

    React.useEffect(() => {
      if (prevVideoSrcRef.current !== activeVideoSrc) {
        prevVideoSrcRef.current = activeVideoSrc;
        setVideoFailed(false);
        setVideoReady(false);
      }
    }, [activeVideoSrc]);

    React.useEffect(() => {
      if (compact || videoFailed) return;
      const el = videoRef.current;
      if (!el) return;
      el.defaultPlaybackRate = BOTANICAL_VIDEO_PLAYBACK_RATE;
      el.playbackRate = BOTANICAL_VIDEO_PLAYBACK_RATE;
      if (el.readyState >= 2) {
        setVideoReady(true);
      }
      if (videoPaused) {
        el.pause();
      } else {
        if (el.networkState === 0 && el.readyState === 0) {
          try {
            el.load();
          } catch {
            // Ignore transient load errors
          }
        }
        const p = el.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => {
            // Autoplay policies may defer until user gesture; fallback meadow gradient stays visible
          });
        }
      }
    }, [compact, videoPaused, videoFailed, activeVideoSrc]);

    if (compact) {
      return (
        <div
          data-testid="theme5-botanical-preview-bg"
          aria-hidden="true"
          className={`absolute inset-0 overflow-hidden pointer-events-none select-none ${className}`}
          style={{ background: BOTANICAL_VELVET_PALETTE.previewGradient }}
        >
          <svg
            viewBox="0 0 240 100"
            preserveAspectRatio="xMidYMid slice"
            className="absolute inset-0 w-full h-full opacity-90"
          >
            {/* Delicate nocturnal meadow foliage blades */}
            <g stroke="#14532D" strokeWidth="1.2" strokeLinecap="round" opacity="0.55" fill="none">
              <path d="M12 100 Q24 68 38 42" />
              <path d="M56 100 Q48 72 68 48" />
              <path d="M98 100 Q110 66 94 34" />
              <path d="M148 100 Q138 64 162 28" />
              <path d="M196 100 Q186 70 212 36" />
            </g>
            {/* Soft bloom glow halos */}
            {BOTANICAL_MINI_BLOOMS.map((b, i) => (
              <g key={i}>
                <circle cx={b.cx} cy={b.cy} r={b.r * 2.1} fill={b.color} opacity="0.16" />
                {[0, 60, 120, 180, 240, 300].map((angle) => {
                  const rad = (angle * Math.PI) / 180;
                  return (
                    <circle
                      key={angle}
                      cx={b.cx + Math.cos(rad) * (b.r * 0.56)}
                      cy={b.cy + Math.sin(rad) * (b.r * 0.56)}
                      r={b.r * 0.44}
                      fill={b.color}
                      opacity="0.88"
                    />
                  );
                })}
                <circle cx={b.cx} cy={b.cy} r={b.r * 0.34} fill={b.core} opacity="0.96" />
              </g>
            ))}
          </svg>
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse at 50% 45%, rgba(5,12,9,0.12) 0%, rgba(4,10,8,0.52) 100%)',
            }}
          />
        </div>
      );
    }

    return (
      <div
        data-testid="theme5-botanical-backdrop"
        data-video-variant={variant}
        aria-hidden="true"
        className={`absolute inset-0 overflow-hidden pointer-events-none select-none ${className}`}
        style={{
          backgroundColor: BOTANICAL_VELVET_PALETTE.obsidianBg,
        }}
      >
        {/* Persistent meadow gradient fallback kept beneath the video plane so dropped/blocked WebView video surfaces never render blank black */}
        <div
          data-testid="theme5-botanical-fallback-bg"
          className="absolute inset-0"
          style={{ background: activeFallbackBg }}
        />

        {/* Full-bleed native 16:9 hardware-decoded seamless-loop video plane (Main@L3.1, zero B-frames, 30fps @ 1.0x) */}
        {!videoFailed && (
          <div className="absolute inset-0 overflow-hidden">
            <video
              key={activeVideoSrc}
              ref={videoRef}
              data-testid="theme5-botanical-video"
              src={activeVideoSrc}
              autoPlay={!videoPaused}
              loop
              muted
              playsInline
              preload={videoPaused ? 'none' : 'auto'}
              controls={false}
              disablePictureInPicture
              disableRemotePlayback
              tabIndex={-1}
              onLoadedMetadata={(e) => {
                e.currentTarget.defaultPlaybackRate = BOTANICAL_VIDEO_PLAYBACK_RATE;
                e.currentTarget.playbackRate = BOTANICAL_VIDEO_PLAYBACK_RATE;
              }}
              onCanPlay={(e) => {
                setVideoReady(true);
                if (!videoPaused && e.currentTarget.paused) {
                  const p = e.currentTarget.play();
                  if (p && typeof p.catch === 'function') {
                    p.catch(() => {});
                  }
                }
              }}
              onLoadedData={() => setVideoReady(true)}
              onPlaying={() => setVideoReady(true)}
              onTimeUpdate={() => {
                if (!videoReady) setVideoReady(true);
              }}
              onError={() => setVideoFailed(true)}
              style={
                geometry.rotateDeg === 0
                  ? {
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      opacity: videoReady ? 1 : 0,
                      transition: 'opacity 320ms ease-out',
                      transform: 'translateZ(0)',
                      willChange: 'transform',
                    }
                  : {
                      position: 'absolute',
                      left: '50%',
                      top: '50%',
                      width: `${geometry.widthPercent}%`,
                      height: `${geometry.heightPercent}%`,
                      objectFit: 'cover',
                      opacity: videoReady ? 1 : 0,
                      transition: 'opacity 320ms ease-out',
                      transform: `translate(-50%, -50%) rotate(${geometry.rotateDeg}deg) scale(${geometry.baseScale})`,
                      transformOrigin: '50% 50%',
                      willChange: 'transform',
                    }
              }
            />
          </div>
        )}

        {/* Single merged radial scrim + top/bottom vignette + corner aura (1 fill pass instead of 3 over live video) */}
        <div
          data-testid="theme5-botanical-scrim"
          className="absolute inset-0"
          style={{
            backgroundImage: activeScrimBg,
            transform: 'translateZ(0)',
            isolation: 'isolate',
          }}
        />

        {/* Subtle floating champagne & sage dewlight motes (GPU transform/opacity only; zero box-shadow raster cost on all runtimes) */}
        {!motionPaused && (
          <div className="absolute inset-0 overflow-hidden" style={{ contain: 'layout style paint' }}>
            {BOTANICAL_DEW_MOTES.map((mote) => (
              <span
                key={mote.id}
                className="theme5-botanical-mote absolute rounded-full"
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

        {/* Razor-thin architectural corner hairlines framing the 16:9 sanctuary viewport */}
        <svg
          viewBox="0 0 960 540"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full opacity-80"
          style={{ transform: 'translateZ(0)' }}
        >
          <g
            stroke={BOTANICAL_VELVET_PALETTE.frameFiligreeColor}
            strokeWidth="0.9"
            fill="none"
            strokeLinecap="round"
          >
            {/* Top-left */}
            <path d="M 10 34 L 10 14 Q 10 10 14 10 L 34 10" />
            {/* Top-right */}
            <path d="M 926 10 L 946 10 Q 950 10 950 14 L 950 34" />
            {/* Bottom-left */}
            <path d="M 10 506 L 10 526 Q 10 530 14 530 L 34 530" />
            {/* Bottom-right */}
            <path d="M 926 530 L 946 530 Q 950 530 950 526 L 950 506" />
          </g>
        </svg>
      </div>
    );
  });

export default Theme5BotanicalVideoBackground;
