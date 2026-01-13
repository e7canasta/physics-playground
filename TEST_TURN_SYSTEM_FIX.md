# 🧪 Turn System Bug Fix - Testing Guide

**Date**: 2026-01-13
**Status**: ✅ Changes Implemented

---

## ✅ Changes Applied

### 1. Added `INITIAL_TURN_STATE` Constant
- **File**: `src/store/gameStore.ts`
- **Lines**: 28-45 (before store creation)
- **Purpose**: Centralized turn state defaults for consistent initialization

### 2. Added `onRehydrateStorage` Callback
- **File**: `src/store/gameStore.ts`
- **Lines**: 844-851 (persist config)
- **Purpose**: Forces clean turnState when loading from localStorage

### 3. Strengthened `enableTurnSystem()` Reset
- **File**: `src/store/gameStore.ts`
- **Lines**: 462-484
- **Changes**:
  - Removed spread operator `...state.turnState`
  - All fields set explicitly
  - No state contamination possible

### 4. Removed Redundant Canvas Effect
- **File**: `src/components/Canvas/index.tsx`
- **Lines**: 33-38
- **Removed**: Double `enableTurnSystem()` call
- **Reason**: Eliminated race condition

### 5. Added Defensive Reset in `loadLevel()`
- **File**: `src/store/gameStore.ts`
- **Lines**: 93-97
- **Purpose**: Extra safety layer before level setup

---

## 🧪 Testing Checklist

### ✅ Scenario 1: Fresh Load (No localStorage)

**Steps:**
```javascript
// 1. Open browser console
localStorage.clear()
location.reload()

// 2. Select Level 6
// Expected: TurnToolbar shows "📋 Planning"

// 3. Check turn state
printTurnState()
// Expected output:
{
  enabled: true,
  phase: 'planning',  ← Should be 'planning'
  currentTurn: 0,     ← Should be 0
  commandQueue: [],   ← Should be empty
  turnHistory: []     ← Should be empty
}

// 4. Click START TURN button
// Expected:
//   - Phase changes to '⏱️ Your Turn'
//   - Input field enables
//   - Timer starts counting down

// 5. Type a command
add ball at 10, 5

// 6. Submit (press Enter or click button)
// Expected:
//   - Command appears in history with "⏳ PENDING-API" status
//   - After ~1 second, status changes to "⏰ READY"
//   - After another second, status changes to "✅ EXECUTED"
//   - Ball appears and falls in real-time
```

**Expected Result**: ✅ PASS - All steps work correctly

---

### ✅ Scenario 2: Page Refresh Mid-Game

**Steps:**
```javascript
// 1. Start fresh
localStorage.clear()
location.reload()

// 2. Load Level 6
// 3. Click START TURN
// 4. Type and submit: "add ball at 10, 5"
// 5. Wait for ball to appear
// 6. Immediately refresh page (F5 or Ctrl+R)

// 7. Page reloads
// Expected behavior: Either
//   A) Returns to menu (currentView = 'menu'), OR
//   B) Reloads Level 6 in clean 'planning' state

// 8. If at menu, select Level 6 again
// 9. Check turn state
printTurnState()

// Expected output:
{
  enabled: true,
  phase: 'planning',  ← NOT 'results'!
  currentTurn: 0,     ← NOT 1!
  commandQueue: [],
  turnHistory: []
}

// 10. Click START TURN
// Expected: Works correctly, no "Turn 1 completed" bug
```

**Expected Result**: ✅ PASS - No corrupted state

---

### ✅ Scenario 3: Completed Level Refresh

**Steps:**
```javascript
// 1. Load Level 6
// 2. Complete the level (make ball reach goal)
// Expected: Level completes, shows results

// 3. Refresh page (F5)

// 4. Select Level 6 again
// 5. Check turn state
printTurnState()

// Expected:
{
  enabled: true,
  phase: 'planning',  ← Clean state
  currentTurn: 0,
  commandQueue: [],
  turnHistory: []
}

// 6. Click START TURN
// Expected: Works correctly
```

**Expected Result**: ✅ PASS - Clean state after completion

---

### ✅ Scenario 4: Continuous Mode (Levels 0-5)

**Steps:**
```javascript
// 1. Clear and reload
localStorage.clear()
location.reload()

// 2. Select Level 0 (Tutorial)
// Expected:
//   - Command Editor visible
//   - NO turn controls
//   - Classic mode active

// 3. Add a command (classic way)
add ball at center

// 4. Check planned actions
window.useGameStore.getState().plannedActions
// Expected: 1 action with ghost preview

// 5. Click RUN
// Expected: Physics starts, command executes

// 6. Refresh page (F5)
// 7. Reload Level 0
// Expected: Classic mode still works
```

**Expected Result**: ✅ PASS - Backward compatible

---

### ✅ Scenario 5: localStorage Corruption Simulation

