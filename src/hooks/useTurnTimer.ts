/**
 * Turn Timer Hook
 *
 * Provides turn timer state for UI components with formatted display values.
 */

import { useGameStore } from '@/store/gameStore';
import { calculateRemainingTime } from '@/lib/turn/manager';

/**
 * Hook to get formatted turn timer information
 */
export function useTurnTimer() {
  const turnState = useGameStore((state) => state.turnState);

  if (!turnState.enabled || turnState.phase !== 'your-turn') {
    return {
      isActive: false,
      remainingTicks: 0,
      remainingSeconds: 0,
      remainingPercentage: 0,
      totalSeconds: 0,
      elapsedSeconds: 0,
      isWarning: false,
      isCritical: false,
    };
  }

  const { ticks, seconds, percentage } = calculateRemainingTime(
    turnState.turnStartTick,
    turnState.currentTick,
    turnState.turnDurationTicks
  );

  const totalSeconds = turnState.turnDurationTicks / 60;
  const elapsedSeconds = totalSeconds - seconds;

  // Warning: less than 25% time remaining
  const isWarning = percentage < 25 && percentage >= 10;

  // Critical: less than 10% time remaining
  const isCritical = percentage < 10;

  return {
    isActive: true,
    remainingTicks: ticks,
    remainingSeconds: seconds,
    remainingPercentage: percentage,
    totalSeconds,
    elapsedSeconds,
    isWarning,
    isCritical,
  };
}

/**
 * Hook to get turn history
 */
export function useTurnHistory() {
  const turnHistory = useGameStore((state) => state.turnState.turnHistory);
  const currentTurn = useGameStore((state) => state.turnState.currentTurn);

  return {
    history: turnHistory,
    currentTurn,
    totalTurns: turnHistory.length,
    lastTurn: turnHistory[turnHistory.length - 1] || null,
  };
}

/**
 * Hook to get command queue status
 */
export function useCommandQueueStatus() {
  const commandQueue = useGameStore((state) => state.turnState.commandQueue);
  const commandsThisTurn = useGameStore((state) => state.turnState.commandsThisTurn);
  const maxCommandsPerTurn = useGameStore(
    (state) => state.turnState.maxCommandsPerTurn
  );

  const pending = commandQueue.filter((c) => c.status === 'pending-api').length;
  const ready = commandQueue.filter((c) => c.status === 'ready').length;
  const executed = commandQueue.filter((c) => c.status === 'executed').length;
  const failed = commandQueue.filter((c) => c.status === 'failed').length;

  const canAddMore =
    maxCommandsPerTurn === undefined || commandsThisTurn < maxCommandsPerTurn;

  return {
    total: commandQueue.length,
    pending,
    ready,
    executed,
    failed,
    commandsThisTurn,
    maxCommandsPerTurn,
    canAddMore,
  };
}

/**
 * Hook to get current turn phase
 */
export function useTurnPhase() {
  const phase = useGameStore((state) => state.turnState.phase);
  const enabled = useGameStore((state) => state.turnState.enabled);

  return {
    phase,
    enabled,
    isPlanning: phase === 'planning',
    isYourTurn: phase === 'your-turn',
    isSimulating: phase === 'simulating',
    isResults: phase === 'results',
  };
}
