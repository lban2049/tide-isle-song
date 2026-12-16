import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyCatchToProgress,
  BOTTLE_QUESTS,
  buildCaughtFishRecord,
  buyBaitPack,
  claimQuestReward,
  computeWaitDuration,
  createDefaultProgress,
  createFightingState,
  evaluateQuestProgress,
  feedLandAnimal,
  isBaitMatchedToHabitat,
  normalizeProgress,
  rollFishKing,
  stepFighting,
  upgradeRod,
} from './gameplay';

test('bait habitat matching speeds up bite and boosts king roll', () => {
  assert.equal(isBaitMatchedToHabitat('herb', 'lake'), true);
  assert.equal(isBaitMatchedToHabitat('insect', 'stream'), true);
  assert.equal(isBaitMatchedToHabitat('shrimp', 'coral'), true);
  assert.equal(isBaitMatchedToHabitat('lure', 'ocean'), true);
  assert.equal(isBaitMatchedToHabitat('herb', 'ocean'), false);

  const buffs = { egretKingHabitat: null, deerCalmCharges: 0, frogSwiftCharges: 0 };
  const matchedWait = computeWaitDuration('stream', 'insect', buffs, 0.5);
  const unmatchedWait = computeWaitDuration('stream', 'herb', buffs, 0.5);
  assert.ok(matchedWait < unmatchedWait, 'matched bait should bite faster');

  const frogBuffs = { ...buffs, frogSwiftCharges: 2 };
  assert.ok(
    computeWaitDuration('stream', 'insect', frogBuffs, 0.5) < matchedWait,
    'frog swift buff should further accelerate bite'
  );

  // Egret buff guarantees fish king in target habitat
  const egretBuffs = { ...buffs, egretKingHabitat: 'lake' as const };
  assert.equal(rollFishKing('lake', 'herb', 1, egretBuffs, 0.99), true);
  assert.equal(rollFishKing('ocean', 'herb', 1, egretBuffs, 0.99), false);
});

test('fighting tension duel lands fish on rhythmic reel and snaps cleanly on max tension', () => {
  const fight = createFightingState('koi', 'lake', false);
  let result: 'ongoing' | 'caught' | 'escaped' = 'ongoing';

  // Smart rhythmic reeling: pull when calm, ease off when fish pulls or tension > 72
  for (let i = 0; i < 400 && result === 'ongoing'; i++) {
    fight.reelingInput = !fight.fishPulling && fight.tension < 72;
    result = stepFighting(fight, 0.05, 1, false).outcome;
  }
  assert.equal(result, 'caught', 'rhythmic reeling should reliably catch the fish');

  // Holding blindly through king sprint eventually snaps tension
  const kingFight = createFightingState('tuna', 'ocean', true);
  kingFight.fishPulling = true;
  kingFight.pullTimer = 5;
  kingFight.reelingInput = true;
  let kingOutcome: 'ongoing' | 'caught' | 'escaped' = 'ongoing';
  for (let i = 0; i < 120 && kingOutcome === 'ongoing'; i++) {
    kingOutcome = stepFighting(kingFight, 0.05, 1, false).outcome;
  }
  assert.equal(kingOutcome, 'escaped', 'holding blindly through king sprint should hit 100 tension');
});

test('feeding animals consumes required food, increments bond, and grants real companion buffs/rewards', () => {
  let progress = createDefaultProgress();
  let buffs = { egretKingHabitat: null as 'lake' | null, deerCalmCharges: 0, frogSwiftCharges: 0 };

  // Feeding cat without a fish fails gracefully
  const failCat = feedLandAnimal(progress, buffs, 'animal_cat', 'lake');
  assert.equal(failCat.ok, false);

  // Catch a koi, then feed cat
  const { record, shellReward } = buildCaughtFishRecord('koi', 'lake', false, 'herb', 0.5);
  progress = applyCatchToProgress(progress, record, shellReward, 'herb');
  const shellsBeforeCat = progress.shells;

  const okCat = feedLandAnimal(progress, buffs, 'animal_cat', 'lake', 0.2);
  assert.equal(okCat.ok, true);
  assert.equal(okCat.newBond, 1);
  assert.ok(okCat.nextProgress.shells > shellsBeforeCat, 'cat should gift shell coins');
  assert.equal(okCat.nextProgress.caughtFish[0].fedToAnimal, true);

  // Deer accepts free herb bait anytime and grants calm charges
  const okDeer = feedLandAnimal(okCat.nextProgress, buffs, 'animal_deer', 'lake');
  assert.equal(okDeer.ok, true);
  assert.equal(okDeer.nextBuffs.deerCalmCharges, 2);
});

test('bottle quests evaluate, claim rewards once, and shop buys baits and upgrades rod', () => {
  let progress = createDefaultProgress();
  const firstQuest = BOTTLE_QUESTS[0];
  assert.equal(evaluateQuestProgress(firstQuest, progress).completed, false);

  const { record, shellReward } = buildCaughtFishRecord('koi', 'lake', false, 'herb', 0.6);
  progress = applyCatchToProgress(progress, record, shellReward, 'herb');
  assert.equal(evaluateQuestProgress(firstQuest, progress).completed, true);

  const claim1 = claimQuestReward(progress, firstQuest.id);
  assert.equal(claim1.ok, true);
  assert.equal(claim1.nextProgress.shells, progress.shells + firstQuest.reward.shells);

  // Double-claim is blocked
  const claim2 = claimQuestReward(claim1.nextProgress, firstQuest.id);
  assert.equal(claim2.ok, false);

  // Shop buy bait & upgrade rod
  const bought = buyBaitPack(claim1.nextProgress, 'insect');
  assert.equal(bought.ok, true);
  assert.equal(bought.nextProgress.baits.insect, claim1.nextProgress.baits.insect + 4);

  const rich = { ...bought.nextProgress, shells: 200 };
  const up = upgradeRod(rich);
  assert.equal(up.ok, true);
  assert.equal(up.newTier, 2);
  assert.equal(up.nextProgress.shells, 125);
});

test('normalizeProgress safely migrates legacy v1 save data', () => {
  const migrated = normalizeProgress({
    discoveredIds: ['koi'],
    solvedQuizzes: ['lake'],
    caughtFish: [
      {
        id: '',
        speciesId: 'koi',
        name: '红白锦鲤',
        habitatId: 'lake',
        lengthCm: 44,
        caughtAt: 1000,
      },
    ],
  });
  assert.equal(migrated.shells, 30);
  assert.equal(migrated.rodTier, 1);
  assert.equal(migrated.baits.insect, 6);
  assert.ok(migrated.caughtFish[0].id.length > 0);
});
