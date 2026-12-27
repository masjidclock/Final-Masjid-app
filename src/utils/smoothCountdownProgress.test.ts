import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeBreathingPulse,
  computeCountdownFraction,
  createSmoothCountdownTracker,
  sampleSmoothCountdownProgress,
  syncSmoothCountdownTracker,
} from './smoothCountdownProgress';

test('computeCountdownFraction clamps cleanly and respects minVisibleProgress', () => {
  assert.equal(computeCountdownFraction(90, 90), 0);
  assert.equal(computeCountdownFraction(45, 90), 0.5);
  assert.equal(computeCountdownFraction(0, 90), 1);
  assert.equal(computeCountdownFraction(90, 90, 0.012), 0.012);
  assert.equal(computeCountdownFraction(-5, 90), 1);
});

test('sampleSmoothCountdownProgress glides smoothly across 1000ms without jumping backward', () => {
  const tracker = createSmoothCountdownTracker({
    secondsRemaining: 50,
    spanSeconds: 100,
    active: true,
    nowMs: 1000,
  });

  assert.equal(sampleSmoothCountdownProgress(tracker, 1000), 0.5);
  const mid = sampleSmoothCountdownProgress(tracker, 1500);
  assert.ok(Math.abs(mid - 0.505) < 1e-9);
  const end = sampleSmoothCountdownProgress(tracker, 2000);
  assert.ok(Math.abs(end - 0.51) < 1e-9);
  // Clamps cleanly if tick arrives slightly late
  assert.ok(Math.abs(sampleSmoothCountdownProgress(tracker, 2250) - 0.51) < 1e-9);

  // Next tick fires slightly early (at 1960ms -> elapsed 960ms) — never snaps backward
  const earlyTracker = createSmoothCountdownTracker({
    secondsRemaining: 50,
    spanSeconds: 100,
    active: true,
    nowMs: 1000,
  });
  const beforeTick = sampleSmoothCountdownProgress(earlyTracker, 2000); // 0.51
  syncSmoothCountdownTracker(earlyTracker, {
    secondsRemaining: 49,
    spanSeconds: 100,
    active: true,
    nowMs: 2010,
  });
  const afterTick = sampleSmoothCountdownProgress(earlyTracker, 2010);
  assert.ok(afterTick >= beforeTick - 1e-9, `Expected monotonic progress: ${afterTick} >= ${beforeTick}`);
});

test('sampleSmoothCountdownProgress freezes when inactive or at 0 seconds', () => {
  const inactiveTracker = createSmoothCountdownTracker({
    secondsRemaining: 30,
    spanSeconds: 90,
    active: false,
    nowMs: 0,
  });
  const p0 = sampleSmoothCountdownProgress(inactiveTracker, 0);
  const pLater = sampleSmoothCountdownProgress(inactiveTracker, 5000);
  assert.equal(p0, pLater);

  const zeroTracker = createSmoothCountdownTracker({
    secondsRemaining: 0,
    spanSeconds: 90,
    active: true,
    nowMs: 0,
  });
  assert.equal(sampleSmoothCountdownProgress(zeroTracker, 500), 1);
});

test('syncSmoothCountdownTracker resets cleanly when jumping to a new countdown span', () => {
  const tracker = createSmoothCountdownTracker({
    secondsRemaining: 10,
    spanSeconds: 90,
    active: true,
    nowMs: 1000,
  });
  sampleSmoothCountdownProgress(tracker, 1500);
  syncSmoothCountdownTracker(tracker, {
    secondsRemaining: 30,
    spanSeconds: 30,
    active: true,
    nowMs: 2000,
  });
  assert.equal(sampleSmoothCountdownProgress(tracker, 2000), 0);
});

test('computeBreathingPulse stays strictly within [0, 1]', () => {
  for (let ms = 0; ms <= 5000; ms += 173) {
    const val = computeBreathingPulse(ms, 2600);
    assert.ok(val >= 0 && val <= 1, `Expected [0, 1], got ${val}`);
  }
});
