import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

import './prayerLogic';
import {
  MISTY_CANOPY_LAYOUT_OPTIONS,
  MISTY_CANOPY_MOTES,
  MISTY_CANOPY_PALETTE,
  MISTY_CANOPY_THEME_ID,
  MISTY_CANOPY_WALLPAPER_SRC,
  buildMistyCanopyAmbientVariant,
  buildMistyCanopyLiquidSpecialTheme,
  normalizeMistyCanopyLayoutVariant,
} from './theme5MistyCanopy';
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

test('Misty Canopy is registered inside Theme-5 without altering other theme families', () => {
  const submenu5 = getTvThemeSubmenuById('themes-5');
  assert.equal(submenu5.label, 'Theme-5');
  assert.equal(THEMES_5_LIST.length, 4);
  assert.equal(getThemesForSubmenu('themes-5').length, 4);

  const misty = THEMES_5_LIST[3];
  assert.equal(misty.id, MISTY_CANOPY_THEME_ID);
  assert.equal(misty.name, 'Misty Canopy');
  assert.equal(misty.source, 'theme5-misty-canopy');
  assert.equal(getSubmenuIdForTheme(MISTY_CANOPY_THEME_ID), 'themes-5');
  assert.equal(normalizeTvThemeId(MISTY_CANOPY_THEME_ID), MISTY_CANOPY_THEME_ID);
  assert.equal(getTvThemeById(MISTY_CANOPY_THEME_ID).id, MISTY_CANOPY_THEME_ID);

  for (const list of [THEMES_1_LIST, THEMES_2_LIST, THEMES_3_LIST, THEMES_4_LIST]) {
    assert.ok(!list.some((t) => t.id === MISTY_CANOPY_THEME_ID));
  }
  assert.ok(TV_THEME_SUBMENUS.some((s) => s.id === 'themes-5' && s.themes.length === 4));
});

test('Misty Canopy references the bundled wallpaper file on disk and provides cohesive Liquid Glass & AmbientCard tokens', () => {
  assert.equal(MISTY_CANOPY_WALLPAPER_SRC, './assets/theme5-misty-canopy.jpg');
  const wallpaperDiskPath = path.resolve(
    process.cwd(),
    'public/assets/theme5-misty-canopy.jpg'
  );
  assert.equal(fs.existsSync(wallpaperDiskPath), true, 'Bundled Misty Canopy wallpaper must exist on disk');

  const misty = getTvThemeById(MISTY_CANOPY_THEME_ID);
  const specialCfg = resolveSpecialPagesThemeConfig(misty);
  assert.equal(specialCfg.countdownStyle, 'apple-liquid-glass');
  assert.equal(specialCfg.activeNamazStyle, 'apple-liquid-glass');
  assert.equal(specialCfg.useLegacyPhotoBackdrops, false);

  const liquid = resolveLiquidSpecialPageTheme(misty);
  assert.ok(liquid);
  assert.equal(liquid?.name, 'Misty Canopy');
  assert.equal(liquid?.accentGold, MISTY_CANOPY_PALETTE.sunGold);
  assert.equal(liquid?.accentEmerald, MISTY_CANOPY_PALETTE.mistMint);
  assert.equal(buildMistyCanopyLiquidSpecialTheme().isLight, false);

  const ambient = resolveAmbientCardThemeStyle(misty);
  assert.ok(ambient);
  assert.equal(ambient?.themeId, MISTY_CANOPY_THEME_ID);
  assert.equal(ambient?.accentGold, MISTY_CANOPY_PALETTE.sunGold);
  assert.equal(ambient?.accentEmerald, MISTY_CANOPY_PALETTE.mistMint);
  assert.equal(buildMistyCanopyAmbientVariant(MISTY_CANOPY_THEME_ID, 'Misty Canopy').outerRadiusPx, 20);

  assert.ok(MISTY_CANOPY_MOTES.length >= 8, 'Expected drifting sunbeam pollen motes');
  for (const mote of MISTY_CANOPY_MOTES) {
    assert.ok(mote.leftPct >= 0 && mote.leftPct <= 100);
    assert.ok(mote.topPct >= 0 && mote.topPct <= 100);
    assert.ok(mote.durationSec >= 20);
  }
});

