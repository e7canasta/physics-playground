import { useGameStore } from '@/store/gameStore';
import CommandEditor from '@/components/CommandEditor';
import ActionList from '@/components/ActionList';
import ActionBar from '@/components/ActionBar';
import SolutionSection from '@/components/SolutionSection';
import { LEVELS } from '@/lib/levels';

export default function Sidebar() {
  const currentLevelId = useGameStore((state) => state.currentLevelId);
  const setCurrentView = useGameStore((state) => state.setCurrentView);

  const currentLevel = currentLevelId !== null ? LEVELS[currentLevelId] : null;

  return (
    <aside className="w-96 h-screen overflow-y-auto bg-gray-50 border-r-4 border-black flex flex-col">
      {/* Header */}
      <div className="p-4 bg-neo-purple text-white border-b-4 border-black">
        <button
          onClick={() => setCurrentView('menu')}
          className="mb-2 text-sm hover:underline"
        >
          ← Back to Menu
        </button>
        {currentLevel && (
          <>
            <h2 className="text-2xl font-bold">{currentLevel.title}</h2>
            <p className="text-sm mt-1 opacity-90">{currentLevel.desc}</p>
            <div className="mt-2 flex items-center gap-2">
              <span className="text-xs px-2 py-1 bg-black bg-opacity-30 rounded">
                Level {currentLevel.id}
              </span>
              <span className="text-xs px-2 py-1 bg-black bg-opacity-30 rounded">
                {'⭐'.repeat(currentLevel.difficulty)}
              </span>
            </div>
          </>
        )}
      </div>

      {/* Hint */}
      {currentLevel?.hint && (
        <div className="p-4 bg-neo-yellow border-b-2 border-black">
          <p className="text-sm font-bold">💡 Hint:</p>
          <p className="text-sm mt-1">{currentLevel.hint}</p>
        </div>
      )}

      {/* Solution */}
      {currentLevel && (
        <SolutionSection level={currentLevel} />
      )}

      {/* Command Editor */}
      <div className="p-4">
        <CommandEditor />
      </div>

      {/* Action List */}
      <div className="p-4 flex-1">
        <ActionList />
      </div>

      {/* Action Bar */}
      <div className="p-4 border-t-2 border-black bg-white">
        <ActionBar />
      </div>
    </aside>
  );
}
