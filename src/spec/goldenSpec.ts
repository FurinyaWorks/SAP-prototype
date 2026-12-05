export type PageId = 'home' | 'shop' | 'battle' | 'settlement';
export type ViewportMode = 'desktop' | 'mobile_landscape';
export type PreviewMode = 'native' | 'design';
export type FpsSampleMode = '60fps' | '30fps' | 'frame_drop';
export type RhythmPresetId = 'A' | 'B';
export type BattleScriptId = 'standard' | 'skills_chain' | 'mutual_draw' | 'defeat';
export type SettlementOutcome = 'victory' | 'defeat' | 'draw';
export type NativeCapabilityTier = 'verified_native' | 'primitive_composed' | 'UNVERIFIED';
export type AnchorType = 'center' | 'top_left' | 'top_right' | 'bottom_left' | 'bottom_right' | 'top_center';

export const PROTOTYPE_VERSION = 'pass1-native-aligned-0.2.0';
export const PROTOTYPE_REVIEW_BASE_SHA = '00b46a957dd8464ec5a060d7a25d41f79659692b';
export const PRODUCTION_REF_SHA = '83402347b55d51ebaca644f782b6801e1ad3fd07';
export const LOGICAL_CANVAS = { width: 1280, height: 720 } as const;

/**
 * Pure rhythm / timing configuration (separated cleanly from visual scale and speed multiplier
 * so A/B rhythm experiments never get polluted by speed or badge scale changes).
 */
