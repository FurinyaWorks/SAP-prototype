export type PetSpeciesId =
  | 'ant'
  | 'fish'
  | 'cricket'
  | 'mosquito'
  | 'duck'
  | 'giraffe'
  | 'whale'
  | 'eagle'
  | 'mammoth'
  | 'rooster'
  | 'blowfish'
  | 'penguin'
  | 'parrot'
  | 'sheep'
  | 'ram'
  | 'hippo'
  | 'kangaroo'
  | 'turkey'
  | 'shark'
  | 'bee'
  | 'zombie_cricket'
  | 'lizard';

export type FoodId = 'pickle' | 'canned_food' | 'apple' | 'melon' | 'garlic' | 'honey';
export type EquipId = 'none' | 'melon' | 'garlic' | 'honey' | 'pepper' | 'steak';

export interface AnimalCatalogEntry {
  id: PetSpeciesId;
  name: string;
  tier: 1 | 2 | 3 | 4 | 5 | 6;
  baseAtk: number;
  baseHp: number;
  abilityTag: string;
  abilityDesc: string;
  /** Optional level-scaled dynamic description builder (production reuses real structured skill engine) */
  dynamicDescByLevel?: (level: 1 | 2 | 3) => string;
  summonPreview?: string;
  primaryColor: string;
}

export type FoodTargetMode = 'single_ally' | 'auto_all';

export interface FoodCatalogEntry {
  id: FoodId;
  name: string;
  tier: 1 | 2 | 3 | 4 | 5 | 6;
  cost: number;
  targetMode: FoodTargetMode;
  effectDesc: string;
  grantEquip?: EquipId;
  buffAtk?: number;
  buffHp?: number;
}

export interface EquipCatalogEntry {
  id: Exclude<EquipId, 'none'>;
  name: string;
  effectDesc: string;
}

export const EQUIP_CATALOG: Record<Exclude<EquipId, 'none'>, EquipCatalogEntry> = {
  melon: { id: 'melon', name: '西瓜护甲', effectDesc: '抵挡一次至多 20 点伤害' },
  garlic: { id: 'garlic', name: '大蒜护体', effectDesc: '每次受到伤害减少 2 点（最低 1 点）' },
  honey: { id: 'honey', name: '蜂蜜罐', effectDesc: '阵亡后在原位召唤 1 只 1/1 小蜜蜂' },
  pepper: { id: 'pepper', name: '辣椒护体', effectDesc: '受到致命伤时以 1 血存活一次' },
  steak: { id: 'steak', name: '牛排增益', effectDesc: '下一次攻击额外造成 20 点伤害' },
};

