# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

FunctionGemma Physics Playground - A React + TypeScript physics puzzle game where users control objects through natural language commands processed by an AI API. Players solve levels by adding physics objects (blocks, balls) to help a ball reach the goal.

## Development Commands

```bash
# Development server with hot reload
npm run dev

# Type checking (do this before commits)
npm run type-check

# Linting
npm run lint

# Production build
npm run build

# Preview production build
npm run preview
```

**Environment Variables:**
- `VITE_API_URL` - FunctionGemma API endpoint (defaults to `http://localhost:8000`)
- `VITE_ENABLE_DEVTOOLS` - Enable Zustand devtools (set to `'true'`)

## Architecture

### Tech Stack
- **Framework:** React 18 + TypeScript (strict mode)
- **Build Tool:** Vite 7.2.4
- **State Management:** Zustand (client state) + TanStack Query (server state)
- **Physics Engine:** Matter.js 0.19.0
- **Styling:** Tailwind CSS 3.4.17

### Key Architectural Patterns

#### 1. Simulation State Machine
The game uses a state machine to control simulation flow:
```typescript
type SimulationState = 'idle' | 'running' | 'paused' | 'finished'
```

**State Transitions:**
- `idle` → `running` - User clicks "Run"
- `running` → `paused` - User clicks "Pause" (physics frozen, editing enabled)
- `paused` → `running` - User clicks "Resume" (converts new ghosts to real bodies)
- `running` → `finished` - Win condition met

**Key Features:**
- Can add/remove objects in both `idle` and `paused` states
- Time tracking accounts for pauses via `totalPausedTime`
- Delayed events fire at correct time even after multiple pauses
- Matter.js continues rendering during pause (frozen state)

#### 2. Hybrid State Management
- **TanStack Query** - Server state (API calls to FunctionGemma)
  - Located in: `src/hooks/useExecuteCommand.ts`
  - Handles caching, loading states, error handling
- **Zustand** - Client state (game physics, UI, progress)
  - Located in: `src/store/gameStore.ts`
  - Single source of truth for game state
  - Persists progress to localStorage

#### 3. Matter.js Lifecycle Management
Physics engine is managed outside React's control flow:
- `usePhysicsEngine` hook (src/hooks/usePhysicsEngine.ts) - Initializes engine, renderer, runner
- `useGameLoop` hook (src/hooks/useGameLoop.ts) - Controls simulation, win condition checking, event queue
- **IMPORTANT:** Engine is initialized when Canvas mounts, not when level is selected
- **Pending Level Pattern:** Levels selected from menu are stored as `pendingLevelId` and loaded once engine is ready

#### 4. Ghost Bodies for Previews
Preview objects before simulation runs using Matter.js "ghost bodies":
```typescript
{
  isStatic: true,
  isSensor: true,
  opacity: 0.4,
  collisionFilter: { group: -1, category: 0x0000, mask: 0x0000 }
}
```
When simulation runs (or resumes from pause), ghosts are converted to real physics bodies.
**IMPORTANT:** Ghost bodies work in BOTH `idle` and `paused` states - same mechanism for consistent UX.

#### 5. Event Queue System
Delayed events (from levels and user commands) are stored in `eventQueue`:
- Events have a `delay` (milliseconds) and `action` function
- Processed in `useGameLoop` based on elapsed time
- Used for level mechanics (e.g., "ball appears after 2 seconds")

### Critical Files & Their Roles

**State Management:**
- `src/store/gameStore.ts` - Zustand store with all game state and actions
- `src/types/game.ts` - TypeScript interfaces for game state

**Physics Integration:**
- `src/hooks/usePhysicsEngine.ts` - Matter.js initialization and lifecycle
- `src/hooks/useGameLoop.ts` - Game loop, win detection, event processing
- `src/lib/engine/renderer.ts` - Custom canvas rendering (grid, arrows, goal zones)

**Game Logic:**
- `src/lib/tools/add.ts` - Creates physics bodies from command parameters
- `src/lib/utils/location.ts` - Parses location strings ("center", "5, 3", [5, 3])
- `src/lib/levels/*.ts` - Individual level definitions (8 levels total)
- `src/lib/levels/index.ts` - Exports LEVELS array

**API Integration:**
- `src/api/client.ts` - FunctionGemma API client
- `src/hooks/useExecuteCommand.ts` - TanStack Query hook for command execution
- `src/types/api.ts` - API request/response types

**Components:**
- `src/components/Canvas/index.tsx` - Physics world rendering container
- `src/components/PhysicsSandbox/index.tsx` - Main game view orchestrator
- `src/components/CommandEditor/index.tsx` - NLP command input

### Grid Coordinate System
- Canvas: 1000x750 pixels
- Grid: 20x15 units
- Helper functions in `src/constants/config.ts`:
  - `pX(units)` - Convert grid X units to pixels
  - `pY(units)` - Convert grid Y units to pixels
