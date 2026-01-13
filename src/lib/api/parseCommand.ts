/**
 * Command Parsing Utilities
 *
 * Shared logic for parsing API command responses into GameActions.
 * Used by both useExecuteCommand hook and turn system command queue.
 */

import type { APICommandResponse } from '@/types/api';
import type { GameAction, ShapeType } from '@/types/game';

/**
 * Maps API shape names to game shape types
 */
export const SHAPE_MAPPING: Record<string, ShapeType> = {
  square: 'block',
  rectangle: 'block',
  block: 'block',
  circle: 'ball',
  ball: 'ball',
  sphere: 'ball',
  'heavy-block': 'heavy-block',
  'heavy-square': 'heavy-block',
  'heavy-rectangle': 'heavy-block',
  // Line/platform: wide horizontal rectangle with fixed height
  line: 'line',
  platform: 'line',
  plank: 'line',
  bridge: 'line',
};

/**
 * Normalizes shape name from API to game shape type
 */
export function normalizeShape(shape: string): ShapeType {
  const normalized = SHAPE_MAPPING[shape.toLowerCase()];
  if (!normalized) {
    console.warn(`Unknown shape "${shape}", defaulting to "block"`);
    return 'block';
  }
  return normalized;
}

/**
 * Result of parsing a command response
 */
export interface ParsedCommandResult {
  actions: GameAction[];
  rawResponse: APICommandResponse;
  error?: string;
}

/**
 * Parses the API response and converts tool calls to GameActions
 */
export function parseCommandResponse(
  response: APICommandResponse
): ParsedCommandResult {
  const actions: GameAction[] = [];
  let error: string | undefined;

  if (response.error) {
    error = response.error;
    return { actions, rawResponse: response, error };
  }

  // Support both formats:
  // 1. New format with tool_calls array
  // 2. Legacy format with direct tool/params fields
  if (response.tool_calls && response.tool_calls.length > 0) {
    // New format
    for (const toolCall of response.tool_calls) {
      try {
        if (toolCall.name === 'add') {
          const params = toolCall.parameters;

          // Validate required parameters
          if (!params.shape || !params.location) {
            console.warn('Missing required parameters for add tool call:', toolCall);
            continue;
          }

          const action: GameAction = {
            type: 'add',
            params: {
              shape: normalizeShape(params.shape),
              location: params.location,
              size: params.size,
              rotation: params.rotation,
              friction: params.friction,
              restitution: params.restitution,
              mass: params.mass,
              weight: params.weight,
              velocity: params.velocity,
              angle: params.angle,
              color: params.color,
              static: params.static,
              isStatic: params.isStatic,
            },
            delay: params.delay || 0,
          };

          console.log(`[parseCommand] Action parsed with delay: ${action.delay}s`, action);
          actions.push(action);
        } else {
          console.warn('Unknown tool call:', toolCall.name);
        }
      } catch (err) {
        console.error('Failed to parse tool call:', toolCall, err);
      }
    }
  } else if ((response as any).tool && (response as any).params) {
    // Legacy format from backend API
    const legacyResponse = response as any;
    try {
      if (legacyResponse.tool === 'add') {
        const params = legacyResponse.params;

        // Validate required parameters
        if (!params.shape || !params.location) {
          console.warn('Missing required parameters:', params);
          return { actions, rawResponse: response, error: 'Missing required parameters' };
        }

        const action: GameAction = {
          type: 'add',
          params: {
            shape: normalizeShape(params.shape),
            location: params.location,
            size: params.size,
            rotation: params.rotation,
            friction: params.friction,
            restitution: params.restitution,
            mass: params.mass,
            weight: params.weight,
            velocity: params.velocity,
            angle: params.angle,
            color: params.color,
            static: params.static,
            isStatic: params.isStatic,
          },
          delay: params.delay || 0,
        };

        actions.push(action);
      }
    } catch (err) {
      console.error('Failed to parse legacy format:', err);
    }
  }

  return { actions, rawResponse: response };
}

/**
 * Splits a command string into individual commands
 * Supports:
 * - Period followed by space or newline (". " or ".\n") as separator
 * - Newlines (\n) as separators
 * - Filters out empty lines and comments (lines starting with //)
 */
export function splitCommands(command: string): string[] {
  const commands = command
    .split(/\.\s+|\n/)
    .map((cmd) => cmd.trim())
    // Remove trailing period if present (from last command)
    .map((cmd) => (cmd.endsWith('.') ? cmd.slice(0, -1).trim() : cmd))
    // Filter out empty lines and comments
    .filter((cmd) => cmd.length > 0 && !cmd.startsWith('//'));

  return commands;
}
