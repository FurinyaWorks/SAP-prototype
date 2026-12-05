import React from 'react';
import { Crown, Home, RotateCcw, Sparkles } from 'lucide-react';
import { DESIGN_METRICS, FinaleStateId, PreviewMode, quantizeNativeAlpha } from '../spec/goldenSpec';
import { TeamPet } from '../shop/shopLogic';
import { LevelPips, PetSprite, StatBadges } from './PetSprite';
import { sfx } from '../audio/sfx';

interface FinaleSettlementOverlayProps {
  finaleState: FinaleStateId;
  teamName: string;
  finalTeam: Array<TeamPet | null>;
  turnCount: number;
  previewMode: PreviewMode;
  cleanCanvas: boolean;
  onPlayAgain: () => void;
  onReplayFinalBattle: () => void;
  onReturnHome: () => void;
  onSelectFinaleState?: (state: FinaleStateId) => void;
}

const FINALE_CONFIG: Record<
  FinaleStateId,
  {
    title: string;
    subtitle: string;
    isTriumph: boolean;
    bannerBg: string;
    accentBg: string;
    metricA: { label: string; value: string };
    metricB: { label: string; value: string };
    metricC: { label: string; value: string };
  }
> = {
  arena_victory: {
    title: '竞技场十胜通关！',
    subtitle: '你已集齐 10 座奖杯，荣登草原殿堂',
    isTriumph: true,
    bannerBg: '#FFB81C',
    accentBg: '#FFE478',
    metricA: { label: '模式', value: '单人竞技场' },
    metricB: { label: '最终奖杯', value: '10 / 10' },
    metricC: { label: '剩余生命', value: '4' },
  },
  arena_defeat: {
    title: '本局竞技场止步',
    subtitle: '生命归零，整装后再来一局！',
    isTriumph: false,
    bannerBg: '#D94343',
    accentBg: '#FF8A8A',
    metricA: { label: '模式', value: '单人竞技场' },
    metricB: { label: '最终奖杯', value: '7 / 10' },
    metricC: { label: '剩余生命', value: '0' },
  },
  solo_champion: {
    title: '八席吃鸡大满贯！',
    subtitle: '力克全部 7 位 AI 对手，夺得全场 #1 冠军！',
    isTriumph: true,
    bannerBg: '#FFB81C',
    accentBg: '#FFE478',
    metricA: { label: '最终排名', value: '#1 / 8' },
    metricB: { label: '模式', value: '本地八席吃鸡' },
    metricC: { label: '剩余生命', value: '3' },
  },
  solo_eliminated: {
    title: '八席淘汰止步 #3',
    subtitle: '表现亮眼！再调配一套阵容冲击冠军吧',
    isTriumph: false,
    bannerBg: '#D94343',
    accentBg: '#FF8A8A',
    metricA: { label: '最终排名', value: '#3 / 8' },
    metricB: { label: '状态', value: '已淘汰' },
    metricC: { label: '胜场', value: '6' },
  },
};

/**
 * Full-Run Finale Settlement Overlay (PRODUCT_TARGET).
 * Explicitly distinct from round settlement: much higher visual celebration for 10-win / #1 champion,
 * displays final 5-pet lineup, primary CTA is "再来一局" (NEVER "下一轮"), plus "回看终局" & "返回大厅".
 */
