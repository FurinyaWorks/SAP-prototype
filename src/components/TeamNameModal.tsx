import React, { useMemo, useState } from 'react';
import { Dices, Swords } from 'lucide-react';
import { PreviewMode } from '../spec/goldenSpec';
import { sfx } from '../audio/sfx';

export interface NameOption {
  id: string;
  label: string;
}

const PREFIX_POOL: readonly NameOption[] = [
  { id: 'pre_happy', label: '快乐的' },
  { id: 'pre_super', label: '超级' },
  { id: 'pre_flash', label: '闪电' },
  { id: 'pre_sunny', label: '阳光' },
  { id: 'pre_turbo', label: '暴走' },
  { id: 'pre_round', label: '圆滚滚' },
];

const SUFFIX_POOL: readonly NameOption[] = [
  { id: 'suf_melon', label: '小西瓜' },
  { id: 'suf_hippo', label: '大河马' },
  { id: 'suf_mammoth', label: '猛犸团' },
  { id: 'suf_duck', label: '绿头鸭' },
  { id: 'suf_squad', label: '冲锋队' },
  { id: 'suf_star', label: '草原星' },
];

/**
 * Deterministic 3-prefix x 3-suffix draw (6 options, 9 combinations) with stable IDs.
 * Mirrors existing production deterministic draw capability under Flow & States.
 */
export function drawDeterministicTeamNameOptions(seed = 0): {
  prefixes: [NameOption, NameOption, NameOption];
  suffixes: [NameOption, NameOption, NameOption];
} {
  const s = Math.abs(Math.trunc(seed));
  const pStart = s % PREFIX_POOL.length;
  const sStart = (s * 2) % SUFFIX_POOL.length;
  return {
    prefixes: [
      PREFIX_POOL[pStart % PREFIX_POOL.length],
      PREFIX_POOL[(pStart + 1) % PREFIX_POOL.length],
      PREFIX_POOL[(pStart + 2) % PREFIX_POOL.length],
    ],
    suffixes: [
      SUFFIX_POOL[sStart % SUFFIX_POOL.length],
      SUFFIX_POOL[(sStart + 1) % SUFFIX_POOL.length],
      SUFFIX_POOL[(sStart + 2) % SUFFIX_POOL.length],
    ],
  };
}

interface TeamNameModalProps {
  open: boolean;
  previewMode: PreviewMode;
  drawSeed?: number;
  onConfirm: (teamName: string) => void;
  onCancel: () => void;
}

/**
 * Flow & States: First-Battle Team Naming Modal (PRODUCT_TARGET).
 * - Strictly 3 prefixes x 3 suffixes in a 2-column x 3-row layout (6 options, 9 combinations).
 * - Preserves deterministic draw, stable option IDs, first-battle-only trigger, and confirm flow.
 */
