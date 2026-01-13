# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is the **FunctionGemma Physics Playground** web frontend - a React/TypeScript application that uses a FunctionGemma language model to convert natural language commands into physics simulation actions. Users type commands like "add a circle in the middle" and the LLM converts them to function calls that create Matter.js physics objects.

**Tech Stack:**
- React 18 + TypeScript (strict mode)
- Vite 7.2.4 (dev server and build tool)
- Matter.js 0.19.0 (2D physics engine)
- Zustand 5.0 (client state management)
- TanStack Query 5.62 (server state management)
- Tailwind CSS 3.4 (styling)

## Build & Development Commands

```bash
# Install dependencies
npm install

# Development server (localhost:5173)
npm run dev

# Type checking (no emit, just check types)
npm run type-check

# Linting
npm run lint

# Production build (outputs to ./dist)
npm run build

# Preview production build
npm run preview

# Validate JSON levels (Phase 1)
npm run validate:levels
```

The dev server runs on port 5173 by default (configured in `vite.config.ts`).

## Architecture Overview

### State Management Strategy

The application uses a **hybrid state management** approach:

1. **Server State (TanStack Query)**: API calls to FunctionGemma backend
   - Location: `src/hooks/useExecuteCommand.ts`
   - Handles command execution, caching, retry logic

2. **Client State (Zustand)**: Game state, physics engine, UI
   - Location: `src/store/gameStore.ts`
   - Single source of truth for game simulation
   - Persists progress to localStorage (`functiongemma-save-v1`)

### Physics Engine Integration

The app uses **Matter.js directly** without React abstractions:

- Engine lifecycle managed in `src/hooks/usePhysicsEngine.ts`
- Native `Matter.Render` for canvas rendering
- Physics bodies created via `src/lib/tools/add.ts`
- Game loop in `src/hooks/useGameLoop.ts` handles:
  - Win condition checking
  - Delayed event execution
  - Time tracking

**Critical Pattern**: Ghost bodies for previews
- Objects added to action queue are created as "ghost" bodies (static, sensor, semi-transparent)
- When simulation runs, ghosts are removed and real physics bodies are created
- Implementation: `isGhost` flag in `AddObjectParams`

### Level System

Levels are modular TypeScript files in `src/lib/levels/`:
- Each level exports a `Level` object with setup function, metadata, and solution
- `setup()` function receives Matter.js World/Bodies and creates the level geometry
- Levels support delayed events via `addEvent(delaySeconds, action)` callback

Example level structure:
```typescript
export const levelTutorial: Level = {
  id: 0,
  title: "Tutorial",
  difficulty: 1,
  desc: "Get the ball to the goal",
  hint: "Try adding a block",
  stars: [1, 2], // [3-star threshold, 2-star threshold]
  solution: "add a block at 10, 10",
  setup: (World, Bodies, world, addEvent, engine) => {
    const ball = Bodies.circle(...)
    const goal = Bodies.rectangle(...)
    World.add(world, [ball, goal])
    return { ball, goal }
  }
}
```

### API Integration

The backend API (`VITE_API_URL` in `.env`) accepts natural language commands and returns structured function calls:

**Request:**
```json
{
  "command": "add a heavy ball in the top left after 1 second"
}
```

**Response:**
```json
{
  "tool": "add",
  "params": {
    "shape": "circle",
    "location": "top-left",
    "mass": 10.0,
    "delay": 1.0,
    "size": 1.0,
    "friction": 0.1,
    "restitution": 0.0,
    "static": null,
    "velocity": [0.0, 0.0],
    "color": "red"
  }
}
```

**Shape Normalization**: The API returns shapes like "square"/"circle" which are mapped to internal types "block"/"ball" in `useExecuteCommand.ts`:
```typescript
const SHAPE_MAPPING: Record<string, ShapeType> = {
  square: 'block',
  circle: 'ball',
  line: 'line', // Wide horizontal rectangles
  'heavy-block': 'heavy-block',
  // ...
}
```

