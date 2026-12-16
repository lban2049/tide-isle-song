import type {
  FishInstance,
  FishermanState,
  LandAnimalState,
  TimeOfDay,
  WorldSimulationState,
} from './types';
import { computeFittedLayout, worldToScreen, type ViewportRect } from './simulation';
import { DUSK_LANTERNS, getHabitatById, getLandAnimalById, getSpeciesById } from './worldData';
import {
  getAnimalSpriteKey,
  getFishSpriteKey,
  SPRITE_META,
  type SpriteMap,
} from './spriteStore';
import { computeFishermanLanternPose, type FishermanLanternPose } from './lanternLighting';

const INK = '#241d17';

// Reusable half-res offscreen light mask for smooth 60fps dusk darkness cutouts (zero per-frame GC)
let duskMaskCanvas: HTMLCanvasElement | null = null;
let duskMaskCtx: CanvasRenderingContext2D | null = null;

function getDuskMaskContext(width: number, height: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} | null {
  if (typeof document === 'undefined') return null;
  const targetW = Math.max(2, Math.round(width * 0.5));
  const targetH = Math.max(2, Math.round(height * 0.5));
  if (!duskMaskCanvas) {
    duskMaskCanvas = document.createElement('canvas');
    duskMaskCtx = duskMaskCanvas.getContext('2d');
  }
  if (!duskMaskCanvas || !duskMaskCtx) return null;
  if (duskMaskCanvas.width !== targetW || duskMaskCanvas.height !== targetH) {
    duskMaskCanvas.width = targetW;
    duskMaskCanvas.height = targetH;
  }
  return { canvas: duskMaskCanvas, ctx: duskMaskCtx };
}

export interface RenderOptions {
  viewport: ViewportRect;
  dpr: number;
  islandImage: HTMLImageElement | null;
  sprites?: SpriteMap;
  timeOfDay: TimeOfDay;
}

export function renderIslandScene(
  ctx: CanvasRenderingContext2D,
  state: WorldSimulationState,
  opts: RenderOptions
): void {
  const { viewport, dpr, islandImage, sprites, timeOfDay } = opts;
  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.imageSmoothingEnabled = true;

  // Ocean fallback background matching the artwork perimeter
  ctx.fillStyle = timeOfDay === 'dusk' ? '#0e2d3b' : '#146273';
  ctx.fillRect(0, 0, viewport.width, viewport.height);

  const layout = computeFittedLayout(viewport);
  const scale = layout.baseScale * state.camera.zoom;
  const topLeft = worldToScreen(0, 0, state.camera, viewport);
  const drawW = layout.drawWidth * state.camera.zoom;
  const drawH = layout.drawHeight * state.camera.zoom;

  // 1. Master hand-drawn 2.5D island diorama map (viewport-cropped for fast zoomed rendering)
  if (islandImage && islandImage.complete && islandImage.naturalWidth > 0) {
    const u0 = Math.max(0, (0 - topLeft.x) / drawW);
    const v0 = Math.max(0, (0 - topLeft.y) / drawH);
    const u1 = Math.min(1, (viewport.width - topLeft.x) / drawW);
    const v1 = Math.min(1, (viewport.height - topLeft.y) / drawH);
    if (u1 > u0 && v1 > v0) {
      const sx = u0 * islandImage.naturalWidth;
      const sy = v0 * islandImage.naturalHeight;
      const sw = (u1 - u0) * islandImage.naturalWidth;
      const sh = (v1 - v0) * islandImage.naturalHeight;
      const dx = topLeft.x + u0 * drawW;
      const dy = topLeft.y + v0 * drawH;
      const dw = (u1 - u0) * drawW;
      const dh = (v1 - v0) * drawH;
      ctx.drawImage(islandImage, sx, sy, sw, sh, dx, dy, dw, dh);
    }
  }

  // 2. Subtle animated stream current streaks & ocean shimmer
  drawAnimatedWaterDetails(ctx, state, viewport, scale);

  // 3. Pooled expanding water ripples + Egret Fish-King golden shimmer beacon
  drawWaterRipples(ctx, state, viewport, scale);
  if (state.buffs.egretKingHabitat) {
    drawEgretKingBeacon(ctx, state, viewport, scale);
  }

  // 3b. Floating interactive glass Drift Bottle on the sea
  if (state.bottle.active) {
    const bottleHovered = state.hoveredEntity?.type === 'bottle';
    drawDriftBottle(ctx, state, viewport, scale, bottleHovered);
  }

  // 4. Swimming multi-habitat fish (underwater shadow + hand-drawn PNG sprites)
  for (const fish of state.fishes) {
    const isHovered =
      state.hoveredEntity?.type === 'fish' && state.hoveredEntity.id === fish.instanceId;
    drawFish(ctx, fish, state.time, state.camera, viewport, scale, isHovered, sprites);
  }

  // 4b. Soft fading ground destination ring when clicking to walk on land
  if (state.fisherman.walkMarker) {
    drawWalkMarker(ctx, state, viewport, scale);
  }

  // 5 & 6. Land animals + Little Fisherman sorted together by Y depth for natural 2.5D overlap
  const fishermanHovered = state.hoveredEntity?.type === 'fisherman';
  const depthActors: Array<
    { kind: 'animal'; y: number; animal: LandAnimalState } | { kind: 'fisherman'; y: number }
  > = state.animals.map((animal) => ({ kind: 'animal', y: animal.y, animal }));
  depthActors.push({ kind: 'fisherman', y: state.fisherman.y });
  depthActors.sort((a, b) => a.y - b.y);

  let fishermanLantern: FishermanLanternPose | null = null;
  for (const actor of depthActors) {
    if (actor.kind === 'animal') {
      const isHovered =
        state.hoveredEntity?.type === 'animal' && state.hoveredEntity.id === actor.animal.id;
      drawLandAnimal(ctx, actor.animal, state.time, state.camera, viewport, scale, isHovered, sprites);
    } else {
      fishermanLantern = drawFisherman(
        ctx,
        state.fisherman,
        state.time,
        state.camera,
        viewport,
        scale,
        fishermanHovered,
        timeOfDay,
        sprites
      );
    }
  }

  // 7. Transient splash / heart / sparkle particles
  drawTransientParticles(ctx, state, viewport, scale);

  // 8. Dusk / Lantern atmospheric lighting pass + dynamic handheld lantern glow + drifting fireflies
  if (timeOfDay === 'dusk') {
    drawDuskAtmosphere(ctx, state, viewport, scale, fishermanLantern);
  }

  // 9. World-space crisp speech bubbles & subtle hover nameplate
  drawSpeechBubbles(ctx, state, viewport, scale);
  drawHoverNameplate(ctx, state, viewport);

  ctx.restore();
}

function drawAnimatedWaterDetails(
  ctx: CanvasRenderingContext2D,
  state: WorldSimulationState,
  viewport: ViewportRect,
  scale: number
): void {
  ctx.save();
  ctx.lineCap = 'round';

  // Animated cascading water streaks down the mountain stream
  const streamPoints: [number, number, number, number][] = [
    [0.422, 0.362, 0.436, 0.388],
    [0.455, 0.402, 0.482, 0.422],
    [0.492, 0.442, 0.496, 0.464],
    [0.458, 0.522, 0.432, 0.545],
    [0.412, 0.562, 0.386, 0.592],
    [0.376, 0.602, 0.372, 0.632],
  ];

  for (let i = 0; i < streamPoints.length; i++) {
    const [x1, y1, x2, y2] = streamPoints[i];
    const t = (state.time * 0.9 + i * 0.27) % 1;
    const px = x1 + (x2 - x1) * t;
    const py = y1 + (y2 - y1) * t;
    const p1 = worldToScreen(px, py, state.camera, viewport);
    const p2 = worldToScreen(
      px + (x2 - x1) * 0.35,
      py + (y2 - y1) * 0.35,
      state.camera,
      viewport
    );
    const alpha = Math.sin(t * Math.PI) * 0.55;
    ctx.strokeStyle = `rgba(240, 252, 255, ${alpha.toFixed(3)})`;
    ctx.lineWidth = Math.max(1.2, 1.8 * scale);
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
  }

  // Gentle sunlit ocean glints
  const glintCoords: [number, number][] = [
    [0.14, 0.34], [0.85, 0.24], [0.87, 0.72], [0.16, 0.85],
    [0.77, 0.44], [0.33, 0.28], [0.34, 0.73],
  ];
  for (let i = 0; i < glintCoords.length; i++) {
    const [gx, gy] = glintCoords[i];
    const wave = Math.sin(state.time * 1.6 + i * 1.9);
    const alpha = Math.max(0, wave * 0.38);
    if (alpha <= 0.04) continue;
    const p = worldToScreen(gx, gy, state.camera, viewport);
    const len = (8 + wave * 4) * scale;
    ctx.strokeStyle = `rgba(255, 255, 245, ${alpha.toFixed(3)})`;
    ctx.lineWidth = Math.max(1, 1.4 * scale);
    ctx.beginPath();
    ctx.moveTo(p.x - len, p.y);
    ctx.quadraticCurveTo(p.x, p.y - 2.2 * scale, p.x + len, p.y);
    ctx.stroke();
  }

  ctx.restore();
}

