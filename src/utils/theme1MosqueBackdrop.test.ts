import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildBulbousDomePath,
  buildCypressPath,
  buildPointedArchPath,
  isTheme1RedesignedMosque,
  RAMADAN_HANGING_LANTERNS,
  THEME_1_CYPRESS_TREES,
  THEME_1_MOSQUE_GEOMETRY,
  THEME_1_REDESIGNED_MOSQUE_IDS,
  THEME_1_SKY_STARS,
} from './theme1MosqueBackdrop';
import './prayerLogic';
import { THEMES_1_LIST, THEMES_2_LIST, THEMES_3_LIST } from './tvThemes';

test('THEME_1_REDESIGNED_MOSQUE_IDS matches ONLY the 10 non-classic SVG-mosque themes in Theme-1', () => {
  const expected = [
    'midnight',
    'fajr',
    'dhuhr',
    'asr',
    'maghrib',
    'emerald',
    'obsidian',
    'ramadan',
    'eid_fitr',
    'eid_adha',
  ];
  assert.deepEqual([...THEME_1_REDESIGNED_MOSQUE_IDS], expected);

  const svgTheme1Ids = THEMES_1_LIST.filter((t) => t.useSvgMosqueBackdrop).map((t) => t.exportedId);
  assert.deepEqual(svgTheme1Ids, expected);
});

test('Classic Dust, Gold Dust, Theme-2 (including electric_purple), and Theme-3 are strictly excluded', () => {
  assert.equal(isTheme1RedesignedMosque('classic'), false);
  assert.equal(isTheme1RedesignedMosque('gold-dust'), false);
  assert.equal(isTheme1RedesignedMosque('electric_purple'), false);
  assert.equal(isTheme1RedesignedMosque(undefined), false);
  assert.equal(isTheme1RedesignedMosque(null), false);

  const classicTheme = THEMES_1_LIST.find((t) => t.id === 'classic');
  const goldDustTheme = THEMES_1_LIST.find((t) => t.id === 'gold-dust');
  assert.ok(classicTheme, 'Classic Dust theme must exist in Theme-1');
  assert.ok(goldDustTheme, 'Gold Dust theme must exist in Theme-1');
  assert.equal(classicTheme.useSvgMosqueBackdrop, false);
  assert.equal(goldDustTheme.useSvgMosqueBackdrop, false);

  for (const theme2 of THEMES_2_LIST) {
    assert.equal(
      isTheme1RedesignedMosque(theme2.id),
      false,
      `Theme-2 id "${theme2.id}" must not be modified`
    );
    assert.equal(
      isTheme1RedesignedMosque(theme2.exportedId),
      false,
      `Theme-2 exportedId "${theme2.exportedId}" must not be modified`
    );
  }

  for (const theme3 of THEMES_3_LIST) {
    assert.equal(
      isTheme1RedesignedMosque(theme3.id),
      false,
      `Theme-3 id "${theme3.id}" must not be modified`
    );
    assert.equal(
      isTheme1RedesignedMosque(theme3.exportedId),
      false,
      `Theme-3 exportedId "${theme3.exportedId}" must not be modified`
    );
  }
});

