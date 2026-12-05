import { EquipId, PetSpeciesId } from '../data/animals';
import { BattleScriptId, SettlementOutcome } from '../spec/goldenSpec';

export type BattleSide = 'left' | 'right';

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
    }
  | {
      type: 'summon';
      side: BattleSide;
      unit: Omit<BattleUnitSeed, 'side'>;
      bannerText?: string;
    };

export interface BattleScriptDefinition {
  id: BattleScriptId;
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
    title: '剧本 1 · 普通碰撞 + 阵亡补位',
    shortLabel: '剧本1 碰撞补位',
    summary: '5v5 满编入场 → 落位停顿 → 爆发碰撞与顿帧大跳字 → 阵亡飞出 → 丝滑补位滑步',
    leftPlayerName: 'LILIANGGE',
    rightPlayerName: 'WUMENGJUN',
    roundNumber: 8,
    winsBefore: 6,
    heartsBefore: 5,
    outcome: 'victory',
    leftTeam: [
      { id: 'L0', side: 'left', species: 'cricket', atk: 12, hp: 15, level: 2, exp: 1, equip: 'none', slotIndex: 0 },
      { id: 'L1', side: 'left', species: 'mammoth', atk: 10, hp: 14, level: 2, exp: 0, equip: 'garlic', slotIndex: 1 },
      { id: 'L2', side: 'left', species: 'whale', atk: 9, hp: 12, level: 1, exp: 1, equip: 'none', slotIndex: 2 },
      { id: 'L3', side: 'left', species: 'giraffe', atk: 8, hp: 15, level: 2, exp: 2, equip: 'none', slotIndex: 3 },
      { id: 'L4', side: 'left', species: 'lizard', atk: 7, hp: 11, level: 1, exp: 1, equip: 'honey', slotIndex: 4 },
    ],
    rightTeam: [
      { id: 'R0', side: 'right', species: 'parrot', atk: 11, hp: 12, level: 1, exp: 1, equip: 'melon', slotIndex: 0 },
      { id: 'R1', side: 'right', species: 'eagle', atk: 10, hp: 11, level: 2, exp: 0, equip: 'none', slotIndex: 1 },
      { id: 'R2', side: 'right', species: 'rooster', atk: 9, hp: 10, level: 2, exp: 1, equip: 'none', slotIndex: 2 },
      { id: 'R3', side: 'right', species: 'penguin', atk: 8, hp: 13, level: 1, exp: 1, equip: 'none', slotIndex: 3 },
      { id: 'R4', side: 'right', species: 'hippo', atk: 12, hp: 14, level: 2, exp: 0, equip: 'none', slotIndex: 4 },
    ],
    steps: [
      // Clash 1: Cricket (12/15) vs Parrot (11/12) -> Parrot KOs, Cricket drops to 12/4 -> Right shifts forward
      { type: 'clash', leftId: 'L0', rightId: 'R0', leftDamageToRight: 12, rightDamageToLeft: 11, heavy: true },
      // Clash 2: Cricket (12/4) vs Eagle (10/11) -> Both KO! Both teams shift forward
      { type: 'clash', leftId: 'L0', rightId: 'R1', leftDamageToRight: 12, rightDamageToLeft: 10, heavy: true },
      // Clash 3: Mammoth (10/14) vs Rooster (9/10) -> Rooster KOs, Mammoth survives 10/5 -> Victory showcase
      { type: 'clash', leftId: 'L1', rightId: 'R2', leftDamageToRight: 10, rightDamageToLeft: 9, heavy: false },
    ],
  },
  skills_chain: {
    id: 'skills_chain',
    title: '剧本 2 · 开场技亮相 + 连锁强化/召唤',
    shortLabel: '剧本2 开场技连锁',
    summary: '入场落位停顿 → 开场技逐个高亮亮相(显示归显示) → 正式开打 → 阵亡召唤 + 火鸡连锁强化',
    leftPlayerName: '星域驯兽师',
    rightPlayerName: '草原挑战者',
    roundNumber: 9,
    winsBefore: 7,
    heartsBefore: 4,
    outcome: 'victory',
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
      { id: 'S_R2', side: 'right', species: 'rooster', atk: 9, hp: 9, level: 1, exp: 1, equip: 'none', slotIndex: 2 },
      { id: 'S_R3', side: 'right', species: 'penguin', atk: 7, hp: 11, level: 2, exp: 0, equip: 'none', slotIndex: 3 },
      { id: 'S_R4', side: 'right', species: 'parrot', atk: 10, hp: 11, level: 1, exp: 1, equip: 'none', slotIndex: 4 },
    ],
    steps: [
      // Start-of-battle showcase #1: Mosquito snipes enemy Rooster
      {
        type: 'skill_snipe',
        actorId: 'S_L0',
        targetId: 'S_R2',
        damage: 5,
        bannerText: '开场技 · 蚊子针刺',
        projectileStyle: 'dart',
      },
      // Start-of-battle showcase #2: Enemy Parrot buffs enemy Hippo
      {
        type: 'skill_buff',
        actorId: 'S_R4',
        targetId: 'S_R0',
        buffAtk: 2,
        buffHp: 2,
        bannerText: '开场技 · 鹦鹉鼓舞',
      },
      // Now formal combat begins! Mosquito (9/10) vs Hippo (14/15) -> Mosquito KOs, Hippo drops to 14/6
      { type: 'clash', leftId: 'S_L0', rightId: 'S_R0', leftDamageToRight: 9, rightDamageToLeft: 14, heavy: true },
      // Sheep (8/10) steps up vs Hippo (14/6) -> Mutual KO!
      { type: 'clash', leftId: 'S_L1', rightId: 'S_R0', leftDamageToRight: 8, rightDamageToLeft: 14, heavy: true },
      // Faint Summon: Sheep summons Ram (4/4) at slot 0!
      {
        type: 'summon',
        side: 'left',
        bannerText: '阵亡召唤 · 小公羊',
        unit: { id: 'S_RAM', species: 'ram', atk: 4, hp: 4, level: 1, exp: 0, equip: 'none', slotIndex: 0 },
      },
      // Chain Buff: Turkey buffs newly summoned Ram (+4/+4)!
      {
        type: 'skill_buff',
        actorId: 'S_L3',
        targetId: 'S_RAM',
        buffAtk: 4,
        buffHp: 4,
        bannerText: '召唤连锁 · 火鸡强化',
      },
      // Chain Buff: Shark grows (+3/+3) from ally faints!
      {
        type: 'skill_buff',
        actorId: 'S_L4',
        targetId: 'S_L4',
        buffAtk: 3,
        buffHp: 3,
        bannerText: '阵亡成长 · 鲨鱼嗜血',
      },
      // Ram (8/8) dashes into Blowfish (8/12) -> clean follow-up clash!
      { type: 'clash', leftId: 'S_RAM', rightId: 'S_R1', leftDamageToRight: 8, rightDamageToLeft: 8, heavy: false },
    ],
  },
  mutual_draw: {
    id: 'mutual_draw',
    title: '剧本 3 · 双灭平局终局',
    shortLabel: '剧本3 双灭平局',
    summary: '5v5 焦灼收官 → 最后一次同归于尽重击顿帧 → 阵亡清空 → 战场定格留白 → 平局结算同步弹出',
    leftPlayerName: '千星卫队',
    rightPlayerName: '镜像对手',
    roundNumber: 11,
    winsBefore: 9,
    heartsBefore: 2,
    outcome: 'draw',
    leftTeam: [
      { id: 'D_L0', side: 'left', species: 'hippo', atk: 14, hp: 14, level: 3, exp: 0, equip: 'none', slotIndex: 0 },
      { id: 'D_L1', side: 'left', species: 'mammoth', atk: 12, hp: 12, level: 2, exp: 1, equip: 'none', slotIndex: 1 },
    ],
    rightTeam: [
      { id: 'D_R0', side: 'right', species: 'shark', atk: 14, hp: 14, level: 3, exp: 0, equip: 'none', slotIndex: 0 },
      { id: 'D_R1', side: 'right', species: 'eagle', atk: 12, hp: 12, level: 2, exp: 1, equip: 'none', slotIndex: 1 },
    ],
    steps: [
      // First mutual KO: Hippo (14/14) vs Shark (14/14) -> both fly out, remaining 1v1 slide forward
      { type: 'clash', leftId: 'D_L0', rightId: 'D_R0', leftDamageToRight: 14, rightDamageToLeft: 14, heavy: true },
      // Final mutual KO: Mammoth (12/12) vs Eagle (12/12) -> double heavy hitstop -> empty field end freeze -> Draw!
      { type: 'clash', leftId: 'D_L1', rightId: 'D_R1', leftDamageToRight: 12, rightDamageToLeft: 12, heavy: true },
    ],
  },
};
