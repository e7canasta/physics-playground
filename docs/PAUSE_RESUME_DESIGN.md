# Pause/Resume System Design

**Feature:** Allow pausing simulation mid-game to add/remove objects, then resume

**Date:** 2026-01-13
**Status:** 🔄 Design Proposal

---

## Current Architecture Analysis

### Rendering Model
**Matter.js controls the canvas directly:**
```typescript
// usePhysicsEngine.ts
Matter.Render.run(render);  // Matter.js manages the rendering loop
Matter.Runner.run(runner, engine);  // Matter.js manages physics stepping
```

We only hook into `afterRender` events for custom drawing (grid, arrows).

**This is different from p5.js** where you control `draw()` each frame.

### Current State Flow
```
idle → running → finished
  ↓       ↓         ↓
setup   play      end
```

State controlled by:
- `isPlaying: boolean` - Is simulation running?
- `isFinished: boolean` - Is level complete?

---

## Proposed Design: State Machine Approach

### New State Model

Replace `isPlaying` + `isFinished` with **simulation state machine**:

```typescript
type SimulationState = 'idle' | 'running' | 'paused' | 'finished';
```

**State transitions:**
```
    ┌─────┐
    │idle │ (editing, can add/remove ghosts)
    └──┬──┘
       │ runSimulation()
       ▼
    ┌─────────┐
    │ running │ (physics active, no editing)
    └──┬──┬───┘
       │  │ pauseSimulation()
       │  ▼
       │  ┌────────┐
       │  │ paused │ (physics frozen, CAN edit)
       │  └───┬────┘
       │      │ resumeSimulation()
       │      │ (convert new ghosts to real bodies)
       │      ▼
       │  ┌─────────┐
       │  │ running │
       │  └─────────┘
       │
       │ win condition met
       ▼
    ┌──────────┐
    │ finished │
    └──────────┘
```

### Key Insight: Ghost Bodies Work in ALL States

**Ghost bodies** (semi-transparent, non-colliding) are our universal preview mechanism:
- `idle` state: ghosts show what WILL be added
- `paused` state: ghosts show what will be added WHEN resumed
- Visual consistency across all editing contexts

---

## Implementation Plan

### Phase 1: State Machine Refactor

**Changes to `GameState` interface:**

```typescript
// src/types/game.ts
export interface GameState {
  // REMOVE these:
  // isPlaying: boolean;
  // isFinished: boolean;

  // ADD:
  simulationState: 'idle' | 'running' | 'paused' | 'finished';

  // Time tracking (needed for pause)
  time: number;              // Current elapsed time (ms)
  startTime: number;         // When simulation started (ms)
  totalPausedTime: number;   // Accumulated pause time (ms)
  pausedAt: number | null;   // Timestamp when paused (ms)

  // ... rest stays same
}
```

**Why `totalPausedTime`?**
```typescript
// Correct elapsed time calculation:
const realElapsed = (currentTime - startTime) - totalPausedTime;
```

This ensures delayed events fire at the correct time even after multiple pauses.

---

### Phase 2: New Actions

**Add to `gameStore.ts`:**

```typescript
// Pause the simulation (freeze physics, allow editing)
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
    pausedAt: now,
  });
},

// Resume from pause (apply new ghosts, continue physics)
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
  plannedActions.forEach((action) => {
    if (action.previewBody && action.previewBody.isStatic && action.previewBody.isSensor) {
      // This is a ghost - convert to real body

      // Remove ghost
      Matter.World.remove(engine.world, action.previewBody);

      // Create real body with same params
      const params: AddObjectParams = {
        ...action.params,
        isGhost: false,
      };
      const result = addObjectToWorld(engine.world, params);

      // Update reference
      action.previewBody = result.body;
    }
  });

  set({
    simulationState: 'running',
    pausedAt: null,
    totalPausedTime: totalPausedTime + pauseDuration,
  });
},
```

**Modify existing `addAction`:**

