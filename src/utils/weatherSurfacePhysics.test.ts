import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  advanceSnowAccumulation,
  advanceWetnessLevel,
  buildCircularSnowDriftContour,
  buildSnowDriftContour,
  computeReadabilityAlphaFactor,
  createSnowDriftProfile,
  createSurfaceSimulation,
  getWeatherSurfacePerfBudget,
  resolveWeatherSurfaceMode,
  stepSurfaceSimulation,
  syncSimulationSurfaces,
  type TrackedCardSurface,
} from './weatherSurfacePhysics';

function makeSampleSurfaces(): TrackedCardSurface[] {
  return [
    {
      id: 'header-weather',
      kind: 'header-pill',
      x: 810,
      y: 15,
      w: 132,
      h: 48,
      radiusTopLeft: 11,
      radiusTopRight: 11,
      radiusBottomRight: 11,
      radiusBottomLeft: 11,
      shape: 'rounded-rect',
      hasTopCenterBadge: false,
      badgeWidth: 0,
      isHighlighted: false,
    },
    {
      id: 'center-clock',
      kind: 'center-clock',
      x: 225,
      y: 78,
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
      x: 326,
      y: 103,
      w: 409,
      h: 160,
      radiusTopLeft: 0,
      radiusTopRight: 32,
      radiusBottomRight: 32,
      radiusBottomLeft: 0,
      shape: 'rounded-rect',
      hasTopCenterBadge: false,
      badgeWidth: 0,
      isHighlighted: false,
    },
    {
      id: 'prayer-fajr',
      kind: 'prayer-card',
      x: 18,
      y: 294,
      w: 176,
      h: 200,
      radiusTopLeft: 17,
      radiusTopRight: 17,
      radiusBottomRight: 17,
      radiusBottomLeft: 17,
      shape: 'rounded-rect',
      hasTopCenterBadge: true,
      badgeWidth: 76,
      isHighlighted: true,
    },
    {
      id: 'prayer-dhuhr',
      kind: 'prayer-card',
      x: 205,
      y: 294,
      w: 176,
      h: 200,
      radiusTopLeft: 17,
      radiusTopRight: 17,
      radiusBottomRight: 17,
      radiusBottomLeft: 17,
      shape: 'rounded-rect',
      hasTopCenterBadge: false,
      badgeWidth: 0,
      isHighlighted: false,
    },
  ];
}

test('Automatic weather mode detection maps rain/storm -> rain, snow -> snow, and others -> none', () => {
  assert.equal(resolveWeatherSurfaceMode('rain'), 'rain');
  assert.equal(resolveWeatherSurfaceMode('storm'), 'rain');
  assert.equal(resolveWeatherSurfaceMode('snow'), 'snow');
  assert.equal(resolveWeatherSurfaceMode('fireflies'), 'none');
  assert.equal(resolveWeatherSurfaceMode('cloudy'), 'none');
  assert.equal(resolveWeatherSurfaceMode('mist'), 'none');
  assert.equal(resolveWeatherSurfaceMode('none'), 'none');
});

test('Android TV performance budget enforces lower canvas backing size, 30fps cap, and tighter particle ceiling', () => {
  const desktop = getWeatherSurfacePerfBudget(false);
  const tv = getWeatherSurfacePerfBudget(true);

  assert.equal(desktop.canvasWidth, 960);
  assert.equal(desktop.canvasHeight, 540);
  assert.equal(desktop.maxFps, 60);

  assert.equal(tv.canvasWidth, 720);
  assert.equal(tv.canvasHeight, 405);
  assert.equal(tv.maxFps, 30);
  assert.ok(tv.maxTotalDroplets < desktop.maxTotalDroplets);
  assert.ok(tv.maxSplashes < desktop.maxSplashes);
  assert.ok(tv.snowCacheRedrawDelta > desktop.snowCacheRedrawDelta);
});

