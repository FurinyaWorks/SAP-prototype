import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Eye } from 'lucide-react';
import { BATTLE_SCRIPTS } from './battle/scripts';
import { compileBattleTimeline } from './battle/timelineEngine';
import {
  BattleScriptId,
  DEFAULT_VISUAL_SCALE,
  FinaleStateId,
  FpsSampleMode,
  GameModeId,
  GoldenSpecContext,
  LOGICAL_CANVAS,
  PaceConfig,
  PageId,
  PRESET_A_PRODUCTION_APPROX,
  PRESET_B_OWNER_CANDIDATE_DEFAULT,
  PreviewMode,
  RhythmPresetId,
  SettlementOutcome,
  ViewportMode,
  VisualScaleConfig,
} from './spec/goldenSpec';
import { createInitialShopState, ShopState } from './shop/shopLogic';
import { BattleScreen } from './components/BattleScreen';
import { FinaleSettlementOverlay } from './components/FinaleSettlementOverlay';
import { HomeScreen } from './components/HomeScreen';
import { MeadowBackdrop } from './components/MeadowBackdrop';
import { PrototypeControlBar } from './components/PrototypeControlBar';
import { SettlementOverlay } from './components/SettlementOverlay';
import { ShopScreen } from './components/ShopScreen';
import { SpecExportModal } from './components/SpecExportModal';
import { TuningDrawer } from './components/TuningDrawer';
import { sfx } from './audio/sfx';

function getUrlParams(): URLSearchParams {
  if (typeof window === 'undefined') return new URLSearchParams();
  return new URLSearchParams(window.location.search);
}

function getInitialPage(): PageId {
  const params = getUrlParams();
  if (params.get('autostart') === '1') return 'shop';
  const pageParam = params.get('page');
  if (
    pageParam === 'home' ||
    pageParam === 'shop' ||
    pageParam === 'battle' ||
    pageParam === 'settlement' ||
    pageParam === 'finale'
  ) {
    return pageParam;
  }
  return 'home';
}

function getInitialMode(): GameModeId {
  return getUrlParams().get('mode') === 'solo_room' ? 'solo_room' : 'arena';
}

function getInitialPreviewMode(): PreviewMode {
  return getUrlParams().get('preview') === 'design' ? 'design' : 'native';
}

function getInitialViewport(): ViewportMode {
  return getUrlParams().get('viewport') === 'mobile_landscape' ? 'mobile_landscape' : 'desktop';
}

/**
 * Default launch state: Group B (restored 00b46a9 punch) + 1x + Native Constraints Preview.
 */
function getInitialPreset(): RhythmPresetId {
  return getUrlParams().get('preset') === 'A' ? 'A' : 'B';
}

function getInitialScript(): BattleScriptId {
  const s = getUrlParams().get('script');
  if (s === 'standard' || s === 'defeat' || s === 'mutual_draw' || s === 'skills_chain') return s;
  return 'standard';
}

function getInitialOutcome(): SettlementOutcome {
  const o = getUrlParams().get('outcome');
  if (o === 'victory' || o === 'defeat' || o === 'draw') return o;
  return 'victory';
}

function getInitialFinaleState(): FinaleStateId {
  const f = getUrlParams().get('finale');
  if (f === 'arena_victory' || f === 'arena_defeat' || f === 'solo_champion' || f === 'solo_eliminated') {
    return f;
  }
  return 'arena_victory';
}

