import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BATTLE_SCRIPTS } from './battle/scripts';
import {
  BattleScriptId,
  DEFAULT_PACE_CONFIG,
  PaceConfig,
  PageId,
  SettlementOutcome,
  ViewportMode,
} from './spec/goldenSpec';
import { createInitialShopState, ShopState } from './shop/shopLogic';
import { BattleScreen } from './components/BattleScreen';
import { HomeScreen } from './components/HomeScreen';
import { MeadowBackdrop } from './components/MeadowBackdrop';
import { PrototypeControlBar } from './components/PrototypeControlBar';
import { SettlementOverlay } from './components/SettlementOverlay';
import { ShopScreen } from './components/ShopScreen';
import { SpecExportModal } from './components/SpecExportModal';
import { TuningDrawer } from './components/TuningDrawer';
import { sfx } from './audio/sfx';

function getInitialPage(): PageId {
  if (typeof window === 'undefined') return 'home';
  const params = new URLSearchParams(window.location.search);
  if (params.get('autostart') === '1') return 'shop';
  const pageParam = params.get('page');
  if (pageParam === 'home' || pageParam === 'shop' || pageParam === 'battle' || pageParam === 'settlement') {
    return pageParam;
  }
  return 'home';
}

export function App() {
  const [activePage, setActivePage] = useState<PageId>(getInitialPage);
  const [viewportMode, setViewportMode] = useState<ViewportMode>('desktop');
  const [barCollapsed, setBarCollapsed] = useState(false);
  const [tuningOpen, setTuningOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [showGuides, setShowGuides] = useState(false);

  const [config, setConfig] = useState<PaceConfig>(DEFAULT_PACE_CONFIG);
  const [shopState, setShopState] = useState<ShopState>(createInitialShopState);
  const [battleScript, setBattleScript] = useState<BattleScriptId>('standard');
  const [replayNonce, setReplayNonce] = useState(1);
  const [standaloneOutcome, setStandaloneOutcome] = useState<SettlementOutcome>('victory');

  const [transientError, setTransientError] = useState<{ id: number; text: string } | null>(null);
  const errorTimerRef = useRef<number | null>(null);

  const triggerShopError = useCallback((msg: string) => {
    const id = Date.now();
    setTransientError({ id, text: msg });
    if (errorTimerRef.current) window.clearTimeout(errorTimerRef.current);
    errorTimerRef.current = window.setTimeout(() => {
      setTransientError((cur) => (cur && cur.id === id ? null : cur));
    }, 1400);
  }, []);

  // Mirror current page state onto document.body.dataset.state for testability
  useEffect(() => {
    document.body.dataset.state = activePage === 'home' ? 'title' : activePage === 'settlement' ? 'gameover' : 'playing';
  }, [activePage]);

  // Keyboard Enter / Space on Home starts directly into Shop
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (activePage === 'home' && !exportOpen && (e.key === 'Enter' || e.key === ' ')) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'BUTTON' || tag === 'INPUT') return;
        e.preventDefault();
        sfx.play('click');
        setActivePage('shop');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activePage, exportOpen]);

  const handleCycleSpeed = useCallback(() => {
    setConfig((prev) => ({
      ...prev,
      speedMultiplier: prev.speedMultiplier === 1 ? 2 : prev.speedMultiplier === 2 ? 3 : 1,
    }));
  }, []);

  const handleReplayBattle = useCallback(() => {
    if (activePage !== 'battle') {
      setActivePage('battle');
    }
    setReplayNonce((n) => n + 1);
  }, [activePage]);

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
    setActivePage('shop');
  }, [battleScript]);

  const isMobilePreview = viewportMode === 'mobile';

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#12171f]">
      {/* Collapsible Prototype Control Bar (strictly outside/above the game stage) */}
      <PrototypeControlBar
        collapsed={barCollapsed}
        onToggleCollapse={() => setBarCollapsed((v) => !v)}
        activePage={activePage}
        onSelectPage={setActivePage}
        viewportMode={viewportMode}
        onSelectViewport={setViewportMode}
        tuningOpen={tuningOpen}
        onToggleTuning={() => setTuningOpen((v) => !v)}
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

      {/* Workspace Body: Game Stage + Optional Right Tuning Drawer */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <main className="relative flex min-w-0 flex-1 items-center justify-center overflow-hidden bg-[#10151c] p-2 sm:p-3">
          {/* Aspect-Ratio Stage Container (16:9 Desktop or Mobile Landscape/Narrow Frame) */}
          <div
            data-testid="prototype-stage"
            data-viewport={viewportMode}
            className={`relative overflow-hidden border-[3px] border-slate-800 shadow-2xl transition-all duration-200 ${
              isMobilePreview
                ? 'h-full max-h-[820px] w-full max-w-[430px] rounded-[28px] border-[5px] border-slate-700'
                : 'aspect-video max-h-full w-full max-w-[1440px] rounded-xl'
            }`}
          >
            {activePage === 'home' && (
              <HomeScreen
                config={config}
                showGuides={showGuides}
                onToggleGuides={() => setShowGuides((v) => !v)}
                onChangeSpeed={(sp) => setConfig((prev) => ({ ...prev, speedMultiplier: sp }))}
                onStartArena={() => setActivePage('shop')}
                onStartTournament={() => {
                  setBattleScript('skills_chain');
                  setActivePage('shop');
                }}
              />
            )}

            {activePage === 'shop' && (
              <ShopScreen
                shopState={shopState}
                onUpdateShop={setShopState}
                config={config}
                showGuides={showGuides}
                onEndTurn={() => {
                  setReplayNonce((n) => n + 1);
                  setActivePage('battle');
                }}
                onReturnHome={() => setActivePage('home')}
                onOpenTuning={() => setTuningOpen(true)}
                transientError={transientError}
                onTriggerError={triggerShopError}
                isCompactViewport={isMobilePreview}
              />
            )}

            {activePage === 'battle' && (
              <BattleScreen
                scriptId={battleScript}
                onSelectScript={handleSelectBattleScript}
                config={config}
                replayNonce={replayNonce}
                onReplay={handleReplayBattle}
                onCycleSpeed={handleCycleSpeed}
                onContinueAfterBattle={handleContinueAfterBattle}
                onReturnHome={() => setActivePage('home')}
                showGuides={showGuides}
                isCompactViewport={isMobilePreview}
              />
            )}

            {activePage === 'settlement' && (
              <div className="relative h-full w-full overflow-hidden">
                <MeadowBackdrop variant="battle" showGuides={showGuides} />
                <SettlementOverlay
                  outcome={standaloneOutcome}
                  roundNumber={shopState.turn}
                  winsBefore={shopState.wins}
                  heartsBefore={shopState.hearts}
                  standaloneMode
                  onSelectOutcome={(next) => {
                    sfx.play(next === 'victory' ? 'victory' : next === 'defeat' ? 'defeat' : 'draw');
                    setStandaloneOutcome(next);
                  }}
                  onContinue={() => {
                    sfx.play('click');
                    setActivePage('shop');
                  }}
                  onReplay={() => {
                    sfx.play('click');
                    setReplayNonce((n) => n + 1);
                    setActivePage('battle');
                  }}
                />
              </div>
            )}
          </div>
        </main>

        {/* Collapsible Live Tuning Drawer */}
        <TuningDrawer
          open={tuningOpen}
          config={config}
          onChangeConfig={setConfig}
          onReplay={handleReplayBattle}
          onClose={() => setTuningOpen(false)}
        />
      </div>

      {/* Golden Spec JSON Export Modal */}
      <SpecExportModal open={exportOpen} config={config} onClose={() => setExportOpen(false)} />
    </div>
  );
}

export default App;
