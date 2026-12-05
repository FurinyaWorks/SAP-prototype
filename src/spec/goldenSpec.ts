export type PageId = 'home' | 'shop' | 'battle' | 'settlement' | 'finale';
export type GameModeId = 'arena' | 'solo_room';
export type FinaleStateId = 'arena_victory' | 'arena_defeat' | 'solo_champion' | 'solo_eliminated';
export type ViewportMode = 'desktop' | 'mobile_landscape';
export type PreviewMode = 'native' | 'design';
export type FpsSampleMode = '60fps' | '30fps' | 'frame_drop';
export type RhythmPresetId = 'A' | 'B';
export type BattleScriptId = 'standard' | 'defeat' | 'mutual_draw' | 'skills_chain';
export type SettlementOutcome = 'victory' | 'defeat' | 'draw';
export type NativeCapabilityTier = 'verified_native' | 'primitive_composed' | 'UNVERIFIED';
export type MigrationTag = 'PRODUCT_TARGET' | 'UI_MOCK_ONLY' | 'PROTOTYPE_ONLY';
export type AnchorType = 'center' | 'top_left' | 'top_right' | 'bottom_left' | 'bottom_right' | 'top_center';

export const PROTOTYPE_VERSION = 'final-journey-b-restored-0.3.0';
export const PROTOTYPE_REVIEW_BASE_SHA = '31eeb53';
export const INITIAL_DYNAMIC_GOLD_SHA = '00b46a9';
export const PRODUCTION_REF_SHA = '83402347b55d51ebaca644f782b6801e1ad3fd07';
export const LOGICAL_CANVAS = { width: 1280, height: 720 } as const;

/**
 * Actual JS easing functions imported by timelineEngine.ts AND documented verbatim in Draft Golden Spec.
 */
export function easeInQuad(t: number): number {
  return t * t;
}

export function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

export function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

export const RUNTIME_EASINGS = {
  entryHop: { name: 'easeOutCubic', formula: '1 - (1 - t)^3' },
  clashWindup: { name: 'easeInQuad', formula: 't^2' },
  clashLunge: { name: 'easeOutCubic', formula: '1 - (1 - t)^3' },
  recoilUnifiedBack: {
    name: 'easeOutBack(min(1, t * 1.15))',
    formula: '1 + 2.70158*(u-1)^3 + 1.70158*(u-1)^2, u = min(1, t * 1.15)',
  },
  recoilSplitBounce: { name: 'easeOutCubic', formula: '1 - (1 - t)^3 (Group A 6-stage bounce/settle)' },
  koFlyoutArc: {
    name: 'parabolicSpinFlyout',
    formula: 'x: launchX - dir*0.34*t (435px), y: baseY - sin(pi*t)*0.25 + 0.12*t^2, rot: -dir*520*t, scale: 1->0.85, alpha: 1 - t^2.2',
  },
  normalFaint: { name: 'easeInQuadAlphaStep32', formula: 'quantizeAlpha(1 - t^1.5, step=32)' },
  summonDrop: { name: 'easeOutBack', formula: '1 + 2.70158*(t-1)^3 + 1.70158*(t-1)^2' },
  shiftSlide: { name: 'easeOutCubic', formula: '1 - (1 - t)^3' },
  damagePopup: { name: 'easeOutCubic', formula: '1 - (1 - t)^3' },
} as const;

export const KO_FLYOUT_SPEC = {
  durationMs: 420,
  travelXRatio: 0.34,
  travelXLogicalPx: Math.round(LOGICAL_CANVAS.width * 0.34), // 435px
  arcUpRatio: 0.25,
  gravityDropRatio: 0.12,
  rotationDeg: 520,
  endScale: 0.85,
  opacityExponent: 2.2,
  continuousFromImpactPose: true,
} as const;

/**
 * Pure rhythm / timing configuration separated from visual scale and playback speed.
 */
export interface PaceConfig {
  recoilMode: 'unified_back' | 'split_6stage';
  entryMs: number;
  landingHoldMs: number;
  startSkillWindupMs: number;
  independentDamageMs: number;
  buffMs: number;
  clashWindupMs: number;
  clashLungeMs: number;
  lightHitstopMs: number;
  heavyHitstopMs: number;
  /** Used by Group B (00b46a9 restored unified elastic recoil + breathing, 290ms total — never summed with split fields!) */
  recoilTotalMs: number;
  /** Used by Group A (6-stage production approximation) */
  lightBounceMs: number;
  heavyBounceMs: number;
  recoilSettleMs: number;
  recoilRestMs: number;
  damagePopupMs: number;
  normalFaintMs: number;
  koFlyoutMs: number;
  summonDropMs: number;
  shiftSlideMs: number;
  resultEventMs: number;
  endFreezeMs: number;
  emptyFieldTailMs: number;
}

export interface VisualScaleConfig {
  petScale: number;
  badgeScale: number;
}

export const DEFAULT_VISUAL_SCALE: VisualScaleConfig = {
  petScale: 1.0,
  badgeScale: 1.0,
};

/**
 * Group A (READ-ONLY): Production Reference Approximation (src/autopets/juice.lua PACES.comfortable).
 * Light clash = 175 + 160 + 70 + 160 + 115 + 100 = 780ms
 * Heavy clash = 175 + 160 + 110 + 120 + 115 + 100 = 780ms
 */
export const PRESET_A_PRODUCTION_APPROX: Readonly<PaceConfig> = Object.freeze({
  recoilMode: 'split_6stage',
  entryMs: 520,
  landingHoldMs: 180,
  startSkillWindupMs: 210,
  independentDamageMs: 260,
  buffMs: 400,
  clashWindupMs: 175,
  clashLungeMs: 160,
  lightHitstopMs: 70,
  heavyHitstopMs: 110,
  recoilTotalMs: 375,
  lightBounceMs: 160,
  heavyBounceMs: 120,
  recoilSettleMs: 115,
  recoilRestMs: 100,
  damagePopupMs: 620,
  normalFaintMs: 440,
  koFlyoutMs: 520,
  summonDropMs: 480,
  shiftSlideMs: 300,
  resultEventMs: 440,
  endFreezeMs: 420,
  emptyFieldTailMs: 180,
});

/**
 * Group B (DEFAULT · OWNER CANDIDATE): Restored 00b46a9 positive dynamic gold feel.
 * Light clash = 240 + 115 + 95 + 290 = 740ms
 * Heavy clash = 240 + 115 + 165 + 290 = 810ms
 * Note: Positive prototype experience reference; not Steam measured timing or final frozen production spec.
 */
export const PRESET_B_OWNER_CANDIDATE_DEFAULT: PaceConfig = {
  recoilMode: 'unified_back',
  entryMs: 520,
  landingHoldMs: 420,
  startSkillWindupMs: 380,
  independentDamageMs: 260,
  buffMs: 340,
  clashWindupMs: 240,
  clashLungeMs: 115,
  lightHitstopMs: 95,
  heavyHitstopMs: 165,
  recoilTotalMs: 290,
  lightBounceMs: 155,
  heavyBounceMs: 115,
  recoilSettleMs: 110,
  recoilRestMs: 100,
  damagePopupMs: 720,
  normalFaintMs: 400,
  koFlyoutMs: 420,
  summonDropMs: 360,
  shiftSlideMs: 250,
  resultEventMs: 420,
  endFreezeMs: 780,
  emptyFieldTailMs: 220,
};

export function getClashCycleMs(config: PaceConfig, heavy: boolean): number {
  const hitstop = heavy ? config.heavyHitstopMs : config.lightHitstopMs;
  if (config.recoilMode === 'unified_back') {
    return config.clashWindupMs + config.clashLungeMs + hitstop + config.recoilTotalMs;
  }
  const bounce = heavy ? config.heavyBounceMs : config.lightBounceMs;
  return config.clashWindupMs + config.clashLungeMs + hitstop + bounce + config.recoilSettleMs + config.recoilRestMs;
}

export interface SliderMeta {
  key: keyof Omit<PaceConfig, 'recoilMode'>;
  label: string;
  luaKey: string;
  min: number;
  max: number;
  step: number;
  group: 'entry' | 'clash' | 'resolve';
}

