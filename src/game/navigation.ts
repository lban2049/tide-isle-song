import type { HabitatId, Vec2 } from './types';
import { getHabitatById, getLandAnimalById, HABITATS, WORLD_HEIGHT, WORLD_WIDTH } from './worldData';

/**
 * Outer walkable landmass silhouette measured directly on island_diorama_main_1796975039861.jpg.
 * Includes grassy hills, lakeside rim, east sandy beach, cottage terrace, and estuary banks.
 */
export const ISLAND_LAND_POLYGON: Vec2[] = [
  { x: 0.21, y: 0.28 },
  { x: 0.25, y: 0.17 },
  { x: 0.39, y: 0.14 },
  { x: 0.51, y: 0.22 },
  { x: 0.63, y: 0.19 },
  { x: 0.70, y: 0.26 },
  { x: 0.68, y: 0.34 },
  { x: 0.74, y: 0.43 },
  { x: 0.79, y: 0.54 },
  { x: 0.74, y: 0.63 },
  { x: 0.68, y: 0.70 },
  { x: 0.57, y: 0.80 },
  { x: 0.43, y: 0.86 },
  { x: 0.29, y: 0.85 },
  { x: 0.22, y: 0.76 },
  { x: 0.18, y: 0.65 },
  { x: 0.17, y: 0.47 },
];

// Wooden arch bridge spanning the mountain stream (always walkable!)
export const BRIDGE_POLYGON: Vec2[] = [
  { x: 0.445, y: 0.452 },
  { x: 0.525, y: 0.452 },
  { x: 0.525, y: 0.515 },
  { x: 0.445, y: 0.515 },
];

// Wooden fishing pier extending out over the southern ocean bay (always walkable!)
export const PIER_POLYGON: Vec2[] = [
  { x: 0.642, y: 0.652 },
  { x: 0.718, y: 0.694 },
  { x: 0.700, y: 0.736 },
  { x: 0.630, y: 0.692 },
];

function pointInPoly(point: Vec2, polygon: Vec2[]): boolean {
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

export function worldDist(a: Vec2, b: Vec2): number {
  const dx = (a.x - b.x) * (WORLD_WIDTH / WORLD_HEIGHT);
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

function pointToSegmentWorldDist(p: Vec2, a: Vec2, b: Vec2): number {
  const aspect = WORLD_WIDTH / WORLD_HEIGHT;
  const px = p.x * aspect;
  const py = p.y;
  const ax = a.x * aspect;
  const ay = a.y;
  const bx = b.x * aspect;
  const by = b.y;
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby;
  if (lenSq < 1e-10) {
    return Math.hypot(px - ax, py - ay);
  }
  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby) / lenSq));
  const cx = ax + abx * t;
  const cy = ay + aby * t;
  return Math.hypot(px - cx, py - cy);
}

/**
 * Finds the water habitat closest to any position on the island by measuring
 * aspect-corrected distance to each habitat's water shoreline and fishing spot.
 */
export function findNearestHabitatToPoint(point: Vec2): HabitatId {
  let bestId: HabitatId = 'ocean';
  let bestDist = Infinity;

  for (const h of HABITATS) {
    let minD = worldDist(point, h.fishermanStandPos);
    if (pointInPoly(point, h.waterPolygon)) {
      minD = 0;
    } else {
      const poly = h.waterPolygon;
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i];
        const b = poly[(i + 1) % poly.length];
        const d = pointToSegmentWorldDist(point, a, b);
        if (d < minD) minD = d;
      }
    }

    if (minD < bestDist) {
      bestDist = minD;
      bestId = h.id;
    }
  }

  return bestId;
}

/**
 * Returns true if the world-normalized point is dry walkable ground, bridge, or wooden pier.
 */
