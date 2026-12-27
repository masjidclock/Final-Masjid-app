import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SHOOTING_STAR_DURATION_MS,
  SHOOTING_STAR_INITIAL_DELAY_MS,
  SHOOTING_STAR_REPEAT_INTERVAL_MS,
  SHOOTING_STAR_TRAJECTORIES,
  getShootingStarPalette,
  getTrajectoryForCycle,
  resolveShootingStarState,
} from './shootingStar';

test('shooting star repeats every 45 seconds with sane entrance and streak timing', () => {
  assert.equal(SHOOTING_STAR_REPEAT_INTERVAL_MS, 45_000);
  assert.ok(SHOOTING_STAR_INITIAL_DELAY_MS >= 200 && SHOOTING_STAR_INITIAL_DELAY_MS <= 1500);
  assert.ok(SHOOTING_STAR_DURATION_MS >= 1000 && SHOOTING_STAR_DURATION_MS <= 2500);
  assert.ok(SHOOTING_STAR_DURATION_MS < SHOOTING_STAR_REPEAT_INTERVAL_MS);
});

test('resolveShootingStarState enables shooting stars exclusively for Isha and Fajr times/themes', () => {
  // Masjid Horizon variants
  assert.deepEqual(
    resolveShootingStarState({
      bgMode: 'masjid_horizon',
      resolvedThemeId: 'masjid_horizon',
      horizonVariant: 'isha',
      currentPrayerIndex: 4,
      activePrayerEn: 'Isha',
    }),
    { enabled: true, phase: 'isha' }
  );
  assert.deepEqual(
    resolveShootingStarState({
      bgMode: 'masjid_horizon',
      resolvedThemeId: 'masjid_horizon',
      horizonVariant: 'fajr',
      currentPrayerIndex: 0,
      activePrayerEn: 'Fajr',
    }),
    { enabled: true, phase: 'fajr' }
  );

  for (const daytimeVariant of ['dhuhr', 'asr', 'maghrib'] as const) {
    assert.deepEqual(
      resolveShootingStarState({
        bgMode: 'masjid_horizon',
        resolvedThemeId: 'masjid_horizon',
        horizonVariant: daytimeVariant,
        currentPrayerIndex: 1,
        activePrayerEn: 'Dhuhr',
      }),
      { enabled: false, phase: null }
    );
  }

  // Auto mode during Isha and Fajr vs Dhuhr/Asr/Maghrib
  assert.deepEqual(
    resolveShootingStarState({
      bgMode: 'auto',
      resolvedThemeId: 'midnight',
      currentPrayerIndex: 4,
      activePrayerEn: 'Isha',
    }),
    { enabled: true, phase: 'isha' }
  );
  assert.deepEqual(
    resolveShootingStarState({
      bgMode: 'auto',
      resolvedThemeId: 'fajr',
      currentPrayerIndex: 0,
      activePrayerEn: 'Fajr',
    }),
    { enabled: true, phase: 'fajr' }
  );
  assert.deepEqual(
    resolveShootingStarState({
      bgMode: 'auto',
      resolvedThemeId: 'dhuhr',
      currentPrayerIndex: 1,
      activePrayerEn: 'Dhuhr',
    }),
    { enabled: false, phase: null }
  );
  assert.deepEqual(
    resolveShootingStarState({
      bgMode: 'auto',
      resolvedThemeId: 'asr',
      currentPrayerIndex: 2,
      activePrayerEn: 'Asr',
    }),
    { enabled: false, phase: null }
  );
  assert.deepEqual(
    resolveShootingStarState({
      bgMode: 'auto',
      resolvedThemeId: 'maghrib',
      currentPrayerIndex: 3,
      activePrayerEn: 'Maghrib',
    }),
    { enabled: false, phase: null }
  );

  // Ramadan emerald night in auto mode only shoots during Isha or Fajr
  assert.deepEqual(
    resolveShootingStarState({
      bgMode: 'auto',
      resolvedThemeId: 'emerald',
      currentPrayerIndex: 4,
      activePrayerEn: 'Isha',
    }),
    { enabled: true, phase: 'isha' }
  );
  assert.deepEqual(
    resolveShootingStarState({
      bgMode: 'auto',
      resolvedThemeId: 'emerald',
      currentPrayerIndex: 1,
      activePrayerEn: 'Dhuhr',
    }),
    { enabled: false, phase: null }
  );

  // Explicit Apple / Mosque Fajr & Isha themes
  assert.deepEqual(
    resolveShootingStarState({
      bgMode: 'fajr_rose_gold',
      resolvedThemeId: 'fajr_rose_gold',
      currentPrayerIndex: 2,
      activePrayerEn: 'Asr',
    }),
    { enabled: true, phase: 'fajr' }
  );
  assert.deepEqual(
    resolveShootingStarState({
      bgMode: 'tahajjud_indigo_aerial',
      resolvedThemeId: 'tahajjud_indigo_aerial',
      currentPrayerIndex: 2,
      activePrayerEn: 'Asr',
    }),
    { enabled: true, phase: 'isha' }
  );
});