test('Rain simulation wets cards, slides runner droplets with trails, spawns top-edge splashes, respects clock cutout, and dries cleanly', () => {
  const sim = createSurfaceSimulation(false);
  const surfaces = makeSampleSurfaces();
  syncSimulationSurfaces(sim, surfaces);

  assert.ok(sim.droplets.length >= 40, 'Droplets should populate tracked cards');
  assert.ok(
    sim.droplets.some((d) => d.isRunner),
    'Some droplets must be sliding gravity runners'
  );

  // Center-wing droplets must stay clear of the circular clock cutout (lx >= 104)
  const wingDrops = sim.droplets.filter((d) => d.cardId === 'center-wing');
  assert.ok(wingDrops.length > 0);
  for (const wd of wingDrops) {
    assert.ok(wd.lx >= 104, `Expected center-wing droplet lx >= 104, got ${wd.lx}`);
  }

  // Record initial runner positions
  const trackedRunner = sim.droplets.find((d) => d.cardId === 'prayer-fajr' && d.isRunner)!;
  assert.ok(trackedRunner, 'Prayer card should contain a sliding runner droplet');
  trackedRunner.pauseTimer = 0;
  trackedRunner.slideTimer = 3;
  trackedRunner.ly = 24;
  const startY = trackedRunner.ly;

  // Step 4 seconds of rain at 20Hz
  let sawSplashes = false;
  for (let i = 0; i < 80; i++) {
    stepSurfaceSimulation(sim, 0.05, 'rain', false);
    if (sim.splashes.length > 0) sawSplashes = true;
  }

  assert.ok(sim.wetness > 0.85, `Expected high wetness after 4s of rain, got ${sim.wetness}`);
  assert.ok(sawSplashes, 'Rain must generate top-edge micro-splashes on card roofs');
  assert.ok(
    trackedRunner.ly > startY + 10 || trackedRunner.trailLen > 8,
    'Sliding runner droplet should move downward and leave a wet trail'
  );

  // Storm saturates faster than gentle rain
  const rainStep = advanceWetnessLevel(0, true, false, 1.0);
  const stormStep = advanceWetnessLevel(0, true, true, 1.0);
  assert.ok(stormStep > rainStep, 'Storm should wet cards faster than gentle rain');

  // Readability protection: edges/top glisten strongly while center text zone stays gently attenuated
  const topFactor = computeReadabilityAlphaFactor(0.5, 0.08, 'prayer-card');
  const cornerFactor = computeReadabilityAlphaFactor(0.08, 0.5, 'prayer-card');
  const centerFactor = computeReadabilityAlphaFactor(0.5, 0.54, 'prayer-card');
  assert.ok(topFactor > centerFactor + 0.35, 'Top rim must have stronger droplet presence than center text');
  assert.ok(cornerFactor > centerFactor + 0.35, 'Side margins must have stronger droplet presence than center text');

  // Drying when rain clears
  for (let i = 0; i < 100; i++) {
    stepSurfaceSimulation(sim, 0.05, 'none', false);
  }
  assert.equal(sim.wetness, 0, 'Wetness must evaporate cleanly to 0 when weather clears');
});

