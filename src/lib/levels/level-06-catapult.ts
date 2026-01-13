import Matter from 'matter-js';
import { CONFIG, pX, pY, strokeStyle } from '@/constants/config';
import type { Level } from '@/types';

export const level06: Level = {
  id: 6,
  title: 'Catapult',
  difficulty: 3,
  desc: 'Launch the ball into the goal! Can you time it right?',
  hint: 'Drop a heavy object in the right place at the right time to send the ball flying.',
  stars: [1, 2],
  solution: `add a heavy square at 14, 1, delayed by 2 seconds`,

  // Turn system: TURN-BASED mode (first turn-based level!)
  turnConfig: {
    mode: 'turn-based',
    turnDuration: 45,              // 45 seconds per turn
    maxCommandsPerTurn: 5,         // Max 5 commands per turn
    physicsSimulationTime: 15,     // 15 seconds of physics after turn ends
    executionBufferTicks: 60,      // 1 second buffer for API latency
  },

  // Scoring: Chess mode (time pressure - timing the catapult matters!)
  scoring: {
    mode: 'chess',
    timeLimit: 60,   // Hard fail if turn exceeds 60 seconds
    timePar: 30,     // Target: 30 seconds (rewards quick, decisive actions)
  },

  setup: (World, Bodies, world) => {
    const group = Matter.Body.nextGroup(true);

    // Ramp for ball
    const ramp = Bodies.rectangle(pX(2), pY(11.5), pX(4), 5, {
      isStatic: true,
      angle: Math.PI / 16,
      render: { fillStyle: CONFIG.colors.wall, ...strokeStyle },
    });

    // Catapult
    const pivotX = pX(10);
    const pivotY = pY(13);
    const catapult = Bodies.rectangle(pivotX, pivotY - 10, pX(12), 10, {
      collisionFilter: { group: group },
      density: 0.0001,
      render: { fillStyle: CONFIG.colors.wall, ...strokeStyle },
    });

    const pivot = Bodies.rectangle(pivotX, pivotY + 20, 20, 60, {
      isStatic: true,
      collisionFilter: { group: group },
      render: { fillStyle: CONFIG.colors.wall, ...strokeStyle },
    });

    const constraint = Matter.Constraint.create({
      bodyA: catapult,
      pointB: { x: pivotX, y: pivotY - 10 },
      stiffness: 1.0,
      length: 0,
      render: { visible: true },
    });

    // Ball
    const ball = Bodies.circle(pX(1), pY(8), 20, {
      restitution: 0.0,
      friction: 0.0,
      density: 0.00001,
      render: { fillStyle: CONFIG.colors.ball, ...strokeStyle },
    });

    // Goal
    const goal = Bodies.rectangle(pX(18), pY(2), pX(4), pY(4), {
      isStatic: true,
      isSensor: true,
      label: 'GoalZone',
      render: { fillStyle: CONFIG.colors.goal, opacity: 0.3, ...strokeStyle },
    });

    World.add(world, [ramp, catapult, pivot, constraint, ball, goal]);
    return { ball, goal };
  },
};
