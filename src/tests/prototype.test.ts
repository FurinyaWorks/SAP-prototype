import test from 'node:test';
import assert from 'node:assert/strict';
import { BATTLE_SCRIPTS } from '../battle/scripts';
import { compileBattleTimeline, evaluateBattleFrame } from '../battle/timelineEngine';
import { buildGoldenSpec, DEFAULT_PACE_CONFIG } from '../spec/goldenSpec';
import {
  buyShopFood,
  buyShopPet,
  createInitialShopState,
  rerollShop,
  sellTeamPet,
  swapOrMergeTeamSlots,
  toggleFreezePet,
} from '../shop/shopLogic';

test('Golden Spec JSON includes palette, 4-page layout ratios, typography, badges, PACES, and easing', () => {
  const custom = { ...DEFAULT_PACE_CONFIG, entryMs: 640, heavyHitstopMs: 210, petScale: 1.15, badgeScale: 1.1 };
  const spec = buildGoldenSpec(custom);

  assert.equal(spec.PACES.ENTRY_MS, 640);
  assert.equal(spec.PACES.HEAVY_HITSTOP_MS, 210);
  assert.equal(spec.badges.petSpriteScale, 1.15);
  assert.equal(spec.badges.statBadgeScale, 1.1);
  assert.equal(spec.layout.shop.teamSlotsX.length, 5);
  assert.equal(spec.layout.battle.leftTeamSlotsX.length, 5);
  assert.equal(spec.layout.battle.rightTeamSlotsX.length, 5);
  assert.ok(spec.palette.dirtRoadMain.startsWith('#'));
  assert.ok(spec.easing.clashLunge.includes('cubic-bezier'));
});

test('Script 1 (Standard Clash + KO + Shift) preserves 3-act ordering and responds to PACES tuning', () => {
  const fast = compileBattleTimeline(BATTLE_SCRIPTS.standard, DEFAULT_PACE_CONFIG);
  const slow = compileBattleTimeline(BATTLE_SCRIPTS.standard, {
    ...DEFAULT_PACE_CONFIG,
    entryMs: 900,
    landingHoldMs: 700,
    endFreezeMs: 1200,
  });

  assert.ok(slow.totalDurationMs > fast.totalDurationMs);

  const entryFrame = evaluateBattleFrame(fast, 100);
  assert.equal(entryFrame.actLabel, '入场列队');
  assert.equal(entryFrame.actors.length, 10); // Full 5v5

  const holdFrame = evaluateBattleFrame(fast, DEFAULT_PACE_CONFIG.entryMs + 50);
  assert.equal(holdFrame.actLabel, '落位停顿');
  assert.equal(holdFrame.showSettlement, false);

  const endFrame = evaluateBattleFrame(fast, fast.settlementTriggerMs + 50);
  assert.equal(endFrame.showSettlement, true);
  assert.equal(endFrame.outcome, 'victory');
});

test('Script 2 (Start-of-Battle Skills + Summon & Buff Chain) runs skills before clash and spawns buffed Ram', () => {
  const tl = compileBattleTimeline(BATTLE_SCRIPTS.skills_chain, DEFAULT_PACE_CONFIG);

  const skillPhase = tl.phases.find((p) => p.actLabel === '开场技亮相');
  const firstClash = tl.phases.find((p) => p.actLabel === '激烈交锋');
  assert.ok(skillPhase, 'Expected a start-of-battle skill showcase phase');
  assert.ok(firstClash, 'Expected an active clash phase');
  assert.ok(skillPhase.startMs < firstClash.startMs, 'Skills must showcase BEFORE clashes begin');

  const ramTrack = tl.actors.find((a) => a.id === 'S_RAM');
  assert.ok(ramTrack, 'Expected Ram to be summoned upon Sheep faint');
  const finalRamKf = ramTrack.statKeyframes[ramTrack.statKeyframes.length - 1];
  assert.equal(finalRamKf.atk, 8, 'Ram should receive +4 attack from Turkey chain buff (4 -> 8)');
});

test('Script 3 (Mutual KO Draw) clears battlefield before End Freeze and triggers draw settlement', () => {
  const tl = compileBattleTimeline(BATTLE_SCRIPTS.mutual_draw, DEFAULT_PACE_CONFIG);
  const freezeFrame = evaluateBattleFrame(tl, tl.settlementTriggerMs - 100);
  assert.equal(freezeFrame.actLabel, '终局定格');
  assert.equal(freezeFrame.actors.length, 0, 'Both final units should be KO-ed before End Freeze');
  assert.equal(freezeFrame.showSettlement, false);

  const settled = evaluateBattleFrame(tl, tl.settlementTriggerMs + 20);
  assert.equal(settled.showSettlement, true);
  assert.equal(settled.outcome, 'draw');
});

test('Shop state machine enforces gold checks, freeze preservation on reroll, sell, buy, and swap', () => {
  let state = createInitialShopState();
  assert.equal(state.gold, 9);
  assert.equal(state.team.filter(Boolean).length, 5);
  assert.equal(state.shopPets[0]?.frozen, true);

  // Buying when team is full should fail cleanly with TEAM_FULL
  const fullBuy = buyShopPet(state, 1);
  assert.equal(fullBuy.ok, false);
  assert.equal(fullBuy.error, 'TEAM_FULL');

  // Selling slot 0 refunds level gold and frees a slot
  const sellRes = sellTeamPet(state, 0);
  assert.equal(sellRes.ok, true);
  state = sellRes.state;
  assert.equal(state.gold, 10);
  assert.equal(state.team[0], null);

  // Buy shop pet into freed slot
  const buyRes = buyShopPet(state, 1);
  assert.equal(buyRes.ok, true);
  state = buyRes.state;
  assert.equal(state.gold, 7);
  assert.ok(state.team[0] !== null);

  // Frozen slot 0 survives reroll
  const frozenUid = state.shopPets[0]!.uid;
  const rerollRes = rerollShop(state);
  assert.equal(rerollRes.ok, true);
  state = rerollRes.state;
  assert.equal(state.shopPets[0]?.uid, frozenUid);

  // Unfreezing toggles flag
  const unfreezeRes = toggleFreezePet(state, 0);
  assert.equal(unfreezeRes.ok, true);
  assert.equal(unfreezeRes.state.shopPets[0]?.frozen, false);

  // Feeding food buffs frontline pet or grants equipment and consumes slot
  const prevHp = state.team[4]!.hp;
  const prevEquip = state.team[4]!.equip;
  const foodRes = buyShopFood(state, 0, 4);
  assert.equal(foodRes.ok, true);
  assert.equal(foodRes.state.shopFoods[0], null);
  assert.ok(
    foodRes.state.team[4]!.hp > prevHp || foodRes.state.team[4]!.equip !== prevEquip,
    'Feeding food must either increase HP or apply equipment'
  );

  // Insufficient gold error check
  const broke = { ...foodRes.state, gold: 0 };
  const brokeRoll = rerollShop(broke);
  assert.equal(brokeRoll.ok, false);
  assert.equal(brokeRoll.error, 'INSUFFICIENT_GOLD');

  // Swap slots works cleanly
  const swapRes = swapOrMergeTeamSlots(state, 0, 4);
  assert.equal(swapRes.ok, true);
  assert.equal(swapRes.state.team[4]?.uid, state.team[0]?.uid);
});
