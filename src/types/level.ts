/**
 * JSON Level Definition Types
 *
 * Levels are defined as pure data (JSON) instead of code.
 * This enables:
 * - Community level creation
 * - Level editor tools
 * - Hot-reloading during development
 * - Easy validation and testing
 */

/**
 * Semantic version for level format.
 * Format: "major.minor.patch"
 * Example: "1.0.0"
 */
export type LevelFormatVersion = string;

/**
 * Entity types in the game world.
 */
export type EntityType =
  | 'ball'       // Player ball (physics object that needs to reach goal)
  | 'goal'       // Win trigger (sensor zone)
  | 'platform'   // Static platform/surface
  | 'wall'       // Boundary wall
  | 'obstacle'   // Dynamic obstacle
  | 'floor';     // Ground/floor

/**
 * Shape types for physics bodies.
 */
export type ShapeType = 'circle' | 'rectangle' | 'polygon';

/**
 * Shape definition for an entity.
 */
export interface ShapeDefinition {
  type: ShapeType;

  // Circle properties
  radius?: number; // In grid units

  // Rectangle properties
  width?: number;  // In grid units
  height?: number; // In grid units

  // Polygon properties
  vertices?: Array<[number, number]>; // Relative to position
}

/**
 * Physics properties for an entity.
 */
export interface PhysicsProperties {
  /** Whether the object is static (immovable) */
  static?: boolean;

  /** Mass/density of the object */
  mass?: number;

  /** Friction coefficient (0-1) */
  friction?: number;

  /** Air friction/drag */
  frictionAir?: number;

  /** Static friction */
  frictionStatic?: number;

  /** Bounciness/restitution (0-1) */
  restitution?: number;

  /** Rotation angle in degrees */
  angle?: number;

  /** Initial velocity [vx, vy] */
  velocity?: [number, number];

  /** Angular velocity (rotation speed) */
  angularVelocity?: number;

  /** Whether this is a sensor (no collision, only triggers) */
  sensor?: boolean;

  /** Infinite inertia (prevents rotation from collisions) */
  inertia?: number | 'Infinity';

  /** Collision slop (minimum penetration before collision) */
  slop?: number;
}

/**
 * Visual/rendering properties for an entity.
 */
export interface VisualProperties {
  /** Fill color (hex or CSS color) */
  color?: string;

  /** Opacity (0-1) */
  opacity?: number;

  /** Stroke/border color */
  strokeColor?: string;

  /** Stroke width in pixels */
  strokeWidth?: number;
}

// ============================================================================
// Schema v1.1.0 Extensions
// ============================================================================

/**
 * Behavior types (v1.1.0+)
 * Behaviors define programmatic animations/movements
 */
export type BehaviorType = 'rotate' | 'oscillate' | 'follow_path' | 'shake';

/**
 * Behavior definition (v1.1.0+)
 * Adds dynamic movement to entities
 */
export interface BehaviorDefinition {
  /** Behavior type */
  type: BehaviorType;

  /** Whether behavior is enabled */
  enabled?: boolean;

  // Rotate behavior
  /** Rotation speed (radians per frame) */
  speed?: number;

  // Oscillate behavior
  /** Axis to oscillate along */
  axis?: 'x' | 'y';
  /** Range of movement (grid units) */
  range?: number;
  /** Frequency/speed of oscillation */
  frequency?: number;

  // Follow path behavior (future)
  /** Path waypoints in grid coordinates */
  path?: Array<[number, number]>;
  /** Whether path loops */
  loop?: boolean;
}

/**
 * Constraint types (v1.1.0+)
 */
export type ConstraintType = 'point' | 'distance' | 'revolute' | 'prismatic';

/**
 * Constraint render properties (v1.1.0+)
 */
export interface ConstraintRenderProperties {
  /** Whether constraint is visible */
  visible?: boolean;
  /** Line color */
  strokeColor?: string;
  /** Line width */
  lineWidth?: number;
}

/**
 * Constraint definition (v1.1.0+)
 * Connects entities together (ropes, chains, hinges)
 */
export interface ConstraintDefinition {
  /** Unique constraint ID */
  id: string;

  /** Constraint type */
  type: ConstraintType;

  // Point A (anchor)
  /** World position of point A */
  pointA?: [number, number];
  /** Entity ID for bodyA (mutually exclusive with pointA) */
  entityA?: string;

  // Point B (target)
  /** World position of point B */
  pointB?: [number, number];
  /** Entity ID for bodyB */
  entityB?: string;

