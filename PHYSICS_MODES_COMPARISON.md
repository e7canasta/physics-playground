# 🎮 Physics Modes: Command Editor vs Turn System

**Visual comparison of the two gameplay modes**

---

## 📊 Mode Comparison Table

| Aspect | Command Editor | Turn System (Worms) |
|--------|----------------|---------------------|
| **Physics during planning** | ❌ OFF | ❌ OFF |
| **Physics during execution** | ✅ ON | ✅ ON |
| **When physics starts** | On RUN button | On START TURN button |
| **When physics stops** | On win/stop | On END TURN |
| **Command execution** | All at once (delayed events) | Realtime (tick-based) |
| **User interaction** | Batch → Execute → Watch | Type → See result → Type again |
| **Gameplay feel** | Strategic planning | Tactical reaction |

---

## 🎬 Mode 1: Command Editor (Batch Execution)

### Timeline Visualization

```
PHASE 1: PLANNING (Physics OFF)
════════════════════════════════════════════════════════
isPlaying = false
Matter.Runner = STOPPED

User actions:
  ┌─────────────────┐
  │ Type command 1  │ → Creates ghost preview
  └─────────────────┘
         ↓
  ┌─────────────────┐
  │ Type command 2  │ → Creates ghost preview
  └─────────────────┘
         ↓
  ┌─────────────────┐
  │ Type command 3  │ → Creates ghost preview
  └─────────────────┘

World state:
  - Level geometry loaded (static)
  - Ghost objects visible (transparent, static)
  - Nothing moves (gravity exists but objects are static)


PHASE 2: EXECUTION (Physics ON)
════════════════════════════════════════════════════════
User clicks RUN button → runSimulation() called

  1. Clear world completely
  2. Re-run level.setup()
  3. Schedule commands in eventQueue:
     - Command 1 → delay 0ms
     - Command 2 → delay 1000ms
     - Command 3 → delay 2000ms
  4. SET isPlaying = true ← PHYSICS STARTS HERE

isPlaying = true
Matter.Runner = RUNNING

Tick 0:
  ┌────────────────────────────────┐
  │ useGameLoop starts             │
  │ Matter.Runner.run() called     │
  │ Physics ACTIVE                 │
  └────────────────────────────────┘
         ↓
  Event queue check: elapsed = 0ms
  → Command 1 executes (delay 0ms)
  → Ball appears and FALLS

Tick 60 (1 second later):
  Event queue check: elapsed = 1000ms
  → Command 2 executes (delay 1000ms)
  → Block appears and FALLS

Tick 120 (2 seconds later):
  Event queue check: elapsed = 2000ms
  → Command 3 executes (delay 2000ms)
  → Another ball appears and FALLS

Tick 180 (3 seconds later):
  Win condition met!
  → endGame() called
  → SET isPlaying = false ← PHYSICS STOPS


PHASE 3: RESULTS (Physics OFF)
════════════════════════════════════════════════════════
isPlaying = false
Matter.Runner = STOPPED

  ┌────────────────────────────────┐
  │ Show score/stars               │
  │ Unlock next level              │
  │ Retry or Continue options      │
  └────────────────────────────────┘
```

**Key Characteristics:**
- **Batch planning**: All commands entered before execution
- **Sequential execution**: Commands run in order with delays
- **No interaction**: Can't adjust mid-execution
- **Like a script**: Write program → Run → See results

---

## ⚔️ Mode 2: Turn System (Worms-Style Realtime)

### Timeline Visualization

