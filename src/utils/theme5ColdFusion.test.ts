import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

import './prayerLogic';
import {
  COLD_FUSION_BOTANICAL_THEME_ID,
  COLD_FUSION_CLASSIC_THEME_ID,
  COLD_FUSION_THEME_ID,
  getColdFusionPhaseLabel,
  resolveColdFusionActiveThemeId,
} from './theme5ColdFusion';
import {
  DEFAULT_TV_THEME_OPTIONS,
  THEMES_1_LIST,
  THEMES_2_LIST,
  THEMES_3_LIST,
  THEMES_4_LIST,
  THEMES_5_LIST,
  getSubmenuIdForTheme,
  getThemesForSubmenu,
  getTvThemeById,
  normalizeTvThemeId,
  resolveActiveTvTheme,
  resolveAmbientCardThemeStyle,
  resolveLiquidSpecialPageTheme,
  resolveSpecialPagesThemeConfig,
} from './tvThemes';

test('Cold Fusion switches strictly at Fajr start (Classic Dust) and Maghrib start (Botanical Velvet)', () => {
  const baseSchedule = {
    fajrAdhan: '05:10',
    maghribAdhan: '17:09',
    apiFajr: '05:10',
    sunset: '17:09',
  };

  // Pre-Fajr / midnight (still Isha window) -> Botanical Velvet
  assert.equal(resolveColdFusionActiveThemeId({ ...baseSchedule, nowMin: 0 }), COLD_FUSION_BOTANICAL_THEME_ID);
  assert.equal(resolveColdFusionActiveThemeId({ ...baseSchedule, nowMin: 5 * 60 + 9 }), COLD_FUSION_BOTANICAL_THEME_ID);

  // Exact Fajr start -> Classic Dust
  assert.equal(resolveColdFusionActiveThemeId({ ...baseSchedule, nowMin: 5 * 60 + 10 }), COLD_FUSION_CLASSIC_THEME_ID);
  // Sunrise->Dhuhr gap -> stays Classic Dust (no flicker!)
  assert.equal(resolveColdFusionActiveThemeId({ ...baseSchedule, nowMin: 9 * 60 + 30 }), COLD_FUSION_CLASSIC_THEME_ID);
  // Dhuhr -> Classic Dust
  assert.equal(resolveColdFusionActiveThemeId({ ...baseSchedule, nowMin: 13 * 60 + 15 }), COLD_FUSION_CLASSIC_THEME_ID);
  // End of Asr (1 minute before Maghrib) -> stays Classic Dust
  assert.equal(resolveColdFusionActiveThemeId({ ...baseSchedule, nowMin: 17 * 60 + 8 }), COLD_FUSION_CLASSIC_THEME_ID);

  // Exact Maghrib start -> Botanical Velvet
  assert.equal(resolveColdFusionActiveThemeId({ ...baseSchedule, nowMin: 17 * 60 + 9 }), COLD_FUSION_BOTANICAL_THEME_ID);
  // Isha -> Botanical Velvet
  assert.equal(resolveColdFusionActiveThemeId({ ...baseSchedule, nowMin: 21 * 60 }), COLD_FUSION_BOTANICAL_THEME_ID);
  // Late night before midnight -> Botanical Velvet
  assert.equal(resolveColdFusionActiveThemeId({ ...baseSchedule, nowMin: 23 * 60 + 59 }), COLD_FUSION_BOTANICAL_THEME_ID);

  // API earlier start wins (same rule as getPrayerIndices)
  assert.equal(
    resolveColdFusionActiveThemeId({
      fajrAdhan: '05:15',
      apiFajr: '05:05',
      maghribAdhan: '17:15',
      sunset: '17:06',
      nowMin: 5 * 60 + 6,
    }),
    COLD_FUSION_CLASSIC_THEME_ID
  );
  assert.equal(
    resolveColdFusionActiveThemeId({
      fajrAdhan: '05:15',
      apiFajr: '05:05',
      maghribAdhan: '17:15',
      sunset: '17:06',
      nowMin: 17 * 60 + 7,
    }),
    COLD_FUSION_BOTANICAL_THEME_ID
  );

  // Manual overrides work immediately for live testing
  assert.equal(
    resolveColdFusionActiveThemeId({ ...baseSchedule, nowMin: 22 * 60, override: 'classic' }),
    COLD_FUSION_CLASSIC_THEME_ID
  );
  assert.equal(
    resolveColdFusionActiveThemeId({ ...baseSchedule, nowMin: 10 * 60, override: 'botanical' }),
    COLD_FUSION_BOTANICAL_THEME_ID
  );

  // Fallback by prayer index when schedule strings aren't provided
  assert.equal(resolveColdFusionActiveThemeId({ curPrayerIndex: 0 }), COLD_FUSION_CLASSIC_THEME_ID);
  assert.equal(resolveColdFusionActiveThemeId({ curPrayerIndex: 1 }), COLD_FUSION_CLASSIC_THEME_ID);
  assert.equal(resolveColdFusionActiveThemeId({ curPrayerIndex: 2 }), COLD_FUSION_CLASSIC_THEME_ID);
  assert.equal(resolveColdFusionActiveThemeId({ curPrayerIndex: 3 }), COLD_FUSION_BOTANICAL_THEME_ID);
  assert.equal(resolveColdFusionActiveThemeId({ curPrayerIndex: 4 }), COLD_FUSION_BOTANICAL_THEME_ID);
  assert.equal(resolveColdFusionActiveThemeId({ curPrayerIndex: -1 }), COLD_FUSION_BOTANICAL_THEME_ID);

  assert.equal(getColdFusionPhaseLabel('classic', false), 'Classic Dust (Fajr–Asr)');
  assert.equal(getColdFusionPhaseLabel('theme5_botanical_velvet', false), 'Botanical Velvet (Maghrib–Isha)');
});

