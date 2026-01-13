import Matter from 'matter-js';
import { CONFIG, pX, strokeStyle } from '@/constants/config';
import type { Level } from '@/types';

export const level00: Level = {
  id: 0,
  title: 'Tutorial',
  difficulty: 1,
  desc: 'Welcome! Press RUN to start the simulation. The ball will move on its own.',
  hint: 'Just press the green RUN button!',
  stars: [0, 1],
  solution: `// No code needed!`,

  // Turn system: Continuous mode (no turns, backward compatible)
  turnConfig: {
    mode: 'continuous',
    allowRealtimeCommands: true,
  },

  // Scoring: Golf mode (no commands needed for tutorial)
  scoring: {
    mode: 'golf',
    par: 0,      // Optimal: no commands (ball reaches goal automatically)
    bogey: 1,    // Acceptable: 1 command (if user experiments)
  },

  setup: (World, Bodies, world) => {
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

    const ball = Bodies.circle(pX(2), CONFIG.height - 50 - 20, 20, {
      restitution: 0.6,
      friction: 0,
      frictionAir: 0,
      frictionStatic: 0,
      render: { fillStyle: CONFIG.colors.ball, ...strokeStyle },
    });

    Matter.Body.setVelocity(ball, { x: 10, y: 0 });

    const goal = Bodies.rectangle(pX(18), CONFIG.height - 50 - 60, 100, 120, {
      isStatic: true,
      isSensor: true,
      label: 'GoalZone',
      render: {
        fillStyle: CONFIG.colors.goal,
        opacity: 0.3,
        ...strokeStyle,
        lineWidth: 2,
        strokeStyle: '#000',
      },
    });

    World.add(world, [floor, ball, goal]);
    return { ball, goal };
  },
};
