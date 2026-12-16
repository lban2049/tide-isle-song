import type {
  ActiveBuffs,
  BaitDefinition,
  BaitId,
  BottleQuestDefinition,
  CaughtFishRecord,
  FightingState,
  FishKingDefinition,
  HabitatId,
  LandAnimalKind,
  RodTier,
  SavedProgress,
  Vec2,
} from './types';
import { getHabitatById, getLandAnimalById, getSpeciesById } from './worldData';

export const MAX_ANIMAL_BOND = 3;

export const BAITS: BaitDefinition[] = [
  {
    id: 'herb',
    name: '水草团',
    preferredHabitats: ['lake'],
    costShells: 0,
    packSize: 1,
    infinite: true,
    description: '岛上随手可揉的清香草团，免费无限用，最招翠玉山湖的锦鲤与鳜鱼喜欢。',
    accentColor: '#3a8c5f',
  },
  {
    id: 'insect',
    name: '溪虫饵',
    preferredHabitats: ['stream'],
    costShells: 12,
    packSize: 4,
    description: '山溪石间捉来的活蹦溪虫，清涧石溪的虹鳟与溪哥一见便会逆流抢食。',
    accentColor: '#c27d2e',
  },
  {
    id: 'shrimp',
    name: '鲜虾米',
    preferredHabitats: ['estuary', 'coral'],
    costShells: 16,
    packSize: 4,
    description: '带着潮水鲜气的小虾仁，对入海滩涂与珊瑚浅湾的鱼群有极强吸引力。',
    accentColor: '#d96b43',
  },
  {
    id: 'lure',
    name: '贝壳拟饵',
    preferredHabitats: ['ocean'],
    costShells: 24,
    packSize: 3,
    description: '渔翁用珍珠母贝打磨的反光拟饵，专为深蓝外海的大型金枪鱼与鱼王准备。',
    accentColor: '#2c6e91',
  },
];

export interface RodDefinition {
  tier: RodTier;
  name: string;
  costShells: number;
  tensionResistance: number; // multiplier < 1 reduces tension gain
  reelPower: number; // multiplier > 1 increases reel speed
  kingBonusChance: number;
  description: string;
}

export const ROD_TIERS: RodDefinition[] = [
  {
    tier: 1,
    name: '青竹钓竿',
    costShells: 0,
    tensionResistance: 1.0,
    reelPower: 1.0,
    kingBonusChance: 0,
    description: '渔翁日常用的山间青竹竿，轻巧顺手，适合初探海岛五处水域。',
  },
  {
    tier: 2,
    name: '湘妃韧竹竿',
    costShells: 75,
    tensionResistance: 0.82,
    reelPower: 1.18,
    kingBonusChance: 0.08,
    description: '柔韧弹性更佳，大鱼发力冲刺时鱼线更不易绷紧，更易引出水域鱼王。',
  },
  {
    tier: 3,
    name: '汐屿灵竹竿',
    costShells: 165,
    tensionResistance: 0.68,
    reelPower: 1.35,
    kingBonusChance: 0.16,
    description: '采海岛晨露老竹精制而成，遛起巨型蓝鳍金枪鱼王亦如闲庭信步。',
  },
];

export const FISH_KINGS: Record<HabitatId, FishKingDefinition> = {
  lake: {
    habitatId: 'lake',
    baseSpeciesId: 'koi',
    kingName: '金鳞御锦鲤',
    lengthCmRange: [70, 96],
    shellBonus: 35,
    difficulty: 1.25,
  },
  stream: {
    habitatId: 'stream',
    baseSpeciesId: 'trout',
    kingName: '玉涧大虹鳟',
    lengthCmRange: [56, 84],
    shellBonus: 38,
    difficulty: 1.35,
  },
  estuary: {
    habitatId: 'estuary',
    baseSpeciesId: 'seabass',
    kingName: '潮汐银鳞鲈王',
    lengthCmRange: [76, 114],
    shellBonus: 42,
    difficulty: 1.4,
  },
  coral: {
    habitatId: 'coral',
    baseSpeciesId: 'bluetang',
    kingName: '琉璃礁王蓝吊',
    lengthCmRange: [34, 52],
    shellBonus: 44,
    difficulty: 1.32,
  },
  ocean: {
    habitatId: 'ocean',
    baseSpeciesId: 'tuna',
    kingName: '深洋巨鳍蓝枪',
    lengthCmRange: [195, 285],
    shellBonus: 55,
    difficulty: 1.58,
  },
};

