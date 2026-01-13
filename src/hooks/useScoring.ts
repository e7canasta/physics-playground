/**
 * Scoring Hooks
 *
 * Provides access to level scores and ranks for UI components.
 */

import { useGameStore } from '@/store/gameStore';
import type { Rank } from '@/types/scoring';

/**
 * Get score information for a specific level
 */
export function useLevelScore(levelId: number) {
  const progress = useGameStore((state) => state.progress);

  const score = progress.scores?.[levelId] ?? null;
  const rank = (progress.ranks?.[levelId] as Rank) ?? null;
  const stars = progress.stars[levelId] ?? 0;

  return {
    score,
    rank,
    stars, // Legacy
    hasScore: score !== null,
    hasRank: rank !== null,
  };
}

/**
 * Get all scores for progress display
 */
export function useAllScores() {
  const progress = useGameStore((state) => state.progress);

  return {
    scores: progress.scores ?? {},
    ranks: progress.ranks ?? {},
    stars: progress.stars,
  };
}

/**
 * Get current level's scoring config
 */
export function useCurrentLevelScoring() {
  const currentLevelId = useGameStore((state) => state.currentLevelId);

  // Get level from LEVELS array
  if (currentLevelId === null) {
    return {
      hasScoring: false,
      config: null,
      mode: null,
    };
  }

  // Import LEVELS dynamically to avoid circular dependency
  // For now, just return null - this will be populated by components
  return {
    hasScoring: false,
    config: null,
    mode: null,
  };
}

/**
 * Calculate total score across all levels
 */
export function useTotalScore() {
  const scores = useGameStore((state) => state.progress.scores ?? {});

  const totalScore = Object.values(scores).reduce((sum, score) => sum + score, 0);
  const levelCount = Object.keys(scores).length;
  const averageScore = levelCount > 0 ? totalScore / levelCount : 0;

  return {
    totalScore,
    levelCount,
    averageScore,
  };
}

/**
 * Get rank distribution across all completed levels
 */
export function useRankDistribution() {
  const ranks = useGameStore((state) => state.progress.ranks ?? {});

  const distribution: Record<Rank, number> = {
    S: 0,
    A: 0,
    B: 0,
    C: 0,
    D: 0,
    F: 0,
  };

  Object.values(ranks).forEach((rank) => {
    if (rank in distribution) {
      distribution[rank as Rank]++;
    }
  });

  const total = Object.values(distribution).reduce((sum, count) => sum + count, 0);

  return {
    distribution,
    total,
    percentages: {
      S: total > 0 ? (distribution.S / total) * 100 : 0,
      A: total > 0 ? (distribution.A / total) * 100 : 0,
      B: total > 0 ? (distribution.B / total) * 100 : 0,
      C: total > 0 ? (distribution.C / total) * 100 : 0,
      D: total > 0 ? (distribution.D / total) * 100 : 0,
      F: total > 0 ? (distribution.F / total) * 100 : 0,
    },
  };
}
