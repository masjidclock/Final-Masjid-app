import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { TrackedCardSurface } from './weatherSurfacePhysics';
import {
  buildDropletCssVars,
  buildIterationUpdateCssVars,
  generateCardRainParticles,
  generateRandomDropletPath,
  getCardDropletHorizontalBounds,
  getCssRainParticleBudget,
} from './cssRainDropletPaths';

function makeSeededRand(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0xffffffff;
  };
}

function createSampleSurfaces(): TrackedCardSurface[] {
  return [
    {
      id: 'header-masjid',
      kind: 'header-pill',
      x: 20,
      y: 12,
      w: 220,
      h: 40,
      radiusTopLeft: 18,
      radiusTopRight: 18,
      radiusBottomRight: 18,
      radiusBottomLeft: 18,
      shape: 'rounded-rect',
      hasTopCenterBadge: false,
      badgeWidth: 0,
      isHighlighted: false,
    },
    {
      id: 'center-clock',
      kind: 'center-clock',
      x: 379,
      y: 72,
      w: 202,
      h: 202,
      radiusTopLeft: 101,
      radiusTopRight: 101,
      radiusBottomRight: 101,
      radiusBottomLeft: 101,
      shape: 'circle',
      hasTopCenterBadge: false,
      badgeWidth: 0,
      isHighlighted: false,
    },
    {
      id: 'center-wing',
      kind: 'center-wing',
      x: 480,
      y: 93,
      w: 310,
      h: 160,
      radiusTopLeft: 0,
      radiusTopRight: 24,
      radiusBottomRight: 24,
      radiusBottomLeft: 0,
      shape: 'rounded-rect',
      hasTopCenterBadge: false,
      badgeWidth: 0,
      isHighlighted: false,
    },
    ...['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].map((name, i) => ({
      id: `prayer-${name}`,
      kind: 'prayer-card' as const,
      x: 24 + i * 184,
      y: 310,
      w: 170,
      h: 175,
      radiusTopLeft: 18,
      radiusTopRight: 18,
      radiusBottomRight: 18,
      radiusBottomLeft: 18,
      shape: 'rounded-rect' as const,
      hasTopCenterBadge: i === 2,
      badgeWidth: 68,
      isHighlighted: i === 2,
    })),
    {
      id: 'side-ramadan',
      kind: 'side-card',
      x: 24,
      y: 92,
      w: 260,
      h: 162,
      radiusTopLeft: 18,
      radiusTopRight: 18,
      radiusBottomRight: 18,
      radiusBottomLeft: 18,
      shape: 'rounded-rect',
      hasTopCenterBadge: false,
      badgeWidth: 0,
      isHighlighted: false,
    },
    {
      id: 'ticker',
      kind: 'ticker',
      x: 24,
      y: 498,
      w: 912,
      h: 32,
      radiusTopLeft: 12,
      radiusTopRight: 12,
      radiusBottomRight: 12,
      radiusBottomLeft: 12,
      shape: 'rounded-rect',
      hasTopCenterBadge: false,
      badgeWidth: 0,
      isHighlighted: false,
    },
  ];
}