export const PACE_TUNING_SLIDERS: SliderMeta[] = [
  { key: 'entryMs', label: '入场列队', luaKey: 'ENTRY_MS', min: 240, max: 900, step: 10, group: 'entry' },
  { key: 'landingHoldMs', label: '落位停顿', luaKey: 'LANDING_HOLD_MS', min: 100, max: 700, step: 10, group: 'entry' },
  { key: 'startSkillWindupMs', label: '技能前摇', luaKey: 'SKILL_CAST_MS', min: 140, max: 650, step: 10, group: 'entry' },
  { key: 'clashWindupMs', label: '碰撞蓄力', luaKey: 'CLASH_WINDUP_MS', min: 100, max: 400, step: 5, group: 'clash' },
  { key: 'clashLungeMs', label: '爆发前冲', luaKey: 'CLASH_LUNGE_MS', min: 60, max: 240, step: 5, group: 'clash' },
  { key: 'lightHitstopMs', label: '普攻顿帧', luaKey: 'LIGHT_HITSTOP_MS', min: 40, max: 200, step: 5, group: 'clash' },
  { key: 'heavyHitstopMs', label: '重击顿帧', luaKey: 'HEAVY_HITSTOP_MS', min: 60, max: 260, step: 5, group: 'clash' },
  { key: 'recoilTotalMs', label: '弹性回弹及呼吸 (B组)', luaKey: 'RECOIL_TOTAL_MS', min: 140, max: 480, step: 10, group: 'clash' },
  { key: 'damagePopupMs', label: '伤害跳字生命周期', luaKey: 'DAMAGE_POPUP_MS', min: 360, max: 1100, step: 20, group: 'resolve' },
  { key: 'koFlyoutMs', label: '击飞退场', luaKey: 'KO_FLYOUT_MS', min: 220, max: 720, step: 10, group: 'resolve' },
  { key: 'normalFaintMs', label: '普通阵亡', luaKey: 'NORMAL_FAINT_MS', min: 200, max: 700, step: 10, group: 'resolve' },
  { key: 'summonDropMs', label: '召唤落地', luaKey: 'SUMMON_DROP_MS', min: 180, max: 650, step: 10, group: 'resolve' },
  { key: 'shiftSlideMs', label: '补位滑步', luaKey: 'SHIFT_SLIDE_MS', min: 120, max: 480, step: 10, group: 'resolve' },
  { key: 'endFreezeMs', label: '终局定格', luaKey: 'END_FREEZE_MS', min: 200, max: 1200, step: 20, group: 'resolve' },
];

/**
 * Single Source of Truth for actual rendered positions and sizes across ALL screens (1280x720 logical canvas).
 * Every screen component consumes these exact rects — zero flex/export drift.
 */
export const DESIGN_METRICS = {
  home: {
    titleCenter: { nx: 0.5, ny: 0.21, nw: 0.5, nh: 0.25, anchor: 'center' as AnchorType },
    btnArena: { nx: 0.5, ny: 0.555, nw: 0.265, nh: 0.084, anchor: 'center' as AnchorType },
    btnSoloRoom: { nx: 0.5, ny: 0.658, nw: 0.265, nh: 0.078, anchor: 'center' as AnchorType },
    btnAlmanac: { nx: 0.43, ny: 0.758, nw: 0.126, nh: 0.074, anchor: 'center' as AnchorType },
    btnSettings: { nx: 0.57, ny: 0.758, nw: 0.126, nh: 0.074, anchor: 'center' as AnchorType },
    btnExit: { nx: 0.5, ny: 0.855, nw: 0.18, nh: 0.07, anchor: 'center' as AnchorType },
    paradePetPx: 102,
    paradeRoadY: 548,
    paradeRoadHeight: 96,
  },
  shop: {
    petBasePx: 104,
    foodBasePx: 96,
    badgeBaseW: 46,
    badgeBaseH: 43,
    badgeBaseFontPx: 21,
    hudTopLeft: { nx: 0.016, ny: 0.024, badgeW: 104, badgeH: 52, gapPx: 10 },
    hudTopRight: { nx: 0.984, ny: 0.024, iconPx: 48, gapPx: 8 },
    upperRoadBand: { yPx: 256, heightPx: 108 },
    lowerRoadBand: { yPx: 444, heightPx: 108 },
    teamSlotsX: [0.245, 0.34, 0.435, 0.53, 0.625] as const,
    teamSlotsY: 0.422,
    battleSignPos: { nx: 0.72, ny: 0.31 },
    // Supports up to 5 shop pets + 2 food slots + 1 optional upgrade reward slot
    shopPetSlotsX: [0.215, 0.30, 0.385, 0.47, 0.555] as const,
    shopFoodSlotsX: [0.675, 0.76] as const,
    shopRewardSlotX: 0.855,
    shopRowY: 0.684,
    goldSignPos: { nx: 0.12, ny: 0.562 },
    bottomLeftReroll: { nx: 0.018, ny: 0.848, nw: 0.215, nh: 0.126, anchor: 'top_left' as AnchorType },
    bottomCenterContextZone: { nx: 0.5, ny: 0.911, nw: 0.44, nh: 0.118, anchor: 'center' as AnchorType },
    bottomRightEndTurn: { nx: 0.73, ny: 0.848, nw: 0.252, nh: 0.126, anchor: 'top_left' as AnchorType },
    /** Dynamic single-card detail tooltip: anchors above selected target with auto flip (left/right/below) & 1280x720 safe clamp, hides during drag */
    skillDetailCard: {
      anchorStrategy: 'dynamic_above_with_fallback' as const,
      widthPx: 384,
      heightPx: 124,
      gapPx: 14,
      safeBoundsPx: { left: 16, top: 86, right: 1264, bottom: 598 },
      hideDuringDrag: true,
    },
  },
  battle: {
    petBasePx: 114,
    badgeBaseW: 46,
    badgeBaseH: 43,
    badgeBaseFontPx: 21,
    badgeScaleFactor: 1.04,
    /** Prototype candidate dimensions (80x78px, 36px gap) — calibrated for landscape touch, NOT claimed as exact Steam specs */
    controlBar5Key: {
      centerNx: 0.5,
      topPx: 18,
      buttonW: 80,
      buttonH: 78,
      gapPx: 36,
      count: 5,
      totalW: 544, // 5 * 80 + 4 * 36 -> spans x=368..912
      dimensionStatus: 'PROTOTYPE_CANDIDATE_NOT_STEAM_EXACT' as const,
    },
    playerHudTopLeft: { nx: 0.016, ny: 0.025, badgeH: 46, gapPx: 8 },
    opponentHudTopRight: { rightOffsetPx: 78, topPx: 18, badgeH: 46 },
    topRightMenuBtn: { nx: 0.965, ny: 0.058, nw: 0.0375, nh: 0.0667, anchor: 'center' as AnchorType },
    unifiedTrackBand: { yPx: 422, heightPx: 128 },
    leftTeamSlotsX: [0.095, 0.175, 0.255, 0.335, 0.415] as const,
    rightTeamSlotsX: [0.585, 0.665, 0.745, 0.825, 0.905] as const,
    actorBaselineY: 0.685,
    clashCenterX: 0.5,
    bottomLeftName: { nx: 0.075, ny: 0.952, nw: 0.11, nh: 0.044, anchor: 'center' as AnchorType },
    bottomRightName: { nx: 0.925, ny: 0.952, nw: 0.11, nh: 0.044, anchor: 'center' as AnchorType },
  },
  settlement: {
    card: { nx: 0.5, ny: 0.5, nw: 0.41, nh: 0.61, anchor: 'center' as AnchorType },
    btnReplay: { nx: 0.355, ny: 0.715, nw: 0.098, nh: 0.078, anchor: 'center' as AnchorType },
    btnContinue: { nx: 0.505, ny: 0.715, nw: 0.17, nh: 0.078, anchor: 'center' as AnchorType },
    btnHome: { nx: 0.648, ny: 0.715, nw: 0.09, nh: 0.078, anchor: 'center' as AnchorType },
  },
  finale: {
    card: { nx: 0.5, ny: 0.5, nw: 0.64, nh: 0.78, anchor: 'center' as AnchorType },
    btnPlayAgain: { nx: 0.5, ny: 0.805, nw: 0.22, nh: 0.082, anchor: 'center' as AnchorType },
    btnReplay: { nx: 0.31, ny: 0.805, nw: 0.13, nh: 0.076, anchor: 'center' as AnchorType },
    btnHome: { nx: 0.69, ny: 0.805, nw: 0.13, nh: 0.076, anchor: 'center' as AnchorType },
  },
} as const;

