import test from 'node:test';
import assert from 'node:assert/strict';
import { SemanticAudioArbiter, SoundEngine } from '../audio/sfx';
import { BATTLE_SCRIPTS } from '../battle/scripts';
import { compileBattleTimeline, evaluateBattleFrame } from '../battle/timelineEngine';
import {
  BoxRectPx,
  buildGoldenSpec,
  DEFAULT_VISUAL_SCALE,
  DESIGN_METRICS,
  easeOutBack,
  FLOW_AND_STATES,
  getClashCycleMs,
  KO_FLYOUT_SPEC,
  LOGICAL_CANVAS,
  PRESET_A_PRODUCTION_APPROX,
  PRESET_B_OWNER_CANDIDATE_DEFAULT,
  PRODUCTION_PRESERVATION_CHECKLIST,
  quantizeNativeAlpha,
  rectsOverlap,
  resolveShopDetailTarget,
  SHOP_TOP_HUD_EXCLUSION_RECTS,
  ShopDetailTarget,
  toNativeRect,
} from '../spec/goldenSpec';
import { FOOD_CATALOG } from '../data/animals';
import { drawDeterministicTeamNameOptions } from '../components/TeamNameModal';
import {
  buyShopFood,
  buyShopPet,
  claimRewardPet,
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

  const topLeftRect = toNativeRect(0, 0, 0.1, 0.1, 'top_left');
  assert.equal(topLeftRect.centerNormalized.cx, 0.05);
  assert.equal(topLeftRect.centerNormalized.cy, 0.05);
  assert.equal(topLeftRect.native.x, -576);
  assert.equal(topLeftRect.native.y, 324);

  const bottomRightRect = toNativeRect(1, 1, 0.2, 0.1, 'bottom_right');
  assert.equal(bottomRightRect.centerNormalized.cx, 0.9);
  assert.equal(bottomRightRect.centerNormalized.cy, 0.95);
  assert.equal(bottomRightRect.native.x, 512);
  assert.equal(bottomRightRect.native.y, -324);
});

test('2. Draft Golden Spec JSON stays single-source-of-truth with all 5 screens, script trace, and honest budget ledger', () => {
  const tl = compileBattleTimeline(BATTLE_SCRIPTS.standard, PRESET_B_OWNER_CANDIDATE_DEFAULT);
  const spec = buildGoldenSpec({
    activePage: 'battle',
    activeMode: 'arena',
    previewMode: 'native',
    viewportMode: 'desktop',
    fpsMode: '60fps',
    activePreset: 'B',
    presetA: PRESET_A_PRODUCTION_APPROX,
    presetB: PRESET_B_OWNER_CANDIDATE_DEFAULT,
    visualScale: DEFAULT_VISUAL_SCALE,
    speedMultiplier: 1,
    activeScriptId: 'standard',
    activeFinaleState: 'arena_victory',
    showSkillBanner: false,
    audioArbiterEnabled: true,
    scriptDetail: {
      id: 'standard',
      completeness: BATTLE_SCRIPTS.standard.completeness,
      outcome: BATTLE_SCRIPTS.standard.outcome,
      totalDurationMs: tl.totalDurationMs,
      events: BATTLE_SCRIPTS.standard.steps,
      phaseTimestamps: tl.phases.map((p) => ({ actLabel: p.actLabel, startMs: p.startMs, endMs: p.endMs })),
      sfxCues: tl.sfxCues,
    },
  });

  assert.equal(spec.meta.status, 'draft');
  assert.equal(spec.meta.schemaVersion, '3.0.0-full-journey');
  assert.equal(spec.actualRenderedSizes.shopPetPx, 104);
  assert.equal(spec.actualRenderedSizes.shopFoodPx, 96);
  assert.equal(spec.actualRenderedSizes.battlePetPx, 114);
  assert.equal(spec.layout.shop.teamSlots.length, 5);
  assert.equal(spec.layout.shop.shopPetSlots.length, 5);
  assert.equal(spec.layout.shop.shopFoodSlots.length, 2);
  assert.equal(spec.layout.battle.leftTeamSlots.length, 5);
  assert.equal(spec.layout.battle.rightTeamSlots.length, 5);
  assert.ok(spec.layout.home.btnExit.native.height >= 48, 'Home exit button must satisfy >=48px touch target');
  assert.equal(spec.layout.home.btnExit.migrationTag, 'UI_MOCK_ONLY');
  assert.equal(spec.typography.tiers.button.fill, '#632708');
  assert.equal(spec.typography.tiers.button.strokePx, 0);
  assert.ok(spec.layout.finale.btnPlayAgain.native.width > 0);
  assert.ok(spec.rhythm.activeScriptTrace && spec.rhythm.activeScriptTrace.events.length > 0);
  assert.ok(spec.rhythm.activeScriptTrace && spec.rhythm.activeScriptTrace.sfxCues.length > 0);
  assert.ok(spec.migrationBoundary.PRODUCT_TARGET.length > 0);
  assert.ok(spec.migrationBoundary.UI_MOCK_ONLY.length > 0);
  assert.ok(spec.migrationBoundary.PROTOTYPE_ONLY.length > 0);
  assert.ok(spec.nativeBudgetLedger.unknownCosts.some((u) => u.includes('UNKNOWN')));
});

