import { useEffect, useRef } from 'react';
import { usePhysicsEngine } from '@/hooks/usePhysicsEngine';
import { useGameLoop } from '@/hooks/useGameLoop';
import { useGameStore } from '@/store/gameStore';
import { LEVELS } from '@/lib/levels';
import { TurnTimer, CommandCounter, PhaseIndicator, TurnHistory } from '@/components/TurnUI';
import { ScoringHUD } from '@/components/ScoringHUD';
import { LevelResults } from '@/components/LevelResults';
import { TurnControlPanel } from '@/components/TurnControlPanel';
import { TurnToolbar } from '@/components/TurnToolbar';

export default function Canvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { engine, runner, isReady } = usePhysicsEngine(containerRef);
  const setEngine = useGameStore((state) => state.setEngine);
  const pendingLevelId = useGameStore((state) => state.pendingLevelId);
  const loadLevel = useGameStore((state) => state.loadLevel);
  const isPlaying = useGameStore((state) => state.isPlaying);
  const isFinished = useGameStore((state) => state.isFinished);
  const time = useGameStore((state) => state.time);
  const currentLevelId = useGameStore((state) => state.currentLevelId);
  const reset = useGameStore((state) => state.reset);
  const selectLevel = useGameStore((state) => state.selectLevel);
  const turnState = useGameStore((state) => state.turnState);

  // Initialize engine in store (only once)
  const engineInitialized = useRef(false);
  useEffect(() => {
    if (engine && isReady && !engineInitialized.current) {
      setEngine(engine);
      engineInitialized.current = true;

      // REMOVED: Redundant turn config application
      // loadLevel() already handles enableTurnSystem/disableTurnSystem
      // The double call was causing race conditions and state corruption
      console.log('[Canvas] Engine initialized');
    }
  }, [engine, isReady, setEngine]);

  // Load pending level when engine is ready (only once per pendingLevelId change)
  const loadedLevelRef = useRef<number | null>(null);

  useEffect(() => {
    // Reset ref when pendingLevelId becomes null
    if (pendingLevelId === null) {
      loadedLevelRef.current = null;
      return;
    }

    // Load level only if it hasn't been loaded yet
    if (engine && isReady && loadedLevelRef.current !== pendingLevelId) {
      const level = LEVELS[pendingLevelId];
      if (level) {
        loadLevel(pendingLevelId, level);
        loadedLevelRef.current = pendingLevelId;
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [engine, isReady, pendingLevelId]); // Intentionally omit loadLevel to prevent loop

  // Start game loop
  useGameLoop(engine, runner);

  // Handlers for LevelResults
  const handleRetry = () => {
    reset();
  };

  const handleNextLevel = () => {
    if (currentLevelId !== null && currentLevelId < LEVELS.length - 1) {
      selectLevel(currentLevelId + 1);
    }
  };

  return (
    <div className="flex-1 relative flex">
      {/* Main Canvas Area */}
      <div className="flex-1 relative flex items-center justify-center p-2">
        <div
          ref={containerRef}
          className="w-full h-full bg-white neo-border shadow-neo flex justify-center items-center relative overflow-hidden"
        >
          {/* Matter.js canvas will be injected here */}
        </div>

        {/* Turn Toolbar - Centered at top */}
        <TurnToolbar />

        {/* Status Badge */}
        <div className="absolute top-6 right-8 pointer-events-none z-20">
          <div className="bg-white border-2 border-black shadow-neo-sm px-4 py-2 font-black text-sm uppercase tracking-widest flex items-center gap-2">
            {isFinished && (
              <>
                <div className="w-3 h-3 bg-green-500 rounded-full border border-black"></div>
                FINISHED
              </>
            )}
            {isPlaying && !isFinished && (
              <>
                <div className="w-3 h-3 bg-yellow-500 rounded-full border border-black animate-pulse"></div>
                RUNNING
              </>
            )}
            {!isPlaying && !isFinished && (
              <>
                <div className="w-3 h-3 bg-red-500 rounded-full border border-black"></div>
                READY
              </>
            )}
          </div>
        </div>

        {/* Timer (legacy - shown when turn system is not enabled) */}
        {!turnState.enabled && (isPlaying || isFinished) && (
          <div className="absolute top-20 right-8 pointer-events-none z-20">
            <div className="bg-white border-2 border-black shadow-neo-sm px-4 py-2 font-mono text-lg font-bold">
              {(time / 1000).toFixed(2)}s
            </div>
          </div>
        )}

        {/* Turn System UI - Top Left (legacy indicators) */}
        {turnState.enabled && !turnState.enabled && ( // Hide when new UI is shown
          <div className="absolute top-6 left-8 z-20 space-y-3">
            <PhaseIndicator />
            {turnState.phase === 'your-turn' && <TurnTimer />}
            <CommandCounter />
          </div>
        )}

        {/* Scoring HUD - Top Right (below status badge) */}
        <div className="absolute top-32 right-8 z-20">
          <ScoringHUD />
        </div>

        {/* Turn History - Bottom Left */}
        {turnState.enabled && turnState.turnHistory.length > 0 && (
          <div className="absolute bottom-6 left-8 z-20 max-w-xs">
            <TurnHistory />
          </div>
        )}

        {/* Level Results Modal */}
        <LevelResults onRetry={handleRetry} onNextLevel={handleNextLevel} />
      </div>

      {/* Turn Control Panel - Right Side */}
      <TurnControlPanel />
    </div>
  );
}