test('Snow simulation progressively thickens sculpted drifts on card edges/corners, parts around top badges, and melts when clear', () => {
  const sim = createSurfaceSimulation(false);
  const surfaces = makeSampleSurfaces();
  syncSimulationSurfaces(sim, surfaces);

  // Early dusting (~2.5s) -> clearly visible but light
  for (let i = 0; i < 50; i++) {
    stepSurfaceSimulation(sim, 0.05, 'snow', false);
  }
  const earlyDepth = sim.snowDepth;
  assert.ok(earlyDepth >= 0.16 && earlyDepth <= 0.35, `Expected early dusting 0.16..0.35, got ${earlyDepth}`);
  assert.ok(sim.flakeImpacts.length > 0, 'Falling snow should produce landing impacts along card edges');

  // Mid snowfall (+12s) -> visibly thicker
  for (let i = 0; i < 240; i++) {
    stepSurfaceSimulation(sim, 0.05, 'snow', false);
  }
  const midDepth = sim.snowDepth;
  assert.ok(midDepth > earlyDepth + 0.25, `Snow must thicken progressively: early=${earlyDepth}, mid=${midDepth}`);

  // Deep snowfall (+35s) -> lush full drift approaching 1.0
  for (let i = 0; i < 700; i++) {
    stepSurfaceSimulation(sim, 0.05, 'snow', false);
  }
  const deepDepth = sim.snowDepth;
  assert.ok(deepDepth > midDepth && deepDepth > 0.85, `Expected deep snow > 0.85, got ${deepDepth}`);

  // Sculpted snow contour checks on badged vs unbadged prayer cards
  const fajr = surfaces.find((s) => s.id === 'prayer-fajr')!;
  const dhuhr = surfaces.find((s) => s.id === 'prayer-dhuhr')!;
  const wing = surfaces.find((s) => s.id === 'center-wing')!;

  const fajrContourEarly = buildSnowDriftContour(fajr, earlyDepth, createSnowDriftProfile(fajr));
  const fajrContourDeep = buildSnowDriftContour(fajr, deepDepth, createSnowDriftProfile(fajr));
  assert.ok(
    fajrContourDeep.maxCrestHeight > fajrContourEarly.maxCrestHeight * 1.6,
    'Snow crest height must visibly thicken as snowfall continues'
  );

  // Badged card (NEXT) parts snow smoothly at the exact center compared to outer shoulders
  const midIdx = Math.floor(fajrContourDeep.topRidge.length / 2);
  const shoulderIdx = Math.max(2, Math.floor(fajrContourDeep.topRidge.length * 0.18));
  const centerHeight = fajr.y - fajrContourDeep.topRidge[midIdx].y;
  const shoulderHeight = fajr.y - fajrContourDeep.topRidge[shoulderIdx].y;
  assert.ok(
    shoulderHeight > centerHeight * 3,
    `Badge-aware snow contour must dip cleanly at top-center badge (shoulder=${shoulderHeight.toFixed(2)}, center=${centerHeight.toFixed(2)})`
  );

  // Unbadged card has organic non-flat crest heights across its width
  const dhuhrContour = buildSnowDriftContour(dhuhr, deepDepth, createSnowDriftProfile(dhuhr));
  const dhuhrHeights = dhuhrContour.topRidge.map((p) => Number((dhuhr.y - p.y).toFixed(2)));
  assert.ok(new Set(dhuhrHeights).size >= 6, 'Snow crest must have organic varied heights, never a flat bar');

  // Center-wing snow starts strictly past the circular clock roof intersection
  const wingContour = buildSnowDriftContour(wing, deepDepth, createSnowDriftProfile(wing));
  assert.ok(
    wingContour.topRidge[0].x >= wing.x + 62,
    `Center-wing snow must start past circular clock intersection, got ${wingContour.topRidge[0].x - wing.x}`
  );

  // Smooth melting back to 0 when snowfall ends
  let melted = deepDepth;
  for (let i = 0; i < 100; i++) {
    melted = advanceSnowAccumulation(melted, false, 0.05);
  }
  assert.equal(melted, 0, 'Snow must melt away cleanly to 0 when snowfall ends');
});

test('MasjidTV mounts WeatherCardInteractionOverlay and tags all card surfaces across themes', () => {
  const tvSimSrc = fs.readFileSync(path.resolve('src/components/TvSimulator.tsx'), 'utf8');
  const liquidSrc = fs.readFileSync(path.resolve('src/components/AppleLiquidGlassComponents.tsx'), 'utf8');

  assert.ok(tvSimSrc.includes('<WeatherCardInteractionOverlay'), 'TvSimulator must mount WeatherCardInteractionOverlay');
  for (const kind of [
    'data-weather-surface="header-pill"',
    'data-weather-surface="side-card"',
    'data-weather-surface="center-wing"',
    'data-weather-surface="center-clock"',
    'data-weather-surface="prayer-card"',
    'data-weather-surface="ticker"',
    'data-weather-surface="countdown-card"',
    'data-weather-surface="active-namaz-card"',
    'data-weather-screen-active=',
  ]) {
    assert.ok(tvSimSrc.includes(kind), `TvSimulator must tag ${kind}`);
  }
  assert.ok(
    liquidSrc.includes('data-weather-surface="liquid-capsule"'),
    'Themes-3 AppleLiquidCenterCapsule must be tagged as a weather surface'
  );
  assert.ok(
    liquidSrc.includes('data-weather-surface="countdown-card"') &&
      liquidSrc.includes('data-weather-surface-id="countdown-liquid-dial"'),
    'Themes-3 AppleLiquidCountdownTakeover must tag circular dial as countdown-card weather surface'
  );
});

