import { SfxKind } from '../audio/sfx';
import { EquipId, PetSpeciesId } from '../data/animals';
import {
  DESIGN_METRICS,
  easeInQuad,
  easeOutBack,
  easeOutCubic,
  KO_FLYOUT_SPEC,
  PaceConfig,
  PreviewMode,
  quantizeNativeAlpha,
  SettlementOutcome,
} from '../spec/goldenSpec';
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
  x: number;
  y: number;
  scaleX: number;
  scaleY: number;
  rotationDeg: number;
  opacity: number;
  hitFlash: number;
  highlighted: boolean;
  alive: boolean;
}

export interface DamagePopupRender {
  id: string;
  x: number;
  y: number;
  text: string;
  kind: 'damage' | 'buff';
  progress: number;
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

export type BattleActLabel = '入场列队' | '落位停顿' | '开场技亮相' | '激烈交锋' | '阵亡补位' | '终局定格' | '战斗结算' | '片段结束';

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
  /** True ONLY for complete scripts once End Freeze finishes (NEVER true for segment scripts!) */
  showSettlement: boolean;
  /** True ONLY for segment scripts once playback completes */
  showSegmentEnd: boolean;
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
    recoilMode: 'unified_back' | 'split_6stage';
    windupStartMs: number;
    lungeStartMs: number;
    impactMs: number;
    hitstopEndMs: number;
    bounceEndMs: number;
    settleEndMs: number;
    cycleEndMs: number;
    heavy: boolean;
    diedOnThisClash: boolean;
  }>;
  highlights: Array<{ startMs: number; endMs: number; bounce: boolean }>;
  hitReactions: Array<{ atMs: number; endMs: number; heavy: boolean }>;
  ko?: {
    startMs: number;
    endMs: number;
    style: 'normal_faint' | 'flyout';
    /** Continuous launch pose — eliminates any teleport jump between clash impact and flyout! */
    launchFromImpact: boolean;
    launchX: number;
    launchScaleX: number;
    launchScaleY: number;
    launchRotationDeg: number;
  };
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

interface PhaseSpan {
  startMs: number;
  endMs: number;
  actLabel: BattleActLabel;
  bannerText: string | null;
}