export function isWalkableLand(point: Vec2): boolean {
  if (point.x < 0.12 || point.x > 0.85 || point.y < 0.12 || point.y > 0.88) {
    return false;
  }
  if (pointInPoly(point, BRIDGE_POLYGON) || pointInPoly(point, PIER_POLYGON)) {
    return true;
  }
  if (!pointInPoly(point, ISLAND_LAND_POLYGON)) {
    return false;
  }
  const lake = getHabitatById('lake');
  const stream = getHabitatById('stream');
  const estuary = getHabitatById('estuary');
  const coral = getHabitatById('coral');
  if (
    pointInPoly(point, lake.waterPolygon) ||
    pointInPoly(point, stream.waterPolygon) ||
    pointInPoly(point, estuary.waterPolygon) ||
    pointInPoly(point, coral.waterPolygon)
  ) {
    return false;
  }
  return true;
}

/**
 * Projects any click/position onto the nearest valid walkable land point (for shoreline sliding).
 */
export function clampToWalkableLand(point: Vec2): Vec2 {
  if (isWalkableLand(point)) return { x: point.x, y: point.y };

  // Search expanding concentric rings for the closest valid shore/land point
  const rings = [0.014, 0.028, 0.045, 0.068, 0.095, 0.13, 0.17];
  const dirs = 16;
  for (const r of rings) {
    let best: Vec2 | null = null;
    let bestD = Infinity;
    for (let i = 0; i < dirs; i++) {
      const a = (Math.PI * 2 * i) / dirs;
      const cand = {
        x: point.x + Math.cos(a) * r,
        y: point.y + Math.sin(a) * r * 0.85,
      };
      if (isWalkableLand(cand)) {
        const d = worldDist(point, cand);
        if (d < bestD) {
          bestD = d;
          best = cand;
        }
      }
    }
    if (best) return best;
  }

  // Safe meadow fallback
  return { x: 0.60, y: 0.54 };
}

/**
 * Checks whether walking straight from a -> b stays strictly on walkable land / bridge / pier.
 */
export function hasLineOfSightOnLand(a: Vec2, b: Vec2, samples = 14): boolean {
  for (let i = 1; i < samples; i++) {
    const t = i / samples;
    const pt = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    if (!isWalkableLand(pt)) return false;
  }
  return true;
}

interface TrailNode {
  id: string;
  pos: Vec2;
  neighbors: string[];
}

// Connected scenic footpath graph mirroring the painted dirt paths & wooden bridge on the island
const ISLAND_TRAIL_NODES: TrailNode[] = [
  { id: 'pier', pos: { x: 0.692, y: 0.704 }, neighbors: ['cottage'] },
  { id: 'cottage', pos: { x: 0.648, y: 0.648 }, neighbors: ['pier', 'meadow', 'east_beach', 'south_woods'] },
  { id: 'meadow', pos: { x: 0.595, y: 0.515 }, neighbors: ['cottage', 'bridge_e', 'east_beach', 'pine_bluff'] },
  { id: 'east_beach', pos: { x: 0.742, y: 0.535 }, neighbors: ['cottage', 'meadow', 'north_beach'] },
  { id: 'north_beach', pos: { x: 0.692, y: 0.395 }, neighbors: ['east_beach', 'pine_bluff', 'meadow'] },
  { id: 'pine_bluff', pos: { x: 0.585, y: 0.258 }, neighbors: ['meadow', 'north_beach'] },
  { id: 'bridge_e', pos: { x: 0.522, y: 0.492 }, neighbors: ['meadow', 'bridge_mid', 'south_woods'] },
  { id: 'bridge_mid', pos: { x: 0.486, y: 0.482 }, neighbors: ['bridge_e', 'bridge_w'] },
  { id: 'bridge_w', pos: { x: 0.448, y: 0.478 }, neighbors: ['bridge_mid', 'west_path', 'lake_east'] },
  { id: 'lake_east', pos: { x: 0.382, y: 0.365 }, neighbors: ['bridge_w', 'lake_south', 'west_path'] },
  { id: 'lake_south', pos: { x: 0.338, y: 0.366 }, neighbors: ['lake_east', 'west_path'] },
  { id: 'west_path', pos: { x: 0.355, y: 0.555 }, neighbors: ['bridge_w', 'lake_east', 'lake_south', 'estuary_north', 'estuary_west'] },
  { id: 'estuary_north', pos: { x: 0.285, y: 0.652 }, neighbors: ['west_path', 'estuary_west'] },
  { id: 'estuary_west', pos: { x: 0.248, y: 0.728 }, neighbors: ['west_path', 'estuary_north', 'estuary_south'] },
  { id: 'estuary_south', pos: { x: 0.365, y: 0.798 }, neighbors: ['estuary_west', 'south_woods'] },
  { id: 'south_woods', pos: { x: 0.515, y: 0.745 }, neighbors: ['cottage', 'bridge_e', 'estuary_south'] },
];

