import { SfxKind } from '../audio/sfx';
import { EquipId, PetSpeciesId } from '../data/animals';
import { DESIGN_METRICS, PaceConfig, PreviewMode, quantizeNativeAlpha, SettlementOutcome } from '../spec/goldenSpec';
import { BattleScriptDefinition, BattleSide } from './scripts';

export interface AnimatedActorState {
  id: string;
  side: BattleSide;
  species: PetSpeciesId;
  level: 1 | 2 | 3;
  exp: number;
  equip: EquipId;
  atk: number;
  hp: number;
  x: number; // Normalized 0..1 across 1280x720 battle stage
  y: number; // Normalized 0..1 across 1280x720 battle stage
  scaleX: number;
  scaleY: number;
  rotationDeg: number;
  opacity: number; // In native preview, quantized via alpha_step = 32
  hitFlash: number; // 0..1
  highlighted: boolean;
  alive: boolean;
}

export interface DamagePopupRender {
  id: string;
  x: number;
  y: number;
  text: string;
  kind: 'damage' | 'buff';
  progress: number; // 0..1
}

export interface StarburstRender {
  id: string;
  x: number;
  y: number;
  scale: number;
  opacity: number;
  rotationDeg: number;
  heavy: boolean;
}

export interface ProjectileRender {
  id: string;
  x: number;
  y: number;
  style: 'dart' | 'spark' | 'wave';
  rotationDeg: number;
  opacity: number;
}

export interface SfxCue {
  id: string;
  atMs: number;
  sfx: SfxKind;
  isMeleeSource?: boolean;
}

export type BattleActLabel = '入场列队' | '落位停顿' | '开场技亮相' | '激烈交锋' | '阵亡补位' | '终局定格' | '战斗结算';

export interface BattleFrameState {
  timeMs: number;
  totalDurationMs: number;
  actLabel: BattleActLabel;
  bannerText: string | null;
  screenShakeX: number;
  screenShakeY: number;
  actors: AnimatedActorState[];
  popups: DamagePopupRender[];
  starbursts: StarburstRender[];
  projectiles: ProjectileRender[];
  showSettlement: boolean;
  outcome: SettlementOutcome;
}

interface TimelineActorTrack {
  id: string;
  side: BattleSide;
  species: PetSpeciesId;
  level: 1 | 2 | 3;
  exp: number;
  equip: EquipId;
  spawnMs: number;
  initialSlot: number;
  statKeyframes: Array<{ atMs: number; atk: number; hp: number }>;
  slotMoves: Array<{ startMs: number; endMs: number; fromSlot: number; toSlot: number }>;
  clashes: Array<{
    windupStartMs: number;
    lungeStartMs: number;
    impactMs: number;
    hitstopEndMs: number;
    bounceEndMs: number;
    settleEndMs: number;
    cycleEndMs: number;
    heavy: boolean;
  }>;
  highlights: Array<{ startMs: number; endMs: number; bounce: boolean }>;
  hitReactions: Array<{ atMs: number; endMs: number; heavy: boolean }>;
  ko?: { startMs: number; endMs: number; style: 'normal_faint' | 'flyout' };
  summonDrop?: { startMs: number; endMs: number };
}

interface PopupTrack {
  id: string;
  startMs: number;
  endMs: number;
  x: number;
  y: number;
  text: string;
  kind: 'damage' | 'buff';
}

interface StarburstTrack {
  id: string;
  startMs: number;
  endMs: number;
  x: number;
  y: number;
  heavy: boolean;
}

interface ProjectileTrack {
  id: string;
  startMs: number;
  endMs: number;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  style: 'dart' | 'spark' | 'wave';
}

export interface PhaseMarker {
  startMs: number;
  endMs: number;
  actLabel: BattleActLabel;
  bannerText: string | null;
}

export interface CompiledBattleTimeline {
  script: BattleScriptDefinition;
  config: PaceConfig;
  totalDurationMs: number;
  settlementTriggerMs: number;
  finalLeftSurvivors: number;
  finalRightSurvivors: number;
  actors: TimelineActorTrack[];
  popups: PopupTrack[];
  starbursts: StarburstTrack[];
  projectiles: ProjectileTrack[];
  phases: PhaseMarker[];
  sfxCues: SfxCue[];
  shakes: Array<{ startMs: number; endMs: number; amplitude: number }>;
}

