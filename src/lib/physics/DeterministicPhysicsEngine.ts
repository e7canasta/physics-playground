/**
 * Deterministic Physics Engine
 *
 * Wraps Matter.js with fixed timestep for deterministic simulation.
 * Same inputs + same timestep = same outputs (always).
 *
 * Key Features:
 * - Fixed timestep (60fps = 16.666ms per frame)
 * - Frame number tracking
 * - Accumulator for smooth variable framerate
 * - Deterministic settings
 *
 * Usage:
 * ```typescript
 * const physics = new DeterministicPhysicsEngine();
 *
 * // Game loop (variable deltaTime from requestAnimationFrame)
 * function gameLoop(deltaTime: number) {
 *   physics.update(deltaTime); // Internally steps in fixed increments
 *   render();
 * }
 * ```
 *
 * Why Determinism Matters:
 * 1. Replay system - Reproduce exact simulation from commands
 * 2. Testing - Automated validation of level solutions
 * 3. Future multiplayer - Synchronized physics across clients
 * 4. Bug reports - Reproduce issues from command history
 */

import Matter from 'matter-js';

export interface PhysicsConfig {
  /**
   * Fixed timestep in milliseconds.
   * Default: 16.666ms (60fps)
   */
  fixedTimeStep?: number;

  /**
   * Gravity vector [x, y].
   * Default: [0, 1] (downward)
   */
  gravity?: [number, number];

  /**
   * Number of position iterations per step.
   * Higher = more accurate but slower.
   * Default: 6
   */
  positionIterations?: number;

  /**
   * Number of velocity iterations per step.
   * Higher = more accurate but slower.
   * Default: 4
   */
  velocityIterations?: number;

  /**
   * Number of constraint iterations per step.
   * Default: 2
   */
  constraintIterations?: number;
}

export class DeterministicPhysicsEngine {
  private engine: Matter.Engine;

  // Fixed timestep settings
  private readonly FIXED_TIMESTEP: number; // milliseconds
  private accumulator = 0;
  private frameNumber = 0;

  // Configuration
  private readonly config: Required<PhysicsConfig>;

  constructor(config: PhysicsConfig = {}) {
    // Default configuration
    this.config = {
      fixedTimeStep: 1000 / 60, // 16.666ms (60fps)
      gravity: [0, 1],
      positionIterations: 6,
      velocityIterations: 4,
      constraintIterations: 2,
      ...config,
    };

    this.FIXED_TIMESTEP = this.config.fixedTimeStep;

    // Create Matter.js engine with deterministic settings
    this.engine = Matter.Engine.create({
      // Deterministic solver settings
      positionIterations: this.config.positionIterations,
      velocityIterations: this.config.velocityIterations,
      constraintIterations: this.config.constraintIterations,

      // Gravity
      gravity: {
        x: this.config.gravity[0],
        y: this.config.gravity[1],
        scale: 0.001, // Matter.js default
      },

      // Timing
      timing: {
        timeScale: 1, // Normal speed (we control timestep)
      },
    });

    // Important: Disable Matter.Runner (we control timing manually)
    // This ensures deterministic stepping
  }

  /**
   * Update physics with variable deltaTime.
   * Internally steps in fixed increments for determinism.
   *
   * This is the CORE of deterministic physics:
   * - Variable framerate input (deltaTime varies)
   * - Fixed internal timestep (always same dt)
   * - Accumulator handles fractional timesteps
   */
  update(deltaTime: number): void {
    // Clamp deltaTime to prevent spiral of death
    // (if game freezes, don't try to catch up too much)
    const clampedDelta = Math.min(deltaTime, 250); // Max 250ms (4fps)

    this.accumulator += clampedDelta;

    // Step physics in fixed increments
    // This guarantees: same inputs → same outputs
    while (this.accumulator >= this.FIXED_TIMESTEP) {
      this.fixedUpdate(this.FIXED_TIMESTEP);
      this.accumulator -= this.FIXED_TIMESTEP;
      this.frameNumber++;
    }
  }

  /**
   * Fixed timestep update.
   * ALWAYS called with exact same dt for determinism.
   */
  private fixedUpdate(dt: number): void {
    // Update Matter.js engine with fixed timestep
    Matter.Engine.update(this.engine, dt);
  }

