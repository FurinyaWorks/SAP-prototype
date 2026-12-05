import React from 'react';
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Download,
  EyeOff,
  Layers,
  Monitor,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { BATTLE_SCRIPTS } from '../battle/scripts';
import {
  BattleScriptId,
  FpsSampleMode,
  PageId,
  PreviewMode,
  RhythmPresetId,
  ViewportMode,
} from '../spec/goldenSpec';
import { sfx } from '../audio/sfx';

interface PrototypeControlBarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  activePage: PageId;
  onSelectPage: (page: PageId) => void;
  previewMode: PreviewMode;
  onSelectPreviewMode: (mode: PreviewMode) => void;
  viewportMode: ViewportMode;
  onSelectViewport: (mode: ViewportMode) => void;
  activePreset: RhythmPresetId;
  onSelectPreset: (preset: RhythmPresetId) => void;
  fpsMode: FpsSampleMode;
  onSelectFpsMode: (mode: FpsSampleMode) => void;
  tuningOpen: boolean;
  onToggleTuning: () => void;
  budgetOpen: boolean;
  onToggleBudget: () => void;
  budgetOverLimit: boolean;
  onEnterCleanCanvas: () => void;
  onOpenExport: () => void;
  battleScript: BattleScriptId;
  onSelectBattleScript: (id: BattleScriptId) => void;
  onReplayBattle: () => void;
  onTriggerDemoError: () => void;
  onResetShop: () => void;
}

const PAGES: Array<{ id: PageId; label: string }> = [
  { id: 'home', label: '1. 首页' },
  { id: 'shop', label: '2. 商店页' },
  { id: 'battle', label: '3. 战斗页' },
  { id: 'settlement', label: '4. 结算页' },
];

const SCRIPT_ORDER: BattleScriptId[] = ['standard', 'defeat', 'mutual_draw', 'skills_chain'];

