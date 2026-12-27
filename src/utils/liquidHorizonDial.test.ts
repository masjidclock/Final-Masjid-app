import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  LIQUID_FADE_IN_MS,
  LIQUID_FADE_OUT_MS,
  advanceLiquidVisibility,
  computeLiquidVisibilityAtTime,
  computeLiquidWaveMetrics,
  drawLiquidHorizonDial,
  isLiquidHorizonStorm,
  isLiquidHorizonWeatherActive,
  resolveLiquidDialPerformanceBudget,
  resolveLiquidHorizonPalette,
  sampleLiquidWaveY,
} from './liquidHorizonDial';

test('isLiquidHorizonWeatherActive activates strictly for Rain and Storm and stays off for all other conditions', () => {
  assert.equal(isLiquidHorizonWeatherActive('rain'), true);
  assert.equal(isLiquidHorizonWeatherActive('storm'), true);
  assert.equal(isLiquidHorizonWeatherActive('RAIN'), true);
  assert.equal(isLiquidHorizonWeatherActive('Storm'), true);

  assert.equal(isLiquidHorizonStorm('storm'), true);
  assert.equal(isLiquidHorizonStorm('rain'), false);

  for (const inactive of ['clear', 'clouds', 'mist', 'snow', 'fireflies', 'none', '', null, undefined]) {
    assert.equal(
      isLiquidHorizonWeatherActive(inactive),
      false,
      `Weather condition "${String(inactive)}" must NOT activate water dial effect`
    );
  }
});

test('resolveLiquidHorizonPalette adapts water hue, transparency, crest highlight, and reflections across dark, light, and final-minute themes', () => {
  const darkEmerald = resolveLiquidHorizonPalette({
    waterAccentColor: '#10B981',
    crestHighlightColor: '#F5C518',
    isLight: false,
    isFinalMin: false,
    isStorm: false,
  });
  assert.ok(darkEmerald.waterTopColor.startsWith('rgba(16, 185, 129,'));
  assert.ok(darkEmerald.crestStrokeColor.startsWith('rgba(245, 197, 24,'));
  assert.ok(darkEmerald.bowlRimColor.startsWith('rgba(16, 185, 129,'));

  const lightCeramic = resolveLiquidHorizonPalette({
    waterAccentColor: '#059669',
    crestHighlightColor: '#D97706',
    isLight: true,
    isFinalMin: false,
    isStorm: false,
  });
  // Light themes must use lower alpha so dark countdown digits stay crisp and readable
  const darkAlpha = Number(darkEmerald.waterTopColor.match(/,\s*([\d.]+)\)$/)?.[1] ?? 1);
  const lightAlpha = Number(lightCeramic.waterTopColor.match(/,\s*([\d.]+)\)$/)?.[1] ?? 1);
  assert.ok(lightAlpha < darkAlpha, 'Light themes must use softer water opacity for contrast');

  const purpleFinalMin = resolveLiquidHorizonPalette({
    waterAccentColor: '#A78BFA',
    crestHighlightColor: '#FBBF24',
    isLight: false,
    isFinalMin: true,
    isStorm: true,
  });
  assert.notEqual(purpleFinalMin.waterTopColor, darkEmerald.waterTopColor);
  assert.notEqual(purpleFinalMin.crestStrokeColor, darkEmerald.crestStrokeColor);
});

test('advanceLiquidVisibility and computeLiquidVisibilityAtTime smoothly fade in and dissolve to 0 in exact wall-clock time', () => {
  let vis = 0;
  vis = advanceLiquidVisibility(vis, true, LIQUID_FADE_IN_MS * 0.5);
  assert.ok(vis > 0.1 && vis < 1, 'Fade-in must progress smoothly');
  assert.equal(
    computeLiquidVisibilityAtTime({ startVisibility: 0, targetActive: true, elapsedMs: LIQUID_FADE_IN_MS }),
    1
  );

  // Weather clears -> dissolves smoothly and reaches exact 0 at LIQUID_FADE_OUT_MS even on low-FPS devices
  const midOut = computeLiquidVisibilityAtTime({
    startVisibility: 1,
    targetActive: false,
    elapsedMs: LIQUID_FADE_OUT_MS * 0.5,
  });
  assert.ok(midOut > 0.45 && midOut < 0.55);
  assert.equal(
    computeLiquidVisibilityAtTime({
      startVisibility: 1,
      targetActive: false,
      elapsedMs: LIQUID_FADE_OUT_MS + 50,
    }),
    0
  );
});

