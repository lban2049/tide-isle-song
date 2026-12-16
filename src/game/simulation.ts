import type {
  AmbientParticle,
  BaitId,
  CameraState,
  CaughtFishRecord,
  FishermanState,
  FishInstance,
  HabitatId,
  LandAnimalState,
  RodTier,
  SavedProgress,
  SelectionTarget,
  Vec2,
  WaterRipple,
  WorldSimulationState,
} from './types';
import {
  FISH_SPAWNS,
  FISHERMAN_TIPS,
  getHabitatById,
  getSpeciesByHabitat,
  getSpeciesById,
  HABITATS,
  LAND_ANIMALS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from './worldData';
import {
  applyCatchToProgress,
  buildCaughtFishRecord,
  computeWaitDuration,
  createDefaultProgress,
  createFightingState,
  DRIFT_BOTTLE_ANCHORS,
  FISH_KINGS,
  normalizeProgress,
  rollFishKing,
  stepFighting,
} from './gameplay';
import {
  computeWalkPath,
  findNearestHabitatToPoint,
  getAnimalStandSpot,
  isWalkableLand,
  stepKeyboardMove,
  worldDist,
} from './navigation';

export const MIN_ZOOM = 1.0;
export const MAX_ZOOM = 2.85;
export const RIPPLE_POOL_SIZE = 32;
export const PARTICLE_POOL_SIZE = 48;
export const FIREFLY_COUNT = 26;

export interface ViewportRect {
  width: number;
  height: number;
}

export interface FittedWorldLayout {
  baseScale: number;
  drawWidth: number;
  drawHeight: number;
  offsetX: number;
  offsetY: number;
}

/**
 * Computes cover-fit layout so the 16:9 diorama fills the entire viewport cleanly with no bars.
 */
export function computeFittedLayout(viewport: ViewportRect): FittedWorldLayout {
  const safeW = Math.max(1, viewport.width);
  const safeH = Math.max(1, viewport.height);
  const baseScale = Math.max(safeW / WORLD_WIDTH, safeH / WORLD_HEIGHT);
  const drawWidth = WORLD_WIDTH * baseScale;
  const drawHeight = WORLD_HEIGHT * baseScale;
  return {
    baseScale,
    drawWidth,
    drawHeight,
    offsetX: (safeW - drawWidth) / 2,
    offsetY: (safeH - drawHeight) / 2,
  };
}

/**
 * Clamps camera center in normalized [0..1] world coordinates so the ocean/island never drifts off-screen.
 */
export function clampCameraCenter(
  centerX: number,
  centerY: number,
  zoom: number,
  viewport: ViewportRect
): Vec2 {
  const layout = computeFittedLayout(viewport);
  const visibleNormW = Math.min(1, viewport.width / (layout.drawWidth * zoom));
  const visibleNormH = Math.min(1, viewport.height / (layout.drawHeight * zoom));

  const halfW = visibleNormW / 2;
  const halfH = visibleNormH / 2;

  const clampedX = Math.max(halfW, Math.min(1 - halfW, centerX));
  const clampedY = Math.max(halfH, Math.min(1 - halfH, centerY));
  return { x: clampedX, y: clampedY };
}

/**
 * Converts normalized world coordinates (0..1) into canvas CSS pixel coordinates.
 */
export function worldToScreen(
  normX: number,
  normY: number,
  camera: CameraState,
  viewport: ViewportRect
): Vec2 {
  const layout = computeFittedLayout(viewport);
  const dx = (normX - camera.centerX) * layout.drawWidth * camera.zoom;
  const dy = (normY - camera.centerY) * layout.drawHeight * camera.zoom;
  return {
    x: viewport.width / 2 + dx,
    y: viewport.height / 2 + dy,
  };
}

/**
 * Converts canvas CSS pixel coordinates into normalized world coordinates (0..1).
 */
export function screenToWorld(
  screenX: number,
  screenY: number,
  camera: CameraState,
  viewport: ViewportRect
): Vec2 {
  const layout = computeFittedLayout(viewport);
  const denomX = layout.drawWidth * camera.zoom;
  const denomY = layout.drawHeight * camera.zoom;
  return {
    x: camera.centerX + (screenX - viewport.width / 2) / denomX,
    y: camera.centerY + (screenY - viewport.height / 2) / denomY,
  };
}

export function pointInPolygon(point: Vec2, polygon: Vec2[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].x;
    const yi = polygon[i].y;
    const xj = polygon[j].x;
    const yj = polygon[j].y;
    const intersect =
      yi > point.y !== yj > point.y &&
      point.x < ((xj - xi) * (point.y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function findHabitatAtPoint(point: Vec2): HabitatId | null {
  for (const h of HABITATS) {
    if (h.id === 'ocean') continue;
    if (pointInPolygon(point, h.waterPolygon)) {
      return h.id;
    }
  }
  // Treat outer edges surrounding the island as open ocean
  const distFromCenter = Math.hypot((point.x - 0.48) * 1.15, (point.y - 0.5) * 1.4);
  if (distFromCenter > 0.43 || pointInPolygon(point, getHabitatById('ocean').waterPolygon)) {
    return 'ocean';
  }
  return null;
}

export function createInitialSimulationState(): WorldSimulationState {
  const oceanHabitat = getHabitatById('ocean');

  const fishes: FishInstance[] = FISH_SPAWNS.map((spawn, idx) => {
    const species = getSpeciesById(spawn.speciesId)!;
    const start = spawn.waypoints[0];
    const next = spawn.waypoints[1] ?? start;
    const angle = Math.atan2((next.y - start.y) * WORLD_HEIGHT, (next.x - start.x) * WORLD_WIDTH);
    return {
      instanceId: spawn.instanceId,
      speciesId: species.id,
      habitatId: species.habitatId,
      visualKind: species.visualKind,
      x: start.x,
      y: start.y,
      angle,
      speed: species.speed,
      baseSpeed: species.speed,
      size: species.size,
      phase: idx * 1.37,
      waypoints: spawn.waypoints,
      waypointIndex: 1 % spawn.waypoints.length,
      burstTimer: 0,
      leapTimer: 0,
      attractedToBait: false,
      underBridgeAlpha: 1,
    };
  });

  const animals: LandAnimalState[] = LAND_ANIMALS.map((def, idx) => ({
    id: def.id,
    kind: def.kind,
    x: def.homePos.x,
    y: def.homePos.y,
    homeX: def.homePos.x,
    homeY: def.homePos.y,
    facing: def.facing,
    idlePhase: idx * 1.1,
    reactTimer: 0,
    reactDuration: 1.85,
    speechText: null,
    speechTimer: 0,
  }));

  const fisherman: FishermanState = {
    x: oceanHabitat.fishermanStandPos.x,
    y: oceanHabitat.fishermanStandPos.y,
    targetX: oceanHabitat.fishermanStandPos.x,
    targetY: oceanHabitat.fishermanStandPos.y,
    facing: oceanHabitat.fishermanFacing,
    habitatId: 'ocean',
    selectedBait: 'herb',
    phase: 'idle',
    phaseTimer: 0,
    waitDuration: 2.2,
    bobberX: oceanHabitat.fishermanCastTarget.x,
    bobberY: oceanHabitat.fishermanCastTarget.y,
    castTargetX: oceanHabitat.fishermanCastTarget.x,
    castTargetY: oceanHabitat.fishermanCastTarget.y,
    hookedSpeciesId: null,
    hookedIsKing: false,
    fighting: null,
    speechText: null,
    speechTimer: 0,
    idlePhase: 0,
    greetTimer: 0,
    walkPath: [],
    walkPhase: 0,
    isWalking: false,
    walkMarker: null,
    pendingAction: null,
    lineInWater: false,
  };

  const ripples: WaterRipple[] = Array.from({ length: RIPPLE_POOL_SIZE }, () => ({
    active: false,
    x: 0,
    y: 0,
    radius: 0,
    maxRadius: 28,
    alpha: 0,
    color: 'rgba(255, 255, 255, 0.72)',
    speed: 24,
  }));

  const particles: AmbientParticle[] = Array.from({ length: PARTICLE_POOL_SIZE }, () => ({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    phase: 0,
    size: 3,
    kind: 'splash',
    life: 0,
    maxLife: 1,
    color: '#ffffff',
  }));

  // Deterministic fireflies distributed across island clearings, lake & estuary
  const fireflyAnchors: Vec2[] = [
    { x: 0.31, y: 0.28 }, { x: 0.36, y: 0.31 }, { x: 0.28, y: 0.34 }, { x: 0.41, y: 0.34 },
    { x: 0.46, y: 0.43 }, { x: 0.49, y: 0.48 }, { x: 0.44, y: 0.54 }, { x: 0.39, y: 0.59 },
    { x: 0.33, y: 0.68 }, { x: 0.29, y: 0.73 }, { x: 0.38, y: 0.73 }, { x: 0.35, y: 0.78 },
    { x: 0.56, y: 0.48 }, { x: 0.61, y: 0.51 }, { x: 0.66, y: 0.47 }, { x: 0.64, y: 0.57 },
    { x: 0.67, y: 0.62 }, { x: 0.61, y: 0.65 }, { x: 0.58, y: 0.55 }, { x: 0.71, y: 0.54 },
    { x: 0.68, y: 0.70 }, { x: 0.72, y: 0.66 }, { x: 0.59, y: 0.26 }, { x: 0.54, y: 0.38 },
    { x: 0.35, y: 0.44 }, { x: 0.51, y: 0.62 },
  ];

  const fireflies: AmbientParticle[] = Array.from({ length: FIREFLY_COUNT }, (_, i) => {
    const anchor = fireflyAnchors[i % fireflyAnchors.length];
    return {
      x: anchor.x,
      y: anchor.y,
      vx: ((i % 5) - 2) * 0.0022,
      vy: ((i % 3) - 1) * 0.0018,
      phase: i * 0.83,
      size: 2.2 + (i % 3) * 0.9,
      kind: 'firefly',
      life: 1,
      maxLife: 1,
      color: '#ffe58f',
    };
  });

  const firstBottleAnchor = DRIFT_BOTTLE_ANCHORS[0];

  return {
    time: 0,
    camera: {
      centerX: 0.5,
      centerY: 0.5,
      zoom: 1.0,
      targetCenterX: 0.5,
      targetCenterY: 0.5,
      targetZoom: 1.0,
    },
    fishes,
    animals,
    fisherman,
    bottle: {
      id: 'bottle_1',
      active: true,
      x: firstBottleAnchor.x,
      y: firstBottleAnchor.y,
      baseX: firstBottleAnchor.x,
      baseY: firstBottleAnchor.y,
      bobPhase: 0,
    },
    buffs: {
      egretKingHabitat: null,
      deerCalmCharges: 0,
      frogSwiftCharges: 0,
    },
    ripples,
    particles,
    fireflies,
    hoveredEntity: null,
  };
}

export function spawnDriftBottle(state: WorldSimulationState, seedIndex?: number): void {
  const idx =
    typeof seedIndex === 'number'
      ? Math.abs(seedIndex) % DRIFT_BOTTLE_ANCHORS.length
      : Math.floor(Math.abs(Math.sin(state.time * 5.7 + 1.3)) * DRIFT_BOTTLE_ANCHORS.length) %
        DRIFT_BOTTLE_ANCHORS.length;
  const anchor = DRIFT_BOTTLE_ANCHORS[idx];
  state.bottle.id = `bottle_${Math.round(state.time * 100) + idx}`;
  state.bottle.active = true;
  state.bottle.baseX = anchor.x;
  state.bottle.baseY = anchor.y;
  state.bottle.x = anchor.x;
  state.bottle.y = anchor.y;
  spawnRipple(state, anchor.x, anchor.y, 40, 'rgba(255, 244, 194, 0.92)');
  spawnParticles(state, anchor.x, anchor.y, 'sparkle', 6, '#ffe58f');
}

export function collectDriftBottle(state: WorldSimulationState): boolean {
  if (!state.bottle.active) return false;
  spawnRipple(state, state.bottle.x, state.bottle.y, 42, 'rgba(255, 245, 200, 0.95)');
  spawnParticles(state, state.bottle.x, state.bottle.y, 'sparkle', 10, '#ffe58f');
  state.bottle.active = false;
  return true;
}

export function spawnRipple(
  state: WorldSimulationState,
  x: number,
  y: number,
  maxRadius = 30,
  color = 'rgba(255, 255, 255, 0.75)'
): void {
  let slot = state.ripples.find((r) => !r.active);
  if (!slot) {
    slot = state.ripples[0];
  }
  slot.active = true;
  slot.x = x;
  slot.y = y;
  slot.radius = 4;
  slot.maxRadius = maxRadius;
  slot.alpha = 0.85;
  slot.color = color;
  slot.speed = maxRadius * 1.15;
}

export function spawnParticles(
  state: WorldSimulationState,
  x: number,
  y: number,
  kind: AmbientParticle['kind'],
  count: number,
  color: string
): void {
  let spawned = 0;
  for (const p of state.particles) {
    if (p.life > 0) continue;
    const angle = (Math.PI * 2 * spawned) / Math.max(1, count) + (state.time * 1.7 + spawned) * 0.4;
    const speed = kind === 'heart' ? 0.015 : 0.028 + (spawned % 3) * 0.012;
    p.x = x;
    p.y = y;
    p.vx = Math.cos(angle) * speed * (kind === 'heart' ? 0.35 : 0.8);
    p.vy = kind === 'heart' ? -0.025 - (spawned % 2) * 0.01 : Math.sin(angle) * speed * 0.6 - 0.018;
    p.kind = kind;
    p.size = kind === 'heart' ? 6 : 2.6 + (spawned % 3);
    p.maxLife = kind === 'heart' ? 1.15 : 0.65;
    p.life = p.maxLife;
    p.color = color;
    p.phase = spawned * 0.7;
    spawned += 1;
    if (spawned >= count) break;
  }
}

export function setCameraFocus(
  camera: CameraState,
  centerX: number,
  centerY: number,
  zoom: number,
  viewport: ViewportRect
): void {
  const clampedZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom));
  const clampedCenter = clampCameraCenter(centerX, centerY, clampedZoom, viewport);
  camera.targetZoom = clampedZoom;
  camera.targetCenterX = clampedCenter.x;
  camera.targetCenterY = clampedCenter.y;
}

export function resetCamera(camera: CameraState, viewport: ViewportRect): void {
  setCameraFocus(camera, 0.5, 0.5, 1.0, viewport);
}

export function panCameraByScreenDelta(
  camera: CameraState,
  dxScreen: number,
  dyScreen: number,
  viewport: ViewportRect
): void {
  const layout = computeFittedLayout(viewport);
  const nextX = camera.targetCenterX - dxScreen / (layout.drawWidth * camera.zoom);
  const nextY = camera.targetCenterY - dyScreen / (layout.drawHeight * camera.zoom);
  const clamped = clampCameraCenter(nextX, nextY, camera.targetZoom, viewport);
  camera.targetCenterX = clamped.x;
  camera.targetCenterY = clamped.y;
  camera.centerX = clamped.x;
  camera.centerY = clamped.y;
}

export function hitTestWorld(
  state: WorldSimulationState,
  worldPoint: Vec2,
  hitScale = 1
): SelectionTarget | null {
  const scale = Math.max(0.5, Math.min(2.0, hitScale));

  // 0. Floating drift bottle on the sea
  if (state.bottle.active) {
    const bDist = Math.hypot(
      (worldPoint.x - state.bottle.x) * (WORLD_WIDTH / WORLD_HEIGHT),
      worldPoint.y - state.bottle.y
    );
    if (bDist < 0.036 * scale) {
      return { type: 'bottle', id: state.bottle.id };
    }
  }

  // 1. Check fisherman first (prominent interactive companion)
  const fDist = Math.hypot(
    (worldPoint.x - state.fisherman.x) * (WORLD_WIDTH / WORLD_HEIGHT),
    worldPoint.y - (state.fisherman.y - 0.012)
  );
  if (fDist < 0.042 * scale) {
    return { type: 'fisherman', id: 'fisherman' };
  }

  // 2. Check land animals (prioritize foreground interactive creatures)
  for (const animal of state.animals) {
    const def = LAND_ANIMALS.find((a) => a.id === animal.id);
    const radius = def ? def.hitRadius : 0.026;
    const dist = Math.hypot(
      (worldPoint.x - animal.x) * (WORLD_WIDTH / WORLD_HEIGHT),
      worldPoint.y - (animal.y - 0.008)
    );
    if (dist <= radius * 1.25 * scale) {
      return { type: 'animal', id: animal.id };
    }
  }

  // 3. Check swimming fish
  for (const fish of state.fishes) {
    const radius = 0.022 * Math.max(0.85, fish.size * 0.9);
    const dist = Math.hypot(
      (worldPoint.x - fish.x) * (WORLD_WIDTH / WORLD_HEIGHT),
      worldPoint.y - fish.y
    );
    if (dist <= radius * 1.3 * scale) {
      return { type: 'fish', id: fish.instanceId };
    }
  }

  return null;
}

export function triggerAnimalReaction(
  state: WorldSimulationState,
  animalId: string
): LandAnimalState | null {
  const animal = state.animals.find((a) => a.id === animalId);
  const def = LAND_ANIMALS.find((a) => a.id === animalId);
  if (!animal || !def) return null;

  animal.reactTimer = animal.reactDuration;
  animal.speechText = def.reactionCall;
  animal.speechTimer = 2.4;

  if (animal.kind === 'egret' || animal.kind === 'frog') {
    spawnRipple(state, animal.x, animal.y + 0.006, 36, 'rgba(235, 250, 255, 0.88)');
    spawnParticles(state, animal.x, animal.y, 'splash', 6, '#e8fbff');
  } else if (animal.kind === 'cat') {
    spawnParticles(state, animal.x, animal.y - 0.02, 'heart', 4, '#f06464');
  } else {
    spawnParticles(state, animal.x, animal.y - 0.015, 'sparkle', 6, '#fff4b8');
  }
  // If the fisherman is standing right beside this animal, animate both facing each other!
  const f = state.fisherman;
  if (worldDist({ x: f.x, y: f.y }, { x: animal.x, y: animal.y }) < 0.12 && !f.isWalking) {
    f.facing = animal.x >= f.x ? 1 : -1;
    animal.facing = f.x >= animal.x ? 1 : -1;
    f.greetTimer = Math.max(f.greetTimer, 1.45);
  }
  return animal;
}

export function triggerFishReaction(
  state: WorldSimulationState,
  fishInstanceId: string
): FishInstance | null {
  const fish = state.fishes.find((f) => f.instanceId === fishInstanceId);
  if (!fish) return null;
  fish.burstTimer = 1.4;
  fish.leapTimer = 0.65;
  spawnRipple(state, fish.x, fish.y, 34, 'rgba(235, 252, 255, 0.9)');
  spawnParticles(state, fish.x, fish.y, 'splash', 7, '#e6faff');
  return fish;
}

export function startFishingInHabitat(
  state: WorldSimulationState,
  habitatId: HabitatId,
  seedOffset = 0,
  baitId: BaitId = state.fisherman.selectedBait
): void {
  const habitat = getHabitatById(habitatId);
  const f = state.fisherman;
  f.habitatId = habitatId;
  f.selectedBait = baitId;
  f.targetX = habitat.fishermanStandPos.x;
  f.targetY = habitat.fishermanStandPos.y;
  f.x = habitat.fishermanStandPos.x;
  f.y = habitat.fishermanStandPos.y;
  f.facing = habitat.fishermanFacing;
  f.castTargetX = habitat.fishermanCastTarget.x;
  f.castTargetY = habitat.fishermanCastTarget.y;
  f.bobberX = f.x;
  f.bobberY = f.y - 0.02;
  f.phase = 'casting';
  f.phaseTimer = 0;
  f.waitDuration = computeWaitDuration(habitatId, baitId, state.buffs, state.time + seedOffset);
  if (state.buffs.frogSwiftCharges > 0) {
    state.buffs.frogSwiftCharges = Math.max(0, state.buffs.frogSwiftCharges - 1);
  }
  f.hookedSpeciesId = null;
  f.hookedIsKing = false;
  f.fighting = null;
  f.walkPath = [];
  f.isWalking = false;
  f.pendingAction = null;
  f.walkMarker = null;
  f.lineInWater = true;
  f.speechText = `在${habitat.name}抛竿喽！`;
  f.speechTimer = 1.8;
}

export function walkFishermanTo(
  state: WorldSimulationState,
  target: Vec2,
  showMarker = true
): boolean {
  const f = state.fisherman;
  if (f.phase === 'fighting') return false;
  const path = computeWalkPath({ x: f.x, y: f.y }, target);
  if (path.length === 0) return false;
  f.phase = 'idle';
  f.phaseTimer = 0;
  f.hookedSpeciesId = null;
  f.hookedIsKing = false;
  f.fighting = null;
  f.lineInWater = false;
  f.pendingAction = null;
  f.walkPath = path;
  f.isWalking = true;
  const end = path[path.length - 1];
  f.targetX = end.x;
  f.targetY = end.y;
  f.walkMarker = showMarker ? { x: end.x, y: end.y, timer: 1.0, maxTimer: 1.0 } : null;
  return true;
}

export function walkFishermanToAnimal(
  state: WorldSimulationState,
  animalId: string
): { arrivedImmediately: boolean; standPos: Vec2 } {
  const f = state.fisherman;
  const spot = getAnimalStandSpot(animalId);
  if (f.phase === 'fighting') {
    return { arrivedImmediately: false, standPos: spot.pos };
  }

  const dist = worldDist({ x: f.x, y: f.y }, spot.pos);
  if (dist < 0.048) {
    f.phase = 'idle';
    f.lineInWater = false;
    f.walkPath = [];
    f.isWalking = false;
    f.pendingAction = null;
    f.facing = spot.fishermanFacing;
    const animal = state.animals.find((a) => a.id === animalId);
    if (animal) {
      animal.facing = spot.animalFacing;
    }
    return { arrivedImmediately: true, standPos: spot.pos };
  }

  const path = computeWalkPath({ x: f.x, y: f.y }, spot.pos);
  f.phase = 'idle';
  f.phaseTimer = 0;
  f.hookedSpeciesId = null;
  f.hookedIsKing = false;
  f.fighting = null;
  f.lineInWater = false;
  f.walkPath = path.length > 0 ? path : [spot.pos];
  f.isWalking = true;
  f.targetX = spot.pos.x;
  f.targetY = spot.pos.y;
  f.pendingAction = { type: 'animal', animalId };
  f.walkMarker = { x: spot.pos.x, y: spot.pos.y, timer: 1.4, maxTimer: 1.4 };
  return { arrivedImmediately: false, standPos: spot.pos };
}

export function walkAndCastInHabitat(
  state: WorldSimulationState,
  habitatId: HabitatId,
  seedOffset = 0,
  baitId: BaitId = state.fisherman.selectedBait
): { startedImmediately: boolean } {
  const habitat = getHabitatById(habitatId);
  const f = state.fisherman;
  if (f.phase === 'fighting') return { startedImmediately: false };

  if (worldDist({ x: f.x, y: f.y }, habitat.fishermanStandPos) < 0.055) {
    startFishingInHabitat(state, habitatId, seedOffset, baitId);
    return { startedImmediately: true };
  }

  const path = computeWalkPath({ x: f.x, y: f.y }, habitat.fishermanStandPos);
  f.habitatId = habitatId;
  f.selectedBait = baitId;
  f.phase = 'idle';
  f.phaseTimer = 0;
  f.hookedSpeciesId = null;
  f.hookedIsKing = false;
  f.fighting = null;
  f.lineInWater = false;
  f.walkPath = path.length > 0 ? path : [habitat.fishermanStandPos];
  f.isWalking = true;
  f.targetX = habitat.fishermanStandPos.x;
  f.targetY = habitat.fishermanStandPos.y;
  f.pendingAction = { type: 'fish', habitatId, baitId };
  f.walkMarker = {
    x: habitat.fishermanStandPos.x,
    y: habitat.fishermanStandPos.y,
    timer: 1.4,
    maxTimer: 1.4,
  };
  f.speechText = `去${habitat.name}下竿喽！`;
  f.speechTimer = 1.6;
  return { startedImmediately: false };
}

export { findNearestHabitatToPoint, isWalkableLand };

export function beginFishingDuel(state: WorldSimulationState): boolean {
  const f = state.fisherman;
  if (f.phase !== 'biting') return false;
  const pool = getSpeciesByHabitat(f.habitatId);
  const speciesId = f.hookedSpeciesId ?? pool[0].id;
  f.fighting = createFightingState(speciesId, f.habitatId, f.hookedIsKing);
  f.fighting.reelingInput = true;
  f.phase = 'fighting';
  f.phaseTimer = 0;
  f.speechText = f.hookedIsKing
    ? '是传说鱼王！长按收线，冲刺时轻放！'
    : '咬实啦！按住收线，红线时轻放一下！';
  f.speechTimer = 2.6;
  spawnRipple(
    state,
    f.bobberX,
    f.bobberY,
    f.hookedIsKing ? 48 : 38,
    f.hookedIsKing ? 'rgba(255, 224, 120, 0.96)' : 'rgba(235, 252, 255, 0.92)'
  );
  spawnParticles(state, f.bobberX, f.bobberY, 'splash', 10, '#e8fbff');
  return true;
}

export function setFishingReelInput(state: WorldSimulationState, active: boolean): void {
  if (state.fisherman.phase === 'fighting' && state.fisherman.fighting) {
    state.fisherman.fighting.reelingInput = active;
  }
}

export function reelInFisherman(
  state: WorldSimulationState,
  randomValue = Math.random()
): CaughtFishRecord | null {
  const f = state.fisherman;
  if (f.phase !== 'biting' && f.phase !== 'fighting') return null;

  const pool = getSpeciesByHabitat(f.habitatId);
  const chosenSpecies =
    (f.hookedSpeciesId && getSpeciesById(f.hookedSpeciesId)) ||
    pool[Math.floor(randomValue * pool.length) % pool.length] ||
    pool[0];

  const { record } = buildCaughtFishRecord(
    chosenSpecies.id,
    f.habitatId,
    f.hookedIsKing,
    f.selectedBait,
    randomValue
  );

  f.phase = 'reeling';
  f.phaseTimer = 0;
  f.fighting = null;
  f.hookedSpeciesId = chosenSpecies.id;
  f.speechText = record.isKing
    ? `惊鸿一竿！钓起鱼王「${record.name}」！`
    : `上钩啦！是${record.name}！`;
  f.speechTimer = 3.0;

  spawnRipple(state, f.bobberX, f.bobberY, 46, 'rgba(255, 248, 220, 0.95)');
  spawnParticles(state, f.bobberX, f.bobberY, 'splash', 12, '#e8fbff');
  spawnParticles(state, f.x, f.y - 0.03, 'sparkle', record.isKing ? 14 : 8, '#ffe082');

  return record;
}

export function greetFisherman(state: WorldSimulationState, tipIndex: number): string {
  const f = state.fisherman;
  if (f.phase === 'idle' && f.pendingAction?.type !== 'fish') {
    f.habitatId = findNearestHabitatToPoint({ x: f.x, y: f.y });
  }
  const tip = FISHERMAN_TIPS[tipIndex % FISHERMAN_TIPS.length];
  f.greetTimer = 1.2;
  f.speechText = tip;
  f.speechTimer = 3.6;
  spawnParticles(state, f.x, f.y - 0.032, 'sparkle', 5, '#ffe89c');
  return tip;
}

export interface StepEvents {
  biteTriggered: boolean;
  kingBite: boolean;
  castLanded: boolean;
  caughtRecord: CaughtFishRecord | null;
  caughtShellReward: number;
  lineSnapped: boolean;
  bottleRespawned: boolean;
  arrivedAnimalId: string | null;
  arrivedCastHabitatId: HabitatId | null;
}

/**
 * Pure simulation update step (dt clamped <= 0.05s for stability).
 */
export function stepSimulation(
  state: WorldSimulationState,
  rawDt: number,
  viewport: ViewportRect,
  isTitleTour: boolean,
  rodTier: RodTier = 1,
  moveInput: Vec2 = { x: 0, y: 0 }
): StepEvents {
  const dt = Math.min(Math.max(rawDt, 0), 0.05);
  state.time += dt;
  const events: StepEvents = {
    biteTriggered: false,
    kingBite: false,
    castLanded: false,
    caughtRecord: null,
    caughtShellReward: 0,
    lineSnapped: false,
    bottleRespawned: false,
    arrivedAnimalId: null,
    arrivedCastHabitatId: null,
  };

  // 1. Camera smooth damping (or gentle live-world tour on title screen)
  if (isTitleTour) {
    const tourZoom = 1.12;
    const tourX = 0.5 + Math.sin(state.time * 0.14) * 0.035;
    const tourY = 0.5 + Math.cos(state.time * 0.11) * 0.025;
    const clamped = clampCameraCenter(tourX, tourY, tourZoom, viewport);
    state.camera.targetCenterX = clamped.x;
    state.camera.targetCenterY = clamped.y;
    state.camera.targetZoom = tourZoom;
  }

  const damp = 1 - Math.exp(-7.5 * dt);
  state.camera.zoom += (state.camera.targetZoom - state.camera.zoom) * damp;
  state.camera.centerX += (state.camera.targetCenterX - state.camera.centerX) * damp;
  state.camera.centerY += (state.camera.targetCenterY - state.camera.centerY) * damp;
  const postClamp = clampCameraCenter(
    state.camera.centerX,
    state.camera.centerY,
    state.camera.zoom,
    viewport
  );
  state.camera.centerX = postClamp.x;
  state.camera.centerY = postClamp.y;

  // 1b. Drift bottle gentle ocean bobbing & periodic respawn
  state.bottle.bobPhase += dt * 2.1;
  if (state.bottle.active) {
    state.bottle.x = state.bottle.baseX + Math.sin(state.bottle.bobPhase * 0.7) * 0.008;
    state.bottle.y = state.bottle.baseY + Math.cos(state.bottle.bobPhase) * 0.005;
    if (Math.floor((state.time - dt) * 0.45) !== Math.floor(state.time * 0.45)) {
      spawnRipple(state, state.bottle.x, state.bottle.y, 26, 'rgba(255, 244, 194, 0.65)');
    }
  } else if (Math.floor((state.time - dt) / 28) !== Math.floor(state.time / 28)) {
    spawnDriftBottle(state);
    events.bottleRespawned = true;
  }

  // Periodic golden shimmer ripple on White Egret's scouted Fish King habitat
  if (
    state.buffs.egretKingHabitat &&
    Math.floor((state.time - dt) * 0.85) !== Math.floor(state.time * 0.85)
  ) {
    const kh = getHabitatById(state.buffs.egretKingHabitat);
    spawnRipple(
      state,
      kh.fishermanCastTarget.x,
      kh.fishermanCastTarget.y,
      38,
      'rgba(255, 218, 102, 0.88)'
    );
  }

  // 2. Fisherman state machine + Free-roam walking & waypoint navigation
  const f = state.fisherman;
  f.idlePhase += dt * 2.2;
  if (f.greetTimer > 0) f.greetTimer = Math.max(0, f.greetTimer - dt);
  if (f.speechTimer > 0) {
    f.speechTimer = Math.max(0, f.speechTimer - dt);
    if (f.speechTimer === 0) f.speechText = null;
  }
  if (f.walkMarker) {
    f.walkMarker.timer -= dt;
    if (f.walkMarker.timer <= 0) {
      f.walkMarker = null;
    }
  }

  // Direct WASD / Arrow keyboard movement overrides auto-walk (disabled during active reel battle)
  const hasKeyInput =
    !isTitleTour &&
    f.phase !== 'fighting' &&
    (Math.abs(moveInput.x) > 0.01 || Math.abs(moveInput.y) > 0.01);

  if (hasKeyInput) {
    if (f.phase !== 'idle') {
      f.phase = 'idle';
      f.phaseTimer = 0;
      f.hookedSpeciesId = null;
      f.hookedIsKing = false;
      f.fighting = null;
    }
    f.lineInWater = false;
    f.walkPath = [];
    f.pendingAction = null;
    f.walkMarker = null;

    const prevPhaseTick = Math.floor(f.walkPhase / Math.PI);
    const { nextPos, moved } = stepKeyboardMove({ x: f.x, y: f.y }, moveInput.x, moveInput.y, dt, 0.16);
    if (moveInput.x > 0.05) f.facing = 1;
    else if (moveInput.x < -0.05) f.facing = -1;

    if (moved) {
      f.x = nextPos.x;
      f.y = nextPos.y;
      f.targetX = nextPos.x;
      f.targetY = nextPos.y;
      f.isWalking = true;
      f.walkPhase += dt * 13.5;
      if (Math.floor(f.walkPhase / Math.PI) !== prevPhaseTick) {
        spawnParticles(state, f.x, f.y + 0.004, 'foam', 2, 'rgba(244, 236, 212, 0.72)');
      }
      // Gently pan camera to follow character if currently zoomed in
      if (state.camera.zoom > 1.35) {
        const clamped = clampCameraCenter(f.x, f.y, state.camera.targetZoom, viewport);
        state.camera.targetCenterX = clamped.x;
        state.camera.targetCenterY = clamped.y;
      }
    } else {
      f.isWalking = false;
    }
  } else if (f.walkPath.length > 0 && f.phase !== 'fighting') {
    const wp = f.walkPath[0];
    const dist = worldDist({ x: f.x, y: f.y }, wp);
    const walkSpeed = 0.19;
    const stepDist = walkSpeed * dt;
    const prevPhaseTick = Math.floor(f.walkPhase / Math.PI);

    if (dist <= stepDist + 0.004) {
      f.x = wp.x;
      f.y = wp.y;
      f.walkPath.shift();
    } else {
      const ratio = stepDist / dist;
      const dx = (wp.x - f.x) * ratio;
      const dy = (wp.y - f.y) * ratio;
      f.x += dx;
      f.y += dy;
      if (Math.abs(dx) > 1e-4) {
        f.facing = dx > 0 ? 1 : -1;
      }
    }

    f.isWalking = f.walkPath.length > 0;
    f.walkPhase += dt * 14;
    if (Math.floor(f.walkPhase / Math.PI) !== prevPhaseTick) {
      spawnParticles(state, f.x, f.y + 0.004, 'foam', 2, 'rgba(244, 236, 212, 0.72)');
    }

    // Gently keep character in frame when zoomed in during long walks
    if (state.camera.zoom > 1.45 && f.isWalking) {
      const clamped = clampCameraCenter(f.x, f.y, state.camera.targetZoom, viewport);
      state.camera.targetCenterX = clamped.x;
      state.camera.targetCenterY = clamped.y;
    }

    // Arrived at final destination!
    if (f.walkPath.length === 0) {
      f.isWalking = false;
      const pending = f.pendingAction;
      f.pendingAction = null;
      if (pending?.type === 'animal') {
        const spot = getAnimalStandSpot(pending.animalId);
        f.facing = spot.fishermanFacing;
        f.greetTimer = 1.45;
        const animal = state.animals.find((a) => a.id === pending.animalId);
        if (animal) {
          animal.facing = spot.animalFacing;
        }
        events.arrivedAnimalId = pending.animalId;
      } else if (pending?.type === 'fish') {
        startFishingInHabitat(state, pending.habitatId, state.time, pending.baitId);
        events.arrivedCastHabitatId = pending.habitatId;
      }
    }
  } else {
    f.isWalking = false;
  }

  // Keep fisherman's contextual water habitat synced to the nearest water body while roaming
  if (f.phase === 'idle' && f.pendingAction?.type !== 'fish') {
    f.habitatId = findNearestHabitatToPoint({ x: f.x, y: f.y });
  }

  if (f.phase === 'casting') {
    f.phaseTimer += dt;
    const progress = Math.min(1, f.phaseTimer / 0.55);
    const arcHeight = Math.sin(progress * Math.PI) * 0.065;
    f.bobberX = f.x + (f.castTargetX - f.x) * progress;
    f.bobberY = f.y - 0.02 + (f.castTargetY - (f.y - 0.02)) * progress - arcHeight;
    if (progress >= 1) {
      f.phase = 'waiting';
      f.phaseTimer = 0;
      f.bobberX = f.castTargetX;
      f.bobberY = f.castTargetY;
      events.castLanded = true;
      spawnRipple(state, f.bobberX, f.bobberY, 32, 'rgba(240, 252, 255, 0.9)');
      spawnParticles(state, f.bobberX, f.bobberY, 'splash', 6, '#e6faff');
    }
  } else if (f.phase === 'waiting') {
    f.phaseTimer += dt;
    if (f.phaseTimer >= f.waitDuration) {
      f.phase = 'biting';
      f.phaseTimer = 0;
      const pool = getSpeciesByHabitat(f.habitatId);
      const randVal = Math.abs(Math.sin(state.time * 17.3 + f.bobberX * 31.7));
      const isKing = rollFishKing(f.habitatId, f.selectedBait, rodTier, state.buffs, randVal);
      if (isKing) {
        const king = FISH_KINGS[f.habitatId];
        f.hookedSpeciesId = king.baseSpeciesId;
        f.hookedIsKing = true;
        if (state.buffs.egretKingHabitat === f.habitatId) {
          state.buffs.egretKingHabitat = null;
        }
        f.speechText = `金纹现身！传说鱼王「${king.kingName}」咬钩啦！`;
        events.kingBite = true;
      } else {
        const pick = pool[Math.floor(randVal * pool.length) % pool.length];
        f.hookedSpeciesId = pick.id;
        f.hookedIsKing = false;
        f.speechText = '鱼咬钩啦！点击收竿开遛！';
      }
      f.speechTimer = 3.6;
      events.biteTriggered = true;
      spawnRipple(
        state,
        f.bobberX,
        f.bobberY,
        isKing ? 48 : 38,
        isKing ? 'rgba(255, 214, 92, 0.98)' : 'rgba(255, 240, 180, 0.95)'
      );
    }
  } else if (f.phase === 'biting') {
    f.phaseTimer += dt;
    // Periodic urgent bobber ripples while biting
    if (Math.floor((f.phaseTimer - dt) * 3) !== Math.floor(f.phaseTimer * 3)) {
      spawnRipple(
        state,
        f.bobberX,
        f.bobberY,
        f.hookedIsKing ? 34 : 26,
        f.hookedIsKing ? 'rgba(255, 214, 92, 0.92)' : 'rgba(255, 236, 179, 0.85)'
      );
    }
    // If player doesn't respond within 7 seconds, fish slips away politely
    if (f.phaseTimer > 7.0) {
      f.phase = 'idle';
      f.phaseTimer = 0;
      f.hookedSpeciesId = null;
      f.hookedIsKing = false;
      f.speechText = '鱼儿溜走了，再抛一竿试试吧！';
      f.speechTimer = 2.4;
    }
  } else if (f.phase === 'fighting' && f.fighting) {
    f.phaseTimer += dt;
    const hasDeerCalm = state.buffs.deerCalmCharges > 0;
    const duelRes = stepFighting(f.fighting, dt, rodTier, hasDeerCalm);

    // Lively darting bobber & water splashes while fighting the hooked fish
    const struggleAmp = f.fighting.fishPulling ? 0.018 : 0.008;
    const pullFraction = 1 - f.fighting.progress / 100;
    const anchorX = f.x + (f.castTargetX - f.x) * (0.28 + 0.72 * pullFraction);
    const anchorY = f.y + (f.castTargetY - f.y) * (0.28 + 0.72 * pullFraction);
    f.bobberX = anchorX + Math.sin(state.time * (f.fighting.fishPulling ? 16 : 7)) * struggleAmp;
    f.bobberY = anchorY + Math.cos(state.time * 11) * (struggleAmp * 0.55);

    if (duelRes.fishBurstStarted) {
      spawnRipple(state, f.bobberX, f.bobberY, 38, 'rgba(255, 224, 145, 0.94)');
      spawnParticles(state, f.bobberX, f.bobberY, 'splash', 8, '#e8fbff');
    } else if (Math.floor((f.phaseTimer - dt) * 4) !== Math.floor(f.phaseTimer * 4)) {
      spawnRipple(state, f.bobberX, f.bobberY, 22, 'rgba(235, 252, 255, 0.8)');
    }

    if (duelRes.outcome === 'caught') {
      if (state.buffs.deerCalmCharges > 0) {
        state.buffs.deerCalmCharges = Math.max(0, state.buffs.deerCalmCharges - 1);
      }
      const randVal = Math.abs(Math.sin(state.time * 23.1 + f.bobberY * 19.3));
      const { record, shellReward } = buildCaughtFishRecord(
        f.fighting.speciesId,
        f.habitatId,
        f.fighting.isKing,
        f.selectedBait,
        randVal
      );
      f.phase = 'reeling';
      f.phaseTimer = 0;
      f.fighting = null;
      f.hookedSpeciesId = record.speciesId;
      f.hookedIsKing = Boolean(record.isKing);
      f.speechText = record.isKing
        ? `太棒啦！钓获鱼王「${record.name}」(${record.lengthCm}cm)！`
        : `起鱼喽！${record.name} · ${record.lengthCm}cm！`;
      f.speechTimer = 3.2;
      events.caughtRecord = record;
      events.caughtShellReward = shellReward;

      spawnRipple(state, f.bobberX, f.bobberY, 48, 'rgba(255, 248, 220, 0.96)');
      spawnParticles(state, f.bobberX, f.bobberY, 'splash', 14, '#e8fbff');
      spawnParticles(state, f.x, f.y - 0.03, 'sparkle', record.isKing ? 16 : 9, '#ffe082');
    } else if (duelRes.outcome === 'escaped') {
      f.phase = 'idle';
      f.phaseTimer = 0;
      f.fighting = null;
      f.hookedSpeciesId = null;
      f.hookedIsKing = false;
      f.speechText = '鱼线太紧脱钩啦！鱼发力时轻放半秒再拉～';
      f.speechTimer = 3.0;
      events.lineSnapped = true;
      spawnRipple(state, f.bobberX, f.bobberY, 34, 'rgba(235, 248, 255, 0.85)');
    }
  } else if (f.phase === 'reeling') {
    f.phaseTimer += dt;
    const progress = Math.min(1, f.phaseTimer / 0.8);
    const startX = f.x + (f.castTargetX - f.x) * 0.36;
    const startY = f.y + (f.castTargetY - f.y) * 0.36;
    f.bobberX = startX + (f.x - startX) * progress;
    f.bobberY = startY + (f.y - 0.025 - startY) * progress - Math.sin(progress * Math.PI) * 0.055;
    if (progress >= 1) {
      f.phase = 'idle';
      f.phaseTimer = 0;
      f.hookedSpeciesId = null;
      f.hookedIsKing = false;
    }
  }

  // 3. Fish path cruising, bait attraction & startled bursts
  for (const fish of state.fishes) {
    if (fish.burstTimer > 0) fish.burstTimer = Math.max(0, fish.burstTimer - dt);
    if (fish.leapTimer > 0) fish.leapTimer = Math.max(0, fish.leapTimer - dt);

    const isBaitActive =
      (f.phase === 'waiting' || f.phase === 'biting') && f.habitatId === fish.habitatId;
    fish.attractedToBait = isBaitActive;

    const wp = isBaitActive
      ? { x: f.bobberX, y: f.bobberY }
      : fish.waypoints[fish.waypointIndex];

    const dx = wp.x - fish.x;
    const dy = wp.y - fish.y;
    const dist = Math.hypot(dx, dy);

    if (!isBaitActive && dist < 0.012) {
      fish.waypointIndex = (fish.waypointIndex + 1) % fish.waypoints.length;
    }

    const speedMult = fish.burstTimer > 0 ? 2.45 : isBaitActive && dist > 0.02 ? 1.35 : 1.0;
    fish.speed = fish.baseSpeed * speedMult;
    fish.phase += dt * (4.8 + speedMult * 2.8);

    const desiredAngle = Math.atan2(dy * WORLD_HEIGHT, dx * WORLD_WIDTH);
    let angleDiff = desiredAngle - fish.angle;
    while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
    while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
    fish.angle += angleDiff * Math.min(1, dt * (fish.burstTimer > 0 ? 8.0 : 4.2));

    // Gently circle around bobber when very close during waiting
    if (!isBaitActive || dist > 0.018) {
      const moveX = (Math.cos(fish.angle) * fish.speed * dt * WORLD_HEIGHT) / WORLD_WIDTH;
      const moveY = Math.sin(fish.angle) * fish.speed * dt;
      fish.x += moveX;
      fish.y += moveY;
    }

    // Subtle bridge occlusion fade when stream fish glide beneath the wooden arch bridge
    const underBridge =
      fish.habitatId === 'stream' &&
      fish.x > 0.46 &&
      fish.x < 0.515 &&
      fish.y > 0.456 &&
      fish.y < 0.506;
    const targetAlpha = underBridge ? 0.22 : 1.0;
    fish.underBridgeAlpha += (targetAlpha - fish.underBridgeAlpha) * Math.min(1, dt * 10);
  }

  // 4. Land animals idle & reaction animations
  for (const animal of state.animals) {
    animal.idlePhase += dt * 2.6;
    if (animal.reactTimer > 0) {
      animal.reactTimer = Math.max(0, animal.reactTimer - dt);
    }
    if (animal.speechTimer > 0) {
      animal.speechTimer = Math.max(0, animal.speechTimer - dt);
      if (animal.speechTimer === 0) animal.speechText = null;
    }

    // Fiddler crab gently scuttles sideways along the beach
    if (animal.kind === 'crab') {
      const scuttleAmp = animal.reactTimer > 0 ? 0.016 : 0.008;
      const scuttleFreq = animal.reactTimer > 0 ? 4.2 : 0.8;
      animal.x = animal.homeX + Math.sin(state.time * scuttleFreq + animal.idlePhase * 0.2) * scuttleAmp;
      animal.y = animal.homeY - Math.sin(state.time * scuttleFreq + animal.idlePhase * 0.2) * (scuttleAmp * 0.4);
    }
  }

  // 5. Update pooled water ripples
  for (const r of state.ripples) {
    if (!r.active) continue;
    r.radius += r.speed * dt;
    r.alpha = Math.max(0, 0.85 * (1 - r.radius / r.maxRadius));
    if (r.radius >= r.maxRadius) {
      r.active = false;
    }
  }

  // 6. Update transient particles
  for (const p of state.particles) {
    if (p.life <= 0) continue;
    p.life = Math.max(0, p.life - dt);
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.kind === 'splash') {
      p.vy += 0.08 * dt;
    }
  }

  // 7. Update dusk fireflies
  for (const ff of state.fireflies) {
    ff.phase += dt * 2.4;
    ff.x += (ff.vx + Math.sin(ff.phase * 0.7) * 0.003) * dt;
    ff.y += (ff.vy + Math.cos(ff.phase * 0.5) * 0.0025) * dt;
    if (ff.x < 0.22) ff.x = 0.74;
    if (ff.x > 0.76) ff.x = 0.24;
    if (ff.y < 0.22) ff.y = 0.78;
    if (ff.y > 0.80) ff.y = 0.24;
  }

  return events;
}

export function addDiscovery(progress: SavedProgress, id: string): SavedProgress {
  if (progress.discoveredIds.includes(id)) return progress;
  return {
    ...progress,
    discoveredIds: [...progress.discoveredIds, id],
  };
}

export function recordQuizSolved(progress: SavedProgress, habitatId: HabitatId): SavedProgress {
  if (progress.solvedQuizzes.includes(habitatId)) return progress;
  return {
    ...progress,
    solvedQuizzes: [...progress.solvedQuizzes, habitatId],
  };
}

export function recordCaughtFish(
  progress: SavedProgress,
  record: CaughtFishRecord,
  shellReward = 12,
  baitId: BaitId = 'herb'
): SavedProgress {
  return applyCatchToProgress(progress, record, shellReward, baitId);
}

const STORAGE_KEY = 'tide_isle_ecology_progress_v1';

export function loadSavedProgress(): SavedProgress {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return createDefaultProgress();
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultProgress();
    const parsed = JSON.parse(raw) as Partial<SavedProgress>;
    return normalizeProgress(parsed);
  } catch {
    return createDefaultProgress();
  }
}

export function saveProgress(progress: SavedProgress): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors cleanly
  }
}
