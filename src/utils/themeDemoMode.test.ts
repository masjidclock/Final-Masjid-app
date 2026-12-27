import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

import './prayerLogic';
import {
  THEME_DEMO_SCREENS,
  THEME_DEMO_STEP_INTERVAL_MS,
  advanceThemeDemoStep,
  advanceThemeDemoTheme,
  buildThemeDemoEntries,
  formatThemeDemoCounter,
  getActiveThemeDemoEntry,
  getThemeDemoScreenLabel,
  getThemeDemoScreenMode,
  isSingleThemeDemo,
  jumpThemeDemoScreen,
  startThemeDemoState,
  switchThemeDemoScope,
} from './themeDemoMode';
import { TV_THEMES, TV_THEME_SUBMENUS } from './tvThemes';

test('buildThemeDemoEntries includes every registered theme across all submenus in order', () => {
  const allEntries = buildThemeDemoEntries('all');
  assert.equal(allEntries.length, TV_THEMES.length);
  assert.ok(allEntries.length >= 20, 'Demo tour should include all registered themes');

  // Verify every submenu is represented and Botanical Velvet is included
  for (const sub of TV_THEME_SUBMENUS) {
    assert.ok(
      allEntries.some((e) => e.submenuId === sub.id),
      `Expected submenu ${sub.id} to be included in theme demo`
    );
  }
  assert.ok(allEntries.some((e) => e.themeId === 'theme5_botanical_velvet'));

  const sub5Entries = buildThemeDemoEntries('themes-5');
  assert.equal(sub5Entries.length, 4);
  assert.deepEqual(
    sub5Entries.map((e) => e.themeId),
    ['theme5_dynamic_glass', 'theme5_botanical_velvet', 'theme5_cold_fusion', 'theme5_misty_canopy']
  );

  // Single-theme scope isolates strictly the requested theme
  const singleEntries = buildThemeDemoEntries('single', 'theme5_botanical_velvet');
  assert.equal(singleEntries.length, 1);
  assert.equal(singleEntries[0].themeId, 'theme5_botanical_velvet');
});

test('getThemeDemoScreenMode and labels map Main, Countdown, and Active Namaz cleanly', () => {
  assert.deepEqual(THEME_DEMO_SCREENS, ['main', 'countdown', 'active']);
  assert.equal(getThemeDemoScreenMode('main'), 0);
  assert.equal(getThemeDemoScreenMode('countdown'), 1);
  assert.equal(getThemeDemoScreenMode('active'), 2);
  assert.equal(getThemeDemoScreenLabel('main', false), 'Main');
  assert.equal(getThemeDemoScreenLabel('countdown', false), 'Countdown');
  assert.equal(getThemeDemoScreenLabel('active', false), 'Active Namaz');
  assert.equal(getThemeDemoScreenLabel('active', true), 'एक्टिव नमाज़');
  assert.ok(THEME_DEMO_STEP_INTERVAL_MS >= 3000 && THEME_DEMO_STEP_INTERVAL_MS <= 8000);
});

test('Single-theme Demo loops Main -> Countdown -> Active Namaz -> Main on the chosen theme only', () => {
  let state = startThemeDemoState({
    startThemeId: 'theme5_botanical_velvet',
    startScreen: 'main',
    autoPlaying: true,
    originalThemeId: 'gold-dust',
    originalMode: 5,
    scope: 'single',
  });
  assert.equal(isSingleThemeDemo(state), true);
  assert.equal(state.entries.length, 1);
  assert.equal(state.autoPlaying, true);
  assert.equal(formatThemeDemoCounter(state), '1 / 3');
  assert.equal(getActiveThemeDemoEntry(state)?.themeId, 'theme5_botanical_velvet');

  state = advanceThemeDemoStep(state, 1);
  assert.equal(state.screen, 'countdown');
  assert.equal(formatThemeDemoCounter(state), '2 / 3');
  assert.equal(getActiveThemeDemoEntry(state)?.themeId, 'theme5_botanical_velvet');

  state = advanceThemeDemoStep(state, 1);
  assert.equal(state.screen, 'active');
  assert.equal(formatThemeDemoCounter(state), '3 / 3');
  assert.equal(getActiveThemeDemoEntry(state)?.themeId, 'theme5_botanical_velvet');

  // Advancing past Active Namaz loops back to Main of the SAME theme
  state = advanceThemeDemoStep(state, 1);
  assert.equal(state.screen, 'main');
  assert.equal(formatThemeDemoCounter(state), '1 / 3');
  assert.equal(getActiveThemeDemoEntry(state)?.themeId, 'theme5_botanical_velvet');

  // Stepping backward from Main wraps to Active Namaz of the SAME theme
  state = advanceThemeDemoStep(state, -1);
  assert.equal(state.screen, 'active');
  assert.equal(getActiveThemeDemoEntry(state)?.themeId, 'theme5_botanical_velvet');

  // Expanding single-theme demo to 'all' preserves current theme & screen
  state = switchThemeDemoScope(state, 'all');
  assert.equal(isSingleThemeDemo(state), false);
  assert.equal(state.entries.length, TV_THEMES.length);
  assert.equal(state.screen, 'active');
  assert.equal(getActiveThemeDemoEntry(state)?.themeId, 'theme5_botanical_velvet');

  // Locking back to 'single' preserves current theme & screen
  state = switchThemeDemoScope(state, 'single');
  assert.equal(isSingleThemeDemo(state), true);
  assert.equal(state.entries.length, 1);
  assert.equal(state.screen, 'active');
  assert.equal(getActiveThemeDemoEntry(state)?.themeId, 'theme5_botanical_velvet');
});

