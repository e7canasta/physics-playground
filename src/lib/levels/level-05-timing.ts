import Matter from 'matter-js';
import { CONFIG, pX, pY, strokeStyle } from '@/constants/config';
import type { Level } from '@/types';

export const level05: Level = {
  id: 5,
  title: 'Timing is Key',
  difficulty: 3,
  desc: 'The goal is moving! Push the ball off the ledge so it lands in the moving target.',
  hint: 'Add a heavy ball on the top left after a short delay to drop the ball onto the platform.',
  stars: [1, 2],
  solution: `add a heavy ball in the top left after 1 second`,

  // Turn system: Continuous mode (timing-critical, needs observation)
  turnConfig: {
    mode: 'continuous',
    allowRealtimeCommands: true,
  },

  // Scoring: Speedrun mode (introduces time factor - timing matters!)
  scoring: {
    mode: 'speedrun',
    par: 1,          // Optimal: 1 well-timed command
    timePar: 10,     // Target: ~10 seconds (includes delay command + goal movement timing)
    weights: {
      commandWeight: 0.6,  // 60% command efficiency
      timeWeight: 0.4,     // 40% time efficiency (rewards good timing)
    },
  },

  setup: (World, Bodies, world, _addEvent, engine) => {
    // Rotating Cross
    const cross = Matter.Body.create({
      parts: [
        Bodies.rectangle(pX(8), pY(4), pX(7), 10, {
          render: { fillStyle: CONFIG.colors.wall, ...strokeStyle },
        }),
        Bodies.rectangle(pX(8), pY(4), 10, pX(7), {
          render: { fillStyle: CONFIG.colors.wall, ...strokeStyle },
        }),
      ],
      isStatic: true,
    });

    World.add(world, cross);

    // Platform
    const platform = Bodies.rectangle(pX(8), pY(8) - 10, pX(14), 20, {
      isStatic: true,
      render: { fillStyle: CONFIG.colors.wall, ...strokeStyle },
    });

    // Ball
    const ball = Bodies.circle(pX(2.1), pY(7), 20, {
      restitution: 0.5,
      friction: 0.1,
      render: { fillStyle: CONFIG.colors.ball, ...strokeStyle },
    });

    // Moving Goal
    const goal = Bodies.rectangle(pX(10), pY(13), 120, 120, {
      isStatic: true,
      isSensor: true,
      label: 'GoalZone',
      render: { fillStyle: CONFIG.colors.goal, opacity: 0.3, ...strokeStyle },
    });

    // Register rotation animation for cross (only when engine is available)
    if (engine) {
      Matter.Events.on(engine, 'beforeUpdate', () => {
        // Only rotate during gameplay (this will be handled by game loop checking isPlaying)
        Matter.Body.rotate(cross, -0.01);
      });
    }

    // Register movement animation for goal (only when engine is available)
    if (engine) {
      let startTime = 0;
      let hasStarted = false;

      Matter.Events.on(engine, 'beforeUpdate', () => {
        // Initialize start time on first update
        if (!hasStarted) {
          startTime = performance.now();
          hasStarted = true;
        }

        const time = performance.now() - startTime;
        const speed = 0.002;
        const range = pX(8);
        const center = pX(10);
        const x = center + Math.sin(time * speed) * range;
        Matter.Body.setPosition(goal, { x: x, y: pY(13) });
      });
    }

    World.add(world, [platform, ball, goal]);
    return { ball, goal };
  },
};
