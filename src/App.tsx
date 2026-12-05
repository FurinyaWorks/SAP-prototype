import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Eye } from 'lucide-react';
import { BATTLE_SCRIPTS } from './battle/scripts';
import { compileBattleTimeline } from './battle/timelineEngine';
import {
  BattleScriptId,
  computeNativeBudgetEstimate,
  DEFAULT_VISUAL_SCALE,
  FpsSampleMode,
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
import { HomeScreen } from './components/HomeScreen';
import { MeadowBackdrop } from './components/MeadowBackdrop';
import { NativeBudgetPanel } from './components/NativeBudgetPanel';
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
  if (pageParam === 'home' || pageParam === 'shop' || pageParam === 'battle' || pageParam === 'settlement') {
    return pageParam;
  }
  return 'home';
}

function getInitialPreviewMode(): PreviewMode {
  return getUrlParams().get('preview') === 'design' ? 'design' : 'native';
}

function getInitialViewport(): ViewportMode {
  return getUrlParams().get('viewport') === 'mobile_landscape' ? 'mobile_landscape' : 'desktop';
}

function getInitialPreset(): RhythmPresetId {
  return getUrlParams().get('preset') === 'B' ? 'B' : 'A';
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

export function App() {
  const [activePage, setActivePage] = useState<PageId>(getInitialPage);
  const [previewMode, setPreviewMode] = useState<PreviewMode>(getInitialPreviewMode);
  const [viewportMode, setViewportMode] = useState<ViewportMode>(getInitialViewport);
  const [cleanCanvas, setCleanCanvas] = useState<boolean>(() => getUrlParams().get('clean') === '1');
  const [barCollapsed, setBarCollapsed] = useState(false);
  const [tuningOpen, setTuningOpen] = useState(false);
  const [budgetOpen, setBudgetOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [showGuides, setShowGuides] = useState(false);

  // A/B Rhythm Experiment State (Group A strictly read-only, Group B editable)
  const [activePreset, setActivePreset] = useState<RhythmPresetId>(getInitialPreset);
  const [presetB, setPresetB] = useState<PaceConfig>(() => ({ ...PRESET_B_OWNER_CANDIDATE_DEFAULT }));

  // Decoupled visual scale & speed & sampling controls
  const [visualScale, setVisualScale] = useState<VisualScaleConfig>(() => ({ ...DEFAULT_VISUAL_SCALE }));
  const [speedMultiplier, setSpeedMultiplier] = useState<1 | 2 | 3>(1);
  const [fpsMode, setFpsMode] = useState<FpsSampleMode>('60fps');
  const [showSkillBanner, setShowSkillBanner] = useState(false); // UNVERIFIED, default OFF
  const [audioArbiterEnabled, setAudioArbiterEnabled] = useState(true);

  const [shopState, setShopState] = useState<ShopState>(createInitialShopState);
  const [battleScript, setBattleScript] = useState<BattleScriptId>(getInitialScript);
  const [replayNonce, setReplayNonce] = useState(1);
  const [standaloneOutcome, setStandaloneOutcome] = useState<SettlementOutcome>(getInitialOutcome);

  const [transientError, setTransientError] = useState<{ id: number; text: string } | null>(null);
  const errorTimerRef = useRef<number | null>(null);

  // Measure active 16:9 logical canvas host to scale 1280x720 proportionally without reflow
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
  }, [viewportMode, cleanCanvas, tuningOpen, budgetOpen, barCollapsed]);

  // Sync audio arbiter toggle to SoundEngine
  useEffect(() => {
    sfx.setArbitrationEnabled(audioArbiterEnabled);
  }, [audioArbiterEnabled]);

  // Cleanly silence audio whenever switching pages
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

  // Mirror current page state onto document.body.dataset for automated inspection
  useEffect(() => {
    document.body.dataset.state = activePage === 'home' ? 'title' : activePage === 'settlement' ? 'gameover' : 'playing';
    document.body.dataset.previewMode = previewMode;
    document.body.dataset.viewport = viewportMode;
  }, [activePage, previewMode, viewportMode]);

  // Keyboard Enter / Space on Home starts directly into Shop; Escape exits Clean Canvas
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && cleanCanvas) {
        setCleanCanvas(false);
        return;
      }
      if (activePage === 'home' && !exportOpen && (e.key === 'Enter' || e.key === ' ')) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'BUTTON' || tag === 'INPUT') return;
        e.preventDefault();
        sfx.play('click');
        handleSelectPage('shop');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activePage, exportOpen, cleanCanvas, handleSelectPage]);

  const handleCycleSpeed = useCallback(() => {
    setSpeedMultiplier((prev) => (prev === 1 ? 2 : prev === 2 ? 3 : 1));
  }, []);

  const handleReplayBattle = useCallback(() => {
    if (activePage !== 'battle') {
      handleSelectPage('battle');
    }
    setReplayNonce((n) => n + 1);
  }, [activePage, handleSelectPage]);

  const handleSelectBattleScript = useCallback((id: BattleScriptId) => {
    setBattleScript(id);
    setReplayNonce((n) => n + 1);
  }, []);

  const handleContinueAfterBattle = useCallback(() => {
    const script = BATTLE_SCRIPTS[battleScript];
    setShopState((prev) => ({
      ...prev,
      gold: 10,
      turn: prev.turn + 1,
      wins: script.outcome === 'victory' ? Math.min(prev.maxWins, prev.wins + 1) : prev.wins,
      hearts: script.outcome === 'defeat' ? Math.max(0, prev.hearts - 1) : prev.hearts,
    }));
    handleSelectPage('shop');
  }, [battleScript, handleSelectPage]);

  const activePace: PaceConfig = activePreset === 'A' ? PRESET_A_PRODUCTION_APPROX : presetB;

  const budgetEstimate = useMemo(
    () => computeNativeBudgetEstimate({ previewMode, showSkillBanner }),
    [previewMode, showSkillBanner]
  );

  const activeScriptTimeline = useMemo(
    () => compileBattleTimeline(BATTLE_SCRIPTS[battleScript], activePace),
    [battleScript, activePace]
  );

  const specContext: GoldenSpecContext = useMemo(
    () => ({
      activePage,
      previewMode,
      viewportMode,
      fpsMode,
      activePreset,
      presetA: PRESET_A_PRODUCTION_APPROX,
      presetB,
      visualScale,
      speedMultiplier,
      activeScriptId: battleScript,
      showSkillBanner,
      audioArbiterEnabled,
      scriptMeta: {
        id: battleScript,
        completeness: BATTLE_SCRIPTS[battleScript].completeness,
        outcome: BATTLE_SCRIPTS[battleScript].outcome,
        totalDurationMs: activeScriptTimeline.totalDurationMs,
        sfxEventCount: activeScriptTimeline.sfxCues.length,
        phaseTimestamps: activeScriptTimeline.phases.map((p) => ({
          actLabel: p.actLabel,
          startMs: p.startMs,
          endMs: p.endMs,
        })),
      },
    }),
    [
      activePage,
      previewMode,
      viewportMode,
      fpsMode,
      activePreset,
      presetB,
      visualScale,
      speedMultiplier,
      battleScript,
      showSkillBanner,
      audioArbiterEnabled,
      activeScriptTimeline,
    ]
  );

  const isMobileLandscape = viewportMode === 'mobile_landscape';

  const handleToggleTuning = () => {
    setTuningOpen((v) => {
      const next = !v;
      if (next) setBudgetOpen(false);
      return next;
    });
  };

  const handleToggleBudget = () => {
    setBudgetOpen((v) => {
      const next = !v;
      if (next) setTuningOpen(false);
      return next;
    });
  };

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#0e131a]">
      {/* Collapsible Prototype Control Bar (hidden completely in Clean Canvas Mode) */}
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
          fpsMode={fpsMode}
          onSelectFpsMode={setFpsMode}
          tuningOpen={tuningOpen}
          onToggleTuning={handleToggleTuning}
          budgetOpen={budgetOpen}
          onToggleBudget={handleToggleBudget}
          budgetOverLimit={budgetEstimate.overBudgetWarning}
          onEnterCleanCanvas={() => {
            setTuningOpen(false);
            setBudgetOpen(false);
            setCleanCanvas(true);
          }}
          onOpenExport={() => setExportOpen(true)}
          battleScript={battleScript}
          onSelectBattleScript={handleSelectBattleScript}
          onReplayBattle={handleReplayBattle}
          onTriggerDemoError={() => {
            sfx.play('error');
            triggerShopError('金币不足！');
          }}
          onResetShop={() => setShopState(createInitialShopState())}
        />
      )}

      {/* Clean Canvas Minimal Restore Trigger (anchored in empty bottom-center margin, zero HUD overlap) */}
      {cleanCanvas && (
        <button
          type="button"
          onClick={() => setCleanCanvas(false)}
          aria-label="退出纯净画布"
          className="fixed bottom-1.5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-1 rounded-md border border-white/15 bg-black/45 px-2 py-0.5 text-[10px] font-bold text-white/80 opacity-25 transition-opacity hover:opacity-100"
        >
          <Eye className="h-3 w-3" />
          退出纯净
        </button>
      )}

      {/* Workspace Body: Unified 1280x720 Logical Stage + Optional Right Drawer */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <main
          className={`relative flex min-w-0 flex-1 items-center justify-center overflow-hidden ${
            cleanCanvas ? 'bg-black p-0' : 'bg-[#10151c] p-3'
          }`}
        >
          {isMobileLandscape ? (
            /* 19.5:9 Mobile Landscape Preview: Proportional 1280x720 centered between left/right safe-area gutters (ZERO vertical reflow!) */
            <div
              data-testid="mobile-landscape-shell"
              className="relative flex aspect-[19.5/9] max-h-full w-full max-w-[1160px] items-center justify-center overflow-hidden rounded-[28px] border-[6px] border-slate-700 bg-[#0b1017] shadow-2xl"
            >
              {/* Left Safe-Area Gutter (Notch / Camera Island) */}
              <div className="relative flex h-full w-[8.97%] shrink-0 flex-col items-center justify-center border-r border-dashed border-slate-600/60 bg-slate-950/90">
                <div className="h-16 w-2.5 rounded-full bg-slate-800 border border-slate-700" />
                {!cleanCanvas && (
                  <span className="mt-2 -rotate-90 whitespace-nowrap text-[9px] font-bold tracking-wider text-slate-500">
                    安全区
                  </span>
                )}
              </div>

              {/* Centered 16:9 Logical Canvas Host (exact proportional scaling of 1280x720) */}
              <div
                ref={canvasHostRef}
                data-testid="prototype-stage"
                data-viewport={viewportMode}
                data-preview-mode={previewMode}
                className="relative aspect-video h-full shrink-0 overflow-hidden bg-black"
              >
                <div
                  className={previewMode === 'native' ? 'sap-native-mode' : ''}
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

              {/* Right Safe-Area Gutter */}
              <div className="relative flex h-full w-[8.97%] shrink-0 flex-col items-center justify-center border-l border-dashed border-slate-600/60 bg-slate-950/90">
                {!cleanCanvas && (
                  <span className="rotate-90 whitespace-nowrap text-[9px] font-bold tracking-wider text-slate-500">
                    19.5:9
                  </span>
                )}
              </div>
            </div>
          ) : (
            /* 16:9 Desktop Logical Stage (exact proportional scaling of 1280x720) */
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
                className={previewMode === 'native' ? 'sap-native-mode' : ''}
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

        {/* Collapsible Live Tuning Drawer (hidden in Clean Canvas Mode) */}
        {!cleanCanvas && (
          <TuningDrawer
            open={tuningOpen}
            activePreset={activePreset}
            onSelectPreset={setActivePreset}
            presetB={presetB}
            onChangePresetB={setPresetB}
            visualScale={visualScale}
            onChangeVisualScale={setVisualScale}
            speedMultiplier={speedMultiplier}
            onChangeSpeed={setSpeedMultiplier}
            showSkillBanner={showSkillBanner}
            onToggleSkillBanner={() => setShowSkillBanner((v) => !v)}
            audioArbiterEnabled={audioArbiterEnabled}
            onToggleAudioArbiter={() => setAudioArbiterEnabled((v) => !v)}
            onReplay={handleReplayBattle}
            onClose={() => setTuningOpen(false)}
          />
        )}

        {/* Native Budget & Platform Mapping Panel (hidden in Clean Canvas Mode) */}
        {!cleanCanvas && (
          <NativeBudgetPanel
            open={budgetOpen}
            previewMode={previewMode}
            showSkillBanner={showSkillBanner}
            audioArbiterEnabled={audioArbiterEnabled}
            onToggleAudioArbiter={() => setAudioArbiterEnabled((v) => !v)}
            onClose={() => setBudgetOpen(false)}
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
            onToggleGuides={() => setShowGuides((v) => !v)}
            onChangeSpeed={setSpeedMultiplier}
            onStartArena={() => handleSelectPage('shop')}
            onStartTournament={() => {
              setBattleScript('skills_chain');
              handleSelectPage('shop');
            }}
          />
        )}

        {activePage === 'shop' && (
          <ShopScreen
            shopState={shopState}
            onUpdateShop={setShopState}
            visualScale={visualScale}
            previewMode={previewMode}
            showGuides={showGuides}
            onEndTurn={() => {
              setReplayNonce((n) => n + 1);
              handleSelectPage('battle');
            }}
            onReturnHome={() => handleSelectPage('home')}
            onOpenTuning={() => {
              setCleanCanvas(false);
              setBudgetOpen(false);
              setTuningOpen(true);
            }}
            transientError={transientError}
            onTriggerError={triggerShopError}
          />
        )}

        {activePage === 'battle' && (
          <BattleScreen
            scriptId={battleScript}
            onSelectScript={handleSelectBattleScript}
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
            />
          </div>
        )}
      </>
    );
  }
}

export default App;