**Location Parsing**: API returns locations as strings ("center", "5, 3", "top-left") which are parsed by `src/lib/utils/location.ts` into pixel coordinates.

**Mass vs Heavy Shapes**: "Heavy" objects are identified by `mass: 10.0` parameter, NOT by a separate shape type. Density is calculated as `weight * 0.005`.

## Key Implementation Patterns

### Pending Level Pattern

When a user selects a level from the menu, the physics engine may not be initialized yet. The **pending level pattern** solves this:

1. User clicks level → `selectLevel(id)` sets `pendingLevelId` and switches view to 'game'
2. Canvas component mounts → physics engine initializes → sets `engine` in store
3. Effect in Canvas detects `engine && pendingLevelId` → calls `loadLevel()` → clears `pendingLevelId`

Located in: `src/store/gameStore.ts` (state) and `src/components/Canvas/index.tsx` (effect)

### Delayed Events System

Commands like "add a ball after 2 seconds" are handled via an event queue:

1. API returns `delay: 2.0` parameter
2. `runSimulation()` creates event queue entries with `delay` in milliseconds
3. `useGameLoop()` checks elapsed time each frame and executes events when `elapsed >= event.delay`

Events are stored as:
```typescript
interface DelayedEvent {
  delay: number; // milliseconds
  action: () => void;
  executed: boolean;
}
```

### Simulation Lifecycle

The simulation has three phases:

1. **Planning**: Add commands → creates ghost preview bodies
2. **Running**: Press Play → clears world, re-runs level setup, executes delayed events, starts physics
3. **Reset**: Press Reset → reloads level, restores ghost previews

**Critical**: Level setup is run TWICE - once on load (for preview) and once on simulation start (for fresh physics state).

## Path Aliases

TypeScript paths are configured with `@/` alias:
```typescript
import { useGameStore } from '@/store/gameStore'
import { CONFIG } from '@/constants/config'
```

Configured in: `tsconfig.json` (baseUrl + paths) and `vite.config.ts` (resolve.alias)

## Code Style

- **Strict TypeScript**: `strict: true`, `noUnusedLocals`, `noUnusedParameters`
- **No prop spreading**: Explicitly pass all Matter.js options for clarity
- **Functional patterns**: Pure functions for parsers and utilities
- **No abstractions over Matter.js**: Use native API directly for performance
- **Labels for debugging**: All Matter.js bodies have descriptive labels (`UserBlock`, `GhostBall`, etc.)

## Important Files

### Core Game Logic
- `src/store/gameStore.ts` - Global game state (500+ lines, central to everything)
- `src/hooks/useGameLoop.ts` - Win checking, event execution, time tracking (now with performance monitoring)
- `src/hooks/usePhysicsEngine.ts` - Matter.js lifecycle management
- `src/lib/tools/add.ts` - Object creation with full physics parameters

### New Architecture V2 (Phase 0 - Foundation)
- `src/lib/performance/PerformanceBudget.ts` - Frame timing monitor with budget tracking
- `src/lib/physics/DeterministicPhysicsEngine.ts` - Fixed timestep wrapper for deterministic physics
- `src/lib/utils/SeededRandom.ts` - Seeded PRNG for deterministic randomness
- `src/components/ErrorBoundary.tsx` - React error boundary for crash recovery
- `src/lib/analytics/tracker.ts` - Event tracking system
- `docs/game_engine/ENGINE_ARCHITECTURE_V2.md` - Full V2 architecture proposal
- `IMPLEMENTATION_PLAN.md` - Implementation roadmap and progress tracking

