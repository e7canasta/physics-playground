/**
 * Level Validator
 *
 * Validates level definitions against the JSON schema.
 * Provides helpful error messages for malformed data.
 */

import type {
  LevelDefinition,
  ValidationResult,
  ValidationError,
  EntityDefinition,
} from '@/types/level';

export class LevelValidator {
  /**
   * Validate a level definition.
   */
  validate(level: any): ValidationResult {
    const errors: ValidationError[] = [];
    const warnings: string[] = [];

    // Version check
    if (!level.version) {
      errors.push({
        field: 'version',
        message: 'Missing required field "version"',
      });
    } else if (typeof level.version !== 'string') {
      errors.push({
        field: 'version',
        message: 'Field "version" must be a string',
        value: level.version,
      });
    } else if (!this.isValidVersion(level.version)) {
      errors.push({
        field: 'version',
        message: 'Invalid version format. Expected "X.Y.Z" (e.g., "1.0.0")',
        value: level.version,
      });
    }

    // ID check
    if (level.id === undefined) {
      errors.push({
        field: 'id',
        message: 'Missing required field "id"',
      });
    } else if (!Number.isInteger(level.id) || level.id < 0) {
      errors.push({
        field: 'id',
        message: 'Field "id" must be a non-negative integer',
        value: level.id,
      });
    }

    // Title check
    if (!level.title) {
      errors.push({
        field: 'title',
        message: 'Missing required field "title"',
      });
    } else if (typeof level.title !== 'string') {
      errors.push({
        field: 'title',
        message: 'Field "title" must be a string',
        value: level.title,
      });
    }

    // Difficulty check
    if (!level.difficulty) {
      errors.push({
        field: 'difficulty',
        message: 'Missing required field "difficulty"',
      });
    } else if (![1, 2, 3, 4].includes(level.difficulty)) {
      errors.push({
        field: 'difficulty',
        message: 'Field "difficulty" must be 1, 2, 3, or 4',
        value: level.difficulty,
      });
    }

    // Description check
    if (!level.description) {
      errors.push({
        field: 'description',
        message: 'Missing required field "description"',
      });
    } else if (typeof level.description !== 'string') {
      errors.push({
        field: 'description',
        message: 'Field "description" must be a string',
        value: level.description,
      });
    }

    // World check
    if (!level.world) {
      errors.push({
        field: 'world',
        message: 'Missing required field "world"',
      });
    } else {
      this.validateWorld(level.world, errors);
    }

    // Entities check
    if (!level.entities) {
      errors.push({
        field: 'entities',
        message: 'Missing required field "entities"',
      });
    } else if (!Array.isArray(level.entities)) {
      errors.push({
        field: 'entities',
        message: 'Field "entities" must be an array',
        value: level.entities,
      });
    } else {
      this.validateEntities(level.entities, errors, warnings);
    }

    // Win condition check
    if (!level.winCondition) {
      errors.push({
        field: 'winCondition',
        message: 'Missing required field "winCondition"',
      });
    } else {
      this.validateWinCondition(level.winCondition, errors);
    }

    // Solution check
    if (!level.solution) {
      errors.push({
        field: 'solution',
        message: 'Missing required field "solution"',
      });
    } else {
      this.validateSolution(level.solution, errors);
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
    };
  }

  /**
   * Validate world configuration.
   */
  private validateWorld(world: any, errors: ValidationError[]): void {
    if (!world.gravity) {
      errors.push({
        field: 'world.gravity',
        message: 'Missing required field "gravity"',
      });
    } else if (!Array.isArray(world.gravity) || world.gravity.length !== 2) {
      errors.push({
        field: 'world.gravity',
        message: 'Field "gravity" must be an array of 2 numbers [x, y]',
        value: world.gravity,
      });
    }

    if (!world.bounds) {
      errors.push({
        field: 'world.bounds',
        message: 'Missing required field "bounds"',
      });
    } else if (!Array.isArray(world.bounds) || world.bounds.length !== 4) {
      errors.push({
        field: 'world.bounds',
        message: 'Field "bounds" must be an array of 4 numbers [x1, y1, x2, y2]',
        value: world.bounds,
      });
    }
  }

