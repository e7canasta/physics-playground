import Matter from 'matter-js';
import { CONFIG, pX, pY, strokeStyle } from '@/constants/config';
import type { Level } from '@/types';

export const level07: Level = {
  id: 7,
  title: "Newton's Cradle",
  difficulty: 4,
  desc: "A chain reaction! The ball is part of a Newton's cradle. How can we get things moving?",
  hint: 'Add heavy circles on the left and right to start the motion. You may need to time them carefully xD.',
  stars: [2, 4],
  solution: `Add a heavy circle in the top left. Add a heavy circle in the top right, delayed by 10 seconds.`,

  // Turn system: TURN-BASED mode (advanced level with complex chain reaction)
  turnConfig: {
    mode: 'turn-based',
    turnDuration: 60,              // 60 seconds per turn (more time for complex planning)
    maxCommandsPerTurn: 3,         // Strict limit: max 3 commands (forces precision)
    physicsSimulationTime: 20,     // 20 seconds of physics (long chain reaction)
    executionBufferTicks: 60,      // 1 second buffer for API latency
  },

  // Scoring: Speedrun mode (balanced: command efficiency + timing precision)
  scoring: {
    mode: 'speedrun',
    par: 2,          // Optimal: 2 impacts (left + right)
    timePar: 20,     // Target: ~20 seconds (includes delay timing for chain reaction)
    weights: {
      commandWeight: 0.5,  // 50% command efficiency
      timeWeight: 0.5,     // 50% time efficiency (equal balance for final level)
    },
  },

  setup: (World, Bodies, world) => {
    const xx = pX(8);
    const yy = pY(2);
    const number = 5;
    const size = 25;
    const length = pY(4);

    const separation = 2.1;
    for (let i = 0; i < number; i++) {
      const x = xx + i * (size * separation);
      const circle = Bodies.circle(x, yy + length, size, {
        inertia: Infinity,
        restitution: 0.1,
        friction: 0,
        frictionAir: 0,
        slop: size * 0.02,
        render: { fillStyle: CONFIG.colors.wall, ...strokeStyle },
      });
      const constraint = Matter.Constraint.create({
        pointA: { x: x, y: yy },
        bodyB: circle,
        stiffness: 1,
        length: length,
        render: { strokeStyle: '#000', lineWidth: 1 },
      });
      World.add(world, [circle, constraint]);
    }

    const ramp = Bodies.rectangle(pX(4), pY(5.5), pX(7), 10, {
      friction: 0.01,
      frictionStatic: 0.01,
      restitution: 0.1,
      isStatic: true,
      angle: Math.PI / 12,
      render: { fillStyle: CONFIG.colors.wall, ...strokeStyle },
    });

    // Tunnel walls
    const p1 = Bodies.rectangle(pX(14.5), yy + length + 30, pX(3), 10, {
      isStatic: true,
      render: { fillStyle: CONFIG.colors.wall, ...strokeStyle },
    });
    const p2 = Bodies.rectangle(pX(15.25), yy + length + 30 - pY(1) - 10, pX(4.5), 10, {
      isStatic: true,
      render: { fillStyle: CONFIG.colors.wall, ...strokeStyle },
    });
    const p3 = Bodies.rectangle(pX(17.85), pY(8), pX(4), 10, {
      isStatic: true,
      render: { fillStyle: CONFIG.colors.wall, ...strokeStyle },
    });
    const p4 = Bodies.rectangle(pX(19.75), pY(6.1), pX(4), 10, {
      angle: Math.PI / 2,
      restitution: 0.1,
      isStatic: true,
      render: { fillStyle: CONFIG.colors.wall, ...strokeStyle },
    });

    const ball = Bodies.circle(xx + number * (size * separation), yy + length, 20, {
      restitution: 0.1,
      friction: 0.0,
      frictionAir: 0.0,
      render: { fillStyle: CONFIG.colors.ball, ...strokeStyle },
    });

    const goal = Bodies.rectangle(pX(6.5), pY(12.5), pX(8), pY(4), {
      isStatic: true,
      isSensor: true,
      label: 'GoalZone',
      render: { fillStyle: CONFIG.colors.goal, opacity: 0.3, ...strokeStyle },
    });

    World.add(world, [ramp, p1, p2, p3, p4, ball, goal]);

    return { ball, goal };
  },
};
