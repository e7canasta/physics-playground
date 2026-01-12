import { useGameStore } from '@/store/gameStore';

export default function ActionBar() {
  const isPlaying = useGameStore((state) => state.isPlaying);
  const isFinished = useGameStore((state) => state.isFinished);
  const plannedActions = useGameStore((state) => state.plannedActions);
  const runSimulation = useGameStore((state) => state.runSimulation);
  const reset = useGameStore((state) => state.reset);
  const clearAll = useGameStore((state) => state.clearAll);

  const canRun = plannedActions.length > 0 && !isPlaying && !isFinished;
  const canReset = isPlaying || isFinished;
  const canClear = plannedActions.length > 0 && !isPlaying;

  return (
    <div className="w-full p-4 bg-white neo-border shadow-neo">
      <div className="flex gap-2">
        <button
          onClick={runSimulation}
          disabled={!canRun}
          className="flex-1 py-3 px-4 bg-neo-green text-black font-bold text-lg border-2 border-black shadow-neo hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-neo-sm disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-x-0 disabled:hover:translate-y-0 disabled:hover:shadow-neo transition-all"
        >
          {isPlaying ? '▶ RUNNING...' : isFinished ? '✓ FINISHED' : '▶ RUN'}
        </button>

        <button
          onClick={reset}
          disabled={!canReset}
          className="flex-1 py-3 px-4 bg-neo-yellow text-black font-bold text-lg border-2 border-black shadow-neo hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-neo-sm disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-x-0 disabled:hover:translate-y-0 disabled:hover:shadow-neo transition-all"
        >
          ↻ RESET
        </button>

        <button
          onClick={clearAll}
          disabled={!canClear}
          className="flex-1 py-3 px-4 bg-red-500 text-white font-bold text-lg border-2 border-black shadow-neo hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-neo-sm disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-x-0 disabled:hover:translate-y-0 disabled:hover:shadow-neo transition-all"
        >
          ✕ CLEAR
        </button>
      </div>

      {isFinished && (
        <div className="mt-3 p-2 bg-neo-green border-2 border-black text-center">
          <p className="font-bold text-lg">🎉 Level Complete!</p>
        </div>
      )}
    </div>
  );
}
