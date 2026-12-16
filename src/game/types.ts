export type GameMode = 'title' | 'playing' | 'paused';

export type TimeOfDay = 'day' | 'dusk';

export type HabitatId = 'lake' | 'stream' | 'estuary' | 'coral' | 'ocean';

export type FishVisualKind =
  | 'koi'
  | 'mandarin'
  | 'trout'
  | 'dace'
  | 'mudskipper'
  | 'seabass'
  | 'clownfish'
  | 'bluetang'
  | 'tuna'
  | 'manta';

export type LandAnimalKind = 'egret' | 'cat' | 'deer' | 'fox' | 'crab' | 'frog';

export interface Vec2 {
  x: number;
  y: number;
}

export interface QuizQuestion {
  prompt: string;
  options: [string, string];
  correctIndex: 0 | 1;
  explanation: string;
  observationPrompt: string;
}

export interface HabitatDefinition {
  id: HabitatId;
  name: string;
  subtitle: string;
  waterType: string;
  salinityLabel: string;
  flowLabel: string;
  description: string;
  pinPos: Vec2;
  focusCenter: Vec2;
  focusZoom: number;
  fishermanStandPos: Vec2;
  fishermanCastTarget: Vec2;
  fishermanFacing: -1 | 1;
  waterPolygon: Vec2[];
  accentColor: string;
  quiz: QuizQuestion;
}

export interface FishSpecies {
  id: string;
  name: string;
  englishName: string;
  habitatId: HabitatId;
  visualKind: FishVisualKind;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  lengthCmRange: [number, number];
  speed: number;
  size: number;
  fact: string;
  habitatNote: string;
  diet: string;
}

export interface FishInstance {
  instanceId: string;
  speciesId: string;
  habitatId: HabitatId;
  visualKind: FishVisualKind;
  x: number;
  y: number;
  angle: number;
  speed: number;
  baseSpeed: number;
  size: number;
  phase: number;
  waypoints: Vec2[];
  waypointIndex: number;
  burstTimer: number;
  leapTimer: number;
  attractedToBait: boolean;
  underBridgeAlpha: number;
}

export interface LandAnimalDefinition {
  id: string;
  kind: LandAnimalKind;
  name: string;
  englishName: string;
  zoneLabel: string;
  homePos: Vec2;
  facing: -1 | 1;
  scale: number;
  hitRadius: number;
  reactionCall: string;
  fact: string;
  behaviorNote: string;
  primaryColor: string;
  accentColor: string;
}

export interface LandAnimalState {
  id: string;
  kind: LandAnimalKind;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  facing: -1 | 1;
  idlePhase: number;
  reactTimer: number;
  reactDuration: number;
  speechText: string | null;
  speechTimer: number;
}

export type FishingPhase = 'idle' | 'casting' | 'waiting' | 'biting' | 'fighting' | 'reeling';

export type BaitId = 'herb' | 'insect' | 'shrimp' | 'lure';

export type RodTier = 1 | 2 | 3;

export interface BaitDefinition {
  id: BaitId;
  name: string;
  preferredHabitats: HabitatId[];
  costShells: number;
  packSize: number;
  infinite?: boolean;
  description: string;
  accentColor: string;
}

export interface FishKingDefinition {
  habitatId: HabitatId;
  baseSpeciesId: string;
  kingName: string;
  lengthCmRange: [number, number];
  shellBonus: number;
  difficulty: number;
}

export interface CaughtFishRecord {
  id: string;
  speciesId: string;
  name: string;
  habitatId: HabitatId;
  lengthCm: number;
  caughtAt: number;
  isKing?: boolean;
  fedToAnimal?: boolean;
}

export interface FightingState {
  speciesId: string;
  speciesName: string;
  isKing: boolean;
  progress: number; // 0..100
  tension: number; // 0..100
  fishPulling: boolean;
  pullTimer: number;
  difficulty: number; // 0.8..1.8
  reelingInput: boolean;
}

export type PendingFishermanAction =
  | { type: 'animal'; animalId: string }
  | { type: 'fish'; habitatId: HabitatId; baitId: BaitId };

export interface WalkMarker {
  x: number;
  y: number;
  timer: number;
  maxTimer: number;
}

export interface FishermanState {
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  facing: -1 | 1;
  habitatId: HabitatId;
  selectedBait: BaitId;
  phase: FishingPhase;
  phaseTimer: number;
  waitDuration: number;
  bobberX: number;
  bobberY: number;
  castTargetX: number;
  castTargetY: number;
  hookedSpeciesId: string | null;
  hookedIsKing: boolean;
  fighting: FightingState | null;
  speechText: string | null;
  speechTimer: number;
  idlePhase: number;
  greetTimer: number;
  walkPath: Vec2[];
  walkPhase: number;
  isWalking: boolean;
  walkMarker: WalkMarker | null;
  pendingAction: PendingFishermanAction | null;
  lineInWater: boolean;
}

export interface DriftBottleEntity {
  id: string;
  active: boolean;
  x: number;
  y: number;
  baseX: number;
  baseY: number;
  bobPhase: number;
}

export interface ActiveBuffs {
  egretKingHabitat: HabitatId | null;
  deerCalmCharges: number;
  frogSwiftCharges: number;
}

export interface WaterRipple {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
  speed: number;
}

export interface AmbientParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  size: number;
  kind: 'firefly' | 'foam' | 'splash' | 'heart' | 'sparkle';
  life: number;
  maxLife: number;
  color: string;
}

export interface CameraState {
  centerX: number;
  centerY: number;
  zoom: number;
  targetCenterX: number;
  targetCenterY: number;
  targetZoom: number;
}

export interface BottleQuestReward {
  shells: number;
  baits?: Partial<Record<BaitId, number>>;
  badgeLabel?: string;
}

export interface BottleQuestDefinition {
  id: string;
  title: string;
  sender: string;
  story: string;
  objectiveText: string;
  targetCount: number;
  reward: BottleQuestReward;
}

export interface SavedProgress {
  discoveredIds: string[];
  solvedQuizzes: HabitatId[];
  caughtFish: CaughtFishRecord[];
  shells: number;
  baits: Record<BaitId, number>;
  rodTier: RodTier;
  animalBonds: Record<string, number>;
  claimedQuestIds: string[];
  bottlesOpened: number;
  caughtKings: HabitatId[];
  bestLengths: Record<string, number>;
  totalFedCount: number;
  streamInsectCatches: number;
}

export interface SelectionTarget {
  type: 'fish' | 'animal' | 'fisherman' | 'bottle';
  id: string;
}

export interface WorldSimulationState {
  time: number;
  camera: CameraState;
  fishes: FishInstance[];
  animals: LandAnimalState[];
  fisherman: FishermanState;
  bottle: DriftBottleEntity;
  buffs: ActiveBuffs;
  ripples: WaterRipple[];
  particles: AmbientParticle[];
  fireflies: AmbientParticle[];
  hoveredEntity: SelectionTarget | null;
}

