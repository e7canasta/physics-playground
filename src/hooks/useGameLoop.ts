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

  const animationFrameRef = useRef<number | null>(null);

  useEffect(() => {
    if (!engine || !runner) return;

    if (isPlaying && !isFinished) {
      // Start the physics runner
      Matter.Runner.run(runner, engine);

      // Game loop with performance monitoring
      const gameLoop = () => {
        perfBudget.startFrame();

        const currentTime = performance.now();
        const elapsed = currentTime - startTime;

        // Update time in store
        updateTime(elapsed);

        // Process delayed events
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
  ]);
}
