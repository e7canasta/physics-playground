/**
 * Level Converter
 *
 * Converts JSON level definitions to the current Level format.
 * This is a bridge between data-driven JSON levels and the existing setup() function API.
 */

import Matter from 'matter-js';
import type { Level } from '@/types/game';
import type {
  LevelDefinition,
  EntityDefinition,
  BehaviorDefinition,
  ConstraintDefinition,
  EventDefinition,
} from '@/types/level';
import { CONFIG, pX, pY } from '@/constants/config';

/**
 * Convert JSON level to current Level format.
 */
export function convertJsonLevel(def: LevelDefinition): Level {
  return {
    id: def.id,
    title: def.title,
    difficulty: def.difficulty,
    desc: def.description,
    hint: def.solution.hint,
    stars: def.solution.starThresholds,
    solution: def.solution.solution || def.solution.exampleCommands[0] || '',
    setup: createSetupFunction(def),
  };
}

/**
 * Create a setup function from JSON entity definitions.
 */
function createSetupFunction(def: LevelDefinition) {
  return (
    World: typeof Matter.World,
    Bodies: typeof Matter.Bodies,
    world: Matter.World,
    addEvent?: (delay: number, action: () => void) => void,
    engine?: Matter.Engine
  ): { ball: Matter.Body; goal: Matter.Body } => {
    let ballBody: Matter.Body | null = null;
    let goalBody: Matter.Body | null = null;

    // Entity map for constraint references (id -> body)
    const entityMap = new Map<string, Matter.Body>();

    // Create all entities
    for (const entity of def.entities) {
      const body = createEntityBody(entity, Bodies);

      // Store in map for constraint references
      if (entity.id) {
        entityMap.set(entity.id, body);
      }

      if (entity.type === 'ball' && !ballBody) {
        ballBody = body;
      }

      if (entity.type === 'goal' && !goalBody) {
        goalBody = body;
      }

      World.add(world, body);

      // v1.1.0+: Process behaviors if engine is available
      if (entity.behaviors && engine) {
        processBehaviors(body, entity.behaviors, engine);
      }
    }

    // v1.1.0+: Process constraints
    if (def.constraints) {
      processConstraints(def.constraints, entityMap, World, world);
    }

    // v1.1.0+: Process timed events
    if (def.events && addEvent) {
      processEvents(def.events, addEvent, World, Bodies, world);
    }

    if (!ballBody) {
      throw new Error(`Level ${def.id} "${def.title}" has no ball entity`);
    }

    if (!goalBody) {
      throw new Error(`Level ${def.id} "${def.title}" has no goal entity`);
    }

    return { ball: ballBody, goal: goalBody };
  };
}

/**
 * Create a Matter.js body from entity definition.
 */
function createEntityBody(entity: EntityDefinition, Bodies: typeof Matter.Bodies): Matter.Body {
  // Convert grid position to pixels
  const pixelX = pX(entity.position[0]);
  const pixelY = pY(entity.position[1]);

  // Build body options
  const options: Matter.IBodyDefinition = {
    label: entity.label || `${entity.type}_${entity.id || 'unnamed'}`,
    render: {
      fillStyle: entity.visual?.color || getDefaultColor(entity.type),
      strokeStyle: entity.visual?.strokeColor || '#000000',
      lineWidth: entity.visual?.strokeWidth || 3,
      opacity: entity.visual?.opacity,
    },
  };

  // Physics properties
  if (entity.physics) {
    if (entity.physics.static !== undefined) {
      options.isStatic = entity.physics.static;
    }

    if (entity.physics.sensor !== undefined) {
      options.isSensor = entity.physics.sensor;
    }

    if (entity.physics.mass !== undefined) {
      options.density = entity.physics.mass * 0.005;
    }

    if (entity.physics.friction !== undefined) {
      options.friction = entity.physics.friction;
    }

    if (entity.physics.frictionAir !== undefined) {
      options.frictionAir = entity.physics.frictionAir;
    }

    if (entity.physics.frictionStatic !== undefined) {
      options.frictionStatic = entity.physics.frictionStatic;
    }

    if (entity.physics.restitution !== undefined) {
      options.restitution = entity.physics.restitution;
    }

    if (entity.physics.angle !== undefined) {
      // Convert degrees to radians
      options.angle = (entity.physics.angle * Math.PI) / 180;
    }

    // v1.1.0+: Additional physics properties
    if (entity.physics.inertia !== undefined) {
      options.inertia = entity.physics.inertia === 'Infinity' ? Infinity : entity.physics.inertia;
    }

    if (entity.physics.slop !== undefined) {
      options.slop = entity.physics.slop;
    }
  }

  // Create body based on shape
  let body: Matter.Body;

  switch (entity.shape.type) {
    case 'circle': {
      const radius = pX(entity.shape.radius || 0.4);
      body = Bodies.circle(pixelX, pixelY, radius, options);
      break;
    }

    case 'rectangle': {
      const width = pX(entity.shape.width || 1);
      const height = pY(entity.shape.height || 1);
      body = Bodies.rectangle(pixelX, pixelY, width, height, options);
      break;
    }

    case 'polygon': {
      // TODO: Implement polygon support
      // For now, create a rectangle
      console.warn(`Polygon shapes not yet implemented, creating rectangle for entity ${entity.id}`);
      body = Bodies.rectangle(pixelX, pixelY, pX(1), pY(1), options);
      break;
    }

    default:
      throw new Error(`Unknown shape type: ${(entity.shape as any).type}`);
  }

  // Apply initial velocity if specified
  if (entity.physics?.velocity) {
    Matter.Body.setVelocity(body, {
      x: entity.physics.velocity[0],
      y: entity.physics.velocity[1],
    });
  }

  // v1.1.0+: Apply angular velocity if specified
  if (entity.physics?.angularVelocity !== undefined) {
    Matter.Body.setAngularVelocity(body, entity.physics.angularVelocity);
  }

  return body;
}