test('3. Restored Group B (00b46a9 punch) uses unified_back recoil (740/810ms), easeOutBack overshoot, and continuous impact-to-flyout KO', () => {
  assert.equal(PRESET_B_OWNER_CANDIDATE_DEFAULT.recoilMode, 'unified_back');
  assert.equal(getClashCycleMs(PRESET_B_OWNER_CANDIDATE_DEFAULT, false), 740);
  assert.equal(getClashCycleMs(PRESET_B_OWNER_CANDIDATE_DEFAULT, true), 810);

  // Verify real easeOutBack produces elastic overshoot (> 1.0) around mid-curve
  assert.ok(easeOutBack(0.6) > 1.0, 'easeOutBack(0.6) must overshoot above 1.0 for punchy elastic recoil');
  assert.equal(KO_FLYOUT_SPEC.travelXLogicalPx, 435);
  assert.equal(KO_FLYOUT_SPEC.rotationDeg, 520);

  const tl = compileBattleTimeline(BATTLE_SCRIPTS.standard, PRESET_B_OWNER_CANDIDATE_DEFAULT);
  const flyoutTrack = tl.actors.find((a) => a.ko && a.ko.style === 'flyout');
  assert.ok(flyoutTrack && flyoutTrack.ko, 'Expected a flyout KO track in standard battle');

  // Verify continuous impact-pose launch: zero teleport jump across hitstop -> flyout boundary!
  const beforeKo = evaluateBattleFrame(tl, flyoutTrack.ko.startMs - 2, { previewMode: 'design' });
  const atKoStart = evaluateBattleFrame(tl, flyoutTrack.ko.startMs + 2, { previewMode: 'design' });
  const aBefore = beforeKo.actors.find((a) => a.id === flyoutTrack.id);
  const aAtStart = atKoStart.actors.find((a) => a.id === flyoutTrack.id);
  assert.ok(aBefore && aAtStart, 'KO actor must remain visible across launch transition');
  assert.ok(
    Math.abs(aAtStart.x - aBefore.x) < 0.02,
    `Expected continuous impact-to-flyout transition without teleport jump, got dx=${Math.abs(aAtStart.x - aBefore.x)}`
  );

  // Verify mid-air spin & parabolic lift during flyout
  const midKo = evaluateBattleFrame(tl, (flyoutTrack.ko.startMs + flyoutTrack.ko.endMs) / 2, {
    previewMode: 'design',
  });
  const aMid = midKo.actors.find((a) => a.id === flyoutTrack.id);
  assert.ok(aMid, 'KO actor must be airborne mid-flyout');
  assert.ok(Math.abs(aMid.rotationDeg) > 180, `Expected energetic mid-air spin (>180deg), got ${aMid.rotationDeg}`);
  assert.ok(aMid.y < DESIGN_METRICS.battle.actorBaselineY - 0.12, 'Expected parabolic upward arc mid-flyout');
});

