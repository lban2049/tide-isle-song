import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computePinchCameraUpdate,
  getHitTestScale,
  getOverviewFocusForViewport,
  getTapSlopPx,
  isPinInsideSafeViewport,
  isTapMovement,
  MOUSE_HIT_SCALE,
  TOUCH_HIT_SCALE,
} from './touchGestures';
import { MAX_ZOOM, MIN_ZOOM, screenToWorld, worldToScreen } from './simulation';
import type { CameraState } from './types';

test('touch pointers allow wider tap slop and hit-test scale than mouse pointers', () => {
  assert.ok(getTapSlopPx('touch') > getTapSlopPx('mouse'));
  assert.equal(isTapMovement(8, 4, 'touch'), true);
  assert.equal(isTapMovement(8, 4, 'mouse'), false);
  assert.equal(isTapMovement(16, 0, 'touch'), false);

  assert.equal(getHitTestScale('touch'), TOUCH_HIT_SCALE);
  assert.equal(getHitTestScale('mouse'), MOUSE_HIT_SCALE);
  assert.ok(getHitTestScale('touch') > 1.25);
});

test('two-finger pinch zooms in and keeps world point anchored under pinch midpoint', () => {
  const viewport = { width: 390, height: 844 };
  const camera: CameraState = {
    centerX: 0.5,
    centerY: 0.5,
    zoom: 1.2,
    targetCenterX: 0.5,
    targetCenterY: 0.5,
    targetZoom: 1.2,
  };

  const prevP1 = { x: 145, y: 380 };
  const prevP2 = { x: 245, y: 380 };
  const nextP1 = { x: 120, y: 380 };
  const nextP2 = { x: 270, y: 380 };

  const worldBefore = screenToWorld(195, 380, camera, viewport);
  const updated = computePinchCameraUpdate(camera, prevP1, prevP2, nextP1, nextP2, viewport);

  assert.ok(updated.zoom > camera.zoom, 'expanding fingers should zoom in');
  assert.ok(Math.abs(updated.zoom - 1.8) < 0.01);

  const nextCam: CameraState = {
    ...camera,
    centerX: updated.centerX,
    centerY: updated.centerY,
    zoom: updated.zoom,
  };
  const screenAfter = worldToScreen(worldBefore.x, worldBefore.y, nextCam, viewport);
  assert.ok(Math.abs(screenAfter.x - 195) < 1.5, 'anchored world X stays under midpoint');
  assert.ok(Math.abs(screenAfter.y - 380) < 1.5, 'anchored world Y stays under midpoint');
});

test('two-finger pinch clamps zoom within MIN_ZOOM and MAX_ZOOM', () => {
  const viewport = { width: 390, height: 844 };
  const zoomedOutCam: CameraState = {
    centerX: 0.5,
    centerY: 0.5,
    zoom: 1.05,
    targetCenterX: 0.5,
    targetCenterY: 0.5,
    targetZoom: 1.05,
  };
  const outRes = computePinchCameraUpdate(
    zoomedOutCam,
    { x: 100, y: 400 },
    { x: 300, y: 400 },
    { x: 180, y: 400 },
    { x: 220, y: 400 },
    viewport
  );
  assert.equal(outRes.zoom, MIN_ZOOM);

  const zoomedInCam: CameraState = {
    centerX: 0.5,
    centerY: 0.5,
    zoom: 2.5,
    targetCenterX: 0.5,
    targetCenterY: 0.5,
    targetZoom: 2.5,
  };
  const inRes = computePinchCameraUpdate(
    zoomedInCam,
    { x: 160, y: 400 },
    { x: 230, y: 400 },
    { x: 60, y: 400 },
    { x: 330, y: 400 },
    viewport
  );
  assert.equal(inRes.zoom, MAX_ZOOM);
});

test('safe viewport pin check hides edge-clipped and HUD-overlapping pins on mobile', () => {
  const mobile = { width: 390, height: 844 };
  assert.equal(isPinInsideSafeViewport({ x: 195, y: 420 }, mobile), true);
  assert.equal(isPinInsideSafeViewport({ x: 12, y: 420 }, mobile), false);
  assert.equal(isPinInsideSafeViewport({ x: 380, y: 420 }, mobile), false);
  assert.equal(isPinInsideSafeViewport({ x: 195, y: 36 }, mobile), false);
  assert.equal(isPinInsideSafeViewport({ x: 195, y: 800 }, mobile), false);
});

test('portrait overview focus frames the fisherman onscreen while desktop centers on 0.5, 0.5', () => {
  const desktopFocus = getOverviewFocusForViewport({ width: 1440, height: 900 }, { x: 0.7, y: 0.67 });
  assert.equal(desktopFocus.centerX, 0.5);
  assert.equal(desktopFocus.centerY, 0.5);

  const mobileVp = { width: 390, height: 844 };
  const fishermanPos = { x: 0.7, y: 0.67 };
  const mobileFocus = getOverviewFocusForViewport(mobileVp, fishermanPos);
  const cam: CameraState = {
    centerX: mobileFocus.centerX,
    centerY: mobileFocus.centerY,
    zoom: mobileFocus.zoom,
    targetCenterX: mobileFocus.centerX,
    targetCenterY: mobileFocus.centerY,
    targetZoom: mobileFocus.zoom,
  };
  const projected = worldToScreen(fishermanPos.x, fishermanPos.y, cam, mobileVp);
  assert.ok(projected.x > 40 && projected.x < mobileVp.width - 40, 'fisherman visible horizontally on portrait mobile');
  assert.ok(projected.y > 80 && projected.y < mobileVp.height - 90, 'fisherman visible vertically on portrait mobile');
});