test('Misty Canopy wires backdrop, redesigned asymmetric main screen, Settings preview, and single AmbientCard mount', () => {
  const tvSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/TvSimulator.tsx'), 'utf8');
  const settingsSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/SettingsPage.tsx'), 'utf8');
  const bgSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/Theme5MistyCanopyBackground.tsx'), 'utf8');
  const mainSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/Theme5MistyCanopyMainScreen.tsx'), 'utf8');
  const cssSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');

  assert.ok(tvSrc.includes('Theme5MistyCanopyBackground'));
  assert.ok(tvSrc.includes('Theme5MistyCanopyMainScreen'));
  assert.ok(tvSrc.includes('isTheme5MistyCanopyActive'));
  assert.equal((tvSrc.match(/<AmbientCard\b/g) ?? []).length, 1, 'Must keep single shared AmbientCard mount');
  assert.ok(settingsSrc.includes("theme.source === 'theme5-misty-canopy'"));
  assert.ok(settingsSrc.includes('Theme5MistyCanopyBackground compact'));
  assert.ok(bgSrc.includes('MISTY_CANOPY_WALLPAPER_SRC'));
  assert.ok(mainSrc.includes('data-testid="theme5-misty-canopy-main"'));
  assert.ok(mainSrc.includes('grid grid-cols-5'));
  assert.ok(cssSrc.includes('.theme5-misty-breathe'));
  assert.ok(cssSrc.includes('.theme5-misty-beam'));
  assert.ok(cssSrc.includes('.theme5-misty-mote'));
});

test('Misty Canopy supports all 64 live switchable layout variants including 20 Material Design 3 and 20 Apple UI layouts', () => {
  const expectedIds = [
    'canopy',
    'split_monolith',
    'zenith_dial',
    'horizon_editorial',
    'left_monolith',
    'top_cards_bottom_clock',
    'bento_grid',
    'twin_wing',
    'cinema_poster',
    'mihrab_arch',
    'diagonal_cascade',
    'swiss_ledger',
    'sunbeam_panorama',
    'control_deck',
    'vertical_timeline',
    'crescent_orbit',
    'floating_island',
    'magazine_spread',
    'analog_sanctuary',
    'sunbeam_split',
    'minimal_corner',
    'ribbon_canopy',
    'layered_deck',
    'gallery_frame',
    'm3_pixel_clock',
    'm3_nav_rail',
    'm3_tonal_bento',
    'm3_squircle_clock',
    'm3_sheet_drawer',
    'm3_segmented_bar',
    'm3_hero_card',
    'm3_ring_gauge',
    'm3_chip_cloud',
    'm3_dual_pane',
    'm3_app_bar',
    'm3_stacked_pills',
    'm3_split_surfaces',
    'm3_fab_spotlight',
    'm3_calendar_agenda',
    'm3_wavy_progress',
    'm3_floating_toolbar',
    'm3_widget_grid',
    'm3_side_sheet',
    'm3_expressive_hero',
    'apple_standby',
    'apple_dynamic_island',
    'apple_vision_window',
    'apple_macos_dock',
    'apple_ios_lockscreen',
    'apple_control_center',
    'apple_watch_ultra',
    'apple_tvos_shelf',
    'apple_macos_sidebar',
    'apple_ios_widgets',
    'apple_liquid_sheet',
    'apple_weather_glance',
    'apple_spotlight',
    'apple_calendar_day',
    'apple_activity_rings',
    'apple_vision_ornament',
    'apple_ipad_stage',
    'apple_keynote_hero',
    'apple_menubar_float',
    'apple_tahoe_zen',
  ];
  assert.deepEqual(
    MISTY_CANOPY_LAYOUT_OPTIONS.map((o) => o.id),
    expectedIds
  );
  assert.equal(
    MISTY_CANOPY_LAYOUT_OPTIONS.filter((o) => o.group === 'material').length,
    20
  );
  assert.equal(
    MISTY_CANOPY_LAYOUT_OPTIONS.filter((o) => o.group === 'apple').length,
    20
  );
  for (const id of expectedIds) {
    assert.equal(normalizeMistyCanopyLayoutVariant(id), id);
  }
  assert.equal(normalizeMistyCanopyLayoutVariant('unknown_value'), 'canopy');
  assert.equal(normalizeMistyCanopyLayoutVariant(null), 'canopy');

  const tvSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/TvSimulator.tsx'), 'utf8');
  const mainSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/Theme5MistyCanopyMainScreen.tsx'), 'utf8');
  const layoutsFiles = [
    'Theme5MistyCanopyLayouts.tsx',
    'Theme5MistyCanopyLayoutsB.tsx',
    'Theme5MistyCanopyLayoutsC.tsx',
    'Theme5MistyCanopyLayoutsD.tsx',
    'Theme5MistyCanopyLayoutsE.tsx',
    'Theme5MistyCanopyMaterialA.tsx',
    'Theme5MistyCanopyMaterialB.tsx',
    'Theme5MistyCanopyMaterialC.tsx',
    'Theme5MistyCanopyMaterialD.tsx',
    'Theme5MistyCanopyAppleA.tsx',
    'Theme5MistyCanopyAppleB.tsx',
    'Theme5MistyCanopyAppleC.tsx',
    'Theme5MistyCanopyAppleD.tsx',
  ].map((file) => fs.readFileSync(path.resolve(process.cwd(), 'src/components', file), 'utf8'));
  const allLayoutsSrc = [mainSrc, ...layoutsFiles].join('\n');
  assert.ok(tvSrc.includes('data-testid="tv-misty-layout-bar"'));
  assert.ok(tvSrc.includes('data-testid="tv-misty-layout-prev"'));
  assert.ok(tvSrc.includes('data-testid="tv-misty-layout-next"'));
  assert.ok(tvSrc.includes('tv-misty-layout-filter-${tab.id}'));
  assert.ok(tvSrc.includes("id: 'apple'"));
  assert.ok(tvSrc.includes('layoutVariant={mistyLayoutVariant}'));
  for (const id of expectedIds.slice(1)) {
    assert.ok(allLayoutsSrc.includes(`data-misty-layout="${id}"`), `Missing layout ${id}`);
  }
});

