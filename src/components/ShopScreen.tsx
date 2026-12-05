import React, { useState } from 'react';
import { BookOpen, Crown, Home, Menu, Settings, Snowflake, Sparkles, Trophy, X } from 'lucide-react';
import { ANIMAL_CATALOG, FOOD_CATALOG } from '../data/animals';
import { DESIGN_METRICS, GameModeId, PreviewMode, VisualScaleConfig } from '../spec/goldenSpec';
import {
  buyShopFood,
  buyShopPet,
  claimRewardPet,
  rerollShop,
  sellTeamPet,
  ShopState,
  swapOrMergeTeamSlots,
  toggleFreezeFood,
  toggleFreezePet,
} from '../shop/shopLogic';
import { MeadowBackdrop } from './MeadowBackdrop';
import { EquipSticker, FoodSprite, IceFreezeOverlay, LevelPips, PetSprite, StatBadges, TierDie } from './PetSprite';
import { AlmanacModal } from './AlmanacModal';
import { LeaderboardModal } from './LeaderboardModal';
import { SettingsModal } from './SettingsModal';
import { TeamNameModal } from './TeamNameModal';
import { sfx } from '../audio/sfx';

type SelectionTarget =
  | { kind: 'none' }
  | { kind: 'team'; index: number }
  | { kind: 'shop_pet'; index: number }
  | { kind: 'shop_food'; index: number }
  | { kind: 'reward' };

type DragPayload =
  | { kind: 'team'; index: number }
  | { kind: 'shop_pet'; index: number }
  | { kind: 'shop_food'; index: number }
  | { kind: 'reward' };

interface ShopScreenProps {
  gameMode: GameModeId;
  teamName: string;
  hasNamedTeam: boolean;
  shopState: ShopState;
  onUpdateShop: (next: ShopState) => void;
  visualScale: VisualScaleConfig;
  speedMultiplier: 1 | 2 | 3;
  onChangeSpeed: (sp: 1 | 2 | 3) => void;
  previewMode: PreviewMode;
  showGuides: boolean;
  onConfirmTeamNameAndBattle: (name: string) => void;
  onEndTurn: () => void;
  onReturnHome: () => void;
  transientError: { id: number; text: string } | null;
  onTriggerError: (msg: string) => void;
}

