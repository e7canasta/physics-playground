/**
 * Command Queue Operations
 *
 * Utilities for managing the realtime command queue with deterministic execution.
 */

import type { RealtimeCommand, CommandStatus } from '@/types/turn';
import type { GameAction } from '@/types/game';

/**
 * Create a new realtime command
 */
export function createRealtimeCommand(
  command: string,
  currentTick: number,
  executionBufferTicks: number = 60
): RealtimeCommand {
  return {
    id: crypto.randomUUID(),
    command,
    status: 'pending-api',
    submittedAtTick: currentTick,
    executeAtTick: currentTick + executionBufferTicks,
  };
}

/**
 * Update command status
 */
export function updateCommandStatus(
  queue: RealtimeCommand[],
  commandId: string,
  status: CommandStatus,
  updates?: {
    action?: GameAction;
    error?: string;
    executedAtTick?: number;
  }
): RealtimeCommand[] {
  return queue.map((cmd) =>
    cmd.id === commandId
      ? {
          ...cmd,
          status,
          ...updates,
        }
      : cmd
  );
}

/**
 * Get commands ready to execute at current tick
 */
export function getReadyCommands(
  queue: RealtimeCommand[],
  currentTick: number
): RealtimeCommand[] {
  return queue.filter(
    (cmd) => cmd.status === 'ready' && cmd.executeAtTick === currentTick
  );
}

/**
 * Mark command as executed
 */
export function markCommandExecuted(
  queue: RealtimeCommand[],
  commandId: string,
  executedAtTick: number
): RealtimeCommand[] {
  return updateCommandStatus(queue, commandId, 'executed', { executedAtTick });
}

/**
 * Cleanup old executed commands
 * Keeps only commands executed within the last N ticks (default: 300 = 5 seconds)
 */
export function cleanupOldCommands(
  queue: RealtimeCommand[],
  currentTick: number,
  keepTicks: number = 300
): RealtimeCommand[] {
  return queue.filter(
    (cmd) =>
      cmd.status !== 'executed' ||
      (cmd.executedAtTick && currentTick - cmd.executedAtTick < keepTicks)
  );
}

/**
 * Get queue statistics
 */
export function getQueueStats(queue: RealtimeCommand[]) {
  return {
    total: queue.length,
    pendingApi: queue.filter((c) => c.status === 'pending-api').length,
    ready: queue.filter((c) => c.status === 'ready').length,
    executed: queue.filter((c) => c.status === 'executed').length,
    failed: queue.filter((c) => c.status === 'failed').length,
  };
}

/**
 * Validate command can be added to queue
 */
export function canAddCommand(
  commandsThisTurn: number,
  maxCommandsPerTurn?: number
): { canAdd: boolean; reason?: string } {
  if (maxCommandsPerTurn !== undefined && commandsThisTurn >= maxCommandsPerTurn) {
    return {
      canAdd: false,
      reason: `Maximum commands per turn reached (${maxCommandsPerTurn})`,
    };
  }

  return { canAdd: true };
}

/**
 * Format tick as seconds (for display)
 */
export function ticksToSeconds(ticks: number, fps: number = 60): number {
  return ticks / fps;
}

/**
 * Format seconds to ticks
 */
export function secondsToTicks(seconds: number, fps: number = 60): number {
  return Math.round(seconds * fps);
}
