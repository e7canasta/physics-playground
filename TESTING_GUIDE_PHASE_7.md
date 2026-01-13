# Phase 7: Turn System Testing Guide

**Goal**: Verify all turn system features work correctly

---

## Test 1: Continuous Mode (Levels 0-5) - Backward Compatibility

**Expected**: Turn system should NOT activate automatically. Legacy gameplay should work.

### Steps:

1. **Load Level 0 (Tutorial)**
   ```
   - Select Level 0 from menu
   - Should load normally
   ```

2. **Verify turn system is DISABLED**

   In browser console:
   ```javascript
   const store = useGameStore.getState();
   console.log('Turn enabled:', store.turnState.enabled);
   // Expected: false
   ```

3. **Add objects normally (legacy flow)**
   ```
   - Type: "add a ball at center"
   - Press "Execute Command"
   - Should appear as ghost (semi-transparent)
   - Press RUN
   - Ball should become real and simulation runs
   ```

4. **Check scoring display**
   ```
   - Top-right should show "Command Efficiency: 1 / Par 0"
   - After winning: Results modal shows Golf scoring
   - Rank should be displayed (S/A/B/C/D/F)
   ```

**✅ Pass Criteria**:
- Turn system stays disabled
- Objects appear as ghosts
- RUN button works normally
- Scoring shows Golf mode
- No turn timer appears

---

## Test 2: Turn-Based Mode - Manual Activation

**Goal**: Test turn system manually with console commands

### Steps:

1. **Load any level (e.g., Level 1)**

2. **Enable turn system via console**
   ```javascript
   enableTestTurnSystem(45)  // 45-second turns
   ```

3. **Verify turn system activated**
   ```javascript
   printTurnState()
   // Should show: enabled: true, phase: 'planning'
   ```

4. **Start a turn**
   ```javascript
   startTestTurn()
   ```

5. **Check UI elements appear**
   ```
   - Top-left: Phase indicator shows "YOUR TURN"
   - Top-left: Turn timer shows "45s" (counting down)
   - Top-left: Command counter shows "0 / 5"
   ```

6. **Submit a realtime command**
   ```javascript
   submitTestCommand("add ball at center")
   ```

7. **Watch command queue**
   ```javascript
   printTurnState()
   // commandQueue should show 1 command with status: 'pending-api'
   ```

8. **Wait ~1 second for API response**
   ```
   - Command status should change to 'ready'
   - Command should have executeAtTick set
   ```

9. **Wait for execution**
   ```
   - After another ~1 second (60 ticks), object appears in world
   - Command status becomes 'executed'
   ```

10. **End turn manually**
    ```javascript
    endTurn()
    ```

11. **Check phase transition**
    ```
    - Phase should change to 'simulating'
    - Physics should continue running
    - Turn timer should disappear
    ```

**✅ Pass Criteria**:
- Turn system enables
- UI components appear
- Commands execute at exact ticks
- Phase transitions work
- Tick counter increments

---

## Test 3: Turn-Based Level 6 (Catapult)

**Goal**: Test first turn-based level with Chess scoring

### Steps:

1. **Load Level 6** from menu

2. **Check auto-enable**

   Console:
   ```javascript
   const store = useGameStore.getState();
   console.log('Turn enabled:', store.turnState.enabled);
   console.log('Mode:', store.turnState.mode);
   console.log('Turn duration:', store.turnState.turnDurationTicks / 60, 'seconds');
   ```

   **Expected**:
   - enabled: `true` (auto-enabled by level config!)
   - mode: `'turn-based'`
   - duration: `45` seconds

3. **Start turn**
   ```javascript
   startTestTurn()
   ```

4. **Check UI**
   ```
   - Turn timer: 45s countdown
   - Command counter: 0 / 5
   - Phase: YOUR TURN
   - Scoring HUD: Shows "Time Efficiency" (Chess mode)
   ```

5. **Submit the solution**

   Via console (simulating realtime commands):
   ```javascript
   submitTestCommand("add heavy ball at 14, 1, delayed by 2 seconds")
   ```

6. **Watch execution**
   ```
   - Command goes: pending-api → ready → executed
   - Object appears at scheduled tick
   - Ball launches via catapult
   ```

7. **Complete level**
   ```
   - Ball reaches goal
   - Results modal shows Chess scoring
   - Time efficiency percentage displayed
   - Rank displayed (S/A/B/C based on time)
   ```

**✅ Pass Criteria**:
- Turn system auto-enables
- Chess mode UI appears
- 45-second timer works
- Max 5 commands limit enforced
- Chess scoring calculated correctly

---

## Test 4: Realtime Commands During Simulation

