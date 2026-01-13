# 🐛 Turn System Bug Fix - Implementation Plan

**Date**: 2026-01-13
**Bug**: "Turn 1 completed" state on level load, controls disabled
**Root Cause**: React StrictMode + Zustand state caching contamination

---

## 📊 Root Cause Summary

### The Problem
When you load a level with `turnConfig`, the turnState sometimes initializes with corrupted data:
```typescript
// Expected State:
{ phase: 'planning', currentTurn: 0, commandQueue: [] }

// Actual State (BUG):
{ phase: 'results', currentTurn: 1, turnHistory: [...] }
```

### Why It Happens
1. **React StrictMode** (DEV mode) mounts components twice
2. **Zustand DevTools** keeps state history in memory
3. **Persist middleware** may leak state between rehydrations
4. **Canvas Effect** calls `enableTurnSystem()` twice (race condition)

Result: Old session state (Turn 1 completed) leaks into fresh load

---

## 🔧 Proposed Changes

### Change 1: Add `onRehydrateStorage` Callback

**File**: `src/store/gameStore.ts`
**Line**: ~834 (persist config)

**BEFORE:**
```typescript
persist(
  (set, get) => ({ /* ... */ }),
  {
    name: 'functiongemma-save-v1',
    partialize: (state) => ({
      progress: state.progress,
    }),
  }
)
```

**AFTER:**
```typescript
// Define initial turn state constant (at top of file)
const INITIAL_TURN_STATE: TurnState = {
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
};

persist(
  (set, get) => ({
    // ... existing state
    turnState: INITIAL_TURN_STATE, // Use constant instead of inline object
    // ... actions
  }),
  {
    name: 'functiongemma-save-v1',
    partialize: (state) => ({
      progress: state.progress,
    }),
    // 🔑 NEW: Force reset turnState on rehydration
    onRehydrateStorage: () => (state) => {
      if (state) {
        console.log('[Persist] Rehydrating, resetting turnState to clean defaults');
        state.turnState = INITIAL_TURN_STATE;
      }
    },
  }
)
```

**Why**: Guarantees clean turnState when loading from localStorage, even if state was somehow corrupted

---

### Change 2: Strengthen `enableTurnSystem()` Reset Logic

**File**: `src/store/gameStore.ts`
**Line**: ~444

**BEFORE:**
```typescript
enableTurnSystem: (config: TurnConfig) => {
  const turnDurationTicks = config.turnDuration
    ? config.turnDuration * 60
    : 0;

  set((state) => ({
    turnState: {
      ...state.turnState, // ← Keeps old values if present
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
```

**AFTER:**
```typescript
enableTurnSystem: (config: TurnConfig) => {
  const turnDurationTicks = config.turnDuration
    ? config.turnDuration * 60
    : 0;

  set((state) => ({
    turnState: {
      // 🔑 EXPLICIT RESET: Don't use spread, set all fields explicitly
      enabled: true,
      mode: config.mode,
      currentTurn: 0,           // ← Always 0
      phase: 'planning',        // ← Always 'planning'
      currentTick: 0,
      turnStartTick: 0,
      turnDurationTicks,
      turnTimeRemaining: 0,
      commandsThisTurn: 0,
      maxCommandsPerTurn: config.maxCommandsPerTurn,
      commandQueue: [],         // ← Always empty
      turnHistory: [],          // ← Always empty
    },
  }));

  console.log('[TurnSystem] Enabled with config (clean reset):', config);
},
```

**Why**: Removes dependency on previous state, guarantees clean initialization

---

### Change 3: Remove Redundant `enableTurnSystem()` Call

**File**: `src/components/Canvas/index.tsx`
**Lines**: 33-46

**BEFORE:**
```typescript
useEffect(() => {
  if (engine && isReady && !engineInitialized.current) {
    setEngine(engine);
    engineInitialized.current = true;

    // If there's already a level loaded, re-apply its turn config
    // This handles page refresh when a level was already active
    if (currentLevelId !== null) {
      const level = LEVELS[currentLevelId];
      if (level?.turnConfig) {
        console.log('[Canvas] Re-applying turn config for level', currentLevelId);
        const { enableTurnSystem } = useGameStore.getState();
        enableTurnSystem(level.turnConfig); // ← REDUNDANT!
      } else {
        console.log('[Canvas] Disabling turn system for level', currentLevelId);
        const { disableTurnSystem } = useGameStore.getState();
        disableTurnSystem();
      }
    }
  }
}, [engine, isReady, setEngine, currentLevelId]);
```

**AFTER:**
```typescript
useEffect(() => {
  if (engine && isReady && !engineInitialized.current) {
    setEngine(engine);
    engineInitialized.current = true;

    // 🔥 REMOVED: Redundant turn config application
    // loadLevel() already handles enableTurnSystem/disableTurnSystem
    // This was causing double-initialization and potential race conditions

    console.log('[Canvas] Engine initialized');
  }
}, [engine, isReady, setEngine]);
```

**Why**:
- `loadLevel()` already calls `enableTurnSystem()` (line 114-123)
- Double call creates race condition
- With Changes 1+2, this is no longer needed

---

