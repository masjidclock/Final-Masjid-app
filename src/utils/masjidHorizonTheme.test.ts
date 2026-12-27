import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MASJID_HORIZON_VARIANTS,
  MASJID_HORIZON_VARIANT_ORDER,
  getMasjidHorizonSpec,
  getNextHorizonPhase,
  resolveMasjidHorizonVariant,
} from './masjidHorizonTheme';

test('resolveMasjidHorizonVariant derives active mood from next upcoming prayer and maps Jumuah to dhuhr', () => {
  assert.equal(resolveMasjidHorizonVariant({ nextPrayerEn: 'Fajr' }), 'fajr');
  assert.equal(resolveMasjidHorizonVariant({ nextPrayerEn: 'Dhuhr' }), 'dhuhr');
  assert.equal(resolveMasjidHorizonVariant({ nextPrayerEn: 'Jumuah' }), 'dhuhr');
  assert.equal(resolveMasjidHorizonVariant({ nextPrayerEn: "Jumu'ah" }), 'dhuhr');
  assert.equal(resolveMasjidHorizonVariant({ nextPrayerEn: 'Asr' }), 'asr');
  assert.equal(resolveMasjidHorizonVariant({ nextPrayerEn: 'Maghrib' }), 'maghrib');
  assert.equal(resolveMasjidHorizonVariant({ nextPrayerEn: 'Isha' }), 'isha');

  // Explicit preview override takes precedence over next prayer
  assert.equal(
    resolveMasjidHorizonVariant({ nextPrayerEn: 'Isha', override: 'dhuhr' }),
    'dhuhr'
  );
  assert.equal(
    resolveMasjidHorizonVariant({ nextPrayerEn: 'Dhuhr', override: 'maghrib' }),
    'maghrib'
  );
});

test('all 5 Masjid Horizon variants preserve distinct sky gradients, celestial bodies, and WCAG contrast tokens', () => {
  const celestialSet = new Set<string>();
  const skySet = new Set<string>();

  assert.deepEqual(MASJID_HORIZON_VARIANT_ORDER, ['isha', 'fajr', 'dhuhr', 'asr', 'maghrib']);

  for (const variant of MASJID_HORIZON_VARIANT_ORDER) {
    const spec = getMasjidHorizonSpec(variant);
    assert.equal(spec.variant, variant);
    assert.equal(spec.skyStops.length, 4);
    assert.equal(spec.glowStops.length, 3);
    assert.ok(spec.celestialLabel.length > 0);
    celestialSet.add(spec.celestialMode);
    skySet.add(spec.skyStops.join(','));

    // Dark base channels keep glass cards high-contrast across daytime & nighttime skies
    const channels = spec.cardPalette.cardRgb.split(',').map((n) => Number(n.trim()));
    assert.equal(channels.length, 3);
    for (const c of channels) {
      assert.ok(c >= 0 && c <= 80, `Expected dark cardRgb channel in ${spec.cardPalette.cardRgb}`);
    }

    // Regular Horizon cards use clean translucent frosted glass; only the major highlighted card darkens from center
    assert.ok(
      spec.glassBackground.includes('linear-gradient(') &&
        !spec.glassBackground.includes('radial-gradient('),
      `Expected clean translucent linear-gradient glassBackground for ${variant}`
    );
    assert.ok(
      spec.highlightBackground.includes('radial-gradient(') &&
        spec.highlightBackground.includes('linear-gradient('),
      `Expected center-darkened radial + jewel gradient highlightBackground for ${variant}`
    );
    assert.equal(spec.highlightUsesDarkText, false);
    assert.equal(spec.highlightText, '#FFFFFF');
    assert.ok(spec.highlightAccent.startsWith('#'));
  }

  assert.equal(celestialSet.size, 5);
  assert.equal(skySet.size, 5);

  assert.equal(MASJID_HORIZON_VARIANTS.isha.showStarsFull, true);
  assert.equal(MASJID_HORIZON_VARIANTS.fajr.showStarsDim, true);
  assert.equal(MASJID_HORIZON_VARIANTS.dhuhr.showStarsFull, false);
  assert.equal(MASJID_HORIZON_VARIANTS.asr.showStarsFull, false);
  assert.equal(MASJID_HORIZON_VARIANTS.maghrib.showStarsFull, false);
});

test('getNextHorizonPhase cycles cleanly through all 5 Masjid Horizon phases', () => {
  assert.equal(getNextHorizonPhase('isha'), 'fajr');
  assert.equal(getNextHorizonPhase('fajr'), 'dhuhr');
  assert.equal(getNextHorizonPhase('dhuhr'), 'asr');
  assert.equal(getNextHorizonPhase('asr'), 'maghrib');
  assert.equal(getNextHorizonPhase('maghrib'), 'isha');
});
