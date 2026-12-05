import { ANIMAL_CATALOG, EquipId, FOOD_CATALOG, FoodId, PetSpeciesId } from '../data/animals';

export interface TeamPet {
  uid: string;
  species: PetSpeciesId;
  atk: number;
  hp: number;
  level: 1 | 2 | 3;
  exp: number; // 0..2 for Lvl1, 0..3 for Lvl2
  equip: EquipId;
}

export interface ShopPetSlot {
  uid: string;
  species: PetSpeciesId;
  atk: number;
  hp: number;
  tier: 1 | 2 | 3 | 4 | 5 | 6;
  cost: number;
  frozen: boolean;
  isReward?: boolean;
}

export interface ShopFoodSlot {
  uid: string;
  foodId: FoodId;
  tier: 1 | 2 | 3 | 4 | 5 | 6;
  cost: number;
  frozen: boolean;
}

export interface ShopState {
  gold: number;
  hearts: number;
  wins: number;
  maxWins: number;
  turn: number;
  team: Array<TeamPet | null>; // Always length 5 (index 0 = left/back, index 4 = right/frontline)
  shopPets: Array<ShopPetSlot | null>; // Always length 5 (supports up to 5 shop pets)
  shopFoods: Array<ShopFoodSlot | null>; // Always length 2
  rewardSlot: ShopPetSlot | null; // Optional level-up reward slot on lower road far right
  rollCounter: number;
}

export type ShopErrorCode = 'INSUFFICIENT_GOLD' | 'TEAM_FULL' | 'INVALID_TARGET' | 'EMPTY_SLOT';

export interface ShopActionResult {
  state: ShopState;
  ok: boolean;
  error?: ShopErrorCode;
  message?: string;
}

const PET_POOL_BY_ROLL: PetSpeciesId[] = [
  'rooster',
  'blowfish',
  'duck',
  'giraffe',
  'hippo',
  'sheep',
  'whale',
  'penguin',
  'parrot',
  'eagle',
  'mammoth',
  'kangaroo',
  'cricket',
  'mosquito',
  'turkey',
  'shark',
];

const REWARD_POOL: PetSpeciesId[] = ['mammoth', 'eagle', 'shark', 'turkey'];

const FOOD_POOL_BY_ROLL: FoodId[] = ['pickle', 'canned_food', 'apple', 'melon', 'garlic', 'honey'];

export function createInitialShopState(): ShopState {
  // Mirrors Steam SAP shop composition with 5-pet lower road capacity + 7/10 arena progress
  return {
    gold: 9,
    hearts: 5,
    wins: 7,
    maxWins: 10,
    turn: 9,
    team: [
      { uid: 't-1', species: 'lizard', atk: 4, hp: 7, level: 1, exp: 1, equip: 'honey' },
      { uid: 't-2', species: 'whale', atk: 6, hp: 12, level: 1, exp: 0, equip: 'none' },
      { uid: 't-3', species: 'giraffe', atk: 12, hp: 18, level: 2, exp: 1, equip: 'none' },
      { uid: 't-4', species: 'eagle', atk: 16, hp: 14, level: 1, exp: 0, equip: 'garlic' },
      { uid: 't-5', species: 'cricket', atk: 24, hp: 32, level: 2, exp: 0, equip: 'melon' },
    ],
    shopPets: [
      { uid: 'sp-1', species: 'rooster', atk: 5, hp: 3, tier: 4, cost: 3, frozen: true },
      { uid: 'sp-2', species: 'blowfish', atk: 3, hp: 5, tier: 3, cost: 3, frozen: false },
      { uid: 'sp-3', species: 'duck', atk: 2, hp: 3, tier: 1, cost: 3, frozen: false },
      { uid: 'sp-4', species: 'giraffe', atk: 4, hp: 8, tier: 3, cost: 3, frozen: false },
      { uid: 'sp-5', species: 'hippo', atk: 12, hp: 15, tier: 4, cost: 3, frozen: false },
    ],
    shopFoods: [
      { uid: 'sf-1', foodId: 'pickle', tier: 3, cost: 3, frozen: false },
      { uid: 'sf-2', foodId: 'canned_food', tier: 4, cost: 3, frozen: false },
    ],
    rewardSlot: null,
    rollCounter: 1,
  };
}

export function applyExpUpgrade(pet: TeamPet, addExp = 1): { pet: TeamPet; leveledUp: boolean } {
  let level = pet.level;
  let exp = pet.exp + addExp;
  let atk = pet.atk + 1;
  let hp = pet.hp + 1;
  let leveledUp = false;
  if (level === 1 && exp >= 2) {
    level = 2;
    exp = exp - 2;
    atk += 1;
    hp += 1;
    leveledUp = true;
  } else if (level === 2 && exp >= 3) {
    level = 3;
    exp = 0;
    atk += 2;
    hp += 2;
    leveledUp = true;
  }
  return { pet: { ...pet, level, exp, atk, hp }, leveledUp };
}

