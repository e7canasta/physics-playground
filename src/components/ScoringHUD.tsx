/**
 * Scoring HUD Component
 *
 * Displays live scoring information during gameplay based on level's scoring mode.
 */

import { useGameStore } from '@/store/gameStore';
import { LEVELS } from '@/lib/levels';

export function ScoringHUD() {
  const currentLevelId = useGameStore((state) => state.currentLevelId);
  const plannedActions = useGameStore((state) => state.plannedActions);
  const time = useGameStore((state) => state.time);

  if (currentLevelId === null) return null;

  const level = LEVELS[currentLevelId];
  if (!level || !level.scoring) return null;

  const config = level.scoring;
  const commandsUsed = plannedActions.length;
  const timeElapsed = time / 1000;

  return (
    <div className="scoring-hud bg-gray-800/90 backdrop-blur rounded-lg p-4 shadow-lg">
      {/* Golf Mode */}
      {config.mode === 'golf' && config.par !== undefined && (
        <div className="golf-display">
          <div className="text-xs text-gray-400 mb-1">Command Efficiency</div>
          <div className="flex items-baseline gap-2">
            <span
              className={`text-2xl font-bold ${
                commandsUsed <= config.par
                  ? 'text-green-400'
                  : commandsUsed <= (config.bogey ?? config.par + 2)
                  ? 'text-yellow-400'
                  : 'text-red-400'
              }`}
            >
              {commandsUsed}
            </span>
            <span className="text-gray-400 text-sm">/ Par {config.par}</span>
          </div>

          {/* Delta Display */}
          <div className="mt-2 text-sm">
            {commandsUsed - config.par === 0 && (
              <span className="text-blue-400">⚪ Par</span>
            )}
            {commandsUsed - config.par === -1 && (
              <span className="text-green-400">🟢 Birdie!</span>
            )}
            {commandsUsed - config.par <= -2 && (
              <span className="text-green-500 font-semibold">🔵 Eagle!!</span>
            )}
            {commandsUsed - config.par > 0 && (
              <span className="text-red-400">
                🔴 +{commandsUsed - config.par} over par
              </span>
            )}
          </div>
        </div>
      )}

      {/* Chess Mode */}
      {config.mode === 'chess' && config.timeLimit !== undefined && (
        <div className="chess-display">
          <div className="text-xs text-gray-400 mb-1">Time Remaining</div>
          <div className="flex items-baseline gap-2">
            <span
              className={`text-2xl font-bold ${
                timeElapsed < (config.timePar ?? config.timeLimit * 0.5)
                  ? 'text-green-400'
                  : timeElapsed < config.timeLimit * 0.8
                  ? 'text-yellow-400'
                  : 'text-red-400'
              }`}
            >
              {timeElapsed.toFixed(1)}s
            </span>
            <span className="text-gray-400 text-sm">/ {config.timeLimit}s</span>
          </div>

          {/* Progress Bar */}
          <div className="mt-2 w-full bg-gray-700 rounded-full h-2 overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                timeElapsed < config.timeLimit * 0.8
                  ? 'bg-green-500'
                  : timeElapsed < config.timeLimit
                  ? 'bg-yellow-500'
                  : 'bg-red-500'
              }`}
              style={{
                width: `${Math.min((timeElapsed / config.timeLimit) * 100, 100)}%`,
              }}
            />
          </div>

          {/* Par Time */}
          {config.timePar && (
            <div className="mt-2 text-xs text-gray-400">
              Target: {config.timePar}s
            </div>
          )}
        </div>
      )}

      {/* Speedrun/Progressive Mode */}
      {config.mode === 'speedrun' && (
        <div className="speedrun-display space-y-2">
          <div className="text-xs text-gray-400 mb-1">Performance</div>

          {/* Commands */}
          {config.par !== undefined && (
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-400">Commands:</span>
              <span
                className={
                  commandsUsed <= config.par ? 'text-green-400' : 'text-yellow-400'
                }
              >
                {commandsUsed} / {config.par}
              </span>
            </div>
          )}

          {/* Time */}
          {config.timePar !== undefined && (
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-400">Time:</span>
              <span
                className={
                  timeElapsed <= config.timePar ? 'text-green-400' : 'text-yellow-400'
                }
              >
                {timeElapsed.toFixed(1)}s / {config.timePar}s
              </span>
            </div>
          )}

          {/* World Record */}
          {config.worldRecord && (
            <div className="mt-2 pt-2 border-t border-gray-700">
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-500">WR:</span>
                <span className="text-purple-400">{config.worldRecord}s</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
