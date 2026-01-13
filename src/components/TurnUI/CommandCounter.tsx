/**
 * Command Counter Component
 *
 * Shows commands used this turn and optional max limit.
 */

import { useCommandQueueStatus } from '@/hooks/useTurnTimer';

export function CommandCounter() {
  const status = useCommandQueueStatus();

  if (status.total === 0 && status.commandsThisTurn === 0) {
    return null;
  }

  const hasLimit = status.maxCommandsPerTurn !== undefined;
  const isNearLimit =
    hasLimit && status.commandsThisTurn >= (status.maxCommandsPerTurn ?? 0) * 0.8;
  const isAtLimit = !status.canAddMore;

  const counterColor = isAtLimit
    ? 'text-red-500'
    : isNearLimit
    ? 'text-yellow-500'
    : 'text-blue-400';

  return (
    <div className="command-counter bg-gray-800 rounded-lg p-4 shadow-lg">
      {/* Commands Counter */}
      <div className="flex items-center justify-between mb-3">
        <span className="text-gray-400 text-sm font-medium">Commands:</span>
        <span className={`text-xl font-bold ${counterColor}`}>
          {status.commandsThisTurn}
          {hasLimit && ` / ${status.maxCommandsPerTurn}`}
        </span>
      </div>

      {/* Queue Status */}
      {status.total > 0 && (
        <div className="space-y-1 text-xs">
          <div className="flex justify-between text-gray-400">
            <span>⏳ Pending API:</span>
            <span className="text-gray-300">{status.pending}</span>
          </div>
          <div className="flex justify-between text-gray-400">
            <span>⚡ Ready:</span>
            <span className="text-green-400">{status.ready}</span>
          </div>
          <div className="flex justify-between text-gray-400">
            <span>✓ Executed:</span>
            <span className="text-blue-400">{status.executed}</span>
          </div>
          {status.failed > 0 && (
            <div className="flex justify-between text-gray-400">
              <span>✗ Failed:</span>
              <span className="text-red-400">{status.failed}</span>
            </div>
          )}
        </div>
      )}

      {/* Warning */}
      {isAtLimit && (
        <div className="mt-2 text-xs text-red-400">
          ⚠️ Command limit reached!
        </div>
      )}
    </div>
  );
}