describe('CSS Rain Droplet Random Sliding Path System', () => {
  it('generates distinct random meandering downward paths staying strictly inside card bounds', () => {
    const prayerCard = createSampleSurfaces().find((s) => s.id === 'prayer-fajr')!;
    const bounds = getCardDropletHorizontalBounds(prayerCard);

    const pathA = generateRandomDropletPath(prayerCard, 'drop-a', {
      rand: makeSeededRand(101),
    });
    const pathB = generateRandomDropletPath(prayerCard, 'drop-b', {
      rand: makeSeededRand(202),
    });

    assert.equal(pathA.waypoints.length, 6);
    assert.notDeepEqual(pathA.waypoints, pathB.waypoints, 'distinct seeds must produce unique paths');

    for (const p of [pathA, pathB]) {
      for (let i = 0; i < p.waypoints.length; i++) {
        const wp = p.waypoints[i];
        assert.ok(wp.x >= bounds.minX - 0.1 && wp.x <= bounds.maxX + 0.1, `x=${wp.x} within [${bounds.minX}, ${bounds.maxX}]`);
        assert.ok(wp.y >= 0 && wp.y <= prayerCard.h, `y=${wp.y} within [0, ${prayerCard.h}]`);
        if (i > 0) {
          assert.ok(wp.y >= p.waypoints[i - 1].y, `monotonic gravity descent at index ${i}`);
        }
      }
      assert.ok(
        p.waypoints[5].y - p.waypoints[0].y >= prayerCard.h * 0.35,
        'droplet slides a meaningful vertical distance down the card'
      );
    }
  });

  it('respects center-wing circular clock cutout and circular clock inset bounds', () => {
    const surfaces = createSampleSurfaces();
    const wing = surfaces.find((s) => s.id === 'center-wing')!;
    const clock = surfaces.find((s) => s.id === 'center-clock')!;
    const rand = makeSeededRand(777);

    for (let i = 0; i < 20; i++) {
      const wingDrop = generateRandomDropletPath(wing, `w-${i}`, { rand });
      for (const wp of wingDrop.waypoints) {
        assert.ok(wp.x >= 105.9, `center-wing droplet x=${wp.x} must stay clear of 106px clock cutout`);
        assert.ok(wp.x <= wing.w, `center-wing droplet x=${wp.x} inside wing width`);
      }

      const clockDrop = generateRandomDropletPath(clock, `c-${i}`, { rand });
      for (const wp of clockDrop.waypoints) {
        assert.ok(wp.x >= clock.w * 0.15 && wp.x <= clock.w * 0.85, `clock droplet x=${wp.x} inset cleanly`);
      }
    }
  });

  it('enforces Android TV DOM node budgets and accelerates cadence in storm mode', () => {
    const surfaces = createSampleSurfaces();
    const tvRainBudget = getCssRainParticleBudget(true, false);
    const tvStormBudget = getCssRainParticleBudget(true, true);

    const tvRainParticles = generateCardRainParticles(surfaces, {
      isAndroidTv: true,
      isStorm: false,
      rand: makeSeededRand(42),
    });
    const tvStormParticles = generateCardRainParticles(surfaces, {
      isAndroidTv: true,
      isStorm: true,
      rand: makeSeededRand(42),
    });
    const desktopRainParticles = generateCardRainParticles(surfaces, {
      isAndroidTv: false,
      isStorm: false,
      rand: makeSeededRand(42),
    });

    assert.ok(tvRainParticles.length > 0 && tvRainParticles.length <= tvRainBudget.maxTotalDroplets);
    assert.ok(tvStormParticles.length > 0 && tvStormParticles.length <= tvStormBudget.maxTotalDroplets);
    assert.ok(desktopRainParticles.length > tvRainParticles.length, 'desktop allows richer density than Android TV');

    const avgRainDur =
      tvRainParticles.reduce((sum, p) => sum + p.durationSec, 0) / tvRainParticles.length;
    const avgStormDur =
      tvStormParticles.reduce((sum, p) => sum + p.durationSec, 0) / tvStormParticles.length;
    assert.ok(avgStormDur < avgRainDur, `storm duration (${avgStormDur.toFixed(2)}s) should be faster than rain (${avgRainDur.toFixed(2)}s)`);
  });

  it('emits complete compositor CSS custom properties with valid units', () => {
    const prayerCard = createSampleSurfaces().find((s) => s.id === 'prayer-dhuhr')!;
    const drop = generateRandomDropletPath(prayerCard, 'css-var-test', {
      distributeInitialDelay: true,
      rand: makeSeededRand(999),
    });
    const vars = buildDropletCssVars(drop);

    for (let i = 0; i <= 5; i++) {
      assert.match(vars[`--drop-x${i}`], /^-?\d+(\.\d+)?px$/);
      assert.match(vars[`--drop-y${i}`], /^-?\d+(\.\d+)?px$/);
    }
    assert.match(vars['--drop-w'], /^\d+(\.\d+)?px$/);
    assert.match(vars['--drop-h'], /^\d+(\.\d+)?px$/);
    assert.match(vars['--trail-h'], /^\d+(\.\d+)?px$/);
    assert.match(vars['--drop-dur'], /^\d+(\.\d+)?s$/);
    assert.match(vars['--drop-delay'], /^-?\d+(\.\d+)?s$/);
    assert.ok(Number(vars['--drop-alpha']) >= 0.35 && Number(vars['--drop-alpha']) <= 1);
  });

  it('wires CSS keyframes, reduced-motion handling, and TvSimulator overlay cleanly', () => {
    const cssPath = path.resolve(process.cwd(), 'src/index.css');
    const tvPath = path.resolve(process.cwd(), 'src/components/TvSimulator.tsx');
    const cssSrc = fs.readFileSync(cssPath, 'utf8');
    const tvSrc = fs.readFileSync(tvPath, 'utf8');

    assert.match(cssSrc, /@keyframes\s+tvCssDropletSlide/);
    assert.match(cssSrc, /@keyframes\s+tvCssDropletTrail/);
    assert.match(cssSrc, /\.tv-css-rain-dark\s+\.tv-css-rain-droplet/);
    assert.match(cssSrc, /\.tv-css-rain-light\s+\.tv-css-rain-droplet/);
    assert.match(cssSrc, /prefers-reduced-motion:\s*reduce[\s\S]*\.tv-css-rain-droplet/);

    assert.match(tvSrc, /<CssRainDropletOverlay/);
    assert.match(tvSrc, /renderSlidingRunners=\{false\}/);
  });

  it('enforces Android TV zero-lag GPU compositing and caching invariants', () => {
    const tvRainBudget = getCssRainParticleBudget(true, false);
    const tvStormBudget = getCssRainParticleBudget(true, true);
    assert.ok(tvRainBudget.maxTotalDroplets <= 26, 'Android TV rain stays <= 26 GPU layers');
    assert.ok(tvStormBudget.maxTotalDroplets <= 32, 'Android TV storm stays <= 32 GPU layers');

    // Iteration updates must never mutate animation duration/delay (prevents mid-loop jumps)
    const card = createSampleSurfaces().find((s) => s.id === 'prayer-asr')!;
    const iterVars = buildIterationUpdateCssVars(
      generateRandomDropletPath(card, 'tv-iter', { rand: makeSeededRand(55) })
    );
    assert.equal(iterVars['--drop-dur'], undefined);
    assert.equal(iterVars['--drop-delay'], undefined);
    assert.match(iterVars['--drop-x0'], /px$/);
    assert.match(iterVars['--drop-y5'], /px$/);

    const cssSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');
    const overlaySrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/CssRainDropletOverlay.tsx'),
      'utf8'
    );
    const canvasOverlaySrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/WeatherCardInteractionOverlay.tsx'),
      'utf8'
    );

    // Strictly 1 GPU layer per droplet: ::before must NOT carry its own will-change promotion
    const beforeBlock = cssSrc.match(/\.tv-css-rain-droplet::before\s*\{[\s\S]*?\}/);
    assert.ok(beforeBlock, 'droplet ::before rule must exist');
    assert.doesNotMatch(beforeBlock[0], /will-change/, '::before must share parent droplet GPU layer');

    // Android TV profile removes blurred box-shadows and secondary trail animation
    assert.match(cssSrc, /\.tv-css-rain-tv\s+\.tv-css-rain-droplet\s*\{[^}]*box-shadow:\s*none/);
    assert.match(cssSrc, /\.tv-css-rain-tv\s+\.tv-css-rain-droplet::before\s*\{[^}]*animation:\s*none/);
    assert.match(cssSrc, /\.tv-css-rain-paused\s+\.tv-css-rain-droplet/);

    // No expensive radial mask-image offscreen render pass on animated card clips
    assert.doesNotMatch(overlaySrc, /maskImage\s*=|WebkitMaskImage\s*=/);
    assert.match(overlaySrc, /buildIterationUpdateCssVars/);
    assert.match(overlaySrc, /requestAnimationFrame\(flushPendingIterations\)/);
    assert.match(overlaySrc, /tv-css-rain-tv/);

    // Canvas overlay caches static wet sheen & beads offscreen when CSS handles sliding droplets
    assert.match(canvasOverlaySrc, /function rasterizeWetCache\(/);
    assert.match(canvasOverlaySrc, /wetCacheRef/);
  });

  it('generates generous circular-chord CSS sliding rain droplets on the Countdown Clock dial while staying inside Android TV budgets', () => {
    const countdownSurfaces: TrackedCardSurface[] = [
      {
        id: 'countdown-header-sunrise',
        kind: 'header-pill',
        x: 618,
        y: 20,
        w: 108,
        h: 36,
        radiusTopLeft: 9,
        radiusTopRight: 9,
        radiusBottomRight: 9,
        radiusBottomLeft: 9,
        shape: 'rounded-rect',
        hasTopCenterBadge: false,
        badgeWidth: 0,
        isHighlighted: false,
      },
      {
        id: 'countdown-legacy-dial',
        kind: 'countdown-card',
        x: 263,
        y: 68,
        w: 434,
        h: 434,
        radiusTopLeft: 217,
        radiusTopRight: 217,
        radiusBottomRight: 217,
        radiusBottomLeft: 217,
        shape: 'circle',
        hasTopCenterBadge: false,
        badgeWidth: 0,
        isHighlighted: false,
      },
    ];

    const tvParticles = generateCardRainParticles(countdownSurfaces, {
      isAndroidTv: true,
      isStorm: false,
      rand: makeSeededRand(1234),
    });
    const desktopParticles = generateCardRainParticles(countdownSurfaces, {
      isAndroidTv: false,
      isStorm: false,
      rand: makeSeededRand(1234),
    });

    const tvDialDrops = tvParticles.filter((p) => p.cardId === 'countdown-legacy-dial');
    const desktopDialDrops = desktopParticles.filter((p) => p.cardId === 'countdown-legacy-dial');
    assert.equal(tvDialDrops.length, 8, 'Android TV countdown dial gets 8 crisp GPU-composited droplets');
    assert.equal(desktopDialDrops.length, 16, 'Desktop countdown dial gets 16 crisp sliding droplets');
    assert.ok(tvParticles.length <= 26, 'Android TV total stays well below 26 GPU layers');

    // Start & end points must lie inside the circular dial glass (never clipped outside corners)
    const r = 217;
    for (const drop of desktopDialDrops) {
      const startDist = Math.hypot(drop.waypoints[0].x - r, drop.waypoints[0].y - r);
      const endDist = Math.hypot(drop.waypoints[5].x - r, drop.waypoints[5].y - r);
      assert.ok(startDist <= r, `start point (${drop.waypoints[0].x}, ${drop.waypoints[0].y}) must sit inside circle r=${r}`);
      assert.ok(endDist <= r + 14, `end point (${drop.waypoints[5].x}, ${drop.waypoints[5].y}) stays cleanly along lower circle glass`);
    }
  });
});

