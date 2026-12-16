import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addDiscovery,
  clampCameraCenter,
  createInitialSimulationState,
  findHabitatAtPoint,
  hitTestWorld,
  recordCaughtFish,
  recordQuizSolved,
  reelInFisherman,
  screenToWorld,
  setCameraFocus,
  startFishingInHabitat,
  stepSimulation,
  triggerAnimalReaction,
  worldToScreen,
} from './simulation';
import { FISH_SPECIES, HABITATS, LAND_ANIMALS } from './worldData';
import { createDefaultProgress } from './gameplay';
import type { SavedProgress } from './types';

const VIEWPORT = { width: 1440, height: 900 };

test('screenToWorld and worldToScreen are exact inverses across zoom levels', () => {
  const state = createInitialSimulationState();
  setCameraFocus(state.camera, 0.35, 0.31, 2.1, VIEWPORT);
  state.camera.centerX = state.camera.targetCenterX;
  state.camera.centerY = state.camera.targetCenterY;
  state.camera.zoom = state.camera.targetZoom;

  const original = { x: 0.42, y: 0.51 };
  const screen = worldToScreen(original.x, original.y, state.camera, VIEWPORT);
  const back = screenToWorld(screen.x, screen.y, state.camera, VIEWPORT);

  assert.ok(Math.abs(back.x - original.x) < 1e-6);
  assert.ok(Math.abs(back.y - original.y) < 1e-6);
});

test('clampCameraCenter keeps viewport inside world bounds', () => {
  const clamped = clampCameraCenter(-0.5, 1.8, 2.0, VIEWPORT);
  assert.ok(clamped.x >= 0.2 && clamped.x <= 0.8);
  assert.ok(clamped.y >= 0.2 && clamped.y <= 0.8);
});

test('all 5 water habitats contain species and resolve accurately via findHabitatAtPoint', () => {
  assert.equal(HABITATS.length, 5);
  assert.equal(FISH_SPECIES.length, 10);
  assert.equal(LAND_ANIMALS.length, 6);

  assert.equal(findHabitatAtPoint({ x: 0.34, y: 0.29 }), 'lake');
  assert.equal(findHabitatAtPoint({ x: 0.47, y: 0.46 }), 'stream');
  assert.equal(findHabitatAtPoint({ x: 0.33, y: 0.72 }), 'estuary');
  assert.equal(findHabitatAtPoint({ x: 0.81, y: 0.46 }), 'coral');
  assert.equal(findHabitatAtPoint({ x: 0.85, y: 0.84 }), 'ocean');
});

test('hitTestWorld detects fisherman, land animals, and swimming fish accurately', () => {
  const state = createInitialSimulationState();

  const hitFisherman = hitTestWorld(state, {
    x: state.fisherman.x,
    y: state.fisherman.y - 0.01,
  });
  assert.deepEqual(hitFisherman, { type: 'fisherman', id: 'fisherman' });

  const egret = state.animals.find((a) => a.kind === 'egret')!;
  const hitEgret = hitTestWorld(state, { x: egret.x, y: egret.y - 0.005 });
  assert.deepEqual(hitEgret, { type: 'animal', id: egret.id });

  const koi = state.fishes[0];
  const hitKoi = hitTestWorld(state, { x: koi.x, y: koi.y });
  assert.deepEqual(hitKoi, { type: 'fish', id: koi.instanceId });

  const hitBottle = hitTestWorld(state, { x: state.bottle.x, y: state.bottle.y });
  assert.deepEqual(hitBottle, { type: 'bottle', id: state.bottle.id });
});

test('triggerAnimalReaction activates reaction timer, speech bubble, and ripple/particles', () => {
  const state = createInitialSimulationState();
  const egret = triggerAnimalReaction(state, 'animal_egret');
  assert.ok(egret);
  assert.ok(egret.reactTimer > 1.0);
  assert.ok(egret.speechText && egret.speechText.length > 0);
  assert.ok(state.ripples.some((r) => r.active));
});

test('fishing state machine progresses cast -> waiting -> biting -> caught species in chosen habitat', () => {
  const state = createInitialSimulationState();
  startFishingInHabitat(state, 'coral', 0.2);
  assert.equal(state.fisherman.phase, 'casting');
  assert.equal(state.fisherman.habitatId, 'coral');

  // Step through casting animation (~0.6s)
  let castLanded = false;
  for (let i = 0; i < 20; i++) {
    const ev = stepSimulation(state, 0.04, VIEWPORT, false);
    if (ev.castLanded) castLanded = true;
  }
  assert.equal(castLanded, true);
  assert.equal(state.fisherman.phase, 'waiting');

  // Step through waiting until bite triggers
  let biteTriggered = false;
  for (let i = 0; i < 120; i++) {
    const ev = stepSimulation(state, 0.04, VIEWPORT, false);
    if (ev.biteTriggered) {
      biteTriggered = true;
      break;
    }
  }
  assert.equal(biteTriggered, true);
  assert.equal(state.fisherman.phase, 'biting');

  // Reel in fish from coral habitat
  const caught = reelInFisherman(state, 0.5);
  assert.ok(caught);
  assert.equal(caught.habitatId, 'coral');
  assert.ok(caught.speciesId === 'clownfish' || caught.speciesId === 'bluetang');
  assert.equal(state.fisherman.phase, 'reeling');
});

test('progress helpers deduplicate discoveries and solved quizzes', () => {
  let progress: SavedProgress = createDefaultProgress();
  progress = addDiscovery(progress, 'koi');
  progress = addDiscovery(progress, 'koi');
  assert.deepEqual(progress.discoveredIds, ['koi']);

  progress = recordQuizSolved(progress, 'lake');
  progress = recordQuizSolved(progress, 'lake');
  assert.deepEqual(progress.solvedQuizzes, ['lake']);

  progress = recordCaughtFish(progress, {
    id: 'catch_test_1',
    speciesId: 'trout',
    name: '虹鳟鱼',
    habitatId: 'stream',
    lengthCm: 36,
    caughtAt: 1000,
  });
  assert.ok(progress.discoveredIds.includes('trout'));
  assert.equal(progress.caughtFish.length, 1);
});