```
PHASE 1: PLANNING (Physics OFF)
════════════════════════════════════════════════════════
isPlaying = false
Matter.Runner = STOPPED
turnState.phase = 'planning'

User sees:
  - Level geometry loaded
  - START TURN button available
  - No timer running


PHASE 2: YOUR TURN (Physics ON!)
════════════════════════════════════════════════════════
User clicks START TURN → startTurn() called

  1. SET isPlaying = true ← PHYSICS STARTS IMMEDIATELY
  2. SET turnState.phase = 'your-turn'
  3. Start timer (e.g., 45 seconds)
  4. Reset tick counter

isPlaying = true
Matter.Runner = RUNNING ← Physics active from the start!
turnState.phase = 'your-turn'

Tick 0: (t=0.00s)
  ┌────────────────────────────────┐
  │ Physics ACTIVE                 │
  │ Timer: 45.00s remaining        │
  │ Input: Ready for commands      │
  └────────────────────────────────┘

  Level objects start falling/moving if applicable
  User can see physics in action


Tick 30: (t=0.50s) - User types first command
  ┌────────────────────────────────┐
  │ User: "add ball at center"     │
  └────────────────────────────────┘
         ↓
  submitRealtimeCommand() called:
    1. Create command entry:
       {
         id: 'cmd_001',
         command: 'add ball at center',
         submittedAtTick: 30,
         executeAtTick: 90,  // 30 + 60 (1 sec buffer)
         status: 'pending-api'
       }
    2. Add to commandQueue
    3. API call (async, doesn't block)

  Physics keeps running!
  Timer: 44.50s remaining


Tick 50: (t=0.83s) - API responds
  API call completes:
    1. Parse response
    2. Update command:
       {
         status: 'ready',
         action: { tool: 'add', params: {...} }
       }

  Physics still running!
  Timer: 44.17s remaining


Tick 90: (t=1.50s) - Command executes!
  ┌────────────────────────────────┐
  │ processCommandQueue() called   │
  │ currentTick === executeAtTick  │
  │ → Execute command!             │
  └────────────────────────────────┘
         ↓
  addObjectToWorld() called:
    - Ball appears at center
    - Ball starts FALLING IMMEDIATELY (physics already on!)
    - Status updated to 'executed'

  Physics running! User sees ball fall in real-time!
  Timer: 43.50s remaining


Tick 150: (t=2.50s) - User sees result, decides next move
  User watches ball bounce, roll, etc.
  Decides: "I need another ball!"


Tick 180: (t=3.00s) - User types second command
  ┌────────────────────────────────┐
  │ User: "add heavy ball at top"  │
  └────────────────────────────────┘
         ↓
  submitRealtimeCommand() called:
    1. Create command:
       {
         executeAtTick: 240,  // 180 + 60
         status: 'pending-api'
       }
    2. API call

  First ball still moving! Physics never stopped!
  Timer: 42.00s remaining


Tick 200: (t=3.33s) - API responds
  Command ready


Tick 240: (t=4.00s) - Second command executes
  Heavy ball appears and falls
  Now TWO balls moving simultaneously!
  Physics running continuously!
  Timer: 41.00s remaining


Tick 300: (t=5.00s) - Win condition met!
  Ball reaches goal!
  ┌────────────────────────────────┐
  │ checkPhaseTransitions()        │
  │ winCondition() returns true    │
  │ → Auto-call endTurn()          │
  └────────────────────────────────┘
         ↓
  endTurn() called:
    1. Create turn record
    2. SET isPlaying = false ← PHYSICS STOPS
    3. SET turnState.phase = 'results'


PHASE 3: RESULTS (Physics OFF)
════════════════════════════════════════════════════════
isPlaying = false
Matter.Runner = STOPPED
turnState.phase = 'results'

  ┌────────────────────────────────┐
  │ Show turn summary              │
  │ - Commands used: 2             │
  │ - Time taken: 5.00s            │
  │ - Score/Rank                   │
  │                                │
  │ Options:                       │
  │ - RETRY LEVEL                  │
  │ - NEXT TURN (if multi-turn)    │
  │ - CONTINUE (if won)            │
  └────────────────────────────────┘
```

**Key Characteristics:**
- **Realtime physics**: ON during entire turn
- **Interactive**: See results immediately
- **Reactive**: Can adjust strategy based on what you see
- **Time pressure**: Timer counts down while physics runs
- **Worms-style**: Exactly like the classic game

---

## 🔑 Critical Difference: When Physics Runs

### Command Editor
```
Planning Phase:  [Physics OFF] ────────────────
                              ↑
                            Ghosts added
                            No movement

Execution Phase:             ↓
                 [Physics ON] ────────────────
                              ↑
                            All commands execute
                            Everything moves

Results Phase:               ↓
                 [Physics OFF] ────────────────
```

### Turn System (Worms)
```
Planning Phase:  [Physics OFF] ────────────────
                              ↑
                            Waiting for START

Your Turn Phase:             ↓
                 [Physics ON!!] ───────────────
                              ↑
                     ┌────────┴─────────┐
                     │                  │
                  Add cmd 1          Add cmd 2
                  (executes           (executes
                   in 1 sec)           in 1 sec)
                     │                  │
                  Ball falls         Ball falls
                  WHILE you're       WHILE you're
                  still playing!     still playing!

Results Phase:               ↓
                 [Physics OFF] ─────────────────
```

---

## 💡 Common Confusion Resolved

### ❌ Wrong Mental Model (What User Might Think)

> "Turn System should pause physics when I type a command, wait for API, then execute, then resume physics"

```
START TURN → Physics ON
  ↓
Type command → PAUSE physics → Wait for API → Execute → RESUME physics
                   ❌ NO!
```

### ✅ Correct Mental Model (How It Actually Works)

> "Turn System keeps physics running continuously. Commands schedule execution at future ticks."

