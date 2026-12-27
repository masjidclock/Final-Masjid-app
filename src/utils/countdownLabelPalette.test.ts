import test from 'node:test';
import assert from 'node:assert/strict';
import {
  resolveHorizonCountdownLabelPalette,
  resolveTheme5CountdownLabelPalette,
  resolveLiquidCountdownLabelPalette,
  resolveClassicCountdownLabelPalette,
} from './countdownLabelPalette';
import { MASJID_HORIZON_VARIANT_ORDER } from './masjidHorizonTheme';
import { THEME5_DAY_PHASE_ORDER } from './theme5DynamicGlass';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

test('Masjid Horizon countdown label palettes provide distinct, bright theme-matched colors across all 5 phases', () => {
  const seenKindColors = new Set<string>();
  const seenLeadColors = new Set<string>();

  for (const variant of MASJID_HORIZON_VARIANT_ORDER) {
    const p = resolveHorizonCountdownLabelPalette(variant);
    assert.match(p.prayerNameColor, /^#[0-9A-F]{6}$/i);
    assert.match(p.prayerKindColor, /^#[0-9A-F]{6}$/i);
    assert.match(p.leadInColor, /^#[0-9A-F]{6}$/i);
    // All three lines must be visually differentiated (clear typographic & color hierarchy)
    assert.notEqual(p.prayerNameColor, p.prayerKindColor, `${variant}: line 1 & 2 should differ`);
    assert.notEqual(p.prayerKindColor, p.leadInColor, `${variant}: line 2 & 3 should differ`);
    // High luminance for guaranteed visibility over blurred sky backdrops
    assert.ok(relativeLuminance(p.prayerNameColor) >= 0.85, `${variant}: line 1 must be bright`);
    assert.ok(relativeLuminance(p.prayerKindColor) >= 0.55, `${variant}: line 2 must be clearly visible`);
    assert.ok(relativeLuminance(p.leadInColor) >= 0.48, `${variant}: line 3 must be clearly visible`);
    assert.ok(p.primaryShadow.includes('rgba('), `${variant}: must include contrast text shadow`);
    seenKindColors.add(p.prayerKindColor);
    seenLeadColors.add(p.leadInColor);
  }

  assert.ok(seenKindColors.size >= 4, 'Masjid Horizon phases should adapt kind accent color to sky phase');
  assert.ok(seenLeadColors.size === 5, 'Every Masjid Horizon phase should have a tailored lead-in accent color');
});

test('Theme-5 countdown label palettes adapt across all 5 phases including Fajr Pre-Dawn', () => {
  for (const phase of THEME5_DAY_PHASE_ORDER) {
    const p = resolveTheme5CountdownLabelPalette(phase);
    assert.notEqual(p.prayerNameColor, p.prayerKindColor);
    assert.notEqual(p.prayerKindColor, p.leadInColor);
    assert.ok(relativeLuminance(p.prayerNameColor) >= 0.90, `${phase}: line 1 must be bright`);
    assert.ok(relativeLuminance(p.prayerKindColor) >= 0.55, `${phase}: line 2 must be clearly visible`);
    assert.ok(relativeLuminance(p.leadInColor) >= 0.50, `${phase}: line 3 must be clearly visible`);
  }

  // Liquid countdown delegates to Theme-5 palette when theme5Phase is active
  const liquidFajr = resolveLiquidCountdownLabelPalette(
    { isLight: false, textMain: '#FFFFFF', accentGold: '#FACC15', accentEmerald: '#34D399' },
    'fajr'
  );
  assert.deepEqual(liquidFajr, resolveTheme5CountdownLabelPalette('fajr'));
});

test('Liquid & Classic resolvers respect light and dark themes cleanly', () => {
  const lightLiquid = resolveLiquidCountdownLabelPalette({
    isLight: true,
    textMain: '#0F172A',
    accentGold: '#B45309',
    accentEmerald: '#047857',
  });
  assert.equal(lightLiquid.prayerNameColor, '#0F172A');
  assert.equal(lightLiquid.prayerKindColor, '#B45309');
  assert.equal(lightLiquid.leadInColor, '#047857');

  const classic = resolveClassicCountdownLabelPalette({
    accentColor: '#F59E0B',
    emeraldColor: '#34D399',
  });
  assert.equal(classic.prayerNameColor, '#FFFDF5');
  assert.equal(classic.prayerKindColor, '#F59E0B');
  assert.equal(classic.leadInColor, '#34D399');
});
