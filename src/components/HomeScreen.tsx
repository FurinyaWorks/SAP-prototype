import React, { useState } from 'react';
import { BookOpen, LogOut, Settings, Swords, Trophy } from 'lucide-react';
import { DESIGN_METRICS, PreviewMode } from '../spec/goldenSpec';
import { MeadowBackdrop } from './MeadowBackdrop';
import { PetSprite } from './PetSprite';
import { AlmanacModal } from './AlmanacModal';
import { SettingsModal } from './SettingsModal';
import { sfx } from '../audio/sfx';

interface HomeScreenProps {
  previewMode: PreviewMode;
  speedMultiplier: 1 | 2 | 3;
  showGuides: boolean;
  onChangeSpeed: (speed: 1 | 2 | 3) => void;
  onStartArena: () => void;
  onStartSoloRoom: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  previewMode,
  speedMultiplier,
  showGuides,
  onChangeSpeed,
  onStartArena,
  onStartSoloRoom,
}) => {
  const [modal, setModal] = useState<'none' | 'almanac' | 'settings' | 'exit_confirm' | 'exit_confirmed'>('none');

  const isNative = previewMode === 'native';
  const m = DESIGN_METRICS.home;
  const paradePx = m.paradePetPx;

  const rectStyle = (r: { nx: number; ny: number; nw: number; nh: number }): React.CSSProperties => ({
    left: `${r.nx * 100}%`,
    top: `${r.ny * 100}%`,
    width: `${r.nw * 100}%`,
    height: `${r.nh * 100}%`,
    transform: 'translate(-50%, -50%)',
  });

  const modalShadow = isNative
    ? 'shadow-[0_10px_0_rgba(17,17,17,0.28)]'
    : 'shadow-[0_0_0_4px_#FFFFFF,0_12px_0_rgba(17,17,17,0.28)]';

  return (
    <div className="sap-stage-light relative h-full w-full overflow-hidden select-none">
      {/* Bright Storybook Meadow Panorama */}
      <MeadowBackdrop variant="home" previewMode={previewMode} showGuides={showGuides} />

      {/* Cute Idling Pets on the Meadow Dirt Path */}
      <div className="pointer-events-none absolute inset-x-0 bottom-[7.5%] z-10 flex items-end justify-between px-[5%]">
        <div className="flex items-end gap-5">
          <div className="animate-sap-idle" style={{ animationDelay: '0ms' }}>
            <PetSprite species="giraffe" facing="right" size={paradePx + 4} previewMode={previewMode} />
          </div>
          <div className="animate-sap-idle" style={{ animationDelay: '350ms' }}>
            <PetSprite species="whale" facing="right" size={paradePx - 2} previewMode={previewMode} />
          </div>
          <div className="animate-sap-idle" style={{ animationDelay: '700ms' }}>
            <PetSprite species="cricket" facing="right" size={paradePx - 6} previewMode={previewMode} />
          </div>
        </div>
        <div className="flex items-end gap-5">
          <div className="animate-sap-idle" style={{ animationDelay: '450ms' }}>
            <PetSprite species="parrot" facing="left" size={paradePx - 2} previewMode={previewMode} />
          </div>
          <div className="animate-sap-idle" style={{ animationDelay: '200ms' }}>
            <PetSprite species="penguin" facing="left" size={paradePx} previewMode={previewMode} />
          </div>
          <div className="animate-sap-idle" style={{ animationDelay: '600ms' }}>
            <PetSprite species="hippo" facing="left" size={paradePx + 4} previewMode={previewMode} />
          </div>
        </div>
      </div>

      {/* Exact DESIGN_METRICS.home Title Emblem (Preserves gold + black stroke main title!) */}
      <div className="absolute z-20 flex items-center justify-center" style={rectStyle(m.titleCenter)}>
        <svg
          viewBox="0 0 640 175"
          className="h-full w-full overflow-visible"
          role="img"
          aria-label="小动物自走棋"
        >
          {isNative ? (
            <rect
              x="128"
              y="124"
              width="384"
              height="38"
              rx="10"
              fill="#DE8937"
              stroke="#111111"
              strokeWidth="4.8"
            />
          ) : (
            <path
              d="M116 122 Q320 146 524 122 L508 158 Q320 178 132 158 Z"
              fill="#DE8937"
              stroke="#111111"
              strokeWidth="4.8"
              strokeLinejoin="round"
            />
          )}
          <text
            x="320"
            y="150"
            textAnchor="middle"
            fill="#FFF8DC"
            stroke="#111111"
            strokeWidth="4"
            paintOrder="stroke fill"
            fontSize="24"
            fontWeight="900"
            fontFamily="var(--font-display)"
            letterSpacing="3"
          >
            SUPER AUTO PETS
          </text>

          {!isNative && (
            <text
              x="320"
              y="102"
              textAnchor="middle"
              fill="#FFFFFF"
              stroke="#FFFFFF"
              strokeWidth="22"
              strokeLinejoin="round"
              paintOrder="stroke fill"
              fontSize="82"
              fontWeight="900"
              fontFamily="var(--font-display)"
              letterSpacing="3"
            >
              小动物自走棋
            </text>
          )}
          <text
            x="320"
            y="102"
            textAnchor="middle"
            fill="#FFBF24"
            stroke="#111111"
            strokeWidth="11"
            strokeLinejoin="round"
            paintOrder="stroke fill"
            fontSize="82"
            fontWeight="900"
            fontFamily="var(--font-display)"
            letterSpacing="3"
          >
            小动物自走棋
          </text>
        </svg>
      </div>

      {/* Exact DESIGN_METRICS.home Primary Mode Buttons (Unified #632708 bold labels on orange buttons) */}
      <button
        type="button"
        data-start="true"
        onClick={() => {
          sfx.play('click');
          onStartArena();
        }}
        style={rectStyle(m.btnArena)}
        className="sap-orange-btn absolute z-20 flex items-center justify-between rounded-[18px] px-6 whitespace-nowrap"
      >
        <div className="flex items-center gap-2.5">
          <span className="sap-orange-btn-label text-[24px] leading-none">单人竞技场</span>
          <span className="rounded-md bg-[#7A3006]/85 px-1.5 py-0.5 text-xs font-extrabold text-[#FFE9B0]">10 胜</span>
        </div>
        <Swords className="h-7 w-7 text-[#632708] stroke-[2.8] shrink-0" />
      </button>

      <button
        type="button"
        data-testid="btn-solo-room"
        onClick={() => {
          sfx.play('click');
          onStartSoloRoom();
        }}
        style={rectStyle(m.btnSoloRoom)}
        className="sap-orange-btn absolute z-20 flex items-center justify-between rounded-[18px] px-6 whitespace-nowrap"
      >
        <div className="flex items-center gap-2.5">
          <span className="sap-orange-btn-label text-[22px] leading-none">本地八席吃鸡</span>
          <span className="rounded-md bg-[#7A3006]/85 px-1.5 py-0.5 text-xs font-extrabold text-[#FFE9B0]">1+7 AI</span>
        </div>
        <Trophy className="h-6 w-6 text-[#632708] stroke-[2.8] shrink-0" />
      </button>

      <button
        type="button"
        onClick={() => {
          sfx.play('click');
          setModal('almanac');
        }}
        style={rectStyle(m.btnAlmanac)}
        className="sap-orange-btn absolute z-20 flex items-center justify-center gap-2 rounded-[18px] px-4 whitespace-nowrap"
      >
        <BookOpen className="h-5 w-5 text-[#632708] stroke-[2.8] shrink-0" />
        <span className="sap-orange-btn-label text-xl leading-none">图鉴</span>
      </button>

      <button
        type="button"
        onClick={() => {
          sfx.play('click');
          setModal('settings');
        }}
        style={rectStyle(m.btnSettings)}
        className="sap-orange-btn absolute z-20 flex items-center justify-center gap-2 rounded-[18px] px-4 whitespace-nowrap"
      >
        <Settings className="h-5 w-5 text-[#632708] stroke-[2.8] shrink-0" />
        <span className="sap-orange-btn-label text-xl leading-none">设置</span>
      </button>

      {/* Style-matched Secondary Exit Game Entry (DESIGN_METRICS.home.btnExit; UI_MOCK_ONLY confirm modal) */}
      <button
        type="button"
        data-testid="home-exit-btn"
        onClick={() => {
          sfx.play('click');
          setModal('exit_confirm');
        }}
        style={rectStyle(m.btnExit)}
        className="sap-secondary-btn absolute z-20 flex items-center justify-center gap-2 rounded-[16px] px-5 whitespace-nowrap"
      >
        <LogOut className="h-5 w-5 text-[#632708] stroke-[2.8] shrink-0" />
        <span className="sap-orange-btn-label text-[18px] leading-none">退出游戏</span>
      </button>

      {/* Touch-Safe (>= 48px) Secondary Exit Confirmation Modal (UI_MOCK_ONLY: never closes browser window) */}
      {(modal === 'exit_confirm' || modal === 'exit_confirmed') && (
        <div
          className="absolute inset-0 z-40 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(18, 42, 20, 0.38)' }}
          role="dialog"
          aria-modal="true"
          aria-label="退出游戏确认"
          data-testid="home-exit-modal"
          data-migration-tag="UI_MOCK_ONLY"
        >
          <div
            className={`sap-cream-panel animate-sap-pop flex w-[410px] flex-col items-center rounded-[26px] border-[4px] border-[#111111] p-6 text-center ${modalShadow}`}
          >
            {modal === 'exit_confirm' ? (
              <>
                <h2 className="text-2xl font-black text-[#26170B]">确认退出游戏？</h2>
                <p className="sap-caption mt-2 text-sm font-bold leading-relaxed text-[#5C452D]">
                  退出后将结束当前游玩会话。
                  <span className="mt-1 block text-xs text-[#8A6D4A]">
                    原型预览仅展示退出确认反馈，不会关闭浏览器窗口
                  </span>
                </p>
                <div className="mt-5 grid w-full grid-cols-2 gap-3">
                  <button
                    type="button"
                    data-testid="home-exit-cancel-btn"
                    onClick={() => {
                      sfx.play('click');
                      setModal('none');
                    }}
                    className="flex h-12 min-h-[48px] items-center justify-center rounded-2xl border-[3px] border-[#111111] bg-[#F4F4F1] text-base font-extrabold text-[#26170B] shadow-[inset_0_-3px_0_#D2D2CC] transition-transform hover:bg-white active:scale-95"
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    data-testid="home-exit-confirm-btn"
                    onClick={() => {
                      sfx.play('click');
                      setModal('exit_confirmed');
                    }}
                    className="flex h-12 min-h-[48px] items-center justify-center rounded-2xl border-[3px] border-[#111111] bg-[#E53535] text-base font-extrabold text-white shadow-[inset_0_-3px_0_#A81E1E] transition-transform hover:bg-[#ef4444] active:scale-95"
                  >
                    确认退出
                  </button>
                </div>
              </>
            ) : (
              <>
                <h2 className="text-2xl font-black text-[#26170B]">已确认退出游戏</h2>
                <p className="sap-caption mt-2 text-sm font-bold leading-relaxed text-[#5C452D]">
                  已收到退出指令（网页原型不关闭浏览器窗口，生产端将执行真实退出流程）。
                </p>
                <button
                  type="button"
                  data-testid="home-exit-return-btn"
                  onClick={() => {
                    sfx.play('click');
                    setModal('none');
                  }}
                  className="sap-orange-btn mt-5 flex h-12 min-h-[48px] w-full items-center justify-center rounded-2xl px-6"
                >
                  <span className="sap-orange-btn-label text-lg leading-none">返回主菜单</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Shared Steam-style Almanac & Minimal Official Settings */}
      <AlmanacModal open={modal === 'almanac'} previewMode={previewMode} onClose={() => setModal('none')} />
      <SettingsModal
        open={modal === 'settings'}
        speedMultiplier={speedMultiplier}
        previewMode={previewMode}
        onChangeSpeed={onChangeSpeed}
        onClose={() => setModal('none')}
      />
    </div>
  );
};