### Change 4: Add Defensive Check in `loadLevel()`

**File**: `src/store/gameStore.ts`
**Line**: ~80 (start of loadLevel function)

**BEFORE:**
```typescript
loadLevel: (levelId, level) => {
  const { engine } = get();
  if (!engine) {
    console.error('Engine not initialized');
    return;
  }

  // Clear world
  Matter.Composite.clear(engine.world, false);
  // ...
```

**AFTER:**
```typescript
loadLevel: (levelId, level) => {
  const { engine } = get();
  if (!engine) {
    console.error('Engine not initialized');
    return;
  }

  // 🔑 DEFENSIVE: Force reset turnState BEFORE loading level
  // This guarantees clean state even if persist middleware failed
  console.log('[LoadLevel] Resetting turnState to defaults');
  set({
    turnState: INITIAL_TURN_STATE,
  });

  // Clear world
  Matter.Composite.clear(engine.world, false);
  // ...
```

**Why**:
- Extra safety layer in case persist callback fails
- Guarantees every level load starts with clean turnState
- Low overhead (single state update)

---

## 🧪 Testing Plan

### Test Scenario 1: Fresh Load
```
1. Clear localStorage: localStorage.clear()
2. Reload page (F5)
3. Select Level 6
4. Expected: phase='planning', "START TURN" button visible
5. Click START TURN
6. Expected: Input enabled, can type commands
```

### Test Scenario 2: Mid-Game Refresh
```
1. Load Level 6
2. Click START TURN
3. Type: "add ball at 10, 5"
4. Refresh page (F5)
5. Expected: Returns to menu OR level reloads in 'planning' phase
6. Click START TURN again
7. Expected: Works correctly, no "Turn 1 completed" ghost state
```

### Test Scenario 3: Completed Level Refresh
```
1. Load Level 6
2. Complete the level (win condition met)
3. Refresh page (F5)
4. Select Level 6 again
5. Expected: phase='planning', clean state
```

### Test Scenario 4: Continuous Mode (Levels 0-5)
```
1. Load Level 0
2. Verify Command Editor works
3. Refresh page
4. Reload Level 0
5. Expected: No turn controls, Command Editor visible and working
```

---

## 📝 Implementation Checklist

### Phase 1: Core Fixes
- [ ] Define `INITIAL_TURN_STATE` constant at top of gameStore.ts
- [ ] Add `onRehydrateStorage` callback to persist config
- [ ] Update `turnState` initial value to use constant
- [ ] Strengthen `enableTurnSystem()` (remove spread, explicit fields)
- [ ] Add defensive reset in `loadLevel()`
- [ ] Update console.log messages for clarity

### Phase 2: Cleanup
- [ ] Remove redundant Canvas effect block (lines 33-46)
- [ ] Update Canvas effect dependencies
- [ ] Remove unused imports if any

### Phase 3: Testing
- [ ] Test Scenario 1 (Fresh Load)
- [ ] Test Scenario 2 (Mid-Game Refresh)
- [ ] Test Scenario 3 (Completed Level Refresh)
- [ ] Test Scenario 4 (Continuous Mode)
- [ ] Verify localStorage doesn't contain turnState
- [ ] Check console logs for expected messages

### Phase 4: Documentation
- [ ] Update TURN_SYSTEM_STATUS.md with bug fix notes
- [ ] Add comment in gameStore.ts explaining persist callback
- [ ] Update CLAUDE.md with persistence behavior notes

---

## 🎯 Expected Outcome

**After Fix:**
✅ Clean `turnState` on every level load (phase='planning', currentTurn=0)
✅ No "Turn 1 completed" ghost state
✅ START TURN button always visible in planning phase
✅ Input enabled during your-turn phase
✅ Backward compatible with continuous mode (levels 0-5)
✅ No localStorage corruption

**Risk Level**: LOW
- Changes are localized to state initialization
- No breaking changes to existing APIs
- Easy to revert if issues arise
- Defensive coding (multiple safety layers)

---

## 🚨 Rollback Plan (If Issues Occur)

If the fix causes new problems:

1. **Revert Change 1** (onRehydrateStorage):
   - Remove callback from persist config
   - Keep Changes 2+3

2. **Revert Change 2** (enableTurnSystem):
   - Restore spread operator `...state.turnState`
   - Keep Changes 1+3

3. **Nuclear Option** (Clear all state on refresh):
   ```typescript
   onRehydrateStorage: () => (state) => {
     if (state) {
       // Reset EVERYTHING except progress
       Object.assign(state, {
         ...INITIAL_GAME_STATE,
         progress: state.progress,
       });
     }
   }
   ```

---

## 📚 References

- **Analysis Document**: Agent ac6f636 deep dive
- **Zustand Persist Docs**: https://docs.pmnd.rs/zustand/integrations/persisting-store-data
- **React StrictMode**: https://react.dev/reference/react/StrictMode
- **Related Files**:
  - `src/store/gameStore.ts` (846 lines)
  - `src/components/Canvas/index.tsx` (162 lines)
  - `src/types/turn.ts` (TurnState interface)

---

**Ready to implement?** Confirm and I'll apply all changes with proper testing.
