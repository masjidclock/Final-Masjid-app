import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

import {
  BOTANICAL_COUNTDOWN_VIDEO_SRC,
  BOTANICAL_DEW_MOTES,
  BOTANICAL_MINI_BLOOMS,
  BOTANICAL_VELVET_PALETTE,
  BOTANICAL_VIDEO_PLAYBACK_RATE,
  BOTANICAL_VIDEO_SRC,
  buildBotanicalLiquidSpecialTheme,
  resolveBotanicalVideoRotationGeometry,
} from './theme5BotanicalTheme';
import './prayerLogic';
import {
  THEMES_1_LIST,
  THEMES_2_LIST,
  THEMES_3_LIST,
  THEMES_4_LIST,
  THEMES_5_LIST,
  TV_THEME_SUBMENUS,
  getSubmenuIdForTheme,
  getThemesForSubmenu,
  getTvThemeById,
  getTvThemeSubmenuById,
  normalizeTvThemeId,
  resolveAmbientCardThemeStyle,
  resolveLiquidSpecialPageTheme,
  resolveSpecialPagesThemeConfig,
} from './tvThemes';

test('Botanical Velvet smooth 16:9 video asset exists and is bundled for offline APK playback', () => {
  assert.equal(BOTANICAL_VIDEO_SRC, './assets/theme5-botanical-smooth.mp4');
  const relPath = BOTANICAL_VIDEO_SRC.replace(/^\.\//, '');
  const diskPath = path.resolve(process.cwd(), 'public', relPath);
  assert.ok(fs.existsSync(diskPath), `Expected smooth video asset to exist at ${diskPath}`);
  const stat = fs.statSync(diskPath);
  assert.ok(stat.size > 500_000, 'Smooth slow-motion video file must be non-empty');
  assert.ok(stat.size < 10_000_000, 'Smooth slow-motion video must stay compact for APK size budget');
  assert.equal(
    BOTANICAL_VIDEO_PLAYBACK_RATE,
    1,
    'Pre-slowed motion-interpolated video must play at native 1.0x hardware speed'
  );

  const viteCfg = fs.readFileSync(path.resolve(process.cwd(), 'vite.config.ts'), 'utf8');
  assert.ok(
    viteCfg.includes("'theme5-botanical-smooth.mp4'"),
    'vite.config.ts must bundle the smooth Botanical Velvet video into dist/, TV APK, and Android Studio ZIP'
  );
  assert.ok(
    !viteCfg.includes("'aistudio/threadsdownloader.com_b5a024_93dd96f3.mp4'"),
    'vite.config.ts should not double-bundle the raw 24fps attachment inside the APK'
  );

  const bgSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/Theme5BotanicalVideoBackground.tsx'),
    'utf8'
  );
  assert.ok(
    !bgSrc.includes("filter: 'saturate"),
    'Video element should avoid runtime CSS filter passes for pure hardware-decoded smoothness'
  );
  assert.ok(
    !bgSrc.includes('theme5-botanical-breathe'),
    'Video wrapper should avoid sub-pixel breathing scale shimmer over swaying flowers'
  );
  assert.ok(
    bgSrc.includes('React.memo('),
    'Theme5BotanicalVideoBackground must be memoized so 1-second clock ticks never reconcile the video layer'
  );
  assert.ok(
    bgSrc.includes('COMBINED_BOTANICAL_SCRIM_BG'),
    'Scrim gradients must be merged into a single fill pass over live TV video'
  );
  assert.ok(
    bgSrc.includes('disableRemotePlayback') && bgSrc.includes("willChange: 'transform'"),
    'Video element must promote cleanly to a dedicated hardware plane with remote playback disabled'
  );
  assert.ok(
    bgSrc.includes('theme5-botanical-fallback-bg') &&
      !bgSrc.includes('{(!videoReady || videoFailed) &&'),
    'Fallback meadow gradient must stay mounted beneath the video so dropped WebView video planes never show blank black'
  );
  assert.ok(
    bgSrc.includes('autoPlay={!videoPaused}') &&
      bgSrc.includes("preload={videoPaused ? 'none' : 'auto'}"),
    'Botanical video must defer decoding while splash-intro.mp4 or Settings covers the screen'
  );
  assert.ok(
    !bgSrc.includes("contain: 'strict'"),
    'Botanical video backdrop must avoid contain: strict around hardware-decoded <video> for Android TV WebView compatibility'
  );
});

test('Portrait 9:16 overhead video rotates cleanly into exact 16:9 landscape geometry', () => {
  const geom = resolveBotanicalVideoRotationGeometry(720, 1280, 960, 540);
  assert.equal(geom.rotateDeg, 90);
  assert.equal(geom.widthPercent, 56.25);
  assert.equal(geom.heightPercent, 177.7778);
  assert.equal(geom.visualAspectAfterRotation, geom.stageAspect);
  assert.ok(geom.baseScale >= 1.04, 'Base scale must include bleed margin for gentle breathing zoom');

  const landscape = resolveBotanicalVideoRotationGeometry(1920, 1080, 960, 540);
  assert.equal(landscape.rotateDeg, 0);
  assert.equal(landscape.widthPercent, 100);
  assert.equal(landscape.heightPercent, 100);
});

