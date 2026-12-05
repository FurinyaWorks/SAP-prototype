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
  shopPets: Array<ShopPetSlot | null>; // Always length 4
  shopFoods: Array<ShopFoodSlot | null>; // Always length 2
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

const FOOD_POOL_BY_ROLL: FoodId[] = ['pickle', 'canned_food', 'apple', 'melon', 'garlic', 'honey'];

export function createInitialShopState(): ShopState {
  // Strictly mirrors the attached Steam Super Auto Pets shop screenshot composition
  return {
    gold: 9,
    hearts: 5,
    wins: 6,
    maxWins: 10,
    turn: 5,
    team: [
      { uid: 't-1', species: 'lizard', atk: 2, hp: 5, level: 1, exp: 1, equip: 'honey' },
      { uid: 't-2', species: 'whale', atk: 3, hp: 8, level: 1, exp: 0, equip: 'none' },
      { uid: 't-3', species: 'giraffe', atk: 4, hp: 8, level: 2, exp: 1, equip: 'none' },
      { uid: 't-4', species: 'eagle', atk: 7, hp: 6, level: 1, exp: 0, equip: 'none' },
      { uid: 't-5', species: 'cricket', atk: 8, hp: 15, level: 1, exp: 1, equip: 'none' },
    ],
    shopPets: [
      { uid: 'sp-1', species: 'rooster', atk: 5, hp: 3, tier: 4, cost: 3, frozen: true },
      { uid: 'sp-2', species: 'blowfish', atk: 3, hp: 5, tier: 3, cost: 3, frozen: false },
      { uid: 'sp-3', species: 'duck', atk: 2, hp: 3, tier: 1, cost: 3, frozen: false },
      null,
    ],
    shopFoods: [
      { uid: 'sf-1', foodId: 'pickle', tier: 3, cost: 3, frozen: false },
      { uid: 'sf-2', foodId: 'canned_food', tier: 4, cost: 3, frozen: false },
    ],
    rollCounter: 1,
  };
}

export function applyExpUpgrade(pet: TeamPet, addExp = 1): TeamPet {
  let level = pet.level;
  let exp = pet.exp + addExp;
  let atk = pet.atk + 1;
  let hp = pet.hp + 1;
  if (level === 1 && exp >= 2) {
    level = 2;
    exp = exp - 2;
    atk += 1;
    hp += 1;
  } else if (level === 2 && exp >= 3) {
    level = 3;
    exp = 0;
    atk += 2;
    hp += 2;
  }
  return { ...pet, level, exp, atk, hp };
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
    // Prefer merging into same species if team is full, otherwise first empty slot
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

  const existing = team[resolvedIdx];
  if (existing) {
    if (existing.species === slot.species && existing.level < 3) {
      team[resolvedIdx] = applyExpUpgrade(existing, 1);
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
    },
    message: existing ? '合并升星！' : '购买成功',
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
  const team = [...state.team];

  let idx = targetTeamIndex;
  if (idx === undefined || !team[idx]) {
    // Pick frontline pet (rightmost non-null) by default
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
    team[toIdx] = applyExpUpgrade(
      {
        ...toPet,
        atk: Math.max(toPet.atk, fromPet.atk),
        hp: Math.max(toPet.hp, fromPet.hp),
      },
      1
    );
    team[fromIdx] = null;
    return { ok: true, state: { ...state, team }, message: '合并升级！' };
  }

  team[toIdx] = fromPet;
  team[fromIdx] = toPet;
  return { ok: true, state: { ...state, team }, message: '换位完成' };
}