  /**
   * Validate entities array.
   */
  private validateEntities(
    entities: any[],
    errors: ValidationError[],
    warnings: string[]
  ): void {
    if (entities.length === 0) {
      errors.push({
        field: 'entities',
        message: 'Entities array cannot be empty',
      });
      return;
    }

    // Check for required entity types
    const hasBall = entities.some((e) => e.type === 'ball');
    const hasGoal = entities.some((e) => e.type === 'goal');

    if (!hasBall) {
      errors.push({
        field: 'entities',
        message: 'Level must have at least one "ball" entity',
      });
    }

    if (!hasGoal) {
      errors.push({
        field: 'entities',
        message: 'Level must have at least one "goal" entity',
      });
    }

    // Validate each entity
    entities.forEach((entity, index) => {
      this.validateEntity(entity, index, errors, warnings);
    });

    // Check for duplicate IDs
    const ids = entities.filter((e) => e.id).map((e) => e.id);
    const duplicates = ids.filter((id, i) => ids.indexOf(id) !== i);
    if (duplicates.length > 0) {
      errors.push({
        field: 'entities',
        message: `Duplicate entity IDs found: ${duplicates.join(', ')}`,
      });
    }
  }

  /**
   * Validate a single entity.
   */
  private validateEntity(
    entity: any,
    index: number,
    errors: ValidationError[],
    warnings: string[]
  ): void {
    const prefix = `entities[${index}]`;

    // Type check
    if (!entity.type) {
      errors.push({
        field: `${prefix}.type`,
        message: 'Missing required field "type"',
      });
    } else if (
      !['ball', 'goal', 'platform', 'wall', 'obstacle', 'floor'].includes(
        entity.type
      )
    ) {
      errors.push({
        field: `${prefix}.type`,
        message: 'Invalid entity type',
        value: entity.type,
      });
    }

    // Position check
    if (!entity.position) {
      errors.push({
        field: `${prefix}.position`,
        message: 'Missing required field "position"',
      });
    } else if (
      !Array.isArray(entity.position) ||
      entity.position.length !== 2
    ) {
      errors.push({
        field: `${prefix}.position`,
        message: 'Field "position" must be an array of 2 numbers [x, y]',
        value: entity.position,
      });
    }

    // Shape check
    if (!entity.shape) {
      errors.push({
        field: `${prefix}.shape`,
        message: 'Missing required field "shape"',
      });
    } else {
      this.validateShape(entity.shape, `${prefix}.shape`, errors);
    }

    // Optional: Physics properties
    if (entity.physics) {
      this.validatePhysics(entity.physics, `${prefix}.physics`, errors, warnings);
    }
  }

  /**
   * Validate shape definition.
   */
  private validateShape(shape: any, prefix: string, errors: ValidationError[]): void {
    if (!shape.type) {
      errors.push({
        field: `${prefix}.type`,
        message: 'Missing required field "type"',
      });
      return;
    }

    if (!['circle', 'rectangle', 'polygon'].includes(shape.type)) {
      errors.push({
        field: `${prefix}.type`,
        message: 'Invalid shape type. Must be "circle", "rectangle", or "polygon"',
        value: shape.type,
      });
      return;
    }

    // Type-specific validation
    if (shape.type === 'circle' && shape.radius === undefined) {
      errors.push({
        field: `${prefix}.radius`,
        message: 'Circle shape requires "radius" field',
      });
    }

    if (shape.type === 'rectangle') {
      if (shape.width === undefined) {
        errors.push({
          field: `${prefix}.width`,
          message: 'Rectangle shape requires "width" field',
        });
      }
      if (shape.height === undefined) {
        errors.push({
          field: `${prefix}.height`,
          message: 'Rectangle shape requires "height" field',
        });
      }
    }

    if (shape.type === 'polygon' && !shape.vertices) {
      errors.push({
        field: `${prefix}.vertices`,
        message: 'Polygon shape requires "vertices" field',
      });
    }
  }

