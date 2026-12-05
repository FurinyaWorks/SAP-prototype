import { EquipId, PetSpeciesId } from '../data/animals';
import { BattleScriptId, SettlementOutcome } from '../spec/goldenSpec';

export type BattleSide = 'left' | 'right';
export type ScriptCompleteness = 'complete' | 'segment';

export interface BattleUnitSeed {
  id: string;
  side: BattleSide;
  species: PetSpeciesId;
  atk: number;
  hp: number;
  level: 1 | 2 | 3;
  exp: number;
  equip: EquipId;
  slotIndex: number; // 0 = frontline (closest to center), 4 = backline (farthest)
}

export type BattleActionStep =
  | {
      type: 'skill_snipe';
      actorId: string;
      targetId: string;
      damage: number;
      bannerText: string;
      projectileStyle: 'dart' | 'spark' | 'wave';
    }
  | {
      type: 'skill_buff';
      actorId: string;
      targetId: string;
      buffAtk: number;
      buffHp: number;
      bannerText: string;
    }
  | {
      type: 'clash';
      leftId: string;
      rightId: string;
      leftDamageToRight: number;
      rightDamageToLeft: number;
      heavy?: boolean;
      leftKoStyle?: 'normal_faint' | 'flyout';
      rightKoStyle?: 'normal_faint' | 'flyout';
    }
  | {
      type: 'summon';
      side: BattleSide;
      unit: Omit<BattleUnitSeed, 'side'>;
      bannerText?: string;
    };

export interface BattleScriptDefinition {
  id: BattleScriptId;
  completeness: ScriptCompleteness;
  segmentNotice?: string;
  title: string;
  shortLabel: string;
  summary: string;
  leftPlayerName: string;
  rightPlayerName: string;
  leftTeam: BattleUnitSeed[];
  rightTeam: BattleUnitSeed[];
  steps: BattleActionStep[];
  outcome: SettlementOutcome;
  roundNumber: number;
  winsBefore: number;
  heartsBefore: number;
}

