import test from 'node:test';
import assert from 'node:assert/strict';
import { SemanticAudioArbiter } from '../audio/sfx';
import { BATTLE_SCRIPTS } from '../battle/scripts';
import { compileBattleTimeline, evaluateBattleFrame } from '../battle/timelineEngine';
import {
  buildGoldenSpec,
  DEFAULT_VISUAL_SCALE,
  DESIGN_METRICS,
  getClashCycleMs,
  PRESET_A_PRODUCTION_APPROX,
  PRESET_B_OWNER_CANDIDATE_DEFAULT,
  quantizeNativeAlpha,
  toNativeRect,
} from '../spec/goldenSpec';
import {
  buyShopFood,
  buyShopPet,
  createInitialShopState,
  rerollShop,
  sellTeamPet,
  swapOrMergeTeamSlots,
  toggleFreezePet,
} from '../shop/shopLogic';

test('1. Miliastra center-origin Y-up coordinate conversion handles center, top_left, and bottom_right anchors', () => {
  const centerRect = toNativeRect(0.5, 0.5, 0.2, 0.1, 'center');
  assert.equal(centerRect.native.x, 0);
  assert.equal(centerRect.native.y, 0);
  assert.equal(centerRect.native.width, 256);
  assert.equal(centerRect.native.height, 72);

  // Top-left box covering [0..0.1, 0..0.1] has center (0.05, 0.05) -> native (-576, +324)
  const topLeftRect = toNativeRect(0, 0, 0.1, 0.1, 'top_left');
  assert.equal(topLeftRect.centerNormalized.cx, 0.05);
  assert.equal(topLeftRect.centerNormalized.cy, 0.05);
  assert.equal(topLeftRect.native.x, -576);
  assert.equal(topLeftRect.native.y, 324);

  // Bottom-right box anchored at (1, 1) with size (0.2, 0.1) has center (0.9, 0.95) -> native (+512, -324)
  const bottomRightRect = toNativeRect(1, 1, 0.2, 0.1, 'bottom_right');
  assert.equal(bottomRightRect.centerNormalized.cx, 0.9);
  assert.equal(bottomRightRect.centerNormalized.cy, 0.95);
  assert.equal(bottomRightRect.native.x, 512);
  assert.equal(bottomRightRect.native.y, -324);
});

test('2. Draft Golden Spec JSON stays single-source-of-truth with rendered DESIGN_METRICS and never auto-approves', () => {
  const spec = buildGoldenSpec({
    activePage: 'battle',
    previewMode: 'native',
    viewportMode: 'desktop',
    fpsMode: '60fps',
    activePreset: 'A',
    presetA: PRESET_A_PRODUCTION_APPROX,
    presetB: PRESET_B_OWNER_CANDIDATE_DEFAULT,
    visualScale: DEFAULT_VISUAL_SCALE,
    speedMultiplier: 1,
    activeScriptId: 'standard',
    showSkillBanner: false,
    audioArbiterEnabled: true,
  });

  assert.equal(spec.meta.status, 'draft');
  assert.equal(spec.meta.approvalScope, 'pass1_core_4_screens');
  assert.equal(spec.actualRenderedSizes.shopPetPx, DESIGN_METRICS.shop.petBasePx);
  assert.equal(spec.actualRenderedSizes.shopPetPx, 104);
  assert.equal(spec.actualRenderedSizes.battlePetPx, DESIGN_METRICS.battle.petBasePx);
  assert.equal(spec.actualRenderedSizes.battlePetPx, 114);
  assert.equal(spec.rhythm.presets.A.readonly, true);
  assert.equal(spec.rhythm.presets.A.classification, 'production_reference_approximation');
  assert.equal(spec.rhythm.presets.B.classification, 'owner_candidate');
  assert.equal(spec.rhythm.runtimeEasings.clashLunge.formula, '1 - (1 - t)^3');
  assert.equal(spec.layout.shop.teamSlots.length, 5);
  assert.equal(spec.layout.battle.leftTeamSlots.length, 5);
  assert.equal(spec.layout.battle.rightTeamSlots.length, 5);
});

test('3. Group A production reference matches 780ms clash cycle for BOTH light and heavy impacts', () => {
  const lightMs = getClashCycleMs(PRESET_A_PRODUCTION_APPROX, false);
  const heavyMs = getClashCycleMs(PRESET_A_PRODUCTION_APPROX, true);

  assert.equal(lightMs, 780);
  assert.equal(heavyMs, 780);
  assert.equal(
    PRESET_A_PRODUCTION_APPROX.heavyHitstopMs - PRESET_A_PRODUCTION_APPROX.lightHitstopMs,
    40,
    'Heavy hitstop must be +40ms longer than light hitstop'
  );
  assert.equal(
    PRESET_A_PRODUCTION_APPROX.lightBounceMs - PRESET_A_PRODUCTION_APPROX.heavyBounceMs,
    40,
    'Heavy bounce must be -40ms shorter to preserve total 780ms clash cycle'
  );
  assert.ok(Object.isFrozen(PRESET_A_PRODUCTION_APPROX), 'Group A preset must be read-only');
});