```
START TURN → Physics ON (and STAYS ON!)
  ↓
Type command → Queue for tick 60 → Physics keeps running
  ↓                                        ↓
API responds → Mark ready              Tick 20... 30... 40...
  ↓                                        ↓
Tick 60 → Execute! → Object appears    Tick 60!
          ↓
       Object falls immediately (physics never stopped!)
          ↓
Type another command → Queue for tick 120 → Physics keeps running
          ↓                                        ↓
       First object still moving!             Tick 80... 100...
          ↓                                        ↓
       Tick 120 → Second object appears!      Tick 120!
          ↓
       Both objects moving!
```

---

## 🎮 Analogy: Worms Game

**In classic Worms:**
1. Your turn starts
2. **World is active** (wind blows, water moves, objects can fall)
3. You aim your weapon
4. You fire → projectile flies **in real-time**
5. You see explosion, damage
6. **Time still running** (you can do another action)
7. Turn ends (timer or manual)

**In Physics Playground Turn System:**
1. Your turn starts
2. **Physics is active** (gravity, collisions, movement)
3. You type a command
4. Object appears and moves **in real-time**
5. You see bounces, collisions
6. **Time still running** (you can add another object)
7. Turn ends (timer or manual)

**Same pattern!** ⚔️

---

## 🔧 Code Flow Comparison

### Command Editor

```typescript
// User clicks RUN
runSimulation() {
  clearWorld();
  setupLevel();

  // Schedule ALL commands upfront
  plannedActions.forEach(action => {
    eventQueue.push({
      delay: action.delay * 1000,
      action: () => addObjectToWorld(action.params)
    });
  });

  // START physics
  isPlaying = true; // ← Runner starts here
}

// Game loop
gameLoop() {
  const elapsed = performance.now() - startTime;

  // Execute events when time reached
  eventQueue.forEach(event => {
    if (elapsed >= event.delay && !event.executed) {
      event.action(); // Execute
      event.executed = true;
    }
  });
}
```

### Turn System

```typescript
// User clicks START TURN
startTurn() {
  // START physics IMMEDIATELY
  isPlaying = true; // ← Physics ON from the start!
  turnState.phase = 'your-turn';
  turnState.turnStartTick = currentTick;
}

// User types command (during turn, physics already running!)
submitRealtimeCommand("add ball") {
  const cmd = {
    executeAtTick: currentTick + 60, // Schedule for future
    status: 'pending-api'
  };
  commandQueue.push(cmd);

  // API call (async, doesn't block physics)
  apiClient.executeCommand().then(response => {
    cmd.status = 'ready';
    cmd.action = parseResponse(response);
  });
}

// Game loop (runs every frame)
gameLoop() {
  incrementTick(); // currentTick++

  // Check command queue every frame
  processCommandQueue() {
    commandQueue.forEach(cmd => {
      if (cmd.status === 'ready' && currentTick === cmd.executeAtTick) {
        addObjectToWorld(cmd.action.params); // Execute NOW
        cmd.status = 'executed';
      }
    });
  }

  // Physics keeps running throughout!
}
```

---

## ✅ Verification Checklist

### To Test Command Editor Mode:

1. Load any level without `turnConfig`
2. ✅ Physics should be OFF (objects don't fall)
3. Add command: "add ball at center"
4. ✅ Ghost preview appears (transparent, static)
5. Click RUN
6. ✅ Physics starts (ball becomes solid and falls)
7. ✅ Win condition detected
8. ✅ Physics stops

### To Test Turn System Mode:

1. Load Sandbox (Level 99) or any level with `turnConfig`
2. ✅ Physics should be OFF
3. Click START TURN
4. ✅ Physics starts IMMEDIATELY (even with no commands)
5. ✅ Timer counts down
6. Type: "add ball at center"
7. ✅ Command queued (no ghost preview in turn mode!)
8. Wait 1 second
9. ✅ Ball appears and falls IMMEDIATELY
10. Type: "add block at 10, 5"
11. ✅ While first ball is still moving!
12. Wait 1 second
13. ✅ Block appears while ball still moving
14. Click END TURN or wait for timeout
15. ✅ Physics stops
16. ✅ Results shown

---

## 🎯 Summary

**Both modes work correctly!** The key insight:

1. **Command Editor**: Physics OFF → Plan → RUN → Physics ON (batch execute) → Physics OFF
2. **Turn System**: Physics OFF → START TURN → Physics ON (execute commands in realtime) → END TURN → Physics OFF

**The confusion:**
- User might expect physics to pause during command input in Turn System
- **But that would break the Worms-style design!**
- The whole point is physics runs continuously during your turn
- You react to physics in real-time

**Current implementation is correct!** 🎉