**Steps:**
```javascript
// 1. Manually corrupt localStorage
localStorage.setItem('functiongemma-save-v1', JSON.stringify({
  state: {
    progress: { unlockedIndex: 7, stars: {}, scores: {}, ranks: {} },
    turnState: {
      enabled: true,
      phase: 'results',    // ← Corrupt!
      currentTurn: 5,      // ← Corrupt!
      commandQueue: [],
      turnHistory: [
        { turnNumber: 1, result: 'continue' },
        { turnNumber: 2, result: 'continue' },
      ]
    }
  },
  version: 0
}))

// 2. Reload page
location.reload()

// 3. Check if onRehydrateStorage fixed it
printTurnState()

// Expected output:
{
  enabled: false,      ← Reset by onRehydrateStorage!
  phase: 'planning',   ← Fixed!
  currentTurn: 0,      ← Fixed!
  commandQueue: [],
  turnHistory: []      ← Fixed!
}

// 4. Load Level 6
// 5. Check turn state again
printTurnState()

// Expected: Clean state (enabled=true, phase='planning', currentTurn=0)
```

**Expected Result**: ✅ PASS - Corruption automatically fixed

---

## 🔍 Console Logs to Watch For

### Good Logs (Success):
```
[Persist] Rehydrating state, resetting turnState to clean defaults
[LoadLevel] Resetting turnState to clean defaults
[TurnSystem] Enabled with clean reset, config: {...}
[Canvas] Engine initialized
[TurnSystem] Turn 1 started at tick 0 (physics ACTIVE)
```

### Bad Logs (Bug Not Fixed):
```
❌ [TurnSystem] Cannot start turn from phase "results"
❌ Phase: results, currentTurn: 1 (on fresh load)
❌ [TurnToolbar] Detected corrupted state
```

---

## 🐛 If Bug Still Occurs

### Debugging Steps:

1. **Check localStorage contents:**
```javascript
JSON.parse(localStorage.getItem('functiongemma-save-v1'))
```
- Verify it only contains `progress`, NOT `turnState`

2. **Check onRehydrateStorage ran:**
- Look for console log: `[Persist] Rehydrating state...`
- If missing, callback didn't run

3. **Check enableTurnSystem:**
```javascript
// Add temporary logging
const config = { mode: 'turn-based', turnDuration: 45 };
useGameStore.getState().enableTurnSystem(config);
printTurnState();
// Should show clean state
```

4. **Nuclear option (if all else fails):**
```javascript
// Force clean state manually
useGameStore.setState({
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
  }
});
```

---

## 📊 Success Criteria

**All tests MUST pass:**
- ✅ Scenario 1: Fresh load works
- ✅ Scenario 2: Page refresh doesn't corrupt state
- ✅ Scenario 3: Completed level can be replayed
- ✅ Scenario 4: Continuous mode still works
- ✅ Scenario 5: Corruption is auto-fixed

**UI Behavior:**
- ✅ TurnToolbar shows "📋 Planning" on load
- ✅ "START TURN" button visible and clickable
- ✅ Input field enables during 'your-turn' phase
- ✅ Commands execute in real-time
- ✅ Timer counts down during turn
- ✅ No "Turn 1 completed" ghost state

**State Integrity:**
- ✅ `phase` always starts at 'planning'
- ✅ `currentTurn` always starts at 0
- ✅ `commandQueue` always starts empty
- ✅ `turnHistory` always starts empty

---

## 🎯 Quick Test Commands

```javascript
// Clear everything and start fresh
localStorage.clear();
location.reload();

// Load Level 6 (turn-based)
// (Use UI to select level)

// Check state
printTurnState();

// Expected output (GOOD):
{
  enabled: true,
  mode: "turn-based",
  phase: "planning",      // ← GOOD!
  currentTurn: 0,         // ← GOOD!
  currentTick: 0,
  commandQueue: [],       // ← GOOD!
  turnHistory: []         // ← GOOD!
}

// Bad output (BUG):
{
  enabled: true,
  phase: "results",       // ← BAD!
  currentTurn: 1,         // ← BAD!
  turnHistory: [...]      // ← BAD!
}
```

---

## 📝 Report Template

If bug persists, copy this and report:

```
Bug Report: Turn System State Corruption

Environment:
- Browser: [Chrome/Firefox/Safari]
- Version: [version number]
- OS: [Windows/Mac/Linux]

Steps to Reproduce:
1. [Step 1]
2. [Step 2]
3. ...

Expected Behavior:
[What should happen]

Actual Behavior:
[What actually happens]

Console Logs:
[Copy relevant console output]

turnState Dump:
[Copy output of printTurnState()]

localStorage Contents:
[Copy output of JSON.parse(localStorage.getItem('functiongemma-save-v1'))]

Screenshots:
[Attach screenshots if applicable]
```

---

## ✅ Fix Verification

**After testing, the bug should be COMPLETELY FIXED:**
- No "Turn 1 completed" on fresh load
- No disabled controls on level load
- Clean state after page refresh
- Continuous mode still works
- All scenarios pass

**If ALL tests pass → BUG FIXED! 🎉**
