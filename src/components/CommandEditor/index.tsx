import { useState } from 'react';
import { useExecuteCommand } from '@/hooks/useExecuteCommand';
import { useGameStore } from '@/store/gameStore';

export default function CommandEditor() {
  const [command, setCommand] = useState('');
  const { executeCommandAsync, isExecuting } = useExecuteCommand();
  const addAction = useGameStore((state) => state.addAction);
  const currentLevelId = useGameStore((state) => state.currentLevelId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!command.trim() || isExecuting) return;

    console.log('[CommandEditor] Executing command:', command.trim());

    try {
      const result = await executeCommandAsync({
        command: command.trim(),
        levelContext:
          currentLevelId !== null
            ? {
                levelId: currentLevelId,
                levelTitle: `Level ${currentLevelId}`,
              }
            : undefined,
      });

      console.log('[CommandEditor] Received result:', result);
      console.log('[CommandEditor] Actions:', result.actions);

      // Add all parsed actions to the game
      result.actions.forEach((action) => {
        console.log('[CommandEditor] Adding action:', action);
        addAction(action);
      });

      // Clear input on success
      setCommand('');
    } catch (error) {
      console.error('[CommandEditor] Failed to execute command:', error);
      // TODO: Show error to user
    }
  };

  return (
    <div className="w-full p-4 bg-white neo-border shadow-neo">
      <h3 className="text-lg font-bold mb-2">Command Editor</h3>
      <form onSubmit={handleSubmit} className="space-y-2">
        <textarea
          value={command}
          onChange={(e) => setCommand(e.target.value)}
          placeholder="Enter commands (e.g., 'add a block at 5, 3')"
          className="w-full h-24 p-2 border-2 border-black rounded font-mono text-sm resize-none focus:outline-none focus:ring-2 focus:ring-neo-purple"
          disabled={isExecuting}
        />
        <button
          type="submit"
          disabled={isExecuting || !command.trim()}
          className="w-full py-2 px-4 bg-neo-purple text-white font-bold border-2 border-black shadow-neo hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-neo-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all"
        >
          {isExecuting ? 'Processing...' : 'Execute Command'}
        </button>
      </form>
    </div>
  );
}
