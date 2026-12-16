import test from 'node:test';
import assert from 'node:assert/strict';
import { computeFishermanLanternPose, LANTERN_SPRITE_ANCHORS } from './lanternLighting.ts';

test('sprite-anchored dusk lantern tracks glowing paper bulb accurately for left/right facing and walk/interact frames', () => {
  const base = {
    screenX: 400,
    screenY: 300,
    drawW: 48,
    drawH: 56,
    scale: 1.2,
    liftY: 0,
    bodyTilt: 0,
    isFishing: false,
    time: 1.0,
  };

  const rightIdle = computeFishermanLanternPose({
    ...base,
    facing: 1,
    spriteKey: 'fisherman_lantern_idle',
  });
  const leftIdle = computeFishermanLanternPose({
    ...base,
    facing: -1,
    spriteKey: 'fisherman_lantern_idle',
  });

  assert.equal(rightIdle.mode, 'sprite');
  assert.ok(rightIdle.lanternX > base.screenX, 'right-facing lantern bulb should be in front (+X)');
  assert.ok(leftIdle.lanternX < base.screenX, 'left-facing lantern bulb should mirror symmetrically (-X)');
  assert.ok(
    Math.abs((rightIdle.lanternX - base.screenX) + (leftIdle.lanternX - base.screenX)) < 1e-6,
    'left and right lantern bulb X offsets should be exact mirror images'
  );

  // Greeting/interact pose holds the lantern noticeably lower than upright idle pose
  const interactPose = computeFishermanLanternPose({
    ...base,
    facing: 1,
    spriteKey: 'fisherman_lantern_interact',
  });
  assert.ok(
    interactPose.lanternY > rightIdle.lanternY,
    'interact pose lowers lantern gently toward nearby animals'
  );

  // Every lantern sprite anchor lies safely inside the sprite bounds
  for (const [key, anchor] of Object.entries(LANTERN_SPRITE_ANCHORS)) {
    assert.ok(anchor.dxNorm > 0.15 && anchor.dxNorm < 0.48, `${key} dxNorm in range`);
    assert.ok(anchor.dyFromBottomNorm > 0.25 && anchor.dyFromBottomNorm < 0.65, `${key} dyFromBottomNorm in range`);
  }
  assert.ok(rightIdle.lightRadius > 150, 'lantern light radius should generously illuminate surroundings');
});

test('fishing mode places dusk lantern gently on the ground behind the rod hand', () => {
  const groundPose = computeFishermanLanternPose({
    screenX: 500,
    screenY: 360,
    facing: 1,
    drawW: 32,
    drawH: 56,
    scale: 1.0,
    liftY: 0,
    isFishing: true,
    time: 2.0,
  });

  assert.equal(groundPose.mode, 'ground');
  assert.ok(groundPose.lanternX < 500, 'ground lantern rests behind right-facing rod hand');
  assert.ok(
    Math.abs(groundPose.lanternY - 360) < 12,
    'ground lantern sits right beside the fisherman feet'
  );
  assert.ok(groundPose.flicker > 0.85 && groundPose.flicker < 1.15);
});
