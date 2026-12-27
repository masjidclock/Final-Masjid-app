import React from 'react';
import { APPLE_MISTY_TOKENS, M3_MISTY_TOKENS, MISTY_CANOPY_PALETTE } from '../utils/theme5MistyCanopy';

export interface MistySehriIftarTimes {
  sehri: { time: string; period: string };
  iftar: { time: string; period: string };
}

export function resolveMistySehriIftar(
  ramadanSehriEnd: string | undefined,
  ramadanIftar: string | undefined,
  fmt12: (hhmm: string) => { time: string; period: string }
): MistySehriIftarTimes | null {
  if (!ramadanSehriEnd || !ramadanIftar) return null;
  return {
    sehri: fmt12(ramadanSehriEnd),
    iftar: fmt12(ramadanIftar),
  };
}

interface MistySehriIftarStripProps {
  ramadanSehriEnd?: string;
  ramadanIftar?: string;
  fmt12: (hhmm: string) => { time: string; period: string };
  isEn: boolean;
  variant?: 'glass' | 'material' | 'apple' | 'inline' | 'bare';
  compact?: boolean;
  className?: string;
}

/**
 * Compact, high-contrast Sehri & Iftar strip styled for Theme-5 Misty Canopy
 * (Canopy Glass, Material Design 3, and Apple Liquid Glass layouts).
 * Always rendered whenever valid Sehri/Iftar times are provided.
 */
export const MistySehriIftarStrip: React.FC<MistySehriIftarStripProps> = React.memo(
  function MistySehriIftarStrip({
    ramadanSehriEnd,
    ramadanIftar,
    fmt12,
    isEn,
    variant = 'glass',
    compact = false,
    className = '',
  }) {
    const times = resolveMistySehriIftar(ramadanSehriEnd, ramadanIftar, fmt12);
    if (!times) return null;

    const p = MISTY_CANOPY_PALETTE;
    const m = M3_MISTY_TOKENS;
    const a = APPLE_MISTY_TOKENS;

    const sehriLabel = isEn ? 'Sehri' : 'सेहरी';
    const iftarLabel = isEn ? 'Iftar' : 'इफ़्तार';
    const textSize = compact ? 'text-[12px]' : 'text-[13px]';
    const timeSize = compact ? 'text-[13px]' : 'text-[14.5px]';

    const surfaceStyle: React.CSSProperties =
      variant === 'apple'
        ? {
            backgroundColor: a.surfaceElevated,
            backgroundImage: a.sheen,
            border: `1px solid ${a.border}`,
            backdropFilter: a.blur,
            WebkitBackdropFilter: a.blur,
            boxShadow: a.glassShadow,
            borderRadius: '9999px',
            padding: compact ? '4px 11px' : '5px 14px',
          }
        : variant === 'material'
        ? {
            backgroundColor: m.surfaceContainer,
            backdropFilter: m.scrimBlur,
            WebkitBackdropFilter: m.scrimBlur,
            boxShadow: m.elevation1,
            borderRadius: '9999px',
            padding: compact ? '4px 11px' : '5px 14px',
          }
        : variant === 'glass'
        ? {
            backgroundColor: p.glassSurfaceStrong,
            border: `1px solid ${p.glassBorder}`,
            backdropFilter: p.backdropFilter,
            WebkitBackdropFilter: p.backdropFilter,
            borderRadius: '9999px',
            padding: compact ? '4px 11px' : '5px 13px',
          }
        : {
            textShadow: variant === 'bare' ? '0 2px 10px rgba(0,0,0,0.9)' : undefined,
          };

    return (
      <div
        data-testid="misty-sehri-iftar"
        className={`inline-flex items-center gap-[9px] tabular-nums whitespace-nowrap shrink-0 ${textSize} ${className}`}
        style={surfaceStyle}
      >
        <span className="inline-flex items-baseline gap-[4px]">
          <span className="font-semibold" style={{ color: p.mistMint }}>
            {sehriLabel}
          </span>
          <span className={`font-bold ${timeSize}`} style={{ color: p.textMain }}>
            {times.sehri.time}
          </span>
          {!compact && (
            <span className="text-[9.5px] font-medium" style={{ color: p.textMuted }}>
              {times.sehri.period}
            </span>
          )}
        </span>
        <span aria-hidden="true" className="opacity-30" style={{ color: p.textMain }}>
          |
        </span>
        <span className="inline-flex items-baseline gap-[4px]">
          <span className="font-semibold" style={{ color: p.autumnAmber }}>
            {iftarLabel}
          </span>
          <span className={`font-bold ${timeSize}`} style={{ color: p.textMain }}>
            {times.iftar.time}
          </span>
          {!compact && (
            <span className="text-[9.5px] font-medium" style={{ color: p.textMuted }}>
              {times.iftar.period}
            </span>
          )}
        </span>
      </div>
    );
  }
);
