import React, { useEffect, useRef } from 'react';
import { useTvAnimationProfile } from '../hooks/useTvAnimationProfile';
import { createTvAnimationLoop } from '../utils/tvAnimationEngine';
import { isAndroidTvWebViewRuntime } from '../utils/marqueeScrollLogic';
import {
  SNOWFLAKE_VARIANT_COUNT,
  buildSnowflakeSpriteBank,
  resolveSnowflakeRotationIndex,
} from '../utils/snowflakeSprites';
import type { ActiveWeatherAnimation } from '../utils/weatherAnimationLogic';
import {
  AERIAL_STAGE_H,
  AERIAL_STAGE_W,
  BOTANICAL_MEADOW_PERCHES,
  buildAerialCircularRipples,
  buildAerialRainDrops,
  buildAerialSnowFlakes,
  buildBotanicalFireflies,
  buildCloudShadowGobos,
  buildStormPetalSpecks,
  projectAerialRainDrop,
  projectAerialSnowFlake,
  resolveOverheadSheetLightning,
  stepAerialRainAndRipples,
  stepAerialSnowFlakes,
  stepBotanicalFireflies,
  stepCloudShadowGobos,
  stepStormPetalSpecks,
  type BotanicalFirefly,
  type BotanicalFireflyHue,
} from '../utils/theme5BotanicalWeather';

interface Theme5BotanicalWeatherOverlayProps {
  animation: ActiveWeatherAnimation;
  paused?: boolean;
  layer?: 'back' | 'front';
  className?: string;
}

function createSoftRadialSprite(
  size: number,
  stops: ReadonlyArray<[number, string]>
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const gCtx = c.getContext('2d');
  if (gCtx) {
    const r = size / 2;
    const g = gCtx.createRadialGradient(r, r, size * 0.04, r, r, r);
    for (const [offset, color] of stops) {
      g.addColorStop(offset, color);
    }
    gCtx.fillStyle = g;
    gCtx.fillRect(0, 0, size, size);
  }
  return c;
}

const FIREFLY_TRAIL_STROKE: Record<BotanicalFireflyHue, string> = {
  honey: 'rgba(254, 240, 138, 1)',
  amber: 'rgba(251, 191, 36, 1)',
  lime: 'rgba(190, 242, 100, 1)',
};

const FIREFLY_CORE_FILL: Record<BotanicalFireflyHue, string> = {
  honey: '#FFFBEB',
  amber: '#FEF3C7',
  lime: '#F7FEE7',
};

