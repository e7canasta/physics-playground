/**
 * JSON-based Level System
 *
 * Loads levels from JSON files using the LevelLoader.
 * Feature flag: VITE_USE_JSON_LEVELS=true
 */

import type { Level } from '@/types/game';
import { levelLoader } from './LevelLoader';
import { convertJsonLevel } from './converter';

/**
 * Load all levels from JSON files.
 */
export async function loadJsonLevels(): Promise<Level[]> {
  try {
    const levels: Level[] = [];

    // Try to load levels 0-99 (stop when not found)
    for (let i = 0; i < 100; i++) {
      try {
        const loaded = await levelLoader.load(i);
        const level = convertJsonLevel(loaded.definition);
        levels.push(level);
      } catch (error) {
        // Stop when level not found
        if ((error as any).name === 'LevelNotFoundError') {
          break;
        }
        // Log other errors but continue
        console.error(`Failed to load level ${i}:`, error);
      }
    }

    console.log(`✅ Loaded ${levels.length} levels from JSON`);
    return levels;
  } catch (error) {
    console.error('Failed to load JSON levels:', error);
    throw error;
  }
}

/**
 * Load a single level by ID.
 */
export async function loadJsonLevel(levelId: number): Promise<Level> {
  const loaded = await levelLoader.load(levelId);
  return convertJsonLevel(loaded.definition);
}