export const FinaleSettlementOverlay: React.FC<FinaleSettlementOverlayProps> = ({
  finaleState,
  teamName,
  finalTeam,
  turnCount,
  previewMode,
  cleanCanvas,
  onPlayAgain,
  onReplayFinalBattle,
  onReturnHome,
  onSelectFinaleState,
}) => {
  const cfg = FINALE_CONFIG[finaleState];
  const isNative = previewMode === 'native';
  const cardW = Math.round(DESIGN_METRICS.finale.card.nw * 1280);
  const cardShadow = isNative
    ? 'shadow-[0_14px_0_rgba(17,17,17,0.36)]'
    : 'shadow-[0_0_0_5px_#FFFFFF,0_16px_0_rgba(17,17,17,0.36)]';
  const sunburstAlpha = isNative ? quantizeNativeAlpha(0.75) : 0.75;

  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(14, 30, 16, 0.56)' }}
      role="dialog"
      aria-modal="true"
      aria-label={`整局终局结算：${cfg.title}`}
      data-finale-state={finaleState}
    >
      <div
        className={`sap-cream-panel animate-sap-pop relative flex flex-col items-center rounded-[30px] border-[4.5px] border-[#111111] px-7 pb-6 pt-11 ${cardShadow}`}
        style={{ width: `${cardW}px` }}
      >
        {/* Grand Top Banner Ribbon */}
        <div
          className="absolute -top-9 flex items-center gap-3 rounded-[20px] border-[4px] border-[#111111] px-9 py-2.5 shadow-[0_5px_0_rgba(17,17,17,0.3)]"
          style={{ backgroundColor: cfg.bannerBg }}
        >
          {cfg.isTriumph && <Crown className="h-8 w-8 text-[#FFF8DC] stroke-[2.8]" />}
          <span className="sap-stroke-lg text-white text-4xl font-black tracking-wide leading-none">
            {cfg.title}
          </span>
          {cfg.isTriumph && <Sparkles className="h-7 w-7 text-[#FFF8DC] stroke-[2.6]" />}
        </div>

        {/* Triumph Radiant Emblem vs Defeat Crest */}
        <div className="mt-2 flex items-center gap-5">
          <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
            <svg viewBox="0 0 120 120" className="absolute inset-0 h-full w-full" aria-hidden="true">
              <polygon
                points="60,2 72,28 100,14 88,44 118,60 88,76 100,106 72,92 60,118 48,92 20,106 32,76 2,60 32,44 20,14 48,28"
                fill={cfg.accentBg}
                stroke="#111111"
                strokeWidth="3"
                opacity={sunburstAlpha}
              />
            </svg>
            {cfg.isTriumph ? (
              <svg viewBox="0 0 96 96" className="relative z-10 h-20 w-20" aria-hidden="true">
                <g stroke="#111111" strokeWidth="4" strokeLinejoin="round">
                  <path d="M24 24 C10 24, 10 48, 26 48" fill="none" stroke="#F4B41A" strokeWidth="7" />
                  <path d="M72 24 C86 24, 86 48, 70 48" fill="none" stroke="#F4B41A" strokeWidth="7" />
                  <path d="M24 16 H72 V42 C72 58, 60 65, 48 65 C36 65, 24 58, 24 42 Z" fill="#FFCA28" />
                  <polygon points="48,24 52,34 62,34 54,40 57,50 48,44 39,50 42,40 34,34 44,34" fill="#FFF8D2" strokeWidth="2.5" />
                  <rect x="43" y="65" width="10" height="11" fill="#E59E12" />
                  <rect x="28" y="76" width="40" height="10" rx="4" fill="#C47D0E" />
                </g>
              </svg>
            ) : (
              <svg viewBox="0 0 96 96" className="relative z-10 h-20 w-20" aria-hidden="true">
                <g stroke="#111111" strokeWidth="4" strokeLinejoin="round">
                  <path
                    d="M48 82 C36 72, 12 54, 12 34 C12 20, 23 12, 35 14 C41 15, 45 19, 48 24 C51 19, 55 15, 61 14 C73 12, 84 20, 84 34 C84 54, 60 72, 48 82 Z"
                    fill="#E53535"
                  />
                  <polyline points="48,24 41,38 53,48 44,62 49,78" fill="none" stroke="#111111" strokeWidth="4.5" strokeLinecap="round" />
                </g>
              </svg>
            )}
          </div>

          <div className="flex flex-col text-left">
            <div className="text-sm font-black text-[#6E4F2A]">战队：{teamName} · 第 {turnCount} 回合终局</div>
            <div className="mt-1 text-xl font-black text-[#26170B]">{cfg.subtitle}</div>
            <div className="mt-2.5 flex items-center gap-2.5">
              {[cfg.metricA, cfg.metricB, cfg.metricC].map((m) => (
                <div
                  key={m.label}
                  className="sap-hud-badge flex items-center gap-2 rounded-xl px-3 py-1"
                >
                  <span className="text-xs font-bold text-[#5C4E3C]">{m.label}</span>
                  <span className="text-sm font-black text-[#111111] tabular-nums">{m.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Final 5-Pet Lineup Showcase Strip */}
        <div className="mt-4 w-full rounded-2xl border-[3px] border-[#111111] bg-[#E8D9B5] px-4 py-3">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-xs font-black text-[#4B3217]">终局主力阵容纪念</span>
            <span className="text-xs font-bold text-[#6E5434]">龟包原型终局展示</span>
          </div>
          <div className="grid grid-cols-5 gap-2">
            {finalTeam.map((pet, idx) => (
              <div
                key={idx}
                className="flex flex-col items-center justify-center rounded-xl border-[2.5px] border-[#111111] bg-[#FFF9EA] py-2 px-1"
              >
                {pet ? (
                  <>
                    <div className="mb-[-4px]">
                      <LevelPips level={pet.level} exp={pet.exp} scale={0.72} />
                    </div>
                    <PetSprite species={pet.species} facing="right" size={72} previewMode={previewMode} />
                    <div className="-mt-2">
                      <StatBadges atk={pet.atk} hp={pet.hp} scale={0.72} previewMode={previewMode} />
                    </div>
                  </>
                ) : (
                  <span className="py-6 text-xs font-bold text-[#9C8B74]">空位</span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Prototype-only 4-state quick switcher (strictly hidden in Clean Canvas Mode) */}
        {!cleanCanvas && onSelectFinaleState && (
          <div className="mt-3 flex items-center gap-2">
            {(
              [
                { id: 'arena_victory', label: '竞技场 10 胜' },
                { id: 'arena_defeat', label: '竞技场 0 血' },
                { id: 'solo_champion', label: '八席 #1 吃鸡' },
                { id: 'solo_eliminated', label: '八席淘汰' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  sfx.play(opt.id === 'arena_victory' || opt.id === 'solo_champion' ? 'victory' : 'defeat');
                  onSelectFinaleState(opt.id);
                }}
                className={`rounded-xl border-[2.5px] border-[#111111] px-2.5 py-1 text-xs font-black transition-transform active:scale-95 ${
                  finaleState === opt.id ? 'bg-[#FF7C18] text-white' : 'bg-[#F4F4F1] text-[#111111] hover:bg-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}

        {/* Finale CTA Row: 回看终局 + 再来一局 (Primary) + 返回大厅 — NEVER "下一轮"! */}
        <div className="mt-5 flex w-full items-center justify-center gap-3.5">
          <button
            type="button"
            onClick={() => {
              sfx.play('click');
              onReplayFinalBattle();
            }}
            className="flex h-14 items-center justify-center gap-2 rounded-2xl border-[3.5px] border-[#111111] bg-[#F4F4F1] px-5 text-base font-black text-[#111111] shadow-[inset_0_-4px_0_#D2D2CC] transition-transform hover:scale-[1.02] active:scale-[0.98] whitespace-nowrap"
          >
            <RotateCcw className="h-5 w-5 stroke-[2.8]" />
            回看终局
          </button>

          <button
            type="button"
            data-testid="finale-play-again"
            onClick={() => {
              sfx.play('click');
              onPlayAgain();
            }}
            className="sap-orange-btn flex h-14 flex-1 items-center justify-center rounded-2xl px-8 whitespace-nowrap"
          >
            <span className="sap-stroke-md text-white text-2xl font-black tracking-wide">再来一局</span>
          </button>

          <button
            type="button"
            onClick={() => {
              sfx.play('click');
              onReturnHome();
            }}
            className="flex h-14 items-center justify-center gap-2 rounded-2xl border-[3.5px] border-[#111111] bg-[#F4F4F1] px-5 text-base font-black text-[#111111] shadow-[inset_0_-4px_0_#D2D2CC] transition-transform hover:scale-[1.02] active:scale-[0.98] whitespace-nowrap"
          >
            <Home className="h-5 w-5 stroke-[2.8]" />
            返回大厅
          </button>
        </div>
      </div>
    </div>
  );
};
