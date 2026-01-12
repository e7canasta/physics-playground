import { useGameStore } from '@/store/gameStore';

export default function ActionList() {
  const plannedActions = useGameStore((state) => state.plannedActions);
  const removeAction = useGameStore((state) => state.removeAction);

  if (plannedActions.length === 0) {
    return (
      <div className="w-full p-4 bg-white neo-border shadow-neo">
        <h3 className="text-lg font-bold mb-2">Planned Actions</h3>
        <p className="text-gray-500 text-sm">No actions yet. Add commands above.</p>
      </div>
    );
  }

  return (
    <div className="w-full p-4 bg-white neo-border shadow-neo">
      <h3 className="text-lg font-bold mb-2">Planned Actions ({plannedActions.length})</h3>
      <ul className="space-y-2">
        {plannedActions.map((action, index) => (
          <li
            key={index}
            className="flex items-center justify-between p-2 bg-gray-50 border-2 border-black"
          >
            <div className="flex-1">
              <span className="font-bold text-sm">#{index + 1}</span>
              <span className="ml-2 text-sm">
                Add <span className="font-bold text-neo-purple">{action.params.shape}</span> at{' '}
                <span className="font-mono text-xs">
                  {typeof action.params.location === 'string'
                    ? action.params.location
                    : Array.isArray(action.params.location)
                      ? `[${action.params.location.join(', ')}]`
                      : `{${action.params.location.x}, ${action.params.location.y}}`}
                </span>
              </span>
              {action.delay > 0 && (
                <span className="ml-2 text-xs text-gray-600">(delay: {action.delay}ms)</span>
              )}
            </div>
            <button
              onClick={() => removeAction(index)}
              className="ml-2 px-2 py-1 bg-red-500 text-white text-xs font-bold border-2 border-black hover:bg-red-600 transition-colors"
              aria-label="Remove action"
            >
              ✕
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