const NODE_MAP = new Map(ISLAND_TRAIL_NODES.map((n) => [n.id, n]));

function findBestEntryNode(pt: Vec2): TrailNode {
  // Prefer a trail node with direct unobstructed line-of-sight on land
  let bestLos: TrailNode | null = null;
  let bestLosDist = Infinity;
  let bestAny = ISLAND_TRAIL_NODES[0];
  let bestAnyDist = Infinity;

  for (const node of ISLAND_TRAIL_NODES) {
    const d = worldDist(pt, node.pos);
    if (d < bestAnyDist) {
      bestAnyDist = d;
      bestAny = node;
    }
    if (d < bestLosDist && hasLineOfSightOnLand(pt, node.pos, 10)) {
      bestLosDist = d;
      bestLos = node;
    }
  }
  return bestLos ?? bestAny;
}

/**
 * Computes a smooth, land-locked walking path from `from` to `to`,
 * automatically routing over the wooden arch bridge when crossing the mountain stream.
 */
export function computeWalkPath(from: Vec2, rawTo: Vec2): Vec2[] {
  const to = clampToWalkableLand(rawTo);
  if (worldDist(from, to) < 0.008) {
    return [];
  }
  if (hasLineOfSightOnLand(from, to)) {
    return [to];
  }

  const startNode = findBestEntryNode(from);
  const endNode = findBestEntryNode(to);

  // Dijkstra shortest path over the island trail graph
  const dist = new Map<string, number>();
  const prev = new Map<string, string | null>();
  const unvisited = new Set<string>(ISLAND_TRAIL_NODES.map((n) => n.id));

  for (const n of ISLAND_TRAIL_NODES) {
    dist.set(n.id, Infinity);
    prev.set(n.id, null);
  }
  dist.set(startNode.id, 0);

  while (unvisited.size > 0) {
    let currId: string | null = null;
    let currDist = Infinity;
    for (const id of unvisited) {
      const d = dist.get(id) ?? Infinity;
      if (d < currDist) {
        currDist = d;
        currId = id;
      }
    }
    if (!currId || currId === endNode.id) break;
    unvisited.delete(currId);

    const currNode = NODE_MAP.get(currId)!;
    for (const nextId of currNode.neighbors) {
      if (!unvisited.has(nextId)) continue;
      const nextNode = NODE_MAP.get(nextId)!;
      const alt = currDist + worldDist(currNode.pos, nextNode.pos);
      if (alt < (dist.get(nextId) ?? Infinity)) {
        dist.set(nextId, alt);
        prev.set(nextId, currId);
      }
    }
  }

  const rawPoints: Vec2[] = [];
  let trace: string | null = endNode.id;
  while (trace) {
    const node = NODE_MAP.get(trace);
    if (node) rawPoints.unshift({ ...node.pos });
    trace = prev.get(trace) ?? null;
  }
  rawPoints.push(to);

  // Smooth out redundant intermediate waypoints whenever direct line-of-sight on land exists
  const smoothed: Vec2[] = [];
  let anchor = from;
  let idx = 0;
  while (idx < rawPoints.length) {
    let furthest = idx;
    for (let j = rawPoints.length - 1; j > idx; j--) {
      if (hasLineOfSightOnLand(anchor, rawPoints[j], 14)) {
        furthest = j;
        break;
      }
    }
    const nextPt = rawPoints[furthest];
    if (worldDist(anchor, nextPt) >= 0.008) {
      smoothed.push(nextPt);
      anchor = nextPt;
    }
    idx = furthest + 1;
  }

  return smoothed.length > 0 ? smoothed : [to];
}

