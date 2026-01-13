import { CONFIG, pX, pY, strokeStyle } from '@/constants/config';
import type { Level } from '@/types';

export const level01: Level = {
  id: 1,
  title: 'The Bridge',
  difficulty: 1,
  desc: 'There is a gap in the path. Build a bridge so the ball can roll across.',
  hint: 'Add a wide line in the center to connect the platforms.',
  stars: [1, 2],
  solution: `add a long line in the middle`,

  // Turn system: Continuous mode (learning phase)
  turnConfig: {
    mode: 'continuous',
    allowRealtimeCommands: true,
  },

  // Scoring: Golf mode (simple command efficiency)
  scoring: {
    mode: 'golf',
    par: 1,      // Optimal: 1 line to bridge the gap
    bogey: 2,    // Acceptable: 2 commands (maybe trying different approaches)
  },

  setup: (World, Bodies, world) => {
    const p1 = Bodies.rectangle(pX(4), pY(4), pX(6), 20, {
      isStatic: true,
      angle: Math.PI / 8,
      render: { fillStyle: CONFIG.colors.wall, ...strokeStyle },
    });

    const p2 = Bodies.rectangle(pX(16), pY(12), pX(6), 20, {
      isStatic: true,
      angle: Math.PI / 8,
      render: { fillStyle: CONFIG.colors.wall, ...strokeStyle },
    });

    const ball = Bodies.circle(pX(3), pY(2), 20, {
      restitution: 0.2,
      friction: 0,
      frictionAir: 0,
      render: { fillStyle: CONFIG.colors.ball, ...strokeStyle },
    });

    const goal = Bodies.rectangle(pX(18), pY(11), 80, 80, {
      isStatic: true,
      isSensor: true,
      label: 'GoalZone',
      render: { fillStyle: CONFIG.colors.goal, opacity: 0.3, ...strokeStyle },
    });

    World.add(world, [p1, p2, ball, goal]);
    return { ball, goal };
  },
};
