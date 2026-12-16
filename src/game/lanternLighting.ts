export type LanternSpriteKey =
  | 'fisherman_lantern_idle'
  | 'fisherman_lantern_interact'
  | 'fisherman_lantern_walk_1'
  | 'fisherman_lantern_walk_2'
  | 'fisherman_lantern_walk_3'
  | 'fisherman_lantern_walk_4';

export interface LanternBulbAnchor {
  /** Horizontal offset from feet-centered sprite midline as fraction of drawW (+right when facing right). */
  dxNorm: number;
  /** Vertical offset above sprite baseline as fraction of drawH. */
  dyFromBottomNorm: number;
}

/**
 * Exact pixel-measured glowing candle-core centroids inside each feet-centered
 * transparent hand-drawn dusk fisherman sprite PNG so dynamic illumination locks pixel-exact.
 */
export const LANTERN_SPRITE_ANCHORS: Record<LanternSpriteKey, LanternBulbAnchor> = {
  fisherman_lantern_idle: { dxNorm: 0.376, dyFromBottomNorm: 0.510 },
  fisherman_lantern_interact: { dxNorm: 0.278, dyFromBottomNorm: 0.370 },
  fisherman_lantern_walk_1: { dxNorm: 0.345, dyFromBottomNorm: 0.468 },
  fisherman_lantern_walk_2: { dxNorm: 0.373, dyFromBottomNorm: 0.456 },
  fisherman_lantern_walk_3: { dxNorm: 0.356, dyFromBottomNorm: 0.453 },
  fisherman_lantern_walk_4: { dxNorm: 0.281, dyFromBottomNorm: 0.421 },
};

export interface FishermanLanternInput {
  screenX: number;
  screenY: number;
  facing: -1 | 1;
  drawW: number;
  drawH: number;
  scale: number;
  liftY: number;
  bodyTilt?: number;
  isFishing: boolean;
  spriteKey?: string;
  time: number;
}

export interface FishermanLanternPose {
  /** 'sprite' = hand-drawn lantern baked seamlessly into character sprite; 'ground' = set down while fishing */
  mode: 'sprite' | 'ground';
  lanternX: number;
  lanternY: number;
  flicker: number;
  lightRadius: number;
}

export function isLanternSpriteKey(key?: string): key is LanternSpriteKey {
  return Boolean(key && key in LANTERN_SPRITE_ANCHORS);
}

/**
 * Computes the exact screen-space glowing bulb center & flickering illumination radius
 * for the fisherman's dusk paper lantern (pixel-locked to each hand-drawn lantern sprite,
 * or resting gently beside his feet while actively holding the fishing rod).
 */
export function computeFishermanLanternPose(
  input: FishermanLanternInput
): FishermanLanternPose {
  const {
    screenX: px,
    screenY: py,
    facing: dir,
    drawW,
    drawH,
    scale,
    liftY,
    bodyTilt = 0,
    isFishing,
    spriteKey,
    time,
  } = input;

  const s = scale * 1.12;
  const effW = drawW > 0 ? drawW : 46 * scale;
  const effH = drawH > 0 ? drawH : 56 * scale;

  // Organic warm candle flicker combining two incommensurate sine waves
  const flicker =
    0.965 + Math.sin(time * 6.8 + 0.4) * 0.032 + Math.sin(time * 13.7 + 1.9) * 0.018;

  if (isFishing) {
    const lanternX = px - dir * Math.max(12 * s, effW * 0.34);
    const lanternY = py - 5.5 * s;
    return {
      mode: 'ground',
      lanternX,
      lanternY,
      flicker,
      lightRadius: 158 * scale * flicker,
    };
  }

  const anchor: LanternBulbAnchor = isLanternSpriteKey(spriteKey)
    ? LANTERN_SPRITE_ANCHORS[spriteKey]
    : LANTERN_SPRITE_ANCHORS.fisherman_lantern_idle;

  // Local offset from character feet anchor (p.x, p.y - liftY) before bodyTilt rotation
  const localX = dir * anchor.dxNorm * effW;
  const localY = 2.5 * scale - anchor.dyFromBottomNorm * effH;

  const cosT = Math.cos(bodyTilt);
  const sinT = Math.sin(bodyTilt);
  const lanternX = px + localX * cosT - localY * sinT;
  const lanternY = py - liftY + localX * sinT + localY * cosT;

  return {
    mode: 'sprite',
    lanternX,
    lanternY,
    flicker,
    lightRadius: 178 * scale * flicker,
  };
}
