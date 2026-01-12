import { CONFIG, pX, pY } from '@/constants/config';

/**
 * Location types supported by the game:
 * - String: "5, 3" or "top-left" or "center"
 * - Array: [5, 3]
 * - Object: { x: 5, y: 3 }
 */
export type LocationInput = string | [number, number] | { x: number; y: number };

export interface ParsedLocation {
  gridX: number;
  gridY: number;
  pixelX: number;
  pixelY: number;
}

/**
 * Named positions map for convenience
 */
const NAMED_POSITIONS: Record<string, [number, number]> = {
  // Corners
  'top-left': [2, 2],
  'top-right': [18, 2],
  'bottom-left': [2, 13],
  'bottom-right': [18, 13],

  // Edges
  center: [10, 7.5],
  'center-top': [10, 2],
  'center-bottom': [10, 13],
  'center-left': [2, 7.5],
  'center-right': [18, 7.5],

  // Aliases
  'top-center': [10, 2],
  'bottom-center': [10, 13],
  'left-center': [2, 7.5],
  'right-center': [18, 7.5],
  middle: [10, 7.5],

  // Simple directional aliases (common from API responses)
  top: [10, 2],
  bottom: [10, 13],
  left: [2, 7.5],
  right: [18, 7.5],

  // Quarters
  'top-quarter': [10, 4],
  'bottom-quarter': [10, 11],
  'left-quarter': [5, 7.5],
  'right-quarter': [15, 7.5],
};

/**
 * Parses a location string like "5, 3" into grid coordinates
 */
function parseLocationString(location: string): [number, number] {
  const trimmed = location.trim().toLowerCase();

  // Check for named position
  if (trimmed in NAMED_POSITIONS) {
    return NAMED_POSITIONS[trimmed];
  }

  // Parse coordinate pair like "5, 3" or "5,3"
  const coordMatch = trimmed.match(/^\s*(\d+\.?\d*)\s*,\s*(\d+\.?\d*)\s*$/);
  if (coordMatch) {
    const x = parseFloat(coordMatch[1]);
    const y = parseFloat(coordMatch[2]);
    return [x, y];
  }

  throw new Error(
    `Invalid location string: "${location}". Expected format: "x, y" or named position like "center", "top-left", etc.`
  );
}

/**
 * Parses any location input into grid and pixel coordinates
 */
export function parseLocation(location: LocationInput): ParsedLocation {
  let gridX: number;
  let gridY: number;

  if (typeof location === 'string') {
    [gridX, gridY] = parseLocationString(location);
  } else if (Array.isArray(location)) {
    [gridX, gridY] = location;
  } else if (typeof location === 'object' && 'x' in location && 'y' in location) {
    gridX = location.x;
    gridY = location.y;
  } else {
    throw new Error(
      `Invalid location input: ${JSON.stringify(location)}. Expected string, array, or object with x/y properties.`
    );
  }

  // Validate grid bounds
  if (gridX < 0 || gridX > CONFIG.gridWidth) {
    throw new Error(
      `Grid X coordinate ${gridX} out of bounds. Must be between 0 and ${CONFIG.gridWidth}.`
    );
  }
  if (gridY < 0 || gridY > CONFIG.gridHeight) {
    throw new Error(
      `Grid Y coordinate ${gridY} out of bounds. Must be between 0 and ${CONFIG.gridHeight}.`
    );
  }

  return {
    gridX,
    gridY,
    pixelX: pX(gridX),
    pixelY: pY(gridY),
  };
}

/**
 * Gets all available named positions for autocomplete/help
 */
export function getNamedPositions(): string[] {
  return Object.keys(NAMED_POSITIONS);
}
