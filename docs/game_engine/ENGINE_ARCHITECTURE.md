# FunctionGemma Physics Playground - Engine Architecture Vision

**Document Type:** Technical Architecture Strategy
**Role:** Chief Architect
**Version:** 1.0
**Date:** 2026-01-12
**Stakeholders:** Engineering Team, CTO, Product Owner

---

## Executive Summary

This document outlines the long-term architectural vision for the FunctionGemma Physics Playground engine. It establishes technical principles, design patterns, and scalability strategies to support the game's evolution from a prototype (8 levels) to a full-featured platform (50+ levels, community content, multiplayer).

**Key Architectural Goals:**
1. **Separation of Concerns** - Clear boundaries between Engine, Game Logic, and Content
2. **Extensibility** - Plugin architecture for new mechanics without core rewrites
3. **Performance** - Support 100+ simultaneous physics bodies at 60fps
4. **Type Safety** - Leverage TypeScript for maintainability
5. **AI-First Design** - Optimize for NLP-to-function-call pipeline

---

## Table of Contents

1. [Current State Assessment](#current-state-assessment)
2. [Architectural Principles](#architectural-principles)
3. [System Layers](#system-layers)
4. [Core Engine Components](#core-engine-components)
5. [Plugin System Design](#plugin-system-design)
6. [Data Flow Architecture](#data-flow-architecture)
7. [Performance Optimization Strategy](#performance-optimization-strategy)
8. [Testing & Quality Assurance](#testing--quality-assurance)
9. [Deployment & Infrastructure](#deployment--infrastructure)
10. [Migration Path](#migration-path)

---

## Current State Assessment

### What We Have (MVP - v0.1)

**Tech Stack:**
- **Frontend:** React 18 + TypeScript (strict mode)
- **State Management:** TanStack Query (server) + Zustand (client)
- **Physics Engine:** Matter.js 0.20.0
- **Build Tool:** Vite 7.2.4
- **Styling:** Tailwind CSS 3.4.17

**Architecture Pattern:** Monolithic frontend with external API

```
┌─────────────────────────────────────┐
│         React Application           │
│  ┌──────────┐      ┌──────────┐    │
│  │ UI Layer │◄────►│Game Logic│    │
│  └──────────┘      └──────────┘    │
│                          │          │
│                    ┌──────────┐    │
│                    │Matter.js │    │
│                    │ Physics  │    │
│                    └──────────┘    │
└─────────────────────────────────────┘
              │
              ▼
     ┌─────────────────┐
     │  FastAPI Backend│
     │  (FunctionGemma)│
     └─────────────────┘
```

### Technical Debt Identified

1. **Tight Coupling**
   - Level definitions mixed with setup code
   - Physics engine lifecycle tied to React lifecycle
   - UI components aware of game state structure

2. **Limited Extensibility**
   - No plugin system for new mechanics
   - Hard-coded tool system (`Tools.add` only)
   - Level format not standardized

3. **Performance Concerns**
   - All physics bodies rendered every frame
   - No object pooling
   - No spatial partitioning

4. **Testing Gaps**
   - No unit tests for game logic
   - No integration tests for physics
   - No automated level validation

---

## Architectural Principles

### 1. **Entity-Component-System (ECS) Lite**

**Why:** Separates data (components) from behavior (systems) for better composition and testing.

**How:**
```typescript
// Entity = GameObject with ID
interface Entity {
  id: string;
  components: Map<string, Component>;
}

// Component = Pure data
interface TransformComponent {
  type: 'transform';
  position: [number, number];
  rotation: number;
  scale: number;
}

interface PhysicsComponent {
  type: 'physics';
  body: Matter.Body;
  mass: number;
  friction: number;
}

// System = Behavior
interface System {
  update(entities: Entity[], deltaTime: number): void;
}

class PhysicsSystem implements System {
  update(entities: Entity[], dt: number) {
    // Update all entities with PhysicsComponent
  }
}
```

**Benefits:**
- Easy to add new components (e.g., `AIComponent`, `ParticleComponent`)
- Systems can run in parallel (future web workers)
- Better serialization (save/load game state)

---

### 2. **Command Pattern for User Actions**

**Why:** Decouple user intent from execution. Enable undo/redo, replay, and recording.

**How:**
```typescript
interface Command {
  execute(world: World): void;
  undo(world: World): void;
  serialize(): string;
}

class AddObjectCommand implements Command {
  constructor(private params: AddParams) {}

  execute(world: World) {
    const entity = EntityFactory.create(this.params);
    world.addEntity(entity);
  }

  undo(world: World) {
    world.removeEntity(this.entityId);
  }

  serialize(): string {
    return JSON.stringify({ type: 'add', params: this.params });
  }
}

// Usage
commandQueue.push(new AddObjectCommand(params));
commandQueue.execute(); // Run all commands
commandQueue.undo(); // Revert last command
```

**Benefits:**
- Enables undo/redo (future feature)
- Replay system (show solution playback)
- Network sync for multiplayer
- Command history for analytics

---

### 3. **Data-Driven Level Design**

**Why:** Levels should be pure data, not code. Enables level editor, community content, and procedural generation.

**Current:** Levels are TypeScript functions
**Target:** Levels are JSON/YAML files

```yaml
# levels/001-the-bridge.yaml
id: 1
title: "The Bridge"
difficulty: 1
description: "Build a bridge to cross the gap."

world:
  gravity: [0, 1]
  bounds: [0, 0, 20, 15]

entities:
  - type: platform
    position: [4, 4]
    size: [6, 0.4]
    angle: 22.5
    static: true

  - type: ball
    id: player_ball
    position: [3, 2]
    radius: 0.4
    physics:
      friction: 0.0
      restitution: 0.2

  - type: goal
    position: [18, 11]
    size: [1.6, 1.6]
    sensor: true

win_condition:
  type: collision
  entities: [player_ball, goal]

solution:
  star_thresholds: [1, 2]
  hint: "Add a wide line in the center to connect the platforms."
  example: "add a long line in the middle"
```

**Benefits:**
- Non-programmers can create levels
- Version control friendly (git diff works)
- Easy to validate and test
- Hot-reload during development

---

### 4. **Plugin Architecture for Mechanics**

**Why:** New mechanics shouldn't require core engine changes.

**How:**
```typescript
interface GamePlugin {
  name: string;
  version: string;

  // Lifecycle hooks
  onLoad(engine: Engine): void;
  onUnload(engine: Engine): void;

  // Extend functionality
  registerComponents?(): ComponentDefinition[];
  registerSystems?(): System[];
  registerCommands?(): CommandDefinition[];
  registerTools?(): ToolDefinition[];
}

// Example: Gravity modifier plugin
class GravityModPlugin implements GamePlugin {
  name = 'gravity-modifier';
  version = '1.0.0';

  onLoad(engine: Engine) {
    engine.commandRegistry.register('modify_gravity', {
      execute: (params) => {
        engine.world.gravity = params.gravity;
      }
    });
  }

  registerCommands() {
    return [{
      name: 'change_gravity',
      schema: {
        direction: { type: 'enum', values: ['up', 'down', 'left', 'right'] },
        strength: { type: 'number', min: 0, max: 2 }
      }
    }];
  }
}

// Usage
engine.loadPlugin(new GravityModPlugin());
```

**Benefits:**
- Core engine stays stable
- Features can be toggled on/off
- Third-party plugins possible (community mods)
- Easier testing (test plugin in isolation)

---

### 5. **Immutable State Management**

**Why:** Predictable state changes, easier debugging, time-travel debugging.

**How:** Use Zustand with Immer middleware

```typescript
import { produce } from 'immer';

const useGameStore = create<GameState>()(
  immer((set) => ({
    entities: [],

    addEntity: (entity) => set(
      produce((draft) => {
        draft.entities.push(entity);
      })
    ),

    removeEntity: (id) => set(
      produce((draft) => {
        draft.entities = draft.entities.filter(e => e.id !== id);
      })
    )
  }))
);
```

**Benefits:**
- No accidental mutations
- Easy to implement undo/redo
- Better debugging (state snapshots)
- Simplifies React rendering (referential equality)

---

## System Layers

### Layer Architecture

```
┌─────────────────────────────────────────────────────┐
│              PRESENTATION LAYER (React)             │
│  ┌──────────┐  ┌──────────┐  ┌──────────────────┐  │
│  │  UI      │  │ Canvas   │  │ Editor (future)  │  │
│  │Components│  │Renderer  │  │                  │  │
│  └──────────┘  └──────────┘  └──────────────────┘  │
└─────────────────────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────┐
│              GAME LOGIC LAYER                       │
│  ┌──────────┐  ┌──────────┐  ┌──────────────────┐  │
│  │ Level    │  │ Command  │  │  Win Condition   │  │
│  │ Manager  │  │ System   │  │  Checker         │  │
│  └──────────┘  └──────────┘  └──────────────────┘  │
│  ┌──────────┐  ┌──────────┐  ┌──────────────────┐  │
│  │ Entity   │  │ System   │  │  Event           │  │
│  │ Manager  │  │ Runner   │  │  Bus             │  │
│  └──────────┘  └──────────┘  └──────────────────┘  │
└─────────────────────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────┐
│              PHYSICS LAYER                          │
│  ┌──────────────────────────────────────────────┐  │
│  │        Matter.js Engine (abstracted)         │  │
│  │  ┌──────────┐  ┌──────────┐  ┌───────────┐  │  │
│  │  │Collision │  │Constraints│  │  Solver   │  │  │
│  │  └──────────┘  └──────────┘  └───────────┘  │  │
│  └──────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────┐
│              SERVICES LAYER                         │
│  ┌──────────┐  ┌──────────┐  ┌──────────────────┐  │
│  │ API      │  │Analytics │  │  Storage         │  │
│  │ Client   │  │ Tracker  │  │  (LocalStorage)  │  │
│  └──────────┘  └──────────┘  └──────────────────┘  │
└─────────────────────────────────────────────────────┘
```

### Layer Communication Rules

1. **Downward dependencies only** (no circular deps)
2. **Services layer is side-effect boundary**
3. **Game Logic is pure** (no I/O, testable)
4. **Presentation subscribes to state** (reactive)

---

## Core Engine Components

### 1. **World Manager**

**Responsibility:** Owns all game state

```typescript
class World {
  private entities: Map<string, Entity> = new Map();
  private systems: System[] = [];
  private eventBus: EventBus;

  // Entity management
  addEntity(entity: Entity): void;
  removeEntity(id: string): void;
  getEntity(id: string): Entity | undefined;
  queryEntities(filter: ComponentFilter): Entity[];

  // System management
  registerSystem(system: System): void;
  update(deltaTime: number): void;

  // Serialization
  serialize(): WorldState;
  deserialize(state: WorldState): void;
}
```

**Key Features:**
- Entity registry with O(1) lookup
- System execution order (Physics → Game Logic → Rendering)
- Event-driven communication between systems

---

### 2. **Physics Abstraction Layer**

**Responsibility:** Wrap Matter.js to allow engine swapping

```typescript
interface PhysicsEngine {
  createBody(def: BodyDefinition): PhysicsBody;
  destroyBody(body: PhysicsBody): void;
  step(deltaTime: number): void;
  setGravity(gravity: Vector2): void;

  // Queries
  raycast(from: Vector2, to: Vector2): RaycastHit[];
  overlapCircle(center: Vector2, radius: number): PhysicsBody[];
}

class MatterPhysicsEngine implements PhysicsEngine {
  private engine: Matter.Engine;

  // Implementation wraps Matter.js
  createBody(def: BodyDefinition): PhysicsBody {
    const body = Matter.Bodies.rectangle(/*...*/);
    return new MatterPhysicsBody(body);
  }
}
```

**Benefits:**
- Can swap to Box2D, Rapier, or custom physics
- Easier to mock for testing
- Consistent API across game code

---

### 3. **Level Loader**

**Responsibility:** Parse level files and instantiate world

```typescript
class LevelLoader {
  async load(levelId: string): Promise<Level> {
    // 1. Fetch level definition (JSON/YAML)
    const def = await this.fetchLevelDef(levelId);

    // 2. Validate schema
    this.validate(def);

    // 3. Create entities
    const entities = def.entities.map(e => EntityFactory.create(e));

    // 4. Setup win condition
    const winCondition = WinConditionFactory.create(def.win_condition);

    return new Level(levelId, entities, winCondition, def.metadata);
  }

  private validate(def: LevelDefinition): void {
    // JSON Schema validation
    // Ensure all required entities exist (ball, goal)
    // Check bounds, etc.
  }
}
```

**Features:**
- Async loading (support streaming in future)
- Validation with helpful error messages
- Version migration (upgrade old level formats)

---

### 4. **Command System**

**Responsibility:** Execute user actions

```typescript
class CommandExecutor {
  private history: Command[] = [];
  private currentIndex: number = -1;

  async execute(command: Command): Promise<void> {
    await command.execute(this.world);
    this.history = this.history.slice(0, this.currentIndex + 1);
    this.history.push(command);
    this.currentIndex++;
  }

  async undo(): Promise<void> {
    if (this.currentIndex < 0) return;
    await this.history[this.currentIndex].undo(this.world);
    this.currentIndex--;
  }

  async redo(): Promise<void> {
    if (this.currentIndex >= this.history.length - 1) return;
    this.currentIndex++;
    await this.history[this.currentIndex].execute(this.world);
  }
}
```

**Features:**
- Full undo/redo support
- Command history (for replay)
- Async execution (supports animations)

---

### 5. **Rendering Pipeline**

**Responsibility:** Draw world state to canvas

```typescript
class Renderer {
  private layers: RenderLayer[] = [];

  render(world: World, canvas: HTMLCanvasElement): void {
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Render in order (background → entities → UI)
    for (const layer of this.layers) {
      layer.render(ctx, world);
    }
  }
}

// Example layers
class GridLayer implements RenderLayer {
  render(ctx: CanvasRenderingContext2D, world: World) {
    // Draw grid
  }
}

class EntityLayer implements RenderLayer {
  render(ctx: CanvasRenderingContext2D, world: World) {
    world.queryEntities({ has: ['transform', 'renderable'] })
      .forEach(entity => this.renderEntity(ctx, entity));
  }
}

class DebugLayer implements RenderLayer {
  render(ctx: CanvasRenderingContext2D, world: World) {
    // Draw velocity arrows, collision boxes, etc.
  }
}
```

**Features:**
- Layer compositing
- Culling (don't render off-screen entities)
- Debug rendering (toggle on/off)

---

## Plugin System Design

### Plugin Lifecycle

```typescript
enum PluginState {
  UNLOADED,
  LOADING,
  LOADED,
  ACTIVE,
  ERROR
}

class PluginManager {
  private plugins: Map<string, PluginInstance> = new Map();

  async load(plugin: GamePlugin): Promise<void> {
    // 1. Validate plugin (version compatibility)
    this.validatePlugin(plugin);

    // 2. Initialize
    plugin.onLoad(this.engine);

    // 3. Register components, systems, etc.
    if (plugin.registerComponents) {
      plugin.registerComponents().forEach(c =>
        this.engine.componentRegistry.register(c)
      );
    }

    // 4. Mark as loaded
    this.plugins.set(plugin.name, {
      plugin,
      state: PluginState.LOADED,
      loadedAt: Date.now()
    });
  }

  async unload(pluginName: string): Promise<void> {
    const instance = this.plugins.get(pluginName);
    if (!instance) return;

    // Cleanup
    instance.plugin.onUnload(this.engine);
    this.plugins.delete(pluginName);
  }
}
```

### Example Plugins

#### 1. Particle Effects Plugin
```typescript
class ParticlePlugin implements GamePlugin {
  name = 'particles';

  onLoad(engine: Engine) {
    engine.componentRegistry.register({
      name: 'particle_emitter',
      schema: {
        rate: 'number',
        lifetime: 'number',
        texture: 'string'
      }
    });

    engine.systemRegistry.register(new ParticleSystem());
  }
}
```

#### 2. Screen Shake Plugin
```typescript
class ScreenShakePlugin implements GamePlugin {
  name = 'screen-shake';

  onLoad(engine: Engine) {
    engine.eventBus.on('collision', (event) => {
      if (event.impulse > 10) {
        this.shake(engine.camera, 0.5, 10);
      }
    });
  }

  private shake(camera: Camera, duration: number, intensity: number) {
    // Implement camera shake
  }
}
```

#### 3. Save/Load Plugin
```typescript
class SaveLoadPlugin implements GamePlugin {
  name = 'save-load';

  onLoad(engine: Engine) {
    engine.commandRegistry.register('save_game', {
      execute: async (params) => {
        const state = engine.world.serialize();
        await storage.save(params.slot, state);
      }
    });

    engine.commandRegistry.register('load_game', {
      execute: async (params) => {
        const state = await storage.load(params.slot);
        engine.world.deserialize(state);
      }
    });
  }
}
```

---

## Data Flow Architecture

### Unidirectional Data Flow

```
┌──────────────┐
│  User Input  │ (NLP command)
└──────┬───────┘
       │
       ▼
┌──────────────────────────┐
│  API (FunctionGemma)     │ → Parse command
└──────────┬───────────────┘
           │
           ▼ (structured params)
    ┌──────────────┐
    │  Command     │ → AddObjectCommand
    │  Factory     │
    └──────┬───────┘
           │
           ▼
    ┌──────────────┐
    │  Command     │ → execute()
    │  Executor    │
    └──────┬───────┘
           │
           ▼
    ┌──────────────┐
    │  World       │ → addEntity()
    │  Manager     │
    └──────┬───────┘
           │
           ▼
    ┌──────────────┐
    │  Physics     │ → createBody()
    │  Engine      │
    └──────┬───────┘
           │
           ▼
    ┌──────────────┐
    │  Renderer    │ → draw()
    └──────┬───────┘
           │
           ▼
    ┌──────────────┐
    │  Canvas      │ (visual output)
    └──────────────┘
```

### State Synchronization

**Problem:** React state vs Game state desync

**Solution:** Single Source of Truth (Game World)

```typescript
// Game state is source of truth
class World {
  private state: WorldState;
  private subscribers: Set<(state: WorldState) => void> = new Set();

  subscribe(callback: (state: WorldState) => void): () => void {
    this.subscribers.add(callback);
    return () => this.subscribers.delete(callback);
  }

  private notifySubscribers() {
    this.subscribers.forEach(cb => cb(this.state));
  }

  update(dt: number) {
    // Update game logic
    // ...

    // Notify React
    this.notifySubscribers();
  }
}

// React hook
function useWorldState() {
  const [state, setState] = useState<WorldState>(() => world.getState());

  useEffect(() => {
    return world.subscribe(setState);
  }, []);

  return state;
}
```

---

## Performance Optimization Strategy

### 1. Object Pooling

**Problem:** Creating/destroying physics bodies is expensive

**Solution:** Reuse inactive bodies

```typescript
class BodyPool {
  private pool: Map<string, Matter.Body[]> = new Map();

  acquire(type: string, params: BodyParams): Matter.Body {
    const available = this.pool.get(type);

    if (available && available.length > 0) {
      const body = available.pop()!;
      this.reinitialize(body, params);
      return body;
    }

    return this.create(type, params);
  }

  release(type: string, body: Matter.Body): void {
    // Reset body state
    Matter.Body.setPosition(body, { x: -1000, y: -1000 });
    Matter.Body.setStatic(body, true);

    const pool = this.pool.get(type) || [];
    pool.push(body);
    this.pool.set(type, pool);
  }
}
```

**Expected Improvement:** 40-60% reduction in GC pauses

---

### 2. Spatial Partitioning

**Problem:** Checking all entities for collisions/queries is O(n²)

**Solution:** Quadtree for fast spatial queries

```typescript
class Quadtree {
  private bounds: Rect;
  private capacity: number;
  private entities: Entity[] = [];
  private divided: boolean = false;
  private children: Quadtree[] = [];

  insert(entity: Entity): void {
    if (!this.bounds.contains(entity.position)) return;

    if (this.entities.length < this.capacity) {
      this.entities.push(entity);
    } else {
      if (!this.divided) this.subdivide();

      this.children.forEach(child => child.insert(entity));
    }
  }

  query(range: Rect): Entity[] {
    const found: Entity[] = [];

    if (!this.bounds.intersects(range)) return found;

    // Check entities in this node
    this.entities.forEach(e => {
      if (range.contains(e.position)) {
        found.push(e);
      }
    });

    // Check children
    if (this.divided) {
      this.children.forEach(child => {
        found.push(...child.query(range));
      });
    }

    return found;
  }
}
```

**Expected Improvement:** Query time from O(n) to O(log n)

---

### 3. Frame Budget Management

**Goal:** Maintain 60fps (16.67ms per frame)

**Budget Allocation:**
- Physics: 6ms (40%)
- Game Logic: 3ms (20%)
- Rendering: 5ms (30%)
- Other: 2.67ms (16%)

**Implementation:**
```typescript
class FrameBudget {
  private budgets = {
    physics: 6,
    gameLogic: 3,
    rendering: 5
  };

  private measurements: Map<string, number> = new Map();

  measure(category: keyof typeof this.budgets, fn: () => void): void {
    const start = performance.now();
    fn();
    const duration = performance.now() - start;

    this.measurements.set(category, duration);

    if (duration > this.budgets[category]) {
      console.warn(`${category} exceeded budget: ${duration.toFixed(2)}ms`);
    }
  }

  getReport(): Record<string, number> {
    return Object.fromEntries(this.measurements);
  }
}
```

---

### 4. Rendering Optimization

**Techniques:**
1. **Dirty Rectangle** - Only redraw changed areas
2. **Culling** - Don't render off-screen entities
3. **Level of Detail** - Simplify distant objects
4. **Batch Rendering** - Group draw calls

```typescript
class OptimizedRenderer {
  private dirtyRegions: Rect[] = [];
  private camera: Camera;

  render(world: World, canvas: HTMLCanvasElement): void {
    const ctx = canvas.getContext('2d')!;
    const viewport = this.camera.getViewport();

    // Cull entities outside viewport
    const visible = world.queryEntities({
      within: viewport
    });

    // Sort by z-index for correct layering
    visible.sort((a, b) => a.zIndex - b.zIndex);

    // Batch render by material type
    const batches = this.batchByMaterial(visible);

    batches.forEach(batch => {
      ctx.save();
      this.setMaterial(ctx, batch.material);
      batch.entities.forEach(e => this.renderEntity(ctx, e));
      ctx.restore();
    });
  }
}
```

---

## Testing & Quality Assurance

### Testing Pyramid

```
        ┌────────┐
        │   E2E  │ (5% - Slow, full game scenarios)
        └────────┘
       ┌──────────┐
       │Integration│ (15% - System interactions)
       └──────────┘
      ┌────────────┐
      │    Unit    │ (80% - Individual functions)
      └────────────┘
```

### 1. Unit Tests (80%)

**Target:** All game logic, utilities, data transformations

```typescript
// Example: Location parser
describe('LocationParser', () => {
  it('should parse numeric coordinates', () => {
    expect(parseLocation('5, 3')).toEqual([5, 3]);
    expect(parseLocation('[10, 7]')).toEqual([10, 7]);
  });

  it('should parse descriptive locations', () => {
    expect(parseLocation('top-left')).toEqual([2, 2]);
    expect(parseLocation('center')).toEqual([10, 7.5]);
  });

  it('should handle invalid input gracefully', () => {
    expect(parseLocation('invalid')).toEqual([10, 7.5]); // default
  });
});
```

**Tools:** Vitest, Jest

---

### 2. Integration Tests (15%)

**Target:** System interactions, physics, rendering

```typescript
describe('Command Execution', () => {
  it('should add object to world when command executed', async () => {
    const world = new World();
    const command = new AddObjectCommand({
      shape: 'circle',
      location: [5, 3]
    });

    await command.execute(world);

    const entities = world.queryEntities({ type: 'circle' });
    expect(entities).toHaveLength(1);
    expect(entities[0].position).toEqual([5, 3]);
  });
});
```

---

### 3. E2E Tests (5%)

**Target:** Full game scenarios

```typescript
describe('Level Completion', () => {
  it('should win Level 1 with bridge solution', async () => {
    await game.loadLevel(1);
    await game.executeCommand('add a long line in the middle');
    await game.run();

    await waitFor(() => game.isLevelComplete());

    expect(game.getStars()).toBe(3);
  });
});
```

**Tools:** Playwright, Cypress

---

### 4. Visual Regression Testing

**Goal:** Catch rendering bugs

```typescript
// Use Percy or Chromatic
describe('Visual Regression', () => {
  it('should render level 1 correctly', async () => {
    await page.goto('/level/1');
    await percySnapshot('Level 1 - Initial State');

    await page.click('[data-testid="run-button"]');
    await page.waitForTimeout(1000);
    await percySnapshot('Level 1 - Mid Simulation');
  });
});
```

---

### 5. Performance Testing

**Goal:** Ensure frame rate targets met

```typescript
describe('Performance', () => {
  it('should maintain 60fps with 100 bodies', () => {
    const world = new World();

    // Add 100 random bodies
    for (let i = 0; i < 100; i++) {
      world.addEntity(EntityFactory.createRandomBody());
    }

    const measurements: number[] = [];

    for (let i = 0; i < 300; i++) { // 5 seconds at 60fps
      const start = performance.now();
      world.update(1/60);
      const duration = performance.now() - start;
      measurements.push(duration);
    }

    const avgFrameTime = measurements.reduce((a, b) => a + b) / measurements.length;
    expect(avgFrameTime).toBeLessThan(16.67); // 60fps
  });
});
```

---

## Deployment & Infrastructure

### Multi-Environment Strategy

```
┌────────────────────────────────────────────────┐
│  Development                                   │
│  - Local Vite server                          │
│  - Hot reload                                 │
│  - Debug tools enabled                        │
└────────────────────────────────────────────────┘
                   │
                   ▼
┌────────────────────────────────────────────────┐
│  Staging                                       │
│  - Vercel preview deploy                      │
│  - Production build                           │
│  - Analytics enabled                          │
└────────────────────────────────────────────────┘
                   │
                   ▼
┌────────────────────────────────────────────────┐
│  Production                                    │
│  - CDN (Cloudflare/Vercel)                   │
│  - Global edge network                        │
│  - Error monitoring (Sentry)                  │
└────────────────────────────────────────────────┘
```

### Build Pipeline

```yaml
# .github/workflows/deploy.yml
name: Deploy

on:
  push:
    branches: [main]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3

      # 1. Type check
      - run: npm run type-check

      # 2. Lint
      - run: npm run lint

      # 3. Unit tests
      - run: npm run test:unit

      # 4. Build
      - run: npm run build

      # 5. E2E tests (on built version)
      - run: npm run test:e2e

      # 6. Deploy to Vercel
      - uses: vercel/action@v1
```

---

### Asset Pipeline

**Current:** All assets embedded in JS bundle
**Target:** Lazy-loaded assets with CDN

```typescript
class AssetLoader {
  private cache: Map<string, any> = new Map();
  private cdnUrl = 'https://cdn.example.com/assets/';

  async load<T>(assetPath: string): Promise<T> {
    if (this.cache.has(assetPath)) {
      return this.cache.get(assetPath);
    }

    const url = `${this.cdnUrl}${assetPath}`;
    const response = await fetch(url);
    const data = await response.json();

    this.cache.set(assetPath, data);
    return data;
  }
}

// Usage
const level = await assetLoader.load<LevelDefinition>('levels/001.json');
```

---

### Monitoring & Observability

**Metrics to Track:**
1. **Performance**
   - FPS distribution (p50, p90, p99)
   - Frame time breakdown
   - Memory usage

2. **User Behavior**
   - Level completion rates
   - Average attempts per level
   - Command patterns (most common phrases)

3. **Errors**
   - JavaScript errors (Sentry)
   - API failures
   - Physics simulation crashes

**Implementation:**
```typescript
class Analytics {
  track(event: string, properties: Record<string, any>): void {
    // Send to analytics service (Mixpanel, Amplitude)
    fetch('/api/analytics', {
      method: 'POST',
      body: JSON.stringify({ event, properties, timestamp: Date.now() })
    });
  }
}

// Usage
analytics.track('level_completed', {
  levelId: 1,
  stars: 3,
  attempts: 2,
  duration: 45.2
});
```

---

## Migration Path

### Phase 1: Refactor Current Codebase (Q1 2026)

**Goal:** Introduce architectural patterns without breaking changes

**Tasks:**
1. ✅ Add TypeScript strict mode
2. ✅ Implement TanStack Query + Zustand
3. 🔄 Extract game logic from React components
4. 🔄 Create EntityManager (wrap existing objects)
5. 🔄 Implement Command pattern for user actions

**Estimated Time:** 2-3 weeks

---

### Phase 2: Data-Driven Levels (Q2 2026)

**Goal:** Convert levels from code to JSON

**Tasks:**
1. Design level schema (JSON Schema)
2. Write Level → JSON converter
3. Implement LevelLoader
4. Validate all 8 levels
5. Document level format

**Estimated Time:** 3-4 weeks

---

### Phase 3: Plugin System (Q3 2026)

**Goal:** Enable extensibility

**Tasks:**
1. Design plugin interface
2. Implement PluginManager
3. Refactor existing systems as plugins
4. Create example plugins (particles, screen shake)
5. Document plugin API

**Estimated Time:** 4-6 weeks

---

### Phase 4: Performance Optimization (Q4 2026)

**Goal:** Support complex levels (100+ entities)

**Tasks:**
1. Implement object pooling
2. Add spatial partitioning (Quadtree)
3. Optimize renderer (culling, batching)
4. Profile and fix hotspots
5. Add performance tests

**Estimated Time:** 3-4 weeks

---

## Success Metrics

### Technical KPIs

| Metric | Current | Target (6 months) | Target (12 months) |
|--------|---------|-------------------|-------------------|
| **Frame Rate** | 60fps (8 entities) | 60fps (50 entities) | 60fps (100 entities) |
| **Load Time** | 2-3s | <1s | <500ms |
| **Bundle Size** | ~800KB | <500KB | <300KB (code split) |
| **Test Coverage** | 0% | 60% | 80% |
| **Build Time** | 15s | <10s | <5s |

### Code Quality

| Metric | Current | Target |
|--------|---------|--------|
| **Cyclomatic Complexity** | - | <10 per function |
| **TypeScript Strict** | ✅ | ✅ |
| **Linter Warnings** | - | 0 |
| **Tech Debt Ratio** | - | <5% |

---

## Conclusion

This architecture vision provides:
1. **Clear separation of concerns** (ECS-lite, layers)
2. **Extensibility** (plugin system)
3. **Data-driven design** (JSON levels)
4. **Performance path** (pooling, partitioning)
5. **Quality assurance** (testing pyramid)

**Next Steps:**
1. Review with engineering team
2. Prioritize Phase 1 refactor
3. Create detailed technical specs for each phase
4. Begin implementation with TDD approach

---

**Appendix A: Technology Alternatives Considered**

| Decision Point | Options Evaluated | Chosen | Rationale |
|---------------|------------------|--------|-----------|
| **State Management** | Redux, MobX, Zustand, Jotai | Zustand | Simplicity, performance, TypeScript support |
| **Physics Engine** | Matter.js, Box2D, Rapier | Matter.js | Browser-native, stable, good docs |
| **Rendering** | Canvas 2D, WebGL, Three.js | Canvas 2D | Sufficient for 2D, simpler |
| **Build Tool** | Webpack, Vite, Turbopack | Vite | Fast HMR, modern, simple config |
| **Testing** | Jest, Vitest, uvu | Vitest | Vite integration, fast |

---

**Document Approval:**
- [ ] Chief Architect
- [ ] Lead Engineer
- [ ] CTO

**Version History:**
- v1.0 (2026-01-12) - Initial architecture vision
