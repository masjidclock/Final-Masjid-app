import React, { useId } from 'react';
import type { MasjidHorizonSpec } from '../utils/masjidHorizonTheme';

function makeRng(seed: number) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const STARS_FULL = (() => {
  const rng = makeRng(7);
  const out: { cx: string; cy: string; r: string; opacity: string }[] = [];
  for (let i = 0; i < 190; i++) {
    const x = rng() * 1672;
    const y = rng() * 520;
    if (Math.hypot(x - 1081, y - 100) < 60) continue;
    out.push({
      cx: x.toFixed(1),
      cy: y.toFixed(1),
      r: (0.5 + rng() * 1.2).toFixed(2),
      opacity: (0.25 + rng() * 0.65).toFixed(2),
    });
  }
  return out;
})();

const STARS_DIM = (() => {
  const rng = makeRng(17);
  const out: { cx: string; cy: string; r: string; opacity: string }[] = [];
  for (let i = 0; i < 110; i++) {
    const x = rng() * 1672;
    const y = rng() * 380;
    if (Math.hypot(x - 1300, y - 130) < 55) continue;
    out.push({
      cx: x.toFixed(1),
      cy: y.toFixed(1),
      r: (0.5 + rng() * 1.1).toFixed(2),
      opacity: (0.15 + rng() * 0.4).toFixed(2),
    });
  }
  return out;
})();

const GROUND_LIGHTS = (() => {
  const rng = makeRng(21);
  const out: { x: string; y: string }[] = [];
  for (let i = 0; i < 52; i++) {
    const x = rng() < 0.55 ? rng() * 640 : 1010 + rng() * 662;
    const y = 546 + rng() * 30;
    out.push({ x: x.toFixed(1), y: y.toFixed(1) });
  }
  return out;
})();

const CANOPY_BLOBS = (() => {
  const specs: [number, number, number, number, number, number][] = [
    [90, 120, 220, 190, 36, 3],
    [120, 480, 150, 78, 14, 5],
    [1520, 505, 190, 78, 18, 9],
    [1610, 400, 100, 60, 8, 11],
    [20, 340, 60, 120, 8, 13],
  ];
  const blobs: {
    cx: string;
    cy: string;
    r: string;
    fill: string;
    highlight?: { cx: string; cy: string; r: string };
  }[] = [];
  for (const [cx0, cy0, rx, ry, n, seed] of specs) {
    const r = makeRng(seed);
    for (let i = 0; i < n; i++) {
      const a = r() * 6.283;
      const d = Math.sqrt(r());
      const x = cx0 + Math.cos(a) * rx * d;
      const y = cy0 + Math.sin(a) * ry * d;
      const rad = 30 + r() * 42;
      const fill = r() < 0.5 ? '#07141f' : '#0a2116';
      const hasHighlight = r() < 0.45;
      blobs.push({
        cx: x.toFixed(1),
        cy: y.toFixed(1),
        r: rad.toFixed(1),
        fill,
        highlight: hasHighlight
          ? {
              cx: (x + 8).toFixed(1),
              cy: (y - 8).toFixed(1),
              r: (rad * 0.45).toFixed(1),
            }
          : undefined,
      });
    }
  }
  return blobs;
})();

const PALM_SPECS: [number, number, number, number][] = [
  [1100, 585, 108, 6],
  [1442, 585, 150, -10],
  [1335, 585, 74, 4],
  [275, 585, 62, -4],
  [556, 585, 46, 3],
];

const PALM_ANGLES = [-175, -148, -122, -98, -74, -50, -24, 4, 28];

const HALL_WINDOWS = (() => {
  const xs: number[] = [];
  for (let x = 662; x < 1000; x += 30) {
    if (x > 740 && x < 900) continue;
    xs.push(x);
  }
  return xs;
})();

function renderDome(
  cx: number,
  base: number,
  rx: number,
  h: number,
  domeGradRef: string,
  key: string
) {
  return (
    <g key={key}>
      <path
        d={`M${cx - rx} ${base} C${cx - rx} ${base - h * 0.62} ${cx - rx * 0.5} ${base - h * 0.92} ${cx} ${base - h} C${cx + rx * 0.5} ${base - h * 0.92} ${cx + rx} ${base - h * 0.62} ${cx + rx} ${base} Z`}
        fill={domeGradRef}
      />
      <rect x={cx - 1} y={base - h - 11} width={2} height={12} fill="#f2d48a" />
    </g>
  );
}

