import { useState, useRef, useEffect } from 'react';
import { useGameStore } from '@/store/gameStore';

/**
 * Turn Control Panel - Right Side Chat Interface
 *
 * Provides a chat-style UI for submitting realtime commands during turns.
 * Shows command history with status indicators.
 */
export function TurnControlPanel() {
  const [input, setInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Turn state
  const turnState = useGameStore((state) => state.turnState);
  const submitRealtimeCommand = useGameStore((state) => state.submitRealtimeCommand);
  const startTurn = useGameStore((state) => state.startTurn);
  const endTurn = useGameStore((state) => state.endTurn);

  const isEnabled = turnState.enabled;
  const isYourTurn = turnState.phase === 'your-turn';
  const commandQueue = turnState.commandQueue;
  const commandsThisTurn = turnState.commandsThisTurn;
  const maxCommands = turnState.maxCommandsPerTurn;

  // Auto-scroll to bottom when new commands appear
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [commandQueue.length]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!input.trim() || !isYourTurn || isSubmitting) return;

    // Check command limit
    if (maxCommands && commandsThisTurn >= maxCommands) {
      alert(`Command limit reached! Max ${maxCommands} commands per turn.`);
      return;
    }

    setIsSubmitting(true);

    try {
      await submitRealtimeCommand(input.trim());
      setInput(''); // Clear input on success
    } catch (error) {
      console.error('Failed to submit command:', error);
      alert('Failed to submit command. Check console for details.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStartTurn = () => {
    startTurn();
  };

  const handleEndTurn = () => {
    if (window.confirm('End turn and start simulation?')) {
      endTurn();
    }
  };

  if (!isEnabled) {
    return null; // Don't show if turn system not enabled
  }

  return (
    <div className="w-80 h-full bg-white neo-border-l shadow-neo-lg flex flex-col">
      {/* Header */}
      <div className="p-4 bg-neo-purple text-white border-b-2 border-black">
        <h2 className="text-lg font-black uppercase tracking-wider">Turn Control</h2>
        <p className="text-sm font-bold opacity-90">
          {turnState.phase === 'planning' && '📋 Planning Phase'}
          {turnState.phase === 'your-turn' && '⏱️ Your Turn'}
          {turnState.phase === 'simulating' && '⚙️ Simulating'}
          {turnState.phase === 'results' && '🏆 Results'}
        </p>
      </div>

      {/* Turn Controls */}
      <div className="p-3 border-b-2 border-black bg-gray-50">
        {turnState.phase === 'planning' && (
          <button
            onClick={handleStartTurn}
            className="w-full py-2 px-4 bg-green-500 text-white font-bold border-2 border-black shadow-neo hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-neo-sm transition-all"
          >
            ▶️ START TURN
          </button>
        )}

        {turnState.phase === 'your-turn' && (
          <button
            onClick={handleEndTurn}
            disabled={commandQueue.length === 0}
            className="w-full py-2 px-4 bg-red-500 text-white font-bold border-2 border-black shadow-neo hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-neo-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            ⏹️ END TURN
          </button>
        )}

        {(turnState.phase === 'simulating' || turnState.phase === 'results') && (
          <div className="text-center py-2 text-sm font-bold text-gray-600">
            {turnState.phase === 'simulating' ? '⚙️ Simulation running...' : '🏆 Turn complete!'}
          </div>
        )}

        {/* Command Counter */}
        {isYourTurn && (
          <div className="mt-2 text-center text-sm font-bold">
            Commands: {commandsThisTurn} {maxCommands ? `/ ${maxCommands}` : '/ ∞'}
          </div>
        )}
      </div>

      {/* Command History (Chat) */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2 bg-gray-50">
        {commandQueue.length === 0 && (
          <div className="text-center text-gray-400 text-sm mt-8">
            <p className="font-bold">No commands yet</p>
            <p className="text-xs mt-1">Start your turn and type a command below</p>
          </div>
        )}

        {commandQueue.map((cmd) => (
          <div
            key={cmd.id}
            className={`p-2 rounded border-2 border-black shadow-neo-sm ${
              cmd.status === 'executed'
                ? 'bg-green-100'
                : cmd.status === 'ready'
                ? 'bg-yellow-100'
                : cmd.status === 'failed'
                ? 'bg-red-100'
                : 'bg-blue-100'
            }`}
          >
            <div className="flex items-start gap-2">
              {/* Status Icon */}
              <div className="text-lg flex-shrink-0">
                {cmd.status === 'pending-api' && '⏳'}
                {cmd.status === 'ready' && '⏰'}
                {cmd.status === 'executed' && '✅'}
                {cmd.status === 'failed' && '❌'}
              </div>

              {/* Command Content */}
              <div className="flex-1 min-w-0">
                <p className="font-mono text-sm break-words">{cmd.command}</p>

                <div className="flex items-center gap-2 mt-1 text-xs font-bold">
                  {/* Status Badge */}
                  <span
                    className={`px-2 py-0.5 rounded border border-black ${
                      cmd.status === 'executed'
                        ? 'bg-green-200'
                        : cmd.status === 'ready'
                        ? 'bg-yellow-200'
                        : cmd.status === 'failed'
                        ? 'bg-red-200'
                        : 'bg-blue-200'
                    }`}
                  >
                    {cmd.status.toUpperCase()}
                  </span>

                  {/* Execute Tick */}
                  {cmd.status === 'ready' && (
                    <span className="text-gray-600">
                      @ tick {cmd.executeAtTick}
                    </span>
                  )}

                  {cmd.status === 'executed' && cmd.executedAtTick && (
                    <span className="text-gray-600">
                      @ tick {cmd.executedAtTick}
                    </span>
                  )}
                </div>

                {/* Error Message */}
                {cmd.status === 'failed' && cmd.error && (
                  <p className="text-xs text-red-700 mt-1 break-words">{cmd.error}</p>
                )}
              </div>
            </div>
          </div>
        ))}

        <div ref={chatEndRef} />
      </div>

      {/* Command Input */}
      <form onSubmit={handleSubmit} className="p-3 border-t-2 border-black bg-white">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              isYourTurn
                ? 'add ball at 10, 5'
                : turnState.phase === 'planning'
                ? 'Start turn to add commands'
                : 'Wait for your turn...'
            }
            disabled={!isYourTurn || isSubmitting}
            className="flex-1 px-3 py-2 border-2 border-black rounded font-mono text-sm focus:outline-none focus:ring-2 focus:ring-neo-purple disabled:bg-gray-100 disabled:cursor-not-allowed"
          />
          <button
            type="submit"
            disabled={!isYourTurn || !input.trim() || isSubmitting}
            className="px-4 py-2 bg-neo-purple text-white font-bold border-2 border-black shadow-neo hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-neo-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            {isSubmitting ? '⏳' : '📤'}
          </button>
        </div>

        {/* Quick Tips */}
        {isYourTurn && (
          <div className="mt-2 text-xs text-gray-600">
            <p className="font-bold">💡 Tips:</p>
            <ul className="list-disc list-inside space-y-0.5">
              <li>add ball at 10, 5</li>
              <li>add red block at center</li>
              <li>add heavy ball at 5, 3 after 1 second</li>
            </ul>
          </div>
        )}
      </form>
    </div>
  );
}
