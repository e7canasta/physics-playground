/**
 * Turn Timer Component
 *
 * Displays countdown timer during your-turn phase with visual warnings.
 */

import { useTurnTimer } from '@/hooks/useTurnTimer';

export function TurnTimer() {
  const timer = useTurnTimer();

  if (!timer.isActive) {
    return null;
  }

  const minutes = Math.floor(timer.remainingSeconds / 60);
  const seconds = Math.floor(timer.remainingSeconds % 60);
  const displayTime = `${minutes}:${seconds.toString().padStart(2, '0')}`;

  // Color based on time remaining
  const timerColor = timer.isCritical
    ? 'text-red-500'
    : timer.isWarning
    ? 'text-yellow-500'
    : 'text-green-500';

  const progressColor = timer.isCritical
    ? 'bg-red-500'
    : timer.isWarning
    ? 'bg-yellow-500'
    : 'bg-green-500';

  return (
    <div className="turn-timer bg-gray-800 rounded-lg p-4 shadow-lg">
      {/* Timer Display */}
      <div className="flex items-center justify-between mb-2">
        <span className="text-gray-400 text-sm font-medium">Turn Time:</span>
        <span className={`text-2xl font-bold ${timerColor}`}>{displayTime}</span>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-gray-700 rounded-full h-2 overflow-hidden">
        <div
          className={`h-full transition-all duration-300 ${progressColor}`}
          style={{ width: `${timer.remainingPercentage}%` }}
        />
      </div>

      {/* Warning Messages */}
      {timer.isCritical && (
        <div className="mt-2 text-xs text-red-400 animate-pulse">
          ⚠️ Hurry! Time running out!
        </div>
      )}
      {timer.isWarning && !timer.isCritical && (
        <div className="mt-2 text-xs text-yellow-400">
          ⏰ Less than 25% time remaining
        </div>
      )}
    </div>
  );
}
