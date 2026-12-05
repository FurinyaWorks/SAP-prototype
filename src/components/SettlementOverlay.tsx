import React from 'react';
import { RotateCcw } from 'lucide-react';
import { DESIGN_METRICS, PreviewMode, quantizeNativeAlpha, SettlementOutcome } from '../spec/goldenSpec';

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
  onSelectOutcome?: (outcome: SettlementOutcome) => void;
  standaloneMode?: boolean;
}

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
  onSelectOutcome,
  standaloneMode = false,
}) => {
  const isNative = previewMode === 'native';
  const winsAfter = outcome === 'victory' ? Math.min(maxWins, winsBefore + 1) : winsBefore;
  const heartsAfter = outcome === 'defeat' ? Math.max(0, heartsBefore - 1) : heartsBefore;

  const titleText = outcome === 'victory' ? '胜利！' : outcome === 'defeat' ? '惜败' : '平局！';
  const bannerFill =
    outcome === 'victory' ? '#FFB81C' : outcome === 'defeat' ? '#E54242' : '#4E97D8';
  const bannerAccent =
    outcome === 'victory' ? '#FFE169' : outcome === 'defeat' ? '#FF7878' : '#8CC8FA';
  const deltaText =
    outcome === 'victory'
      ? `奖杯 +1 (${winsBefore} → ${winsAfter})`
      : outcome === 'defeat'
      ? `生命 -1 (${heartsBefore} → ${heartsAfter})`
      : '双方同归于尽 · 生命无损';

  const cardShadow = isNative
    ? 'shadow-[0_12px_0_rgba(17,17,17,0.3)]'
    : 'shadow-[0_0_0_4px_#FFFFFF,0_14px_0_rgba(17,17,17,0.3)]';
  const ribbonShadow = isNative
    ? 'shadow-[0_4px_0_rgba(17,17,17,0.28)]'
    : 'shadow-[0_0_0_3px_#FFFFFF,0_5px_0_rgba(17,17,17,0.25)]';
  const replayShadow = isNative
    ? 'shadow-[inset_0_-4px_0_#CFCFCF]'
    : 'shadow-[0_0_0_3px_#FFFFFF,inset_0_-4px_0_#CFCFCF]';

  const sunburstOpacity = isNative ? quantizeNativeAlpha(0.72) : 0.72;

  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(18, 36, 16, 0.42)' }}
      role="dialog"
      aria-modal="true"
      aria-label={`战斗结算：${titleText}`}
    >
      <div
        className={`animate-sap-pop relative flex flex-col items-center rounded-[28px] border-[4px] border-[#111111] bg-[#FFF8E7] px-6 pb-6 pt-8 ${cardShadow}`}
        style={{ width: `${Math.round(DESIGN_METRICS.settlement.card.nw * 1280)}px` }}
      >
        {/* Top Comic Ribbon Crest */}
        <div
          className={`absolute -top-9 flex items-center justify-center rounded-[18px] border-[4px] border-[#111111] px-10 py-2 ${ribbonShadow}`}
          style={{ backgroundColor: bannerFill }}
        >
          <span className="sap-stroke-lg text-white text-4xl font-black tracking-wide leading-none">
            {titleText}
          </span>
        </div>

        {/* Center Iconic Emblem (Trophy / Cracked Heart / Crossed Swords) */}
        <div className="relative mt-4 mb-2 flex h-28 w-28 items-center justify-center">
          <svg viewBox="0 0 120 120" className="absolute inset-0 h-full w-full" aria-hidden="true">
            <polygon
              points="60,4 72,30 100,18 88,46 116,60 88,74 100,102 72,90 60,116 48,90 20,102 32,74 4,60 32,46 20,18 48,30"
              fill={bannerAccent}
              stroke="#111111"
              strokeWidth="3"
              opacity={sunburstOpacity}
            />
          </svg>

          {outcome === 'victory' && (
            <svg viewBox="0 0 96 96" className="relative z-10 h-24 w-24" aria-hidden="true">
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
            <svg viewBox="0 0 96 96" className="relative z-10 h-24 w-24" aria-hidden="true">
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
            <svg viewBox="0 0 96 96" className="relative z-10 h-24 w-24" aria-hidden="true">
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

        {/* Delta callout */}
        <p className="mb-4 text-center font-black text-lg text-[#2C1A0E] tracking-tight">{deltaText}</p>

        {/* Compact Comic HUD Stat Row */}
        <div className="mb-5 grid w-full grid-cols-3 gap-2.5">
          <div className="sap-hud-badge flex flex-col items-center rounded-2xl py-2 px-2">
            <span className="text-[11px] font-bold text-[#5C5346]">回合</span>
            <span className="sap-stroke-sm text-white text-2xl font-black tabular-nums">{roundNumber}</span>
          </div>
          <div className="sap-hud-badge flex flex-col items-center rounded-2xl py-2 px-2">
            <span className="text-[11px] font-bold text-[#5C5346]">胜场奖杯</span>
            <span className="sap-stroke-sm text-[#FFD23F] text-2xl font-black tabular-nums">
              {winsAfter}/{maxWins}
            </span>
          </div>
          <div className="sap-hud-badge flex flex-col items-center rounded-2xl py-2 px-2">
            <span className="text-[11px] font-bold text-[#5C5346]">剩余生命</span>
            <span className="sap-stroke-sm text-[#FF5757] text-2xl font-black tabular-nums">{heartsAfter}</span>
          </div>
        </div>

        {/* Outcome Switcher when inspecting Settlement page directly (hidden in Clean Canvas Mode!) */}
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
                className={`rounded-xl border-[2.5px] border-[#111111] px-3 py-1 text-xs font-black transition-transform active:scale-95 whitespace-nowrap ${
                  outcome === opt.id
                    ? 'bg-[#FF7913] text-white'
                    : 'bg-[#ECECEC] text-[#222222] hover:bg-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}

        {/* Primary Action CTA Row */}
        <div className="flex w-full items-center justify-center gap-3">
          {onReplay && (
            <button
              type="button"
              onClick={onReplay}
              className={`flex h-14 items-center justify-center gap-2 rounded-2xl border-[3.5px] border-[#111111] bg-[#ECECEC] px-5 font-black text-[#111111] ${replayShadow} transition-transform hover:scale-[1.02] active:scale-[0.98] whitespace-nowrap`}
            >
              <RotateCcw className="h-5 w-5 stroke-[2.8]" />
              重播
            </button>
          )}
          <button
            type="button"
            onClick={onContinue}
            className="sap-orange-btn flex h-14 flex-1 items-center justify-center rounded-2xl px-8 whitespace-nowrap"
          >
            <span className="sap-stroke-md text-white text-2xl font-black tracking-wider">继续</span>
          </button>
        </div>
      </div>
    </div>
  );
};
