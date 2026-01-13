import Matter from 'matter-js';
import { CONFIG, pX, pY, strokeStyle } from '@/constants/config';
import type { Level } from '@/types';

/**
 * SANDBOX LEVEL: Turn-Based Realtime Testing
 *
 * Empty room designed for testing turn-based realtime commands.
 * Perfect for experimenting with the turn system without constraints.
 *
 * HOW TO USE:
 * 1. Load this level (it auto-enables turn system)
 * 2. Use console commands or wait for UI:
 *    - startTestTurn()
 *    - submitTestCommand("add ball at 10, 5")
 *    - submitTestCommand("add red block at 5, 3")
 *    - endTestTurn()
 * 3. Watch objects appear at scheduled ticks
 * 4. Experiment freely!
 *
 * FEATURES:
 * - Turn-based mode with 60-second turns
 * - Unlimited commands per turn (no limit)
 * - Generous simulation time (30 seconds)
 * - No win condition (just experiment)
 */
export const levelSandbox: Level = {
  id: 99,
  title: 'Sandbox: Turn System Lab',
  difficulty: 1,
  desc: '🧪 Empty room for turn system experimentation. Use console commands to test realtime command execution. No goals, no limits!',
  hint: 'Open console (F12) and use: startTestTurn(), submitTestCommand("add ball at center"), endTestTurn()',
  stars: [0, 1],
  solution: `// Experiment freely! Try: submitTestCommand("add ball at 10, 5")`,

  // Turn system: Turn-based mode with generous settings
  turnConfig: {
    mode: 'turn-based',
    turnDuration: 60,              // 60 seconds per turn (plenty of time)
    maxCommandsPerTurn: undefined, // NO LIMIT (experiment freely!)
    physicsSimulationTime: 30,     // 30 seconds of physics after turn
    executionBufferTicks: 60,      // 1 second API buffer
    allowRealtimeCommands: true,   // Enable realtime commands
  },

  // Scoring: Golf mode (just counts commands, no pressure)
  scoring: {
    mode: 'golf',
    par: 5,      // Arbitrary - no real goal
    bogey: 10,   // Just for reference
  },

  setup: (World, Bodies, world) => {
    // EMPTY ROOM SETUP
    // Just floor, walls, and a dummy ball/goal for compatibility

    // Floor (bottom boundary)
    const floor = Bodies.rectangle(
      CONFIG.width / 2,
      CONFIG.height + 25,
      CONFIG.width,
      100,
      {
        isStatic: true,
        render: { fillStyle: CONFIG.colors.wall, ...strokeStyle },
      }
    );

    // Walls (left and right boundaries)
    const leftWall = Bodies.rectangle(-25, CONFIG.height / 2, 50, CONFIG.height, {
      isStatic: true,
      render: { fillStyle: CONFIG.colors.wall, ...strokeStyle },
    });

    const rightWall = Bodies.rectangle(
      CONFIG.width + 25,
      CONFIG.height / 2,
      50,
      CONFIG.height,
      {
        isStatic: true,
        render: { fillStyle: CONFIG.colors.wall, ...strokeStyle },
      }
    );

    // Dummy ball (invisible, just for compatibility)
    const ball = Bodies.circle(pX(10), pY(1), 10, {
      render: { fillStyle: 'rgba(0,0,0,0)', opacity: 0 }, // Invisible
      isSensor: true,
      isStatic: true,
    });

    // Dummy goal (covers entire bottom area - auto-win)
    const goal = Bodies.rectangle(CONFIG.width / 2, CONFIG.height - 50, CONFIG.width, 100, {
      isStatic: true,
      isSensor: true,
      label: 'GoalZone',
      render: { fillStyle: CONFIG.colors.goal, opacity: 0.1, ...strokeStyle },
    });

    // Grid reference lines (visual guides)
    const gridLines: Matter.Body[] = [];
    const gridColor = 'rgba(200, 200, 200, 0.3)';

    // Vertical grid lines (every 2 grid units)
    for (let x = 2; x < 20; x += 2) {
      gridLines.push(
        Bodies.rectangle(pX(x), CONFIG.height / 2, 1, CONFIG.height, {
          isStatic: true,
          isSensor: true,
          render: {
            fillStyle: gridColor,
            strokeStyle: 'transparent',
            lineWidth: 0,
          },
        })
      );
    }

    // Horizontal grid lines (every 2 grid units)
    for (let y = 2; y < 15; y += 2) {
      gridLines.push(
        Bodies.rectangle(CONFIG.width / 2, pY(y), CONFIG.width, 1, {
          isStatic: true,
          isSensor: true,
          render: {
            fillStyle: gridColor,
            strokeStyle: 'transparent',
            lineWidth: 0,
          },
        })
      );
    }

    // Center crosshair (helpful reference point)
    const centerX = Bodies.rectangle(CONFIG.width / 2, pY(7.5), CONFIG.width * 0.3, 2, {
      isStatic: true,
      isSensor: true,
      render: {
        fillStyle: 'rgba(100, 100, 255, 0.4)',
        strokeStyle: 'transparent',
      },
    });

    const centerY = Bodies.rectangle(pX(10), CONFIG.height / 2, 2, CONFIG.height * 0.6, {
      isStatic: true,
      isSensor: true,
      render: {
        fillStyle: 'rgba(100, 100, 255, 0.4)',
        strokeStyle: 'transparent',
      },
    });

    World.add(world, [floor, leftWall, rightWall, ball, goal, centerX, centerY, ...gridLines]);

    console.log('🧪 [Sandbox] Empty room loaded!');
    console.log('📋 Quick start:');
    console.log('   1. startTestTurn()');
    console.log('   2. submitTestCommand("add ball at 10, 5")');
    console.log('   3. endTestTurn()');
    console.log('💡 Tip: Use printTurnState() to see current state');

    return { ball, goal };
  },
};
