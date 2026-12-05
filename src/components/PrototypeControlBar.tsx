import React from 'react';
import {
  ChevronDown,
  ChevronUp,
  EyeOff,
  Monitor,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { PageId, PreviewMode, RhythmPresetId, ViewportMode } from '../spec/goldenSpec';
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
  toolsOpen: boolean;
  onToggleTools: () => void;
  onEnterCleanCanvas: () => void;
  onReplayBattle: () => void;
}

const PAGES: Array<{ id: PageId; label: string }> = [
  { id: 'home', label: '首页' },
  { id: 'shop', label: '商店' },
  { id: 'battle', label: '战斗' },
  { id: 'settlement', label: '小局结算' },
  { id: 'finale', label: '终局结算' },
];

/**
 * Lightweight Prototype Top Control Bar (PROTOTYPE_ONLY).
 * Keeps default workbench calm & uncluttered: page switcher, viewport, Native/Design,
 * Clean Canvas, battle-only A/B + Replay, and a single "高级工具" drawer toggle.
 */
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
  toolsOpen,
  onToggleTools,
  onEnterCleanCanvas,
  onReplayBattle,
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
          展开工作台
        </button>
      </div>
    );
  }

  return (
    <header className="z-40 flex w-full shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-700/80 bg-[#181f29] px-3 py-1.5 text-xs text-slate-200">
      {/* Left: Collapse + 5-Page Journey Switcher + Battle-only A/B & Replay */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label="收起工作台"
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
              className={`rounded-md px-2.5 py-1 font-bold transition-colors whitespace-nowrap shrink-0 ${
                activePage === p.id
                  ? 'bg-[#FF7C18] text-white'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              {p.label}
            </button>
          ))}
        </nav>

        {activePage === 'battle' && (
          <div className="flex items-center gap-1.5">
            <div className="flex items-center gap-0.5 rounded-lg bg-slate-900/90 p-0.5" role="group" aria-label="A/B节奏切换">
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
                B 初版冲击力
              </button>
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
            </div>

            <button
              type="button"
              onClick={() => {
                sfx.play('click');
                onReplayBattle();
              }}
              className="flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 font-bold text-white hover:bg-emerald-500 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              重播
            </button>
          </div>
        )}
      </div>

      {/* Right: Native/Design + Viewport + Clean Canvas + Single Advanced Tools Drawer Toggle */}
      <div className="flex flex-wrap items-center gap-1.5">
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
          onClick={onEnterCleanCanvas}
          className="flex items-center gap-1 rounded-md border border-slate-600 bg-slate-800 px-2.5 py-1 font-bold text-slate-200 hover:bg-slate-700 whitespace-nowrap shrink-0"
        >
          <EyeOff className="h-3.5 w-3.5" />
          纯净画布
        </button>

        <button
          type="button"
          onClick={() => {
            sfx.play('click');
            onToggleTools();
          }}
          className={`flex items-center gap-1 rounded-md border px-2.5 py-1 font-bold whitespace-nowrap shrink-0 ${
            toolsOpen
              ? 'border-orange-400 bg-orange-500/20 text-orange-200'
              : 'border-slate-600 bg-slate-800 text-slate-200 hover:bg-slate-700'
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          高级工具
        </button>
      </div>
    </header>
  );
};
