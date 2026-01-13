# 🧪 Sandbox Level - Turn System Lab

**Perfect for testing turn-based realtime commands!**

---

## Quick Start (30 seconds)

1. **Load Sandbox**
   - Go to Level Select menu
   - Click **"Sandbox: Turn System Lab"** (last level, ID 99)
   - Wait for it to load

2. **Verify Turn System Auto-Enabled**

   Open console (F12) and run:
   ```javascript
   printTurnState()
   ```

   Should show:
   ```
   Enabled: true
   Mode: turn-based
   Phase: planning (or your-turn)
   ```

3. **Start Experimenting!**

   ```javascript
   // Start a turn
   startTestTurn()

   // Add some objects
   submitTestCommand("add blue ball at 10, 5")
   submitTestCommand("add red block at 5, 3")
   submitTestCommand("add green ball at 15, 7")

   // Check status
   printTurnState()

   // End turn and watch execution
   endTestTurn()
   ```

---

## Sandbox Features

✅ **Turn-based mode** - Auto-enabled on load
✅ **60-second turns** - Plenty of time to experiment
✅ **UNLIMITED commands** - No command limit!
✅ **30-second simulation** - Long physics time
✅ **Empty room** - Clean slate for testing
✅ **Grid lines** - Visual reference (every 2 grid units)
✅ **Center crosshair** - Blue crosshair at (10, 7.5)
✅ **Boundaries** - Floor + walls to contain objects

---

## What You'll See

### Grid Layout
```
    0   2   4   6   8  10  12  14  16  18  20
  ┌─────────────────────────────────────────┐ 0
  │     │   │   │   │ ║ │   │   │   │      │
  │─────────────────────══─────────────────│ 2
  │     │   │   │   │ ║ │   │   │   │      │
  │─────────────────────══─────────────────│ 4
  │     │   │   │   │ ║ │   │   │   │      │
  │─────────────────────══─────────────────│ 6
  │     │   │   │   │ ║ │   │   │   │      │
  │════════════════════════════════════════│ 7.5 ← Center
  │     │   │   │   │ ║ │   │   │   │      │
  │─────────────────────══─────────────────│ 10
  │     │   │   │   │ ║ │   │   │   │      │
  │─────────────────────══─────────────────│ 12
  │     │   │   │   │ ║ │   │   │   │      │
  └─────────────────────────────────────────┘ 15
         Center X: 10  ║
                       ↓
```

- Gray lines: Grid every 2 units
- Blue lines: Center crosshair (x=10, y=7.5)

---

## Example Commands

### Basic Objects
```javascript
submitTestCommand("add ball at 10, 5")
submitTestCommand("add block at center")
submitTestCommand("add red ball at 5, 10")
submitTestCommand("add blue block at 15, 3")
```

### With Properties
```javascript
submitTestCommand("add heavy ball at 10, 2")
submitTestCommand("add bouncy block at 8, 5")
submitTestCommand("add static line at 10, 8")
```

### With Delays
```javascript
submitTestCommand("add ball at 10, 2 after 1 second")
submitTestCommand("add heavy block at 5, 5 after 2 seconds")
```

### Multiple in Sequence
```javascript
// Create a cascade
submitTestCommand("add heavy ball at 5, 2 after 0.5 seconds")
submitTestCommand("add heavy ball at 10, 2 after 1 second")
submitTestCommand("add heavy ball at 15, 2 after 1.5 seconds")
```

---

## Workflow Examples

### Example 1: Simple Test
```javascript
// 1. Start turn
startTestTurn()

// 2. Add object
submitTestCommand("add ball at center")

// 3. Wait ~1-2 seconds (API + execution buffer)

// 4. Check queue
printTurnState()
// Should see: [executed] "add ball at center"

// 5. End turn
endTestTurn()

// Watch ball appear and fall!
```

### Example 2: Multiple Objects
```javascript
startTestTurn()

// Add several objects at once
submitTestCommand("add red ball at 5, 3")
submitTestCommand("add blue ball at 10, 3")
submitTestCommand("add green ball at 15, 3")

// All execute at same tick (60)
endTestTurn()

// Watch all 3 balls appear simultaneously!
```

### Example 3: Chain Reaction
```javascript
startTestTurn()

// Set up domino effect
submitTestCommand("add static line at 5, 5")
submitTestCommand("add static line at 10, 7")
submitTestCommand("add static line at 15, 9")
submitTestCommand("add heavy ball at 2, 2 after 0.5 seconds")

endTestTurn()

// Watch ball bounce down the "stairs"
```