export const ShopScreen: React.FC<ShopScreenProps> = ({
  gameMode,
  teamName,
  hasNamedTeam,
  shopState,
  onUpdateShop,
  visualScale,
  speedMultiplier,
  onChangeSpeed,
  previewMode,
  showGuides,
  onConfirmTeamNameAndBattle,
  onEndTurn,
  onReturnHome,
  transientError,
  onTriggerError,
}) => {
  const [selection, setSelection] = useState<SelectionTarget>({ kind: 'none' });
  const [dragPayload, setDragPayload] = useState<DragPayload | null>(null);
  const [dragOverTeamIdx, setDragOverTeamIdx] = useState<number | null>(null);
  const [overlayModal, setOverlayModal] = useState<'none' | 'almanac' | 'rank' | 'settings' | 'naming'>('none');
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);

  const isNative = previewMode === 'native';
  const metrics = DESIGN_METRICS.shop;
  const petPx = Math.round(metrics.petBasePx * visualScale.petScale);
  const foodPx = Math.round(metrics.foodBasePx * visualScale.petScale);
  const badgeScale = visualScale.badgeScale;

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

    if (selection.kind === 'team' && selection.index !== idx) {
      const res = swapOrMergeTeamSlots(shopState, selection.index, idx);
      if (res.ok) {
        sfx.play('hop');
        onUpdateShop(res.state);
        setSelection({ kind: 'none' });
        return;
      }
    }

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

    if (selection.kind === 'reward') {
      const res = claimRewardPet(shopState, idx);
      if (res.ok) {
        sfx.play('buff');
        onUpdateShop(res.state);
        setSelection({ kind: 'none' });
        return;
      } else {
        sfx.play('error');
        onTriggerError(res.message ?? '无法放置');
        return;
      }
    }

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

  const handleDropOnTeamSlot = (targetIdx: number) => {
    setDragOverTeamIdx(null);
    if (!dragPayload) return;
    if (dragPayload.kind === 'team') {
      const res = swapOrMergeTeamSlots(shopState, dragPayload.index, targetIdx);
      if (res.ok) {
        sfx.play('hop');
        onUpdateShop(res.state);
      }
    } else if (dragPayload.kind === 'shop_pet') {
      const res = buyShopPet(shopState, dragPayload.index, targetIdx);
      if (res.ok) {
        sfx.play('coin');
        onUpdateShop(res.state);
      } else {
        sfx.play('error');
        onTriggerError(res.message ?? '无法购买');
      }
    } else if (dragPayload.kind === 'shop_food') {
      const res = buyShopFood(shopState, dragPayload.index, targetIdx);
      if (res.ok) {
        sfx.play('buff');
        onUpdateShop(res.state);
      } else {
        sfx.play('error');
        onTriggerError(res.message ?? '无法投喂');
      }
    } else if (dragPayload.kind === 'reward') {
      const res = claimRewardPet(shopState, targetIdx);
      if (res.ok) {
        sfx.play('buff');
        onUpdateShop(res.state);
      } else {
        sfx.play('error');
        onTriggerError(res.message ?? '无法领取');
      }
    }
    setDragPayload(null);
    setSelection({ kind: 'none' });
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

  const handleClaimReward = () => {
    const res = claimRewardPet(shopState);
    if (!res.ok) {
      sfx.play('error');
      onTriggerError(res.message ?? '阵容已满！');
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

  const handleEndTurnClick = () => {
    sfx.play('click');
    setSelection({ kind: 'none' });
    if (!hasNamedTeam) {
      setOverlayModal('naming');
      return;
    }
    onEndTurn();
  };

  // Resolve bottom-center contextual action bar content (strictly EMPTY GRASS when unselected!)
  const selectedTeamPet = selection.kind === 'team' ? shopState.team[selection.index] : null;
  const selectedShopPet = selection.kind === 'shop_pet' ? shopState.shopPets[selection.index] : null;
  const selectedShopFood = selection.kind === 'shop_food' ? shopState.shopFoods[selection.index] : null;
  const selectedReward = selection.kind === 'reward' ? shopState.rewardSlot : null;

  return (
    <div
      className="sap-stage-light relative h-full w-full overflow-hidden select-none"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          setSelection({ kind: 'none' });
          setMenuOpen(false);
          setConfirmExit(false);
        }
      }}
    >
      {/* Unified 1280x720 Double Organic Ochre Dirt Roads + Stone Pads + Wooden Signs */}
      <MeadowBackdrop
        variant="shop"
        previewMode={previewMode}
        showGuides={showGuides}
        showRewardPad={Boolean(shopState.rewardSlot)}
      />

      {/* Top-Left Comic White HUD Badges (Gold, Heart, Trophy/Rank, Turn) */}
      <div
        className="absolute z-20 flex items-center"
        style={{
          left: `${metrics.hudTopLeft.nx * 100}%`,
          top: `${metrics.hudTopLeft.ny * 100}%`,
          gap: `${metrics.hudTopLeft.gapPx}px`,
        }}
      >
        <div
          className="sap-hud-badge flex items-center gap-2 rounded-[14px] px-3.5"
          style={{ height: `${metrics.hudTopLeft.badgeH}px`, minWidth: `${metrics.hudTopLeft.badgeW}px` }}
          aria-label={`金币 ${shopState.gold}`}
        >
          <svg viewBox="0 0 32 32" className="h-7 w-7 shrink-0" aria-hidden="true">
            <circle cx="16" cy="16" r="13" fill="#F6BC28" stroke="#111111" strokeWidth="2.8" />
            <circle cx="16" cy="16" r="8.5" fill="#FFE066" stroke="#C88712" strokeWidth="1.8" />
            <text x="16" y="21" textAnchor="middle" fill="#A66509" fontSize="13" fontWeight="900">
              $
            </text>
          </svg>
          <span className="sap-stroke-num text-white text-[26px] font-black tabular-nums leading-none">
            {shopState.gold}
          </span>
        </div>

        <div
          className="sap-hud-badge flex items-center gap-2 rounded-[14px] px-3.5"
          style={{ height: `${metrics.hudTopLeft.badgeH}px`, minWidth: `${metrics.hudTopLeft.badgeW}px` }}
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
          <span className="sap-stroke-num text-white text-[26px] font-black tabular-nums leading-none">
            {shopState.hearts}
          </span>
        </div>

        {gameMode === 'arena' ? (
          <div
            className="sap-hud-badge flex items-center gap-2 rounded-[14px] px-3.5"
            style={{ height: `${metrics.hudTopLeft.badgeH}px`, minWidth: `${metrics.hudTopLeft.badgeW + 18}px` }}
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
            <span className="sap-stroke-num text-white text-[24px] font-black tabular-nums leading-none">
              {shopState.wins}/{shopState.maxWins}
            </span>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              sfx.play('click');
              setOverlayModal('rank');
            }}
            className="sap-hud-badge flex items-center gap-2 rounded-[14px] px-3.5 transition-transform hover:scale-[1.03] active:scale-95"
            style={{ height: `${metrics.hudTopLeft.badgeH}px`, minWidth: `${metrics.hudTopLeft.badgeW + 24}px` }}
            aria-label="八席排名 #2 存活 6/8"
          >
            <Crown className="h-6 w-6 text-[#E09A0B] stroke-[2.8] shrink-0" />
            <span className="sap-stroke-num text-white text-[24px] font-black tabular-nums leading-none">#2</span>
            <span className="text-xs font-black text-[#4B3620] tabular-nums">6/8</span>
          </button>
        )}

        <div
          className="sap-hud-badge flex items-center gap-2 rounded-[14px] px-3.5"
          style={{ height: `${metrics.hudTopLeft.badgeH}px`, minWidth: `${metrics.hudTopLeft.badgeW}px` }}
          aria-label={`回合 ${shopState.turn}`}
        >
          <svg viewBox="0 0 32 34" className="h-7 w-7 shrink-0" aria-hidden="true">
            <rect x="7" y="4" width="18" height="4" rx="1.5" fill="#7D4C25" stroke="#111111" strokeWidth="2.2" />
            <rect x="7" y="26" width="18" height="4" rx="1.5" fill="#7D4C25" stroke="#111111" strokeWidth="2.2" />
            <path d="M9 8 L23 8 L17.5 17 L23 26 L9 26 L14.5 17 Z" fill="#D5F1FF" stroke="#111111" strokeWidth="2.2" />
            <polygon points="11.5,24 20.5,24 16,18.5" fill="#F2B830" />
          </svg>
          <span className="sap-stroke-num text-white text-[26px] font-black tabular-nums leading-none">
            {shopState.turn}
          </span>
        </div>
      </div>

      {/* Top-Right Bright-Orange Thick-Black-Border Square Icon Buttons */}
      <div
        className="absolute z-20 flex items-center"
        style={{
          right: `${(1 - metrics.hudTopRight.nx) * 100}%`,
          top: `${metrics.hudTopRight.ny * 100}%`,
          gap: `${metrics.hudTopRight.gapPx}px`,
        }}
      >
        {[
          { label: '动物图鉴', icon: BookOpen, onClick: () => setOverlayModal('almanac') },
          { label: '八席排行', icon: Trophy, onClick: () => setOverlayModal('rank') },
          { label: '游戏设置', icon: Settings, onClick: () => setOverlayModal('settings') },
          {
            label: '局内菜单',
            icon: Menu,
            onClick: () => {
              setConfirmExit(false);
              setMenuOpen((v) => !v);
            },
          },
        ].map((btn) => {
          const Icon = btn.icon;
          return (
            <button
              key={btn.label}
              type="button"
              aria-label={btn.label}
              onClick={() => {
                sfx.play('click');
                btn.onClick();
              }}
              className="sap-icon-btn flex items-center justify-center rounded-[13px] text-[#111111]"
              style={{ width: `${metrics.hudTopRight.iconPx}px`, height: `${metrics.hudTopRight.iconPx}px` }}
            >
              <Icon className="h-6 w-6 stroke-[2.8]" />
            </button>
          );
        })}
      </div>

      {/* Compact In-Shop Menu Popover with Safe Exit Confirmation */}
      {menuOpen && (
        <div
          className={`sap-cream-panel animate-sap-pop absolute right-[1.6%] top-[11%] z-30 flex w-[230px] flex-col gap-2 rounded-2xl border-[3.5px] border-[#111111] p-3 ${
            isNative ? 'shadow-[0_8px_0_rgba(17,17,17,0.28)]' : 'shadow-[0_0_0_3px_#FFFFFF]'
          }`}
        >
          <div className="flex items-center justify-between border-b-2 border-[#DFD2B8] pb-1.5">
            <span className="text-xs font-black text-[#4A2F14]">{teamName}</span>
            <button
              type="button"
              aria-label="关闭菜单"
              onClick={() => setMenuOpen(false)}
              className="rounded-md p-0.5 text-[#3B2611] hover:bg-[#EFE2C6]"
            >
              <X className="h-4 w-4 stroke-[3]" />
            </button>
          </div>
          {!confirmExit ? (
            <button
              type="button"
              onClick={() => {
                sfx.play('click');
                setConfirmExit(true);
              }}
              className="flex items-center justify-center gap-1.5 rounded-xl border-[2.5px] border-[#111111] bg-[#F4F4F1] py-2 text-sm font-black text-[#111111] hover:bg-white"
            >
              <Home className="h-4 w-4 stroke-[2.8]" />
              返回大厅
            </button>
          ) : (
            <div className="space-y-2 rounded-xl border-[2.5px] border-[#E53535] bg-[#FFF0EE] p-2.5 text-center">
              <div className="text-xs font-black text-[#8B1A1A]">确认放弃本局并返回大厅？</div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    sfx.play('click');
                    setConfirmExit(false);
                  }}
                  className="rounded-lg border-2 border-[#111111] bg-[#F4F4F1] py-1 text-xs font-black text-[#111111]"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sfx.play('click');
                    setMenuOpen(false);
                    setConfirmExit(false);
                    onReturnHome();
                  }}
                  className="rounded-lg border-2 border-[#111111] bg-[#E53535] py-1 text-xs font-black text-white"
                >
                  确认退出
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* UPPER ROAD: Player 5-Slot Formation (Click + Drag-and-Drop!) */}
      {metrics.teamSlotsX.map((nx, idx) => {
        const pet = shopState.team[idx];
        const isSelected = selection.kind === 'team' && selection.index === idx;
        const canReceiveAction =
          dragOverTeamIdx === idx ||
          (selection.kind === 'team' && selection.index !== idx) ||
          (selection.kind === 'shop_pet' && (!pet || pet.species === shopState.shopPets[selection.index]?.species)) ||
          (selection.kind === 'reward' && (!pet || pet.species === shopState.rewardSlot?.species)) ||
          (selection.kind === 'shop_food' && Boolean(pet));

        return (
          <div
            key={`team-slot-${idx}`}
            className="absolute z-10 flex flex-col items-center"
            style={{
              left: `${nx * 100}%`,
              top: `${metrics.teamSlotsY * 100}%`,
              transform: 'translate(-50%, -50%)',
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOverTeamIdx(idx);
            }}
            onDragLeave={() => setDragOverTeamIdx((cur) => (cur === idx ? null : cur))}
            onDrop={(e) => {
              e.preventDefault();
              handleDropOnTeamSlot(idx);
            }}
          >
            <button
              type="button"
              draggable={Boolean(pet)}
              onDragStart={() => {
                if (pet) setDragPayload({ kind: 'team', index: idx });
              }}
              onDragEnd={() => {
                setDragPayload(null);
                setDragOverTeamIdx(null);
              }}
              onClick={() => handleTeamSlotClick(idx)}
              aria-label={pet ? `我方槽位 ${idx + 1} ${ANIMAL_CATALOG[pet.species].name} ${pet.atk}/${pet.hp}` : `空阵容槽位 ${idx + 1}`}
              className={`relative flex flex-col items-center justify-center rounded-2xl p-1 transition-transform ${
                isSelected ? '-translate-y-2 scale-105' : 'hover:-translate-y-1'
              } ${canReceiveAction ? 'ring-4 ring-[#FFE156] ring-offset-0' : ''}`}
              style={{ minWidth: petPx, minHeight: petPx }}
            >
              {pet ? (
                <>
                  <div className="absolute -top-6 left-0 z-20 flex items-end gap-1">
                    <LevelPips level={pet.level} exp={pet.exp} scale={badgeScale * 0.9} />
                    {pet.equip !== 'none' && <EquipSticker equip={pet.equip} scale={badgeScale * 0.85} />}
                  </div>
                  <PetSprite species={pet.species} facing="right" size={petPx} previewMode={previewMode} />
                  <div className="-mt-3 z-20">
                    <StatBadges atk={pet.atk} hp={pet.hp} scale={badgeScale} previewMode={previewMode} />
                  </div>
                </>
              ) : (
                <span className="sr-only">空槽位</span>
              )}
            </button>
          </div>
        );
      })}

      {/* LOWER ROAD LEFT: Up to 5 Shop Pet Slots (No pet-head floating buttons — actions live in bottom-center!) */}
      {metrics.shopPetSlotsX.map((nx, idx) => {
        const slot = shopState.shopPets[idx];
        const isSelected = selection.kind === 'shop_pet' && selection.index === idx;

        return (
          <div
            key={`shop-pet-${idx}`}
            className="absolute z-10 flex flex-col items-center"
            style={{
              left: `${nx * 100}%`,
              top: `${metrics.shopRowY * 100}%`,
              transform: 'translate(-50%, -50%)',
            }}
          >
            {slot && (
              <button
                type="button"
                draggable
                onDragStart={() => setDragPayload({ kind: 'shop_pet', index: idx })}
                onDragEnd={() => {
                  setDragPayload(null);
                  setDragOverTeamIdx(null);
                }}
                onClick={() => {
                  sfx.play('click');
                  setSelection(isSelected ? { kind: 'none' } : { kind: 'shop_pet', index: idx });
                }}
                aria-label={`商店宠物 ${ANIMAL_CATALOG[slot.species].name} ${slot.atk}/${slot.hp}${slot.frozen ? ' 已冻结' : ''}`}
                className={`relative flex flex-col items-center justify-center rounded-2xl p-1 transition-transform ${
                  isSelected ? '-translate-y-2 scale-105 ring-4 ring-[#FFE156]' : 'hover:-translate-y-1'
                }`}
              >
                <div className="absolute -top-5 -left-1 z-20">
                  <TierDie tier={slot.tier} scale={badgeScale * 0.92} previewMode={previewMode} />
                </div>
                <div className="relative">
                  <PetSprite species={slot.species} facing="right" size={petPx - 4} previewMode={previewMode} />
                  {slot.frozen && <IceFreezeOverlay />}
                </div>
                <div className="-mt-3 z-20">
                  <StatBadges atk={slot.atk} hp={slot.hp} scale={badgeScale * 0.96} previewMode={previewMode} />
                </div>
              </button>
            )}
          </div>
        );
      })}

      {/* LOWER ROAD RIGHT: 2 Shop Food Slots */}
      {metrics.shopFoodSlotsX.map((nx, idx) => {
        const slot = shopState.shopFoods[idx];
        const isSelected = selection.kind === 'shop_food' && selection.index === idx;

        return (
          <div
            key={`shop-food-${idx}`}
            className="absolute z-10 flex flex-col items-center"
            style={{
              left: `${nx * 100}%`,
              top: `${metrics.shopRowY * 100}%`,
              transform: 'translate(-50%, -50%)',
            }}
          >
            {slot && (
              <button
                type="button"
                draggable
                onDragStart={() => setDragPayload({ kind: 'shop_food', index: idx })}
                onDragEnd={() => {
                  setDragPayload(null);
                  setDragOverTeamIdx(null);
                }}
                onClick={() => {
                  sfx.play('click');
                  setSelection(isSelected ? { kind: 'none' } : { kind: 'shop_food', index: idx });
                }}
                aria-label={`商店食物 ${FOOD_CATALOG[slot.foodId].name}${slot.frozen ? ' 已冻结' : ''}`}
                className={`relative flex flex-col items-center justify-center rounded-2xl p-1 transition-transform ${
                  isSelected ? '-translate-y-2 scale-105 ring-4 ring-[#FFE156]' : 'hover:-translate-y-1'
                }`}
              >
                <div className="absolute -top-5 -left-1 z-20">
                  <TierDie tier={slot.tier} scale={badgeScale * 0.92} previewMode={previewMode} />
                </div>
                <div className="relative">
                  <FoodSprite foodId={slot.foodId} size={foodPx} previewMode={previewMode} />
                  {slot.frozen && <IceFreezeOverlay />}
                </div>
              </button>
            )}
          </div>
        );
      })}

      {/* OPTIONAL UPGRADE REWARD SLOT (appears after level-up merge) */}
      {shopState.rewardSlot && (
        <div
          className="absolute z-10 flex flex-col items-center"
          style={{
            left: `${metrics.shopRewardSlotX * 100}%`,
            top: `${metrics.shopRowY * 100}%`,
            transform: 'translate(-50%, -50%)',
          }}
        >
          <button
            type="button"
            draggable
            onDragStart={() => setDragPayload({ kind: 'reward' })}
            onDragEnd={() => {
              setDragPayload(null);
              setDragOverTeamIdx(null);
            }}
            onClick={() => {
              sfx.play('click');
              setSelection(selection.kind === 'reward' ? { kind: 'none' } : { kind: 'reward' });
            }}
            aria-label={`升星奖励 ${ANIMAL_CATALOG[shopState.rewardSlot.species].name}`}
            className={`relative flex flex-col items-center justify-center rounded-2xl p-1 transition-transform ${
              selection.kind === 'reward' ? '-translate-y-2 scale-105 ring-4 ring-[#FFE156]' : 'hover:-translate-y-1'
            }`}
          >
            <div className="absolute -top-6 z-20 flex items-center gap-0.5 rounded-lg border-2 border-[#111111] bg-[#FFD23F] px-1.5 py-0.5 text-[11px] font-black text-[#26170B]">
              <Sparkles className="h-3 w-3" />
              免费奖励
            </div>
            <PetSprite species={shopState.rewardSlot.species} facing="right" size={petPx - 4} previewMode={previewMode} />
            <div className="-mt-3 z-20">
              <StatBadges
                atk={shopState.rewardSlot.atk}
                hp={shopState.rewardSlot.hp}
                scale={badgeScale * 0.96}
                previewMode={previewMode}
              />
            </div>
          </button>
        </div>
      )}

      {/* Transient Floating Error Text */}
      {transientError && (
        <div
          key={transientError.id}
          role="alert"
          className="animate-sap-float pointer-events-none absolute left-1/2 top-[22%] z-40 whitespace-nowrap"
        >
          <span className="sap-stroke-lg text-[#FF3B30] text-4xl font-black tracking-wide">
            {transientError.text}
          </span>
        </div>
      )}

      {/* BOTTOM LEFT: Giant Bright-Orange Refresh + 4-Pip Die Button */}
      <button
        type="button"
        onClick={handleReroll}
        className="sap-orange-btn absolute z-20 flex items-center justify-between rounded-[18px] px-6 whitespace-nowrap"
        style={{
          left: `${metrics.bottomLeftReroll.nx * 100}%`,
          top: `${metrics.bottomLeftReroll.ny * 100}%`,
          width: `${metrics.bottomLeftReroll.nw * 100}%`,
          height: `${metrics.bottomLeftReroll.nh * 100}%`,
        }}
      >
        <span className="sap-stroke-md text-white text-[34px] font-black">刷新</span>
        <svg viewBox="0 0 46 46" className="h-12 w-12 shrink-0" aria-hidden="true">
          <rect x="3" y="3" width="40" height="40" rx="9" fill="#8C3806" />
          <circle cx="15" cy="15" r="4.2" fill="#FF7C18" />
          <circle cx="31" cy="15" r="4.2" fill="#FF7C18" />
          <circle cx="15" cy="31" r="4.2" fill="#FF7C18" />
          <circle cx="31" cy="31" r="4.2" fill="#FF7C18" />
        </svg>
      </button>

      {/* BOTTOM CENTER: 100% EMPTY GRASS WHEN UNSELECTED; CONTEXTUAL ACTION BAR ONLY WHEN AN ITEM IS SELECTED! */}
      {selection.kind !== 'none' && (
        <div
          data-testid="shop-bottom-context-bar"
          className="animate-sap-pop absolute z-20 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center gap-3"
          style={{
            left: `${metrics.bottomCenterContextZone.nx * 100}%`,
            top: `${metrics.bottomCenterContextZone.ny * 100}%`,
            width: `${metrics.bottomCenterContextZone.nw * 100}%`,
            height: `${metrics.bottomCenterContextZone.nh * 100}%`,
          }}
        >
          {selectedTeamPet && selection.kind === 'team' && (
            <>
              <div className="sap-hud-badge flex h-14 items-center gap-2 rounded-2xl px-4">
                <span className="text-base font-black text-[#26170B]">
                  {ANIMAL_CATALOG[selectedTeamPet.species].name}
                </span>
                <span className="text-xs font-bold text-[#6E563B]">
                  {ANIMAL_CATALOG[selectedTeamPet.species].abilityTag}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleSellSelected(selection.index)}
                className="flex h-14 items-center justify-center gap-1.5 rounded-2xl border-[3.5px] border-[#111111] bg-[#E53935] px-6 shadow-[inset_0_-4px_0_#A61F1C] transition-transform hover:scale-[1.03] active:scale-95 whitespace-nowrap"
              >
                <span className="sap-stroke-md text-white text-xl font-black">出售 +{selectedTeamPet.level} 金币</span>
              </button>
            </>
          )}

          {selectedShopPet && selection.kind === 'shop_pet' && (
            <>
              <button
                type="button"
                onClick={() => handleBuySelectedPet(selection.index)}
                className="flex h-14 items-center justify-center gap-1.5 rounded-2xl border-[3.5px] border-[#111111] bg-[#46A826] px-6 shadow-[inset_0_-4px_0_#2C7514] transition-transform hover:scale-[1.03] active:scale-95 whitespace-nowrap"
              >
                <span className="sap-stroke-md text-white text-xl font-black">
                  购买 {ANIMAL_CATALOG[selectedShopPet.species].name} ({selectedShopPet.cost}金币)
                </span>
              </button>
              <button
                type="button"
                onClick={() => handleToggleFreeze('pet', selection.index)}
                className="flex h-14 items-center justify-center gap-1.5 rounded-2xl border-[3.5px] border-[#111111] bg-[#3DAEE8] px-5 shadow-[inset_0_-4px_0_#207CB0] transition-transform hover:scale-[1.03] active:scale-95 whitespace-nowrap"
              >
                <Snowflake className="h-5 w-5 text-white stroke-[2.8]" />
                <span className="sap-stroke-md text-white text-xl font-black">
                  {selectedShopPet.frozen ? '解冻' : '冻结'}
                </span>
              </button>
            </>
          )}

          {selectedShopFood && selection.kind === 'shop_food' && (
            <>
              <button
                type="button"
                onClick={() => handleBuySelectedFood(selection.index)}
                className="flex h-14 items-center justify-center gap-1.5 rounded-2xl border-[3.5px] border-[#111111] bg-[#46A826] px-6 shadow-[inset_0_-4px_0_#2C7514] transition-transform hover:scale-[1.03] active:scale-95 whitespace-nowrap"
              >
                <span className="sap-stroke-md text-white text-xl font-black">
                  投喂 {FOOD_CATALOG[selectedShopFood.foodId].name} ({selectedShopFood.cost}金币)
                </span>
              </button>
              <button
                type="button"
                onClick={() => handleToggleFreeze('food', selection.index)}
                className="flex h-14 items-center justify-center gap-1.5 rounded-2xl border-[3.5px] border-[#111111] bg-[#3DAEE8] px-5 shadow-[inset_0_-4px_0_#207CB0] transition-transform hover:scale-[1.03] active:scale-95 whitespace-nowrap"
              >
                <Snowflake className="h-5 w-5 text-white stroke-[2.8]" />
                <span className="sap-stroke-md text-white text-xl font-black">
                  {selectedShopFood.frozen ? '解冻' : '冻结'}
                </span>
              </button>
            </>
          )}

          {selectedReward && selection.kind === 'reward' && (
            <button
              type="button"
              onClick={handleClaimReward}
              className="flex h-14 items-center justify-center gap-2 rounded-2xl border-[3.5px] border-[#111111] bg-[#FFB81C] px-7 shadow-[inset_0_-4px_0_#C98408] transition-transform hover:scale-[1.03] active:scale-95 whitespace-nowrap"
            >
              <Sparkles className="h-5 w-5 text-[#5A2C00] stroke-[2.8]" />
              <span className="sap-stroke-md text-white text-xl font-black">
                免费领取 {ANIMAL_CATALOG[selectedReward.species].name}
              </span>
            </button>
          )}
        </div>
      )}

      {/* BOTTOM RIGHT: Giant Bright-Orange End Turn + Crossed Swords Button */}
      <button
        type="button"
        data-testid="shop-end-turn-btn"
        onClick={handleEndTurnClick}
        className="sap-orange-btn absolute z-20 flex items-center justify-between rounded-[18px] px-6 whitespace-nowrap"
        style={{
          left: `${metrics.bottomRightEndTurn.nx * 100}%`,
          top: `${metrics.bottomRightEndTurn.ny * 100}%`,
          width: `${metrics.bottomRightEndTurn.nw * 100}%`,
          height: `${metrics.bottomRightEndTurn.nh * 100}%`,
        }}
      >
        <span className="sap-stroke-md text-white text-[34px] font-black">结束回合</span>
        <svg viewBox="0 0 48 48" className="h-12 w-12 shrink-0" aria-hidden="true">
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

      {/* Shared Official Modals: Almanac, 8-Seat Leaderboard, Minimal Settings, First-Battle Team Naming */}
      <AlmanacModal open={overlayModal === 'almanac'} previewMode={previewMode} onClose={() => setOverlayModal('none')} />
      <LeaderboardModal
        open={overlayModal === 'rank'}
        playerName={teamName}
        playerWins={shopState.wins}
        playerHearts={shopState.hearts}
        previewMode={previewMode}
        onClose={() => setOverlayModal('none')}
      />
      <SettingsModal
        open={overlayModal === 'settings'}
        speedMultiplier={speedMultiplier}
        previewMode={previewMode}
        onChangeSpeed={onChangeSpeed}
        onClose={() => setOverlayModal('none')}
      />
      <TeamNameModal
        open={overlayModal === 'naming'}
        previewMode={previewMode}
        onCancel={() => setOverlayModal('none')}
        onConfirm={(chosenName) => {
          setOverlayModal('none');
          onConfirmTeamNameAndBattle(chosenName);
        }}
      />
    </div>
  );
};