  /**
   * Get current physics frame number.
   * Useful for replay system and debugging.
   */
  getFrameNumber(): number {
    return this.frameNumber;
  }

  /**
   * Get the Matter.js engine instance.
   * Use this to access the world, bodies, etc.
   */
  getEngine(): Matter.Engine {
    return this.engine;
  }

  /**
   * Get the physics world.
   */
  getWorld(): Matter.World {
    return this.engine.world;
  }

  /**
   * Reset physics state.
   * Clears accumulator and resets frame number.
   */
  reset(): void {
    this.accumulator = 0;
    this.frameNumber = 0;

    // Clear all bodies from world
    Matter.Composite.clear(this.engine.world, false);

    // Clear events
    (this.engine as any).events = {};
  }

  /**
   * Set gravity vector.
   */
  setGravity(x: number, y: number): void {
    this.engine.gravity.x = x;
    this.engine.gravity.y = y;
  }

  /**
   * Get current gravity.
   */
  getGravity(): [number, number] {
    return [this.engine.gravity.x, this.engine.gravity.y];
  }

  /**
   * Pause physics simulation.
   */
  pause(): void {
    this.engine.timing.timeScale = 0;
  }

  /**
   * Resume physics simulation.
   */
  resume(): void {
    this.engine.timing.timeScale = 1;
  }

  /**
   * Check if physics is paused.
   */
  isPaused(): boolean {
    return this.engine.timing.timeScale === 0;
  }

  /**
   * Set physics speed multiplier.
   * 1.0 = normal speed, 0.5 = half speed, 2.0 = double speed
   */
  setSpeed(speed: number): void {
    this.engine.timing.timeScale = speed;
  }

  /**
   * Get current speed multiplier.
   */
  getSpeed(): number {
    return this.engine.timing.timeScale;
  }

  /**
   * Get accumulator value (for debugging).
   * Shows how much time is "left over" after fixed steps.
   */
  getAccumulator(): number {
    return this.accumulator;
  }

  /**
   * Get interpolation alpha for smooth rendering.
   * Use this to interpolate between physics states for smoother visuals.
   *
   * alpha = accumulator / fixedTimeStep
   * 0.0 = at last physics frame
   * 1.0 = exactly at next physics frame
   */
  getInterpolationAlpha(): number {
    return this.accumulator / this.FIXED_TIMESTEP;
  }

  /**
   * Serialize physics state for saving/replay.
   * Returns minimal state needed to restore simulation.
   */
  serializeState(): PhysicsState {
    return {
      frameNumber: this.frameNumber,
      accumulator: this.accumulator,
      gravity: this.getGravity(),
      timeScale: this.engine.timing.timeScale,
      // Bodies would be serialized separately by game state
    };
  }

  /**
   * Restore physics state from serialized data.
   */
  restoreState(state: PhysicsState): void {
    this.frameNumber = state.frameNumber;
    this.accumulator = state.accumulator;
    this.setGravity(state.gravity[0], state.gravity[1]);
    this.setSpeed(state.timeScale);
  }

  /**
   * Get physics statistics for debugging.
   */
  getStats(): PhysicsStats {
    const bodies = Matter.Composite.allBodies(this.engine.world);

    return {
      frameNumber: this.frameNumber,
      accumulator: this.accumulator,
      bodyCount: bodies.length,
      constraintCount: Matter.Composite.allConstraints(this.engine.world).length,
      gravity: this.getGravity(),
      timeScale: this.getSpeed(),
      isPaused: this.isPaused(),
    };
  }

  /**
   * Dispose of the physics engine.
   * Cleans up resources.
   */
  dispose(): void {
    Matter.Engine.clear(this.engine);
  }
}

/**
 * Physics state for serialization.
 */
export interface PhysicsState {
  frameNumber: number;
  accumulator: number;
  gravity: [number, number];
  timeScale: number;
}

/**
 * Physics statistics.
 */
export interface PhysicsStats {
  frameNumber: number;
  accumulator: number;
  bodyCount: number;
  constraintCount: number;
  gravity: [number, number];
  timeScale: number;
  isPaused: boolean;
}
