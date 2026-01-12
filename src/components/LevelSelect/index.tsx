import { useGameStore } from '@/store/gameStore';
import { LEVELS } from '@/lib/levels';

export default function LevelSelect() {
  const selectLevel = useGameStore((state) => state.selectLevel);
  const setCurrentView = useGameStore((state) => state.setCurrentView);
  const progress = useGameStore((state) => state.progress);

  const handleLevelClick = (levelId: number) => {
    selectLevel(levelId);
  };

  const handleSandboxClick = () => {
    setCurrentView('sandbox');
  };

  return (
    <div className="flex items-center justify-center w-full h-full p-8 bg-gray-50">
      <div className="max-w-4xl w-full">
        {/* Title */}
        <div className="mb-8 text-center">
          <h1 className="text-5xl font-bold mb-2">
            Function <span className="bg-black text-white px-3">Gemma</span>
          </h1>
          <p className="text-2xl font-mono font-bold text-neo-purple">PHYSICS PLAYGROUND</p>
          <p className="text-sm text-gray-600 mt-2">
            Use natural language to solve physics puzzles!
          </p>
        </div>

        {/* Level Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {LEVELS.map((level) => {
            // Sandbox level (ID 99) is always unlocked for testing
            const isLocked = level.id === 99 ? false : level.id > progress.unlockedIndex;
            const stars = progress.stars[level.id] || 0;

            return (
              <button
                key={level.id}
                onClick={() => !isLocked && handleLevelClick(level.id)}
                disabled={isLocked}
                className={`
                  relative p-6 border-4 border-black shadow-neo
                  ${isLocked ? 'bg-gray-300 cursor-not-allowed opacity-60' : level.id === 99 ? 'bg-neo-green hover:translate-x-1 hover:translate-y-1 hover:shadow-neo-sm' : 'bg-white hover:translate-x-1 hover:translate-y-1 hover:shadow-neo-sm'}
                  transition-all
                `}
              >
                {/* Sandbox badge */}
                {level.id === 99 && (
                  <div className="absolute top-2 right-2 px-2 py-1 bg-black text-white text-xs font-bold">
                    🧪 TEST
                  </div>
                )}

                {/* Lock icon */}
                {isLocked && (
                  <div className="absolute top-2 right-2 text-2xl">🔒</div>
                )}

                {/* Level number */}
                <div className="text-4xl font-bold mb-2">{level.id}</div>

                {/* Level title */}
                <div className="text-sm font-bold mb-2">{level.title}</div>

                {/* Difficulty */}
                <div className="text-xs text-gray-600 mb-2">
                  {'⭐'.repeat(level.difficulty)}
                </div>

                {/* Stars earned */}
                {stars > 0 && !isLocked && (
                  <div className="mt-2 flex justify-center gap-1">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <span
                        key={i}
                        className={`text-lg ${i < stars ? 'text-yellow-400' : 'text-gray-300'}`}
                      >
                        ⭐
                      </span>
                    ))}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Physics Sandbox Button */}
        <div className="mt-8">
          <button
            onClick={handleSandboxClick}
            className="w-full p-6 border-4 border-black bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 shadow-neo hover:translate-x-1 hover:translate-y-1 hover:shadow-neo-sm transition-all"
          >
            <div className="text-white font-bold text-2xl mb-2">🔬 Physics Sandbox</div>
            <div className="text-white text-sm">
              Test Matter.js patterns and delayed dynamic bodies
            </div>
          </button>
        </div>

        {/* Progress summary */}
        <div className="mt-8 p-4 bg-white border-2 border-black text-center">
          <p className="text-sm font-bold">
            Progress: {progress.unlockedIndex} / {LEVELS.length} levels unlocked
          </p>
          <p className="text-xs text-gray-600 mt-1">
            Total stars: {Object.values(progress.stars).reduce((sum, s) => sum + s, 0)} /{' '}
            {LEVELS.length * 3}
          </p>
        </div>
      </div>
    </div>
  );
}