test('Botanical Velvet is registered inside Theme-5 without altering any other themes', () => {
  const submenu5 = getTvThemeSubmenuById('themes-5');
  assert.equal(submenu5.label, 'Theme-5');
  assert.equal(THEMES_5_LIST.length, 4);
  assert.equal(getThemesForSubmenu('themes-5').length, 4);

  // Original Theme-5 dynamic glass theme remains untouched at index 0
  assert.equal(THEMES_5_LIST[0].id, 'theme5_dynamic_glass');
  assert.equal(THEMES_5_LIST[0].source, 'theme5-dynamic');

  // New Botanical Velvet video theme sits cleanly at index 1
  const botanical = THEMES_5_LIST[1];
  assert.equal(botanical.id, 'theme5_botanical_velvet');
  assert.equal(botanical.source, 'theme5-botanical-video');
  assert.equal(getSubmenuIdForTheme('theme5_botanical_velvet'), 'themes-5');
  assert.equal(normalizeTvThemeId('theme5_botanical_velvet'), 'theme5_botanical_velvet');
  assert.equal(getTvThemeById('theme5_botanical_velvet').id, 'theme5_botanical_velvet');

  // Verify Themes-1, Themes-2, Themes-3, and Theme-4 contain zero contamination
  for (const list of [THEMES_1_LIST, THEMES_2_LIST, THEMES_3_LIST, THEMES_4_LIST]) {
    assert.ok(!list.some((t) => t.id === 'theme5_botanical_velvet'));
  }
  assert.equal(THEMES_2_LIST.length, 19);
  assert.ok(TV_THEME_SUBMENUS.some((s) => s.id === 'themes-5' && s.themes.length === 4));
});

test('Botanical Velvet resolves cohesive Liquid Glass takeover and AmbientCard styling', () => {
  const botanical = getTvThemeById('theme5_botanical_velvet');
  const specialCfg = resolveSpecialPagesThemeConfig(botanical);
  assert.equal(specialCfg.countdownStyle, 'apple-liquid-glass');
  assert.equal(specialCfg.activeNamazStyle, 'apple-liquid-glass');
  assert.equal(specialCfg.useLegacyPhotoBackdrops, false);

  const liquid = resolveLiquidSpecialPageTheme(botanical);
  assert.ok(liquid);
  const directLiquid = buildBotanicalLiquidSpecialTheme();
  assert.equal(liquid.accentGold, directLiquid.accentGold);
  assert.equal(liquid.accentEmerald, directLiquid.accentEmerald);
  assert.equal(liquid.isLight, false);

  const ambient = resolveAmbientCardThemeStyle(botanical);
  assert.ok(ambient);
  assert.equal(ambient.themeId, 'theme5_botanical_velvet');
  assert.equal(ambient.accentGold, BOTANICAL_VELVET_PALETTE.accentChampagne);
  assert.equal(ambient.accentEmerald, BOTANICAL_VELVET_PALETTE.accentSageMint);
  assert.equal(ambient.surfaceBg, BOTANICAL_VELVET_PALETTE.cardBg);
  assert.equal(ambient.rightPanelBorder, BOTANICAL_VELVET_PALETTE.nextCardBorder);
  assert.notEqual(
    BOTANICAL_VELVET_PALETTE.accentHijri,
    BOTANICAL_VELVET_PALETTE.accentLimeDate,
    'Hijri date must use a distinct color from the Gregorian date on Botanical Velvet'
  );
});

test('Botanical Velvet decorative arrays are deterministic and bounded for smooth GPU rendering', () => {
  assert.ok(BOTANICAL_DEW_MOTES.length >= 8 && BOTANICAL_DEW_MOTES.length <= 20);
  const moteIds = new Set(BOTANICAL_DEW_MOTES.map((m) => m.id));
  assert.equal(moteIds.size, BOTANICAL_DEW_MOTES.length);
  for (const mote of BOTANICAL_DEW_MOTES) {
    assert.ok(mote.leftPct >= 0 && mote.leftPct <= 100);
    assert.ok(mote.topPct >= 0 && mote.topPct <= 100);
    assert.ok(mote.durationSec >= 12);
  }
  assert.ok(BOTANICAL_MINI_BLOOMS.length >= 6);
});

