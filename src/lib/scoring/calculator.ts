/**
 * Multi-Metric Scoring Calculator
 *
 * Calculates scores for different gameplay modes:
 * - Golf: Minimize command count
 * - Chess: Time pressure
 * - Speedrun/Progressive: Weighted combination
 * - Stars: Legacy system (backward compat)
 */

import type { ScoringConfig, LevelResult, LevelScore, Rank } from '@/types/scoring';

/**
 * Main scoring calculator - dispatches to mode-specific calculators
 */
export function calculateScore(
  config: ScoringConfig,
  result: LevelResult
): LevelScore {
  if (!result.completed) {
    return createFailedScore(result);
  }

  switch (config.mode) {
    case 'golf':
      return calculateGolfScore(config, result);
    case 'chess':
      return calculateChessScore(config, result);
    case 'speedrun':
      return calculateSpeedrunScore(config, result);
    case 'stars':
      return calculateStarScore(config, result);
    default:
      console.warn(`Unknown scoring mode: ${config.mode}`);
      return calculateStarScore(config, result);
  }
}

/**
 * Golf Mode: Minimize command count
 *
 * Scoring:
 * - Eagle (-2 or more): 1000 points, S rank
 * - Birdie (-1): 900 points, A rank
 * - Par (0): 800 points, B rank
 * - Bogey range (+1 to bogey): 700-600 points, C rank
 * - Over bogey: 500 points, D rank
 */
function calculateGolfScore(config: ScoringConfig, result: LevelResult): LevelScore {
  const par = config.par ?? 3;
  const bogey = config.bogey ?? par + 2;

  const commandsDelta = result.commandsUsed - par;

  let score: number;
  let rank: Rank;
  let golfLabel: string;

  if (commandsDelta <= -2) {
    score = 1000;
    rank = 'S';
    golfLabel = 'Eagle';
  } else if (commandsDelta === -1) {
    score = 900;
    rank = 'A';
    golfLabel = 'Birdie';
  } else if (commandsDelta === 0) {
    score = 800;
    rank = 'B';
    golfLabel = 'Par';
  } else if (commandsDelta <= bogey - par) {
    // Linear interpolation between par and bogey
    const range = bogey - par;
    const penalty = (commandsDelta / range) * 100;
    score = Math.max(500, 700 - Math.floor(penalty));
    rank = 'C';
    golfLabel = commandsDelta === 1 ? 'Bogey' : `+${commandsDelta}`;
  } else {
    score = 500;
    rank = 'D';
    golfLabel = `+${commandsDelta}`;
  }

  return {
    commandsUsed: result.commandsUsed,
    timeElapsed: result.timeElapsed,
    attemptsCount: result.attempts ?? 1,
    score,
    rank,
    commandsDelta,
    timeDelta: 0,
    golfLabel,
  };
}

/**
 * Chess Mode: Time pressure
 *
 * Hard time limit - fail if exceeded
 * Scoring based on time efficiency vs par time
 *
 * Efficiency = timePar / actualTime
 * - >= 1.5x: 1000 points, S rank
 * - >= 1.2x: 900 points, A rank
 * - >= 1.0x: 800 points, B rank
 * - >= 0.8x: 700 points, C rank
 * - < 0.8x: 600 points, D rank
 */
function calculateChessScore(config: ScoringConfig, result: LevelResult): LevelScore {
  const timeLimit = config.timeLimit ?? 60;
  const timePar = config.timePar ?? timeLimit * 0.5;

  const timeDelta = result.timeElapsed - timePar;

  // Hard fail if exceeded time limit
  if (result.timeElapsed > timeLimit) {
    return {
      commandsUsed: result.commandsUsed,
      timeElapsed: result.timeElapsed,
      attemptsCount: result.attempts ?? 1,
      score: 0,
      rank: 'F',
      commandsDelta: 0,
      timeDelta,
      timeEfficiency: 0,
    };
  }

  const efficiency = timePar / result.timeElapsed;
  let score: number;
  let rank: Rank;

  if (efficiency >= 1.5) {
    score = 1000;
    rank = 'S';
  } else if (efficiency >= 1.2) {
    score = 900;
    rank = 'A';
  } else if (efficiency >= 1.0) {
    score = 800;
    rank = 'B';
  } else if (efficiency >= 0.8) {
    score = 700;
    rank = 'C';
  } else {
    score = 600;
    rank = 'D';
  }

  return {
    commandsUsed: result.commandsUsed,
    timeElapsed: result.timeElapsed,
    attemptsCount: result.attempts ?? 1,
    score,
    rank,
    commandsDelta: 0,
    timeDelta,
    timeEfficiency: efficiency,
  };
}

/**
 * Speedrun/Progressive Mode: Weighted combination
 *
 * Combines command efficiency and time efficiency with weights
 * Default: 60% commands, 40% time
 *
 * Each metric scored 0-1:
 * - Command score: 1.0 at par, decreases with more commands
 * - Time score: 1.0 at par time, decreases with more time
 *
 * Combined score = weighted sum × 1000
 */