export interface AnimalBondProfile {
  kind: LandAnimalKind;
  favoriteFoodLabel: string;
  foodType: 'fish' | 'herb' | 'insect' | 'shrimp';
  skillTitle: string;
  skillSummary: string;
  fedSpeech: string;
}

export const ANIMAL_BOND_PROFILES: Record<LandAnimalKind, AnimalBondProfile> = {
  egret: {
    kind: 'egret',
    favoriteFoodLabel: '任意鲜鱼',
    foodType: 'fish',
    skillTitle: '白鹭巡水 · 标记鱼王',
    skillSummary: '投喂鲜鱼后，白鹭展翅侦察水面，下一竿必在标记水域引出传说鱼王！',
    fedSpeech: '唳——！我瞧见金纹鱼王的踪迹啦！',
  },
  cat: {
    kind: 'cat',
    favoriteFoodLabel: '任意鲜鱼',
    foodType: 'fish',
    skillTitle: '橘猫寻宝 · 叼回贝壳与饵',
    skillSummary: '投喂鲜鱼后，橘猫满足撒娇并从沙滩叼回贝壳币与高级鱼饵。',
    fedSpeech: '喵呜～超鲜！这是我在海滩捡的谢礼！',
  },
  deer: {
    kind: 'deer',
    favoriteFoodLabel: '水草团（免费）',
    foodType: 'herb',
    skillTitle: '林涧静气 · 稳线护竿',
    skillSummary: '投喂水草团后，获赠「林涧静气」：接下来 2 次遛鱼张力增幅降低 30%。',
    fedSpeech: '呦呦～山风清凉，拉竿稳稳的！',
  },
  fox: {
    kind: 'fox',
    favoriteFoodLabel: '鲜鱼或溪虫饵',
    foodType: 'insect',
    skillTitle: '赤狐引路 · 召来漂流瓶',
    skillSummary: '投喂溪虫饵（或鲜鱼）后，赤狐灵巧带路，海面立刻漂来新漂流瓶并赠贝壳。',
    fedSpeech: '嘤嘤～快看海边，有玻璃瓶漂过来了！',
  },
  crab: {
    kind: 'crab',
    favoriteFoodLabel: '鲜虾米',
    foodType: 'shrimp',
    skillTitle: '招潮掘沙 · 翻出珍珠贝',
    skillSummary: '投喂鲜虾米后，招潮蟹舞螯挖沙，赠你贝壳币与一枚贝壳拟饵。',
    fedSpeech: '咔嗒咔嗒！沙子底下藏着亮晶晶的贝壳！',
  },
  frog: {
    kind: 'frog',
    favoriteFoodLabel: '溪虫饵',
    foodType: 'insect',
    skillTitle: '荷畔蛙歌 · 唤鱼速咬',
    skillSummary: '投喂溪虫饵后，清脆蛙鸣唤醒水脉，接下来 3 次垂钓等待咬钩时间减半！',
    fedSpeech: '呱呱～鱼儿们听见歌声都游过来啦！',
  },
};

export const DRIFT_BOTTLE_ANCHORS: Vec2[] = [
  { x: 0.16, y: 0.62 },
  { x: 0.84, y: 0.25 },
  { x: 0.78, y: 0.86 },
  { x: 0.21, y: 0.82 },
  { x: 0.89, y: 0.62 },
];

