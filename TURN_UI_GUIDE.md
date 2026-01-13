# 🎮 Turn System UI - Visual Interface Guide

**No more console commands! Full visual interface for turn-based gameplay.**

---

## 🎯 New UI Components

### 1. **Turn Control Panel** (Right Side)
📍 **Location**: Right side of screen (320px wide)
🎨 **Style**: Chat-style interface with neo-brutalist design

**Features**:
- ✅ Start/End Turn buttons
- ✅ Command input field (chat-style)
- ✅ Real-time command queue with status
- ✅ Visual status indicators (⏳ → ⏰ → ✅)
- ✅ Quick tips for commands
- ✅ Auto-scroll to latest command

---

### 2. **Turn Toolbar** (Top Center)
📍 **Location**: Center-top of canvas
🎨 **Style**: Compact horizontal bar

**Features**:
- ✅ Phase indicator (Planning/Your Turn/Simulating/Results)
- ✅ Turn number counter
- ✅ Live timer (with red warning at <10s)
- ✅ Command counter (e.g., "3 / 5" or "3 / ∞")
- ✅ Quick Start/End buttons

---

## 📱 Layout Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    [Turn Toolbar]                           │
│  📋 Planning │ Turn 1 │ Commands 0 / ∞ │ [START]           │
├─────────────────────────────────────┬───────────────────────┤
│                                     │  TURN CONTROL         │
│                                     │  ⏱️ Your Turn          │
│          CANVAS                     ├───────────────────────┤
│      (Physics World)                │  [▶️ START TURN]       │
│                                     ├───────────────────────┤
│                                     │  COMMAND HISTORY      │
│                                     │  ⏳ "add ball..."      │
│                                     │  ✅ "add block..."     │
│                                     │                       │
│                                     │  (auto-scroll)        │
│                                     ├───────────────────────┤
│                                     │  💬 Type command...   │
│                                     │  [                ] 📤│
│                                     │  💡 Tips:             │
│                                     │  • add ball at 10,5   │
└─────────────────────────────────────┴───────────────────────┘
```

---

## 🚀 How to Use (Step by Step)

### Step 1: Load a Turn-Based Level

**Sandbox** (Level 99):
1. Go to Level Select
2. Click "Sandbox: Turn System Lab"
3. Wait for load

**Level 6** (Catapult):
1. Go to Level Select
2. Click "Catapult"
3. Wait for load

**Expected**: Right panel appears automatically!

---

### Step 2: Start Your Turn

**In the Right Panel**:
- Click **"▶️ START TURN"** button

**OR in the Toolbar**:
- Click **"START"** button in toolbar

**What happens**:
- Phase changes to "⏱️ Your Turn"
- Timer starts counting down
- Input field becomes active
- Command counter appears

---

### Step 3: Send Commands

**In the Command Input** (bottom of right panel):

1. Type your command:
   ```
   add ball at 10, 5
   ```

2. Press Enter or click 📤 button

3. Watch command appear in history:
   ```
   ⏳ PENDING-API
   "add ball at 10, 5"
   ```

4. After ~1 second:
   ```
   ⏰ READY
   "add ball at 10, 5"
   @ tick 60
   ```

5. Keep adding more commands!
   ```
   add red block at 5, 3
   add green ball at 15, 7
   ```

---

### Step 4: End Turn

**In the Right Panel**:
- Click **"⏹️ END TURN"** button
- Confirm in dialog

**OR in the Toolbar**:
- Click **"END TURN"** button

**OR wait for timeout**:
- Timer reaches 0
- Auto-ends turn

**What happens**:
- Phase changes to "⚙️ Simulating"
- Commands execute at their scheduled ticks
- Objects appear in world
- Physics simulation runs

---

### Step 5: View Results

After win/timeout:
- Phase changes to "🏆 Results"
- Results modal shows score
- Right panel shows turn complete

---

## 🎨 Visual Status Indicators

### Command Status Colors

| Status | Icon | Color | Meaning |
|--------|------|-------|---------|
| **pending-api** | ⏳ | Blue | Waiting for API response |
| **ready** | ⏰ | Yellow | Scheduled, will execute at tick X |
| **executed** | ✅ | Green | Already executed in world |
| **failed** | ❌ | Red | API error (see error message) |

### Phase Indicators

| Phase | Badge | Toolbar Color |
|-------|-------|---------------|
| **Planning** | 📋 Planning | Gray |
| **Your Turn** | ⏱️ Your Turn | Green |
| **Simulating** | ⚙️ Simulating | Yellow |
| **Results** | 🏆 Results | Blue |

---

## 💡 Command Examples (Try These!)

### Basic Commands
```
add ball at center
add block at 10, 5
add red ball at 5, 3
add blue block at 15, 7
```

### With Properties
```
add heavy ball at 10, 2
add bouncy block at 8, 5
add static line at 10, 8
```

### With Delays
```
add ball at 10, 2 after 1 second
add heavy block at 5, 5 after 2 seconds
```

### Advanced
```
add green bouncy ball at center after 0.5 seconds
add static red line at 10, 8
add heavy blue block at 5, 3 after 1.5 seconds
```

---

## ✨ UI Features Explained

### Auto-Scroll
- Command history automatically scrolls to latest command
- Always see newest commands

### Command Limit Display
```
Commands: 3 / 5    ← 3 used, max 5 allowed
Commands: 7 / ∞    ← 7 used, no limit (Sandbox)
```

### Timer Warning
- Timer turns **red** and **pulses** when < 10 seconds
- Visual alert to hurry up!

### Input Validation
- Button disabled when:
  - Not your turn
  - Input is empty
  - Command limit reached
  - Submitting in progress

### Error Feedback
- Failed commands show red badge
- Error message displayed below command
- Clear visual feedback

---

## 🎮 Workflow Examples

### Example 1: Simple Test
1. Load Sandbox
2. Click "START TURN" in right panel
3. Type: `add ball at center`
4. Press Enter
5. See: ⏳ → ⏰ → (wait) → ✅
6. Click "END TURN"
7. Watch ball appear!

### Example 2: Multiple Commands
1. Start turn
2. Type 3 commands:
   ```
   add red ball at 5, 3
   add blue ball at 10, 3
   add green ball at 15, 3
   ```
3. See all 3 in history (status updates independently)
4. End turn
5. All appear simultaneously!

### Example 3: Timed Sequence
1. Start turn
2. Add delayed commands:
   ```
   add ball at 5, 2 after 0.5 seconds
   add ball at 10, 2 after 1 second
   add ball at 15, 2 after 1.5 seconds
   ```
3. End turn
4. Watch cascade effect!

---

## 🐛 Troubleshooting

### Panel not showing
**Check**: Is turn system enabled?
```
console: useGameStore.getState().turnState.enabled
```
If false, level doesn't have `turnConfig`

**Fix**: Load Sandbox (99) or Level 6-7

---

### Can't type in input
**Check**: Is it your turn?
- Phase must be "⏱️ Your Turn"
- Click "START TURN" if in "Planning"

---

### Commands stuck at ⏳
**Check**: Is API running?
- Should change to ⏰ within 1-2 seconds
- If stuck, check console for API errors
- Verify `VITE_API_URL` in .env

---

### Command limit reached
**Message**: "Command limit reached! Max X commands per turn"

**Cause**: Level has `maxCommandsPerTurn` set

**Fix**:
- End turn and start new one
- OR load Sandbox (no limit)

---

## 🎯 Testing Checklist

Test these to verify UI works:

- [ ] Right panel appears when turn system enabled
- [ ] Toolbar appears at top center
- [ ] "START TURN" button works
- [ ] Input field becomes active during turn
- [ ] Commands appear in history
- [ ] Status updates: ⏳ → ⏰ → ✅
- [ ] Timer counts down correctly
- [ ] Command counter updates
- [ ] "END TURN" button works
- [ ] Auto-scroll works (add 10+ commands)
- [ ] Error messages show for failed commands
- [ ] Panel hides when turn system disabled

---

## 📖 Comparison: Console vs UI

| Action | Old (Console) | New (UI) |
|--------|---------------|----------|
| Enable turn | `enableTestTurnSystem(45)` | Auto (based on level) |
| Start turn | `startTestTurn()` | Click "START TURN" button |
| Add command | `submitTestCommand("add ball")` | Type in input + Enter |
| Check status | `printTurnState()` | See visual history |
| End turn | `endTestTurn()` | Click "END TURN" button |

**Result**: 100% visual, no console needed!

---

## 🎨 Styling Details

**Neo-brutalist Design**:
- Bold 2px black borders
- Neo shadows (`shadow-neo`, `shadow-neo-sm`)
- High contrast colors
- Mono font for commands
- Clear status badges

**Responsive**:
- Panel fixed at 320px wide
- Canvas scales to remaining space
- Toolbar floats at top center
- All elements z-indexed correctly

---

## 🚀 Next Steps

1. **Refresh browser** to load new UI
2. **Load Sandbox** (Level 99)
3. **Click START TURN** in right panel
4. **Type commands** and watch status updates
5. **Click END TURN** and see execution
6. **Experiment!**

---

Enjoy the new visual interface! 🎉
No more console commands needed!