test('Countdown Clock circular dial keeps center digits readable and lands splashes/snowflakes along its curved top arc', () => {
  const countdownDial: TrackedCardSurface = {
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
  };

  // Center digits must stay strongly protected while circular glass rim glistens
  const centerAlpha = computeReadabilityAlphaFactor(0.5, 0.5, 'countdown-card');
  const rimAlpha = computeReadabilityAlphaFactor(0.9, 0.5, 'countdown-card');
  assert.ok(centerAlpha < 0.3, `Center digit alpha should be <= 0.30, got ${centerAlpha}`);
  assert.ok(rimAlpha > 0.9, `Outer glass rim alpha should be > 0.90, got ${rimAlpha}`);

  const sim = createSurfaceSimulation(false);
  syncSimulationSurfaces(sim, [countdownDial]);
  assert.ok(sim.droplets.length >= 25, `Countdown dial should populate rich static beads + runners, got ${sim.droplets.length}`);

  // Verify splashes follow the circular top arc (never floating at flat y=68 on outer shoulders)
  const splashCoords: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < 60; i++) {
    stepSurfaceSimulation(sim, 0.05, 'rain', false);
    for (const sp of sim.splashes) {
      if (sp.life <= 0.055) splashCoords.push({ x: sp.x, y: sp.y });
    }
  }
  assert.ok(splashCoords.length > 0, 'Rain must spawn splashes along countdown dial top arc');
  const cx = countdownDial.x + countdownDial.w * 0.5;
  const cy = countdownDial.y + countdownDial.h * 0.5;
  const r = countdownDial.w * 0.5;
  for (const sp of splashCoords) {
    const dx = sp.x - cx;
    const expectedArcY = cy - Math.sqrt(Math.max(0, r * r - dx * dx));
    assert.ok(
      Math.abs(sp.y - expectedArcY) <= 10,
      `Splash at (${sp.x.toFixed(1)}, ${sp.y.toFixed(1)}) should track top arc y=${expectedArcY.toFixed(1)}`
    );
  }

  // Verify snowfall landing sparkles follow the curved top crown of the countdown dial
  const snowSim = createSurfaceSimulation(false);
  syncSimulationSurfaces(snowSim, [countdownDial]);
  const impactCoords: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < 60; i++) {
    stepSurfaceSimulation(snowSim, 0.05, 'snow', false);
    for (const fi of snowSim.flakeImpacts) {
      if (fi.age <= 0.055) impactCoords.push({ x: fi.x, y: fi.y });
    }
  }
  assert.ok(snowSim.snowDepth > 0.2, 'Snow depth must accumulate progressively on countdown dial');
  assert.ok(impactCoords.length > 0, 'Snow must spawn landing crystalline snowflakes along countdown dial crown');
  for (const fi of impactCoords) {
    const dx = fi.x - cx;
    const expectedArcY = cy - Math.sqrt(Math.max(0, r * r - dx * dx));
    assert.ok(
      fi.y <= expectedArcY + 2 && fi.y >= expectedArcY - 12,
      `Snowflake impact y=${fi.y.toFixed(1)} should land right on curved arc y=${expectedArcY.toFixed(1)}`
    );
  }
});

