/**
 * Phase Indicator Component
 *
 * Shows the current turn phase with visual states.
 */

import { useTurnPhase } from '@/hooks/useTurnTimer';
import { getPhaseDisplayInfo } from '@/lib/turn/manager';

export function PhaseIndicator() {
  const { phase, enabled } = useTurnPhase();

  if (!enabled) {
    return null;
  }

  const info = getPhaseDisplayInfo(phase);

  const colorClasses = {
    blue: 'bg-blue-500 text-white',
    green: 'bg-green-500 text-white',
    yellow: 'bg-yellow-500 text-gray-900',
    purple: 'bg-purple-500 text-white',
    gray: 'bg-gray-500 text-white',
  };

  const bgClass = colorClasses[info.color as keyof typeof colorClasses] || colorClasses.gray;

  return (
    <div className={`phase-indicator ${bgClass} rounded-full px-4 py-2 shadow-lg inline-flex items-center gap-2`}>
      <span className="text-lg">{info.icon}</span>
      <span className="font-semibold text-sm uppercase tracking-wide">
        {info.label}
      </span>
    </div>
  );
}
