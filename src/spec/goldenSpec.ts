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
  },
  battle: {
    petBasePx: 114,
    badgeBaseW: 46,
    badgeBaseH: 43,
    badgeBaseFontPx: 21,
    badgeScaleFactor: 1.04,
    fastForwardBtn: { nx: 0.465, ny: 0.075, nw: 0.074, nh: 0.098, anchor: 'center' as AnchorType },
    pauseBtn: { nx: 0.542, ny: 0.075, nw: 0.064, nh: 0.098, anchor: 'center' as AnchorType },
    topRightMenuBtn: { nx: 0.964, ny: 0.06, nw: 0.038, nh: 0.067, anchor: 'center' as AnchorType },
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
    element: 'B 组冲击力演出 + 独立受击闪白层 + 双通道语义音频仲裁',
    tier: 'verified_native',
    migrationTag: 'PRODUCT_TARGET',
    nativeAssetIds: [100004, 100005, 100006, 106025],
    reusedFrom: '严格保留全部 15 个跨页投喂复用节点 (SkillGlow/Impact/Proj/Dust/PlaybackIcons)',
    note: '逐图元离散 alpha_step=32，逻辑抢占同步停止底层音频节点',
  },
  {
    id: 'pet_white_halo',
    element: '宠物额外白色外框描边（Design 预览项）',
    tier: 'UNVERIFIED',
    migrationTag: 'PROTOTYPE_ONLY',
    nativeAssetIds: [],
    reusedFrom: 'Native 约束模式下默认关闭',
    note: 'UNVERIFIED：生产需确认是否由单图贴图自带而非多控件叠层',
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
];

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
    '主菜单（单人竞技场 + 本地八席吃鸡 + 图鉴 + 极简设置，去千星奇域后缀）',
    '商店双自然土路（最多5宠+2食+奖励位）、浅色HUD、底部中央上下文操作区',
    '首次出战队伍前后缀命名弹窗（仅在进入首场战斗前触发）',
    'B 组战斗冲击力曲线（强顿帧、easeOutBack 弹性回弹、连续起跳抛物线旋转击飞）与暂停/倍速/菜单',
    '小局结算（回看/下一轮/返回大厅含退出确认）与整局4态终局结算（再来一局，无下一轮）',
    '图鉴（106项分类结构、阶位与详情浏览）与八席排行（图形化排名/存活/淘汰）',
    '极简正式设置（仅默认战斗倍速 1x/2x/3x 与关闭）',
  ],
  UI_MOCK_ONLY: [
    '商店轻量 Mock 经济、固定商店货池与轻量拖拽/合并样本（生产沿用完整 Turtle Pack 规则）',
    '图鉴代表性样本数据与翻页（生产接入完整 106 项数据：60宠+1树懒+7召唤+27食+11装）',
    '八席排行固定 8 席模拟数据（生产接入真实 1+7 AI 房间状态）',
    '战斗菜单中的单步后退/单步前进按钮（仅表达视觉与交互意图，生产保留现有真实回放状态机）',
    'Web Audio 占位合成音效（生产接入千星真实音频资产，保留双通道语义仲裁契约）',
  ],
  PROTOTYPE_ONLY: [
    '顶部工作台（页面直达切换、16:9 / 19.5:9 横屏切换、Native/Design 预览、纯净画布）',
    '战斗 A/B 节奏一键对照切换与剧本选择（胜/负/平/片段）',
    '高级工具抽屉（滑条调参、构图参考线、30/60fps/掉帧采样、黄色横幅实验开关、预算映射表、Draft Spec 导出、终局四态直达切换）',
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
        'Web Audio 为占位合成音，不等价于千星真实音频资源音色与尾音长度',
        '宠物额外白色外框与黄色技能大横幅标为 UNVERIFIED 且在 Native 模式下默认关闭',
        '实际生产 GIL 控件净增量、Lua 字节与千星真机中文字体描边效果标为 UNKNOWN，须第二棒实测',
      ],
    },
    palette: GOLDEN_PALETTE,
    typography: {
      colorSchemeLock: 'light only (prevents browser Auto Dark Mode HUD/dice inversion)',
      tiers: {
        title: { fontPx: '36-82', strokePx: 3.6, letterSpacing: '0.04em' },
        button: { fontPx: '18-34', strokePx: 2.4, letterSpacing: '0.04em' },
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
      },
      battle: {
        fastForwardBtn: { ...toNativeRect(DESIGN_METRICS.battle.fastForwardBtn.nx, DESIGN_METRICS.battle.fastForwardBtn.ny, DESIGN_METRICS.battle.fastForwardBtn.nw, DESIGN_METRICS.battle.fastForwardBtn.nh, 'center'), zIndex: 20, hitbox: 'full_rect' },
        pauseBtn: { ...toNativeRect(DESIGN_METRICS.battle.pauseBtn.nx, DESIGN_METRICS.battle.pauseBtn.ny, DESIGN_METRICS.battle.pauseBtn.nw, DESIGN_METRICS.battle.pauseBtn.nh, 'center'), zIndex: 20, hitbox: 'full_rect' },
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
    migrationBoundary: MIGRATION_BOUNDARY,
    nativeMapping: NATIVE_MAPPINGS,
    nativeBudgetLedger: buildNativeBudgetLedger({
      previewMode: ctx.previewMode,
      showSkillBanner: ctx.showSkillBanner,
    }),
    nativeConstraintsSnapshot: NATIVE_CONSTRAINTS_SNAPSHOT,
  };
}
