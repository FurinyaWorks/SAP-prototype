import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FastForward, Menu, RotateCcw } from 'lucide-react';
import { BATTLE_SCRIPTS } from '../battle/scripts';
import { compileBattleTimeline, evaluateBattleFrame } from '../battle/timelineEngine';
import { BattleScriptId, GOLDEN_PALETTE, PaceConfig } from '../spec/goldenSpec';
import { MeadowBackdrop } from './MeadowBackdrop';
import { EquipSticker, LevelPips, PetSprite, StatBadges } from './PetSprite';
import { SettlementOverlay } from './SettlementOverlay';
import { sfx } from '../audio/sfx';

interface BattleScreenProps {
  scriptId: BattleScriptId;
  onSelectScript: (id: BattleScriptId) => void;
  config: PaceConfig;
  replayNonce: number;
  onReplay: () => void;
  onCycleSpeed: () => void;
  onContinueAfterBattle: () => void;
  onReturnHome: () => void;
  showGuides: boolean;
  isCompactViewport?: boolean;
}

export const BattleScreen: React.FC<BattleScreenProps> = ({
  scriptId,
  onSelectScript,
  config,
  replayNonce,
  onReplay,
  onCycleSpeed,
  onContinueAfterBattle,
  onReturnHome,
  showGuides,
  isCompactViewport = false,
}) => {
  const script = BATTLE_SCRIPTS[scriptId];
  const timeline = useMemo(() => compileBattleTimeline(script, config), [script, config]);

  const [timeMs, setTimeMs] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);

  const speedRef = useRef(config.speedMultiplier);
  speedRef.current = config.speedMultiplier;

  const firedSfxRef = useRef<Set<string>>(new Set());
  const elapsedRef = useRef(0);
  const lastTsRef = useRef<number | null>(null);

  // Reset timeline whenever script, config timing, or replayNonce changes
  useEffect(() => {
    elapsedRef.current = 0;
    lastTsRef.current = null;
    firedSfxRef.current.clear();
    setTimeMs(0);

    let rafId = 0;
    const tick = (now: number) => {
      if (lastTsRef.current === null) {
        lastTsRef.current = now;
      }
      const rawDt = Math.min(50, now - lastTsRef.current); // Clamped dt <= 50ms
      lastTsRef.current = now;

      const prevMs = elapsedRef.current;
      const nextMs = Math.min(timeline.totalDurationMs, prevMs + rawDt * speedRef.current);
      elapsedRef.current = nextMs;

      // Trigger frame-accurate SFX cues once each
      for (const cue of timeline.sfxCues) {
        if (!firedSfxRef.current.has(cue.id) && nextMs >= cue.atMs) {
          firedSfxRef.current.add(cue.id);
          sfx.play(cue.sfx);
        }
      }

      setTimeMs(nextMs);

      if (nextMs < timeline.totalDurationMs) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [timeline, replayNonce]);

  const frame = useMemo(() => evaluateBattleFrame(timeline, timeMs), [timeline, timeMs]);

  const scaleFactor = isCompactViewport ? 0.56 : 1;
  const petPx = Math.round(114 * config.petScale * scaleFactor);
  const badgeScale = config.badgeScale * (isCompactViewport ? 0.62 : 1.04);

  return (
    <div
      className="relative h-full w-full overflow-hidden select-none"
      data-battle-act={frame.actLabel}
      data-battle-script={scriptId}
    >
      {/* Shakeable Battle World Container */}
      <div
        className="absolute inset-0"
        style={{
          transform: `translate(${frame.screenShakeX.toFixed(1)}px, ${frame.screenShakeY.toFixed(1)}px)`,
        }}
      >
        {/* Single Unified Ochre Dirt Battle Track (NO green/brown split screen!) */}
        <MeadowBackdrop variant="battle" showGuides={showGuides} />

        {/* Active Skill Showcase Banner (ONLY appears during Act 2A skills / summon chains) */}
        {frame.bannerText && (
          <div className="animate-sap-pop pointer-events-none absolute left-1/2 top-[22%] z-20 -translate-x-1/2 rounded-2xl border-[3.5px] border-[#111111] bg-[#FFB81C] px-5 py-1.5 shadow-[0_0_0_3px_#FFFFFF,0_4px_0_rgba(17,17,17,0.25)]">
            <span className="sap-stroke-sm text-white text-lg sm:text-xl font-black tracking-wide whitespace-nowrap">
              {frame.bannerText}
            </span>
          </div>
        )}

        {/* Actors Layer (Full 5v5 Lineup with Two-Digit Stats) */}
        {frame.actors.map((actor) => (
          <div
            key={actor.id}
            className="pointer-events-none absolute z-10 flex flex-col items-center"
            style={{
              left: `${actor.x * 100}%`,
              top: `${actor.y * 100}%`,
              opacity: actor.opacity,
              transform: `translate(-50%, -62%) rotate(${actor.rotationDeg.toFixed(1)}deg) scale(${actor.scaleX.toFixed(
                3
              )}, ${actor.scaleY.toFixed(3)})`,
            }}
          >
            {/* Subtle highlight ring during skill showcase (pure border, zero blur) */}
            {actor.highlighted && (
              <div className="absolute -inset-2 rounded-full border-[4px] border-[#FFE234]" />
            )}

            {/* Lvl Badge + Held Equip directly above pet */}
            <div className="mb-[-6px] flex items-end gap-1 z-20">
              {actor.side === 'left' ? (
                <>
                  <LevelPips level={actor.level} exp={actor.exp} scale={badgeScale * 0.88} />
                  {actor.equip !== 'none' && <EquipSticker equip={actor.equip} scale={badgeScale * 0.88} />}
                </>
              ) : (
                <>
                  {actor.equip !== 'none' && <EquipSticker equip={actor.equip} scale={badgeScale * 0.88} />}
                  <LevelPips level={actor.level} exp={actor.exp} scale={badgeScale * 0.88} />
                </>
              )}
            </div>

            {/* Crisp Sticker Animal Sprite */}
            <PetSprite
              species={actor.species}
              facing={actor.side === 'left' ? 'right' : 'left'}
              size={petPx}
              hitFlash={actor.hitFlash > 0.2}
            />

            {/* Chunky Attack Shield + Health Heart Badges */}
            <div className="-mt-3 z-20">
              <StatBadges atk={actor.atk} hp={actor.hp} scale={badgeScale} />
            </div>
          </div>
        ))}

        {/* Projectiles (Mosquito Dart / Golden Buff Star) */}
        {frame.projectiles.map((pr) => (
          <div
            key={pr.id}
            className="pointer-events-none absolute z-20"
            style={{
              left: `${pr.x * 100}%`,
              top: `${pr.y * 100}%`,
              opacity: pr.opacity,
              transform: `translate(-50%, -50%) rotate(${pr.rotationDeg.toFixed(1)}deg)`,
            }}
          >
            {pr.style === 'dart' ? (
              <svg width="42" height="18" viewBox="0 0 42 18" aria-hidden="true">
                <polygon points="2,9 14,3 38,9 14,15" fill="#FF3B30" stroke="#111111" strokeWidth="2.8" />
                <circle cx="14" cy="9" r="3" fill="#FFF3B0" />
              </svg>
            ) : (
              <svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true">
                <polygon
                  points="18,2 22,13 34,13 24,20 28,32 18,25 8,32 12,20 2,13 14,13"
                  fill="#FFE234"
                  stroke="#111111"
                  strokeWidth="2.8"
                />
              </svg>
            )}
          </div>
        ))}

        {/* Impact Starbursts (Sharp 8-Point Comic Polygons) */}
        {frame.starbursts.map((sb) => (
          <div
            key={sb.id}
            className="pointer-events-none absolute z-20"
            style={{
              left: `${sb.x * 100}%`,
              top: `${sb.y * 100}%`,
              opacity: sb.opacity,
              transform: `translate(-50%, -50%) rotate(${sb.rotationDeg.toFixed(1)}deg) scale(${sb.scale.toFixed(2)})`,
            }}
          >
            <svg width="104" height="104" viewBox="0 0 104 104" aria-hidden="true">
              <polygon
                points="52,4 63,31 92,18 76,43 102,56 73,65 86,92 58,77 48,102 38,75 10,88 26,62 2,48 30,39 18,12 45,27"
                fill={sb.heavy ? GOLDEN_PALETTE.starburstYellow : '#FFF07C'}
                stroke="#111111"
                strokeWidth="3.5"
                strokeLinejoin="round"
              />
              <polygon
                points="52,20 60,40 80,32 68,49 84,58 64,63 70,82 54,70 46,84 40,66 22,74 34,56 18,46 38,41 30,24 46,35"
                fill={GOLDEN_PALETTE.starburstOrange}
                opacity="0.85"
              />
            </svg>
          </div>
        ))}

        {/* HUGE Crimson Red Black-Stroked Damage Popups & Green Buff Popups */}
        {frame.popups.map((p) => {
          const popScale = p.progress < 0.22 ? 0.65 + (p.progress / 0.22) * 0.55 : 1.15 - p.progress * 0.15;
          const popOpacity = p.progress > 0.78 ? 1 - (p.progress - 0.78) / 0.22 : 1;
          return (
            <div
              key={p.id}
              className="pointer-events-none absolute z-30 whitespace-nowrap"
              style={{
                left: `${p.x * 100}%`,
                top: `${p.y * 100}%`,
                opacity: popOpacity,
                transform: `translate(-50%, -50%) scale(${(popScale * badgeScale).toFixed(2)})`,
              }}
            >
              <span
                className="sap-stroke-dmg font-black tabular-nums leading-none"
                style={{
                  fontSize: p.kind === 'damage' ? (isCompactViewport ? '38px' : '54px') : isCompactViewport ? '24px' : '32px',
                  color: p.kind === 'damage' ? GOLDEN_PALETTE.damageRed : GOLDEN_PALETTE.buffGreen,
                }}
              >
                {p.text}
              </span>
            </div>
          );
        })}
      </div>

      {/* ULTRA-MINIMAL BATTLE HUD (95% Viewport Open for Combat!) */}
      {/* Top-Center: Translucent Fast-Forward / Speed Toggle Button (strictly matching Steam screenshot) */}
      <button
        type="button"
        onClick={() => {
          sfx.play('click');
          onCycleSpeed();
        }}
        aria-label={`快进倍速 当前 ${config.speedMultiplier}x`}
        className="absolute left-1/2 top-[2.5%] z-20 flex -translate-x-1/2 flex-col items-center justify-center rounded-[12px] px-4 py-2 text-white transition-transform hover:scale-105 active:scale-95"
        style={{ backgroundColor: GOLDEN_PALETTE.battleFastForwardBg }}
      >
        <span className="text-xs sm:text-sm font-black tracking-wide leading-none mb-1">
          {config.speedMultiplier === 1 ? '快进' : `${config.speedMultiplier}x 速`}
        </span>
        <FastForward className="h-6 w-6 sm:h-7 sm:w-7 fill-white/85 text-white/95" />
      </button>

      {/* Top-Right: Single Orange Black-Border Menu Button */}
      <button
        type="button"
        aria-label="战斗菜单"
        onClick={() => {
          sfx.play('click');
          setMenuOpen((v) => !v);
        }}
        className="sap-icon-btn absolute right-[1.8%] top-[2.6%] z-20 flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-[13px] text-[#111111]"
      >
        <Menu className="h-6 w-6 stroke-[3]" />
      </button>

      {/* Compact Dropdown Menu when Top-Right Orange Menu is clicked */}
      {menuOpen && (
        <div className="animate-sap-pop absolute right-[1.8%] top-[13%] z-30 flex w-56 flex-col gap-2 rounded-2xl border-[3.5px] border-[#111111] bg-[#FFF8E7] p-3 shadow-[0_0_0_3px_#FFFFFF]">
          <div className="text-xs font-black text-[#5A4632]">切换战斗剧本</div>
          {(['standard', 'skills_chain', 'mutual_draw'] as const).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                sfx.play('click');
                onSelectScript(id);
                setMenuOpen(false);
              }}
              className={`rounded-xl border-[2.5px] border-[#111111] px-3 py-1.5 text-left text-xs font-black ${
                scriptId === id ? 'bg-[#FF7913] text-white' : 'bg-[#ECECEC] text-[#111111] hover:bg-white'
              }`}
            >
              {BATTLE_SCRIPTS[id].shortLabel}
            </button>
          ))}
          <div className="my-0.5 h-[2px] bg-[#E2D6BE]" />
          <button
            type="button"
            onClick={() => {
              sfx.play('click');
              setMenuOpen(false);
              onReplay();
            }}
            className="flex items-center justify-center gap-1.5 rounded-xl border-[2.5px] border-[#111111] bg-[#46A826] py-1.5 text-xs font-black text-white"
          >
            <RotateCcw className="h-3.5 w-3.5 stroke-[3]" />
            重播当前剧本
          </button>
          <button
            type="button"
            onClick={() => {
              sfx.play('click');
              setMenuOpen(false);
              onReturnHome();
            }}
            className="rounded-xl border-[2.5px] border-[#111111] bg-[#ECECEC] py-1.5 text-xs font-black text-[#111111]"
          >
            返回首页
          </button>
        </div>
      )}

      {/* Bottom Corners ONLY: Lightweight Player Nameplates */}
      <div
        className="pointer-events-none absolute bottom-[2.4%] left-[1.6%] z-20 rounded-md px-2.5 py-1"
        style={{ backgroundColor: GOLDEN_PALETTE.battleNameplateBg }}
      >
        <span className="text-xs sm:text-sm font-black tracking-wide text-white">{script.leftPlayerName}</span>
      </div>
      <div
        className="pointer-events-none absolute bottom-[2.4%] right-[1.6%] z-20 rounded-md px-2.5 py-1"
        style={{ backgroundColor: GOLDEN_PALETTE.battleNameplateBg }}
      >
        <span className="text-xs sm:text-sm font-black tracking-wide text-white">{script.rightPlayerName}</span>
      </div>

      {/* Synchronized Settlement Overlay after End Freeze Hold */}
      {frame.showSettlement && (
        <SettlementOverlay
          outcome={frame.outcome}
          roundNumber={script.roundNumber}
          winsBefore={script.winsBefore}
          heartsBefore={script.heartsBefore}
          onContinue={onContinueAfterBattle}
          onReplay={() => {
            sfx.play('click');
            onReplay();
          }}
        />
      )}
    </div>
  );
};