test('Ambient / Time Change / Prohibited card excludes occluded middle-row surfaces and keeps snow overhang & rain beads clear of notification content', () => {
  const ambientCard: TrackedCardSurface = {
    id: 'ambient-card',
    kind: 'ambient-card',
    x: 18,
    y: 78,
    w: 924,
    h: 210,
    radiusTopLeft: 20,
    radiusTopRight: 20,
    radiusBottomRight: 20,
    radiusBottomLeft: 20,
    shape: 'rounded-rect',
    hasTopCenterBadge: false,
    badgeWidth: 0,
    isHighlighted: false,
  };

  // Even at full deep snow (1.0), downward snow overhang on ambient-card must stay shallow
  // so it never encroaches on the top badge (12px inside the card)
  const contour = buildSnowDriftContour(ambientCard, 1.0, createSnowDriftProfile(ambientCard));
  const maxDownwardHang = Math.max(...contour.bottomEdge.map((pt) => pt.y - ambientCard.y));
  assert.ok(
    maxDownwardHang <= 7.8,
    `Expected ambient-card snow downward overhang <= 7.8px, got ${maxDownwardHang.toFixed(2)}px`
  );

  // Rain readability factor protects the wide center notification/time zone while rails glisten
  const railAlpha = computeReadabilityAlphaFactor(0.03, 0.5, 'ambient-card');
  const centerBadgeAlpha = computeReadabilityAlphaFactor(0.5, 0.14, 'ambient-card');
  const centerTimesAlpha = computeReadabilityAlphaFactor(0.5, 0.55, 'ambient-card');
  assert.ok(railAlpha >= 0.9, `Outer rail alpha should be >= 0.90, got ${railAlpha}`);
  assert.ok(centerBadgeAlpha <= 0.35, `Center badge rain alpha should be <= 0.35, got ${centerBadgeAlpha}`);
  assert.ok(centerTimesAlpha <= 0.35, `Center time-box rain alpha should be <= 0.35, got ${centerTimesAlpha}`);

  // Structural guard: hidden middle-row cards must be immediately occluded when ambient card opens
  // and both snow & rain overlays must re-measure after the 1050ms middle-row restore transition
  const tvSimSrc = fs.readFileSync(path.resolve('src/components/TvSimulator.tsx'), 'utf8');
  const weatherOverlaySrc = fs.readFileSync(
    path.resolve('src/components/WeatherCardInteractionOverlay.tsx'),
    'utf8'
  );
  const cssRainSrc = fs.readFileSync(
    path.resolve('src/components/CssRainDropletOverlay.tsx'),
    'utf8'
  );

  assert.ok(
    tvSimSrc.includes("data-weather-surface-occluded={ambientSnapshot.isStageOpen ? 'true' : 'false'}"),
    'TvSimulator must mark receding middle-row cards as occluded whenever ambient/time-change/prohibited card is open'
  );
  assert.ok(
    weatherOverlaySrc.includes('[data-weather-surface-occluded="true"]'),
    'WeatherCardInteractionOverlay must immediately exclude occluded surfaces'
  );
  assert.ok(
    weatherOverlaySrc.includes('w / el.offsetWidth < 0.97'),
    'WeatherCardInteractionOverlay must skip mid-scale transitioning surfaces'
  );
  assert.ok(
    weatherOverlaySrc.includes('1180') && cssRainSrc.includes('1180'),
    'Both snow/wet canvas overlay and CSS rain droplet overlay must schedule a post-1050ms settle pass'
  );
});

