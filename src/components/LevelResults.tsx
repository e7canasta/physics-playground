/**
 * Level Results Component
 *
 * Displays score breakdown after level completion with rank and details.
 */

import { useGameStore } from '@/store/gameStore';
import { LEVELS } from '@/lib/levels';
import { calculateScore } from '@/lib/scoring/calculator';
import { getRankColor, getRankLabel, formatScore, formatTime } from '@/lib/scoring/calculator';

interface LevelResultsProps {
  onRetry: () => void;
  onNextLevel: () => void;
}

export function LevelResults({ onRetry, onNextLevel }: LevelResultsProps) {
  const currentLevelId = useGameStore((state) => state.currentLevelId);
  const plannedActions = useGameStore((state) => state.plannedActions);
  const time = useGameStore((state) => state.time);
  const progress = useGameStore((state) => state.progress);
  const isFinished = useGameStore((state) => state.isFinished);

  if (!isFinished || currentLevelId === null) return null;

  const level = LEVELS[currentLevelId];
  if (!level) return null;

  const commandsUsed = plannedActions.length;
  const timeElapsedSeconds = time / 1000;

  // Calculate score
  let score = null;
  if (level.scoring) {
    score = calculateScore(level.scoring, {
      commandsUsed,
      timeElapsed: timeElapsedSeconds,
      completed: true,
      attempts: 1,
    });
  }

  const rankColor = score ? getRankColor(score.rank) : '#8E8E93';
  const rankLabel = score ? getRankLabel(score.rank) : 'Completed';

  // Check if this is a new best
  const previousScore = progress.scores?.[currentLevelId] ?? 0;
  const isNewBest = score && score.score > previousScore;

  const hasNextLevel = currentLevelId < LEVELS.length - 1;

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-gray-800 rounded-xl shadow-2xl p-8 max-w-md w-full mx-4">
        {/* Header */}
        <div className="text-center mb-6">
          <h2 className="text-3xl font-bold text-white mb-2">
            Level Complete! 🎉
          </h2>
          <p className="text-gray-400">{level.title}</p>
        </div>

        {/* Rank Display */}
        {score && (
          <div className="mb-6">
            <div className="flex items-center justify-center mb-4">
              <div
                className="text-6xl font-black"
                style={{ color: rankColor }}
              >
                {score.rank}
              </div>
            </div>
            <div className="text-center">
              <div className="text-gray-400 text-sm mb-1">{rankLabel}</div>
              <div className="text-2xl font-bold text-white">
                {formatScore(score.score)} points
              </div>
              {isNewBest && (
                <div className="text-green-400 text-sm mt-1 animate-pulse">
                  ✨ New Best Score!
                </div>
              )}
            </div>
          </div>
        )}

        {/* Score Breakdown */}
        <div className="bg-gray-700 rounded-lg p-4 mb-6 space-y-3">
          <div className="flex justify-between text-sm">
            <span className="text-gray-400">Commands Used:</span>
            <span className="text-white font-semibold">{commandsUsed}</span>
          </div>

          <div className="flex justify-between text-sm">
            <span className="text-gray-400">Time:</span>
            <span className="text-white font-semibold">
              {formatTime(timeElapsedSeconds)}
            </span>
          </div>

          {/* Mode-specific breakdown */}
          {score && level.scoring && (
            <>
              {level.scoring.mode === 'golf' && level.scoring.par !== undefined && (
                <div className="pt-3 border-t border-gray-600">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Par:</span>
                    <span className="text-white">{level.scoring.par}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Your Score:</span>
                    <span
                      className={
                        score.commandsDelta <= 0 ? 'text-green-400' : 'text-red-400'
                      }
                    >
                      {score.commandsDelta === 0 && 'Par'}
                      {score.commandsDelta < 0 && `${score.commandsDelta} (${score.golfLabel})`}
                      {score.commandsDelta > 0 && `+${score.commandsDelta}`}
                    </span>
                  </div>
                </div>
              )}

              {level.scoring.mode === 'chess' && (
                <div className="pt-3 border-t border-gray-600">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Time Efficiency:</span>
                    <span className="text-green-400">
                      {score.timeEfficiency ? `${(score.timeEfficiency * 100).toFixed(0)}%` : 'N/A'}
                    </span>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Actions */}
        <div className="space-y-2">
          {hasNextLevel && (
            <button
              onClick={onNextLevel}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-4 rounded-lg transition-colors"
            >
              Next Level →
            </button>
          )}
          <button
            onClick={onRetry}
            className="w-full bg-gray-600 hover:bg-gray-500 text-white font-semibold py-3 px-4 rounded-lg transition-colors"
          >
            🔄 Retry (Improve Score)
          </button>
        </div>
      </div>
    </div>
  );
}