### Phase 1 - Data-Driven Levels (NEW!)
- `src/types/level.ts` - JSON level definition types
- `src/lib/levels/validator.ts` - Schema validation with detailed errors
- `src/lib/levels/LevelLoader.ts` - Async JSON level loader with caching
- `src/lib/levels/migrations.ts` - Version migration system
- `src/lib/levels/converter.ts` - JSON → TypeScript Level bridge
- `src/lib/levels/json-levels.ts` - High-level JSON level API
- `scripts/validate-levels.ts` - CLI validator tool
- `public/levels/*.json` - 8 levels in JSON format
- `PHASE_1_COMPLETION_SUMMARY.md` - Complete Phase 1 documentation

### API Integration
- `src/api/client.ts` - Fetch wrapper for backend
- `src/hooks/useExecuteCommand.ts` - Command parsing, shape normalization
- `src/types/api.ts` - API response types

### Level System
- `src/lib/levels/index.ts` - Exports LEVELS array
- `src/lib/levels/level-00-tutorial.ts` through `level-07-newtons-cradle.ts`

### UI Components
- `src/components/Canvas/index.tsx` - Physics rendering canvas
- `src/components/CommandEditor/index.tsx` - Natural language input
- `src/components/LevelSelect/index.tsx` - Level selection menu

## Documentation

Comprehensive docs are in `docs/`:
- `ADR.md` - All architectural decisions with rationale
- `API_REFERENCE.md` - Complete backend API documentation
- `MATTER_JS_PHYSICS_PATTERNS.md` - Physics implementation patterns
- `PHYSICS_MECHANICS.md` - Game physics mechanics details
- `COMMAND_IMPLEMENTATION_MAP.md` - Command parsing reference
- `FUNCTIONGEMMA_FINETUNING_GUIDE.md` - Model training guide

## Environment Variables

Required in `.env` (see `.env.example`):
```bash
VITE_API_URL=http://localhost:8000  # FunctionGemma backend
VITE_ENABLE_DEVTOOLS=true           # Zustand DevTools

# Phase 1: Data-Driven Levels (integrated!)
VITE_USE_JSON_LEVELS=false        # true = JSON levels, false = TypeScript levels
```

## New Systems (V2 Architecture)

### Performance Monitoring

A frame budget system tracks performance in real-time:

```typescript
import { perfBudget } from '@/lib/performance/PerformanceBudget';

// In game loop
perfBudget.startFrame();
perfBudget.measure('physics', () => updatePhysics());
perfBudget.measure('rendering', () => render());
perfBudget.endFrame();

// In dev console
printPerf(); // Shows detailed performance report
```

**Budget targets:**
- Physics: 8ms (48%)
- Game Logic: 2ms (12%)
- Rendering: 3ms (18%)
- Total frame: <16.67ms (60fps)

### Deterministic Physics (Coming Soon)

Fixed timestep physics engine for reproducible simulations:

```typescript
import { DeterministicPhysicsEngine } from '@/lib/physics/DeterministicPhysicsEngine';

const physics = new DeterministicPhysicsEngine({
  fixedTimeStep: 1000 / 60, // 16.666ms
  gravity: [0, 1],
});

// Variable framerate input, fixed internal steps
physics.update(deltaTime);
```

**Why determinism matters:**
- Replay system (reproduce exact simulation)
- Testing (automated level validation)
- Future multiplayer (synchronized physics)

### Analytics Tracking

Event tracking system for game metrics:

```typescript
import { track, GameEvents } from '@/lib/analytics/tracker';

// Generic tracking
track('custom_event', { key: 'value' });

// Type-safe game events
GameEvents.levelStarted(levelId, levelTitle);
GameEvents.levelCompleted(levelId, stars, attempts, duration);
GameEvents.commandExecuted(command, success);

// In dev console
printAnalytics(); // Shows event summary
```

### Error Boundary

React error boundary prevents crashes:

```tsx
// Already integrated in src/main.tsx
<ErrorBoundary>
  <App />
</ErrorBoundary>
```

Shows user-friendly error screen with:
- Try Again button (reset component state)
- Reload Page button
- Reset All Progress button (localStorage clear)

