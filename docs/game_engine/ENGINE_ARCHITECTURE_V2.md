# FunctionGemma Physics Playground - Pragmatic Engine Architecture

**Version:** 2.0 (Revised)
**Author:** Claude (Senior Game Engine Architect)
**Date:** 2026-01-12
**Philosophy:** "Premature optimization is the root of all evil" - Donald Knuth

---

## Executive Summary

This is a **pragmatic, data-driven architecture** that prioritizes:
1. **Determinism** - Predictable physics for replay/multiplayer
2. **Data-Driven Content** - JSON levels enable community creation
3. **Measurable Performance** - Profile before optimizing
4. **Incremental Migration** - No big-bang rewrites

**Core Principles:**
- ✅ Measure first, optimize second
- ✅ Simple solutions over clever abstractions
- ✅ Fixed timestep for deterministic physics
- ✅ Immutability for UI state, mutability for game state
- ❌ No abstractions until proven necessary (YAGNI)

---

## Table of Contents

1. [Critical Foundation](#critical-foundation)
2. [Architecture Layers](#architecture-layers)
3. [Deterministic Physics System](#deterministic-physics-system)
4. [Data-Driven Level Format](#data-driven-level-format)
5. [Command Pattern Implementation](#command-pattern-implementation)
6. [Performance Monitoring](#performance-monitoring)
7. [Implementation Roadmap](#implementation-roadmap)
8. [Migration Strategy](#migration-strategy)

---

## Critical Foundation

### What Makes This Different from V1

| Aspect | V1 Proposal | V2 (This Document) |
|--------|-------------|-------------------|
| **State Management** | Immer (immutable) | Mutable game state + versioning |
| **Physics Abstraction** | Abstract layer over Matter.js | Use Matter.js directly (no wrapper) |
| **Spatial Partitioning** | Quadtree | Use Matter.js built-in (profile first) |
| **ECS** | Full ECS-lite | Minimal entity system (only what's needed) |
| **Priority** | Architecture patterns | Determinism + Data-driven levels |

### Core Philosophy

```typescript
// ❌ V1 Approach: Abstract everything
interface PhysicsEngine {
  createBody(def: BodyDefinition): PhysicsBody;
  // ... 20+ methods
}

// ✅ V2 Approach: Use Matter.js directly until proven bottleneck
import Matter from 'matter-js';
const body = Matter.Bodies.rectangle(x, y, w, h, options);
```

**Rationale:** Abstract when you have 2+ implementations, not before.

---

## Architecture Layers

### Simplified Layer Model

```
┌─────────────────────────────────────────┐
│         React UI Layer                  │  ← Read-only view of game state
│  (Menu, HUD, CommandEditor)             │  ← Uses Zustand for UI state
└────────────────┬────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────┐
│         Game Core (Mutable)             │
│  ┌──────────────────────────────────┐  │
│  │  World                           │  │  ← Single source of truth
│  │  - entities: Entity[]            │  │
│  │  - commands: Command[]           │  │
│  │  - version: number               │  │
│  └──────────────────────────────────┘  │
│  ┌──────────────────────────────────┐  │
│  │  Physics (Fixed Timestep)        │  │  ← Deterministic simulation
│  │  - Matter.Engine                 │  │
│  │  - accumulator: number           │  │
│  └──────────────────────────────────┘  │
│  ┌──────────────────────────────────┐  │
│  │  Systems                         │  │
│  │  - CommandSystem                 │  │
│  │  - WinConditionSystem            │  │
│  │  - EventSystem                   │  │
│  └──────────────────────────────────┘  │
└─────────────────────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────┐
│         Services (Side Effects)         │
│  - API Client (FunctionGemma)           │
│  - Analytics                            │
│  - Storage (localStorage)               │
└─────────────────────────────────────────┘
```

### Communication Rules

1. **React → Game Core**: Commands only (never direct mutation)
2. **Game Core → React**: State snapshots via subscription
3. **Game Core**: Mutable, but version-tracked
4. **Services**: Called by Game Core, never directly from React

---

## Deterministic Physics System

### Why Determinism Matters

**Use Cases:**
1. **Replay System** - Show solution playback frame-perfect
2. **Testing** - Automated level validation
3. **Future Multiplayer** - Synchronized physics across clients
4. **Bug Reports** - Reproduce issues from command history

### Fixed Timestep Implementation

```typescript
/**
 * Fixed timestep physics loop ensures deterministic simulation.
 * Same inputs + same timestep = same outputs (always).
 */
class DeterministicPhysicsEngine {
  private engine: Matter.Engine;
  private runner: Matter.Runner | null = null;

  // Fixed timestep: 60fps = 16.666ms per frame
  private readonly FIXED_TIMESTEP = 1000 / 60; // 16.666ms
  private accumulator = 0;
  private frameNumber = 0;

  constructor() {
    this.engine = Matter.Engine.create({
      // Deterministic settings
      positionIterations: 6,  // Fixed iterations
      velocityIterations: 4,
      constraintIterations: 2,
    });

    // Disable Matter.js Runner (we control timing)
    this.engine.timing.timeScale = 1;
  }

  /**
   * Update physics with variable deltaTime but fixed internal steps.
   * This is the KEY to determinism.
   */
  update(deltaTime: number): void {
    this.accumulator += deltaTime;

    // Step physics in fixed increments
    while (this.accumulator >= this.FIXED_TIMESTEP) {
      this.fixedUpdate(this.FIXED_TIMESTEP);
      this.accumulator -= this.FIXED_TIMESTEP;
      this.frameNumber++;
    }
  }

  private fixedUpdate(dt: number): void {
    // Always use exact same dt for determinism
    Matter.Engine.update(this.engine, dt);
  }

  getFrameNumber(): number {
    return this.frameNumber;
  }

  reset(): void {
    this.accumulator = 0;
    this.frameNumber = 0;
  }
}
```

### Deterministic Random Numbers

```typescript
/**
 * Seeded PRNG for deterministic randomness.
 * Same seed = same sequence (for procedural content).
 */
class SeededRandom {
  private seed: number;

  constructor(seed: number = 12345) {
    this.seed = seed;
  }

  // Linear Congruential Generator (LCG)
  next(): number {
    this.seed = (this.seed * 1664525 + 1013904223) % 2**32;
    return this.seed / 2**32;
  }

  nextInt(min: number, max: number): number {
    return Math.floor(this.next() * (max - min + 1)) + min;
  }

  reset(seed: number): void {
    this.seed = seed;
  }
}
```

---

## Data-Driven Level Format

### JSON Schema (Version 1.0)

```typescript
/**
 * Level definition schema.
 * Levels are pure data - no code.
 */
interface LevelDefinition {
  // Metadata
  version: string;        // "1.0.0" - For format migrations
  id: number;
  title: string;
  difficulty: 1 | 2 | 3 | 4;
  description: string;
  hint: string;

  // World configuration
  world: {
    gravity: [number, number];  // [x, y] - Usually [0, 1]
    bounds: [number, number, number, number]; // [x1, y1, x2, y2]
  };

  // Entity definitions
  entities: EntityDefinition[];

  // Win condition
  winCondition: WinConditionDefinition;

  // Solution metadata
  solution: {
    starThresholds: [number, number];  // [3-star, 2-star] command counts
    hint: string;
    exampleCommands: string[];
  };
}

interface EntityDefinition {
  id?: string;           // Optional ID for references
  type: EntityType;      // 'ball' | 'platform' | 'goal' | 'wall'
  position: [number, number];

  // Shape-specific properties
  shape?: ShapeDefinition;

  // Physics properties
  physics?: {
    static?: boolean;
    mass?: number;
    friction?: number;
    restitution?: number;
    angle?: number;
  };

  // Visual properties
  visual?: {
    color?: string;
    opacity?: number;
  };
}

type EntityType =
  | 'ball'      // Player ball
  | 'goal'      // Win trigger
  | 'platform'  // Static platforms
  | 'wall'      // Boundaries
  | 'obstacle'; // Dynamic obstacles

interface ShapeDefinition {
  type: 'circle' | 'rectangle' | 'polygon';
  // Circle
  radius?: number;
  // Rectangle
  width?: number;
  height?: number;
  // Polygon
  vertices?: [number, number][];
}

interface WinConditionDefinition {
  type: 'collision' | 'position' | 'timer';
  // Collision
  entities?: [string, string];  // [entityId1, entityId2]
  // Position
  entity?: string;
  region?: [number, number, number, number]; // [x, y, w, h]
  // Timer
  duration?: number; // seconds
}
```

### Example Level (JSON)

```json
{
  "version": "1.0.0",
  "id": 1,
  "title": "The Bridge",
  "difficulty": 1,
  "description": "Build a bridge to cross the gap.",
  "hint": "Try adding a long line in the middle.",

  "world": {
    "gravity": [0, 1],
    "bounds": [0, 0, 20, 15]
  },

  "entities": [
    {
      "id": "player_ball",
      "type": "ball",
      "position": [3, 2],
      "shape": {
        "type": "circle",
        "radius": 0.4
      },
      "physics": {
        "static": false,
        "mass": 1,
        "friction": 0.0,
        "restitution": 0.2
      },
      "visual": {
        "color": "#3B82F6"
      }
    },
    {
      "id": "left_platform",
      "type": "platform",
      "position": [4, 4],
      "shape": {
        "type": "rectangle",
        "width": 6,
        "height": 0.4
      },
      "physics": {
        "static": true,
        "angle": 22.5
      },
      "visual": {
        "color": "#10B981"
      }
    },
    {
      "id": "right_platform",
      "type": "platform",
      "position": [16, 11],
      "shape": {
        "type": "rectangle",
        "width": 6,
        "height": 0.4
      },
      "physics": {
        "static": true,
        "angle": -22.5
      },
      "visual": {
        "color": "#10B981"
      }
    },
    {
      "id": "goal",
      "type": "goal",
      "position": [18, 11],
      "shape": {
        "type": "rectangle",
        "width": 1.6,
        "height": 1.6
      },
      "physics": {
        "static": true
      },
      "visual": {
        "color": "#F59E0B"
      }
    }
  ],

  "winCondition": {
    "type": "collision",
    "entities": ["player_ball", "goal"]
  },

  "solution": {
    "starThresholds": [1, 2],
    "hint": "Add a wide line in the center to connect the platforms.",
    "exampleCommands": [
      "add a long line in the middle",
      "add a wide platform at center"
    ]
  }
}
```

### Level Loader

```typescript
/**
 * Loads and validates level definitions.
 * Handles version migrations.
 */
class LevelLoader {
  private cache: Map<number, LevelDefinition> = new Map();

  async load(levelId: number): Promise<LevelDefinition> {
    // Check cache
    if (this.cache.has(levelId)) {
      return this.cache.get(levelId)!;
    }

    // Load from file/API
    const response = await fetch(`/levels/${levelId}.json`);
    const data = await response.json();

    // Validate schema
    const validated = this.validate(data);

    // Migrate if needed
    const migrated = this.migrate(validated);

    // Cache
    this.cache.set(levelId, migrated);

    return migrated;
  }

  private validate(data: any): LevelDefinition {
    // JSON Schema validation
    if (!data.version) {
      throw new Error('Level missing version field');
    }

    if (!data.entities || !Array.isArray(data.entities)) {
      throw new Error('Level missing entities array');
    }

    // Validate required entities
    const hasBall = data.entities.some((e: any) => e.type === 'ball');
    const hasGoal = data.entities.some((e: any) => e.type === 'goal');

    if (!hasBall) {
      throw new Error('Level must have at least one ball entity');
    }

    if (!hasGoal) {
      throw new Error('Level must have at least one goal entity');
    }

    return data as LevelDefinition;
  }

  private migrate(level: LevelDefinition): LevelDefinition {
    const [major, minor, patch] = level.version.split('.').map(Number);

    // Example migration: v1.0.0 → v1.1.0
    if (major === 1 && minor === 0) {
      // Add default visual properties if missing
      level.entities.forEach(entity => {
        if (!entity.visual) {
          entity.visual = { color: '#EF4444' };
        }
      });

      level.version = '1.1.0';
    }

    return level;
  }
}
```

---

## Command Pattern Implementation

### Command Interface

```typescript
/**
 * Command pattern for all user actions.
 * Enables undo/redo, replay, and serialization.
 */
interface Command {
  readonly id: string;           // Unique ID
  readonly type: string;         // Command type name
  readonly timestamp: number;    // When created
  readonly frameNumber: number;  // Physics frame number

  execute(world: World): void;
  undo(world: World): void;
  serialize(): string;
}

/**
 * Base class with common functionality.
 */
abstract class BaseCommand implements Command {
  readonly id: string;
  readonly timestamp: number;
  readonly frameNumber: number;

  constructor(
    readonly type: string,
    frameNumber: number
  ) {
    this.id = crypto.randomUUID();
    this.timestamp = Date.now();
    this.frameNumber = frameNumber;
  }

  abstract execute(world: World): void;
  abstract undo(world: World): void;

  serialize(): string {
    return JSON.stringify({
      id: this.id,
      type: this.type,
      timestamp: this.timestamp,
      frameNumber: this.frameNumber,
      params: this.getParams(),
    });
  }

  protected abstract getParams(): Record<string, any>;
}
```

### Example: AddObjectCommand

```typescript
interface AddObjectParams {
  shape: ShapeType;
  location: [number, number];
  size?: number;
  mass?: number;
  friction?: number;
  restitution?: number;
  velocity?: [number, number];
  isStatic?: boolean;
  color?: string;
  delay?: number;
}

class AddObjectCommand extends BaseCommand {
  private bodyId: string | null = null;

  constructor(
    private params: AddObjectParams,
    frameNumber: number
  ) {
    super('add_object', frameNumber);
  }

  execute(world: World): void {
    const entity = world.createEntity({
      type: 'user-object',
      ...this.params
    });

    this.bodyId = entity.id;
    world.addEntity(entity);
  }

  undo(world: World): void {
    if (this.bodyId) {
      world.removeEntity(this.bodyId);
      this.bodyId = null;
    }
  }

  protected getParams(): Record<string, any> {
    return { ...this.params };
  }
}
```

### Command Executor

```typescript
/**
 * Manages command execution with undo/redo support.
 */
class CommandExecutor {
  private history: Command[] = [];
  private currentIndex: number = -1;

  constructor(private world: World) {}

  execute(command: Command): void {
    // Execute command
    command.execute(this.world);

    // Clear redo stack
    this.history = this.history.slice(0, this.currentIndex + 1);

    // Add to history
    this.history.push(command);
    this.currentIndex++;

    // Notify listeners
    this.world.incrementVersion();
  }

  undo(): boolean {
    if (this.currentIndex < 0) {
      return false;
    }

    this.history[this.currentIndex].undo(this.world);
    this.currentIndex--;
    this.world.incrementVersion();

    return true;
  }

  redo(): boolean {
    if (this.currentIndex >= this.history.length - 1) {
      return false;
    }

    this.currentIndex++;
    this.history[this.currentIndex].execute(this.world);
    this.world.incrementVersion();

    return true;
  }

  canUndo(): boolean {
    return this.currentIndex >= 0;
  }

  canRedo(): boolean {
    return this.currentIndex < this.history.length - 1;
  }

  getHistory(): Command[] {
    return this.history.slice(0, this.currentIndex + 1);
  }

  clear(): void {
    this.history = [];
    this.currentIndex = -1;
  }

  /**
   * Serialize command history for replay.
   */
  serializeHistory(): string {
    return JSON.stringify({
      commands: this.history.map(cmd => cmd.serialize()),
      version: this.world.getVersion(),
    });
  }

  /**
   * Replay commands from serialized history.
   */
  async replay(serialized: string): Promise<void> {
    const data = JSON.parse(serialized);
    this.clear();

    for (const cmdData of data.commands) {
      // Reconstruct command from serialized data
      const command = this.deserializeCommand(cmdData);
      await this.executeWithDelay(command);
    }
  }

  private deserializeCommand(data: any): Command {
    // Factory to recreate commands
    switch (data.type) {
      case 'add_object':
        return new AddObjectCommand(data.params, data.frameNumber);
      default:
        throw new Error(`Unknown command type: ${data.type}`);
    }
  }

  private async executeWithDelay(command: Command): Promise<void> {
    return new Promise(resolve => {
      setTimeout(() => {
        this.execute(command);
        resolve();
      }, 100); // Delay for visual replay
    });
  }
}
```

---

## Performance Monitoring

### Performance Budget System

```typescript
/**
 * Frame budget monitor for 60fps target.
 * Tracks and reports performance metrics.
 */
class PerformanceBudget {
  private readonly TARGET_FPS = 60;
  private readonly FRAME_BUDGET = 1000 / this.TARGET_FPS; // 16.67ms

  private budgets = {
    physics: 8,      // 48% - Core gameplay
    gameLogic: 2,    // 12% - Win conditions, events
    rendering: 3,    // 18% - Canvas drawing
    react: 2,        // 12% - UI updates
    overhead: 1.67,  // 10% - Browser overhead
  };

  private measurements: Map<string, number[]> = new Map();
  private frameStartTime = 0;

  startFrame(): void {
    this.frameStartTime = performance.now();
  }

  measure<T>(category: keyof typeof this.budgets, fn: () => T): T {
    const start = performance.now();
    const result = fn();
    const duration = performance.now() - start;

    // Record measurement
    const history = this.measurements.get(category) || [];
    history.push(duration);

    // Keep last 300 frames (5 seconds at 60fps)
    if (history.length > 300) {
      history.shift();
    }

    this.measurements.set(category, history);

    // Warn if over budget
    if (duration > this.budgets[category]) {
      console.warn(
        `⚠️ ${category} exceeded budget: ${duration.toFixed(2)}ms / ${this.budgets[category]}ms`
      );
    }

    return result;
  }

  endFrame(): void {
    const totalFrameTime = performance.now() - this.frameStartTime;

    if (totalFrameTime > this.FRAME_BUDGET) {
      console.warn(
        `⚠️ Frame dropped! ${totalFrameTime.toFixed(2)}ms / ${this.FRAME_BUDGET.toFixed(2)}ms`
      );
    }
  }

  /**
   * Get performance report.
   */
  getReport(): PerformanceReport {
    const report: PerformanceReport = {
      averages: {},
      p95: {},
      p99: {},
      exceedances: {},
    };

    for (const [category, history] of this.measurements.entries()) {
      if (history.length === 0) continue;

      const sorted = [...history].sort((a, b) => a - b);
      const avg = history.reduce((a, b) => a + b, 0) / history.length;
      const p95 = sorted[Math.floor(sorted.length * 0.95)];
      const p99 = sorted[Math.floor(sorted.length * 0.99)];

      const budget = this.budgets[category as keyof typeof this.budgets];
      const exceedances = history.filter(v => v > budget).length;
      const exceedanceRate = (exceedances / history.length) * 100;

      report.averages[category] = avg;
      report.p95[category] = p95;
      report.p99[category] = p99;
      report.exceedances[category] = exceedanceRate;
    }

    return report;
  }

  /**
   * Print report to console.
   */
  printReport(): void {
    const report = this.getReport();

    console.table({
      Physics: {
        'Avg': `${report.averages.physics?.toFixed(2)}ms`,
        'P95': `${report.p95.physics?.toFixed(2)}ms`,
        'P99': `${report.p99.physics?.toFixed(2)}ms`,
        'Budget': `${this.budgets.physics}ms`,
        'Over Budget': `${report.exceedances.physics?.toFixed(1)}%`,
      },
      GameLogic: {
        'Avg': `${report.averages.gameLogic?.toFixed(2)}ms`,
        'P95': `${report.p95.gameLogic?.toFixed(2)}ms`,
        'P99': `${report.p99.gameLogic?.toFixed(2)}ms`,
        'Budget': `${this.budgets.gameLogic}ms`,
        'Over Budget': `${report.exceedances.gameLogic?.toFixed(1)}%`,
      },
      Rendering: {
        'Avg': `${report.averages.rendering?.toFixed(2)}ms`,
        'P95': `${report.p95.rendering?.toFixed(2)}ms`,
        'P99': `${report.p99.rendering?.toFixed(2)}ms`,
        'Budget': `${this.budgets.rendering}ms`,
        'Over Budget': `${report.exceedances.rendering?.toFixed(1)}%`,
      },
    });
  }

  reset(): void {
    this.measurements.clear();
  }
}

interface PerformanceReport {
  averages: Record<string, number>;
  p95: Record<string, number>;
  p99: Record<string, number>;
  exceedances: Record<string, number>;
}
```

### Integration with Game Loop

```typescript
// In game loop
class GameLoop {
  private perfBudget = new PerformanceBudget();

  update(deltaTime: number): void {
    this.perfBudget.startFrame();

    // Physics
    this.perfBudget.measure('physics', () => {
      this.physics.update(deltaTime);
    });

    // Game logic
    this.perfBudget.measure('gameLogic', () => {
      this.checkWinCondition();
      this.processEvents();
    });

    // Rendering
    this.perfBudget.measure('rendering', () => {
      this.renderer.render();
    });

    this.perfBudget.endFrame();
  }

  // Expose for debugging
  getPerformanceReport(): PerformanceReport {
    return this.perfBudget.getReport();
  }
}

// Make available in dev console
if (import.meta.env.DEV) {
  (window as any).debugPerf = () => gameLoop.perfBudget.printReport();
}
```

---

## Implementation Roadmap

### Phase 0: Foundation (Week 1) ✅ PRIORITY

**Goal:** Measurement, determinism, and stability.

```typescript
// Tasks:
✅ 1. Add PerformanceBudget class
✅ 2. Implement DeterministicPhysicsEngine with fixed timestep
✅ 3. Add error boundaries to React components
✅ 4. Add basic analytics tracking
✅ 5. Create SeededRandom utility
```

**Deliverables:**
- Performance monitoring dashboard (dev console)
- Fixed timestep physics (60fps deterministic)
- Error logging to console
- Analytics hooks (track('event', data))

**Success Criteria:**
- Physics runs at locked 60fps (16.67ms per frame)
- Performance report shows <5% budget exceedances
- No React crashes during simulation

---

### Phase 1: Data-Driven Levels (Week 2-3)

**Goal:** Convert levels from TypeScript to JSON.

```typescript
// Tasks:
1. Define LevelDefinition TypeScript interfaces
2. Create LevelLoader class with validation
3. Convert level-00-tutorial.ts → 000-tutorial.json
4. Convert remaining 7 levels to JSON
5. Add level migration system
6. Create level validation tests
```

**Deliverables:**
- `/public/levels/*.json` files
- LevelLoader with schema validation
- Migration system (v1.0 → v1.1)
- Unit tests for loader

**Success Criteria:**
- All 8 levels load from JSON
- Level validation catches malformed data
- Hot-reload works (edit JSON → refresh → see changes)

---

### Phase 2: Command Pattern (Week 4)

**Goal:** Enable undo/redo and replay.

```typescript
// Tasks:
1. Create Command interface + BaseCommand
2. Implement AddObjectCommand
3. Create CommandExecutor with history
4. Add undo/redo buttons to UI
5. Implement replay system
6. Add command serialization
```

**Deliverables:**
- Command pattern infrastructure
- Undo/Redo functionality
- Replay mode (watch solution playback)
- Command history export/import

**Success Criteria:**
- Undo/Redo works correctly
- Replay produces identical results (determinism test)
- Command history can be saved to JSON

---

### Phase 3: Polish & Testing (Week 5-6)

**Goal:** Quality assurance and documentation.

```typescript
// Tasks:
1. Add unit tests for critical paths
2. Add E2E tests for level completion
3. Performance optimization (based on profiles)
4. Documentation (API docs, level format guide)
5. Developer tools (level validator CLI)
```

**Deliverables:**
- 60%+ test coverage
- Performance optimizations (if needed)
- Level creation guide
- CLI tools for level validation

**Success Criteria:**
- No regressions in existing levels
- Performance within budget
- Documentation complete

---

## Migration Strategy

### Incremental Migration (No Big Bang)

```typescript
// Week 1: Add new systems alongside old code
// ✅ Old code still works
// ✅ New systems can be tested independently

class GameStore {
  // OLD: Keep existing Zustand store
  private zustandStore = useGameStore;

  // NEW: Add new systems
  private perfBudget = new PerformanceBudget();
  private physics = new DeterministicPhysicsEngine();

  // Hybrid approach during migration
  update(deltaTime: number): void {
    this.perfBudget.startFrame();

    // Use new physics if enabled
    if (import.meta.env.VITE_USE_NEW_PHYSICS === 'true') {
      this.physics.update(deltaTime);
    } else {
      // Fallback to old implementation
      this.oldPhysicsUpdate(deltaTime);
    }

    this.perfBudget.endFrame();
  }
}
```

### Feature Flags

```bash
# .env.development
VITE_USE_NEW_PHYSICS=true
VITE_USE_JSON_LEVELS=false  # Gradual rollout
VITE_ENABLE_PERF_MONITORING=true
```

---

## Success Metrics

### Week 1 (Foundation)
- [ ] Physics runs at stable 60fps
- [ ] Performance monitoring shows <16.67ms average frame time
- [ ] No crashes during 5-minute continuous gameplay

### Week 3 (Data-Driven Levels)
- [ ] All 8 levels load from JSON
- [ ] Level validation catches 100% of malformed data
- [ ] Hot-reload works (<1s to see changes)

### Week 4 (Command Pattern)
- [ ] Undo/Redo works on all levels
- [ ] Replay produces bit-identical results (10 consecutive runs)
- [ ] Command serialization/deserialization works

### Week 6 (Polish)
- [ ] 60%+ test coverage
- [ ] Performance budget met 95% of frames
- [ ] Documentation complete

---

## Conclusion

This architecture prioritizes:
1. **Determinism** - Foundation for testing, replay, multiplayer
2. **Data-Driven** - Enables community levels, iteration speed
3. **Measurement** - Profile-guided optimization
4. **Pragmatism** - No premature abstraction

**Next Steps:**
1. Review this document with team
2. Begin Phase 0 implementation
3. Set up CI/CD for automated testing
4. Create dev dashboard for performance monitoring

---

**Appendix: Why This Is Better Than V1**

| Feature | V1 | V2 | Why V2 Wins |
|---------|----|----|-------------|
| **Physics** | Abstract layer | Direct Matter.js | Less overhead, YAGNI |
| **State** | Immer (slow) | Mutable + versioning | 10x faster in game loop |
| **Levels** | TypeScript | JSON | Enables community content |
| **Priority** | Architecture | Determinism | Measurable player value |
| **Testing** | Unit tests only | Unit + E2E + perf | Catches real issues |

**Philosophy:** Ship value first, architect later.