test('Theme Demo state machine cycles Main -> Countdown -> Active Namaz -> Next Theme and wraps cleanly', () => {
  let state = startThemeDemoState({
    startThemeId: 'theme5_misty_canopy',
    startScreen: 'main',
    autoPlaying: true,
    originalThemeId: 'gold-dust',
    originalMode: 5,
    scope: 'all',
  });
  assert.equal(state.active, true);
  assert.equal(state.autoPlaying, true);
  assert.equal(state.originalThemeId, 'gold-dust');
  assert.equal(state.originalMode, 5);
  assert.equal(getActiveThemeDemoEntry(state)?.themeId, 'theme5_misty_canopy');
  assert.equal(formatThemeDemoCounter(state), `${state.entries.length} / ${state.entries.length}`);

  // Forward within last theme wraps to first theme after Active Namaz
  state = advanceThemeDemoStep(state, 1);
  assert.equal(state.screen, 'countdown');
  assert.equal(getActiveThemeDemoEntry(state)?.themeId, 'theme5_misty_canopy');

  state = advanceThemeDemoStep(state, 1);
  assert.equal(state.screen, 'active');

  state = advanceThemeDemoStep(state, 1);
  assert.equal(state.index, 0);
  assert.equal(state.screen, 'main');
  assert.equal(formatThemeDemoCounter(state), `1 / ${state.entries.length}`);

  // Backward from first theme Main wraps to last theme Active Namaz
  state = advanceThemeDemoStep(state, -1);
  assert.equal(state.index, state.entries.length - 1);
  assert.equal(state.screen, 'active');

  // Direct theme jump preserves current screen
  state = jumpThemeDemoScreen(state, 'countdown');
  assert.equal(state.screen, 'countdown');
  state = advanceThemeDemoTheme(state, 1);
  assert.equal(state.index, 0);
  assert.equal(state.screen, 'countdown');
  state = advanceThemeDemoTheme(state, -1);
  assert.equal(state.index, state.entries.length - 1);
  assert.equal(state.screen, 'countdown');
});

test('SettingsPage and TvSimulator expose individual & all-theme Demo Mode controls', () => {
  const settingsSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/SettingsPage.tsx'),
    'utf8'
  );
  const tvSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/TvSimulator.tsx'),
    'utf8'
  );

  assert.ok(settingsSrc.includes('tv-settings-theme-demo-panel'));
  assert.ok(settingsSrc.includes('theme-demo-btn-play-theme'));
  assert.ok(settingsSrc.includes('theme-demo-btn-main'));
  assert.ok(settingsSrc.includes('theme-demo-btn-countdown'));
  assert.ok(settingsSrc.includes('theme-demo-btn-active'));
  assert.ok(settingsSrc.includes('theme-demo-btn-all'));
  assert.ok(settingsSrc.includes('theme-card-demo-btn-'));
  assert.ok(tvSrc.includes('tv-theme-demo-hud'));
  assert.ok(tvSrc.includes('tv-theme-demo-scope-toggle'));
  assert.ok(tvSrc.includes('startThemeDemoState'));
});