function makeRewardPet(rollCounter: number): ShopPetSlot {
  const species = REWARD_POOL[rollCounter % REWARD_POOL.length];
  const meta = ANIMAL_CATALOG[species];
  return {
    uid: `rw-${rollCounter}-${Date.now()}`,
    species,
    atk: meta.baseAtk,
    hp: meta.baseHp,
    tier: meta.tier,
    cost: 0,
    frozen: false,
    isReward: true,
  };
}

export function rerollShop(state: ShopState): ShopActionResult {
  if (state.gold < 1) {
    return { state, ok: false, error: 'INSUFFICIENT_GOLD', message: '金币不足！' };
  }
  const nextRoll = state.rollCounter + 1;
  const shopPets = state.shopPets.map((slot, idx) => {
    if (slot && slot.frozen) return slot;
    const species = PET_POOL_BY_ROLL[(nextRoll * 3 + idx * 5) % PET_POOL_BY_ROLL.length];
    const meta = ANIMAL_CATALOG[species];
    return {
      uid: `sp-${nextRoll}-${idx}`,
      species,
      atk: meta.baseAtk,
      hp: meta.baseHp,
      tier: meta.tier,
      cost: 3,
      frozen: false,
    };
  });
  const shopFoods = state.shopFoods.map((slot, idx) => {
    if (slot && slot.frozen) return slot;
    const foodId = FOOD_POOL_BY_ROLL[(nextRoll * 2 + idx * 3) % FOOD_POOL_BY_ROLL.length];
    const meta = FOOD_CATALOG[foodId];
    return {
      uid: `sf-${nextRoll}-${idx}`,
      foodId,
      tier: meta.tier,
      cost: meta.cost,
      frozen: false,
    };
  });
  return {
    ok: true,
    state: {
      ...state,
      gold: state.gold - 1,
      shopPets,
      shopFoods,
      rollCounter: nextRoll,
    },
  };
}

export function toggleFreezePet(state: ShopState, shopIndex: number): ShopActionResult {
  const target = state.shopPets[shopIndex];
  if (!target) {
    return { state, ok: false, error: 'EMPTY_SLOT', message: '空槽位' };
  }
  const shopPets = [...state.shopPets];
  shopPets[shopIndex] = { ...target, frozen: !target.frozen };
  return {
    ok: true,
    state: { ...state, shopPets },
    message: target.frozen ? '已解冻' : '已冻结',
  };
}

export function toggleFreezeFood(state: ShopState, foodIndex: number): ShopActionResult {
  const target = state.shopFoods[foodIndex];
  if (!target) {
    return { state, ok: false, error: 'EMPTY_SLOT', message: '空槽位' };
  }
  const shopFoods = [...state.shopFoods];
  shopFoods[foodIndex] = { ...target, frozen: !target.frozen };
  return {
    ok: true,
    state: { ...state, shopFoods },
    message: target.frozen ? '已解冻' : '已冻结',
  };
}

export function buyShopPet(state: ShopState, shopIndex: number, targetTeamIndex?: number): ShopActionResult {
  const slot = state.shopPets[shopIndex];
  if (!slot) {
    return { state, ok: false, error: 'EMPTY_SLOT', message: '商品已售空' };
  }
  if (state.gold < slot.cost) {
    return { state, ok: false, error: 'INSUFFICIENT_GOLD', message: '金币不足！' };
  }

  const team = [...state.team];
  let resolvedIdx = targetTeamIndex;

  if (resolvedIdx === undefined) {
    const emptyIdx = team.findIndex((p) => p === null);
    const sameIdx = team.findIndex((p) => p !== null && p.species === slot.species && p.level < 3);
    if (emptyIdx !== -1) {
      resolvedIdx = emptyIdx;
    } else if (sameIdx !== -1) {
      resolvedIdx = sameIdx;
    } else {
      return { state, ok: false, error: 'TEAM_FULL', message: '阵容已满！请先出售宠物' };
    }
  }

  let rewardSlot = state.rewardSlot;
  const existing = team[resolvedIdx];
  if (existing) {
    if (existing.species === slot.species && existing.level < 3) {
      const upgraded = applyExpUpgrade(existing, 1);
      team[resolvedIdx] = upgraded.pet;
      if (upgraded.leveledUp && !rewardSlot) {
        rewardSlot = makeRewardPet(state.rollCounter + 1);
      }
    } else {
      return { state, ok: false, error: 'TEAM_FULL', message: '该位置已有其他宠物' };
    }
  } else {
    team[resolvedIdx] = {
      uid: `team-${slot.uid}-${Date.now()}`,
      species: slot.species,
      atk: slot.atk,
      hp: slot.hp,
      level: 1,
      exp: 0,
      equip: 'none',
    };
  }

  const shopPets = [...state.shopPets];
  shopPets[shopIndex] = null;

  return {
    ok: true,
    state: {
      ...state,
      gold: state.gold - slot.cost,
      team,
      shopPets,
      rewardSlot,
    },
    message: existing ? '合并升星！' : '购买成功',
  };
}

