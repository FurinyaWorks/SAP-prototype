import React, { useState } from 'react';
import { BookOpen, Settings, Swords, Trophy, Volume2, VolumeX, X } from 'lucide-react';
import { ALMANAC_LIST } from '../data/animals';
import { DESIGN_METRICS, PreviewMode } from '../spec/goldenSpec';
import { MeadowBackdrop } from './MeadowBackdrop';
import { PetSprite, StatBadges, TierDie } from './PetSprite';
import { sfx } from '../audio/sfx';

interface HomeScreenProps {
  previewMode: PreviewMode;
  speedMultiplier: 1 | 2 | 3;
  showGuides: boolean;
  onToggleGuides: () => void;
  onChangeSpeed: (speed: 1 | 2 | 3) => void;
  onStartArena: () => void;
  onStartTournament: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  previewMode,
  speedMultiplier,
  showGuides,
  onToggleGuides,
  onChangeSpeed,
  onStartArena,
  onStartTournament,
}) => {
  const [modal, setModal] = useState<'none' | 'almanac' | 'settings'>('none');
  const [muted, setMuted] = useState(sfx.getMuted());
  const [volume, setVolume] = useState(Math.round(sfx.getVolume() * 100));

  const isNative = previewMode === 'native';
  const paradePx = DESIGN_METRICS.home.paradePetPx;

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    sfx.setMuted(next);
    if (!next) sfx.play('click');
  };

  const handleVolumeChange = (val: number) => {
    setVolume(val);
    sfx.setVolume(val / 100);
    if (val > 0 && muted) {
      setMuted(false);
      sfx.setMuted(false);
    }
  };

  const modalCardShadow = isNative
    ? 'shadow-[0_10px_0_rgba(17,17,17,0.28)]'
    : 'shadow-[0_0_0_4px_#FFFFFF,0_12px_0_rgba(17,17,17,0.28)]';

  return (
    <div className="relative h-full w-full overflow-hidden select-none">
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

      {/* Main Centered Title Emblem + Unified Bright-Orange Menu Stack */}
      <div className="relative z-20 flex h-full flex-col items-center justify-between px-4 py-[6%]">
        {/* Bespoke Inline SVG Cartoon Title Emblem anchored cleanly in upper sky negative space */}
        <div className="flex w-full justify-center">
          <svg
            viewBox="0 0 640 175"
            className="w-[640px] max-h-[190px] h-auto overflow-visible"
            role="img"
            aria-label="小动物自走棋"
          >
            {/* Golden wooden ribbon behind title (primitive rectangle in native mode, arched ribbon in design mode) */}
            {isNative ? (
              <rect
                x="76"
                y="124"
                width="488"
                height="38"
                rx="10"
                fill="#DE8937"
                stroke="#111111"
                strokeWidth="5"
              />
            ) : (
              <path
                d="M68 122 Q320 148 572 122 L554 158 Q320 180 86 158 Z"
                fill="#DE8937"
                stroke="#111111"
                strokeWidth="5"
                strokeLinejoin="round"
              />
            )}
            <text
              x="320"
              y="150"
              textAnchor="middle"
              fill="#FFF8DC"
              stroke="#111111"
              strokeWidth="4.5"
              paintOrder="stroke fill"
              fontSize="23"
              fontWeight="900"
              fontFamily="var(--font-display)"
              letterSpacing="2"
            >
              SUPER AUTO PETS · 千星奇域
            </text>

            {/* Thick white sticker halo only in Design Preview (disabled in Native Constraints Preview) */}
            {!isNative && (
              <text
                x="320"
                y="102"
                textAnchor="middle"
                fill="#FFFFFF"
                stroke="#FFFFFF"
                strokeWidth="24"
                strokeLinejoin="round"
                paintOrder="stroke fill"
                fontSize="82"
                fontWeight="900"
                fontFamily="var(--font-display)"
              >
                小动物自走棋
              </text>
            )}
            {/* Main vibrant golden-orange comic title */}
            <text
              x="320"
              y="102"
              textAnchor="middle"
              fill="#FFBF24"
              stroke="#111111"
              strokeWidth="13"
              strokeLinejoin="round"
              paintOrder="stroke fill"
              fontSize="82"
              fontWeight="900"
              fontFamily="var(--font-display)"
            >
              小动物自走棋
            </text>
          </svg>
        </div>

        {/* Clean Stack of Unified Bright-Orange Thick-Black-Border Primary Buttons */}
        <div className="mb-8 flex w-[332px] flex-col gap-3.5">
          <button
            type="button"
            data-start="true"
            onClick={() => {
              sfx.play('click');
              onStartArena();
            }}
            className="sap-orange-btn flex h-[59px] w-full items-center justify-between rounded-[18px] px-6 whitespace-nowrap"
          >
            <span className="sap-stroke-md text-white text-2xl font-black tracking-wide">单人竞技场</span>
            <Swords className="h-7 w-7 text-[#5A2404] stroke-[2.8] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => {
              sfx.play('click');
              onStartTournament();
            }}
            className="sap-orange-btn flex h-[55px] w-full items-center justify-between rounded-[18px] px-6 whitespace-nowrap"
          >
            <span className="sap-stroke-md text-white text-[21px] font-black tracking-wide">1+7 AI 淘汰赛</span>
            <Trophy className="h-6 w-6 text-[#5A2404] stroke-[2.8] shrink-0" />
          </button>

          <div className="grid grid-cols-2 gap-3.5">
            <button
              type="button"
              onClick={() => {
                sfx.play('click');
                setModal('almanac');
              }}
              className="sap-orange-btn flex h-[52px] items-center justify-center gap-2 rounded-[18px] px-4 whitespace-nowrap"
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
              className="sap-orange-btn flex h-[52px] items-center justify-center gap-2 rounded-[18px] px-4 whitespace-nowrap"
            >
              <Settings className="h-5 w-5 text-[#5A2404] stroke-[2.8] shrink-0" />
              <span className="sap-stroke-md text-white text-xl font-black">设置</span>
            </button>
          </div>
        </div>
      </div>

      {/* Light Storybook Almanac Modal (entry preserved; full Almanac deferred to Pass 2) */}
      {modal === 'almanac' && (
        <div
          className="absolute inset-0 z-40 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(20, 48, 22, 0.42)' }}
          role="dialog"
          aria-modal="true"
          aria-label="动物图鉴"
        >
          <div
            className={`animate-sap-pop flex max-h-[84%] w-full max-w-[740px] flex-col rounded-[26px] border-[4px] border-[#111111] bg-[#FFF8E7] ${modalCardShadow}`}
          >
            <div className="flex items-center justify-between border-b-[3px] border-[#111111] bg-[#FF9E2C] px-5 py-3 rounded-t-[22px]">
              <h2 className="sap-stroke-md text-white text-2xl font-black">乌龟包代表动物图鉴（Pass 2 完整版入口）</h2>
              <button
                type="button"
                aria-label="关闭图鉴"
                onClick={() => setModal('none')}
                className="flex h-9 w-9 items-center justify-center rounded-xl border-[3px] border-[#111111] bg-[#ECECEC] text-[#111111] hover:bg-white"
              >
                <X className="h-5 w-5 stroke-[3]" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-3 overflow-y-auto p-4">
              {ALMANAC_LIST.map((animal) => (
                <div
                  key={animal.id}
                  className="flex flex-col items-center rounded-2xl border-[3px] border-[#111111] bg-[#F5ECD7] p-3 text-center"
                >
                  <div className="flex w-full items-center justify-between mb-1">
                    <TierDie tier={animal.tier} scale={0.78} previewMode={previewMode} />
                    <span className="font-black text-sm text-[#2C1A0E]">{animal.name}</span>
                  </div>
                  <PetSprite species={animal.id} size={66} previewMode={previewMode} />
                  <div className="my-1">
                    <StatBadges atk={animal.baseAtk} hp={animal.baseHp} scale={0.78} previewMode={previewMode} />
                  </div>
                  <p className="text-[11px] leading-snug text-[#4B3A29] font-medium">{animal.abilityDesc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Light Storybook Settings Modal */}
      {modal === 'settings' && (
        <div
          className="absolute inset-0 z-40 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(20, 48, 22, 0.42)' }}
          role="dialog"
          aria-modal="true"
          aria-label="游戏设置"
        >
          <div
            className={`animate-sap-pop flex w-full max-w-[420px] flex-col rounded-[26px] border-[4px] border-[#111111] bg-[#FFF8E7] ${modalCardShadow}`}
          >
            <div className="flex items-center justify-between border-b-[3px] border-[#111111] bg-[#FF9E2C] px-5 py-3 rounded-t-[22px]">
              <h2 className="sap-stroke-md text-white text-2xl font-black">设置</h2>
              <button
                type="button"
                aria-label="关闭设置"
                onClick={() => setModal('none')}
                className="flex h-9 w-9 items-center justify-center rounded-xl border-[3px] border-[#111111] bg-[#ECECEC] text-[#111111] hover:bg-white"
              >
                <X className="h-5 w-5 stroke-[3]" />
              </button>
            </div>
            <div className="flex flex-col gap-4 p-5 text-[#2B1C0E]">
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-black text-sm">占位音效音量</span>
                  <button
                    type="button"
                    onClick={handleToggleMute}
                    className="flex items-center gap-1 rounded-lg border-2 border-[#111111] bg-[#ECECEC] px-2.5 py-1 text-xs font-bold"
                  >
                    {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                    {muted ? '已静音' : `${volume}%`}
                  </button>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={muted ? 0 : volume}
                  onChange={(e) => handleVolumeChange(Number(e.target.value))}
                  aria-label="音效音量"
                  className="tuning-slider"
                />
              </div>

              <div className="flex items-center justify-between">
                <span className="font-black text-sm">默认战斗倍速</span>
                <div className="flex items-center gap-1.5">
                  {([1, 2, 3] as const).map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => {
                        sfx.play('click');
                        onChangeSpeed(sp);
                      }}
                      className={`rounded-xl border-[2.5px] border-[#111111] px-3 py-1 text-sm font-black ${
                        speedMultiplier === sp ? 'bg-[#FF7913] text-white' : 'bg-[#ECECEC] text-[#222222]'
                      }`}
                    >
                      {sp}x
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="font-black text-sm">显示构图参考线</span>
                <button
                  type="button"
                  onClick={() => {
                    sfx.play('click');
                    onToggleGuides();
                  }}
                  className={`rounded-xl border-[2.5px] border-[#111111] px-3.5 py-1 text-sm font-black ${
                    showGuides ? 'bg-[#4AA828] text-white' : 'bg-[#ECECEC] text-[#222222]'
                  }`}
                >
                  {showGuides ? '开启' : '关闭'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