test('Theme-1 redesigned mosque geometry is grounded with zero floating gaps and exact symmetry around x=960', () => {
  const {
    terraceTopY,
    mosqueBaseY,
    groundStartY,
    centralDome,
    flankingDomes,
    wingPavilionDomes,
    outerMinarets,
    innerMinarets,
    wingArchCentersLeft,
    wingArchCentersRight,
    sanctuaryBayCentersLeft,
    sanctuaryBayCentersRight,
    drumClerestoryCenters,
  } = THEME_1_MOSQUE_GEOMETRY;

  // Mosque walls overlap cleanly into the stepped plinth terrace & ground
  assert.ok(mosqueBaseY >= terraceTopY, 'Mosque walls must sit flush on/inside the terrace plinth');
  assert.ok(groundStartY >= terraceTopY, 'Ground must connect cleanly beneath the terrace plinth');
  assert.equal(centralDome.cx, 960);

  // Exact mirror symmetry around x = 960
  assert.equal(outerMinarets[0] + outerMinarets[1], 1920);
  assert.equal(innerMinarets[0] + innerMinarets[1], 1920);
  assert.equal(flankingDomes[0].cx + flankingDomes[1].cx, 1920);
  assert.equal(wingPavilionDomes[0].cx + wingPavilionDomes[1].cx, 1920);

  assert.equal(wingArchCentersLeft.length, wingArchCentersRight.length);
  for (let i = 0; i < wingArchCentersLeft.length; i++) {
    assert.equal(
      wingArchCentersLeft[i] + wingArchCentersRight[wingArchCentersRight.length - 1 - i],
      1920
    );
  }

  assert.equal(sanctuaryBayCentersLeft.length, sanctuaryBayCentersRight.length);
  for (let i = 0; i < sanctuaryBayCentersLeft.length; i++) {
    assert.equal(
      sanctuaryBayCentersLeft[i] + sanctuaryBayCentersRight[sanctuaryBayCentersRight.length - 1 - i],
      1920
    );
  }

  assert.equal(drumClerestoryCenters[Math.floor(drumClerestoryCenters.length / 2)], 960);

  // Cypress trees & Ramadan lanterns are mirror symmetrical around x = 960
  assert.equal(THEME_1_CYPRESS_TREES.length % 2, 0);
  for (let i = 0; i < THEME_1_CYPRESS_TREES.length / 2; i++) {
    const left = THEME_1_CYPRESS_TREES[i];
    const right = THEME_1_CYPRESS_TREES[THEME_1_CYPRESS_TREES.length - 1 - i];
    assert.equal(left.cx + right.cx, 1920);
    assert.equal(left.height, right.height);
  }

  assert.equal(RAMADAN_HANGING_LANTERNS.length, 4);
  assert.equal(RAMADAN_HANGING_LANTERNS[0].cx + RAMADAN_HANGING_LANTERNS[3].cx, 1920);
  assert.equal(RAMADAN_HANGING_LANTERNS[1].cx + RAMADAN_HANGING_LANTERNS[2].cx, 1920);
});

test('Sky starfield stays strictly above the horizon and SVG path builders emit closed valid paths', () => {
  assert.ok(THEME_1_SKY_STARS.length >= 64);
  for (const s of THEME_1_SKY_STARS) {
    assert.ok(s.x >= 20 && s.x <= 1900, `Star x=${s.x} out of bounds`);
    assert.ok(s.y >= 15 && s.y <= 505, `Star y=${s.y} should remain above distant horizon hills`);
    assert.ok(s.op > 0 && s.op <= 1);
  }

  const arch = buildPointedArchPath(960, 54, 774, 662, 594);
  assert.ok(arch.startsWith('M ') && arch.endsWith('Z'));
  assert.ok(arch.includes('960 594'));

  const dome = buildBulbousDomePath(960, 122, 138, 478, 292);
  assert.ok(dome.startsWith('M ') && dome.endsWith('Z'));
  assert.ok(dome.includes('960 292'));

  const cypress = buildCypressPath(148, 846, 245, 25);
  assert.ok(cypress.startsWith('M ') && cypress.endsWith('Z'));
});

test('MosqueSkyBackground preserves React.memo, GPU-friendly SVG without feGaussianBlur, and strict Theme-1 guard', () => {
  const packSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/MasjidThemePack.tsx'),
    'utf8'
  );
  const settingsSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/SettingsPage.tsx'),
    'utf8'
  );

  assert.ok(packSrc.includes('export const MosqueSkyBackground = React.memo('));
  assert.ok(packSrc.includes('if (!isTheme1RedesignedMosque(themeId))'));
  assert.ok(settingsSrc.includes('isTheme1RedesignedMosque(theme.exportedId)'));

  const startIdx = packSrc.indexOf('export const MosqueSkyBackground = React.memo(');
  const endIdx = packSrc.indexOf('export const AppleTvBackground = React.memo(');
  assert.ok(startIdx > 0 && endIdx > startIdx);
  const mosqueComponentSrc = packSrc.slice(startIdx, endIdx);

  assert.equal(
    mosqueComponentSrc.includes('feGaussianBlur'),
    false,
    'MosqueSkyBackground should avoid heavy feGaussianBlur SVG filters for 60fps Android TV rendering'
  );
  assert.ok(mosqueComponentSrc.includes("contain: 'strict'"));
});