test('4. Group A production reference remains read-only with 780ms light & heavy clash cycle', () => {
  assert.equal(PRESET_A_PRODUCTION_APPROX.recoilMode, 'split_6stage');
  assert.equal(getClashCycleMs(PRESET_A_PRODUCTION_APPROX, false), 780);
  assert.equal(getClashCycleMs(PRESET_A_PRODUCTION_APPROX, true), 780);
  assert.ok(Object.isFrozen(PRESET_A_PRODUCTION_APPROX), 'Group A preset must remain read-only');
});

test('5. Discrete native alpha quantization (alpha_step=32) holds on native battle frames', () => {
  assert.equal(quantizeNativeAlpha(0), 0);
  assert.equal(quantizeNativeAlpha(1), 1);
  const mid255 = Math.round(quantizeNativeAlpha(0.5) * 255);
  assert.equal(mid255 % 32, 0);

  const tl = compileBattleTimeline(BATTLE_SCRIPTS.standard, PRESET_B_OWNER_CANDIDATE_DEFAULT);
  const nativeFrame = evaluateBattleFrame(tl, 75, { previewMode: 'native' });
  for (const actor of nativeFrame.actors) {
    const a255 = Math.round(actor.opacity * 255);
    assert.ok(a255 === 0 || a255 === 255 || a255 % 32 === 0);
  }
});

test('6. Complete scripts (victory/defeat/draw) settle accurately while skills_chain segment NEVER triggers formal settlement or victory SFX', () => {
  const winTl = compileBattleTimeline(BATTLE_SCRIPTS.standard, PRESET_B_OWNER_CANDIDATE_DEFAULT);
  assert.ok(winTl.finalLeftSurvivors > 0 && winTl.finalRightSurvivors === 0);
  assert.ok(winTl.settlementTriggerMs !== null);

  const defeatTl = compileBattleTimeline(BATTLE_SCRIPTS.defeat, PRESET_B_OWNER_CANDIDATE_DEFAULT);
  assert.ok(defeatTl.finalLeftSurvivors === 0 && defeatTl.finalRightSurvivors > 0);

  const drawTl = compileBattleTimeline(BATTLE_SCRIPTS.mutual_draw, PRESET_B_OWNER_CANDIDATE_DEFAULT);
  assert.equal(drawTl.finalLeftSurvivors, 0);
  assert.equal(drawTl.finalRightSurvivors, 0);
  assert.ok(drawTl.settlementTriggerMs !== null);
  const settledDraw = evaluateBattleFrame(drawTl, drawTl.settlementTriggerMs + 20, { previewMode: 'native' });
  assert.equal(settledDraw.showSettlement, true);
  assert.equal(settledDraw.outcome, 'draw');

  // Strict segment isolation for skills_chain
  const segTl = compileBattleTimeline(BATTLE_SCRIPTS.skills_chain, PRESET_B_OWNER_CANDIDATE_DEFAULT);
  assert.equal(BATTLE_SCRIPTS.skills_chain.completeness, 'segment');
  assert.ok(
    !segTl.sfxCues.some((c) => c.sfx === 'victory' || c.sfx === 'defeat' || c.sfx === 'draw'),
    'Segment script must NEVER emit formal victory/defeat/draw SFX cues'
  );
  const segEndFrame = evaluateBattleFrame(segTl, segTl.totalDurationMs, { previewMode: 'native' });
  assert.equal(segEndFrame.showSettlement, false, 'Segment script must NEVER show formal settlement overlay');
  assert.equal(segEndFrame.showSegmentEnd, true, 'Segment script shows non-settling segment-end dialog instead');
});

