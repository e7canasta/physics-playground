import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import Matter from 'matter-js';
import type { GameState, TurnConfig } from '@/types';
import {
  addObjectToWorld,
  clearGhostObjects,
  clearUserObjects,
  type AddObjectParams,
} from '@/lib/tools/add';
import { LEVELS } from '@/lib/levels';
import { apiClient } from '@/api/client';
import { parseCommandResponse } from '@/lib/api/parseCommand';
import {
  createRealtimeCommand,
  updateCommandStatus,
  getReadyCommands,
  cleanupOldCommands,
} from '@/lib/turn/commandQueue';
import {
  createTurnRecord,
  shouldTurnTimeout,
  shouldEndSimulation,
  canTransitionToPhase,
} from '@/lib/turn/manager';
import { calculateScore } from '@/lib/scoring/calculator';
import type { LevelScore } from '@/types/scoring';

export const useGameStore = create<GameState>()(
  devtools(
    persist(
      (set, get) => ({
        // Initial state
        isPlaying: false,
        isFinished: false,
        time: 0,
        startTime: 0,
        currentView: 'menu',
        currentLevelId: null,
        pendingLevelId: null,
        plannedActions: [],
        engine: null,
        currentBall: null,
        winCondition: null,
        eventQueue: [],
        progress: {
          unlockedIndex: 0,
          stars: {},
          scores: {},
          ranks: {},
        },

        // Turn-based system state (Phase 1)
        turnState: {
          enabled: false,
          mode: 'continuous',
          currentTurn: 0,
          phase: 'planning',
          currentTick: 0,
          turnStartTick: 0,
          turnDurationTicks: 0,
          turnTimeRemaining: 0,
          commandsThisTurn: 0,
          maxCommandsPerTurn: undefined,
          commandQueue: [],
          turnHistory: [],
        },

        // Actions
        setEngine: (engine) => set({ engine }),

        setCurrentView: (view) => set({ currentView: view }),

        selectLevel: (levelId) => {
          set({
            pendingLevelId: levelId,
            currentView: 'game',
          });
        },

        loadLevel: (levelId, level) => {
          const { engine } = get();
          if (!engine) {
            console.error('Engine not initialized');
            return;
          }

          // Clear world
          Matter.Composite.clear(engine.world, false);
          // Clear events (using type assertion as events is not in @types/matter-js)
          (engine as any).events = {};

          // Collect level events during setup
          const levelEvents: Array<{ delay: number; action: () => void; executed: boolean }> = [];

          // addEvent function that level setup can use
          const addEvent = (delaySeconds: number, action: () => void) => {
            levelEvents.push({
              delay: delaySeconds * 1000, // Convert seconds to milliseconds
              action,
              executed: false,
            });
          };

          // Setup level with working addEvent and engine
          const { ball, goal } = level.setup(
            Matter.World,
            Matter.Bodies,
            engine.world as Matter.World,
            addEvent,
            engine
          );

          set({
            currentLevelId: levelId,
            pendingLevelId: null, // Clear pending level
            currentBall: ball,
            winCondition: () => Matter.Collision.collides(ball, goal) !== null,
            plannedActions: [],
            eventQueue: levelEvents, // Store level events in queue
            isPlaying: false,
            isFinished: false,
            time: 0,
            startTime: 0,
            currentView: 'game',
          });
        },

        addAction: (action) => {
          const { engine } = get();
          if (!engine) return;

          try {
            // Create ghost preview body with ALL parameters from API
            const params: AddObjectParams = {
              location: action.params.location,
              shape: action.params.shape,
              size: action.params.size,
              color: action.params.color,
              mass: action.params.mass,
              weight: action.params.weight,
              restitution: action.params.restitution,
              friction: action.params.friction,
              rotation: action.params.rotation,
              angle: action.params.angle,
              velocity: action.params.velocity,
              static: action.params.static,
              isStatic: action.params.isStatic,
              isGhost: true,
            };

            const result = addObjectToWorld(engine.world, params);

            // Store action with preview body
            set((state) => ({
              plannedActions: [
                ...state.plannedActions,
                {
                  ...action,
                  previewBody: result.body,
                },
              ],
            }));
          } catch (error) {
            console.error('Failed to add action:', error);
            // Optionally show error to user
          }
        },

        removeAction: (index) => {
          const { plannedActions, engine } = get();
          const action = plannedActions[index];

          // Remove preview body from world
          if (action.previewBody && engine) {
            Matter.World.remove(engine.world, action.previewBody);
          }

          set({
            plannedActions: plannedActions.filter((_, i) => i !== index),
          });
        },

        runSimulation: () => {
          const { engine, plannedActions, currentLevelId } = get();
          if (!engine || currentLevelId === null) return;

          const level = LEVELS[currentLevelId];
          if (!level) return;

          // Store planned actions before clearing
          const storedActions = [...plannedActions];

          // Clear the ENTIRE world (like sample.html does)
          Matter.Composite.clear(engine.world, false);
          // Clear engine events and re-register update handler
          (engine as any).events = {};

          // Fresh event queue for this simulation run
          const simulationEvents: Array<{
            delay: number;
            action: () => void;
            executed: boolean;
          }> = [];

          // addEvent function for level setup (converts seconds to ms)
          const addEvent = (delaySeconds: number, action: () => void) => {
            simulationEvents.push({
              delay: delaySeconds * 1000,
              action,
              executed: false,
            });
          };

          // RE-RUN the level setup with working addEvent and engine
          // This creates fresh bodies and fresh events that reference them
          const { ball, goal } = level.setup(
            Matter.World,
            Matter.Bodies,
            engine.world as Matter.World,
            addEvent,
            engine
          );

          // Add user's planned actions to the event queue
          storedActions.forEach((action, index) => {
            const delaySeconds = action.delay || 0;
            const delayMs = delaySeconds * 1000;
            console.log(`[runSimulation] Scheduling action ${index}: ${action.params.shape} at delay ${delaySeconds}s (${delayMs}ms)`);
            simulationEvents.push({
              delay: delayMs,
              action: () => {
                try {
                  console.log(`[runSimulation] EXECUTING delayed action: ${action.params.shape} after ${delaySeconds}s`);
                  const params: AddObjectParams = {
                    location: action.params.location,
                    shape: action.params.shape,
                    size: action.params.size,
                    color: action.params.color,
                    mass: action.params.mass,
                    weight: action.params.weight,
                    restitution: action.params.restitution,
                    friction: action.params.friction,
                    rotation: action.params.rotation,
                    angle: action.params.angle,
                    velocity: action.params.velocity,
                    static: action.params.static,
                    isStatic: action.params.isStatic,
                    isGhost: false,
                  };
                  const result = addObjectToWorld(engine.world, params);
                  console.log(`[runSimulation] Object created:`, result);
                } catch (error) {
                  console.error('Failed to execute action:', error);
                }
              },
              executed: false,
            });
          });

          console.log(`[runSimulation] Total events in queue: ${simulationEvents.length}`);

          set({
            isPlaying: true,
            startTime: performance.now(),
            time: 0,
            currentBall: ball,
            winCondition: () => Matter.Collision.collides(ball, goal) !== null,
            eventQueue: simulationEvents,
            plannedActions: storedActions, // Keep the stored actions
          });
        },

        reset: () => {
          const { currentLevelId, plannedActions } = get();
          if (currentLevelId !== null) {
            // Save planned actions before reload
            const savedActions = [...plannedActions];

            // Reload the level to reset physics state
            const level = LEVELS[currentLevelId];
            if (level) {
              const { loadLevel } = get();
              loadLevel(currentLevelId, level);

              // Re-add all planned actions as ghost previews
              setTimeout(() => {
                const { engine: eng } = get();
                if (!eng) return;

                savedActions.forEach((action) => {
                  try {
                    const params: AddObjectParams = {
                      location: action.params.location,
                      shape: action.params.shape,
                      size: action.params.size,
                      color: action.params.color,
                      mass: action.params.mass,
                      weight: action.params.weight,
                      restitution: action.params.restitution,
                      friction: action.params.friction,
                      rotation: action.params.rotation,
                      angle: action.params.angle,
                      velocity: action.params.velocity,
                      static: action.params.static,
                      isStatic: action.params.isStatic,
                      isGhost: true,
                    };
                    const result = addObjectToWorld(eng.world, params);
                    action.previewBody = result.body;
                  } catch (error) {
                    console.error('Failed to recreate ghost preview:', error);
                  }
                });
                set({ plannedActions: savedActions });
              }, 0);
            }

            // Stop simulation
            set({ isPlaying: false, isFinished: false, time: 0, startTime: 0 });
          }
        },

        clearAll: () => {
          const { engine } = get();

          if (engine) {
            // Remove all ghost and user objects
            clearGhostObjects(engine.world);
            clearUserObjects(engine.world);
          }

          set({ plannedActions: [] });
        },

        endGame: (success) => {
          if (success) {
            const { currentLevelId, plannedActions, progress, time } = get();
            if (currentLevelId === null) return;

            const level = LEVELS[currentLevelId];
            if (!level) return;

            const commandsUsed = plannedActions.length;
            const timeElapsedSeconds = time / 1000;

            // Calculate score using new scoring system
            let levelScore: LevelScore | null = null;

            if (level.scoring) {
              // New scoring system
              levelScore = calculateScore(level.scoring, {
                commandsUsed,
                timeElapsed: timeElapsedSeconds,
                completed: true,
                attempts: 1,
              });

              console.log('[Scoring] Level completed:', levelScore);
            } else {
              // Legacy: calculate stars using level.stars thresholds
              // level.stars = [3-star threshold, 2-star threshold]
              let stars = 1; // Default: 1 star for completion
              if (level.stars) {
                if (commandsUsed <= level.stars[0]) stars = 3;
                else if (commandsUsed <= level.stars[1]) stars = 2;
              }

              // Convert stars to score for consistency
              levelScore = {
                commandsUsed,
                timeElapsed: timeElapsedSeconds,
                attemptsCount: 1,
                score: stars === 3 ? 1000 : stars === 2 ? 800 : 600,
                rank: stars === 3 ? 'S' : stars === 2 ? 'B' : 'D',
                commandsDelta: 0,
                timeDelta: 0,
              };
            }

            // Update progress with new scores/ranks
            const newProgress = {
              unlockedIndex: Math.max(progress.unlockedIndex, currentLevelId + 1),
              stars: { ...progress.stars },
              scores: { ...progress.scores },
              ranks: { ...progress.ranks },
            };

            // Update stars (legacy, for backward compat)
            const stars = levelScore.rank === 'S' || levelScore.rank === 'A' ? 3 :
                         levelScore.rank === 'B' ? 2 : 1;
            if (stars > (newProgress.stars[currentLevelId] || 0)) {
              newProgress.stars[currentLevelId] = stars;
            }

            // Update score if better than previous
            if (!newProgress.scores[currentLevelId] ||
                levelScore.score > newProgress.scores[currentLevelId]) {
              newProgress.scores[currentLevelId] = levelScore.score;
              newProgress.ranks[currentLevelId] = levelScore.rank;
              console.log(
                `[Scoring] New best score for level ${currentLevelId}: ${levelScore.score} (${levelScore.rank})`
              );
            }

            set({
              isFinished: true,
              isPlaying: false,
              progress: newProgress,
            });
          }
        },

        updateTime: (time) => set({ time }),

        // ============================================================================
        // Turn System Actions (Phase 1)
        // ============================================================================

        incrementTick: () => {
          set((state) => ({
            turnState: {
              ...state.turnState,
              currentTick: state.turnState.currentTick + 1,
            },
          }));
        },

        getCurrentTick: () => {
          return get().turnState.currentTick;
        },

        enableTurnSystem: (config: TurnConfig) => {
          const turnDurationTicks = config.turnDuration
            ? config.turnDuration * 60 // Convert seconds to ticks (60fps)
            : 0;

          set((state) => ({
            turnState: {
              ...state.turnState,
              enabled: true,
              mode: config.mode,
              turnDurationTicks,
              maxCommandsPerTurn: config.maxCommandsPerTurn,
              currentTick: 0,
              currentTurn: 0,
              phase: 'planning',
              commandQueue: [],
              turnHistory: [],
            },
          }));

          console.log('[TurnSystem] Enabled with config:', config);
        },

        disableTurnSystem: () => {
          set((state) => ({
            turnState: {
              ...state.turnState,
              enabled: false,
              currentTick: 0,
              currentTurn: 0,
              phase: 'planning',
              commandQueue: [],
              turnHistory: [],
            },
          }));

          console.log('[TurnSystem] Disabled');
        },

        startTurn: () => {
          const { turnState } = get();

          // Validate transition
          if (!canTransitionToPhase(turnState.phase, 'your-turn')) {
            console.warn(
              `[TurnSystem] Cannot start turn from phase "${turnState.phase}"`
            );
            return;
          }

          const newTurnNumber = turnState.currentTurn + 1;
          const startTick = turnState.currentTick;

          set((state) => ({
            turnState: {
              ...state.turnState,
              currentTurn: newTurnNumber,
              phase: 'your-turn',
              turnStartTick: startTick,
              commandsThisTurn: 0,
              turnTimeRemaining: state.turnState.turnDurationTicks,
            },
          }));

          console.log(
            `[TurnSystem] Turn ${newTurnNumber} started at tick ${startTick}`
          );
        },

        endTurn: () => {
          const { turnState } = get();

          // Validate transition
          if (!canTransitionToPhase(turnState.phase, 'simulating')) {
            console.warn(
              `[TurnSystem] Cannot end turn from phase "${turnState.phase}"`
            );
            return;
          }

          // Collect commands issued this turn
          const commandsIssued = turnState.commandQueue
            .filter(
              (cmd) =>
                cmd.submittedAtTick >= turnState.turnStartTick &&
                cmd.submittedAtTick < turnState.currentTick &&
                cmd.status !== 'pending-api'
            )
            .map((cmd) => cmd.command);

          // Create turn record using helper
          const turnRecord = createTurnRecord(
            turnState.currentTurn,
            turnState.turnStartTick,
            turnState.currentTick,
            commandsIssued,
            'continue'
          );

          set((state) => ({
            turnState: {
              ...state.turnState,
              phase: 'simulating',
              turnHistory: [...state.turnState.turnHistory, turnRecord],
            },
          }));

          console.log(
            `[TurnSystem] Turn ${turnState.currentTurn} ended, transitioning to simulation`
          );
        },

        submitRealtimeCommand: async (command: string) => {
          const { turnState } = get();

          if (!turnState.enabled) {
            console.warn('[TurnSystem] Cannot submit command: system not enabled');
            return;
          }

          const currentTick = turnState.currentTick;
          const executionBuffer = 60; // Default: 60 ticks = 1 second

          // Create command using helper
          const newCommand = createRealtimeCommand(command, currentTick, executionBuffer);

          // Add to queue immediately as 'pending-api'
          set((state) => ({
            turnState: {
              ...state.turnState,
              commandQueue: [...state.turnState.commandQueue, newCommand],
              commandsThisTurn: state.turnState.commandsThisTurn + 1,
            },
          }));

          console.log(
            `[TurnSystem] Queued "${command}" for tick ${newCommand.executeAtTick} (current: ${currentTick})`
          );

          // Execute API call (async, doesn't block game loop)
          try {
            const response = await apiClient.executeCommand(command);
            const parsed = parseCommandResponse(response);

            if (parsed.error) {
              // Mark as failed
              set((state) => ({
                turnState: {
                  ...state.turnState,
                  commandQueue: updateCommandStatus(
                    state.turnState.commandQueue,
                    newCommand.id,
                    'failed',
                    { error: parsed.error }
                  ),
                },
              }));

              console.error(`[TurnSystem] Command "${command}" failed:`, parsed.error);
            } else if (parsed.actions.length > 0) {
              // Mark as ready with action
              const action = parsed.actions[0]; // Take first action (multi-command support later)

              set((state) => ({
                turnState: {
                  ...state.turnState,
                  commandQueue: updateCommandStatus(
                    state.turnState.commandQueue,
                    newCommand.id,
                    'ready',
                    { action }
                  ),
                },
              }));

              console.log(`[TurnSystem] Command "${command}" ready for execution`);
            } else {
              // No actions parsed, mark as failed
              set((state) => ({
                turnState: {
                  ...state.turnState,
                  commandQueue: updateCommandStatus(
                    state.turnState.commandQueue,
                    newCommand.id,
                    'failed',
                    { error: 'No actions parsed from API response' }
                  ),
                },
              }));

              console.warn(`[TurnSystem] Command "${command}" produced no actions`);
            }
          } catch (error) {
            // API call failed
            set((state) => ({
              turnState: {
                ...state.turnState,
                commandQueue: updateCommandStatus(
                  state.turnState.commandQueue,
                  newCommand.id,
                  'failed',
                  { error: error instanceof Error ? error.message : 'Unknown error' }
                ),
              },
            }));

            console.error(`[TurnSystem] API call failed for "${command}":`, error);
          }
        },

        processCommandQueue: () => {
          const { turnState, engine } = get();

          if (!turnState.enabled || !engine) return;

          const currentTick = turnState.currentTick;

          // Find commands ready to execute THIS tick (using helper)
          const readyCommands = getReadyCommands(turnState.commandQueue, currentTick);

          if (readyCommands.length === 0) {
            // Still cleanup old commands even if nothing to execute
            set((state) => ({
              turnState: {
                ...state.turnState,
                commandQueue: cleanupOldCommands(state.turnState.commandQueue, currentTick),
              },
            }));
            return;
          }

          readyCommands.forEach((cmd) => {
            if (cmd.action) {
              try {
                // Execute action in physics world
                const params: AddObjectParams = {
                  location: cmd.action.params.location,
                  shape: cmd.action.params.shape,
                  size: cmd.action.params.size,
                  color: cmd.action.params.color,
                  mass: cmd.action.params.mass,
                  weight: cmd.action.params.weight,
                  restitution: cmd.action.params.restitution,
                  friction: cmd.action.params.friction,
                  rotation: cmd.action.params.rotation,
                  angle: cmd.action.params.angle,
                  velocity: cmd.action.params.velocity,
                  static: cmd.action.params.static,
                  isStatic: cmd.action.params.isStatic,
                  isGhost: false,
                };

                addObjectToWorld(engine.world, params);

                console.log(`[Tick ${currentTick}] Executed: "${cmd.command}"`);
              } catch (error) {
                console.error(`[Tick ${currentTick}] Failed to execute command:`, error);
              }
            }

            // Mark as executed (using helper)
            set((state) => ({
              turnState: {
                ...state.turnState,
                commandQueue: updateCommandStatus(
                  state.turnState.commandQueue,
                  cmd.id,
                  'executed',
                  { executedAtTick: currentTick }
                ),
              },
            }));
          });

          // Cleanup old executed commands (using helper - keeps last 300 ticks = 5 seconds)
          set((state) => ({
            turnState: {
              ...state.turnState,
              commandQueue: cleanupOldCommands(state.turnState.commandQueue, currentTick),
            },
          }));
        },

        updateTurnTimer: () => {
          const { turnState } = get();

          if (turnState.phase !== 'your-turn') return;

          // Calculate remaining time
          const elapsed = turnState.currentTick - turnState.turnStartTick;
          const remaining = Math.max(0, turnState.turnDurationTicks - elapsed);

          set((state) => ({
            turnState: {
              ...state.turnState,
              turnTimeRemaining: remaining,
            },
          }));

          // Check for timeout using helper
          if (
            shouldTurnTimeout(
              turnState.turnStartTick,
              turnState.currentTick,
              turnState.turnDurationTicks
            )
          ) {
            console.log('[TurnSystem] Turn timeout! Auto-ending turn...');
            get().endTurn();
          }
        },

        checkPhaseTransitions: () => {
          const { turnState, isFinished } = get();

          if (!turnState.enabled) return;

          switch (turnState.phase) {
            case 'simulating': {
              // Check if we should end simulation
              // Simulation ends when all commands are executed and physics time elapsed
              const hasExecutingCommands = turnState.commandQueue.some(
                (cmd) =>
                  cmd.status === 'pending-api' ||
                  cmd.status === 'ready' ||
                  (cmd.status === 'executed' &&
                    cmd.executedAtTick &&
                    turnState.currentTick - cmd.executedAtTick < 60)
              );

              const physicsSimulationTicks = 600; // Default: 10 seconds @ 60fps
              const simulationStartTick = turnState.turnStartTick; // Simulation starts when turn ended

              if (
                shouldEndSimulation(
                  simulationStartTick,
                  turnState.currentTick,
                  physicsSimulationTicks,
                  hasExecutingCommands
                )
              ) {
                // Check if level was won during simulation
                if (isFinished) {
                  console.log('[TurnSystem] Level won during turn!');
                  // Transition to results with win
                  const lastTurn = turnState.turnHistory[turnState.turnHistory.length - 1];
                  if (lastTurn) {
                    // Update last turn result to 'win'
                    set((state) => ({
                      turnState: {
                        ...state.turnState,
                        phase: 'results',
                        turnHistory: state.turnState.turnHistory.map((turn, i) =>
                          i === state.turnState.turnHistory.length - 1
                            ? { ...turn, result: 'win' as const }
                            : turn
                        ),
                      },
                    }));
                  }
                } else {
                  // Simulation ended without win, transition to results
                  console.log('[TurnSystem] Simulation phase complete, moving to results');
                  set((state) => ({
                    turnState: {
                      ...state.turnState,
                      phase: 'results',
                    },
                  }));
                }
              }
              break;
            }

            case 'results': {
              // Results phase: waiting for user decision (next turn or retry level)
              // This is manual, but we can auto-transition to next turn if needed
              // For now, keep in results until user action
              break;
            }

            case 'planning':
            case 'your-turn':
              // These phases transition manually (startTurn, endTurn)
              break;

            default:
              break;
          }
        },

        continueToNextTurn: () => {
          const { turnState } = get();

          // Only allow from results phase
          if (turnState.phase !== 'results') {
            console.warn(
              `[TurnSystem] Cannot continue to next turn from phase "${turnState.phase}"`
            );
            return;
          }

          // Validate transition
          if (!canTransitionToPhase(turnState.phase, 'your-turn')) {
            console.warn('[TurnSystem] Invalid transition from results to your-turn');
            return;
          }

          console.log('[TurnSystem] Continuing to next turn');
          get().startTurn();
        },
      }),
      {
        name: 'functiongemma-save-v1',
        partialize: (state) => ({
          progress: state.progress, // Only persist progress
        }),
      }
    ),
    {
      name: 'GameStore',
      enabled: import.meta.env.VITE_ENABLE_DEVTOOLS === 'true',
    }
  )
);