```typescript
addAction: (action) => {
  const { engine, simulationState } = get();
  if (!engine) return;

  // Allow adding in BOTH idle and paused states
  if (simulationState !== 'idle' && simulationState !== 'paused') {
    console.warn('Cannot add actions while simulation is running (use pause first)');
    return;
  }

  // Create ghost preview (works same in idle and paused)
  const params: AddObjectParams = {
    ...action.params,
    isGhost: true,
  };
  const result = addObjectToWorld(engine.world, params);

  set((state) => ({
    plannedActions: [
      ...state.plannedActions,
      { ...action, previewBody: result.body },
    ],
  }));
},
```

**Modify existing `removeAction`:**

```typescript
removeAction: (index) => {
  const { plannedActions, engine, simulationState } = get();

  // Allow removing in idle and paused states
  if (simulationState !== 'idle' && simulationState !== 'paused') {
    console.warn('Cannot remove actions while simulation is running');
    return;
  }

  const action = plannedActions[index];

  // Remove preview body from world (whether ghost or not)
  if (action.previewBody && engine) {
    Matter.World.remove(engine.world, action.previewBody);
  }

  set({
    plannedActions: plannedActions.filter((_, i) => i !== index),
  });
},
```

---

### Phase 3: Update Game Loop

**Modify `useGameLoop` hook:**

```typescript
// src/hooks/useGameLoop.ts
export function useGameLoop(
  engine: Matter.Engine | null,
  runner: Matter.Runner | null
) {
  const simulationState = useGameStore((state) => state.simulationState);
  const startTime = useGameStore((state) => state.startTime);
  const totalPausedTime = useGameStore((state) => state.totalPausedTime);
  const eventQueue = useGameStore((state) => state.eventQueue);
  const winCondition = useGameStore((state) => state.winCondition);
  const endGame = useGameStore((state) => state.endGame);
  const updateTime = useGameStore((state) => state.updateTime);

  const animationFrameRef = useRef<number | null>(null);

  useEffect(() => {
    if (!engine || !runner) return;

    // STATE: running
    if (simulationState === 'running') {
      // Start physics
      Matter.Runner.run(runner, engine);

      // Start game loop
      const gameLoop = () => {
        const currentTime = performance.now();

        // Correct elapsed time accounting for pauses
        const elapsed = (currentTime - startTime) - totalPausedTime;

        updateTime(elapsed);

        // Process delayed events (only if not executed yet)
        eventQueue.forEach((event, index) => {
          if (!event.executed && elapsed >= event.delay) {
            console.log(`[GameLoop] Executing event ${index} at ${(elapsed/1000).toFixed(2)}s`);
            event.action();
            event.executed = true;
          }
        });

        // Check win condition
        if (winCondition && winCondition()) {
          endGame(true);
          return; // Stop loop
        }

        // Continue loop if still running
        const currentState = useGameStore.getState().simulationState;
        if (currentState === 'running') {
          animationFrameRef.current = requestAnimationFrame(gameLoop);
        }
      };

      animationFrameRef.current = requestAnimationFrame(gameLoop);
    }

    // STATE: paused
    else if (simulationState === 'paused') {
      // Stop physics runner (freezes simulation)
      Matter.Runner.stop(runner);

      // Stop game loop
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }

      // NOTE: We do NOT clear the world!
      // Matter.js renderer keeps drawing the frozen state
      // User can now add/remove ghost bodies
    }

    // STATE: idle or finished
    else {
      Matter.Runner.stop(runner);
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
    }

    // Cleanup
    return () => {
      Matter.Runner.stop(runner);
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [
    engine,
    runner,
    simulationState, // KEY: now depends on simulationState, not isPlaying
    startTime,
    totalPausedTime, // KEY: needs to re-run when pause/resume happens
    winCondition,
    eventQueue,
    endGame,
    updateTime,
  ]);
}
```

---

### Phase 4: UI Updates

**Update ActionBar component:**