function calculateSpeedrunScore(
  config: ScoringConfig,
  result: LevelResult
): LevelScore {
  const par = config.par ?? 3;
  const timePar = config.timePar ?? 30;
  const commandWeight = config.weights?.commandWeight ?? 0.6;
  const timeWeight = config.weights?.timeWeight ?? 0.4;

  // Validate weights sum to ~1.0
  const weightSum = commandWeight + timeWeight;
  if (Math.abs(weightSum - 1.0) > 0.01) {
    console.warn(
      `Scoring weights don't sum to 1.0: ${weightSum} (command: ${commandWeight}, time: ${timeWeight})`
    );
  }

  // Calculate individual scores (0-1)
  // Score decreases by 50% for each doubling above par
  const commandScore = Math.max(
    0,
    1 - ((result.commandsUsed - par) / par) * 0.5
  );

  const timeScore = Math.max(
    0,
    1 - ((result.timeElapsed - timePar) / timePar) * 0.5
  );

  // Weighted combination
  const combinedScore = commandScore * commandWeight + timeScore * timeWeight;

  // Convert to 0-1000 points
  const points = Math.round(combinedScore * 1000);

  // Determine rank
  let rank: Rank;
  if (points >= 900) rank = 'S';
  else if (points >= 800) rank = 'A';
  else if (points >= 700) rank = 'B';
  else if (points >= 600) rank = 'C';
  else if (points >= 500) rank = 'D';
  else rank = 'F';

  return {
    commandsUsed: result.commandsUsed,
    timeElapsed: result.timeElapsed,
    attemptsCount: result.attempts ?? 1,
    score: points,
    rank,
    commandsDelta: result.commandsUsed - par,
    timeDelta: result.timeElapsed - timePar,
  };
}

/**
 * Stars Mode: Legacy system (backward compatibility)
 *
 * Based on star thresholds from Level definition
 * Simplified scoring:
 * - 3 stars: 1000 points, S rank
 * - 2 stars: 800 points, B rank
 * - 1 star: 600 points, D rank
 */
function calculateStarScore(config: ScoringConfig, result: LevelResult): LevelScore {
  const par = config.par ?? 3; // 3-star threshold
  const bogey = config.bogey ?? par + 1; // 2-star threshold

  let score: number;
  let rank: Rank;

  if (result.commandsUsed <= par) {
    score = 1000;
    rank = 'S';
  } else if (result.commandsUsed <= bogey) {
    score = 800;
    rank = 'B';
  } else {
    score = 600;
    rank = 'D';
  }

  return {
    commandsUsed: result.commandsUsed,
    timeElapsed: result.timeElapsed,
    attemptsCount: result.attempts ?? 1,
    score,
    rank,
    commandsDelta: result.commandsUsed - par,
    timeDelta: 0,
  };
}

/**
 * Create a failed score (level not completed)
 */
function createFailedScore(result: LevelResult): LevelScore {
  return {
    commandsUsed: result.commandsUsed,
    timeElapsed: result.timeElapsed,
    attemptsCount: result.attempts ?? 1,
    score: 0,
    rank: 'F',
    commandsDelta: 0,
    timeDelta: 0,
  };
}

/**
 * Compare two scores to determine which is better
 * Returns: 1 if score1 > score2, -1 if score1 < score2, 0 if equal
 */
export function compareScores(score1: LevelScore, score2: LevelScore): number {
  if (score1.score > score2.score) return 1;
  if (score1.score < score2.score) return -1;
  return 0;
}

/**
 * Get rank color for UI display
 */
export function getRankColor(rank: Rank): string {
  switch (rank) {
    case 'S':
      return '#FFD700'; // Gold
    case 'A':
      return '#C0C0C0'; // Silver
    case 'B':
      return '#CD7F32'; // Bronze
    case 'C':
      return '#4A90E2'; // Blue
    case 'D':
      return '#8E8E93'; // Gray
    case 'F':
      return '#FF3B30'; // Red
    default:
      return '#8E8E93';
  }
}

/**
 * Get rank label for display
 */
export function getRankLabel(rank: Rank): string {
  switch (rank) {
    case 'S':
      return 'Exceptional';
    case 'A':
      return 'Excellent';
    case 'B':
      return 'Good';
    case 'C':
      return 'Acceptable';
    case 'D':
      return 'Completed';
    case 'F':
      return 'Failed';
    default:
      return 'Unknown';
  }
}

/**
 * Format score for display
 */
export function formatScore(score: number): string {
  return score.toLocaleString();
}

/**
 * Format time for display
 */
export function formatTime(seconds: number): string {
  if (seconds < 60) {
    return `${seconds.toFixed(1)}s`;
  }
  const minutes = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${minutes}:${secs.toString().padStart(2, '0')}`;
}
