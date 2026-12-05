import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FastForward, Menu, RotateCcw } from 'lucide-react';
import { BATTLE_SCRIPTS } from '../battle/scripts';
import { compileBattleTimeline, evaluateBattleFrame } from '../battle/timelineEngine';
import {
  BattleScriptId,
  DESIGN_METRICS,
  FpsSampleMode,
  GOLDEN_PALETTE,
  PaceConfig,
  PreviewMode,
  quantizeNativeAlpha,
  VisualScaleConfig,
} from '../spec/goldenSpec';
import { MeadowBackdrop } from './MeadowBackdrop';
import { EquipSticker, LevelPips, PetSprite, StatBadges } from './PetSprite';
import { SettlementOverlay } from './SettlementOverlay';
import { sfx, SfxKind } from '../audio/sfx';

interface BattleScreenProps {
  scriptId: BattleScriptId;
  onSelectScript: (id: BattleScriptId) => void;
  paceConfig: PaceConfig;
  visualScale: VisualScaleConfig;
  speedMultiplier: 1 | 2 | 3;
  fpsMode: FpsSampleMode;
  previewMode: PreviewMode;
  showSkillBanner: boolean;
  cleanCanvas: boolean;
  replayNonce: number;
  onReplay: () => void;
  onCycleSpeed: () => void;
  onContinueAfterBattle: () => void;
  onReturnHome: () => void;
  showGuides: boolean;
}

const FRAME_DROP_INTERVALS_MS = [85, 135, 50, 110, 65, 150];

