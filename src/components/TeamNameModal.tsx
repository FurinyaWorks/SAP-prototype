import React, { useState } from 'react';
import { Dices, Swords } from 'lucide-react';
import { PreviewMode } from '../spec/goldenSpec';
import { sfx } from '../audio/sfx';

const PREFIXES = ['快乐的', '超级', '闪电', '阳光', '暴走', '圆滚滚'];
const SUFFIXES = ['小西瓜', '大河马', '猛犸团', '绿头鸭', '冲锋队', '草原星'];

interface TeamNameModalProps {
  open: boolean;
  previewMode: PreviewMode;
  onConfirm: (teamName: string) => void;
  onCancel: () => void;
}

/**
 * First-Battle Team Naming Modal (PRODUCT_TARGET).
 * Triggered ONLY when clicking "结束回合" for the first time in a new run (never before Shop!).
 */
export const TeamNameModal: React.FC<TeamNameModalProps> = ({ open, previewMode, onConfirm, onCancel }) => {
  const [prefixIdx, setPrefixIdx] = useState(0);
  const [suffixIdx, setSuffixIdx] = useState(0);

  if (!open) return null;

  const isNative = previewMode === 'native';
  const cardShadow = isNative
    ? 'shadow-[0_12px_0_rgba(17,17,17,0.32)]'
    : 'shadow-[0_0_0_4px_#FFFFFF,0_14px_0_rgba(17,17,17,0.32)]';

  const fullName = `${PREFIXES[prefixIdx]}${SUFFIXES[suffixIdx]}`;

  const handleRandomize = () => {
    sfx.play('roll');
    setPrefixIdx((prev) => (prev + 1 + Math.floor(Math.random() * (PREFIXES.length - 1))) % PREFIXES.length);
    setSuffixIdx((prev) => (prev + 1 + Math.floor(Math.random() * (SUFFIXES.length - 1))) % SUFFIXES.length);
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
        className={`sap-cream-panel animate-sap-pop flex w-[560px] flex-col rounded-[28px] border-[4px] border-[#111111] ${cardShadow}`}
      >
        <div className="flex items-center justify-between rounded-t-[24px] border-b-[3px] border-[#111111] bg-[#FF9E2C] px-6 py-3">
          <h2 className="sap-stroke-md text-white text-2xl font-black">为你的战队命名</h2>
          <button
            type="button"
            onClick={handleRandomize}
            className="flex items-center gap-1.5 rounded-xl border-[3px] border-[#111111] bg-[#FFF8E8] px-3 py-1 text-sm font-black text-[#26170B] transition-transform hover:bg-white active:scale-95"
          >
            <Dices className="h-4 w-4 stroke-[2.8]" />
            随机一下
          </button>
        </div>

        <div className="flex flex-col gap-4 p-5">
          {/* Live Team Name Banner */}
          <div className="flex items-center justify-center rounded-2xl border-[3px] border-[#111111] bg-[#FFE8A3] py-3">
            <span className="sap-stroke-md text-white text-3xl font-black tracking-wide" data-testid="team-name-preview">
              {fullName}
            </span>
          </div>

          {/* Prefix + Suffix 2-Column Picker */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="text-xs font-black text-[#5A4024]">选择前缀</div>
              <div className="grid grid-cols-2 gap-2">
                {PREFIXES.map((p, idx) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      sfx.play('click');
                      setPrefixIdx(idx);
                    }}
                    className={`rounded-xl border-[2.5px] border-[#111111] py-2 text-sm font-black transition-transform active:scale-95 ${
                      prefixIdx === idx ? 'bg-[#FF7C18] text-white' : 'bg-[#F5ECD7] text-[#26170B] hover:bg-white'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-black text-[#5A4024]">选择后缀</div>
              <div className="grid grid-cols-2 gap-2">
                {SUFFIXES.map((s, idx) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      sfx.play('click');
                      setSuffixIdx(idx);
                    }}
                    className={`rounded-xl border-[2.5px] border-[#111111] py-2 text-sm font-black transition-transform active:scale-95 ${
                      suffixIdx === idx ? 'bg-[#46A826] text-white' : 'bg-[#F5ECD7] text-[#26170B] hover:bg-white'
                    }`}
                  >
                    {s}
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
              className="flex h-13 items-center justify-center rounded-2xl border-[3.5px] border-[#111111] bg-[#F4F4F1] px-5 text-base font-black text-[#111111] shadow-[inset_0_-4px_0_#D2D2CC] hover:bg-white"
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
              <span className="sap-stroke-md text-white text-2xl font-black">确认出战</span>
              <Swords className="h-6 w-6 text-[#5A2404] stroke-[2.8]" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
