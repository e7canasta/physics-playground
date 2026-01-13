import { useEffect, useRef } from 'react';
import Matter from 'matter-js';
import { useGameStore } from '@/store/gameStore';
import { perfBudget } from '@/lib/performance/PerformanceBudget';

/**
 * Hook that manages the game loop:
 * - Starts/stops the physics runner
 * - Checks win condition every frame
 * - Processes delayed events
 * - Updates time
 */
export function useGameLoop(
  engine: Matter.Engine | null,
  runner: Matter.Runner | null
) {
  const isPlaying = useGameStore((state) => state.isPlaying);
  const isFinished = useGameStore((state) => state.isFinished);
  const winCondition = useGameStore((state) => state.winCondition);
  const startTime = useGameStore((state) => state.startTime);
  const eventQueue = useGameStore((state) => state.eventQueue);
  const endGame = useGameStore((state) => state.endGame);
  const updateTime = useGameStore((state) => state.updateTime);

  // Turn system state and actions (Phase 1)
  const turnState = useGameStore((state) => state.turnState);
  const incrementTick = useGameStore((state) => state.incrementTick);
  const processCommandQueue = useGameStore((state) => state.processCommandQueue);
  const updateTurnTimer = useGameStore((state) => state.updateTurnTimer);
  const checkPhaseTransitions = useGameStore((state) => state.checkPhaseTransitions);

  const animationFrameRef = useRef<number | null>(null);

  useEffect(() => {
    if (!engine || !runner) return;

    if (isPlaying && !isFinished) {
      // Start the physics runner
      Matter.Runner.run(runner, engine);

      // Game loop with performance monitoring
      const gameLoop = () => {
        perfBudget.startFrame();

        // 1. TICK INCREMENT (deterministic counter) - Phase 1
        perfBudget.measure('tick', () => {
          incrementTick();
        });

        const currentTime = performance.now();
        const elapsed = currentTime - startTime;

        // Update time in store
        updateTime(elapsed);

        // 2. TURN TIMER UPDATE - Phase 1
        if (turnState.enabled && turnState.phase === 'your-turn') {
          updateTurnTimer();
        }

        // 3. COMMAND QUEUE PROCESSING (realtime commands) - Only for continuous mode
        // In turn-based mode, commands execute during 'simulating' phase via checkPhaseTransitions
        if (turnState.enabled && turnState.mode === 'continuous') {
          perfBudget.measure('command-queue', () => {
            processCommandQueue();
          });
        }

        // 4. PROCESS DELAYED EVENTS (existing system - level events)
        perfBudget.measure('gameLogic', () => {
          eventQueue.forEach((event, index) => {
            if (!event.executed && elapsed >= event.delay) {
              console.log(`[useGameLoop] Executing event ${index} at ${(elapsed / 1000).toFixed(2)}s (delay was ${(event.delay / 1000).toFixed(2)}s)`);
              event.action();
              event.executed = true;
            }
          });

          // Check win condition
          if (winCondition && winCondition()) {
            endGame(true);
            return; // Stop loop
          }
        });

        // 5. TURN PHASE TRANSITIONS - Phase 1 (basic)
        if (turnState.enabled) {
          checkPhaseTransitions();
        }

        perfBudget.endFrame();

        // Continue loop if still playing
        if (useGameStore.getState().isPlaying && !useGameStore.getState().isFinished) {
          animationFrameRef.current = requestAnimationFrame(gameLoop);
        }
      };

      // Start the game loop
      animationFrameRef.current = requestAnimationFrame(gameLoop);
    } else {
      // Stop the physics runner
      Matter.Runner.stop(runner);

      // Cancel animation frame
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
    }

    // Cleanup
    return () => {
      if (runner) {
        Matter.Runner.stop(runner);
      }
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [
    engine,
    runner,
    isPlaying,
    isFinished,
    winCondition,
    startTime,
    eventQueue,
    endGame,
    updateTime,
    turnState,
    incrementTick,
    processCommandQueue,
    updateTurnTimer,
    checkPhaseTransitions,
  ]);
}