### Dev Tools

Available in browser console (DEV mode only):

```javascript
// Performance monitoring
window.perfBudget.printReport()
printPerf() // shorthand

// Analytics
window.analytics.printSummary()
printAnalytics() // shorthand

// Seeded randomness
const rng = new SeededRandom(12345);
rng.next() // 0-1
rng.nextInt(1, 10) // integer

// Level system (Phase 1)
printLevels() // Shows level source and list
window.levels // Access LEVELS array
getLevelSource() // 'typescript' or 'json'
```

### JSON Level System (Phase 1) - ✅ INTEGRATED

**The game now supports both TypeScript and JSON levels!** Switch between them with a feature flag.

```bash
# Use TypeScript levels (default)
VITE_USE_JSON_LEVELS=false

# Use JSON levels (community-editable)
VITE_USE_JSON_LEVELS=true
```

**Key Features:**
- Seamless switching via feature flag (no code changes)
- Automatic fallback if JSON loading fails
- Hot-reload support for JSON levels (edit and refresh)
- Full backward compatibility (existing code works as-is)
- Debug utilities in browser console (`printLevels()`)

**Usage:**
```typescript
// No changes needed in application code!
import { LEVELS } from '@/lib/levels';
const level = LEVELS[currentLevelId];  // Works with both sources

// In dev console (browser):
printLevels()  // Shows source type and level list
window.levels  // Direct access to LEVELS array
```

**Validation:**
```bash
npm run validate:levels  # Validate all JSON levels
```

**Architecture:**
- `src/lib/levels/provider.ts` - Unified level provider
- `src/lib/levels/index.ts` - Re-exports (backward compat)
- `src/main.tsx` - Async initialization
- `public/levels/*.json` - JSON level files (8 levels)

See `LEVEL_SYSTEM_INTEGRATION.md` for complete guide.

**JSON Level Structure (v1.1.0+):**
```json
{
  "version": "1.1.0",
  "id": 0,
  "title": "My Level",
  "difficulty": 1,
  "description": "Description",
  "world": {
    "gravity": [0, 1],
    "bounds": [0, 0, 20, 15]
  },
  "entities": [
    {
      "id": "rotating_platform",
      "type": "platform",
      "position": [10, 5],
      "shape": { "type": "rectangle", "width": 5, "height": 0.2 },
      "physics": { "static": true },
      "behaviors": [
        { "type": "rotate", "speed": 0.01 }
      ]
    },
    {
      "id": "moving_goal",
      "type": "goal",
      "position": [10, 10],
      "shape": { "type": "rectangle", "width": 2, "height": 2 },
      "physics": { "static": true, "sensor": true },
      "behaviors": [
        { "type": "oscillate", "axis": "x", "range": 5, "frequency": 0.002 }
      ]
    }
  ],
  "constraints": [
    {
      "id": "rope_1",
      "type": "point",
      "pointA": [10, 2],
      "entityB": "hanging_ball",
      "stiffness": 1.0,
      "length": 4.0
    }
  ],
  "events": [
    {
      "delay": 1.0,
      "action": "spawn",
      "entity": {
        "type": "obstacle",
        "position": [5, 2],
        "shape": { "type": "circle", "radius": 0.5 },
        "physics": { "velocity": [10, 0] }
      }
    }
  ],
  "winCondition": {
    "type": "collision",
    "entities": ["player_ball", "moving_goal"]
  },
  "solution": {
    "starThresholds": [1, 2],
    "hint": "Hint text",
    "exampleCommands": ["command 1"]
  }
}
```

**Schema v1.1.0 Features:**
- **Behaviors** - Programmatic animations (rotate, oscillate)
- **Constraints** - Physics connections (ropes, chains, hinges)
- **Events** - Timed actions (delayed spawning, triggers)
- **Extended Physics** - angularVelocity, inertia, slop

