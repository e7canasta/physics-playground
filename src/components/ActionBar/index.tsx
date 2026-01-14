import { useGameStore } from '@/store/gameStore';

export default function ActionBar() {
  const simulationState = useGameStore((state) => state.simulationState);
  const plannedActions = useGameStore((state) => state.plannedActions);
  const runSimulation = useGameStore((state) => state.runSimulation);
  const pauseSimulation = useGameStore((state) => state.pauseSimulation);
  const resumeSimulation = useGameStore((state) => state.resumeSimulation);
  const reset = useGameStore((state) => state.reset);
  const clearAll = useGameStore((state) => state.clearAll);

  const canRun = plannedActions.length > 0 && simulationState === 'idle';
  const canPause = simulationState === 'running';
  const canResume = simulationState === 'paused';
  const canReset = simulationState !== 'idle';
  const canClear = plannedActions.length > 0 && (simulationState === 'idle' || simulationState === 'paused');

  return (
    <div className="w-full p-4 bg-white neo-border shadow-neo">
      <div className="flex gap-2">
        {/* Run button - only show in idle state */}
        {simulationState === 'idle' && (
          <button
            onClick={runSimulation}
            disabled={!canRun}
            className="flex-1 py-3 px-4 bg-neo-green text-black font-bold text-lg border-2 border-black shadow-neo hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-neo-sm disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-x-0 disabled:hover:translate-y-0 disabled:hover:shadow-neo transition-all"
          >
            ▶ RUN
          </button>
        )}

        {/* Pause button - only show when running */}
        {simulationState === 'running' && (
          <button
            onClick={pauseSimulation}
            disabled={!canPause}
            className="flex-1 py-3 px-4 bg-neo-yellow text-black font-bold text-lg border-2 border-black shadow-neo hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-neo-sm disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-x-0 disabled:hover:translate-y-0 disabled:hover:shadow-neo transition-all"
          >
            ⏸ PAUSE
          </button>
        )}

        {/* Resume button - only show when paused */}
        {simulationState === 'paused' && (
          <button
            onClick={resumeSimulation}
            disabled={!canResume}
            className="flex-1 py-3 px-4 bg-neo-green text-black font-bold text-lg border-2 border-black shadow-neo hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-neo-sm disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-x-0 disabled:hover:translate-y-0 disabled:hover:shadow-neo transition-all"
          >
            ▶ RESUME
          </button>
        )}

        {/* Finished state */}
        {simulationState === 'finished' && (
          <button
            disabled
            className="flex-1 py-3 px-4 bg-neo-green text-black font-bold text-lg border-2 border-black shadow-neo opacity-75 cursor-not-allowed"
          >
            ✓ FINISHED
          </button>
        )}

        {/* Reset always visible (except in idle with no simulation run yet) */}
        <button
          onClick={reset}
          disabled={!canReset}
          className="flex-1 py-3 px-4 bg-neo-yellow text-black font-bold text-lg border-2 border-black shadow-neo hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-neo-sm disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-x-0 disabled:hover:translate-y-0 disabled:hover:shadow-neo transition-all"
        >
          ↻ RESET
        </button>

        {/* Clear always visible */}
        <button
          onClick={clearAll}
          disabled={!canClear}
          className="flex-1 py-3 px-4 bg-red-500 text-white font-bold text-lg border-2 border-black shadow-neo hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-neo-sm disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-x-0 disabled:hover:translate-y-0 disabled:hover:shadow-neo transition-all"
        >
          ✕ CLEAR
        </button>
      </div>

      {/* Paused state indicator */}
      {simulationState === 'paused' && (
        <div className="mt-3 p-2 bg-neo-yellow border-2 border-black text-center">
          <p className="font-bold text-lg">⏸ PAUSED - You can add/remove objects</p>
        </div>
      )}

      {/* Finished state indicator */}
      {simulationState === 'finished' && (
        <div className="mt-3 p-2 bg-neo-green border-2 border-black text-center">
          <p className="font-bold text-lg">🎉 Level Complete!</p>
        </div>
      )}
    </div>
  );
}