test('4. Discrete native alpha quantization (alpha_step=32) and native battle frame output', () => {
  assert.equal(quantizeNativeAlpha(0), 0);
  assert.equal(quantizeNativeAlpha(1), 1);

  const mid = quantizeNativeAlpha(0.5);
  const mid255 = Math.round(mid * 255);
  assert.equal(mid255 % 32, 0, `Expected quantized 0..255 alpha (${mid255}) to be a multiple of 32`);

  const tl = compileBattleTimeline(BATTLE_SCRIPTS.standard, PRESET_A_PRODUCTION_APPROX);
  // Sample mid-entry frame where actor opacity is fading in
  const nativeFrame = evaluateBattleFrame(tl, 75, { previewMode: 'native' });
  for (const actor of nativeFrame.actors) {
    const a255 = Math.round(actor.opacity * 255);
    assert.ok(
      a255 === 0 || a255 === 255 || a255 % 32 === 0,
      `Actor native alpha (${a255}) must be quantized to step 32 or boundary`
    );
  }
});

test('5. Speed multiplier is cleanly decoupled from A/B presets and timeline compilation', () => {
  const beforeA = { ...PRESET_A_PRODUCTION_APPROX };
  const beforeB = { ...PRESET_B_OWNER_CANDIDATE_DEFAULT };

  const tl1 = compileBattleTimeline(BATTLE_SCRIPTS.standard, PRESET_A_PRODUCTION_APPROX);
  const spec3x = buildGoldenSpec({
    activePage: 'battle',
    previewMode: 'native',
    viewportMode: 'desktop',
    fpsMode: '30fps',
    activePreset: 'A',
    presetA: PRESET_A_PRODUCTION_APPROX,
    presetB: PRESET_B_OWNER_CANDIDATE_DEFAULT,
    visualScale: DEFAULT_VISUAL_SCALE,
    speedMultiplier: 3,
    activeScriptId: 'standard',
    showSkillBanner: false,
    audioArbiterEnabled: true,
  });

  assert.deepEqual(PRESET_A_PRODUCTION_APPROX, beforeA);
  assert.deepEqual(PRESET_B_OWNER_CANDIDATE_DEFAULT, beforeB);
  assert.equal(spec3x.meta.activeSnapshot.speedMultiplier, 3);
  assert.equal(spec3x.rhythm.presets.A.lightClashCycleMs, 780);
  assert.ok(tl1.totalDurationMs > 0);
});

test('6. Complete scripts (victory, defeat, mutual_draw) strictly match final survivor counts; skills_chain is explicitly a segment', () => {
  const winTl = compileBattleTimeline(BATTLE_SCRIPTS.standard, PRESET_A_PRODUCTION_APPROX);
  assert.equal(BATTLE_SCRIPTS.standard.completeness, 'complete');
  assert.equal(BATTLE_SCRIPTS.standard.outcome, 'victory');
  assert.ok(winTl.finalLeftSurvivors > 0 && winTl.finalRightSurvivors === 0, 'Victory must end with left > 0 and right === 0');

  const defeatTl = compileBattleTimeline(BATTLE_SCRIPTS.defeat, PRESET_A_PRODUCTION_APPROX);
  assert.equal(BATTLE_SCRIPTS.defeat.completeness, 'complete');
  assert.equal(BATTLE_SCRIPTS.defeat.outcome, 'defeat');
  assert.ok(defeatTl.finalLeftSurvivors === 0 && defeatTl.finalRightSurvivors > 0, 'Defeat must end with left === 0 and right > 0');

  const drawTl = compileBattleTimeline(BATTLE_SCRIPTS.mutual_draw, PRESET_A_PRODUCTION_APPROX);
  assert.equal(BATTLE_SCRIPTS.mutual_draw.completeness, 'complete');
  assert.equal(BATTLE_SCRIPTS.mutual_draw.outcome, 'draw');
  assert.equal(drawTl.finalLeftSurvivors, 0);
  assert.equal(drawTl.finalRightSurvivors, 0);

  // Verify draw uses emptyFieldTailMs (180ms in Group A) and clears battlefield before End Freeze
  const freezeFrame = evaluateBattleFrame(drawTl, drawTl.settlementTriggerMs - 50, { previewMode: 'native' });
  assert.equal(freezeFrame.actLabel, '终局定格');
  assert.equal(freezeFrame.actors.length, 0);
  assert.equal(freezeFrame.showSettlement, false);

  const settledDraw = evaluateBattleFrame(drawTl, drawTl.settlementTriggerMs + 20, { previewMode: 'native' });
  assert.equal(settledDraw.showSettlement, true);
  assert.equal(settledDraw.outcome, 'draw');

  // Verify skills_chain is honestly marked as a segment
  assert.equal(BATTLE_SCRIPTS.skills_chain.completeness, 'segment');
});

