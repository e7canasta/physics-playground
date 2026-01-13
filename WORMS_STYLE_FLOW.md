# 🪱 Worms-Style Realtime Gameplay

**Cambio arquitectural**: Física activa DURANTE tu turno (no después)

---

## 🎯 Nuevo Flujo (Worms-Style)

### Antes (Command Editor Style)
```
Planning → Add commands → RUN → Physics starts → Everything executes → Results
```
❌ Problema: Física solo corre DESPUÉS de planear

### Ahora (Worms-Style)
```
START TURN → Physics ALREADY running → Add command → Executes in 1s → See result → Add another → Timer runs → END/Timeout → Results
```
✅ Solución: Física corre DURANTE tu turno, puedes reaccionar en tiempo real

---

## 🔄 Phase Flow Comparison

### Old Flow
```
planning → your-turn (commands queued) → simulating (physics runs) → results
          ↑ No physics                    ↑ Physics here
```

### New Flow (Worms-Style)
```
planning → your-turn (PHYSICS ON!) → results
          ↑ Physics already running  ↑ Direct transition
```

**No more "simulating" phase** - physics was already running!

---

## 📝 What Changed in Code

### 1. `startTurn()` Now Activates Physics
```typescript
startTurn: () => {
  set((state) => ({
    // NEW: Activate physics immediately!
    isPlaying: true,
    startTime: performance.now(),

    turnState: {
      ...state.turnState,
      phase: 'your-turn',
      // ...
    },
  }));
}
```

### 2. `endTurn()` Stops Physics Directly
```typescript
endTurn: () => {
  // Check win condition NOW (not later)
  const hasWon = winCondition ? winCondition() : false;

  set((state) => ({
    // Stop physics
    isPlaying: false,
    isFinished: hasWon,

    turnState: {
      ...state.turnState,
      phase: 'results', // Direct to results (no "simulating")
    },
  }));
}
```

### 3. Win Detection During Turn
```typescript
checkPhaseTransitions: () => {
  switch (turnState.phase) {
    case 'your-turn': {
      // Check for win WHILE playing!
      if (winCondition && winCondition()) {
        console.log('Won during turn!');
        endTurn(); // Auto-end on win
      }
      break;
    }
  }
}
```

---

## 🎮 User Experience

### Old Experience
1. Click START TURN
2. Input unlocks, but nothing moves
3. Type: "add ball at center"
4. Ball appears as preview (ghost)
5. Click END TURN
6. **NOW physics starts**
7. Ball becomes real and falls
8. Level completes

❌ Problem: Can't see results until you end turn

### New Experience (Worms-Style)
1. Click START TURN
2. **Physics immediately active**
3. Timer starts counting down
4. Type: "add ball at center"
5. Wait 1 second (API buffer)
6. **Ball appears and IMMEDIATELY falls**
7. See it bounce, roll, etc.
8. Decide: "Need another ball!"
9. Type: "add ball at 5, 5"
10. That ball also appears and falls
11. Timer expires OR click END TURN
12. Results

✅ Benefit: Interactive! You see consequences and can react

---

## ⏱️ Timer Behavior

### Old
- Timer counted but physics was frozen
- Timer was just for UI countdown

### New (Worms-Style)
- Timer counts while physics runs
- You're racing against time while watching simulation
- Like Worms: "I have 30 seconds to make my moves"

---

## 🎯 When Does Turn End?

### 3 Ways to End Turn

1. **Timer Expires** (Auto)
   ```
   Timer reaches 0 → Auto-calls endTurn()
   ```

2. **Manual End** (User)
   ```
   User clicks "END TURN" button → endTurn()
   ```

3. **Win Condition** (Auto)
   ```
   Ball reaches goal → Auto-calls endTurn()
   ```

All 3 ways:
- Stop physics immediately
- Transition to "results" phase
- Show score/rank

---

## 🔧 Command Execution

### Timeline Example

```
Tick 0: User clicks START TURN
        → isPlaying = true
        → Physics starts

Tick 10: User types "add ball at center"
         → Command queued as "pending-api"
         → executeAtTick = 70 (10 + 60 buffer)

Tick 15: API responds
         → Command status = "ready"
         → Still scheduled for tick 70

Tick 70: Command executes!
         → Ball appears in world
         → Ball starts falling immediately
         → Physics already running!

Tick 150: Ball reaches goal
          → winCondition() = true
          → Auto endTurn()
          → Show results
```

**Key**: Physics runs continuously from tick 0 to tick 150

---

## 🆚 Comparison Table

| Aspect | Old (Planning) | New (Worms-Style) |
|--------|----------------|-------------------|
| Physics during turn | ❌ No | ✅ Yes |
| See results in real-time | ❌ No | ✅ Yes |
| Can react to events | ❌ No | ✅ Yes |
| Simulating phase | ✅ Yes | ❌ No (not needed) |
| Win detection | After turn | During turn |
| Timer purpose | UI only | Real constraint |
| Gameplay feel | Strategic planning | Tactical reaction |

---

## 🎯 Perfect For

**Worms-Style Turn-Based**:
- ✅ See physics in real-time
- ✅ Adjust strategy mid-turn
- ✅ Time pressure gameplay
- ✅ Sandbox experimentation

**Still Supports Legacy**:
- Levels without `turnConfig` use old Command Editor
- Backward compatible

---

## 🧪 Testing the New Flow

### Test in Sandbox

1. **Load Sandbox** (Level 99)
2. **Click START TURN**
   - ✅ Physics immediately active (objects fall if added)
   - ✅ Timer counts down
   - ✅ Input active

3. **Add first ball**
   ```
   add ball at 10, 3
   ```
   - ✅ Appears in ~1 second
   - ✅ Falls immediately
   - ✅ Can keep typing!

4. **Add second ball while first is falling**
   ```
   add ball at 15, 3
   ```
   - ✅ Second ball appears
   - ✅ Both falling simultaneously
   - ✅ Physics never stops

5. **Watch timer**
   - ✅ Counts down while action happens
   - ✅ Realistic time pressure

6. **End turn**
   - Click END TURN or wait for timeout
   - ✅ Physics stops
   - ✅ Results appear

---

## 💡 Design Philosophy

### Worms Game Reference

In Worms:
1. Your turn starts
2. World is active (wind blows, objects fall)
3. You aim your weapon
4. You fire → projectile flies
5. You see explosion, damage
6. Time still running
7. You can do another action
8. Turn ends (timer or manual)

### Our Game (Same Pattern)

In Physics Playground:
1. Your turn starts
2. World is active (gravity, physics)
3. You type a command
4. Object appears and moves
5. You see results (bounces, collisions)
6. Time still running
7. You can add another object
8. Turn ends (timer or manual)

**Result**: Same tactical, reactive gameplay as Worms!

---

## 🎉 Benefits

1. **More Interactive**: See results in real-time
2. **More Tactical**: Can adjust strategy mid-turn
3. **More Worms-Like**: Authentic turn-based feel
4. **Better for Sandbox**: Experiment freely
5. **Simpler Code**: No separate "simulating" phase

---

## 🚀 Try It Now!

```bash
1. Refresh browser (F5)
2. Load Sandbox (Level 99)
3. Click START TURN
   → Notice: Physics IMMEDIATELY active!
4. Type commands and watch them execute live
5. Experience the Worms-style gameplay!
```

**The physics never stops during your turn!** 🪱