export const BOTTLE_QUESTS: BottleQuestDefinition[] = [
  {
    id: 'quest_first_catch',
    title: '初访汐屿',
    sender: '远航的画师',
    story: '听说汐屿五处水域各藏灵鱼，若你已登上木栈码头，不妨甩出第一竿试试手感。',
    objectiveText: '任意水域钓起 1 尾鱼儿',
    targetCount: 1,
    reward: { shells: 25, baits: { insect: 3 } },
  },
  {
    id: 'quest_feed_cat',
    title: '橘猫的午茶',
    sender: '木屋老友',
    story: '渔舍门前的橘猫总爱守在栈桥边数鱼篓，分它一尾新鲜鱼儿，它会送你海滩小礼。',
    objectiveText: '向渔舍橘猫投喂 1 次鲜鱼',
    targetCount: 1,
    reward: { shells: 30, baits: { shrimp: 3 } },
  },
  {
    id: 'quest_stream_insect',
    title: '溪涧清风',
    sender: '山间采茶人',
    story: '木拱桥下的石溪清冽富氧，换上「溪虫饵」在此下竿，最容易钓到逆流而上的溪流鱼。',
    objectiveText: '用溪虫饵在清涧石溪钓获 1 尾鱼',
    targetCount: 1,
    reward: { shells: 35, baits: { lure: 2 } },
  },
  {
    id: 'quest_big_fish',
    title: '白鹭的指引',
    sender: '潮汐观测员',
    story: '浅滩白鹭眼力极佳，喂饱它后会替你寻找大鱼踪迹——试试钓起一尾体长超过 40 cm 的大鱼吧！',
    objectiveText: '钓获 1 尾体长 ≥ 40 cm 的海岛鱼',
    targetCount: 1,
    reward: { shells: 45, baits: { shrimp: 3, lure: 1 } },
  },
  {
    id: 'quest_coral_pair',
    title: '珊瑚寻色',
    sender: '潜水博物家',
    story: '海岛东岸的珊瑚浅湾阳光透彻，把小丑鱼和拟刺尾鲷（蓝吊）都收录进你的生态图鉴吧。',
    objectiveText: '图鉴收录小丑鱼与蓝吊（2 种）',
    targetCount: 2,
    reward: { shells: 50, baits: { lure: 3 } },
  },
  {
    id: 'quest_three_friends',
    title: '岛上挚友',
    sender: '守灯人',
    story: '汐屿不止有游鱼，岸边与林间的 6 位小邻居也各有绝活，试着和至少 3 种动物交朋友吧。',
    objectiveText: '与 3 种陆栖动物好感度达到 1 心',
    targetCount: 3,
    reward: { shells: 60, baits: { insect: 2, shrimp: 2, lure: 2 } },
  },
  {
    id: 'quest_scholar',
    title: '水脉见闻录',
    sender: '海岛志编修',
    story: '不同咸度与流速孕育了迥异的鱼群。答对 2 处水域的生态观察题，并捞起 2 只漂流瓶吧。',
    objectiveText: '完成 2 处水域观察题且捞起 2 只漂流瓶',
    targetCount: 4,
    reward: { shells: 70, baits: { lure: 3 } },
  },
  {
    id: 'quest_fish_king',
    title: '汐屿鱼王录',
    sender: '汐屿老渔翁',
    story: '五大水域各自隐居着一尾传说「水域鱼王」。配好鱼饵，或者请白鹭带路，去迎战鱼王吧！',
    objectiveText: '在任意水域钓获 1 尾传说鱼王',
    targetCount: 1,
    reward: { shells: 120, badgeLabel: '汐屿渔圣' },
  },
];

export function getBaitById(id: BaitId): BaitDefinition {
  return BAITS.find((b) => b.id === id) ?? BAITS[0];
}

export function getRodByTier(tier: RodTier): RodDefinition {
  return ROD_TIERS.find((r) => r.tier === tier) ?? ROD_TIERS[0];
}

export function isBaitMatchedToHabitat(baitId: BaitId, habitatId: HabitatId): boolean {
  return getBaitById(baitId).preferredHabitats.includes(habitatId);
}

export function getRecommendedBaitForHabitat(habitatId: HabitatId): BaitId {
  const matched = BAITS.find((b) => b.preferredHabitats.includes(habitatId));
  return matched ? matched.id : 'herb';
}