export const BattleScreen: React.FC<BattleScreenProps> = ({
  scriptId,
  onSelectScript,
  paceConfig,
  visualScale,
  speedMultiplier,
  fpsMode,
  previewMode,
  showSkillBanner,
  cleanCanvas,
  replayNonce,
  onReplay,
  onCycleSpeed,
  onContinueAfterBattle,
  onReturnHome,
  showGuides,
}) => {
  const script = BATTLE_SCRIPTS[scriptId];
  const timeline = useMemo(() => compileBattleTimeline(script, paceConfig), [script, paceConfig]);

  const [timeMs, setTimeMs] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);

  // Refs keep playback continuous when speed, FPS sampler, or preview mode toggles mid-battle
  const speedRef = useRef<1 | 2 | 3>(speedMultiplier);
  speedRef.current = speedMultiplier;

  const fpsModeRef = useRef<FpsSampleMode>(fpsMode);
  fpsModeRef.current = fpsMode;

  const firedSfxRef = useRef<Set<string>>(new Set());
  const elapsedRef = useRef(0);
  const lastWallTsRef = useRef<number | null>(null);
  const lastVisualCommitTsRef = useRef<number>(0);
  const dropIdxRef = useRef<number>(0);

  // Reset timeline ONLY when compiled timeline or explicit replayNonce changes
  useEffect(() => {
    sfx.stopAll();
    elapsedRef.current = 0;
    lastWallTsRef.current = null;
    lastVisualCommitTsRef.current = 0;
    dropIdxRef.current = 0;
    firedSfxRef.current.clear();
    setTimeMs(0);

    let rafId = 0;
    const tick = (now: number) => {
      if (lastWallTsRef.current === null) {
        lastWallTsRef.current = now;
        lastVisualCommitTsRef.current = now;
      }

      // True wall-clock progression (NO Math.min(50, dt) clamp so 30fps / frame_drop never loses real time)
      const wallDt = Math.max(0, now - lastWallTsRef.current);
      lastWallTsRef.current = now;

      const prevMs = elapsedRef.current;
      const nextMs = Math.min(timeline.totalDurationMs, prevMs + wallDt * speedRef.current);
      elapsedRef.current = nextMs;

      // Cross-frame SFX collection -> single arbitrated batch call (prevents burst under frame drops)
      const dueEvents: Array<{ kind: SfxKind; isMeleeSource?: boolean }> = [];
      for (const cue of timeline.sfxCues) {
        if (!firedSfxRef.current.has(cue.id) && nextMs >= cue.atMs) {
          firedSfxRef.current.add(cue.id);
          dueEvents.push({ kind: cue.sfx, isMeleeSource: cue.isMeleeSource });
        }
      }
      if (dueEvents.length > 0) {
        sfx.playBatch(dueEvents);
      }

      // Visual sampling cadence (60fps / 30fps / simulated frame_drop)
      const mode = fpsModeRef.current;
      const sinceCommit = now - lastVisualCommitTsRef.current;
      const finished = nextMs >= timeline.totalDurationMs;
      const crossedSettlement = prevMs < timeline.settlementTriggerMs && nextMs >= timeline.settlementTriggerMs;

      let shouldCommit = true;
      if (!finished && !crossedSettlement) {
        if (mode === '30fps') {
          shouldCommit = sinceCommit >= 33.33;
        } else if (mode === 'frame_drop') {
          const threshold = FRAME_DROP_INTERVALS_MS[dropIdxRef.current % FRAME_DROP_INTERVALS_MS.length];
          shouldCommit = sinceCommit >= threshold;
          if (shouldCommit) {
            dropIdxRef.current += 1;
          }
        }
      }

      if (shouldCommit) {
        lastVisualCommitTsRef.current = now;
        setTimeMs(nextMs);
      }

      if (!finished) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      sfx.stopAll();
    };
  }, [timeline, replayNonce]);

  const frame = useMemo(
    () => evaluateBattleFrame(timeline, timeMs, { previewMode, showSkillBanner }),
    [timeline, timeMs, previewMode, showSkillBanner]
  );

  const isNative = previewMode === 'native';
  const metrics = DESIGN_METRICS.battle;
  const petPx = Math.round(metrics.petBasePx * visualScale.petScale);
  const badgeScale = visualScale.badgeScale * metrics.badgeScaleFactor;

  return (
    <div
      className="relative h-full w-full overflow-hidden select-none"
      data-battle-act={frame.actLabel}
      data-battle-script={scriptId}
      data-battle-time={Math.round(timeMs)}
      data-battle-completeness={script.completeness}
    >
      {/* Shakeable Battle World Container */}
      <div
        className="absolute inset-0"
        style={{
          transform: `translate(${frame.screenShakeX.toFixed(1)}px, ${frame.screenShakeY.toFixed(1)}px)`,
        }}
      >
        {/* Single Unified Ochre Dirt Battle Track */}
        <MeadowBackdrop variant="battle" previewMode={previewMode} showGuides={showGuides} />

        {/* Optional Skill Banner (DEFAULT OFF; UNVERIFIED in Native Constraints Preview) */}
        {frame.bannerText && (
          <div
            className={`animate-sap-pop pointer-events-none absolute left-1/2 top-[22%] z-20 -translate-x-1/2 rounded-2xl border-[3.5px] border-[#111111] bg-[#FFB81C] px-5 py-1.5 ${
              isNative ? 'shadow-[0_4px_0_rgba(17,17,17,0.28)]' : 'shadow-[0_0_0_3px_#FFFFFF,0_4px_0_rgba(17,17,17,0.25)]'
            }`}
          >
            <span className="sap-stroke-sm text-white text-xl font-black tracking-wide whitespace-nowrap">
              {frame.bannerText}
            </span>
          </div>
        )}

        {/* Actors Layer (Full 5v5 Lineup with Two-Digit Stats) */}
        {frame.actors.map((actor) => {
          // Native Constraints Preview: no continuous parent container opacity; push discrete alpha to child primitives
          const actorAlpha = isNative ? quantizeNativeAlpha(actor.opacity) : actor.opacity;
          if (actorAlpha <= 0) return null;

          return (
            <div
              key={actor.id}
              className="pointer-events-none absolute z-10 flex flex-col items-center"
              style={{
                left: `${actor.x * 100}%`,
                top: `${actor.y * 100}%`,
                opacity: isNative ? 1 : actorAlpha,
                transform: `translate(-50%, -62%) rotate(${actor.rotationDeg.toFixed(1)}deg) scale(${actor.scaleX.toFixed(
                  3
                )}, ${actor.scaleY.toFixed(3)})`,
              }}
            >
              {/* Skill showcase highlight ring (reuses SkillGlow1/SkillGlow2 ring primitive) */}
              {actor.highlighted && (
                <div
                  className="absolute -inset-2 rounded-full border-[4px] border-[#FFE234]"
                  style={{ opacity: actorAlpha }}
                />
              )}

              {/* Lvl Badge + Held Equip directly above pet */}
              <div className="mb-[-6px] flex items-end gap-1 z-20" style={{ opacity: actorAlpha }}>
                {actor.side === 'left' ? (
                  <>
                    <LevelPips level={actor.level} exp={actor.exp} scale={badgeScale * 0.88} alpha={1} />
                    {actor.equip !== 'none' && <EquipSticker equip={actor.equip} scale={badgeScale * 0.88} />}
                  </>
                ) : (
                  <>
                    {actor.equip !== 'none' && <EquipSticker equip={actor.equip} scale={badgeScale * 0.88} />}
                    <LevelPips level={actor.level} exp={actor.exp} scale={badgeScale * 0.88} alpha={1} />
                  </>
                )}
              </div>

              {/* Animal Sprite with Independent FlashOverlay in Native Mode */}
              <PetSprite
                species={actor.species}
                facing={actor.side === 'left' ? 'right' : 'left'}
                size={petPx}
                hitFlash={actor.hitFlash > 0.2}
                previewMode={previewMode}
                alpha={actorAlpha}
              />

              {/* Chunky Attack Shield + Health Heart Badges */}
              <div className="-mt-3 z-20">
                <StatBadges
                  atk={actor.atk}
                  hp={actor.hp}
                  scale={badgeScale}
                  previewMode={previewMode}
                  alpha={actorAlpha}
                />
              </div>
            </div>
          );
        })}

        {/* Projectiles (Mosquito Dart / Golden Buff Star) */}
        {frame.projectiles.map((pr) => {
          const pAlpha = isNative ? quantizeNativeAlpha(pr.opacity) : pr.opacity;
          if (pAlpha <= 0) return null;
          return (
            <div
              key={pr.id}
              className="pointer-events-none absolute z-20"
              style={{
                left: `${pr.x * 100}%`,
                top: `${pr.y * 100}%`,
                transform: `translate(-50%, -50%) rotate(${pr.rotationDeg.toFixed(1)}deg)`,
              }}
            >
              {pr.style === 'dart' ? (
                <svg width="42" height="18" viewBox="0 0 42 18" aria-hidden="true">
                  <g opacity={pAlpha}>
                    <polygon points="2,9 14,3 38,9 14,15" fill="#FF3B30" stroke="#111111" strokeWidth="2.8" />
                    <circle cx="14" cy="9" r="3" fill="#FFF3B0" />
                  </g>
                </svg>
              ) : (
                <svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true">
                  <g opacity={pAlpha}>
                    <polygon
                      points="18,2 22,13 34,13 24,20 28,32 18,25 8,32 12,20 2,13 14,13"
                      fill="#FFE234"
                      stroke="#111111"
                      strokeWidth="2.8"
                    />
                  </g>
                </svg>
              )}
            </div>
          );
        })}

        {/* Impact Starbursts (Sharp 8-Point Comic Polygons) */}
        {frame.starbursts.map((sb) => {
          const sbAlpha = isNative ? quantizeNativeAlpha(sb.opacity) : sb.opacity;
          if (sbAlpha <= 0) return null;
          return (
            <div
              key={sb.id}
              className="pointer-events-none absolute z-20"
              style={{
                left: `${sb.x * 100}%`,
                top: `${sb.y * 100}%`,
                transform: `translate(-50%, -50%) rotate(${sb.rotationDeg.toFixed(1)}deg) scale(${sb.scale.toFixed(2)})`,
              }}
            >
              <svg width="104" height="104" viewBox="0 0 104 104" aria-hidden="true">
                <g opacity={sbAlpha}>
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
                    opacity={isNative ? quantizeNativeAlpha(0.85) : 0.85}
                  />
                </g>
              </svg>
            </div>
          );
        })}

        {/* HUGE Crimson Red Black-Stroked Damage Popups & Green Buff Popups */}
        {frame.popups.map((p) => {
          const popScale = p.progress < 0.22 ? 0.65 + (p.progress / 0.22) * 0.55 : 1.15 - p.progress * 0.15;
          const rawPopOpacity = p.progress > 0.78 ? 1 - (p.progress - 0.78) / 0.22 : 1;
          const popOpacity = isNative ? quantizeNativeAlpha(rawPopOpacity) : rawPopOpacity;
          if (popOpacity <= 0) return null;
          return (
            <div
              key={p.id}
              className="pointer-events-none absolute z-30 whitespace-nowrap"
              style={{
                left: `${p.x * 100}%`,
                top: `${p.y * 100}%`,
                transform: `translate(-50%, -50%) scale(${(popScale * badgeScale).toFixed(2)})`,
              }}
            >
              <span
                className="sap-stroke-dmg font-black tabular-nums leading-none"
                style={{
                  fontSize: p.kind === 'damage' ? '54px' : '32px',
                  color: p.kind === 'damage' ? GOLDEN_PALETTE.damageRed : GOLDEN_PALETTE.buffGreen,
                  opacity: popOpacity,
                }}
              >
                {p.text}
              </span>
            </div>
          );
        })}
      </div>

      {/* Honest Segment Badge ONLY in non-clean mode when viewing skills_chain */}
      {!cleanCanvas && script.completeness === 'segment' && (
        <div
          className="pointer-events-none absolute left-[1.6%] top-[2.6%] z-20 rounded-lg border-2 border-[#111111] bg-amber-300/95 px-2.5 py-1 text-[11px] font-black text-[#111111]"
          data-testid="segment-notice"
        >
          片段演出样本（非整场终局）
        </div>
      )}

      {/* ULTRA-MINIMAL BATTLE HUD (95% Viewport Open for Combat!) */}
      {/* Top-Center: Translucent Fast-Forward / Speed Toggle Button */}
      <button
        type="button"
        onClick={() => {
          sfx.play('click');
          onCycleSpeed();
        }}
        aria-label={`快进倍速 当前 ${speedMultiplier}x`}
        className="absolute z-20 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-[12px] text-white transition-transform hover:scale-105 active:scale-95"
        style={{
          left: `${metrics.fastForwardBtn.nx * 100}%`,
          top: `${metrics.fastForwardBtn.ny * 100}%`,
          width: `${metrics.fastForwardBtn.nw * 100}%`,
          height: `${metrics.fastForwardBtn.nh * 100}%`,
          backgroundColor: GOLDEN_PALETTE.battleFastForwardBg,
        }}
      >
        <span className="text-sm font-black tracking-wide leading-none mb-1">
          {speedMultiplier === 1 ? '快进' : `${speedMultiplier}x 速`}
        </span>
        <FastForward className="h-7 w-7 fill-white/85 text-white/95" />
      </button>

      {/* Top-Right: Single Orange Black-Border Menu Button */}
      <button
        type="button"
        aria-label="战斗菜单"
        onClick={() => {
          sfx.play('click');
          setMenuOpen((v) => !v);
        }}
        className="sap-icon-btn absolute z-20 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-[13px] text-[#111111]"
        style={{
          left: `${metrics.topRightMenuBtn.nx * 100}%`,
          top: `${metrics.topRightMenuBtn.ny * 100}%`,
          width: `${metrics.topRightMenuBtn.nw * 100}%`,
          height: `${metrics.topRightMenuBtn.nh * 100}%`,
        }}
      >
        <Menu className="h-6 w-6 stroke-[3]" />
      </button>

      {/* Compact Dropdown Menu when Top-Right Orange Menu is clicked */}
      {menuOpen && (
        <div
          className={`animate-sap-pop absolute right-[1.8%] top-[12.5%] z-30 flex w-60 flex-col gap-2 rounded-2xl border-[3.5px] border-[#111111] bg-[#FFF8E7] p-3 ${
            isNative ? 'shadow-[0_8px_0_rgba(17,17,17,0.28)]' : 'shadow-[0_0_0_3px_#FFFFFF]'
          }`}
        >
          <div className="text-xs font-black text-[#5A4632]">切换战斗剧本（胜 / 负 / 平 / 片段）</div>
          {(['standard', 'defeat', 'mutual_draw', 'skills_chain'] as const).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                sfx.play('click');
                onSelectScript(id);
                setMenuOpen(false);
              }}
              className={`flex items-center justify-between rounded-xl border-[2.5px] border-[#111111] px-3 py-1.5 text-left text-xs font-black ${
                scriptId === id ? 'bg-[#FF7913] text-white' : 'bg-[#ECECEC] text-[#111111] hover:bg-white'
              }`}
            >
              <span>{BATTLE_SCRIPTS[id].shortLabel}</span>
              {BATTLE_SCRIPTS[id].completeness === 'segment' && (
                <span className="rounded bg-black/20 px-1 text-[10px]">片段</span>
              )}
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
        className="pointer-events-none absolute z-20 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-md px-3 py-1"
        style={{
          left: `${metrics.bottomLeftName.nx * 100}%`,
          top: `${metrics.bottomLeftName.ny * 100}%`,
          minWidth: `${metrics.bottomLeftName.nw * 100}%`,
          backgroundColor: GOLDEN_PALETTE.battleNameplateBg,
        }}
      >
        <span className="text-sm font-black tracking-wide text-white">{script.leftPlayerName}</span>
      </div>
      <div
        className="pointer-events-none absolute z-20 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-md px-3 py-1"
        style={{
          left: `${metrics.bottomRightName.nx * 100}%`,
          top: `${metrics.bottomRightName.ny * 100}%`,
          minWidth: `${metrics.bottomRightName.nw * 100}%`,
          backgroundColor: GOLDEN_PALETTE.battleNameplateBg,
        }}
      >
        <span className="text-sm font-black tracking-wide text-white">{script.rightPlayerName}</span>
      </div>

      {/* Synchronized Settlement Overlay after End Freeze Hold */}
      {frame.showSettlement && (
        <SettlementOverlay
          outcome={frame.outcome}
          roundNumber={script.roundNumber}
          winsBefore={script.winsBefore}
          heartsBefore={script.heartsBefore}
          previewMode={previewMode}
          cleanCanvas={cleanCanvas}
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