**Benefits:**
- Community can create levels without coding
- Hot-reload support (edit JSON, refresh browser)
- Schema validation prevents errors
- Version control friendly (readable diffs)
- Extensible architecture (easy to add new mechanics)

**Current Levels:**
- v1.0.0: Levels 0-3, 6 (basic geometry)
- v1.1.0: Levels 4, 5, 7 (advanced mechanics)

See `docs/architecture/JSON_LEVEL_EXTENSIBILITY_DESIGN.md` for architecture details.

## Common Gotchas

1. **ResizeObserver loops**: Don't use ResizeObserver on canvas - use CSS scaling (`max-width: 100%`, `object-fit: contain`)

2. **Heavy objects**: Use `mass` parameter, not a separate "heavy-block" shape. Density = `mass * 0.005`

3. **Line shapes**: Lines are wide rectangles with `width = size` and `height = 0.2` grid units. They default to `static: true` and `restitution: 0.6`

4. **Ghost vs real bodies**: Always create ghosts for preview, then remove and create real bodies on simulation start

5. **Event queue mutation**: Event queue is mutated in-place (setting `executed: true`). This is intentional for performance.

6. **Level setup twice**: Level `setup()` runs on load AND on simulation start. This is necessary for fresh physics state.

7. **Coordinate systems**: Grid coordinates (0-20 x, 0-15 y) are converted to pixels via `pX()` and `pY()` helpers in `src/constants/config.ts`

8. **Performance monitoring overhead**: PerformanceBudget is enabled by default. Disable in production if needed: `perfBudget.setEnabled(false)`

9. **Fixed timestep migration**: DeterministicPhysicsEngine is implemented but not yet integrated. Use feature flag `VITE_USE_NEW_PHYSICS=true` to test.

## Turn-Based System & Multi-Metric Scoring (NEW!)

**Status**: Phases 1-5 Complete (71%), Ready for Phase 6
**Documentation**: See `TURN_SYSTEM_STATUS.md` for detailed implementation status

The game now supports **Worms-style turn-based gameplay** with deterministic tick-based command execution and multi-metric scoring modes.

### Quick Start (Dev Console)

```javascript
// Enable turn system
enableTestTurnSystem(45)  // 45-second turns, max 5 commands

// Start turn
startTestTurn()

// Submit command during turn (realtime)
submitTestCommand("add ball at center")

// End turn (or wait for timeout)
endTurn()

// Check status
printTurnState()

// Continue to next turn
continueTestTurn()
```

### Architecture: Tick-Based Deterministic Execution

**Core Principle**: Commands execute at specific **tick numbers** (not wall-clock time) to ensure deterministic physics.

```
Game Loop (60fps):
  1. incrementTick()              // currentTick++
  2. processCommandQueue()         // Execute commands at scheduled ticks
  3. Engine.update(engine, 16.67ms) // Physics step
  4. checkWinCondition()
  5. checkPhaseTransitions()       // State machine
```

**Command Queue Flow**:
```
User: submitRealtimeCommand("add ball")
  ↓ 
Queue command: { status: 'pending-api', executeAtTick: currentTick + 60 }
  ↓
API call (async, non-blocking)
  ↓
Update: { status: 'ready', action: <GameAction> }
  ↓
Game loop: when currentTick === executeAtTick → addObjectToWorld()
  ↓
Mark: { status: 'executed', executedAtTick: currentTick }
```

**Guarantees**:
- ✅ Commands execute at exact ticks (deterministic)
- ✅ FIFO order preserved
- ✅ API latency doesn't affect physics timing
- ✅ Replay: same commands at same ticks = identical simulation

### Phase State Machine

```
PLANNING (optional pre-game)
  ↓ startTurn()
YOUR_TURN (45s timer, realtime commands)
  ↓ endTurn() or timeout
SIMULATING (physics runs, commands execute)
  ↓ win or simulation complete
RESULTS (show score, next turn or retry)
  ↓ continueToNextTurn()
YOUR_TURN (next turn)
```