**Goal**: Test `allowRealtimeCommands` in continuous mode

**NOTE**: This feature is configured but NOT fully integrated yet. Continuous mode levels allow commands before RUN, but not during simulation.

### Current Behavior:
```
Levels 0-5: allowRealtimeCommands: true
- Can add commands BEFORE pressing RUN
- Commands become ghosts
- Press RUN to execute
```

### Future Enhancement (Phase 7+):
```
- Add commands DURING simulation
- Commands execute immediately (no ghosts)
- Useful for dynamic gameplay
```

**Skip this test for now** - marked as future work.

---

## Test 5: Speedrun Mode (Level 5)

**Goal**: Test time-weighted scoring

### Steps:

1. **Load Level 5 (Timing is Key)**

2. **Check scoring config**
   ```javascript
   const level = window.levels[5];
   console.log('Scoring mode:', level.scoring.mode);
   console.log('Par:', level.scoring.par);
   console.log('Time par:', level.scoring.timePar);
   console.log('Weights:', level.scoring.weights);
   ```

   **Expected**:
   - mode: `'speedrun'`
   - par: `1`
   - timePar: `10` seconds
   - weights: `{ commandWeight: 0.6, timeWeight: 0.4 }`

3. **Play level quickly**
   ```
   - Add optimal command: "add heavy ball in top left after 1 second"
   - Press RUN immediately
   - Complete in ~8 seconds (faster than timePar)
   ```

4. **Check results**
   ```
   - Scoring HUD shows both metrics:
     * Command Efficiency: 1/1 (par)
     * Time Efficiency: ~125% (faster than par)
   - Final score reflects 60% commands + 40% time
   - Rank should be high (A or S)
   ```

5. **Play level slowly**
   ```
   - Add same command
   - Wait 15 seconds before pressing RUN
   - Complete in ~20 seconds (slower than timePar)
   ```

6. **Check results**
   ```
   - Command Efficiency: still 1/1 (par)
   - Time Efficiency: ~50% (slower)
   - Lower final score
   - Rank should be lower (B or C)
   ```

**✅ Pass Criteria**:
- Speedrun mode detected
- Both command and time count
- Faster completion = better score
- Weights properly applied (60/40)

---

## Test 6: Level 7 (Newton's Cradle) - Advanced Turn-Based

**Goal**: Test strict command limit + Speedrun scoring

### Steps:

1. **Load Level 7**

2. **Verify config**
   ```javascript
   const level = window.levels[7];
   console.log('Turn duration:', level.turnConfig.turnDuration);
   console.log('Max commands:', level.turnConfig.maxCommandsPerTurn);
   console.log('Scoring:', level.scoring.mode);
   ```

   **Expected**:
   - turnDuration: `60` seconds
   - maxCommandsPerTurn: `3` (strict!)
   - scoring: `'speedrun'`

3. **Start turn**
   ```javascript
   startTestTurn()
   ```

4. **Try to exceed command limit**
   ```javascript
   submitTestCommand("add heavy ball at 5, 2")  // Command 1
   submitTestCommand("add heavy ball at 15, 2") // Command 2
   submitTestCommand("add heavy ball at 10, 5") // Command 3
   submitTestCommand("add heavy ball at 8, 3")  // Command 4 - SHOULD BLOCK
   ```

5. **Verify limit enforcement**
   ```javascript
   printTurnState()
   // commandQueue should only have 3 commands
   // 4th command should be rejected or show error
   ```

6. **Complete level**
   ```
   - Wait for commands to execute
   - Chain reaction should start
   - Ball reaches goal
   - Results show Speedrun scoring (50/50 weights)
   ```

**✅ Pass Criteria**:
- 60-second timer
- Max 3 commands enforced
- 4th command blocked
- Speedrun scoring with balanced weights

---

## Test 7: Turn Timer Timeout

**Goal**: Test automatic turn end when timer expires

### Steps:

1. **Enable turn system**
   ```javascript
   enableTestTurnSystem(10)  // Short 10-second turns
   ```

2. **Start turn**
   ```javascript
   startTestTurn()
   ```

3. **Submit a command**
   ```javascript
   submitTestCommand("add ball at center")
   ```

4. **Wait for timer to expire**
   ```
   - Watch timer count down: 10, 9, 8, ...
   - At 0, turn should auto-end
   - Phase should change to 'simulating'
   ```

5. **Check command execution**
   ```
   - Pending commands should still execute
   - Simulation continues
   ```

**✅ Pass Criteria**:
- Timer counts down correctly
- Turn auto-ends at 0
- Phase transitions to 'simulating'
- Queued commands still execute

---

## Test 8: Command Queue Determinism

