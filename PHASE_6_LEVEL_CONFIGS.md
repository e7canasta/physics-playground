# Phase 6: Level Configuration Summary

**Date**: 2026-01-13
**Status**: COMPLETE ✅

All 8 levels have been configured with turn system and scoring modes!

---

## Configuration Strategy

### Progression Design Philosophy

1. **Levels 0-5**: Continuous mode (backward compatible, learning phase)
   - Players learn mechanics without turn pressure
   - Gradual introduction to scoring concepts

2. **Levels 6-7**: Turn-based mode (advanced gameplay)
   - Introduces Worms-style turn system
   - Time pressure and command limits
   - Full strategic gameplay

### Scoring Mode Progression

- **Golf Mode** (0-4): Command efficiency focus
- **Speedrun Mode** (5, 7): Introduces time factor
- **Chess Mode** (6): Pure time pressure

---

## Level-by-Level Configuration

### Level 0: Tutorial
```typescript
turnConfig: {
  mode: 'continuous',
  allowRealtimeCommands: true,
}
scoring: {
  mode: 'golf',
  par: 0,      // No commands needed (automatic win)
  bogey: 1,    // If user experiments
}
```
**Design**: Gentlest introduction. Ball reaches goal automatically.

---

### Level 1: The Bridge
```typescript
turnConfig: {
  mode: 'continuous',
  allowRealtimeCommands: true,
}
scoring: {
  mode: 'golf',
  par: 1,      // 1 line to bridge the gap
  bogey: 2,
}
```
**Design**: First command. Teach basic object placement.

---

### Level 2: A Little Push
```typescript
turnConfig: {
  mode: 'continuous',
  allowRealtimeCommands: true,
}
scoring: {
  mode: 'golf',
  par: 1,      // 1 object to push the ball
  bogey: 2,
}
```
**Design**: Introduce physics interaction (momentum transfer).

---

### Level 3: The Bounce
```typescript
turnConfig: {
  mode: 'continuous',
  allowRealtimeCommands: true,
}
scoring: {
  mode: 'golf',
  par: 1,      // 1 bouncy platform
  bogey: 2,
}
```
**Design**: Introduce restitution/bounciness mechanics.

---

### Level 4: Protect
```typescript
turnConfig: {
  mode: 'continuous',
  allowRealtimeCommands: true,
}
scoring: {
  mode: 'golf',
  par: 3,      // 3 shields to block all projectiles
  bogey: 5,
}
```
**Design**: Multi-object puzzle. Rewards efficient shielding strategy.

---

### Level 5: Timing is Key
```typescript
turnConfig: {
  mode: 'continuous',
  allowRealtimeCommands: true,
}
scoring: {
  mode: 'speedrun',
  par: 1,
  timePar: 10,     // ~10 seconds target
  weights: {
    commandWeight: 0.6,  // 60% commands
    timeWeight: 0.4,     // 40% time
  },
}
```
**Design**: FIRST SPEEDRUN MODE. Introduces time factor. Rewards good delay timing.

---

### Level 6: Catapult (FIRST TURN-BASED!)
```typescript
turnConfig: {
  mode: 'turn-based',          // 🎯 Turn-based mode activated!
  turnDuration: 45,            // 45-second turns
  maxCommandsPerTurn: 5,
  physicsSimulationTime: 15,
  executionBufferTicks: 60,
}
scoring: {
  mode: 'chess',
  timeLimit: 60,   // Hard fail after 60s
  timePar: 30,     // Target: 30s
}
```
**Design**: Introduces turn system. Chess mode = pure time pressure. Catapult timing matters!

---

### Level 7: Newton's Cradle (FINAL BOSS)
```typescript
turnConfig: {
  mode: 'turn-based',          // 🎯 Turn-based mode
  turnDuration: 60,            // More time for complex planning
  maxCommandsPerTurn: 3,       // Strict command limit!
  physicsSimulationTime: 20,
  executionBufferTicks: 60,
}
scoring: {
  mode: 'speedrun',
  par: 2,
  timePar: 20,
  weights: {
    commandWeight: 0.5,  // 50/50 balance
    timeWeight: 0.5,
  },
}
```
**Design**: Final challenge. Strict command limit (3) + balanced scoring. Chain reaction requires precision.

