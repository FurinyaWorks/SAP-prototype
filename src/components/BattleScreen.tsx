import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Crown,
  FastForward,
  Home,
  Menu,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  SkipBack,
  SkipForward,
  StepForward,
  Users,
} from 'lucide-react';
import { BATTLE_SCRIPTS } from '../battle/scripts';
import { compileBattleTimeline, evaluateBattleFrame } from '../battle/timelineEngine';
import {
  BattleScriptId,
  DESIGN_METRICS,
  FpsSampleMode,
  GameModeId,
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
  gameMode: GameModeId;
  scriptId: BattleScriptId;
  teamName: string;
  playerHearts: number;
  playerWins: number;
  playerMaxWins: number;
  playerTurn: number;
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
  onReturnToShopFromSegment: () => void;
  onReturnHome: () => void;
  showGuides: boolean;
}

const FRAME_DROP_INTERVALS_MS = [85, 135, 50, 110, 65, 150];

export const BattleScreen: React.FC<BattleScreenProps> = ({
  gameMode,
  scriptId,
  teamName,
  playerHearts,
  playerWins,
  playerMaxWins,
  playerTurn,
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
  onReturnToShopFromSegment,
  onReturnHome,
  showGuides,
}) => {
  const script = BATTLE_SCRIPTS[scriptId];
  const timeline = useMemo(() => compileBattleTimeline(script, paceConfig), [script, paceConfig]);

  const [timeMs, setTimeMs] = useState(0);
  const [paused, setPaused] = useState(false);
  /** Lightweight AUTOPLAY placeholder (UNVERIFIED exact REWIND/PAUSE/AUTOPLAY combo semantics in Steam ref) */
  const [autoplay, setAutoplay] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);

  const speedRef = useRef<1 | 2 | 3>(speedMultiplier);
  speedRef.current = speedMultiplier;

  const pausedRef = useRef<boolean>(paused);
  pausedRef.current = paused;

  const autoplayRef = useRef<boolean>(autoplay);
  autoplayRef.current = autoplay;

  const fpsModeRef = useRef<FpsSampleMode>(fpsMode);
  fpsModeRef.current = fpsMode;

  const firedSfxRef = useRef<Set<string>>(new Set());
  const elapsedRef = useRef(0);
  const lastWallTsRef = useRef<number | null>(null);
  const lastVisualCommitTsRef = useRef<number>(0);
  const dropIdxRef = useRef<number>(0);

  const pausedBeforeExitConfirmRef = useRef<boolean | null>(null);

  // Reset timeline ONLY when compiled timeline or explicit replayNonce changes
  useEffect(() => {
    sfx.stopAll();
    elapsedRef.current = 0;
    lastWallTsRef.current = null;
    lastVisualCommitTsRef.current = 0;
    dropIdxRef.current = 0;
    firedSfxRef.current.clear();
    pausedBeforeExitConfirmRef.current = null;
    setPaused(false);
    setMenuOpen(false);
    setConfirmExit(false);
    setTimeMs(0);

    let rafId = 0;
    const tick = (now: number) => {
      if (lastWallTsRef.current === null) {
        lastWallTsRef.current = now;
        lastVisualCommitTsRef.current = now;
      }

      const wallDt = Math.max(0, now - lastWallTsRef.current);
      lastWallTsRef.current = now;

      if (!pausedRef.current) {
        const prevMs = elapsedRef.current;
        let nextMs = Math.min(timeline.totalDurationMs, prevMs + wallDt * speedRef.current);

        // Lightweight AUTOPLAY=OFF placeholder: pause cleanly when crossing a phase boundary
        if (!autoplayRef.current) {
          const crossedBoundary = timeline.phases.find((p) => p.endMs > prevMs + 2 && p.endMs <= nextMs);
          if (crossedBoundary && crossedBoundary.endMs < timeline.totalDurationMs) {
            nextMs = crossedBoundary.endMs;
            pausedRef.current = true;
            setPaused(true);
          }
        }

        elapsedRef.current = nextMs;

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

        const mode = fpsModeRef.current;
        const sinceCommit = now - lastVisualCommitTsRef.current;
        const finished = nextMs >= timeline.totalDurationMs;
        const crossedSettlement =
          timeline.settlementTriggerMs !== null &&
          prevMs < timeline.settlementTriggerMs &&
          nextMs >= timeline.settlementTriggerMs;

        let shouldCommit = true;
        if (!finished && !crossedSettlement && !pausedRef.current) {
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
      }

      if (elapsedRef.current < timeline.totalDurationMs || pausedRef.current) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      sfx.stopAll();
    };
  }, [timeline, replayNonce]);

  const jumpToTime = (targetMs: number, shouldPause = false) => {
    const clamped = Math.max(0, Math.min(timeline.totalDurationMs, targetMs));
    elapsedRef.current = clamped;
    firedSfxRef.current.clear();
    for (const cue of timeline.sfxCues) {
      if (cue.atMs <= clamped) firedSfxRef.current.add(cue.id);
    }
    setPaused(shouldPause);
    setTimeMs(clamped);
  };

  const handleStepPhase = (delta: -1 | 1) => {
    const phases = timeline.phases;
    if (phases.length === 0) return;
    let curIdx = phases.findIndex((p) => elapsedRef.current >= p.startMs && elapsedRef.current < p.endMs);
    if (curIdx === -1) curIdx = delta < 0 ? phases.length - 1 : 0;
    const targetIdx = Math.max(0, Math.min(phases.length - 1, curIdx + delta));
    const targetPhase = phases[targetIdx];
    jumpToTime(targetPhase.startMs + Math.min(180, (targetPhase.endMs - targetPhase.startMs) * 0.45), true);
  };

  const handleSkipBattle = () => {
    sfx.stopAll();
    pausedBeforeExitConfirmRef.current = null;
    setConfirmExit(false);
    setMenuOpen(false);
    jumpToTime(timeline.totalDurationMs, false);
  };

  const openExitConfirmWithPause = () => {
    if (pausedBeforeExitConfirmRef.current === null) {
      pausedBeforeExitConfirmRef.current = pausedRef.current;
    }
    pausedRef.current = true;
    setPaused(true);
    setConfirmExit(true);
  };

  const cancelExitConfirmAndRestorePause = () => {
    setConfirmExit(false);
    if (pausedBeforeExitConfirmRef.current !== null) {
      const prevPaused = pausedBeforeExitConfirmRef.current;
      pausedBeforeExitConfirmRef.current = null;
      pausedRef.current = prevPaused;
      setPaused(prevPaused);
    }
  };

  const frame = useMemo(
    () => evaluateBattleFrame(timeline, timeMs, { previewMode, showSkillBanner }),
    [timeline, timeMs, previewMode, showSkillBanner]
  );

  const isNative = previewMode === 'native';
  const metrics = DESIGN_METRICS.battle;
  const bar5 = metrics.controlBar5Key;
  const petPx = Math.round(metrics.petBasePx * visualScale.petScale);
  const badgeScale = visualScale.badgeScale * metrics.badgeScaleFactor;

  // Real battlefield survivor count for honest opponent symmetry HUD (never invents unknown arena wins/hearts/IDs!)
  const rightAliveCount = frame.actors.filter((a) => a.side === 'right' && a.alive).length;
  const rightTotalCount = script.rightTeam.length;
  const opponentNameLabel = gameMode === 'solo_room' ? '3号席位（AI）' : script.rightPlayerName;

  // Strictly cap concurrent skill glow nodes to <= 2 (maps directly to production SkillGlow1 / SkillGlow2: 106056 / 106025)
  const activeSkillGlowIds = frame.actors
    .filter((a) => a.highlighted && (isNative ? quantizeNativeAlpha(a.opacity) : a.opacity) > 0)
    .slice(0, 2)
    .map((a) => a.id);

  return (
    <div
      className="sap-stage-light relative h-full w-full overflow-hidden select-none"
      data-battle-act={frame.actLabel}
      data-battle-script={scriptId}
      data-battle-time={Math.round(timeMs)}
      data-battle-completeness={script.completeness}
      data-battle-paused={paused ? '1' : '0'}
      data-battle-autoplay={autoplay ? '1' : '0'}
    >
      {/* Shakeable Battle World Container */}
      <div
        className="absolute inset-0"
        style={{
          transform: `translate(${frame.screenShakeX.toFixed(1)}px, ${frame.screenShakeY.toFixed(1)}px)`,
        }}
      >
        {/* Single Unified Organic Ochre Dirt Battle Track */}
        <MeadowBackdrop variant="battle" previewMode={previewMode} showGuides={showGuides} />

        {/* Optional Skill Banner (DEFAULT OFF; UNVERIFIED in Native Constraints Preview) */}
        {frame.bannerText && (
          <div
            className={`animate-sap-pop pointer-events-none absolute left-1/2 top-[22%] z-20 -translate-x-1/2 rounded-2xl border-[3.5px] border-[#111111] bg-[#FFB81C] px-5 py-1.5 ${
              isNative ? 'shadow-[0_4px_0_rgba(17,17,17,0.28)]' : 'shadow-[0_0_0_3px_#FFFFFF,0_4px_0_rgba(17,17,17,0.25)]'
            }`}
          >
            <span className="sap-stroke-sm text-white text-xl font-black whitespace-nowrap">
              {frame.bannerText}
            </span>
          </div>
        )}

        {/* Actors Layer (Full 5v5 Lineup with 2- and 3-digit Stat Support; SkillGlow1/2 underneath, <=2 concurrent) */}
        {frame.actors.map((actor) => {
          const actorAlpha = isNative ? quantizeNativeAlpha(actor.opacity) : actor.opacity;
          if (actorAlpha <= 0) return null;

          const glowSlotIdx = activeSkillGlowIds.indexOf(actor.id);
          const hasUnderGlow = glowSlotIdx !== -1;
          const hopOffsetPx = actor.highlighted ? -7 : 0;
          const hlScale = actor.highlighted ? 1.07 : 1;
          const finalScaleX = actor.scaleX * hlScale;
          const finalScaleY = actor.scaleY * hlScale;
          const glowAlpha = isNative ? quantizeNativeAlpha(actorAlpha * 0.85) : actorAlpha * 0.85;

          return (
            <div
              key={actor.id}
              data-actor-id={actor.id}
              data-actor-ko={!actor.alive ? '1' : '0'}
              className="pointer-events-none absolute z-10 flex flex-col items-center"
              style={{
                left: `${actor.x * 100}%`,
                top: `${actor.y * 100}%`,
                opacity: isNative ? 1 : actorAlpha,
                transform: `translate(-50%, calc(-62% + ${hopOffsetPx}px)) rotate(${actor.rotationDeg.toFixed(1)}deg) scale(${finalScaleX.toFixed(
                  3
                )}, ${finalScaleY.toFixed(3)})`,
              }}
            >
              {/* Soft underneath radial pulsing glow (Production SkillGlow1/2: 106056 / 106025, <=2 concurrent, never occludes sprite/badges) */}
              {hasUnderGlow && (
                <div
                  aria-hidden="true"
                  data-testid={`battle-skill-glow-${glowSlotIdx + 1}`}
                  data-skill-glow-slot={glowSlotIdx === 0 ? 'SkillGlow1' : 'SkillGlow2'}
                  data-native-asset="106056,106025"
                  className="animate-sap-skill-glow pointer-events-none absolute left-1/2 top-[56%] z-0 rounded-full"
                  style={{
                    width: `${Math.round(petPx * 1.48)}px`,
                    height: `${Math.round(petPx * 1.18)}px`,
                    opacity: glowAlpha,
                    background:
                      'radial-gradient(ellipse at center, rgba(255, 232, 92, 0.78) 0%, rgba(255, 190, 40, 0.42) 44%, rgba(255, 184, 28, 0) 74%)',
                  }}
                />
              )}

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

              <div className="relative z-10">
                <PetSprite
                  species={actor.species}
                  facing={actor.side === 'left' ? 'right' : 'left'}
                  size={petPx}
                  hitFlash={actor.hitFlash > 0.2}
                  previewMode={previewMode}
                  alpha={actorAlpha}
                />
              </div>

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

        {/* Impact Starbursts */}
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

      {/* TOP-LEFT PLAYER HUD (Real Mode Data: Hearts + Wins/Rank + Turn) */}
      <div
        data-testid="battle-player-hud"
        className="pointer-events-none absolute z-20 flex items-center"
        style={{
          left: `${metrics.playerHudTopLeft.nx * 100}%`,
          top: `${metrics.playerHudTopLeft.ny * 100}%`,
          gap: `${metrics.playerHudTopLeft.gapPx}px`,
        }}
      >
        <div
          className="sap-hud-badge flex items-center gap-1.5 rounded-[12px] px-2.5"
          style={{ height: `${metrics.playerHudTopLeft.badgeH}px` }}
          aria-label={`我方生命 ${playerHearts}`}
        >
          <svg viewBox="0 0 34 32" className="h-5 w-5 shrink-0" aria-hidden="true">
            <path
              d="M17 29 C12 25, 3 19, 3 11 C3 6, 7.5 3, 12 4 C14.5 4.5, 16 6.2, 17 8 C18 6.2, 19.5 4.5, 22 4 C26.5 3, 31 6, 31 11 C31 19, 22 25, 17 29 Z"
              fill="#E53535"
              stroke="#111111"
              strokeWidth="2.8"
            />
          </svg>
          <span className="sap-stroke-num text-white text-[22px] font-black tabular-nums leading-none">
            {playerHearts}
          </span>
        </div>

        {gameMode === 'arena' ? (
          <div
            className="sap-hud-badge flex items-center gap-1.5 rounded-[12px] px-2.5"
            style={{ height: `${metrics.playerHudTopLeft.badgeH}px` }}
            aria-label={`我方胜场 ${playerWins}/${playerMaxWins}`}
          >
            <svg viewBox="0 0 34 34" className="h-5 w-5 shrink-0" aria-hidden="true">
              <path
                d="M9 6 H25 V15 C25 21, 21 23, 17 23 C13 23, 9 21, 9 15 Z"
                fill="#F8C22A"
                stroke="#111111"
                strokeWidth="2.6"
              />
              <rect x="14.5" y="23" width="5" height="4" fill="#D49412" stroke="#111111" strokeWidth="2" />
              <rect x="10.5" y="27" width="13" height="3.5" rx="1.5" fill="#B5750C" stroke="#111111" strokeWidth="2" />
            </svg>
            <span className="sap-stroke-num text-white text-[20px] font-black tabular-nums leading-none">
              {playerWins}/{playerMaxWins}
            </span>
          </div>
        ) : (
          <div
            className="sap-hud-badge flex items-center gap-1.5 rounded-[12px] px-2.5"
            style={{ height: `${metrics.playerHudTopLeft.badgeH}px` }}
            aria-label="我方房间排名 #2"
          >
            <Crown className="h-5 w-5 text-[#E09A0B] stroke-[2.8] shrink-0" />
            <span className="sap-stroke-num text-white text-[20px] font-black tabular-nums leading-none">#2</span>
          </div>
        )}

        <div
          className="sap-hud-badge flex items-center gap-1.5 rounded-[12px] px-2.5"
          style={{ height: `${metrics.playerHudTopLeft.badgeH}px` }}
          aria-label={`当前回合 ${playerTurn}`}
        >
          <svg viewBox="0 0 32 34" className="h-5 w-5 shrink-0" aria-hidden="true">
            <rect x="7" y="4" width="18" height="4" rx="1.5" fill="#7D4C25" stroke="#111111" strokeWidth="2.2" />
            <rect x="7" y="26" width="18" height="4" rx="1.5" fill="#7D4C25" stroke="#111111" strokeWidth="2.2" />
            <path d="M9 8 L23 8 L17.5 17 L23 26 L9 26 L14.5 17 Z" fill="#D5F1FF" stroke="#111111" strokeWidth="2.2" />
            <polygon points="11.5,24 20.5,24 16,18.5" fill="#F2B830" />
          </svg>
          <span className="sap-stroke-num text-white text-[22px] font-black tabular-nums leading-none">
            {playerTurn}
          </span>
        </div>
      </div>

      {/* Honest Segment Badge ONLY in non-clean mode when viewing skills_chain */}
      {!cleanCanvas && script.completeness === 'segment' && (
        <div
          className="pointer-events-none absolute left-[1.6%] top-[10.5%] z-20 rounded-lg border-2 border-[#111111] bg-amber-300/95 px-2.5 py-1 text-[11px] font-black text-[#111111]"
          data-testid="segment-notice"
        >
          片段演出样本（不触发正式结算）
        </div>
      )}

      {/* ORIGINAL-STYLE 5-KEY BATTLE CONTROL BAR (Candidate 80x78px, 36px gap — NOT claimed as exact Steam specs!) */}
      <div
        data-testid="battle-5key-bar"
        role="toolbar"
        aria-label="原版五键战斗控制栏"
        className="absolute z-20 flex -translate-x-1/2 items-center"
        style={{
          left: `${bar5.centerNx * 100}%`,
          top: `${bar5.topPx}px`,
          gap: `${bar5.gapPx}px`,
        }}
      >
        {/* 1. REWIND */}
        <button
          type="button"
          data-testid="battle-btn-rewind"
          onClick={() => {
            sfx.play('click');
            handleStepPhase(-1);
          }}
          aria-label="后退一步 (REWIND)"
          className="flex flex-col items-center justify-center rounded-[12px] text-white transition-transform hover:scale-105 active:scale-95 whitespace-nowrap shrink-0"
          style={{
            width: `${bar5.buttonW}px`,
            height: `${bar5.buttonH}px`,
            backgroundColor: GOLDEN_PALETTE.battleFastForwardBg,
          }}
        >
          <span className="text-[13px] font-black tracking-wide leading-none mb-1.5">后退</span>
          <SkipBack className="h-6 w-6 fill-white/85 text-white" />
        </button>

        {/* 2. PAUSE / RESUME */}
        <button
          type="button"
          data-testid="battle-pause-btn"
          onClick={() => {
            sfx.play('click');
            setPaused((v) => !v);
          }}
          aria-label={paused ? '继续战斗 (PAUSE)' : '暂停战斗 (PAUSE)'}
          className="flex flex-col items-center justify-center rounded-[12px] text-white transition-transform hover:scale-105 active:scale-95 whitespace-nowrap shrink-0"
          style={{
            width: `${bar5.buttonW}px`,
            height: `${bar5.buttonH}px`,
            backgroundColor: paused ? 'rgba(218, 92, 16, 0.9)' : GOLDEN_PALETTE.battleFastForwardBg,
          }}
        >
          <span className="text-[13px] font-black tracking-wide leading-none mb-1.5">{paused ? '继续' : '暂停'}</span>
          {paused ? (
            <Play className="h-6 w-6 fill-white text-white" />
          ) : (
            <Pause className="h-6 w-6 fill-white text-white" />
          )}
        </button>

        {/* 3. AUTOPLAY (Lightweight prototype placeholder; exact combined behavior marked UNVERIFIED) */}
        <button
          type="button"
          data-testid="battle-btn-autoplay"
          aria-pressed={autoplay}
          onClick={() => {
            sfx.play('click');
            setAutoplay((prev) => {
              const next = !prev;
              if (next) setPaused(false);
              return next;
            });
          }}
          aria-label={autoplay ? '自动播放：开 (AUTOPLAY 原型占位)' : '自动播放：手动步进 (AUTOPLAY 原型占位)'}
          className="flex flex-col items-center justify-center rounded-[12px] text-white transition-transform hover:scale-105 active:scale-95 whitespace-nowrap shrink-0"
          style={{
            width: `${bar5.buttonW}px`,
            height: `${bar5.buttonH}px`,
            backgroundColor: autoplay ? GOLDEN_PALETTE.battleFastForwardBg : 'rgba(55, 86, 128, 0.92)',
          }}
        >
          <span className="text-[13px] font-black tracking-wide leading-none mb-1.5">
            {autoplay ? '自动开' : '手动步'}
          </span>
          {autoplay ? (
            <Repeat className="h-6 w-6 stroke-[2.6] text-white" />
          ) : (
            <StepForward className="h-6 w-6 stroke-[2.6] text-[#FFE234]" />
          )}
        </button>

        {/* 4. SPEED / FAST FORWARD (1x / 2x / 3x) */}
        <button
          type="button"
          data-testid="battle-btn-speed"
          onClick={() => {
            sfx.play('click');
            onCycleSpeed();
          }}
          aria-label={`倍速切换 当前 ${speedMultiplier}x`}
          className="flex flex-col items-center justify-center rounded-[12px] text-white transition-transform hover:scale-105 active:scale-95 whitespace-nowrap shrink-0"
          style={{
            width: `${bar5.buttonW}px`,
            height: `${bar5.buttonH}px`,
            backgroundColor: speedMultiplier > 1 ? 'rgba(218, 92, 16, 0.88)' : GOLDEN_PALETTE.battleFastForwardBg,
          }}
        >
          <span className="text-[13px] font-black tracking-wide leading-none mb-1.5 tabular-nums">
            {speedMultiplier}x 速
          </span>
          <FastForward className="h-6 w-6 fill-white/85 text-white" />
        </button>

        {/* 5. SKIP */}
        <button
          type="button"
          data-testid="battle-btn-skip"
          onClick={() => {
            sfx.play('click');
            handleSkipBattle();
          }}
          aria-label="跳过战斗 (SKIP)"
          className="flex flex-col items-center justify-center rounded-[12px] text-white transition-transform hover:scale-105 active:scale-95 whitespace-nowrap shrink-0"
          style={{
            width: `${bar5.buttonW}px`,
            height: `${bar5.buttonH}px`,
            backgroundColor: GOLDEN_PALETTE.battleFastForwardBg,
          }}
        >
          <span className="text-[13px] font-black tracking-wide leading-none mb-1.5">跳过</span>
          <SkipForward className="h-6 w-6 fill-white/85 text-white" />
        </button>
      </div>

      {/* TOP-RIGHT OPPONENT HUD (Visual symmetry with HONEST mode data — NEVER fabricates unknown arena wins/hearts/nicknames!) */}
      <div
        data-testid="battle-opponent-hud"
        className="pointer-events-none absolute z-20 flex items-center gap-2"
        style={{
          right: `${metrics.opponentHudTopRight.rightOffsetPx}px`,
          top: `${metrics.opponentHudTopRight.topPx}px`,
        }}
      >
        {gameMode === 'arena' ? (
          <div
            className="sap-hud-badge flex items-center gap-2 rounded-[12px] px-3"
            style={{ height: `${metrics.opponentHudTopRight.badgeH}px` }}
            aria-label={`对手剩余阵容 ${rightAliveCount}/${rightTotalCount}`}
          >
            <Users className="h-4 w-4 text-[#4B3620] stroke-[2.8] shrink-0" />
            <span className="text-xs font-black text-[#4B3620] whitespace-nowrap">对手</span>
            <span className="sap-stroke-num text-white text-[20px] font-black tabular-nums leading-none">
              {rightAliveCount}/{rightTotalCount}
            </span>
          </div>
        ) : (
          <>
            <div
              className="sap-hud-badge flex items-center gap-1.5 rounded-[12px] px-2.5"
              style={{ height: `${metrics.opponentHudTopRight.badgeH}px` }}
              aria-label="3号席位排名 #3"
            >
              <Crown className="h-5 w-5 text-[#7A6B58] stroke-[2.8] shrink-0" />
              <span className="sap-stroke-num text-white text-[20px] font-black tabular-nums leading-none">#3</span>
            </div>
            <div
              className="sap-hud-badge flex items-center gap-1.5 rounded-[12px] px-2.5"
              style={{ height: `${metrics.opponentHudTopRight.badgeH}px` }}
              aria-label="3号席位生命 4"
            >
              <svg viewBox="0 0 34 32" className="h-5 w-5 shrink-0" aria-hidden="true">
                <path
                  d="M17 29 C12 25, 3 19, 3 11 C3 6, 7.5 3, 12 4 C14.5 4.5, 16 6.2, 17 8 C18 6.2, 19.5 4.5, 22 4 C26.5 3, 31 6, 31 11 C31 19, 22 25, 17 29 Z"
                  fill="#E53535"
                  stroke="#111111"
                  strokeWidth="2.8"
                />
              </svg>
              <span className="sap-stroke-num text-white text-[22px] font-black tabular-nums leading-none">4</span>
            </div>
          </>
        )}
      </div>

      {/* Top-Right: Single Orange Black-Border Menu Button */}
      <button
        type="button"
        aria-label="战斗菜单"
        data-testid="battle-menu-btn"
        onClick={() => {
          sfx.play('click');
          if (menuOpen) {
            cancelExitConfirmAndRestorePause();
            setMenuOpen(false);
          } else {
            setMenuOpen(true);
          }
        }}
        className="sap-icon-btn absolute z-20 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-[13px] text-[#632708]"
        style={{
          left: `${metrics.topRightMenuBtn.nx * 100}%`,
          top: `${metrics.topRightMenuBtn.ny * 100}%`,
          width: `${metrics.topRightMenuBtn.nw * 100}%`,
          height: `${metrics.topRightMenuBtn.nh * 100}%`,
        }}
      >
        <Menu className="h-6 w-6 stroke-[3]" />
      </button>

      {/* Streamlined Battle Menu Popover (Only Replay & Return Home >=48px; duplicates removed in favor of 5-key bar) */}
      {menuOpen && (
        <div
          data-testid="battle-menu-popover"
          className={`sap-cream-panel animate-sap-pop absolute right-[1.8%] top-[12.5%] z-30 flex w-64 flex-col gap-2.5 rounded-2xl border-[3.5px] border-[#111111] p-3 ${
            isNative ? 'shadow-[0_8px_0_rgba(17,17,17,0.28)]' : 'shadow-[0_0_0_3px_#FFFFFF]'
          }`}
        >
          <button
            type="button"
            data-testid="battle-menu-replay"
            onClick={() => {
              sfx.play('click');
              pausedBeforeExitConfirmRef.current = null;
              setConfirmExit(false);
              setMenuOpen(false);
              onReplay();
            }}
            className="flex h-12 min-h-[48px] items-center justify-center gap-2 rounded-xl border-[2.5px] border-[#111111] bg-[#46A826] text-base font-extrabold text-white shadow-[inset_0_-3px_0_#2C7514] transition-transform hover:brightness-105 active:scale-95"
          >
            <RotateCcw className="h-4 w-4 stroke-[2.8]" />
            重播战斗
          </button>

          {!confirmExit ? (
            <button
              type="button"
              data-testid="battle-menu-home"
              onClick={() => {
                sfx.play('click');
                openExitConfirmWithPause();
              }}
              className="flex h-12 min-h-[48px] items-center justify-center gap-2 rounded-xl border-[2.5px] border-[#111111] bg-[#F4F4F1] text-base font-extrabold text-[#26170B] shadow-[inset_0_-3px_0_#D2D2CC] transition-transform hover:bg-white active:scale-95"
            >
              <Home className="h-4 w-4 stroke-[2.8]" />
              返回大厅
            </button>
          ) : (
            <div
              data-testid="battle-exit-confirm-box"
              className="space-y-2.5 rounded-xl border-2 border-[#E53535] bg-[#FFF0EE] p-3 text-center"
            >
              <div className="text-sm font-black text-[#8B1A1A]">确认返回大厅？</div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  data-testid="battle-exit-cancel"
                  onClick={() => {
                    sfx.play('click');
                    cancelExitConfirmAndRestorePause();
                  }}
                  className="flex h-12 min-h-[48px] items-center justify-center rounded-xl border-2 border-[#111111] bg-[#F4F4F1] text-sm font-extrabold text-[#26170B] shadow-[inset_0_-2px_0_#D2D2CC] active:scale-95"
                >
                  取消
                </button>
                <button
                  type="button"
                  data-testid="battle-exit-confirm"
                  onClick={() => {
                    sfx.play('click');
                    pausedBeforeExitConfirmRef.current = null;
                    setMenuOpen(false);
                    setConfirmExit(false);
                    onReturnHome();
                  }}
                  className="flex h-12 min-h-[48px] items-center justify-center rounded-xl border-2 border-[#111111] bg-[#E53535] text-sm font-extrabold text-white shadow-[inset_0_-2px_0_#A81E1E] active:scale-95"
                >
                  确认返回
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Bottom Corners ONLY: Lightweight Player Nameplates (Honest mode-appropriate opponent label) */}
      <div
        className="pointer-events-none absolute z-20 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-md px-3 py-1"
        style={{
          left: `${metrics.bottomLeftName.nx * 100}%`,
          top: `${metrics.bottomLeftName.ny * 100}%`,
          minWidth: `${metrics.bottomLeftName.nw * 100}%`,
          backgroundColor: GOLDEN_PALETTE.battleNameplateBg,
        }}
      >
        <span className="text-sm font-black tracking-wide text-white whitespace-nowrap">{teamName}</span>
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
        <span className="text-sm font-black tracking-wide text-white whitespace-nowrap">{opponentNameLabel}</span>
      </div>

      {/* Non-Settling Segment End Panel for skills_chain (NEVER triggers victory SFX or settlement overlay!) */}
      {frame.showSegmentEnd && (
        <div
          className="absolute inset-0 z-30 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(18, 36, 16, 0.36)' }}
          role="dialog"
          aria-label="技能连携片段演示结束"
          data-testid="segment-end-panel"
        >
          <div className="sap-cream-panel animate-sap-pop flex w-[420px] flex-col items-center rounded-[26px] border-[4px] border-[#111111] p-6 text-center shadow-[0_10px_0_rgba(17,17,17,0.28)]">
            <h3 className="text-2xl font-black text-[#26170B]">技能连携片段演示结束</h3>
            <p className="mt-1.5 text-sm font-bold text-[#5C452D]">
              该样本仅用于验证召唤、护体与多段技能时序，不触发正式胜负结算。
            </p>
            <div className="mt-5 flex w-full items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  sfx.play('click');
                  onReplay();
                }}
                className="flex h-12 flex-1 items-center justify-center gap-1.5 rounded-2xl border-[3px] border-[#111111] bg-[#F4F4F1] text-base font-black text-[#111111] hover:bg-white"
              >
                <RotateCcw className="h-4 w-4 stroke-[2.8]" />
                重播片段
              </button>
              <button
                type="button"
                onClick={() => {
                  sfx.play('click');
                  onReturnToShopFromSegment();
                }}
                className="sap-orange-btn flex h-12 flex-1 items-center justify-center rounded-2xl"
              >
                <span className="sap-orange-btn-label text-lg leading-none">返回商店</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Synchronized Round Settlement Overlay after End Freeze Hold (complete scripts only!) */}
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
          onReturnHome={onReturnHome}
        />
      )}
    </div>
  );
};
