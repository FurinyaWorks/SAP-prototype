export type PageId = 'home' | 'shop' | 'battle' | 'settlement';
export type ViewportMode = 'desktop' | 'mobile';
export type BattleScriptId = 'standard' | 'skills_chain' | 'mutual_draw';
export type SettlementOutcome = 'victory' | 'defeat' | 'draw';

export interface PaceConfig {
  entryMs: number;
  landingHoldMs: number;
  startSkillWindupMs: number;
  clashWindupMs: number;
  clashLungeMs: number;
  lightHitstopMs: number;
  heavyHitstopMs: number;
  recoilRestMs: number;
  damagePopupMs: number;
  koFlyoutMs: number;
  summonDropMs: number;
  shiftSlideMs: number;
  endFreezeMs: number;
  speedMultiplier: 1 | 2 | 3;
  petScale: number;
  badgeScale: number;
}

export const DEFAULT_PACE_CONFIG: PaceConfig = {
  entryMs: 520,
  landingHoldMs: 420,
  startSkillWindupMs: 380,
  clashWindupMs: 240,
  clashLungeMs: 115,
  lightHitstopMs: 95,
  heavyHitstopMs: 165,
  recoilRestMs: 290,
  damagePopupMs: 720,
  koFlyoutMs: 420,
  summonDropMs: 360,
  shiftSlideMs: 250,
  endFreezeMs: 780,
  speedMultiplier: 1,
  petScale: 1.0,
  badgeScale: 1.0,
};

export interface SliderMeta {
  key: keyof Omit<PaceConfig, 'speedMultiplier'>;
  label: string;
  luaKey: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  group: 'entry' | 'clash' | 'resolve' | 'scale';
}

export const TUNING_SLIDERS: SliderMeta[] = [
  { key: 'entryMs', label: '入场时长', luaKey: 'ENTRY_MS', unit: 'ms', min: 200, max: 1000, step: 10, group: 'entry' },
  { key: 'landingHoldMs', label: '落位停顿', luaKey: 'LANDING_HOLD_MS', unit: 'ms', min: 100, max: 900, step: 10, group: 'entry' },
  { key: 'startSkillWindupMs', label: '开场技前摇', luaKey: 'START_SKILL_WINDUP_MS', unit: 'ms', min: 150, max: 800, step: 10, group: 'entry' },
  { key: 'clashWindupMs', label: '碰撞蓄力', luaKey: 'CLASH_WINDUP_MS', unit: 'ms', min: 100, max: 500, step: 5, group: 'clash' },
  { key: 'clashLungeMs', label: '爆发前冲', luaKey: 'CLASH_LUNGE_MS', unit: 'ms', min: 50, max: 260, step: 5, group: 'clash' },
  { key: 'lightHitstopMs', label: '普攻顿帧', luaKey: 'LIGHT_HITSTOP_MS', unit: 'ms', min: 30, max: 220, step: 5, group: 'clash' },
  { key: 'heavyHitstopMs', label: '重击顿帧', luaKey: 'HEAVY_HITSTOP_MS', unit: 'ms', min: 60, max: 320, step: 5, group: 'clash' },
  { key: 'recoilRestMs', label: '归位呼吸间隔', luaKey: 'RECOIL_REST_MS', unit: 'ms', min: 100, max: 650, step: 10, group: 'clash' },
  { key: 'damagePopupMs', label: '伤害跳字停留', luaKey: 'DAMAGE_POPUP_MS', unit: 'ms', min: 300, max: 1400, step: 20, group: 'resolve' },
  { key: 'koFlyoutMs', label: '阵亡飞出', luaKey: 'KO_FLYOUT_MS', unit: 'ms', min: 180, max: 800, step: 10, group: 'resolve' },
  { key: 'summonDropMs', label: '召唤落地', luaKey: 'SUMMON_DROP_MS', unit: 'ms', min: 150, max: 700, step: 10, group: 'resolve' },
  { key: 'shiftSlideMs', label: '补位滑步', luaKey: 'SHIFT_SLIDE_MS', unit: 'ms', min: 100, max: 550, step: 10, group: 'resolve' },
  { key: 'endFreezeMs', label: '终局定格', luaKey: 'END_FREEZE_MS', unit: 'ms', min: 250, max: 1500, step: 20, group: 'resolve' },
  { key: 'petScale', label: '动物缩放比例', luaKey: 'PET_SCALE', unit: 'x', min: 0.75, max: 1.35, step: 0.05, group: 'scale' },
  { key: 'badgeScale', label: '攻血徽章比例', luaKey: 'BADGE_SCALE', unit: 'x', min: 0.75, max: 1.35, step: 0.05, group: 'scale' },
];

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