test('7. Normal faint vs flyout KO durations and default-off UNVERIFIED skill banner', () => {
  const tl = compileBattleTimeline(BATTLE_SCRIPTS.skills_chain, PRESET_A_PRODUCTION_APPROX);

  const skillPhase = tl.phases.find((p) => p.actLabel === '开场技亮相');
  assert.ok(skillPhase, 'Expected start-of-battle skill phase');

  const midSkillDefault = evaluateBattleFrame(tl, skillPhase.startMs + 80, { previewMode: 'native' });
  assert.equal(midSkillDefault.bannerText, null, 'Skill banner must be hidden by default (UNVERIFIED)');

  const midSkillEnabled = evaluateBattleFrame(tl, skillPhase.startMs + 80, {
    previewMode: 'native',
    showSkillBanner: true,
  });
  assert.ok(midSkillEnabled.bannerText && midSkillEnabled.bannerText.length > 0, 'Skill banner shows only when opted in');

  // Rooster S_R2 faints via normal_faint (440ms) while Ram is summoned and buffed by Turkey
  const ramTrack = tl.actors.find((a) => a.id === 'S_RAM');
  assert.ok(ramTrack, 'Expected Ram summoned upon Sheep faint');
  const finalRamKf = ramTrack.statKeyframes[ramTrack.statKeyframes.length - 1];
  assert.equal(finalRamKf.atk, 8, 'Ram should receive +4 attack from Turkey buff (4 -> 8)');

  // Check normal_faint vs flyout duration sensitivity
  const slowFlyout = compileBattleTimeline(BATTLE_SCRIPTS.standard, {
    ...PRESET_A_PRODUCTION_APPROX,
    koFlyoutMs: 700,
  });
  const baseStandard = compileBattleTimeline(BATTLE_SCRIPTS.standard, PRESET_A_PRODUCTION_APPROX);
  assert.ok(slowFlyout.totalDurationMs > baseStandard.totalDurationMs);
});

