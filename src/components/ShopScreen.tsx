import React, { useState } from 'react';
import { BookOpen, Menu, Settings, Snowflake, Trophy, X } from 'lucide-react';
import { ALMANAC_LIST, ANIMAL_CATALOG, FOOD_CATALOG } from '../data/animals';
import { NORMALIZED_LAYOUT, PaceConfig } from '../spec/goldenSpec';
import {
  buyShopFood,
  buyShopPet,
  rerollShop,
  sellTeamPet,
  ShopState,
  swapOrMergeTeamSlots,
  toggleFreezeFood,
  toggleFreezePet,
} from '../shop/shopLogic';
import { MeadowBackdrop } from './MeadowBackdrop';
import { EquipSticker, FoodSprite, IceFreezeOverlay, LevelPips, PetSprite, StatBadges, TierDie } from './PetSprite';
import { sfx } from '../audio/sfx';

type SelectionTarget =
  | { kind: 'none' }
  | { kind: 'team'; index: number }
  | { kind: 'shop_pet'; index: number }
  | { kind: 'shop_food'; index: number };

interface ShopScreenProps {
  shopState: ShopState;
  onUpdateShop: (next: ShopState) => void;
  config: PaceConfig;
  showGuides: boolean;
  onEndTurn: () => void;
  onReturnHome: () => void;
  onOpenTuning: () => void;
  transientError: { id: number; text: string } | null;
  onTriggerError: (msg: string) => void;
  isCompactViewport?: boolean;
}