export function createDefaultProgress(): SavedProgress {
  return {
    discoveredIds: [],
    solvedQuizzes: [],
    caughtFish: [],
    shells: 30,
    baits: {
      herb: 99,
      insect: 6,
      shrimp: 6,
      lure: 4,
    },
    rodTier: 1,
    animalBonds: {},
    claimedQuestIds: [],
    bottlesOpened: 0,
    caughtKings: [],
    bestLengths: {},
    totalFedCount: 0,
    streamInsectCatches: 0,
  };
}

export function normalizeProgress(raw: Partial<SavedProgress> | null | undefined): SavedProgress {
  const base = createDefaultProgress();
  if (!raw || typeof raw !== 'object') return base;
  const caughtFish: CaughtFishRecord[] = Array.isArray(raw.caughtFish)
    ? raw.caughtFish.map((item, idx) => ({
        id: item.id || `fish_legacy_${item.caughtAt ?? idx}_${idx}`,
        speciesId: item.speciesId,
        name: item.name,
        habitatId: item.habitatId,
        lengthCm: item.lengthCm,
        caughtAt: item.caughtAt ?? Date.now(),
        isKing: Boolean(item.isKing),
        fedToAnimal: Boolean(item.fedToAnimal),
      }))
    : [];

  return {
    discoveredIds: Array.isArray(raw.discoveredIds) ? raw.discoveredIds : [],
    solvedQuizzes: Array.isArray(raw.solvedQuizzes) ? raw.solvedQuizzes : [],
    caughtFish,
    shells: typeof raw.shells === 'number' && Number.isFinite(raw.shells) ? Math.max(0, Math.round(raw.shells)) : base.shells,
    baits: {
      herb: 99,
      insect: typeof raw.baits?.insect === 'number' ? Math.max(0, Math.round(raw.baits.insect)) : base.baits.insect,
      shrimp: typeof raw.baits?.shrimp === 'number' ? Math.max(0, Math.round(raw.baits.shrimp)) : base.baits.shrimp,
      lure: typeof raw.baits?.lure === 'number' ? Math.max(0, Math.round(raw.baits.lure)) : base.baits.lure,
    },
    rodTier: raw.rodTier === 2 || raw.rodTier === 3 ? raw.rodTier : 1,
    animalBonds: raw.animalBonds && typeof raw.animalBonds === 'object' ? { ...raw.animalBonds } : {},
    claimedQuestIds: Array.isArray(raw.claimedQuestIds) ? raw.claimedQuestIds : [],
    bottlesOpened: typeof raw.bottlesOpened === 'number' ? Math.max(0, Math.round(raw.bottlesOpened)) : 0,
    caughtKings: Array.isArray(raw.caughtKings) ? raw.caughtKings : [],
    bestLengths: raw.bestLengths && typeof raw.bestLengths === 'object' ? { ...raw.bestLengths } : {},
    totalFedCount: typeof raw.totalFedCount === 'number' ? Math.max(0, Math.round(raw.totalFedCount)) : 0,
    streamInsectCatches: typeof raw.streamInsectCatches === 'number' ? Math.max(0, Math.round(raw.streamInsectCatches)) : 0,
  };
}

export function canUseBait(progress: SavedProgress, baitId: BaitId): boolean {
  const def = getBaitById(baitId);
  if (def.infinite) return true;
  return (progress.baits[baitId] ?? 0) > 0;
}

export function consumeBait(progress: SavedProgress, baitId: BaitId): SavedProgress {
  const def = getBaitById(baitId);
  if (def.infinite) return progress;
  const current = progress.baits[baitId] ?? 0;
  return {
    ...progress,
    baits: {
      ...progress.baits,
      [baitId]: Math.max(0, current - 1),
    },
  };
}

export function computeWaitDuration(
  habitatId: HabitatId,
  baitId: BaitId,
  buffs: ActiveBuffs,
  seed = 0.5
): number {
  const base = 2.0 + (Math.abs(Math.sin(seed * 7.3)) * 1.1);
  const baitFactor = isBaitMatchedToHabitat(baitId, habitatId) ? 0.72 : 1.05;
  const frogFactor = buffs.frogSwiftCharges > 0 ? 0.58 : 1.0;
  return Math.max(0.9, Number((base * baitFactor * frogFactor).toFixed(2)));
}