test('8. 2-Channel SemanticAudioArbiter enforces concurrency, wall-clock cooldown, preemption, 800ms settlement protection, and melee dedup', () => {
  const arbiter = new SemanticAudioArbiter();

  // 1) Cooldown blocks rapid duplicate of same kind within wall-clock cooldown window (buff cooldown = 130ms)
  assert.equal(arbiter.request('buff', 1000).accepted, true);
  const dup = arbiter.request('buff', 1080);
  assert.equal(dup.accepted, false);
  assert.equal(dup.reason, 'dropped_cooldown');
  assert.equal(arbiter.request('buff', 1160).accepted, true);

  // 2) Max 2 concurrent voices + priority preemption
  arbiter.reset();
  assert.equal(arbiter.request('skill_trigger', 2000).accepted, true); // priority 3, ref 1223ms
  assert.equal(arbiter.request('buff', 2010).accepted, true); // priority 4, ref 785ms
  // Higher priority hit_heavy (priority 6) preempts lower priority skill (priority 3)
  const preempted = arbiter.request('hit_heavy', 2020);
  assert.equal(preempted.accepted, true);
  assert.equal(preempted.reason, 'accepted_preempted_voice');
  assert.equal(arbiter.getSnapshot(2020).activeVoices.length, 2);

  // Lower priority UI click (priority 2) dropped while both channels busy & protected
  const lowDropped = arbiter.request('click', 2030);
  assert.equal(lowDropped.accepted, false);
  assert.equal(lowDropped.reason, 'dropped_channels_busy');

  // 3) 800ms settlement protection window prevents lower-priority preemption of settlement voice
  arbiter.reset();
  assert.equal(arbiter.request('victory', 3000).accepted, true); // ch 1: settlement (priority 9)
  assert.equal(arbiter.request('shield_break', 3010).accepted, true); // ch 2: priority 8 (protected until 3130)
  // Another equal/lower priority sound at 3050 cannot preempt settlement OR protected shield_break
  const blockedDuringSettlement = arbiter.request('hit_heavy', 3050);
  assert.equal(blockedDuringSettlement.accepted, false);
  assert.equal(blockedDuringSettlement.reason, 'dropped_settlement_protection');
  // Settlement voice still active on channel
  assert.ok(arbiter.getSnapshot(3400).activeVoices.some((v) => v.semantic === 'victory'));

  // 4) Same-batch arbitration: combat dedup + melee suppression + combat/settlement coexistence
  arbiter.reset();
  const batchRes = arbiter.arbitrateBatch(
    [
      { kind: 'hit_heavy', isMeleeSource: true },
      { kind: 'hurt_independent', isMeleeSource: true },
      { kind: 'faint_non_melee', isMeleeSource: true },
      { kind: 'victory' },
    ],
    5000
  );
  const acceptedKinds = batchRes.filter((r) => r.decision.accepted).map((r) => r.kind);
  assert.ok(acceptedKinds.includes('hit_heavy'), 'Highest-priority melee clash should play');
  assert.ok(acceptedKinds.includes('victory'), 'Settlement SFX must coexist with combat SFX in same batch');
  assert.ok(!acceptedKinds.includes('hurt_independent'), 'Duplicate combat hurt in same batch must be deduplicated/suppressed');
  assert.ok(!acceptedKinds.includes('faint_non_melee'), 'Duplicate combat faint in same batch must be deduplicated/suppressed');

  // Subsequent melee hurt within 180ms of hit_heavy is explicitly melee-suppressed
  const meleeSuppressed = arbiter.request('hurt_independent', 5060, { isMeleeSource: true });
  assert.equal(meleeSuppressed.accepted, false);
  assert.equal(meleeSuppressed.reason, 'dropped_melee_suppression');

  // Non-melee faint (e.g. mosquito dart snipe) is preserved!
  arbiter.reset();
  const snipeRes = arbiter.arbitrateBatch([{ kind: 'faint_non_melee', isMeleeSource: false }], 6000);
  assert.deepEqual(
    snipeRes.filter((r) => r.decision.accepted).map((r) => r.kind),
    ['faint_non_melee']
  );

  // Reset clears active voices cleanly
  arbiter.reset();
  assert.equal(arbiter.getSnapshot(6000).activeVoices.length, 0);
});

test('9. Shop state machine enforces gold checks, freeze preservation on reroll, sell, buy, feed, and swap', () => {
  let state = createInitialShopState();
  assert.equal(state.gold, 9);
  assert.equal(state.team.filter(Boolean).length, 5);
  assert.equal(state.shopPets[0]?.frozen, true);

  const fullBuy = buyShopPet(state, 1);
  assert.equal(fullBuy.ok, false);
  assert.equal(fullBuy.error, 'TEAM_FULL');

  const sellRes = sellTeamPet(state, 0);
  assert.equal(sellRes.ok, true);
  state = sellRes.state;
  assert.equal(state.gold, 10);
  assert.equal(state.team[0], null);

  const buyRes = buyShopPet(state, 1);
  assert.equal(buyRes.ok, true);
  state = buyRes.state;
  assert.equal(state.gold, 7);
  assert.ok(state.team[0] !== null);

  const frozenUid = state.shopPets[0]!.uid;
  const rerollRes = rerollShop(state);
  assert.equal(rerollRes.ok, true);
  state = rerollRes.state;
  assert.equal(state.shopPets[0]?.uid, frozenUid);

  const unfreezeRes = toggleFreezePet(state, 0);
  assert.equal(unfreezeRes.ok, true);
  assert.equal(unfreezeRes.state.shopPets[0]?.frozen, false);

  const prevHp = state.team[4]!.hp;
  const prevEquip = state.team[4]!.equip;
  const foodRes = buyShopFood(state, 0, 4);
  assert.equal(foodRes.ok, true);
  assert.equal(foodRes.state.shopFoods[0], null);
  assert.ok(
    foodRes.state.team[4]!.hp > prevHp || foodRes.state.team[4]!.equip !== prevEquip,
    'Feeding food must either increase HP or apply equipment'
  );

  const broke = { ...foodRes.state, gold: 0 };
  const brokeRoll = rerollShop(broke);
  assert.equal(brokeRoll.ok, false);
  assert.equal(brokeRoll.error, 'INSUFFICIENT_GOLD');

  const swapRes = swapOrMergeTeamSlots(state, 0, 4);
  assert.equal(swapRes.ok, true);
  assert.equal(swapRes.state.team[4]?.uid, state.team[0]?.uid);
});
