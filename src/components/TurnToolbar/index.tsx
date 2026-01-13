import { useGameStore } from '@/store/gameStore';

/**
 * Turn Toolbar - Compact turn controls for top of screen
 *
 * Shows phase, timer, and quick actions when turn system is active.
 */
export function TurnToolbar() {
  const turnState = useGameStore((state) => state.turnState);
  const startTurn = useGameStore((state) => state.startTurn);
  const endTurn = useGameStore((state) => state.endTurn);

  const isEnabled = turnState.enabled;

  if (!isEnabled) {
    return null; // Don't show if turn system not enabled
  }

  const { phase, turnTimeRemaining, commandsThisTurn, maxCommandsPerTurn, currentTurn } =
    turnState;

  const timeSeconds = Math.floor(turnTimeRemaining / 60);
  const isYourTurn = phase === 'your-turn';
  const isLowTime = timeSeconds <= 10;

  return (
    <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 pointer-events-auto">
      <div className="bg-white border-2 border-black shadow-neo-lg rounded-lg overflow-hidden">
        <div className="flex items-center divide-x-2 divide-black">
          {/* Phase Indicator */}
          <div
            className={`px-4 py-2 font-black text-sm uppercase tracking-wider ${
              phase === 'your-turn'
                ? 'bg-green-400'
                : phase === 'simulating'
                ? 'bg-yellow-400'
                : phase === 'results'
                ? 'bg-blue-400'
                : 'bg-gray-300'
            }`}
          >
            {phase === 'planning' && '📋 Planning'}
            {phase === 'your-turn' && '⏱️ Your Turn'}
            {phase === 'simulating' && '⚙️ Simulating'}
            {phase === 'results' && '🏆 Results'}
          </div>

          {/* Turn Number */}
          <div className="px-4 py-2 font-bold text-sm">
            Turn {currentTurn}
          </div>

          {/* Timer (only during your turn) */}
          {isYourTurn && (
            <div
              className={`px-4 py-2 font-mono font-bold text-sm ${
                isLowTime ? 'bg-red-400 animate-pulse' : ''
              }`}
            >
              ⏱️ {timeSeconds}s
            </div>
          )}

          {/* Command Counter */}
          <div className="px-4 py-2 font-bold text-sm">
            📝 {commandsThisTurn} {maxCommandsPerTurn ? `/ ${maxCommandsPerTurn}` : '/ ∞'}
          </div>

          {/* Actions */}
          <div className="px-2 py-1">
            {phase === 'planning' && (
              <button
                onClick={startTurn}
                className="px-3 py-1 bg-green-500 text-white font-bold text-xs border-2 border-black shadow-neo-sm hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all"
              >
                START
              </button>
            )}

            {phase === 'your-turn' && (
              <button
                onClick={() => {
                  if (window.confirm('End turn now?')) endTurn();
                }}
                className="px-3 py-1 bg-red-500 text-white font-bold text-xs border-2 border-black shadow-neo-sm hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all"
              >
                END TURN
              </button>
            )}

            {phase === 'simulating' && (
              <div className="px-3 py-1 text-xs font-bold text-gray-600">
                Running...
              </div>
            )}

            {phase === 'results' && (
              <div className="px-3 py-1 text-xs font-bold text-blue-600">
                Complete!
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
