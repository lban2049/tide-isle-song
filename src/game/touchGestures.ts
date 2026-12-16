import type { CameraState, Vec2 } from './types';
import {
  clampCameraCenter,
  computeFittedLayout,
  MAX_ZOOM,
  MIN_ZOOM,
  screenToWorld,
  type ViewportRect,
} from './simulation';

export const TOUCH_TAP_SLOP_PX = 11;
export const MOUSE_TAP_SLOP_PX = 6;
export const TOUCH_HIT_SCALE = 1.38;
export const MOUSE_HIT_SCALE = 1.0;

export type PointerInputKind = 'mouse' | 'touch' | 'pen' | string;

/**
 * Returns the maximum screen-pixel movement still considered a tap rather than a pan drag.
 * Touchscreens naturally exhibit slight fingertip roll on press/release.
 */
export function getTapSlopPx(pointerType: PointerInputKind): number {
  return pointerType === 'mouse' ? MOUSE_TAP_SLOP_PX : TOUCH_TAP_SLOP_PX;
}

/**
 * Determines whether a pointer gesture stayed within tap tolerance.
 */
export function isTapMovement(
  dxScreen: number,
  dyScreen: number,
  pointerType: PointerInputKind
): boolean {
  return Math.hypot(dxScreen, dyScreen) <= getTapSlopPx(pointerType);
}

/**
 * Returns a generous hit-test multiplier for coarse touch pointers while keeping mouse precision exact.
 */
export function getHitTestScale(pointerType: PointerInputKind): number {
  return pointerType === 'mouse' ? MOUSE_HIT_SCALE : TOUCH_HIT_SCALE;
}

export interface PinchCameraResult {
  centerX: number;
  centerY: number;
  zoom: number;
}

/**
 * Pure two-finger pinch-to-zoom + midpoint pan solver.
 * Anchors the world coordinate beneath the previous finger midpoint so it tracks smoothly
 * beneath the updated finger midpoint as zoom changes, clamped to world & zoom bounds.
 */
export function computePinchCameraUpdate(
  camera: CameraState,
  prevP1: Vec2,
  prevP2: Vec2,
  nextP1: Vec2,
  nextP2: Vec2,
  viewport: ViewportRect
): PinchCameraResult {
  const prevDist = Math.hypot(prevP2.x - prevP1.x, prevP2.y - prevP1.y);
  const nextDist = Math.hypot(nextP2.x - nextP1.x, nextP2.y - nextP1.y);

  const prevMid: Vec2 = {
    x: (prevP1.x + prevP2.x) / 2,
    y: (prevP1.y + prevP2.y) / 2,
  };
  const nextMid: Vec2 = {
    x: (nextP1.x + nextP2.x) / 2,
    y: (nextP1.y + nextP2.y) / 2,
  };

  // Avoid extreme jumps if two pointers start nearly on top of each other
  const safePrevDist = Math.max(16, prevDist);
  const safeNextDist = Math.max(16, nextDist);
  const scaleFactor = safeNextDist / safePrevDist;
  const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, camera.zoom * scaleFactor));

  const worldAnchor = screenToWorld(prevMid.x, prevMid.y, camera, viewport);
  const layout = computeFittedLayout(viewport);
  const rawCenterX =
    worldAnchor.x - (nextMid.x - viewport.width / 2) / (layout.drawWidth * nextZoom);
  const rawCenterY =
    worldAnchor.y - (nextMid.y - viewport.height / 2) / (layout.drawHeight * nextZoom);

  const clamped = clampCameraCenter(rawCenterX, rawCenterY, nextZoom, viewport);
  return {
    centerX: clamped.x,
    centerY: clamped.y,
    zoom: nextZoom,
  };
}

/**
 * Checks whether a projected habitat pin lies cleanly inside the unobstructed viewport area,
 * preventing clipped or HUD-overlapping pins on narrow portrait mobile screens.
 */
export function isPinInsideSafeViewport(pos: Vec2, viewport: ViewportRect): boolean {
  const marginX = viewport.width < 640 ? 44 : 28;
  const topMargin = viewport.width < 640 ? 64 : 74;
  const bottomMargin = viewport.width < 640 ? 84 : 80;
  return (
    pos.x >= marginX &&
    pos.x <= viewport.width - marginX &&
    pos.y >= topMargin &&
    pos.y <= viewport.height - bottomMargin
  );
}

/**
 * On landscape/desktop viewports, overview centers cleanly on (0.5, 0.5).
 * On narrow portrait mobile viewports (width < height), gently biases horizontal focus
 * toward the fisherman's current position so the player character is immediately visible on screen.
 */
export function getOverviewFocusForViewport(
  viewport: ViewportRect,
  fishermanPos: Vec2
): { centerX: number; centerY: number; zoom: number } {
  if (viewport.width >= viewport.height) {
    return { centerX: 0.5, centerY: 0.5, zoom: 1.0 };
  }
  const clamped = clampCameraCenter(
    fishermanPos.x - 0.04,
    0.52,
    1.0,
    viewport
  );
  return { centerX: clamped.x, centerY: clamped.y, zoom: 1.0 };
}
