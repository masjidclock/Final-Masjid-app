import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  DAYTIME_AIRPLANE_COUNT,
  DAYTIME_AIRPLANE_FLIGHT_DURATION_MS,
  DAYTIME_AIRPLANE_FLIGHTS,
  DAYTIME_AIRPLANE_INITIAL_DELAY_MS,
  DAYTIME_AIRPLANE_REPEAT_INTERVAL_MS,
  getDaytimeAirplanePalette,
  getFlightForCycle,
  resolveDaytimeAirplaneState,
  sampleAirplanePose,
} from './daytimeAirplane';

test('daytime airplane timing constants provide a single plane repeating after 45 seconds', () => {
  assert.equal(DAYTIME_AIRPLANE_COUNT, 1);
  assert.equal(DAYTIME_AIRPLANE_REPEAT_INTERVAL_MS, 45_000);
  assert.ok(DAYTIME_AIRPLANE_INITIAL_DELAY_MS >= 200 && DAYTIME_AIRPLANE_INITIAL_DELAY_MS <= 1500);
  assert.ok(
    DAYTIME_AIRPLANE_FLIGHT_DURATION_MS >= 6000 && DAYTIME_AIRPLANE_FLIGHT_DURATION_MS <= 18000
  );
  assert.ok(DAYTIME_AIRPLANE_REPEAT_INTERVAL_MS > DAYTIME_AIRPLANE_FLIGHT_DURATION_MS);
});

test('resolveDaytimeAirplaneState enables airplane exclusively for Dhuhr/Jumuah and Asr times or themes', () => {
  // Masjid Horizon variants
  assert.deepEqual(
    resolveDaytimeAirplaneState({
      bgMode: 'masjid_horizon',
      resolvedThemeId: 'masjid_horizon',
      horizonVariant: 'dhuhr',
      currentPrayerIndex: 1,
      activePrayerEn: 'Dhuhr',
    }),
    { enabled: true, phase: 'dhuhr' }
  );
  assert.deepEqual(
    resolveDaytimeAirplaneState({
      bgMode: 'masjid_horizon',
      resolvedThemeId: 'masjid_horizon',
      horizonVariant: 'asr',
      currentPrayerIndex: 2,
      activePrayerEn: 'Asr',
    }),
    { enabled: true, phase: 'asr' }
  );

  for (const nonDaytimeVariant of ['isha', 'fajr', 'maghrib'] as const) {
    assert.deepEqual(
      resolveDaytimeAirplaneState({
        bgMode: 'masjid_horizon',
        resolvedThemeId: 'masjid_horizon',
        horizonVariant: nonDaytimeVariant,
        currentPrayerIndex: 4,
        activePrayerEn: 'Isha',
      }),
      { enabled: false, phase: null }
    );
  }

  // Explicit Dhuhr & Asr themes
  assert.deepEqual(
    resolveDaytimeAirplaneState({
      bgMode: 'dhuhr',
      resolvedThemeId: 'dhuhr',
      currentPrayerIndex: 4,
      activePrayerEn: 'Isha',
    }),
    { enabled: true, phase: 'dhuhr' }
  );
  assert.deepEqual(
    resolveDaytimeAirplaneState({
      bgMode: 'asr',
      resolvedThemeId: 'asr',
      currentPrayerIndex: 4,
      activePrayerEn: 'Isha',
    }),
    { enabled: true, phase: 'asr' }
  );
  assert.deepEqual(
    resolveDaytimeAirplaneState({
      bgMode: 'asr_golden_warmth',
      resolvedThemeId: 'asr_golden_warmth',
      currentPrayerIndex: 4,
      activePrayerEn: 'Isha',
    }),
    { enabled: true, phase: 'asr' }
  );

  // Auto mode during Dhuhr, Jumu'ah, Asr vs Isha/Fajr/Maghrib
  assert.deepEqual(
    resolveDaytimeAirplaneState({
      bgMode: 'auto',
      resolvedThemeId: 'emerald',
      currentPrayerIndex: 1,
      activePrayerEn: "Jumu'ah",
    }),
    { enabled: true, phase: 'dhuhr' }
  );
  assert.deepEqual(
    resolveDaytimeAirplaneState({
      bgMode: 'auto',
      resolvedThemeId: 'emerald',
      currentPrayerIndex: 2,
      activePrayerEn: 'Asr',
    }),
    { enabled: true, phase: 'asr' }
  );
  assert.deepEqual(
    resolveDaytimeAirplaneState({
      bgMode: 'auto',
      resolvedThemeId: 'midnight',
      currentPrayerIndex: 4,
      activePrayerEn: 'Isha',
    }),
    { enabled: false, phase: null }
  );
  assert.deepEqual(
    resolveDaytimeAirplaneState({
      bgMode: 'auto',
      resolvedThemeId: 'maghrib',
      currentPrayerIndex: 3,
      activePrayerEn: 'Maghrib',
    }),
    { enabled: false, phase: null }
  );

  // Locked night theme overrides daytime prayer index
  assert.deepEqual(
    resolveDaytimeAirplaneState({
      bgMode: 'isha',
      resolvedThemeId: 'isha',
      currentPrayerIndex: 1,
      activePrayerEn: 'Dhuhr',
    }),
    { enabled: false, phase: null }
  );
});

