import React, { useState } from 'react';
import { Home, RotateCcw } from 'lucide-react';
import { DESIGN_METRICS, PreviewMode, quantizeNativeAlpha, SettlementOutcome } from '../spec/goldenSpec';
import { sfx } from '../audio/sfx';

interface SettlementOverlayProps {
  outcome: SettlementOutcome;
  roundNumber: number;
  winsBefore: number;
  heartsBefore: number;
  maxWins?: number;
  previewMode?: PreviewMode;
  cleanCanvas?: boolean;
  onContinue: () => void;
  onReplay?: () => void;
  onReturnHome?: () => void;
  onSelectOutcome?: (outcome: SettlementOutcome) => void;
  standaloneMode?: boolean;
}

/**
 * Round Settlement Overlay (PRODUCT_TARGET).
 * Explicitly modest compared to Full-Run Finale Settlement: shows round outcome, graphical HUD icons,
 * and three clear paths: 回看战斗 (no double increment!), 下一轮, 返回大厅 (with safe confirmation).
 */
export const SettlementOverlay: React.FC<SettlementOverlayProps> = ({
  outcome,
  roundNumber,
  winsBefore,
  heartsBefore,
  maxWins = 10,
  previewMode = 'native',
  cleanCanvas = false,
  onContinue,
  onReplay,
  onReturnHome,
  onSelectOutcome,
  standaloneMode = false,
}) => {
  const [confirmExit, setConfirmExit] = useState(false);

  const isNative = previewMode === 'native';
  const winsAfter = outcome === 'victory' ? Math.min(maxWins, winsBefore + 1) : winsBefore;
  const heartsAfter = outcome === 'defeat' ? Math.max(0, heartsBefore - 1) : heartsBefore;

  const titleText = outcome === 'victory' ? '本轮胜利！' : outcome === 'defeat' ? '本轮惜败' : '本轮平局！';
  const bannerFill =
    outcome === 'victory' ? '#FFB81C' : outcome === 'defeat' ? '#E54242' : '#4E97D8';
  const bannerAccent =
    outcome === 'victory' ? '#FFE169' : outcome === 'defeat' ? '#FF7878' : '#8CC8FA';
  const deltaText =
    outcome === 'victory'
      ? `奖杯 +1（${winsBefore} → ${winsAfter}）`
      : outcome === 'defeat'
      ? `生命 -1（${heartsBefore} → ${heartsAfter}）`
      : '双方同归于尽 · 生命无损';

  const cardShadow = isNative
    ? 'shadow-[0_10px_0_rgba(17,17,17,0.22)]'
    : 'shadow-[0_0_0_4px_#FFFFFF,0_12px_0_rgba(17,17,17,0.22)]';
  const ribbonShadow = isNative
    ? 'shadow-[0_4px_0_rgba(17,17,17,0.22)]'
    : 'shadow-[0_0_0_3px_#FFFFFF,0_5px_0_rgba(17,17,17,0.2)]';

  const sunburstOpacity = isNative ? quantizeNativeAlpha(0.62) : 0.62;

  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(20, 48, 22, 0.28)' }}
      role="dialog"
      aria-modal="true"
      aria-label={`小局结算：${titleText}`}
    >
      <div
        className={`animate-sap-pop relative flex flex-col items-center rounded-[28px] border-[4px] border-[#111111] bg-[#FFFCF3] px-6 pb-6 pt-10 text-[#26170B] ${cardShadow}`}
        style={{ width: `${Math.round(DESIGN_METRICS.settlement.card.nw * 1280)}px` }}
      >
        {/* Top Comic Ribbon Crest */}
        <div
          className={`absolute -top-9 flex items-center justify-center rounded-[18px] border-[4px] border-[#111111] px-9 py-2 ${ribbonShadow}`}
          style={{ backgroundColor: bannerFill }}
        >
          <span className="sap-stroke-lg text-white text-4xl font-black leading-none">
            {titleText}
          </span>
        </div>

        {/* Center Iconic Emblem (Trophy / Cracked Heart / Crossed Swords) */}
        <div className="relative mt-2 mb-2 flex h-24 w-24 items-center justify-center">
          <svg viewBox="0 0 120 120" className="absolute inset-0 h-full w-full" aria-hidden="true">
            <polygon
              points="60,4 72,30 100,18 88,46 116,60 88,74 100,102 72,90 60,116 48,90 20,102 32,74 4,60 32,46 20,18 48,30"
              fill={bannerAccent}
              stroke="#111111"
              strokeWidth="2.8"
              opacity={sunburstOpacity}
            />
          </svg>

          {outcome === 'victory' && (
            <svg viewBox="0 0 96 96" className="relative z-10 h-20 w-20" aria-hidden="true">
              <g stroke="#111111" strokeWidth="4" strokeLinejoin="round">
                <path d="M26 26 C12 26, 12 50, 28 50" fill="none" stroke="#F4B41A" strokeWidth="7" />
                <path d="M70 26 C84 26, 84 50, 68 50" fill="none" stroke="#F4B41A" strokeWidth="7" />
                <path d="M26 26 C12 26, 12 50, 28 50" fill="none" stroke="#111111" strokeWidth="3.5" />
                <path d="M70 26 C84 26, 84 50, 68 50" fill="none" stroke="#111111" strokeWidth="3.5" />
                <path d="M26 18 H70 V42 C70 58, 58 64, 48 64 C38 64, 26 58, 26 42 Z" fill="#FFCA28" />
                <rect x="34" y="24" width="8" height="24" rx="4" fill="#FFF2A6" stroke="none" />
                <rect x="43" y="64" width="10" height="12" fill="#E59E12" />
                <rect x="30" y="76" width="36" height="10" rx="4" fill="#C47D0E" />
              </g>
            </svg>
          )}

          {outcome === 'defeat' && (
            <svg viewBox="0 0 96 96" className="relative z-10 h-20 w-20" aria-hidden="true">
              <g stroke="#111111" strokeWidth="4" strokeLinejoin="round">
                <path
                  d="M48 82 C36 72, 12 54, 12 34 C12 20, 23 12, 35 14 C41 15, 45 19, 48 24 C51 19, 55 15, 61 14 C73 12, 84 20, 84 34 C84 54, 60 72, 48 82 Z"
                  fill="#E53535"
                />
                <polyline
                  points="48,24 41,38 53,48 44,62 49,78"
                  fill="none"
                  stroke="#111111"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                />
              </g>
            </svg>
          )}

          {outcome === 'draw' && (
            <svg viewBox="0 0 96 96" className="relative z-10 h-20 w-20" aria-hidden="true">
              <g stroke="#111111" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
                <path d="M22 20 L74 72 M74 20 L22 72" stroke="#D8E2EC" strokeWidth="11" />
                <path d="M22 20 L74 72 M74 20 L22 72" stroke="#111111" strokeWidth="4" />
                <path d="M20 62 L34 76 M76 62 L62 76" stroke="#B66A25" strokeWidth="7" />
                <circle cx="48" cy="46" r="14" fill="#5CA4E6" />
                <circle cx="48" cy="46" r="6" fill="#FFFFFF" strokeWidth="2.5" />
              </g>
            </svg>
          )}
        </div>

        {/* Delta callout (clean unstroked caption on bright cream — zero CJK clumping) */}
        <p className="sap-caption mb-4 text-center text-lg font-extrabold text-[#3B230B]">{deltaText}</p>

        {/* Graphical HUD Stat Row (Hourglass / Trophy / Heart) */}
        <div className="mb-5 grid w-full grid-cols-3 gap-2.5 rounded-2xl border-2 border-[#EFE3C8] bg-[#FFF6DF] p-2.5">
          <div className="sap-hud-badge flex items-center justify-center gap-2 rounded-2xl bg-white py-2.5 px-2">
            <svg viewBox="0 0 32 34" className="h-6 w-6 shrink-0" aria-hidden="true">
              <rect x="7" y="4" width="18" height="4" rx="1.5" fill="#7D4C25" stroke="#111111" strokeWidth="2.2" />
              <rect x="7" y="26" width="18" height="4" rx="1.5" fill="#7D4C25" stroke="#111111" strokeWidth="2.2" />
              <path d="M9 8 L23 8 L17.5 17 L23 26 L9 26 L14.5 17 Z" fill="#D5F1FF" stroke="#111111" strokeWidth="2.2" />
              <polygon points="11.5,24 20.5,24 16,18.5" fill="#F2B830" />
            </svg>
            <span className="sap-stroke-num text-white text-2xl font-black tabular-nums">{roundNumber}</span>
          </div>

          <div className="sap-hud-badge flex items-center justify-center gap-2 rounded-2xl bg-white py-2.5 px-2">
            <svg viewBox="0 0 34 34" className="h-6 w-6 shrink-0" aria-hidden="true">
              <path d="M9 6 H25 V15 C25 21, 21 23, 17 23 C13 23, 9 21, 9 15 Z" fill="#F8C22A" stroke="#111111" strokeWidth="2.6" />
              <rect x="14.5" y="23" width="5" height="4" fill="#D49412" stroke="#111111" strokeWidth="2" />
              <rect x="10.5" y="27" width="13" height="3.5" rx="1.5" fill="#B5750C" stroke="#111111" strokeWidth="2" />
            </svg>
            <span className="sap-stroke-num text-white text-2xl font-black tabular-nums">
              {winsAfter}/{maxWins}
            </span>
          </div>

          <div className="sap-hud-badge flex items-center justify-center gap-2 rounded-2xl bg-white py-2.5 px-2">
            <svg viewBox="0 0 34 32" className="h-6 w-6 shrink-0" aria-hidden="true">
              <path
                d="M17 29 C12 25, 3 19, 3 11 C3 6, 7.5 3, 12 4 C14.5 4.5, 16 6.2, 17 8 C18 6.2, 19.5 4.5, 22 4 C26.5 3, 31 6, 31 11 C31 19, 22 25, 17 29 Z"
                fill="#E53535"
                stroke="#111111"
                strokeWidth="2.8"
              />
            </svg>
            <span className="sap-stroke-num text-white text-2xl font-black tabular-nums">{heartsAfter}</span>
          </div>
        </div>

        {/* Prototype-only Outcome Switcher (strictly hidden in Clean Canvas Mode!) */}
        {standaloneMode && !cleanCanvas && onSelectOutcome && (
          <div className="mb-4 flex items-center gap-2">
            {(
              [
                { id: 'victory', label: '预览胜利' },
                { id: 'defeat', label: '预览失败' },
                { id: 'draw', label: '预览平局' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSelectOutcome(opt.id)}
                className={`rounded-xl border-[2.5px] border-[#111111] px-3 py-1 text-xs font-extrabold transition-transform active:scale-95 whitespace-nowrap ${
                  outcome === opt.id
                    ? 'bg-[#FF7C18] text-[#632708]'
                    : 'bg-[#F4F4F1] text-[#111111] hover:bg-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}

        {/* Primary Action CTA Row: 回看战斗 + 下一轮 + 返回大厅 (with >= 48px touch-safe confirmation) */}
        {!confirmExit ? (
          <div className="flex w-full items-center justify-center gap-2.5">
            {onReplay && (
              <button
                type="button"
                data-testid="settlement-replay-btn"
                onClick={() => {
                  sfx.play('click');
                  onReplay();
                }}
                className="flex h-14 min-h-[48px] items-center justify-center gap-1.5 rounded-2xl border-[3.5px] border-[#111111] bg-[#FFFFFF] px-4 text-base font-extrabold text-[#26170B] shadow-[inset_0_-4px_0_#E2DDD0] transition-transform hover:scale-[1.02] active:scale-[0.98] whitespace-nowrap"
              >
                <RotateCcw className="h-4 w-4 stroke-[2.8]" />
                回看战斗
              </button>
            )}
            <button
              type="button"
              data-testid="settlement-next-round-btn"
              onClick={() => {
                sfx.play('click');
                onContinue();
              }}
              className="sap-orange-btn flex h-14 min-h-[48px] flex-1 items-center justify-center rounded-2xl px-6 whitespace-nowrap"
            >
              <span className="sap-orange-btn-label text-2xl leading-none">下一轮</span>
            </button>
            {onReturnHome && (
              <button
                type="button"
                aria-label="返回大厅"
                onClick={() => {
                  sfx.play('click');
                  setConfirmExit(true);
                }}
                className="flex h-14 min-h-[48px] items-center justify-center gap-1.5 rounded-2xl border-[3.5px] border-[#111111] bg-[#FFFFFF] px-4 text-base font-extrabold text-[#26170B] shadow-[inset_0_-4px_0_#E2DDD0] transition-transform hover:scale-[1.02] active:scale-[0.98] whitespace-nowrap"
              >
                <Home className="h-4 w-4 stroke-[2.8]" />
                大厅
              </button>
            )}
          </div>
        ) : (
          <div
            data-testid="settlement-return-home-confirm"
            className="flex w-full flex-col gap-3 rounded-2xl border-[3px] border-[#E53535] bg-[#FFF5F3] p-4 text-center"
          >
            <span className="text-base font-black text-[#8B1A1A]">确认返回大厅？</span>
            <div className="grid w-full grid-cols-2 gap-3">
              <button
                type="button"
                data-testid="settlement-confirm-cancel"
                onClick={() => {
                  sfx.play('click');
                  setConfirmExit(false);
                }}
                className="flex h-12 min-h-[48px] items-center justify-center rounded-2xl border-[3px] border-[#111111] bg-[#FFFFFF] text-base font-extrabold text-[#26170B] shadow-[inset_0_-3px_0_#DED9CC] transition-transform hover:bg-[#FAF8F2] active:scale-95"
              >
                取消
              </button>
              <button
                type="button"
                data-testid="settlement-confirm-exit"
                onClick={() => {
                  sfx.play('click');
                  setConfirmExit(false);
                  onReturnHome?.();
                }}
                className="flex h-12 min-h-[48px] items-center justify-center rounded-2xl border-[3px] border-[#111111] bg-[#E53535] text-base font-extrabold text-white shadow-[inset_0_-3px_0_#A81E1E] transition-transform hover:bg-[#ef4444] active:scale-95"
              >
                确认返回
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
