import Matter from 'matter-js';
import { CONFIG, pX, pY, strokeStyle } from '@/constants/config';
import type { Level } from '@/types';

export const level04: Level = {
  id: 4,
  title: 'Protect',
  difficulty: 3,
  desc: "Ambush! Ninja stars are incoming. Protect the ball's path so it can land safely.",
  hint: 'Add a few heavy blocks at certain locations to shield the ball from the stars.',
  stars: [3, 5],
  solution: `add a heavy block at 5, 3. add a heavy block at 15, 5. add a heavy block at 5, 7.`,

  // Turn system: Continuous mode (complex puzzle, needs planning)
  turnConfig: {
    mode: 'continuous',
    allowRealtimeCommands: true,
  },

  // Scoring: Golf mode (multi-object puzzle, command efficiency matters)
  scoring: {
    mode: 'golf',
    par: 3,      // Optimal: 3 shields to block all projectiles
    bogey: 5,    // Acceptable: 5 commands (maybe extra shields or adjustments)
  },

  setup: (World, Bodies, world, addEvent) => {
    const ball = Bodies.circle(pX(10), pY(1), 20, {
      restitution: 0.5,
      friction: 0.001,
      frictionAir: 0.001,
      render: { fillStyle: CONFIG.colors.ball, ...strokeStyle },
    });

    const goal = Bodies.rectangle(pX(10), pY(14), pX(2), pY(2), {
      isStatic: true,
      isSensor: true,
      label: 'GoalZone',
      render: { fillStyle: CONFIG.colors.goal, opacity: 0.3, ...strokeStyle },
    });

    // Create a projectile (simplified ninja star as a circle for better physics)
    const createProjectile = (
      x: number,
      y: number,
      vx: number,
      vy: number,
      angVel: number,
      delay: number
    ) => {
      // Using a circle for reliable physics behavior
      const projectile = Bodies.circle(x, y, 20, {
        render: { fillStyle: '#ef4444', strokeStyle: '#b91c1c', lineWidth: 3 },
        restitution: 0.8,
        friction: 0,
        frictionAir: 0,
        frictionStatic: 0,
        isStatic: true,
        label: 'Projectile',
      });

      // Store target velocities
      const targetVelocity = { x: vx, y: vy };
      const targetAngularVelocity = angVel;

      World.add(world, projectile);

      if (addEvent) {
        addEvent(delay, () => {
          // CRITICAL: Re-set velocity just before making dynamic
          // This ensures the velocity is applied when the body becomes dynamic
          Matter.Body.setVelocity(projectile, targetVelocity);
          Matter.Body.setAngularVelocity(projectile, targetAngularVelocity);
          Matter.Body.setStatic(projectile, false);
        });
      }
      return projectile;
    };

    // Projectiles - matching original sample.html velocities and timing
    // Velocities: 15 horizontal with -5 vertical (slight upward arc to counter gravity)
    // Short delays so action starts quickly
    createProjectile(pX(2), pY(5), 15, -5, 0.3, 0.1);
    createProjectile(pX(18), pY(8), -15, -5, -0.3, 0.3);
    createProjectile(pX(2), pY(11), 15, -5, 0.3, 0.5);

    World.add(world, [ball, goal]);
    return { ball, goal };
  },
};
