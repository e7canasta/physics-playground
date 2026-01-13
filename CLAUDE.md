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
```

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