export interface PaceConfig {
  entryMs: number;
  landingHoldMs: number;
  startSkillWindupMs: number;
  independentDamageMs: number;
  buffMs: number;
  clashWindupMs: number;
  clashLungeMs: number;
  lightHitstopMs: number;
  heavyHitstopMs: number;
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
 * Group A (READ-ONLY): Production Reference Approximation from src/autopets/juice.lua PACES.comfortable.
 * Light clash: 175 + 160 + 70 + 160 + 115 + 100 = 780ms
 * Heavy clash: 175 + 160 + 110 + 120 + 115 + 100 = 780ms (extra 40ms hitstop absorbed by shorter bounce!)
 */
export const PRESET_A_PRODUCTION_APPROX: Readonly<PaceConfig> = Object.freeze({
  entryMs: 520,
  landingHoldMs: 180,
  startSkillWindupMs: 210,
  independentDamageMs: 260,
  buffMs: 400,
  clashWindupMs: 175,
  clashLungeMs: 160,
  lightHitstopMs: 70,
  heavyHitstopMs: 110,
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
 * Group B (OWNER CANDIDATE, independently editable): Snappier windup-lunge-hitstop feel for Pass 1 A/B comparison.
 * Does NOT claim to be measured Steam timing.
 */
export const PRESET_B_OWNER_CANDIDATE_DEFAULT: PaceConfig = {
  entryMs: 500,
  landingHoldMs: 360,
  startSkillWindupMs: 300,
  independentDamageMs: 240,
  buffMs: 340,
  clashWindupMs: 220,
  clashLungeMs: 115,
  lightHitstopMs: 90,
  heavyHitstopMs: 150,
  lightBounceMs: 155,
  heavyBounceMs: 115,
  recoilSettleMs: 110,
  recoilRestMs: 130,
  damagePopupMs: 680,
  normalFaintMs: 400,
  koFlyoutMs: 440,
  summonDropMs: 380,
  shiftSlideMs: 260,
  resultEventMs: 400,
  endFreezeMs: 560,
  emptyFieldTailMs: 240,
};

export function getClashCycleMs(config: PaceConfig, heavy: boolean): number {
  const hitstop = heavy ? config.heavyHitstopMs : config.lightHitstopMs;
  const bounce = heavy ? config.heavyBounceMs : config.lightBounceMs;
  return config.clashWindupMs + config.clashLungeMs + hitstop + bounce + config.recoilSettleMs + config.recoilRestMs;
}

export interface SliderMeta {
  key: keyof PaceConfig;
  label: string;
  luaKey: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  group: 'entry' | 'clash' | 'resolve';
}

export const PACE_TUNING_SLIDERS: SliderMeta[] = [
  { key: 'entryMs', label: '战斗开始 / 入场', luaKey: 'ENTRY_MS', unit: 'ms', min: 200, max: 1000, step: 10, group: 'entry' },
  { key: 'landingHoldMs', label: '落位停顿', luaKey: 'LANDING_HOLD_MS', unit: 'ms', min: 80, max: 800, step: 10, group: 'entry' },
  { key: 'startSkillWindupMs', label: '有效技能施放', luaKey: 'SKILL_CAST_MS', unit: 'ms', min: 120, max: 650, step: 10, group: 'entry' },
  { key: 'independentDamageMs', label: '独立伤害事件', luaKey: 'INDEP_DMG_MS', unit: 'ms', min: 140, max: 500, step: 10, group: 'entry' },
  { key: 'buffMs', label: '强化事件', luaKey: 'BUFF_MS', unit: 'ms', min: 180, max: 650, step: 10, group: 'entry' },
  { key: 'clashWindupMs', label: '碰撞蓄力', luaKey: 'CLASH_WINDUP_MS', unit: 'ms', min: 80, max: 400, step: 5, group: 'clash' },
  { key: 'clashLungeMs', label: '爆发前冲', luaKey: 'CLASH_LUNGE_MS', unit: 'ms', min: 60, max: 260, step: 5, group: 'clash' },
  { key: 'lightHitstopMs', label: '普攻顿帧', luaKey: 'LIGHT_HITSTOP_MS', unit: 'ms', min: 30, max: 200, step: 5, group: 'clash' },
  { key: 'heavyHitstopMs', label: '重击顿帧', luaKey: 'HEAVY_HITSTOP_MS', unit: 'ms', min: 50, max: 260, step: 5, group: 'clash' },
  { key: 'lightBounceMs', label: '普攻弹回', luaKey: 'LIGHT_BOUNCE_MS', unit: 'ms', min: 80, max: 280, step: 5, group: 'clash' },
  { key: 'heavyBounceMs', label: '重击弹回', luaKey: 'HEAVY_BOUNCE_MS', unit: 'ms', min: 60, max: 240, step: 5, group: 'clash' },
  { key: 'recoilSettleMs', label: '归位收敛', luaKey: 'RECOIL_SETTLE_MS', unit: 'ms', min: 50, max: 260, step: 5, group: 'clash' },
  { key: 'recoilRestMs', label: '撞后留白', luaKey: 'RECOIL_REST_MS', unit: 'ms', min: 40, max: 350, step: 10, group: 'clash' },
  { key: 'damagePopupMs', label: '伤害跳字生命周期', luaKey: 'DAMAGE_POPUP_MS', unit: 'ms', min: 300, max: 1200, step: 20, group: 'resolve' },
  { key: 'normalFaintMs', label: '普通阵亡', luaKey: 'NORMAL_FAINT_MS', unit: 'ms', min: 200, max: 750, step: 10, group: 'resolve' },
  { key: 'koFlyoutMs', label: '击飞退场', luaKey: 'KO_FLYOUT_MS', unit: 'ms', min: 220, max: 800, step: 10, group: 'resolve' },
  { key: 'summonDropMs', label: '召唤落地', luaKey: 'SUMMON_DROP_MS', unit: 'ms', min: 180, max: 700, step: 10, group: 'resolve' },
  { key: 'shiftSlideMs', label: '补位滑步', luaKey: 'SHIFT_SLIDE_MS', unit: 'ms', min: 120, max: 520, step: 10, group: 'resolve' },
  { key: 'endFreezeMs', label: '普通尾段定格', luaKey: 'END_FREEZE_MS', unit: 'ms', min: 160, max: 1200, step: 20, group: 'resolve' },
  { key: 'emptyFieldTailMs', label: '空场尾段定格', luaKey: 'EMPTY_FIELD_TAIL_MS', unit: 'ms', min: 80, max: 800, step: 20, group: 'resolve' },
];

/**
 * Single source of truth for actual rendered sizes across all 4 pages in 1280x720 logical pixels.
 * Both React components and Golden Spec JSON export consume these exact numbers.
 */
export const DESIGN_METRICS = {
  home: {
    titleCenter: { nx: 0.5, ny: 0.215, nw: 0.5, nh: 0.24 },
    menuButtons: [
      { id: 'btn_arena', label: '单人竞技场', nx: 0.5, ny: 0.555, nw: 0.26, nh: 0.082 },
      { id: 'btn_tournament', label: '1+7 AI 淘汰赛', nx: 0.5, ny: 0.655, nw: 0.26, nh: 0.076 },
      { id: 'btn_almanac', label: '图鉴', nx: 0.432, ny: 0.75, nw: 0.124, nh: 0.072 },
      { id: 'btn_settings', label: '设置', nx: 0.568, ny: 0.75, nw: 0.124, nh: 0.072 },
    ],
    paradePetPx: 102,
    paradeRoadY: 548,
    paradeRoadHeight: 96,
  },
  shop: {
    petBasePx: 104,
    foodBasePx: 96,
    badgeBaseW: 44,
    badgeBaseH: 42,
    badgeBaseFontPx: 21,
    hudTopLeft: { nx: 0.016, ny: 0.024, badgeW: 104, badgeH: 52, gapPx: 10 },
    hudTopRight: { nx: 0.984, ny: 0.024, iconPx: 48, gapPx: 8 },
    upperRoadBand: { yPx: 258, heightPx: 106 },
    lowerRoadBand: { yPx: 445, heightPx: 106 },
    teamSlotsX: [0.285, 0.37, 0.455, 0.54, 0.625] as const,
    teamSlotsY: 0.425,
    battleSignPos: { nx: 0.715, ny: 0.315 },
    shopPetSlotsX: [0.285, 0.37, 0.455, 0.54] as const,
    shopFoodSlotsX: [0.665, 0.75] as const,
    shopRowY: 0.685,
    goldSignPos: { nx: 0.185, ny: 0.565 },
    bottomLeftReroll: { nx: 0.018, ny: 0.848, nw: 0.215, nh: 0.126, anchor: 'top_left' as AnchorType },
    bottomCenterBlankZone: { xStart: 0.245, xEnd: 0.715, heightRatio: 0.152 },
    bottomRightEndTurn: { nx: 0.73, ny: 0.848, nw: 0.252, nh: 0.126, anchor: 'top_left' as AnchorType },
  },
  battle: {
    petBasePx: 114,
    badgeBaseW: 44,
    badgeBaseH: 42,
    badgeBaseFontPx: 21,
    badgeScaleFactor: 1.04,
    fastForwardBtn: { nx: 0.5, ny: 0.078, nw: 0.072, nh: 0.105, anchor: 'center' as AnchorType },
    topRightMenuBtn: { nx: 0.964, ny: 0.06, nw: 0.038, nh: 0.067, anchor: 'center' as AnchorType },
    unifiedTrackBand: { yPx: 422, heightPx: 128 },
    leftTeamSlotsX: [0.095, 0.175, 0.255, 0.335, 0.415] as const,
    rightTeamSlotsX: [0.585, 0.665, 0.745, 0.825, 0.905] as const,
    actorBaselineY: 0.685,
    clashCenterX: 0.5,
    bottomLeftName: { nx: 0.065, ny: 0.952, nw: 0.095, nh: 0.044, anchor: 'center' as AnchorType },
    bottomRightName: { nx: 0.935, ny: 0.952, nw: 0.095, nh: 0.044, anchor: 'center' as AnchorType },
  },
  settlement: {
    card: { nx: 0.5, ny: 0.5, nw: 0.36, nh: 0.58, anchor: 'center' as AnchorType },
    continueBtn: { nx: 0.545, ny: 0.705, nw: 0.195, nh: 0.078, anchor: 'center' as AnchorType },
    replayBtn: { nx: 0.39, ny: 0.705, nw: 0.088, nh: 0.078, anchor: 'center' as AnchorType },
  },
} as const;

export const GOLDEN_PALETTE = {
  skyTop: '#4CAEF8',
  skyBottom: '#78C7FF',
  cloudFill: '#BCE8FF',
  cloudHighlight: '#D8F3FF',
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
  orangePrimary: '#FF7913',
  orangeBevel: '#D95D08',
  orangeHover: '#FF8C2E',
  hudBadgeBg: '#ECECEC',
  hudBadgeBevel: '#D1D1D1',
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
  battleFastForwardBg: 'rgba(34, 52, 74, 0.62)',
  battleNameplateBg: 'rgba(20, 44, 18, 0.55)',
} as const;

/**
 * Real JS easing functions executed by timelineEngine.ts AND exported verbatim into Golden Spec JSON.
 */
export const RUNTIME_EASINGS = {
  entryHop: { name: 'easeOutCubic', formula: '1 - (1 - t)^3' },
  clashWindup: { name: 'easeInQuad', formula: 't^2' },
  clashLunge: { name: 'easeOutCubic', formula: '1 - (1 - t)^3' },
  recoilBounce: { name: 'easeOutBack', formula: '1 + 2.70158*(t-1)^3 + 1.70158*(t-1)^2' },
  koArc: { name: 'parabolicLinearX', formula: 'x: linear, y: -sin(pi*t)*0.25 + 0.12*t^2' },
  normalFaint: { name: 'easeInQuadAlphaStep32', formula: 'quantizeAlpha(1 - t^1.6, step=32)' },
  summonDrop: { name: 'easeOutBack', formula: '1 + 2.70158*(t-1)^3 + 1.70158*(t-1)^2' },
  shiftSlide: { name: 'easeOutCubic', formula: '1 - (1 - t)^3' },
  damagePopup: { name: 'easeOutCubic', formula: '1 - (1 - t)^3' },
} as const;

/**
 * Miliastra discrete alpha quantization (§3.2.3).
 * Alpha in 0..255 with default step=32, preserving exact 0 and 255 endpoints.
 */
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
  native: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

/**
 * Converts normalized 0..1 rect with explicit anchor to Miliastra center-origin Y-up coordinates (§3.2.1).
 */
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
 * Read-only Production Platform Constraints Snapshot (§3.2, SHA 83402347b55d51ebaca644f782b6801e1ad3fd07).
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
    note: 'Historical build reference only; not a live GIL measurement of this browser prototype.',
  },
  crossPageReusedNodes: [
    'SkillGlow1',
    'SkillGlow2',
    'ImpactOuter',
    'ImpactInner',
    'ProjTrail',
    'ProjCore',
    'Dust1',
    'Dust2',
    'EnemyHeartIcon',
    'EnemyWinIcon',
    'EnemyRoundIcon',
    'BtnPrevIcon',
    'BtnPauseIcon',
    'BtnNextIcon',
    'BtnSkipIcon',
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
    pineTree: 105098,
    stone: 105071,
    flower: 105134,
  },
  alphaQuantization: {
    range: [0, 255],
    defaultStep: 32,
    parentContainerOpacitySupported: false,
    hitFlashStrategy: 'Independent FlashOverlay node (avoid duplicating full pet layers)',
  },
} as const;

export interface NativeMappingItem {
  id: string;
  element: string;
  tier: NativeCapabilityTier;
  nativeAssetIds: number[];
  estimatedControls: number;
  reusedFrom: string;
  migrationNote: string;
}

export const NATIVE_MAPPINGS: NativeMappingItem[] = [
  {
    id: 'bg_sky_layers',
    element: '分层背景（天空/云/远山/灌木/草条纹）',
    tier: 'verified_native',
    nativeAssetIds: [106096, 105101, 105102, 105103, 100003, 105135, 105136, 100001],
    estimatedControls: 24,
    reusedFrom: '重组现有 BattleRightBg(9) 与草地背景容器，净增量控制在 0 内',
    migrationNote: '100002-100006 禁设 imageType；原生模式下土路采用矩形+端点椭圆组合，避免自由贝塞尔曲线',
  },
  {
    id: 'shop_double_road',
    element: '商店双土路与石板槽位 + 木牌',
    tier: 'primitive_composed',
    nativeAssetIds: [100001, 100002, 105071],
    estimatedControls: 22,
    reusedFrom: '复用商店旧栏位底板与槽位容器',
    migrationNote: '用矩形带(100001)+石板底(105071/100002)组合，替代波浪 SVG Path',
  },
  {
    id: 'hud_top_badges',
    element: '左上角白底漫画 HUD 徽章（金币/爱心/奖杯/沙漏）',
    tier: 'verified_native',
    nativeAssetIds: [107370, 105077, 103102, 105115, 103139],
    estimatedControls: 16,
    reusedFrom: '替换旧顶栏文本与图标控件，保留 15 跨页节点不动',
    migrationNote: '浅色底板(107370) + 已有生产图标 ID + 描边数字',
  },
  {
    id: 'orange_cta_buttons',
    element: '亮橙色主按钮（刷新/结束回合/首页菜单）',
    tier: 'primitive_composed',
    nativeAssetIds: [107268, 100001, 100126, 100161],
    estimatedControls: 18,
    reusedFrom: '替换原有棕色木头底栏与按钮，净增 ≤0',
    migrationNote: '原生模式下仅保留单层黑框+底板+独立点击热区，移除额外双层白外框与多阴影成本',
  },
  {
    id: 'stat_badges',
    element: '脚下攻血徽章（攻击拳头/红心 + 描边字）',
    tier: 'verified_native',
    nativeAssetIds: [110018, 103102],
    estimatedControls: 0,
    reusedFrom: '计入现有 13 槽共享动物池（11×44 + 2×20），不重复累加',
    migrationNote: '生产原生使用 110018 攻击拳头与 103102 红心，浏览器矢量盾/心仅作视觉参照',
  },
  {
    id: 'pet_white_sticker_halo',
    element: '动物外围粗白贴纸描边',
    tier: 'UNVERIFIED',
    nativeAssetIds: [],
    estimatedControls: 0,
    reusedFrom: '无免费双层描边能力',
    migrationNote: '千星不支持免费 SVG 双层外白描边；Native Constraints Preview 默认关闭该效果',
  },
  {
    id: 'hit_flash_overlay',
    element: '受击闪白（独立 FlashOverlay）',
    tier: 'verified_native',
    nativeAssetIds: [106025, 100002],
    estimatedControls: 0,
    reusedFrom: '复用动物槽位内单一 FlashOverlay 节点',
    migrationNote: 'Native Preview 用柔和圆形闪白叠加，不复制整只动物图层',
  },
  {
    id: 'skill_yellow_banner',
    element: '战斗顶部黄色技能大横幅',
    tier: 'UNVERIFIED',
    nativeAssetIds: [107268],
    estimatedControls: 4,
    reusedFrom: '新增独立横幅控件（默认关闭）',
    migrationNote: 'Steam 原版未验证该横幅；默认关闭并标为 UNVERIFIED，需 Owner 决策是否保留',
  },
];

export interface NativeBudgetEstimate {
  baselineProdControls: number;
  limitControls: number;
  estimatedAdded: number;
  estimatedRemoved: number;
  estimatedReused: number;
  netDelta: number;
  projectedTotal: number;
  maxDirectChildrenEstimate: number;
  maxDirectChildrenLimit: number;
  sharedAnimalPoolSlotsUsed: number;
  sharedAnimalPoolSlotsLimit: number;
  crossPageReusedNodesPreserved: number;
  overBudgetWarning: boolean;
  unverifiedCount: number;
  unknownCostItems: string[];
}

export function computeNativeBudgetEstimate(opts: {
  previewMode: PreviewMode;
  showSkillBanner: boolean;
}): NativeBudgetEstimate {
  // Account cleanly for replacing old bottom wood bar, right split battle panel, and tutorial bar
  const removedOldControls = 34; // Old tutorial bar (10) + bottom wood bar (12) + BattleRightBg split chrome (9) + prompt strip (3)
  const baseAdded = 30; // Layered sky/roads/signs/HUD badges/settlement crest (within <=0 net delta target!)
  const bannerExtra = opts.showSkillBanner ? 4 : 0;
  const designPreviewExtra = opts.previewMode === 'design' ? 18 : 0; // Extra double-white borders & custom SVG paths

  const estimatedAdded = baseAdded + bannerExtra + designPreviewExtra;
  const netDelta = estimatedAdded - removedOldControls;
  const projectedTotal = NATIVE_CONSTRAINTS_SNAPSHOT.historicalBaselines.singlePlayerProdControls + netDelta;
  const overBudgetWarning = projectedTotal > NATIVE_CONSTRAINTS_SNAPSHOT.limits.maxControlsPerGroup || netDelta > 0;

  return {
    baselineProdControls: NATIVE_CONSTRAINTS_SNAPSHOT.historicalBaselines.singlePlayerProdControls,
    limitControls: NATIVE_CONSTRAINTS_SNAPSHOT.limits.maxControlsPerGroup,
    estimatedAdded,
    estimatedRemoved: removedOldControls,
    estimatedReused: 15 + 13, // 15 cross-page image nodes + 13 shared animal pool slots
    netDelta,
    projectedTotal,
    maxDirectChildrenEstimate: 32,
    maxDirectChildrenLimit: NATIVE_CONSTRAINTS_SNAPSHOT.limits.maxDirectChildrenPerContainer,
    sharedAnimalPoolSlotsUsed: 10, // 5v5 full battle uses 10 of 13 shared slots
    sharedAnimalPoolSlotsLimit: NATIVE_CONSTRAINTS_SNAPSHOT.limits.sharedAnimalPool.totalSlots,
    crossPageReusedNodesPreserved: NATIVE_CONSTRAINTS_SNAPSHOT.crossPageReusedNodes.length,
    overBudgetWarning,
    unverifiedCount: NATIVE_MAPPINGS.filter((m) => m.tier === 'UNVERIFIED').length,
    unknownCostItems: [
      '中文字体自定义粗描边宽度上限（需千星真机复测）',
      '106 项动物实际贴图/图元层数（未接入生产资产，本原型使用等体积占位）',
      '实际 GIL 包体与 Lua 字节增量（仅浏览器原型估算，非真实构建测量）',
    ],
  };
}

export interface GoldenSpecContext {
  activePage: PageId;
  previewMode: PreviewMode;
  viewportMode: ViewportMode;
  fpsMode: FpsSampleMode;
  activePreset: RhythmPresetId;
  presetA: PaceConfig;
  presetB: PaceConfig;
  visualScale: VisualScaleConfig;
  speedMultiplier: 1 | 2 | 3;
  activeScriptId: BattleScriptId;
  showSkillBanner: boolean;
  audioArbiterEnabled: boolean;
  scriptMeta?: {
    id: BattleScriptId;
    completeness: 'complete' | 'segment';
    outcome: SettlementOutcome;
    totalDurationMs: number;
    sfxEventCount: number;
    phaseTimestamps: Array<{ actLabel: string; startMs: number; endMs: number }>;
  };
}

export function buildGoldenSpec(ctx: GoldenSpecContext) {
  const activePace = ctx.activePreset === 'A' ? ctx.presetA : ctx.presetB;
  const shopPetPx = Math.round(DESIGN_METRICS.shop.petBasePx * ctx.visualScale.petScale);
  const battlePetPx = Math.round(DESIGN_METRICS.battle.petBasePx * ctx.visualScale.petScale);
  const shopBadgeW = Math.round(DESIGN_METRICS.shop.badgeBaseW * ctx.visualScale.badgeScale);
  const battleBadgeW = Math.round(
    DESIGN_METRICS.battle.badgeBaseW * ctx.visualScale.badgeScale * DESIGN_METRICS.battle.badgeScaleFactor
  );
  const budget = computeNativeBudgetEstimate({
    previewMode: ctx.previewMode,
    showSkillBanner: ctx.showSkillBanner,
  });

  return {
    meta: {
      schemaVersion: '2.0.0-pass1',
      status: 'draft' as const,
      approvalScope: 'pass1_core_4_screens' as const,
      prototypeVersion: PROTOTYPE_VERSION,
      prototypeReviewBaseSha: PROTOTYPE_REVIEW_BASE_SHA,
      productionRefSha: PRODUCTION_REF_SHA,
      activeSnapshot: {
        page: ctx.activePage,
        previewMode: ctx.previewMode,
        viewportMode: ctx.viewportMode,
        fpsMode: ctx.fpsMode,
        rhythmPreset: ctx.activePreset,
        speedMultiplier: ctx.speedMultiplier,
        battleScript: ctx.activeScriptId,
        showSkillBanner: ctx.showSkillBanner,
        audioArbiterEnabled: ctx.audioArbiterEnabled,
      },
      referenceSources: [
        'Steam Super Auto Pets Shop reference (/public/assets/aistudio/image_e0249e69.png)',
        'Steam Super Auto Pets Battle reference (/public/assets/aistudio/image_3a199cc1.png)',
        `Production snapshot SHA ${PRODUCTION_REF_SHA} (PACES.comfortable, 2-channel audio contract, 996 control limit)`,
      ],
      unverifiedItems: [
        'Group B 节奏为 Owner 候选参数，非 Steam 原版实测帧数据',
        'Web Audio 合成音仅作占位，不等价于千星真实音频资产音色与尾音',
        '动物白外框描边与黄色技能大横幅标为 UNVERIFIED，需产品与原生评审确认',
        '浏览器估算预算不替代千星真实构建控件、Lua 字节与 GIL 体积测量',
      ],
    },
    palette: GOLDEN_PALETTE,
    typography: {
      fontCandidates: ['Fredoka (Web Preview)', 'Noto Sans SC Heavy', 'Miliastra Native Default Bold (Production Target)'],
      strokeColor: GOLDEN_PALETTE.inkBlack,
      shopStatFontPx: Math.round(DESIGN_METRICS.shop.badgeBaseFontPx * ctx.visualScale.badgeScale),
      battleStatFontPx: Math.round(
        DESIGN_METRICS.battle.badgeBaseFontPx * ctx.visualScale.badgeScale * DESIGN_METRICS.battle.badgeScaleFactor
      ),
      damagePopupFontPx: Math.round(54 * ctx.visualScale.badgeScale),
      hudNumberFontPx: 28,
      buttonLabelFontPx: 32,
    },
    actualRenderedSizes: {
      logicalCanvas: LOGICAL_CANVAS,
      visualScale: ctx.visualScale,
      shopPetPx,
      shopFoodPx: Math.round(DESIGN_METRICS.shop.foodBasePx * ctx.visualScale.petScale),
      battlePetPx,
      homeParadePetPx: DESIGN_METRICS.home.paradePetPx,
      shopBadgePx: { width: shopBadgeW, height: Math.round(DESIGN_METRICS.shop.badgeBaseH * ctx.visualScale.badgeScale) },
      battleBadgePx: {
        width: battleBadgeW,
        height: Math.round(
          DESIGN_METRICS.battle.badgeBaseH * ctx.visualScale.badgeScale * DESIGN_METRICS.battle.badgeScaleFactor
        ),
      },
    },
    layout: {
      coordinateContract: NATIVE_CONSTRAINTS_SNAPSHOT.canvas,
      home: {
        title: {
          ...toNativeRect(
            DESIGN_METRICS.home.titleCenter.nx,
            DESIGN_METRICS.home.titleCenter.ny,
            DESIGN_METRICS.home.titleCenter.nw,
            DESIGN_METRICS.home.titleCenter.nh,
            'center'
          ),
          zIndex: 20,
          hitbox: 'none',
        },
        buttons: DESIGN_METRICS.home.menuButtons.map((b) => ({
          id: b.id,
          label: b.label,
          ...toNativeRect(b.nx, b.ny, b.nw, b.nh, 'center'),
          zIndex: 20,
          hitbox: 'independent_full_rect',
        })),
      },
      shop: {
        upperRoad: toNativeRect(
          0,
          DESIGN_METRICS.shop.upperRoadBand.yPx / LOGICAL_CANVAS.height,
          1,
          DESIGN_METRICS.shop.upperRoadBand.heightPx / LOGICAL_CANVAS.height,
          'top_left'
        ),
        lowerRoad: toNativeRect(
          0,
          DESIGN_METRICS.shop.lowerRoadBand.yPx / LOGICAL_CANVAS.height,
          1,
          DESIGN_METRICS.shop.lowerRoadBand.heightPx / LOGICAL_CANVAS.height,
          'top_left'
        ),
        teamSlots: DESIGN_METRICS.shop.teamSlotsX.map((nx, idx) => ({
          slot: idx,
          ...toNativeRect(
            nx,
            DESIGN_METRICS.shop.teamSlotsY,
            shopPetPx / LOGICAL_CANVAS.width,
            shopPetPx / LOGICAL_CANVAS.height,
            'center'
          ),
          zIndex: 10,
          hitbox: 'slot_interactive_button',
        })),
        shopPetSlots: DESIGN_METRICS.shop.shopPetSlotsX.map((nx, idx) => ({
          slot: idx,
          ...toNativeRect(
            nx,
            DESIGN_METRICS.shop.shopRowY,
            shopPetPx / LOGICAL_CANVAS.width,
            shopPetPx / LOGICAL_CANVAS.height,
            'center'
          ),
          zIndex: 10,
          hitbox: 'slot_interactive_button',
        })),
        shopFoodSlots: DESIGN_METRICS.shop.shopFoodSlotsX.map((nx, idx) => ({
          slot: idx,
          ...toNativeRect(
            nx,
            DESIGN_METRICS.shop.shopRowY,
            DESIGN_METRICS.shop.foodBasePx / LOGICAL_CANVAS.width,
            DESIGN_METRICS.shop.foodBasePx / LOGICAL_CANVAS.height,
            'center'
          ),
          zIndex: 10,
          hitbox: 'slot_interactive_button',
        })),
        bottomLeftReroll: {
          ...toNativeRect(
            DESIGN_METRICS.shop.bottomLeftReroll.nx,
            DESIGN_METRICS.shop.bottomLeftReroll.ny,
            DESIGN_METRICS.shop.bottomLeftReroll.nw,
            DESIGN_METRICS.shop.bottomLeftReroll.nh,
            DESIGN_METRICS.shop.bottomLeftReroll.anchor
          ),
          zIndex: 20,
          hitbox: 'independent_full_rect',
        },
        bottomRightEndTurn: {
          ...toNativeRect(
            DESIGN_METRICS.shop.bottomRightEndTurn.nx,
            DESIGN_METRICS.shop.bottomRightEndTurn.ny,
            DESIGN_METRICS.shop.bottomRightEndTurn.nw,
            DESIGN_METRICS.shop.bottomRightEndTurn.nh,
            DESIGN_METRICS.shop.bottomRightEndTurn.anchor
          ),
          zIndex: 20,
          hitbox: 'independent_full_rect',
        },
      },
      battle: {
        unifiedTrack: toNativeRect(
          0,
          DESIGN_METRICS.battle.unifiedTrackBand.yPx / LOGICAL_CANVAS.height,
          1,
          DESIGN_METRICS.battle.unifiedTrackBand.heightPx / LOGICAL_CANVAS.height,
          'top_left'
        ),
        fastForwardBtn: {
          ...toNativeRect(
            DESIGN_METRICS.battle.fastForwardBtn.nx,
            DESIGN_METRICS.battle.fastForwardBtn.ny,
            DESIGN_METRICS.battle.fastForwardBtn.nw,
            DESIGN_METRICS.battle.fastForwardBtn.nh,
            DESIGN_METRICS.battle.fastForwardBtn.anchor
          ),
          zIndex: 20,
          hitbox: 'independent_full_rect',
        },
        topRightMenuBtn: {
          ...toNativeRect(
            DESIGN_METRICS.battle.topRightMenuBtn.nx,
            DESIGN_METRICS.battle.topRightMenuBtn.ny,
            DESIGN_METRICS.battle.topRightMenuBtn.nw,
            DESIGN_METRICS.battle.topRightMenuBtn.nh,
            DESIGN_METRICS.battle.topRightMenuBtn.anchor
          ),
          zIndex: 20,
          hitbox: 'independent_full_rect',
        },
        leftTeamSlots: DESIGN_METRICS.battle.leftTeamSlotsX.map((nx, idx) => ({
          slot: idx,
          ...toNativeRect(
            nx,
            DESIGN_METRICS.battle.actorBaselineY,
            battlePetPx / LOGICAL_CANVAS.width,
            battlePetPx / LOGICAL_CANVAS.height,
            'center'
          ),
          zIndex: 10,
        })),
        rightTeamSlots: DESIGN_METRICS.battle.rightTeamSlotsX.map((nx, idx) => ({
          slot: idx,
          ...toNativeRect(
            nx,
            DESIGN_METRICS.battle.actorBaselineY,
            battlePetPx / LOGICAL_CANVAS.width,
            battlePetPx / LOGICAL_CANVAS.height,
            'center'
          ),
          zIndex: 10,
        })),
      },
      settlement: {
        card: {
          ...toNativeRect(
            DESIGN_METRICS.settlement.card.nx,
            DESIGN_METRICS.settlement.card.ny,
            DESIGN_METRICS.settlement.card.nw,
            DESIGN_METRICS.settlement.card.nh,
            'center'
          ),
          zIndex: 30,
        },
        continueBtn: {
          ...toNativeRect(
            DESIGN_METRICS.settlement.continueBtn.nx,
            DESIGN_METRICS.settlement.continueBtn.ny,
            DESIGN_METRICS.settlement.continueBtn.nw,
            DESIGN_METRICS.settlement.continueBtn.nh,
            'center'
          ),
          zIndex: 31,
          hitbox: 'independent_full_rect',
        },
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
          classification: 'owner_candidate' as const,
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
      runtimeEasings: RUNTIME_EASINGS,
      activeScriptSummary: ctx.scriptMeta ?? null,
    },
    nativeMapping: NATIVE_MAPPINGS,
    nativeBudgetEstimate: budget,
    nativeConstraintsSnapshot: NATIVE_CONSTRAINTS_SNAPSHOT,
  };
}