---

## Scoring Mode Summary

| Level | Mode      | Par | Bogey | Time Par | Time Limit | Weights (Cmd/Time) |
|-------|-----------|-----|-------|----------|------------|--------------------|
| 0     | Golf      | 0   | 1     | -        | -          | -                  |
| 1     | Golf      | 1   | 2     | -        | -          | -                  |
| 2     | Golf      | 1   | 2     | -        | -          | -                  |
| 3     | Golf      | 1   | 2     | -        | -          | -                  |
| 4     | Golf      | 3   | 5     | -        | -          | -                  |
| 5     | Speedrun  | 1   | -     | 10s      | -          | 60/40              |
| 6     | Chess     | -   | -     | 30s      | 60s        | -                  |
| 7     | Speedrun  | 2   | -     | 20s      | -          | 50/50              |

---

## Turn System Summary

| Level | Mode       | Turn Duration | Max Commands | Simulation Time |
|-------|------------|---------------|--------------|-----------------|
| 0-5   | Continuous | N/A           | Unlimited    | N/A             |
| 6     | Turn-based | 45s           | 5            | 15s             |
| 7     | Turn-based | 60s           | 3 (strict!)  | 20s             |

---

## Rank Thresholds (All Modes)

Based on scoring calculator implementation:

**Golf Mode**:
- S: Eagle or better (-2 under par)
- A: Birdie (-1 under par)
- B: Par (exactly par)
- C: Bogey (+1 or +2)
- D/F: Double bogey or worse (+3+)

**Chess Mode**:
- S: 1.5x+ time efficiency (finish in < 67% of timePar)
- A: 1.2x+ time efficiency
- B: 1.0x (exactly timePar)
- C/D/F: Slower than timePar

**Speedrun Mode**:
- Combined score = (cmdScore × cmdWeight + timeScore × timeWeight) × 1000
- S: 900+ points
- A: 800-899
- B: 700-799
- C: 600-699
- D/F: <600

---

## Testing Commands (Browser Console)

### Test Turn System (Level 6 or 7)

```javascript
// Load level 6 (first turn-based level)
// In game menu, select "Catapult"

// Enable turn system (if not auto-enabled)
enableTestTurnSystem(45)

// Start turn
startTestTurn()

// Submit commands
submitTestCommand("add heavy ball at 14, 1, delayed by 2 seconds")

// Check status
printTurnState()

// View level config
window.levels[6]  // See level 6 config
```

### Test Scoring Display

```javascript
// Complete a level and observe:
// - Rank badge (S/A/B/C/D/F)
// - Score breakdown in results modal
// - Mode-specific display (Golf label, Time efficiency %, etc.)
```

---

## Verification Checklist

- [x] All 8 levels configured with turnConfig
- [x] All 8 levels configured with scoring
- [x] Type checking passes (`npm run type-check`)
- [x] Levels 0-5 use continuous mode
- [x] Levels 6-7 use turn-based mode
- [x] Progressive difficulty (Golf → Speedrun → Chess)
- [ ] Tested in browser (Level 6 turn-based flow)
- [ ] Tested in browser (Scoring displays correctly)
- [ ] Documentation updated (CLAUDE.md examples)

---

## Next Steps

1. **Start dev server**: `npm run dev`
2. **Test Level 6**: First turn-based level
   - Turn timer should appear
   - Command queue should track status
   - Phase indicator should show "YOUR TURN"
   - Scoring HUD should show Chess mode metrics
3. **Test Level 5**: First speedrun level
   - Time factor should affect score
   - Timing the delay should matter
4. **Test Level 0-4**: Golf mode progression
   - Verify par/bogey thresholds feel right
   - Adjust if needed
5. **Update CLAUDE.md**: Add example configs to docs

**Estimated remaining work**: 1-2 hours (testing + docs)
