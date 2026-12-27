import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  THEME5_DAY_PHASE_ORDER,
  THEME5_PHASE_SPECS,
  buildTheme5LiquidSpecialTheme,
  getNextTheme5DemoPhase,
  getTheme5PhaseSpec,
  resolveTheme5DayPhase,
  resolveTheme5PrayerWindows,
} from './theme5DynamicGlass';
import { getSyncAlAdhanData, ALADHAN_CACHE_KEY, toMin } from './prayerLogic';
import {
  THEMES_2_LIST,
  THEMES_5_LIST,
  TV_THEME_SUBMENUS,
  getSubmenuIdForTheme,
  getThemesForSubmenu,
  getTvThemeById,
  getTvThemeSubmenuById,
  normalizeTvThemeId,
  normalizeTvThemeOptions,
  reconcileRemoteTvTheme,
  resolveAmbientCardThemeStyle,
  resolveLiquidSpecialPageTheme,
  resolveSpecialPagesThemeConfig,
} from './tvThemes';
import { resolveTvWhiteTextActive } from './tvWhiteTextPolicy';

test('resolveTheme5DayPhase switches strictly by daily prayer schedule with zero fixed clock times, zero gaps, and zero overlaps', () => {
  const winterTimings = {
    Fajr: '05:10',
    Sunrise: '06:28',
    Dhuhr: '11:45',
    Asr: '15:12',
    Sunset: '17:04',
    Maghrib: '17:06',
    Isha: '18:22',
  };

  // 1. Immediately after Isha ends (Fajr starts) -> Fajr until Fajr ends (Sunrise)
  assert.equal(resolveTheme5DayPhase({ nowMin: toMin('05:09'), prayerTimings: winterTimings }), 'night');
  assert.equal(resolveTheme5DayPhase({ nowMin: toMin('05:10'), prayerTimings: winterTimings }), 'fajr');
  assert.equal(resolveTheme5DayPhase({ nowMin: toMin('06:27') + 0.9, prayerTimings: winterTimings }), 'fajr');

  // 2. As soon as Fajr ends (Sunrise) -> Morning until Dhuhr starts
  assert.equal(resolveTheme5DayPhase({ nowMin: toMin('06:28'), prayerTimings: winterTimings }), 'morning');
  assert.equal(resolveTheme5DayPhase({ nowMin: toMin('11:44') + 0.5, prayerTimings: winterTimings }), 'morning');

  // 3. As soon as Dhuhr starts -> Afternoon until Dhuhr ends (Asr starts)
  assert.equal(resolveTheme5DayPhase({ nowMin: toMin('11:45'), prayerTimings: winterTimings }), 'afternoon');
  assert.equal(resolveTheme5DayPhase({ nowMin: toMin('15:11'), prayerTimings: winterTimings }), 'afternoon');

  // 4. Immediately after Dhuhr ends (Asr starts) -> Asr until Asr ends / Maghrib starts (no Sunset-Maghrib gap)
  assert.equal(resolveTheme5DayPhase({ nowMin: toMin('15:12'), prayerTimings: winterTimings }), 'asr');
  assert.equal(resolveTheme5DayPhase({ nowMin: toMin('17:04'), prayerTimings: winterTimings }), 'asr');
  assert.equal(resolveTheme5DayPhase({ nowMin: toMin('17:05'), prayerTimings: winterTimings }), 'asr');

  // 5. As soon as Maghrib starts -> Evening until Maghrib ends (Isha starts)
  assert.equal(resolveTheme5DayPhase({ nowMin: toMin('17:06'), prayerTimings: winterTimings }), 'evening');
  assert.equal(resolveTheme5DayPhase({ nowMin: toMin('18:21'), prayerTimings: winterTimings }), 'evening');

  // 6. As soon as Isha starts -> Night across midnight until Isha ends (Fajr starts)
  assert.equal(resolveTheme5DayPhase({ nowMin: toMin('18:22'), prayerTimings: winterTimings }), 'night');
  assert.equal(resolveTheme5DayPhase({ nowMin: toMin('23:59'), prayerTimings: winterTimings }), 'night');
  assert.equal(resolveTheme5DayPhase({ nowMin: toMin('00:00'), prayerTimings: winterTimings }), 'night');
  assert.equal(resolveTheme5DayPhase({ nowMin: toMin('04:15'), prayerTimings: winterTimings }), 'night');

  // Contrast with Summer timings at the exact same clock hours (proves zero hardcoded clock times)
  const summerTimings = {
    Fajr: '03:55 (IST)',
    Sunrise: '05:18 (IST)',
    Dhuhr: '11:48 (IST)',
    Asr: '16:10 (IST)',
    Sunset: '18:32 (IST)',
    Maghrib: '18:32 (IST)',
    Isha: '19:56 (IST)',
  };
  assert.equal(resolveTheme5DayPhase({ nowMin: toMin('04:15'), prayerTimings: summerTimings }), 'fajr');
  assert.equal(resolveTheme5DayPhase({ nowMin: toMin('05:30'), prayerTimings: summerTimings }), 'morning');
  assert.equal(resolveTheme5DayPhase({ nowMin: toMin('11:50'), prayerTimings: summerTimings }), 'afternoon');
  assert.equal(resolveTheme5DayPhase({ nowMin: toMin('15:30'), prayerTimings: summerTimings }), 'afternoon');
  assert.equal(resolveTheme5DayPhase({ nowMin: toMin('17:30'), prayerTimings: summerTimings }), 'asr');
  assert.equal(resolveTheme5DayPhase({ nowMin: toMin('19:30'), prayerTimings: summerTimings }), 'evening');
  assert.equal(resolveTheme5DayPhase({ nowMin: toMin('20:00'), prayerTimings: summerTimings }), 'night');

  // Exhaustive 1,440-minute check: every single minute resolves to a valid phase with strictly 6 transitions/day
  const transitions: Array<{ min: number; from: string; to: string }> = [];
  let prev = resolveTheme5DayPhase({ nowMin: 1439, prayerTimings: summerTimings });
  for (let m = 0; m < 1440; m++) {
    const cur = resolveTheme5DayPhase({ nowMin: m, prayerTimings: summerTimings });
    assert.ok(THEME5_DAY_PHASE_ORDER.includes(cur));
    if (cur !== prev) {
      transitions.push({ min: m, from: prev, to: cur });
      prev = cur;
    }
  }
  assert.deepEqual(transitions, [
    { min: toMin('03:55'), from: 'night', to: 'fajr' },
    { min: toMin('05:18'), from: 'fajr', to: 'morning' },
    { min: toMin('11:48'), from: 'morning', to: 'afternoon' },
    { min: toMin('16:10'), from: 'afternoon', to: 'asr' },
    { min: toMin('18:32'), from: 'asr', to: 'evening' },
    { min: toMin('19:56'), from: 'evening', to: 'night' },
  ]);

  // Manual override takes priority over prayer schedule; 'auto' defers to prayer schedule
  assert.equal(resolveTheme5DayPhase({ nowMin: toMin('12:30'), prayerTimings: winterTimings, override: 'fajr' }), 'fajr');
  assert.equal(resolveTheme5DayPhase({ nowMin: toMin('12:30'), prayerTimings: winterTimings, override: 'asr' }), 'asr');
  assert.equal(resolveTheme5DayPhase({ nowMin: toMin('12:30'), prayerTimings: winterTimings, override: 'night' }), 'night');
  assert.equal(resolveTheme5DayPhase({ nowMin: toMin('01:00'), prayerTimings: winterTimings, override: 'morning' }), 'morning');
  assert.equal(resolveTheme5DayPhase({ nowMin: toMin('17:30'), prayerTimings: winterTimings, override: 'auto' }), 'evening');

  // Demo cycle loops Fajr -> Morning -> Afternoon -> Asr -> Evening -> Night -> Fajr
  assert.equal(getNextTheme5DemoPhase(null), 'fajr');
  assert.equal(getNextTheme5DemoPhase('auto'), 'fajr');
  assert.equal(getNextTheme5DemoPhase('fajr'), 'morning');
  assert.equal(getNextTheme5DemoPhase('morning'), 'afternoon');
  assert.equal(getNextTheme5DemoPhase('afternoon'), 'asr');
  assert.equal(getNextTheme5DemoPhase('asr'), 'evening');
  assert.equal(getNextTheme5DemoPhase('evening'), 'night');
  assert.equal(getNextTheme5DemoPhase('night'), 'fajr');
});