### Multi-Metric Scoring Modes

**Golf Mode** (Minimize Commands):
```typescript
{
  mode: 'golf',
  par: 3,      // Optimal solution
  bogey: 5,    // Acceptable solution
}
// Eagle (-2): S rank (1000pts)
// Birdie (-1): A rank (900pts)
// Par (0): B rank (800pts)
// Bogey (+1-2): C rank (700-600pts)
```

**Chess Mode** (Time Pressure):
```typescript
{
  mode: 'chess',
  timeLimit: 30,  // Hard fail if exceeded
  timePar: 15,    // Target time
}
// Efficiency = timePar / actualTime
// 1.5x+: S rank (1000pts)
// 1.2x+: A rank (900pts)
// 1.0x: B rank (800pts)
```

**Speedrun Mode** (Weighted Combo):
```typescript
{
  mode: 'speedrun',
  par: 5,
  timePar: 20,
  weights: {
    commandWeight: 0.6,  // 60% importance
    timeWeight: 0.4,     // 40% importance
  }
}
// Combined score = (cmdScore × 0.6 + timeScore × 0.4) × 1000
```

**Stars Mode** (Legacy):
- Backward compatible with existing levels
- Automatically converts stars to ranks

### Level Configuration

Add to Level interface:

```typescript
interface Level {
  // ... existing fields

  // Turn system (optional)
  turnConfig?: {
    mode: 'continuous' | 'turn-based';
    turnDuration?: number;         // Seconds per turn
    maxCommandsPerTurn?: number;   // Optional limit
    physicsSimulationTime?: number; // Seconds after turn
    executionBufferTicks?: number;  // Default: 60 (1 second)
    allowRealtimeCommands?: boolean; // For continuous mode
  };

  // Scoring (optional)
  scoring?: {
    mode: 'golf' | 'chess' | 'speedrun' | 'stars';
    par?: number;
    bogey?: number;
    timeLimit?: number;
    timePar?: number;
    weights?: { commandWeight: number; timeWeight: number };
    worldRecord?: number; // Informational
  };
}
```

#### Real Level Examples (Phase 6 Complete!)

**All 8 levels are now configured!** See `PHASE_6_LEVEL_CONFIGS.md` for full details.

**Level 0 (Tutorial)** - Continuous + Golf:
```typescript
export const level00: Level = {
  // ... metadata
  turnConfig: {
    mode: 'continuous',
    allowRealtimeCommands: true,
  },
  scoring: {
    mode: 'golf',
    par: 0,      // No commands needed (automatic win)
    bogey: 1,
  },
  // ... setup
}
```

**Level 5 (Timing is Key)** - First Speedrun Mode:
```typescript
export const level05: Level = {
  // ... metadata
  turnConfig: {
    mode: 'continuous',
    allowRealtimeCommands: true,
  },
  scoring: {
    mode: 'speedrun',
    par: 1,
    timePar: 10,     // 10 seconds target
    weights: {
      commandWeight: 0.6,  // 60% commands
      timeWeight: 0.4,     // 40% time
    },
  },
  // ... setup
}
```

**Level 6 (Catapult)** - First Turn-Based Level:
```typescript
export const level06: Level = {
  // ... metadata
  turnConfig: {
    mode: 'turn-based',          // 🎯 Turn-based!
    turnDuration: 45,            // 45-second turns
    maxCommandsPerTurn: 5,
    physicsSimulationTime: 15,
    executionBufferTicks: 60,
  },
  scoring: {
    mode: 'chess',
    timeLimit: 60,   // Hard fail after 60s
    timePar: 30,     // Target: 30s
  },
  // ... setup
}
```