export const GOLDEN_PALETTE = {
  skyTop: '#4CAEF8',
  skyBottom: '#78C7FF',
  cloudFill: '#C0EAFF',
  cloudHighlight: '#DCF5FF',
  mountainLight: '#5DB0D6',
  mountainMid: '#4899C1',
  mountainShadow: '#357EA6',
  forestBack: '#1B6F38',
  forestMid: '#238641',
  forestShadow: '#12532A',
  grassLight: '#52A828',
  grassDark: '#449621',
  grassDeep: '#3A821B',
  dirtRoadMain: '#DCAE2E',
  dirtRoadHighlight: '#E6BD42',
  dirtRoadEdge: '#C2901E',
  dirtPebble: '#B58118',
  stonePadFill: '#BEB59C',
  stonePadShadow: '#9D947C',
  stonePadStroke: '#4D473A',
  woodSignFill: '#E08C38',
  woodSignPost: '#7B431E',
  woodSignStroke: '#3A1F0C',
  orangePrimary: '#FF7C18',
  orangeBevel: '#D45806',
  hudBadgeBg: '#F4F4F1',
  creamSurface: '#FFF8E8',
  inkBlack: '#111111',
  stickerWhite: '#FFFFFF',
  attackShieldFill: '#7F8894',
  attackShieldLight: '#A8B0BC',
  healthHeartFill: '#E53535',
  healthHeartLight: '#FF6D6D',
  damageRed: '#FF2424',
  buffGreen: '#4ADE80',
  starburstYellow: '#FFE234',
  starburstOrange: '#FF9F1C',
  expFilled: '#F4A61E',
  expEmpty: '#5E3818',
  freezeIce: '#9BE3FF',
  freezeHighlight: '#E5F8FF',
  battleFastForwardBg: 'rgba(34, 52, 74, 0.72)',
  battleNameplateBg: 'rgba(20, 44, 18, 0.65)',
} as const;

export function quantizeNativeAlpha(opacity01: number, step = 32): number {
  const clamped = Math.max(0, Math.min(1, opacity01));
  if (clamped <= 0) return 0;
  if (clamped >= 1) return 1;
  const raw255 = Math.round(clamped * 255);
  const quantized255 = Math.max(0, Math.min(255, Math.round(raw255 / step) * step));
  return quantized255 / 255;
}

export interface NativeRectCoords {
  anchor: AnchorType;
  normalized: { nx: number; ny: number; nw: number; nh: number };
  centerNormalized: { cx: number; cy: number };
  native: { x: number; y: number; width: number; height: number };
}

export function toNativeRect(
  nx: number,
  ny: number,
  nw: number,
  nh: number,
  anchor: AnchorType = 'center'
): NativeRectCoords {
  let cx = nx;
  let cy = ny;
  if (anchor === 'top_left') {
    cx = nx + nw / 2;
    cy = ny + nh / 2;
  } else if (anchor === 'top_right') {
    cx = nx - nw / 2;
    cy = ny + nh / 2;
  } else if (anchor === 'bottom_left') {
    cx = nx + nw / 2;
    cy = ny - nh / 2;
  } else if (anchor === 'bottom_right') {
    cx = nx - nw / 2;
    cy = ny - nh / 2;
  } else if (anchor === 'top_center') {
    cy = ny + nh / 2;
  }

  return {
    anchor,
    normalized: {
      nx: Number(nx.toFixed(4)),
      ny: Number(ny.toFixed(4)),
      nw: Number(nw.toFixed(4)),
      nh: Number(nh.toFixed(4)),
    },
    centerNormalized: {
      cx: Number(cx.toFixed(4)),
      cy: Number(cy.toFixed(4)),
    },
    native: {
      x: Number(((cx - 0.5) * LOGICAL_CANVAS.width).toFixed(2)),
      y: Number(((0.5 - cy) * LOGICAL_CANVAS.height).toFixed(2)),
      width: Number((nw * LOGICAL_CANVAS.width).toFixed(2)),
      height: Number((nh * LOGICAL_CANVAS.height).toFixed(2)),
    },
  };
}