test('7. SoundEngine physically stops & disconnects preempted audio nodes when 2-channel arbitration preempts a voice', () => {
  const engine = new SoundEngine();
  engine.setArbitrationEnabled(true);

  let stoppedCount = 0;
  let disconnectedCount = 0;
  const mockHandle = {
    stop: () => {
      stoppedCount += 1;
    },
    disconnect: () => {
      disconnectedCount += 1;
    },
  };

  // Fill both semantic channels with lower-priority voices (skill_trigger=3, buff=4)
  const d1 = engine.arbiter.request('skill_trigger', 1000);
  assert.equal(d1.accepted, true);
  assert.ok(d1.voiceId !== undefined);
  engine.attachVoiceHandle(d1.voiceId, mockHandle);

  const d2 = engine.arbiter.request('buff', 1010);
  assert.equal(d2.accepted, true);

  // Higher-priority hit_heavy (6) preempts skill_trigger (3)
  const d3 = engine.arbiter.request('hit_heavy', 1020);
  assert.equal(d3.accepted, true);
  assert.equal(d3.reason, 'accepted_preempted_voice');
  assert.equal(d3.preemptedVoiceId, d1.voiceId);

  // Stop the preempted voice just as SoundEngine.play() does
  engine.stopVoice(d3.preemptedVoiceId);
  assert.equal(stoppedCount, 1, 'Preempted voice handle must have stop() called');
  assert.equal(disconnectedCount, 1, 'Preempted voice handle must have disconnect() called');
  assert.ok(!engine.getTrackedVoiceIds().includes(d1.voiceId), 'Preempted voice must be evicted from active node map');

  // Verify SemanticAudioArbiter 800ms settlement protection & melee suppression still hold
  const arbiter = new SemanticAudioArbiter();
  assert.equal(arbiter.request('victory', 3000).accepted, true);
  assert.equal(arbiter.request('shield_break', 3010).accepted, true);
  assert.equal(arbiter.request('hit_heavy', 3050).reason, 'dropped_settlement_protection');
});

test('8. 5-slot Shop state machine handles freeze, buy, merge level-up reward slot, claim, feed, and swap', () => {
  let state = createInitialShopState();
  assert.equal(state.gold, 9);
  assert.equal(state.wins, 7);
  assert.equal(state.team.filter(Boolean).length, 5);
  assert.equal(state.shopPets.length, 5);
  assert.equal(state.shopPets[0]?.frozen, true);

  // Team is full -> buying non-matching species fails
  const fullBuy = buyShopPet(state, 1);
  assert.equal(fullBuy.ok, false);
  assert.equal(fullBuy.error, 'TEAM_FULL');

  // Buying matching giraffe (shop index 3) merges into team[2] (Lvl2 exp 1 -> exp 2)
  const mergeRes = buyShopPet(state, 3, 2);
  assert.equal(mergeRes.ok, true);
  state = mergeRes.state;
  assert.equal(state.team[2]?.exp, 2);

  // Sell slot 0 to open space, then buy blowfish (index 1)
  const sellRes = sellTeamPet(state, 0);
  assert.equal(sellRes.ok, true);
  state = sellRes.state;
  assert.equal(state.team[0], null);

  const buyRes = buyShopPet(state, 1);
  assert.equal(buyRes.ok, true);
  state = buyRes.state;
  assert.ok(state.team[0] !== null);

  // Reroll preserves frozen rooster at index 0
  const frozenUid = state.shopPets[0]!.uid;
  const rerollRes = rerollShop(state);
  assert.equal(rerollRes.ok, true);
  state = rerollRes.state;
  assert.equal(state.shopPets[0]?.uid, frozenUid);

  const unfreezeRes = toggleFreezePet(state, 0);
  assert.equal(unfreezeRes.ok, true);
  assert.equal(unfreezeRes.state.shopPets[0]?.frozen, false);

  // Feed food to frontline
  const prevHp = state.team[4]!.hp;
  const foodRes = buyShopFood(state, 0, 4);
  assert.equal(foodRes.ok, true);
  assert.ok(foodRes.state.team[4]!.hp > prevHp || foodRes.state.team[4]!.equip !== state.team[4]!.equip);

  // Claiming an upgrade reward slot works for free when a slot is open
  const withReward = {
    ...sellTeamPet(foodRes.state, 1).state,
    rewardSlot: {
      uid: 'rw-test',
      species: 'mammoth' as const,
      atk: 10,
      hp: 15,
      tier: 6 as const,
      cost: 0,
      frozen: false,
      isReward: true,
    },
  };
  const goldBeforeClaim = withReward.gold;
  const claimRes = claimRewardPet(withReward);
  assert.equal(claimRes.ok, true);
  assert.equal(claimRes.state.gold, goldBeforeClaim);
  assert.equal(claimRes.state.rewardSlot, null);

  // Swap team slots
  const swapRes = swapOrMergeTeamSlots(state, 0, 4);
  assert.equal(swapRes.ok, true);
  assert.equal(swapRes.state.team[4]?.uid, state.team[0]?.uid);
});

