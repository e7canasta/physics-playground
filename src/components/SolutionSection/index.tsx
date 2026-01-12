import { useState } from 'react';
import { useGameStore } from '@/store/gameStore';
import { useExecuteCommand } from '@/hooks/useExecuteCommand';
import type { Level } from '@/types';

interface SolutionSectionProps {
  level: Level;
}

export default function SolutionSection({ level }: SolutionSectionProps) {
  const [showSolution, setShowSolution] = useState(false);
  const addAction = useGameStore((state) => state.addAction);
  const { executeCommandAsync, isExecuting } = useExecuteCommand();

  const handleApplySolution = async () => {
    try {
      const result = await executeCommandAsync({
        command: level.solution,
        levelContext: {
          levelId: level.id,
          levelTitle: level.title,
        },
      });

      if (result.error) {
        console.error('Failed to parse solution:', result.error);
        return;
      }

      // Add all actions to the stack, just like when the user creates them normally
      result.actions.forEach((action) => {
        addAction(action);
      });
    } catch (error) {
      console.error('Failed to apply solution:', error);
    }
  };

  return (
    <div className="p-4 bg-neo-green border-b-2 border-black">
      <p className="text-sm font-bold mb-2">🎯 Solution:</p>

      {/* Buttons Row */}
      <div className="flex gap-2 mb-2">
        <button
          onClick={() => setShowSolution(!showSolution)}
          className="flex-1 px-3 py-2 text-sm font-bold bg-white border-2 border-black shadow-neo hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all"
        >
          {showSolution ? '🙈 Hide' : '👀 Show'}
        </button>

        <button
          onClick={handleApplySolution}
          disabled={isExecuting}
          className="flex-1 px-3 py-2 text-sm font-bold bg-neo-yellow border-2 border-black shadow-neo hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isExecuting ? '⏳ Loading...' : '✨ Apply'}
        </button>
      </div>

      {/* Solution Text (conditional) */}
      {showSolution && (
        <div className="mt-2 p-2 bg-white border-2 border-black text-sm font-mono">
          {level.solution}
        </div>
      )}
    </div>
  );
}