export interface BoxRectPx {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export type TooltipPlacementSide = 'above' | 'left' | 'right' | 'below';

export interface ShopTooltipPlacement {
  side: TooltipPlacementSide;
  leftPx: number;
  topPx: number;
  widthPx: number;
  heightPx: number;
  rect: BoxRectPx;
  clampedX: boolean;
  clampedY: boolean;
}

/** Authoritative Top-Left & Top-Right Shop HUD exclusion rects in 1280x720 logical pixels. */
export const SHOP_TOP_HUD_EXCLUSION_RECTS: readonly BoxRectPx[] = [
  { left: 16, top: 12, right: 492, bottom: 76 },
  { left: 1036, top: 12, right: 1268, bottom: 76 },
];

export function rectsOverlap(a: BoxRectPx, b: BoxRectPx): boolean {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

function overlapArea(a: BoxRectPx, b: BoxRectPx): number {
  const ox = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
  const oy = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  return ox * oy;
}

/**
 * Computes dynamic anchored placement for the single reusable Shop detail card (ShopFront/Tooltip + 44-layer PreviewPortrait).
 * - Defaults directly above targetRect.
 * - Automatically nudges or flips (left / right / below / cleared above) when space is insufficient or blocked by HUD / valid clickable hotzones.
 * - Always clamps inside 1280x720 safeBoundsPx.
 */
export function computeShopTooltipPlacement(
  targetRect: BoxRectPx,
  avoidRects: readonly BoxRectPx[] = []
): ShopTooltipPlacement {
  const cfg = DESIGN_METRICS.shop.skillDetailCard;
  const w = cfg.widthPx;
  const h = cfg.heightPx;
  const gap = cfg.gapPx;
  const safe = cfg.safeBoundsPx;

  const blockers: BoxRectPx[] = [targetRect, ...SHOP_TOP_HUD_EXCLUSION_RECTS, ...avoidRects];
  const targetCx = (targetRect.left + targetRect.right) / 2;
  const targetCy = (targetRect.top + targetRect.bottom) / 2;

  const clampX = (rawLeft: number) => {
    const clamped = Math.max(safe.left, Math.min(safe.right - w, rawLeft));
    return { value: clamped, clamped: Math.abs(clamped - rawLeft) > 0.01 };
  };
  const clampY = (rawTop: number) => {
    const clamped = Math.max(safe.top, Math.min(safe.bottom - h, rawTop));
    return { value: clamped, clamped: Math.abs(clamped - rawTop) > 0.01 };
  };

  const makePlacement = (side: TooltipPlacementSide, rawLeft: number, rawTop: number): ShopTooltipPlacement => {
    const x = clampX(rawLeft);
    const y = clampY(rawTop);
    return {
      side,
      leftPx: Number(x.value.toFixed(2)),
      topPx: Number(y.value.toFixed(2)),
      widthPx: w,
      heightPx: h,
      rect: { left: x.value, top: y.value, right: x.value + w, bottom: y.value + h },
      clampedX: x.clamped,
      clampedY: y.clamped,
    };
  };

  const isClear = (p: ShopTooltipPlacement) => blockers.every((b) => !rectsOverlap(p.rect, b));

  // 1. Default: directly above target
  const aboveRawTop = targetRect.top - gap - h;
  if (aboveRawTop >= safe.top) {
    const aboveCentered = makePlacement('above', targetCx - w / 2, aboveRawTop);
    if (isClear(aboveCentered)) return aboveCentered;

    // If centered-above only collides with a side blocker (e.g. shop food adjacent to team slot 4), nudge horizontally clear while staying above
    const hitBlockers = blockers.filter((b) => rectsOverlap(aboveCentered.rect, b));
    for (const hb of hitBlockers) {
      const nudgedRight = makePlacement('above', hb.right + 12, aboveRawTop);
      if (isClear(nudgedRight)) return nudgedRight;
      const nudgedLeft = makePlacement('above', hb.left - 12 - w, aboveRawTop);
      if (isClear(nudgedLeft)) return nudgedLeft;
    }
  }

  // 2. Flip left
  const leftRawLeft = targetRect.left - gap - w;
  if (leftRawLeft >= safe.left) {
    const leftCandidate = makePlacement('left', leftRawLeft, targetCy - h / 2);
    if (isClear(leftCandidate)) return leftCandidate;
  }

  // 3. Flip right
  const rightRawLeft = targetRect.right + gap;
  if (rightRawLeft + w <= safe.right) {
    const rightCandidate = makePlacement('right', rightRawLeft, targetCy - h / 2);
    if (isClear(rightCandidate)) return rightCandidate;
  }

  // 4. Flip below
  const belowRawTop = targetRect.bottom + gap;
  if (belowRawTop + h <= safe.bottom) {
    const belowCandidate = makePlacement('below', targetCx - w / 2, belowRawTop);
    if (isClear(belowCandidate)) return belowCandidate;
  }

  // 5. Cleared-above fallback (e.g., lower-road shop pet lifts cleanly above upper-road clickable team slots, staying above target X)
  if (aboveRawTop >= safe.top) {
    const initialAbove = makePlacement('above', targetCx - w / 2, aboveRawTop);
    const hitBlockers = blockers.filter((b) => rectsOverlap(initialAbove.rect, b));
    if (hitBlockers.length > 0) {
      const minBlockerTop = Math.min(...hitBlockers.map((b) => b.top));
      const clearedTop = minBlockerTop - gap - h;
      if (clearedTop >= safe.top) {
        const clearedAbove = makePlacement('above', targetCx - w / 2, clearedTop);
        if (isClear(clearedAbove)) return clearedAbove;
      }
    }
  }

  // 6. Final clamped fallback with minimum blocker overlap (never overlaps target if avoidable)
  const fallbackPool: ShopTooltipPlacement[] = [
    makePlacement('above', targetCx - w / 2, targetRect.top - gap - h),
    makePlacement('right', targetRect.right + gap, targetCy - h / 2),
    makePlacement('left', targetRect.left - gap - w, targetCy - h / 2),
    makePlacement('below', targetCx - w / 2, targetRect.bottom + gap),
  ];

  fallbackPool.sort((a, b) => {
    const aTargetHit = overlapArea(a.rect, targetRect) > 0 ? 1 : 0;
    const bTargetHit = overlapArea(b.rect, targetRect) > 0 ? 1 : 0;
    if (aTargetHit !== bTargetHit) return aTargetHit - bTargetHit;
    const aArea = blockers.reduce((acc, blk) => acc + overlapArea(a.rect, blk), 0);
    const bArea = blockers.reduce((acc, blk) => acc + overlapArea(b.rect, blk), 0);
    return aArea - bArea;
  });

  return fallbackPool[0];
}

/**
 * Single authoritative Read-Only Production Platform Constraints Snapshot (SHA 83402347).
 */
export const NATIVE_CONSTRAINTS_SNAPSHOT = {
  productionRefSha: PRODUCTION_REF_SHA,
  canvas: { width: 1280, height: 720, origin: 'center', yAxis: 'up' },
  limits: {
    maxControlsPerGroup: 996,
    maxDirectChildrenPerContainer: 48,
    sharedAnimalPool: { totalSlots: 13, highDetailSlots: 11, highDetailLayers: 44, lowDetailSlots: 2, lowDetailLayers: 20 },
    almanacPreviewPoolLayers: 44,
    crossPageFeedBattleNodes: 15,
    maxTotalLuaBytes: 800000,
    maxSingleLuaBytes: 320000,
    maxSinglePlayerGilBytes: 5 * 1024 * 1024,
  },
  historicalBaselines: {
    singlePlayerProdControls: 994,
    friendDiagProdControls: 996,
    note: '历史基线参考，不代表本原型或候选构建的实际 GIL 测量值。',
  },
  crossPageReusedNodes: [
    'SkillGlow1', 'SkillGlow2', 'ImpactOuter', 'ImpactInner', 'ProjTrail', 'ProjCore',
    'Dust1', 'Dust2', 'EnemyHeartIcon', 'EnemyWinIcon', 'EnemyRoundIcon',
    'BtnPrevIcon', 'BtnPauseIcon', 'BtnNextIcon', 'BtnSkipIcon',
  ],
  knownAssetIds: {
    rect: 100001,
    circleEllipse: 100002,
    triangle: 100003,
    star4: 100004,
    star5: 100005,
    ring: 100006,
    softCircle: 106025,
    skillGlowRadial: 106056,
    gradientBar: 106091,
    skyGradient: 106096,
    lightButtonPlate: 107370,
    goldButtonPlate: 107268,
    attackFist: 110018,
    heart: 103102,
    coin: 105077,
    hourglass: 103139,
    trophy: 105115,
    refreshIcon: 100126,
    settingsIcon: 100161,
    clouds: [105101, 105102, 105103],
    bushes: [105135, 105136],
    grassTuft: 105137,
    stone: 105071,
  },
  alphaQuantization: {
    range: [0, 255],
    defaultStep: 32,
    parentContainerOpacitySupported: false,
    hitFlashStrategy: 'Independent FlashOverlay node',
  },
  audio: {
    maxSemanticChannels: 2,
    settlementProtectionMs: 800,
  },
} as const;

export interface NativeMappingItem {
  id: string;
  element: string;
  tier: NativeCapabilityTier;
  migrationTag: MigrationTag;
  nativeAssetIds: number[];
  reusedFrom: string;
  note: string;
}

export const NATIVE_MAPPINGS: NativeMappingItem[] = [
  {
    id: 'meadow_roads_organic',
    element: '自然草原分层背景 + 椭圆柔边土路（非硬直矩形）',
    tier: 'primitive_composed',
    migrationTag: 'PRODUCT_TARGET',
    nativeAssetIds: [106096, 105101, 100003, 105135, 100001, 100002, 106025, 105137, 105071],
    reusedFrom: '重组现有草原背景容器并移除旧左右生态硬切屏 (BattleRightBg)',
    note: '用 100001 主体 + 少量 100002 椭圆形成自然路缘起伏 + 106025 暖色过渡 + 105137 草丛点缀',
  },
  {
    id: 'hud_and_buttons',
    element: '浅色漫画 HUD 徽章 + 统一亮橙立体按钮 + 商店底部上下文区',
    tier: 'verified_native',
    migrationTag: 'PRODUCT_TARGET',
    nativeAssetIds: [107370, 107268, 105077, 103102, 105115, 100126, 100161],
    reusedFrom: '复用原顶栏图标槽位与底栏按钮容器，清空旧深色底板与头顶浮层按钮',
    note: '隐藏控件不等于释放物理控件，生产施工需按清单精确置换旧节点',
  },
  {
    id: 'pet_pool_and_badges',
    element: '5v5 共享动物池 + 二/三位数攻血徽章 + 清晰白底黑点骰子',
    tier: 'verified_native',
    migrationTag: 'PRODUCT_TARGET',
    nativeAssetIds: [110018, 103102, 100001, 100002],
    reusedFrom: '严格复用 13 槽动物共享池（11×44 + 2×20）与图鉴独立 44 层预览池',
    note: '现有网页动物仅做体量占位，生产沿用已成熟动物资产；3 位数数值动态缩放字号防裁切',
  },
  {
    id: 'battle_fx_and_audio',
    element: 'B 组冲击力演出 + 下层柔和径向技能光晕 (SkillGlow1/2 ≤2 并发) + 独立受击闪白层 + 双通道语义音频仲裁',
    tier: 'verified_native',
    migrationTag: 'PRODUCT_TARGET',
    nativeAssetIds: [100004, 100005, 100006, 106025, 106056],
    reusedFrom: '严格保留全部 15 个跨页投喂复用节点 (SkillGlow/Impact/Proj/Dust/PlaybackIcons)',
    note: '去除 4px 黄色硬边框，改用宠物轻跳放大 + 下层柔和径向脉冲光晕（映射 SkillGlow1/2 106056/106025，并发 ≤2，不遮挡动物与攻血）；逐图元离散 alpha_step=32',
  },
  {
    id: 'pet_white_halo',
    element: '宠物额外白色贴纸外描边（可选视觉增强 · Design 预览项）',
    tier: 'UNVERIFIED',
    migrationTag: 'PROTOTYPE_ONLY',
    nativeAssetIds: [],
    reusedFrom: 'Native 约束模式下默认关闭，不假设免费实现',
    note: 'UNVERIFIED / UNKNOWN：动物成熟生产资产继续复用，不得在原生模式下假设免费外描边',
  },
  {
    id: 'yellow_skill_banner',
    element: '战斗顶部黄色技能大横幅',
    tier: 'UNVERIFIED',
    migrationTag: 'PROTOTYPE_ONLY',
    nativeAssetIds: [],
    reusedFrom: '默认关闭，不计入正式方案',
    note: 'UNVERIFIED：开启将增加额外控件与遮挡风险，默认关闭',
  },
  {
    id: 'battle_5key_control_bar',
    element: '原版五键战斗控制栏（后退 / 暂停 / 自动 / 倍速 / 跳过）',
    tier: 'primitive_composed',
    migrationTag: 'PRODUCT_TARGET',
    nativeAssetIds: [100001],
    reusedFrom: '必须保护 15 个跨页复用节点及其图片/位置/尺寸/颜色/旋转/缩放/显隐/热区恢复契约',
    note: '视觉方向通过；80×78px 与 36px 间距为原型候选尺寸，REWIND/PAUSE/AUTOPLAY 组合行为标待确认',
  },
];

/**
 * Concise Production Capability Preservation Checklist (supplemental review contract).
 * Prototype omissions or mock samples NEVER justify deleting mature production capabilities.
 */
export interface ProductionPreservationItem {
  id: string;
  domain: string;
  mustPreserve: string;
  prototypeScope: string;
  unverifiedOrConstraint?: string;
}

export const PRODUCTION_PRESERVATION_CHECKLIST: ProductionPreservationItem[] = [
  {
    id: 'non_deletion_principle',
    domain: '总则 · 生产能力不因原型省略而删除',
    mustPreserve:
      '除 Owner 明确裁决删除或替换项外，保留全部已有生产业务能力、交互语义、资源复用、数据计算与安全保护；以批准视觉金样替换冲突旧视觉规范，不覆盖成熟业务逻辑。',
    prototypeScope: '原型仅作为正式视觉与交互设计目标，不代表完整生产功能清单。',
  },
  {
    id: 'shop_feeding_aiming',
    domain: '商店单体投喂瞄准与 15 节点跨页复用合同',
    mustPreserve:
      '选中可负担单体食物时合法己方显示白色圆形十字准星；拖拽时食物留原石板，从中心向光标绘制 10 颗抛物线圆点；悬停合法目标磁吸至中心、圆点与准星变深色且目标准星放大至 1.14x；松手按真实合法性判定投喂；取消/非法/低金币/切页正确清理；随机与全队自动食物不显示单体准星与弧线；切回战斗完整恢复 5 准星 + 10 圆点共 15 个跨页复用节点，严禁新建重复投喂渲染池。去矩形选中框不取消准星、高亮、拖拽与新手引导反馈。',
    prototypeScope: '原型提供代表性可交互单体投喂（腌黄瓜等）与全店自动食物（罐头）区分示意，不重写完整规则引擎。',
  },
  {
    id: 'shop_skill_detail_reuse',
    domain: '单卡技能详情与结构化数据复用',
    mustPreserve:
      '复用生产已有 ShopFront/Tooltip、tip.preview、独立 44 层 PreviewPortrait 及图鉴预览共享能力；保留动态技能数值、触发语义、装备效果、召唤实体、特殊动物技能与实际价格，严禁将原型固定文案写死为生产业务数据。',
    prototypeScope:
      '全局唯一 1 套单卡详情容器动态贴身锚定在目标正上方（空间不足或遇避让区自动就近翻转左/右/下并在 1280×720 安全区内 Clamp），开始拖拽投喂或换位时立即隐藏，不遮挡 HUD、目标本体与合法点击热区。',
  },
  {
    id: 'battle_5key_and_restore',
    domain: '五键战斗控制与跨页 15 节点恢复契约',
    mustPreserve:
      '生产保留现有单步前进、单步后退、暂停、倍速、跳过及重播能力；调整控制栏必须同步保护 15 个跨页复用节点的图片、位置、尺寸、颜色、旋转、缩放、显隐和热区恢复契约。',
    prototypeScope: '原型提供五键视觉布局与轻量 AUTOPLAY 占位，不重写完整回放引擎。',
    unverifiedOrConstraint:
      'UNVERIFIED：80×78px 与 36px 间距为原型候选尺寸（非 Steam 精确参数）；REWIND/PAUSE/AUTOPLAY 精确组合行为及 AUTOPLAY 正式产品语义待原版操作证据确认。',
  },
  {
    id: 'honest_battle_hud',
    domain: '双方战斗 HUD 真实模式数据边界',
    mustPreserve:
      '双方 HUD 仅展示真实模式数据，严禁编造未知敌方胜场、生命或独立昵称（竞技场异步对手不伪造血量/胜场/ID）；视觉对称不要求数据完全对称。',
    prototypeScope: '原型按竞技场/本地八席模式区分展示己方与敌方已知字段。',
  },
  {
    id: 'flow_team_naming_3x3',
    domain: 'Flow & States · 首次出战队伍命名（3×3 = 9 组合）',
    mustPreserve:
      '采用 3 前缀 × 3 后缀、两列三行共 6 选项 9 种组合；保留生产已有确定性抽取能力、稳定 ID、首次出战触发及确认流程。',
    prototypeScope: '原型在首次点击结束回合时呈现两列三行 3×3 确定性稳定 ID 选择面板。',
  },
  {
    id: 'animal_art_boundary',
    domain: '动物成熟生产资产与白色描边成本边界',
    mustPreserve: '生产继续复用已有成熟动物资产与 13 槽动物共享池（11×44 + 2×20），不因网页矢量占位替换资产。',
    prototypeScope: 'Design 预览额外白色贴纸外描边仅作可选视觉增强示意，Native 模式下默认关闭。',
    unverifiedOrConstraint: 'UNKNOWN / UNVERIFIED：原生模式下不得假设白色贴纸外描边免费实现，成本待生产实测。',
  },
];

export const FLOW_AND_STATES = {
  teamNaming: {
    trigger: 'first_battle_entry_only',
    layout: '2_columns_x_3_rows',
    prefixCount: 3,
    suffixCount: 3,
    totalOptions: 6,
    totalCombinations: 9,
    deterministicDraw: true,
    preserveStableIds: true,
    confirmFlow: 'select_prefix_and_suffix_then_confirm_to_enter_battle',
  },
  shopFeedingAiming: {
    crosshairCount: 5,
    parabolicDotCount: 10,
    totalReusedNodes: 15,
    hoverCrosshairScale: 1.14,
    foodRemainsOnStonePadDuringDrag: true,
    autoOrRandomFoodShowsNoCrosshairOrArc: true,
    forbidDuplicateFeedPool: true,
  },
  battleControlBar5Key: {
    keys: ['REWIND', 'PAUSE', 'AUTOPLAY', 'SPEED', 'SKIP'] as const,
    candidateSizePx: { width: 80, height: 78, gap: 36 },
    candidateSizeClaim: 'PROTOTYPE_CANDIDATE_NOT_STEAM_EXACT',
    unverifiedCombinationBehaviors: [
      'REWIND + PAUSE + AUTOPLAY exact state-machine interaction pending verified Steam reference evidence',
      'AUTOPLAY formal production semantics pending product confirmation (lightweight phase-pause placeholder in prototype)',
    ],
    preservedProductionActions: ['step_forward', 'step_back', 'pause', 'speed', 'skip', 'replay'] as const,
  },
} as const;

/**
 * Honest, lightweight Native Budget Ledger — zero fabricated exact control counts!
 * Unknown costs are explicitly labeled UNKNOWN.
 */
export interface NativeBudgetLedger {
  baselineProdControls: number;
  maxControlsPerGroup: number;
  targetNetDelta: '<= 0';
  addedItems: Array<{ item: string; estimatedCost: string; tier: NativeCapabilityTier }>;
  removedItems: Array<{ item: string; reclaimedNote: string }>;
  reusedPools: Array<{ pool: string; constraint: string }>;
  unknownCosts: string[];
  riskFlags: string[];
}

export function buildNativeBudgetLedger(opts: {
  previewMode: PreviewMode;
  showSkillBanner: boolean;
}): NativeBudgetLedger {
  const addedItems: NativeBudgetLedger['addedItems'] = [
    { item: '土路自然起伏椭圆缘 (100002) 与草丛/碎石点缀 (105137/105071)', estimatedCost: '少量图元复写（与旧背景置换）', tier: 'primitive_composed' },
    { item: '商店底部中央上下文操作区（取代头顶动态浮层）', estimatedCost: '复用旧底栏槽位（净增待生产实测）', tier: 'verified_native' },
    { item: '首次出战队伍命名弹窗 + 整局终局结算层级', estimatedCost: 'UNKNOWN（需复用通用弹窗模板避免新增控件组超限）', tier: 'primitive_composed' },
  ];
  if (opts.showSkillBanner) {
    addedItems.push({ item: '黄色技能大横幅（已开启实验开关）', estimatedCost: 'UNVERIFIED（建议保持关闭）', tier: 'UNVERIFIED' });
  }
  if (opts.previewMode === 'design') {
    addedItems.push({ item: 'Design 预览额外双层白描边 / 贝塞尔曲路', estimatedCost: 'UNVERIFIED（仅设计探索，不直接迁入生产）', tier: 'UNVERIFIED' });
  }

  const riskFlags: string[] = [];
  if (opts.showSkillBanner) riskFlags.push('黄色技能大横幅处于开启状态（UNVERIFIED，存在额外控件成本）');
  if (opts.previewMode === 'design') riskFlags.push('当前处于 Design 预览模式，切回 Native 约束模式再做生产评审');
  riskFlags.push('历史单人基线已达 994 / 996，生产施工必须先清理旧底栏/右屏/引导条再落地新设计，严禁隐藏充当删除');

  return {
    baselineProdControls: NATIVE_CONSTRAINTS_SNAPSHOT.historicalBaselines.singlePlayerProdControls,
    maxControlsPerGroup: NATIVE_CONSTRAINTS_SNAPSHOT.limits.maxControlsPerGroup,
    targetNetDelta: '<= 0',
    addedItems,
    removedItems: [
      { item: '旧战斗右半屏生态硬切底板 (BattleRightBg)', reclaimedNote: '整块移除，统一为单草原土路' },
      { item: '旧底部棕色木头栏 + 常驻文字提示条 + 常驻引导 1/3 栏', reclaimedNote: '整体清除，腾出控件预算给底部上下文操作' },
      { item: '旧正式设置中的音量滑条 / 构图参考线 / 调参入口', reclaimedNote: '从正式设置剥离，仅保留 1x/2x/3x 默认倍速' },
    ],
    reusedPools: [
      { pool: '动物共享池', constraint: '13 槽（11×44 层 + 2×20 层），5v5 战斗占用 10 槽' },
      { pool: '图鉴预览池', constraint: '独立 44 层，不与战场争抢' },
      { pool: '跨页投喂复用池', constraint: '严格保留全部 15 个节点（SkillGlow/Impact/Proj/Dust/EnemyHUD/PlaybackIcons）' },
    ],
    unknownCosts: [
      'UNKNOWN：最终生产 GIL 实际物理控件净增量（浏览器原型无法测量真实 GIL 构建）',
      'UNKNOWN：Lua 总字节 / 单脚本字节变化（≤800KB / ≤320KB）',
      'UNKNOWN：千星真机中文字体粗描边上限与 3 位数徽章真机渲染效果',
      'UNKNOWN：106 项成熟动物生产资产层数与实际性能开销',
    ],
    riskFlags,
  };
}

export const MIGRATION_BOUNDARY = {
  PRODUCT_TARGET: [
    '主菜单（单人竞技场 + 本地八席吃鸡 + 图鉴 + 极简设置 + 退出游戏次级入口，去千星奇域后缀）',
    '商店双自然土路（最多5宠+2食+奖励位）、浅色HUD、右上角直达返回大厅图标+确认弹窗、去矩形选中框、单卡详情动态贴身锚定（自动翻转+安全区Clamp+拖拽隐藏）与底部中央上下文操作区',
    '商店单体投喂瞄准完整保留（单击保持选中点击投喂/直接拖拽投喂，单体食物底部仅留冻结/解冻，5白圆十字准星+10抛物线圆点磁吸变深/1.14x缩放，全队/随机自动食物不显示，15跨页复用节点零重复建池）',
    'Flow & States 首次出战队伍命名（3前缀×3后缀两列三行共6选项9组合，保留生产确定性抽取、稳定ID与确认流程）',
    '原版五键战斗控制栏视觉方向 + 右上角精简菜单（仅重播战斗与返回大厅，打开退出确认自动暂停并在取消后恢复原播放态）+ B 组战斗冲击力曲线 + 下层径向光晕 SkillGlow1/2(≤2并发) + 真实模式双侧 HUD',
    '小局结算（清爽明快卡片、回看/下一轮/返回大厅含 >=48px 触控确认）与整局4态终局结算（再来一局，无下一轮）',
    '图鉴（Steam 原版 1–6 阶骰子行标 + 横向紧凑大图标列 + 固定详情区，保留 5 类 106 项分类语义）与八席排行（图形化排名/存活/淘汰）',
    '极简正式设置（仅默认战斗倍速 1x/2x/3x 与关闭）与普通橙色按钮深棕粗体 (#632708 700–800 无重描边)',
  ],
  UI_MOCK_ONLY: [
    '主菜单「退出游戏」二次确认弹窗（游戏内仅展示自然确认文案，浏览器环境以轻量 Mock 反馈结束，不调用窗口关闭）',
    '商店轻量 Mock 经济、固定商店货池、单卡动态文案样本与轻量投喂/拖拽示意（生产沿用完整 Turtle Pack 规则与 ShopFront/Tooltip + 44层 PreviewPortrait）',
    '图鉴代表性样本数据（生产接入完整 106 项数据：60宠+1树懒+7召唤+27食+11装）',
    '八席排行固定 8 席模拟数据（生产接入真实 1+7 AI 房间状态）',
    '五键控制栏中的 AUTOPLAY 轻量占位（生产保留完整单步前进/后退/暂停/倍速/跳过/重播与 15 跨页节点恢复契约）',
    'Web Audio 占位合成音效（生产接入千星真实音频资产，保留双通道语义仲裁契约）',
  ],
  PROTOTYPE_ONLY: [
    '顶部工作台（页面直达切换、16:9 / 19.5:9 横屏切换、Native/Design 预览、纯净画布）',
    '战斗 A/B 节奏一键对照切换与剧本选择（胜/负/平/片段）',
    '高级工具抽屉（滑条调参、构图参考线、30/60fps/掉帧采样、黄色横幅实验开关、预算映射与生产保留清单、Draft Spec 导出、终局四态直达切换）',
  ],
} as const;

export interface GoldenSpecContext {
  activePage: PageId;
  activeMode: GameModeId;
  previewMode: PreviewMode;
  viewportMode: ViewportMode;
  fpsMode: FpsSampleMode;
  activePreset: RhythmPresetId;
  presetA: PaceConfig;
  presetB: PaceConfig;
  visualScale: VisualScaleConfig;
  speedMultiplier: 1 | 2 | 3;
  activeScriptId: BattleScriptId;
  activeFinaleState: FinaleStateId;
  showSkillBanner: boolean;
  audioArbiterEnabled: boolean;
  scriptDetail?: {
    id: BattleScriptId;
    completeness: 'complete' | 'segment';
    outcome: SettlementOutcome;
    totalDurationMs: number;
    events: unknown[];
    phaseTimestamps: Array<{ actLabel: string; startMs: number; endMs: number }>;
    sfxCues: Array<{ id: string; atMs: number; sfx: string; isMeleeSource?: boolean }>;
  };
}

export function buildGoldenSpec(ctx: GoldenSpecContext) {
  const activePace = ctx.activePreset === 'A' ? ctx.presetA : ctx.presetB;
  const shopPetPx = Math.round(DESIGN_METRICS.shop.petBasePx * ctx.visualScale.petScale);
  const shopFoodPx = Math.round(DESIGN_METRICS.shop.foodBasePx * ctx.visualScale.petScale);
  const battlePetPx = Math.round(DESIGN_METRICS.battle.petBasePx * ctx.visualScale.petScale);
  const shopBadgeW = Math.round(DESIGN_METRICS.shop.badgeBaseW * ctx.visualScale.badgeScale);
  const shopBadgeH = Math.round(DESIGN_METRICS.shop.badgeBaseH * ctx.visualScale.badgeScale);
  const battleBadgeW = Math.round(
    DESIGN_METRICS.battle.badgeBaseW * ctx.visualScale.badgeScale * DESIGN_METRICS.battle.badgeScaleFactor
  );
  const battleBadgeH = Math.round(
    DESIGN_METRICS.battle.badgeBaseH * ctx.visualScale.badgeScale * DESIGN_METRICS.battle.badgeScaleFactor
  );

  return {
    meta: {
      schemaVersion: '3.0.0-full-journey',
      status: 'draft' as const,
      approvalScope: 'full_player_journey_visual_and_rhythm' as const,
      prototypeVersion: PROTOTYPE_VERSION,
      prototypeReviewBaseSha: PROTOTYPE_REVIEW_BASE_SHA,
      initialDynamicGoldSha: INITIAL_DYNAMIC_GOLD_SHA,
      productionRefSha: PRODUCTION_REF_SHA,
      activeSnapshot: {
        page: ctx.activePage,
        mode: ctx.activeMode,
        previewMode: ctx.previewMode,
        viewportMode: ctx.viewportMode,
        fpsMode: ctx.fpsMode,
        rhythmPreset: ctx.activePreset,
        speedMultiplier: ctx.speedMultiplier,
        battleScript: ctx.activeScriptId,
        finaleState: ctx.activeFinaleState,
        showSkillBanner: ctx.showSkillBanner,
        audioArbiterEnabled: ctx.audioArbiterEnabled,
      },
      referenceSources: [
        'Steam Super Auto Pets Shop reference (/public/assets/aistudio/image_e0249e69.png)',
        'Steam Super Auto Pets Battle reference (/public/assets/aistudio/image_3a199cc1.png)',
        `Initial prototype positive dynamic reference (${INITIAL_DYNAMIC_GOLD_SHA})`,
        `Production constraints snapshot (${PRODUCTION_REF_SHA})`,
      ],
      openDecisionsAndUnverified: [
        'B 组参数为初版正向体感恢复参考，非 Steam 原版实测数据，待 Owner 最终黑盒定稿',
        '五键战斗控制栏 80×78px 与 36px 间距为原型候选尺寸，按实际参考及横屏触控效果校准，不宣称为 Steam 原版精确参数',
        'UNVERIFIED / 待确认：REWIND、PAUSE、AUTOPLAY 的精确组合行为仍需可靠 Steam 原版操作证据，AUTOPLAY 正式产品语义待确认',
        'UNVERIFIED / UNKNOWN：动物额外白色贴纸外描边属可选视觉增强，原生模式下不得假设免费实现（Native 模式下默认关闭）',
        'Web Audio 为占位合成音，不等价于千星真实音频资源音色与尾音长度',
        '黄色技能大横幅标为 UNVERIFIED 且在 Native 模式下默认关闭',
        'UNKNOWN：实际生产 GIL 控件净增量、Lua 字节与千星真机中文字体描边效果须后续生产实测',
      ],
    },
    palette: GOLDEN_PALETTE,
    typography: {
      colorSchemeLock: 'light only (prevents browser Auto Dark Mode HUD/dice inversion)',
      tiers: {
        title: { fontPx: '36-82', fill: '#FFBF24', strokePx: 3.6, letterSpacing: '0.04em' },
        button: { fontPx: '18-34', fill: '#632708', fontWeight: 800, strokePx: 0, textShadow: 'none', letterSpacing: '0.03em' },
        number: { fontPx: '18-28 (3-digit auto-scales 0.76x)', strokePx: 2.0, tabularNums: true },
        damagePopup: { fontPx: 54, strokePx: 5.5 },
        caption: { fontPx: '11-14', strokePx: 0, inkColor: '#26170B' },
      },
    },
    actualRenderedSizes: {
      logicalCanvas: LOGICAL_CANVAS,
      visualScale: ctx.visualScale,
      shopPetPx,
      shopFoodPx,
      battlePetPx,
      homeParadePetPx: DESIGN_METRICS.home.paradePetPx,
      shopBadgePx: { width: shopBadgeW, height: shopBadgeH },
      battleBadgePx: { width: battleBadgeW, height: battleBadgeH },
    },
    layout: {
      coordinateContract: NATIVE_CONSTRAINTS_SNAPSHOT.canvas,
      home: {
        title: { ...toNativeRect(DESIGN_METRICS.home.titleCenter.nx, DESIGN_METRICS.home.titleCenter.ny, DESIGN_METRICS.home.titleCenter.nw, DESIGN_METRICS.home.titleCenter.nh, 'center'), zIndex: 20 },
        btnArena: { ...toNativeRect(DESIGN_METRICS.home.btnArena.nx, DESIGN_METRICS.home.btnArena.ny, DESIGN_METRICS.home.btnArena.nw, DESIGN_METRICS.home.btnArena.nh, 'center'), zIndex: 20, hitbox: 'full_rect' },
        btnSoloRoom: { ...toNativeRect(DESIGN_METRICS.home.btnSoloRoom.nx, DESIGN_METRICS.home.btnSoloRoom.ny, DESIGN_METRICS.home.btnSoloRoom.nw, DESIGN_METRICS.home.btnSoloRoom.nh, 'center'), zIndex: 20, hitbox: 'full_rect' },
        btnAlmanac: { ...toNativeRect(DESIGN_METRICS.home.btnAlmanac.nx, DESIGN_METRICS.home.btnAlmanac.ny, DESIGN_METRICS.home.btnAlmanac.nw, DESIGN_METRICS.home.btnAlmanac.nh, 'center'), zIndex: 20, hitbox: 'full_rect' },
        btnSettings: { ...toNativeRect(DESIGN_METRICS.home.btnSettings.nx, DESIGN_METRICS.home.btnSettings.ny, DESIGN_METRICS.home.btnSettings.nw, DESIGN_METRICS.home.btnSettings.nh, 'center'), zIndex: 20, hitbox: 'full_rect' },
        btnExit: { ...toNativeRect(DESIGN_METRICS.home.btnExit.nx, DESIGN_METRICS.home.btnExit.ny, DESIGN_METRICS.home.btnExit.nw, DESIGN_METRICS.home.btnExit.nh, 'center'), zIndex: 20, hitbox: 'full_rect', migrationTag: 'UI_MOCK_ONLY' as MigrationTag },
      },
      shop: {
        teamSlots: DESIGN_METRICS.shop.teamSlotsX.map((nx, idx) => ({
          slot: idx,
          ...toNativeRect(nx, DESIGN_METRICS.shop.teamSlotsY, shopPetPx / LOGICAL_CANVAS.width, shopPetPx / LOGICAL_CANVAS.height, 'center'),
          zIndex: 10,
        })),
        shopPetSlots: DESIGN_METRICS.shop.shopPetSlotsX.map((nx, idx) => ({
          slot: idx,
          ...toNativeRect(nx, DESIGN_METRICS.shop.shopRowY, shopPetPx / LOGICAL_CANVAS.width, shopPetPx / LOGICAL_CANVAS.height, 'center'),
          zIndex: 10,
        })),
        shopFoodSlots: DESIGN_METRICS.shop.shopFoodSlotsX.map((nx, idx) => ({
          slot: idx,
          ...toNativeRect(nx, DESIGN_METRICS.shop.shopRowY, shopFoodPx / LOGICAL_CANVAS.width, shopFoodPx / LOGICAL_CANVAS.height, 'center'),
          zIndex: 10,
        })),
        bottomLeftReroll: { ...toNativeRect(DESIGN_METRICS.shop.bottomLeftReroll.nx, DESIGN_METRICS.shop.bottomLeftReroll.ny, DESIGN_METRICS.shop.bottomLeftReroll.nw, DESIGN_METRICS.shop.bottomLeftReroll.nh, 'top_left'), zIndex: 20, hitbox: 'full_rect' },
        bottomCenterContextZone: { ...toNativeRect(DESIGN_METRICS.shop.bottomCenterContextZone.nx, DESIGN_METRICS.shop.bottomCenterContextZone.ny, DESIGN_METRICS.shop.bottomCenterContextZone.nw, DESIGN_METRICS.shop.bottomCenterContextZone.nh, 'center'), zIndex: 20, hitbox: 'contextual_buttons' },
        bottomRightEndTurn: { ...toNativeRect(DESIGN_METRICS.shop.bottomRightEndTurn.nx, DESIGN_METRICS.shop.bottomRightEndTurn.ny, DESIGN_METRICS.shop.bottomRightEndTurn.nw, DESIGN_METRICS.shop.bottomRightEndTurn.nh, 'top_left'), zIndex: 20, hitbox: 'full_rect' },
        skillDetailCard: {
          anchorStrategy: DESIGN_METRICS.shop.skillDetailCard.anchorStrategy,
          widthPx: DESIGN_METRICS.shop.skillDetailCard.widthPx,
          heightPx: DESIGN_METRICS.shop.skillDetailCard.heightPx,
          gapPx: DESIGN_METRICS.shop.skillDetailCard.gapPx,
          safeBoundsPx: DESIGN_METRICS.shop.skillDetailCard.safeBoundsPx,
          hideDuringDrag: DESIGN_METRICS.shop.skillDetailCard.hideDuringDrag,
          zIndex: 25,
          hitbox: 'pointer_events_none',
        },
      },
      battle: {
        controlBar5Key: {
          ...toNativeRect(
            DESIGN_METRICS.battle.controlBar5Key.centerNx,
            (DESIGN_METRICS.battle.controlBar5Key.topPx + DESIGN_METRICS.battle.controlBar5Key.buttonH / 2) / LOGICAL_CANVAS.height,
            DESIGN_METRICS.battle.controlBar5Key.totalW / LOGICAL_CANVAS.width,
            DESIGN_METRICS.battle.controlBar5Key.buttonH / LOGICAL_CANVAS.height,
            'center'
          ),
          buttonW: DESIGN_METRICS.battle.controlBar5Key.buttonW,
          buttonH: DESIGN_METRICS.battle.controlBar5Key.buttonH,
          gapPx: DESIGN_METRICS.battle.controlBar5Key.gapPx,
          dimensionStatus: DESIGN_METRICS.battle.controlBar5Key.dimensionStatus,
          zIndex: 20,
          hitbox: 'five_individual_buttons',
        },
        topRightMenuBtn: { ...toNativeRect(DESIGN_METRICS.battle.topRightMenuBtn.nx, DESIGN_METRICS.battle.topRightMenuBtn.ny, DESIGN_METRICS.battle.topRightMenuBtn.nw, DESIGN_METRICS.battle.topRightMenuBtn.nh, 'center'), zIndex: 20, hitbox: 'full_rect' },
        leftTeamSlots: DESIGN_METRICS.battle.leftTeamSlotsX.map((nx, idx) => ({
          slot: idx,
          ...toNativeRect(nx, DESIGN_METRICS.battle.actorBaselineY, battlePetPx / LOGICAL_CANVAS.width, battlePetPx / LOGICAL_CANVAS.height, 'center'),
          zIndex: 10,
        })),
        rightTeamSlots: DESIGN_METRICS.battle.rightTeamSlotsX.map((nx, idx) => ({
          slot: idx,
          ...toNativeRect(nx, DESIGN_METRICS.battle.actorBaselineY, battlePetPx / LOGICAL_CANVAS.width, battlePetPx / LOGICAL_CANVAS.height, 'center'),
          zIndex: 10,
        })),
      },
      settlement: {
        card: { ...toNativeRect(DESIGN_METRICS.settlement.card.nx, DESIGN_METRICS.settlement.card.ny, DESIGN_METRICS.settlement.card.nw, DESIGN_METRICS.settlement.card.nh, 'center'), zIndex: 30 },
        btnReplay: { ...toNativeRect(DESIGN_METRICS.settlement.btnReplay.nx, DESIGN_METRICS.settlement.btnReplay.ny, DESIGN_METRICS.settlement.btnReplay.nw, DESIGN_METRICS.settlement.btnReplay.nh, 'center'), zIndex: 31, hitbox: 'full_rect' },
        btnContinue: { ...toNativeRect(DESIGN_METRICS.settlement.btnContinue.nx, DESIGN_METRICS.settlement.btnContinue.ny, DESIGN_METRICS.settlement.btnContinue.nw, DESIGN_METRICS.settlement.btnContinue.nh, 'center'), zIndex: 31, hitbox: 'full_rect' },
        btnHome: { ...toNativeRect(DESIGN_METRICS.settlement.btnHome.nx, DESIGN_METRICS.settlement.btnHome.ny, DESIGN_METRICS.settlement.btnHome.nw, DESIGN_METRICS.settlement.btnHome.nh, 'center'), zIndex: 31, hitbox: 'full_rect' },
      },
      finale: {
        card: { ...toNativeRect(DESIGN_METRICS.finale.card.nx, DESIGN_METRICS.finale.card.ny, DESIGN_METRICS.finale.card.nw, DESIGN_METRICS.finale.card.nh, 'center'), zIndex: 30 },
        btnPlayAgain: { ...toNativeRect(DESIGN_METRICS.finale.btnPlayAgain.nx, DESIGN_METRICS.finale.btnPlayAgain.ny, DESIGN_METRICS.finale.btnPlayAgain.nw, DESIGN_METRICS.finale.btnPlayAgain.nh, 'center'), zIndex: 31, hitbox: 'full_rect' },
        btnReplay: { ...toNativeRect(DESIGN_METRICS.finale.btnReplay.nx, DESIGN_METRICS.finale.btnReplay.ny, DESIGN_METRICS.finale.btnReplay.nw, DESIGN_METRICS.finale.btnReplay.nh, 'center'), zIndex: 31, hitbox: 'full_rect' },
        btnHome: { ...toNativeRect(DESIGN_METRICS.finale.btnHome.nx, DESIGN_METRICS.finale.btnHome.ny, DESIGN_METRICS.finale.btnHome.nw, DESIGN_METRICS.finale.btnHome.nh, 'center'), zIndex: 31, hitbox: 'full_rect' },
      },
    },
    flowAndStates: FLOW_AND_STATES,
    rhythm: {
      activePreset: ctx.activePreset,
      presets: {
        A: {
          classification: 'production_reference_approximation' as const,
          readonly: true,
          lightClashCycleMs: getClashCycleMs(ctx.presetA, false),
          heavyClashCycleMs: getClashCycleMs(ctx.presetA, true),
          paces: ctx.presetA,
        },
        B: {
          classification: 'owner_candidate_initial_gold_restored' as const,
          readonly: false,
          lightClashCycleMs: getClashCycleMs(ctx.presetB, false),
          heavyClashCycleMs: getClashCycleMs(ctx.presetB, true),
          paces: ctx.presetB,
        },
      },
      activeClashCycleMs: {
        light: getClashCycleMs(activePace, false),
        heavy: getClashCycleMs(activePace, true),
      },
      koFlyoutSpec: KO_FLYOUT_SPEC,
      runtimeEasings: RUNTIME_EASINGS,
      activeScriptTrace: ctx.scriptDetail ?? null,
    },
    productionPreservationChecklist: PRODUCTION_PRESERVATION_CHECKLIST,
    migrationBoundary: MIGRATION_BOUNDARY,
    nativeMapping: NATIVE_MAPPINGS,
    nativeBudgetLedger: buildNativeBudgetLedger({
      previewMode: ctx.previewMode,
      showSkillBanner: ctx.showSkillBanner,
    }),
    nativeConstraintsSnapshot: NATIVE_CONSTRAINTS_SNAPSHOT,
  };
}