test('computeLiquidWaveMetrics and sampleLiquidWaveY rise with ascending countdown progress and oscillate smoothly', () => {
  const low = computeLiquidWaveMetrics({
    progress: 0.2,
    centerY: 226,
    bowlRadiusPx: 188,
    visibility: 1,
    isStorm: false,
  });
  const high = computeLiquidWaveMetrics({
    progress: 0.75,
    centerY: 226,
    bowlRadiusPx: 188,
    visibility: 1,
    isStorm: false,
  });
  assert.ok(high.waterY < low.waterY, 'Higher ascending countdown progress must raise water horizon higher');
  assert.ok(low.waveAmplitudePx > 0);

  const storm = computeLiquidWaveMetrics({
    progress: 0.5,
    centerY: 226,
    bowlRadiusPx: 188,
    visibility: 1,
    isStorm: true,
  });
  const rain = computeLiquidWaveMetrics({
    progress: 0.5,
    centerY: 226,
    bowlRadiusPx: 188,
    visibility: 1,
    isStorm: false,
  });
  assert.ok(storm.waveAmplitudePx > rain.waveAmplitudePx, 'Storm weather must produce livelier waves than steady rain');

  const yPhase0 = sampleLiquidWaveY(0.4, rain.waterY, rain.waveAmplitudePx, 0, 'front');
  const yPhasePi = sampleLiquidWaveY(0.4, rain.waterY, rain.waveAmplitudePx, Math.PI, 'front');
  assert.notEqual(yPhase0, yPhasePi, 'Advancing wavePhaseRad must animate surface height smoothly');
});

test('resolveLiquidDialPerformanceBudget caps frame rate and DPR on Android TV', () => {
  const tv = resolveLiquidDialPerformanceBudget(true, 3);
  assert.equal(tv.frameIntervalMs, 33);
  assert.equal(tv.dpr, 1.5);
  assert.ok(tv.sampleStepPx >= 4);

  const desktop = resolveLiquidDialPerformanceBudget(false, 3);
  assert.equal(desktop.frameIntervalMs, 16);
  assert.equal(desktop.dpr, 2);
});

test('drawLiquidHorizonDial skips drawing when visibility is 0 and renders clipped multi-layer water + crest + rim when active', () => {
  function createMockCtx() {
    const ops: string[] = [];
    const ctx: any = {
      globalAlpha: 1,
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      lineCap: 'butt',
      clearRect: () => ops.push('clearRect'),
      save: () => ops.push('save'),
      restore: () => ops.push('restore'),
      beginPath: () => ops.push('beginPath'),
      arc: () => ops.push('arc'),
      clip: () => ops.push('clip'),
      moveTo: () => ops.push('moveTo'),
      lineTo: () => ops.push('lineTo'),
      closePath: () => ops.push('closePath'),
      fill: () => ops.push('fill'),
      stroke: () => ops.push('stroke'),
      fillRect: () => ops.push('fillRect'),
      createLinearGradient: () => {
        ops.push('createLinearGradient');
        return { addColorStop: () => {} };
      },
      createRadialGradient: () => {
        ops.push('createRadialGradient');
        return { addColorStop: () => {} };
      },
    };
    return { ctx: ctx as CanvasRenderingContext2D, ops };
  }

  const palette = resolveLiquidHorizonPalette({
    waterAccentColor: '#10B981',
    crestHighlightColor: '#F5C518',
  });

  // Hidden (visibility = 0): clears canvas and performs zero draw calls
  const hidden = createMockCtx();
  drawLiquidHorizonDial(hidden.ctx, {
    progress: 0.5,
    wavePhaseRad: 1.2,
    visibility: 0,
    sizePx: 452,
    bowlRadiusPx: 188,
    palette,
  });
  assert.deepEqual(hidden.ops, ['clearRect']);

  // Visible (visibility = 1): clips circular bowl, draws back wave + gradient front wave + reflection + crest + inner caustic + rim
  const active = createMockCtx();
  drawLiquidHorizonDial(active.ctx, {
    progress: 0.4,
    wavePhaseRad: 1.2,
    visibility: 1,
    sizePx: 452,
    bowlRadiusPx: 188,
    palette,
  });
  assert.ok(active.ops.includes('clip'), 'Water effect must be strictly clipped to the circular countdown bowl');
  assert.ok(active.ops.includes('createLinearGradient'), 'Water fill must use vertical liquid depth gradient');
  assert.ok(active.ops.includes('createRadialGradient'), 'Submerged bowl must include subtle curved reflection');
  assert.equal(active.ops.filter((o) => o === 'fill').length, 2, 'Must fill back wave and front liquid layer');
  assert.ok(
    active.ops.filter((o) => o === 'stroke').length >= 4,
    'Must stroke surface reflection, crest glow, crisp wave crest, and circular bowl rim'
  );
});

