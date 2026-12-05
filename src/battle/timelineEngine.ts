import { SfxKind } from '../audio/sfx';
import { EquipId, PetSpeciesId } from '../data/animals';
import { NORMALIZED_LAYOUT, PaceConfig, SettlementOutcome } from '../spec/goldenSpec';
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
  x: number; // Normalized 0..1 across battle stage
  y: number; // Normalized 0..1 across battle stage
  scaleX: number;
  scaleY: number;
  rotationDeg: number;
  opacity: number;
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
    recoilEndMs: number;
    heavy: boolean;
  }>;
  highlights: Array<{ startMs: number; endMs: number; bounce: boolean }>;
  hitReactions: Array<{ atMs: number; endMs: number; heavy: boolean }>;
  ko?: { startMs: number; endMs: number };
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

interface PhaseMarker {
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
  actors: TimelineActorTrack[];
  popups: PopupTrack[];
  starbursts: StarburstTrack[];
  projectiles: ProjectileTrack[];
  phases: PhaseMarker[];
  sfxCues: SfxCue[];
  shakes: Array<{ startMs: number; endMs: number; amplitude: number }>;
}

const LEFT_X = [...NORMALIZED_LAYOUT.battle.leftTeamSlotsX].reverse(); // slotIndex 0 -> rightmost of left team (0.415)
const RIGHT_X = [...NORMALIZED_LAYOUT.battle.rightTeamSlotsX]; // slotIndex 0 -> leftmost of right team (0.585)
const BASE_Y = NORMALIZED_LAYOUT.battle.actorBaselineY;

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
  sfxCues.push({ id: 'sfx-entry-2', atMs: Math.round(config.entryMs * 0.48), sfx: 'hop' });
  cursor += config.entryMs;

  // Act 1B: Deliberate Landing Hold (Total calm before action starts)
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

      const windupEnd = cursor + config.startSkillWindupMs;
      const projDuration = Math.max(180, Math.round(config.clashLungeMs * 2.4));
      const impactMs = windupEnd + projDuration;
      const settleEnd = impactMs + config.recoilRestMs;

      phases.push({
        startMs: cursor,
        endMs: settleEnd,
        actLabel: '开场技亮相',
        bannerText: step.bannerText,
      });

      actorTrack.highlights.push({ startMs: cursor, endMs: windupEnd, bounce: true });
      sfxCues.push({ id: `sfx-skill-${stepIdx}`, atMs: cursor + 20, sfx: 'skill_trigger' });
      sfxCues.push({ id: `sfx-proj-${stepIdx}`, atMs: windupEnd, sfx: 'projectile' });

      const fromX = slotToX(actorState.side, actorState.slot);
      const toX = slotToX(targetState.side, targetState.slot);

      projectiles.push({
        id: `proj-${stepIdx}`,
        startMs: windupEnd,
        endMs: impactMs,
        fromX,
        fromY: BASE_Y - 0.05,
        toX,
        toY: BASE_Y - 0.05,
        style: step.projectileStyle,
      });

      targetState.hp = Math.max(0, targetState.hp - step.damage);
      targetTrack.statKeyframes.push({ atMs: impactMs, atk: targetState.atk, hp: targetState.hp });
      targetTrack.hitReactions.push({ atMs: impactMs, endMs: impactMs + config.lightHitstopMs + 140, heavy: false });

      sfxCues.push({ id: `sfx-snipe-hit-${stepIdx}`, atMs: impactMs, sfx: 'hit_light' });
      shakes.push({ startMs: impactMs, endMs: impactMs + 160, amplitude: 5 });

      starbursts.push({
        id: `star-snipe-${stepIdx}`,
        startMs: impactMs,
        endMs: impactMs + 280,
        x: toX,
        y: BASE_Y - 0.06,
        heavy: false,
      });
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
    } else if (step.type === 'skill_buff') {
      const actorState = liveStats.get(step.actorId);
      const targetState = liveStats.get(step.targetId);
      const actorTrack = tracks.get(step.actorId);
      const targetTrack = tracks.get(step.targetId);
      if (!actorState || !targetState || !actorTrack || !targetTrack) continue;

      const windupEnd = cursor + Math.round(config.startSkillWindupMs * 0.85);
      const projDuration = step.actorId === step.targetId ? 100 : 220;
      const applyMs = windupEnd + projDuration;
      const settleEnd = applyMs + Math.round(config.recoilRestMs * 0.9);

      phases.push({
        startMs: cursor,
        endMs: settleEnd,
        actLabel: '开场技亮相',
        bannerText: step.bannerText,
      });

      actorTrack.highlights.push({ startMs: cursor, endMs: windupEnd, bounce: true });
      sfxCues.push({ id: `sfx-buff-trig-${stepIdx}`, atMs: cursor + 20, sfx: 'skill_trigger' });

      const fromX = slotToX(actorState.side, actorState.slot);
      const toX = slotToX(targetState.side, targetState.slot);

      if (step.actorId !== step.targetId) {
        projectiles.push({
          id: `buff-orb-${stepIdx}`,
          startMs: windupEnd,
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
      targetTrack.highlights.push({ startMs: applyMs, endMs: applyMs + 220, bounce: true });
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
      // Shift existing allies back by 1 slot if slot 0 is occupied
      const sideAllies = Array.from(liveStats.entries())
        .filter(([, s]) => s.side === step.side && s.alive)
        .sort((a, b) => b[1].slot - a[1].slot);

      const hasZero = sideAllies.some(([, s]) => s.slot === step.unit.slotIndex);
      if (hasZero) {
        for (const [id, st] of sideAllies) {
          if (st.slot >= step.unit.slotIndex && st.slot < 4) {
            tracks.get(id)!.slotMoves.push({
              startMs: cursor,
              endMs: cursor + Math.round(config.shiftSlideMs * 0.7),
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
        endMs: summonEnd + 100,
        actLabel: '阵亡补位',
        bannerText: step.bannerText ?? null,
      });

      registerUnit({ ...step.unit, side: step.side }, summonStart);
      tracks.get(step.unit.id)!.summonDrop = { startMs: summonStart, endMs: summonEnd };
      sfxCues.push({ id: `sfx-summon-${stepIdx}`, atMs: summonStart + 30, sfx: 'summon' });

      cursor = summonEnd + 110;
    } else if (step.type === 'clash') {
      const leftState = liveStats.get(step.leftId);
      const rightState = liveStats.get(step.rightId);
      const leftTrack = tracks.get(step.leftId);
      const rightTrack = tracks.get(step.rightId);
      if (!leftState || !rightState || !leftTrack || !rightTrack) continue;

      const isHeavy = Boolean(step.heavy);
      const hitstopMs = isHeavy ? config.heavyHitstopMs : config.lightHitstopMs;
      const windupStart = cursor;
      const lungeStart = windupStart + config.clashWindupMs;
      const impactMs = lungeStart + config.clashLungeMs;
      const hitstopEnd = impactMs + hitstopMs;
      const recoilEnd = hitstopEnd + config.recoilRestMs;

      phases.push({
        startMs: windupStart,
        endMs: recoilEnd,
        actLabel: '激烈交锋',
        bannerText: null,
      });

      sfxCues.push({ id: `sfx-windup-${stepIdx}`, atMs: windupStart + 15, sfx: 'windup' });
      sfxCues.push({ id: `sfx-impact-${stepIdx}`, atMs: impactMs, sfx: isHeavy ? 'hit_heavy' : 'hit_light' });

      leftTrack.clashes.push({
        windupStartMs: windupStart,
        lungeStartMs: lungeStart,
        impactMs,
        hitstopEndMs: hitstopEnd,
        recoilEndMs: recoilEnd,
        heavy: isHeavy,
      });
      rightTrack.clashes.push({
        windupStartMs: windupStart,
        lungeStartMs: lungeStart,
        impactMs,
        hitstopEndMs: hitstopEnd,
        recoilEndMs: recoilEnd,
        heavy: isHeavy,
      });

      leftState.hp = Math.max(0, leftState.hp - step.rightDamageToLeft);
      rightState.hp = Math.max(0, rightState.hp - step.leftDamageToRight);

      leftTrack.statKeyframes.push({ atMs: impactMs, atk: leftState.atk, hp: leftState.hp });
      rightTrack.statKeyframes.push({ atMs: impactMs, atk: rightState.atk, hp: rightState.hp });

      leftTrack.hitReactions.push({ atMs: impactMs, endMs: hitstopEnd + 110, heavy: isHeavy });
      rightTrack.hitReactions.push({ atMs: impactMs, endMs: hitstopEnd + 110, heavy: isHeavy });

      shakes.push({ startMs: impactMs, endMs: hitstopEnd + 90, amplitude: isHeavy ? 10 : 6 });

      starbursts.push({
        id: `star-clash-${stepIdx}`,
        startMs: impactMs,
        endMs: hitstopEnd + 190,
        x: NORMALIZED_LAYOUT.battle.clashCenterX,
        y: BASE_Y - 0.05,
        heavy: isHeavy,
      });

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

      cursor = recoilEnd;

      // KO flyouts if either unit reached 0 HP
      const leftDied = leftState.hp <= 0;
      const rightDied = rightState.hp <= 0;
      if (leftDied || rightDied) {
        const koStart = hitstopEnd + Math.round(config.recoilRestMs * 0.35);
        const koEnd = koStart + config.koFlyoutMs;
        phases.push({ startMs: koStart, endMs: koEnd, actLabel: '阵亡补位', bannerText: null });
        sfxCues.push({ id: `sfx-ko-${stepIdx}`, atMs: koStart + 10, sfx: 'ko' });

        if (leftDied) {
          leftState.alive = false;
          leftTrack.ko = { startMs: koStart, endMs: koEnd };
        }
        if (rightDied) {
          rightState.alive = false;
          rightTrack.ko = { startMs: koStart, endMs: koEnd };
        }

        cursor = Math.max(cursor, koEnd + 40);

        // Shift remaining teammates forward smoothly
        const leftShiftDur = leftDied ? compactSide('left', cursor) : 0;
        const rightShiftDur = rightDied ? compactSide('right', cursor) : 0;
        const shiftDur = Math.max(leftShiftDur, rightShiftDur);
        if (shiftDur > 0) {
          phases.push({ startMs: cursor, endMs: cursor + shiftDur, actLabel: '阵亡补位', bannerText: null });
          sfxCues.push({ id: `sfx-shift-${stepIdx}`, atMs: cursor + 20, sfx: 'shift' });
          cursor += shiftDur + 90;
        }
      }
    }
  }

  // Act 3: End-of-Battle Dramatic Freeze Hold before Settlement Popup
  const endFreezeStart = cursor;
  const settlementTriggerMs = endFreezeStart + config.endFreezeMs;
  phases.push({ startMs: endFreezeStart, endMs: settlementTriggerMs, actLabel: '终局定格', bannerText: null });

  const outcomeSfx: SfxKind =
    script.outcome === 'victory' ? 'victory' : script.outcome === 'defeat' ? 'defeat' : 'draw';
  sfxCues.push({ id: 'sfx-settlement', atMs: settlementTriggerMs, sfx: outcomeSfx });

  phases.push({
    startMs: settlementTriggerMs,
    endMs: settlementTriggerMs + 1200,
    actLabel: '战斗结算',
    bannerText: null,
  });

  return {
    script,
    config,
    totalDurationMs: settlementTriggerMs + 600,
    settlementTriggerMs,
    actors: Array.from(tracks.values()),
    popups,
    starbursts,
    projectiles,
    phases,
    sfxCues,
    shakes,
  };
}

export function evaluateBattleFrame(timeline: CompiledBattleTimeline, rawTimeMs: number): BattleFrameState {
  const timeMs = Math.max(0, Math.min(timeline.totalDurationMs, rawTimeMs));
  const { config } = timeline;

  // Phase & banner lookup
  let actLabel: BattleActLabel = '入场列队';
  let bannerText: string | null = null;
  for (const p of timeline.phases) {
    if (timeMs >= p.startMs && timeMs <= p.endMs) {
      actLabel = p.actLabel;
      bannerText = p.bannerText;
    }
  }

  // Screen shake calculation
  let screenShakeX = 0;
  let screenShakeY = 0;
  for (const s of timeline.shakes) {
    if (timeMs >= s.startMs && timeMs <= s.endMs) {
      const t = clamp01((timeMs - s.startMs) / Math.max(1, s.endMs - s.startMs));
      const decay = (1 - t) * (1 - t);
      const wave = Math.sin(timeMs * 0.14);
      const waveY = Math.cos(timeMs * 0.19);
      screenShakeX += wave * s.amplitude * decay;
      screenShakeY += waveY * s.amplitude * 0.55 * decay;
    }
  }

  // Evaluate each actor
  const actors: AnimatedActorState[] = [];
  for (const track of timeline.actors) {
    if (timeMs < track.spawnMs) continue;

    // Resolve current stats
    let atk = track.statKeyframes[0].atk;
    let hp = track.statKeyframes[0].hp;
    for (const kf of track.statKeyframes) {
      if (timeMs >= kf.atMs) {
        atk = kf.atk;
        hp = kf.hp;
      }
    }

    // Resolve current base slot X (with smooth shift slides)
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

    // 1. Entry march hop animation (for initial squad members)
    if (track.spawnMs === 0 && timeMs < config.entryMs) {
      const stagger = track.initialSlot * 0.07;
      const localT = clamp01((timeMs / Math.max(1, config.entryMs) - stagger) / Math.max(0.25, 1 - stagger));
      const eased = easeOutCubic(localT);
      const startOffset = -dir * 0.48;
      x = baseX + startOffset * (1 - eased);
      const hop = Math.abs(Math.sin(localT * Math.PI * 2.5)) * (1 - localT) * 0.048;
      y = BASE_Y - hop;
      scaleX = 1 + Math.sin(localT * Math.PI * 5) * 0.05 * (1 - localT);
      scaleY = 1 - Math.sin(localT * Math.PI * 5) * 0.05 * (1 - localT);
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
      opacity = clamp01(t * 2.6);
    }

    // 3. Skill highlight bounce
    for (const h of track.highlights) {
      if (timeMs >= h.startMs && timeMs <= h.endMs) {
        highlighted = true;
        const t = clamp01((timeMs - h.startMs) / Math.max(1, h.endMs - h.startMs));
        if (h.bounce) {
          const hop = Math.sin(t * Math.PI) * 0.045;
          y -= hop;
          scaleX *= 1 + Math.sin(t * Math.PI) * 0.14;
          scaleY *= 1 + Math.sin(t * Math.PI) * 0.14;
        }
      }
    }

    // 4. Active Clash (Windup -> Explosive Lunge -> Hitstop Squash -> Recoil Bounce)
    for (const c of track.clashes) {
      if (timeMs >= c.windupStartMs && timeMs <= c.recoilEndMs) {
        const impactX = NORMALIZED_LAYOUT.battle.clashCenterX - dir * 0.044;
        const pullbackX = baseX - dir * 0.036;

        if (timeMs < c.lungeStartMs) {
          // Slow tense windup pullback
          const t = easeInQuad(clamp01((timeMs - c.windupStartMs) / Math.max(1, c.lungeStartMs - c.windupStartMs)));
          x = baseX + (pullbackX - baseX) * t;
          scaleX = 1 - 0.12 * t;
          scaleY = 1 + 0.1 * t;
          rotationDeg = -dir * 10 * t;
        } else if (timeMs < c.impactMs) {
          // Explosive dash forward
          const t = easeOutCubic(clamp01((timeMs - c.lungeStartMs) / Math.max(1, c.impactMs - c.lungeStartMs)));
          x = pullbackX + (impactX - pullbackX) * t;
          y = BASE_Y - Math.sin(t * Math.PI) * 0.022;
          scaleX = 1 + 0.18 * Math.sin(t * Math.PI);
          scaleY = 1 - 0.12 * Math.sin(t * Math.PI);
          rotationDeg = dir * 13 * t;
        } else if (timeMs < c.hitstopEndMs) {
          // Crisp Impact Hitstop Freeze + Squash + Vibration
          const t = clamp01((timeMs - c.impactMs) / Math.max(1, c.hitstopEndMs - c.impactMs));
          const vib = Math.sin(timeMs * 0.45) * 0.004 * (1 - t);
          x = impactX + vib;
          scaleX = c.heavy ? 0.74 : 0.82;
          scaleY = c.heavy ? 1.28 : 1.18;
          rotationDeg = -dir * (c.heavy ? 14 : 9);
        } else {
          // Springy recoil bounce back to slot + breathing room
          const t = clamp01((timeMs - c.hitstopEndMs) / Math.max(1, c.recoilEndMs - c.hitstopEndMs));
          const eased = easeOutBack(Math.min(1, t * 1.15));
          x = impactX + (baseX - impactX) * eased;
          y = BASE_Y - Math.sin(Math.min(1, t * 1.4) * Math.PI) * 0.035;
          scaleX = 1;
          scaleY = 1;
          rotationDeg = -dir * 8 * (1 - t);
        }
      }
    }

    // 5. Hit Flash & Recoil Shake (for snipe or clash impacts)
    for (const hr of track.hitReactions) {
      if (timeMs >= hr.atMs && timeMs <= hr.endMs) {
        const t = clamp01((timeMs - hr.atMs) / Math.max(1, hr.endMs - hr.atMs));
        hitFlash = t < 0.45 ? 1 - t / 0.45 : 0;
      }
    }

    // 6. KO Parabolic Flyout Spin
    if (track.ko && timeMs >= track.ko.startMs) {
      alive = false;
      const t = clamp01((timeMs - track.ko.startMs) / Math.max(1, track.ko.endMs - track.ko.startMs));
      if (t >= 1) {
        continue; // Gone off stage cleanly
      }
      x = baseX - dir * 0.34 * t;
      y = BASE_Y - Math.sin(t * Math.PI) * 0.25 + t * t * 0.12;
      rotationDeg = -dir * 520 * t;
      scaleX = 1 - 0.15 * t;
      scaleY = 1 - 0.15 * t;
      opacity = 1 - Math.pow(t, 2.2);
    }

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
      opacity,
      hitFlash,
      highlighted,
      alive,
    });
  }

  // Evaluate active damage / buff popups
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

  // Evaluate starbursts
  const starbursts: StarburstRender[] = [];
  for (const sb of timeline.starbursts) {
    if (timeMs >= sb.startMs && timeMs <= sb.endMs) {
      const t = clamp01((timeMs - sb.startMs) / Math.max(1, sb.endMs - sb.startMs));
      starbursts.push({
        id: sb.id,
        x: sb.x,
        y: sb.y,
        scale: (sb.heavy ? 1.25 : 0.92) * (0.45 + 0.75 * easeOutBack(Math.min(1, t * 1.4))),
        opacity: 1 - Math.pow(t, 1.8),
        rotationDeg: t * 38,
        heavy: sb.heavy,
      });
    }
  }

  // Evaluate projectiles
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