test('Botanical Velvet CSS keyframes animate only GPU-composited properties', () => {
  const css = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');
  const breatheMatch = css.match(/@keyframes theme5BotanicalBreathe\s*\{[\s\S]*?\n\}/);
  const moteMatch = css.match(/@keyframes theme5BotanicalMote\s*\{[\s\S]*?\n\}/);
  assert.ok(breatheMatch, 'Expected theme5BotanicalBreathe keyframes in src/index.css');
  assert.ok(moteMatch, 'Expected theme5BotanicalMote keyframes in src/index.css');
  assert.ok(!/backdrop-filter|box-shadow|filter:/i.test(breatheMatch[0]));
  assert.ok(!/backdrop-filter|box-shadow|filter:/i.test(moteMatch[0]));
  assert.match(css, /\.theme5-botanical-breathe\s*\{[\s\S]*?animation:\s*theme5BotanicalBreathe\s+([7-9]\d|\d{3,})s/);
  assert.match(css, /\.theme5-botanical-breathe[\s\S]*prefers-reduced-motion|prefers-reduced-motion[\s\S]*\.theme5-botanical-breathe/);
  const tvSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/TvSimulator.tsx'), 'utf8');
  assert.match(
    tvSrc,
    /isBlurOverlayActive\s*=\s*isTheme5BotanicalActive\s*\?\s*isRamadanActiveScreen\s*\|\|\s*isSehriBgActive\s*\|\|\s*isIftarBgActive/
  );
  assert.match(
    tvSrc,
    /progressRingColor=\{\s*isTheme5BotanicalActive\s*\?\s*BOTANICAL_VELVET_PALETTE\.countdownProgressRing\s*:\s*isTheme5MistyCanopyActive\s*\?\s*MISTY_CANOPY_PALETTE\.countdownProgressRing\s*:\s*undefined\s*\}/
  );
  assert.match(
    tvSrc,
    /progressRingEndColor=\{\s*isTheme5BotanicalActive\s*\?\s*BOTANICAL_VELVET_PALETTE\.countdownProgressRingEnd\s*:\s*isTheme5MistyCanopyActive\s*\?\s*MISTY_CANOPY_PALETTE\.countdownProgressRingEnd\s*:\s*undefined\s*\}/
  );
  const liquidSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/AppleLiquidGlassComponents.tsx'),
    'utf8'
  );
  assert.ok(liquidSrc.includes('progressRingColor || theme.accentGold'));
  assert.ok(liquidSrc.includes('const ringEndColor = isFinalMin ? undefined : progressRingEndColor;'));
  assert.ok(liquidSrc.includes('accentEndColor={ringEndColor}'));
  assert.equal(BOTANICAL_VELVET_PALETTE.nextCardBorder, '#8BC91E');
  assert.equal(BOTANICAL_VELVET_PALETTE.countdownProgressRing, '#52FF00');
  assert.equal(BOTANICAL_VELVET_PALETTE.countdownProgressRingEnd, '#F6FF00');
});

test('Botanical Velvet countdown cherry blossom video exists, is compact, bundled, and scoped strictly to Countdown screen', () => {
  assert.equal(BOTANICAL_COUNTDOWN_VIDEO_SRC, './assets/theme5-botanical-countdown.mp4');
  const relPath = BOTANICAL_COUNTDOWN_VIDEO_SRC.replace(/^\.\//, '');
  const diskPath = path.resolve(process.cwd(), 'public', relPath);
  assert.ok(fs.existsSync(diskPath), `Expected countdown video asset at ${diskPath}`);
  const stat = fs.statSync(diskPath);
  assert.ok(stat.size > 200_000, 'Countdown video file must be non-empty');
  assert.ok(stat.size < 2_000_000, 'Countdown video must stay compact to preserve 15 MB APK budget');

  const viteCfg = fs.readFileSync(path.resolve(process.cwd(), 'vite.config.ts'), 'utf8');
  assert.ok(
    viteCfg.includes("'theme5-botanical-countdown.mp4'"),
    'vite.config.ts must bundle the Botanical Velvet countdown video into dist/, TV APK, and Android Studio ZIP'
  );
  assert.ok(
    !viteCfg.includes("'aistudio/VID-20261220-WA0077_d625ad78.mp4'"),
    'vite.config.ts must not double-bundle the raw 60fps attachment inside the APK'
  );

  const patcherSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/utils/apkDexPatcher.ts'), 'utf8');
  assert.ok(patcherSrc.includes("app/src/main/assets/www/assets/theme5-botanical-countdown.mp4"));

  const bgSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/Theme5BotanicalVideoBackground.tsx'),
    'utf8'
  );
  assert.ok(bgSrc.includes("variant === 'countdown'"));
  assert.ok(bgSrc.includes('BOTANICAL_COUNTDOWN_VIDEO_SRC'));
  assert.ok(bgSrc.includes('COMBINED_BOTANICAL_COUNTDOWN_SCRIM_BG'));
  assert.ok(bgSrc.includes('data-video-variant={variant}'));
  assert.ok(bgSrc.includes('key={activeVideoSrc}'));

  const tvSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/TvSimulator.tsx'), 'utf8');
  assert.match(
    tvSrc,
    /const isBotanicalCountdownVerticalActive\s*=\s*isTheme5BotanicalActive\s*&&\s*isCountdownScreen\s*&&\s*!isSehriCountdownScreen\s*&&\s*!isIftarCountdownScreen/
  );
  assert.match(
    tvSrc,
    /variant=\{isBotanicalCountdownVerticalActive \? 'countdown' : 'default'\}/
  );
});