test('LiquidHorizonDialEffect is wired into all Countdown Clock dial branches (Theme-1, Theme-2, Theme-3, and Theme-4)', () => {
  const appleSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/AppleLiquidGlassComponents.tsx'),
    'utf8'
  );
  const tvSimSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/TvSimulator.tsx'),
    'utf8'
  );
  const horizonCdSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/MasjidHorizonCountdownScreen.tsx'),
    'utf8'
  );

  assert.ok(
    appleSrc.includes('<LiquidHorizonDialEffect'),
    'Theme-2 & Theme-3 AppleLiquidCountdownTakeover must mount LiquidHorizonDialEffect inside the dial'
  );
  assert.ok(
    horizonCdSrc.includes('<LiquidHorizonDialEffect'),
    'Theme-4 MasjidHorizonCountdownScreen must mount LiquidHorizonDialEffect inside the dial'
  );
  const horizonBlockStart = tvSimSrc.indexOf('<MasjidHorizonCountdownScreen');
  const horizonBlockEnd = tvSimSrc.indexOf(': packThemeDef ?', horizonBlockStart);
  assert.ok(
    horizonBlockStart !== -1 &&
      horizonBlockEnd !== -1 &&
      tvSimSrc.slice(horizonBlockStart, horizonBlockEnd).includes('weatherCondition={weatherAnim.activeAnimation}'),
    'TvSimulator must pass weatherAnim.activeAnimation to MasjidHorizonCountdownScreen'
  );
  const tvMatches = tvSimSrc.match(/<LiquidHorizonDialEffect/g) || [];
  assert.equal(
    tvMatches.length,
    2,
    'TvSimulator must mount LiquidHorizonDialEffect inside both Theme-1 pack and Gold Dust default countdown dials'
  );
  assert.ok(
    tvSimSrc.includes('weatherCondition={weatherAnim.activeAnimation}'),
    'Countdown dial water effect must react immediately to weatherAnim.activeAnimation for smooth synchronized fade-out'
  );
});