export function claimRewardPet(state: ShopState, targetTeamIndex?: number): ShopActionResult {
  const slot = state.rewardSlot;
  if (!slot) {
    return { state, ok: false, error: 'EMPTY_SLOT', message: '暂无升星奖励' };
  }

  const team = [...state.team];
  let resolvedIdx = targetTeamIndex;
  if (resolvedIdx === undefined) {
    const emptyIdx = team.findIndex((p) => p === null);
    const sameIdx = team.findIndex((p) => p !== null && p.species === slot.species && p.level < 3);
    if (emptyIdx !== -1) resolvedIdx = emptyIdx;
    else if (sameIdx !== -1) resolvedIdx = sameIdx;
    else return { state, ok: false, error: 'TEAM_FULL', message: '阵容已满！请先腾出空位' };
  }

  const existing = team[resolvedIdx];
  if (existing) {
    if (existing.species === slot.species && existing.level < 3) {
      team[resolvedIdx] = applyExpUpgrade(existing, 1).pet;
    } else {
      return { state, ok: false, error: 'TEAM_FULL', message: '该位置已有其他宠物' };
    }
  } else {
    team[resolvedIdx] = {
      uid: `team-${slot.uid}`,
      species: slot.species,
      atk: slot.atk,
      hp: slot.hp,
      level: 1,
      exp: 0,
      equip: 'none',
    };
  }

  return {
    ok: true,
    state: { ...state, team, rewardSlot: null },
    message: '已领取高阶奖励！',
  };
}

export function buyShopFood(state: ShopState, foodIndex: number, targetTeamIndex?: number): ShopActionResult {
  const slot = state.shopFoods[foodIndex];
  if (!slot) {
    return { state, ok: false, error: 'EMPTY_SLOT', message: '食物已售空' };
  }
  if (state.gold < slot.cost) {
    return { state, ok: false, error: 'INSUFFICIENT_GOLD', message: '金币不足！' };
  }
  const meta = FOOD_CATALOG[slot.foodId];

  // Auto / shop-wide foods (e.g., canned_food) apply immediately without single-target aiming
  if (meta.targetMode === 'auto_all') {
    const shopPets = state.shopPets.map((p) =>
      p
        ? {
            ...p,
            atk: p.atk + (meta.buffAtk ?? 0),
            hp: p.hp + (meta.buffHp ?? 0),
          }
        : null
    );
    const shopFoods = [...state.shopFoods];
    shopFoods[foodIndex] = null;
    return {
      ok: true,
      state: {
        ...state,
        gold: state.gold - slot.cost,
        shopPets,
        shopFoods,
      },
      message: `已使用 ${meta.name}（全店强化）`,
    };
  }

  const team = [...state.team];
  let idx = targetTeamIndex;
  if (idx !== undefined && !team[idx]) {
    return { state, ok: false, error: 'INVALID_TARGET', message: '请选择合法己方动物' };
  }
  if (idx === undefined) {
    for (let i = team.length - 1; i >= 0; i--) {
      if (team[i]) {
        idx = i;
        break;
      }
    }
  }
  if (idx === undefined || !team[idx]) {
    return { state, ok: false, error: 'INVALID_TARGET', message: '请先上阵一只宠物' };
  }

  const target = team[idx]!;
  team[idx] = {
    ...target,
    atk: target.atk + (meta.buffAtk ?? 0),
    hp: target.hp + (meta.buffHp ?? 0),
    equip: meta.grantEquip ?? target.equip,
  };

  const shopFoods = [...state.shopFoods];
  shopFoods[foodIndex] = null;

  return {
    ok: true,
    state: {
      ...state,
      gold: state.gold - slot.cost,
      team,
      shopFoods,
    },
    message: `已喂食 ${meta.name}`,
  };
}

export function sellTeamPet(state: ShopState, teamIndex: number): ShopActionResult {
  const target = state.team[teamIndex];
  if (!target) {
    return { state, ok: false, error: 'EMPTY_SLOT', message: '该位置没有宠物' };
  }
  const refund = target.level;
  const team = [...state.team];
  team[teamIndex] = null;
  return {
    ok: true,
    state: {
      ...state,
      gold: state.gold + refund,
      team,
    },
    message: `出售 +${refund} 金币`,
  };
}

export function swapOrMergeTeamSlots(state: ShopState, fromIdx: number, toIdx: number): ShopActionResult {
  if (fromIdx === toIdx) return { state, ok: true };
  const fromPet = state.team[fromIdx];
  if (!fromPet) return { state, ok: false, error: 'EMPTY_SLOT' };

  const team = [...state.team];
  const toPet = team[toIdx];

  if (toPet && toPet.species === fromPet.species && toPet.level < 3) {
    const upgraded = applyExpUpgrade(
      {
        ...toPet,
        atk: Math.max(toPet.atk, fromPet.atk),
        hp: Math.max(toPet.hp, fromPet.hp),
      },
      1
    );
    team[toIdx] = upgraded.pet;
    team[fromIdx] = null;
    const rewardSlot = upgraded.leveledUp && !state.rewardSlot ? makeRewardPet(state.rollCounter + 1) : state.rewardSlot;
    return { ok: true, state: { ...state, team, rewardSlot }, message: '合并升级！' };
  }

  team[toIdx] = fromPet;
  team[fromIdx] = toPet;
  return { ok: true, state: { ...state, team }, message: '换位完成' };
}
