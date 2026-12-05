import React, { useState } from 'react';
import { BookOpen, Settings, Swords, Trophy } from 'lucide-react';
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
  const [modal, setModal] = useState<'none' | 'almanac' | 'settings'>('none');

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

      {/* Exact DESIGN_METRICS.home Title Emblem (zero flex drift vs Golden Spec!) */}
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

      {/* Exact DESIGN_METRICS.home Primary Mode Buttons (Arena + Solo Room + Almanac + Settings) */}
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
        <div className="flex items-baseline gap-2.5">
          <span className="sap-stroke-md text-white text-2xl font-black">单人竞技场</span>
          <span className="rounded-md bg-[#7A3006]/85 px-1.5 py-0.5 text-xs font-black text-[#FFE9B0]">10 胜</span>
        </div>
        <Swords className="h-7 w-7 text-[#5A2404] stroke-[2.8] shrink-0" />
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
        <div className="flex items-baseline gap-2.5">
          <span className="sap-stroke-md text-white text-[22px] font-black">本地八席吃鸡</span>
          <span className="rounded-md bg-[#7A3006]/85 px-1.5 py-0.5 text-xs font-black text-[#FFE9B0]">1+7 AI</span>
        </div>
        <Trophy className="h-6 w-6 text-[#5A2404] stroke-[2.8] shrink-0" />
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
        <BookOpen className="h-5 w-5 text-[#5A2404] stroke-[2.8] shrink-0" />
        <span className="sap-stroke-md text-white text-xl font-black">图鉴</span>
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
        <Settings className="h-5 w-5 text-[#5A2404] stroke-[2.8] shrink-0" />
        <span className="sap-stroke-md text-white text-xl font-black">设置</span>
      </button>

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
