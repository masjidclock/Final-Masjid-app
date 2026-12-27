import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

import {
  AERIAL_STAGE_H,
  AERIAL_STAGE_W,
  AERIAL_VANISH_X,
  AERIAL_VANISH_Y,
  BOTANICAL_MEADOW_PERCHES,
  buildAerialCircularRipples,
  buildAerialRainDrops,
  buildAerialSnowFlakes,
  buildBotanicalFireflies,
  buildCloudShadowGobos,
  buildMeadowFireflies,
  buildMeadowMistPockets,
  buildStormPetalSpecks,
  computeFireflyGlowPulse,
  projectAerialRainDrop,
  projectAerialSnowFlake,
  resolveAerialWeatherProfile,
  resolveBotanicalEffectiveWeatherAnimation,
  resolveOverheadSheetLightning,
  stepAerialRainAndRipples,
  stepAerialSnowFlakes,
  stepBotanicalFireflies,
  stepCloudShadowGobos,
  stepMeadowMistPockets,
  stepStormPetalSpecks,
} from './theme5BotanicalWeather';

test('Botanical Velvet aerial weather profile forbids all side-view weather cues', () => {
  const modes = ['cloudy', 'rain', 'storm', 'mist', 'snow', 'fireflies', 'none'] as const;
  for (const mode of modes) {
    const profile = resolveAerialWeatherProfile(mode);
    assert.equal(profile.usesSideViewClouds, false);
    assert.equal(profile.usesVerticalLightningBolt, false);
    assert.equal(profile.usesSideViewSnowDrifts, false);
    assert.equal(profile.usesGravityGlassRunners, false);
  }
  assert.equal(resolveAerialWeatherProfile('cloudy').hasOverheadCloudShadows, true);
  assert.equal(resolveAerialWeatherProfile('rain').hasRadialDepthRain, true);
  assert.equal(resolveAerialWeatherProfile('rain').hasCircularMeadowRipples, true);
  assert.equal(resolveAerialWeatherProfile('storm').hasOverheadSheetLightning, true);
  assert.equal(resolveAerialWeatherProfile('mist').hasOrganicGroundMist, true);
  assert.equal(resolveAerialWeatherProfile('snow').hasPerspectiveSnowDepth, true);
  assert.equal(resolveAerialWeatherProfile('fireflies').hasMeadowFireflies, true);
});

test('Cloudy overhead shadow gobos sweep and wrap cleanly across the meadow without cartoon clouds', () => {
  const gobos = buildCloudShadowGobos(false);
  assert.ok(gobos.some((g) => g.kind === 'shadow'));
  assert.ok(gobos.some((g) => g.kind === 'dapple'));
  const startX = gobos[0].x;
  for (let i = 0; i < 60; i++) {
    stepCloudShadowGobos(gobos, 0.5);
  }
  assert.notEqual(gobos[0].x, startX);
  for (const g of gobos) {
    assert.ok(Number.isFinite(g.x) && Number.isFinite(g.y));
    assert.ok(g.x >= -400 && g.x <= AERIAL_STAGE_W + 400);
    assert.ok(g.y >= -300 && g.y <= AERIAL_STAGE_H + 300);
  }
});

test('Aerial rain projects radially inward with depth and spawns circular meadow ripples', () => {
  const near = projectAerialRainDrop({
    landX: 820,
    landY: 120,
    z: 0.25,
    vz: 1.2,
    lenScale: 1,
    windX: 0,
    windY: 0,
    alpha: 0.5,
    seed: 1,
  });
  const far = projectAerialRainDrop({
    landX: 820,
    landY: 120,
    z: 0.92,
    vz: 1.2,
    lenScale: 1,
    windX: 0,
    windY: 0,
    alpha: 0.5,
    seed: 1,
  });

  const distNear = Math.hypot(near.x1 - AERIAL_VANISH_X, near.y1 - AERIAL_VANISH_Y);
  const distFar = Math.hypot(far.x1 - AERIAL_VANISH_X, far.y1 - AERIAL_VANISH_Y);
  assert.ok(distNear > distFar, 'Drop closer to overhead lens must project farther from center');
  assert.ok(near.width > far.width, 'Drop closer to overhead lens must appear slightly thicker');

  const drops = buildAerialRainDrops(64, false);
  const ripples = buildAerialCircularRipples(24, false);
  stepAerialRainAndRipples(drops, ripples, 0.4, false);
  for (const rp of ripples) {
    assert.ok(rp.progress >= 0 && rp.progress < 1);
    assert.ok(rp.x >= 0 && rp.x <= AERIAL_STAGE_W);
    assert.ok(rp.y >= 0 && rp.y <= AERIAL_STAGE_H);
  }
});