function drawBotanicalFirefly(
  ctx: CanvasRenderingContext2D,
  ff: BotanicalFirefly,
  sprites: Record<BotanicalFireflyHue, HTMLCanvasElement>,
  petalGlowSprite: HTMLCanvasElement,
  isFront: boolean
): void {
  const glow = Math.max(0.08, Math.min(1, ff.glow));
  const isResting = ff.behavior === 'resting';
  const scale = ff.bodyScale;
  const lanternSprite = sprites[ff.hue];

  // 1. Resting petal/leaf warm illumination bounce pool (makes fireflies look truly seated on blooms!)
  if (!isFront && (isResting || ff.behavior === 'landing') && ff.perchIndex !== null && glow > 0.14) {
    const perch = BOTANICAL_MEADOW_PERCHES[ff.perchIndex];
    const poolRadius = (perch.kind === 'flower' ? 32 : 24) * (0.76 + glow * 0.54);
    ctx.globalAlpha = Math.min(0.48, glow * (perch.kind === 'flower' ? 0.39 : 0.28));
    ctx.drawImage(
      petalGlowSprite,
      ff.x - poolRadius,
      ff.y - poolRadius,
      poolRadius * 2,
      poolRadius * 2
    );
  }

  // 2. Silky fading golden wake trail behind flying fireflies (batched into 3 tapered bands to minimize TV draw calls)
  if (ff.trail.length >= 2) {
    const n = ff.trail.length;
    ctx.lineCap = 'round';
    ctx.strokeStyle = FIREFLY_TRAIL_STROKE[ff.hue];
    const baseAlpha = glow * (isFront ? 0.20 : 0.42);
    const bandCount = Math.min(3, n - 1);
    for (let b = 0; b < bandCount; b++) {
      const start = Math.floor((b * (n - 1)) / bandCount);
      const end = Math.floor(((b + 1) * (n - 1)) / bandCount);
      if (end <= start) continue;
      const segRatio = (b + 1) / bandCount;
      ctx.globalAlpha = segRatio * segRatio * baseAlpha;
      ctx.lineWidth = (0.45 + segRatio * 1.55) * scale;
      ctx.beginPath();
      ctx.moveTo(ff.trail[start].x, ff.trail[start].y);
      for (let tIdx = start + 1; tIdx <= end; tIdx++) {
        ctx.lineTo(ff.trail[tIdx].x, ff.trail[tIdx].y);
      }
      ctx.stroke();
    }
  }

  // 3. Soft bioluminescent outer halo centered on the abdomen lantern
  const tailOffset = -2.2 * scale;
  const tailX = ff.x + Math.cos(ff.heading) * tailOffset;
  const tailY = ff.y + Math.sin(ff.heading) * tailOffset;
  const haloSize =
    (isResting ? 19 : isFront ? 21 : 24) * scale * (0.68 + glow * 0.72);
  ctx.globalAlpha = Math.min(0.95, (isFront ? 0.16 : 0.40) + glow * (isFront ? 0.36 : 0.58));
  ctx.drawImage(
    lanternSprite,
    tailX - haloSize / 2,
    tailY - haloSize / 2,
    haloSize,
    haloSize
  );

  // 4. Tiny articulated beetle silhouette + fluttering translucent wings (folded when resting!)
  ctx.save();
  ctx.translate(ff.x, ff.y);
  ctx.rotate(ff.heading);

  if (ff.wingSpread > 0.04) {
    const flutter = Math.sin(ff.wingPhase) * 0.32 * ff.wingSpread;
    const baseOpen = 0.58 * ff.wingSpread;
    const wingAngle = baseOpen + flutter;
    const wx = -0.6 * scale;
    const wy = 2.5 * scale * ff.wingSpread;
    const cosA = Math.cos(wingAngle);
    const sinA = Math.sin(wingAngle);
    ctx.globalAlpha = 1;
    ctx.fillStyle = `rgba(248, 250, 252, ${(isFront ? 0.16 : 0.28 + glow * 0.24) * ff.wingSpread})`;
    ctx.strokeStyle = `rgba(255, 251, 235, ${(isFront ? 0.14 : 0.24 + glow * 0.18) * ff.wingSpread})`;
    ctx.lineWidth = 0.55;

    // Left wing (rotated -wingAngle around thorax origin)
    ctx.beginPath();
    ctx.ellipse(wx * cosA + wy * sinA, -wx * sinA - wy * cosA, 3.2 * scale, 1.15 * scale, -wingAngle - 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Right wing (rotated +wingAngle around thorax origin)
    ctx.beginPath();
    ctx.ellipse(wx * cosA - wy * sinA, wx * sinA + wy * cosA, 3.2 * scale, 1.15 * scale, wingAngle + 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Resting folded elytra / beetle body
  ctx.globalAlpha = isFront ? 0.34 : isResting ? 0.88 : 0.80;
  ctx.fillStyle = '#181409';
  ctx.beginPath();
  ctx.ellipse(0.35 * scale, 0, 2.4 * scale, 1.05 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Delicate tiny head capsule
  ctx.beginPath();
  ctx.arc(2.3 * scale, 0, 0.68 * scale, 0, Math.PI * 2);
  ctx.fill();

  // Bright bioluminescent lantern tip at tail
  ctx.globalAlpha = isFront ? Math.min(0.62, 0.24 + glow * 0.38) : Math.min(1, 0.55 + glow * 0.45);
  ctx.fillStyle = FIREFLY_CORE_FILL[ff.hue];
  ctx.beginPath();
  ctx.arc(-1.75 * scale, 0, (1.2 + glow * 0.82) * scale, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Top-down / aerial weather overlay strictly for Theme-5 "Botanical Velvet".
 * Renders natural bird's-eye weather over the cosmos meadow with ZERO side-view
 * clouds, vertical lightning bolts, horizontal fog bands, or gravity glass streaks.
 *
 * Clear-sky mode features Botanical Velvet's signature perch-aware fireflies:
 * some softly cruising with fading golden wakes and fluttering wings, others
 * resting right on the real cosmos flowers and green fern leaves with warm
 * localized petal glow pools.
 */
export const Theme5BotanicalWeatherOverlay = React.memo(
  function Theme5BotanicalWeatherOverlay({
    animation,
    paused = false,
    layer = 'back',
    className = '',
  }: Theme5BotanicalWeatherOverlayProps) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const animRef = useRef<ActiveWeatherAnimation>(animation);
    animRef.current = animation;
    const pausedRef = useRef<boolean>(paused);
    pausedRef.current = paused;
    const layerRef = useRef<'back' | 'front'>(layer);
    layerRef.current = layer;

    const { profile: tvProfile } = useTvAnimationProfile();
    const isIdle = paused || animation === 'none';

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const bufW = tvProfile.weatherWidth;
      const bufH = tvProfile.weatherHeight;
      if (canvas.width !== bufW) canvas.width = bufW;
      if (canvas.height !== bufH) canvas.height = bufH;
      ctx.setTransform(bufW / AERIAL_STAGE_W, 0, 0, bufH / AERIAL_STAGE_H, 0, 0);

      if (isIdle) {
        ctx.clearRect(0, 0, AERIAL_STAGE_W, AERIAL_STAGE_H);
        return;
      }

      const isAndroidTv = tvProfile.isAndroidTv || isAndroidTvWebViewRuntime();
      const startMs = performance.now();

      // Pre-seeded aerial simulation states
      const gobosStorm = buildCloudShadowGobos(true);
      const rainDrops = buildAerialRainDrops(
        Math.round(92 * tvProfile.weatherRainScale),
        false
      );
      const rainRipples = buildAerialCircularRipples(tvProfile.ecoSmooth ? 18 : 28, false);
      const stormDrops = buildAerialRainDrops(
        Math.round(138 * tvProfile.weatherRainScale),
        true
      );
      const stormRipples = buildAerialCircularRipples(tvProfile.ecoSmooth ? 24 : 38, true);
      const stormPetals = buildStormPetalSpecks(tvProfile.ecoSmooth ? 10 : 16);
      const snowFlakes = buildAerialSnowFlakes(
        Math.max(28, Math.round(tvProfile.weatherSnowFlakeCount * 0.95)),
        SNOWFLAKE_VARIANT_COUNT
      );
      const fireflySets = buildBotanicalFireflies({
        backCount: tvProfile.ecoSmooth ? 18 : 24,
        frontCount: 4,
      });

      // Lazily allocated offscreen sprites (zero unused VRAM)
      let shadowGoboSprite: HTMLCanvasElement | null = null;
      let dappleLightSprite: HTMLCanvasElement | null = null;
      let bokehSnowSprite: HTMLCanvasElement | null = null;
      let snowBank: HTMLCanvasElement[][] | null = null;
      let fireflySprites: Record<BotanicalFireflyHue, HTMLCanvasElement> | null = null;
      let petalGlowSprite: HTMLCanvasElement | null = null;

      const ensureGoboSprites = () => {
        if (!shadowGoboSprite) {
          shadowGoboSprite = createSoftRadialSprite(256, [
            [0, 'rgba(3, 8, 16, 1)'],
            [0.42, 'rgba(4, 10, 18, 0.72)'],
            [0.74, 'rgba(6, 14, 24, 0.24)'],
            [1, 'rgba(6, 14, 24, 0)'],
          ]);
        }
        if (!dappleLightSprite) {
          dappleLightSprite = createSoftRadialSprite(256, [
            [0, 'rgba(202, 224, 240, 1)'],
            [0.46, 'rgba(176, 206, 228, 0.44)'],
            [0.78, 'rgba(148, 182, 208, 0.12)'],
            [1, 'rgba(148, 182, 208, 0)'],
          ]);
        }
        return { shadowGoboSprite, dappleLightSprite };
      };

      const ensureSnowSprites = () => {
        if (!snowBank) {
          snowBank = buildSnowflakeSpriteBank(isAndroidTv ? 36 : 44, false);
        }
        if (!bokehSnowSprite) {
          bokehSnowSprite = createSoftRadialSprite(96, [
            [0, 'rgba(248, 252, 255, 0.92)'],
            [0.35, 'rgba(232, 244, 255, 0.52)'],
            [0.72, 'rgba(210, 230, 248, 0.16)'],
            [1, 'rgba(210, 230, 248, 0)'],
          ]);
        }
        return { snowBank, bokehSnowSprite };
      };

      const ensureFireflySprites = () => {
        if (!fireflySprites) {
          fireflySprites = {
            honey: createSoftRadialSprite(96, [
              [0, 'rgba(255, 253, 232, 1)'],
              [0.18, 'rgba(254, 240, 138, 0.88)'],
              [0.45, 'rgba(250, 204, 21, 0.34)'],
              [0.78, 'rgba(202, 138, 4, 0.08)'],
              [1, 'rgba(202, 138, 4, 0)'],
            ]),
            amber: createSoftRadialSprite(96, [
              [0, 'rgba(255, 251, 235, 1)'],
              [0.18, 'rgba(253, 224, 71, 0.86)'],
              [0.46, 'rgba(247, 170, 3, 0.36)'],
              [0.78, 'rgba(194, 112, 0, 0.08)'],
              [1, 'rgba(194, 112, 0, 0)'],
            ]),
            lime: createSoftRadialSprite(96, [
              [0, 'rgba(247, 255, 224, 1)'],
              [0.18, 'rgba(190, 242, 100, 0.82)'],
              [0.46, 'rgba(139, 201, 30, 0.30)'],
              [0.78, 'rgba(77, 124, 15, 0.07)'],
              [1, 'rgba(77, 124, 15, 0)'],
            ]),
          };
        }
        if (!petalGlowSprite) {
          petalGlowSprite = createSoftRadialSprite(128, [
            [0, 'rgba(255, 244, 186, 0.92)'],
            [0.36, 'rgba(252, 211, 77, 0.42)'],
            [0.72, 'rgba(182, 212, 92, 0.14)'],
            [1, 'rgba(182, 212, 92, 0)'],
          ]);
        }
        return { fireflySprites, petalGlowSprite };
      };

      const loop = createTvAnimationLoop({
        isPaused: () => pausedRef.current || animRef.current === 'none',
        onPauseClear: () => ctx.clearRect(0, 0, AERIAL_STAGE_W, AERIAL_STAGE_H),
        getMinFrameMs: (p) => p.canvasMinFrameMs,
        slotIndex: layer === 'front' ? 1 : undefined,
        totalSlots: 2,
        sampleGovernor: layer !== 'front',
        onFrame: ({ nowMs, dtSec }) => {
          const isFront = layerRef.current === 'front';
          const mode =
            animRef.current === 'cloudy' || animRef.current === 'mist'
              ? 'fireflies'
              : animRef.current;
          const elapsedSec = Math.max(0, (nowMs - startMs) / 1000);
          ctx.clearRect(0, 0, AERIAL_STAGE_W, AERIAL_STAGE_H);

          switch (mode) {
            case 'rain':
            case 'storm': {
              const isStorm = mode === 'storm';
              const drops = isStorm ? stormDrops : rainDrops;
              const ripples = isStorm ? stormRipples : rainRipples;

              stepAerialRainAndRipples(drops, ripples, dtSec, isStorm);
              if (isStorm && !isFront) {
                stepCloudShadowGobos(gobosStorm, dtSec);
                stepStormPetalSpecks(stormPetals, dtSec);
              }

              if (!isFront) {
                ctx.fillStyle = isStorm
                  ? 'rgba(10, 18, 32, 0.20)'
                  : 'rgba(18, 32, 46, 0.10)';
                ctx.fillRect(0, 0, AERIAL_STAGE_W, AERIAL_STAGE_H);

                if (isStorm) {
                  const { shadowGoboSprite: sh } = ensureGoboSprites();
                  for (let i = 0; i < gobosStorm.length; i++) {
                    const g = gobosStorm[i];
                    ctx.save();
                    ctx.translate(g.x, g.y);
                    ctx.rotate(g.angleRad);
                    ctx.scale(g.rx / 128, g.ry / 128);
                    ctx.globalAlpha = Math.min(0.55, g.alpha);
                    ctx.drawImage(sh, -128, -128, 256, 256);
                    ctx.restore();
                  }

                  const lightning = resolveOverheadSheetLightning(elapsedSec);
                  if (lightning.active) {
                    const lGrad = ctx.createRadialGradient(
                      lightning.glowX,
                      lightning.glowY,
                      30,
                      lightning.glowX,
                      lightning.glowY,
                      lightning.glowRadius
                    );
                    lGrad.addColorStop(
                      0,
                      `rgba(${lightning.tintRgb}, ${lightning.flashAlpha.toFixed(3)})`
                    );
                    lGrad.addColorStop(
                      0.55,
                      `rgba(134, 158, 224, ${(lightning.flashAlpha * 0.42).toFixed(3)})`
                    );
                    lGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
                    ctx.globalAlpha = 1;
                    ctx.fillStyle = lGrad;
                    ctx.fillRect(0, 0, AERIAL_STAGE_W, AERIAL_STAGE_H);
                  }
                }
              } else if (isStorm) {
                const lightning = resolveOverheadSheetLightning(elapsedSec);
                if (lightning.active) {
                  ctx.fillStyle = `rgba(214, 228, 255, ${(lightning.flashAlpha * 0.24).toFixed(3)})`;
                  ctx.fillRect(0, 0, AERIAL_STAGE_W, AERIAL_STAGE_H);
                }
              }

              const rippleStride = isFront ? 3 : 1;
              ctx.strokeStyle = isStorm ? '#E0F2FE' : '#BAE6FD';
              ctx.lineWidth = isFront ? 1.05 : 1.25;
              for (let i = 0; i < ripples.length; i += rippleStride) {
                const rp = ripples[i];
                const radius = 2 + rp.progress * rp.maxRadius;
                const fade = (1 - rp.progress) * (isFront ? rp.alpha * 0.58 : rp.alpha);
                if (fade <= 0.01) continue;

                ctx.globalAlpha = fade;
                ctx.beginPath();
                ctx.arc(rp.x, rp.y, radius, 0, Math.PI * 2);
                ctx.stroke();

                if (rp.doubleRing && rp.progress > 0.22) {
                  const innerR = Math.max(1, (rp.progress - 0.22) * rp.maxRadius * 0.78);
                  ctx.globalAlpha = fade * 0.55;
                  ctx.beginPath();
                  ctx.arc(rp.x, rp.y, innerR, 0, Math.PI * 2);
                  ctx.stroke();
                }

                if (rp.progress < 0.18 && !isFront) {
                  ctx.fillStyle = '#F0F9FF';
                  ctx.globalAlpha = (1 - rp.progress / 0.18) * 0.52;
                  ctx.beginPath();
                  ctx.arc(rp.x, rp.y, 1.3 + rp.progress * 4.5, 0, Math.PI * 2);
                  ctx.fill();
                }
              }

              ctx.lineCap = 'round';
              ctx.strokeStyle = isStorm ? '#E0F2FE' : '#BAE6FD';
              const dropStep = isFront ? 3 : 1;
              for (let i = 0; i < drops.length; i += dropStep) {
                const d = drops[i];
                const seg = projectAerialRainDrop(d);
                if (isFront && d.z > 0.55) continue;
                if (!isFront && d.z < 0.12) continue;
                ctx.globalAlpha = Math.min(0.75, seg.alpha * (isFront ? 0.68 : 0.92));
                ctx.lineWidth = isFront ? seg.width * 1.15 : seg.width;
                ctx.beginPath();
                ctx.moveTo(seg.x0, seg.y0);
                ctx.lineTo(seg.x1, seg.y1);
                ctx.stroke();
              }

              if (isStorm && !isFront) {
                for (let i = 0; i < stormPetals.length; i++) {
                  const p = stormPetals[i];
                  ctx.save();
                  ctx.translate(p.x, p.y);
                  ctx.rotate(p.rot);
                  ctx.fillStyle = p.color;
                  ctx.globalAlpha = p.alpha;
                  ctx.beginPath();
                  ctx.ellipse(0, 0, p.size * 1.35, p.size * 0.68, 0, 0, Math.PI * 2);
                  ctx.fill();
                  ctx.restore();
                }
              }

              ctx.globalAlpha = 1;
              break;
            }

            case 'snow': {
              const { snowBank: bank, bokehSnowSprite: bokeh } = ensureSnowSprites();
              stepAerialSnowFlakes(snowFlakes, dtSec);
              for (let i = 0; i < snowFlakes.length; i++) {
                const sf = snowFlakes[i];
                const proj = projectAerialSnowFlake(sf, elapsedSec);
                if (isFront && !proj.isNearLensBokeh) continue;
                if (!isFront && proj.isNearLensBokeh) continue;
                if (proj.alpha <= 0.01) continue;

                ctx.globalAlpha = Math.min(0.95, proj.alpha);
                if (proj.isNearLensBokeh) {
                  const d = proj.diameter * 1.45;
                  ctx.drawImage(bokeh, proj.x - d / 2, proj.y - d / 2, d, d);
                } else {
                  const rotIdx = resolveSnowflakeRotationIndex(sf.rotDeg);
                  const sprite = bank[sf.variant % bank.length][rotIdx];
                  ctx.drawImage(
                    sprite,
                    proj.x - proj.diameter / 2,
                    proj.y - proj.diameter / 2,
                    proj.diameter,
                    proj.diameter
                  );
                }
              }
              ctx.globalAlpha = 1;
              break;
            }

            case 'fireflies': {
              const { fireflySprites: sprites, petalGlowSprite: petalGlow } =
                ensureFireflySprites();
              const activeList = isFront ? fireflySets.front : fireflySets.back;
              stepBotanicalFireflies(activeList, dtSec, elapsedSec);

              for (let i = 0; i < activeList.length; i++) {
                drawBotanicalFirefly(ctx, activeList[i], sprites, petalGlow, isFront);
              }
              ctx.globalAlpha = 1;
              break;
            }

            default:
              break;
          }
        },
      });

      loop.start();
      return () => {
        loop.stop();
        shadowGoboSprite = null;
        dappleLightSprite = null;
        bokehSnowSprite = null;
        snowBank = null;
        fireflySprites = null;
        petalGlowSprite = null;
      };
    }, [
      isIdle,
      layer,
      tvProfile.ecoSmooth,
      tvProfile.isAndroidTv,
      tvProfile.weatherHeight,
      tvProfile.weatherRainScale,
      tvProfile.weatherSnowFlakeCount,
      tvProfile.weatherWidth,
    ]);

    if (isIdle) return null;

    return (
      <canvas
        ref={canvasRef}
        data-testid={`theme5-botanical-weather-${layer}`}
        data-weather-perspective="aerial-top-down"
        data-weather-animation={animation}
        style={{ contain: 'strict', transform: 'translateZ(0)' }}
        className={`absolute inset-0 w-full h-full pointer-events-none ${className}`}
      />
    );
  }
);
