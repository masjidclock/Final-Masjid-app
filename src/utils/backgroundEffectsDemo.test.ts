import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEMO_EFFECT_CATALOG,
  DEMO_EFFECT_GROUPS,
  DEMO_PRESETS,
  INITIAL_DEMO_STATE,
  applyDemoPreset,
  clearAllDemoEffects,
  getDemoEffectById,
  resolveIntensityMultiplier,
  soloDemoEffect,
  toggleDemoEffect,
} from './backgroundEffectsDemo';

test('catalog includes all 11 suggested background effects with unique ids and sequential numbers', () => {
  assert.equal(DEMO_EFFECT_CATALOG.length, 11);
  const ids = new Set(DEMO_EFFECT_CATALOG.map((item) => item.id));
  assert.equal(ids.size, 11);
  DEMO_EFFECT_CATALOG.forEach((item, index) => {
    assert.equal(item.number, index + 1);
    assert.ok(DEMO_EFFECT_GROUPS.some((g) => g.id === item.group));
  });
});

test('toggleDemoEffect adds and removes individual effects cleanly without mutating state', () => {
  const added = toggleDemoEffect(INITIAL_DEMO_STATE, 'hanging-lanterns');
  assert.equal(added.activeEffects.includes('hanging-lanterns'), true);
  assert.equal(INITIAL_DEMO_STATE.activeEffects.includes('hanging-lanterns'), false);

  const removed = toggleDemoEffect(added, 'hanging-lanterns');
  assert.equal(removed.activeEffects.includes('hanging-lanterns'), false);
});

test('soloDemoEffect isolates a single effect and switches to its recommended time-of-day phase', () => {
  const soloSunbeams = soloDemoEffect(INITIAL_DEMO_STATE, 'sunbeams');
  assert.deepEqual(soloSunbeams.activeEffects, ['sunbeams']);
  assert.equal(soloSunbeams.activePhase, getDemoEffectById('sunbeams').recommendedPhase);
  assert.equal(soloSunbeams.activePhase, 'morning');

  const soloBreathing = soloDemoEffect(soloSunbeams, 'breathing-glow');
  assert.deepEqual(soloBreathing.activeEffects, ['breathing-glow']);
  assert.equal(soloBreathing.activePhase, 'fajr');
});

test('applyDemoPreset switches phase, active effects, and special-day variants correctly', () => {
  const ramadan = applyDemoPreset(INITIAL_DEMO_STATE, 'ramadan-night');
  assert.equal(ramadan.activePhase, 'night');
  assert.equal(ramadan.specialDayVariant, 'ramadan');
  assert.equal(ramadan.activeEffects.includes('hanging-lanterns'), true);
  assert.equal(ramadan.activeEffects.includes('special-days'), true);

  const jumuah = applyDemoPreset(ramadan, 'jumuah-blessing');
  assert.equal(jumuah.activePhase, 'morning');
  assert.equal(jumuah.specialDayVariant, 'jumuah');
  assert.equal(jumuah.activeEffects.includes('sunbeams'), true);

  // Unknown preset leaves state unchanged
  assert.equal(applyDemoPreset(jumuah, 'non-existent'), jumuah);
});

test('clearAllDemoEffects empties activeEffects while preserving phase and view settings', () => {
  const cleared = clearAllDemoEffects(INITIAL_DEMO_STATE);
  assert.deepEqual(cleared.activeEffects, []);
  assert.equal(cleared.activePhase, INITIAL_DEMO_STATE.activePhase);
  assert.equal(cleared.showTvCards, INITIAL_DEMO_STATE.showTvCards);
});

test('resolveIntensityMultiplier scales monotonically from subtle to vivid', () => {
  const subtle = resolveIntensityMultiplier('subtle');
  const balanced = resolveIntensityMultiplier('balanced');
  const vivid = resolveIntensityMultiplier('vivid');
  assert.ok(subtle < balanced && balanced < vivid);
  assert.equal(balanced, 1);
  assert.ok(DEMO_PRESETS.length >= 4);
});
