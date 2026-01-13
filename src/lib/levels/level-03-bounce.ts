import Matter from 'matter-js';
import { CONFIG, pX, pY, strokeStyle } from '@/constants/config';
import type { Level } from '@/types';

export const level03: Level = {
  id: 3,
  title: 'The Bounce',
  difficulty: 2,
  desc: 'High velocity incoming! How can you redirect the ball into the goal?',
  hint: 'Add a centered platform at the bottom to reflect the ball towards the goal.',
  stars: [1, 2],
  solution: `add a static bouncy wide line at the bottom`,

  // Turn system: Continuous mode (transitioning from beginner)
  turnConfig: {
    mode: 'continuous',
    allowRealtimeCommands: true,
  },

  // Scoring: Golf mode (emphasizing elegant solutions)
  scoring: {
    mode: 'golf',
    par: 1,      // Optimal: 1 bouncy platform to redirect
    bogey: 2,    // Acceptable: 2 commands (maybe trying angles)
  },

  setup: (World, Bodies, world) => {
    // Wall in middle top
    const wall = Bodies.rectangle(pX(10), pY(3), 20, pY(6), {
      isStatic: true,
      render: { fillStyle: CONFIG.colors.wall, ...strokeStyle },
    });

    const ball = Bodies.circle(pX(2), pY(1.2), 20, {
      restitution: 1.0,
      friction: 0,
      frictionAir: 0.001,
      render: { fillStyle: CONFIG.colors.ball, ...strokeStyle },
    });

    // Initial Velocity: Down and Right
    Matter.Body.setVelocity(ball, { x: 12, y: 12 });

    const goal = Bodies.rectangle(pX(18), pY(2), pX(2), pY(2), {
      isStatic: true,
      isSensor: true,
      label: 'GoalZone',
      render: { fillStyle: CONFIG.colors.goal, opacity: 0.3, ...strokeStyle },
    });

    World.add(world, [wall, ball, goal]);
    return { ball, goal };
  },
};
