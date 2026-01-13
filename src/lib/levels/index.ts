/**
 * Level System - Unified exports
 *
 * This file re-exports the level system from the provider.
 * The provider handles loading levels from either TypeScript or JSON sources.
 *
 * For implementation details, see: src/lib/levels/provider.ts
 */

export {
  LEVELS,
  initializeLevels,
  getLevels,
  getLevelSource,
  isInitialized,
  level00,
  level01,
  level02,
  level03,
  level04,
  level05,
  level06,
  level07,
  levelSandbox,
} from './provider';