/**
 * Get default color for entity type.
 */
function getDefaultColor(type: string): string {
  switch (type) {
    case 'ball':
      return CONFIG.colors.ball || '#3B82F6';
    case 'goal':
      return CONFIG.colors.goal || '#F59E0B';
    case 'platform':
    case 'wall':
    case 'floor':
      return CONFIG.colors.wall || '#10B981';
    case 'obstacle':
      return '#EF4444'; // Red
    default:
      return '#6B7280'; // Gray
  }
}

// ============================================================================
// v1.1.0 Feature Processors
// ============================================================================

/**
 * Behavior handler type.
 */
type BehaviorHandler = (
  body: Matter.Body,
  behavior: BehaviorDefinition,
  engine: Matter.Engine
) => void;

/**
 * Behavior handlers registry.
 * Extensible: add new behaviors by registering handlers here.
 */
const BEHAVIOR_HANDLERS: Record<string, BehaviorHandler> = {
  /**
   * Rotate behavior - continuous rotation
   */
  rotate: (body, behavior, engine) => {
    const speed = behavior.speed ?? 0.01;
    Matter.Events.on(engine, 'beforeUpdate', () => {
      Matter.Body.rotate(body, speed);
    });
  },

  /**
   * Oscillate behavior - sinusoidal movement
   */
  oscillate: (body, behavior, engine) => {
    let startTime = 0;
    let initialized = false;
    const centerPos = { x: body.position.x, y: body.position.y };

    Matter.Events.on(engine, 'beforeUpdate', () => {
      if (!initialized) {
        startTime = performance.now();
        initialized = true;
      }

      const time = performance.now() - startTime;
      const freq = behavior.frequency ?? 0.002;
      const range = pX(behavior.range ?? 5);

      if (behavior.axis === 'x') {
        const x = centerPos.x + Math.sin(time * freq) * range;
        Matter.Body.setPosition(body, { x, y: body.position.y });
      } else if (behavior.axis === 'y') {
        const y = centerPos.y + Math.sin(time * freq) * range;
        Matter.Body.setPosition(body, { x: body.position.x, y });
      }
    });
  },

  /**
   * Placeholder for future behaviors
   */
  follow_path: () => {
    console.warn('follow_path behavior not yet implemented');
  },

  shake: () => {
    console.warn('shake behavior not yet implemented');
  },
};

/**
 * Process behaviors for an entity (v1.1.0+)
 */
function processBehaviors(
  body: Matter.Body,
  behaviors: BehaviorDefinition[],
  engine: Matter.Engine
): void {
  for (const behavior of behaviors) {
    if (behavior.enabled === false) {
      continue; // Skip disabled behaviors
    }

    const handler = BEHAVIOR_HANDLERS[behavior.type];
    if (handler) {
      handler(body, behavior, engine);
    } else {
      console.warn(`Unknown behavior type: ${behavior.type}`);
    }
  }
}

/**
 * Process constraints (v1.1.0+)
 */
function processConstraints(
  constraints: ConstraintDefinition[],
  entityMap: Map<string, Matter.Body>,
  World: typeof Matter.World,
  world: Matter.World
): void {
  for (const def of constraints) {
    try {
      const constraint = Matter.Constraint.create({
        pointA: def.pointA ? { x: pX(def.pointA[0]), y: pY(def.pointA[1]) } : undefined,
        bodyA: def.entityA ? entityMap.get(def.entityA) : undefined,
        pointB: def.pointB ? { x: pX(def.pointB[0]), y: pY(def.pointB[1]) } : undefined,
        bodyB: def.entityB ? entityMap.get(def.entityB) : undefined,
        stiffness: def.stiffness ?? 1.0,
        damping: def.damping ?? 0.1,
        length: def.length !== undefined ? pY(def.length) : undefined,
        render: {
          visible: def.render?.visible ?? true,
          strokeStyle: def.render?.strokeColor || '#000',
          lineWidth: def.render?.lineWidth || 1,
        },
      });

      World.add(world, constraint);
    } catch (error) {
      console.error(`Failed to create constraint ${def.id}:`, error);
    }
  }
}

/**
 * Process timed events (v1.1.0+)
 */
function processEvents(
  events: EventDefinition[],
  addEvent: (delay: number, action: () => void) => void,
  World: typeof Matter.World,
  Bodies: typeof Matter.Bodies,
  world: Matter.World
): void {
  for (const eventDef of events) {
    if (eventDef.action === 'spawn' && eventDef.entity) {
      // Spawn action - create entity after delay
      addEvent(eventDef.delay, () => {
        const body = createEntityBody(eventDef.entity!, Bodies);
        World.add(world, body);
      });
    } else if (eventDef.action === 'destroy' && eventDef.target) {
      // Destroy action (future implementation)
      console.warn('destroy action not yet implemented');
    } else if (eventDef.action === 'set_velocity' && eventDef.target) {
      // Set velocity action (future implementation)
      console.warn('set_velocity action not yet implemented');
    } else if (eventDef.action === 'apply_force' && eventDef.target) {
      // Apply force action (future implementation)
      console.warn('apply_force action not yet implemented');
    }
  }
}