test('Overhead sheet lightning pulses cleanly with bounded soft alpha and wind petals wrap', () => {
  let sawFlash = false;
  let sawDark = false;
  for (let ms = 0; ms <= 7000; ms += 40) {
    const state = resolveOverheadSheetLightning(ms / 1000);
    assert.ok(state.flashAlpha >= 0 && state.flashAlpha <= 0.45);
    if (state.active) sawFlash = true;
    else sawDark = true;
  }
  assert.ok(sawFlash && sawDark, 'Sheet lightning should pulse periodically with dark intervals');

  const petals = buildStormPetalSpecks(12);
  stepStormPetalSpecks(petals, 2.5);
  for (const p of petals) {
    assert.ok(p.x >= -25 && p.x <= AERIAL_STAGE_W + 25);
    assert.ok(p.y >= -25 && p.y <= AERIAL_STAGE_H + 25);
  }
});

test('Low-lying meadow mist pockets and aerial snowflakes stay bounded with depth scaling', () => {
  const mist = buildMeadowMistPockets(12);
  stepMeadowMistPockets(mist, 4.0);
  for (const m of mist) {
    assert.ok(m.x >= -240 && m.x <= AERIAL_STAGE_W + 240);
    assert.ok(m.y >= -200 && m.y <= AERIAL_STAGE_H + 200);
    assert.ok(m.alpha > 0 && m.alpha < 0.35);
  }

  const nearProj = projectAerialSnowFlake(
    {
      landX: 700,
      landY: 400,
      z: 0.12,
      vz: 0.1,
      baseSize: 12,
      swirlPhase: 0,
      swirlAmp: 0,
      rotDeg: 0,
      spinSpeed: 10,
      variant: 0,
      alpha: 0.8,
    },
    0
  );
  const deepProj = projectAerialSnowFlake(
    {
      landX: 700,
      landY: 400,
      z: 0.78,
      vz: 0.1,
      baseSize: 12,
      swirlPhase: 0,
      swirlAmp: 0,
      rotDeg: 0,
      spinSpeed: 10,
      variant: 0,
      alpha: 0.8,
    },
    0
  );
  assert.equal(nearProj.isNearLensBokeh, true);
  assert.equal(deepProj.isNearLensBokeh, false);
  assert.ok(nearProj.diameter > deepProj.diameter, 'Near-lens flakes must appear larger than deep meadow flakes');

  const flakes = buildAerialSnowFlakes(32);
  stepAerialSnowFlakes(flakes, 5.0);
  for (const sf of flakes) {
    assert.ok(sf.z >= 0 && sf.z < 1);
  }

  const fireflies = buildMeadowFireflies(20);
  assert.equal(fireflies.length, 20);
  for (const ff of fireflies) {
    assert.ok(ff.baseX >= 0 && ff.baseX <= AERIAL_STAGE_W);
    assert.ok(ff.baseY >= 0 && ff.baseY <= AERIAL_STAGE_H);
  }
});

test('Botanical Velvet clear-sky fireflies perch on unique real flowers/leaves and transition naturally', () => {
  const flowerPerches = BOTANICAL_MEADOW_PERCHES.filter((p) => p.kind === 'flower');
  const leafPerches = BOTANICAL_MEADOW_PERCHES.filter((p) => p.kind === 'leaf');
  assert.ok(flowerPerches.length >= 12, 'Should anchor resting fireflies across real cosmos flowers');
  assert.ok(leafPerches.length >= 6, 'Should anchor resting fireflies across real fern leaves');

  const { back, front } = buildBotanicalFireflies({ backCount: 22, frontCount: 6 });
  assert.equal(back.length, 22);
  assert.equal(front.length, 6);

  const initialResting = back.filter((f) => f.behavior === 'resting');
  const initialFlying = back.filter((f) => f.behavior === 'flying');
  assert.ok(initialResting.length >= 8, 'Several fireflies should start perched on flowers/leaves');
  assert.ok(initialFlying.length >= 8, 'Several fireflies should start gently flying');

  const occupied = new Set(initialResting.map((f) => f.perchIndex));
  assert.equal(occupied.size, initialResting.length, 'Two resting fireflies must not occupy the same perch');

  // Verify smooth wing fold while resting and wing spread + trail while flying over 14 seconds
  const seenStates = new Set<string>();
  for (let step = 0; step < 280; step++) {
    const elapsed = step * 0.05;
    stepBotanicalFireflies(back, 0.05, elapsed);
    stepBotanicalFireflies(front, 0.05, elapsed);
    for (const ff of back) {
      seenStates.add(ff.behavior);
      assert.ok(Number.isFinite(ff.x) && Number.isFinite(ff.y));
      assert.ok(ff.glow >= 0.05 && ff.glow <= 1.0);
    }
  }
  assert.ok(seenStates.has('resting'));
  assert.ok(seenStates.has('taking-off'));
  assert.ok(seenStates.has('flying'));
  assert.ok(seenStates.has('landing'));
  assert.ok(front.every((f) => f.behavior === 'flying' && f.trail.length > 0));

  const lowGlow = computeFireflyGlowPulse(-Math.PI / 2, true);
  const peakGlow = computeFireflyGlowPulse(Math.PI / 2, true);
  assert.ok(peakGlow > lowGlow * 3, 'Biological pulse should breathe warmly from dim rest to luminous peak');
});