```tsx
// src/components/ActionBar/index.tsx

const ActionBar = () => {
  const simulationState = useGameStore((state) => state.simulationState);
  const runSimulation = useGameStore((state) => state.runSimulation);
  const pauseSimulation = useGameStore((state) => state.pauseSimulation);
  const resumeSimulation = useGameStore((state) => state.resumeSimulation);
  const reset = useGameStore((state) => state.reset);

  return (
    <div className="action-bar">
      {/* Run button - only show in idle state */}
      {simulationState === 'idle' && (
        <button onClick={runSimulation}>
          ▶ Run
        </button>
      )}

      {/* Pause button - only show when running */}
      {simulationState === 'running' && (
        <button onClick={pauseSimulation}>
          ⏸ Pause
        </button>
      )}

      {/* Resume button - only show when paused */}
      {simulationState === 'paused' && (
        <button onClick={resumeSimulation}>
          ▶ Resume
        </button>
      )}

      {/* Reset always available (except in idle) */}
      {simulationState !== 'idle' && (
        <button onClick={reset}>
          ↻ Reset
        </button>
      )}
    </div>
  );
};
```

**Add visual indicator for paused state:**

```tsx
// Add to PhysicsSandbox or overlay component
{simulationState === 'paused' && (
  <div className="pause-overlay">
    <div className="pause-badge">
      ⏸ PAUSED - You can add/remove objects
    </div>
  </div>
)}
```

---

## Benefits of This Design

### ✅ Clean State Machine
- Each state has clear allowed operations
- No ambiguous boolean combinations (`isPlaying=true` + `isFinished=false` = ?)
- Easy to reason about and debug

### ✅ Ghost Bodies = Universal Pattern
- Same mechanism for idle editing and paused editing
- Visual consistency (semi-transparent preview)
- No special cases needed

### ✅ Correct Time Handling
- `totalPausedTime` ensures delayed events fire correctly
- Multiple pause/resume cycles work properly
- Example:
  ```
  Start at t=0
  Run to t=5, pause (totalPaused=0)
  Pause for 10 seconds
  Resume at t=15, adjusted elapsed = 15 - 0 - 10 = 5 ✓
  Run to t=20, pause (totalPaused=10)
  Pause for 5 seconds
  Resume at t=25, adjusted elapsed = 25 - 0 - 15 = 10 ✓
  ```

### ✅ Minimal Changes to Physics Engine
- We still let Matter.js control rendering
- We just pause/resume the runner
- No need to rewrite the rendering loop

### ✅ Backwards Compatible
- Existing code paths (run → finish) work unchanged
- Just adds new transitions (pause/resume)

---

## Edge Cases to Handle

### 1. **Pause during delayed event execution**
**Scenario:** Event scheduled for t=5s, user pauses at t=4.9s, resumes at t=20s

**Solution:** Events check `elapsed >= event.delay`, accounting for `totalPausedTime`
- Elapsed at pause: 4.9s
- Pause for 15.1s
- Resume: adjusted elapsed = 4.9s still
- Event fires immediately ✓

### 2. **Remove object that's already in world during pause**
**Current behavior:** `removeAction` removes from `plannedActions` and `previewBody`

**Issue:** If object was converted from ghost → real during `runSimulation`, `previewBody` points to real body

**Solution:** This actually works! We remove the body from world regardless of whether it's ghost or real.

### 3. **Add object with delay during pause**
**Scenario:** User adds "ball after 2 seconds" while paused at t=10s

**Solution:**
- Add as ghost immediately (for preview)
- When resumed, convert to real body
- Event queue already has the delayed action from original setup
- New objects don't add events (user-added objects appear immediately when converted)

**Wait, this is a design question:** Should objects added during pause:
- A) Appear immediately when resumed? (current behavior)
- B) Still respect their delay parameter?

**Recommendation: Option A** (simpler, more intuitive)
- Delay only matters when initially running
- Objects added during pause are "instant" additions to the current state

### 4. **Win condition during pause**
**Scenario:** Ball already touching goal when paused

**Solution:** Win condition only checked when `simulationState === 'running'`
- Pause freezes checking
- Resume continues checking ✓

---

## Testing Plan