function drawWaterRipples(
  ctx: CanvasRenderingContext2D,
  state: WorldSimulationState,
  viewport: ViewportRect,
  scale: number
): void {
  ctx.save();
  for (const r of state.ripples) {
    if (!r.active || r.alpha <= 0.01) continue;
    const p = worldToScreen(r.x, r.y, state.camera, viewport);
    const rx = r.radius * scale;
    const ry = r.radius * 0.56 * scale; // Isometric oval water ripple
    ctx.strokeStyle = r.color.replace(/[\d.]+\)$/, `${r.alpha.toFixed(3)})`);
    ctx.lineWidth = Math.max(1.1, 1.6 * scale);
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Inner secondary ring for realistic water feel
    if (rx > 8 * scale) {
      ctx.strokeStyle = r.color.replace(/[\d.]+\)$/, `${(r.alpha * 0.55).toFixed(3)})`);
      ctx.lineWidth = Math.max(0.9, 1.1 * scale);
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, rx * 0.62, ry * 0.62, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawEgretKingBeacon(
  ctx: CanvasRenderingContext2D,
  state: WorldSimulationState,
  viewport: ViewportRect,
  scale: number
): void {
  const habitatId = state.buffs.egretKingHabitat;
  if (!habitatId) return;
  const h = getHabitatById(habitatId);
  const p = worldToScreen(h.fishermanCastTarget.x, h.fishermanCastTarget.y, state.camera, viewport);
  const pulse = 0.85 + Math.sin(state.time * 3.6) * 0.15;

  ctx.save();
  // Soft golden shimmer on water surface indicating Fish King presence
  ctx.strokeStyle = `rgba(255, 224, 118, ${(0.82 * pulse).toFixed(2)})`;
  ctx.lineWidth = Math.max(1.6, 2.1 * scale);
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, 19 * scale * pulse, 10.5 * scale * pulse, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = `rgba(255, 236, 158, ${(0.22 * pulse).toFixed(2)})`;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, 14 * scale, 7.5 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Delicate 4-point star glint above the golden water
  const glintY = p.y - (10 + Math.sin(state.time * 4.2) * 3) * scale;
  const gs = 5.5 * scale;
  ctx.fillStyle = 'rgba(255, 248, 204, 0.94)';
  ctx.beginPath();
  ctx.moveTo(p.x, glintY - gs);
  ctx.lineTo(p.x + gs * 0.32, glintY - gs * 0.32);
  ctx.lineTo(p.x + gs, glintY);
  ctx.lineTo(p.x + gs * 0.32, glintY + gs * 0.32);
  ctx.lineTo(p.x, glintY + gs);
  ctx.lineTo(p.x - gs * 0.32, glintY + gs * 0.32);
  ctx.lineTo(p.x - gs, glintY);
  ctx.lineTo(p.x - gs * 0.32, glintY - gs * 0.32);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawDriftBottle(
  ctx: CanvasRenderingContext2D,
  state: WorldSimulationState,
  viewport: ViewportRect,
  scale: number,
  isHovered: boolean
): void {
  const b = state.bottle;
  const p = worldToScreen(b.x, b.y, state.camera, viewport);
  const s = scale * 1.05;
  const tilt = -0.38 + Math.sin(b.bobPhase * 1.1) * 0.14;
  const inkW = Math.max(1.2, 1.5 * scale);

  ctx.save();
  ctx.translate(p.x, p.y);

  // Subtle sunlit halo & hover ring
  if (isHovered) {
    ctx.strokeStyle = 'rgba(255, 242, 178, 0.96)';
    ctx.lineWidth = Math.max(1.8, 2.2 * scale);
    ctx.beginPath();
    ctx.ellipse(0, 2 * s, 21 * s, 11 * s, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Water shimmer oval around floating glass bottle
  ctx.strokeStyle = 'rgba(240, 252, 255, 0.78)';
  ctx.lineWidth = Math.max(1.1, 1.3 * scale);
  ctx.beginPath();
  ctx.ellipse(0, 3 * s, (13 + Math.sin(state.time * 3) * 2) * s, 5.5 * s, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.rotate(tilt);

  // Hand-drawn sea-glass bottle body
  ctx.fillStyle = 'rgba(182, 232, 224, 0.88)';
  ctx.strokeStyle = INK;
  ctx.lineWidth = inkW;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.roundRect(-8.5 * s, -6.5 * s, 16 * s, 11.5 * s, 4.5 * s);
  ctx.fill();
  ctx.stroke();

  // Rolled parchment message scroll visible inside
  ctx.fillStyle = '#f6ebd2';
  ctx.strokeStyle = '#7a6244';
  ctx.lineWidth = Math.max(0.9, 1.0 * scale);
  ctx.beginPath();
  ctx.roundRect(-5.2 * s, -3.4 * s, 9.8 * s, 5.6 * s, 1.8 * s);
  ctx.fill();
  ctx.stroke();

  // Tiny crimson wax ribbon on the scroll
  ctx.fillStyle = '#c84b3b';
  ctx.fillRect(-1.2 * s, -3.4 * s, 2.1 * s, 5.6 * s);

  // Bottle neck
  ctx.fillStyle = 'rgba(194, 238, 232, 0.92)';
  ctx.strokeStyle = INK;
  ctx.lineWidth = inkW;
  ctx.beginPath();
  ctx.roundRect(6.5 * s, -3.2 * s, 5.8 * s, 5.4 * s, 1.5 * s);
  ctx.fill();
  ctx.stroke();

  // Warm cork stopper
  ctx.fillStyle = '#b98349';
  ctx.beginPath();
  ctx.roundRect(11.4 * s, -2.8 * s, 3.6 * s, 4.6 * s, 1.2 * s);
  ctx.fill();
  ctx.stroke();

  // Glass specular highlight
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = Math.max(1.0, 1.3 * scale);
  ctx.beginPath();
  ctx.moveTo(-5.5 * s, -4.4 * s);
  ctx.lineTo(3.8 * s, -4.4 * s);
  ctx.stroke();

  // Sparkling beacon star above the bottle so it catches the eye softly
  ctx.rotate(-tilt);
  const starY = (-14 - Math.sin(state.time * 3.8) * 2.5) * s;
  const sr = 4.2 * s;
  ctx.fillStyle = '#fff3b8';
  ctx.beginPath();
  ctx.moveTo(0, starY - sr);
  ctx.lineTo(sr * 0.35, starY - sr * 0.35);
  ctx.lineTo(sr, starY);
  ctx.lineTo(sr * 0.35, starY + sr * 0.35);
  ctx.lineTo(0, starY + sr);
  ctx.lineTo(-sr * 0.35, starY + sr * 0.35);
  ctx.lineTo(-sr, starY);
  ctx.lineTo(-sr * 0.35, starY - sr * 0.35);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawFish(
  ctx: CanvasRenderingContext2D,
  fish: FishInstance,
  time: number,
  camera: WorldSimulationState['camera'],
  viewport: ViewportRect,
  scale: number,
  isHovered: boolean,
  sprites?: SpriteMap
): void {
  const species = getSpeciesById(fish.speciesId);
  if (!species) return;

  const p = worldToScreen(fish.x, fish.y, camera, viewport);
  const s = scale * fish.size * 0.92;
  const tailWag = Math.sin(fish.phase) * 0.34;
  const leapOffset = fish.leapTimer > 0 ? Math.sin((fish.leapTimer / 0.65) * Math.PI) * 14 * s : 0;

  const spriteKey = getFishSpriteKey(fish.visualKind);
  const sprite = sprites?.[spriteKey];
  const meta = SPRITE_META[spriteKey];

  if (sprite && sprite.complete && sprite.naturalWidth > 0) {
    const drawW = meta.baseSize * fish.size * scale;
    const drawH = drawW * (sprite.naturalHeight / sprite.naturalWidth);
    const swimTilt = Math.sin(fish.phase) * 0.065;
    const stretchX = 1 + Math.sin(fish.phase) * 0.032;
    const squashY =
      fish.visualKind === 'manta'
        ? 1 + Math.sin(fish.phase * 0.72) * 0.085
        : 1 - Math.sin(fish.phase) * 0.042;

    ctx.save();
    ctx.globalAlpha = fish.underBridgeAlpha;

    // Hover golden aura ring
    if (isHovered) {
      ctx.strokeStyle = 'rgba(255, 240, 175, 0.94)';
      ctx.lineWidth = Math.max(1.8, 2.2 * scale);
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, drawW * 0.62, Math.max(10 * scale, drawH * 0.62), 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Soft underwater shadow beneath fish
    ctx.save();
    ctx.translate(p.x + 2 * scale, p.y + 5.5 * scale);
    ctx.rotate(fish.angle);
    ctx.fillStyle = 'rgba(8, 30, 42, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 0, drawW * 0.42, Math.max(4 * scale, drawH * 0.26), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Translate to fish body position (+ vertical leap arc)
    ctx.translate(p.x, p.y - leapOffset);

    if (fish.visualKind === 'manta') {
      ctx.rotate(fish.angle + meta.angleOffset + swimTilt * 0.45);
      ctx.scale(stretchX, squashY);
    } else {
      const swimmingLeft = Math.cos(fish.angle) < 0;
      ctx.rotate(fish.angle + (swimmingLeft ? -meta.angleOffset : meta.angleOffset) + swimTilt);
      if (swimmingLeft) {
        ctx.scale(1, -1);
      }
      ctx.scale(stretchX, squashY);
    }

    ctx.globalAlpha = fish.underBridgeAlpha * 0.96;
    ctx.drawImage(sprite, -drawW / 2, -drawH / 2, drawW, drawH);

    // Subtle sunlit surface water sheen across the fish back
    ctx.fillStyle = `rgba(255, 255, 255, ${(0.14 + Math.sin(time * 2.8 + fish.phase) * 0.05).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(drawW * 0.08, -drawH * 0.1, drawW * 0.16, Math.max(1.2, drawH * 0.08), 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    return;
  }

  ctx.save();
  ctx.globalAlpha = fish.underBridgeAlpha;

  // Hover golden aura ring
  if (isHovered) {
    ctx.strokeStyle = 'rgba(255, 240, 175, 0.92)';
    ctx.lineWidth = Math.max(1.8, 2.2 * scale);
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 20 * s, 12 * s, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Soft underwater shadow beneath fish
  ctx.save();
  ctx.translate(p.x + 2 * s, p.y + 5 * s);
  ctx.rotate(fish.angle);
  ctx.fillStyle = 'rgba(10, 32, 42, 0.24)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 13 * s, 5 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Translate to fish body position (+ vertical leap offset)
  ctx.translate(p.x, p.y - leapOffset);
  ctx.rotate(fish.angle);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const inkW = Math.max(1.1, 1.45 * scale);

  if (fish.visualKind === 'manta') {
    const flap = Math.sin(fish.phase * 0.65) * 4.5 * s;
    // Whip tail
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(1.3, 1.8 * scale);
    ctx.beginPath();
    ctx.moveTo(-10 * s, 0);
    ctx.quadraticCurveTo(-22 * s, tailWag * 8 * s, -30 * s, tailWag * 4 * s);
    ctx.stroke();

    // Wide graceful diamond wing-fins
    ctx.fillStyle = species.primaryColor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = inkW;
    ctx.beginPath();
    ctx.moveTo(13 * s, 0);
    ctx.quadraticCurveTo(5 * s, -15 * s - flap * 0.4, -3 * s, -22 * s - flap);
    ctx.quadraticCurveTo(-9 * s, -11 * s, -12 * s, 0);
    ctx.quadraticCurveTo(-9 * s, 11 * s, -3 * s, 22 * s + flap);
    ctx.quadraticCurveTo(5 * s, 15 * s + flap * 0.4, 13 * s, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Shoulder pale markings
    ctx.fillStyle = species.secondaryColor;
    ctx.beginPath();
    ctx.ellipse(4 * s, -6 * s, 4.5 * s, 2.5 * s, -0.4, 0, Math.PI * 2);
    ctx.ellipse(4 * s, 6 * s, 4.5 * s, 2.5 * s, 0.4, 0, Math.PI * 2);
    ctx.fill();

    // Cephalic front horn fins
    ctx.fillStyle = species.primaryColor;
    ctx.beginPath();
    ctx.ellipse(14 * s, -3.5 * s, 3.2 * s, 1.3 * s, 0.25, 0, Math.PI * 2);
    ctx.ellipse(14 * s, 3.5 * s, 3.2 * s, 1.3 * s, -0.25, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const bodyLen = fish.visualKind === 'tuna' ? 16 * s : fish.visualKind === 'clownfish' ? 11.5 * s : 13.5 * s;
    const bodyWid =
      fish.visualKind === 'bluetang'
        ? 6.4 * s
        : fish.visualKind === 'clownfish'
          ? 5.4 * s
          : fish.visualKind === 'mudskipper'
            ? 4.6 * s
            : 5.1 * s;

    // Pectoral fins (fluttering)
    const finSpread = 0.45 + Math.sin(fish.phase * 1.1) * 0.18;
    ctx.fillStyle =
      fish.visualKind === 'koi'
        ? 'rgba(255, 250, 240, 0.85)'
        : fish.visualKind === 'bluetang'
          ? species.secondaryColor
          : species.secondaryColor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(0.85, 1.0 * scale);

    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.translate(2.5 * s, dir * (bodyWid * 0.65));
      ctx.rotate(dir * (0.75 + finSpread * 0.4));
      ctx.beginPath();
      ctx.ellipse(-1.5 * s, dir * 2.5 * s, 4.6 * s, 2.0 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Articulated wagging tail fin
    ctx.save();
    ctx.translate(-bodyLen * 0.78, 0);
    ctx.rotate(tailWag);
    ctx.fillStyle =
      fish.visualKind === 'bluetang'
        ? species.secondaryColor
        : fish.visualKind === 'koi'
          ? '#fff8ed'
          : species.primaryColor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = inkW;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    if (fish.visualKind === 'tuna') {
      // Crescent sickle ocean tail
      ctx.lineTo(-9.5 * s, -7.2 * s);
      ctx.quadraticCurveTo(-5.2 * s, 0, -9.5 * s, 7.2 * s);
    } else {
      ctx.quadraticCurveTo(-5 * s, -5.5 * s, -9 * s, -5.8 * s);
      ctx.quadraticCurveTo(-6.2 * s, 0, -9 * s, 5.8 * s);
      ctx.quadraticCurveTo(-5 * s, 5.5 * s, 0, 0);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Main streamlined body
    ctx.fillStyle = species.primaryColor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = inkW;
    ctx.beginPath();
    ctx.moveTo(bodyLen, 0);
    ctx.bezierCurveTo(bodyLen * 0.55, -bodyWid, -bodyLen * 0.45, -bodyWid * 0.85, -bodyLen * 0.9, 0);
    ctx.bezierCurveTo(-bodyLen * 0.45, bodyWid * 0.85, bodyLen * 0.55, bodyWid, bodyLen, 0);
    ctx.closePath();
    ctx.fill();

    // Species-distinct markings clipped inside body
    ctx.save();
    ctx.clip();
    if (fish.visualKind === 'koi') {
      ctx.fillStyle = species.secondaryColor;
      ctx.beginPath();
      ctx.ellipse(3.5 * s, -0.5 * s, 4.5 * s, 3.6 * s, 0.2, 0, Math.PI * 2);
      ctx.ellipse(-4.5 * s, 1.0 * s, 3.8 * s, 2.8 * s, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = species.accentColor;
      ctx.beginPath();
      ctx.arc(8.5 * s, 0, 2.0 * s, 0, Math.PI * 2);
      ctx.fill();
    } else if (fish.visualKind === 'clownfish') {
      // Iconic white stripes with dark edges
      for (const stripeX of [4.2, -1.8, -7.0]) {
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#231f20';
        ctx.lineWidth = Math.max(0.9, 1.1 * scale);
        ctx.fillRect((stripeX - 1.3) * s, -bodyWid - 1, 2.6 * s, bodyWid * 2 + 2);
        ctx.strokeRect((stripeX - 1.3) * s, -bodyWid - 1, 2.6 * s, bodyWid * 2 + 2);
      }
    } else if (fish.visualKind === 'bluetang') {
      ctx.fillStyle = species.accentColor;
      ctx.beginPath();
      ctx.ellipse(-1 * s, 0, 7.5 * s, 2.4 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = species.primaryColor;
      ctx.beginPath();
      ctx.ellipse(-1 * s, 0, 3.6 * s, 1.2 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (fish.visualKind === 'trout') {
      ctx.fillStyle = species.secondaryColor;
      ctx.fillRect(-bodyLen * 0.75, -1.4 * s, bodyLen * 1.45, 2.8 * s);
      ctx.fillStyle = species.accentColor;
      for (const dotX of [4, 0, -4, -7]) {
        ctx.beginPath();
        ctx.arc(dotX * s, -2.1 * s, 0.9 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (fish.visualKind === 'mandarin') {
      ctx.fillStyle = species.secondaryColor;
      for (const sx of [4, 0, -4, -7]) {
        ctx.beginPath();
        ctx.ellipse(sx * s, 0, 1.5 * s, bodyWid, 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (fish.visualKind === 'tuna') {
      ctx.fillStyle = species.secondaryColor;
      ctx.fillRect(-bodyLen, 1.2 * s, bodyLen * 2, bodyWid);
      ctx.fillStyle = species.accentColor;
      ctx.fillRect(-bodyLen * 0.7, -0.8 * s, bodyLen * 1.1, 1.3 * s);
    } else if (fish.visualKind === 'seabass') {
      ctx.fillStyle = species.secondaryColor;
      ctx.fillRect(-bodyLen, -bodyWid, bodyLen * 2, bodyWid * 0.85);
    } else if (fish.visualKind === 'mudskipper') {
      ctx.fillStyle = species.accentColor;
      for (const sx of [3, -1, -5]) {
        ctx.beginPath();
        ctx.arc(sx * s, -1.5 * s, 0.85 * s, 0, Math.PI * 2);
        ctx.arc((sx + 1) * s, 1.5 * s, 0.85 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // Crisp hand-drawn outer body contour
    ctx.strokeStyle = INK;
    ctx.lineWidth = inkW;
    ctx.beginPath();
    ctx.moveTo(bodyLen, 0);
    ctx.bezierCurveTo(bodyLen * 0.55, -bodyWid, -bodyLen * 0.45, -bodyWid * 0.85, -bodyLen * 0.9, 0);
    ctx.bezierCurveTo(-bodyLen * 0.45, bodyWid * 0.85, bodyLen * 0.55, bodyWid, bodyLen, 0);
    ctx.closePath();
    ctx.stroke();

    // Cute perched eyes for mudskipper or crisp eye dot for fish
    if (fish.visualKind === 'mudskipper') {
      ctx.fillStyle = '#fefae0';
      ctx.strokeStyle = INK;
      ctx.lineWidth = Math.max(0.8, 1.0 * scale);
      for (const ey of [-2.3, 2.3]) {
        ctx.beginPath();
        ctx.arc(bodyLen * 0.55, ey * s, 2.1 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(bodyLen * 0.62, ey * s, 0.9 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fefae0';
      }
    } else {
      ctx.fillStyle = '#1b1714';
      ctx.beginPath();
      ctx.arc(bodyLen * 0.62, -bodyWid * 0.25, 1.15 * s, 0, Math.PI * 2);
      ctx.arc(bodyLen * 0.62, bodyWid * 0.25, 1.15 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Subtle dorsal shimmer highlight
  ctx.fillStyle = `rgba(255, 255, 255, ${(0.22 + Math.sin(time * 3 + fish.phase) * 0.08).toFixed(2)})`;
  ctx.beginPath();
  ctx.ellipse(3 * s, -1.5 * s, 3.8 * s, 1.1 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawLandAnimal(
  ctx: CanvasRenderingContext2D,
  animal: LandAnimalState,
  time: number,
  camera: WorldSimulationState['camera'],
  viewport: ViewportRect,
  scale: number,
  isHovered: boolean,
  sprites?: SpriteMap
): void {
  const p = worldToScreen(animal.x, animal.y, camera, viewport);
  const s = scale * 1.05;
  const reacting = animal.reactTimer > 0;
  const reactProgress = reacting ? 1 - animal.reactTimer / animal.reactDuration : 0;
  const bounce = reacting ? Math.abs(Math.sin(reactProgress * Math.PI * 3)) : 0;
  const breathe = Math.sin(animal.idlePhase) * 0.04;

  const spriteKey = getAnimalSpriteKey(animal.kind, reacting);
  const sprite = sprites?.[spriteKey];
  const meta = SPRITE_META[spriteKey];

  if (sprite && sprite.complete && sprite.naturalWidth > 0) {
    const drawH = meta.baseSize * scale;
    const drawW = drawH * (sprite.naturalWidth / sprite.naturalHeight);
    const flipX = animal.facing === meta.naturalFacing ? 1 : -1;

    ctx.save();
    ctx.translate(p.x, p.y);

    // Subtle hover aura ring on ground/water
    if (isHovered) {
      ctx.strokeStyle = 'rgba(255, 241, 179, 0.95)';
      ctx.lineWidth = Math.max(1.8, 2.2 * scale);
      ctx.beginPath();
      ctx.ellipse(0, 2 * scale, Math.max(17 * scale, drawW * 0.56), Math.max(9 * scale, drawW * 0.28), 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Soft ground contact shadow
    const shadowScale = 1 - bounce * 0.22;
    ctx.fillStyle = 'rgba(18, 30, 24, 0.24)';
    ctx.beginPath();
    ctx.ellipse(
      0,
      2.5 * scale,
      Math.max(10 * scale, drawW * 0.36) * shadowScale,
      Math.max(4.5 * scale, drawW * 0.16) * shadowScale,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();

    // Shallow-water concentric ripple ring around egret feet
    if (animal.kind === 'egret') {
      ctx.strokeStyle = 'rgba(240, 252, 255, 0.72)';
      ctx.lineWidth = Math.max(1.0, 1.3 * scale);
      ctx.beginPath();
      ctx.ellipse(
        0,
        2.5 * scale,
        (12 + Math.sin(time * 2.4) * 2.8) * scale,
        5.5 * scale,
        0,
        0,
        Math.PI * 2
      );
      ctx.stroke();
    }

    // Species-specific organic living motion (breathing, hopping, scuttling, wing-call)
    let offsetX = 0;
    let hopY = 0;
    let tilt = 0;
    let scaleX = 1 - breathe * 0.35;
    let scaleY = 1 + breathe * 0.65;

    if (animal.kind === 'egret') {
      hopY = -bounce * 7 * scale;
      tilt = reacting ? -0.05 * bounce : Math.sin(animal.idlePhase * 0.7) * 0.018;
    } else if (animal.kind === 'cat') {
      hopY = -bounce * 9 * scale;
      tilt = reacting ? Math.sin(reactProgress * Math.PI * 4) * 0.08 : 0;
    } else if (animal.kind === 'deer') {
      hopY = -bounce * 10 * scale;
      tilt = reacting
        ? Math.sin(reactProgress * Math.PI * 3) * 0.055
        : Math.sin(animal.idlePhase * 0.65) * 0.018;
    } else if (animal.kind === 'fox') {
      hopY = -bounce * 8 * scale;
      tilt = reacting
        ? Math.sin(reactProgress * Math.PI * 4) * 0.075
        : Math.sin(animal.idlePhase * 0.9) * 0.02;
    } else if (animal.kind === 'crab') {
      offsetX = reacting
        ? Math.sin(reactProgress * Math.PI * 4) * 9 * scale
        : Math.sin(animal.idlePhase * 0.85) * 2 * scale;
      hopY = -bounce * 3.5 * scale;
      tilt = Math.sin(animal.idlePhase * (reacting ? 4.8 : 1.7)) * 0.08;
    } else if (animal.kind === 'frog') {
      hopY = -bounce * 13 * scale;
      const croak = Math.max(0, Math.sin(animal.idlePhase * 1.3)) * 0.055;
      scaleX = 1 + croak;
      scaleY = 1 - croak * 0.4 + bounce * 0.08;
    }

    ctx.translate(offsetX, hopY);
    ctx.rotate(tilt);
    ctx.scale(flipX * scaleX, scaleY);
    ctx.drawImage(sprite, -drawW / 2, -drawH + 2.5 * scale, drawW, drawH);

    ctx.restore();
    return;
  }

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const inkW = Math.max(1.3, 1.75 * scale);

  // Subtle hover ring on ground/water
  if (isHovered) {
    ctx.strokeStyle = 'rgba(255, 241, 179, 0.95)';
    ctx.lineWidth = Math.max(1.8, 2.2 * scale);
    ctx.beginPath();
    ctx.ellipse(0, 2 * s, 21 * s, 11 * s, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Ground shadow
  ctx.fillStyle = 'rgba(18, 30, 24, 0.24)';
  ctx.beginPath();
  ctx.ellipse(0, 3 * s, (13 - bounce * 3) * s, (5.5 - bounce * 1.2) * s, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.scale(animal.facing, 1);

  if (animal.kind === 'egret') {
    // Subtle constant shallow-water ring around feet
    ctx.strokeStyle = 'rgba(240, 252, 255, 0.65)';
    ctx.lineWidth = Math.max(1.0, 1.2 * scale);
    ctx.beginPath();
    ctx.ellipse(0, 3 * s, (11 + Math.sin(time * 2.2) * 2.5) * s, 5 * s, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Slender dark legs
    ctx.strokeStyle = '#2d312e';
    ctx.lineWidth = Math.max(1.4, 1.8 * scale);
    ctx.beginPath();
    ctx.moveTo(-2.5 * s, -12 * s);
    ctx.lineTo(-3.5 * s, 3 * s);
    ctx.moveTo(2.5 * s, -12 * s);
    ctx.lineTo(3.5 * s, 2.5 * s);
    ctx.stroke();

    const hopY = -bounce * 6 * s;
    ctx.translate(0, hopY);

    // Flapping back wing during reaction
    if (reacting) {
      const wingAngle = -0.35 - Math.sin(reactProgress * Math.PI * 6) * 0.55;
      ctx.save();
      ctx.translate(-2 * s, -17 * s);
      ctx.rotate(wingAngle);
      ctx.fillStyle = '#f2f3ee';
      ctx.strokeStyle = INK;
      ctx.lineWidth = inkW;
      ctx.beginPath();
      ctx.ellipse(-7 * s, -3 * s, 11 * s, 5 * s, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Oval white plumage body
    ctx.fillStyle = '#fdfdf9';
    ctx.strokeStyle = INK;
    ctx.lineWidth = inkW;
    ctx.beginPath();
    ctx.ellipse(-2 * s, -15 * s, 11 * s, 6.8 * s, -0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tail feather tuck
    ctx.beginPath();
    ctx.moveTo(-11 * s, -12 * s);
    ctx.lineTo(-16 * s, -10 * s);
    ctx.lineTo(-9 * s, -16 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Graceful S-curved neck & head (lifts proudly on click!)
    const neckLift = reacting ? -5.5 * s : Math.sin(animal.idlePhase * 0.8) * 1.5 * s;
    const headX = (reacting ? 10 : 9) * s;
    const headY = -28 * s + neckLift;

    ctx.strokeStyle = '#fdfdf9';
    ctx.lineWidth = 4.6 * s;
    ctx.beginPath();
    ctx.moveTo(5 * s, -17 * s);
    ctx.bezierCurveTo(10 * s, -21 * s, 5 * s, -26 * s + neckLift * 0.5, headX, headY);
    ctx.stroke();

    ctx.strokeStyle = INK;
    ctx.lineWidth = inkW;
    ctx.beginPath();
    ctx.moveTo(3.5 * s, -19 * s);
    ctx.bezierCurveTo(7.5 * s, -22 * s, 3.5 * s, -26 * s + neckLift * 0.5, headX - 1.5 * s, headY);
    ctx.moveTo(6.8 * s, -16 * s);
    ctx.bezierCurveTo(12 * s, -20 * s, 7.5 * s, -26 * s + neckLift * 0.5, headX + 1.5 * s, headY);
    ctx.stroke();

    // Golden beak
    ctx.fillStyle = '#e89c31';
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(1.1, 1.3 * scale);
    ctx.beginPath();
    ctx.moveTo(headX + 2 * s, headY - 1.2 * s);
    ctx.lineTo(headX + 12 * s, headY + (reacting ? -2.2 * s : 0.8 * s));
    ctx.lineTo(headX + 2 * s, headY + 1.8 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Head & bright eye
    ctx.fillStyle = '#fdfdf9';
    ctx.beginPath();
    ctx.arc(headX, headY, 3.6 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(headX + 1.2 * s, headY - 0.6 * s, 1.1 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (animal.kind === 'cat') {
    const hopY = -bounce * 9 * s;
    ctx.translate(0, hopY);

    // Swaying curled ginger tail
    const tailSwing = Math.sin(animal.idlePhase * (reacting ? 3.5 : 1.2)) * 3.5 * s;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.8 * s;
    ctx.beginPath();
    ctx.moveTo(-7 * s, -8 * s);
    ctx.bezierCurveTo(-15 * s, -12 * s, -15 * s + tailSwing, -22 * s, -9 * s + tailSwing, -21 * s);
    ctx.stroke();
    ctx.strokeStyle = '#e58a3c';
    ctx.lineWidth = 2.6 * s;
    ctx.stroke();

    // Plump tabby body
    ctx.fillStyle = '#e58a3c';
    ctx.strokeStyle = INK;
    ctx.lineWidth = inkW;
    ctx.beginPath();
    ctx.ellipse(-1 * s, -8 * s, 9.5 * s, (6.5 + breathe * 6) * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tabby stripes on back
    ctx.strokeStyle = '#b45a1e';
    ctx.lineWidth = Math.max(1.2, 1.5 * scale);
    ctx.beginPath();
    ctx.moveTo(-5 * s, -13 * s);
    ctx.lineTo(-4 * s, -9 * s);
    ctx.moveTo(-1 * s, -13.5 * s);
    ctx.lineTo(-0.5 * s, -9.5 * s);
    ctx.stroke();

    // Little cream paws
    ctx.fillStyle = '#f8e6cb';
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(1.1, 1.3 * scale);
    ctx.beginPath();
    ctx.ellipse(5 * s, -1.5 * s, 2.6 * s, 1.9 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(-5 * s, -1.5 * s, 2.6 * s, 1.9 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Head & pointed ears
    const headY = -15.5 * s;
    ctx.fillStyle = '#e9964a';
    ctx.strokeStyle = INK;
    ctx.lineWidth = inkW;
    // Left & right ears
    ctx.beginPath();
    ctx.moveTo(3 * s, headY - 4 * s);
    ctx.lineTo(1.5 * s, headY - 10.5 * s);
    ctx.lineTo(6.5 * s, headY - 6 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(8 * s, headY - 5 * s);
    ctx.lineTo(10.5 * s, headY - 10.5 * s);
    ctx.lineTo(12 * s, headY - 3.5 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Round cat head
    ctx.beginPath();
    ctx.arc(7.5 * s, headY, 6.2 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Happy squinted eyes when reacting, bright eyes when idle
    ctx.strokeStyle = INK;
    ctx.fillStyle = INK;
    ctx.lineWidth = Math.max(1.1, 1.4 * scale);
    if (reacting) {
      ctx.beginPath();
      ctx.arc(5.5 * s, headY - 0.5 * s, 1.5 * s, Math.PI, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(10 * s, headY - 0.5 * s, 1.5 * s, Math.PI, 0);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(5.5 * s, headY - 0.6 * s, 1.2 * s, 0, Math.PI * 2);
      ctx.arc(10 * s, headY - 0.6 * s, 1.2 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    // Pink nose
    ctx.fillStyle = '#e57373';
    ctx.beginPath();
    ctx.arc(8.2 * s, headY + 1.4 * s, 1.0 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (animal.kind === 'deer') {
    const hopY = -bounce * 10 * s;
    ctx.translate(0, hopY);

    // Four slender legs
    ctx.strokeStyle = '#6f4729';
    ctx.lineWidth = Math.max(1.7, 2.2 * scale);
    const legLift = reacting ? Math.sin(reactProgress * Math.PI * 6) * 3 * s : 0;
    ctx.beginPath();
    ctx.moveTo(-7 * s, -10 * s);
    ctx.lineTo(-8 * s, 2 * s - legLift * 0.5);
    ctx.moveTo(-4 * s, -10 * s);
    ctx.lineTo(-4 * s, 2.5 * s + legLift * 0.5);
    ctx.moveTo(5 * s, -10 * s);
    ctx.lineTo(4.5 * s, 2.5 * s - legLift * 0.6);
    ctx.moveTo(8 * s, -10 * s);
    ctx.lineTo(9 * s, 2 * s + legLift * 0.6);
    ctx.stroke();

    // Little cream tail
    ctx.fillStyle = '#f8ecd4';
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(1.1, 1.3 * scale);
    ctx.beginPath();
    ctx.ellipse(-11.5 * s, -14 * s, 2.8 * s, 2.0 * s, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Warm chestnut torso
    ctx.fillStyle = '#be7e4a';
    ctx.strokeStyle = INK;
    ctx.lineWidth = inkW;
    ctx.beginPath();
    ctx.ellipse(0, -13 * s, 11.5 * s, 6.8 * s, -0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Iconic Sika Deer cream spots
    ctx.fillStyle = '#f8e9cc';
    for (const [dx, dy] of [[-5, -14.5], [-1.5, -15.5], [2, -13.5], [-3, -11.5], [1, -11.2]]) {
      ctx.beginPath();
      ctx.arc(dx * s, dy * s, 1.25 * s, 0, Math.PI * 2);
      ctx.fill();
    }

    // Neck & head (grazes gently in idle, lifts alertly on click)
    const graze = reacting ? -3 * s : Math.sin(animal.idlePhase * 0.7) * 2.5 * s;
    const headX = 11 * s;
    const headY = -24 * s + graze;

    ctx.fillStyle = '#be7e4a';
    ctx.beginPath();
    ctx.moveTo(6 * s, -14 * s);
    ctx.lineTo(9 * s, headY + 2 * s);
    ctx.lineTo(12 * s, headY + 3 * s);
    ctx.lineTo(10.5 * s, -11 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Delicate antlers
    ctx.strokeStyle = '#5a3d25';
    ctx.lineWidth = Math.max(1.2, 1.5 * scale);
    ctx.beginPath();
    ctx.moveTo(headX - 1 * s, headY - 3 * s);
    ctx.lineTo(headX - 3 * s, headY - 9.5 * s);
    ctx.moveTo(headX - 2.2 * s, headY - 6.5 * s);
    ctx.lineTo(headX + 0.5 * s, headY - 8.5 * s);
    ctx.moveTo(headX + 1.5 * s, headY - 3.5 * s);
    ctx.lineTo(headX + 3.2 * s, headY - 9.5 * s);
    ctx.stroke();

    // Deer head & snout
    ctx.fillStyle = '#c88751';
    ctx.strokeStyle = INK;
    ctx.lineWidth = inkW;
    ctx.beginPath();
    ctx.ellipse(headX + 1.5 * s, headY, 5.4 * s, 3.8 * s, 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Eye & dark nose
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(headX + 2.2 * s, headY - 0.8 * s, 1.1 * s, 0, Math.PI * 2);
    ctx.arc(headX + 6.3 * s, headY + 0.5 * s, 1.2 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (animal.kind === 'fox') {
    const hopY = -bounce * 8 * s;
    ctx.translate(0, hopY);

    // Big fluffy white-tipped tail swaying
    const wag = Math.sin(animal.idlePhase * (reacting ? 4.2 : 1.4)) * 4 * s;
    ctx.fillStyle = '#d9632c';
    ctx.strokeStyle = INK;
    ctx.lineWidth = inkW;
    ctx.beginPath();
    ctx.moveTo(-6 * s, -7 * s);
    ctx.quadraticCurveTo(-17 * s, -12 * s + wag * 0.4, -15 * s, -19 * s + wag * 0.3);
    ctx.quadraticCurveTo(-8 * s, -16 * s, -5 * s, -10 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // White tail tip
    ctx.fillStyle = '#fbf5ea';
    ctx.beginPath();
    ctx.arc(-14.2 * s, -17.8 * s + wag * 0.3, 2.8 * s, 0, Math.PI * 2);
    ctx.fill();

    // Fox seated body & cream chest
    ctx.fillStyle = '#d9632c';
    ctx.beginPath();
    ctx.ellipse(0, -8.5 * s, 8.5 * s, 6.2 * s, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fbf5ea';
    ctx.beginPath();
    ctx.ellipse(4.5 * s, -8.5 * s, 3.6 * s, 4.5 * s, 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Dark paws
    ctx.fillStyle = '#2d241e';
    ctx.beginPath();
    ctx.ellipse(5 * s, -1.5 * s, 2.3 * s, 1.7 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(-3 * s, -1.5 * s, 2.3 * s, 1.7 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pointed ears & clever triangular head
    const headX = 7 * s;
    const headY = -16.5 * s;
    ctx.fillStyle = '#d9632c';
    ctx.strokeStyle = INK;
    ctx.lineWidth = inkW;
    ctx.beginPath();
    ctx.moveTo(headX - 4 * s, headY - 2 * s);
    ctx.lineTo(headX - 5.5 * s, headY - 9.5 * s);
    ctx.lineTo(headX, headY - 4.5 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(headX + 1 * s, headY - 4 * s);
    ctx.lineTo(headX + 4 * s, headY - 9.5 * s);
    ctx.lineTo(headX + 5.2 * s, headY - 2 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(headX - 5 * s, headY);
    ctx.quadraticCurveTo(headX, headY - 6 * s, headX + 8.5 * s, headY + 1 * s);
    ctx.quadraticCurveTo(headX + 1 * s, headY + 5 * s, headX - 5 * s, headY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(headX + 1.5 * s, headY - 0.8 * s, 1.15 * s, 0, Math.PI * 2);
    ctx.arc(headX + 8.3 * s, headY + 1 * s, 1.25 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (animal.kind === 'crab') {
    const waveClaw = Math.sin(animal.idlePhase * (reacting ? 4.8 : 1.6)) * 0.55;

    // Scuttling side legs
    ctx.strokeStyle = '#992e25';
    ctx.lineWidth = Math.max(1.2, 1.5 * scale);
    for (const dir of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const legWiggle = Math.sin(time * 9 + i * 1.4) * 1.4 * s;
        ctx.beginPath();
        ctx.moveTo(dir * (5 + i * 1.2) * s, -2 * s);
        ctx.lineTo(dir * (9.5 + i * 1.6) * s, (1 + i * 0.8) * s + legWiggle);
        ctx.stroke();
      }
    }

    // Crimson shell
    ctx.fillStyle = '#d9483b';
    ctx.strokeStyle = INK;
    ctx.lineWidth = inkW;
    ctx.beginPath();
    ctx.ellipse(0, -4 * s, 7.2 * s, 4.8 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Stalked cute eyes
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(1.1, 1.3 * scale);
    for (const ex of [-2.8, 2.8]) {
      ctx.beginPath();
      ctx.moveTo(ex * s, -7.5 * s);
      ctx.lineTo(ex * s, -11 * s);
      ctx.stroke();
      ctx.fillStyle = '#1d1917';
      ctx.beginPath();
      ctx.arc(ex * s, -11.5 * s, 1.35 * s, 0, Math.PI * 2);
      ctx.fill();
    }

    // Iconic oversized waving fiddler claw!
    ctx.save();
    ctx.translate(6.5 * s, -5 * s);
    ctx.rotate(-0.45 + waveClaw);
    ctx.fillStyle = '#f28b40';
    ctx.strokeStyle = INK;
    ctx.lineWidth = inkW;
    ctx.beginPath();
    ctx.ellipse(5.5 * s, -3 * s, 6.5 * s, 4.2 * s, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Pincer notch
    ctx.beginPath();
    ctx.moveTo(8 * s, -3.5 * s);
    ctx.lineTo(11.8 * s, -4.8 * s);
    ctx.stroke();
    ctx.restore();
  } else if (animal.kind === 'frog') {
    const hopY = -bounce * 12 * s;
    const croakPuff = reacting
      ? 2.2 * s
      : Math.max(0, Math.sin(animal.idlePhase * 1.3)) * 1.4 * s;
    ctx.translate(0, hopY);

    // Back folded green legs
    ctx.fillStyle = '#3c8c3d';
    ctx.strokeStyle = INK;
    ctx.lineWidth = inkW;
    ctx.beginPath();
    ctx.ellipse(-5.5 * s, -3 * s, 4.5 * s, 3.2 * s, -0.35, 0, Math.PI * 2);
    ctx.ellipse(4.5 * s, -3 * s, 4.2 * s, 3.0 * s, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Plump emerald frog body
    ctx.fillStyle = '#53b054';
    ctx.beginPath();
    ctx.ellipse(0, -6.5 * s, 7.2 * s, 5.4 * s, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Puffing cream vocal sac
    ctx.fillStyle = '#dff5a2';
    ctx.beginPath();
    ctx.ellipse(5.2 * s, -5.2 * s, 2.8 * s + croakPuff, 2.2 * s + croakPuff * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Big golden perched frog eyes
    for (const [ex, ey] of [[1.5, -11.5], [5.5, -11.0]]) {
      ctx.fillStyle = '#f8e16c';
      ctx.beginPath();
      ctx.arc(ex * s, ey * s, 2.5 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc((ex + 0.5) * s, ey * s, 1.15 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawWalkMarker(
  ctx: CanvasRenderingContext2D,
  state: WorldSimulationState,
  viewport: ViewportRect,
  scale: number
): void {
  const m = state.fisherman.walkMarker;
  if (!m || m.timer <= 0) return;
  const p = worldToScreen(m.x, m.y, state.camera, viewport);
  const progress = 1 - m.timer / Math.max(0.01, m.maxTimer);
  const alpha = Math.max(0, 1 - progress * 0.85);
  const rx = (8 + progress * 14) * scale;
  const ry = rx * 0.52;

  ctx.save();
  ctx.strokeStyle = `rgba(255, 246, 206, ${(alpha * 0.92).toFixed(2)})`;
  ctx.lineWidth = Math.max(1.5, 2.0 * scale);
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = `rgba(255, 242, 186, ${(alpha * 0.28).toFixed(2)})`;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, 4.5 * scale, 2.4 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFisherman(
  ctx: CanvasRenderingContext2D,
  fisherman: FishermanState,
  time: number,
  camera: WorldSimulationState['camera'],
  viewport: ViewportRect,
  scale: number,
  isHovered: boolean,
  timeOfDay: TimeOfDay,
  sprites?: SpriteMap
): FishermanLanternPose | null {
  const p = worldToScreen(fisherman.x, fisherman.y, camera, viewport);
  const bobP = worldToScreen(fisherman.bobberX, fisherman.bobberY, camera, viewport);
  const s = scale * 1.12;
  const inkW = Math.max(1.3, 1.75 * scale);
  const sway = Math.sin(fisherman.idlePhase) * 1.2 * s;

  // Strictly show the bamboo fishing rod & line ONLY while actively fishing!
  const isFishing = fisherman.phase !== 'idle';
  const showLine = isFishing;

  // Pick the exact hand-drawn animation frame for the current activity & time of day
  const carryingLantern = timeOfDay === 'dusk' && !isFishing;
  let spriteKey: keyof typeof SPRITE_META;
  if (isFishing) {
    const excited =
      fisherman.phase === 'biting' ||
      fisherman.phase === 'fighting' ||
      fisherman.phase === 'reeling';
    spriteKey = excited ? 'fisherman_excited' : 'fisherman_idle';
  } else if (fisherman.isWalking) {
    const walkFrames = carryingLantern
      ? ([
          'fisherman_lantern_walk_1',
          'fisherman_lantern_walk_2',
          'fisherman_lantern_walk_3',
          'fisherman_lantern_walk_4',
        ] as const)
      : ([
          'fisherman_walk_1',
          'fisherman_walk_2',
          'fisherman_walk_3',
          'fisherman_walk_4',
        ] as const);
    const frameIdx = Math.floor(fisherman.walkPhase / 1.35) % walkFrames.length;
    spriteKey = walkFrames[frameIdx];
  } else if (fisherman.greetTimer > 0) {
    spriteKey = carryingLantern ? 'fisherman_lantern_interact' : 'fisherman_roam_interact';
  } else {
    spriteKey = carryingLantern ? 'fisherman_lantern_idle' : 'fisherman_roam_idle';
  }

  // Subtle natural gait rise on passing steps (no stiff rocking of a static image!)
  const walkStepLift = fisherman.isWalking
    ? Math.max(0, Math.sin(fisherman.walkPhase * 1.48)) * 1.8 * s
    : 0;
  const greetHop =
    !fisherman.isWalking && fisherman.greetTimer > 0
      ? Math.abs(Math.sin(fisherman.greetTimer * Math.PI * 2)) * 2.2 * s
      : 0;
  const liftY = greetHop + walkStepLift;

  const sprite = sprites?.[spriteKey] ?? sprites?.fisherman_idle;
  const meta = SPRITE_META[spriteKey];
  const hasSprite = Boolean(sprite && sprite.complete && sprite.naturalWidth > 0);
  const drawH = hasSprite ? meta.baseSize * scale : 0;
  const drawW =
    hasSprite && sprite ? drawH * (sprite.naturalWidth / sprite.naturalHeight) : 0;

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Hover glow ring under fisherman
  if (isHovered) {
    ctx.strokeStyle = 'rgba(255, 240, 170, 0.95)';
    ctx.lineWidth = Math.max(2, 2.4 * scale);
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 2 * s, 22 * s, 11 * s, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Ground shadow
  ctx.fillStyle = 'rgba(18, 28, 28, 0.28)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 3 * s, 13 * s, 5.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  const dir = fisherman.facing;
  const fightTension = fisherman.fighting ? fisherman.fighting.tension / 100 : 0;
  const breatheY = fisherman.isWalking ? 1 : 1 + Math.sin(fisherman.idlePhase) * 0.015;
  const bodyTilt =
    fisherman.phase === 'fighting'
      ? -dir * (0.04 + fightTension * 0.07)
      : fisherman.isWalking
        ? dir * 0.025
        : 0;

  const lanternPose: FishermanLanternPose | null =
    timeOfDay === 'dusk'
      ? computeFishermanLanternPose({
          screenX: p.x,
          screenY: p.y,
          facing: dir,
          drawW,
          drawH,
          scale,
          liftY,
          bodyTilt,
          isFishing,
          spriteKey,
          time,
        })
      : null;

  // Soft warm amber light pool cast onto the ground right beneath the lantern at dusk
  if (lanternPose) {
    const groundR = 48 * scale * lanternPose.flicker;
    const gGrad = ctx.createRadialGradient(
      lanternPose.lanternX,
      p.y + 2 * s,
      2 * scale,
      lanternPose.lanternX,
      p.y + 2 * s,
      groundR
    );
    gGrad.addColorStop(0, 'rgba(255, 214, 118, 0.34)');
    gGrad.addColorStop(0.55, 'rgba(255, 174, 72, 0.14)');
    gGrad.addColorStop(1, 'rgba(255, 150, 48, 0)');
    ctx.fillStyle = gGrad;
    ctx.beginPath();
    ctx.ellipse(
      lanternPose.lanternX,
      p.y + 2 * s,
      groundR,
      groundR * 0.56,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  // Draw Fisherman Character Body (includes hand-drawn gripped bamboo lantern when roaming at dusk!)
  if (hasSprite && sprite) {
    ctx.save();
    ctx.translate(p.x, p.y - liftY);
    ctx.rotate(bodyTilt);
    ctx.scale(dir, breatheY);
    ctx.drawImage(sprite, -drawW / 2, -drawH + 2.5 * scale, drawW, drawH);
    ctx.restore();
  }

  // When actively fishing at dusk, rest a warm paper lantern gently on the ground beside his feet
  if (lanternPose && lanternPose.mode === 'ground') {
    drawGroundLantern(ctx, lanternPose, scale);
  }

  // Bamboo fishing rod, line, bobber, hooked fish & reeling ring ONLY when actively fishing
  if (showLine) {
    const rodBend =
      fisherman.phase === 'fighting'
        ? (10 + fightTension * 14 + Math.sin(time * (fisherman.fighting?.fishPulling ? 30 : 14)) * 3.5) * s
        : fisherman.phase === 'biting'
          ? Math.sin(time * 24) * 5 * s + 7 * s
          : fisherman.phase === 'casting'
            ? -10 * s
            : Math.sin(time * 1.8) * 1.5 * s;

    const handX = hasSprite ? p.x + dir * (drawW * 0.28) : p.x + dir * 7 * s;
    const handY = hasSprite ? p.y - drawH * 0.48 - liftY : p.y - 14 * s - liftY;
    const rodTipX = hasSprite ? p.x + dir * (drawW * 1.15) : p.x + dir * 34 * s;
    const rodTipY = hasSprite
      ? p.y - drawH * 0.94 + rodBend - liftY
      : p.y - 34 * s + rodBend - liftY;

    // Draw bamboo fishing rod
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(3.0, 3.8 * scale);
    ctx.beginPath();
    ctx.moveTo(handX - dir * 5 * s, handY + 3 * s);
    ctx.quadraticCurveTo(
      (handX + rodTipX) * 0.52,
      Math.min(handY, rodTipY) - (fisherman.phase === 'fighting' ? 12 : 6) * scale,
      rodTipX,
      rodTipY
    );
    ctx.stroke();

    ctx.strokeStyle = '#d4a353';
    ctx.lineWidth = Math.max(1.6, 2.0 * scale);
    ctx.stroke();

    const bobDip =
      fisherman.phase === 'fighting'
        ? Math.sin(time * 24) * 3.5 * s + 2 * s
        : fisherman.phase === 'biting'
          ? Math.sin(time * 28) * 4.5 * s + 3 * s
          : Math.sin(time * 3.1) * 1.6 * s;
    const bx = bobP.x;
    const by = bobP.y + bobDip;

  // Taut/curved translucent line (glows warm amber when under high tension in fighting)
  ctx.strokeStyle =
    fisherman.phase === 'fighting' && fightTension > 0.72
      ? 'rgba(255, 198, 128, 0.96)'
      : 'rgba(248, 250, 252, 0.86)';
  ctx.lineWidth = Math.max(1.0, (fisherman.phase === 'fighting' ? 1.5 : 1.2) * scale);
  ctx.beginPath();
  ctx.moveTo(rodTipX, rodTipY);
  const midX = (rodTipX + bx) / 2;
  const sag = fisherman.phase === 'fighting' ? 1 * s : fisherman.phase === 'biting' ? 2 * s : 10 * s;
  ctx.quadraticCurveTo(midX, Math.max(rodTipY, by) + sag, bx, by);
  ctx.stroke();

  // Subtle water ring around bobber
  ctx.strokeStyle =
    fisherman.phase === 'fighting' || fisherman.phase === 'biting'
      ? fisherman.hookedIsKing
        ? 'rgba(255, 214, 96, 0.96)'
        : 'rgba(255, 232, 145, 0.92)'
      : 'rgba(240, 252, 255, 0.65)';
  ctx.lineWidth = Math.max(1.1, 1.4 * scale);
  ctx.beginPath();
  ctx.ellipse(
    bx,
    by + 2 * s,
    (7 + Math.sin(time * 4) * 2) * s,
    (3.8 + Math.sin(time * 4) * 1) * s,
    0,
    0,
    Math.PI * 2
  );
  ctx.stroke();

  // Hooked fish sprite visible directly at the hook during biting & fighting!
  if (
    (fisherman.phase === 'biting' || fisherman.phase === 'fighting') &&
    fisherman.hookedSpeciesId
  ) {
    const sp = getSpeciesById(fisherman.hookedSpeciesId);
    const fishSprite = sp ? sprites?.[getFishSpriteKey(sp.visualKind)] : undefined;
    const isFighting = fisherman.phase === 'fighting';
    const isPulling = Boolean(fisherman.fighting?.fishPulling);
    const isReeling = Boolean(fisherman.fighting?.reelingInput);
    const isKing = fisherman.hookedIsKing;

    // Position the fish slightly below/beside the bobber so its mouth connects to the hook
    const pullOffset = isFighting
      ? isPulling
        ? dir * 13 * s
        : isReeling
          ? dir * 5 * s
          : dir * 9 * s
      : dir * (11 - Math.abs(Math.sin(time * 18)) * 4) * s;
    const fishX = bx + pullOffset;
    const fishY =
      by +
      (isFighting ? 7.5 * s + Math.sin(time * (isPulling ? 24 : 11)) * 2.5 * s : 6 * s);

    // Subtle leader line connecting bobber down to the hooked fish's mouth
    ctx.strokeStyle = 'rgba(248, 252, 255, 0.72)';
    ctx.lineWidth = Math.max(0.9, 1.15 * scale);
    ctx.beginPath();
    ctx.moveTo(bx, by + 3 * s);
    ctx.lineTo(fishX - dir * 5 * s, fishY - 1 * s);
    ctx.stroke();

    // Base size scaled realistically by species + larger for Fish King
    const baseFw = (isKing ? 44 : 35) * scale;
    const thrashAngle = isFighting
      ? Math.sin(time * (isPulling ? 26 : 12)) * (isPulling ? 0.36 : 0.16) +
        (isReeling ? -0.22 : 0.08)
      : Math.sin(time * 20) * 0.14;

    ctx.save();
    ctx.translate(fishX, fishY);

    // Underwater drop shadow + golden Fish King shimmer halo
    if (isKing) {
      const auraPulse = 0.88 + Math.sin(time * 9) * 0.12;
      ctx.fillStyle = 'rgba(255, 214, 92, 0.34)';
      ctx.beginPath();
      ctx.ellipse(0, 2 * s, baseFw * 0.56 * auraPulse, baseFw * 0.3 * auraPulse, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(10, 42, 54, 0.28)';
    ctx.beginPath();
    ctx.ellipse(2 * s, 6 * s, baseFw * 0.42, baseFw * 0.17, 0, 0, Math.PI * 2);
    ctx.fill();

    // Flip horizontally so the fish's mouth faces toward the hook/fisherman (or darts away when sprinting)
    const fishFaceDir = isFighting && isPulling ? dir : -dir;
    ctx.scale(fishFaceDir, 1);
    ctx.rotate(thrashAngle);

    if (fishSprite && fishSprite.complete && fishSprite.naturalWidth > 0) {
      const fh = baseFw * (fishSprite.naturalHeight / fishSprite.naturalWidth);
      // Slight aquatic translucency while partially submerged, popping brighter when pulling/reeling
      ctx.globalAlpha = isFighting ? 0.96 : 0.88;
      ctx.drawImage(fishSprite, -baseFw / 2, -fh / 2, baseFw, fh);
    } else {
      ctx.fillStyle = sp?.primaryColor ?? '#f5b041';
      ctx.strokeStyle = INK;
      ctx.lineWidth = inkW;
      ctx.beginPath();
      ctx.ellipse(0, 0, 12 * s, 5.5 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // Lively white surface splash arcs around the thrashing fish
    if (isFighting || Math.sin(time * 18) > 0.2) {
      ctx.save();
      ctx.strokeStyle = isKing ? 'rgba(255, 240, 178, 0.9)' : 'rgba(240, 253, 255, 0.88)';
      ctx.lineWidth = Math.max(1.2, 1.6 * scale);
      ctx.lineCap = 'round';
      const splashR = (isPulling ? 17 : 13) * s;
      ctx.beginPath();
      ctx.arc(fishX, fishY + 1 * s, splashR, -0.45, 0.55);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(fishX, fishY + 1 * s, splashR * 0.9, Math.PI - 0.55, Math.PI + 0.45);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Red-and-white classic fishing bobber
  ctx.fillStyle = fisherman.hookedIsKing && (fisherman.phase === 'biting' || fisherman.phase === 'fighting') ? '#e8a229' : '#e5483a';
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(1.1, 1.35 * scale);
  ctx.beginPath();
  ctx.arc(bx, by, 4.2 * s, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(bx, by, 4.2 * s, 0, Math.PI);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(bx, by, 4.2 * s, 0, Math.PI * 2);
  ctx.stroke();

  // Urgent biting callout right above bobber (clamped scale so it stays crisp when zoomed in)
  if (fisherman.phase === 'biting') {
    const uiS = Math.min(1.12, Math.max(0.85, scale * 0.62));
    const pulse = 1 + Math.sin(time * 16) * 0.08;
    const isKing = fisherman.hookedIsKing;
    const badgeW = isKing ? 78 * uiS : 64 * uiS;
    ctx.save();
    ctx.translate(bx, by - 26 * uiS);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = isKing ? '#c97e12' : '#e5483a';
    ctx.strokeStyle = '#fff9ec';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-badgeW / 2, -12 * uiS, badgeW, 24 * uiS, 12 * uiS);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 ${Math.round(12 * uiS)}px "Noto Sans SC", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(isKing ? '鱼王咬钩!' : '咬钩啦!', 0, 0);
    ctx.restore();
  }

  // Diegetic radial reeling progress & tension ring framing the bobber & hooked fish
  if (fisherman.phase === 'fighting' && fisherman.fighting) {
    const fight = fisherman.fighting;
    const uiS = Math.min(1.18, Math.max(0.9, scale * 0.65));
    const outerR = 34 * uiS;
    const innerR = 27.5 * uiS;
    const progAngle = (Math.max(0, Math.min(100, fight.progress)) / 100) * Math.PI * 2;
    const tensAngle = (Math.max(0, Math.min(100, fight.tension)) / 100) * Math.PI * 2;
    const tensionColor =
      fight.tension >= 75 ? '#e24a3b' : fight.tension >= 48 ? '#e3962e' : '#3ea373';

    ctx.save();
    ctx.translate(bx, by + 3 * s);
    ctx.lineCap = 'round';

    // Subtle dark-frosted track rings for instant legibility over bright or dark water
    ctx.strokeStyle = 'rgba(20, 32, 36, 0.36)';
    ctx.lineWidth = 4.2 * uiS;
    ctx.beginPath();
    ctx.arc(0, 0, outerR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(20, 32, 36, 0.28)';
    ctx.lineWidth = 3.2 * uiS;
    ctx.beginPath();
    ctx.arc(0, 0, innerR, 0, Math.PI * 2);
    ctx.stroke();

    // Outer progress arc (gold for Fish King, jade-teal for regular fish)
    if (progAngle > 0.02) {
      ctx.strokeStyle = fight.isKing ? '#f2ba49' : '#2db594';
      ctx.lineWidth = 4.2 * uiS;
      ctx.beginPath();
      ctx.arc(0, 0, outerR, -Math.PI / 2, -Math.PI / 2 + progAngle);
      ctx.stroke();
    }

    // Inner tension arc
    if (tensAngle > 0.02) {
      ctx.strokeStyle = tensionColor;
      ctx.lineWidth = 3.2 * uiS;
      ctx.beginPath();
      ctx.arc(0, 0, innerR, -Math.PI / 2, -Math.PI / 2 + tensAngle);
      ctx.stroke();
    }

    // Compact action cue right above the ring
    const cueText = fight.fishPulling ? '冲刺·松手!' : fight.reelingInput ? '收线中' : '按住收线';
    const cueW = (fight.fishPulling ? 68 : 54) * uiS;
    ctx.translate(0, -outerR - 13 * uiS);
    ctx.fillStyle = fight.fishPulling ? 'rgba(196, 62, 46, 0.94)' : 'rgba(28, 48, 52, 0.88)';
    ctx.strokeStyle = 'rgba(255, 248, 232, 0.9)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-cueW / 2, -9.5 * uiS, cueW, 19 * uiS, 9.5 * uiS);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fffdf7';
    ctx.font = `700 ${Math.round(10.5 * uiS)}px "Noto Sans SC", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(cueText, 0, 0);
    ctx.restore();
  }

  // Reeling caught fish leaping along line (renders actual fish PNG sprite!)
  if (fisherman.phase === 'reeling' && fisherman.hookedSpeciesId) {
    const sp = getSpeciesById(fisherman.hookedSpeciesId);
    const fishSprite = sp ? sprites?.[getFishSpriteKey(sp.visualKind)] : undefined;
    ctx.save();
    ctx.translate(bx, by - 8 * s);
    ctx.rotate(-0.55 * dir);
    if (fishSprite && fishSprite.complete && fishSprite.naturalWidth > 0) {
      const fw = (fisherman.hookedIsKing ? 48 : 38) * scale;
      const fh = fw * (fishSprite.naturalHeight / fishSprite.naturalWidth);
      ctx.drawImage(fishSprite, -fw / 2, -fh / 2, fw, fh);
    } else {
      ctx.fillStyle = sp?.primaryColor ?? '#f5b041';
      ctx.strokeStyle = INK;
      ctx.lineWidth = inkW;
      ctx.beginPath();
      ctx.ellipse(0, 0, 10 * s, 4.5 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
  } // end if (showLine)

  // Vector fallback fisherman body only if sprite hasn't loaded yet
  if (!hasSprite) {
    ctx.save();
    ctx.translate(p.x, p.y - liftY);
    ctx.scale(dir, 1);

    // Legs / straw sandals
    ctx.fillStyle = '#4a3d33';
    ctx.strokeStyle = INK;
    ctx.lineWidth = inkW;
    ctx.beginPath();
    ctx.ellipse(-3.5 * s, 0, 3.2 * s, 2.2 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(4.5 * s, 0.5 * s, 3.2 * s, 2.2 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Indigo-teal traditional linen robe/tunic
    ctx.fillStyle = '#3c7a89';
    ctx.beginPath();
    ctx.moveTo(-8 * s, -2 * s);
    ctx.quadraticCurveTo(-9.5 * s, -14 * s, -5 * s, -20 * s);
    ctx.lineTo(5.5 * s, -20 * s);
    ctx.quadraticCurveTo(9.5 * s, -13 * s, 8.5 * s, -2 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sash & woven bamboo fish creel basket on hip
    ctx.fillStyle = '#c89b54';
    ctx.beginPath();
    ctx.ellipse(-7 * s, -7 * s, 4.2 * s, 4.8 * s, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Head
    ctx.fillStyle = '#f8d5b3';
    ctx.beginPath();
    ctx.arc(0.5 * s, -24.5 * s + sway * 0.25, 5.8 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Warm smiling face
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(3.2 * s, -24.2 * s + sway * 0.25, 1.15 * s, 0, Math.PI * 2);
    ctx.fill();

    // Iconic woven bamboo conical hat (斗笠)
    ctx.fillStyle = '#e5bd6c';
    ctx.strokeStyle = INK;
    ctx.lineWidth = inkW;
    ctx.beginPath();
    ctx.moveTo(-14 * s, -26.5 * s + sway * 0.3);
    ctx.quadraticCurveTo(0, -39.5 * s + sway * 0.3, 14.5 * s, -26.5 * s + sway * 0.3);
    ctx.quadraticCurveTo(0, -23.5 * s + sway * 0.3, -14 * s, -26.5 * s + sway * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  ctx.restore();
  return lanternPose;
}

function drawGroundLantern(
  ctx: CanvasRenderingContext2D,
  pose: FishermanLanternPose,
  scale: number
): void {
  const s = scale * 1.12;
  const inkW = Math.max(1.1, 1.35 * scale);

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Soft contact shadow under resting ground lantern
  ctx.fillStyle = 'rgba(18, 22, 26, 0.32)';
  ctx.beginPath();
  ctx.ellipse(pose.lanternX, pose.lanternY + 6.4 * s, 5.5 * s, 2.3 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(pose.lanternX, pose.lanternY);

  const rx = 4.9 * s;
  const ry = 6.0 * s;

  // Immediate warm glow halo
  const haloR = 15 * s * pose.flicker;
  const halo = ctx.createRadialGradient(0, 0, 1.5 * s, 0, 0, haloR);
  halo.addColorStop(0, 'rgba(255, 245, 198, 0.72)');
  halo.addColorStop(0.45, 'rgba(255, 192, 86, 0.34)');
  halo.addColorStop(1, 'rgba(255, 152, 48, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, haloR, 0, Math.PI * 2);
  ctx.fill();

  // Warm backlit paper lantern body
  const bodyGrad = ctx.createRadialGradient(0, -0.5 * s, 0.8 * s, 0, 0, ry * 1.15);
  bodyGrad.addColorStop(0, '#fffce6');
  bodyGrad.addColorStop(0.42, '#ffd674');
  bodyGrad.addColorStop(0.85, '#f29938');
  bodyGrad.addColorStop(1, '#d97224');

  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = inkW;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Delicate curved bamboo ribs
  ctx.strokeStyle = 'rgba(112, 52, 16, 0.42)';
  ctx.lineWidth = Math.max(0.7, 0.85 * scale);
  ctx.beginPath();
  ctx.ellipse(0, 0, rx * 0.48, ry * 0.94, 0, 0, Math.PI * 2);
  ctx.moveTo(-rx * 0.92, -ry * 0.28);
  ctx.quadraticCurveTo(0, -ry * 0.14, rx * 0.92, -ry * 0.28);
  ctx.moveTo(-rx * 0.92, ry * 0.28);
  ctx.quadraticCurveTo(0, ry * 0.42, rx * 0.92, ry * 0.28);
  ctx.stroke();

  // Dark wooden top & bottom caps + tiny arched wire handle
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(0.95, 1.15 * scale);
  ctx.beginPath();
  ctx.arc(0, -ry - 1.0 * s, 2.2 * s, Math.PI, 0);
  ctx.stroke();

  ctx.fillStyle = '#472e1d';
  ctx.beginPath();
  ctx.roundRect(-rx * 0.56, -ry - 1.1 * s, rx * 1.12, 2.2 * s, 0.9 * s);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.roundRect(-rx * 0.52, ry - 1.1 * s, rx * 1.04, 2.2 * s, 0.9 * s);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawTransientParticles(
  ctx: CanvasRenderingContext2D,
  state: WorldSimulationState,
  viewport: ViewportRect,
  scale: number
): void {
  ctx.save();
  for (const pt of state.particles) {
    if (pt.life <= 0) continue;
    const alpha = Math.min(1, pt.life / pt.maxLife);
    const p = worldToScreen(pt.x, pt.y, state.camera, viewport);
    ctx.globalAlpha = alpha;

    if (pt.kind === 'heart') {
      const sz = pt.size * scale * 0.85;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y + sz * 0.35);
      ctx.bezierCurveTo(p.x - sz, p.y - sz * 0.4, p.x - sz * 0.6, p.y - sz * 1.1, p.x, p.y - sz * 0.45);
      ctx.bezierCurveTo(p.x + sz * 0.6, p.y - sz * 1.1, p.x + sz, p.y - sz * 0.4, p.x, p.y + sz * 0.35);
      ctx.fill();
    } else if (pt.kind === 'sparkle') {
      const sz = pt.size * scale;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - sz * 1.4);
      ctx.lineTo(p.x + sz * 0.45, p.y - sz * 0.45);
      ctx.lineTo(p.x + sz * 1.4, p.y);
      ctx.lineTo(p.x + sz * 0.45, p.y + sz * 0.45);
      ctx.lineTo(p.x, p.y + sz * 1.4);
      ctx.lineTo(p.x - sz * 0.45, p.y + sz * 0.45);
      ctx.lineTo(p.x - sz * 1.4, p.y);
      ctx.lineTo(p.x - sz * 0.45, p.y - sz * 0.45);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, pt.size * scale * 0.75, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function punchLightCutout(
  maskCtx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  peakAlpha: number
): void {
  const grad = maskCtx.createRadialGradient(x, y, 0, x, y, radius);
  grad.addColorStop(0, `rgba(0, 0, 0, ${peakAlpha.toFixed(3)})`);
  grad.addColorStop(0.32, `rgba(0, 0, 0, ${(peakAlpha * 0.78).toFixed(3)})`);
  grad.addColorStop(0.68, `rgba(0, 0, 0, ${(peakAlpha * 0.30).toFixed(3)})`);
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  maskCtx.fillStyle = grad;
  maskCtx.beginPath();
  maskCtx.arc(x, y, radius, 0, Math.PI * 2);
  maskCtx.fill();
}

function drawDuskAtmosphere(
  ctx: CanvasRenderingContext2D,
  state: WorldSimulationState,
  viewport: ViewportRect,
  scale: number,
  fishermanLantern: FishermanLanternPose | null
): void {
  ctx.save();

  // 1. Dynamic twilight darkness veil with true smooth light cutouts around every lantern!
  const mask = getDuskMaskContext(viewport.width, viewport.height);
  if (mask) {
    const mCtx = mask.ctx;
    const mw = mask.canvas.width;
    const mh = mask.canvas.height;
    const sx = mw / Math.max(1, viewport.width);
    const sy = mh / Math.max(1, viewport.height);

    mCtx.save();
    mCtx.globalCompositeOperation = 'source-over';
    mCtx.clearRect(0, 0, mw, mh);
    // Rich warm-indigo twilight darkness that makes lantern pools genuinely illuminate the island
    mCtx.fillStyle = 'rgba(11, 24, 48, 0.56)';
    mCtx.fillRect(0, 0, mw, mh);

    mCtx.globalCompositeOperation = 'destination-out';

    // Carve natural light pools for static island lanterns (cottage, bridge, pier)
    for (let i = 0; i < DUSK_LANTERNS.length; i++) {
      const l = DUSK_LANTERNS[i];
      const p = worldToScreen(l.x, l.y, state.camera, viewport);
      const flicker = 0.93 + Math.sin(state.time * 5.2 + i * 2.1) * 0.07;
      const rad = l.radius * scale * 1.65 * flicker;
      punchLightCutout(mCtx, p.x * sx, p.y * sy, rad * sx, Math.min(0.95, 0.88 * l.intensity));
    }

    // Carve moving light pool around the fisherman's handheld paper lantern!
    if (fishermanLantern) {
      const lx = fishermanLantern.lanternX * sx;
      const ly = fishermanLantern.lanternY * sy;
      const lr = fishermanLantern.lightRadius * sx;
      // Primary crisp clearing directly around the lantern & character
      punchLightCutout(mCtx, lx, ly, lr, 0.96);
      // Softer wider ground-bounce halo so nearby paths, trees & animals emerge naturally from twilight
      punchLightCutout(mCtx, lx, ly + 10 * scale * sy, lr * 1.32, 0.42);
    }

    mCtx.restore();

    ctx.drawImage(mask.canvas, 0, 0, viewport.width, viewport.height);
  } else {
    ctx.fillStyle = 'rgba(11, 24, 48, 0.48)';
    ctx.fillRect(0, 0, viewport.width, viewport.height);
  }

  // 2. Soft screen-blended warm amber light spill & shimmering water reflections
  ctx.save();
  ctx.globalCompositeOperation = 'screen';

  for (let i = 0; i < DUSK_LANTERNS.length; i++) {
    const l = DUSK_LANTERNS[i];
    const p = worldToScreen(l.x, l.y, state.camera, viewport);
    const flicker = 0.93 + Math.sin(state.time * 5.2 + i * 2.1) * 0.07;
    const rad = l.radius * scale * 1.25 * flicker;

    const grad = ctx.createRadialGradient(p.x, p.y, 1.5 * scale, p.x, p.y, rad);
    grad.addColorStop(0, `rgba(255, 244, 198, ${(0.56 * l.intensity).toFixed(2)})`);
    grad.addColorStop(0.28, `rgba(255, 194, 88, ${(0.28 * l.intensity).toFixed(2)})`);
    grad.addColorStop(0.66, `rgba(255, 142, 46, ${(0.10 * l.intensity).toFixed(2)})`);
    grad.addColorStop(1, 'rgba(255, 128, 36, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
    ctx.fill();

    // Golden rippled lantern reflection on adjacent water
    if (l.waterReflection) {
      for (let r = 0; r < 4; r++) {
        const ry = p.y + (12 + r * 8) * scale;
        const rx = p.x + Math.sin(state.time * 3.4 + r * 1.5 + i) * 4 * scale;
        const rw = (16 - r * 2.5) * scale;
        ctx.fillStyle = `rgba(255, 206, 102, ${(0.34 - r * 0.06).toFixed(2)})`;
        ctx.beginPath();
        ctx.ellipse(rx, ry, rw, 2.2 * scale, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Fisherman's moving handheld lantern golden candlelit spill
  if (fishermanLantern) {
    const lx = fishermanLantern.lanternX;
    const ly = fishermanLantern.lanternY;
    const spillR = fishermanLantern.lightRadius * 0.94;

    const lanternGrad = ctx.createRadialGradient(lx, ly, 2 * scale, lx, ly, spillR);
    lanternGrad.addColorStop(0, 'rgba(255, 248, 210, 0.52)');
    lanternGrad.addColorStop(0.16, 'rgba(255, 220, 128, 0.30)');
    lanternGrad.addColorStop(0.48, 'rgba(255, 168, 66, 0.14)');
    lanternGrad.addColorStop(0.82, 'rgba(255, 134, 42, 0.04)');
    lanternGrad.addColorStop(1, 'rgba(255, 124, 36, 0)');

    ctx.fillStyle = lanternGrad;
    ctx.beginPath();
    ctx.arc(lx, ly, spillR, 0, Math.PI * 2);
    ctx.fill();

    // Subtle luminous core highlight on the paper lantern itself so it pops brightly in twilight
    const coreGrad = ctx.createRadialGradient(lx, ly, 0, lx, ly, 8.5 * scale * fishermanLantern.flicker);
    coreGrad.addColorStop(0, 'rgba(255, 253, 232, 0.72)');
    coreGrad.addColorStop(0.5, 'rgba(255, 224, 138, 0.28)');
    coreGrad.addColorStop(1, 'rgba(255, 196, 92, 0)');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(lx, ly, 8.5 * scale * fishermanLantern.flicker, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Static glowing lantern core dots (rendered crisply above darkness veil)
  for (let i = 0; i < DUSK_LANTERNS.length; i++) {
    const l = DUSK_LANTERNS[i];
    const p = worldToScreen(l.x, l.y, state.camera, viewport);
    ctx.fillStyle = 'rgba(255, 248, 218, 0.94)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3.2 * scale, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Drifting luminous island fireflies
  for (const ff of state.fireflies) {
    const p = worldToScreen(ff.x, ff.y, state.camera, viewport);
    const glow = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(ff.phase));
    const coreR = ff.size * scale;
    ctx.fillStyle = `rgba(255, 214, 102, ${(0.22 * glow).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, coreR * 3.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = `rgba(255, 248, 192, ${(0.95 * glow).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, coreR * 1.15, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawSpeechBubbles(
  ctx: CanvasRenderingContext2D,
  state: WorldSimulationState,
  viewport: ViewportRect,
  scale: number
): void {
  const bubbles: { x: number; y: number; text: string; alpha: number }[] = [];

  for (const a of state.animals) {
    if (a.speechText && a.speechTimer > 0) {
      const yLift = a.kind === 'egret' || a.kind === 'deer' ? 0.064 : 0.052;
      bubbles.push({
        x: a.x,
        y: a.y - yLift,
        text: a.speechText,
        alpha: Math.min(1, a.speechTimer * 2),
      });
    }
  }
  if (state.fisherman.speechText && state.fisherman.speechTimer > 0) {
    bubbles.push({
      x: state.fisherman.x,
      y: state.fisherman.y - 0.072,
      text: state.fisherman.speechText,
      alpha: Math.min(1, state.fisherman.speechTimer * 2),
    });
  }

  if (bubbles.length === 0) return;

  ctx.save();
  const fontSize = Math.max(12, Math.min(14, Math.round(12.5 * Math.min(1.25, scale))));
  ctx.font = `600 ${fontSize}px "Noto Sans SC", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (const b of bubbles) {
    const p = worldToScreen(b.x, b.y, state.camera, viewport);
    const padX = 12;
    const textW = ctx.measureText(b.text).width;
    const boxW = Math.min(260, textW + padX * 2);
    const boxH = 28;
    const bx = Math.max(boxW / 2 + 12, Math.min(viewport.width - boxW / 2 - 12, p.x));
    const by = Math.max(56, p.y);

    ctx.globalAlpha = b.alpha;
    ctx.fillStyle = 'rgba(250, 246, 236, 0.96)';
    ctx.strokeStyle = 'rgba(92, 74, 52, 0.65)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(bx - boxW / 2, by - boxH / 2, boxW, boxH, 8);
    ctx.fill();
    ctx.stroke();

    // Little pointer triangle
    ctx.beginPath();
    ctx.moveTo(bx - 5, by + boxH / 2 - 1);
    ctx.lineTo(bx, by + boxH / 2 + 5);
    ctx.lineTo(bx + 5, by + boxH / 2 - 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#2d241b';
    ctx.fillText(b.text, bx, by + 0.5, boxW - 14);
  }
  ctx.restore();
}

function drawHoverNameplate(
  ctx: CanvasRenderingContext2D,
  state: WorldSimulationState,
  viewport: ViewportRect
): void {
  const hovered = state.hoveredEntity;
  if (!hovered) return;

  let label = '';
  let wx = 0;
  let wy = 0;

  if (hovered.type === 'bottle') {
    if (!state.bottle.active) return;
    label = '海面漂流瓶 · 点击拾取信件';
    wx = state.bottle.x;
    wy = state.bottle.y - 0.036;
  } else if (hovered.type === 'fisherman') {
    if (state.fisherman.speechText) return;
    label =
      state.fisherman.phase === 'biting'
        ? '汐屿渔翁 · 点击开始遛鱼!'
        : state.fisherman.phase === 'fighting'
          ? '汐屿渔翁 · 正在遛鱼中'
          : '汐屿渔翁 · 点击对话';
    wx = state.fisherman.x;
    wy = state.fisherman.y - 0.055;
  } else if (hovered.type === 'animal') {
    const a = state.animals.find((it) => it.id === hovered.id);
    const def = getLandAnimalById(hovered.id);
    if (!a || !def || a.speechText) return;
    label = `${def.name} · 点击互动与投喂`;
    wx = a.x;
    wy = a.y - 0.044;
  } else {
    const f = state.fishes.find((it) => it.instanceId === hovered.id);
    const sp = f ? getSpeciesById(f.speciesId) : undefined;
    if (!f || !sp) return;
    label = `${sp.name} · 点击观察`;
    wx = f.x;
    wy = f.y - 0.028;
  }

  const p = worldToScreen(wx, wy, state.camera, viewport);
  ctx.save();
  ctx.font = '600 12px "Noto Sans SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const tw = ctx.measureText(label).width;
  const boxW = tw + 18;
  const boxH = 24;
  const bx = Math.max(boxW / 2 + 12, Math.min(viewport.width - boxW / 2 - 12, p.x));
  const by = Math.max(54, p.y);

  ctx.fillStyle = 'rgba(26, 40, 44, 0.9)';
  ctx.strokeStyle = 'rgba(232, 214, 178, 0.65)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(bx - boxW / 2, by - boxH / 2, boxW, boxH, 7);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#faf5e8';
  ctx.fillText(label, bx, by + 0.5);
  ctx.restore();
}
