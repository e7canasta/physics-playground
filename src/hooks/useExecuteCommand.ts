import { useMutation } from '@tanstack/react-query';
import { apiClient } from '@/api/client';
import type { APICommandResponse } from '@/types/api';
import type { GameAction, ShapeType } from '@/types/game';

/**
 * Maps API shape names to game shape types
 */
const SHAPE_MAPPING: Record<string, ShapeType> = {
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
  // rotation 0 = horizontal, rotation 90 = vertical
  line: 'line',
  platform: 'line',
  plank: 'line',
  bridge: 'line',
};

/**
 * Normalizes shape name from API to game shape type
 */
function normalizeShape(shape: string): ShapeType {
  const normalized = SHAPE_MAPPING[shape.toLowerCase()];
  if (!normalized) {
    console.warn(`Unknown shape "${shape}", defaulting to "block"`);
    return 'block';
  }
  return normalized;
}

interface ExecuteCommandParams {
  command: string;
  levelContext?: {
    levelId: number;
    levelTitle: string;
  };
}

interface ParsedCommandResult {
  actions: GameAction[];
  rawResponse: APICommandResponse;
  error?: string;
}

/**
 * Parses the API response and converts tool calls to GameActions
 */
function parseCommandResponse(response: APICommandResponse): ParsedCommandResult {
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

          console.log(`[useExecuteCommand] Action parsed with delay: ${action.delay}s`, action);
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
function splitCommands(command: string): string[] {
  // Split by period followed by space/newline, or just newlines
  // This handles: "cmd1. cmd2. cmd3" and "cmd1\ncmd2\ncmd3"
  const commands = command
    .split(/\.\s+|\n/)
    .map((cmd) => cmd.trim())
    // Remove trailing period if present (from last command)
    .map((cmd) => cmd.endsWith('.') ? cmd.slice(0, -1).trim() : cmd)
    // Filter out empty lines and comments
    .filter((cmd) => cmd.length > 0 && !cmd.startsWith('//'));

  return commands;
}

/**
 * Hook to execute commands via the API and parse responses
 * Automatically handles multiple commands separated by newlines or "and"
 */
export function useExecuteCommand() {
  const mutation = useMutation({
    mutationFn: async ({ command, levelContext }: ExecuteCommandParams) => {
      // Don't add level context to API command - it confuses the FunctionGemma model
      // The model was trained on simple commands like "add a circle in the middle"
      // Just log the context for debugging
      if (levelContext) {
        console.log('[useExecuteCommand] Level context:', levelContext);
      }

      // Split into individual commands
      const commands = splitCommands(command);
      console.log('[useExecuteCommand] Commands to execute:', commands);

      if (commands.length === 0) {
        return { actions: [], rawResponse: {} as APICommandResponse };
      }

      // Execute all commands (sequentially to maintain order)
      const allActions: GameAction[] = [];
      const errors: string[] = [];

      for (const cmd of commands) {
        console.log('[useExecuteCommand] Sending command to API:', cmd);
        try {
          const response = await apiClient.executeCommand(cmd);
          console.log('[useExecuteCommand] API response:', response);

          const parsed = parseCommandResponse(response);
          console.log('[useExecuteCommand] Parsed response:', parsed);

          if (parsed.error) {
            errors.push(parsed.error);
          } else {
            allActions.push(...parsed.actions);
          }
        } catch (err) {
          console.error('[useExecuteCommand] Command failed:', cmd, err);
          errors.push(`Failed to execute: ${cmd}`);
        }
      }

      return {
        actions: allActions,
        rawResponse: {} as APICommandResponse,
        error: errors.length > 0 ? errors.join('; ') : undefined,
      };
    },
    onError: (error) => {
      console.error('[useExecuteCommand] Command execution failed:', error);
    },
  });

  return {
    executeCommand: mutation.mutate,
    executeCommandAsync: mutation.mutateAsync,
    isExecuting: mutation.isPending,
    error: mutation.error,
    data: mutation.data,
    reset: mutation.reset,
  };
}

/**
 * Hook to execute multiple commands in parallel
 */
export function useExecuteMultipleCommands() {
  const mutation = useMutation({
    mutationFn: async (commands: string[]) => {
      const results = await Promise.all(
        commands.map(async (command) => {
          const response = await apiClient.executeCommand(command);
          return parseCommandResponse(response);
        })
      );

      // Combine all actions from all commands
      const allActions = results.flatMap((result) => result.actions);
      const errors = results.filter((result) => result.error).map((result) => result.error);

      return {
        actions: allActions,
        errors: errors.length > 0 ? errors : undefined,
        responses: results,
      };
    },
  });

  return {
    executeCommands: mutation.mutate,
    executeCommandsAsync: mutation.mutateAsync,
    isExecuting: mutation.isPending,
    error: mutation.error,
    data: mutation.data,
    reset: mutation.reset,
  };
}