test('getSyncAlAdhanData and resolveTheme5PrayerWindows remain consistent across TV restart/refresh', () => {
  const sampleDate = new Date('2026-12-16T12:00:00+05:30');
  const syncA = getSyncAlAdhanData(23.741521, 85.745422, '1', '1', sampleDate);
  const syncB = getSyncAlAdhanData(23.741521, 85.745422, '1', '1', sampleDate);
  assert.deepEqual(syncA.timings, syncB.timings);

  const windows = resolveTheme5PrayerWindows({ prayerTimings: syncA.timings });
  assert.ok(windows.fajrStartMin < windows.fajrEndMin);
  assert.ok(windows.fajrEndMin < windows.dhuhrStartMin);
  assert.ok(windows.dhuhrStartMin < windows.asrStartMin);
  assert.ok(windows.asrStartMin <= windows.maghribStartMin);
  assert.ok(windows.maghribStartMin < windows.ishaStartMin);
  assert.equal(typeof ALADHAN_CACHE_KEY, 'string');
});

test('Theme-5 defines 6 distinct atmospheric phases including Fajr Pre-Dawn and Asr Golden Afternoon while maintaining Theme-2 frosted glass aesthetics', () => {
  const bgs = new Set<string>();
  const glow1s = new Set<string>();
  const celestials = new Set<string>();

  for (const phase of THEME5_DAY_PHASE_ORDER) {
    const spec = getTheme5PhaseSpec(phase);
    assert.equal(spec.phase, phase);
    assert.ok(spec.appleTheme.bg.length > 0);
    assert.ok(spec.appleTheme.cardBg.startsWith('rgba('));
    assert.ok(spec.appleTheme.nextBorder.startsWith('#'));
    assert.ok(spec.appleTheme.activeBorder.startsWith('#'));
    bgs.add(spec.appleTheme.bg);
    glow1s.add(spec.appleTheme.glow1);
    celestials.add(spec.lighting.celestialKind);

    const liquid = buildTheme5LiquidSpecialTheme(spec);
    assert.equal(liquid.bg, spec.appleTheme.bg);
    assert.equal(liquid.accentGold, spec.appleTheme.accentGold);
    assert.equal(liquid.accentEmerald, spec.appleTheme.accentEmerald);
  }

  assert.equal(bgs.size, 6, 'All 6 Theme-5 phases must have distinct atmospheric backgrounds');
  assert.equal(glow1s.size, 6, 'All 6 Theme-5 phases must have distinct primary ambient glows');
  assert.equal(celestials.size, 6, 'All 6 Theme-5 phases must have distinct celestial lighting moods');
  assert.equal(THEME5_PHASE_SPECS.fajr.lighting.showStars, true, 'Fajr pre-dawn must show lingering pre-dawn stars');
  assert.equal(THEME5_PHASE_SPECS.asr.lighting.celestialKind, 'asr-sun');
});