test('All 64 Misty Canopy layouts render the always-visible MistySehriIftarStrip component', () => {
  const layoutFiles = [
    'Theme5MistyCanopyMainScreen.tsx',
    'Theme5MistyCanopyLayouts.tsx',
    'Theme5MistyCanopyLayoutsB.tsx',
    'Theme5MistyCanopyLayoutsC.tsx',
    'Theme5MistyCanopyLayoutsD.tsx',
    'Theme5MistyCanopyLayoutsE.tsx',
    'Theme5MistyCanopyMaterialA.tsx',
    'Theme5MistyCanopyMaterialB.tsx',
    'Theme5MistyCanopyMaterialC.tsx',
    'Theme5MistyCanopyMaterialD.tsx',
    'Theme5MistyCanopyAppleA.tsx',
    'Theme5MistyCanopyAppleB.tsx',
    'Theme5MistyCanopyAppleC.tsx',
    'Theme5MistyCanopyAppleD.tsx',
  ];

  let totalUsages = 0;
  for (const file of layoutFiles) {
    const src = fs.readFileSync(path.resolve(process.cwd(), 'src/components', file), 'utf8');
    assert.ok(
      src.includes("from './MistySehriIftarStrip'"),
      `${file} must import MistySehriIftarStrip`
    );
    const usages = (src.match(/<MistySehriIftarStrip\b/g) ?? []).length;
    assert.ok(usages >= 1, `${file} must render <MistySehriIftarStrip />`);
    totalUsages += usages;
  }

  assert.ok(
    totalUsages >= 64,
    `Expected at least 64 <MistySehriIftarStrip /> usages across all Misty Canopy layouts, found ${totalUsages}`
  );
  const helperSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/MistySehriIftarStrip.tsx'),
    'utf8'
  );
  assert.ok(helperSrc.includes('data-testid="misty-sehri-iftar"'));
  const tvSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/TvSimulator.tsx'), 'utf8');
  assert.ok(tvSrc.includes('dailySehriIftar.sehriEnd || config.ram?.sehri'));
  assert.ok(tvSrc.includes('dailySehriIftar.iftar || config.ram?.iftar'));
});