  /**
   * Validate physics properties.
   */
  private validatePhysics(
    physics: any,
    prefix: string,
    errors: ValidationError[],
    warnings: string[]
  ): void {
    // Friction values should be 0-1
    if (physics.friction !== undefined && (physics.friction < 0 || physics.friction > 1)) {
      warnings.push(`${prefix}.friction should be between 0 and 1`);
    }

    // Restitution values should be 0-1
    if (physics.restitution !== undefined && (physics.restitution < 0 || physics.restitution > 1)) {
      warnings.push(`${prefix}.restitution should be between 0 and 1`);
    }

    // Velocity should be array of 2 numbers
    if (physics.velocity !== undefined) {
      if (!Array.isArray(physics.velocity) || physics.velocity.length !== 2) {
        errors.push({
          field: `${prefix}.velocity`,
          message: 'Field "velocity" must be an array of 2 numbers [vx, vy]',
          value: physics.velocity,
        });
      }
    }
  }

  /**
   * Validate win condition.
   */
  private validateWinCondition(condition: any, errors: ValidationError[]): void {
    if (!condition.type) {
      errors.push({
        field: 'winCondition.type',
        message: 'Missing required field "type"',
      });
      return;
    }

    if (!['collision', 'position', 'timer'].includes(condition.type)) {
      errors.push({
        field: 'winCondition.type',
        message: 'Invalid win condition type',
        value: condition.type,
      });
      return;
    }

    // Type-specific validation
    if (condition.type === 'collision' && !condition.entities) {
      errors.push({
        field: 'winCondition.entities',
        message: 'Collision win condition requires "entities" field',
      });
    }

    if (condition.type === 'position') {
      if (!condition.entity) {
        errors.push({
          field: 'winCondition.entity',
          message: 'Position win condition requires "entity" field',
        });
      }
      if (!condition.region) {
        errors.push({
          field: 'winCondition.region',
          message: 'Position win condition requires "region" field',
        });
      }
    }

    if (condition.type === 'timer' && condition.duration === undefined) {
      errors.push({
        field: 'winCondition.duration',
        message: 'Timer win condition requires "duration" field',
      });
    }
  }

  /**
   * Validate solution metadata.
   */
  private validateSolution(solution: any, errors: ValidationError[]): void {
    if (!solution.starThresholds) {
      errors.push({
        field: 'solution.starThresholds',
        message: 'Missing required field "starThresholds"',
      });
    } else if (
      !Array.isArray(solution.starThresholds) ||
      solution.starThresholds.length !== 2
    ) {
      errors.push({
        field: 'solution.starThresholds',
        message: 'Field "starThresholds" must be an array of 2 numbers [3-star, 2-star]',
        value: solution.starThresholds,
      });
    }

    if (!solution.hint) {
      errors.push({
        field: 'solution.hint',
        message: 'Missing required field "hint"',
      });
    }

    if (!solution.exampleCommands) {
      errors.push({
        field: 'solution.exampleCommands',
        message: 'Missing required field "exampleCommands"',
      });
    } else if (!Array.isArray(solution.exampleCommands)) {
      errors.push({
        field: 'solution.exampleCommands',
        message: 'Field "exampleCommands" must be an array',
        value: solution.exampleCommands,
      });
    }
  }

  /**
   * Check if version string is valid semantic version.
   */
  private isValidVersion(version: string): boolean {
    const semverRegex = /^\d+\.\d+\.\d+$/;
    return semverRegex.test(version);
  }
}

/**
 * Global validator instance.
 */
export const validator = new LevelValidator();

/**
 * Quick validation function.
 */
export function validateLevel(level: any): ValidationResult {
  return validator.validate(level);
}
