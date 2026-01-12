import Matter from 'matter-js';
import { CONFIG, pX, pY } from '@/constants/config';
import { parseLocation, type LocationInput } from '@/lib/utils/location';
import type { ShapeType } from '@/types/game';

/**
 * Fixed height for line/platform shapes in grid units.
 * Lines are wide rectangles with width = size and height = LINE_HEIGHT_GRID.
 * This creates proper horizontal platforms instead of squares.
 */
const LINE_HEIGHT_GRID = 0.2; // 0.2 grid units = 10px

export interface AddObjectParams {
  location: LocationInput;
  shape: ShapeType;
  size?: number; // Grid units
  color?: string;
  mass?: number; // Weight/mass (1-10)
  weight?: number; // Alias for mass
  delay?: number; // Seconds
  restitution?: number; // Bounciness (0-1)
  friction?: number; // Friction (0-1)
  rotation?: number; // Degrees
  angle?: number; // Alias for rotation
  velocity?: [number, number]; // [vx, vy]
  static?: boolean;
  isStatic?: boolean;
  isGhost?: boolean; // Internal: for preview mode
}

export interface AddObjectResult {
  body: Matter.Body;
  gridX: number;
  gridY: number;
}

/**
 * Creates a Matter.js body based on shape type
 */
function createBody(
  shape: ShapeType,
  x: number,
  y: number,
  pixelSize: number,
  options: Matter.IBodyDefinition
): Matter.Body {
  switch (shape) {
    case 'ball':
      return Matter.Bodies.circle(x, y, pixelSize / 2, options);

    case 'block':
      // Square block
      return Matter.Bodies.rectangle(x, y, pixelSize, pixelSize, options);

    case 'heavy-block':
      // Heavy-block is just a block with higher mass (handled via options.density)
      return Matter.Bodies.rectangle(x, y, pixelSize, pixelSize, options);

    case 'line': {
      // Line/platform: wide rectangle with fixed height
      // Width = size (pixelSize), Height = fixed small value
      // rotation 0 = horizontal, rotation 90 = vertical
      const lineWidth = pixelSize;
      const lineHeight = pY(LINE_HEIGHT_GRID);
      return Matter.Bodies.rectangle(x, y, lineWidth, lineHeight, options);
    }

    default:
      console.warn(`Unknown shape type: ${shape}, defaulting to block`);
      return Matter.Bodies.rectangle(x, y, pixelSize, pixelSize, options);
  }
}

/**
 * Main function to add an object to the world
 * Matches the behavior of REFERENCE/index.html Tools.add()
 */
export function addObject(params: AddObjectParams): AddObjectResult {
  // Determine shape-specific defaults
  const isLineShape = params.shape === 'line';

  // Lines/platforms have different defaults:
  // - They are static by default (platforms don't move)
  // - They have moderate restitution by default (surfaces bounce)
  const defaultRestitution = isLineShape ? 0.6 : 0;
  const defaultIsStatic = isLineShape ? true : false;

  const {
    location,
    shape = 'block',
    size = 1,
    color = CONFIG.colors.userShape,
    mass,
    weight = mass || 1,
    // delay is used by gameStore for delayed events, not used here
    friction = 0.1,
    rotation,
    angle = rotation || 0,
    velocity = [0, 0],
    isGhost = false,
  } = params;

  // Handle restitution with shape-specific default
  // For lines/platforms: always use high restitution to bounce objects
  // API returns 0.0 as default which wouldn't bounce, so we override for lines
  const restitution = isLineShape
    ? (params.restitution != null && params.restitution > 0 ? params.restitution : defaultRestitution)
    : (params.restitution ?? 0);

  // Handle isStatic with shape-specific default
  // Check both 'static' and 'isStatic' params, prefer explicit true/false
  // API returns static: null when not specified, so we need to handle that
  const staticValue = params.static ?? params.isStatic;
  const isStatic = typeof staticValue === 'boolean' ? staticValue : defaultIsStatic;

  // Parse location
  const parsed = parseLocation(location);
  const { pixelX, pixelY, gridX, gridY } = parsed;

  // Convert size to pixels (grid-relative sizing)
  const pixelSize = pX(size);

  // Calculate density from weight (matches original: weight * 0.005)
  const density = weight * 0.005;

  // Convert angle to radians
  const angleRad = (angle * Math.PI) / 180;

  // Common properties
  const commonProps: Matter.IBodyDefinition = {
    angle: angleRad,
    restitution,
    friction,
    density,
    render: {
      fillStyle: color,
      strokeStyle: '#000000',
      lineWidth: 3,
    },
  };

  // Ghost/preview properties
  if (isGhost) {
    commonProps.isStatic = true;
    commonProps.isSensor = true;
    commonProps.collisionFilter = {
      group: -1,
      category: 0x0000,
      mask: 0x0000,
    };
    commonProps.render = {
      fillStyle: color,
      opacity: 0.4,
      strokeStyle: '#000000',
      lineWidth: 2,
    };
  } else {
    commonProps.isStatic = isStatic;
    // Set initial velocity
    if (velocity && (velocity[0] !== 0 || velocity[1] !== 0)) {
      commonProps.velocity = {
        x: velocity[0],
        y: velocity[1],
      };
    }
  }

  // Create the body
  const body = createBody(shape, pixelX, pixelY, pixelSize, commonProps);

  // Label for identification
  body.label = isGhost ? `Ghost${shape}` : `User${shape}`;

  return {
    body,
    gridX,
    gridY,
  };
}

/**
 * Adds an object directly to the Matter.js world
 */
export function addObjectToWorld(
  world: Matter.World,
  params: AddObjectParams
): AddObjectResult {
  const result = addObject(params);
  Matter.World.add(world, result.body);
  return result;
}

/**
 * Removes all user-created objects from the world
 */
export function clearUserObjects(world: Matter.World): void {
  const userBodies = Matter.Composite.allBodies(world).filter((body) =>
    body.label?.startsWith('User')
  );
  Matter.World.remove(world, userBodies);
}

/**
 * Removes all ghost preview objects from the world
 */
export function clearGhostObjects(world: Matter.World): void {
  const ghostBodies = Matter.Composite.allBodies(world).filter((body) =>
    body.label?.startsWith('Ghost')
  );
  Matter.World.remove(world, ghostBodies);
}

/**
 * Helper to get base dimensions for a shape type (useful for UI previews)
 */
export function getShapeDimensions(shape: ShapeType, size: number = 1) {
  const pixelSize = pX(size);
  switch (shape) {
    case 'ball':
      return { radius: pixelSize / 2 };
    case 'block':
    case 'heavy-block':
      return { width: pixelSize, height: pixelSize };
    case 'line':
      // Line: wide rectangle with fixed height
      return { width: pixelSize, height: pY(LINE_HEIGHT_GRID) };
    default:
      return { width: pixelSize, height: pixelSize };
  }
}