test('Cold Fusion is registered in Theme-5 and resolves verbatim Classic Dust / Botanical Velvet definitions', () => {
  assert.equal(THEMES_5_LIST.length, 4);
  assert.equal(getThemesForSubmenu('themes-5').length, 4);
  const coldFusion = THEMES_5_LIST[2];
  assert.equal(coldFusion.id, COLD_FUSION_THEME_ID);
  assert.equal(coldFusion.name, 'Cold Fusion');
  assert.equal(coldFusion.source, 'theme5-cold-fusion');
  assert.equal(getSubmenuIdForTheme(COLD_FUSION_THEME_ID), 'themes-5');
  assert.equal(normalizeTvThemeId(COLD_FUSION_THEME_ID), COLD_FUSION_THEME_ID);
  assert.equal(getTvThemeById(COLD_FUSION_THEME_ID).id, COLD_FUSION_THEME_ID);

  // Existing other theme groups remain untouched
  for (const list of [THEMES_1_LIST, THEMES_2_LIST, THEMES_3_LIST, THEMES_4_LIST]) {
    assert.ok(!list.some((t) => t.id === COLD_FUSION_THEME_ID));
  }

  // Fajr–Asr resolves directly to the untouched Classic Dust theme (all original features preserved)
  const dayResolved = resolveActiveTvTheme(
    COLD_FUSION_THEME_ID,
    DEFAULT_TV_THEME_OPTIONS,
    1,
    { fajrAdhan: '05:10', maghribAdhan: '17:09', nowMin: 12 * 60 }
  );
  const originalClassic = getTvThemeById('classic');
  assert.equal(dayResolved.id, 'classic');
  assert.deepEqual(resolveSpecialPagesThemeConfig(dayResolved), resolveSpecialPagesThemeConfig(originalClassic));
  assert.equal(resolveLiquidSpecialPageTheme(dayResolved), resolveLiquidSpecialPageTheme(originalClassic));
  assert.equal(resolveAmbientCardThemeStyle(dayResolved), resolveAmbientCardThemeStyle(originalClassic));

  // Maghrib–Isha resolves directly to the untouched Botanical Velvet theme (all original features preserved)
  const nightResolved = resolveActiveTvTheme(
    COLD_FUSION_THEME_ID,
    DEFAULT_TV_THEME_OPTIONS,
    4,
    { fajrAdhan: '05:10', maghribAdhan: '17:09', nowMin: 20 * 60 }
  );
  const originalBotanical = getTvThemeById('theme5_botanical_velvet');
  assert.equal(nightResolved.id, 'theme5_botanical_velvet');
  assert.equal(nightResolved.source, 'theme5-botanical-video');
  assert.deepEqual(resolveSpecialPagesThemeConfig(nightResolved), resolveSpecialPagesThemeConfig(originalBotanical));
  assert.equal(
    resolveLiquidSpecialPageTheme(nightResolved)?.accentGold,
    resolveLiquidSpecialPageTheme(originalBotanical)?.accentGold
  );
  assert.equal(
    resolveAmbientCardThemeStyle(nightResolved)?.themeId,
    resolveAmbientCardThemeStyle(originalBotanical)?.themeId
  );

  // Verify TvSimulator passes live schedule into resolveActiveTvTheme & SettingsPage renders split Cold Fusion preview
  const tvSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/TvSimulator.tsx'), 'utf8');
  const settingsSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/SettingsPage.tsx'), 'utf8');
  assert.ok(tvSrc.includes('resolveColdFusionActiveThemeId'));
  assert.ok(tvSrc.includes('coldFusionPreviewPhase'));
  assert.ok(settingsSrc.includes("theme.source === 'theme5-cold-fusion'"));
});
