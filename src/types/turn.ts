/**
 * Turn-Based System Types
 *
 * Enables Worms-style turn-based gameplay with deterministic tick-based execution.
 * Commands are queued during turn windows and executed at specific physics ticks.
 */

import { GameAction } from './game';

/**
 * Turn gameplay modes
 */
export type TurnMode = 'continuous' | 'turn-based';

/**
 * Turn phase states
 */
export type TurnPhase = 'planning' | 'your-turn' | 'simulating' | 'results';

/**
 * Realtime command execution statuses
 */
export type CommandStatus = 'pending-api' | 'ready' | 'executed' | 'failed';

/**
 * Turn result outcomes
 */
export type TurnResult = 'win' | 'continue' | 'timeout';

/**
 * Realtime command queued during gameplay
 *
 * Commands are submitted during turn windows and executed at specific ticks
 * to maintain determinism despite API latency.
 */
export interface RealtimeCommand {
  /** Unique command ID */
  id: string;

  /** Original natural language command */
  command: string;

  /** Execution status */
  status: CommandStatus;

  /** Tick when user submitted command */
  submittedAtTick: number;

  /** Tick when command should execute (submittedAtTick + buffer) */
  executeAtTick: number;

  /** Actual tick when command was executed */
  executedAtTick?: number;

  /** Parsed action from API (when ready) */
  action?: GameAction;

  /** Error message if API call failed */
  error?: string;
}

/**
 * Turn history record
 *
 * Tracks what happened during a turn for replay and analysis.
 */
export interface TurnRecord {
  /** Turn number (1-indexed) */
  turnNumber: number;

  /** Tick when turn started */
  startTick: number;

  /** Tick when turn ended */
  endTick: number;

  /** Commands issued during turn (raw strings) */
  commandsIssued: string[];

  /** Duration in milliseconds (for display, not deterministic) */
  duration: number;

  /** Turn outcome */
  result: TurnResult;
}

/**
 * Turn system configuration
 *
 * Defines how a level uses the turn system (if at all).
 */
export interface TurnConfig {
  /** Gameplay mode */
  mode: TurnMode;

  // Turn-based mode settings
  /** Duration of each turn in seconds (e.g., 45) */
  turnDuration?: number;

  /** Maximum commands per turn (optional limit) */
  maxCommandsPerTurn?: number;

  /** Physics simulation time after turn ends (seconds) */
  physicsSimulationTime?: number;

  /** Buffer ticks between command submit and execute (default: 60 = 1s @ 60fps) */
  executionBufferTicks?: number;

  // Continuous mode settings
  /** Allow realtime commands during simulation */
  allowRealtimeCommands?: boolean;
}

/**
 * Turn system state
 *
 * Central state for turn management in gameStore.
 */
export interface TurnState {
  /** Turn system enabled */
  enabled: boolean;

  /** Current gameplay mode */
  mode: TurnMode;

  /** Current turn number (1-indexed) */
  currentTurn: number;

  /** Current phase */
  phase: TurnPhase;

  // Timing (deterministic)
  /** Current physics tick (increments every frame at 60fps) */
  currentTick: number;

  /** Tick when current turn started */
  turnStartTick: number;

  /** Maximum ticks per turn (turnDuration * 60) */
  turnDurationTicks: number;

  /** Calculated: duration - (currentTick - turnStartTick) */
  turnTimeRemaining: number;

  // Command tracking
  /** Commands issued this turn */
  commandsThisTurn: number;

  /** Optional command limit per turn */
  maxCommandsPerTurn?: number;

  /** Queued realtime commands awaiting execution */
  commandQueue: RealtimeCommand[];

  // History
  /** Past turn records */
  turnHistory: TurnRecord[];
}

/**
 * Turn system actions (for gameStore)
 */
export interface TurnActions {
  /** Enable turn system with config */
  enableTurnSystem: (config: TurnConfig) => void;

  /** Disable turn system */
  disableTurnSystem: () => void;

  /** Start a new turn */
  startTurn: () => void;

  /** End current turn (manual or timeout) */
  endTurn: () => void;

  /** Submit realtime command during turn */
  submitRealtimeCommand: (command: string) => Promise<void>;

  /** Process command queue (called each tick) */
  processCommandQueue: () => void;

  /** Increment tick counter (called each frame) */
  incrementTick: () => void;

  /** Update turn timer (called each frame during turn) */
  updateTurnTimer: () => void;

  /** Check and execute phase transitions */
  checkPhaseTransitions: () => void;

  /** Get current tick count */
  getCurrentTick: () => number;

  /** Continue to next turn from results phase */
  continueToNextTurn: () => void;
}
