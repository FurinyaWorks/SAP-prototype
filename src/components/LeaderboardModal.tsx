import React from 'react';
import { Crown, Skull, X } from 'lucide-react';
import { PreviewMode } from '../spec/goldenSpec';
import { sfx } from '../audio/sfx';

interface LeaderboardModalProps {
  open: boolean;
  playerName: string;
  playerWins: number;
  playerHearts: number;
  previewMode: PreviewMode;
  onClose: () => void;
}

interface RoomSeatRow {
  rank: number;
  name: string;
  wins: number;
  hearts: number;
  isPlayer?: boolean;
  eliminated?: boolean;
}

/**
 * Fixed 8-seat local Solo Room (1 Human + 7 AI) Leaderboard Sample (UI_MOCK_ONLY data, PRODUCT_TARGET visual layout).
 */
export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  open,
  playerName,
  playerWins,
  playerHearts,
  previewMode,
  onClose,
}) => {
  if (!open) return null;

  const isNative = previewMode === 'native';
  const cardShadow = isNative
    ? 'shadow-[0_10px_0_rgba(17,17,17,0.3)]'
    : 'shadow-[0_0_0_4px_#FFFFFF,0_12px_0_rgba(17,17,17,0.3)]';

  const seats: RoomSeatRow[] = [
    { rank: 1, name: '草原大河马', wins: 8, hearts: 4 },
    { rank: 2, name: `${playerName}（你）`, wins: playerWins, hearts: playerHearts, isPlayer: true },
    { rank: 3, name: 'WUMENGJUN', wins: 6, hearts: 4 },
    { rank: 4, name: '黄金长颈鹿', wins: 6, hearts: 3 },
    { rank: 5, name: '暴走小蟋蟀', wins: 5, hearts: 2 },
    { rank: 6, name: '西瓜猛犸团', wins: 4, hearts: 1 },
    { rank: 7, name: '微风蓝鲸队', wins: 3, hearts: 0, eliminated: true },
    { rank: 8, name: '闪电绿头鸭', wins: 2, hearts: 0, eliminated: true },
  ];

  const aliveCount = seats.filter((s) => !s.eliminated).length;

  return (
    <div
      className="absolute inset-0 z-40 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(18, 42, 20, 0.44)' }}
      role="dialog"
      aria-modal="true"
      aria-label="本地八席吃鸡排行"
    >
      <div
        className={`sap-cream-panel animate-sap-pop flex w-[620px] flex-col rounded-[26px] border-[4px] border-[#111111] ${cardShadow}`}
      >
        <div className="flex items-center justify-between rounded-t-[22px] border-b-[3px] border-[#111111] bg-[#FF9E2C] px-5 py-3">
          <div className="flex items-center gap-2.5">
            <h2 className="sap-stroke-md text-white text-2xl font-black">八席房实时排行</h2>
            <span className="rounded-lg border-2 border-[#111111] bg-[#FFF8E8] px-2.5 py-0.5 text-xs font-black text-[#26170B]">
              存活 {aliveCount} / 8
            </span>
          </div>
          <button
            type="button"
            aria-label="关闭排行"
            onClick={() => {
              sfx.play('click');
              onClose();
            }}
            className="flex h-9 w-9 items-center justify-center rounded-xl border-[3px] border-[#111111] bg-[#F4F4F1] text-[#111111] hover:bg-white"
          >
            <X className="h-5 w-5 stroke-[3]" />
          </button>
        </div>

        <div className="flex flex-col gap-2 p-4">
          {seats.map((seat) => (
            <div
              key={seat.rank}
              className={`flex items-center justify-between rounded-2xl border-[3px] px-3.5 py-2 ${
                seat.isPlayer
                  ? 'border-[#FF7C18] bg-[#FFE7A8]'
                  : seat.eliminated
                  ? 'border-[#9B907D] bg-[#E8E2D4] opacity-75'
                  : 'border-[#111111] bg-[#F5ECD7]'
              }`}
            >
              {/* Left: Rank Badge + Name */}
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-xl border-[2.5px] border-[#111111] font-black tabular-nums ${
                    seat.rank === 1
                      ? 'bg-[#FFD23F] text-[#26170B]'
                      : seat.isPlayer
                      ? 'bg-[#FF7C18] text-white'
                      : seat.eliminated
                      ? 'bg-[#B9B2A6] text-[#4B443B]'
                      : 'bg-[#FFFDF7] text-[#26170B]'
                  }`}
                >
                  {seat.rank === 1 ? <Crown className="h-5 w-5 stroke-[2.6]" /> : `#${seat.rank}`}
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`text-base font-black ${
                      seat.eliminated ? 'line-through text-[#635B50]' : 'text-[#26170B]'
                    }`}
                  >
                    {seat.name}
                  </span>
                  {seat.isPlayer && (
                    <span className="rounded-md border-2 border-[#111111] bg-[#FF7C18] px-1.5 py-0.5 text-[11px] font-black text-white">
                      我方
                    </span>
                  )}
                </div>
              </div>

              {/* Right: Graphical Trophy + Heart / Eliminated */}
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1.5" aria-label={`胜场 ${seat.wins}`}>
                  <svg viewBox="0 0 34 34" className="h-6 w-6" aria-hidden="true">
                    <path
                      d="M9 6 H25 V15 C25 21, 21 23, 17 23 C13 23, 9 21, 9 15 Z"
                      fill="#F8C22A"
                      stroke="#111111"
                      strokeWidth="2.6"
                    />
                    <rect x="14.5" y="23" width="5" height="4" fill="#D49412" stroke="#111111" strokeWidth="2" />
                    <rect x="10.5" y="27" width="13" height="3.5" rx="1.5" fill="#B5750C" stroke="#111111" strokeWidth="2" />
                  </svg>
                  <span className="sap-stroke-num text-white text-xl font-black tabular-nums">{seat.wins}</span>
                </div>

                {seat.eliminated ? (
                  <div className="flex min-w-[74px] items-center justify-end gap-1 text-xs font-black text-[#6B5F52]">
                    <Skull className="h-4 w-4 stroke-[2.5]" />
                    已淘汰
                  </div>
                ) : (
                  <div className="flex min-w-[74px] items-center justify-end gap-1.5" aria-label={`生命 ${seat.hearts}`}>
                    <svg viewBox="0 0 34 32" className="h-6 w-6" aria-hidden="true">
                      <path
                        d="M17 29 C12 25, 3 19, 3 11 C3 6, 7.5 3, 12 4 C14.5 4.5, 16 6.2, 17 8 C18 6.2, 19.5 4.5, 22 4 C26.5 3, 31 6, 31 11 C31 19, 22 25, 17 29 Z"
                        fill="#E53535"
                        stroke="#111111"
                        strokeWidth="2.8"
                      />
                    </svg>
                    <span className="sap-stroke-num text-white text-xl font-black tabular-nums">{seat.hearts}</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