  // Properties
  /** Stiffness (0-1, how rigid the constraint is) */
  stiffness?: number;
  /** Damping (0-1, reduces oscillation) */
  damping?: number;
  /** Rest length (grid units) */
  length?: number;

  // Visual
  /** Render properties */
  render?: ConstraintRenderProperties;
}

/**
 * Event action types (v1.1.0+)
 */
export type EventActionType = 'spawn' | 'destroy' | 'set_velocity' | 'apply_force';

/**
 * Event definition (v1.1.0+)
 * Timed actions during gameplay
 */
export interface EventDefinition {
  /** Delay in seconds before executing */
  delay: number;

  /** Action to perform */
  action: EventActionType;

  // Spawn action
  /** Entity to spawn (full definition) */
  entity?: EntityDefinition;

  // Other actions
  /** Target entity ID */
  target?: string;
  /** Action-specific parameters */
  params?: Record<string, any>;
}

// ============================================================================

/**
 * Entity definition in the level.
 */
export interface EntityDefinition {
  /** Optional unique ID for references (e.g., "player_ball", "goal") */
  id?: string;

  /** Entity type */
  type: EntityType;

  /** Position in grid coordinates [x, y] */
  position: [number, number];

  /** Shape configuration */
  shape: ShapeDefinition;

  /** Physics properties */
  physics?: PhysicsProperties;

  /** Visual properties */
  visual?: VisualProperties;

  /** Custom label for debugging */
  label?: string;

  /** Behaviors (v1.1.0+) - animations/movements */
  behaviors?: BehaviorDefinition[];
}

/**
 * Win condition types.
 */
export type WinConditionType = 'collision' | 'position' | 'timer';

/**
 * Win condition definition.
 */
export interface WinConditionDefinition {
  /** Type of win condition */
  type: WinConditionType;

  // Collision win condition
  /** IDs of entities that must collide */
  entities?: [string, string];

  // Position win condition
  /** Entity ID that must reach position */
  entity?: string;
  /** Target region [x, y, width, height] */
  region?: [number, number, number, number];

  // Timer win condition
  /** Duration in seconds */
  duration?: number;
}

/**
 * Solution metadata.
 */
export interface SolutionDefinition {
  /** Star thresholds: [3-star count, 2-star count] */
  starThresholds: [number, number];

  /** Hint text for the player */
  hint: string;

  /** Example solution commands */
  exampleCommands: string[];

  /** Full solution code/text */
  solution?: string;
}

/**
 * World configuration.
 */
export interface WorldConfiguration {
  /** Gravity vector [x, y] */
  gravity: [number, number];

  /** World bounds [x1, y1, x2, y2] */
  bounds: [number, number, number, number];

  /** Background color (optional) */
  backgroundColor?: string;
}

/**
 * Complete level definition (JSON schema).
 */
export interface LevelDefinition {
  // Format metadata
  /** Schema version for migrations */
  version: LevelFormatVersion;

  // Level metadata
  /** Unique level ID */
  id: number;

  /** Level title */
  title: string;

  /** Difficulty rating (1-4) */
  difficulty: 1 | 2 | 3 | 4;

  /** Level description */
  description: string;

  // World setup
  /** World configuration */
  world: WorldConfiguration;

  /** All entities in the level */
  entities: EntityDefinition[];

  /** Win condition */
  winCondition: WinConditionDefinition;

  /** Solution metadata */
  solution: SolutionDefinition;

  // v1.1.0+ features
  /** Constraints (ropes, chains, hinges) */
  constraints?: ConstraintDefinition[];

  /** Timed events (delayed spawning, actions) */
  events?: EventDefinition[];

  // Optional metadata
  /** Author name (for community levels) */
  author?: string;

  /** Creation timestamp */
  createdAt?: string;

  /** Tags for categorization */
  tags?: string[];
}

/**
 * Level loader result.
 */
export interface LoadedLevel {
  /** Original JSON definition */
  definition: LevelDefinition;

  /** Parsed and validated data */
  metadata: {
    id: number;
    title: string;
    difficulty: 1 | 2 | 3 | 4;
    description: string;
  };

  /** Ready-to-use entities */
  entities: EntityDefinition[];

  /** Win condition function */
  winCondition: WinConditionDefinition;

  /** Solution data */
  solution: SolutionDefinition;
}

/**
 * Validation error.
 */
export interface ValidationError {
  field: string;
  message: string;
  value?: any;
}

/**
 * Validation result.
 */
export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
  warnings?: string[];
}