test('Circular countdown dial snowdrift sits flush on the metallic bezel with organic billowy crown, feathered shoulders, and powder tufts', () => {
  // Simulates Theme-4 countdown dial after 11px bezel inset (diameter 420px, radius 210px)
  const horizonDial: TrackedCardSurface = {
    id: 'countdown-horizon-dial',
    kind: 'countdown-card',
    x: 270,
    y: 78,
    w: 420,
    h: 420,
    radiusTopLeft: 210,
    radiusTopRight: 210,
    radiusBottomRight: 210,
    radiusBottomLeft: 210,
    shape: 'circle',
    hasTopCenterBadge: false,
    badgeWidth: 0,
    isHighlighted: false,
  };

  const profile = createSnowDriftProfile(horizonDial);
  const early = buildCircularSnowDriftContour(horizonDial, 0.25, profile);
  const deep = buildCircularSnowDriftContour(horizonDial, 0.9, profile);

  assert.ok(deep.outerRidge.length >= 24, 'Circular contour should sample smooth organic ridge points');
  assert.equal(deep.outerRidge.length, deep.innerDrape.length, 'Outer ridge and inner drape must match point count');
  assert.ok(
    deep.maxThickness > early.maxThickness * 1.6,
    `Snow cap must thicken progressively: early=${early.maxThickness.toFixed(2)}, deep=${deep.maxThickness.toFixed(2)}`
  );

  // Measure radial height above the bezel along outerRidge: thickest near top crown, feathered cleanly to 0 at endpoints
  const radialHeights = deep.outerRidge.map((pt) => {
    const dist = Math.hypot(pt.x - deep.cx, pt.y - deep.cy);
    return dist - deep.radius;
  });
  const midIdx = Math.floor(radialHeights.length / 2);
  assert.ok(
    radialHeights[midIdx] > 4.5,
    `Crown snow should form a substantial organic mound, got ${radialHeights[midIdx].toFixed(2)}px`
  );
  assert.ok(
    Math.abs(radialHeights[0]) <= 0.6 && Math.abs(radialHeights[radialHeights.length - 1]) <= 0.6,
    `Endpoints must feather flush into bezel rim (start=${radialHeights[0].toFixed(2)}, end=${radialHeights[radialHeights.length - 1].toFixed(2)})`
  );

  // Countdown dial inner drape must sit strictly flush on the OUTER rim (never dipping inward over the progress bar)
  for (const pt of deep.innerDrape) {
    const dist = Math.hypot(pt.x - deep.cx, pt.y - deep.cy);
    assert.ok(
      dist >= deep.radius - 0.15,
      `Countdown dial snow must never cross inside the progress bar rim (dist=${dist.toFixed(2)}, r=${deep.radius})`
    );
  }

  // Analog clock (center-clock, no perimeter progress bar) retains natural gentle bezel overhang
  const analogClock: TrackedCardSurface = {
    ...horizonDial,
    id: 'center-clock',
    kind: 'center-clock',
    w: 202,
    h: 202,
    radiusTopLeft: 101,
    radiusTopRight: 101,
    radiusBottomRight: 101,
    radiusBottomLeft: 101,
  };
  const clockDeep = buildCircularSnowDriftContour(analogClock, 0.9, createSnowDriftProfile(analogClock));
  const clockDrapeMid = clockDeep.innerDrape[Math.floor(clockDeep.innerDrape.length / 2)];
  assert.ok(
    Math.hypot(clockDrapeMid.x - clockDeep.cx, clockDrapeMid.y - clockDeep.cy) < clockDeep.radius - 0.8,
    'Analog clock without progress ring should retain gentle bezel lip drape'
  );

  // Clinging shoulder tufts must sit strictly outside the countdown progress bar rim
  assert.ok(deep.shoulderTufts.length >= 4, `Expected clinging shoulder tufts, got ${deep.shoulderTufts.length}`);
  for (const tuft of deep.shoulderTufts) {
    const dist = Math.hypot(tuft.x - deep.cx, tuft.y - deep.cy);
    assert.ok(
      dist >= deep.radius && dist <= deep.radius + 5.5,
      `Countdown shoulder tuft must hug outer bezel rim without covering progress bar (dist=${dist.toFixed(2)}, r=${deep.radius})`
    );
  }
  assert.ok(deep.powderGrains.length >= 10, `Expected crystalline powder grains, got ${deep.powderGrains.length}`);

  // Structural verification: countdown dials declare exact outer-rim bezel inset & overlay clips exterior
  const horizonSrc = fs.readFileSync(path.resolve('src/components/MasjidHorizonCountdownScreen.tsx'), 'utf8');
  const tvSimSrc = fs.readFileSync(path.resolve('src/components/TvSimulator.tsx'), 'utf8');
  const overlaySrc = fs.readFileSync(path.resolve('src/components/WeatherCardInteractionOverlay.tsx'), 'utf8');

  assert.ok(
    horizonSrc.includes('data-weather-circle-inset="10"'),
    'MasjidHorizonCountdownScreen must specify 10px outer-rim circle inset'
  );
  assert.ok(
    tvSimSrc.includes('data-weather-circle-inset="4"') && tvSimSrc.includes('data-weather-circle-inset="2"'),
    'TvSimulator pack and legacy countdown dials must specify outer-rim progress-ring insets'
  );
  assert.ok(
    overlaySrc.includes('weatherCircleInset') &&
      overlaySrc.includes('buildCircularSnowDriftContour') &&
      overlaySrc.includes("clip('evenodd')"),
    'WeatherCardInteractionOverlay must honor data-weather-circle-inset, render buildCircularSnowDriftContour, and clip countdown snow strictly outside progress bar'
  );
});