const LEFT_X = [...DESIGN_METRICS.battle.leftTeamSlotsX].reverse(); // slotIndex 0 -> rightmost of left team (0.415)
const RIGHT_X = [...DESIGN_METRICS.battle.rightTeamSlotsX]; // slotIndex 0 -> leftmost of right team (0.585)
const BASE_Y = DESIGN_METRICS.battle.actorBaselineY;

function slotToX(side: BattleSide, slotIndex: number): number {
  const clamped = Math.max(0, Math.min(4, slotIndex));
  return side === 'left' ? LEFT_X[clamped] : RIGHT_X[clamped];
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeInQuad(t: number): number {
  return t * t;
}

function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

export function compileBattleTimeline(
  script: BattleScriptDefinition,
  config: PaceConfig
): CompiledBattleTimeline {
  const tracks = new Map<string, TimelineActorTrack>();
  const liveStats = new Map<string, { atk: number; hp: number; alive: boolean; slot: number; side: BattleSide }>();

  const popups: PopupTrack[] = [];
  const starbursts: StarburstTrack[] = [];
  const projectiles: ProjectileTrack[] = [];
  const phases: PhaseMarker[] = [];
  const sfxCues: SfxCue[] = [];
  const shakes: Array<{ startMs: number; endMs: number; amplitude: number }> = [];

  const registerUnit = (seed: BattleScriptDefinition['leftTeam'][number], spawnMs: number) => {
    tracks.set(seed.id, {
      id: seed.id,
      side: seed.side,
      species: seed.species,
      level: seed.level,
      exp: seed.exp,
      equip: seed.equip,
      spawnMs,
      initialSlot: seed.slotIndex,
      statKeyframes: [{ atMs: spawnMs, atk: seed.atk, hp: seed.hp }],
      slotMoves: [],
      clashes: [],
      highlights: [],
      hitReactions: [],
    });
    liveStats.set(seed.id, {
      atk: seed.atk,
      hp: seed.hp,
      alive: true,
      slot: seed.slotIndex,
      side: seed.side,
    });
  };

  for (const u of script.leftTeam) registerUnit(u, 0);
  for (const u of script.rightTeam) registerUnit(u, 0);

  let cursor = 0;

  // Act 1: Synchronized Entry March
  phases.push({ startMs: 0, endMs: config.entryMs, actLabel: '入场列队', bannerText: null });
  sfxCues.push({ id: 'sfx-entry-1', atMs: 40, sfx: 'hop' });
  cursor += config.entryMs;

  // Act 1B: Deliberate Landing Hold
  phases.push({ startMs: cursor, endMs: cursor + config.landingHoldMs, actLabel: '落位停顿', bannerText: null });
  cursor += config.landingHoldMs;

  const compactSide = (side: BattleSide, startMs: number): number => {
    const aliveList = Array.from(liveStats.entries())
      .filter(([, s]) => s.side === side && s.alive)
      .sort((a, b) => a[1].slot - b[1].slot);

    let movedAny = false;
    aliveList.forEach(([id, state], newSlot) => {
      if (state.slot !== newSlot) {
        movedAny = true;
        tracks.get(id)!.slotMoves.push({
          startMs,
          endMs: startMs + config.shiftSlideMs,
          fromSlot: state.slot,
          toSlot: newSlot,
        });
        state.slot = newSlot;
      }
    });
    return movedAny ? config.shiftSlideMs : 0;
  };

  let stepIdx = 0;
  for (const step of script.steps) {
    stepIdx += 1;

    if (step.type === 'skill_snipe') {
      const actorState = liveStats.get(step.actorId);
      const targetState = liveStats.get(step.targetId);
      const actorTrack = tracks.get(step.actorId);
      const targetTrack = tracks.get(step.targetId);
      if (!actorState || !targetState || !actorTrack || !targetTrack) continue;

      const castEnd = cursor + config.startSkillWindupMs;
      const impactMs = castEnd + Math.round(config.independentDamageMs * 0.65);
      const settleEnd = castEnd + config.independentDamageMs;

      phases.push({
        startMs: cursor,
        endMs: settleEnd,
        actLabel: '开场技亮相',
        bannerText: step.bannerText,
      });

      actorTrack.highlights.push({ startMs: cursor, endMs: castEnd, bounce: true });
      sfxCues.push({ id: `sfx-skill-${stepIdx}`, atMs: cursor + 10, sfx: 'skill_trigger' });

      const fromX = slotToX(actorState.side, actorState.slot);
      const toX = slotToX(targetState.side, targetState.slot);

      projectiles.push({
        id: `proj-${stepIdx}`,
        startMs: castEnd,
        endMs: impactMs,
        fromX,
        fromY: BASE_Y - 0.05,
        toX,
        toY: BASE_Y - 0.05,
        style: step.projectileStyle,
      });

      targetState.hp = Math.max(0, targetState.hp - step.damage);
      targetTrack.statKeyframes.push({ atMs: impactMs, atk: targetState.atk, hp: targetState.hp });
      targetTrack.hitReactions.push({ atMs: impactMs, endMs: impactMs + config.lightHitstopMs + 110, heavy: false });

      // Independent damage SFX (non-melee!)
      sfxCues.push({ id: `sfx-snipe-hit-${stepIdx}`, atMs: impactMs, sfx: 'hurt_independent', isMeleeSource: false });
      shakes.push({ startMs: impactMs, endMs: impactMs + 140, amplitude: 5 });

      starbursts.push({
        id: `star-snipe-${stepIdx}`,
        startMs: impactMs,
        endMs: impactMs + 260,
        x: toX,
        y: BASE_Y - 0.06,
        heavy: false,
      });
      // Damage popup lifecycle (620ms in Group A) overlaps naturally with subsequent timeline!
      popups.push({
        id: `pop-snipe-${stepIdx}`,
        startMs: impactMs,
        endMs: impactMs + config.damagePopupMs,
        x: toX,
        y: BASE_Y - 0.14,
        text: `${step.damage}`,
        kind: 'damage',
      });

      cursor = settleEnd;

      // Non-melee KO if snipe reduced target to 0 HP (preserves independent faint_non_melee SFX!)
      if (targetState.hp <= 0) {
        const koStart = impactMs + 60;
        const koEnd = koStart + config.normalFaintMs;
        targetState.alive = false;
        targetTrack.ko = { startMs: koStart, endMs: koEnd, style: 'normal_faint' };
        sfxCues.push({ id: `sfx-snipe-ko-${stepIdx}`, atMs: koStart, sfx: 'faint_non_melee', isMeleeSource: false });
        cursor = Math.max(cursor, koEnd + 20);
        const shiftDur = compactSide(targetState.side, cursor);
        if (shiftDur > 0) {
          phases.push({ startMs: cursor, endMs: cursor + shiftDur, actLabel: '阵亡补位', bannerText: null });
          cursor += shiftDur + 40;
        }
      }
    } else if (step.type === 'skill_buff') {
      const actorState = liveStats.get(step.actorId);
      const targetState = liveStats.get(step.targetId);
      const actorTrack = tracks.get(step.actorId);
      const targetTrack = tracks.get(step.targetId);
      if (!actorState || !targetState || !actorTrack || !targetTrack) continue;

      const castEnd = cursor + Math.round(config.buffMs * 0.45);
      const applyMs = cursor + Math.round(config.buffMs * 0.72);
      const settleEnd = cursor + config.buffMs;

      phases.push({
        startMs: cursor,
        endMs: settleEnd,
        actLabel: '开场技亮相',
        bannerText: step.bannerText,
      });

      actorTrack.highlights.push({ startMs: cursor, endMs: castEnd, bounce: true });

      const fromX = slotToX(actorState.side, actorState.slot);
      const toX = slotToX(targetState.side, targetState.slot);

      if (step.actorId !== step.targetId) {
        projectiles.push({
          id: `buff-orb-${stepIdx}`,
          startMs: castEnd,
          endMs: applyMs,
          fromX,
          fromY: BASE_Y - 0.06,
          toX,
          toY: BASE_Y - 0.06,
          style: 'spark',
        });
      }

      targetState.atk += step.buffAtk;
      targetState.hp += step.buffHp;
      targetTrack.statKeyframes.push({ atMs: applyMs, atk: targetState.atk, hp: targetState.hp });
      targetTrack.highlights.push({ startMs: applyMs, endMs: settleEnd, bounce: true });
      sfxCues.push({ id: `sfx-buff-apply-${stepIdx}`, atMs: applyMs, sfx: 'buff' });

      popups.push({
        id: `pop-buff-${stepIdx}`,
        startMs: applyMs,
        endMs: applyMs + config.damagePopupMs,
        x: toX,
        y: BASE_Y - 0.14,
        text: `+${step.buffAtk}/+${step.buffHp}`,
        kind: 'buff',
      });

      cursor = settleEnd;
    } else if (step.type === 'summon') {
      const sideAllies = Array.from(liveStats.entries())
        .filter(([, s]) => s.side === step.side && s.alive)
        .sort((a, b) => b[1].slot - a[1].slot);

      const hasZero = sideAllies.some(([, s]) => s.slot === step.unit.slotIndex);
      if (hasZero) {
        for (const [id, st] of sideAllies) {
          if (st.slot >= step.unit.slotIndex && st.slot < 4) {
            tracks.get(id)!.slotMoves.push({
              startMs: cursor,
              endMs: cursor + Math.round(config.shiftSlideMs * 0.65),
              fromSlot: st.slot,
              toSlot: st.slot + 1,
            });
            st.slot += 1;
          }
        }
      }

      const summonStart = cursor;
      const summonEnd = cursor + config.summonDropMs;
      phases.push({
        startMs: summonStart,
        endMs: summonEnd,
        actLabel: '阵亡补位',
        bannerText: step.bannerText ?? null,
      });

      registerUnit({ ...step.unit, side: step.side }, summonStart);
      tracks.get(step.unit.id)!.summonDrop = { startMs: summonStart, endMs: summonEnd };
      sfxCues.push({ id: `sfx-summon-${stepIdx}`, atMs: summonStart + 20, sfx: 'summon' });

      cursor = summonEnd;
    } else if (step.type === 'clash') {
      const leftState = liveStats.get(step.leftId);
      const rightState = liveStats.get(step.rightId);
      const leftTrack = tracks.get(step.leftId);
      const rightTrack = tracks.get(step.rightId);
      if (!leftState || !rightState || !leftTrack || !rightTrack) continue;

      const isHeavy = Boolean(step.heavy);
      // Production PACES.comfortable 6-phase clash cycle:
      // Windup + Lunge + Hitstop + Bounce (shortened on heavy!) + Settle + Rest = 780ms for BOTH light & heavy in Group A!
      const hitstopMs = isHeavy ? config.heavyHitstopMs : config.lightHitstopMs;
      const bounceMs = isHeavy ? config.heavyBounceMs : config.lightBounceMs;

      const windupStart = cursor;
      const lungeStart = windupStart + config.clashWindupMs;
      const impactMs = lungeStart + config.clashLungeMs;
      const hitstopEnd = impactMs + hitstopMs;
      const bounceEnd = hitstopEnd + bounceMs;
      const settleEnd = bounceEnd + config.recoilSettleMs;
      const cycleEnd = settleEnd + config.recoilRestMs;

      phases.push({
        startMs: windupStart,
        endMs: cycleEnd,
        actLabel: '激烈交锋',
        bannerText: null,
      });

      // Single authoritative melee impact SFX (suppresses duplicate melee hurt/faint SFX per §3.2.6)
      sfxCues.push({
        id: `sfx-impact-${stepIdx}`,
        atMs: impactMs,
        sfx: isHeavy ? 'hit_heavy' : 'hit_light',
        isMeleeSource: true,
      });

      const clashRecord = {
        windupStartMs: windupStart,
        lungeStartMs: lungeStart,
        impactMs,
        hitstopEndMs: hitstopEnd,
        bounceEndMs: bounceEnd,
        settleEndMs: settleEnd,
        cycleEndMs: cycleEnd,
        heavy: isHeavy,
      };
      leftTrack.clashes.push(clashRecord);
      rightTrack.clashes.push(clashRecord);

      leftState.hp = Math.max(0, leftState.hp - step.rightDamageToLeft);
      rightState.hp = Math.max(0, rightState.hp - step.leftDamageToRight);

      leftTrack.statKeyframes.push({ atMs: impactMs, atk: leftState.atk, hp: leftState.hp });
      rightTrack.statKeyframes.push({ atMs: impactMs, atk: rightState.atk, hp: rightState.hp });

      leftTrack.hitReactions.push({ atMs: impactMs, endMs: hitstopEnd + 95, heavy: isHeavy });
      rightTrack.hitReactions.push({ atMs: impactMs, endMs: hitstopEnd + 95, heavy: isHeavy });

      shakes.push({ startMs: impactMs, endMs: hitstopEnd + 80, amplitude: isHeavy ? 10 : 6 });

      starbursts.push({
        id: `star-clash-${stepIdx}`,
        startMs: impactMs,
        endMs: hitstopEnd + 180,
        x: DESIGN_METRICS.battle.clashCenterX,
        y: BASE_Y - 0.05,
        heavy: isHeavy,
      });

      // Damage popups overlap naturally with bounce/KO (620ms lifecycle != blocking step duration)
      popups.push({
        id: `pop-l-${stepIdx}`,
        startMs: impactMs,
        endMs: impactMs + config.damagePopupMs,
        x: slotToX('left', leftState.slot) + 0.025,
        y: BASE_Y - 0.145,
        text: `${step.rightDamageToLeft}`,
        kind: 'damage',
      });
      popups.push({
        id: `pop-r-${stepIdx}`,
        startMs: impactMs,
        endMs: impactMs + config.damagePopupMs,
        x: slotToX('right', rightState.slot) - 0.025,
        y: BASE_Y - 0.145,
        text: `${step.leftDamageToRight}`,
        kind: 'damage',
      });

      const leftDied = leftState.hp <= 0;
      const rightDied = rightState.hp <= 0;

      if (leftDied || rightDied) {
        // Overlap KO launch cleanly with bounce phase just like production juice.lua (no dead delay)
        const koStart = hitstopEnd + Math.round(bounceMs * 0.25);
        let maxKoEnd = cycleEnd;

        if (leftDied) {
          const style = step.leftKoStyle ?? (isHeavy ? 'flyout' : 'normal_faint');
          const dur = style === 'flyout' ? config.koFlyoutMs : config.normalFaintMs;
          leftState.alive = false;
          leftTrack.ko = { startMs: koStart, endMs: koStart + dur, style };
          maxKoEnd = Math.max(maxKoEnd, koStart + dur);
        }
        if (rightDied) {
          const style = step.rightKoStyle ?? (isHeavy ? 'flyout' : 'normal_faint');
          const dur = style === 'flyout' ? config.koFlyoutMs : config.normalFaintMs;
          rightState.alive = false;
          rightTrack.ko = { startMs: koStart, endMs: koStart + dur, style };
          maxKoEnd = Math.max(maxKoEnd, koStart + dur);
        }

        // Standard melee clash does NOT stack duplicate hurt/faint SFX (still tested in arbiter if triggered!)
        phases.push({ startMs: koStart, endMs: maxKoEnd, actLabel: '阵亡补位', bannerText: null });
        cursor = maxKoEnd;

        const leftShiftDur = leftDied ? compactSide('left', cursor) : 0;
        const rightShiftDur = rightDied ? compactSide('right', cursor) : 0;
        const shiftDur = Math.max(leftShiftDur, rightShiftDur);
        if (shiftDur > 0) {
          phases.push({ startMs: cursor, endMs: cursor + shiftDur, actLabel: '阵亡补位', bannerText: null });
          cursor += shiftDur + 35;
        }
      } else {
        cursor = cycleEnd;
      }
    }
  }

  // Count final surviving units for invariant verification
  let finalLeftSurvivors = 0;
  let finalRightSurvivors = 0;
  for (const st of liveStats.values()) {
    if (!st.alive) continue;
    if (st.side === 'left') finalLeftSurvivors += 1;
    else finalRightSurvivors += 1;
  }

  // Act 3: Natural End-of-Battle Tail (180ms emptyFieldTailMs when both sides empty, else endFreezeMs)
  const isEmptyField = finalLeftSurvivors === 0 && finalRightSurvivors === 0;
  const tailHoldMs = isEmptyField ? config.emptyFieldTailMs : config.endFreezeMs;
  const endFreezeStart = cursor;
  const settlementTriggerMs = endFreezeStart + tailHoldMs;

  phases.push({ startMs: endFreezeStart, endMs: settlementTriggerMs, actLabel: '终局定格', bannerText: null });

  const outcomeSfx: SfxKind =
    script.outcome === 'victory' ? 'victory' : script.outcome === 'defeat' ? 'defeat' : 'draw';
  sfxCues.push({ id: 'sfx-settlement', atMs: settlementTriggerMs, sfx: outcomeSfx });

  phases.push({
    startMs: settlementTriggerMs,
    endMs: settlementTriggerMs + config.resultEventMs,
    actLabel: '战斗结算',
    bannerText: null,
  });

  return {
    script,
    config,
    totalDurationMs: settlementTriggerMs + config.resultEventMs,
    settlementTriggerMs,
    finalLeftSurvivors,
    finalRightSurvivors,
    actors: Array.from(tracks.values()),
    popups,
    starbursts,
    projectiles,
    phases,
    sfxCues,
    shakes,
  };
}

export function evaluateBattleFrame(
  timeline: CompiledBattleTimeline,
  rawTimeMs: number,
  options?: { previewMode?: PreviewMode; showSkillBanner?: boolean }
): BattleFrameState {
  const previewMode = options?.previewMode ?? 'native';
  const showSkillBanner = options?.showSkillBanner ?? false;
  const timeMs = Math.max(0, Math.min(timeline.totalDurationMs, rawTimeMs));
  const { config } = timeline;

  let actLabel: BattleActLabel = '入场列队';
  let bannerText: string | null = null;
  for (const p of timeline.phases) {
    if (timeMs >= p.startMs && timeMs <= p.endMs) {
      actLabel = p.actLabel;
      bannerText = showSkillBanner ? p.bannerText : null;
    }
  }

  let screenShakeX = 0;
  let screenShakeY = 0;
  for (const s of timeline.shakes) {
    if (timeMs >= s.startMs && timeMs <= s.endMs) {
      const t = clamp01((timeMs - s.startMs) / Math.max(1, s.endMs - s.startMs));
      const decay = (1 - t) * (1 - t);
      screenShakeX += Math.sin(timeMs * 0.14) * s.amplitude * decay;
      screenShakeY += Math.cos(timeMs * 0.19) * s.amplitude * 0.55 * decay;
    }
  }

  const actors: AnimatedActorState[] = [];
  for (const track of timeline.actors) {
    if (timeMs < track.spawnMs) continue;

    let atk = track.statKeyframes[0].atk;
    let hp = track.statKeyframes[0].hp;
    for (const kf of track.statKeyframes) {
      if (timeMs >= kf.atMs) {
        atk = kf.atk;
        hp = kf.hp;
      }
    }

    let slotPos = track.initialSlot;
    for (const mv of track.slotMoves) {
      if (timeMs >= mv.endMs) {
        slotPos = mv.toSlot;
      } else if (timeMs >= mv.startMs) {
        const t = easeOutCubic(clamp01((timeMs - mv.startMs) / Math.max(1, mv.endMs - mv.startMs)));
        slotPos = mv.fromSlot + (mv.toSlot - mv.fromSlot) * t;
      }
    }

    const baseX =
      track.side === 'left'
        ? LEFT_X[0] - (LEFT_X[0] - LEFT_X[4]) * (slotPos / 4)
        : RIGHT_X[0] + (RIGHT_X[4] - RIGHT_X[0]) * (slotPos / 4);

    let x = baseX;
    let y = BASE_Y;
    let scaleX = 1;
    let scaleY = 1;
    let rotationDeg = 0;
    let opacity = 1;
    let hitFlash = 0;
    let highlighted = false;
    let alive = true;

    const dir = track.side === 'left' ? 1 : -1;

    // 1. Entry march hop
    if (track.spawnMs === 0 && timeMs < config.entryMs) {
      const stagger = track.initialSlot * 0.065;
      const localT = clamp01((timeMs / Math.max(1, config.entryMs) - stagger) / Math.max(0.25, 1 - stagger));
      const eased = easeOutCubic(localT);
      x = baseX - dir * 0.48 * (1 - eased);
      y = BASE_Y - Math.abs(Math.sin(localT * Math.PI * 2.5)) * (1 - localT) * 0.045;
    }

    // 2. Summon bouncy drop-in
    if (track.summonDrop && timeMs >= track.summonDrop.startMs && timeMs <= track.summonDrop.endMs) {
      const t = clamp01(
        (timeMs - track.summonDrop.startMs) / Math.max(1, track.summonDrop.endMs - track.summonDrop.startMs)
      );
      const dropY = (1 - easeOutBack(t)) * 0.14;
      y = BASE_Y - Math.max(-0.012, dropY);
      const squash = t > 0.7 ? Math.sin(((t - 0.7) / 0.3) * Math.PI) * 0.18 : 0;
      scaleX = 0.65 + 0.35 * easeOutCubic(t) + squash;
      scaleY = 0.65 + 0.35 * easeOutCubic(t) - squash * 0.8;
      opacity = clamp01(t * 2.4);
    }

    // 3. Skill highlight bounce
    for (const h of track.highlights) {
      if (timeMs >= h.startMs && timeMs <= h.endMs) {
        highlighted = true;
        const t = clamp01((timeMs - h.startMs) / Math.max(1, h.endMs - h.startMs));
        if (h.bounce) {
          y -= Math.sin(t * Math.PI) * 0.042;
          scaleX *= 1 + Math.sin(t * Math.PI) * 0.13;
          scaleY *= 1 + Math.sin(t * Math.PI) * 0.13;
        }
      }
    }

    // 4. 6-Stage Clash Cycle (Windup -> Lunge -> Hitstop -> Bounce -> Settle -> Rest)
    for (const c of track.clashes) {
      if (timeMs >= c.windupStartMs && timeMs <= c.cycleEndMs) {
        const impactX = DESIGN_METRICS.battle.clashCenterX - dir * 0.044;
        const pullbackX = baseX - dir * 0.036;
        const overshootX = baseX - dir * 0.018;

        if (timeMs < c.lungeStartMs) {
          const t = easeInQuad(clamp01((timeMs - c.windupStartMs) / Math.max(1, c.lungeStartMs - c.windupStartMs)));
          x = baseX + (pullbackX - baseX) * t;
          scaleX = 1 - 0.12 * t;
          scaleY = 1 + 0.1 * t;
          rotationDeg = -dir * 10 * t;
        } else if (timeMs < c.impactMs) {
          const t = easeOutCubic(clamp01((timeMs - c.lungeStartMs) / Math.max(1, c.impactMs - c.lungeStartMs)));
          x = pullbackX + (impactX - pullbackX) * t;
          y = BASE_Y - Math.sin(t * Math.PI) * 0.022;
          scaleX = 1 + 0.18 * Math.sin(t * Math.PI);
          scaleY = 1 - 0.12 * Math.sin(t * Math.PI);
          rotationDeg = dir * 13 * t;
        } else if (timeMs < c.hitstopEndMs) {
          const t = clamp01((timeMs - c.impactMs) / Math.max(1, c.hitstopEndMs - c.impactMs));
          x = impactX + Math.sin(timeMs * 0.45) * 0.004 * (1 - t);
          scaleX = c.heavy ? 0.74 : 0.82;
          scaleY = c.heavy ? 1.28 : 1.18;
          rotationDeg = -dir * (c.heavy ? 14 : 9);
        } else if (timeMs < c.bounceEndMs) {
          const t = easeOutCubic(clamp01((timeMs - c.hitstopEndMs) / Math.max(1, c.bounceEndMs - c.hitstopEndMs)));
          x = impactX + (overshootX - impactX) * t;
          y = BASE_Y - Math.sin(t * Math.PI) * 0.036;
          rotationDeg = -dir * 10 * (1 - t);
        } else if (timeMs < c.settleEndMs) {
          const t = easeOutCubic(clamp01((timeMs - c.bounceEndMs) / Math.max(1, c.settleEndMs - c.bounceEndMs)));
          x = overshootX + (baseX - overshootX) * t;
          rotationDeg = 0;
        } else {
          // Rest breathing pause at baseX
          x = baseX;
        }
      }
    }

    // 5. Hit Flash
    for (const hr of track.hitReactions) {
      if (timeMs >= hr.atMs && timeMs <= hr.endMs) {
        const t = clamp01((timeMs - hr.atMs) / Math.max(1, hr.endMs - hr.atMs));
        hitFlash = t < 0.45 ? 1 - t / 0.45 : 0;
      }
    }

    // 6. KO: Distinct Normal Faint (440ms drop + quantized fade) vs Knockback Flyout (520ms spinning arc)
    if (track.ko && timeMs >= track.ko.startMs) {
      alive = false;
      const t = clamp01((timeMs - track.ko.startMs) / Math.max(1, track.ko.endMs - track.ko.startMs));
      if (t >= 1) {
        continue;
      }
      if (track.ko.style === 'flyout') {
        x = baseX - dir * 0.34 * t;
        y = BASE_Y - Math.sin(t * Math.PI) * 0.25 + t * t * 0.12;
        rotationDeg = -dir * 520 * t;
        scaleX = 1 - 0.14 * t;
        scaleY = 1 - 0.14 * t;
        opacity = 1 - Math.pow(t, 2.0);
      } else {
        // Normal faint: sinks downward with modest tilt & fades out
        x = baseX - dir * 0.03 * t;
        y = BASE_Y + 0.055 * easeInQuad(t);
        rotationDeg = -dir * 38 * easeOutCubic(t);
        scaleX = 1 + 0.08 * t;
        scaleY = 1 - 0.24 * t;
        opacity = 1 - Math.pow(t, 1.5);
      }
    }

    // Miliastra Native Constraints Preview: quantize alpha in discrete step=32 increments (§3.2.3)!
    const finalOpacity = previewMode === 'native' ? quantizeNativeAlpha(opacity, 32) : opacity;

    actors.push({
      id: track.id,
      side: track.side,
      species: track.species,
      level: track.level,
      exp: track.exp,
      equip: track.equip,
      atk,
      hp,
      x,
      y,
      scaleX,
      scaleY,
      rotationDeg,
      opacity: finalOpacity,
      hitFlash,
      highlighted,
      alive,
    });
  }

  const popups: DamagePopupRender[] = [];
  for (const p of timeline.popups) {
    if (timeMs >= p.startMs && timeMs <= p.endMs) {
      const progress = clamp01((timeMs - p.startMs) / Math.max(1, p.endMs - p.startMs));
      popups.push({
        id: p.id,
        x: p.x,
        y: p.y - easeOutCubic(progress) * 0.055,
        text: p.text,
        kind: p.kind,
        progress,
      });
    }
  }

  const starbursts: StarburstRender[] = [];
  for (const sb of timeline.starbursts) {
    if (timeMs >= sb.startMs && timeMs <= sb.endMs) {
      const t = clamp01((timeMs - sb.startMs) / Math.max(1, sb.endMs - sb.startMs));
      const rawOpacity = 1 - Math.pow(t, 1.8);
      starbursts.push({
        id: sb.id,
        x: sb.x,
        y: sb.y,
        scale: (sb.heavy ? 1.25 : 0.92) * (0.45 + 0.75 * easeOutBack(Math.min(1, t * 1.4))),
        opacity: previewMode === 'native' ? quantizeNativeAlpha(rawOpacity, 32) : rawOpacity,
        rotationDeg: t * 38,
        heavy: sb.heavy,
      });
    }
  }

  const projectiles: ProjectileRender[] = [];
  for (const pr of timeline.projectiles) {
    if (timeMs >= pr.startMs && timeMs <= pr.endMs) {
      const t = clamp01((timeMs - pr.startMs) / Math.max(1, pr.endMs - pr.startMs));
      const x = pr.fromX + (pr.toX - pr.fromX) * t;
      const arc = Math.sin(t * Math.PI) * 0.13;
      const y = pr.fromY + (pr.toY - pr.fromY) * t - arc;
      const dx = pr.toX - pr.fromX;
      const dy = -(Math.cos(t * Math.PI) * Math.PI * 0.13);
      const rotationDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
      projectiles.push({
        id: pr.id,
        x,
        y,
        style: pr.style,
        rotationDeg,
        opacity: 1,
      });
    }
  }

  return {
    timeMs,
    totalDurationMs: timeline.totalDurationMs,
    actLabel,
    bannerText,
    screenShakeX,
    screenShakeY,
    actors,
    popups,
    starbursts,
    projectiles,
    showSettlement: timeMs >= timeline.settlementTriggerMs,
    outcome: timeline.script.outcome,
  };
}
