import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

import {
  computeVsyncSafeGateMs,
  createAdaptiveTvFrameGovernor,
  getTvAnimationProfile,
  resolveInitialTvPerformanceTier,
  shouldDrawOnInterleavedSlot,
} from './tvPerformanceProfile';
import {
  createTvAnimationLoop,
  getTvSafeGlassOverlayStyle,
  getTvSafeTransition,
  resolveTvBackingCanvasSize,
} from './tvAnimationEngine';
import { getWeatherSurfacePerfBudget } from './weatherSurfacePhysics';
import { getCssRainParticleBudget } from './cssRainDropletPaths';

describe('Full-Quality TV animation profile & lossless smoothness standards', () => {
  it('keeps ALL Android TVs (TCL T6D, TCL T6C, etc.) on full-quality tv-standard and browsers on desktop', () => {
    assert.equal(
      resolveInitialTvPerformanceTier({
        isAndroidTv: true,
        userAgent: 'Mozilla/5.0 (Linux; Android 11; TCL T6D Build/RTT0.211222.001) AppleWebKit/537.36',
        webglRenderer: 'Mali-G31',
        deviceMemoryGb: 2,
      }),
      'tv-standard'
    );
    assert.equal(
      resolveInitialTvPerformanceTier({
        isAndroidTv: true,
        userAgent: 'Mozilla/5.0 (Linux; Android 12; TCL T6C Build/STT2) AppleWebKit/537.36',
        webglRenderer: 'Mali-G52',
        hardwareConcurrency: 4,
        deviceMemoryGb: 3,
      }),
      'tv-standard'
    );
    assert.equal(
      resolveInitialTvPerformanceTier({
        isAndroidTv: false,
        userAgent: 'Mozilla/5.0 (Linux; Android 11; TCL T6D) AppleWebKit/537.36',
        webglRenderer: 'Mali-G31',
      }),
      'desktop'
    );
  });

  it('computes VSync-safe frame gate thresholds to prevent 32ms/33ms 60Hz beat-stutter', () => {
    assert.equal(computeVsyncSafeGateMs(16), 0);
    assert.equal(computeVsyncSafeGateMs(0), 0);
    assert.equal(computeVsyncSafeGateMs(32), 26);
    assert.equal(computeVsyncSafeGateMs(33), 26);
    assert.equal(computeVsyncSafeGateMs(42), 36);
    assert.equal(computeVsyncSafeGateMs(50), 43);
  });

  it('interleaves slots only when explicitly enabled', () => {
    assert.equal(shouldDrawOnInterleavedSlot(0, 1, 2, true), false);
    assert.equal(shouldDrawOnInterleavedSlot(1, 1, 2, true), true);
    assert.equal(shouldDrawOnInterleavedSlot(0, 1, 2, false), true);
  });

  it('frame governor never downgrades visual quality on Android TV or desktop', () => {
    const tvGov = createAdaptiveTvFrameGovernor('tv-standard');
    for (let i = 0; i < 60; i++) {
      assert.equal(tvGov.recordFrameDelta(35), 'tv-standard');
    }
    const desktopGov = createAdaptiveTvFrameGovernor('desktop');
    for (let i = 0; i < 60; i++) {
      assert.equal(desktopGov.recordFrameDelta(45), 'desktop');
    }
  });

  it('restores full original visual quality across canvas sizes, particles, additive glow, foreground weather, and glass blur', () => {
    const std = getTvAnimationProfile('tv-standard');
    const ecoFallback = getTvAnimationProfile('tv-eco-smooth');
    const desk = getTvAnimationProfile('desktop');

    for (const p of [std, ecoFallback]) {
      assert.equal(p.ecoSmooth, false);
      assert.equal(p.canvasMinFrameMs, 26);
      assert.equal(p.watchSweepMinFrameMs, 26);
      assert.equal(p.dustWidth, 480);
      assert.equal(p.dustHeight, 270);
      assert.equal(p.dustBigCount, 38);
      assert.equal(p.dustSmallCount, 163);
      assert.equal(p.useLighterBlend, true);
      assert.equal(p.fireflyWidth, 480);
      assert.equal(p.fireflyHeight, 270);
      assert.equal(p.weatherWidth, 640);
      assert.equal(p.weatherHeight, 360);
      assert.equal(p.weatherSnowFlakeCount, 80);
      assert.equal(p.weatherRainScale, 1);
      assert.equal(p.skipFrontWeatherCanvas, false);
      assert.equal(p.allowFullScreenBackdropBlur, true);
      assert.equal(p.staggerCanvasPhases, false);
    }

    assert.equal(desk.canvasMinFrameMs, 0);
    assert.equal(desk.allowFullScreenBackdropBlur, true);

    assert.deepEqual(resolveTvBackingCanvasSize(960, 540, std, 'ambient'), {
      width: 480,
      height: 270,
      scaleX: 0.5,
      scaleY: 0.5,
    });
    assert.deepEqual(resolveTvBackingCanvasSize(960, 540, std, 'weather'), {
      width: 640,
      height: 360,
      scaleX: 640 / 960,
      scaleY: 360 / 540,
    });

    // Full glassmorphism blur & smooth transitions preserved on TV & desktop
    assert.equal(getTvSafeGlassOverlayStyle(std, 'blur(12px)').backdropFilter, 'blur(12px)');
    assert.equal(getTvSafeGlassOverlayStyle(desk, 'blur(24px)').backdropFilter, 'blur(24px)');
    assert.equal(getTvSafeTransition(std, 'filter 450ms ease', 'none'), 'filter 450ms ease');
    assert.equal(getTvSafeTransition(desk, 'filter 450ms ease', 'none'), 'filter 450ms ease');

    const stdSurface = getWeatherSurfacePerfBudget(true);
    assert.equal(stdSurface.canvasWidth, 720);
    assert.equal(stdSurface.maxFps, 30);

    const stdRain = getCssRainParticleBudget(true, false);
    assert.ok(stdRain.maxTotalDroplets <= 26);
  });

  it('provides VSync-safe createTvAnimationLoop with clamped dtSec and clean stop', () => {
    const origRaf = globalThis.requestAnimationFrame;
    const origCancel = globalThis.cancelAnimationFrame;
    let nextId = 1;
    const queue = new Map<number, (ts: number) => void>();
    globalThis.requestAnimationFrame = ((cb: (ts: number) => void) => {
      const id = nextId++;
      queue.set(id, cb);
      return id;
    }) as typeof requestAnimationFrame;
    globalThis.cancelAnimationFrame = ((id: number) => {
      queue.delete(id);
    }) as typeof cancelAnimationFrame;

    try {
      const drawn: number[] = [];
      let maxSeenDt = 0;
      const loop = createTvAnimationLoop({
        getMinFrameMs: () => 33, // automatically converted to VSync-safe 26ms
        onFrame: ({ nowMs, dtSec }) => {
          drawn.push(nowMs);
          if (dtSec > maxSeenDt) maxSeenDt = dtSec;
        },
      });
      loop.start();
      assert.equal(loop.isRunning(), true);

      const flushAt = (ts: number) => {
        const entries = Array.from(queue.entries());
        queue.clear();
        for (const [, cb] of entries) cb(ts);
      };

      const base = performance.now() + 100;
      flushAt(base);
      flushAt(base + 16.6);
      flushAt(base + 32.0);
      flushAt(base + 500);

      assert.equal(drawn.length, 3);
      assert.ok(maxSeenDt <= 0.0601, `dtSec must clamp to <=0.06s, got ${maxSeenDt}`);
      loop.stop();
      assert.equal(loop.isRunning(), false);
      assert.equal(queue.size, 0);
    } finally {
      globalThis.requestAnimationFrame = origRaf;
      globalThis.cancelAnimationFrame = origCancel;
    }
  });

  it('enforces lossless TV Animation Standards across animated TV components', () => {
    const tvSimSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/TvSimulator.tsx'), 'utf8');
    const themePackSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/MasjidThemePack.tsx'), 'utf8');
    const liquidSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/AppleLiquidGlassComponents.tsx'), 'utf8');
    const weatherSurfaceSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/WeatherCardInteractionOverlay.tsx'), 'utf8');
    const cssRainSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/CssRainDropletOverlay.tsx'), 'utf8');
    const cssSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');
    const standardsPath = path.resolve(process.cwd(), 'src/utils/TV_ANIMATION_STANDARDS.md');

    assert.equal(fs.existsSync(standardsPath), true, 'TV_ANIMATION_STANDARDS.md must exist');
    assert.equal(cssSrc.includes('[data-tv-perf-tier="tv-eco-smooth"]'), false, 'index.css must not downgrade visual quality via tv-eco-smooth overrides');

    // Lossless SVG & CSS smoothness checks
    assert.equal(tvSimSrc.includes('<feGaussianBlur'), false, 'TvSimulator.tsx (CountdownRing) must keep zero-blur halo');
    assert.equal(themePackSrc.includes('<feGaussianBlur'), false, 'MasjidThemePack.tsx must keep zero-blur halo');
    assert.equal(themePackSrc.includes('<feDropShadow'), false, 'MasjidThemePack.tsx (AnalogClock) must avoid SVG feDropShadow');
    assert.equal(liquidSrc.includes('<feGaussianBlur'), false, 'AppleLiquidGlassComponents.tsx must avoid SVG feGaussianBlur');
    assert.equal(themePackSrc.includes('blur(72px)'), false, 'AppleMosqueBackground must not use 72px CSS filter blur');
    assert.equal(themePackSrc.includes('blur(76px)'), false, 'AppleMosqueBackground must not use 76px CSS filter blur');

    // Unified TV animation engine & hook wired across all TV animation components
    assert.equal(tvSimSrc.includes('useTvAnimationProfile()'), true);
    assert.equal(tvSimSrc.includes('createTvAnimationLoop('), true);
    assert.equal(themePackSrc.includes('useTvAnimationProfile()'), true);
    assert.equal(themePackSrc.includes('createTvAnimationLoop('), true);
    assert.equal(liquidSrc.includes('createTvAnimationLoop('), true);
    assert.equal(weatherSurfaceSrc.includes('useTvAnimationProfile()'), true);
    assert.equal(cssRainSrc.includes('useTvAnimationProfile()'), true);
    assert.equal(
      liquidSrc.includes("secondHandRef.current.setAttribute('transform'"),
      false,
      'AppleLiquidWatchDial must animate hands via GPU-composited CSS style.transform'
    );
  });

  it('verifies all built TV APKs embed full-quality profile and 2-minute all-day Time Change Alert Card bundle', () => {
    const apks = ['MasjidTV-AndroidTV.apk', 'MasjidDisplay.apk', 'MasjidTV-Update-com.masjid.tv.apk'];
    const distAssetsDir = path.resolve(process.cwd(), 'dist/assets');
    if (!fs.existsSync(distAssetsDir)) return;
    const latestJsFile = fs.readdirSync(distAssetsDir).find((f) => f.startsWith('index-') && f.endsWith('.js'));
    assert.ok(latestJsFile, 'dist/assets must contain built index-*.js bundle');

    const readZipEntry = (buf: Buffer, targetName: string): Buffer | null => {
      const eocd = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
      if (eocd < 0) return null;
      const total = buf.readUInt16LE(eocd + 10);
      let ptr = buf.readUInt32LE(eocd + 16);
      for (let i = 0; i < total; i++) {
        if (buf.readUInt32LE(ptr) !== 0x02014b50) break;
        const method = buf.readUInt16LE(ptr + 10);
        const compSize = buf.readUInt32LE(ptr + 20);
        const nameLen = buf.readUInt16LE(ptr + 28);
        const extraLen = buf.readUInt16LE(ptr + 30);
        const commentLen = buf.readUInt16LE(ptr + 32);
        const localOff = buf.readUInt32LE(ptr + 42);
        const name = buf.toString('utf8', ptr + 46, ptr + 46 + nameLen);
        ptr += 46 + nameLen + extraLen + commentLen;
        if (name === targetName) {
          const lNameLen = buf.readUInt16LE(localOff + 26);
          const lExtraLen = buf.readUInt16LE(localOff + 28);
          const dataStart = localOff + 30 + lNameLen + lExtraLen;
          const slice = buf.subarray(dataStart, dataStart + compSize);
          return method === 8 ? zlib.inflateRawSync(slice) : Buffer.from(slice);
        }
      }
      return null;
    };

    for (const apk of apks) {
      const pubApkPath = path.resolve(process.cwd(), 'public', apk);
      assert.equal(fs.existsSync(pubApkPath), true, `public/${apk} must exist`);
      const buf = fs.readFileSync(pubApkPath);
      const htmlBuf = readZipEntry(buf, 'assets/www/index.html');
      assert.ok(htmlBuf, `${apk} must contain assets/www/index.html`);
      const html = htmlBuf.toString('utf8');
      assert.equal(html.includes(latestJsFile!), true, `${apk} index.html must reference latest built bundle ${latestJsFile}`);

      const jsBuf = readZipEntry(buf, `assets/www/assets/${latestJsFile}`);
      assert.ok(jsBuf, `${apk} must contain assets/www/assets/${latestJsFile}`);
      const jsText = jsBuf.toString('utf8');
      assert.equal(jsText.includes('tv-standard'), true, `${apk} bundle must include full-quality tv-standard profile`);
      assert.equal(jsText.includes('masjid_ambient_prayer_changes_'), true, `${apk} bundle must include Time Change Alert Card persistence`);
      assert.equal(jsText.includes('countdownHeadHaloGrad'), true, `${apk} bundle must include zero-blur CountdownRing halo`);
    }
  });
});
