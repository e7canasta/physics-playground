import { useMutation } from '@tanstack/react-query';
import { apiClient } from '@/api/client';
import { parseCommandResponse, splitCommands } from '@/lib/api/parseCommand';
import type { APICommandResponse } from '@/types/api';
import type { GameAction } from '@/types/game';

interface ExecuteCommandParams {
  command: string;
  levelContext?: {
    levelId: number;
    levelTitle: string;
  };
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
