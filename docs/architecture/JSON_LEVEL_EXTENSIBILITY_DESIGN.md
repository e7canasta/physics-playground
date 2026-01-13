# JSON Level System - Extensibility Architecture

## Problem Statement

Current JSON schema v1.0.0 only supports **static level geometry**. Advanced levels require:
1. **Constraints** (chains, ropes, pendulums) - Newton's Cradle
2. **Delayed Spawning** (entities appearing mid-simulation) - Protect level projectiles
3. **Programmatic Behaviors** (rotation, oscillation, following paths) - Timing level

**Challenge:** How to extend the system without:
- Over-engineering
- Hardcoding every mechanic
- Making JSON too complex
- Breaking existing levels

---

## Design Principles

### 1. **Declarative over Imperative**
JSON describes **WHAT** should happen, not **HOW** it's implemented.

```json
❌ BAD (imperative):
{
  "code": "Matter.Body.rotate(entity, 0.01)"
}

✅ GOOD (declarative):
{
  "behavior": "rotate",
  "speed": 0.01
}
```

### 2. **Composition over Configuration**
Entities are composed of simple, reusable behaviors.

```json
✅ GOOD:
{
  "id": "windmill",
  "type": "obstacle",
  "behaviors": [
    { "type": "rotate", "speed": 0.01 },
    { "type": "oscillate", "axis": "y", "range": 2 }
  ]
}
```

### 3. **Open/Closed Principle**
Easy to add new mechanics without modifying core converter.

```typescript
// Adding new behavior requires:
// 1. Add type to schema
// 2. Add handler function
// 3. Register in behavior registry

const BEHAVIOR_HANDLERS = {
  rotate: handleRotateBehavior,
  oscillate: handleOscillateBehavior,
  // Easy to add: patrol, follow_path, shake, etc.
};
```

