import React from 'react';
import { RotateCcw, Undo2, X } from 'lucide-react';
import { DEFAULT_PACE_CONFIG, PaceConfig, SliderMeta, TUNING_SLIDERS } from '../spec/goldenSpec';
import { sfx } from '../audio/sfx';

interface TuningDrawerProps {
  open: boolean;
  config: PaceConfig;
  onChangeConfig: (next: PaceConfig) => void;
  onReplay: () => void;
  onClose: () => void;
}

const GROUPS: Array<{ id: SliderMeta['group']; title: string }> = [
  { id: 'entry', title: '第一幕 · 入场与开场技' },
  { id: 'clash', title: '第二幕 · 碰撞与顿帧节奏' },
  { id: 'resolve', title: '第三幕 · 阵亡补位与定格' },
  { id: 'scale', title: '视觉体量 · 动物与徽章比例' },
];

export const TuningDrawer: React.FC<TuningDrawerProps> = ({
  open,
  config,
  onChangeConfig,
  onReplay,
  onClose,
}) => {
  if (!open) return null;

  const updateKey = (key: SliderMeta['key'], value: number) => {
    onChangeConfig({ ...config, [key]: value });
  };

  return (
    <aside
      aria-label="实时节奏与比例调参抽屉"
      className="z-30 flex h-full w-[310px] sm:w-[330px] shrink-0 flex-col border-l border-slate-700 bg-[#18202b] text-slate-100"
    >
      {/* Drawer Header */}
      <div className="flex items-center justify-between border-b border-slate-700/80 px-4 py-3">
        <div>
          <h2 className="text-sm font-bold text-white">战斗节奏 &amp; 视觉比例调参</h2>
          <p className="text-[11px] text-slate-400">修改后点击重播即可实时体验 1x 手感</p>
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

      {/* Speed Multiplier Selector */}
      <div className="flex items-center justify-between border-b border-slate-700/70 px-4 py-2.5">
        <span className="text-xs font-bold text-slate-200">播放倍速</span>
        <div className="flex items-center gap-1 rounded-lg bg-slate-900 p-1">
          {([1, 2, 3] as const).map((sp) => (
            <button
              key={sp}
              type="button"
              onClick={() => {
                sfx.play('click');
                onChangeConfig({ ...config, speedMultiplier: sp });
              }}
              className={`rounded-md px-3 py-1 text-xs font-bold tabular-nums ${
                config.speedMultiplier === sp
                  ? 'bg-[#FF7913] text-white'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              }`}
            >
              {sp}x
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable Sliders */}
      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-3">
        {GROUPS.map((grp) => {
          const items = TUNING_SLIDERS.filter((s) => s.group === grp.id);
          return (
            <section key={grp.id} className="space-y-2.5">
              <h3 className="border-b border-slate-700/60 pb-1 text-[11px] font-bold tracking-wide text-orange-300">
                {grp.title}
              </h3>
              {items.map((slider) => {
                const value = config[slider.key];
                const formatted = slider.unit === 'x' ? `${value.toFixed(2)}x` : `${value}ms`;
                return (
                  <div key={slider.key} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <label htmlFor={`slider-${slider.key}`} className="font-medium text-slate-200">
                        {slider.label}
                      </label>
                      <span
                        className="text-[11px] font-bold text-amber-300 tabular-nums"
                        style={{ fontFamily: 'var(--font-mono)' }}
                      >
                        {formatted}
                      </span>
                    </div>
                    <input
                      id={`slider-${slider.key}`}
                      type="range"
                      min={slider.min}
                      max={slider.max}
                      step={slider.step}
                      value={value}
                      onChange={(e) => updateKey(slider.key, Number(e.target.value))}
                      className="tuning-slider"
                    />
                  </div>
                );
              })}
            </section>
          );
        })}
      </div>

      {/* Drawer Footer: Replay + Reset */}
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
          立即重播战斗
        </button>
        <button
          type="button"
          onClick={() => {
            sfx.play('click');
            onChangeConfig({ ...DEFAULT_PACE_CONFIG });
          }}
          className="flex items-center justify-center gap-1 rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-xs font-bold text-slate-200 hover:bg-slate-700 whitespace-nowrap"
        >
          <Undo2 className="h-3.5 w-3.5" />
          恢复默认
        </button>
      </div>
    </aside>
  );
};
