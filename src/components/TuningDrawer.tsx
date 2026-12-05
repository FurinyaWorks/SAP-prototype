import React, { useState } from 'react';
import { AlertCircle, Copy, Download, Lock, RotateCcw, Sparkles, Undo2, X } from 'lucide-react';
import { BATTLE_SCRIPTS } from '../battle/scripts';
import {
  BattleScriptId,
  DEFAULT_VISUAL_SCALE,
  FinaleStateId,
  FpsSampleMode,
  getClashCycleMs,
  PACE_TUNING_SLIDERS,
  PaceConfig,
  PRESET_A_PRODUCTION_APPROX,
  PRESET_B_OWNER_CANDIDATE_DEFAULT,
  PreviewMode,
  RhythmPresetId,
  SliderMeta,
  VisualScaleConfig,
} from '../spec/goldenSpec';
import { NativeBudgetPanel } from './NativeBudgetPanel';
import { sfx } from '../audio/sfx';

interface TuningDrawerProps {
  open: boolean;
  previewMode: PreviewMode;
  activePreset: RhythmPresetId;
  onSelectPreset: (preset: RhythmPresetId) => void;
  presetB: PaceConfig;
  onChangePresetB: (next: PaceConfig) => void;
  visualScale: VisualScaleConfig;
  onChangeVisualScale: (next: VisualScaleConfig) => void;
  speedMultiplier: 1 | 2 | 3;
  onChangeSpeed: (sp: 1 | 2 | 3) => void;
  fpsMode: FpsSampleMode;
  onSelectFpsMode: (mode: FpsSampleMode) => void;
  battleScript: BattleScriptId;
  onSelectBattleScript: (id: BattleScriptId) => void;
  finaleState: FinaleStateId;
  onSelectFinaleState: (id: FinaleStateId) => void;
  showGuides: boolean;
  onToggleGuides: () => void;
  showSkillBanner: boolean;
  onToggleSkillBanner: () => void;
  audioArbiterEnabled: boolean;
  onToggleAudioArbiter: () => void;
  onTriggerDemoError: () => void;
  onResetShop: () => void;
  onToggleSampleReward: () => void;
  onReplay: () => void;
  onOpenExport: () => void;
  onClose: () => void;
}

const GROUPS: Array<{ id: SliderMeta['group']; title: string }> = [
  { id: 'entry', title: '第一幕 · 入场与开场技' },
  { id: 'clash', title: '第二幕 · 撞击顿帧与回弹' },
  { id: 'resolve', title: '第三幕 · 击飞补位与尾段定格' },
];

const SCRIPT_ORDER: BattleScriptId[] = ['standard', 'defeat', 'mutual_draw', 'skills_chain'];

/**
 * Consolidated "高级工具" Prototype Drawer (PROTOTYPE_ONLY).
 * Houses all prototype-only tools so the default top bar & official modals stay spotless.
 */