test('Theme-5 Settings integrates the Misty Canopy 64-layout selector and syncs with TvSimulator', () => {
  const settingsSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/SettingsPage.tsx'),
    'utf8'
  );
  const tvSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/TvSimulator.tsx'),
    'utf8'
  );

  assert.ok(settingsSrc.includes('data-testid="settings-misty-layouts-panel"'));
  assert.ok(settingsSrc.includes('data-testid="settings-misty-card-summary"'));
  assert.ok(settingsSrc.includes('data-testid="settings-misty-layout-prev"'));
  assert.ok(settingsSrc.includes('data-testid="settings-misty-layout-next"'));
  assert.ok(settingsSrc.includes('settings-misty-layout-filter-${tab.id}'));
  assert.ok(settingsSrc.includes('settings-misty-layout-${opt.id}'));
  assert.ok(settingsSrc.includes('MISTY_CANOPY_LAYOUT_OPTIONS'));
  assert.ok(settingsSrc.includes('onMistyLayoutChange'));
  assert.ok(tvSrc.includes('mistyLayoutVariant={mistyLayoutVariant}'));
  assert.ok(tvSrc.includes('onMistyLayoutChange='));
});

test('TV APK bundles every ./assets/ theme reference including Misty Canopy wallpaper and all Theme-5 screens', async () => {
  const zlib = await import('node:zlib');
  const apkPath = path.resolve(process.cwd(), 'public/MasjidTV-AndroidTV.apk');
  const apkBuf = fs.readFileSync(apkPath);
  const eocd = apkBuf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  assert.ok(eocd > 0, 'APK must contain EOCD header');
  const total = apkBuf.readUInt16LE(eocd + 10);
  let pos = apkBuf.readUInt32LE(eocd + 16);
  const names = new Set<string>();
  let jsBuf: Buffer | null = null;
  for (let i = 0; i < total; i++) {
    const method = apkBuf.readUInt16LE(pos + 10);
    const compSize = apkBuf.readUInt32LE(pos + 20);
    const nameLen = apkBuf.readUInt16LE(pos + 28);
    const extraLen = apkBuf.readUInt16LE(pos + 30);
    const commentLen = apkBuf.readUInt16LE(pos + 32);
    const lfh = apkBuf.readUInt32LE(pos + 42);
    const name = apkBuf.subarray(pos + 46, pos + 46 + nameLen).toString('utf8');
    pos += 46 + nameLen + extraLen + commentLen;
    names.add(name);
    if (name.startsWith('assets/www/assets/index-') && name.endsWith('.js')) {
      const ln = apkBuf.readUInt16LE(lfh + 26);
      const le = apkBuf.readUInt16LE(lfh + 28);
      const raw = apkBuf.subarray(lfh + 30 + ln + le, lfh + 30 + ln + le + compSize);
      jsBuf = method === 8 ? zlib.inflateRawSync(raw) : raw;
    }
  }
  assert.ok(names.has('assets/www/assets/theme5-misty-canopy.jpg'), 'APK must embed theme5-misty-canopy.jpg');
  assert.ok(names.has('assets/www/assets/theme5-botanical-smooth.mp4'), 'APK must embed theme5-botanical-smooth.mp4');
  assert.ok(names.has('assets/www/assets/theme5-botanical-countdown.mp4'), 'APK must embed theme5-botanical-countdown.mp4');
  assert.ok(jsBuf, 'APK must embed main index JS bundle');
  const jsText = jsBuf.toString('utf8');
  const refs = Array.from(new Set(jsText.match(/\.\/assets\/[A-Za-z0-9_./-]+/g) ?? []));
  const missing = refs.filter((r) => !names.has(`assets/www/${r.slice(2)}`));
  assert.deepEqual(missing, [], `Missing assets inside TV APK: ${missing.join(', ')}`);
  for (const marker of ['theme5_dynamic_glass', 'theme5_botanical_velvet', 'theme5_cold_fusion', 'theme5_misty_canopy', 'settings-misty-layouts-panel', 'm3_pixel_clock', 'apple_standby']) {
    assert.ok(jsText.includes(marker), `APK bundle missing ${marker}`);
  }
});

