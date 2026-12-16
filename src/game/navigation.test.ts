import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampToWalkableLand,
  computeWalkPath,
  findNearestHabitatToPoint,
  getAnimalStandSpot,
  isWalkableLand,
  stepKeyboardMove,
  worldDist,
} from './navigation.ts';
import { HABITATS, LAND_ANIMALS } from './worldData.ts';

test('walkable land geometry includes pier, wooden bridge, all fishing spots, and excludes water bodies', () => {
  // Bridge center & Pier stand must be walkable
  assert.equal(isWalkableLand({ x: 0.486, y: 0.482 }), true, 'wooden bridge should be walkable');
  assert.equal(isWalkableLand({ x: 0.692, y: 0.704 }), true, 'wooden pier should be walkable');

  // Every habitat's fisherman stand spot must be walkable
  for (const h of HABITATS) {
    assert.equal(
      isWalkableLand(h.fishermanStandPos),
      true,
      `fishermanStandPos for ${h.id} should be on walkable land`
    );
  }

  // Open ocean & lake interior & estuary center must NOT be walkable
  assert.equal(isWalkableLand({ x: 0.08, y: 0.50 }), false, 'west deep sea is water');
  assert.equal(isWalkableLand({ x: 0.90, y: 0.80 }), false, 'east deep sea is water');
  assert.equal(isWalkableLand({ x: 0.34, y: 0.29 }), false, 'emerald lake center is water');
  assert.equal(isWalkableLand({ x: 0.34, y: 0.72 }), false, 'estuary center is water');
});

test('every land animal has a walkable dry-land adjacent standing spot right next to it', () => {
  for (const a of LAND_ANIMALS) {
    const spot = getAnimalStandSpot(a.id);
    assert.equal(
      isWalkableLand(spot.pos),
      true,
      `stand spot for ${a.id} must be walkable land`
    );
    const d = worldDist(spot.pos, a.homePos);
    assert.ok(d > 0.02 && d < 0.11, `stand spot for ${a.id} should be comfortably beside it (got ${d})`);
  }
});

test('computeWalkPath routes across the wooden bridge when walking between east meadow and west lake/estuary', () => {
  const fromMeadow = { x: 0.60, y: 0.52 };
  const toLake = { x: 0.336, y: 0.366 };
  const path = computeWalkPath(fromMeadow, toLake);
  assert.ok(path.length >= 2, 'cross-stream path should include bridge waypoints');
  const passesNearBridge = path.some((pt) => worldDist(pt, { x: 0.486, y: 0.482 }) < 0.09);
  assert.equal(passesNearBridge, true, 'path from east meadow to emerald lake should cross the wooden bridge');
  const last = path[path.length - 1];
  assert.ok(worldDist(last, toLake) < 0.005, 'path should end at destination');
});

test('clampToWalkableLand snaps water clicks to nearby shore and stepKeyboardMove glides safely on land', () => {
  const snapped = clampToWalkableLand({ x: 0.88, y: 0.52 });
  assert.equal(isWalkableLand(snapped), true);

  const start = { x: 0.60, y: 0.52 };
  const res = stepKeyboardMove(start, 1, 0, 0.2);
  assert.equal(res.moved, true);
  assert.ok(res.nextPos.x > start.x);
  assert.equal(isWalkableLand(res.nextPos), true);
});

test('findNearestHabitatToPoint resolves the closest water habitat for every island area and animal', () => {
  // Each habitat's own fishing spot maps back to itself
  for (const h of HABITATS) {
    assert.equal(
      findNearestHabitatToPoint(h.fishermanStandPos),
      h.id,
      `stand pos for ${h.id} should map to ${h.id}`
    );
  }

  // Roaming next to each animal should target the adjacent water body, NOT always ocean
  assert.equal(findNearestHabitatToPoint(getAnimalStandSpot('animal_frog').pos), 'lake');
  assert.equal(findNearestHabitatToPoint(getAnimalStandSpot('animal_deer').pos), 'stream');
  assert.equal(findNearestHabitatToPoint(getAnimalStandSpot('animal_egret').pos), 'estuary');
  assert.equal(findNearestHabitatToPoint(getAnimalStandSpot('animal_crab').pos), 'coral');
  assert.equal(findNearestHabitatToPoint(getAnimalStandSpot('animal_cat').pos), 'ocean');

  // Standing on wooden bridge or north coral beach
  assert.equal(findNearestHabitatToPoint({ x: 0.486, y: 0.482 }), 'stream');
  assert.equal(findNearestHabitatToPoint({ x: 0.692, y: 0.395 }), 'coral');
});

