/**
 * Development utilities for turn system debugging
 *
 * These utilities are exposed to window object in DEV mode only.
 */

import { useGameStore } from '@/store/gameStore';

/**
 * Print current turn state to console
 */
export function printTurnState() {
  const state = useGameStore.getState();
  const { turnState } = state;

  console.log('=== TURN SYSTEM STATE ===');
  console.log(`Enabled: ${turnState.enabled}`);
  console.log(`Mode: ${turnState.mode}`);
  console.log(`Phase: ${turnState.phase}`);
  console.log(`Current Turn: ${turnState.currentTurn}`);
  console.log(`Current Tick: ${turnState.currentTick}`);
  console.log(`Commands This Turn: ${turnState.commandsThisTurn}`);
  console.log(`Turn Time Remaining: ${Math.floor(turnState.turnTimeRemaining / 60)}s`);
  console.log(`Command Queue Length: ${turnState.commandQueue.length}`);

  if (turnState.commandQueue.length > 0) {
    console.log('\n--- Command Queue ---');
    turnState.commandQueue.forEach((cmd, i) => {
      console.log(
        `${i + 1}. [${cmd.status}] "${cmd.command}" - execute @ tick ${cmd.executeAtTick}`
      );
    });
  }

  if (turnState.turnHistory.length > 0) {
    console.log('\n--- Turn History ---');
    turnState.turnHistory.forEach((turn) => {
      console.log(
        `Turn ${turn.turnNumber}: ${turn.commandsIssued.length} commands, ${(
          turn.duration / 1000
        ).toFixed(1)}s, result: ${turn.result}`
      );
    });
  }

  console.log('========================');
}

/**
 * Enable turn system with test configuration
 */
export function enableTestTurnSystem(durationSeconds = 45) {
  const { enableTurnSystem } = useGameStore.getState();

  enableTurnSystem({
    mode: 'turn-based',
    turnDuration: durationSeconds,
    maxCommandsPerTurn: 5,
    physicsSimulationTime: 10,
    executionBufferTicks: 60,
  });

  console.log(`✅ Turn system enabled (${durationSeconds}s turns, max 5 commands)`);
}

/**
 * Disable turn system
 */
export function disableTestTurnSystem() {
  const { disableTurnSystem } = useGameStore.getState();
  disableTurnSystem();
  console.log('❌ Turn system disabled');
}

/**
 * Start a test turn
 */
export function startTestTurn() {
  const { startTurn } = useGameStore.getState();
  startTurn();
  console.log('▶️  Turn started');
}

/**
 * End current turn
 */
export function endTestTurn() {
  const { endTurn } = useGameStore.getState();
  endTurn();
  console.log('⏹️  Turn ended');
}

/**
 * Submit a test realtime command
 */
export async function submitTestCommand(command: string) {
  const { submitRealtimeCommand } = useGameStore.getState();
  await submitRealtimeCommand(command);
  console.log(`📤 Submitted: "${command}"`);
}

/**
 * Continue to next turn
 */
export function continueTestTurn() {
  const { continueToNextTurn } = useGameStore.getState();
  continueToNextTurn();
  console.log('⏩ Continuing to next turn');
}

// Expose to window in DEV mode
if (import.meta.env.DEV) {
  (window as any).printTurnState = printTurnState;
  (window as any).enableTestTurnSystem = enableTestTurnSystem;
  (window as any).disableTestTurnSystem = disableTestTurnSystem;
  (window as any).startTestTurn = startTestTurn;
  (window as any).endTestTurn = endTestTurn;
  (window as any).submitTestCommand = submitTestCommand;
  (window as any).continueTestTurn = continueTestTurn;

  console.log('[Dev] Turn system utilities loaded:');
  console.log('  - printTurnState()');
  console.log('  - enableTestTurnSystem(seconds?)');
  console.log('  - disableTestTurnSystem()');
  console.log('  - startTestTurn()');
  console.log('  - endTestTurn()');
  console.log('  - submitTestCommand(cmd)');
  console.log('  - continueTestTurn()');
}
