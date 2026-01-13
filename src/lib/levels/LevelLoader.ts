/**
 * Level Loader
 *
 * Loads and validates level definitions from JSON files.
 * Handles version migrations and caching.
 */

import type { LevelDefinition, LoadedLevel } from '@/types/level';
import { validateLevel } from './validator';
import type { ValidationResult } from './validator';
import { migrateLevelDefinition } from './migrations';

export class LevelLoader {
  private cache: Map<number, LoadedLevel> = new Map();
  private basePath: string;

  constructor(basePath: string = '/levels') {
    this.basePath = basePath;
  }

  /**
   * Load a level by ID.
   */
  async load(levelId: number): Promise<LoadedLevel> {
    // Check cache
    if (this.cache.has(levelId)) {
      return this.cache.get(levelId)!;
    }

    // Load from file
    const definition = await this.fetchLevelDefinition(levelId);

    // Validate
    const validation = validateLevel(definition);
    if (!validation.valid) {
      throw new LevelValidationError(
        `Level ${levelId} validation failed`,
        validation
      );
    }

    // Log warnings
    if (validation.warnings && validation.warnings.length > 0) {
      console.warn(`[LevelLoader] Warnings for level ${levelId}:`, validation.warnings);
    }

    // Migrate if needed
    const migrated = migrateLevelDefinition(definition);

    // Parse and prepare
    const loaded = this.parseLevel(migrated);

    // Cache
    this.cache.set(levelId, loaded);

    return loaded;
  }

  /**
   * Load all levels.
   */
  async loadAll(): Promise<LoadedLevel[]> {
    // Try to load levels 0-99 (stop when not found)
    const levels: LoadedLevel[] = [];

    for (let i = 0; i < 100; i++) {
      try {
        const level = await this.load(i);
        levels.push(level);
      } catch (error) {
        // Stop when level not found
        if (error instanceof LevelNotFoundError) {
          break;
        }
        throw error;
      }
    }

    return levels;
  }

  /**
   * Fetch level definition from file.
   */
  private async fetchLevelDefinition(levelId: number): Promise<LevelDefinition> {
    const filename = this.getLevelFilename(levelId);
    const url = `${this.basePath}/${filename}`;

    try {
      const response = await fetch(url);

      if (!response.ok) {
        if (response.status === 404) {
          throw new LevelNotFoundError(`Level ${levelId} not found at ${url}`);
        }
        throw new Error(`Failed to fetch level ${levelId}: ${response.statusText}`);
      }

      const data = await response.json();
      return data as LevelDefinition;
    } catch (error) {
      if (error instanceof LevelNotFoundError) {
        throw error;
      }
      throw new Error(`Failed to load level ${levelId}: ${error}`);
    }
  }

  /**
   * Get filename for a level ID.
   * Format: "000-tutorial.json", "001-bridge.json", etc.
   */
  private getLevelFilename(levelId: number): string {
    const paddedId = String(levelId).padStart(3, '0');
    return `${paddedId}.json`;
  }

  /**
   * Parse level definition into LoadedLevel.
   */
  private parseLevel(definition: LevelDefinition): LoadedLevel {
    return {
      definition,
      metadata: {
        id: definition.id,
        title: definition.title,
        difficulty: definition.difficulty,
        description: definition.description,
      },
      entities: definition.entities,
      winCondition: definition.winCondition,
      solution: definition.solution,
    };
  }

  /**
   * Clear cache.
   */
  clearCache(): void {
    this.cache.clear();
  }

  /**
   * Remove specific level from cache.
   */
  evict(levelId: number): void {
    this.cache.delete(levelId);
  }

  /**
   * Check if level exists (without loading).
   */
  async exists(levelId: number): Promise<boolean> {
    try {
      await this.fetchLevelDefinition(levelId);
      return true;
    } catch (error) {
      if (error instanceof LevelNotFoundError) {
        return false;
      }
      throw error;
    }
  }

  /**
   * Get level count.
   */
  async getCount(): Promise<number> {
    const levels = await this.loadAll();
    return levels.length;
  }
}

/**
 * Level validation error.
 */
export class LevelValidationError extends Error {
  constructor(
    message: string,
    public validation: ValidationResult
  ) {
    super(message);
    this.name = 'LevelValidationError';
  }

  /**
   * Get formatted error message.
   */
  getFormattedErrors(): string {
    return this.validation.errors
      .map((err) => `  - ${err.field}: ${err.message}`)
      .join('\n');
  }

  /**
   * Print errors to console.
   */
  printErrors(): void {
    console.error(`❌ ${this.message}`);
    console.error(this.getFormattedErrors());

    if (this.validation.warnings && this.validation.warnings.length > 0) {
      console.warn('⚠️  Warnings:');
      this.validation.warnings.forEach((warning: string) => {
        console.warn(`  - ${warning}`);
      });
    }
  }
}

/**
 * Level not found error.
 */
export class LevelNotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'LevelNotFoundError';
  }
}

/**
 * Global loader instance.
 */
export const levelLoader = new LevelLoader('/levels');

/**
 * Convenience function to load a level.
 */
export async function loadLevel(levelId: number): Promise<LoadedLevel> {
  return levelLoader.load(levelId);
}

/**
 * Convenience function to load all levels.
 */
export async function loadAllLevels(): Promise<LoadedLevel[]> {
  return levelLoader.loadAll();
}
