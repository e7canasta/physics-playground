/**
 * Level Validator
 *
 * Validates level definitions against the JSON schema.
 * Provides helpful error messages for malformed data.
 */

import type {
  ValidationResult,
  ValidationError,
} from '@/types/level';

export type { ValidationResult, ValidationError };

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

    // v1.1.0+ features (optional)
    if (level.constraints) {
      if (!Array.isArray(level.constraints)) {
        errors.push({
          field: 'constraints',
          message: 'Field "constraints" must be an array',
          value: level.constraints,
        });
      } else {
        this.validateConstraints(level.constraints, errors, warnings);
      }
    }

    if (level.events) {
      if (!Array.isArray(level.events)) {
        errors.push({
          field: 'events',
          message: 'Field "events" must be an array',
          value: level.events,
        });
      } else {
        this.validateEvents(level.events, errors, warnings);
      }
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

    // v1.1.0+: Optional behaviors
    if (entity.behaviors) {
      if (!Array.isArray(entity.behaviors)) {
        errors.push({
          field: `${prefix}.behaviors`,
          message: 'Field "behaviors" must be an array',
          value: entity.behaviors,
        });
      } else {
        entity.behaviors.forEach((behavior: any, behaviorIndex: number) => {
          this.validateBehavior(behavior, `${prefix}.behaviors[${behaviorIndex}]`, errors, warnings);
        });
      }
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
   * Validate behaviors (v1.1.0+)
   */
  private validateBehavior(
    behavior: any,
    prefix: string,
    errors: ValidationError[],
    warnings: string[]
  ): void {
    if (!behavior.type) {
      errors.push({
        field: `${prefix}.type`,
        message: 'Missing required field "type"',
      });
      return;
    }

    const validTypes = ['rotate', 'oscillate', 'follow_path', 'shake'];
    if (!validTypes.includes(behavior.type)) {
      errors.push({
        field: `${prefix}.type`,
        message: `Invalid behavior type. Must be one of: ${validTypes.join(', ')}`,
        value: behavior.type,
      });
      return;
    }

    // Rotate behavior validation
    if (behavior.type === 'rotate') {
      if (behavior.speed === undefined) {
        warnings.push(`${prefix}: rotate behavior should have a "speed" property`);
      }
    }

    // Oscillate behavior validation
    if (behavior.type === 'oscillate') {
      if (!behavior.axis) {
        errors.push({
          field: `${prefix}.axis`,
          message: 'Oscillate behavior requires "axis" field (x or y)',
        });
      } else if (!['x', 'y'].includes(behavior.axis)) {
        errors.push({
          field: `${prefix}.axis`,
          message: 'Oscillate axis must be "x" or "y"',
          value: behavior.axis,
        });
      }

      if (behavior.range === undefined) {
        warnings.push(`${prefix}: oscillate behavior should have a "range" property`);
      }
    }

    // Follow path behavior validation
    if (behavior.type === 'follow_path') {
      if (!behavior.path || !Array.isArray(behavior.path)) {
        errors.push({
          field: `${prefix}.path`,
          message: 'Follow path behavior requires "path" array',
        });
      }
    }
  }

  /**
   * Validate constraints (v1.1.0+)
   */
  private validateConstraints(
    constraints: any[],
    errors: ValidationError[],
    warnings: string[]
  ): void {
    constraints.forEach((constraint, index) => {
      const prefix = `constraints[${index}]`;

      if (!constraint.id) {
        errors.push({
          field: `${prefix}.id`,
          message: 'Missing required field "id"',
        });
      }

      if (!constraint.type) {
        errors.push({
          field: `${prefix}.type`,
          message: 'Missing required field "type"',
        });
      } else {
        const validTypes = ['point', 'distance', 'revolute', 'prismatic'];
        if (!validTypes.includes(constraint.type)) {
          errors.push({
            field: `${prefix}.type`,
            message: `Invalid constraint type. Must be one of: ${validTypes.join(', ')}`,
            value: constraint.type,
          });
        }
      }

      // Must have at least one anchor point
      if (!constraint.pointA && !constraint.entityA) {
        errors.push({
          field: `${prefix}`,
          message: 'Constraint must have either "pointA" or "entityA"',
        });
      }

      // Must have at least one target
      if (!constraint.pointB && !constraint.entityB) {
        errors.push({
          field: `${prefix}`,
          message: 'Constraint must have either "pointB" or "entityB"',
        });
      }

      // Validate point arrays
      if (constraint.pointA && (!Array.isArray(constraint.pointA) || constraint.pointA.length !== 2)) {
        errors.push({
          field: `${prefix}.pointA`,
          message: 'Field "pointA" must be an array of 2 numbers [x, y]',
          value: constraint.pointA,
        });
      }

      if (constraint.pointB && (!Array.isArray(constraint.pointB) || constraint.pointB.length !== 2)) {
        errors.push({
          field: `${prefix}.pointB`,
          message: 'Field "pointB" must be an array of 2 numbers [x, y]',
          value: constraint.pointB,
        });
      }

      // Validate numeric properties
      if (constraint.stiffness !== undefined && (constraint.stiffness < 0 || constraint.stiffness > 1)) {
        warnings.push(`${prefix}.stiffness should be between 0 and 1`);
      }

      if (constraint.damping !== undefined && (constraint.damping < 0 || constraint.damping > 1)) {
        warnings.push(`${prefix}.damping should be between 0 and 1`);
      }
    });
  }

  /**
   * Validate events (v1.1.0+)
   */
  private validateEvents(
    events: any[],
    errors: ValidationError[],
    warnings: string[]
  ): void {
    events.forEach((event, index) => {
      const prefix = `events[${index}]`;

      if (event.delay === undefined) {
        errors.push({
          field: `${prefix}.delay`,
          message: 'Missing required field "delay"',
        });
      } else if (typeof event.delay !== 'number' || event.delay < 0) {
        errors.push({
          field: `${prefix}.delay`,
          message: 'Field "delay" must be a non-negative number',
          value: event.delay,
        });
      }

      if (!event.action) {
        errors.push({
          field: `${prefix}.action`,
          message: 'Missing required field "action"',
        });
      } else {
        const validActions = ['spawn', 'destroy', 'set_velocity', 'apply_force'];
        if (!validActions.includes(event.action)) {
          errors.push({
            field: `${prefix}.action`,
            message: `Invalid action type. Must be one of: ${validActions.join(', ')}`,
            value: event.action,
          });
        }
      }

      // Spawn action requires entity
      if (event.action === 'spawn' && !event.entity) {
        errors.push({
          field: `${prefix}.entity`,
          message: 'Spawn action requires "entity" field',
        });
      }

      // Other actions require target
      if (['destroy', 'set_velocity', 'apply_force'].includes(event.action) && !event.target) {
        errors.push({
          field: `${prefix}.target`,
          message: `${event.action} action requires "target" field`,
        });
      }

      // Validate entity if present
      if (event.entity) {
        this.validateEntity(event.entity, 0, errors, warnings);
      }
    });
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