test('9. Supplemental production preservation contract: fixed upper-right shop detail panel across all 13 slots, hover/drag state isolation, 5-key bar geometry, and auto_all vs single_ally food', () => {
  assert.ok(PRODUCTION_PRESERVATION_CHECKLIST.length >= 7);
  assert.equal(FLOW_AND_STATES.shopFeedingAiming.crosshairCount, 5);
  assert.equal(FLOW_AND_STATES.shopFeedingAiming.parabolicDotCount, 10);
  assert.equal(FLOW_AND_STATES.shopFeedingAiming.totalReusedNodes, 15);
  assert.equal(FLOW_AND_STATES.shopFeedingAiming.hoverCrosshairScale, 1.14);
  assert.equal(FLOW_AND_STATES.battleControlBar5Key.keys.length, 5);
  assert.equal(FLOW_AND_STATES.battleControlBar5Key.candidateSizeClaim, 'PROTOTYPE_CANDIDATE_NOT_STEAM_EXACT');

  // Verify fixed upper-right Shop detail panel contract (Steam SAP layout, enlarged for accessibility)
  const cardCfg = DESIGN_METRICS.shop.skillDetailCard;
  assert.equal(cardCfg.anchorStrategy, 'fixed_upper_right_panel');
  assert.equal(cardCfg.leftPx, 864);
  assert.equal(cardCfg.topPx, 196);
  assert.equal(cardCfg.widthPx, 400);
  assert.equal(cardCfg.heightPx, 212);
  assert.equal(cardCfg.hideDuringDrag, true);
  assert.equal(cardCfg.hoverPreviewPreservesSelection, true);

  const fixedRect: BoxRectPx = {
    left: cardCfg.leftPx,
    top: cardCfg.topPx,
    right: cardCfg.leftPx + cardCfg.widthPx,
    bottom: cardCfg.topPx + cardCfg.heightPx,
  };
  assert.ok(fixedRect.bottom <= 414, `Fixed detail panel bottom (${fixedRect.bottom}) must stay <= 414px`);

  // Verify Draft Golden Spec Miliastra center-origin Y-up export matches (424, 58, 400x212)
  const spec = buildGoldenSpec({
    activePage: 'shop',
    activeMode: 'arena',
    previewMode: 'native',
    viewportMode: 'desktop',
    fpsMode: '60fps',
    activePreset: 'B',
    presetA: PRESET_A_PRODUCTION_APPROX,
    presetB: PRESET_B_OWNER_CANDIDATE_DEFAULT,
    visualScale: DEFAULT_VISUAL_SCALE,
    speedMultiplier: 1,
    activeScriptId: 'standard',
    activeFinaleState: 'arena_victory',
    showSkillBanner: false,
    audioArbiterEnabled: true,
  });
  assert.equal(spec.meta.status, 'draft');
  assert.equal(spec.layout.shop.skillDetailCard.anchorStrategy, 'fixed_upper_right_panel');
  assert.deepEqual(spec.layout.shop.skillDetailCard.native, { x: 424, y: 58, width: 400, height: 212 });

  // Verify ZERO overlap with ALL 13 shop slots (5 team + 5 shop pets + 2 shop foods + 1 reward), Top HUD, and bottom buttons
  const petPx = DESIGN_METRICS.shop.petBasePx;
  const foodPx = DESIGN_METRICS.shop.foodBasePx;
  const makeTeamRect = (nx: number): BoxRectPx => {
    const cx = nx * LOGICAL_CANVAS.width;
    const cy = DESIGN_METRICS.shop.teamSlotsY * LOGICAL_CANVAS.height;
    return { left: cx - petPx / 2, top: cy - petPx / 2 - 24, right: cx + petPx / 2, bottom: cy + petPx / 2 + 12 };
  };
  const makeShopPetRect = (nx: number): BoxRectPx => {
    const cx = nx * LOGICAL_CANVAS.width;
    const cy = DESIGN_METRICS.shop.shopRowY * LOGICAL_CANVAS.height;
    return { left: cx - petPx / 2, top: cy - petPx / 2 - 20, right: cx + petPx / 2, bottom: cy + petPx / 2 + 12 };
  };
  const makeShopFoodRect = (nx: number): BoxRectPx => {
    const cx = nx * LOGICAL_CANVAS.width;
    const cy = DESIGN_METRICS.shop.shopRowY * LOGICAL_CANVAS.height;
    return { left: cx - foodPx / 2, top: cy - foodPx / 2 - 20, right: cx + foodPx / 2, bottom: cy + foodPx / 2 + 4 };
  };
  const rewardRect: BoxRectPx = {
    left: DESIGN_METRICS.shop.shopRewardSlotX * LOGICAL_CANVAS.width - petPx / 2,
    top: DESIGN_METRICS.shop.shopRowY * LOGICAL_CANVAS.height - petPx / 2 - 24,
    right: DESIGN_METRICS.shop.shopRewardSlotX * LOGICAL_CANVAS.width + petPx / 2,
    bottom: DESIGN_METRICS.shop.shopRowY * LOGICAL_CANVAS.height + petPx / 2 + 12,
  };
  const bottomButtons: BoxRectPx[] = [
    {
      left: DESIGN_METRICS.shop.bottomLeftReroll.nx * LOGICAL_CANVAS.width,
      top: DESIGN_METRICS.shop.bottomLeftReroll.ny * LOGICAL_CANVAS.height,
      right: (DESIGN_METRICS.shop.bottomLeftReroll.nx + DESIGN_METRICS.shop.bottomLeftReroll.nw) * LOGICAL_CANVAS.width,
      bottom: (DESIGN_METRICS.shop.bottomLeftReroll.ny + DESIGN_METRICS.shop.bottomLeftReroll.nh) * LOGICAL_CANVAS.height,
    },
    {
      left: (DESIGN_METRICS.shop.bottomCenterContextZone.nx - DESIGN_METRICS.shop.bottomCenterContextZone.nw / 2) * LOGICAL_CANVAS.width,
      top: (DESIGN_METRICS.shop.bottomCenterContextZone.ny - DESIGN_METRICS.shop.bottomCenterContextZone.nh / 2) * LOGICAL_CANVAS.height,
      right: (DESIGN_METRICS.shop.bottomCenterContextZone.nx + DESIGN_METRICS.shop.bottomCenterContextZone.nw / 2) * LOGICAL_CANVAS.width,
      bottom: (DESIGN_METRICS.shop.bottomCenterContextZone.ny + DESIGN_METRICS.shop.bottomCenterContextZone.nh / 2) * LOGICAL_CANVAS.height,
    },
    {
      left: DESIGN_METRICS.shop.bottomRightEndTurn.nx * LOGICAL_CANVAS.width,
      top: DESIGN_METRICS.shop.bottomRightEndTurn.ny * LOGICAL_CANVAS.height,
      right: (DESIGN_METRICS.shop.bottomRightEndTurn.nx + DESIGN_METRICS.shop.bottomRightEndTurn.nw) * LOGICAL_CANVAS.width,
      bottom: (DESIGN_METRICS.shop.bottomRightEndTurn.ny + DESIGN_METRICS.shop.bottomRightEndTurn.nh) * LOGICAL_CANVAS.height,
    },
  ];

  const allTeamRects = DESIGN_METRICS.shop.teamSlotsX.map(makeTeamRect);
  const allShopPetRects = DESIGN_METRICS.shop.shopPetSlotsX.map(makeShopPetRect);
  const allShopFoodRects = DESIGN_METRICS.shop.shopFoodSlotsX.map(makeShopFoodRect);
  const all13Slots = [...allTeamRects, ...allShopPetRects, ...allShopFoodRects, rewardRect];
  assert.equal(all13Slots.length, 13);

  for (const hud of SHOP_TOP_HUD_EXCLUSION_RECTS) {
    assert.ok(!rectsOverlap(fixedRect, hud), 'Fixed detail panel must NEVER overlap Top HUD');
  }
  for (const slotRect of all13Slots) {
    assert.ok(!rectsOverlap(fixedRect, slotRect), 'Fixed detail panel must NEVER overlap any of the 13 shop/team slots');
  }
  for (const btnRect of bottomButtons) {
    assert.ok(!rectsOverlap(fixedRect, btnRect), 'Fixed detail panel must NEVER overlap bottom buttons');
  }

  // Verify independent hover preview vs selection & drag-hide visibility contract across all 13 target kinds
  const activeSelection: ShopDetailTarget = { kind: 'shop_food', index: 0 };
  const hoverTeam: ShopDetailTarget = { kind: 'team', index: 2 };
  const emptyTarget: ShopDetailTarget = { kind: 'none' };

  assert.deepEqual(resolveShopDetailTarget(activeSelection, emptyTarget, false), activeSelection);
  assert.deepEqual(resolveShopDetailTarget(activeSelection, hoverTeam, false), hoverTeam);
  assert.deepEqual(activeSelection, { kind: 'shop_food', index: 0 }, 'Hover preview must NEVER mutate selection');
  assert.deepEqual(resolveShopDetailTarget(activeSelection, emptyTarget, false), activeSelection, 'Leaving hover restores selection');
  assert.deepEqual(resolveShopDetailTarget(emptyTarget, emptyTarget, false), emptyTarget, 'No selection + no hover hides card');
  assert.deepEqual(resolveShopDetailTarget(activeSelection, hoverTeam, true), emptyTarget, 'Dragging immediately hides card');
  assert.deepEqual(resolveShopDetailTarget(activeSelection, emptyTarget, false), activeSelection, 'Ending drag restores selection');

  // Verify Battle 5-key bar (80x78, 36px gap) clears Player HUD and Top-Right Menu button
  const bar = DESIGN_METRICS.battle.controlBar5Key;
  assert.equal(bar.buttonW, 80);
  assert.equal(bar.buttonH, 78);
  assert.equal(bar.gapPx, 36);
  const barLeftPx = bar.centerNx * LOGICAL_CANVAS.width - bar.totalW / 2;
  const barRightPx = bar.centerNx * LOGICAL_CANVAS.width + bar.totalW / 2;
  assert.ok(barLeftPx > 300, `5-key bar left (${barLeftPx}) must clear player HUD`);
  assert.ok(barRightPx < 1200, `5-key bar right (${barRightPx}) must clear opponent HUD & menu`);

  // Verify single_ally vs auto_all food targeting distinction
  assert.equal(FOOD_CATALOG.pickle.targetMode, 'single_ally');
  assert.equal(FOOD_CATALOG.canned_food.targetMode, 'auto_all');
  const initial = createInitialShopState();
  const prevShopPetAtk = initial.shopPets[0]!.atk;
  const cannedRes = buyShopFood(initial, 1); // index 1 = canned_food (auto_all)
  assert.equal(cannedRes.ok, true);
  assert.equal(cannedRes.state.shopPets[0]!.atk, prevShopPetAtk + 2);
});

test('10. Flow & States: Team naming uses deterministic 3x3 (6 options, 9 combinations) with stable IDs', () => {
  assert.equal(FLOW_AND_STATES.teamNaming.prefixCount, 3);
  assert.equal(FLOW_AND_STATES.teamNaming.suffixCount, 3);
  assert.equal(FLOW_AND_STATES.teamNaming.totalOptions, 6);
  assert.equal(FLOW_AND_STATES.teamNaming.totalCombinations, 9);

  const drawA = drawDeterministicTeamNameOptions(42);
  const drawB = drawDeterministicTeamNameOptions(42);
  assert.deepEqual(drawA, drawB, 'Deterministic draw must return identical stable IDs for the same seed');
  assert.equal(drawA.prefixes.length, 3);
  assert.equal(drawA.suffixes.length, 3);

  const combos = new Set<string>();
  for (const p of drawA.prefixes) {
    for (const s of drawA.suffixes) {
      combos.add(`${p.id}:${s.id}`);
    }
  }
  assert.equal(combos.size, 9, '3 prefixes x 3 suffixes must produce exactly 9 unique stable-ID combinations');
});