function renderMinaret(
  x: number,
  w: number,
  top: number,
  rings: number[],
  wallGradRef: string,
  domeGradRef: string,
  key: string
) {
  const capH = w * 1.7;
  const slitYs: number[] = [];
  for (let y = top + capH + 24; y < 565; y += 44) slitYs.push(y);
  return (
    <g key={key}>
      <rect x={x - w / 2} y={top + capH} width={w} height={585 - top - capH} fill={wallGradRef} />
      {renderDome(x, top + capH, w / 2 + 3, capH, domeGradRef, `${key}-dome`)}
      {rings.map((y) => (
        <React.Fragment key={`${key}-ring-${y}`}>
          <rect x={x - w / 2 - 6} y={y} width={w + 12} height={6} rx={2} fill="#efdcaa" />
          <rect x={x - w / 2 - 3} y={y + 6} width={w + 6} height={3} fill="#8b7f6a" opacity={0.7} />
        </React.Fragment>
      ))}
      {slitYs.map((y) => (
        <rect
          key={`${key}-slit-${y}`}
          x={x - 3}
          y={y}
          width={6}
          height={14}
          rx={3}
          fill="#ffd58a"
          opacity={0.8}
        />
      ))}
    </g>
  );
}

export const MasjidHorizonBackground = React.memo(function MasjidHorizonBackground({
  spec,
  compact = false,
  className = 'w-full h-full object-cover absolute inset-0 z-0 select-none pointer-events-none',
}: {
  spec: MasjidHorizonSpec;
  compact?: boolean;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const skyId = `hz_sky_${uid}`;
  const glowId = `hz_glow_${uid}`;
  const wallId = `hz_wall_${uid}`;
  const domeId = `hz_dome_${uid}`;
  const groundId = `hz_ground_${uid}`;
  const moonGId = `hz_moonG_${uid}`;
  const moonHaloId = `hz_moonH_${uid}`;
  const crescentMaskId = `hz_cresc_${uid}`;
  const softId = `hz_soft_${uid}`;
  const hazeId = `hz_haze_${uid}`;

  const stopTransition: React.CSSProperties = {
    transition: 'stop-color 1.4s ease',
  };

  return (
    <svg
      data-testid="masjid-horizon-svg"
      data-horizon-variant={spec.variant}
      viewBox="0 0 1672 941"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={skyId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={spec.skyStops[0]} style={stopTransition} />
          <stop offset="0.34" stopColor={spec.skyStops[1]} style={stopTransition} />
          <stop offset="0.6" stopColor={spec.skyStops[2]} style={stopTransition} />
          <stop offset="1" stopColor={spec.skyStops[3]} style={stopTransition} />
        </linearGradient>

        <radialGradient id={glowId} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={spec.glowStops[0]} style={stopTransition} />
          <stop offset="0.5" stopColor={spec.glowStops[1]} style={stopTransition} />
          <stop offset="1" stopColor={spec.glowStops[2]} style={stopTransition} />
        </radialGradient>

        <linearGradient id={wallId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5d6f9e" />
          <stop offset="0.55" stopColor="#b5b3a8" />
          <stop offset="1" stopColor="#f3dca8" />
        </linearGradient>

        <linearGradient id={domeId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8fa0cc" />
          <stop offset="1" stopColor="#f6ecd0" />
        </linearGradient>

        <linearGradient id={groundId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#10303a" />
          <stop offset="0.3" stopColor="#0a1f2d" />
          <stop offset="1" stopColor="#040d1a" />
        </linearGradient>

        <radialGradient id={moonGId} cx="0.38" cy="0.36" r="0.75">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.6" stopColor="#dfe4ee" />
          <stop offset="1" stopColor="#a9b3c8" />
        </radialGradient>

        <radialGradient id={moonHaloId} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#bcd6ff" stopOpacity="0.45" />
          <stop offset="1" stopColor="#bcd6ff" stopOpacity="0" />
        </radialGradient>

        <mask id={crescentMaskId}>
          <rect x="1230" y="60" width="140" height="140" fill="#fff" />
          <circle cx="1318" cy="112" r="30" fill="#000" />
        </mask>

        {!compact && (
          <>
            <filter id={softId} x="-10%" y="-10%" width="120%" height="120%">
              <feGaussianBlur stdDeviation="1.6" />
            </filter>
            <filter id={hazeId} x="-20%" y="-50%" width="140%" height="200%">
              <feGaussianBlur stdDeviation="9" />
            </filter>
          </>
        )}
      </defs>

      {/* Sky */}
      <rect width="1672" height="941" fill={`url(#${skyId})`} />

      {/* Stars */}
      {spec.showStarsFull && (
        <g>
          {STARS_FULL.map((s, idx) => (
            <circle key={idx} cx={s.cx} cy={s.cy} r={s.r} fill="#ffffff" opacity={s.opacity} />
          ))}
        </g>
      )}
      {spec.showStarsDim && (
        <g>
          {STARS_DIM.map((s, idx) => (
            <circle key={idx} cx={s.cx} cy={s.cy} r={s.r} fill="#ffffff" opacity={s.opacity} />
          ))}
        </g>
      )}

      {/* Celestial Body */}
      {spec.celestialMode === 'moonFull' && (
        <g>
          <circle cx="1081" cy="100" r="92" fill={`url(#${moonHaloId})`} />
          <circle cx="1081" cy="100" r="39" fill={`url(#${moonGId})`} />
          <g fill="#8892a8" opacity="0.32">
            <ellipse cx="1068" cy="88" rx="11" ry="8" />
            <ellipse cx="1094" cy="112" rx="13" ry="9" />
            <ellipse cx="1072" cy="116" rx="7" ry="5" />
            <ellipse cx="1098" cy="84" rx="6" ry="5" />
          </g>
        </g>
      )}

      {spec.celestialMode === 'moonCrescent' && (
        <g>
          <circle cx="1300" cy="130" r="60" fill={`url(#${moonHaloId})`} />
          <circle cx="1300" cy="130" r="32" fill={`url(#${moonGId})`} mask={`url(#${crescentMaskId})`} />
        </g>
      )}

      {spec.celestialMode === 'sunDhuhr' && (
        <g>
          <circle cx="836" cy="130" r="105" fill={`url(#${glowId})`} />
          <circle cx="836" cy="130" r="50" fill="#fff6d8" />
          <g stroke="#fff6d8" strokeWidth="6" strokeLinecap="round" opacity="0.85">
            {Array.from({ length: 12 }, (_, idx) => (
              <line
                key={idx}
                x1="836"
                y1="18"
                x2="836"
                y2="46"
                transform={idx === 0 ? undefined : `rotate(${idx * 30} 836 130)`}
              />
            ))}
          </g>
        </g>
      )}

      {spec.celestialMode === 'sunAsr' && (
        <g>
          <circle cx="960" cy="200" r="110" fill={`url(#${glowId})`} />
          <circle cx="960" cy="200" r="48" fill="#ffedbf" />
          <g stroke="#ffedbf" strokeWidth="6" strokeLinecap="round" opacity="0.8">
            {Array.from({ length: 8 }, (_, idx) => (
              <line
                key={idx}
                x1="960"
                y1="96"
                x2="960"
                y2="122"
                transform={`rotate(${idx * 45} 960 200)`}
              />
            ))}
          </g>
        </g>
      )}

      {spec.celestialMode === 'sunMaghrib' && (
        <g>
          <circle cx="826" cy="560" r="140" fill={`url(#${glowId})`} />
          <circle cx="826" cy="560" r="72" fill="#ffb15c" />
        </g>
      )}

      {/* Horizon Atmospheric Glow */}
      <ellipse cx="826" cy="590" rx="640" ry="190" fill={`url(#${glowId})`} />

      {/* Far Domes Behind Minarets */}
      <g>
        {renderDome(522, 520, 26, 50, `url(#${domeId})`, 'far-d1')}
        <rect x="500" y="520" width="44" height="65" fill={`url(#${wallId})`} />
        {renderDome(363, 520, 22, 42, `url(#${domeId})`, 'far-d2')}
        <rect x="344" y="520" width="38" height="65" fill={`url(#${wallId})`} />
        {renderDome(1196, 520, 20, 40, `url(#${domeId})`, 'far-d3')}
        <rect x="1178" y="520" width="36" height="65" fill={`url(#${wallId})`} />
        {renderDome(1340, 528, 18, 34, `url(#${domeId})`, 'far-d4')}
        <rect x="1324" y="528" width="32" height="57" fill={`url(#${wallId})`} />
      </g>

      {/* Main Mosque Skyline */}
      <g>
        {renderMinaret(447, 26, 352, [408, 458, 505], `url(#${wallId})`, `url(#${domeId})`, 'm1')}
        {renderMinaret(600, 24, 432, [478, 520], `url(#${wallId})`, `url(#${domeId})`, 'm2')}
        {renderMinaret(1025, 26, 418, [470, 516], `url(#${wallId})`, `url(#${domeId})`, 'm3')}
        {renderMinaret(1164, 26, 418, [470, 516], `url(#${wallId})`, `url(#${domeId})`, 'm4')}

        <rect x="640" y="505" width="372" height="80" fill={`url(#${wallId})`} />
        <rect x="640" y="503" width="372" height="5" fill="#efdcaa" />
        {HALL_WINDOWS.map((x) => (
          <path
            key={x}
            d={`M${x} 570 V548 a6 6 0 0 1 12 0 V570 Z`}
            fill="#ffcf80"
            opacity="0.85"
          />
        ))}
        {renderDome(716, 505, 26, 40, `url(#${domeId})`, 'h-d1')}
        {renderDome(936, 505, 26, 40, `url(#${domeId})`, 'h-d2')}
        {renderDome(655, 505, 12, 20, `url(#${domeId})`, 'h-d3')}
        {renderDome(997, 505, 12, 20, `url(#${domeId})`, 'h-d4')}

        <rect x="760" y="470" width="132" height="115" fill={`url(#${wallId})`} />
        <rect x="756" y="466" width="140" height="6" rx="2" fill="#efdcaa" />
        <rect x="785" y="456" width="82" height="12" fill="#d9c48f" />
        {renderDome(826, 456, 56, 62, `url(#${domeId})`, 'main-dome')}
        <circle cx="826" cy="385" r="4.5" fill="#f2d48a" />
        <path d="M796 585 V546 C796 516 856 516 856 546 V585 Z" fill="#e9d4a0" />
        <path d="M804 585 V548 C804 526 848 526 848 548 V585 Z" fill="#3b2410" />
        <path
          d="M812 585 V552 C812 536 840 536 840 552 V585 Z"
          fill="#ffb45c"
          opacity="0.95"
        />
        {[774, 866].map((x) => (
          <path
            key={x}
            d={`M${x} 560 V530 a8 8 0 0 1 16 0 V560 Z`}
            fill="#ffcf80"
            opacity="0.85"
          />
        ))}
      </g>

      {/* Terrace Ground & Warm Horizon Haze */}
      <rect x="0" y="585" width="1672" height="356" fill={`url(#${groundId})`} />
      <ellipse
        cx="836"
        cy="592"
        rx="720"
        ry="16"
        fill="#ffb35c"
        opacity="0.16"
        filter={compact ? undefined : `url(#${hazeId})`}
      />

      {/* Pathway Garden Lights + Lampposts */}
      <g>
        {GROUND_LIGHTS.map((pt, idx) => (
          <React.Fragment key={idx}>
            <circle cx={pt.x} cy={pt.y} r="10" fill="rgba(255,196,110,.26)" />
            <circle cx={pt.x} cy={pt.y} r="2.6" fill="#ffd483" />
          </React.Fragment>
        ))}
        {[
          [55, 516],
          [1570, 548],
          [1250, 540],
          [330, 545],
        ].map(([x, y], idx) => (
          <React.Fragment key={`lamp-${idx}`}>
            <rect x={x - 1.5} y={y} width={3} height={585 - y} fill="#0a1522" />
            <circle cx={x} cy={y} r="16" fill="rgba(255,196,110,.3)" />
            <circle cx={x} cy={y} r="4" fill="#ffe0a0" />
          </React.Fragment>
        ))}
      </g>

      {/* Lush Framing Foliage Canopies */}
      <g filter={compact ? undefined : `url(#${softId})`}>
        {CANOPY_BLOBS.map((b, idx) => (
          <React.Fragment key={idx}>
            <circle cx={b.cx} cy={b.cy} r={b.r} fill={b.fill} opacity="0.96" />
            {b.highlight && (
              <circle
                cx={b.highlight.cx}
                cy={b.highlight.cy}
                r={b.highlight.r}
                fill="rgba(70,160,100,.16)"
              />
            )}
          </React.Fragment>
        ))}
      </g>

      {/* 5 Swaying Palm Tree Silhouettes */}
      <g>
        {PALM_SPECS.map(([x, y, h, lean], idx) => {
          const cx = x + lean;
          const cy = y - h;
          const len = 30 + h * 0.34;
          return (
            <g key={`palm-${idx}`}>
              <path
                d={`M${x - 3} ${y} Q${x + lean * 0.2} ${y - h * 0.5} ${cx} ${cy}`}
                stroke="#06121b"
                strokeWidth={6}
                fill="none"
                strokeLinecap="round"
              />
              {PALM_ANGLES.map((a) => {
                const rad = (a * Math.PI) / 180;
                const tx = cx + Math.cos(rad) * len;
                const ty = cy + Math.sin(rad) * len * 0.7 + len * 0.36;
                const mx = cx + Math.cos(rad) * len * 0.55;
                const my = cy + Math.sin(rad) * len * 0.7 - len * 0.12;
                return (
                  <path
                    key={a}
                    d={`M${cx} ${cy} Q${mx.toFixed(1)} ${my.toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)}`}
                    stroke="#07202a"
                    strokeWidth={4.5}
                    fill="none"
                    strokeLinecap="round"
                  />
                );
              })}
            </g>
          );
        })}
      </g>
    </svg>
  );
});