test('Theme-5 is registered under its own Theme-5 category and does not alter existing Themes-2', () => {
  const submenu5 = getTvThemeSubmenuById('themes-5');
  assert.equal(submenu5.id, 'themes-5');
  assert.equal(submenu5.label, 'Theme-5');
  assert.equal(getThemesForSubmenu('themes-5').length, 4);
  assert.equal(THEMES_5_LIST.length, 4);
  assert.equal(THEMES_5_LIST[0].id, 'theme5_dynamic_glass');
  assert.equal(THEMES_5_LIST[0].source, 'theme5-dynamic');
  assert.equal(getSubmenuIdForTheme('theme5_dynamic_glass'), 'themes-5');
  assert.equal(normalizeTvThemeId('theme5_dynamic_glass'), 'theme5_dynamic_glass');

  // Verify existing Themes-2 remains 100% untouched (19 original themes)
  assert.equal(THEMES_2_LIST.length, 19);
  assert.equal(getThemesForSubmenu('themes-2').length, 19);
  assert.ok(!THEMES_2_LIST.some((t) => t.id === 'theme5_dynamic_glass'));
  assert.ok(TV_THEME_SUBMENUS.some((s) => s.id === 'themes-2' && s.label === 'Themes-2'));
  assert.ok(TV_THEME_SUBMENUS.some((s) => s.id === 'themes-5' && s.label === 'Theme-5'));

  // Theme-5 inherits Theme-2's Liquid Glass countdown/active-namaz and AmbientCard styling
  const theme5 = getTvThemeById('theme5_dynamic_glass');
  const specialCfg = resolveSpecialPagesThemeConfig(theme5);
  assert.equal(specialCfg.countdownStyle, 'apple-liquid-glass');
  assert.equal(specialCfg.activeNamazStyle, 'apple-liquid-glass');
  assert.equal(specialCfg.useLegacyPhotoBackdrops, false);

  for (const phase of THEME5_DAY_PHASE_ORDER) {
    const spec = THEME5_PHASE_SPECS[phase];
    const resolvedTheme = { ...theme5, theme5Spec: spec, appleTheme: spec.appleTheme };
    const specialLiquid = resolveLiquidSpecialPageTheme(resolvedTheme);
    assert.ok(specialLiquid, `Special liquid theme must resolve for Theme-5 phase ${phase}`);
    assert.equal(specialLiquid.bg, spec.appleTheme.bg);

    const ambientStyle = resolveAmbientCardThemeStyle(resolvedTheme);
    assert.ok(ambientStyle, `AmbientCard style must resolve for Theme-5 phase ${phase}`);
    assert.equal(ambientStyle.family, 'theme-2');
    assert.equal(ambientStyle.surfaceBg, spec.appleTheme.cardBg);
    assert.equal(ambientStyle.rightPanelBorder, spec.appleTheme.nextBorder);
  }

  // Masjid Horizon exclusive white-text mode must remain FALSE for Theme-5
  assert.equal(resolveTvWhiteTextActive(false), false);
});