interface ScreenShakeSpan {
  startMs: number;
  endMs: number;
  amplitude: number;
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
  phases: PhaseSpan[];
  sfxCues: SfxCue[];
  shakes: ScreenShakeSpan[];
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

const LEFT_X = [...DESIGN_METRICS.battle.leftTeamSlotsX].reverse(); // slot 0 = frontline (0.415) -> slot 4 = backline (0.095)
const RIGHT_X = [...DESIGN_METRICS.battle.rightTeamSlotsX]; // slot 0 = frontline (0.585) -> slot 4 = backline (0.905)
const BASE_Y = DESIGN_METRICS.battle.actorBaselineY;

function slotToX(side: BattleSide, slotIndex: number): number {
  const idx = Math.max(0, Math.min(4, Math.round(slotIndex)));
  return side === 'left' ? LEFT_X[idx] : RIGHT_X[idx];
}

export function compileBattleTimeline(
  script: BattleScriptDefinition,
  config: PaceConfig
): CompiledBattleTimeline {
  const tracks = new Map<string, TimelineActorTrack>();
  const liveStats = new Map<string, { atk: number; hp: number; alive: boolean; slot: number; side: BattleSide }>();

  const registerUnit = (
    u: {
      id: string;
      side: BattleSide;
      species: PetSpeciesId;
      atk: number;
      hp: number;
      level: 1 | 2 | 3;
      exp: number;
      equip: EquipId;
      slotIndex: number;
    },
    spawnMs: number
  ) => {
    tracks.set(u.id, {
      id: u.id,
      side: u.side,
      species: u.species,
      level: u.level,
      exp: u.exp,
      equip: u.equip,
      spawnMs,
      initialSlot: u.slotIndex,
      statKeyframes: [{ atMs: spawnMs, atk: u.atk, hp: u.hp }],
      slotMoves: [],
      clashes: [],
      highlights: [],
      hitReactions: [],
    });
    liveStats.set(u.id, { atk: u.atk, hp: u.hp, alive: true, slot: u.slotIndex, side: u.side });
  };

  for (const u of script.leftTeam) registerUnit(u, 0);
  for (const u of script.rightTeam) registerUnit(u, 0);

  const popups: PopupTrack[] = [];
  const starbursts: StarburstTrack[] = [];
  const projectiles: ProjectileTrack[] = [];
  const phases: PhaseSpan[] = [];
  const sfxCues: SfxCue[] = [];
  const shakes: ScreenShakeSpan[] = [];

  let cursor = 0;
  let seq = 0;

  // ACT 1: Entry March + Landing Hold
  const entryEnd = config.entryMs;
  phases.push({ startMs: 0, endMs: entryEnd, actLabel: '入场列队', bannerText: null });
  sfxCues.push({ id: `sfx-${++seq}`, atMs: 60, sfx: 'hop' });
  sfxCues.push({ id: `sfx-${++seq}`, atMs: Math.round(config.entryMs * 0.45), sfx: 'hop' });

  cursor = entryEnd;
  const holdEnd = cursor + config.landingHoldMs;
  phases.push({ startMs: cursor, endMs: holdEnd, actLabel: '落位停顿', bannerText: null });
  cursor = holdEnd;

  const compactSide = (side: BattleSide, startMs: number): number => {
    const aliveIds = Array.from(liveStats.entries())
      .filter(([, s]) => s.side === side && s.alive)
      .sort((a, b) => a[1].slot - b[1].slot);

    let movedAny = false;
    aliveIds.forEach(([id, st], newSlot) => {
      if (st.slot !== newSlot) {
        movedAny = true;
        const tr = tracks.get(id)!;
        tr.slotMoves.push({
          startMs,
          endMs: startMs + config.shiftSlideMs,
          fromSlot: st.slot,
          toSlot: newSlot,
        });
        st.slot = newSlot;
      }
    });
    return movedAny ? config.shiftSlideMs : 0;
  };

  for (const step of script.steps) {
    if (step.type === 'skill_snipe') {
      const actor = tracks.get(step.actorId);
      const target = tracks.get(step.targetId);
      const actorLive = liveStats.get(step.actorId);
      const targetLive = liveStats.get(step.targetId);
      if (!actor || !target || !actorLive || !targetLive) continue;

      const windupStart = cursor;
      const projStart = windupStart + Math.round(config.startSkillWindupMs * 0.52);
      const projDur = config.independentDamageMs;
      const hitMs = projStart + projDur;

      actor.highlights.push({ startMs: windupStart, endMs: hitMs, bounce: true });
      sfxCues.push({ id: `sfx-${++seq}`, atMs: windupStart + 30, sfx: 'skill_trigger' });
      sfxCues.push({ id: `sfx-${++seq}`, atMs: projStart, sfx: 'projectile' });

      const fromX = slotToX(actorLive.side, actorLive.slot);
      const toX = slotToX(targetLive.side, targetLive.slot);
      projectiles.push({
        id: `proj-${++seq}`,
        startMs: projStart,
        endMs: hitMs,
        fromX,
        fromY: BASE_Y - 0.08,
        toX,
        toY: BASE_Y - 0.05,
        style: step.projectileStyle,
      });

      const nextHp = Math.max(0, targetLive.hp - step.damage);
      targetLive.hp = nextHp;
      target.statKeyframes.push({ atMs: hitMs, atk: targetLive.atk, hp: nextHp });
      target.hitReactions.push({ atMs: hitMs, endMs: hitMs + 220, heavy: false });

      popups.push({
        id: `pop-${++seq}`,
        startMs: hitMs,
        endMs: hitMs + config.damagePopupMs,
        x: toX,
        y: BASE_Y - 0.14,
        text: `${step.damage}`,
        kind: 'damage',
      });
      starbursts.push({
        id: `sb-${++seq}`,
        startMs: hitMs,
        endMs: hitMs + 260,
        x: toX,
        y: BASE_Y - 0.04,
        heavy: false,
      });
      shakes.push({ startMs: hitMs, endMs: hitMs + 160, amplitude: 5 });
      sfxCues.push({ id: `sfx-${++seq}`, atMs: hitMs, sfx: 'hurt_independent', isMeleeSource: false });

      let stepEnd = hitMs + 220;
      if (nextHp <= 0) {
        targetLive.alive = false;
        const koStart = hitMs + 70;
        const koEnd = koStart + config.normalFaintMs;
        target.ko = {
          startMs: koStart,
          endMs: koEnd,
          style: 'normal_faint',
          launchFromImpact: false,
          launchX: toX,
          launchScaleX: 1,
          launchScaleY: 1,
          launchRotationDeg: 0,
        };
        sfxCues.push({ id: `sfx-${++seq}`, atMs: koStart, sfx: 'faint_non_melee', isMeleeSource: false });
        const shiftMs = compactSide(targetLive.side, koEnd - 40);
        stepEnd = koEnd + shiftMs + 60;
      }

      phases.push({ startMs: windupStart, endMs: stepEnd, actLabel: '开场技亮相', bannerText: step.bannerText });
      cursor = stepEnd;
      continue;
    }

    if (step.type === 'skill_buff') {
      const actor = tracks.get(step.actorId);
      const target = tracks.get(step.targetId);
      const actorLive = liveStats.get(step.actorId);
      const targetLive = liveStats.get(step.targetId);
      if (!actor || !target || !actorLive || !targetLive) continue;

      const startMs = cursor;
      const applyMs = startMs + Math.round(config.buffMs * 0.45);
      const endMs = startMs + config.buffMs + 80;

      actor.highlights.push({ startMs, endMs: applyMs + 120, bounce: true });
      target.highlights.push({ startMs: applyMs, endMs, bounce: true });
      sfxCues.push({ id: `sfx-${++seq}`, atMs: applyMs, sfx: 'buff' });

      const fromX = slotToX(actorLive.side, actorLive.slot);
      const toX = slotToX(targetLive.side, targetLive.slot);
      if (actor.id !== target.id) {
        projectiles.push({
          id: `proj-${++seq}`,
          startMs: startMs + 50,
          endMs: applyMs,
          fromX,
          fromY: BASE_Y - 0.1,
          toX,
          toY: BASE_Y - 0.08,
          style: 'spark',
        });
      }

      targetLive.atk += step.buffAtk;
      targetLive.hp += step.buffHp;
      target.statKeyframes.push({ atMs: applyMs, atk: targetLive.atk, hp: targetLive.hp });
      popups.push({
        id: `pop-${++seq}`,
        startMs: applyMs,
        endMs: applyMs + config.damagePopupMs,
        x: toX,
        y: BASE_Y - 0.16,
        text: `+${step.buffAtk}/+${step.buffHp}`,
        kind: 'buff',
      });

      const isPreClash = !phases.some((p) => p.actLabel === '激烈交锋');
      phases.push({
        startMs,
        endMs,
        actLabel: isPreClash ? '开场技亮相' : '阵亡补位',
        bannerText: step.bannerText,
      });
      cursor = endMs;
      continue;
    }

    if (step.type === 'summon') {
      const startMs = cursor;
      const endMs = startMs + config.summonDropMs + 80;
      const side = step.side;
      for (const [id, st] of liveStats.entries()) {
        if (st.side === side && st.alive && st.slot >= step.unit.slotIndex) {
          const tr = tracks.get(id)!;
          tr.slotMoves.push({
            startMs,
            endMs: startMs + Math.min(180, config.shiftSlideMs),
            fromSlot: st.slot,
            toSlot: Math.min(4, st.slot + 1),
          });
          st.slot = Math.min(4, st.slot + 1);
        }
      }
      registerUnit({ ...step.unit, side }, startMs);
      const summoned = tracks.get(step.unit.id)!;
      summoned.summonDrop = { startMs, endMs: startMs + config.summonDropMs };
      sfxCues.push({ id: `sfx-${++seq}`, atMs: startMs + 30, sfx: 'summon' });

      phases.push({
        startMs,
        endMs,
        actLabel: '阵亡补位',
        bannerText: step.bannerText ?? null,
      });
      cursor = endMs;
      continue;
    }

    if (step.type === 'clash') {
      const leftTrack = tracks.get(step.leftId);
      const rightTrack = tracks.get(step.rightId);
      const leftLive = liveStats.get(step.leftId);
      const rightLive = liveStats.get(step.rightId);
      if (!leftTrack || !rightTrack || !leftLive || !rightLive) continue;

      const heavy = Boolean(step.heavy);
      const hitstopMs = heavy ? config.heavyHitstopMs : config.lightHitstopMs;
      const windupStartMs = cursor;
      const lungeStartMs = windupStartMs + config.clashWindupMs;
      const impactMs = lungeStartMs + config.clashLungeMs;
      const hitstopEndMs = impactMs + hitstopMs;

      let bounceEndMs: number;
      let settleEndMs: number;
      let cycleEndMs: number;
      if (config.recoilMode === 'unified_back') {
        bounceEndMs = hitstopEndMs + config.recoilTotalMs;
        settleEndMs = bounceEndMs;
        cycleEndMs = bounceEndMs;
      } else {
        const bounceMs = heavy ? config.heavyBounceMs : config.lightBounceMs;
        bounceEndMs = hitstopEndMs + bounceMs;
        settleEndMs = bounceEndMs + config.recoilSettleMs;
        cycleEndMs = settleEndMs + config.recoilRestMs;
      }

      const nextLeftHp = Math.max(0, leftLive.hp - step.rightDamageToLeft);
      const nextRightHp = Math.max(0, rightLive.hp - step.leftDamageToRight);
      const leftDies = nextLeftHp <= 0;
      const rightDies = nextRightHp <= 0;

      leftTrack.clashes.push({
        recoilMode: config.recoilMode,
        windupStartMs,
        lungeStartMs,
        impactMs,
        hitstopEndMs,
        bounceEndMs,
        settleEndMs,
        cycleEndMs,
        heavy,
        diedOnThisClash: leftDies,
      });
      rightTrack.clashes.push({
        recoilMode: config.recoilMode,
        windupStartMs,
        lungeStartMs,
        impactMs,
        hitstopEndMs,
        bounceEndMs,
        settleEndMs,
        cycleEndMs,
        heavy,
        diedOnThisClash: rightDies,
      });

      // Group B: windup cue -> impact cue -> optional KO / shift layering (all strictly arbitrated via 2-channel limiter)
      sfxCues.push({ id: `sfx-${++seq}`, atMs: windupStartMs + 20, sfx: 'windup' });
      sfxCues.push({
        id: `sfx-${++seq}`,
        atMs: impactMs,
        sfx: heavy ? 'hit_heavy' : 'hit_light',
        isMeleeSource: true,
      });

      leftLive.hp = nextLeftHp;
      rightLive.hp = nextRightHp;
      leftTrack.statKeyframes.push({ atMs: impactMs, atk: leftLive.atk, hp: nextLeftHp });
      rightTrack.statKeyframes.push({ atMs: impactMs, atk: rightLive.atk, hp: nextRightHp });

      leftTrack.hitReactions.push({ atMs: impactMs, endMs: impactMs + 220, heavy });
      rightTrack.hitReactions.push({ atMs: impactMs, endMs: impactMs + 220, heavy });

      const clashX = DESIGN_METRICS.battle.clashCenterX;
      starbursts.push({
        id: `sb-${++seq}`,
        startMs: impactMs,
        endMs: impactMs + (heavy ? 320 : 250),
        x: clashX,
        y: BASE_Y - 0.04,
        heavy,
      });
      shakes.push({
        startMs: impactMs,
        endMs: impactMs + (heavy ? 240 : 170),
        amplitude: heavy ? 11 : 6.5,
      });

      popups.push({
        id: `pop-${++seq}`,
        startMs: impactMs,
        endMs: impactMs + config.damagePopupMs,
        x: clashX - 0.055,
        y: BASE_Y - 0.16,
        text: `${step.rightDamageToLeft}`,
        kind: 'damage',
      });
      popups.push({
        id: `pop-${++seq}`,
        startMs: impactMs,
        endMs: impactMs + config.damagePopupMs,
        x: clashX + 0.055,
        y: BASE_Y - 0.16,
        text: `${step.leftDamageToRight}`,
        kind: 'damage',
      });

      phases.push({ startMs: windupStartMs, endMs: cycleEndMs, actLabel: '激烈交锋', bannerText: null });

      if (leftDies || rightDies) {
        const koStart = hitstopEndMs;
        let maxKoDur = 0;
        const impactScaleX = heavy ? 0.72 : 0.80;
        const impactScaleY = heavy ? 1.30 : 1.20;

        if (leftDies) {
          leftLive.alive = false;
          const style = step.leftKoStyle ?? 'flyout';
          const dur = style === 'flyout' ? config.koFlyoutMs : config.normalFaintMs;
          maxKoDur = Math.max(maxKoDur, dur);
          leftTrack.ko = {
            startMs: koStart,
            endMs: koStart + dur,
            style,
            launchFromImpact: true,
            launchX: clashX - 0.044,
            launchScaleX: impactScaleX,
            launchScaleY: impactScaleY,
            launchRotationDeg: -(heavy ? 15 : 10),
          };
        }
        if (rightDies) {
          rightLive.alive = false;
          const style = step.rightKoStyle ?? 'flyout';
          const dur = style === 'flyout' ? config.koFlyoutMs : config.normalFaintMs;
          maxKoDur = Math.max(maxKoDur, dur);
          rightTrack.ko = {
            startMs: koStart,
            endMs: koStart + dur,
            style,
            launchFromImpact: true,
            launchX: clashX + 0.044,
            launchScaleX: impactScaleX,
            launchScaleY: impactScaleY,
            launchRotationDeg: heavy ? 15 : 10,
          };
        }

        // Launch KO cue slightly after impact so melee-hit has landed cleanly (non-melee suppression respected)
        sfxCues.push({ id: `sfx-${++seq}`, atMs: koStart + 25, sfx: 'ko', isMeleeSource: false });

        const shiftStart = Math.max(cycleEndMs - 30, koStart + Math.round(maxKoDur * 0.78));
        const shiftL = leftDies ? compactSide('left', shiftStart) : 0;
        const shiftR = rightDies ? compactSide('right', shiftStart) : 0;
        const shiftMax = Math.max(shiftL, shiftR);
        if (shiftMax > 0) {
          sfxCues.push({ id: `sfx-${++seq}`, atMs: shiftStart + 15, sfx: 'shift' });
        }
        const resolveEnd = Math.max(koStart + maxKoDur, shiftStart + shiftMax) + 60;
        phases.push({ startMs: koStart, endMs: resolveEnd, actLabel: '阵亡补位', bannerText: null });
        cursor = resolveEnd;
      } else {
        cursor = cycleEndMs;
      }
    }
  }

  const finalLeftSurvivors = Array.from(liveStats.values()).filter((s) => s.side === 'left' && s.alive).length;
  const finalRightSurvivors = Array.from(liveStats.values()).filter((s) => s.side === 'right' && s.alive).length;

  const isEmptyField = finalLeftSurvivors === 0 && finalRightSurvivors === 0;
  const endFreezeStart = cursor;
  const tailHoldMs = isEmptyField ? config.emptyFieldTailMs : config.endFreezeMs;
  const settlementTriggerMs = endFreezeStart + tailHoldMs;

  if (script.completeness === 'segment') {
    // Segment scripts NEVER trigger formal victory/defeat/draw SFX or formal settlement!
    phases.push({ startMs: endFreezeStart, endMs: settlementTriggerMs, actLabel: '片段结束', bannerText: null });
  } else {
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
  }

  return {
    script,
    config,
    totalDurationMs: settlementTriggerMs + (script.completeness === 'segment' ? 240 : config.resultEventMs),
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
      screenShakeX += Math.sin(timeMs * 0.16) * s.amplitude * decay;
      screenShakeY += Math.cos(timeMs * 0.21) * s.amplitude * 0.55 * decay;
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

    // 4. Clash Cycle (Group B: 00b46a9 unified elastic easeOutBack recoil; Group A: 6-stage 780ms cycle)
    for (const c of track.clashes) {
      if (timeMs >= c.windupStartMs && timeMs <= c.cycleEndMs) {
        const impactX = DESIGN_METRICS.battle.clashCenterX - dir * 0.044;
        const pullbackX = baseX - dir * 0.038;
        const overshootX = baseX - dir * 0.018;

        if (timeMs < c.lungeStartMs) {
          // Windup: easeInQuad pullback + squash/stretch + lean back
          const t = easeInQuad(clamp01((timeMs - c.windupStartMs) / Math.max(1, c.lungeStartMs - c.windupStartMs)));
          x = baseX + (pullbackX - baseX) * t;
          scaleX = 1 - 0.14 * t;
          scaleY = 1 + 0.12 * t;
          rotationDeg = -dir * 12 * t;
        } else if (timeMs < c.impactMs) {
          // Burst Lunge: easeOutCubic snappy forward strike
          const t = easeOutCubic(clamp01((timeMs - c.lungeStartMs) / Math.max(1, c.impactMs - c.lungeStartMs)));
          x = pullbackX + (impactX - pullbackX) * t;
          y = BASE_Y - Math.sin(t * Math.PI) * 0.025;
          scaleX = 1 + 0.2 * Math.sin(t * Math.PI);
          scaleY = 1 - 0.14 * Math.sin(t * Math.PI);
          rotationDeg = dir * 15 * t;
        } else if (timeMs < c.hitstopEndMs) {
          // Impact Hitstop: locked at contact point with strong squash + high-frequency impact vibration
          const t = clamp01((timeMs - c.impactMs) / Math.max(1, c.hitstopEndMs - c.impactMs));
          x = impactX + Math.sin(timeMs * 0.55) * (c.heavy ? 0.006 : 0.004) * (1 - t);
          scaleX = c.heavy ? 0.72 : 0.80;
          scaleY = c.heavy ? 1.30 : 1.20;
          rotationDeg = -dir * (c.heavy ? 15 : 10);
        } else if (!c.diedOnThisClash) {
          if (c.recoilMode === 'unified_back') {
            // Restored 00b46a9 single unified elastic recoil + breathing over 290ms!
            const rawT = clamp01((timeMs - c.hitstopEndMs) / Math.max(1, c.cycleEndMs - c.hitstopEndMs));
            const elastic = easeOutBack(Math.min(1, rawT * 1.15));
            x = impactX + (baseX - impactX) * elastic;
            y = BASE_Y - Math.sin(Math.min(1, rawT * 1.15) * Math.PI) * 0.04;
            const settleScale = 1 - Math.min(1, rawT * 1.3);
            scaleX = 1 - 0.12 * settleScale;
            scaleY = 1 + 0.12 * settleScale;
            rotationDeg = -dir * 11 * (1 - Math.min(1, rawT * 1.15));
          } else {
            // Group A: 6-stage split bounce -> settle -> rest
            if (timeMs < c.bounceEndMs) {
              const t = easeOutCubic(clamp01((timeMs - c.hitstopEndMs) / Math.max(1, c.bounceEndMs - c.hitstopEndMs)));
              x = impactX + (overshootX - impactX) * t;
              y = BASE_Y - Math.sin(t * Math.PI) * 0.036;
              rotationDeg = -dir * 10 * (1 - t);
            } else if (timeMs < c.settleEndMs) {
              const t = easeOutCubic(clamp01((timeMs - c.bounceEndMs) / Math.max(1, c.settleEndMs - c.bounceEndMs)));
              x = overshootX + (baseX - overshootX) * t;
              rotationDeg = 0;
            } else {
              x = baseX;
            }
          }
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

    // 6. KO: Continuous launch from actual impact posture (ZERO position teleport!)
    if (track.ko && timeMs >= track.ko.startMs) {
      alive = false;
      const t = clamp01((timeMs - track.ko.startMs) / Math.max(1, track.ko.endMs - track.ko.startMs));
      if (t >= 1) {
        continue;
      }
      if (track.ko.style === 'flyout') {
        const blend = Math.min(1, t * 4); // Smooth 25% pose release from impact squash
        x = track.ko.launchX - dir * KO_FLYOUT_SPEC.travelXRatio * t;
        y = BASE_Y - Math.sin(t * Math.PI) * KO_FLYOUT_SPEC.arcUpRatio + t * t * KO_FLYOUT_SPEC.gravityDropRatio;
        rotationDeg = track.ko.launchRotationDeg - dir * KO_FLYOUT_SPEC.rotationDeg * t;
        const targetScale = 1 - (1 - KO_FLYOUT_SPEC.endScale) * t;
        scaleX = track.ko.launchScaleX * (1 - blend) + targetScale * blend;
        scaleY = track.ko.launchScaleY * (1 - blend) + targetScale * blend;
        opacity = 1 - Math.pow(t, KO_FLYOUT_SPEC.opacityExponent);
      } else {
        x = track.ko.launchX - dir * 0.03 * t;
        y = BASE_Y + 0.055 * easeInQuad(t);
        rotationDeg = track.ko.launchRotationDeg - dir * 38 * easeOutCubic(t);
        scaleX = 1 + 0.08 * t;
        scaleY = 1 - 0.24 * t;
        opacity = 1 - Math.pow(t, 1.5);
      }
    }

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
        y: p.y - easeOutCubic(progress) * 0.06,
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
        scale: (sb.heavy ? 1.32 : 0.95) * (0.45 + 0.78 * easeOutBack(Math.min(1, t * 1.4))),
        opacity: previewMode === 'native' ? quantizeNativeAlpha(rawOpacity, 32) : rawOpacity,
        rotationDeg: t * 42,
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

  const reachedEnd = timeMs >= timeline.settlementTriggerMs;
  const isSegment = timeline.script.completeness === 'segment';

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
    showSettlement: !isSegment && reachedEnd,
    showSegmentEnd: isSegment && reachedEnd,
    outcome: timeline.script.outcome,
  };
}