export function App() {
  const isCaptureMode = getUrlParams().get('capture') === '1';

  const [activePage, setActivePage] = useState<PageId>(getInitialPage);
  const [gameMode, setGameMode] = useState<GameModeId>(getInitialMode);
  const [previewMode, setPreviewMode] = useState<PreviewMode>(getInitialPreviewMode);
  const [viewportMode, setViewportMode] = useState<ViewportMode>(getInitialViewport);
  const [cleanCanvas, setCleanCanvas] = useState<boolean>(
    () => getUrlParams().get('clean') === '1' || isCaptureMode
  );
  const [barCollapsed, setBarCollapsed] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [showGuides, setShowGuides] = useState(false);

  // Full-run player journey identity (first battle triggers TeamNameModal once per run)
  const [teamName, setTeamName] = useState<string>('快乐的小西瓜');
  const [hasNamedTeam, setHasNamedTeam] = useState<boolean>(false);

  // A/B Rhythm Experiment State (DEFAULT B = restored 00b46a9; A strictly read-only)
  const [activePreset, setActivePreset] = useState<RhythmPresetId>(getInitialPreset);
  const [presetB, setPresetB] = useState<PaceConfig>(() => ({ ...PRESET_B_OWNER_CANDIDATE_DEFAULT }));

  // Decoupled visual scale & speed & sampling controls (DEFAULT 1x)
  const [visualScale, setVisualScale] = useState<VisualScaleConfig>(() => ({ ...DEFAULT_VISUAL_SCALE }));
  const [speedMultiplier, setSpeedMultiplier] = useState<1 | 2 | 3>(1);
  const [fpsMode, setFpsMode] = useState<FpsSampleMode>('60fps');
  const [showSkillBanner, setShowSkillBanner] = useState(false); // UNVERIFIED, default OFF
  const [audioArbiterEnabled, setAudioArbiterEnabled] = useState(true);

  const [shopState, setShopState] = useState<ShopState>(createInitialShopState);
  const [battleScript, setBattleScript] = useState<BattleScriptId>(getInitialScript);
  const [replayNonce, setReplayNonce] = useState(1);
  const [battleRoundSession, setBattleRoundSession] = useState(1);
  const [standaloneOutcome, setStandaloneOutcome] = useState<SettlementOutcome>(getInitialOutcome);
  const [finaleState, setFinaleState] = useState<FinaleStateId>(getInitialFinaleState);

  // Guard preventing replaying a battle from double-incrementing wins/turn or double-decrementing hearts
  const lastCommittedSessionRef = useRef<number>(0);

  const [transientError, setTransientError] = useState<{ id: number; text: string } | null>(null);
  const errorTimerRef = useRef<number | null>(null);

  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const [canvasScale, setCanvasScale] = useState(1);

  useEffect(() => {
    const el = canvasHostRef.current;
    if (!el) return;
    const updateScale = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setCanvasScale(Math.min(rect.width / LOGICAL_CANVAS.width, rect.height / LOGICAL_CANVAS.height));
      }
    };
    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(el);
    return () => ro.disconnect();
  }, [viewportMode, cleanCanvas, toolsOpen, barCollapsed]);

  useEffect(() => {
    sfx.setArbitrationEnabled(audioArbiterEnabled);
  }, [audioArbiterEnabled]);

  const handleSelectPage = useCallback((page: PageId) => {
    sfx.stopAll();
    setActivePage(page);
  }, []);

  const triggerShopError = useCallback((msg: string) => {
    const id = Date.now();
    setTransientError({ id, text: msg });
    if (errorTimerRef.current) window.clearTimeout(errorTimerRef.current);
    errorTimerRef.current = window.setTimeout(() => {
      setTransientError((cur) => (cur && cur.id === id ? null : cur));
    }, 1400);
  }, []);

  useEffect(() => {
    document.body.dataset.state =
      activePage === 'home' ? 'title' : activePage === 'settlement' || activePage === 'finale' ? 'gameover' : 'playing';
    document.body.dataset.previewMode = previewMode;
    document.body.dataset.viewport = viewportMode;
    document.body.dataset.preset = activePreset;
  }, [activePage, previewMode, viewportMode, activePreset]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && cleanCanvas && !isCaptureMode) {
        setCleanCanvas(false);
        return;
      }
      if (activePage === 'home' && !exportOpen && (e.key === 'Enter' || e.key === ' ')) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'BUTTON' || tag === 'INPUT') return;
        e.preventDefault();
        sfx.play('click');
        startNewRun('arena');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activePage, exportOpen, cleanCanvas, isCaptureMode]);

  const startNewRun = useCallback(
    (mode: GameModeId) => {
      setGameMode(mode);
      setShopState(createInitialShopState());
      setHasNamedTeam(false);
      setBattleScript('standard');
      setBattleRoundSession((s) => s + 1);
      handleSelectPage('shop');
    },
    [handleSelectPage]
  );

  const handleCycleSpeed = useCallback(() => {
    setSpeedMultiplier((prev) => (prev === 1 ? 2 : prev === 2 ? 3 : 1));
  }, []);

  const handleReplayBattle = useCallback(() => {
    // Replaying keeps the same battleRoundSession so wins/turn can NEVER be double-incremented!
    if (activePage !== 'battle') {
      handleSelectPage('battle');
    }
    setReplayNonce((n) => n + 1);
  }, [activePage, handleSelectPage]);

  const handleSelectBattleScript = useCallback((id: BattleScriptId) => {
    setBattleScript(id);
    setReplayNonce((n) => n + 1);
  }, []);

  const handleStartBattleFromShop = useCallback(() => {
    setBattleRoundSession((s) => s + 1);
    setReplayNonce((n) => n + 1);
    handleSelectPage('battle');
  }, [handleSelectPage]);

  const handleConfirmTeamNameAndBattle = useCallback(
    (chosenName: string) => {
      setTeamName(chosenName);
      setHasNamedTeam(true);
      handleStartBattleFromShop();
    },
    [handleStartBattleFromShop]
  );

  const handleContinueAfterBattle = useCallback(() => {
    const script = BATTLE_SCRIPTS[battleScript];
    // Segment scripts NEVER advance round or wins
    if (script.completeness === 'segment') {
      handleSelectPage('shop');
      return;
    }

    // Anti-double-increment guard: each battleRoundSession commits at most ONCE
    if (lastCommittedSessionRef.current !== battleRoundSession) {
      lastCommittedSessionRef.current = battleRoundSession;
      const nextWins = script.outcome === 'victory' ? Math.min(shopState.maxWins, shopState.wins + 1) : shopState.wins;
      const nextHearts = script.outcome === 'defeat' ? Math.max(0, shopState.hearts - 1) : shopState.hearts;

      setShopState((prev) => ({
        ...prev,
        gold: 10,
        turn: prev.turn + 1,
        wins: nextWins,
        hearts: nextHearts,
      }));

      // Check full-run finale triggers
      if (gameMode === 'arena' && nextWins >= shopState.maxWins) {
        setFinaleState('arena_victory');
        handleSelectPage('finale');
        return;
      }
      if (nextHearts <= 0) {
        setFinaleState(gameMode === 'arena' ? 'arena_defeat' : 'solo_eliminated');
        handleSelectPage('finale');
        return;
      }
    }

    handleSelectPage('shop');
  }, [battleScript, battleRoundSession, shopState.maxWins, shopState.wins, shopState.hearts, gameMode, handleSelectPage]);

  const handleToggleSampleReward = useCallback(() => {
    setShopState((prev) => ({
      ...prev,
      rewardSlot: prev.rewardSlot
        ? null
        : {
            uid: `rw-demo-${Date.now()}`,
            species: 'mammoth',
            atk: 10,
            hp: 15,
            tier: 6,
            cost: 0,
            frozen: false,
            isReward: true,
          },
    }));
  }, []);

  const activePace: PaceConfig = activePreset === 'A' ? PRESET_A_PRODUCTION_APPROX : presetB;

  const activeScriptTimeline = useMemo(
    () => compileBattleTimeline(BATTLE_SCRIPTS[battleScript], activePace),
    [battleScript, activePace]
  );

  const specContext: GoldenSpecContext = useMemo(
    () => ({
      activePage,
      activeMode: gameMode,
      previewMode,
      viewportMode,
      fpsMode,
      activePreset,
      presetA: PRESET_A_PRODUCTION_APPROX,
      presetB,
      visualScale,
      speedMultiplier,
      activeScriptId: battleScript,
      activeFinaleState: finaleState,
      showSkillBanner,
      audioArbiterEnabled,
      scriptDetail: {
        id: battleScript,
        completeness: BATTLE_SCRIPTS[battleScript].completeness,
        outcome: BATTLE_SCRIPTS[battleScript].outcome,
        totalDurationMs: activeScriptTimeline.totalDurationMs,
        events: BATTLE_SCRIPTS[battleScript].steps,
        phaseTimestamps: activeScriptTimeline.phases.map((p) => ({
          actLabel: p.actLabel,
          startMs: p.startMs,
          endMs: p.endMs,
        })),
        sfxCues: activeScriptTimeline.sfxCues,
      },
    }),
    [
      activePage,
      gameMode,
      previewMode,
      viewportMode,
      fpsMode,
      activePreset,
      presetB,
      visualScale,
      speedMultiplier,
      battleScript,
      finaleState,
      showSkillBanner,
      audioArbiterEnabled,
      activeScriptTimeline,
    ]
  );

  const isMobileLandscape = viewportMode === 'mobile_landscape';

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#0e131a]">
      {/* Lightweight Collapsible Prototype Control Bar (ZERO chrome in Clean Canvas Mode) */}
      {!cleanCanvas && (
        <PrototypeControlBar
          collapsed={barCollapsed}
          onToggleCollapse={() => setBarCollapsed((v) => !v)}
          activePage={activePage}
          onSelectPage={handleSelectPage}
          previewMode={previewMode}
          onSelectPreviewMode={setPreviewMode}
          viewportMode={viewportMode}
          onSelectViewport={setViewportMode}
          activePreset={activePreset}
          onSelectPreset={setActivePreset}
          toolsOpen={toolsOpen}
          onToggleTools={() => setToolsOpen((v) => !v)}
          onEnterCleanCanvas={() => {
            setToolsOpen(false);
            setCleanCanvas(true);
          }}
          onReplayBattle={handleReplayBattle}
        />
      )}

      {/* Subtle restore button ONLY outside capture mode (Esc always exits clean canvas) */}
      {cleanCanvas && !isCaptureMode && (
        <button
          type="button"
          onClick={() => setCleanCanvas(false)}
          aria-label="退出纯净画布"
          className="fixed bottom-1.5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-1 rounded-md border border-white/15 bg-black/50 px-2.5 py-0.5 text-[10px] font-bold text-white/80 opacity-20 transition-opacity hover:opacity-100"
        >
          <Eye className="h-3 w-3" />
          退出纯净 (Esc)
        </button>
      )}

      {/* Workspace Body: Unified 1280x720 Logical Stage + Optional Consolidated Advanced Tools Drawer */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <main
          className={`relative flex min-w-0 flex-1 items-center justify-center overflow-hidden ${
            cleanCanvas ? 'bg-black p-0' : 'bg-[#10151c] p-3'
          }`}
        >
          {isMobileLandscape ? (
            <div
              data-testid="mobile-landscape-shell"
              className="relative flex aspect-[19.5/9] max-h-full w-full max-w-[1160px] items-center justify-center overflow-hidden rounded-[28px] border-[6px] border-slate-700 bg-[#0b1017] shadow-2xl"
            >
              <div className="relative flex h-full w-[8.97%] shrink-0 flex-col items-center justify-center border-r border-dashed border-slate-600/60 bg-slate-950/90">
                <div className="h-16 w-2.5 rounded-full bg-slate-800 border border-slate-700" />
                {!cleanCanvas && (
                  <span className="mt-2 -rotate-90 whitespace-nowrap text-[9px] font-bold tracking-wider text-slate-500">
                    安全区
                  </span>
                )}
              </div>

              <div
                ref={canvasHostRef}
                data-testid="prototype-stage"
                data-viewport={viewportMode}
                data-preview-mode={previewMode}
                className="relative aspect-video h-full shrink-0 overflow-hidden bg-black"
              >
                <div
                  className={`sap-stage-light ${previewMode === 'native' ? 'sap-native-mode' : ''}`}
                  style={{
                    width: `${LOGICAL_CANVAS.width}px`,
                    height: `${LOGICAL_CANVAS.height}px`,
                    transform: `scale(${canvasScale})`,
                    transformOrigin: 'top left',
                  }}
                >
                  {renderActivePage()}
                </div>
              </div>

              <div className="relative flex h-full w-[8.97%] shrink-0 flex-col items-center justify-center border-l border-dashed border-slate-600/60 bg-slate-950/90">
                {!cleanCanvas && (
                  <span className="rotate-90 whitespace-nowrap text-[9px] font-bold tracking-wider text-slate-500">
                    19.5:9
                  </span>
                )}
              </div>
            </div>
          ) : (
            <div
              ref={canvasHostRef}
              data-testid="prototype-stage"
              data-viewport={viewportMode}
              data-preview-mode={previewMode}
              className={`relative aspect-video max-h-full w-full overflow-hidden ${
                cleanCanvas
                  ? 'max-w-[1280px]'
                  : 'max-w-[1440px] rounded-xl border-[3px] border-slate-800 shadow-2xl'
              }`}
            >
              <div
                className={`sap-stage-light ${previewMode === 'native' ? 'sap-native-mode' : ''}`}
                style={{
                  width: `${LOGICAL_CANVAS.width}px`,
                  height: `${LOGICAL_CANVAS.height}px`,
                  transform: `scale(${canvasScale})`,
                  transformOrigin: 'top left',
                }}
              >
                {renderActivePage()}
              </div>
            </div>
          )}
        </main>

        {/* Consolidated Advanced Tools Drawer (strictly hidden in Clean Canvas Mode) */}
        {!cleanCanvas && (
          <TuningDrawer
            open={toolsOpen}
            previewMode={previewMode}
            activePreset={activePreset}
            onSelectPreset={setActivePreset}
            presetB={presetB}
            onChangePresetB={setPresetB}
            visualScale={visualScale}
            onChangeVisualScale={setVisualScale}
            speedMultiplier={speedMultiplier}
            onChangeSpeed={setSpeedMultiplier}
            fpsMode={fpsMode}
            onSelectFpsMode={setFpsMode}
            battleScript={battleScript}
            onSelectBattleScript={(id) => {
              handleSelectBattleScript(id);
              if (activePage !== 'battle') handleSelectPage('battle');
            }}
            finaleState={finaleState}
            onSelectFinaleState={(st) => {
              setFinaleState(st);
              if (activePage !== 'finale') handleSelectPage('finale');
            }}
            showGuides={showGuides}
            onToggleGuides={() => setShowGuides((v) => !v)}
            showSkillBanner={showSkillBanner}
            onToggleSkillBanner={() => setShowSkillBanner((v) => !v)}
            audioArbiterEnabled={audioArbiterEnabled}
            onToggleAudioArbiter={() => setAudioArbiterEnabled((v) => !v)}
            onTriggerDemoError={() => {
              sfx.play('error');
              triggerShopError('金币不足！');
            }}
            onResetShop={() => setShopState(createInitialShopState())}
            onToggleSampleReward={handleToggleSampleReward}
            onReplay={handleReplayBattle}
            onOpenExport={() => setExportOpen(true)}
            onClose={() => setToolsOpen(false)}
          />
        )}
      </div>

      {/* Draft Golden Spec JSON Export Modal */}
      <SpecExportModal open={exportOpen} specContext={specContext} onClose={() => setExportOpen(false)} />
    </div>
  );

  function renderActivePage() {
    return (
      <>
        {activePage === 'home' && (
          <HomeScreen
            previewMode={previewMode}
            speedMultiplier={speedMultiplier}
            showGuides={showGuides}
            onChangeSpeed={setSpeedMultiplier}
            onStartArena={() => startNewRun('arena')}
            onStartSoloRoom={() => startNewRun('solo_room')}
          />
        )}

        {activePage === 'shop' && (
          <ShopScreen
            gameMode={gameMode}
            teamName={teamName}
            hasNamedTeam={hasNamedTeam}
            shopState={shopState}
            onUpdateShop={setShopState}
            visualScale={visualScale}
            speedMultiplier={speedMultiplier}
            onChangeSpeed={setSpeedMultiplier}
            previewMode={previewMode}
            showGuides={showGuides}
            onConfirmTeamNameAndBattle={handleConfirmTeamNameAndBattle}
            onEndTurn={handleStartBattleFromShop}
            onReturnHome={() => handleSelectPage('home')}
            transientError={transientError}
            onTriggerError={triggerShopError}
          />
        )}

        {activePage === 'battle' && (
          <BattleScreen
            gameMode={gameMode}
            scriptId={battleScript}
            teamName={teamName}
            playerHearts={shopState.hearts}
            playerWins={shopState.wins}
            playerMaxWins={shopState.maxWins}
            playerTurn={shopState.turn}
            paceConfig={activePace}
            visualScale={visualScale}
            speedMultiplier={speedMultiplier}
            fpsMode={fpsMode}
            previewMode={previewMode}
            showSkillBanner={showSkillBanner}
            cleanCanvas={cleanCanvas}
            replayNonce={replayNonce}
            onReplay={handleReplayBattle}
            onCycleSpeed={handleCycleSpeed}
            onContinueAfterBattle={handleContinueAfterBattle}
            onReturnToShopFromSegment={() => handleSelectPage('shop')}
            onReturnHome={() => handleSelectPage('home')}
            showGuides={showGuides}
          />
        )}

        {activePage === 'settlement' && (
          <div className="relative h-full w-full overflow-hidden">
            <MeadowBackdrop variant="battle" previewMode={previewMode} showGuides={showGuides} />
            <SettlementOverlay
              outcome={standaloneOutcome}
              roundNumber={shopState.turn}
              winsBefore={shopState.wins}
              heartsBefore={shopState.hearts}
              previewMode={previewMode}
              cleanCanvas={cleanCanvas}
              standaloneMode
              onSelectOutcome={(next) => {
                sfx.play(next === 'victory' ? 'victory' : next === 'defeat' ? 'defeat' : 'draw');
                setStandaloneOutcome(next);
              }}
              onContinue={() => {
                sfx.play('click');
                handleSelectPage('shop');
              }}
              onReplay={() => {
                sfx.play('click');
                setReplayNonce((n) => n + 1);
                handleSelectPage('battle');
              }}
              onReturnHome={() => handleSelectPage('home')}
            />
          </div>
        )}

        {activePage === 'finale' && (
          <div className="relative h-full w-full overflow-hidden">
            <MeadowBackdrop variant="battle" previewMode={previewMode} showGuides={showGuides} />
            <FinaleSettlementOverlay
              finaleState={finaleState}
              teamName={teamName}
              finalTeam={shopState.team}
              turnCount={shopState.turn}
              previewMode={previewMode}
              cleanCanvas={cleanCanvas}
              onPlayAgain={() => startNewRun(gameMode)}
              onReplayFinalBattle={() => {
                setReplayNonce((n) => n + 1);
                handleSelectPage('battle');
              }}
              onReturnHome={() => handleSelectPage('home')}
              onSelectFinaleState={setFinaleState}
            />
          </div>
        )}
      </>
    );
  }
}

export default App;