export const ANIMAL_CATALOG: Record<PetSpeciesId, AnimalCatalogEntry> = {
  ant: {
    id: 'ant',
    name: '蚂蚁',
    tier: 1,
    baseAtk: 2,
    baseHp: 2,
    abilityTag: '阵亡',
    abilityDesc: '阵亡时随机赋予一名友军 +2/+1。',
    primaryColor: '#8B4A2B',
  },
  fish: {
    id: 'fish',
    name: '小鱼',
    tier: 1,
    baseAtk: 2,
    baseHp: 3,
    abilityTag: '升星',
    abilityDesc: '升星时使全体友军获得 +1/+1。',
    primaryColor: '#48A8E8',
  },
  cricket: {
    id: 'cricket',
    name: '蟋蟀',
    tier: 1,
    baseAtk: 8,
    baseHp: 15,
    abilityTag: '阵亡召唤',
    abilityDesc: '阵亡后在原位召唤 1 只 1/1 小蟋蟀（随星级动态成长）。',
    dynamicDescByLevel: (lvl) => `阵亡后在原位召唤 1 只 ${lvl}/${lvl} 小蟋蟀；若带有装备则在原位先触发召唤再结算补位。`,
    summonPreview: '召唤物：小蟋蟀（随星级同步成长）',
    primaryColor: '#7A6454',
  },
  mosquito: {
    id: 'mosquito',
    name: '蚊子',
    tier: 1,
    baseAtk: 9,
    baseHp: 11,
    abilityTag: '开场技',
    abilityDesc: '战斗开始时向随机 1 名敌人发射针刺造成 1 点伤害。',
    dynamicDescByLevel: (lvl) => `战斗开始时向随机 ${lvl} 名敌人发射针刺，各造成 1 点伤害。`,
    primaryColor: '#69727D',
  },
  duck: {
    id: 'duck',
    name: '绿头鸭',
    tier: 1,
    baseAtk: 2,
    baseHp: 3,
    abilityTag: '出售',
    abilityDesc: '出售时令当前商店所有宠物获得 +1 生命。',
    dynamicDescByLevel: (lvl) => `出售时令当前商店中所有宠物获得 +${lvl} 生命。`,
    primaryColor: '#8A5A3B',
  },
  lizard: {
    id: 'lizard',
    name: '黄蜥蜴',
    tier: 2,
    baseAtk: 4,
    baseHp: 7,
    abilityTag: '受击',
    abilityDesc: '受到攻击时强化后排友军。',
    dynamicDescByLevel: (lvl) => `受到攻击并存活时，赋予身后友军 +${lvl}/+${lvl} 临时强化。`,
    primaryColor: '#F6A526',
  },
  giraffe: {
    id: 'giraffe',
    name: '长颈鹿',
    tier: 3,
    baseAtk: 4,
    baseHp: 8,
    abilityTag: '回合结束',
    abilityDesc: '回合结束时赋予前方友军 +1/+1。',
    dynamicDescByLevel: (lvl) => `回合结束时赋予前方 ${lvl} 名友军各 +1/+1（长文本验证：满编与装备预览状态下不遮挡跑道或投喂热区）。`,
    primaryColor: '#F5BA3B',
  },
  whale: {
    id: 'whale',
    name: '蓝鲸',
    tier: 4,
    baseAtk: 4,
    baseHp: 9,
    abilityTag: '开场吞吐',
    abilityDesc: '战斗开始吞下前方友军，阵亡时吐出高星分身。',
    dynamicDescByLevel: (lvl) => `战斗开始时吞下前方 1 名友军，阵亡后在原位吐出 1 只 ${lvl} 级原样分身并触发其入场效果。`,
    summonPreview: '召唤物：前方友军分身',
    primaryColor: '#6CA7C9',
  },
  eagle: {
    id: 'eagle',
    name: '秃鹰',
    tier: 5,
    baseAtk: 7,
    baseHp: 6,
    abilityTag: '阵亡召唤',
    abilityDesc: '阵亡时召唤一只 6 阶随机强宠。',
    dynamicDescByLevel: (lvl) => `阵亡时在原位召唤 1 只 ${lvl} 级随机 6 阶动物（生产按真实图鉴池动态抽取）。`,
    summonPreview: '召唤物：6 阶随机动物',
    primaryColor: '#6D4736',
  },
  mammoth: {
    id: 'mammoth',
    name: '猛犸象',
    tier: 6,
    baseAtk: 10,
    baseHp: 15,
    abilityTag: '阵亡强化',
    abilityDesc: '阵亡时赋予所有友军 +2/+2。',
    dynamicDescByLevel: (lvl) => `阵亡时赋予其余全部友军 +${lvl * 2}/+${lvl * 2}。`,
    primaryColor: '#8A5D4B',
  },
  rooster: {
    id: 'rooster',
    name: '公鸡',
    tier: 4,
    baseAtk: 6,
    baseHp: 4,
    abilityTag: '阵亡召唤',
    abilityDesc: '阵亡时召唤小鸡继承半数攻击力。',
    dynamicDescByLevel: (lvl) => `阵亡时召唤 ${lvl} 只小鸡，继承当前半数攻击力与 1 点生命。`,
    summonPreview: '召唤物：小鸡（继承 50% 攻击）',
    primaryColor: '#D67C35',
  },
  blowfish: {
    id: 'blowfish',
    name: '河豚',
    tier: 3,
    baseAtk: 3,
    baseHp: 5,
    abilityTag: '受击反伤',
    abilityDesc: '受伤时向随机敌方射出毒刺造成 3 点伤害。',
    primaryColor: '#E5A758',
  },
  penguin: {
    id: 'penguin',
    name: '企鹅',
    tier: 4,
    baseAtk: 8,
    baseHp: 12,
    abilityTag: '回合强化',
    abilityDesc: '回合结束时给 2 级以上友军 +1/+1。',
    primaryColor: '#363E4A',
  },
  parrot: {
    id: 'parrot',
    name: '鹦鹉',
    tier: 4,
    baseAtk: 11,
    baseHp: 12,
    abilityTag: '复制技能',
    abilityDesc: '复制前方友军的主动技能。',
    primaryColor: '#5CC635',
  },
  sheep: {
    id: 'sheep',
    name: '绵羊',
    tier: 3,
    baseAtk: 8,
    baseHp: 10,
    abilityTag: '阵亡召唤',
    abilityDesc: '阵亡后召唤 2 只 4/4 小公羊并触发友军联动。',
    primaryColor: '#F3EFE6',
  },
  ram: {
    id: 'ram',
    name: '小公羊',
    tier: 1,
    baseAtk: 4,
    baseHp: 4,
    abilityTag: '召唤物',
    abilityDesc: '由绵羊阵亡召唤出的冲锋小公羊。',
    primaryColor: '#E6DFD1',
  },
  hippo: {
    id: 'hippo',
    name: '河马',
    tier: 4,
    baseAtk: 12,
    baseHp: 15,
    abilityTag: '击杀强化',
    abilityDesc: '击倒敌人后立即获得 +3/+3。',
    primaryColor: '#8B87A8',
  },
  kangaroo: {
    id: 'kangaroo',
    name: '袋鼠',
    tier: 2,
    baseAtk: 9,
    baseHp: 12,
    abilityTag: '前排联动',
    abilityDesc: '前方友军发起攻击后自身获得 +2/+2。',
    primaryColor: '#D68942',
  },
  turkey: {
    id: 'turkey',
    name: '火鸡',
    tier: 5,
    baseAtk: 7,
    baseHp: 11,
    abilityTag: '召唤光环',
    abilityDesc: '友军被召唤时赋予其 +3/+3 强化。',
    primaryColor: '#8C4C2D',
  },
  shark: {
    id: 'shark',
    name: '大白鲨',
    tier: 5,
    baseAtk: 10,
    baseHp: 12,
    abilityTag: '阵亡成长',
    abilityDesc: '每有友军阵亡，自身获得 +2/+2。',
    primaryColor: '#6D92B0',
  },
  bee: {
    id: 'bee',
    name: '小蜜蜂',
    tier: 1,
    baseAtk: 3,
    baseHp: 3,
    abilityTag: '蜂蜜召唤',
    abilityDesc: '蜂蜜护体触发后召唤出的小蜜蜂。',
    primaryColor: '#F7C927',
  },
  zombie_cricket: {
    id: 'zombie_cricket',
    name: '小蟋蟀',
    tier: 1,
    baseAtk: 5,
    baseHp: 5,
    abilityTag: '召唤物',
    abilityDesc: '蟋蟀阵亡后留下的接棒小蟋蟀。',
    primaryColor: '#5DA646',
  },
};

