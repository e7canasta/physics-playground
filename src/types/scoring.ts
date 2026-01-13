/**
 * Multi-Metric Scoring System Types
 *
 * Supports multiple scoring modes: Golf (minimize commands), Chess (time pressure),
 * Progressive (weighted combination), and legacy Stars system.
 */

/**
 * Scoring modes
 */
export type ScoringMode = 'golf' | 'chess' | 'speedrun' | 'stars';

/**
 * Rank grades
 */
export type Rank = 'S' | 'A' | 'B' | 'C' | 'D' | 'F';

/**
 * Scoring configuration for a level
 *
 * Defines how the level is scored and what metrics matter.
 */
export interface ScoringConfig {
  /** Scoring mode */
  mode: ScoringMode;

  // Golf mode (command efficiency)
  /** Optimal command count (par) */
  par?: number;

  /** Acceptable command count (bogey) */
  bogey?: number;

  // Chess mode (time pressure)
  /** Hard time limit in seconds (fail if exceeded) */
  timeLimit?: number;

  /** Target time in seconds (par time) */
  timePar?: number;

  // Speedrun/Progressive mode (weighted)
  /** Metric weights (must sum to 1.0) */
  weights?: {
    /** Weight for command efficiency (0-1) */
    commandWeight: number;
    /** Weight for time efficiency (0-1) */
    timeWeight: number;
  };

  // Optional
  /** Best known time for speedrun display (informational) */
  worldRecord?: number;
}

/**
 * Level completion result
 *
 * Raw metrics from gameplay used for score calculation.
 */
export interface LevelResult {
  /** Total commands used (planning + realtime) */
  commandsUsed: number;

  /** Time elapsed in seconds */
  timeElapsed: number;

  /** Level completed successfully */
  completed: boolean;

  /** Number of attempts (resets) */
  attempts?: number;
}

/**
 * Calculated score breakdown
 *
 * Detailed scoring information for display and storage.
 */
export interface LevelScore {
  // Metrics
  /** Commands used */
  commandsUsed: number;

  /** Time elapsed (seconds) */
  timeElapsed: number;

  /** Attempts count */
  attemptsCount: number;

  // Calculated
  /** Score points (0-1000) */
  score: number;

  /** Letter rank */
  rank: Rank;

  // Deltas (for comparison)
  /** Commands - par (negative = under par) */
  commandsDelta: number;

  /** Time - timePar (negative = faster) */
  timeDelta: number;

  // Mode-specific display
  /** Golf: "Birdie", "Eagle", "Par", "Bogey", etc. */
  golfLabel?: string;

  /** Chess: efficiency percentage */
  timeEfficiency?: number;
}

/**
 * Scoring calculator function signature
 */
export type ScoreCalculator = (
  config: ScoringConfig,
  result: LevelResult
) => LevelScore;

/**
 * Progress data with new scoring
 *
 * Extends existing progress to include rank and score tracking.
 */
export interface ScoringProgress {
  /** Best rank achieved per level */
  ranks: Record<number, Rank>;

  /** Best score achieved per level */
  scores: Record<number, number>;

  /** Legacy star counts (backward compat) */
  stars: Record<number, number>;
}
