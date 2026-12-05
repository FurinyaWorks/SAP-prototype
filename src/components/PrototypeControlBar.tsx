import React from 'react';
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Download,
  Monitor,
  RotateCcw,
  SlidersHorizontal,
  Smartphone,
} from 'lucide-react';
import { BATTLE_SCRIPTS } from '../battle/scripts';
import { BattleScriptId, PageId, ViewportMode } from '../spec/goldenSpec';
import { sfx } from '../audio/sfx';

interface PrototypeControlBarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  activePage: PageId;
  onSelectPage: (page: PageId) => void;
  viewportMode: ViewportMode;
  onSelectViewport: (mode: ViewportMode) => void;
  tuningOpen: boolean;
  onToggleTuning: () => void;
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

export const PrototypeControlBar: React.FC<PrototypeControlBarProps> = ({
  collapsed,
  onToggleCollapse,
  activePage,
  onSelectPage,
  viewportMode,
  onSelectViewport,
  tuningOpen,
  onToggleTuning,
  onOpenExport,
  battleScript,
  onSelectBattleScript,
  onReplayBattle,
  onTriggerDemoError,
  onResetShop,
}) => {
  if (collapsed) {
    return (
      <div className="fixed left-3 top-2 z-50">
        <button
          type="button"
          onClick={onToggleCollapse}
          className="flex items-center gap-1.5 rounded-lg border border-slate-600 bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-100 hover:bg-slate-800 whitespace-nowrap"
        >
          <ChevronDown className="h-3.5 w-3.5" />
          展开原型控制栏
        </button>
      </div>
    );
  }

  return (
    <header className="z-40 flex w-full shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-700/80 bg-[#1c232d] px-3 py-2 text-xs text-slate-200">
      {/* Left: Collapse Toggle + 4-Page Switcher */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label="收起原型控制栏"
          className="flex items-center gap-1 rounded-md border border-slate-600 bg-slate-800 px-2 py-1.5 text-slate-300 hover:bg-slate-700 hover:text-white whitespace-nowrap shrink-0"
        >
          <ChevronUp className="h-3.5 w-3.5" />
          收起
        </button>

        <nav aria-label="原型页面切换" className="flex items-center gap-1 rounded-lg bg-slate-900/90 p-1">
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
                  ? 'bg-[#FF7913] text-white'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              {p.label}
            </button>
          ))}
        </nav>

        {/* Context-Specific Quick Controls for Battle / Shop */}
        {activePage === 'battle' && (
          <div className="flex items-center gap-1 rounded-lg bg-slate-900/90 p-1">
            {(['standard', 'skills_chain', 'mutual_draw'] as const).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  sfx.play('click');
                  onSelectBattleScript(id);
                }}
                className={`rounded-md px-2 py-1 font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  battleScript === id
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                {BATTLE_SCRIPTS[id].shortLabel}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                sfx.play('click');
                onReplayBattle();
              }}
              className="ml-0.5 flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 font-bold text-white hover:bg-emerald-500 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              重播
            </button>
          </div>
        )}

        {activePage === 'shop' && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onTriggerDemoError}
              className="flex items-center gap-1 rounded-md border border-rose-500/60 bg-rose-950/60 px-2.5 py-1 font-semibold text-rose-200 hover:bg-rose-900/80 whitespace-nowrap shrink-0"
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
              className="rounded-md border border-slate-600 bg-slate-800 px-2.5 py-1 font-semibold text-slate-200 hover:bg-slate-700 whitespace-nowrap shrink-0"
            >
              重置商店
            </button>
          </div>
        )}
      </div>

      {/* Right: Viewport Switch + Tuning Drawer Toggle + Export Golden Spec JSON */}
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-0.5 rounded-lg bg-slate-900/90 p-1" role="group" aria-label="视口比例切换">
          <button
            type="button"
            onClick={() => onSelectViewport('desktop')}
            className={`flex items-center gap-1 rounded-md px-2 py-1 font-semibold whitespace-nowrap shrink-0 ${
              viewportMode === 'desktop' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Monitor className="h-3.5 w-3.5" />
            16:9 桌面
          </button>
          <button
            type="button"
            onClick={() => onSelectViewport('mobile')}
            className={`flex items-center gap-1 rounded-md px-2 py-1 font-semibold whitespace-nowrap shrink-0 ${
              viewportMode === 'mobile' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" />
            手机窄屏
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            sfx.play('click');
            onToggleTuning();
          }}
          className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 font-bold whitespace-nowrap shrink-0 ${
            tuningOpen
              ? 'border-orange-400 bg-orange-500/20 text-orange-200'
              : 'border-slate-600 bg-slate-800 text-slate-200 hover:bg-slate-700'
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          实时调参
        </button>

        <button
          type="button"
          onClick={() => {
            sfx.play('click');
            onOpenExport();
          }}
          className="flex items-center gap-1.5 rounded-md bg-[#FF7913] px-3 py-1.5 font-bold text-white hover:bg-[#ff8a2e] whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5" />
          导出 Golden Spec JSON
        </button>
      </div>
    </header>
  );
};