export function formatAnimalSkillDesc(species: PetSpeciesId, level: 1 | 2 | 3 = 1): string {
  const entry = ANIMAL_CATALOG[species];
  return entry.dynamicDescByLevel ? entry.dynamicDescByLevel(level) : entry.abilityDesc;
}

export const FOOD_CATALOG: Record<FoodId, FoodCatalogEntry> = {
  pickle: {
    id: 'pickle',
    name: '腌黄瓜',
    tier: 3,
    cost: 3,
    targetMode: 'single_ally',
    effectDesc: '单体投喂：拖拽或点选合法己方动物，赋予其 +2/+1 爽脆增益。',
    buffAtk: 2,
    buffHp: 1,
  },
  canned_food: {
    id: 'canned_food',
    name: '罐头',
    tier: 4,
    cost: 3,
    targetMode: 'auto_all',
    effectDesc: '全店自动生效：不显示单体瞄准准星与抛物线，立即永久强化当前商店所有宠物 +2/+1。',
    buffAtk: 2,
    buffHp: 1,
  },
  apple: {
    id: 'apple',
    name: '红苹果',
    tier: 1,
    cost: 3,
    targetMode: 'single_ally',
    effectDesc: '单体投喂：赋予 1 只己方动物 +1/+1。',
    buffAtk: 1,
    buffHp: 1,
  },
  melon: {
    id: 'melon',
    name: '西瓜护甲',
    tier: 6,
    cost: 3,
    targetMode: 'single_ally',
    effectDesc: '单体投喂：装备西瓜护甲，减免一次至多 20 点伤害。',
    grantEquip: 'melon',
  },
  garlic: {
    id: 'garlic',
    name: '大蒜护体',
    tier: 3,
    cost: 3,
    targetMode: 'single_ally',
    effectDesc: '单体投喂：装备大蒜护体，每次受击伤害 -2。',
    grantEquip: 'garlic',
  },
  honey: {
    id: 'honey',
    name: '蜂蜜罐',
    tier: 1,
    cost: 3,
    targetMode: 'single_ally',
    effectDesc: '单体投喂：装备蜂蜜罐，阵亡后召唤 1 只小蜜蜂。',
    grantEquip: 'honey',
  },
};

export const ALMANAC_LIST: AnimalCatalogEntry[] = Object.values(ANIMAL_CATALOG).filter(
  (a) => a.id !== 'ram' && a.id !== 'bee' && a.id !== 'zombie_cricket'
);