export const TuningDrawer: React.FC<TuningDrawerProps> = ({
  open,
  previewMode,
  activePreset,
  onSelectPreset,
  presetB,
  onChangePresetB,
  visualScale,
  onChangeVisualScale,
  speedMultiplier,
  onChangeSpeed,
  fpsMode,
  onSelectFpsMode,
  battleScript,
  onSelectBattleScript,
  finaleState,
  onSelectFinaleState,
  showGuides,
  onToggleGuides,
  showSkillBanner,
  onToggleSkillBanner,
  audioArbiterEnabled,
  onToggleAudioArbiter,
  onTriggerDemoError,
  onResetShop,
  onToggleSampleReward,
  onReplay,
  onOpenExport,
  onClose,
}) => {
  const [tab, setTab] = useState<'rhythm' | 'scene' | 'budget'>('rhythm');

  if (!open) return null;

  const isPresetA = activePreset === 'A';
  const activePace: PaceConfig = isPresetA ? PRESET_A_PRODUCTION_APPROX : presetB;
  const lightCycleMs = getClashCycleMs(activePace, false);
  const heavyCycleMs = getClashCycleMs(activePace, true);

  const updatePaceKey = (key: SliderMeta['key'], value: number) => {
    if (isPresetA) return;
    onChangePresetB({ ...presetB, [key]: value });
  };

  return (
    <aside
      aria-label="原型高级工具抽屉"
      className="z-30 flex h-full w-[345px] shrink-0 flex-col border-l border-slate-700 bg-[#18202b] text-slate-100"
    >
      {/* Header + 3 Tabs */}
      <div className="border-b border-slate-700/80 px-4 pt-3 pb-2.5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-white">原型高级工具（不进生产）</h2>
            <p className="text-[11px] text-slate-400">节奏调参 · 剧本采样 · 诚实预算 · Draft 导出</p>
          </div>
          <button
            type="button"
            aria-label="关闭高级工具"
            onClick={onClose}
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-2.5 grid grid-cols-3 gap-1 rounded-lg bg-slate-950 p-1 text-xs font-bold">
          {(
            [
              { id: 'rhythm', label: '节奏调参' },
              { id: 'scene', label: '剧本与场景' },
              { id: 'budget', label: '原生预算' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-md py-1.5 transition-colors ${
                tab === t.id ? 'bg-[#FF7C18] text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto px-4 py-3">
        {tab === 'rhythm' && (
          <div className="space-y-4">
            {/* A/B Selector */}
            <div className="space-y-2 rounded-lg bg-slate-900/70 p-2.5">
              <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-slate-950 p-1">
                <button
                  type="button"
                  onClick={() => {
                    sfx.play('click');
                    onSelectPreset('B');
                  }}
                  className={`rounded-md py-1.5 text-xs font-bold ${
                    !isPresetA ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  B 初版冲击力 (默认)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sfx.play('click');
                    onSelectPreset('A');
                  }}
                  className={`rounded-md py-1.5 text-xs font-bold ${
                    isPresetA ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  A 生产参照 (只读)
                </button>
              </div>

              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-400">单次撞击整周期</span>
                <span className="font-mono font-bold text-emerald-300 tabular-nums">
                  轻 {lightCycleMs}ms / 重 {heavyCycleMs}ms
                </span>
              </div>

              {isPresetA ? (
                <div className="space-y-1.5 rounded-md border border-sky-500/40 bg-sky-950/40 p-2 text-[11px] text-sky-200">
                  <div className="flex items-center gap-1.5 font-bold">
                    <Lock className="h-3.5 w-3.5 shrink-0" />
                    A 组只读（6段生产近似对照 780ms）
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      sfx.play('click');
                      onChangePresetB({ ...PRESET_A_PRODUCTION_APPROX });
                      onSelectPreset('B');
                    }}
                    className="flex w-full items-center justify-center gap-1 rounded bg-sky-600 py-1 font-bold text-white hover:bg-sky-500"
                  >
                    <Copy className="h-3 w-3" />
                    复制 A 组到 B 组
                  </button>
                </div>
              ) : (
                <div className="text-[11px] text-amber-200/90">
                  B 组已恢复 00b46a9 强顿帧 + easeOutBack 统一弹性回弹 + 连续起跳抛物线旋转击飞。
                </div>
              )}
            </div>

            {/* Playback Speed & Visual Scale */}
            <div className="space-y-2.5 border-b border-slate-700/70 pb-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-200">播放倍速（不重置进度）</span>
                <div className="flex gap-1">
                  {([1, 2, 3] as const).map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => onChangeSpeed(sp)}
                      className={`rounded px-2 py-0.5 font-bold tabular-nums ${
                        speedMultiplier === sp ? 'bg-[#FF7C18] text-white' : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {sp}x
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <label htmlFor="slider-petScale">动物视觉比例</label>
                  <span className="font-mono font-bold text-amber-300">{visualScale.petScale.toFixed(2)}x</span>
                </div>
                <input
                  id="slider-petScale"
                  type="range"
                  min={0.8}
                  max={1.25}
                  step={0.02}
                  value={visualScale.petScale}
                  onChange={(e) => onChangeVisualScale({ ...visualScale, petScale: Number(e.target.value) })}
                  className="tuning-slider"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <label htmlFor="slider-badgeScale">攻血徽章比例</label>
                  <span className="font-mono font-bold text-amber-300">{visualScale.badgeScale.toFixed(2)}x</span>
                </div>
                <input
                  id="slider-badgeScale"
                  type="range"
                  min={0.8}
                  max={1.25}
                  step={0.02}
                  value={visualScale.badgeScale}
                  onChange={(e) => onChangeVisualScale({ ...visualScale, badgeScale: Number(e.target.value) })}
                  className="tuning-slider"
                />
              </div>
            </div>

            {/* Pace Sliders */}
            {GROUPS.map((grp) => (
              <section key={grp.id} className="space-y-2">
                <h3 className="border-b border-slate-700/60 pb-1 text-[11px] font-bold text-orange-300">
                  {grp.title}
                </h3>
                {PACE_TUNING_SLIDERS.filter((s) => s.group === grp.id).map((slider) => {
                  const value = activePace[slider.key];
                  return (
                    <div key={slider.key} className={`space-y-1 ${isPresetA ? 'opacity-60' : ''}`}>
                      <div className="flex items-center justify-between text-xs">
                        <label htmlFor={`slider-${slider.key}`}>{slider.label}</label>
                        <span className="font-mono text-[11px] font-bold text-amber-300 tabular-nums">{value}ms</span>
                      </div>
                      <input
                        id={`slider-${slider.key}`}
                        type="range"
                        min={slider.min}
                        max={slider.max}
                        step={slider.step}
                        value={value}
                        disabled={isPresetA}
                        onChange={(e) => updatePaceKey(slider.key, Number(e.target.value))}
                        className="tuning-slider disabled:cursor-not-allowed"
                      />
                    </div>
                  );
                })}
              </section>
            ))}
          </div>
        )}

        {tab === 'scene' && (
          <div className="space-y-4 text-xs">
            {/* Battle Script Selector */}
            <section className="space-y-2">
              <h3 className="border-b border-slate-700 pb-1 text-[11px] font-bold text-orange-300">
                固定战斗样本（胜 / 负 / 平 / 片段）
              </h3>
              <div className="grid grid-cols-2 gap-1.5">
                {SCRIPT_ORDER.map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      sfx.play('click');
                      onSelectBattleScript(id);
                    }}
                    className={`rounded-lg border px-2.5 py-2 text-left font-bold ${
                      battleScript === id
                        ? 'border-emerald-400 bg-emerald-600 text-white'
                        : 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <div>{BATTLE_SCRIPTS[id].shortLabel}</div>
                    <div className="text-[10px] opacity-80">
                      {BATTLE_SCRIPTS[id].completeness === 'segment' ? '仅片段（不结算）' : '完整终局'}
                    </div>
                  </button>
                ))}
              </div>
            </section>

            {/* Finale 4-State Selector */}
            <section className="space-y-2">
              <h3 className="border-b border-slate-700 pb-1 text-[11px] font-bold text-orange-300">
                终局结算 4 态直达
              </h3>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'arena_victory', label: '竞技场 10 胜' },
                    { id: 'arena_defeat', label: '竞技场 0 血' },
                    { id: 'solo_champion', label: '八席 #1 吃鸡' },
                    { id: 'solo_eliminated', label: '八席淘汰 #3' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onSelectFinaleState(opt.id)}
                    className={`rounded-lg border px-2.5 py-1.5 font-bold ${
                      finaleState === opt.id
                        ? 'border-amber-400 bg-amber-500 text-slate-950'
                        : 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </section>

            {/* FPS Sampler & Diagnostics */}
            <section className="space-y-2">
              <h3 className="border-b border-slate-700 pb-1 text-[11px] font-bold text-orange-300">
                帧率采样与实验开关
              </h3>
              <div className="flex items-center justify-between">
                <span>帧率采样模拟</span>
                <div className="flex gap-1">
                  {(
                    [
                      { id: '60fps', label: '60fps' },
                      { id: '30fps', label: '30fps' },
                      { id: 'frame_drop', label: '掉帧' },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onSelectFpsMode(m.id)}
                      className={`rounded px-2 py-1 font-bold ${
                        fpsMode === m.id ? 'bg-slate-700 text-amber-300' : 'bg-slate-900 text-slate-400'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span>千星中心原点参考线</span>
                <button
                  type="button"
                  onClick={onToggleGuides}
                  className={`rounded px-2.5 py-1 font-bold ${
                    showGuides ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {showGuides ? '开启' : '关闭'}
                </button>
              </div>

              <div className="flex items-center justify-between">
                <span>
                  黄色技能大横幅 <span className="text-[10px] text-rose-400">UNVERIFIED</span>
                </span>
                <button
                  type="button"
                  onClick={onToggleSkillBanner}
                  className={`rounded px-2.5 py-1 font-bold ${
                    showSkillBanner ? 'bg-rose-600 text-white' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {showSkillBanner ? '开启' : '默认关闭'}
                </button>
              </div>
            </section>

            {/* Shop Helper Triggers */}
            <section className="space-y-2">
              <h3 className="border-b border-slate-700 pb-1 text-[11px] font-bold text-orange-300">
                商店演示辅助
              </h3>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={onTriggerDemoError}
                  className="flex items-center gap-1 rounded-md border border-rose-500/60 bg-rose-950/60 px-2.5 py-1.5 font-bold text-rose-200 hover:bg-rose-900/80"
                >
                  <AlertCircle className="h-3.5 w-3.5" />
                  演示报错浮字
                </button>
                <button
                  type="button"
                  onClick={onToggleSampleReward}
                  className="flex items-center gap-1 rounded-md border border-amber-500/60 bg-amber-950/60 px-2.5 py-1.5 font-bold text-amber-200 hover:bg-amber-900/80"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  切换升星奖励位
                </button>
                <button
                  type="button"
                  onClick={onResetShop}
                  className="rounded-md border border-slate-600 bg-slate-800 px-2.5 py-1.5 font-bold text-slate-200 hover:bg-slate-700"
                >
                  重置商店
                </button>
              </div>
            </section>
          </div>
        )}

        {tab === 'budget' && (
          <NativeBudgetPanel
            previewMode={previewMode}
            showSkillBanner={showSkillBanner}
            audioArbiterEnabled={audioArbiterEnabled}
            onToggleAudioArbiter={onToggleAudioArbiter}
          />
        )}
      </div>

      {/* Footer: Replay + Reset B + Export Draft Spec */}
      <div className="space-y-2 border-t border-slate-700/80 bg-[#141b24] p-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              sfx.play('click');
              onReplay();
            }}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-600 py-2 text-xs font-bold text-white hover:bg-emerald-500 whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            重播战斗
          </button>
          <button
            type="button"
            onClick={() => {
              sfx.play('click');
              onChangePresetB({ ...PRESET_B_OWNER_CANDIDATE_DEFAULT });
              onChangeVisualScale({ ...DEFAULT_VISUAL_SCALE });
            }}
            className="flex items-center justify-center gap-1 rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-xs font-bold text-slate-200 hover:bg-slate-700 whitespace-nowrap"
          >
            <Undo2 className="h-3.5 w-3.5" />
            重置 B 组
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            sfx.play('click');
            onOpenExport();
          }}
          className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#FF7C18] py-2 text-xs font-bold text-white hover:bg-[#ff8a2e] whitespace-nowrap"
        >
          <Download className="h-3.5 w-3.5" />
          导出 Draft Golden Spec JSON
        </button>
      </div>
    </aside>
  );
};
