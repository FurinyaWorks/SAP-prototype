import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpen, Crown, Home, Settings, Snowflake, Sparkles, Trophy } from 'lucide-react';
import { ANIMAL_CATALOG, EQUIP_CATALOG, FOOD_CATALOG, formatAnimalSkillDesc } from '../data/animals';
import {
  DESIGN_METRICS,
  GameModeId,
  LOGICAL_CANVAS,
  PreviewMode,
  resolveShopDetailTarget,
  ShopDetailTarget,
  VisualScaleConfig,
} from '../spec/goldenSpec';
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

type SelectionTarget = ShopDetailTarget;

type DragPayload =
  | { kind: 'team'; index: number }
  | { kind: 'shop_pet'; index: number }
  | { kind: 'reward' };

interface FoodDragState {
  foodIndex: number;
  wasSelectedBeforeDown: boolean;
  startClientX: number;
  startClientY: number;
  originX: number;
  originY: number;
  cursorX: number;
  cursorY: number;
  isDragging: boolean;
  hoveredAllyIdx: number | null;
}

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

const PARABOLIC_DOT_COUNT = 10;
const AIM_HOVER_SCALE = 1.14;
const ALLY_SNAP_RADIUS_PX = 64;

function computeParabolicDots(x0: number, y0: number, x1: number, y1: number, count = PARABOLIC_DOT_COUNT) {
  const cx = (x0 + x1) * 0.5;
  const dist = Math.hypot(x1 - x0, y1 - y0);
  const arcLift = Math.min(130, Math.max(54, dist * 0.34));
  const cy = Math.min(y0, y1) - arcLift;
  const dots: Array<{ x: number; y: number; r: number }> = [];
  for (let i = 1; i <= count; i++) {
    const t = i / (count + 1);
    const inv = 1 - t;
    const x = inv * inv * x0 + 2 * inv * t * cx + t * t * x1;
    const y = inv * inv * y0 + 2 * inv * t * cy + t * t * y1;
    const r = 5.2 + Math.sin(t * Math.PI) * 1.4;
    dots.push({ x, y, r });
  }
  return dots;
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
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [selection, setSelection] = useState<SelectionTarget>({ kind: 'none' });
  const [hoveredTarget, setHoveredTarget] = useState<SelectionTarget>({ kind: 'none' });
  const [dragPayload, setDragPayload] = useState<DragPayload | null>(null);
  const [dragOverTeamIdx, setDragOverTeamIdx] = useState<number | null>(null);
  const [foodDrag, setFoodDrag] = useState<FoodDragState | null>(null);
  const [hoverTeamIdxForAim, setHoverTeamIdxForAim] = useState<number | null>(null);
  const [overlayModal, setOverlayModal] = useState<'none' | 'almanac' | 'rank' | 'settings' | 'naming'>('none');
  const [confirmExit, setConfirmExit] = useState(false);

  const isNative = previewMode === 'native';
  const metrics = DESIGN_METRICS.shop;
  const petPx = Math.round(metrics.petBasePx * visualScale.petScale);
  const foodPx = Math.round(metrics.foodBasePx * visualScale.petScale);
  const badgeScale = visualScale.badgeScale;

  const clearAimingFeedback = useCallback(() => {
    setFoodDrag(null);
    setHoverTeamIdxForAim(null);
    setDragPayload(null);
    setDragOverTeamIdx(null);
    setHoveredTarget({ kind: 'none' });
  }, []);

  // Clean up aiming feedback on modal open or unmount/page transition
  useEffect(() => {
    if (overlayModal !== 'none') {
      clearAimingFeedback();
    }
  }, [overlayModal, clearAimingFeedback]);

  useEffect(() => {
    return () => {
      clearAimingFeedback();
    };
  }, [clearAimingFeedback]);

  const toLogicalPoint = useCallback((clientX: number, clientY: number): { x: number; y: number } | null => {
    const el = stageRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: ((clientX - rect.left) / rect.width) * LOGICAL_CANVAS.width,
      y: ((clientY - rect.top) / rect.height) * LOGICAL_CANVAS.height,
    };
  }, []);

  const findHoveredValidAlly = useCallback(
    (lx: number, ly: number): number | null => {
      let bestIdx: number | null = null;
      let bestDist = ALLY_SNAP_RADIUS_PX;
      for (let i = 0; i < metrics.teamSlotsX.length; i++) {
        if (!shopState.team[i]) continue;
        const ax = metrics.teamSlotsX[i] * LOGICAL_CANVAS.width;
        const ay = metrics.teamSlotsY * LOGICAL_CANVAS.height;
        const d = Math.hypot(lx - ax, ly - ay);
        if (d <= bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      return bestIdx;
    },
    [metrics.teamSlotsX, metrics.teamSlotsY, shopState.team]
  );

  // Global pointer tracking during single-target food drag (food stays anchored on its stone pad!)
  useEffect(() => {
    if (!foodDrag) return;

    const handlePointerMove = (e: PointerEvent) => {
      const pt = toLogicalPoint(e.clientX, e.clientY);
      if (!pt) return;
      const movedEnough =
        foodDrag.isDragging || Math.hypot(e.clientX - foodDrag.startClientX, e.clientY - foodDrag.startClientY) > 6;
      const hoveredAllyIdx = movedEnough ? findHoveredValidAlly(pt.x, pt.y) : null;
      setFoodDrag((prev) =>
        prev
          ? {
              ...prev,
              isDragging: movedEnough,
              cursorX: pt.x,
              cursorY: pt.y,
              hoveredAllyIdx,
            }
          : null
      );
    };

    const handlePointerUp = (e: PointerEvent) => {
      const pt = toLogicalPoint(e.clientX, e.clientY);
      const movedEnough =
        foodDrag.isDragging || Math.hypot(e.clientX - foodDrag.startClientX, e.clientY - foodDrag.startClientY) > 6;
      const dropAllyIdx = movedEnough && pt ? findHoveredValidAlly(pt.x, pt.y) : null;
      const fIdx = foodDrag.foodIndex;

      setFoodDrag(null);
      setHoverTeamIdxForAim(null);

      if (movedEnough) {
        if (dropAllyIdx !== null) {
          const res = buyShopFood(shopState, fIdx, dropAllyIdx);
          if (res.ok) {
            sfx.play('buff');
            onUpdateShop(res.state);
            setSelection({ kind: 'none' });
          } else {
            sfx.play('error');
            onTriggerError(res.message ?? '无法投喂');
          }
        }
        // Invalid drop or release on grass cancels feeding cleanly
        return;
      }

      // Non-drag click: keep selected if newly clicked; deselect ONLY if already selected before pointerdown!
      sfx.play('click');
      if (foodDrag.wasSelectedBeforeDown) {
        setSelection({ kind: 'none' });
      } else {
        setSelection({ kind: 'shop_food', index: fIdx });
      }
    };

    const handleCancel = () => {
      setFoodDrag(null);
      setHoverTeamIdxForAim(null);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleCancel();
        setHoveredTarget({ kind: 'none' });
        setSelection({ kind: 'none' });
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handleCancel);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handleCancel);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [foodDrag, toLogicalPoint, findHoveredValidAlly, shopState, onUpdateShop, onTriggerError]);

  const handleReroll = () => {
    clearAimingFeedback();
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

    if (selection.kind === 'shop_food') {
      const foodSlot = shopState.shopFoods[selection.index];
      const foodMeta = foodSlot ? FOOD_CATALOG[foodSlot.foodId] : null;
      if (foodSlot && foodMeta?.targetMode === 'single_ally' && slotPet) {
        const res = buyShopFood(shopState, selection.index, idx);
        if (res.ok) {
          sfx.play('buff');
          onUpdateShop(res.state);
          setSelection({ kind: 'none' });
          setHoverTeamIdxForAim(null);
          return;
        } else {
          sfx.play('error');
          onTriggerError(res.message ?? '金币不足！');
          return;
        }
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
    clearAimingFeedback();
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
      clearAimingFeedback();
    }
  };

  const handleEndTurnClick = () => {
    sfx.play('click');
    clearAimingFeedback();
    setSelection({ kind: 'none' });
    if (!hasNamedTeam) {
      setOverlayModal('naming');
      return;
    }
    onEndTurn();
  };

  const selectedTeamPet = selection.kind === 'team' ? shopState.team[selection.index] : null;
  const selectedShopPet = selection.kind === 'shop_pet' ? shopState.shopPets[selection.index] : null;
  const selectedShopFood = selection.kind === 'shop_food' ? shopState.shopFoods[selection.index] : null;
  const selectedReward = selection.kind === 'reward' ? shopState.rewardSlot : null;

  // Determine whether single-target feeding crosshairs (up to 5) and parabolic arc (10 dots) should be active
  const activeAimFoodIdx =
    foodDrag !== null ? foodDrag.foodIndex : selection.kind === 'shop_food' ? selection.index : null;
  const activeAimFoodSlot = activeAimFoodIdx !== null ? shopState.shopFoods[activeAimFoodIdx] : null;
  const activeAimFoodMeta = activeAimFoodSlot ? FOOD_CATALOG[activeAimFoodSlot.foodId] : null;
  const showSingleTargetAiming = Boolean(
    activeAimFoodSlot &&
      activeAimFoodMeta &&
      activeAimFoodMeta.targetMode === 'single_ally' &&
      shopState.gold >= activeAimFoodSlot.cost
  );

  const lockedTargetAllyIdx =
    foodDrag?.isDragging ? foodDrag.hoveredAllyIdx : showSingleTargetAiming ? hoverTeamIdxForAim : null;

  const arcDots = (() => {
    if (!showSingleTargetAiming || !foodDrag || !foodDrag.isDragging) return null;
    const endX =
      foodDrag.hoveredAllyIdx !== null
        ? metrics.teamSlotsX[foodDrag.hoveredAllyIdx] * LOGICAL_CANVAS.width
        : foodDrag.cursorX;
    const endY =
      foodDrag.hoveredAllyIdx !== null ? metrics.teamSlotsY * LOGICAL_CANVAS.height : foodDrag.cursorY;
    return computeParabolicDots(foodDrag.originX, foodDrag.originY, endX, endY, PARABOLIC_DOT_COUNT);
  })();

  const isDraggingAnything = dragPayload !== null || Boolean(foodDrag?.isDragging);

  // Ignore stale hover references if a hovered slot became empty after buy/sell/claim
  const effectiveHoveredTarget: SelectionTarget = (() => {
    if (hoveredTarget.kind === 'team') {
      return shopState.team[hoveredTarget.index] ? hoveredTarget : { kind: 'none' };
    }
    if (hoveredTarget.kind === 'shop_pet') {
      return shopState.shopPets[hoveredTarget.index] ? hoveredTarget : { kind: 'none' };
    }
    if (hoveredTarget.kind === 'shop_food') {
      return shopState.shopFoods[hoveredTarget.index] ? hoveredTarget : { kind: 'none' };
    }
    if (hoveredTarget.kind === 'reward') {
      return shopState.rewardSlot ? hoveredTarget : { kind: 'none' };
    }
    return { kind: 'none' };
  })();

  const detailTarget = resolveShopDetailTarget(selection, effectiveHoveredTarget, isDraggingAnything);
  const detailTeamPet = detailTarget.kind === 'team' ? shopState.team[detailTarget.index] : null;
  const detailShopPet = detailTarget.kind === 'shop_pet' ? shopState.shopPets[detailTarget.index] : null;
  const detailShopFood = detailTarget.kind === 'shop_food' ? shopState.shopFoods[detailTarget.index] : null;
  const detailReward = detailTarget.kind === 'reward' ? shopState.rewardSlot : null;
  const detailCardCfg = metrics.skillDetailCard;
  const showDetailCard = Boolean(detailTeamPet || detailShopPet || detailShopFood || detailReward);

  return (
    <div
      ref={stageRef}
      className="sap-stage-light relative h-full w-full overflow-hidden select-none"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          setSelection({ kind: 'none' });
          clearAimingFeedback();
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

      {/* SINGLE FIXED UPPER-RIGHT SKILL DETAIL PANEL (Steam SAP layout: enlarged 400x212 for accessible readability, shared across all 13 slots, never moves, hides during drag) */}
      {showDetailCard && (
        <div
          data-testid="shop-skill-detail-card"
          data-anchor-strategy={detailCardCfg.anchorStrategy}
          data-detail-source={effectiveHoveredTarget.kind !== 'none' ? 'hover' : 'selection'}
          role="region"
          aria-live="polite"
          aria-label="详情预览"
          className={`sap-cream-panel pointer-events-none absolute z-[25] flex flex-col justify-between gap-2 rounded-[22px] border-[3.5px] border-[#111111] px-3.5 py-3 ${
            isNative ? 'shadow-[0_6px_0_rgba(17,17,17,0.22)]' : 'shadow-[0_0_0_3px_#FFFFFF,0_7px_0_rgba(17,17,17,0.22)]'
          }`}
          style={{
            left: `${(detailCardCfg.leftPx / LOGICAL_CANVAS.width) * 100}%`,
            top: `${(detailCardCfg.topPx / LOGICAL_CANVAS.height) * 100}%`,
            width: `${(detailCardCfg.widthPx / LOGICAL_CANVAS.width) * 100}%`,
            height: `${(detailCardCfg.heightPx / LOGICAL_CANVAS.height) * 100}%`,
          }}
        >
          {/* Top Tier: Portrait + High-Contrast Name, Trigger Tag & Stats/Price */}
          <div className="flex items-center gap-3">
            {/* Portrait Preview Slot (production reuses 44-layer PreviewPortrait / ShopFront Tooltip) */}
            <div className="relative flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-2xl border-[2.5px] border-[#111111] bg-[#EFE3C6]">
              {detailTeamPet && (
                <>
                  <PetSprite species={detailTeamPet.species} facing="right" size={62} previewMode={previewMode} />
                  <span className="absolute -bottom-2 -right-2 rounded-md border-2 border-[#111111] bg-[#FFD34E] px-1.5 py-0.5 text-[11px] font-black text-[#26170B] tabular-nums">
                    Lvl {detailTeamPet.level}
                  </span>
                </>
              )}
              {detailShopPet && (
                <>
                  <PetSprite species={detailShopPet.species} facing="right" size={62} previewMode={previewMode} />
                  <div className="absolute -left-2 -top-2">
                    <TierDie tier={detailShopPet.tier} scale={0.74} previewMode={previewMode} />
                  </div>
                </>
              )}
              {detailReward && (
                <>
                  <PetSprite species={detailReward.species} facing="right" size={62} previewMode={previewMode} />
                  <div className="absolute -left-2 -top-2">
                    <TierDie tier={detailReward.tier} scale={0.74} previewMode={previewMode} />
                  </div>
                </>
              )}
              {detailShopFood && (
                <>
                  <FoodSprite foodId={detailShopFood.foodId} size={58} previewMode={previewMode} />
                  <div className="absolute -left-2 -top-2">
                    <TierDie tier={detailShopFood.tier} scale={0.74} previewMode={previewMode} />
                  </div>
                </>
              )}
            </div>

            <div className="flex min-w-0 flex-1 flex-col justify-center gap-1.5">
              {detailTeamPet && (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[21px] font-black leading-none text-[#1A1007] whitespace-nowrap">
                      {ANIMAL_CATALOG[detailTeamPet.species].name}
                    </span>
                    <span className="rounded-lg border-[1.5px] border-[#C78520] bg-[#FFE7AE] px-2 py-0.5 text-[12.5px] font-black leading-tight text-[#6E3400] whitespace-nowrap">
                      {ANIMAL_CATALOG[detailTeamPet.species].abilityTag}
                    </span>
                  </div>
                  <div className="text-[14.5px] font-extrabold leading-tight text-[#3E2B18] tabular-nums">
                    攻 {detailTeamPet.atk} / 血 {detailTeamPet.hp} · 售价 +{detailTeamPet.level} 金币
                  </div>
                </>
              )}

              {(detailShopPet || detailReward) && (() => {
                const item = detailShopPet ?? detailReward!;
                const meta = ANIMAL_CATALOG[item.species];
                return (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[21px] font-black leading-none text-[#1A1007] whitespace-nowrap">
                        {meta.name}
                      </span>
                      <span className="rounded-lg border-[1.5px] border-[#C78520] bg-[#FFE7AE] px-2 py-0.5 text-[12.5px] font-black leading-tight text-[#6E3400] whitespace-nowrap">
                        {meta.abilityTag}
                      </span>
                    </div>
                    <div className="text-[14.5px] font-extrabold leading-tight text-[#3E2B18] tabular-nums">
                      攻 {item.atk} / 血 {item.hp} · {item.cost === 0 ? '免费奖励' : `${item.cost} 金币`}
                    </div>
                  </>
                );
              })()}

              {detailShopFood && (() => {
                const meta = FOOD_CATALOG[detailShopFood.foodId];
                const canAfford = shopState.gold >= detailShopFood.cost;
                return (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[21px] font-black leading-none text-[#1A1007] whitespace-nowrap">
                        {meta.name}
                      </span>
                      <span className="rounded-lg border-[1.5px] border-[#C78520] bg-[#FFE7AE] px-2 py-0.5 text-[12.5px] font-black leading-tight text-[#6E3400] whitespace-nowrap">
                        {meta.targetMode === 'single_ally' ? '单体瞄准' : '全店自动'}
                      </span>
                    </div>
                    <div
                      className={`text-[14.5px] font-extrabold leading-tight tabular-nums ${
                        canAfford ? 'text-[#3E2B18]' : 'text-[#B91C1C]'
                      }`}
                    >
                      {detailShopFood.cost} 金币{!canAfford ? '（金币不足）' : ''}
                    </div>
                  </>
                );
              })()}
            </div>
          </div>

          {/* Bottom Tier: Full-Width Accessible Skill & Equipment/Summon Copy (zero truncation) */}
          <div className="flex flex-1 flex-col justify-center gap-1.5 border-t-[2px] border-[#E4D4B0] pt-1.5">
            {detailTeamPet && (
              <>
                <p className="sap-caption text-[15px] font-bold leading-[1.35] text-[#26170B]">
                  {formatAnimalSkillDesc(detailTeamPet.species, detailTeamPet.level)}
                </p>
                {detailTeamPet.equip !== 'none' ? (
                  <div className="flex items-center gap-1.5 rounded-lg border border-[#A5C98E] bg-[#EAF6E0] px-2 py-1 text-[13px] font-extrabold leading-[1.28] text-[#1A4D12]">
                    <div className="shrink-0">
                      <EquipSticker equip={detailTeamPet.equip} scale={0.68} />
                    </div>
                    <span>
                      装备 {EQUIP_CATALOG[detailTeamPet.equip].name}：{EQUIP_CATALOG[detailTeamPet.equip].effectDesc}
                    </span>
                  </div>
                ) : ANIMAL_CATALOG[detailTeamPet.species].summonPreview ? (
                  <div className="rounded-lg bg-[#F3E7CB] px-2 py-1 text-[13px] font-bold leading-[1.28] text-[#573E22]">
                    {ANIMAL_CATALOG[detailTeamPet.species].summonPreview}
                  </div>
                ) : null}
              </>
            )}

            {(detailShopPet || detailReward) && (() => {
              const item = detailShopPet ?? detailReward!;
              const meta = ANIMAL_CATALOG[item.species];
              return (
                <>
                  <p className="sap-caption text-[15px] font-bold leading-[1.35] text-[#26170B]">
                    {formatAnimalSkillDesc(item.species, 1)}
                  </p>
                  {meta.summonPreview && (
                    <div className="rounded-lg bg-[#F3E7CB] px-2 py-1 text-[13px] font-bold leading-[1.28] text-[#573E22]">
                      {meta.summonPreview}
                    </div>
                  )}
                </>
              );
            })()}

            {detailShopFood && (() => {
              const meta = FOOD_CATALOG[detailShopFood.foodId];
              return (
                <>
                  <p className="sap-caption text-[15px] font-bold leading-[1.35] text-[#26170B]">
                    {meta.effectDesc}
                  </p>
                  {meta.grantEquip && meta.grantEquip !== 'none' && (
                    <div className="flex items-center gap-1.5 rounded-lg border border-[#A5C98E] bg-[#EAF6E0] px-2 py-1 text-[13px] font-extrabold leading-[1.28] text-[#1A4D12]">
                      <div className="shrink-0">
                        <EquipSticker equip={meta.grantEquip} scale={0.68} />
                      </div>
                      <span>
                        赋予装备：{EQUIP_CATALOG[meta.grantEquip].name} — {EQUIP_CATALOG[meta.grantEquip].effectDesc}
                      </span>
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        </div>
      )}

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
            label: '返回大厅',
            icon: Home,
            onClick: () => setConfirmExit(true),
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
              className="sap-icon-btn flex items-center justify-center rounded-[13px] text-[#632708]"
              style={{ width: `${metrics.hudTopRight.iconPx}px`, height: `${metrics.hudTopRight.iconPx}px` }}
            >
              <Icon className="h-6 w-6 stroke-[2.8]" />
            </button>
          );
        })}
      </div>

      {/* Direct Touch-Safe (>= 48px) Return-to-Home Confirmation Dialog (Cancel preserves current selection & shop progress) */}
      {confirmExit && (
        <div
          className="absolute inset-0 z-40 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(18, 42, 20, 0.36)' }}
          role="dialog"
          aria-modal="true"
          aria-label="确认返回大厅"
          data-testid="shop-return-home-modal"
        >
          <div
            className={`sap-cream-panel animate-sap-pop flex w-[400px] flex-col items-center rounded-[26px] border-[4px] border-[#111111] p-6 text-center ${
              isNative ? 'shadow-[0_10px_0_rgba(17,17,17,0.28)]' : 'shadow-[0_0_0_4px_#FFFFFF,0_12px_0_rgba(17,17,17,0.28)]'
            }`}
          >
            <h2 className="text-2xl font-black text-[#26170B]">确认返回大厅？</h2>
            <p className="sap-caption mt-2 text-sm font-bold text-[#5C452D]">
              点击取消将保留当前选中状态与局内进度。
            </p>
            <div className="mt-5 grid w-full grid-cols-2 gap-3">
              <button
                type="button"
                data-testid="shop-return-home-cancel"
                onClick={() => {
                  sfx.play('click');
                  setConfirmExit(false);
                }}
                className="flex h-12 min-h-[48px] items-center justify-center rounded-2xl border-[3px] border-[#111111] bg-[#F4F4F1] text-base font-extrabold text-[#26170B] shadow-[inset_0_-3px_0_#D2D2CC] transition-transform hover:bg-white active:scale-95"
              >
                取消
              </button>
              <button
                type="button"
                data-testid="shop-return-home-confirm"
                onClick={() => {
                  sfx.play('click');
                  setConfirmExit(false);
                  clearAimingFeedback();
                  onReturnHome();
                }}
                className="sap-orange-btn flex h-12 min-h-[48px] items-center justify-center rounded-2xl px-4"
              >
                <span className="sap-orange-btn-label text-base leading-none">返回大厅</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* UPPER ROAD: Player 5-Slot Formation (No rectangular selection box; keeps valid-target pad highlight + feeding crosshairs) */}
      {metrics.teamSlotsX.map((nx, idx) => {
        const pet = shopState.team[idx];
        const isSelected = selection.kind === 'team' && selection.index === idx;
        const canReceivePetOrSwap =
          dragOverTeamIdx === idx ||
          (selection.kind === 'team' && selection.index !== idx) ||
          (selection.kind === 'shop_pet' && (!pet || pet.species === shopState.shopPets[selection.index]?.species)) ||
          (selection.kind === 'reward' && (!pet || pet.species === shopState.rewardSlot?.species));
        const isFoodAimTarget = showSingleTargetAiming && Boolean(pet);
        const isLockedAimTarget = isFoodAimTarget && lockedTargetAllyIdx === idx;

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
            onPointerEnter={(e) => {
              if (isFoodAimTarget && !foodDrag?.isDragging) {
                setHoverTeamIdxForAim(idx);
              }
              if (e.pointerType !== 'touch' && pet) {
                setHoveredTarget({ kind: 'team', index: idx });
              }
            }}
            onPointerLeave={() => {
              if (!foodDrag?.isDragging) {
                setHoverTeamIdxForAim((cur) => (cur === idx ? null : cur));
              }
              setHoveredTarget((cur) => (cur.kind === 'team' && cur.index === idx ? { kind: 'none' } : cur));
            }}
          >
            {/* Non-rectangular oval ground pedestal highlight for selected or valid placement target */}
            {(isSelected || canReceivePetOrSwap) && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-2 z-0 rounded-full"
                style={{
                  width: `${petPx * 0.9}px`,
                  height: '32px',
                  background: isSelected
                    ? 'radial-gradient(ellipse at center, rgba(255,232,102,0.72) 0%, rgba(255,210,60,0.08) 78%)'
                    : 'radial-gradient(ellipse at center, rgba(255,244,160,0.56) 0%, rgba(255,220,90,0.04) 76%)',
                  border: isSelected ? '2.5px solid #FFE234' : '2px dashed rgba(255,248,200,0.88)',
                }}
              />
            )}

            <button
              type="button"
              draggable={Boolean(pet)}
              onDragStart={() => {
                if (pet) {
                  setHoveredTarget({ kind: 'none' });
                  setDragPayload({ kind: 'team', index: idx });
                }
              }}
              onDragEnd={() => {
                setDragPayload(null);
                setDragOverTeamIdx(null);
              }}
              onClick={() => handleTeamSlotClick(idx)}
              aria-label={pet ? `我方槽位 ${idx + 1} ${ANIMAL_CATALOG[pet.species].name} ${pet.atk}/${pet.hp}` : `空阵容槽位 ${idx + 1}`}
              className={`relative z-10 flex flex-col items-center justify-center p-1 transition-transform ${
                isSelected ? '-translate-y-2.5 scale-105' : 'hover:-translate-y-1'
              }`}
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

            {/* Production-Preserved Single-Target Food Crosshair (White circular reticle -> dark & 1.14x on valid hover) */}
            {isFoodAimTarget && (
              <div
                data-testid={`feed-crosshair-${idx}`}
                data-locked={isLockedAimTarget ? '1' : '0'}
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-1/2 z-30 transition-transform duration-100"
                style={{
                  transform: `translate(-50%, -50%) scale(${isLockedAimTarget ? AIM_HOVER_SCALE : 1})`,
                }}
              >
                <svg width="72" height="72" viewBox="0 0 72 72">
                  <circle
                    cx="36"
                    cy="36"
                    r="23"
                    fill={isLockedAimTarget ? 'rgba(26, 20, 16, 0.16)' : 'rgba(255, 255, 255, 0.16)'}
                    stroke={isLockedAimTarget ? '#1E1712' : '#FFFFFF'}
                    strokeWidth="4.2"
                  />
                  <line
                    x1="36"
                    y1="4"
                    x2="36"
                    y2="19"
                    stroke={isLockedAimTarget ? '#1E1712' : '#FFFFFF'}
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                  <line
                    x1="36"
                    y1="53"
                    x2="36"
                    y2="68"
                    stroke={isLockedAimTarget ? '#1E1712' : '#FFFFFF'}
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                  <line
                    x1="4"
                    y1="36"
                    x2="19"
                    y2="36"
                    stroke={isLockedAimTarget ? '#1E1712' : '#FFFFFF'}
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                  <line
                    x1="53"
                    y1="36"
                    x2="68"
                    y2="36"
                    stroke={isLockedAimTarget ? '#1E1712' : '#FFFFFF'}
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                  <circle cx="36" cy="36" r="4" fill={isLockedAimTarget ? '#1E1712' : '#FFFFFF'} />
                </svg>
              </div>
            )}
          </div>
        );
      })}

      {/* LOWER ROAD LEFT: Up to 5 Shop Pet Slots (No rectangular selection box!) */}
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
              <>
                {isSelected && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-2 z-0 rounded-full"
                    style={{
                      width: `${petPx * 0.88}px`,
                      height: '30px',
                      background: 'radial-gradient(ellipse at center, rgba(255,232,102,0.72) 0%, rgba(255,210,60,0.06) 78%)',
                      border: '2.5px solid #FFE234',
                    }}
                  />
                )}
                <button
                  type="button"
                  draggable
                  onDragStart={() => {
                    setHoveredTarget({ kind: 'none' });
                    setDragPayload({ kind: 'shop_pet', index: idx });
                  }}
                  onDragEnd={() => {
                    setDragPayload(null);
                    setDragOverTeamIdx(null);
                  }}
                  onPointerEnter={(e) => {
                    if (e.pointerType !== 'touch') {
                      setHoveredTarget({ kind: 'shop_pet', index: idx });
                    }
                  }}
                  onPointerLeave={() => {
                    setHoveredTarget((cur) => (cur.kind === 'shop_pet' && cur.index === idx ? { kind: 'none' } : cur));
                  }}
                  onClick={() => {
                    sfx.play('click');
                    clearAimingFeedback();
                    setSelection(isSelected ? { kind: 'none' } : { kind: 'shop_pet', index: idx });
                  }}
                  aria-label={`商店宠物 ${ANIMAL_CATALOG[slot.species].name} ${slot.atk}/${slot.hp}${slot.frozen ? ' 已冻结' : ''}`}
                  className={`relative z-10 flex flex-col items-center justify-center p-1 transition-transform ${
                    isSelected ? '-translate-y-2.5 scale-105' : 'hover:-translate-y-1'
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
              </>
            )}
          </div>
        );
      })}

      {/* LOWER ROAD RIGHT: 2 Shop Food Slots (Single-target foods support stone-pad-anchored parabolic drag aiming!) */}
      {metrics.shopFoodSlotsX.map((nx, idx) => {
        const slot = shopState.shopFoods[idx];
        const isSelected = selection.kind === 'shop_food' && selection.index === idx;
        const foodMeta = slot ? FOOD_CATALOG[slot.foodId] : null;
        const isSingleTargetAffordable = Boolean(
          slot && foodMeta?.targetMode === 'single_ally' && shopState.gold >= slot.cost
        );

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
              <>
                {isSelected && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-1 z-0 rounded-full"
                    style={{
                      width: `${foodPx * 0.88}px`,
                      height: '28px',
                      background: 'radial-gradient(ellipse at center, rgba(255,232,102,0.72) 0%, rgba(255,210,60,0.06) 78%)',
                      border: '2.5px solid #FFE234',
                    }}
                  />
                )}
                <button
                  type="button"
                  data-testid={`shop-food-btn-${idx}`}
                  data-food-target-mode={foodMeta?.targetMode}
                  onPointerEnter={(e) => {
                    if (e.pointerType !== 'touch') {
                      setHoveredTarget({ kind: 'shop_food', index: idx });
                    }
                  }}
                  onPointerLeave={() => {
                    setHoveredTarget((cur) => (cur.kind === 'shop_food' && cur.index === idx ? { kind: 'none' } : cur));
                  }}
                  onPointerDown={(e) => {
                    if (e.button !== 0) return;
                    if (!isSingleTargetAffordable) return;
                    e.preventDefault();
                    const wasSelectedBeforeDown = isSelected;
                    const originX = nx * LOGICAL_CANVAS.width;
                    const originY = metrics.shopRowY * LOGICAL_CANVAS.height;
                    setSelection({ kind: 'shop_food', index: idx });
                    setFoodDrag({
                      foodIndex: idx,
                      wasSelectedBeforeDown,
                      startClientX: e.clientX,
                      startClientY: e.clientY,
                      originX,
                      originY,
                      cursorX: originX,
                      cursorY: originY,
                      isDragging: false,
                      hoveredAllyIdx: null,
                    });
                  }}
                  onClick={() => {
                    if (isSingleTargetAffordable) return; // Handled cleanly by pointerup (click vs drag)
                    sfx.play('click');
                    clearAimingFeedback();
                    setSelection(isSelected ? { kind: 'none' } : { kind: 'shop_food', index: idx });
                  }}
                  aria-label={`商店食物 ${FOOD_CATALOG[slot.foodId].name}${slot.frozen ? ' 已冻结' : ''}`}
                  className={`relative z-10 flex flex-col items-center justify-center p-1 transition-transform ${
                    isSelected && !(foodDrag?.foodIndex === idx && foodDrag.isDragging)
                      ? '-translate-y-2.5 scale-105'
                      : 'hover:-translate-y-1'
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
              </>
            )}
          </div>
        );
      })}

      {/* 10-DOT PARABOLIC FEEDING ARC SVG OVERLAY (Food stays on stone pad; darkens & magnetically snaps on valid ally hover) */}
      {arcDots && (
        <svg
          data-testid="feed-aim-arc"
          data-snapped={foodDrag?.hoveredAllyIdx !== null ? '1' : '0'}
          viewBox={`0 0 ${LOGICAL_CANVAS.width} ${LOGICAL_CANVAS.height}`}
          className="pointer-events-none absolute inset-0 z-30 h-full w-full"
          aria-hidden="true"
        >
          {arcDots.map((dot, idx) => {
            const isSnapped = foodDrag?.hoveredAllyIdx !== null;
            return (
              <circle
                key={`aim-dot-${idx}`}
                cx={dot.x}
                cy={dot.y}
                r={dot.r}
                fill={isSnapped ? '#1E1712' : '#FFFFFF'}
                stroke={isSnapped ? '#FFF8E8' : '#1E1712'}
                strokeWidth="2.2"
              />
            );
          })}
        </svg>
      )}

      {/* OPTIONAL UPGRADE REWARD SLOT (No rectangular selection box!) */}
      {shopState.rewardSlot && (
        <div
          className="absolute z-10 flex flex-col items-center"
          style={{
            left: `${metrics.shopRewardSlotX * 100}%`,
            top: `${metrics.shopRowY * 100}%`,
            transform: 'translate(-50%, -50%)',
          }}
        >
          {selection.kind === 'reward' && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-2 z-0 rounded-full"
              style={{
                width: `${petPx * 0.88}px`,
                height: '30px',
                background: 'radial-gradient(ellipse at center, rgba(255,232,102,0.72) 0%, rgba(255,210,60,0.06) 78%)',
                border: '2.5px solid #FFE234',
              }}
            />
          )}
          <button
            type="button"
            draggable
            onDragStart={() => {
              setHoveredTarget({ kind: 'none' });
              setDragPayload({ kind: 'reward' });
            }}
            onDragEnd={() => {
              setDragPayload(null);
              setDragOverTeamIdx(null);
            }}
            onPointerEnter={(e) => {
              if (e.pointerType !== 'touch') {
                setHoveredTarget({ kind: 'reward' });
              }
            }}
            onPointerLeave={() => {
              setHoveredTarget((cur) => (cur.kind === 'reward' ? { kind: 'none' } : cur));
            }}
            onClick={() => {
              sfx.play('click');
              clearAimingFeedback();
              setSelection(selection.kind === 'reward' ? { kind: 'none' } : { kind: 'reward' });
            }}
            aria-label={`升星奖励 ${ANIMAL_CATALOG[shopState.rewardSlot.species].name}`}
            className={`relative z-10 flex flex-col items-center justify-center p-1 transition-transform ${
              selection.kind === 'reward' ? '-translate-y-2.5 scale-105' : 'hover:-translate-y-1'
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
        <span className="sap-orange-btn-label text-[34px] leading-none">刷新</span>
        <svg viewBox="0 0 46 46" className="h-12 w-12 shrink-0" aria-hidden="true">
          <rect x="3" y="3" width="40" height="40" rx="9" fill="#632708" />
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
            <button
              type="button"
              onClick={() => handleSellSelected(selection.index)}
              className="flex h-14 items-center justify-center gap-1.5 rounded-2xl border-[3.5px] border-[#111111] bg-[#E53935] px-7 shadow-[inset_0_-4px_0_#A61F1C] transition-transform hover:scale-[1.03] active:scale-95 whitespace-nowrap"
            >
              <span className="sap-stroke-md text-white text-xl font-black">
                出售 {ANIMAL_CATALOG[selectedTeamPet.species].name} (+{selectedTeamPet.level} 金币)
              </span>
            </button>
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
              {FOOD_CATALOG[selectedShopFood.foodId].targetMode === 'auto_all' && (
                <button
                  type="button"
                  data-testid="shop-food-use-all-btn"
                  onClick={() => handleBuySelectedFood(selection.index)}
                  className="flex h-14 items-center justify-center gap-1.5 rounded-2xl border-[3.5px] border-[#111111] bg-[#46A826] px-6 shadow-[inset_0_-4px_0_#2C7514] transition-transform hover:scale-[1.03] active:scale-95 whitespace-nowrap"
                >
                  <span className="sap-stroke-md text-white text-xl font-black">
                    使用 {FOOD_CATALOG[selectedShopFood.foodId].name} ({selectedShopFood.cost}金币)
                  </span>
                </button>
              )}
              <button
                type="button"
                data-testid="shop-food-freeze-btn"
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
        <span className="sap-orange-btn-label text-[34px] leading-none">结束回合</span>
        <svg viewBox="0 0 48 48" className="h-12 w-12 shrink-0" aria-hidden="true">
          <g stroke="#632708" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round">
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
