import test from 'node:test';
import assert from 'node:assert/strict';
import {
  THEME5_MOON_CLEARANCE_PX,
  THEME5_STARFIELD_PIVOT,
  THEME5_STARFIELD_RINGS,
} from './theme5Starfield';

test('Theme-5 orbital starfield rings have valid monotonic periods, balanced sky coverage, and safe moon clearance', () => {
  assert.equal(THEME5_STARFIELD_RINGS.length, 3);
  assert.equal(THEME5_STARFIELD_PIVOT.x, 474);
  assert.equal(THEME5_STARFIELD_PIVOT.y, 56);

  let prevPeriod = 0;
  let totalStars = 0;

  for (const ring of THEME5_STARFIELD_RINGS) {
    assert.ok(ring.periodSec > prevPeriod, `Ring ${ring.id} period must increase outward`);
    prevPeriod = ring.periodSec;
    assert.ok(ring.stars.length >= 10, `Ring ${ring.id} must populate at least 10 stars`);

    // Verify all 4 quadrants around the celestial pole are populated so revolving sky has no gaps
    const quadrants = new Set<string>();
    for (const star of ring.stars) {
      totalStars += 1;
      assert.ok(
        star.orbitRadius >= THEME5_MOON_CLEARANCE_PX,
        `Star orbitRadius (${star.orbitRadius}) must clear the crescent moon`
      );
      assert.ok(
        star.orbitRadius <= ring.boundRadius,
        `Star orbitRadius (${star.orbitRadius}) must fit inside ring boundRadius (${ring.boundRadius})`
      );
      // Also check clearance relative to the actual night crescent moon center (474, 48)
      const moonOffsetY = 48 - THEME5_STARFIELD_PIVOT.y;
      const distFromMoon = Math.hypot(star.x, star.y - moonOffsetY);
      assert.ok(
        distFromMoon >= 36,
        `Star (${star.x}, ${star.y}) must stay clear of the crescent moon (dist=${distFromMoon.toFixed(1)})`
      );
      assert.ok(star.opacity > 0 && star.opacity <= 1);
      assert.ok(star.r >= 0.8 && star.r <= 2.0);
      quadrants.add(`${star.x >= 0 ? 'R' : 'L'}${star.y >= 0 ? 'B' : 'T'}`);
    }
    assert.equal(quadrants.size, 4, `Ring ${ring.id} must cover all 4 orbital quadrants`);
  }

  assert.ok(totalStars >= 40, 'Full starfield should contain rich multi-shell orbital stars');
});
