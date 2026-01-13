/**
 * Turn Management System
 *
 * State machine for turn-based gameplay with phase transitions.
 */

import type { TurnPhase, TurnRecord, TurnResult } from '@/types/turn';

/**
 * Turn phase transition rules
 */
export const PHASE_TRANSITIONS: Record<TurnPhase, TurnPhase[]> = {
  planning: ['your-turn'],
  'your-turn': ['simulating'],
  simulating: ['results'],
  results: ['your-turn', 'planning'],
};

/**
 * Validate phase transition
 */
export function canTransitionToPhase(
  currentPhase: TurnPhase,
  nextPhase: TurnPhase
): boolean {
  const allowedTransitions = PHASE_TRANSITIONS[currentPhase];
  return allowedTransitions.includes(nextPhase);
}

/**
 * Get next phase in normal flow
 */
export function getNextPhase(currentPhase: TurnPhase): TurnPhase | null {
  switch (currentPhase) {
    case 'planning':
      return 'your-turn';
    case 'your-turn':
      return 'simulating';
    case 'simulating':
      return 'results';
    case 'results':
      return null; // Needs manual decision (next turn or end)
    default:
      return null;
  }
}

/**
 * Create a turn record
 */
export function createTurnRecord(
  turnNumber: number,
  startTick: number,
  endTick: number,
  commands: string[],
  result: TurnResult
): TurnRecord {
  return {
    turnNumber,
    startTick,
    endTick,
    commandsIssued: commands,
    duration: ((endTick - startTick) / 60) * 1000, // Convert ticks to ms
    result,
  };
}

/**
 * Check if turn should timeout
 */
export function shouldTurnTimeout(
  turnStartTick: number,
  currentTick: number,
  turnDurationTicks: number
): boolean {
  const elapsed = currentTick - turnStartTick;
  return elapsed >= turnDurationTicks;
}

/**
 * Calculate remaining turn time
 */
export function calculateRemainingTime(
  turnStartTick: number,
  currentTick: number,
  turnDurationTicks: number
): { ticks: number; seconds: number; percentage: number } {
  const elapsed = currentTick - turnStartTick;
  const remaining = Math.max(0, turnDurationTicks - elapsed);
  const percentage = turnDurationTicks > 0 ? (remaining / turnDurationTicks) * 100 : 0;

  return {
    ticks: remaining,
    seconds: remaining / 60,
    percentage,
  };
}

/**
 * Check if simulation phase should end
 * Simulation ends when:
 * - All commands in queue have been executed
 * - Physics simulation time has elapsed
 * - Win condition met (handled externally)
 */
export function shouldEndSimulation(
  simulationStartTick: number,
  currentTick: number,
  physicsSimulationTicks: number,
  hasExecutingCommands: boolean
): boolean {
  const elapsed = currentTick - simulationStartTick;

  // If commands are still executing, don't end yet
  if (hasExecutingCommands) {
    return false;
  }

  // If physics simulation time has elapsed
  if (elapsed >= physicsSimulationTicks) {
    return true;
  }

  return false;
}

/**
 * Get phase display info
 */
export function getPhaseDisplayInfo(phase: TurnPhase): {
  label: string;
  color: string;
  icon: string;
} {
  switch (phase) {
    case 'planning':
      return { label: 'Planning', color: 'blue', icon: '📝' };
    case 'your-turn':
      return { label: 'Your Turn', color: 'green', icon: '⏱️' };
    case 'simulating':
      return { label: 'Simulating', color: 'yellow', icon: '⚙️' };
    case 'results':
      return { label: 'Results', color: 'purple', icon: '📊' };
    default:
      return { label: 'Unknown', color: 'gray', icon: '❓' };
  }
}

/**
 * Validate turn configuration
 */
export function validateTurnConfig(config: {
  turnDuration?: number;
  maxCommandsPerTurn?: number;
  physicsSimulationTime?: number;
}): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (config.turnDuration !== undefined && config.turnDuration <= 0) {
    errors.push('Turn duration must be positive');
  }

  if (
    config.maxCommandsPerTurn !== undefined &&
    config.maxCommandsPerTurn <= 0
  ) {
    errors.push('Max commands per turn must be positive');
  }

  if (
    config.physicsSimulationTime !== undefined &&
    config.physicsSimulationTime <= 0
  ) {
    errors.push('Physics simulation time must be positive');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
