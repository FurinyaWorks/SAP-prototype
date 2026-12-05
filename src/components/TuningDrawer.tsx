import React from 'react';
import { Copy, Lock, RotateCcw, Undo2, Volume2, X } from 'lucide-react';
import {
  DEFAULT_VISUAL_SCALE,
  getClashCycleMs,
  PACE_TUNING_SLIDERS,
  PaceConfig,
  PRESET_A_PRODUCTION_APPROX,
  PRESET_B_OWNER_CANDIDATE_DEFAULT,
  RhythmPresetId,
  SliderMeta,
  VisualScaleConfig,
} from '../spec/goldenSpec';
import { sfx } from '../audio/sfx';

interface TuningDrawerProps {
  open: boolean;
  activePreset: RhythmPresetId;
  onSelectPreset: (preset: RhythmPresetId) => void;
  presetB: PaceConfig;
  onChangePresetB: (next: PaceConfig) => void;
  visualScale: VisualScaleConfig;
  onChangeVisualScale: (next: VisualScaleConfig) => void;
  speedMultiplier: 1 | 2 | 3;
  onChangeSpeed: (sp: 1 | 2 | 3) => void;
  showSkillBanner: boolean;
  onToggleSkillBanner: () => void;
  audioArbiterEnabled: boolean;
  onToggleAudioArbiter: () => void;
  onReplay: () => void;
  onClose: () => void;
}

const GROUPS: Array<{ id: SliderMeta['group']; title: string }> = [
  { id: 'entry', title: '第一幕 · 入场与开场技' },
  { id: 'clash', title: '第二幕 · 6段碰撞与顿帧节奏' },
  { id: 'resolve', title: '第三幕 · 阵亡补位与尾段定格' },
];

