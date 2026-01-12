import { useGameStore } from '@/store/gameStore';
import Canvas from '@/components/Canvas';
import Sidebar from '@/components/Sidebar';
import LevelSelect from '@/components/LevelSelect';
import PhysicsSandbox from '@/components/PhysicsSandbox';

function App() {
  const currentView = useGameStore((state) => state.currentView);

  return (
    <div className="h-screen w-screen">
      {currentView === 'menu' && <LevelSelect />}

      {currentView === 'game' && (
        <div className="flex w-full h-full">
          {/* Sidebar */}
          <Sidebar />

          {/* Canvas */}
          <div className="flex-1">
            <Canvas />
          </div>
        </div>
      )}

      {currentView === 'sandbox' && <PhysicsSandbox />}
    </div>
  );
}

export default App;
