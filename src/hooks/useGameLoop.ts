import { useEffect, useRef } from 'react';
import Matter from 'matter-js';
import { useGameStore } from '@/store/gameStore';

/**
 * Hook that manages the game loop:
 * - Starts/stops the physics runner
 * - Checks win condition every frame
 * - Processes delayed events
 * - Updates time
 * - Handles pause/resume
 */
export function useGameLoop(
  engine: Matter.Engine | null,
  runner: Matter.Runner | null
) {
  const simulationState = useGameStore((state) => state.simulationState);
  const winCondition = useGameStore((state) => state.winCondition);
  const startTime = useGameStore((state) => state.startTime);
  const totalPausedTime = useGameStore((state) => state.totalPausedTime);
  const eventQueue = useGameStore((state) => state.eventQueue);
  const endGame = useGameStore((state) => state.endGame);
  const updateTime = useGameStore((state) => state.updateTime);

  const animationFrameRef = useRef<number | null>(null);

  useEffect(() => {
    if (!engine || !runner) return;

    // STATE: running
    if (simulationState === 'running') {
      // Start physics
      Matter.Runner.run(runner, engine);

      // Start game loop
      const gameLoop = () => {
        const currentTime = performance.now();

        // Correct elapsed time accounting for pauses
        const elapsed = currentTime - startTime - totalPausedTime;

        // Update time in store
        updateTime(elapsed);

        // Process delayed events (only if not executed yet)
        eventQueue.forEach((event, index) => {
          if (!event.executed && elapsed >= event.delay) {
            console.log(
              `[useGameLoop] Executing event ${index} at ${(elapsed / 1000).toFixed(2)}s (delay was ${(event.delay / 1000).toFixed(2)}s)`
            );
            event.action();
            event.executed = true;
          }
        });

        // Check win condition
        if (winCondition && winCondition()) {
          endGame(true);
          return; // Stop loop
        }

        // Continue loop if still running
        const currentState = useGameStore.getState().simulationState;
        if (currentState === 'running') {
          animationFrameRef.current = requestAnimationFrame(gameLoop);
        }
      };

      animationFrameRef.current = requestAnimationFrame(gameLoop);
    }
    // STATE: paused
    else if (simulationState === 'paused') {
      // Stop physics runner (freezes simulation)
      Matter.Runner.stop(runner);

      // Stop game loop
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }

      // NOTE: We do NOT clear the world!
      // Matter.js renderer keeps drawing the frozen state
      // User can now add/remove ghost bodies
    }
    // STATE: idle or finished
    else {
      Matter.Runner.stop(runner);
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
    }

    // Cleanup
    return () => {
      Matter.Runner.stop(runner);
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [
    engine,
    runner,
    simulationState,
    startTime,
    totalPausedTime,
    winCondition,
    eventQueue,
    endGame,
    updateTime,
  ]);
}