### Unit Tests
```typescript
describe('Pause/Resume State Machine', () => {
  it('should transition from idle → running → paused', () => {
    const store = useGameStore.getState();
    expect(store.simulationState).toBe('idle');

    store.runSimulation();
    expect(store.simulationState).toBe('running');

    store.pauseSimulation();
    expect(store.simulationState).toBe('paused');
  });

  it('should calculate elapsed time correctly after pause', () => {
    const store = useGameStore.getState();
    store.runSimulation(); // startTime = 0

    // Simulate 5 seconds of gameplay
    store.updateTime(5000);

    store.pauseSimulation(); // pausedAt = 5000

    // Simulate 10 seconds of pause
    // (in reality, resumeSimulation calculates this)

    store.resumeSimulation(); // totalPausedTime += 10000

    // At real time 20s, elapsed should be 10s (5s before pause + 5s after)
    expect(store.totalPausedTime).toBe(10000);
  });
});
```

### Manual Test Cases
1. **Basic pause/resume**
   - Start level
   - Click pause mid-simulation
   - Verify physics frozen
   - Click resume
   - Verify physics continues from same state

2. **Add object during pause**
   - Start level
   - Pause
   - Add block via command
   - Verify ghost preview appears
   - Resume
   - Verify ghost converts to real body
   - Verify physics interact correctly

3. **Remove object during pause**
   - Start level
   - Pause
   - Remove planned action
   - Verify ghost disappears
   - Resume
   - Verify simulation continues without that object

4. **Multiple pause cycles**
   - Run → pause → resume → pause → resume
   - Verify time tracking correct
   - Verify delayed events fire at correct times

---

## Migration Path

### Step 1: Add new state (backwards compatible)
```typescript
// gameStore.ts - add alongside existing
simulationState: 'idle' as SimulationState,
totalPausedTime: 0,
pausedAt: null,
```

### Step 2: Add new actions (pause/resume)
- Can be tested independently
- Existing code paths unaffected

### Step 3: Update useGameLoop
- Change condition from `isPlaying` to `simulationState === 'running'`
- Add `simulationState === 'paused'` case

### Step 4: Update UI components
- Add pause/resume buttons
- Update button visibility logic

### Step 5: Remove deprecated fields
```typescript
// REMOVE after everything works:
// isPlaying: boolean
// isFinished: boolean
```

---

## Alternative Approaches Considered

### ❌ Option A: Two separate boolean flags
```typescript
isPaused: boolean
isPlaying: boolean
```
**Rejected:** Ambiguous states possible (`isPaused=true` + `isPlaying=true` = ?)

### ❌ Option B: Manual rendering loop (like p5.js)
```typescript
function draw() {
  // Clear canvas
  // Draw all bodies manually
  // Draw grid, etc.
}
```
**Rejected:**
- Major refactor required
- Lose Matter.js optimized rendering
- No benefit over current approach

### ✅ Option C: State machine (chosen)
**Benefits:**
- Clear, unambiguous states
- Easy to extend (could add 'rewind', 'slow-motion', etc.)
- Standard game engine pattern

---

## Future Enhancements

Once pause/resume is working, we could add:

1. **Slow Motion** - Add `simulationSpeed` multiplier
   ```typescript
   (engine.timing as any).timeScale = 0.5; // Half speed
   ```

2. **Rewind** - Save world snapshots, restore previous state
   ```typescript
   const snapshot = Matter.Composite.allBodies(engine.world).map(serialize);
   ```

3. **Frame-by-frame stepping** - Pause + manual step forward
   ```typescript
   Matter.Engine.update(engine, 16.67); // Single frame
   ```

4. **Edit mode toggle** - Visual indicator that editing is available
   ```typescript
   simulationState === 'paused' ? 'edit-mode' : 'view-mode'
   ```

---

## Conclusion

This design:
- ✅ Maintains current Matter.js rendering architecture
- ✅ Uses ghost bodies consistently for all editing
- ✅ Handles time correctly across pause cycles
- ✅ Minimal changes to existing code
- ✅ Clean state machine pattern
- ✅ Easy to test and debug

**Recommendation:** Implement in phases, starting with basic pause/resume, then add UI polish.

---

**Next Steps:**
1. Review this design with team
2. Create feature branch: `feature/pause-resume`
3. Implement Phase 1 (state machine refactor)
4. Add pause/resume actions
5. Update game loop
6. Build UI
7. Test thoroughly
8. Document in ADR

**Estimated Effort:** 1-2 days for core implementation + testing