export const TuningDrawer: React.FC<TuningDrawerProps> = ({
  open,
  activePreset,
  onSelectPreset,
  presetB,
  onChangePresetB,
  visualScale,
  onChangeVisualScale,
  speedMultiplier,
  onChangeSpeed,
  showSkillBanner,
  onToggleSkillBanner,
  audioArbiterEnabled,
  onToggleAudioArbiter,
  onReplay,
  onClose,
}) => {
  if (!open) return null;

  const isPresetA = activePreset === 'A';
  const activePace: PaceConfig = isPresetA ? PRESET_A_PRODUCTION_APPROX : presetB;
  const lightCycleMs = getClashCycleMs(activePace, false);
  const heavyCycleMs = getClashCycleMs(activePace, true);

  const updatePaceKey = (key: SliderMeta['key'], value: number) => {
    if (isPresetA) return; // Group A is strictly read-only
    onChangePresetB({ ...presetB, [key]: value });
  };

  return (
    <aside
      aria-label="A/B节奏与视觉比例调参抽屉"
      className="z-30 flex h-full w-[330px] shrink-0 flex-col border-l border-slate-700 bg-[#18202b] text-slate-100"
    >
      {/* Drawer Header */}
      <div className="flex items-center justify-between border-b border-slate-700/80 px-4 py-3">
        <div>
          <h2 className="text-sm font-bold text-white">A/B 战斗节奏 &amp; 视觉比例</h2>
          <p className="text-[11px] text-slate-400">倍速与视觉缩放独立于 A/B 节奏预设</p>
        </div>
        <button
          type="button"
          aria-label="关闭调参抽屉"
          onClick={onClose}
          className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* A/B Rhythm Preset Selector */}
      <div className="space-y-2 border-b border-slate-700/80 bg-slate-900/50 px-4 py-3">
        <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-slate-950 p-1">
          <button
            type="button"
            onClick={() => {
              sfx.play('click');
              onSelectPreset('A');
            }}
            className={`rounded-md py-1.5 text-xs font-bold transition-colors ${
              isPresetA ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            A 生产近似参照
          </button>
          <button
            type="button"
            onClick={() => {
              sfx.play('click');
              onSelectPreset('B');
            }}
            className={`rounded-md py-1.5 text-xs font-bold transition-colors ${
              !isPresetA ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
            }`}
          >
            B Owner 候选
          </button>
        </div>

        <div className="flex items-center justify-between rounded-md bg-slate-900 px-2.5 py-1.5 text-[11px]">
          <span className="text-slate-400">单次撞击整周期</span>
          <span className="font-mono font-bold text-emerald-300 tabular-nums">
            轻 {lightCycleMs}ms / 重 {heavyCycleMs}ms
          </span>
        </div>

        {isPresetA ? (
          <div className="flex flex-col gap-1.5 rounded-lg border border-sky-500/40 bg-sky-950/40 p-2 text-[11px] text-sky-200">
            <div className="flex items-center gap-1.5 font-bold">
              <Lock className="h-3.5 w-3.5 shrink-0" />
              A 组为只读生产近似对照（PACES.comfortable）
            </div>
            <button
              type="button"
              onClick={() => {
                sfx.play('click');
                onChangePresetB({ ...PRESET_A_PRODUCTION_APPROX });
                onSelectPreset('B');
              }}
              className="flex items-center justify-center gap-1 rounded bg-sky-600 px-2 py-1 font-bold text-white hover:bg-sky-500"
            >
              <Copy className="h-3 w-3" />
              复制 A 组到 B 组开始调优
            </button>
          </div>
        ) : (
          <div className="text-[11px] text-amber-200/90">
            B 组为 Owner 候选实验参数（非 Steam 原版实测数据），可自由拖动滑条。
          </div>
        )}
      </div>

      {/* Independent Controls: Speed Multiplier + Visual Scale + Native Switches */}
      <div className="space-y-3 border-b border-slate-700/80 px-4 py-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-200">播放倍速（不重置进度）</span>
          <div className="flex items-center gap-1 rounded-lg bg-slate-900 p-0.5">
            {([1, 2, 3] as const).map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={() => {
                  sfx.play('click');
                  onChangeSpeed(sp);
                }}
                className={`rounded-md px-2.5 py-1 text-xs font-bold tabular-nums ${
                  speedMultiplier === sp
                    ? 'bg-[#FF7913] text-white'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`}
              >
                {sp}x
              </button>
            ))}
          </div>
        </div>

        {/* Visual Scale Sliders (decoupled from A/B presets) */}
        <div className="space-y-2">
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="slider-petScale" className="font-medium text-slate-200">
                动物视觉比例（独立于 A/B）
              </label>
              <span className="font-mono text-[11px] font-bold text-amber-300 tabular-nums">
                {visualScale.petScale.toFixed(2)}x
              </span>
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
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="slider-badgeScale" className="font-medium text-slate-200">
                攻血徽章比例（独立于 A/B）
              </label>
              <span className="font-mono text-[11px] font-bold text-amber-300 tabular-nums">
                {visualScale.badgeScale.toFixed(2)}x
              </span>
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

        {/* UNVERIFIED Banner & 2-Channel Audio Arbiter switches */}
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-300">
              黄色技能大横幅 <span className="text-[10px] font-bold text-rose-300">UNVERIFIED</span>
            </span>
            <button
              type="button"
              onClick={onToggleSkillBanner}
              className={`rounded px-2 py-0.5 text-[11px] font-bold ${
                showSkillBanner ? 'bg-rose-600 text-white' : 'bg-slate-700 text-slate-300'
              }`}
            >
              {showSkillBanner ? '开启 (+3控件)' : '默认关闭'}
            </button>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1 text-slate-300">
              <Volume2 className="h-3.5 w-3.5 text-emerald-400" />
              双通道语义音频仲裁
            </span>
            <button
              type="button"
              onClick={onToggleAudioArbiter}
              className={`rounded px-2 py-0.5 text-[11px] font-bold ${
                audioArbiterEnabled ? 'bg-emerald-600 text-white' : 'bg-slate-700 text-slate-300'
              }`}
            >
              {audioArbiterEnabled ? '开启 (≤2路)' : '无限制'}
            </button>
          </div>
        </div>
      </div>

      {/* Scrollable Pace Sliders */}
      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-3">
        {GROUPS.map((grp) => {
          const items = PACE_TUNING_SLIDERS.filter((s) => s.group === grp.id);
          return (
            <section key={grp.id} className="space-y-2.5">
              <h3 className="border-b border-slate-700/60 pb-1 text-[11px] font-bold tracking-wide text-orange-300">
                {grp.title}
              </h3>
              {items.map((slider) => {
                const value = activePace[slider.key];
                return (
                  <div key={slider.key} className={`space-y-1 ${isPresetA ? 'opacity-65' : ''}`}>
                    <div className="flex items-center justify-between text-xs">
                      <label htmlFor={`slider-${slider.key}`} className="font-medium text-slate-200">
                        {slider.label}
                      </label>
                      <span
                        className="text-[11px] font-bold text-amber-300 tabular-nums"
                        style={{ fontFamily: 'var(--font-mono)' }}
                      >
                        {value}ms
                      </span>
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
          );
        })}
      </div>

      {/* Drawer Footer */}
      <div className="flex items-center gap-2 border-t border-slate-700/80 bg-[#141b24] p-3">
        <button
          type="button"
          onClick={() => {
            sfx.play('click');
            onReplay();
          }}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#FF7913] py-2 text-xs font-bold text-white hover:bg-[#ff8a2e] whitespace-nowrap"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          重播当前战斗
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
    </aside>
  );
};