**Level 7 (Newton's Cradle)** - Final Boss:
```typescript
export const level07: Level = {
  // ... metadata
  turnConfig: {
    mode: 'turn-based',
    turnDuration: 60,
    maxCommandsPerTurn: 3,       // Strict limit!
    physicsSimulationTime: 20,
    executionBufferTicks: 60,
  },
  scoring: {
    mode: 'speedrun',
    par: 2,
    timePar: 20,
    weights: {
      commandWeight: 0.5,  // 50/50 balance
      timeWeight: 0.5,
    },
  },
  // ... setup
}
```

**Level Progression Summary**:
- Levels 0-4: Continuous + Golf (learning phase)
- Level 5: Continuous + Speedrun (introduce time factor)
- Levels 6-7: Turn-based + Chess/Speedrun (full strategic gameplay)

### UI Components

**Integrated in Canvas**:
- **Top Left**: Phase Indicator, Turn Timer, Command Counter
- **Top Right**: Scoring HUD (mode-aware display)
- **Bottom Left**: Turn History (collapsible)
- **Modal**: Level Results (rank, score breakdown)

**Components Available**:
- `<TurnTimer />` - Countdown with warnings
- `<CommandCounter />` - Queue status
- `<PhaseIndicator />` - Current phase badge
- `<TurnHistory />` - Past turns
- `<ScoringHUD />` - Live scoring (adapts to mode)
- `<LevelResults />` - Results modal with retry/next

### Key Files

**Core System**:
- `src/types/turn.ts` - Turn system types
- `src/types/scoring.ts` - Scoring types
- `src/lib/turn/manager.ts` - Phase state machine
- `src/lib/turn/commandQueue.ts` - Queue utilities
- `src/lib/scoring/calculator.ts` - Score calculation (~350 LOC)
- `src/store/gameStore.ts` - Turn state + actions (MAJOR changes)
- `src/hooks/useGameLoop.ts` - Tick integration

**UI**:
- `src/components/TurnUI/*` - Turn UI components
- `src/components/ScoringHUD.tsx` - Scoring display
- `src/components/LevelResults.tsx` - Results modal

**Dev Utilities**:
- `src/lib/dev/turnUtils.ts` - Console utilities
- `TURN_SYSTEM_STATUS.md` - Implementation status

### Backward Compatibility

- ✅ Levels without `turnConfig` work unchanged
- ✅ Levels without `scoring` use legacy star system
- ✅ Turn system disabled by default
- ✅ No breaking changes to existing API
- ✅ Legacy timer shown when turn system inactive

### Performance

- **Tick counter**: <0.1ms overhead
- **Command queue**: <1ms processing
- **Total frame budget**: <16.67ms maintained
- **Memory**: <10KB overhead

### Testing

```bash
# Type check (all passing)
npm run type-check

# Run dev server and test in console
npm run dev
```

### Next Steps (Phases 6-7)

**Phase 6 - Level Configuration** (Next):
- Configure levels 0-2 with continuous mode
- Configure levels 3-5 with Golf mode
- Configure levels 6-7 with Turn-based + Chess/Progressive
- Create 2-3 new example levels

**Phase 7 - Polish & Testing** (Final):
- Determinism verification tests
- Unit tests for scoring
- Integration tests for turn system
- Performance validation
- Documentation completion
- Error handling polish

**Estimated remaining work**: 5-6 hours

### Common Gotchas (Turn System)

1. **Turn system is opt-in**: Levels need explicit `turnConfig` to enable
2. **Tick-based timing**: Use ticks (60/second), not milliseconds in turn logic
3. **API latency buffer**: Default 60 ticks (1 second) accommodates normal API response time
4. **Phase transitions**: State machine validates transitions, use helpers from `manager.ts`
5. **Command queue cleanup**: Executed commands auto-cleanup after 300 ticks (5 seconds)
6. **Scoring requires config**: No `scoring` field = legacy star system
7. **Dev utilities**: Always available in DEV mode via window object