export interface AnimalStandSpot {
  pos: Vec2;
  fishermanFacing: -1 | 1;
  animalFacing: -1 | 1;
}

/**
 * Curated dry-land standing spots right beside each of the 6 island animals so
 * the character stands naturally face-to-face with every creature during interaction.
 */
const CURATED_ANIMAL_STAND_SPOTS: Record<string, AnimalStandSpot> = {
  animal_cat: {
    pos: { x: 0.634, y: 0.646 },
    fishermanFacing: 1,
    animalFacing: -1,
  },
  animal_deer: {
    pos: { x: 0.572, y: 0.506 },
    fishermanFacing: 1,
    animalFacing: -1,
  },
  animal_fox: {
    pos: { x: 0.578, y: 0.252 },
    fishermanFacing: 1,
    animalFacing: -1,
  },
  animal_crab: {
    pos: { x: 0.742, y: 0.532 },
    fishermanFacing: 1,
    animalFacing: -1,
  },
  animal_egret: {
    pos: { x: 0.285, y: 0.652 },
    fishermanFacing: 1,
    animalFacing: -1,
  },
  animal_frog: {
    pos: { x: 0.336, y: 0.366 },
    fishermanFacing: -1,
    animalFacing: 1,
  },
};

export function getAnimalStandSpot(animalId: string): AnimalStandSpot {
  const curated = CURATED_ANIMAL_STAND_SPOTS[animalId];
  if (curated) return curated;
  const def = getLandAnimalById(animalId);
  if (!def) {
    return { pos: { x: 0.60, y: 0.54 }, fishermanFacing: 1, animalFacing: -1 };
  }
  const cand = clampToWalkableLand({ x: def.homePos.x - 0.032, y: def.homePos.y + 0.008 });
  const face: -1 | 1 = def.homePos.x >= cand.x ? 1 : -1;
  return {
    pos: cand,
    fishermanFacing: face,
    animalFacing: (face * -1) as -1 | 1,
  };
}

/**
 * Smoothly moves the fisherman by a normalized keyboard input vector `(ix, iy)`
 * with automatic wall/shoreline sliding so the player never snags on water edges.
 */
export function stepKeyboardMove(
  pos: Vec2,
  inputX: number,
  inputY: number,
  dt: number,
  speed = 0.145
): { nextPos: Vec2; moved: boolean } {
  const mag = Math.hypot(inputX, inputY);
  if (mag < 1e-4) return { nextPos: pos, moved: false };

  const nx = inputX / mag;
  const ny = inputY / mag;
  // Aspect-correct X speed so diagonal & horizontal/vertical speeds feel visually uniform on 16:9
  const dx = nx * speed * (WORLD_HEIGHT / WORLD_WIDTH) * dt;
  const dy = ny * speed * dt;

  const fullCand = { x: pos.x + dx, y: pos.y + dy };
  if (isWalkableLand(fullCand)) {
    return { nextPos: fullCand, moved: true };
  }

  // Try sliding along X or Y axis independently for smooth shoreline gliding
  const xCand = { x: pos.x + dx, y: pos.y };
  if (Math.abs(dx) > 1e-5 && isWalkableLand(xCand)) {
    return { nextPos: xCand, moved: true };
  }

  const yCand = { x: pos.x, y: pos.y + dy };
  if (Math.abs(dy) > 1e-5 && isWalkableLand(yCand)) {
    return { nextPos: yCand, moved: true };
  }

  return { nextPos: pos, moved: false };
}
