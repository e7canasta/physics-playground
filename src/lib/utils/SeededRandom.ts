/**
 * Seeded Pseudo-Random Number Generator (PRNG)
 *
 * Provides deterministic randomness for reproducible simulations.
 * Uses Linear Congruential Generator (LCG) algorithm.
 *
 * Same seed = same sequence of random numbers (always).
 *
 * Usage:
 * ```typescript
 * const rng = new SeededRandom(12345);
 * console.log(rng.next()); // 0.38836...
 * console.log(rng.next()); // 0.61279...
 *
 * // Reset to reproduce same sequence
 * rng.reset(12345);
 * console.log(rng.next()); // 0.38836... (same as before)
 * ```
 */

export class SeededRandom {
  private seed: number;
  private initialSeed: number;

  /**
   * Create a new seeded random number generator.
   * @param seed Initial seed value (integer)
   */
  constructor(seed: number = 12345) {
    this.seed = seed >>> 0; // Ensure unsigned 32-bit integer
    this.initialSeed = this.seed;
  }

  /**
   * Generate next random number in range [0, 1).
   * Linear Congruential Generator (LCG) with parameters:
   * - a = 1664525
   * - c = 1013904223
   * - m = 2^32
   *
   * These are the same parameters used in Numerical Recipes.
   */
  next(): number {
    // LCG formula: seed = (a * seed + c) mod m
    this.seed = (this.seed * 1664525 + 1013904223) >>> 0;
    return this.seed / 0x100000000; // Normalize to [0, 1)
  }

  /**
   * Generate random integer in range [min, max] (inclusive).
   */
  nextInt(min: number, max: number): number {
    return Math.floor(this.next() * (max - min + 1)) + min;
  }

  /**
   * Generate random float in range [min, max).
   */
  nextFloat(min: number, max: number): number {
    return this.next() * (max - min) + min;
  }

  /**
   * Generate random boolean with given probability.
   * @param probability Probability of returning true (0-1)
   */
  nextBoolean(probability: number = 0.5): boolean {
    return this.next() < probability;
  }

  /**
   * Pick a random element from an array.
   */
  choice<T>(array: T[]): T {
    if (array.length === 0) {
      throw new Error('Cannot pick from empty array');
    }
    return array[this.nextInt(0, array.length - 1)];
  }

  /**
   * Shuffle an array in-place using Fisher-Yates algorithm.
   * Returns the same array for chaining.
   */
  shuffle<T>(array: T[]): T[] {
    for (let i = array.length - 1; i > 0; i--) {
      const j = this.nextInt(0, i);
      [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
  }

  /**
   * Generate random point in a circle (uniform distribution).
   * Uses rejection sampling.
   */
  nextPointInCircle(radius: number = 1): [number, number] {
    let x: number, y: number;
    do {
      x = this.nextFloat(-radius, radius);
      y = this.nextFloat(-radius, radius);
    } while (x * x + y * y > radius * radius);
    return [x, y];
  }

  /**
   * Generate random angle in radians [0, 2π).
   */
  nextAngle(): number {
    return this.next() * Math.PI * 2;
  }

  /**
   * Generate random value from normal distribution (Gaussian).
   * Uses Box-Muller transform.
   * @param mean Mean of distribution
   * @param stdDev Standard deviation
   */
  nextGaussian(mean: number = 0, stdDev: number = 1): number {
    // Box-Muller transform
    const u1 = this.next();
    const u2 = this.next();
    const z0 = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    return z0 * stdDev + mean;
  }

  /**
   * Reset the generator to initial seed.
   */
  resetToInitial(): void {
    this.seed = this.initialSeed;
  }

  /**
   * Reset the generator to a new seed.
   */
  reset(newSeed: number): void {
    this.seed = newSeed >>> 0;
    this.initialSeed = this.seed;
  }

  /**
   * Get current seed state (for saving).
   */
  getState(): number {
    return this.seed;
  }

  /**
   * Restore seed state (for loading).
   */
  setState(state: number): void {
    this.seed = state >>> 0;
  }

  /**
   * Clone this RNG with the same current state.
   */
  clone(): SeededRandom {
    const cloned = new SeededRandom(this.initialSeed);
    cloned.seed = this.seed;
    return cloned;
  }
}

/**
 * Global seeded RNG instance.
 * Can be used for game-wide deterministic randomness.
 */
export const globalRng = new SeededRandom(Date.now());

/**
 * Utility: Generate deterministic UUID based on seed.
 * Useful for creating stable IDs in tests.
 */
export function deterministicUUID(seed: number): string {
  const rng = new SeededRandom(seed);

  const hex = () => {
    return Math.floor(rng.next() * 16).toString(16);
  };

  const block = (length: number) => {
    let result = '';
    for (let i = 0; i < length; i++) {
      result += hex();
    }
    return result;
  };

  return `${block(8)}-${block(4)}-4${block(3)}-${hex()}${block(3)}-${block(12)}`;
}