test('daytime airplane trajectories render a single solo plane within open sky corridor and repeat after 45s', () => {
  assert.ok(DAYTIME_AIRPLANE_FLIGHTS.length >= 2);

  for (const flight of DAYTIME_AIRPLANE_FLIGHTS) {
    assert.ok(flight.scale >= 0.3 && flight.scale <= 0.38);
    assert.equal(flight.delayMs, 0);

    const start = sampleAirplanePose(flight, 0);
    const mid = sampleAirplanePose(flight, 0.5);
    const end = sampleAirplanePose(flight, 1);

    assert.ok(mid.y >= 62 && mid.y <= 86, `Mid-flight y=${mid.y} should stay in open sky ribbon`);
    assert.ok(start.y >= 62 && start.y <= 86);
    assert.ok(end.y >= 62 && end.y <= 86);

    if (mid.direction === 1) {
      assert.ok(mid.tailX < mid.x && mid.propellerX > mid.x);
    } else {
      assert.ok(mid.tailX > mid.x && mid.propellerX < mid.x);
    }
  }

  assert.equal(getFlightForCycle(0).id, DAYTIME_AIRPLANE_FLIGHTS[0].id);
  assert.equal(
    getFlightForCycle(DAYTIME_AIRPLANE_FLIGHTS.length).id,
    DAYTIME_AIRPLANE_FLIGHTS[0].id
  );
  assert.notEqual(
    getDaytimeAirplanePalette('dhuhr').fuselageBottom,
    getDaytimeAirplanePalette('asr').fuselageBottom
  );

  // Active Namaz yOffset shifts the solo plane cleanly into the open top sky above y=71
  const solo = DAYTIME_AIRPLANE_FLIGHTS[0];
  const soloNormal = sampleAirplanePose(solo, 0.5, 0);
  const soloRaised = sampleAirplanePose(solo, 0.5, -35);
  assert.equal(soloRaised.y, soloNormal.y - 35);
  assert.ok(Math.abs(soloRaised.tailY - (soloNormal.tailY - 35)) < 1e-9);
  assert.ok(Math.abs(soloRaised.propellerY - (soloNormal.propellerY - 35)) < 1e-9);
  assert.ok(soloRaised.y < 55, `Raised solo plane y=${soloRaised.y} should clear Active Namaz card`);

  // Overlay wiring: strictly 1 plane (no wingman) and chained 45s repeat after each flight finishes
  const overlaySrc = fs.readFileSync('src/components/DaytimeAirplaneOverlay.tsx', 'utf8');
  assert.equal(overlaySrc.includes('daytime-airplane-craft-wingman'), false, 'Wingman plane must be removed');
  assert.ok(overlaySrc.includes('data-airplane-count={DAYTIME_AIRPLANE_COUNT}'), 'Overlay must expose count=1');
  assert.ok(overlaySrc.includes('data-repeat-mode="after-finish"'), 'Overlay must repeat after flight finishes');
  assert.equal(overlaySrc.includes('setInterval'), false, 'Overlay must chain setTimeout after finish instead of setInterval from start');
});

test('weather conditions take priority over Plane effect: enabled only when sky is completely clear', () => {
  for (const phase of ['dhuhr', 'asr'] as const) {
    assert.deepEqual(
      resolveDaytimeAirplaneState({
        bgMode: 'masjid_horizon',
        resolvedThemeId: 'masjid_horizon',
        horizonVariant: phase,
        currentPrayerIndex: phase === 'dhuhr' ? 1 : 2,
        activePrayerEn: phase === 'dhuhr' ? 'Dhuhr' : 'Asr',
        weatherCondition: 'clear',
      }),
      { enabled: true, phase }
    );

    for (const blockedWeather of ['rain', 'storm', 'cloudy', 'snow', 'mist'] as const) {
      assert.deepEqual(
        resolveDaytimeAirplaneState({
          bgMode: 'masjid_horizon',
          resolvedThemeId: 'masjid_horizon',
          horizonVariant: phase,
          currentPrayerIndex: phase === 'dhuhr' ? 1 : 2,
          activePrayerEn: phase === 'dhuhr' ? 'Dhuhr' : 'Asr',
          weatherCondition: blockedWeather,
        }),
        { enabled: false, phase: null },
        `Plane must be strictly OFF during ${blockedWeather} on ${phase}`
      );
    }
  }
});