### Example 4: Stress Test
```javascript
startTestTurn()

// Add LOTS of objects (no limit!)
for (let i = 0; i < 20; i++) {
  submitTestCommand(`add ball at ${5 + Math.random() * 10}, 2`)
}

printTurnState()
// Should show 20 commands in queue!

endTestTurn()

// Watch chaos!
```

---

## Debugging Commands

### Check Turn State
```javascript
printTurnState()
```

Shows:
- Enabled status
- Current phase
- Current tick
- Commands in queue
- Command statuses (pending-api → ready → executed)

### Check Performance
```javascript
printPerf()
```

Shows frame timing budget.

### Check Level Config
```javascript
window.levels[99]  // Sandbox config
window.levels[99].turnConfig
window.levels[99].scoring
```

### Manual Control
```javascript
// If turn system doesn't auto-start:
startTestTurn()

// If you want to reset:
disableTestTurnSystem()
enableTestTurnSystem(60)
startTestTurn()
```

---

## Expected Behavior

### Turn Flow
1. **Load Sandbox** → Phase: `planning`
2. **startTestTurn()** → Phase: `your-turn`, Timer starts (60s)
3. **submitTestCommand()** → Command queued, status: `pending-api`
4. **~1 second later** → Status: `ready`, executeAtTick set
5. **endTestTurn()** → Phase: `simulating`
6. **At tick 60** → Objects appear in world
7. **Physics runs** → Objects fall, bounce, interact
8. **Auto-win** → Results modal (Golf scoring)

### UI Elements (when turn active)
- **Top-left**: Phase indicator ("YOUR TURN")
- **Top-left**: Turn timer (60s countdown)
- **Top-left**: Command counter (e.g., "3 / ∞")
- **Top-right**: Scoring HUD (Command Efficiency)

---

## Common Issues

### Issue: Turn system not enabled
```javascript
// Check status
const store = useGameStore.getState();
console.log('Enabled:', store.turnState.enabled);

// If false, enable manually
enableTestTurnSystem(60)
```

### Issue: Commands not executing
```javascript
// Check queue
printTurnState()

// Look for status:
// - 'pending-api': Waiting for API response
// - 'ready': Scheduled for execution
// - 'executed': Already executed
// - 'failed': API error (check console)
```

### Issue: Objects appear but fall through floor
This is normal! Floor exists but gravity is strong. Try:
```javascript
submitTestCommand("add static block at 10, 10")
// Static blocks don't fall
```

### Issue: Can't see grid lines
Grid lines are subtle (gray, semi-transparent). Look for faint vertical/horizontal lines every 2 units.

---

## Advanced: API Latency Testing

Test how the system handles API delays:

```javascript
startTestTurn()

// Submit multiple commands rapidly
submitTestCommand("add ball at 5, 5")
submitTestCommand("add ball at 10, 5")
submitTestCommand("add ball at 15, 5")

// Immediately check queue
printTurnState()
// All should be 'pending-api' initially

// Wait 2 seconds, check again
setTimeout(() => printTurnState(), 2000)
// All should be 'ready' or 'executed'
```

---

## Tips

1. **Use printTurnState() frequently** - It's your best debugging tool
2. **Commands execute at tick 60** - That's ~1 second after submission
3. **No command limit** - Experiment freely!
4. **Grid coordinates**: (0,0) = top-left, (20,15) = bottom-right
5. **Center point**: (10, 7.5) - marked with blue crosshair
6. **Auto-win**: Goal covers entire bottom, so you'll always "win" eventually

---

## Next Steps

After testing in Sandbox:

1. **Try Level 6** (Catapult) - Real turn-based level
2. **Try Level 7** (Newton's Cradle) - Strict 3-command limit
3. **Compare with Level 0-5** - Continuous mode (no turn system)

---

## Success Criteria

**Sandbox works if**:
- ✅ Turn system auto-enables
- ✅ Timer counts down from 60s
- ✅ Commands queue correctly
- ✅ Objects appear at tick 60
- ✅ Multiple objects execute in order
- ✅ No crashes or errors

**You understand the system if**:
- ✅ Can explain: pending-api → ready → executed flow
- ✅ Understand tick-based execution (60 ticks = 1 second)
- ✅ Can predict when objects will appear
- ✅ Know difference between turn-based and continuous modes

---

Enjoy experimenting! 🎉