- Origin (0, 0) is top-left

### API Command Flow
```
User enters command
  → CommandEditor component
  → useExecuteCommand hook (TanStack Query)
  → apiClient.executeCommand() → FunctionGemma API
  → Returns { tool_name, params }
  → gameStore.addAction() creates ghost preview
  → User clicks "Run"
  → gameStore.runSimulation() converts ghosts to real bodies
```

### Shape Normalization
The API returns shapes that must be mapped to frontend types:
```typescript
// API → Frontend mapping
"square" | "rectangle" → "block"
"circle" | "sphere" → "ball"
```
**IMPORTANT:** Heavy objects are NOT a separate shape type. They're created using the `mass` parameter (e.g., mass: 10.0 creates a heavy block).

### Level Structure
Each level file exports a Level object:
```typescript
{
  id: number,
  title: string,
  difficulty: 1 | 2 | 3 | 4,
  desc: string,
  hint: string,
  stars: [3-star-threshold, 2-star-threshold],
  solution: string,
  setup: (World, Bodies, world, addEvent?, engine?) => { ball, goal }
}
```

The `setup` function:
- Creates static platforms, walls
- Creates ball (player-controlled)
- Creates goal (sensor body)
- Can use `addEvent(delaySeconds, action)` for timed events
- Returns `{ ball, goal }` for win condition checking

### Win Condition System
Win condition is checked every frame in `useGameLoop`:
```typescript
winCondition: () => Matter.Collision.collides(ball, goal) !== null
```

### Star Calculation
Stars awarded based on number of objects used vs. level thresholds:
- 3 stars: used ≤ level.stars[0]
- 2 stars: used ≤ level.stars[1]
- 1 star: completed but exceeded both thresholds

## Pause/Resume System

The game supports pausing mid-simulation to add or remove objects:

**User Flow:**
1. Add objects (ghost previews appear)
2. Click "Run" → simulation starts
3. Click "Pause" → physics freezes, editing enabled
4. Add/remove more objects (new ghosts appear)
5. Click "Resume" → new ghosts convert to real bodies, physics continues
6. Can pause/resume multiple times

**Implementation Details:**
- `simulationState: 'paused'` stops physics runner but keeps rendering
- `totalPausedTime` tracks accumulated pause duration
- Time calculation: `elapsed = (currentTime - startTime) - totalPausedTime`
- This ensures delayed events fire at correct times after pauses
- Actions can only be added/removed in `idle` or `paused` states

**Key Store Actions:**
- `pauseSimulation()` - Freeze physics, enable editing
- `resumeSimulation()` - Convert ghosts to real bodies, continue simulation
- `addAction()` - Only works in `idle` or `paused` states
- `removeAction()` - Only works in `idle` or `paused` states

## Common Patterns

### Adding a New Level
1. Create `src/lib/levels/level-XX-name.ts`
2. Follow the structure in existing levels
3. Add to `src/lib/levels/index.ts` LEVELS array
4. Test the level in game

### Debugging Physics
- Matter.js Render has `showAngleIndicator`, `wireframes` options
- Custom rendering in `src/lib/engine/renderer.ts`:
  - `drawVelocityArrows()` - Shows object velocities
  - `drawGrid()` - Grid overlay
  - `drawGoalZone()` - Highlights goal areas

### Handling New Command Types
1. Update API types in `src/types/api.ts`
2. Add handler in `src/lib/tools/` (currently only `add.ts` exists)
3. Update `gameStore.addAction()` to support new tool type
4. Add to command executor logic in `runSimulation()`

## Important Notes

### Physics Engine Quirks
- **Density calculation:** `density = mass * 0.005` (matches REFERENCE implementation)
- **Time scale:** Engine runs at 0.5x speed by default (see usePhysicsEngine)
- **Fixed timestep:** 60 FPS (1000/60 = 16.67ms per frame)

### React + Matter.js Integration
- **DO NOT** try to render Matter.js bodies as React components
- **DO** use refs to store engine/bodies and let Matter.js handle rendering
- **ALWAYS** clean up engine, runner, render in useEffect cleanup

### Known Issues (from ADR.md)
- ResizeObserver disabled to prevent infinite loops - using CSS scaling instead
- Pending level pattern required because engine initializes after menu selection

### State Persistence
Only `progress` (unlocked levels, stars) is persisted to localStorage. Physics state is ephemeral.

## Documentation

Comprehensive architecture documentation in `docs/`:
- `docs/ADR.md` - Architectural Decision Records (all major decisions documented)
- `docs/game_engine/ENGINE_ARCHITECTURE.md` - Long-term architecture vision
- `docs/PHYSICS_MECHANICS.md` - Physics implementation details
- `docs/API_REFERENCE.md` - API integration guide
- `docs/game_design/GAME_DESIGN.md` - Game design philosophy

**ALWAYS read `docs/ADR.md` before making architectural changes** - it documents why current patterns exist and alternatives considered.