export const ShopScreen: React.FC<ShopScreenProps> = ({
  shopState,
  onUpdateShop,
  config,
  showGuides,
  onEndTurn,
  onReturnHome,
  onOpenTuning,
  transientError,
  onTriggerError,
  isCompactViewport = false,
}) => {
  const [selection, setSelection] = useState<SelectionTarget>({ kind: 'none' });
  const [overlayModal, setOverlayModal] = useState<'none' | 'almanac' | 'rank'>('none');

  const scaleFactor = isCompactViewport ? 0.65 : 1;
  const petPx = Math.round(104 * config.petScale * scaleFactor);
  const badgeScale = config.badgeScale * (isCompactViewport ? 0.68 : 1.0);

  const handleReroll = () => {
    setSelection({ kind: 'none' });
    const res = rerollShop(shopState);
    if (!res.ok) {
      sfx.play('error');
      onTriggerError(res.message ?? '金币不足！');
      return;
    }
    sfx.play('roll');
    onUpdateShop(res.state);
  };

  const handleTeamSlotClick = (idx: number) => {
    const slotPet = shopState.team[idx];

    // If a team pet is already selected and clicking another slot -> Swap or Merge!
    if (selection.kind === 'team' && selection.index !== idx) {
      const res = swapOrMergeTeamSlots(shopState, selection.index, idx);
      if (res.ok) {
        sfx.play('hop');
        onUpdateShop(res.state);
        setSelection({ kind: 'none' });
        return;
      }
    }

    // If a shop pet is selected and clicking an empty/same slot -> Buy right into that slot!
    if (selection.kind === 'shop_pet') {
      const res = buyShopPet(shopState, selection.index, idx);
      if (res.ok) {
        sfx.play('coin');
        onUpdateShop(res.state);
        setSelection({ kind: 'none' });
        return;
      } else {
        sfx.play('error');
        onTriggerError(res.message ?? '无法放置');
        return;
      }
    }

    // If a shop food is selected and clicking an occupied team slot -> Feed it!
    if (selection.kind === 'shop_food' && slotPet) {
      const res = buyShopFood(shopState, selection.index, idx);
      if (res.ok) {
        sfx.play('buff');
        onUpdateShop(res.state);
        setSelection({ kind: 'none' });
        return;
      } else {
        sfx.play('error');
        onTriggerError(res.message ?? '金币不足！');
        return;
      }
    }

    if (!slotPet) {
      setSelection({ kind: 'none' });
      return;
    }

    sfx.play('click');
    if (selection.kind === 'team' && selection.index === idx) {
      setSelection({ kind: 'none' });
    } else {
      setSelection({ kind: 'team', index: idx });
    }
  };

  const handleSellSelected = (idx: number) => {
    const res = sellTeamPet(shopState, idx);
    if (res.ok) {
      sfx.play('coin');
      onUpdateShop(res.state);
      setSelection({ kind: 'none' });
    }
  };

  const handleBuySelectedPet = (idx: number) => {
    const res = buyShopPet(shopState, idx);
    if (!res.ok) {
      sfx.play('error');
      onTriggerError(res.message ?? '金币不足！');
      return;
    }
    sfx.play('coin');
    onUpdateShop(res.state);
    setSelection({ kind: 'none' });
  };

  const handleBuySelectedFood = (idx: number) => {
    const res = buyShopFood(shopState, idx);
    if (!res.ok) {
      sfx.play('error');
      onTriggerError(res.message ?? '金币不足！');
      return;
    }
    sfx.play('buff');
    onUpdateShop(res.state);
    setSelection({ kind: 'none' });
  };

  const handleToggleFreeze = (kind: 'pet' | 'food', idx: number) => {
    const res = kind === 'pet' ? toggleFreezePet(shopState, idx) : toggleFreezeFood(shopState, idx);
    if (res.ok) {
      sfx.play('freeze');
      onUpdateShop(res.state);
      setSelection({ kind: 'none' });
    }
  };

  return (
    <div
      className="relative h-full w-full overflow-hidden select-none"
      onClick={(e) => {
        if (e.target === e.currentTarget) setSelection({ kind: 'none' });
      }}
    >
      {/* 1:1 Steam Reference Background: Double Ochre Dirt Roads + Stone Pads + Wooden Signs */}
      <MeadowBackdrop variant="shop" showGuides={showGuides} />

      {/* Top-Left Comic White HUD Badges (Gold, Heart, Trophy, Turn) */}
      <div className="absolute left-[1.6%] top-[2.4%] z-20 flex items-center gap-2 sm:gap-2.5">
        {/* Gold Coin Badge */}
        <div
          className="sap-hud-badge flex h-11 sm:h-13 items-center gap-1.5 rounded-[14px] px-2.5 sm:px-3.5"
          aria-label={`金币 ${shopState.gold}`}
        >
          <svg viewBox="0 0 32 32" className="h-7 w-7 shrink-0" aria-hidden="true">
            <circle cx="16" cy="16" r="13" fill="#F6BC28" stroke="#111111" strokeWidth="2.8" />
            <circle cx="16" cy="16" r="8.5" fill="#FFE066" stroke="#C88712" strokeWidth="1.8" />
            <text x="16" y="21" textAnchor="middle" fill="#A66509" fontSize="13" fontWeight="900">
              $
            </text>
          </svg>
          <span className="sap-stroke-md text-white text-2xl sm:text-[28px] font-black tabular-nums leading-none">
            {shopState.gold}
          </span>
        </div>

        {/* Heart Lives Badge */}
        <div
          className="sap-hud-badge flex h-11 sm:h-13 items-center gap-1.5 rounded-[14px] px-2.5 sm:px-3.5"
          aria-label={`生命 ${shopState.hearts}`}
        >
          <svg viewBox="0 0 34 32" className="h-7 w-7 shrink-0" aria-hidden="true">
            <path
              d="M17 29 C12 25, 3 19, 3 11 C3 6, 7.5 3, 12 4 C14.5 4.5, 16 6.2, 17 8 C18 6.2, 19.5 4.5, 22 4 C26.5 3, 31 6, 31 11 C31 19, 22 25, 17 29 Z"
              fill="#E53535"
              stroke="#111111"
              strokeWidth="2.8"
            />
          </svg>
          <span className="sap-stroke-md text-white text-2xl sm:text-[28px] font-black tabular-nums leading-none">
            {shopState.hearts}
          </span>
        </div>

        {/* Trophy Wins Badge */}
        <div
          className="sap-hud-badge flex h-11 sm:h-13 items-center gap-1.5 rounded-[14px] px-2.5 sm:px-3.5"
          aria-label={`胜场 ${shopState.wins}/${shopState.maxWins}`}
        >
          <svg viewBox="0 0 34 34" className="h-7 w-7 shrink-0" aria-hidden="true">
            <path
              d="M9 6 H25 V15 C25 21, 21 23, 17 23 C13 23, 9 21, 9 15 Z"
              fill="#F8C22A"
              stroke="#111111"
              strokeWidth="2.6"
            />
            <rect x="14.5" y="23" width="5" height="4" fill="#D49412" stroke="#111111" strokeWidth="2" />
            <rect x="10.5" y="27" width="13" height="3.5" rx="1.5" fill="#B5750C" stroke="#111111" strokeWidth="2" />
          </svg>
          <span className="sap-stroke-md text-white text-xl sm:text-[25px] font-black tabular-nums leading-none">
            {shopState.wins}
          </span>
        </div>

        {/* Hourglass Turn Badge */}
        <div
          className="sap-hud-badge flex h-11 sm:h-13 items-center gap-1.5 rounded-[14px] px-2.5 sm:px-3.5"
          aria-label={`回合 ${shopState.turn}`}
        >
          <svg viewBox="0 0 32 34" className="h-7 w-7 shrink-0" aria-hidden="true">
            <rect x="7" y="4" width="18" height="4" rx="1.5" fill="#7D4C25" stroke="#111111" strokeWidth="2.2" />
            <rect x="7" y="26" width="18" height="4" rx="1.5" fill="#7D4C25" stroke="#111111" strokeWidth="2.2" />
            <path d="M9 8 L23 8 L17.5 17 L23 26 L9 26 L14.5 17 Z" fill="#D5F1FF" stroke="#111111" strokeWidth="2.2" />
            <polygon points="11.5,24 20.5,24 16,18.5" fill="#F2B830" />
          </svg>
          <span className="sap-stroke-md text-white text-2xl sm:text-[28px] font-black tabular-nums leading-none">
            {shopState.turn}
          </span>
        </div>
      </div>

      {/* Top-Right Bright-Orange Thick-Black-Border Square Icon Buttons */}
      <div className="absolute right-[1.6%] top-[2.4%] z-20 flex items-center gap-2">
        <button
          type="button"
          aria-label="动物图鉴"
          onClick={() => {
            sfx.play('click');
            setOverlayModal('almanac');
          }}
          className="sap-icon-btn flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-[13px] text-[#111111]"
        >
          <BookOpen className="h-6 w-6 stroke-[2.8]" />
        </button>
        <button
          type="button"
          aria-label="排行榜"
          onClick={() => {
            sfx.play('click');
            setOverlayModal('rank');
          }}
          className="sap-icon-btn flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-[13px] text-[#111111]"
        >
          <Trophy className="h-6 w-6 stroke-[2.8]" />
        </button>
        <button
          type="button"
          aria-label="参数设置"
          onClick={() => {
            sfx.play('click');
            onOpenTuning();
          }}
          className="sap-icon-btn flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-[13px] text-[#111111]"
        >
          <Settings className="h-6 w-6 stroke-[2.8]" />
        </button>
        <button
          type="button"
          aria-label="返回首页菜单"
          onClick={() => {
            sfx.play('click');
            onReturnHome();
          }}
          className="sap-icon-btn flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-[13px] text-[#111111]"
        >
          <Menu className="h-6 w-6 stroke-[3]" />
        </button>
      </div>

      {/* UPPER ROAD: Player 5-Slot Formation */}
      {NORMALIZED_LAYOUT.shop.teamSlotsX.map((nx, idx) => {
        const pet = shopState.team[idx];
        const isSelected = selection.kind === 'team' && selection.index === idx;
        const canReceiveAction =
          (selection.kind === 'team' && selection.index !== idx) ||
          (selection.kind === 'shop_pet' && (!pet || pet.species === shopState.shopPets[selection.index]?.species)) ||
          (selection.kind === 'shop_food' && Boolean(pet));

        return (
          <div
            key={`team-slot-${idx}`}
            className="absolute z-10 flex flex-col items-center"
            style={{
              left: `${nx * 100}%`,
              top: `${NORMALIZED_LAYOUT.shop.teamSlotsY * 100}%`,
              transform: 'translate(-50%, -50%)',
            }}
          >
            {/* Contextual Sell Button (ONLY appears when clicking this pet!) */}
            {isSelected && pet && (
              <div className="animate-sap-pop absolute -top-[74px] z-30 flex items-center gap-1.5 whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => handleSellSelected(idx)}
                  className="rounded-xl border-[3px] border-[#111111] bg-[#E53935] px-3 py-1 shadow-[0_0_0_2.5px_#FFFFFF,0_3px_0_rgba(17,17,17,0.25)] transition-transform hover:scale-105 active:scale-95"
                >
                  <span className="sap-stroke-sm text-white text-sm font-black">出售 +{pet.level}</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => handleTeamSlotClick(idx)}
              aria-label={pet ? `我方槽位 ${idx + 1} ${ANIMAL_CATALOG[pet.species].name} ${pet.atk}/${pet.hp}` : `空阵容槽位 ${idx + 1}`}
              className={`relative flex flex-col items-center justify-center rounded-2xl p-1 transition-transform ${
                isSelected ? '-translate-y-2 scale-105' : 'hover:-translate-y-1'
              } ${canReceiveAction ? 'ring-4 ring-[#FFE156] ring-offset-0' : ''}`}
              style={{ minWidth: petPx, minHeight: petPx }}
            >
              {pet ? (
                <>
                  {/* Level + Exp Pips directly above pet */}
                  <div className="absolute -top-6 left-0 z-20 flex items-end gap-1">
                    <LevelPips level={pet.level} exp={pet.exp} scale={badgeScale * 0.9} />
                    {pet.equip !== 'none' && <EquipSticker equip={pet.equip} scale={badgeScale * 0.85} />}
                  </div>
                  <PetSprite species={pet.species} facing="right" size={petPx} />
                  <div className="-mt-3 z-20">
                    <StatBadges atk={pet.atk} hp={pet.hp} scale={badgeScale} />
                  </div>
                </>
              ) : (
                <span className="sr-only">空槽位</span>
              )}
            </button>
          </div>
        );
      })}

      {/* LOWER ROAD LEFT: 4 Shop Pet Slots */}
      {NORMALIZED_LAYOUT.shop.shopPetSlotsX.map((nx, idx) => {
        const slot = shopState.shopPets[idx];
        const isSelected = selection.kind === 'shop_pet' && selection.index === idx;

        return (
          <div
            key={`shop-pet-${idx}`}
            className="absolute z-10 flex flex-col items-center"
            style={{
              left: `${nx * 100}%`,
              top: `${NORMALIZED_LAYOUT.shop.shopRowY * 100}%`,
              transform: 'translate(-50%, -50%)',
            }}
          >
            {/* Contextual Buy / Freeze Buttons (ONLY visible when selected!) */}
            {isSelected && slot && (
              <div className="animate-sap-pop absolute -top-[74px] z-30 flex items-center gap-1.5 whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => handleBuySelectedPet(idx)}
                  className="rounded-xl border-[3px] border-[#111111] bg-[#46A826] px-3 py-1 shadow-[0_0_0_2.5px_#FFFFFF,0_3px_0_rgba(17,17,17,0.25)] transition-transform hover:scale-105 active:scale-95"
                >
                  <span className="sap-stroke-sm text-white text-sm font-black">购买 {slot.cost}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleFreeze('pet', idx)}
                  className="flex items-center gap-1 rounded-xl border-[3px] border-[#111111] bg-[#46B8F0] px-2.5 py-1 shadow-[0_0_0_2.5px_#FFFFFF,0_3px_0_rgba(17,17,17,0.25)] transition-transform hover:scale-105 active:scale-95"
                >
                  <Snowflake className="h-3.5 w-3.5 text-white stroke-[2.8]" />
                  <span className="sap-stroke-sm text-white text-sm font-black">{slot.frozen ? '解冻' : '冻结'}</span>
                </button>
              </div>
            )}

            {slot && (
              <button
                type="button"
                onClick={() => {
                  sfx.play('click');
                  setSelection(isSelected ? { kind: 'none' } : { kind: 'shop_pet', index: idx });
                }}
                aria-label={`商店宠物 ${ANIMAL_CATALOG[slot.species].name} ${slot.atk}/${slot.hp}${slot.frozen ? ' 已冻结' : ''}`}
                className={`relative flex flex-col items-center justify-center rounded-2xl p-1 transition-transform ${
                  isSelected ? '-translate-y-2 scale-105' : 'hover:-translate-y-1'
                }`}
              >
                {/* Clean White Tier Die (1-6 black pips) */}
                <div className="absolute -top-5 -left-1 z-20">
                  <TierDie tier={slot.tier} scale={badgeScale * 0.95} />
                </div>
                <div className="relative">
                  <PetSprite species={slot.species} facing="right" size={petPx} />
                  {slot.frozen && <IceFreezeOverlay />}
                </div>
                <div className="-mt-3 z-20">
                  <StatBadges atk={slot.atk} hp={slot.hp} scale={badgeScale} />
                </div>
              </button>
            )}
          </div>
        );
      })}

      {/* LOWER ROAD RIGHT: 2 Shop Food Slots */}
      {NORMALIZED_LAYOUT.shop.shopFoodSlotsX.map((nx, idx) => {
        const slot = shopState.shopFoods[idx];
        const isSelected = selection.kind === 'shop_food' && selection.index === idx;

        return (
          <div
            key={`shop-food-${idx}`}
            className="absolute z-10 flex flex-col items-center"
            style={{
              left: `${nx * 100}%`,
              top: `${NORMALIZED_LAYOUT.shop.shopRowY * 100}%`,
              transform: 'translate(-50%, -50%)',
            }}
          >
            {isSelected && slot && (
              <div className="animate-sap-pop absolute -top-[74px] z-30 flex items-center gap-1.5 whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => handleBuySelectedFood(idx)}
                  className="rounded-xl border-[3px] border-[#111111] bg-[#46A826] px-3 py-1 shadow-[0_0_0_2.5px_#FFFFFF,0_3px_0_rgba(17,17,17,0.25)] transition-transform hover:scale-105 active:scale-95"
                >
                  <span className="sap-stroke-sm text-white text-sm font-black">喂食 {slot.cost}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleFreeze('food', idx)}
                  className="flex items-center gap-1 rounded-xl border-[3px] border-[#111111] bg-[#46B8F0] px-2.5 py-1 shadow-[0_0_0_2.5px_#FFFFFF,0_3px_0_rgba(17,17,17,0.25)] transition-transform hover:scale-105 active:scale-95"
                >
                  <Snowflake className="h-3.5 w-3.5 text-white stroke-[2.8]" />
                  <span className="sap-stroke-sm text-white text-sm font-black">{slot.frozen ? '解冻' : '冻结'}</span>
                </button>
              </div>
            )}

            {slot && (
              <button
                type="button"
                onClick={() => {
                  sfx.play('click');
                  setSelection(isSelected ? { kind: 'none' } : { kind: 'shop_food', index: idx });
                }}
                aria-label={`商店食物 ${FOOD_CATALOG[slot.foodId].name}${slot.frozen ? ' 已冻结' : ''}`}
                className={`relative flex flex-col items-center justify-center rounded-2xl p-1 transition-transform ${
                  isSelected ? '-translate-y-2 scale-105' : 'hover:-translate-y-1'
                }`}
              >
                <div className="absolute -top-5 -left-1 z-20">
                  <TierDie tier={slot.tier} scale={badgeScale * 0.95} />
                </div>
                <div className="relative">
                  <FoodSprite foodId={slot.foodId} size={Math.round(petPx * 0.94)} />
                  {slot.frozen && <IceFreezeOverlay />}
                </div>
              </button>
            )}
          </div>
        );
      })}

      {/* Transient Floating Error Text (ONLY shown briefly when triggered — zero persistent noise!) */}
      {transientError && (
        <div
          key={transientError.id}
          role="alert"
          className="animate-sap-float pointer-events-none absolute left-1/2 top-[22%] z-40 whitespace-nowrap"
        >
          <span className="sap-stroke-lg text-[#FF3B30] text-3xl sm:text-4xl font-black tracking-wide">
            {transientError.text}
          </span>
        </div>
      )}

      {/* BOTTOM LEFT: Giant Bright-Orange Refresh + 4-Pip Die Button (landing directly on grass!) */}
      <button
        type="button"
        onClick={handleReroll}
        className="sap-orange-btn absolute bottom-[2.6%] left-[1.8%] z-20 flex h-[12.6%] min-h-[58px] w-[23%] min-w-[148px] max-w-[278px] items-center justify-between rounded-[18px] px-4 sm:px-6 whitespace-nowrap"
      >
        <span className="sap-stroke-md text-white text-2xl sm:text-4xl font-black tracking-wide">刷新</span>
        <svg viewBox="0 0 46 46" className="h-9 w-9 sm:h-12 sm:w-12 shrink-0" aria-hidden="true">
          <rect x="3" y="3" width="40" height="40" rx="9" fill="#8C3806" />
          <circle cx="15" cy="15" r="4.2" fill="#FF7913" />
          <circle cx="31" cy="15" r="4.2" fill="#FF7913" />
          <circle cx="15" cy="31" r="4.2" fill="#FF7913" />
          <circle cx="31" cy="31" r="4.2" fill="#FF7913" />
        </svg>
      </button>

      {/* BOTTOM CENTER: INTENTIONALLY 100% EMPTY GRASS (Zero bars, zero prompts, zero hints!) */}

      {/* BOTTOM RIGHT: Giant Bright-Orange End Turn + Crossed Swords Button */}
      <button
        type="button"
        onClick={() => {
          sfx.play('click');
          onEndTurn();
        }}
        className="sap-orange-btn absolute bottom-[2.6%] right-[1.8%] z-20 flex h-[12.6%] min-h-[58px] w-[26.5%] min-w-[168px] max-w-[325px] items-center justify-between rounded-[18px] px-4 sm:px-6 whitespace-nowrap"
      >
        <span className="sap-stroke-md text-white text-2xl sm:text-4xl font-black tracking-wide">结束回合</span>
        <svg viewBox="0 0 48 48" className="h-9 w-9 sm:h-12 sm:w-12 shrink-0" aria-hidden="true">
          <g stroke="#8C3806" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="10" y1="8" x2="36" y2="34" />
            <line x1="38" y1="8" x2="12" y2="34" />
            <line x1="8" y1="30" x2="18" y2="40" />
            <line x1="40" y1="30" x2="30" y2="40" />
            <line x1="6" y1="42" x2="14" y2="34" />
            <line x1="42" y1="42" x2="34" y2="34" />
          </g>
        </svg>
      </button>

      {/* Light Storybook Modals for Almanac & Leaderboard */}
      {overlayModal !== 'none' && (
        <div
          className="absolute inset-0 z-40 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(20, 48, 22, 0.42)' }}
          role="dialog"
          aria-modal="true"
          aria-label={overlayModal === 'almanac' ? '图鉴' : '排行'}
        >
          <div className="animate-sap-pop flex max-h-[82%] w-full max-w-[680px] flex-col rounded-[24px] border-[4px] border-[#111111] bg-[#FFF8E7] shadow-[0_0_0_4px_#FFFFFF]">
            <div className="flex items-center justify-between border-b-[3px] border-[#111111] bg-[#FF9E2C] px-5 py-3 rounded-t-[20px]">
              <h2 className="sap-stroke-md text-white text-2xl font-black">
                {overlayModal === 'almanac' ? '乌龟包图鉴' : '1+7 淘汰赛实时排行'}
              </h2>
              <button
                type="button"
                aria-label="关闭弹窗"
                onClick={() => setOverlayModal('none')}
                className="flex h-9 w-9 items-center justify-center rounded-xl border-[3px] border-[#111111] bg-[#ECECEC] text-[#111111]"
              >
                <X className="h-5 w-5 stroke-[3]" />
              </button>
            </div>
            {overlayModal === 'almanac' ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 overflow-y-auto p-4">
                {ALMANAC_LIST.map((a) => (
                  <div
                    key={a.id}
                    className="flex flex-col items-center rounded-2xl border-[2.5px] border-[#111111] bg-[#F5ECD7] p-2.5 text-center"
                  >
                    <div className="flex w-full items-center justify-between">
                      <TierDie tier={a.tier} scale={0.72} />
                      <span className="font-black text-xs text-[#2B1C0E]">{a.name}</span>
                    </div>
                    <PetSprite species={a.id} size={58} />
                    <StatBadges atk={a.baseAtk} hp={a.baseHp} scale={0.72} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col gap-2 overflow-y-auto p-4 text-[#2B1C0E]">
                {[
                  { rank: 1, name: 'LILIANGGE (你)', wins: shopState.wins, hearts: shopState.hearts },
                  { rank: 2, name: 'WUMENGJUN', wins: 6, hearts: 4 },
                  { rank: 3, name: '草原大河马', wins: 5, hearts: 5 },
                  { rank: 4, name: '千星驯兽师', wins: 4, hearts: 3 },
                  { rank: 5, name: '小蟋蟀冲锋', wins: 3, hearts: 2 },
                ].map((row) => (
                  <div
                    key={row.rank}
                    className="flex items-center justify-between rounded-xl border-[2.5px] border-[#111111] bg-[#F5ECD7] px-4 py-2 font-black"
                  >
                    <span className="tabular-nums">
                      #{row.rank} {row.name}
                    </span>
                    <span className="tabular-nums text-sm">
                      奖杯 {row.wins} · 生命 {row.hearts}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
