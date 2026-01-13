/**
 * Level Provider - Unified interface for loading levels from TypeScript or JSON
 *
 * This module provides a single source of truth for game levels, supporting:
 * - TypeScript levels (default, synchronous)
 * - JSON levels (async, community-editable)
 *
 * The LEVELS export maintains backward compatibility with existing code while
 * allowing async initialization via initializeLevels().
 *
 * Usage:
 *   // In main.tsx or App.tsx
 *   await initializeLevels();
 *
 *   // Everywhere else (works synchronously after init)
 *   import { LEVELS } from '@/lib/levels';
 *   const level = LEVELS[0];
 */

import type { Level } from '@/types';

// TypeScript levels (imported from separate file to keep this clean)
import { level00 } from './level-00-tutorial';
import { level01 } from './level-01-bridge';
import { level02 } from './level-02-push';
import { level03 } from './level-03-bounce';
import { level04 } from './level-04-protect';
import { level05 } from './level-05-timing';
import { level06 } from './level-06-catapult';
import { level07 } from './level-07-newtons-cradle';
import { levelSandbox } from './level-sandbox';

// JSON level system (async)
import { loadJsonLevels } from './json-levels';

/**
 * TypeScript levels array (default source)
 */
const TYPESCRIPT_LEVELS: Level[] = [
  level00,
  level01,
  level02,
  level03,
  level04,
  level05,
  level06,
  level07,
  levelSandbox,
];

/**
 * Internal state
 */
let _levels: Level[] = TYPESCRIPT_LEVELS; // Default to TypeScript
let _initialized = false;
let _source: 'typescript' | 'json' = 'typescript';

/**
 * Initialize the level system
 *
 * Must be called before the app renders if using JSON levels.
 * Safe to call multiple times (idempotent).
 *
 * @throws {Error} Only in development if JSON loading fails
 */
export async function initializeLevels(): Promise<void> {
  if (_initialized) {
    return;
  }

  const useJsonLevels = import.meta.env.VITE_USE_JSON_LEVELS === 'true';

  if (useJsonLevels) {
    console.log('🔄 Loading levels from JSON...');
    try {
      _levels = await loadJsonLevels();
      _source = 'json';
      console.log(`✅ Loaded ${_levels.length} levels from JSON files`);
    } catch (error) {
      console.error('❌ Failed to load JSON levels, falling back to TypeScript:', error);
      _levels = TYPESCRIPT_LEVELS;
      _source = 'typescript';

      // In development, we want to know about JSON errors
      if (import.meta.env.DEV) {
        console.warn(
          'JSON level loading failed. Check that:\n' +
            '  1. Files exist in /public/levels/*.json\n' +
            '  2. Files are valid JSON\n' +
            '  3. Schema validation passes (npm run validate:levels)'
        );
      }
    }
  } else {
    _levels = TYPESCRIPT_LEVELS;
    _source = 'typescript';
    console.log(`✅ Using ${_levels.length} TypeScript levels`);
  }

  _initialized = true;
}

/**
 * Get all levels (synchronous)
 *
 * @returns Array of all levels
 * @throws {Error} If called before initializeLevels()
 */
export function getLevels(): Level[] {
  if (!_initialized) {
    console.warn('getLevels() called before initializeLevels(). Using TypeScript levels.');
    return TYPESCRIPT_LEVELS;
  }
  return _levels;
}

/**
 * Get level source type
 *
 * @returns 'typescript' | 'json'
 */
export function getLevelSource(): 'typescript' | 'json' {
  return _source;
}

/**
 * Check if levels are initialized
 *
 * @returns true if initializeLevels() has completed
 */
export function isInitialized(): boolean {
  return _initialized;
}

/**
 * Reset initialization state (for testing)
 *
 * @internal
 */
export function _resetForTesting(): void {
  _levels = TYPESCRIPT_LEVELS;
  _initialized = false;
  _source = 'typescript';
}

/**
 * LEVELS array - backward compatible interface
 *
 * This uses a Proxy to dynamically return the current levels array.
 * Works transparently with existing code like:
 *   - LEVELS[0]
 *   - LEVELS.length
 *   - LEVELS.map(...)
 *   - for (const level of LEVELS)
 *
 * IMPORTANT: Ensure initializeLevels() is called before app renders
 * if using JSON levels, otherwise TypeScript levels will be used.
 */
export const LEVELS = new Proxy([] as Level[], {
  get(_target, prop) {
    const levels = getLevels();

    // Array index access
    if (typeof prop === 'string' && !isNaN(parseInt(prop))) {
      return levels[parseInt(prop)];
    }

    // Array.length
    if (prop === 'length') {
      return levels.length;
    }

    // Array methods (map, filter, etc.)
    const value = (levels as any)[prop];
    if (typeof value === 'function') {
      return value.bind(levels);
    }

    return value;
  },

  // Support for...of iteration
  has(_target, prop) {
    const levels = getLevels();
    if (typeof prop === 'string' && !isNaN(parseInt(prop))) {
      return parseInt(prop) < levels.length;
    }
    return prop in levels;
  },

  // Support Object.keys(), Object.values(), etc.
  ownKeys(_target) {
    const levels = getLevels();
    return Object.keys(levels);
  },

  getOwnPropertyDescriptor(_target, prop) {
    const levels = getLevels();
    return Object.getOwnPropertyDescriptor(levels, prop);
  },
});

/**
 * Re-export individual levels for backward compatibility
 */
export { level00, level01, level02, level03, level04, level05, level06, level07, levelSandbox };