export function rollFishKing(
  habitatId: HabitatId,
  baitId: BaitId,
  rodTier: RodTier,
  buffs: ActiveBuffs,
  randomValue: number
): boolean {
  if (buffs.egretKingHabitat === habitatId) {
    return true;
  }
  const matched = isBaitMatchedToHabitat(baitId, habitatId);
  const rod = getRodByTier(rodTier);
  const chance = (matched ? 0.28 : 0.08) + rod.kingBonusChance;
  return randomValue < chance;
}

export function createFightingState(
  speciesId: string,
  habitatId: HabitatId,
  isKing: boolean
): FightingState {
  const sp = getSpeciesById(speciesId);
  const king = FISH_KINGS[habitatId];
  const baseDifficulty =
    habitatId === 'ocean' ? 1.2 : habitatId === 'coral' || habitatId === 'estuary' ? 1.0 : 0.88;
  return {
    speciesId: isKing ? king.baseSpeciesId : speciesId,
    speciesName: isKing ? king.kingName : (sp?.name ?? '海岛灵鱼'),
    isKing,
    progress: 24,
    tension: 18,
    fishPulling: false,
    pullTimer: isKing ? 1.1 : 1.5,
    difficulty: isKing ? king.difficulty : baseDifficulty,
    reelingInput: false,
  };
}

export interface FightingStepResult {
  outcome: 'ongoing' | 'caught' | 'escaped';
  fishBurstStarted: boolean;
}

/**
 * Pure tension & reel-progress step for the soothing fishing duel.
 * Holding reel advances progress & builds tension; releasing cools tension smoothly.
 */
export function stepFighting(
  fight: FightingState,
  dt: number,
  rodTier: RodTier,
  hasDeerCalm: boolean
): FightingStepResult {
  const rod = getRodByTier(rodTier);
  const calmMult = hasDeerCalm ? 0.7 : 1.0;
  let fishBurstStarted = false;

  // Toggle between calm swim and energetic fish sprint
  fight.pullTimer -= dt;
  if (fight.pullTimer <= 0) {
    fight.fishPulling = !fight.fishPulling;
    if (fight.fishPulling) {
      fight.pullTimer = fight.isKing ? 1.25 : 0.95;
      fishBurstStarted = true;
    } else {
      fight.pullTimer = fight.isKing ? 1.45 : 1.75;
    }
  }

  if (fight.reelingInput) {
    const progressGain = (fight.fishPulling ? 11 : 27) * rod.reelPower * (1 / Math.sqrt(fight.difficulty));
    const tensionGain =
      (fight.fishPulling ? 46 : 16) * fight.difficulty * rod.tensionResistance * calmMult;
    fight.progress = Math.min(100, fight.progress + progressGain * dt);
    fight.tension = Math.min(100, fight.tension + tensionGain * dt);
  } else {
    const progressDrift = (fight.fishPulling ? 7.5 : 2.5) * fight.difficulty;
    const tensionCool = fight.fishPulling ? 24 : 38;
    fight.progress = Math.max(4, fight.progress - progressDrift * dt);
    fight.tension = Math.max(0, fight.tension - tensionCool * dt);
  }

  if (fight.tension >= 100) {
    return { outcome: 'escaped', fishBurstStarted };
  }
  if (fight.progress >= 100) {
    return { outcome: 'caught', fishBurstStarted };
  }
  return { outcome: 'ongoing', fishBurstStarted };
}

