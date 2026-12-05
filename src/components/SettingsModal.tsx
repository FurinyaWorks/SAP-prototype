import React from 'react';
import { X } from 'lucide-react';
import { PreviewMode } from '../spec/goldenSpec';
import { sfx } from '../audio/sfx';

interface SettingsModalProps {
  open: boolean;
  speedMultiplier: 1 | 2 | 3;
  previewMode: PreviewMode;
  onChangeSpeed: (speed: 1 | 2 | 3) => void;
  onClose: () => void;
}

/**
 * Minimal Official Settings Modal shared by Home & Shop (PRODUCT_TARGET).
 * Strictly contains ONLY default battle speed (1x / 2x / 3x) and Close/Return.
 * Prototype tuning, guides, and placeholder volume controls are intentionally excluded.
 */
export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  speedMultiplier,
  previewMode,
  onChangeSpeed,
  onClose,
}) => {
  if (!open) return null;
  const isNative = previewMode === 'native';
  const cardShadow = isNative
    ? 'shadow-[0_10px_0_rgba(17,17,17,0.28)]'
    : 'shadow-[0_0_0_4px_#FFFFFF,0_12px_0_rgba(17,17,17,0.28)]';

  return (
    <div
      className="absolute inset-0 z-40 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(18, 42, 20, 0.42)' }}
      role="dialog"
      aria-modal="true"
      aria-label="游戏设置"
    >
      <div
        className={`sap-cream-panel animate-sap-pop flex w-[410px] flex-col rounded-[26px] border-[4px] border-[#111111] ${cardShadow}`}
      >
        <div className="flex items-center justify-between rounded-t-[22px] border-b-[3px] border-[#111111] bg-[#FF9E2C] px-5 py-3">
          <h2 className="sap-stroke-md text-white text-2xl font-black">设置</h2>
          <button
            type="button"
            aria-label="关闭设置"
            onClick={() => {
              sfx.play('click');
              onClose();
            }}
            className="flex h-9 w-9 items-center justify-center rounded-xl border-[3px] border-[#111111] bg-[#F4F4F1] text-[#111111] hover:bg-white"
          >
            <X className="h-5 w-5 stroke-[3]" />
          </button>
        </div>

        <div className="flex flex-col gap-5 p-6">
          <div className="flex items-center justify-between gap-4 rounded-2xl border-[2.5px] border-[#111111] bg-[#F5ECD7] px-4 py-3.5">
            <span className="sap-caption text-base font-black text-[#26170B]">默认战斗倍速</span>
            <div className="flex items-center gap-2">
              {([1, 2, 3] as const).map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => {
                    sfx.play('click');
                    onChangeSpeed(sp);
                  }}
                  className={`min-w-[52px] rounded-xl border-[3px] border-[#111111] px-3 py-1.5 text-base font-extrabold tabular-nums transition-transform active:scale-95 ${
                    speedMultiplier === sp
                      ? 'bg-[#FF7C18] text-[#632708] shadow-[inset_0_-3px_0_#D45806]'
                      : 'bg-[#F4F4F1] text-[#111111] hover:bg-white'
                  }`}
                >
                  {sp}x
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              sfx.play('click');
              onClose();
            }}
            className="sap-orange-btn flex h-12 w-full items-center justify-center rounded-2xl whitespace-nowrap"
          >
            <span className="sap-orange-btn-label text-xl leading-none">返回</span>
          </button>
        </div>
      </div>
    </div>
  );
};
