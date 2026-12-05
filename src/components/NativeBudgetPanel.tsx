import React, { useEffect, useState } from 'react';
import { AlertTriangle, Volume2, X } from 'lucide-react';
import { AudioArbiterSnapshot, sfx } from '../audio/sfx';
import {
  computeNativeBudgetEstimate,
  NATIVE_MAPPINGS,
  PreviewMode,
  PRODUCTION_REF_SHA,
} from '../spec/goldenSpec';

interface NativeBudgetPanelProps {
  open: boolean;
  previewMode: PreviewMode;
  showSkillBanner: boolean;
  audioArbiterEnabled: boolean;
  onToggleAudioArbiter: () => void;
  onClose: () => void;
}

export const NativeBudgetPanel: React.FC<NativeBudgetPanelProps> = ({
  open,
  previewMode,
  showSkillBanner,
  audioArbiterEnabled,
  onToggleAudioArbiter,
  onClose,
}) => {
  const [audioSnap, setAudioSnap] = useState<AudioArbiterSnapshot>(() => sfx.getArbiterSnapshot());

  useEffect(() => {
    if (!open) return;
    const timer = window.setInterval(() => {
      setAudioSnap(sfx.getArbiterSnapshot());
    }, 220);
    return () => window.clearInterval(timer);
  }, [open]);

  if (!open) return null;

  const budget = computeNativeBudgetEstimate({ previewMode, showSkillBanner });

  return (
    <aside
      aria-label="千星原生约束与资源预算面板"
      className="z-30 flex h-full w-[335px] shrink-0 flex-col border-l border-slate-700 bg-[#18202b] text-slate-100"
    >
      <div className="flex items-center justify-between border-b border-slate-700/80 px-4 py-3">
        <div>
          <h2 className="text-sm font-bold text-white">Native Budget 与平台映射</h2>
          <p className="text-[11px] text-slate-400">
            参照生产基线 {PRODUCTION_REF_SHA.slice(0, 8)} · 仅估算非实测
          </p>
        </div>
        <button
          type="button"
          aria-label="关闭原生预算面板"
          onClick={onClose}
          className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-3 text-xs">
        {/* Warning banner when net delta > 0 or exceeding 996 */}
        {budget.overBudgetWarning && (
          <div className="flex items-start gap-2 rounded-lg border border-amber-500/70 bg-amber-950/50 p-2.5 text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <div>
              <div className="font-bold">超限 / 正净增风险警告</div>
              <div className="text-[11px] text-amber-200/90">
                当前模式预计净增 {budget.netDelta > 0 ? `+${budget.netDelta}` : budget.netDelta}（目标 ≤0），预计总控件{' '}
                {budget.projectedTotal} / {budget.limitControls}。不自动授予通过。
              </div>
            </div>
          </div>
        )}

        {/* Core Budget Table */}
        <section className="space-y-2">
          <h3 className="border-b border-slate-700 pb-1 text-[11px] font-bold text-orange-300">
            物理控件与共享池估算（非浏览器 DOM 计数）
          </h3>
          <div className="grid grid-cols-2 gap-2 font-mono tabular-nums">
            <div className="rounded-md bg-slate-900/90 p-2">
              <div className="text-[10px] text-slate-400">历史正式参照</div>
              <div className="text-sm font-bold text-white">
                {budget.baselineProdControls} / {budget.limitControls}
              </div>
            </div>
            <div className="rounded-md bg-slate-900/90 p-2">
              <div className="text-[10px] text-slate-400">预计净增量</div>
              <div className={`text-sm font-bold ${budget.netDelta <= 0 ? 'text-emerald-400' : 'text-amber-400'}`}>
                {budget.netDelta > 0 ? `+${budget.netDelta}` : budget.netDelta} (目标 ≤0)
              </div>
            </div>
            <div className="rounded-md bg-slate-900/90 p-2">
              <div className="text-[10px] text-slate-400">预计新增 / 删除</div>
              <div className="text-sm font-bold text-slate-100">
                +{budget.estimatedAdded} / -{budget.estimatedRemoved}
              </div>
            </div>
            <div className="rounded-md bg-slate-900/90 p-2">
              <div className="text-[10px] text-slate-400">直属子控件上限</div>
              <div className="text-sm font-bold text-slate-100">
                {budget.maxDirectChildrenEstimate} / ≤{budget.maxDirectChildrenLimit}
              </div>
            </div>
            <div className="rounded-md bg-slate-900/90 p-2">
              <div className="text-[10px] text-slate-400">共享动物池占用</div>
              <div className="text-sm font-bold text-slate-100">
                {budget.sharedAnimalPoolSlotsUsed} / {budget.sharedAnimalPoolSlotsLimit} 槽
              </div>
            </div>
            <div className="rounded-md bg-slate-900/90 p-2">
              <div className="text-[10px] text-slate-400">跨页复用图像池</div>
              <div className="text-sm font-bold text-emerald-300">
                {budget.crossPageReusedNodesPreserved} / 15 保留
              </div>
            </div>
          </div>
        </section>

        {/* Live 2-Channel Semantic Audio Arbiter */}
        <section className="space-y-2">
          <div className="flex items-center justify-between border-b border-slate-700 pb-1">
            <h3 className="flex items-center gap-1.5 text-[11px] font-bold text-orange-300">
              <Volume2 className="h-3.5 w-3.5" />
              双通道语义音频仲裁（真实时钟）
            </h3>
            <button
              type="button"
              onClick={onToggleAudioArbiter}
              className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                audioArbiterEnabled ? 'bg-emerald-700 text-white' : 'bg-slate-700 text-slate-300'
              }`}
            >
              {audioArbiterEnabled ? '2-Ch 启用' : '无限制'}
            </button>
          </div>
          <div className="rounded-md bg-slate-900/90 p-2.5 font-mono text-[11px] space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-400">活跃语义声部</span>
              <span className="font-bold text-white tabular-nums">
                {audioSnap.activeVoices.length} / {audioSnap.maxChannels}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">通过 / 丢弃 / 抢占</span>
              <span className="tabular-nums text-slate-200">
                {audioSnap.acceptedCount} / {audioSnap.droppedCount} / {audioSnap.preemptedCount}
              </span>
            </div>
            <div className="truncate text-[10px] text-amber-300">最近仲裁: {audioSnap.lastDecision}</div>
            <div className="text-[10px] text-slate-400">
              注：Web Audio 合成音仅占位，占用时间按生产素材参考时长计算。
            </div>
          </div>
        </section>

        {/* 3-Tier Native Capability Mappings */}
        <section className="space-y-2">
          <h3 className="border-b border-slate-700 pb-1 text-[11px] font-bold text-orange-300">
            关键视觉元素原生能力映射
          </h3>
          <div className="space-y-2">
            {NATIVE_MAPPINGS.map((m) => (
              <div key={m.id} className="rounded-md border border-slate-700/70 bg-slate-900/70 p-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-100">{m.element}</span>
                  <span
                    className={`shrink-0 font-mono text-[10px] font-bold ${
                      m.tier === 'verified_native'
                        ? 'text-emerald-400'
                        : m.tier === 'primitive_composed'
                        ? 'text-sky-300'
                        : 'text-rose-400'
                    }`}
                  >
                    {m.tier}
                  </span>
                </div>
                <div className="mt-1 text-[11px] text-slate-300">{m.migrationNote}</div>
                <div className="mt-1 font-mono text-[10px] text-slate-400">
                  IDs: {m.nativeAssetIds.length > 0 ? m.nativeAssetIds.join(', ') : '无'} · 复用: {m.reusedFrom}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Unknown Cost Items */}
        <section className="space-y-1.5">
          <h3 className="border-b border-slate-700 pb-1 text-[11px] font-bold text-rose-300">
            未知成本与未验证项（严禁默认放行）
          </h3>
          <ul className="list-disc space-y-1 pl-4 text-[11px] text-slate-300">
            {budget.unknownCostItems.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      </div>
    </aside>
  );
};