export function buildCaughtFishRecord(
  speciesId: string,
  habitatId: HabitatId,
  isKing: boolean,
  baitId: BaitId,
  randomValue = Math.random()
): { record: CaughtFishRecord; shellReward: number } {
  const sp = getSpeciesById(speciesId)!;
  const king = FISH_KINGS[habitatId];
  const matched = isBaitMatchedToHabitat(baitId, habitatId);
  const [minLen, maxLen] = isKing ? king.lengthCmRange : sp.lengthCmRange;
  const bias = matched ? Math.min(1, randomValue * 0.8 + 0.2) : randomValue;
  const lengthCm = Math.round(minLen + bias * (maxLen - minLen));

  const baseShells =
    habitatId === 'ocean' ? 18 : habitatId === 'coral' ? 14 : habitatId === 'estuary' ? 12 : 10;
  const shellReward = isKing ? baseShells + king.shellBonus : baseShells + (matched ? 4 : 0);

  return {
    record: {
      id: `catch_${Date.now()}_${Math.round(randomValue * 100000)}`,
      speciesId: sp.id,
      name: isKing ? king.kingName : sp.name,
      habitatId,
      lengthCm,
      caughtAt: Date.now(),
      isKing,
      fedToAnimal: false,
    },
    shellReward,
  };
}

export function applyCatchToProgress(
  progress: SavedProgress,
  record: CaughtFishRecord,
  shellReward: number,
  baitId: BaitId
): SavedProgress {
  const discoveredIds = progress.discoveredIds.includes(record.speciesId)
    ? progress.discoveredIds
    : [...progress.discoveredIds, record.speciesId];

  const caughtKings =
    record.isKing && !progress.caughtKings.includes(record.habitatId)
      ? [...progress.caughtKings, record.habitatId]
      : progress.caughtKings;

  const prevBest = progress.bestLengths[record.speciesId] ?? 0;
  const bestLengths =
    record.lengthCm > prevBest
      ? { ...progress.bestLengths, [record.speciesId]: record.lengthCm }
      : progress.bestLengths;

  const streamInsectCatches =
    record.habitatId === 'stream' && baitId === 'insect'
      ? progress.streamInsectCatches + 1
      : progress.streamInsectCatches;

  return {
    ...progress,
    discoveredIds,
    caughtFish: [record, ...progress.caughtFish].slice(0, 40),
    shells: progress.shells + shellReward,
    caughtKings,
    bestLengths,
    streamInsectCatches,
  };
}

export function getAvailableFishForFeeding(progress: SavedProgress): CaughtFishRecord | null {
  // Prefer regular unfed fish first so we don't accidentally feed a prized fish king unless only kings exist
  const regular = progress.caughtFish.find((f) => !f.fedToAnimal && !f.isKing);
  if (regular) return regular;
  return progress.caughtFish.find((f) => !f.fedToAnimal) ?? null;
}

export interface FeedAnimalOutcome {
  ok: boolean;
  reason?: string;
  nextProgress: SavedProgress;
  nextBuffs: ActiveBuffs;
  spawnBottle?: boolean;
  rewardSummary: string;
  speechText: string;
  newBond: number;
}