**Goal**: Verify commands execute at exact ticks

### Steps:

1. **Enable turn system**
   ```javascript
   enableTestTurnSystem(45)
   startTestTurn()
   ```

2. **Submit multiple commands rapidly**
   ```javascript
   const tick1 = useGameStore.getState().turnState.currentTick;
   submitTestCommand("add ball at 3, 3");

   // Wait 0.5 seconds
   setTimeout(() => {
     const tick2 = useGameStore.getState().turnState.currentTick;
     submitTestCommand("add ball at 7, 3");

     setTimeout(() => {
       const tick3 = useGameStore.getState().turnState.currentTick;
       submitTestCommand("add ball at 11, 3");
     }, 500);
   }, 500);
   ```

3. **Check scheduled ticks**
   ```javascript
   // After all submitted
   const queue = useGameStore.getState().turnState.commandQueue;
   queue.forEach(cmd => {
     console.log(`Command: ${cmd.command}`);
     console.log(`  Submitted at tick: ${cmd.submittedAtTick}`);
     console.log(`  Execute at tick: ${cmd.executeAtTick}`);
     console.log(`  Delta: ${cmd.executeAtTick - cmd.submittedAtTick} ticks`);
   });
   ```

4. **Verify execution**
   ```
   - Each command should execute exactly 60 ticks after submission
   - Order should be preserved (FIFO)
   - Timing should be deterministic (same ticks in replay)
   ```

**✅ Pass Criteria**:
- executeAtTick = submittedAtTick + 60
- FIFO order maintained
- Exact tick execution (no drift)

---

## Test 9: Phase State Machine

**Goal**: Test all phase transitions

### Phase Flow:
```
planning → your-turn → simulating → results
```

### Steps:

1. **Load level and enable turn system**
   ```javascript
   enableTestTurnSystem(30)
   ```

2. **Verify initial phase**
   ```javascript
   console.log(useGameStore.getState().turnState.phase);
   // Expected: 'planning'
   ```

3. **Start turn**
   ```javascript
   startTestTurn()
   console.log(useGameStore.getState().turnState.phase);
   // Expected: 'your-turn'
   ```

4. **Submit command and end turn**
   ```javascript
   submitTestCommand("add ball at center")
   endTurn()
   console.log(useGameStore.getState().turnState.phase);
   // Expected: 'simulating'
   ```

5. **Wait for win**
   ```
   - Complete level
   - Phase should change to 'results'
   ```

6. **Continue to next turn**
   ```javascript
   continueTestTurn()
   console.log(useGameStore.getState().turnState.phase);
   // Expected: 'your-turn' (new turn started)
   ```

**✅ Pass Criteria**:
- All 4 phases accessible
- Transitions happen at correct times
- State machine validates transitions

---

## Dev Console Commands Reference

Quick reference for testing:

```javascript
// Enable/disable turn system
enableTestTurnSystem(45)        // Enable with 45s turns
disableTestTurnSystem()         // Disable

// Turn control
startTestTurn()                 // Start turn
endTurn()                       // End turn manually
continueTestTurn()              // Continue to next turn

// Command submission
submitTestCommand("add ball at center")  // Submit during turn

// State inspection
printTurnState()                // Full turn state
printAnalytics()                // Analytics summary
printPerf()                     // Performance report

// Level inspection
window.levels                   // All levels array
window.levels[6].turnConfig     // Level 6 config
window.levels[6].scoring        // Level 6 scoring
getLevelSource()                // 'typescript' or 'json'
```

---

## Expected Issues (Known Limitations)

1. **Realtime commands during simulation**: Not yet implemented for continuous mode
2. **Turn system doesn't auto-enable**: Must use console commands OR load turn-based level (6-7)
3. **CommandEditor doesn't show turn UI**: Turn timer/counter only visible when level has turnConfig
4. **No "Start Turn" button**: Must use console (UI integration pending)

These are acceptable for Phase 7 - can be addressed in Phase 8 (Polish).

---

## Success Metrics

**Phase 7 Complete When**:

- ✅ Continuous mode works (levels 0-5)
- ✅ Turn-based mode works (level 6-7)
- ✅ Tick-based execution is deterministic
- ✅ Command queue processes correctly
- ✅ All 4 phases transition properly
- ✅ Golf/Chess/Speedrun scoring works
- ✅ Timer countdown works
- ✅ Command limit enforcement works
- ✅ Performance stays < 16.67ms per frame

---

## Next Steps After Testing

1. Document any bugs found
2. Create issues list for Phase 8 (Polish)
3. Update TURN_SYSTEM_STATUS.md to 100%
4. Update CLAUDE.md with testing notes
5. Celebrate! 🎉
