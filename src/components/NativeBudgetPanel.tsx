import React, { useEffect, useState } from 'react';
import { AlertTriangle, Volume2 } from 'lucide-react';
import { AudioArbiterSnapshot, sfx } from '../audio/sfx';
import {
  buildNativeBudgetLedger,
  MIGRATION_BOUNDARY,
  NATIVE_MAPPINGS,
  PreviewMode,
  PRODUCTION_PRESERVATION_CHECKLIST,
  PRODUCTION_REF_SHA,
} from '../spec/goldenSpec';

interface NativeBudgetPanelProps {
  previewMode: PreviewMode;
  showSkillBanner: boolean;
  audioArbiterEnabled: boolean;
  onToggleAudioArbiter: () => void;
}

/**
 * Honest, lightweight Native Budget & Migration Boundary Ledger (PROTOTYPE_ONLY).
 * Never invents fake exact control numbers (e.g. 30/34/32); explicitly marks unmeasured items UNKNOWN.
 */
export const NativeBudgetPanel: React.FC<NativeBudgetPanelProps> = ({
  previewMode,
  showSkillBanner,
  audioArbiterEnabled,
  onToggleAudioArbiter,
}) => {
  const [audioSnap, setAudioSnap] = useState<AudioArbiterSnapshot>(() => sfx.getArbiterSnapshot());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setAudioSnap(sfx.getArbiterSnapshot());
    }, 250);
    return () => window.clearInterval(timer);
  }, []);

  const ledger = buildNativeBudgetLedger({ previewMode, showSkillBanner });

  return (
    <div className="space-y-4 text-xs">
      <div className="rounded-lg border border-slate-700 bg-slate-900/80 p-2.5">
        <div className="font-bold text-white">历史单人基线参照：{ledger.baselineProdControls} / {ledger.maxControlsPerGroup}</div>
        <div className="mt-0.5 text-[11px] text-slate-400">
          生产事实快照 {PRODUCTION_REF_SHA.slice(0, 8)} · 目标净增 {ledger.targetNetDelta} · 不伪造控件实测数
        </div>
      </div>

      {/* Risk Flags */}
      <div className="space-y-1.5">
        {ledger.riskFlags.map((flag) => (
          <div
            key={flag}
            className="flex items-start gap-2 rounded-lg border border-amber-500/50 bg-amber-950/40 p-2 text-[11px] text-amber-200"
          >
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
            <span>{flag}</span>
          </div>
        ))}
      </div>

      {/* Live 2-Channel Semantic Audio Arbiter */}
      <section className="space-y-2">
        <div className="flex items-center justify-between border-b border-slate-700 pb-1">
          <h3 className="flex items-center gap-1.5 text-[11px] font-bold text-orange-300">
            <Volume2 className="h-3.5 w-3.5" />
            双通道语义音频仲裁（物理停播）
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
            <span className="text-slate-400">活跃声部</span>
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
          <div className="truncate text-[10px] text-amber-300">最近: {audioSnap.lastDecision}</div>
        </div>
      </section>

      {/* Added / Removed / Reused Ledger */}
      <section className="space-y-2">
        <h3 className="border-b border-slate-700 pb-1 text-[11px] font-bold text-orange-300">
          增删置换与复用池台账
        </h3>
        <div className="space-y-1.5">
          {ledger.addedItems.map((it) => (
            <div key={it.item} className="rounded-md bg-slate-900/80 p-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-slate-100">+ {it.item}</span>
                <span className="shrink-0 font-mono text-[10px] text-sky-300">{it.tier}</span>
              </div>
              <div className="mt-0.5 text-[11px] text-slate-400">{it.estimatedCost}</div>
            </div>
          ))}
          {ledger.removedItems.map((it) => (
            <div key={it.item} className="rounded-md bg-emerald-950/30 border border-emerald-800/40 p-2">
              <div className="font-bold text-emerald-300">- {it.item}</div>
              <div className="mt-0.5 text-[11px] text-emerald-200/80">{it.reclaimedNote}</div>
            </div>
          ))}
          {ledger.reusedPools.map((p) => (
            <div key={p.pool} className="rounded-md bg-slate-900/60 p-2">
              <div className="font-bold text-slate-200">复用：{p.pool}</div>
              <div className="mt-0.5 text-[11px] text-slate-400">{p.constraint}</div>
            </div>
          ))}
        </div>
      </section>

      {/* 3-Tier Native Capability Mappings */}
      <section className="space-y-2">
        <h3 className="border-b border-slate-700 pb-1 text-[11px] font-bold text-orange-300">
          关键视觉元素映射（含迁移边界）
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
              <div className="mt-0.5 text-[10px] font-bold text-amber-300">{m.migrationTag}</div>
              <div className="mt-1 text-[11px] text-slate-300">{m.note}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Migration Boundary 3-Class Summary */}
      <section className="space-y-1.5">
        <h3 className="border-b border-slate-700 pb-1 text-[11px] font-bold text-orange-300">
          生产迁移三类边界
        </h3>
        <div className="space-y-1.5 text-[11px]">
          <div className="rounded bg-slate-900/80 p-2">
            <div className="font-bold text-emerald-300">PRODUCT_TARGET（第二棒目标）</div>
            <ul className="mt-1 list-disc pl-4 text-slate-300 space-y-0.5">
              {MIGRATION_BOUNDARY.PRODUCT_TARGET.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
          <div className="rounded bg-slate-900/80 p-2">
            <div className="font-bold text-sky-300">UI_MOCK_ONLY（仅原型样本）</div>
            <ul className="mt-1 list-disc pl-4 text-slate-300 space-y-0.5">
              {MIGRATION_BOUNDARY.UI_MOCK_ONLY.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
          <div className="rounded bg-slate-900/80 p-2">
            <div className="font-bold text-slate-400">PROTOTYPE_ONLY（生产删除）</div>
            <ul className="mt-1 list-disc pl-4 text-slate-400 space-y-0.5">
              {MIGRATION_BOUNDARY.PROTOTYPE_ONLY.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Concise Production Capability Preservation Checklist */}
      <section className="space-y-1.5">
        <h3 className="border-b border-slate-700 pb-1 text-[11px] font-bold text-orange-300">
          生产能力保留清单（不因原型省略而删除）
        </h3>
        <div className="space-y-1.5 text-[11px]">
          {PRODUCTION_PRESERVATION_CHECKLIST.map((item) => (
            <div key={item.id} className="rounded border border-slate-700/70 bg-slate-900/75 p-2 space-y-1">
              <div className="font-bold text-emerald-300">{item.domain}</div>
              <div className="text-slate-200 leading-relaxed">{item.mustPreserve}</div>
              <div className="text-[10px] text-slate-400">原型边界：{item.prototypeScope}</div>
              {item.unverifiedOrConstraint && (
                <div className="text-[10px] font-bold text-amber-300">{item.unverifiedOrConstraint}</div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Explicit UNKNOWN Costs */}
      <section className="space-y-1.5">
        <h3 className="border-b border-slate-700 pb-1 text-[11px] font-bold text-rose-300">
          UNKNOWN 未测量成本（严禁自动通过）
        </h3>
        <ul className="list-disc space-y-1 pl-4 text-[11px] text-slate-300">
          {ledger.unknownCosts.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>
    </div>
  );
};