export const PrototypeControlBar: React.FC<PrototypeControlBarProps> = ({
  collapsed,
  onToggleCollapse,
  activePage,
  onSelectPage,
  previewMode,
  onSelectPreviewMode,
  viewportMode,
  onSelectViewport,
  activePreset,
  onSelectPreset,
  fpsMode,
  onSelectFpsMode,
  tuningOpen,
  onToggleTuning,
  budgetOpen,
  onToggleBudget,
  budgetOverLimit,
  onEnterCleanCanvas,
  onOpenExport,
  battleScript,
  onSelectBattleScript,
  onReplayBattle,
  onTriggerDemoError,
  onResetShop,
}) => {
  if (collapsed) {
    return (
      <div className="fixed left-3 top-2 z-50 flex items-center gap-1.5">
        <button
          type="button"
          onClick={onToggleCollapse}
          className="flex items-center gap-1.5 rounded-lg border border-slate-600 bg-slate-900/95 px-3 py-1.5 text-xs font-bold text-slate-100 hover:bg-slate-800 whitespace-nowrap"
        >
          <ChevronDown className="h-3.5 w-3.5" />
          展开原型控制栏
        </button>
      </div>
    );
  }

  return (
    <header className="z-40 flex w-full shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-700/80 bg-[#181f29] px-3 py-1.5 text-xs text-slate-200">
      {/* Left: Collapse + 4-Page Switcher + Context Controls */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label="收起原型控制栏"
          className="flex items-center gap-1 rounded-md border border-slate-600 bg-slate-800 px-2 py-1 text-slate-300 hover:bg-slate-700 hover:text-white whitespace-nowrap shrink-0"
        >
          <ChevronUp className="h-3.5 w-3.5" />
          收起
        </button>

        <nav aria-label="原型页面切换" className="flex items-center gap-0.5 rounded-lg bg-slate-900/90 p-0.5">
          {PAGES.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                sfx.play('click');
                onSelectPage(p.id);
              }}
              className={`rounded-md px-2 py-1 font-bold transition-colors whitespace-nowrap shrink-0 ${
                activePage === p.id
                  ? 'bg-[#FF7913] text-white'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              {p.label}
            </button>
          ))}
        </nav>

        {/* Battle Context Controls: A/B Rhythm + 4 Scripts + FPS Sampler + Replay */}
        {activePage === 'battle' && (
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="flex items-center gap-0.5 rounded-lg bg-slate-900/90 p-0.5" role="group" aria-label="A/B节奏切换">
              <button
                type="button"
                onClick={() => {
                  sfx.play('click');
                  onSelectPreset('A');
                }}
                className={`rounded-md px-2 py-1 font-bold whitespace-nowrap shrink-0 ${
                  activePreset === 'A' ? 'bg-sky-600 text-white' : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                A 生产参照
              </button>
              <button
                type="button"
                onClick={() => {
                  sfx.play('click');
                  onSelectPreset('B');
                }}
                className={`rounded-md px-2 py-1 font-bold whitespace-nowrap shrink-0 ${
                  activePreset === 'B' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                B 候选调优
              </button>
            </div>

            <div className="flex items-center gap-0.5 rounded-lg bg-slate-900/90 p-0.5" role="group" aria-label="战斗剧本切换">
              {SCRIPT_ORDER.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    sfx.play('click');
                    onSelectBattleScript(id);
                  }}
                  className={`rounded-md px-2 py-1 font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    battleScript === id
                      ? 'bg-emerald-500 text-slate-950'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  {BATTLE_SCRIPTS[id].shortLabel}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-0.5 rounded-lg bg-slate-900/90 p-0.5" role="group" aria-label="帧率采样模式">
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
                  className={`rounded-md px-1.5 py-1 font-semibold whitespace-nowrap shrink-0 ${
                    fpsMode === m.id ? 'bg-slate-700 text-amber-300' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                sfx.play('click');
                onReplayBattle();
              }}
              className="flex items-center gap-1 rounded-md bg-emerald-600 px-2 py-1 font-bold text-white hover:bg-emerald-500 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              重播
            </button>
          </div>
        )}

        {/* Shop Context Controls */}
        {activePage === 'shop' && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onTriggerDemoError}
              className="flex items-center gap-1 rounded-md border border-rose-500/60 bg-rose-950/60 px-2 py-1 font-semibold text-rose-200 hover:bg-rose-900/80 whitespace-nowrap shrink-0"
            >
              <AlertCircle className="h-3.5 w-3.5" />
              演示报错浮字
            </button>
            <button
              type="button"
              onClick={() => {
                sfx.play('click');
                onResetShop();
              }}
              className="rounded-md border border-slate-600 bg-slate-800 px-2 py-1 font-semibold text-slate-200 hover:bg-slate-700 whitespace-nowrap shrink-0"
            >
              重置商店
            </button>
          </div>
        )}
      </div>

      {/* Right: Preview Mode + Viewport + Budget + Clean Canvas + Tuning + Draft Spec Export */}
      <div className="flex flex-wrap items-center gap-1.5">
        {/* Native Constraints vs Design Preview */}
        <div className="flex items-center gap-0.5 rounded-lg bg-slate-900/90 p-0.5" role="group" aria-label="渲染约束模式">
          <button
            type="button"
            onClick={() => onSelectPreviewMode('native')}
            className={`flex items-center gap-1 rounded-md px-2 py-1 font-bold whitespace-nowrap shrink-0 ${
              previewMode === 'native' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Native 约束
          </button>
          <button
            type="button"
            onClick={() => onSelectPreviewMode('design')}
            className={`flex items-center gap-1 rounded-md px-2 py-1 font-bold whitespace-nowrap shrink-0 ${
              previewMode === 'design' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Design 预览
          </button>
        </div>

        {/* 16:9 Desktop vs 19.5:9 Mobile Landscape */}
        <div className="flex items-center gap-0.5 rounded-lg bg-slate-900/90 p-0.5" role="group" aria-label="横屏视口切换">
          <button
            type="button"
            onClick={() => onSelectViewport('desktop')}
            className={`flex items-center gap-1 rounded-md px-2 py-1 font-semibold whitespace-nowrap shrink-0 ${
              viewportMode === 'desktop' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Monitor className="h-3.5 w-3.5" />
            16:9
          </button>
          <button
            type="button"
            onClick={() => onSelectViewport('mobile_landscape')}
            className={`flex items-center gap-1 rounded-md px-2 py-1 font-semibold whitespace-nowrap shrink-0 ${
              viewportMode === 'mobile_landscape' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Smartphone className="h-3.5 w-3.5 rotate-90" />
            19.5:9 横屏
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            sfx.play('click');
            onToggleBudget();
          }}
          className={`relative flex items-center gap-1 rounded-md border px-2 py-1 font-bold whitespace-nowrap shrink-0 ${
            budgetOpen
              ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
              : 'border-slate-600 bg-slate-800 text-slate-200 hover:bg-slate-700'
          }`}
        >
          <Layers className="h-3.5 w-3.5" />
          预算
          {budgetOverLimit && <span className="h-2 w-2 rounded-full bg-rose-500" aria-label="超预算告警" />}
        </button>

        <button
          type="button"
          onClick={onEnterCleanCanvas}
          className="flex items-center gap-1 rounded-md border border-slate-600 bg-slate-800 px-2 py-1 font-bold text-slate-200 hover:bg-slate-700 whitespace-nowrap shrink-0"
        >
          <EyeOff className="h-3.5 w-3.5" />
          纯净画布
        </button>

        <button
          type="button"
          onClick={() => {
            sfx.play('click');
            onToggleTuning();
          }}
          className={`flex items-center gap-1 rounded-md border px-2 py-1 font-bold whitespace-nowrap shrink-0 ${
            tuningOpen
              ? 'border-orange-400 bg-orange-500/20 text-orange-200'
              : 'border-slate-600 bg-slate-800 text-slate-200 hover:bg-slate-700'
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          调参
        </button>

        <button
          type="button"
          onClick={() => {
            sfx.play('click');
            onOpenExport();
          }}
          className="flex items-center gap-1 rounded-md bg-[#FF7913] px-2.5 py-1 font-bold text-white hover:bg-[#ff8a2e] whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5" />
          导出 Draft Spec
        </button>
      </div>
    </header>
  );
};