export function feedLandAnimal(
  progress: SavedProgress,
  buffs: ActiveBuffs,
  animalId: string,
  preferredTargetHabitat: HabitatId = 'lake',
  seed = 0.5
): FeedAnimalOutcome {
  const def = getLandAnimalById(animalId);
  if (!def) {
    return {
      ok: false,
      reason: '未找到该海岛生灵',
      nextProgress: progress,
      nextBuffs: buffs,
      rewardSummary: '',
      speechText: '',
      newBond: 0,
    };
  }

  const profile = ANIMAL_BOND_PROFILES[def.kind];
  let nextProgress: SavedProgress = {
    ...progress,
    baits: { ...progress.baits },
    animalBonds: { ...progress.animalBonds },
  };

  // Validate & consume preferred food
  if (profile.foodType === 'fish') {
    const fish = getAvailableFishForFeeding(progress);
    if (!fish) {
      return {
        ok: false,
        reason: '鱼篓里还没有可投喂的新鲜小鱼，先让渔翁钓一条吧！',
        nextProgress: progress,
        nextBuffs: buffs,
        rewardSummary: '',
        speechText: '',
        newBond: progress.animalBonds[animalId] ?? 0,
      };
    }
    nextProgress.caughtFish = progress.caughtFish.map((f) =>
      f.id === fish.id ? { ...f, fedToAnimal: true } : f
    );
  } else if (profile.foodType === 'insect') {
    if ((progress.baits.insect ?? 0) > 0) {
      nextProgress.baits.insect -= 1;
    } else if (def.kind === 'fox') {
      const fish = getAvailableFishForFeeding(progress);
      if (!fish) {
        return {
          ok: false,
          reason: '需要 1 份溪虫饵或 1 尾鲜鱼才能投喂海崖赤狐。',
          nextProgress: progress,
          nextBuffs: buffs,
          rewardSummary: '',
          speechText: '',
          newBond: progress.animalBonds[animalId] ?? 0,
        };
      }
      nextProgress.caughtFish = progress.caughtFish.map((f) =>
        f.id === fish.id ? { ...f, fedToAnimal: true } : f
      );
    } else {
      return {
        ok: false,
        reason: '溪虫饵用完啦，可在漂流瓶小铺用贝壳币补充！',
        nextProgress: progress,
        nextBuffs: buffs,
        rewardSummary: '',
        speechText: '',
        newBond: progress.animalBonds[animalId] ?? 0,
      };
    }
  } else if (profile.foodType === 'shrimp') {
    if ((progress.baits.shrimp ?? 0) <= 0) {
      return {
        ok: false,
        reason: '鲜虾米用完啦，可在漂流瓶小铺用贝壳币补充！',
        nextProgress: progress,
        nextBuffs: buffs,
        rewardSummary: '',
        speechText: '',
        newBond: progress.animalBonds[animalId] ?? 0,
      };
    }
    nextProgress.baits.shrimp -= 1;
  }
  // 'herb' is infinite!

  const prevBond = progress.animalBonds[animalId] ?? 0;
  const newBond = Math.min(MAX_ANIMAL_BOND, prevBond + 1);
  nextProgress.animalBonds[animalId] = newBond;
  nextProgress.totalFedCount = progress.totalFedCount + 1;
  if (!nextProgress.discoveredIds.includes(animalId)) {
    nextProgress.discoveredIds = [...nextProgress.discoveredIds, animalId];
  }

  const nextBuffs: ActiveBuffs = { ...buffs };
  let rewardSummary = '';
  let spawnBottle = false;

  if (def.kind === 'egret') {
    nextBuffs.egretKingHabitat = preferredTargetHabitat;
    const habName = getHabitatById(preferredTargetHabitat).name;
    rewardSummary = `白鹭展翅侦察！下一竿在「${habName}」必出传说鱼王`;
  } else if (def.kind === 'cat') {
    const shellBonus = 16 + newBond * 4;
    const giftBait: BaitId = seed < 0.4 ? 'insect' : seed < 0.8 ? 'shrimp' : 'lure';
    nextProgress.shells += shellBonus;
    nextProgress.baits[giftBait] += 2;
    rewardSummary = `橘猫叼回 +${shellBonus} 贝壳币 与 2 份${getBaitById(giftBait).name}！`;
  } else if (def.kind === 'deer') {
    nextBuffs.deerCalmCharges = Math.min(4, nextBuffs.deerCalmCharges + 2);
    rewardSummary = '获赠「林涧静气」（2 次遛鱼张力降低 30%）';
  } else if (def.kind === 'fox') {
    spawnBottle = true;
    nextProgress.shells += 10;
    rewardSummary = '赤狐引来 1 只全新海面漂流瓶，并赠 +10 贝壳币！';
  } else if (def.kind === 'crab') {
    const shells = 18 + newBond * 3;
    nextProgress.shells += shells;
    nextProgress.baits.lure += 1;
    rewardSummary = `招潮蟹翻出 +${shells} 贝壳币 与 1 份贝壳拟饵！`;
  } else if (def.kind === 'frog') {
    nextBuffs.frogSwiftCharges = Math.min(5, nextBuffs.frogSwiftCharges + 3);
    rewardSummary = '荷畔蛙歌生效：接下来 3 次垂钓咬钩速度翻倍！';
  }

  return {
    ok: true,
    nextProgress,
    nextBuffs,
    spawnBottle,
    rewardSummary,
    speechText: profile.fedSpeech,
    newBond,
  };
}

