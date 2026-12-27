import React, { useEffect, useId, useRef, useState } from 'react';
import {
  DAYTIME_AIRPLANE_COUNT,
  DAYTIME_AIRPLANE_FLIGHT_DURATION_MS,
  DAYTIME_AIRPLANE_INITIAL_DELAY_MS,
  DAYTIME_AIRPLANE_REPEAT_INTERVAL_MS,
  getDaytimeAirplanePalette,
  getFlightForCycle,
  sampleAirplanePose,
  type DaytimeAirplaneFlight,
  type DaytimeAirplanePalette,
  type DaytimeAirplanePhase,
} from '../utils/daytimeAirplane';

interface SmokePuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  startRadius: number;
  maxRadius: number;
  alpha: number;
  age: number;
  maxAge: number;
}

export interface DaytimeAirplaneOverlayProps {
  enabled: boolean;
  phase: DaytimeAirplanePhase | null;
  paused?: boolean;
  repeatIntervalMs?: number;
  yOffset?: number;
}

const AirplaneSvg: React.FC<{
  palette: DaytimeAirplanePalette;
  fuselageGradId: string;
  fanGlowId: string;
}> = ({ palette, fuselageGradId, fanGlowId }) => (
  <svg viewBox="0 0 84 36" width="84" height="36" className="w-full h-full overflow-visible">
    <defs>
      <linearGradient id={fuselageGradId} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={palette.fuselageTop} />
        <stop offset="62%" stopColor={palette.fuselageTop} />
        <stop offset="100%" stopColor={palette.fuselageBottom} />
      </linearGradient>
      <radialGradient id={fanGlowId} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor={palette.propellerBlur} />
        <stop offset="72%" stopColor={palette.propellerBlur} />
        <stop offset="100%" stopColor="rgba(255,255,255,0)" />
      </radialGradient>
    </defs>

    {/* Exhaust port stub at tail where smoke exits */}
    <rect x="7" y="17.8" width="5" height="2.4" rx="1" fill="#475569" />

    {/* Vertical tail fin */}
    <path d="M 10 18 L 6 5.5 L 15 5.5 L 22 17 Z" fill={palette.tailFinFill} />
    <path d="M 9 10.5 L 17.5 10.5 L 19 12.6 L 8.2 12.6 Z" fill={palette.stripeColor} />

    {/* Rear horizontal stabilizer */}
    <path d="M 10 19 L 4 17.2 L 15 17.2 L 19 19.5 Z" fill={palette.wingFill} />

    {/* Far wing peeking slightly above fuselage */}
    <path d="M 39 14.5 L 33 7.5 L 43 7.5 L 48 14.5 Z" fill={palette.wingFill} opacity="0.88" />

    {/* Main streamlined fuselage */}
    <path
      d="M 10 18.5 C 19 15.8, 30 13.8, 41 13.5 C 48 13.3, 55 14.4, 65 16.2 C 67.5 16.6, 68.5 17.3, 68.5 18.2 C 68.5 19.3, 67 20.6, 63 21.2 C 50 22.8, 30 22.2, 10 19.8 Z"
      fill={`url(#${fuselageGradId})`}
    />

    {/* Fuselage racing trim stripe */}
    <path
      d="M 13 19.1 C 29 19.5, 48 19.4, 64.5 18.7 L 64 19.8 C 48 20.6, 29 20.6, 13 19.8 Z"
      fill={palette.stripeColor}
    />

    {/* Cockpit glass canopy & cabin windows */}
    <path
      d="M 41 13.8 C 45.5 12.2, 51.5 12.7, 55.5 15.2 L 42 15.7 Z"
      fill={palette.cockpitFill}
      opacity="0.9"
    />
    <circle cx="34.5" cy="16.8" r="1.15" fill={palette.cockpitFill} opacity="0.82" />
    <circle cx="30" cy="17" r="1.1" fill={palette.cockpitFill} opacity="0.82" />
    <circle cx="25.5" cy="17.2" r="1.05" fill={palette.cockpitFill} opacity="0.82" />

    {/* Foreground main swept wing + landing wheel fairing */}
    <path d="M 35 19.4 L 25 26.2 L 38 26.2 L 47 19.2 Z" fill={palette.wingFill} />
    <path
      d="M 36.5 19.6 L 28.5 25 L 36.5 25 L 44.5 19.6 Z"
      fill={palette.stripeColor}
      opacity="0.65"
    />
    <ellipse cx="52" cy="23.2" rx="2.8" ry="1.6" fill={palette.propellerHub} />

    {/* Nose engine cowling */}
    <path
      d="M 62 15.8 L 68.2 16.5 C 69.5 16.8, 69.5 19.6, 68.2 19.9 L 62 20.8 Z"
      fill={palette.tailFinFill}
    />

    {/* Spinning Front Propeller Fan (3/4 perspective disc + rotating 3-blade fan) */}
    <g data-testid="daytime-airplane-propeller">
      <ellipse
        cx="70.5"
        cy="18.2"
        rx="5.2"
        ry="14.5"
        fill={`url(#${fanGlowId})`}
        stroke="rgba(255, 255, 255, 0.72)"
        strokeWidth="0.95"
      />
      <g transform="translate(70.5, 18.2) scale(0.38, 1)">
        <g className="animate-airplane-propeller">
          {[0, 120, 240].map((deg) => (
            <g key={deg} transform={deg === 0 ? undefined : `rotate(${deg})`}>
              <path
                d="M -1.8 0 C -2.4 -5.8, -1.7 -11.8, 0 -14.2 C 1.7 -11.8, 2.4 -5.8, 1.8 0 Z"
                fill={palette.propellerBlade}
              />
              <path
                d="M -1.2 -10.8 C -0.8 -12.6, -0.3 -13.7, 0 -14.2 C 0.3 -13.7, 0.8 -12.6, 1.2 -10.8 Z"
                fill={palette.propellerBladeTip}
              />
            </g>
          ))}
        </g>
      </g>
      <path d="M 69.2 16.4 L 73.5 18.2 L 69.2 20 Z" fill={palette.propellerHub} />
      <circle cx="70.2" cy="18.2" r="1.5" fill="#FFFFFF" opacity="0.9" />
    </g>
  </svg>
);

