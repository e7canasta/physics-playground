import { CONFIG, pX, strokeStyle } from '@/constants/config';
import type { Level } from '@/types';

export const level02: Level = {
  id: 2,
  title: 'A Little Push',
  difficulty: 2,
  desc: "Oh no, we're stuck! Give the ball a nudge to get it moving towards the goal.",
  hint: 'Drop a heavy object in the top left to push it towards the goal.',
  stars: [1, 3],
  solution: `Add a circle at 2,2`,

  // Turn system: Continuous mode (still learning)
  turnConfig: {
    mode: 'continuous',
    allowRealtimeCommands: true,
  },

  // Scoring: Golf mode (introduce efficiency thinking)
  scoring: {
    mode: 'golf',
    par: 1,      // Optimal: 1 object to push the ball
    bogey: 2,    // Acceptable: 2 commands (maybe adjusting position)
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

    const ball = Bodies.circle(pX(2.2), CONFIG.height - 50 - 20, 20, {
      restitution: 0.6,
      friction: 0,
      frictionAir: 0,
      frictionStatic: 0,
      render: { fillStyle: CONFIG.colors.ball, ...strokeStyle },
    });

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