test('shooting star trajectories remain in upper sky with matching angle and head-first orientation', () => {
  assert.ok(SHOOTING_STAR_TRAJECTORIES.length >= 3);
  for (const t of SHOOTING_STAR_TRAJECTORIES) {
    assert.ok(t.startY >= 15 && t.startY <= 85, `Expected high sky startY, got ${t.startY}`);
    assert.ok(t.travelY > 0, 'Shooting star should descend gracefully');
    const expectedAngle = Number(((Math.atan2(t.travelY, t.travelX) * 180) / Math.PI).toFixed(2));
    assert.equal(t.angleDeg, expectedAngle);
  }
  assert.equal(getTrajectoryForCycle(0).id, SHOOTING_STAR_TRAJECTORIES[0].id);
  assert.equal(
    getTrajectoryForCycle(SHOOTING_STAR_TRAJECTORIES.length).id,
    SHOOTING_STAR_TRAJECTORIES[0].id
  );
  assert.notEqual(getShootingStarPalette('isha').headGlow, getShootingStarPalette('fajr').headGlow);
});

test('ShootingStarOverlay chains 45-second repeat timer after each streak finishes', async () => {
  const fs = await import('node:fs');
  const overlaySrc = fs.readFileSync('src/components/ShootingStarOverlay.tsx', 'utf8');
  assert.ok(overlaySrc.includes('data-repeat-mode="after-finish"'), 'ShootingStarOverlay must expose after-finish repeat mode');
  assert.equal(overlaySrc.includes('setInterval'), false, 'ShootingStarOverlay must chain setTimeout after finish instead of setInterval');
  assert.ok(overlaySrc.includes('window.setTimeout(triggerStreak, repeatIntervalMs)'), 'ShootingStarOverlay must schedule next streak 45s after completion');
});

test('weather conditions take priority over Shooting Star: enabled only when sky is completely clear', () => {
  for (const phase of ['isha', 'fajr'] as const) {
    assert.deepEqual(
      resolveShootingStarState({
        bgMode: 'masjid_horizon',
        resolvedThemeId: 'masjid_horizon',
        horizonVariant: phase,
        currentPrayerIndex: phase === 'isha' ? 4 : 0,
        activePrayerEn: phase === 'isha' ? 'Isha' : 'Fajr',
        weatherCondition: 'clear',
      }),
      { enabled: true, phase }
    );

    for (const blockedWeather of ['rain', 'storm', 'cloudy', 'snow', 'mist'] as const) {
      assert.deepEqual(
        resolveShootingStarState({
          bgMode: 'masjid_horizon',
          resolvedThemeId: 'masjid_horizon',
          horizonVariant: phase,
          currentPrayerIndex: phase === 'isha' ? 4 : 0,
          activePrayerEn: phase === 'isha' ? 'Isha' : 'Fajr',
          weatherCondition: blockedWeather,
        }),
        { enabled: false, phase: null },
        `Shooting Star must be strictly OFF during ${blockedWeather} on ${phase}`
      );
    }
  }
});