test('Botanical Velvet bypasses cloudy and mist weather directly to Fireflies', () => {
  for (const bypassed of ['cloudy', 'mist'] as const) {
    const res = resolveBotanicalEffectiveWeatherAnimation({
      effectiveWeatherCondition: bypassed,
      displayedWeatherAnimation: bypassed,
      allowBackgroundAnimations: true,
      enableDust: true,
      particleStyleOff: false,
    });
    assert.deepEqual(res, { animation: 'fireflies', usesFireflyFallback: true });

    // Also bypasses even if displayedAnimation was already transitioning from 'none'
    const liveRes = resolveBotanicalEffectiveWeatherAnimation({
      effectiveWeatherCondition: bypassed,
      displayedWeatherAnimation: 'none',
      allowBackgroundAnimations: true,
      enableDust: true,
      particleStyleOff: false,
    });
    assert.deepEqual(liveRes, { animation: 'fireflies', usesFireflyFallback: true });

    // Respects dust/particle off switch (never renders cloudy/mist shadows either)
    const offRes = resolveBotanicalEffectiveWeatherAnimation({
      effectiveWeatherCondition: bypassed,
      displayedWeatherAnimation: bypassed,
      allowBackgroundAnimations: true,
      enableDust: false,
      particleStyleOff: false,
    });
    assert.deepEqual(offRes, { animation: 'none', usesFireflyFallback: false });
  }

  // Clear sky stays on Fireflies; Rain, Storm, Snow remain untouched
  assert.deepEqual(
    resolveBotanicalEffectiveWeatherAnimation({
      effectiveWeatherCondition: 'clear',
      displayedWeatherAnimation: 'none',
      allowBackgroundAnimations: true,
      enableDust: true,
      particleStyleOff: false,
    }),
    { animation: 'fireflies', usesFireflyFallback: true }
  );
  for (const kept of ['rain', 'storm', 'snow'] as const) {
    assert.deepEqual(
      resolveBotanicalEffectiveWeatherAnimation({
        effectiveWeatherCondition: kept,
        displayedWeatherAnimation: kept,
        allowBackgroundAnimations: true,
        enableDust: true,
        particleStyleOff: false,
      }),
      { animation: kept, usesFireflyFallback: false }
    );
  }
});

test('TvSimulator routes Botanical Velvet aerial views to Theme5BotanicalWeatherOverlay and upright Countdown view to vertical weather', () => {
  const tvSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/TvSimulator.tsx'), 'utf8');
  assert.ok(tvSrc.includes('<Theme5BotanicalWeatherOverlay'));
  assert.ok(tvSrc.includes('isBotanicalClearFirefliesActive'));
  assert.ok(tvSrc.includes('resolveBotanicalEffectiveWeatherAnimation'));
  assert.ok(tvSrc.includes('isBotanicalCountdownVerticalActive'));
  assert.ok(tvSrc.includes('useBotanicalAerialWeather'));
  assert.ok(tvSrc.includes('resolvedVerticalAtmosphereCondition'));
  assert.ok(tvSrc.includes("useBotanicalAerialWeather ? 'aerial-top-down' : 'vertical-upright'"));
  const overlaySrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/Theme5BotanicalWeatherOverlay.tsx'),
    'utf8'
  );
  assert.ok(overlaySrc.includes("animRef.current === 'cloudy' || animRef.current === 'mist'"));
  assert.match(
    tvSrc,
    /allowBackgroundAnimations\s*&&\s*!useBotanicalAerialWeather\s*&&\s*\(isMainScreen \|\| isCountdownScreen \|\| isActiveNamazScreen\)\s*&&\s*\(\s*<>\s*<WeatherCardInteractionOverlay/
  );
  assert.match(
    tvSrc,
    /isBotanicalCountdownVerticalActive\s*\?\s*resolvedWeatherOverlayAnim\s*:\s*displayedWeatherAnimation/
  );
  assert.match(
    tvSrc,
    /const suppressCountdownFireflies\s*=\s*isCountdownScreen\s*&&\s*resolvedWeatherOverlayAnim\s*===\s*'fireflies'/
  );
  assert.ok(tvSrc.includes('!suppressCountdownFireflies'));
  assert.match(
    tvSrc,
    /useBotanicalAerialWeather\s*&&\s*!isCountdownScreen\s*&&\s*!isAndroidTvWebView\s*&&\s*effectiveBotanicalWeatherAnim\s*===\s*'fireflies'/
  );
});