export interface QuestProgressView {
  quest: BottleQuestDefinition;
  current: number;
  target: number;
  completed: boolean;
  claimed: boolean;
}

export function evaluateQuestProgress(
  quest: BottleQuestDefinition,
  progress: SavedProgress
): QuestProgressView {
  let current = 0;
  switch (quest.id) {
    case 'quest_first_catch':
      current = progress.caughtFish.length;
      break;
    case 'quest_feed_cat':
      current = (progress.animalBonds['animal_cat'] ?? 0) > 0 ? 1 : 0;
      break;
    case 'quest_stream_insect':
      current = progress.streamInsectCatches;
      break;
    case 'quest_big_fish':
      current = progress.caughtFish.some((f) => f.lengthCm >= 40) ? 1 : 0;
      break;
    case 'quest_coral_pair':
      current =
        (progress.discoveredIds.includes('clownfish') ? 1 : 0) +
        (progress.discoveredIds.includes('bluetang') ? 1 : 0);
      break;
    case 'quest_three_friends':
      current = Object.values(progress.animalBonds).filter((b) => b >= 1).length;
      break;
    case 'quest_scholar':
      current =
        Math.min(2, progress.solvedQuizzes.length) +
        Math.min(2, progress.bottlesOpened);
      break;
    case 'quest_fish_king':
      current = progress.caughtKings.length;
      break;
    default:
      current = 0;
  }

  const clamped = Math.min(quest.targetCount, current);
  const claimed = progress.claimedQuestIds.includes(quest.id);
  return {
    quest,
    current: clamped,
    target: quest.targetCount,
    completed: clamped >= quest.targetCount,
    claimed,
  };
}

export function claimQuestReward(
  progress: SavedProgress,
  questId: string
): { ok: boolean; nextProgress: SavedProgress } {
  const quest = BOTTLE_QUESTS.find((q) => q.id === questId);
  if (!quest) return { ok: false, nextProgress: progress };
  const status = evaluateQuestProgress(quest, progress);
  if (!status.completed || status.claimed) {
    return { ok: false, nextProgress: progress };
  }

  const nextBaits = { ...progress.baits };
  if (quest.reward.baits) {
    for (const [k, amt] of Object.entries(quest.reward.baits) as [BaitId, number][]) {
      if (k !== 'herb') {
        nextBaits[k] = (nextBaits[k] ?? 0) + amt;
      }
    }
  }

  return {
    ok: true,
    nextProgress: {
      ...progress,
      shells: progress.shells + quest.reward.shells,
      baits: nextBaits,
      claimedQuestIds: [...progress.claimedQuestIds, questId],
    },
  };
}

export function buyBaitPack(
  progress: SavedProgress,
  baitId: BaitId
): { ok: boolean; nextProgress: SavedProgress } {
  const def = getBaitById(baitId);
  if (def.infinite || progress.shells < def.costShells) {
    return { ok: false, nextProgress: progress };
  }
  return {
    ok: true,
    nextProgress: {
      ...progress,
      shells: progress.shells - def.costShells,
      baits: {
        ...progress.baits,
        [baitId]: (progress.baits[baitId] ?? 0) + def.packSize,
      },
    },
  };
}

export function upgradeRod(
  progress: SavedProgress
): { ok: boolean; nextProgress: SavedProgress; newTier: RodTier } {
  if (progress.rodTier >= 3) {
    return { ok: false, nextProgress: progress, newTier: progress.rodTier };
  }
  const nextTier = (progress.rodTier + 1) as RodTier;
  const nextRod = getRodByTier(nextTier);
  if (progress.shells < nextRod.costShells) {
    return { ok: false, nextProgress: progress, newTier: progress.rodTier };
  }
  return {
    ok: true,
    nextProgress: {
      ...progress,
      shells: progress.shells - nextRod.costShells,
      rodTier: nextTier,
    },
    newTier: nextTier,
  };
}
