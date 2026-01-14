import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import Matter from 'matter-js';
import type { GameState } from '@/types';
import {
  addObjectToWorld,
  clearGhostObjects,
  clearUserObjects,
  type AddObjectParams,
} from '@/lib/tools/add';
import { LEVELS } from '@/lib/levels';

export const useGameStore = create<GameState>()(
  devtools(
    persist(
      (set, get) => ({
        // Initial state
        simulationState: 'idle' as const,
        isPlaying: false, // deprecated
        isFinished: false, // deprecated
        time: 0,
        startTime: 0,
        totalPausedTime: 0,
        pausedAt: null,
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
            simulationState: 'idle',
            isPlaying: false, // deprecated
            isFinished: false, // deprecated
            time: 0,
            startTime: 0,
            totalPausedTime: 0,
            pausedAt: null,
            currentView: 'game',
          });
        },

        addAction: (action) => {
          const { engine, simulationState } = get();
          if (!engine) return;

          // Allow adding in BOTH idle and paused states
          if (simulationState !== 'idle' && simulationState !== 'paused') {
            console.warn('Cannot add actions while simulation is running (pause first)');
            return;
          }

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
          const { plannedActions, engine, simulationState } = get();

          // Allow removing in idle and paused states
          if (simulationState !== 'idle' && simulationState !== 'paused') {
            console.warn('Cannot remove actions while simulation is running');
            return;
          }

          const action = plannedActions[index];

          // Remove preview body from world (whether ghost or real)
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
            simulationState: 'running',
            isPlaying: true, // deprecated - for backwards compatibility
            startTime: performance.now(),
            time: 0,
            totalPausedTime: 0,
            pausedAt: null,
            currentBall: ball,
            winCondition: () => Matter.Collision.collides(ball, goal) !== null,
            eventQueue: simulationEvents,
            plannedActions: storedActions, // Keep the stored actions
          });
        },

        pauseSimulation: () => {
          const { simulationState } = get();

          // Can only pause if running
          if (simulationState !== 'running') {
            console.warn('Cannot pause: not running');
            return;
          }

          const now = performance.now();

          set({
            simulationState: 'paused',
            isPlaying: false, // deprecated - for backwards compatibility
            pausedAt: now,
          });
        },

        resumeSimulation: () => {
          const { simulationState, pausedAt, totalPausedTime, engine, plannedActions } = get();

          // Can only resume if paused
          if (simulationState !== 'paused') {
            console.warn('Cannot resume: not paused');
            return;
          }

          if (!engine || pausedAt === null) return;

          // Calculate how long we were paused
          const pauseDuration = performance.now() - pausedAt;

          // Convert any new ghost bodies (added during pause) to real bodies
          const updatedActions = plannedActions.map((action) => {
            if (action.previewBody && action.previewBody.isStatic && action.previewBody.isSensor) {
              // This is a ghost - convert to real body
              console.log('[resumeSimulation] Converting ghost to real body:', action.params);

              // Remove ghost
              Matter.World.remove(engine.world, action.previewBody);

              // Create real body with same params
              const params: AddObjectParams = {
                ...action.params,
                isGhost: false,
              };
              const result = addObjectToWorld(engine.world, params);

              // Return updated action
              return {
                ...action,
                previewBody: result.body,
              };
            }
            return action;
          });

          set({
            simulationState: 'running',
            isPlaying: true, // deprecated - for backwards compatibility
            pausedAt: null,
            totalPausedTime: totalPausedTime + pauseDuration,
            plannedActions: updatedActions,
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

            // Stop simulation and return to idle state
            set({
              simulationState: 'idle',
              isPlaying: false, // deprecated
              isFinished: false, // deprecated
              time: 0,
              startTime: 0,
              totalPausedTime: 0,
              pausedAt: null,
            });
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
            const { currentLevelId, plannedActions, progress } = get();
            if (currentLevelId === null) return;

            const used = plannedActions.length;
            const level = LEVELS[currentLevelId];

            // Calculate stars using level.stars thresholds
            // level.stars = [3-star threshold, 2-star threshold]
            let stars = 1; // Default: 1 star for completion
            if (level && level.stars) {
              if (used <= level.stars[0]) stars = 3;
              else if (used <= level.stars[1]) stars = 2;
            }

            // Update progress
            const newStars = { ...progress.stars };
            if (stars > (newStars[currentLevelId] || 0)) {
              newStars[currentLevelId] = stars;
            }

            const newUnlockedIndex = Math.max(progress.unlockedIndex, currentLevelId + 1);

            set({
              simulationState: 'finished',
              isFinished: true, // deprecated
              isPlaying: false, // deprecated
              progress: {
                unlockedIndex: newUnlockedIndex,
                stars: newStars,
              },
            });
          }
        },

        updateTime: (time) => set({ time }),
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