export const TeamNameModal: React.FC<TeamNameModalProps> = ({
  open,
  previewMode,
  drawSeed = 0,
  onConfirm,
  onCancel,
}) => {
  const [prefixIdx, setPrefixIdx] = useState(0);
  const [suffixIdx, setSuffixIdx] = useState(0);

  const { prefixes, suffixes } = useMemo(() => drawDeterministicTeamNameOptions(drawSeed), [drawSeed]);

  if (!open) return null;

  const isNative = previewMode === 'native';
  const cardShadow = isNative
    ? 'shadow-[0_12px_0_rgba(17,17,17,0.32)]'
    : 'shadow-[0_0_0_4px_#FFFFFF,0_14px_0_rgba(17,17,17,0.32)]';

  const selectedPrefix = prefixes[prefixIdx];
  const selectedSuffix = suffixes[suffixIdx];
  const fullName = `${selectedPrefix.label}${selectedSuffix.label}`;

  const handleCycleCombo = () => {
    sfx.play('roll');
    const nextCombo = (prefixIdx * 3 + suffixIdx + 1) % 9;
    setPrefixIdx(Math.floor(nextCombo / 3));
    setSuffixIdx(nextCombo % 3);
  };

  return (
    <div
      className="absolute inset-0 z-40 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(18, 42, 20, 0.46)' }}
      role="dialog"
      aria-modal="true"
      aria-label="首次出战队伍命名"
    >
      <div
        className={`sap-cream-panel animate-sap-pop flex w-[500px] flex-col rounded-[28px] border-[4px] border-[#111111] ${cardShadow}`}
      >
        <div className="flex items-center justify-between rounded-t-[24px] border-b-[3px] border-[#111111] bg-[#FF9E2C] px-6 py-3">
          <h2 className="sap-stroke-md text-white text-2xl font-black">为你的战队命名</h2>
          <button
            type="button"
            onClick={handleCycleCombo}
            className="flex items-center gap-1.5 rounded-xl border-[3px] border-[#111111] bg-[#FFF8E8] px-3 py-1 text-sm font-black text-[#26170B] transition-transform hover:bg-white active:scale-95 whitespace-nowrap"
          >
            <Dices className="h-4 w-4 stroke-[2.8]" />
            换个组合
          </button>
        </div>

        <div className="flex flex-col gap-4 p-5">
          {/* Live Team Name Banner */}
          <div className="flex items-center justify-center rounded-2xl border-[3px] border-[#111111] bg-[#FFE8A3] py-3">
            <span
              className="sap-stroke-md text-white text-3xl font-black tracking-wide"
              data-testid="team-name-preview"
              data-prefix-id={selectedPrefix.id}
              data-suffix-id={selectedSuffix.id}
            >
              {fullName}
            </span>
          </div>

          {/* Strict 2-Column x 3-Row Picker (3 Prefixes + 3 Suffixes = 6 Options / 9 Combinations) */}
          <div className="grid grid-cols-2 gap-4" data-testid="team-name-grid-2x3">
            <div className="space-y-2">
              <div className="text-xs font-black text-[#5A4024]">选择前缀（3 选 1）</div>
              <div className="grid grid-cols-1 gap-2">
                {prefixes.map((opt, idx) => (
                  <button
                    key={opt.id}
                    type="button"
                    data-option-id={opt.id}
                    aria-pressed={prefixIdx === idx}
                    onClick={() => {
                      sfx.play('click');
                      setPrefixIdx(idx);
                    }}
                    className={`rounded-xl border-[2.5px] border-[#111111] py-2.5 text-base font-extrabold transition-transform active:scale-95 ${
                      prefixIdx === idx ? 'bg-[#FF7C18] text-[#632708]' : 'bg-[#F5ECD7] text-[#26170B] hover:bg-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-black text-[#5A4024]">选择后缀（3 选 1）</div>
              <div className="grid grid-cols-1 gap-2">
                {suffixes.map((opt, idx) => (
                  <button
                    key={opt.id}
                    type="button"
                    data-option-id={opt.id}
                    aria-pressed={suffixIdx === idx}
                    onClick={() => {
                      sfx.play('click');
                      setSuffixIdx(idx);
                    }}
                    className={`rounded-xl border-[2.5px] border-[#111111] py-2.5 text-base font-black transition-transform active:scale-95 ${
                      suffixIdx === idx ? 'bg-[#46A826] text-white' : 'bg-[#F5ECD7] text-[#26170B] hover:bg-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* CTA Footer */}
          <div className="mt-1 flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                sfx.play('click');
                onCancel();
              }}
              className="flex h-13 items-center justify-center rounded-2xl border-[3.5px] border-[#111111] bg-[#F4F4F1] px-5 text-base font-black text-[#111111] shadow-[inset_0_-4px_0_#D2D2CC] hover:bg-white whitespace-nowrap"
            >
              再想想
            </button>
            <button
              type="button"
              data-testid="confirm-team-name-btn"
              onClick={() => {
                sfx.play('click');
                onConfirm(fullName);
              }}
              className="sap-orange-btn flex h-13 flex-1 items-center justify-center gap-2 rounded-2xl px-6 whitespace-nowrap"
            >
              <span className="sap-orange-btn-label text-2xl leading-none">确认出战</span>
              <Swords className="h-6 w-6 text-[#632708] stroke-[2.8]" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