export const NORMALIZED_LAYOUT = {
  referenceCanvas: { width: 1280, height: 720 },
  home: {
    titleCenter: { x: 0.5, y: 0.22 },
    primaryMenuStack: { x: 0.5, y: 0.54, buttonWidth: 0.27, buttonHeight: 0.095, gap: 0.022 },
    paradeTrackY: 0.84,
  },
  shop: {
    hudTopLeft: { x: 0.015, y: 0.022, badgeHeight: 0.088, gap: 0.012 },
    hudTopRight: { x: 0.985, y: 0.022, iconSize: 0.078, gap: 0.01 },
    upperRoadBand: { yTop: 0.355, yBottom: 0.505 },
    lowerRoadBand: { yTop: 0.615, yBottom: 0.765 },
    teamSlotsX: [0.285, 0.37, 0.455, 0.54, 0.625],
    teamSlotsY: 0.425,
    battleSignPos: { x: 0.715, y: 0.315 },
    shopPetSlotsX: [0.285, 0.37, 0.455, 0.54],
    shopFoodSlotsX: [0.665, 0.75],
    shopRowY: 0.685,
    goldSignPos: { x: 0.185, y: 0.565 },
    bottomLeftReroll: { x: 0.018, y: 0.845, w: 0.225, h: 0.132 },
    bottomCenterBlankZone: { xStart: 0.25, xEnd: 0.71, heightRatio: 0.155 },
    bottomRightEndTurn: { x: 0.718, y: 0.845, w: 0.264, h: 0.132 },
  },
  battle: {
    fastForwardBtn: { x: 0.5, y: 0.028, w: 0.068, h: 0.125 },
    topRightMenuBtn: { x: 0.96, y: 0.032, size: 0.072 },
    unifiedTrackBand: { yTop: 0.59, yBottom: 0.76 },
    leftTeamSlotsX: [0.095, 0.175, 0.255, 0.335, 0.415],
    rightTeamSlotsX: [0.585, 0.665, 0.745, 0.825, 0.905],
    actorBaselineY: 0.685,
    clashCenterX: 0.5,
    bottomLeftName: { x: 0.02, y: 0.935 },
    bottomRightName: { x: 0.98, y: 0.935 },
  },
  settlement: {
    bannerCenter: { x: 0.5, y: 0.46 },
    cardWidth: 0.44,
    continueBtn: { x: 0.5, y: 0.74, w: 0.24, h: 0.11 },
  },
} as const;

export const GOLDEN_EASINGS = {
  entryHop: 'cubic-bezier(0.22, 1, 0.36, 1)',
  clashWindup: 'cubic-bezier(0.55, 0.06, 0.68, 0.19)',
  clashLunge: 'cubic-bezier(0.12, 0.9, 0.25, 1)',
  recoilBounce: 'cubic-bezier(0.34, 1.4, 0.64, 1)',
  koArc: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)',
  summonDrop: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
  shiftSlide: 'cubic-bezier(0.22, 1, 0.36, 1)',
  damagePopup: 'cubic-bezier(0.16, 1, 0.3, 1)',
} as const;

export function buildGoldenSpec(config: PaceConfig) {
  return {
    schemaVersion: '1.0.0',
    target: {
      layoutModule: 'platform/turtle_layout.mjs',
      juiceModule: 'src/autopets/juice.lua',
      constraints: 'Miliastra native 2D primitives only (no CSS blur filters or heavy particle engines)',
    },
    palette: GOLDEN_PALETTE,
    layout: NORMALIZED_LAYOUT,
    typography: {
      displayFont: 'Fredoka / Noto Sans SC Heavy',
      strokeColor: GOLDEN_PALETTE.inkBlack,
      hudNumberScale: Number((0.036 * config.badgeScale).toFixed(4)),
      statNumberScale: Number((0.029 * config.badgeScale).toFixed(4)),
      damagePopupScale: Number((0.072 * config.badgeScale).toFixed(4)),
      buttonLabelScale: 0.044,
    },
    badges: {
      petSpriteScale: config.petScale,
      statBadgeScale: config.badgeScale,
      petNormalizedWidth: Number((0.076 * config.petScale).toFixed(4)),
      attackShieldWidth: Number((0.035 * config.badgeScale).toFixed(4)),
      healthHeartWidth: Number((0.037 * config.badgeScale).toFixed(4)),
      tierDieSize: Number((0.036 * config.badgeScale).toFixed(4)),
      outlineStrokePx: 3.5,
      stickerWhiteBorderPx: 4,
    },
    PACES: {
      ENTRY_MS: config.entryMs,
      LANDING_HOLD_MS: config.landingHoldMs,
      START_SKILL_WINDUP_MS: config.startSkillWindupMs,
      CLASH_WINDUP_MS: config.clashWindupMs,
      CLASH_LUNGE_MS: config.clashLungeMs,
      LIGHT_HITSTOP_MS: config.lightHitstopMs,
      HEAVY_HITSTOP_MS: config.heavyHitstopMs,
      RECOIL_REST_MS: config.recoilRestMs,
      DAMAGE_POPUP_MS: config.damagePopupMs,
      KO_FLYOUT_MS: config.koFlyoutMs,
      SUMMON_DROP_MS: config.summonDropMs,
      SHIFT_SLIDE_MS: config.shiftSlideMs,
      END_FREEZE_MS: config.endFreezeMs,
      DEFAULT_SPEED_MULTIPLIER: config.speedMultiplier,
    },
    easing: GOLDEN_EASINGS,
  };
}
