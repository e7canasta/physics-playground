/**
 * Level Format Migrations
 *
 * Handles upgrading level definitions from old versions to current version.
 * Ensures backwards compatibility as the schema evolves.
 */

import type { LevelDefinition } from '@/types/level';

/**
 * Current level format version.
 */
export const CURRENT_VERSION = '1.0.0';

/**
 * Migration function type.
 */
type MigrationFunction = (level: any) => any;

/**
 * Migration registry.
 * Maps from-version -> to-version -> migration function
 */
const migrations: Record<string, Record<string, MigrationFunction>> = {
  // Example: Migrate from 1.0.0 to 1.1.0
  '1.0.0': {
    '1.1.0': migrateFrom1_0_to1_1,
  },
  // Future migrations will go here
};

/**
 * Migrate level definition to current version.
 */
export function migrateLevelDefinition(level: any): LevelDefinition {
  if (!level.version) {
    console.warn('[Migrations] Level missing version field, assuming 1.0.0');
    level.version = '1.0.0';
  }

  let currentLevel = { ...level };
  let currentVersion = currentLevel.version;

  // Apply migrations until we reach current version
  while (currentVersion !== CURRENT_VERSION) {
    const nextVersion = getNextVersion(currentVersion);

    if (!nextVersion) {
      console.warn(
        `[Migrations] No migration path from ${currentVersion} to ${CURRENT_VERSION}`
      );
      break;
    }

    const migration = getMigration(currentVersion, nextVersion);
    if (!migration) {
      console.warn(
        `[Migrations] Missing migration function: ${currentVersion} -> ${nextVersion}`
      );
      break;
    }

    console.log(`[Migrations] Migrating level from ${currentVersion} to ${nextVersion}`);
    currentLevel = migration(currentLevel);
    currentLevel.version = nextVersion;
    currentVersion = nextVersion;
  }

  return currentLevel as LevelDefinition;
}

/**
 * Get migration function for version transition.
 */
function getMigration(fromVersion: string, toVersion: string): MigrationFunction | null {
  return migrations[fromVersion]?.[toVersion] || null;
}

/**
 * Get next version in migration path.
 * Returns null if already at current version.
 */
function getNextVersion(fromVersion: string): string | null {
  if (fromVersion === CURRENT_VERSION) {
    return null;
  }

  // Check if there's a direct migration path
  if (migrations[fromVersion]) {
    const toVersions = Object.keys(migrations[fromVersion]);
    if (toVersions.length > 0) {
      // Return first available migration
      // (in real app, might need more sophisticated path finding)
      return toVersions[0];
    }
  }

  return null;
}

/**
 * Example migration: 1.0.0 -> 1.1.0
 * Add default visual properties if missing.
 */
function migrateFrom1_0_to1_1(level: any): any {
  const migrated = { ...level };

  // Ensure all entities have visual properties
  if (migrated.entities) {
    migrated.entities = migrated.entities.map((entity: any) => {
      if (!entity.visual) {
        // Add default visual based on entity type
        entity.visual = {
          color: getDefaultColor(entity.type),
          opacity: entity.type === 'goal' ? 0.3 : 1.0,
          strokeColor: '#000000',
          strokeWidth: 3,
        };
      }
      return entity;
    });
  }

  // Ensure world has background color
  if (migrated.world && !migrated.world.backgroundColor) {
    migrated.world.backgroundColor = '#1a1a2e';
  }

  return migrated;
}

/**
 * Get default color for entity type.
 */
function getDefaultColor(type: string): string {
  switch (type) {
    case 'ball':
      return '#3B82F6'; // Blue
    case 'goal':
      return '#F59E0B'; // Amber/Gold
    case 'platform':
    case 'wall':
    case 'floor':
      return '#10B981'; // Green
    case 'obstacle':
      return '#EF4444'; // Red
    default:
      return '#6B7280'; // Gray
  }
}

/**
 * Check if a level needs migration.
 */
export function needsMigration(level: any): boolean {
  return level.version !== CURRENT_VERSION;
}

/**
 * Get migration path (list of versions to go through).
 */
export function getMigrationPath(fromVersion: string): string[] {
  const path: string[] = [fromVersion];
  let currentVersion = fromVersion;

  while (currentVersion !== CURRENT_VERSION) {
    const nextVersion = getNextVersion(currentVersion);
    if (!nextVersion) {
      break;
    }
    path.push(nextVersion);
    currentVersion = nextVersion;
  }

  return path;
}

/**
 * Validate migration path exists.
 */
export function canMigrate(fromVersion: string): boolean {
  const path = getMigrationPath(fromVersion);
  return path[path.length - 1] === CURRENT_VERSION;
}