export const BATTLE_SCRIPTS: Record<BattleScriptId, BattleScriptDefinition> = {
  standard: {
    id: 'standard',
    completeness: 'complete',
    title: '剧本 1 · 5v5 完整胜利（含两位数与三位数攻血压力样本）',
    shortLabel: '胜 · 完整碰撞',
    summary: '5v5 满编入场（含 105/120 三位数重坦）→ 普通碰撞/重击/单方致死击飞/连续补位 → 清空敌阵胜利',
    leftPlayerName: '勇敢的河马',
    rightPlayerName: 'WUMENGJUN',
    roundNumber: 8,
    winsBefore: 7,
    heartsBefore: 5,
    outcome: 'victory',
    leftTeam: [
      { id: 'L0', side: 'left', species: 'cricket', atk: 18, hp: 20, level: 2, exp: 1, equip: 'none', slotIndex: 0 },
      { id: 'L1', side: 'left', species: 'mammoth', atk: 105, hp: 120, level: 3, exp: 0, equip: 'garlic', slotIndex: 1 },
      { id: 'L2', side: 'left', species: 'whale', atk: 24, hp: 32, level: 2, exp: 1, equip: 'none', slotIndex: 2 },
      { id: 'L3', side: 'left', species: 'giraffe', atk: 14, hp: 18, level: 2, exp: 2, equip: 'none', slotIndex: 3 },
      { id: 'L4', side: 'left', species: 'lizard', atk: 9, hp: 12, level: 1, exp: 1, equip: 'honey', slotIndex: 4 },
    ],
    rightTeam: [
      { id: 'R0', side: 'right', species: 'parrot', atk: 12, hp: 16, level: 1, exp: 1, equip: 'melon', slotIndex: 0 },
      { id: 'R1', side: 'right', species: 'eagle', atk: 15, hp: 14, level: 2, exp: 0, equip: 'none', slotIndex: 1 },
      { id: 'R2', side: 'right', species: 'rooster', atk: 22, hp: 18, level: 2, exp: 1, equip: 'none', slotIndex: 2 },
      { id: 'R3', side: 'right', species: 'penguin', atk: 18, hp: 24, level: 2, exp: 1, equip: 'none', slotIndex: 3 },
      { id: 'R4', side: 'right', species: 'hippo', atk: 102, hp: 108, level: 3, exp: 0, equip: 'none', slotIndex: 4 },
    ],
    steps: [
      // 1) Normal clash -> single-sided flyout KO + shift
      { type: 'clash', leftId: 'L0', rightId: 'R0', leftDamageToRight: 18, rightDamageToLeft: 12, heavy: false, rightKoStyle: 'flyout' },
      // 2) Heavy mutual clash -> both KO (left normal_faint, right flyout) + continuous shift
      { type: 'clash', leftId: 'L0', rightId: 'R1', leftDamageToRight: 18, rightDamageToLeft: 15, heavy: true, leftKoStyle: 'normal_faint', rightKoStyle: 'flyout' },
      // 3) Heavy 3-digit Mammoth obliterates Rooster -> single-sided flyout + shift
      { type: 'clash', leftId: 'L1', rightId: 'R2', leftDamageToRight: 105, rightDamageToLeft: 22, heavy: true, rightKoStyle: 'flyout' },
      // 4) Normal clash clears Penguin -> flyout + shift
      { type: 'clash', leftId: 'L1', rightId: 'R3', leftDamageToRight: 105, rightDamageToLeft: 18, heavy: false, rightKoStyle: 'flyout' },
      // 5) Titan 3-digit clash: Mammoth (105/80) vs Hippo (102/108) -> Mammoth falls, Hippo left at 3 HP
      { type: 'clash', leftId: 'L1', rightId: 'R4', leftDamageToRight: 105, rightDamageToLeft: 102, heavy: true, leftKoStyle: 'flyout' },
      // 6) Whale finishes wounded Hippo -> clean Victory
      { type: 'clash', leftId: 'L2', rightId: 'R4', leftDamageToRight: 24, rightDamageToLeft: 102, heavy: true, leftKoStyle: 'normal_faint', rightKoStyle: 'flyout' },
    ],
  },
  defeat: {
    id: 'defeat',
    completeness: 'complete',
    title: '剧本 2 · 5v5 完整失败（敌方压制清场）',
    shortLabel: '负 · 完整失败',
    summary: '5v5 满编对抗强敌三位数河马 → 我方全员自然阵亡 → 敌方存活 → 失败扣心结算',
    leftPlayerName: '勇敢的河马',
    rightPlayerName: 'BOSS_TIGER',
    roundNumber: 7,
    winsBefore: 5,
    heartsBefore: 5,
    outcome: 'defeat',
    leftTeam: [
      { id: 'F_L0', side: 'left', species: 'lizard', atk: 8, hp: 10, level: 1, exp: 1, equip: 'none', slotIndex: 0 },
      { id: 'F_L1', side: 'left', species: 'giraffe', atk: 9, hp: 11, level: 2, exp: 0, equip: 'none', slotIndex: 1 },
      { id: 'F_L2', side: 'left', species: 'whale', atk: 12, hp: 14, level: 1, exp: 1, equip: 'none', slotIndex: 2 },
      { id: 'F_L3', side: 'left', species: 'eagle', atk: 14, hp: 12, level: 2, exp: 0, equip: 'none', slotIndex: 3 },
      { id: 'F_L4', side: 'left', species: 'cricket', atk: 11, hp: 11, level: 1, exp: 1, equip: 'none', slotIndex: 4 },
    ],
    rightTeam: [
      { id: 'F_R0', side: 'right', species: 'hippo', atk: 24, hp: 110, level: 3, exp: 0, equip: 'garlic', slotIndex: 0 },
      { id: 'F_R1', side: 'right', species: 'mammoth', atk: 18, hp: 22, level: 2, exp: 1, equip: 'none', slotIndex: 1 },
      { id: 'F_R2', side: 'right', species: 'shark', atk: 16, hp: 18, level: 2, exp: 0, equip: 'none', slotIndex: 2 },
      { id: 'F_R3', side: 'right', species: 'penguin', atk: 12, hp: 15, level: 2, exp: 1, equip: 'none', slotIndex: 3 },
      { id: 'F_R4', side: 'right', species: 'parrot', atk: 13, hp: 14, level: 1, exp: 1, equip: 'none', slotIndex: 4 },
    ],
    steps: [
      { type: 'clash', leftId: 'F_L0', rightId: 'F_R0', leftDamageToRight: 8, rightDamageToLeft: 24, heavy: true, leftKoStyle: 'flyout' },
      { type: 'clash', leftId: 'F_L1', rightId: 'F_R0', leftDamageToRight: 9, rightDamageToLeft: 24, heavy: true, leftKoStyle: 'flyout' },
      { type: 'clash', leftId: 'F_L2', rightId: 'F_R0', leftDamageToRight: 12, rightDamageToLeft: 24, heavy: false, leftKoStyle: 'flyout' },
      { type: 'clash', leftId: 'F_L3', rightId: 'F_R0', leftDamageToRight: 14, rightDamageToLeft: 24, heavy: true, leftKoStyle: 'flyout' },
      { type: 'clash', leftId: 'F_L4', rightId: 'F_R0', leftDamageToRight: 11, rightDamageToLeft: 24, heavy: true, leftKoStyle: 'flyout' },
    ],
  },
  mutual_draw: {
    id: 'mutual_draw',
    completeness: 'complete',
    title: '剧本 3 · 完整双灭平局（空场尾段）',
    shortLabel: '平 · 双灭平局',
    summary: '镜像阵容连续同归于尽 → 双方全灭清空跑道 → 空场尾段定格 → 平局无损结算',
    leftPlayerName: '勇敢的河马',
    rightPlayerName: '镜像对手',
    roundNumber: 11,
    winsBefore: 9,
    heartsBefore: 2,
    outcome: 'draw',
    leftTeam: [
      { id: 'D_L0', side: 'left', species: 'hippo', atk: 14, hp: 14, level: 3, exp: 0, equip: 'none', slotIndex: 0 },
      { id: 'D_L1', side: 'left', species: 'mammoth', atk: 12, hp: 12, level: 2, exp: 1, equip: 'none', slotIndex: 1 },
      { id: 'D_L2', side: 'left', species: 'cricket', atk: 15, hp: 15, level: 3, exp: 0, equip: 'none', slotIndex: 2 },
    ],
    rightTeam: [
      { id: 'D_R0', side: 'right', species: 'shark', atk: 14, hp: 14, level: 3, exp: 0, equip: 'none', slotIndex: 0 },
      { id: 'D_R1', side: 'right', species: 'eagle', atk: 12, hp: 12, level: 2, exp: 1, equip: 'none', slotIndex: 1 },
      { id: 'D_R2', side: 'right', species: 'rooster', atk: 15, hp: 15, level: 3, exp: 0, equip: 'none', slotIndex: 2 },
    ],
    steps: [
      { type: 'clash', leftId: 'D_L0', rightId: 'D_R0', leftDamageToRight: 14, rightDamageToLeft: 14, heavy: true, leftKoStyle: 'flyout', rightKoStyle: 'flyout' },
      { type: 'clash', leftId: 'D_L1', rightId: 'D_R1', leftDamageToRight: 12, rightDamageToLeft: 12, heavy: false, leftKoStyle: 'normal_faint', rightKoStyle: 'normal_faint' },
      { type: 'clash', leftId: 'D_L2', rightId: 'D_R2', leftDamageToRight: 15, rightDamageToLeft: 15, heavy: true, leftKoStyle: 'flyout', rightKoStyle: 'flyout' },
    ],
  },
  skills_chain: {
    id: 'skills_chain',
    completeness: 'segment',
    segmentNotice: '局部演出片段 · 仅演示开场技 / 狙杀 / 召唤连锁，不触发正式胜负结算或胜场推进',
    title: '片段 4 · 开场技 + 召唤强化连锁（局部样本）',
    shortLabel: '片段 · 技能连锁',
    summary: '5v5 入场 → 开场技狙击与鼓舞 → 阵亡召唤小公羊 → 火鸡/鲨鱼连锁强化（片段结束不结算）',
    leftPlayerName: '勇敢的河马',
    rightPlayerName: '草原挑战者',
    roundNumber: 9,
    winsBefore: 7,
    heartsBefore: 4,
    outcome: 'draw',
    leftTeam: [
      { id: 'S_L0', side: 'left', species: 'mosquito', atk: 9, hp: 10, level: 2, exp: 1, equip: 'none', slotIndex: 0 },
      { id: 'S_L1', side: 'left', species: 'sheep', atk: 8, hp: 10, level: 2, exp: 0, equip: 'none', slotIndex: 1 },
      { id: 'S_L2', side: 'left', species: 'kangaroo', atk: 10, hp: 13, level: 2, exp: 1, equip: 'garlic', slotIndex: 2 },
      { id: 'S_L3', side: 'left', species: 'turkey', atk: 7, hp: 11, level: 2, exp: 1, equip: 'none', slotIndex: 3 },
      { id: 'S_L4', side: 'left', species: 'shark', atk: 11, hp: 14, level: 1, exp: 1, equip: 'none', slotIndex: 4 },
    ],
    rightTeam: [
      { id: 'S_R0', side: 'right', species: 'hippo', atk: 12, hp: 13, level: 2, exp: 0, equip: 'none', slotIndex: 0 },
      { id: 'S_R1', side: 'right', species: 'blowfish', atk: 8, hp: 12, level: 2, exp: 1, equip: 'none', slotIndex: 1 },
      { id: 'S_R2', side: 'right', species: 'rooster', atk: 9, hp: 5, level: 1, exp: 1, equip: 'none', slotIndex: 2 },
      { id: 'S_R3', side: 'right', species: 'penguin', atk: 7, hp: 11, level: 2, exp: 0, equip: 'none', slotIndex: 3 },
      { id: 'S_R4', side: 'right', species: 'parrot', atk: 10, hp: 11, level: 1, exp: 1, equip: 'none', slotIndex: 4 },
    ],
    steps: [
      { type: 'skill_snipe', actorId: 'S_L0', targetId: 'S_R2', damage: 5, bannerText: '开场技 · 蚊子针刺', projectileStyle: 'dart' },
      { type: 'skill_buff', actorId: 'S_R4', targetId: 'S_R0', buffAtk: 2, buffHp: 2, bannerText: '开场技 · 鹦鹉鼓舞' },
      { type: 'clash', leftId: 'S_L0', rightId: 'S_R0', leftDamageToRight: 9, rightDamageToLeft: 14, heavy: true, leftKoStyle: 'flyout' },
      { type: 'clash', leftId: 'S_L1', rightId: 'S_R0', leftDamageToRight: 8, rightDamageToLeft: 14, heavy: true, leftKoStyle: 'normal_faint', rightKoStyle: 'flyout' },
      { type: 'summon', side: 'left', bannerText: '阵亡召唤 · 小公羊', unit: { id: 'S_RAM', species: 'ram', atk: 4, hp: 4, level: 1, exp: 0, equip: 'none', slotIndex: 0 } },
      { type: 'skill_buff', actorId: 'S_L3', targetId: 'S_RAM', buffAtk: 4, buffHp: 4, bannerText: '召唤连锁 · 火鸡强化' },
      { type: 'skill_buff', actorId: 'S_L4', targetId: 'S_L4', buffAtk: 3, buffHp: 3, bannerText: '阵亡成长 · 鲨鱼嗜血' },
      { type: 'clash', leftId: 'S_RAM', rightId: 'S_R1', leftDamageToRight: 8, rightDamageToLeft: 8, heavy: false, leftKoStyle: 'normal_faint' },
    ],
  },
};