export const DaytimeAirplaneOverlay: React.FC<DaytimeAirplaneOverlayProps> = ({
  enabled,
  phase,
  paused = false,
  repeatIntervalMs = DAYTIME_AIRPLANE_REPEAT_INTERVAL_MS,
  yOffset = 0,
}) => {
  const uid = useId().replace(/:/g, '');
  const [cycle, setCycle] = useState(0);
  const [isFlying, setIsFlying] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const planeWrapRef = useRef<HTMLDivElement | null>(null);
  const puffsRef = useRef<SmokePuff[]>([]);
  const flightStartRef = useRef<number | null>(null);
  const cycleRef = useRef<number>(0);

  // Schedule initial flight & repeat strictly 45 seconds after each flight finishes
  useEffect(() => {
    if (!enabled || !phase || paused) {
      setIsFlying(false);
      flightStartRef.current = null;
      puffsRef.current = [];
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        ctx?.clearRect(0, 0, canvas.width, canvas.height);
      }
      return;
    }

    let finishTimer: number | null = null;
    let nextRepeatTimer: number | null = null;

    const launchFlight = () => {
      cycleRef.current += 1;
      setCycle(cycleRef.current);
      flightStartRef.current = performance.now();
      setIsFlying(true);

      if (finishTimer !== null) window.clearTimeout(finishTimer);
      finishTimer = window.setTimeout(() => {
        setIsFlying(false);
        flightStartRef.current = null;
        if (nextRepeatTimer !== null) window.clearTimeout(nextRepeatTimer);
        nextRepeatTimer = window.setTimeout(launchFlight, repeatIntervalMs);
      }, DAYTIME_AIRPLANE_FLIGHT_DURATION_MS + 140);
    };

    const initialTimer = window.setTimeout(launchFlight, DAYTIME_AIRPLANE_INITIAL_DELAY_MS);

    return () => {
      window.clearTimeout(initialTimer);
      if (finishTimer !== null) window.clearTimeout(finishTimer);
      if (nextRepeatTimer !== null) window.clearTimeout(nextRepeatTimer);
    };
  }, [enabled, phase, paused, repeatIntervalMs]);

  // Clear existing smoke puffs when switching sky band height (e.g., entering/exiting Active Namaz)
  useEffect(() => {
    puffsRef.current = [];
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }
  }, [yOffset]);

  // Smooth rAF loop synchronizing the solo airplane + sky-anchored billowing smoke trail
  useEffect(() => {
    if (!enabled || !phase || paused) return;

    const palette = getDaytimeAirplanePalette(phase);
    let rafId = 0;
    let lastFrameMs = performance.now();
    let emitAccumMs = 0;
    let puffIndex = 0;

    const stepPlane = (
      flight: DaytimeAirplaneFlight,
      el: HTMLDivElement | null,
      nowMs: number,
      startMs: number,
      dtMs: number
    ) => {
      const planeElapsed = nowMs - startMs - flight.delayMs;
      if (planeElapsed < 0 || planeElapsed > DAYTIME_AIRPLANE_FLIGHT_DURATION_MS) {
        if (el) {
          el.style.opacity = '0';
        }
        return;
      }

      const progress = Math.max(0, Math.min(1, planeElapsed / DAYTIME_AIRPLANE_FLIGHT_DURATION_MS));
      const pose = sampleAirplanePose(flight, progress, yOffset);

      if (el) {
        el.style.transform = `translate3d(${(pose.x - 42).toFixed(2)}px, ${(pose.y - 18).toFixed(2)}px, 0) scale(${pose.direction * flight.scale}, ${flight.scale}) rotate(${pose.pitchDeg}deg)`;
        el.style.opacity = progress < 0.02 || progress > 0.98 ? '0.82' : '1';
      }

      emitAccumMs += dtMs;
      if (pose.x > -70 && pose.x < 1030 && emitAccumMs >= 20) {
        emitAccumMs = 0;
        puffIndex += 1;
        const sizeScale = flight.scale;
        const jitterY = ((puffIndex % 5) - 2) * 0.48 * sizeScale;
        const jitterX = ((puffIndex % 3) - 1) * 0.75 * sizeScale;

        puffsRef.current.push({
          x: pose.tailX + jitterX,
          y: pose.tailY + jitterY,
          vx: -pose.direction * (4.8 + (puffIndex % 4) * 1.1),
          vy: -1.6 - (puffIndex % 3) * 0.85,
          startRadius: (3.1 + (puffIndex % 3) * 0.35) * sizeScale,
          maxRadius: (11.5 + (puffIndex % 4) * 1.5) * sizeScale,
          alpha: 0.76,
          age: 0,
          maxAge: 3.1 + (puffIndex % 3) * 0.28,
        });

        if (puffIndex % 2 === 0) {
          puffsRef.current.push({
            x: pose.tailX - pose.direction * 2.6 * sizeScale,
            y: pose.tailY + (1.1 - (puffIndex % 2) * 1.8) * sizeScale,
            vx: -pose.direction * 7.2,
            vy: -1.1 + (puffIndex % 3) * 0.7,
            startRadius: 2.3 * sizeScale,
            maxRadius: 8.6 * sizeScale,
            alpha: 0.5,
            age: 0,
            maxAge: 2.3,
          });
        }
      }
    };

    const tick = (nowMs: number) => {
      const dtMs = Math.min(50, Math.max(0, nowMs - lastFrameMs));
      const dtSec = dtMs / 1000;
      lastFrameMs = nowMs;

      const flight = getFlightForCycle(Math.max(0, cycleRef.current - 1));
      const startMs = flightStartRef.current;

      if (startMs !== null) {
        stepPlane(flight, planeWrapRef.current, nowMs, startMs, dtMs);
      }

      const puffs = puffsRef.current;
      for (let i = puffs.length - 1; i >= 0; i -= 1) {
        const p = puffs[i];
        p.age += dtSec;
        if (p.age >= p.maxAge) {
          puffs.splice(i, 1);
          continue;
        }
        p.x += p.vx * dtSec;
        p.y += p.vy * dtSec;
        p.vx *= 0.985;
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          for (let i = 0; i < puffs.length; i += 1) {
            const p = puffs[i];
            const life = p.age / p.maxAge;
            const easedExpand = 1 - Math.pow(1 - life, 2.1);
            const r = p.startRadius + (p.maxRadius - p.startRadius) * easedExpand;
            const fade = Math.pow(1 - life, 1.55) * (life < 0.08 ? life / 0.08 : 1);
            const a = p.alpha * fade;
            if (a <= 0.01) continue;

            const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
            grad.addColorStop(0, `rgba(${palette.smokeCoreRgb}, ${a.toFixed(3)})`);
            grad.addColorStop(0.45, `rgba(${palette.smokeCoreRgb}, ${(a * 0.78).toFixed(3)})`);
            grad.addColorStop(0.75, `rgba(${palette.smokeEdgeRgb}, ${(a * 0.36).toFixed(3)})`);
            grad.addColorStop(1, `rgba(${palette.smokeEdgeRgb}, 0)`);
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      if (flightStartRef.current !== null || puffsRef.current.length > 0) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    if (isFlying || puffsRef.current.length > 0) {
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [enabled, phase, paused, isFlying, yOffset]);

  if (!enabled || !phase) {
    return (
      <div
        data-testid="daytime-airplane-overlay"
        data-airplane-enabled="false"
        data-airplane-active="false"
        data-airplane-phase="none"
        data-airplane-count={DAYTIME_AIRPLANE_COUNT}
        data-airplane-cycle={cycle}
        data-repeat-interval-ms={repeatIntervalMs}
        data-repeat-mode="after-finish"
        aria-hidden="true"
        className="hidden"
      />
    );
  }

  const palette = getDaytimeAirplanePalette(phase);

  return (
    <div
      data-testid="daytime-airplane-overlay"
      data-airplane-enabled="true"
      data-airplane-active={isFlying ? 'true' : 'false'}
      data-airplane-phase={phase}
      data-airplane-count={DAYTIME_AIRPLANE_COUNT}
      data-airplane-cycle={cycle}
      data-repeat-interval-ms={repeatIntervalMs}
      data-repeat-mode="after-finish"
      data-airplane-y-offset={yOffset}
      aria-hidden="true"
      className="absolute inset-0 z-[3] pointer-events-none overflow-hidden"
    >
      {/* Sky-anchored billowing smoke trail canvas for the solo plane */}
      <canvas
        ref={canvasRef}
        data-testid="daytime-airplane-smoke-canvas"
        width={960}
        height={540}
        className="absolute inset-0 w-full h-full pointer-events-none"
      />

      {/* Single Propeller Airplane */}
      {isFlying && (
        <div
          ref={planeWrapRef}
          data-testid="daytime-airplane-craft"
          data-plane-role="solo"
          style={{
            width: '84px',
            height: '36px',
            transformOrigin: '42px 18px',
            willChange: 'transform, opacity',
            opacity: 0,
            transform: 'translate3d(-132px, 53px, 0)',
          }}
          className="absolute top-0 left-0 pointer-events-none drop-shadow-[0_2px_4px_rgba(15,23,42,0.26)]"
        >
          <AirplaneSvg
            palette={palette}
            fuselageGradId={`ap_fuse_solo_${uid}`}
            fanGlowId={`ap_fan_solo_${uid}`}
          />
        </div>
      )}
    </div>
  );
};