test('Built Android TV & Mobile APKs ship latest dist JS bundle with all recent UI, weather, Comet, Liquid Horizon, and <=12°C snowfall updates', async () => {
  const zlib = await import('node:zlib');
  const vm = await import('node:vm');

  const distHtmlPath = path.resolve(process.cwd(), 'dist/index.html');
  const expectedDistJs = fs.existsSync(distHtmlPath)
    ? fs.readFileSync(distHtmlPath, 'utf8').match(/assets\/(index-[^"']+\.js)/)?.[1]
    : undefined;

  const apkRelPaths = [
    'public/MasjidTV-AndroidTV.apk',
    'public/MasjidMobile-Alerts.apk',
    'public/MasjidDisplay.apk',
    'public/MasjidTV-Update-com.masjid.tv.apk',
  ];

  for (const relPath of apkRelPaths) {
    const absPath = path.resolve(process.cwd(), relPath);
    assert.ok(fs.existsSync(absPath), `${relPath} must exist`);
    const buf = fs.readFileSync(absPath);
    assert.ok(buf.includes(Buffer.from('APK Sig Block 42', 'ascii')), `${relPath} must carry APK Signature Scheme v2`);

    const eocd = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
    const total = buf.readUInt16LE(eocd + 10);
    let pos = buf.readUInt32LE(eocd + 16);
    let jsEntryName = '';
    let jsBuf: Buffer | null = null;
    let htmlText = '';

    for (let i = 0; i < total; i++) {
      const m = buf.readUInt16LE(pos + 10);
      const cs = buf.readUInt32LE(pos + 20);
      const nl = buf.readUInt16LE(pos + 28);
      const el = buf.readUInt16LE(pos + 30);
      const cl = buf.readUInt16LE(pos + 32);
      const lfh = buf.readUInt32LE(pos + 42);
      const nm = buf.subarray(pos + 46, pos + 46 + nl).toString('utf8');
      pos += 46 + nl + el + cl;

      if (nm.startsWith('assets/www/assets/index-') && nm.endsWith('.js')) {
        const ln = buf.readUInt16LE(lfh + 26);
        const le = buf.readUInt16LE(lfh + 28);
        const raw = buf.subarray(lfh + 30 + ln + le, lfh + 30 + ln + le + cs);
        jsEntryName = nm;
        jsBuf = m === 8 ? zlib.inflateRawSync(raw) : raw;
      } else if (nm === 'assets/www/index.html') {
        const ln = buf.readUInt16LE(lfh + 26);
        const le = buf.readUInt16LE(lfh + 28);
        const raw = buf.subarray(lfh + 30 + ln + le, lfh + 30 + ln + le + cs);
        htmlText = (m === 8 ? zlib.inflateRawSync(raw) : raw).toString('utf8');
      }
    }

    assert.ok(jsBuf && jsBuf.length > 100000, `${relPath} must contain a built JS bundle`);
    if (expectedDistJs) {
      assert.equal(
        jsEntryName,
        `assets/www/assets/${expectedDistJs}`,
        `${relPath} must bundle the latest dist JS (${expectedDistJs}), found ${jsEntryName}`
      );
      assert.ok(htmlText.includes(`./assets/${expectedDistJs}`), `${relPath} index.html must load ${expectedDistJs}`);
    }

    const jsText = jsBuf.toString('utf8');
    // Must remain valid classic <script defer> syntax for Android TV file:// WebView
    new vm.Script(jsText, { filename: jsEntryName });

    assert.ok(jsText.includes('शुरू होने में'), `${relPath} must include updated Hindi countdown text`);
    assert.ok(jsText.includes('ज़ोहर'), `${relPath} must include Hindi Zohar spelling`);
    assert.ok(jsText.includes('data-comet-effect'), `${relPath} must include Theme-2/3 Comet Effect`);
    assert.ok(jsText.includes('createConicGradient'), `${relPath} must include seamless tapered Comet tail`);
    assert.ok(jsText.includes('tv-countdown-liquid-horizon'), `${relPath} must include Rain/Storm Liquid Horizon dial`);
    assert.ok(jsText.includes('tv-weather-demo-cold12'), `${relPath} must include <=12°C automatic snowfall update`);
    assert.equal(jsText.includes('tv-weather-demo-cold13'), false, `${relPath} must not retain stale <=13°C snowfall testid`);
    assert.equal(jsText.includes('tv-weather-demo-cold14'), false, `${relPath} must not retain stale <=14°C snowfall testid`);
    assert.equal(jsText.includes('tv-weather-demo-cold15'), false, `${relPath} must not retain stale <=15°C snowfall testid`);
  }
});

