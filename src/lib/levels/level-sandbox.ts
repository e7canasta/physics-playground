import Matter from 'matter-js';
import { CONFIG, pX, pY, strokeStyle } from '@/constants/config';
import type { Level } from '@/types';

/**
 * SANDBOX LEVEL: Test Delayed Dynamic Bodies
 *
 * This level is designed to test and debug the delayed dynamic body pattern,
 * specifically for moving projectiles like ninja stars.
 *
 * WHAT TO TEST:
 * 1. Do the red circles start moving after their delays?
 * 2. Do they maintain their velocities?
 * 3. Does angular velocity work correctly?
 */
export const levelSandbox: Level = {
  id: 99,
  title: 'Sandbox: Moving Objects',
  difficulty: 1,
  desc: 'Testing delayed dynamic bodies. Watch the red circles - they should start moving after their delays.',
  hint: 'No user action needed. Just click RUN and watch the red projectiles move.',
  stars: [0, 1],
  solution: `// No code needed for this test`,
  setup: (World, Bodies, world, addEvent) => {
    // Simple floor
    const floor = Bodies.rectangle(CONFIG.width / 2, CONFIG.height + 25, CONFIG.width, 100, {
      isStatic: true,
      render: { fillStyle: CONFIG.colors.wall, ...strokeStyle },
    });

    // Ball (just for show, not needed for the test)
    const ball = Bodies.circle(pX(10), pY(1), 20, {
      restitution: 0.5,
      friction: 0.001,
      frictionAir: 0.001,
      render: { fillStyle: CONFIG.colors.ball, ...strokeStyle },
    });

    // Goal (just for show)
    const goal = Bodies.rectangle(pX(10), pY(14), pX(2), pY(2), {
      isStatic: true,
      isSensor: true,
      label: 'GoalZone',
      render: { fillStyle: CONFIG.colors.goal, opacity: 0.3, ...strokeStyle },
    });

    // TEST: Create delayed projectiles using the correct pattern
    const createTestProjectile = (
      x: number,
      y: number,
      vx: number,
      vy: number,
      angVel: number,
      delay: number,
      label: string
    ) => {
      console.log(`[Sandbox] Creating projectile "${label}" at (${x}, ${y}) with velocity (${vx}, ${vy}) and delay ${delay}s`);

      const projectile = Bodies.circle(x, y, 25, {
        render: {
          fillStyle: '#ef4444',
          strokeStyle: '#b91c1c',
          lineWidth: 4
        },
        restitution: 0.8,
        friction: 0,
        frictionAir: 0,
        frictionStatic: 0,
        isStatic: true,
        label: label,
      });

      // Store target velocities
      const targetVelocity = { x: vx, y: vy };
      const targetAngularVelocity = angVel;

      World.add(world, projectile);

      if (addEvent) {
        addEvent(delay, () => {
          console.log(`[Sandbox] Activating projectile "${label}" - setting velocity and making dynamic`);

          // CRITICAL: Re-set velocity just before making dynamic
          Matter.Body.setVelocity(projectile, targetVelocity);
          Matter.Body.setAngularVelocity(projectile, targetAngularVelocity);
          Matter.Body.setStatic(projectile, false);

          console.log(`[Sandbox] Projectile "${label}" is now dynamic with velocity:`, projectile.velocity);
        });
      } else {
        console.warn('[Sandbox] addEvent is not available!');
      }

      return projectile;
    };

    // Create test projectiles with different delays and velocities
    // Format: (x, y, vx, vy, angularVel, delay, label)

    // Projectile 1: Moving right from left edge, delay 0.5s
    createTestProjectile(pX(2), pY(5), 15, 0, 0.2, 0.5, 'Projectile-Right');

    // Projectile 2: Moving left from right edge, delay 1.0s
    createTestProjectile(pX(18), pY(7), -15, 0, -0.2, 1.0, 'Projectile-Left');

    // Projectile 3: Moving diagonally, delay 1.5s
    createTestProjectile(pX(2), pY(9), 12, -8, 0.3, 1.5, 'Projectile-Diagonal');

    // Projectile 4: Moving straight down with spin, delay 2.0s
    createTestProjectile(pX(10), pY(2), 0, 10, 0.5, 2.0, 'Projectile-Down');

    // Add visual reference lines to show expected paths
    const referenceLine1 = Bodies.rectangle(pX(10), pY(5), pX(16), 2, {
      isStatic: true,
      isSensor: true,
      render: {
        fillStyle: 'rgba(255,0,0,0.2)',
        strokeStyle: 'rgba(255,0,0,0.5)',
        lineWidth: 1
      },
    });

    const referenceLine2 = Bodies.rectangle(pX(10), pY(7), pX(16), 2, {
      isStatic: true,
      isSensor: true,
      render: {
        fillStyle: 'rgba(255,0,0,0.2)',
        strokeStyle: 'rgba(255,0,0,0.5)',
        lineWidth: 1
      },
    });

    World.add(world, [floor, ball, goal, referenceLine1, referenceLine2]);
    return { ball, goal };
  },
};