### 4. **YAGNI (You Aren't Gonna Need It)**
Only implement what we need **now**:
- ✅ Constraints (needed for Newton's Cradle)
- ✅ Delayed spawning (needed for Protect)
- ✅ Rotate behavior (needed for Timing)
- ✅ Oscillate behavior (needed for Timing)
- ❌ Pathfinding (don't need yet)
- ❌ AI behaviors (don't need yet)
- ❌ Particle systems (don't need yet)

---

## Proposed Schema v1.1.0

### High-Level Structure

```json
{
  "version": "1.1.0",
  "id": 5,
  "title": "Level Name",

  "world": { /* gravity, bounds */ },

  "entities": [
    {
      "id": "player",
      "type": "ball",
      "position": [10, 5],
      "shape": { /* ... */ },
      "physics": { /* ... */ },
      "visual": { /* ... */ },

      // NEW: Optional behaviors
      "behaviors": [
        { "type": "rotate", "speed": 0.01 },
        { "type": "oscillate", "axis": "x", "range": 5, "speed": 0.002 }
      ]
    }
  ],

  // NEW: Constraints system
  "constraints": [
    {
      "id": "chain_1",
      "type": "point",
      "pointA": [10, 2],
      "entityB": "pendulum_ball",
      "stiffness": 1.0,
      "length": 4.0
    }
  ],

  // NEW: Timed events
  "events": [
    {
      "delay": 1.0,
      "action": "spawn",
      "entity": {
        "type": "ball",
        "position": [5, 2],
        "physics": { "velocity": [10, 0] }
      }
    }
  ],

  "winCondition": { /* ... */ },
  "solution": { /* ... */ }
}
```

---

## Feature 1: Constraints

### Schema

```typescript
interface ConstraintDefinition {
  id: string;
  type: 'point' | 'distance' | 'revolute' | 'prismatic';

  // Point constraint (anchor to world position)
  pointA?: [number, number];
  entityA?: string;  // Reference entity ID

  // Target
  pointB?: [number, number];
  entityB?: string;

  // Properties
  stiffness?: number;
  damping?: number;
  length?: number;

  // Visual
  render?: {
    visible?: boolean;
    strokeColor?: string;
    lineWidth?: number;
  };
}
```

### JSON Example (Newton's Cradle)

```json
{
  "entities": [
    { "id": "ball_1", "type": "obstacle", "position": [8, 6] },
    { "id": "ball_2", "type": "obstacle", "position": [9, 6] },
    { "id": "ball_3", "type": "obstacle", "position": [10, 6] }
  ],

  "constraints": [
    {
      "id": "pendulum_1",
      "type": "point",
      "pointA": [8, 2],
      "entityB": "ball_1",
      "stiffness": 1.0,
      "length": 4.0,
      "render": { "visible": true, "strokeColor": "#000", "lineWidth": 1 }
    },
    {
      "id": "pendulum_2",
      "type": "point",
      "pointA": [9, 2],
      "entityB": "ball_2",
      "stiffness": 1.0,
      "length": 4.0
    },
    {
      "id": "pendulum_3",
      "type": "point",
      "pointA": [10, 2],
      "entityB": "ball_3",
      "stiffness": 1.0,
      "length": 4.0
    }
  ]
}
```

### Converter Implementation

```typescript
function processConstraints(
  constraints: ConstraintDefinition[],
  entityMap: Map<string, Matter.Body>,
  world: Matter.World
) {
  for (const def of constraints) {
    const constraint = Matter.Constraint.create({
      pointA: def.pointA ? { x: pX(def.pointA[0]), y: pY(def.pointA[1]) } : undefined,
      bodyA: def.entityA ? entityMap.get(def.entityA) : undefined,
      pointB: def.pointB ? { x: pX(def.pointB[0]), y: pY(def.pointB[1]) } : undefined,
      bodyB: def.entityB ? entityMap.get(def.entityB) : undefined,
      stiffness: def.stiffness ?? 0.5,
      damping: def.damping ?? 0.1,
      length: def.length ? pY(def.length) : undefined,
      render: def.render ?? { visible: true },
    });

    Matter.World.add(world, constraint);
  }
}
```

**Extensibility:** Easy to add new constraint types (`revolute`, `prismatic`) by adding cases.

---

## Feature 2: Delayed Events

### Schema

```typescript
interface EventDefinition {
  delay: number;  // Seconds
  action: 'spawn' | 'destroy' | 'set_velocity' | 'apply_force';

  // For spawn action
  entity?: EntityDefinition;  // Full entity definition

  // For other actions
  target?: string;  // Entity ID
  params?: Record<string, any>;
}
```

### JSON Example (Protect - Projectiles)

```json
{
  "events": [
    {
      "delay": 0.1,
      "action": "spawn",
      "entity": {
        "id": "projectile_1",
        "type": "projectile",
        "position": [2, 5],
        "shape": { "type": "circle", "radius": 0.4 },
        "physics": {
          "static": false,
          "velocity": [15, -5],
          "angularVelocity": 0.3,
          "restitution": 0.8
        },
        "visual": { "color": "#ef4444" }
      }
    },
    {
      "delay": 0.3,
      "action": "spawn",
      "entity": {
        "id": "projectile_2",
        "position": [18, 8],
        "physics": { "velocity": [-15, -5] }
      }
    }
  ]
}
```

### Converter Implementation

```typescript
function processEvents(
  events: EventDefinition[],
  addEvent: (delay: number, action: () => void) => void,
  World: typeof Matter.World,
  Bodies: typeof Matter.Bodies,
  world: Matter.World
) {
  for (const eventDef of events) {
    if (eventDef.action === 'spawn' && eventDef.entity) {
      addEvent(eventDef.delay, () => {
        const body = convertEntityToBody(eventDef.entity, Bodies);
        Matter.World.add(world, body);
      });
    }
    // Easy to add: destroy, set_velocity, apply_force
  }
}
```

**Extensibility:** New event types are just new action strings + handlers.

---

## Feature 3: Behaviors

### Schema

```typescript
interface BehaviorDefinition {
  type: 'rotate' | 'oscillate' | 'follow_path' | 'shake';

  // Common
  enabled?: boolean;

  // Rotate
  speed?: number;
  axis?: 'x' | 'y' | 'z';

  // Oscillate
  axis?: 'x' | 'y';
  range?: number;
  frequency?: number;

  // Follow path (future)
  path?: Array<[number, number]>;
  loop?: boolean;
}
```

### JSON Example (Timing - Rotating Cross + Moving Goal)

```json
{
  "entities": [
    {
      "id": "windmill",
      "type": "obstacle",
      "position": [8, 4],
      "behaviors": [
        { "type": "rotate", "speed": -0.01 }
      ]
    },
    {
      "id": "moving_goal",
      "type": "goal",
      "position": [10, 13],
      "behaviors": [
        {
          "type": "oscillate",
          "axis": "x",
          "range": 8,
          "frequency": 0.002
        }
      ]
    }
  ]
}
```

### Converter Implementation

```typescript
type BehaviorHandler = (
  body: Matter.Body,
  behavior: BehaviorDefinition,
  engine: Matter.Engine
) => void;

const BEHAVIOR_HANDLERS: Record<string, BehaviorHandler> = {
  rotate: (body, behavior, engine) => {
    Matter.Events.on(engine, 'beforeUpdate', () => {
      Matter.Body.rotate(body, behavior.speed ?? 0.01);
    });
  },

  oscillate: (body, behavior, engine) => {
    let startTime = 0;
    let initialized = false;
    const centerPos = { ...body.position };

    Matter.Events.on(engine, 'beforeUpdate', () => {
      if (!initialized) {
        startTime = performance.now();
        initialized = true;
      }

      const time = performance.now() - startTime;
      const freq = behavior.frequency ?? 0.002;
      const range = pX(behavior.range ?? 5);

      if (behavior.axis === 'x') {
        const x = centerPos.x + Math.sin(time * freq) * range;
        Matter.Body.setPosition(body, { x, y: centerPos.y });
      } else if (behavior.axis === 'y') {
        const y = centerPos.y + Math.sin(time * freq) * range;
        Matter.Body.setPosition(body, { x: centerPos.x, y });
      }
    });
  },

  // Easy to add: shake, follow_path, patrol, etc.
};

function processBehaviors(
  body: Matter.Body,
  behaviors: BehaviorDefinition[],
  engine: Matter.Engine
) {
  for (const behavior of behaviors) {
    const handler = BEHAVIOR_HANDLERS[behavior.type];
    if (handler) {
      handler(body, behavior, engine);
    } else {
      console.warn(`Unknown behavior type: ${behavior.type}`);
    }
  }
}
```

**Extensibility:**
- New behavior = add to `BEHAVIOR_HANDLERS` registry
- No changes to core converter logic
- Behaviors are composable (entity can have multiple)

---

## Migration Strategy

### Version Detection

```typescript
function detectVersion(data: any): string {
  if (data.version) return data.version;

  // Heuristics for unversioned data
  if (data.constraints || data.events || data.entities[0]?.behaviors) {
    return '1.1.0';
  }

  return '1.0.0';
}
```

### Migration v1.0.0 → v1.1.0

```typescript
function migrateToV1_1(data: LevelDefinitionV1_0): LevelDefinitionV1_1 {
  return {
    ...data,
    version: '1.1.0',
    constraints: [],  // No constraints in v1.0
    events: [],       // No events in v1.0
    entities: data.entities.map(e => ({
      ...e,
      behaviors: [],  // No behaviors in v1.0
    })),
  };
}
```

---

## Future Extensibility Examples

### Example 1: Adding "Patrol" Behavior

**Step 1:** Define schema (add to types)
```typescript
interface PatrolBehavior extends BehaviorDefinition {
  type: 'patrol';
  waypoints: Array<[number, number]>;
  speed: number;
  loop: boolean;
}
```

**Step 2:** Add handler
```typescript
BEHAVIOR_HANDLERS.patrol = (body, behavior, engine) => {
  let currentWaypoint = 0;
  // Implementation...
};
```

**Step 3:** Use in JSON
```json
{
  "id": "guard",
  "behaviors": [
    {
      "type": "patrol",
      "waypoints": [[5, 5], [15, 5], [15, 10]],
      "speed": 2.0,
      "loop": true
    }
  ]
}
```

**No changes needed to converter core!**

### Example 2: Adding "Rope" Constraint

**Step 1:** Add type
```typescript
type ConstraintType = 'point' | 'distance' | 'rope';
```

**Step 2:** Handle in converter
```typescript
if (def.type === 'rope') {
  // Create segmented rope with multiple constraints
  createRopeConstraint(def, world);
}
```

**Step 3:** Use in JSON
```json
{
  "type": "rope",
  "pointA": [10, 2],
  "entityB": "hanging_box",
  "segments": 10,
  "flexibility": 0.8
}
```

### Example 3: Adding "Trigger" Events

```json
{
  "triggers": [
    {
      "condition": "collision",
      "entities": ["player", "switch"],
      "action": "spawn",
      "entity": { "id": "bridge" }
    }
  ]
}
```

---

## Implementation Checklist

### Phase 1: Types & Schema (10 min)
- [ ] Update `src/types/level.ts` with v1.1.0 types
- [ ] Add `ConstraintDefinition`, `EventDefinition`, `BehaviorDefinition`
- [ ] Update `LevelDefinition` interface

### Phase 2: Validator (10 min)
- [ ] Update `src/lib/levels/validator.ts`
- [ ] Add validation for constraints
- [ ] Add validation for events
- [ ] Add validation for behaviors

### Phase 3: Converter (15 min)
- [ ] Update `src/lib/levels/converter.ts`
- [ ] Implement `processConstraints()`
- [ ] Implement `processEvents()`
- [ ] Implement `processBehaviors()` with registry pattern
- [ ] Add behavior handlers: `rotate`, `oscillate`

### Phase 4: Level Recreation (10 min)
- [ ] Recreate `004.json` (Protect) with events
- [ ] Recreate `005.json` (Timing) with behaviors
- [ ] Recreate `007.json` (Newton's Cradle) with constraints

### Phase 5: Testing (5 min)
- [ ] Run `npm run validate:levels`
- [ ] Test each level in browser
- [ ] Verify behaviors match TypeScript versions

**Total estimated time: 50 minutes**

---

## Advantages of This Design

✅ **Simple for basic levels** - v1.0.0 still works, no migration needed

✅ **Extensible** - New mechanics via behavior registry, not code changes

✅ **Declarative** - JSON describes WHAT, not HOW

✅ **Type-safe** - Full TypeScript coverage

✅ **Testable** - Each behavior handler is isolated

✅ **Readable** - JSON is human-friendly

✅ **Composable** - Entities can mix behaviors

✅ **Maintainable** - Clear separation of concerns

---

## Potential Future Mechanics (No Code Changes Needed)

With this architecture in place, we can add these later **without touching converter core**:

- **Behaviors:** `shake`, `follow_path`, `patrol`, `orbit`, `pulse`, `fade`
- **Constraints:** `revolute`, `prismatic`, `rope`, `spring`, `weld`
- **Events:** `destroy`, `set_velocity`, `apply_force`, `trigger`, `sequence`
- **Triggers:** Collision-based, time-based, condition-based spawning
- **Particle Systems:** Declarative particle emitters
- **Audio:** Sound effects tied to events/collisions

All via JSON, no code changes. Just add handlers to registries.

---

## Conclusion

This design balances:
- **Simplicity** - Easy to understand and use
- **Power** - Can express complex mechanics
- **Extensibility** - New features don't require refactoring
- **Maintainability** - Clear patterns and separation

Let's implement it! 🚀
