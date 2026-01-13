/**
 * Turn History Component
 *
 * Displays past turns with summary information.
 */

import { useTurnHistory } from '@/hooks/useTurnTimer';

export function TurnHistory() {
  const { history, currentTurn } = useTurnHistory();

  if (history.length === 0) {
    return null;
  }

  return (
    <div className="turn-history bg-gray-800 rounded-lg p-4 shadow-lg">
      <h3 className="text-sm font-semibold text-gray-300 mb-3">
        Turn History (Turn {currentTurn})
      </h3>

      <div className="space-y-2 max-h-64 overflow-y-auto">
        {history.map((turn) => {
          const resultColor =
            turn.result === 'win'
              ? 'text-green-400'
              : turn.result === 'timeout'
              ? 'text-yellow-400'
              : 'text-gray-400';

          const resultIcon =
            turn.result === 'win' ? '🏆' : turn.result === 'timeout' ? '⏱️' : '▶️';

          return (
            <div
              key={turn.turnNumber}
              className="bg-gray-700 rounded p-3 text-xs"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-semibold text-white">
                  Turn {turn.turnNumber}
                </span>
                <span className={`font-medium ${resultColor}`}>
                  {resultIcon} {turn.result}
                </span>
              </div>

              <div className="space-y-1 text-gray-400">
                <div className="flex justify-between">
                  <span>Commands:</span>
                  <span className="text-gray-300">
                    {turn.commandsIssued.length}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Duration:</span>
                  <span className="text-gray-300">
                    {(turn.duration / 1000).toFixed(1)}s
                  </span>
                </div>
              </div>

              {turn.commandsIssued.length > 0 && (
                <details className="mt-2">
                  <summary className="cursor-pointer text-blue-400 hover:text-blue-300">
                    Commands ({turn.commandsIssued.length})
                  </summary>
                  <ul className="mt-1 ml-4 space-y-1">
                    {turn.commandsIssued.map((cmd, i) => (
                      <li key={i} className="text-gray-400">
                        • {cmd}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
