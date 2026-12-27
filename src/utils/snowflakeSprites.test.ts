import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildSnowflakeGeometry,
  resolveSnowParticleKind,
  resolveSnowflakeRotationIndex,
  SNOWFLAKE_ROTATION_STEPS,
  SNOWFLAKE_SYMMETRY_DEG,
  type SnowflakeVariant,
} from './snowflakeSprites';

describe('Crystalline Snowflake Geometry & Zero-Lag Sprite Bank', () => {
  it('generates 6-fold symmetric crystalline geometry with primary arms and branches for all 3 variants', () => {
    for (const variant of [0, 1, 2] as SnowflakeVariant[]) {
      const segs = buildSnowflakeGeometry(variant);
      const primaryArms = segs.filter((s) => s.x1 === 0 && s.y1 === 0 && s.weight === 1.0);
      assert.equal(primaryArms.length, 6, `variant ${variant} must have 6 hexagonal crystal arms`);
      assert.ok(segs.length >= 30, `variant ${variant} must include delicate crystal branches`);

      for (const seg of segs) {
        const r1 = Math.hypot(seg.x1, seg.y1);
        const r2 = Math.hypot(seg.x2, seg.y2);
        assert.ok(r1 <= 1.05 && r2 <= 1.15, `segment endpoints stay cleanly inside unit sprite bounds (${r1}, ${r2})`);
      }
    }
  });

  it('wraps continuous rotation angles cleanly across 60-degree symmetry buckets', () => {
    assert.equal(resolveSnowflakeRotationIndex(0), 0);
    assert.equal(resolveSnowflakeRotationIndex(SNOWFLAKE_SYMMETRY_DEG), 0);
    assert.equal(resolveSnowflakeRotationIndex(-1), SNOWFLAKE_ROTATION_STEPS - 1);
    assert.equal(resolveSnowflakeRotationIndex(30), Math.floor(SNOWFLAKE_ROTATION_STEPS / 2));

    for (let deg = -180; deg <= 360; deg += 7) {
      const idx = resolveSnowflakeRotationIndex(deg);
      assert.ok(idx >= 0 && idx < SNOWFLAKE_ROTATION_STEPS, `angle ${deg} mapped to valid bucket ${idx}`);
    }
  });

  it('mixes crystalline snowflakes and soft powdery snow dots in a balanced depth-of-field ratio', () => {
    let flakeCount = 0;
    let dotCount = 0;
    for (let i = 0; i < 80; i++) {
      if (resolveSnowParticleKind(i) === 'flake') flakeCount++;
      else dotCount++;
    }
    assert.equal(flakeCount, 32, '40% of snow particles should be detailed 6-pointed snowflakes');
    assert.equal(dotCount, 48, '60% of snow particles should be soft powdery snow dots');
  });

  it('wires pre-rendered mixed snowflakes + snow dots into both atmospheric snowfall and card landing overlays without per-frame ctx.rotate', () => {
    const packSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/MasjidThemePack.tsx'),
      'utf8'
    );
    const cardOverlaySrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/WeatherCardInteractionOverlay.tsx'),
      'utf8'
    );

    assert.match(packSrc, /buildSnowflakeSpriteBank/);
    assert.match(packSrc, /buildSnowDotSprite/);
    assert.match(packSrc, /resolveSnowParticleKind/);
    assert.match(packSrc, /resolveSnowflakeRotationIndex/);
    const snowCaseMatch = packSrc.match(/case 'snow':\s*\{[\s\S]*?break;\s*\}/);
    assert.ok(snowCaseMatch, 'snow render branch must exist');
    assert.match(snowCaseMatch[0], /snowDotSprite/);
    assert.doesNotMatch(snowCaseMatch[0], /ctx\.rotate\(/, 'snow render loop must blit pre-rotated sprites with zero ctx.rotate()');

    assert.match(cardOverlaySrc, /buildLandingSnowflakeSprites/);
  });
});