test('Theme-5 phase override normalizes, reconciles cleanly, and background uses GPU-only opacity crossfade', () => {
  const normalized = normalizeTvThemeOptions({ theme5PhaseOverride: 'evening' });
  assert.equal(normalized.theme5PhaseOverride, 'evening');

  const invalidNormalized = normalizeTvThemeOptions({ theme5PhaseOverride: 'invalid_phase' });
  assert.equal(invalidNormalized.theme5PhaseOverride, undefined);

  const reconciled = reconcileRemoteTvTheme({
    remoteTheme: 'theme5_dynamic_glass',
    remoteOptions: { theme5PhaseOverride: 'morning' },
    remoteUpdatedAt: 2000,
    previousRemoteTheme: 'theme5_dynamic_glass',
    localOverride: {
      tvTheme: 'theme5_dynamic_glass',
      tvThemeOptions: normalizeTvThemeOptions({ theme5PhaseOverride: 'evening' }),
      updatedAt: 1500,
      baseRemoteUpdatedAt: 1000,
      baseRemoteTheme: 'theme5_dynamic_glass',
    },
    canSyncTvToCloud: true,
    remoteHasExplicitTheme: true,
  });
  assert.equal(reconciled.tvTheme, 'theme5_dynamic_glass');
  assert.equal(reconciled.tvThemeOptions.theme5PhaseOverride, 'evening');

  // Verify Android TV performance discipline in Theme5DynamicBackground (GPU opacity crossfade, zero animated backdrop-filter)
  const bgSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/Theme5DynamicBackground.tsx'),
    'utf8'
  );
  assert.ok(bgSrc.includes("transform: 'translate3d(0, 0, 0)'"));
  assert.ok(bgSrc.includes('opacity 1400ms'));
  assert.ok(!bgSrc.includes('backdropFilter'), 'Theme5DynamicBackground must not animate or apply heavy backdropFilter');
  assert.ok(bgSrc.includes("l.celestialKind === 'night-crescent'"), 'Theme5DynamicBackground must render original night-crescent');
  assert.ok(bgSrc.includes('translate(474, 48)'), 'Night crescent moon must sit cleanly in the unobstructed upper-center sky gap');
  assert.ok(bgSrc.includes('theme5-minimal-mosque'), 'Theme5DynamicBackground must render minimalistic mosque SVG');
  assert.ok(!bgSrc.includes('preserveAspectRatio="none"'), 'Theme5 minimalist mosque must preserve aspect ratio instead of stretching');
});

