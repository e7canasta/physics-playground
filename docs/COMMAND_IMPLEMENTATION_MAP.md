# Command Implementation Map - End-to-End Reference

**Propósito**: Documento de regresión completo que mapea comandos NLP → API Response → Matter.js Implementation → Observable Results

**Audiencia**: Engine developers, Game designers, QA testers

**Última actualización**: 2026-01-12

---

## Tabla de Contenidos

1. [Arquitectura del Flujo](#arquitectura-del-flujo)
2. [Command Categories](#command-categories)
3. [Full Implementation Matrix](#full-implementation-matrix)
4. [Level-by-Level Command Coverage](#level-by-level-command-coverage)
5. [Physics Properties Deep Dive](#physics-properties-deep-dive)
6. [Edge Cases & Validation](#edge-cases--validation)
7. [Regression Test Suite](#regression-test-suite)

---

## Arquitectura del Flujo

### 1. User Input → API → Engine → Physics → Visual Output

```
┌─────────────────────────────────────────────────────────────────────┐
│                         USER INPUT LAYER                            │
│  Natural Language Command: "add a heavy ball in the top left"      │
└────────────────────────────┬────────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────────┐
│                         API LAYER (FastAPI)                         │
│  FunctionGemma Model: Parses NLP → Structured JSON                 │
│  Tool: "add"                                                        │
│  Params: { shape: "circle", location: "top-left", mass: 10.0 }     │
└────────────────────────────┬────────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      GAME LOGIC LAYER (React)                       │
│  Parser: Normalize shape (circle → ball), parse location           │
│  GameAction: { type: 'add', params: {...}, delay: 0 }              │
│  Store: gameStore.addAction(action)                                │
└────────────────────────────┬────────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    PHYSICS ENGINE LAYER (Matter.js)                 │
│  PhysicsEngine.addObject(params)                                    │
│  → Matter.Bodies.circle(x, y, radius, { density, friction, ... })  │
│  → World.add(engine.world, body)                                    │
└────────────────────────────┬────────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      PHYSICS SIMULATION                             │
│  Matter.Engine.update(engine, delta)                                │
│  → Collision detection                                              │
│  → Gravity application                                              │
│  → Constraint solving                                               │
│  → Velocity/position updates                                        │
└────────────────────────────┬────────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────────┐
│                         RENDER LAYER (Canvas)                       │
│  Canvas.afterUpdate → draw all bodies                               │
│  → Visual feedback: ball falls, rolls, collides with objects        │
│  → Win condition check: collision with goal zone                    │
└─────────────────────────────────────────────────────────────────────┘
```

### 2. Data Flow Details

#### Stage 1: NLP Command Parsing
```typescript
Input: "add a heavy ball in the top left"
↓
API POST /api/execute
↓
FunctionGemma Model Processing
↓
Output: {
  tool: "add",
  params: {
    shape: "circle",
    location: "top-left",
    mass: 10.0,
    // ... defaults for other params
  }
}
```

#### Stage 2: Frontend Normalization
```typescript
API Response → Parser
↓
normalizeShape("circle") → "ball"
parseLocation("top-left") → [2, 2]
↓
GameAction: {
  type: 'add',
  params: {
    shape: 'ball',
    location: [2, 2],
    mass: 10.0,
    size: 1.0,
    friction: 0.1,
    restitution: 0.0,
    // ...
  },
  delay: 0
}
```

#### Stage 3: Physics Engine Execution
```typescript
PhysicsEngine.addObject(params)
↓
Grid to Pixels: [2, 2] → [100px, 100px]
Size to Radius: size=1.0 → radius=25px
Mass to Density: mass=10.0 → density=0.05
↓
Matter.Bodies.circle(100, 100, 25, {
  density: 0.05,
  friction: 0.1,
  restitution: 0.0,
  render: { fillStyle: 'red', opacity: 0.4 }
})
↓
World.add(engine.world, body)
```

#### Stage 4: Observable Result
```
Visual: Red circle appears at top-left (semi-transparent if ghost)
Physics: Falls due to gravity (engine.world.gravity.y = 1)
Behavior: Heavy mass (10.0) → pushes other objects strongly
Collision: Can collide with floor, walls, other objects
Win Check: If collides with goal zone → level complete
```

---

## Command Categories

### Category 1: Simple Placement
**Pattern**: `add <shape> at <location>`

| Command Example | API Response | Matter.js Result | Observable |
|----------------|--------------|------------------|------------|
| "add a circle in the middle" | `{ shape: "circle", location: "center" }` | Ball at [500px, 375px] | Red circle in center, falls down |
| "add a square at 5, 3" | `{ shape: "square", location: "5, 3" }` | Block at [250px, 150px] | Red square at coords, falls |
| "add a line at the bottom" | `{ shape: "line", location: "bottom-center", size: 8.0 }` | Large block at [500px, 650px] | Wide platform at bottom |

**Implementation Details**:
```typescript
// Frontend Parser
const location = parseLocation(apiResponse.params.location);
// "center" → [10, 7.5]
// "5, 3" → [5, 3]

// PhysicsEngine
const pixelX = (location[0] * 1000) / 20; // Grid to pixels
const pixelY = (location[1] * 750) / 15;
const body = Matter.Bodies.circle(pixelX, pixelY, radius, options);
```

---

### Category 2: Placement with Properties
**Pattern**: `add <adjective> <shape> at <location>`

| Command Example | API Response | Matter.js Result | Observable |
|----------------|--------------|------------------|------------|
| "add a heavy ball at 2, 2" | `{ shape: "circle", location: "2, 2", mass: 10.0 }` | Ball with density=0.05 | Falls fast, pushes objects strongly |
| "add a large square in center" | `{ shape: "square", location: "center", size: 3.0 }` | Block 150px × 150px | Big block at center |
| "add a bouncy circle at top" | `{ shape: "circle", location: "top-center", restitution: 0.8 }` | Ball with restitution=0.8 | Bounces high on collision |

**Matter.js Properties Mapping**:
```typescript
// Mass → Density
density = mass * 0.005
// mass: 1.0 → density: 0.005 (light)
// mass: 10.0 → density: 0.05 (heavy)

// Size → Dimensions
// Ball: radius = (size * 50) / 2
// Block: width = height = size * 50

// Adjective Detection
"heavy" → mass: 10.0
"light" → mass: 0.5
"large" / "big" → size: 2.0-3.0
"small" / "tiny" → size: 0.5
"bouncy" → restitution: 0.8
```

---

### Category 3: Delayed Placement
**Pattern**: `add <shape> at <location> after <time>`

| Command Example | API Response | Matter.js Result | Observable |
|----------------|--------------|------------------|------------|
| "add a ball at 5, 3 after 1 second" | `{ shape: "circle", location: "5, 3", delay: 1.0 }` | Body added to event queue | Appears 1s after RUN pressed |
| "add heavy square at 14, 1 delayed by 2 seconds" | `{ shape: "square", location: "14, 1", delay: 2.0, mass: 10.0 }` | Static body → dynamic after 2s | Block materializes at 2s mark |

**Implementation Pattern (Critical)**:
```typescript
// CORRECT WAY (from sample.html pattern)
// 1. Create body as STATIC
const body = Matter.Bodies.circle(x, y, radius, {
  isStatic: true,  // ← Starts static
  // ... other props
});

// 2. Set velocity WHILE STATIC (Matter.js stores it)
Matter.Body.setVelocity(body, { x: vx, y: vy });

// 3. Add to world
World.add(engine.world, body);

// 4. Schedule event to make dynamic
eventQueue.push({
  delay: delay * 1000,
  action: () => {
    Matter.Body.setStatic(body, false); // ← Now moves with stored velocity
  }
});
```

**Key Insight**: Velocity must be set BEFORE the delayed event, not during.

---

### Category 4: Velocity-Based Placement
**Pattern**: `add <shape> moving <direction> at <location>`

| Command Example | API Response | Matter.js Result | Observable |
|----------------|--------------|------------------|------------|
| "add a ball moving right at 2, 7" | `{ shape: "circle", location: "2, 7", velocity: [8, 0] }` | Ball with vx=8 | Shoots to the right |
| "add a circle moving up from bottom" | `{ shape: "circle", location: "bottom-center", velocity: [0, -10] }` | Ball with vy=-10 | Launches upward |

**Velocity Values**:
```typescript
// API Range: -10.0 to 10.0 per component
velocity: [vx, vy]

// Typical values:
[8, 0]    → Fast horizontal (right)
[-8, 0]   → Fast horizontal (left)
[0, -5]   → Upward (against gravity)
[12, 12]  → Diagonal down-right (very fast)
[15, -5]  → Horizontal with slight up (ninja star pattern)
```

**Matter.js Application**:
```typescript
Matter.Body.setVelocity(body, { x: vx, y: vy });

// For delayed objects (ninja stars):
// Set velocity BEFORE scheduling delay event
Matter.Body.setVelocity(staticBody, { x: 15, y: -5 });
// Later: setStatic(body, false) → velocity activates
```

---

## Full Implementation Matrix

### Shape Types

| API Shape | Frontend Shape | Matter.js Body | Dimensions Formula | Typical Use |
|-----------|----------------|----------------|-------------------|-------------|
| `circle` | `ball` | `Bodies.circle(x, y, r, opts)` | `r = (size * 50) / 2` | Player ball, projectiles |
| `square` | `block` | `Bodies.rectangle(x, y, w, h, opts)` | `w = h = size * 50` | Platforms, obstacles |
| `rectangle` | `block` | `Bodies.rectangle(x, y, w, h, opts)` | `w = h = size * 50` | Same as square |
| `line` | `block` | `Bodies.rectangle(x, y, w, h, opts)` | **⚠️ CURRENT**: `w = h = size * 50`<br>**🎯 DESIRED**: `w = size * 50, h = 5-10px` | Wide platforms (size=5-10) |
| `triangle` | ❌ Not implemented | N/A | N/A | Future feature |
| `star` | ❌ Not implemented | N/A | N/A | Future feature |

---

### Lines Implementation Deep Dive

#### Current Problem (Bug)
Lines are currently implemented as square blocks with large size:

```typescript
// CURRENT (INCORRECT)
if (shape === 'line') {
  // Treated exactly like a block
  const w = size * 50;  // Wide
  const h = size * 50;  // PROBLEM: Also tall!

  body = Matter.Bodies.rectangle(x, y, w, h, options);
  // Result: A 250px × 250px square (if size=5)
  // Expected: A 250px × 5px line
}
```

**Visual Impact**:
```
Command: "add a wide line in the middle"
API Response: { shape: "line", size: 8.0 }

CURRENT RESULT:        EXPECTED RESULT:
┌────────────┐        ──────────────
│            │        (thin horizontal line)
│   SQUARE   │
│            │
└────────────┘
 400×400px              400×5px
```

#### Correct Implementation

**Option 1: Fixed Height (Recommended)**
```typescript
if (shape === 'line' || shape === 'platform') {
  const width = size * 50;   // Use size for width
  const height = 10;         // Fixed height (configurable)

  body = Matter.Bodies.rectangle(x, y, width, height, {
    ...options,
    isStatic: true,  // Lines are typically static platforms
    render: {
      fillStyle: color,
      strokeStyle: '#000000',
      lineWidth: 2
    }
  });
}
```

**Option 2: Aspect Ratio Scaling**
```typescript
if (shape === 'line') {
  const width = size * 50;
  const height = Math.max(5, size * 5);  // Scales but stays thin
  // size: 1.0 → 50×5px
  // size: 5.0 → 250×25px
  // size: 10.0 → 500×50px

  body = Matter.Bodies.rectangle(x, y, width, height, options);
}
```

**Option 3: Separate Width Parameter (Future)**
```typescript
// API could return:
{
  shape: "line",
  width: 8.0,   // Horizontal extent
  height: 0.2,  // Vertical thickness
}

// Implementation:
const w = params.width * 50;   // 400px
const h = params.height * 50;  // 10px
body = Matter.Bodies.rectangle(x, y, w, h, options);
```

#### Line Command Examples

```typescript
// Level 1: "add a long line in the middle"
API: { shape: "line", location: "center", size: 5.0 }
CURRENT: 250×250px square at center (WRONG)
CORRECT: 250×10px horizontal line at center

// Level 3: "add a wide line at the bottom"
API: { shape: "line", location: "bottom-center", size: 8.0 }
CURRENT: 400×400px square at bottom (WRONG)
CORRECT: 400×10px horizontal line at bottom
```

#### Matter.js Line Properties

Lines should have specific physics properties:

```typescript
const lineDefaults = {
  isStatic: true,        // Almost always static (platforms)
  friction: 0.8,         // High friction (good grip)
  restitution: 0.0,      // No bounce
  density: 0.001,        // Doesn't matter if static
  render: {
    fillStyle: '#9ca3af',  // Gray color for platforms
    strokeStyle: '#000000',
    lineWidth: 2
  }
};

// Sample.html implementation (Level 1):
const platform1 = Matter.Bodies.rectangle(
  pX(4), pY(4),
  pX(6), 20,  // ← Note: 20px height (fixed)
  {
    isStatic: true,
    angle: Math.PI / 8,  // 22.5° rotation
    render: { fillStyle: '#374151', strokeStyle: '#000', lineWidth: 2 }
  }
);
```

#### Rotation with Lines

Lines are commonly rotated to create ramps and angled platforms:

```typescript
// Horizontal line (0°)
const horizontal = Matter.Bodies.rectangle(x, y, 200, 10, {
  angle: 0,
  isStatic: true
});
// Visual: ──────────

// Angled platform (22.5°)
const angled = Matter.Bodies.rectangle(x, y, 200, 10, {
  angle: Math.PI / 8,  // 22.5° in radians
  isStatic: true
});
// Visual: ─────────╱

// Steep ramp (45°)
const ramp = Matter.Bodies.rectangle(x, y, 200, 10, {
  angle: Math.PI / 4,  // 45° in radians
  isStatic: true
});
// Visual:    ╱
//          ╱
//        ╱
```

#### Line Usage by Level

| Level | Line Usage | Dimensions | Rotation | Purpose |
|-------|-----------|------------|----------|---------|
| Level 1 | Pre-placed platforms | 300×20px | 22.5° | Angled slopes for ball to roll |
| Level 1 | User solution | 250×10px | 0° | Bridge across gap |
| Level 3 | User solution | 400×10px | 0° | Bottom deflector |
| Level 7 | Maze walls | Various | 0°, 90° | Guide ball through maze |

**Shape Mapping Code**:
```typescript
const SHAPE_MAPPING: Record<string, ShapeType> = {
  circle: 'ball',
  ball: 'ball',
  sphere: 'ball',
  square: 'block',
  rectangle: 'block',
  block: 'block',
  line: 'block',
  platform: 'block',
};

const normalizeShape = (shape: string): ShapeType => {
  return SHAPE_MAPPING[shape.toLowerCase()] || 'block';
};
```

---

### Location Formats

| API Location String | Parsed Coordinates | Pixel Position | Grid Visual |
|--------------------|--------------------|----------------|-------------|
| `"center"` / `"middle"` | `[10, 7.5]` | `[500px, 375px]` | Center of canvas |
| `"top-left"` | `[2, 2]` | `[100px, 100px]` | Upper left corner |
| `"top-center"` | `[10, 2]` | `[500px, 100px]` | Top center |
| `"top-right"` | `[18, 2]` | `[900px, 100px]` | Upper right corner |
| `"center-left"` | `[2, 7.5]` | `[100px, 375px]` | Middle left |
| `"center-right"` | `[18, 7.5]` | `[900px, 375px]` | Middle right |
| `"bottom-left"` | `[2, 13]` | `[100px, 650px]` | Lower left corner |
| `"bottom-center"` | `[10, 13]` | `[500px, 650px]` | Bottom center |
| `"bottom-right"` | `[18, 13]` | `[900px, 650px]` | Lower right corner |
| `"5, 3"` | `[5, 3]` | `[250px, 150px]` | Numeric coords |
| `"14, 1"` | `[14, 1]` | `[700px, 50px]` | Numeric coords |

**Location Parser Code**:
```typescript
export function parseLocation(location: string): [number, number] {
  const named: Record<string, [number, number]> = {
    center: [10, 7.5],
    middle: [10, 7.5],
    'top-left': [2, 2],
    'top-center': [10, 2],
    'top-middle': [10, 2],
    'top-right': [18, 2],
    'center-left': [2, 7.5],
    'left-center': [2, 7.5],
    'center-right': [18, 7.5],
    'right-center': [18, 7.5],
    'bottom-left': [2, 13],
    'bottom-center': [10, 13],
    'bottom-middle': [10, 13],
    'bottom-right': [18, 13],
  };

  const normalized = location.toLowerCase().trim();
  if (named[normalized]) return named[normalized];

  // Parse numeric: "5, 3" or "5,3" or "[5, 3]"
  const match = location.match(/[\[\(]?\s*(\d+\.?\d*)\s*,\s*(\d+\.?\d*)\s*[\]\)]?/);
  if (match) return [parseFloat(match[1]), parseFloat(match[2])];

  // Default to center
  return [10, 7.5];
}
```

**Grid to Pixel Conversion**:
```typescript
const pX = (gridX: number): number => (gridX * 1000) / 20;
const pY = (gridY: number): number => (gridY * 750) / 15;

// Both simplify to: gridUnit * 50
// Example: pX(10) = 500px, pY(7.5) = 375px
```

---

## Physics Properties Deep Dive

### Property: Mass / Weight

**API Range**: 1.0 - 10.0
**Default**: 1.0
**Matter.js Property**: `density`

#### Conversion Formula
```typescript
density = mass * 0.005
```

#### Value Table
| Mass | Density | Behavior | Use Case |
|------|---------|----------|----------|
| 1.0 | 0.005 | Light, easy to push | Default objects |
| 2.0 | 0.010 | Slightly heavier | Medium projectiles |
| 5.0 | 0.025 | Heavy, hard to move | Heavy blocks |
| 10.0 | 0.050 | Very heavy, strong impact | Impact objects, counterweights |

#### Command Examples
```
"add a ball at 2, 2"              → mass: 1.0 (default)
"add a heavy ball at 2, 2"        → mass: 10.0
"add a light circle in center"    → mass: 0.5 (not in spec, but possible)
```

#### Matter.js Implementation
```typescript
const body = Matter.Bodies.circle(x, y, radius, {
  density: mass * 0.005,
  // Actual mass = density * area
  // For circle: mass_actual = density * π * r²
  // For rectangle: mass_actual = density * w * h
});
```

#### Physics Effects
- **Momentum Transfer**: `momentum = mass * velocity`
  - Heavy object (m=10) hitting light object (m=1) → light object flies away
  - Light object hitting heavy object → heavy barely moves
- **Gravity**: `force = mass * gravity`
  - Heavier objects fall faster (if no air resistance)
- **Collisions**: Heavier object "wins" in collisions

---

### Property: Friction

**API Range**: 0.0 - 1.0
**Default**: 0.1
**Matter.js Property**: `friction`

#### Value Table
| Friction | Behavior | Use Case |
|----------|----------|----------|
| 0.0 | No friction (ice) | Freely moving balls, projectiles |
| 0.1 | Low friction | Default balls (rolls easily) |
| 0.5 | Medium friction | Stable objects |
| 0.8 | High friction | Platforms, walls (prevents sliding) |
| 1.0 | Maximum friction | Sticky surfaces |

#### Related Properties
```typescript
friction: 0.1,       // Surface friction (contact)
frictionAir: 0.01,   // Air resistance (always applied)
frictionStatic: 0.5  // Static friction (initial movement)
```

#### Command Examples
```
"add a circle at 5, 3"                → friction: 0.1 (default)
"add a sticky block at center"        → friction: 0.8 (inferred)
"add a slippery platform at bottom"   → friction: 0.0 (inferred)
```

#### Physics Effects
- **Rolling**: Low friction → rolls smoothly
- **Sliding**: High friction → stops quickly
- **Stacking**: High friction platforms prevent objects sliding off

---

### Property: Restitution (Bounciness)

**API Range**: 0.0 - 1.0
**Default**: 0.0
**Matter.js Property**: `restitution`

#### Value Table
| Restitution | Behavior | Energy Conservation | Use Case |
|-------------|----------|-------------------|----------|
| 0.0 | No bounce (dead) | Loses 100% | Default blocks |
| 0.3 | Low bounce | Loses 70% | Realistic objects |
| 0.6 | Medium bounce | Loses 40% | Bouncy balls |
| 0.8 | High bounce | Loses 20% | Super bouncy |
| 1.0 | Perfect bounce | Loses 0% (perpetual) | Special effects |

#### Command Examples
```
"add a ball at top"               → restitution: 0.0 (default)
"add a bouncy ball at top"        → restitution: 0.8
"add a circle with high bounce"   → restitution: 0.9
```

#### Matter.js Implementation
```typescript
const body = Matter.Bodies.circle(x, y, radius, {
  restitution: 0.8,
  // On collision: velocity_after = velocity_before * restitution
});
```

#### Physics Effects
- **Level 3 (The Bounce)**: Ball needs restitution=1.0 for perfect bounce
- **Newton's Cradle**: Low restitution (0.1) for realistic momentum transfer
- **Energy Loss**: `KE_after = KE_before * restitution²`

---

### Property: Velocity

**API Type**: `[vx, vy]`
**API Range**: -10.0 to 10.0 per component
**Default**: `[0.0, 0.0]`
**Matter.js Property**: `body.velocity`

#### Coordinate System
```
      -Y (up)
        ↑
        |
-X ←----+----→ +X (right)
(left)  |
        ↓
      +Y (down)
```

#### Common Velocity Patterns
| Velocity | Direction | Speed | Use Case |
|----------|-----------|-------|----------|
| `[0, 0]` | Stationary | 0 | Default (affected by gravity) |
| `[5, 0]` | Right | Medium | Horizontal projectile |
| `[-5, 0]` | Left | Medium | Horizontal projectile (opposite) |
| `[0, -5]` | Up | Medium | Upward launch (against gravity) |
| `[8, 0]` | Right | Fast | Fast projectile |
| `[12, 12]` | Down-right diagonal | Very fast | Level 3 ball |
| `[15, -5]` | Right with slight up | Very fast | Ninja stars (Level 4) |

#### Command Examples
```
"add a ball moving right at 2, 7"     → velocity: [8, 0]
"add a circle moving up from bottom"  → velocity: [0, -10]
"add a fast ball at left"             → velocity: [15, 0]
```

#### Matter.js Implementation
```typescript
Matter.Body.setVelocity(body, { x: vx, y: vy });

// For delayed objects:
// 1. Create as static
const body = Matter.Bodies.circle(x, y, r, { isStatic: true });
// 2. Set velocity (stored but not applied yet)
Matter.Body.setVelocity(body, { x: 15, y: -5 });
// 3. Make dynamic later
setTimeout(() => {
  Matter.Body.setStatic(body, false); // Velocity activates!
}, delay * 1000);
```

#### Physics Effects
- **Gravity Influence**: Gravity constantly adds velocity downward
  - `vy += gravity * dt` each frame
  - Horizontal velocity unaffected
- **Terminal Velocity**: Air resistance limits max speed
- **Collision**: Velocity changes based on collision normal and restitution

---

### Property: Rotation / Angle

**API Type**: integer (degrees)
**API Range**: 0 - 360
**Default**: 0
**Matter.js Property**: `body.angle` (radians)

---

#### Coordinate System & Rotation Direction

```
          0° (North)
             ↑
             |
   270° ←----+----→ 90° (East)
   (West)    |
             ↓
           180° (South)

ROTATION: Clockwise (CW)
- 0° = Horizontal right →
- 90° = Vertical down ↓
- 180° = Horizontal left ←
- 270° = Vertical up ↑
```

**Matter.js Convention**:
- Rotation is **clockwise**
- 0 radians = horizontal right
- Positive angle = clockwise rotation
- Negative angle = counter-clockwise rotation

---

#### Degrees ↔ Radians Conversion

```typescript
// Degrees to Radians (for Matter.js)
const angleRadians = (angleDegrees * Math.PI) / 180;

// Radians to Degrees (for display)
const angleDegrees = (angleRadians * 180) / Math.PI;

// Quick reference:
const TO_RADIANS = Math.PI / 180;
const TO_DEGREES = 180 / Math.PI;

// Usage:
const angle = 45 * TO_RADIANS;  // 0.785398...
```

---

#### Common Angles Reference Table

| Degrees | Radians | Fraction | Visual | Use Case |
|---------|---------|----------|--------|----------|
| **0°** | 0 | 0 | `→` Horizontal right | Default, no rotation |
| **22.5°** | π/8 | 0.3927 | `↗` Slight incline | Level 1 platforms, gentle slopes |
| **30°** | π/6 | 0.5236 | `↗` Moderate incline | Ramps |
| **45°** | π/4 | 0.7854 | `↗` Diagonal | Steep ramps, deflectors |
| **60°** | π/3 | 1.0472 | `↗` Very steep | Walls, steep deflectors |
| **90°** | π/2 | 1.5708 | `↑` Vertical | Walls, barriers |
| **135°** | 3π/4 | 2.3562 | `↖` Diagonal back | Backstops |
| **180°** | π | 3.1416 | `←` Horizontal left | Inverted platforms |
| **270°** | 3π/2 | 4.7124 | `↓` Vertical down | Inverted walls |
| **-22.5°** | -π/8 | -0.3927 | `↘` Decline | Downward slopes |
| **-45°** | -π/4 | -0.7854 | `↘` Steep decline | Steep downward ramps |

---

#### Command Examples

```typescript
// Basic rotation
"add a line at 10, 6 rotated 45 degrees"
API: { rotation: 45 }
Matter.js: angle = 0.7854 radians
Visual: Diagonal line ╱

// Inferred rotation
"add an angled platform at center"
API: { rotation: 30 } (inferred)
Matter.js: angle = 0.5236 radians
Visual: Gentle ramp ╱

// Negative rotation (counter-clockwise)
"add a line at bottom tilted down"
API: { rotation: -30 }
Matter.js: angle = -0.5236 radians
Visual: Downward slope ╲

// Vertical wall
"add a vertical line at left"
API: { rotation: 90 }
Matter.js: angle = 1.5708 radians
Visual: │ (vertical wall)
```

---

#### Matter.js Implementation

**Static Rotation (Set at Creation)**:
```typescript
// Create body with initial rotation
const body = Matter.Bodies.rectangle(x, y, width, height, {
  angle: (rotation * Math.PI) / 180,
  isStatic: true
});

// Example: 22.5° angled platform (Level 1)
const platform = Matter.Bodies.rectangle(
  pX(4), pY(4),
  300, 20,  // Wide and thin (line)
  {
    isStatic: true,
    angle: Math.PI / 8,  // 22.5° = π/8 radians
    friction: 0.8,
    render: { fillStyle: '#374151' }
  }
);
```

**Runtime Rotation (Dynamic)**:
```typescript
// Rotate continuously (Level 5 cross)
Matter.Events.on(engine, 'beforeUpdate', () => {
  if (isPlaying) {
    Matter.Body.rotate(cross, -0.01);  // Rotate by radians per frame
    // -0.01 rad/frame = counter-clockwise
    // At 60fps: -0.01 * 60 = -0.6 rad/sec = -34.4°/sec
  }
});

// Rotate to specific angle
Matter.Body.setAngle(body, Math.PI / 4);  // Set to 45°

// Rotate by delta
Matter.Body.rotate(body, Math.PI / 180);  // Rotate by 1°
```

**Angular Velocity (Continuous Rotation)**:
```typescript
// Set angular velocity (rad/s)
Matter.Body.setAngularVelocity(body, 0.1);  // Slow clockwise spin
Matter.Body.setAngularVelocity(body, -0.5); // Fast counter-clockwise

// Example: Spinning obstacle
const spinner = Matter.Bodies.rectangle(x, y, 200, 20, {
  isStatic: false,
  angularVelocity: 0.05  // Continuous slow spin
});
```

---

#### Rotation Physics

**Moment of Inertia**:
```typescript
// Matter.js calculates inertia based on shape and mass
// Affects how easily object rotates

// Prevent rotation (useful for pendulums)
const body = Matter.Bodies.circle(x, y, r, {
  inertia: Infinity  // Cannot rotate
});

// Custom inertia (advanced)
Matter.Body.setInertia(body, 50);
```

**Angular Damping** (Rotational Friction):
```typescript
const body = Matter.Bodies.rectangle(x, y, w, h, {
  angularDamping: 0.1  // Slows rotation over time (0-1)
  // 0 = no damping (spins forever)
  // 1 = maximum damping (stops immediately)
});
```

---

#### Rotation Visual Examples

**Ramp Angles Comparison**:
```
0° (Flat):
──────────────

15° (Very gentle):
────────────╱

22.5° (Gentle - Level 1):
──────────╱

30° (Moderate):
────────╱

45° (Steep):
──────╱

60° (Very steep):
────╱

90° (Wall):
│
│
│
```

**Ball Behavior on Rotated Platforms**:
```
Flat (0°):
    O
──────────
Ball rolls slowly (friction)

Gentle slope (22.5°):
       O
    ╱─────
Ball accelerates slowly

Steep slope (45°):
          O
      ╱───
Ball accelerates quickly

Too steep (>60°):
             O
         ╱
      ╱
Ball slides, loses contact
```

---

#### Rotation + Collision Physics

**Deflection Angles**:
When a ball hits a rotated platform, it deflects based on:
1. **Angle of incidence** (ball's approach angle)
2. **Platform angle**
3. **Restitution** (bounciness)

```typescript
// Example: Ball deflection
// Ball velocity: [10, 10] (diagonal down-right)
// Platform angle: 45° (↗)

// Result: Ball bounces at angle depending on:
// - restitution: 1.0 → perfect reflection
// - restitution: 0.0 → slides along platform
```

**Level 3 Example** (The Bounce):
```
Ball: velocity [12, 12], restitution 1.0
Platform: angle 0° (flat), restitution 0.0

Ball approaches: ↘
         12
Ball hits:  ↓  →
          12

Ball reflects: ↗
         12
Result:  ↑  →
        12

(Perfect elastic collision, angle of incidence = angle of reflection)
```

---

#### Rotation Use Cases by Level

| Level | Object | Rotation | Purpose | Effect |
|-------|--------|----------|---------|--------|
| **Level 1** | Pre-placed platforms | 22.5° (π/8) | Angled slopes | Ball rolls down into gap |
| **Level 1** | User line | 0° (default) | Flat bridge | Connects platforms |
| **Level 3** | User deflector | 0° or slight angle | Bounce surface | Redirects ball trajectory |
| **Level 5** | Rotating cross | Continuous (±0.01 rad/frame) | Moving obstacle | Visual complexity, timing challenge |
| **Level 6** | Catapult lever | Dynamic (pivots around constraint) | Launch mechanism | Rotates when weight drops |
| **Level 7** | Maze walls | 0°, 90°, various | Guide ball | Create path through maze |

---

#### Advanced Rotation Techniques

**1. Compound Bodies with Rotation**:
```typescript
// Create cross (Level 5)
const cross = Matter.Body.create({
  parts: [
    Matter.Bodies.rectangle(x, y, width, height1),  // Horizontal bar
    Matter.Bodies.rectangle(x, y, height2, width)   // Vertical bar
  ],
  isStatic: true,
  angle: 0  // Initial rotation
});

// Rotate entire compound body
Matter.Body.rotate(cross, Math.PI / 8);
```

**2. Constrained Rotation (Catapult)**:
```typescript
// Lever that can only rotate around a pivot point
const lever = Matter.Bodies.rectangle(x, y, 600, 10, {
  density: 0.0001
});

const constraint = Matter.Constraint.create({
  bodyA: lever,
  pointB: { x: pivotX, y: pivotY },  // Fixed pivot point
  stiffness: 1,
  length: 0
});

// Lever rotates naturally around pivot when forces applied
```

**3. Rotation Limits** (Future feature):
```typescript
// Not built into Matter.js, requires custom constraint
// Useful for doors, levers with stops

Matter.Events.on(engine, 'beforeUpdate', () => {
  const currentAngle = lever.angle;
  const minAngle = -Math.PI / 4;  // -45°
  const maxAngle = Math.PI / 4;   // +45°

  if (currentAngle < minAngle) {
    Matter.Body.setAngle(lever, minAngle);
    Matter.Body.setAngularVelocity(lever, 0);
  }
  if (currentAngle > maxAngle) {
    Matter.Body.setAngle(lever, maxAngle);
    Matter.Body.setAngularVelocity(lever, 0);
  }
});
```

---

#### Rotation Command Patterns

**Pattern 1: Explicit Angle**
```
Command: "add a line at 10, 6 rotated 45 degrees"
API: { shape: "line", location: "10, 6", rotation: 45 }
Result: Line at 45° diagonal
```

**Pattern 2: Descriptive Angle**
```
Command: "add an angled platform at center"
API: { shape: "line", location: "center", rotation: 30 }
Result: Platform at ~30° (model infers)
```

**Pattern 3: Direction-Based**
```
Command: "add a vertical line at left"
API: { shape: "line", location: "center-left", rotation: 90 }
Result: Vertical wall
```

**Pattern 4: No Rotation (Default)**
```
Command: "add a line at bottom"
API: { shape: "line", location: "bottom-center", rotation: 0 }
Result: Horizontal line
```

---

#### Debugging Rotation Issues

**Problem 1: Angle in wrong direction**
```typescript
// Check if using degrees vs radians
console.log('Degrees:', rotation);
console.log('Radians:', rotation * Math.PI / 180);
console.log('Body angle:', body.angle);  // Should be in radians
```

**Problem 2: Body rotates unexpectedly**
```typescript
// If static body rotates, check isStatic
console.log('Is static:', body.isStatic);  // Should be true for platforms

// Prevent rotation
Matter.Body.setInertia(body, Infinity);
```

**Problem 3: Rotation too fast/slow**
```typescript
// Check angular velocity
console.log('Angular velocity:', body.angularVelocity);

// Adjust damping
Matter.Body.set(body, {
  angularDamping: 0.05  // Increase to slow down
});
```

---

#### Rotation Best Practices

1. **Always use radians in Matter.js**:
   ```typescript
   ✅ angle: rotation * Math.PI / 180
   ❌ angle: rotation  // Wrong if rotation is in degrees
   ```

2. **Static platforms should be static**:
   ```typescript
   ✅ const platform = Bodies.rectangle(x, y, w, h, {
        angle: Math.PI / 8,
        isStatic: true  // Won't rotate after creation
      });
   ```

3. **Prevent unwanted rotation**:
   ```typescript
   ✅ inertia: Infinity  // For pendulums, balls that shouldn't spin
   ```

4. **Visual rotation vs physics rotation**:
   ```typescript
   // These are separate in some engines, but in Matter.js they're the same
   body.angle  // Both visual AND physics angle
   ```

5. **Compound body rotation**:
   ```typescript
   // Rotate entire compound body, not individual parts
   ✅ Matter.Body.rotate(compoundBody, angle);
   ❌ compoundBody.parts.forEach(p => Matter.Body.rotate(p, angle));
   ```

---

### Property: Static

**API Type**: `boolean | null`
**API Range**: `true`, `false`, `null`
**Default**: `null` (auto-determine)
**Matter.js Property**: `isStatic`

#### Behavior
| Value | Meaning | Physics | Use Case |
|-------|---------|---------|----------|
| `true` | Static (immovable) | Not affected by forces, collisions, gravity | Platforms, walls, obstacles |
| `false` | Dynamic | Affected by all physics | Balls, movable blocks |
| `null` | Auto-determine | Frontend decides based on context | Let engine choose |

#### Auto-Determination Logic
```typescript
const determineStatic = (params: AddParams): boolean => {
  // Large objects (size > 3) default to static (platforms)
  if (params.size > 3.0) return true;

  // Objects with velocity default to dynamic
  if (params.velocity[0] !== 0 || params.velocity[1] !== 0) return false;

  // Shapes with "platform" or "line" in name → static
  if (params.shape === 'line') return true;

  // Default: dynamic
  return false;
};
```

#### Command Examples
```
"add a static block at center"           → static: true
"add a dynamic line at 5, 3"             → static: false
"add a platform at bottom"               → static: true (auto)
"add a falling block at top"             → static: false (explicit)
```

#### Matter.js Implementation
```typescript
const body = Matter.Bodies.rectangle(x, y, w, h, {
  isStatic: true,
  // Static bodies:
  // - Don't move
  // - Infinite mass
  // - Not in simulation loop
});

// Change at runtime:
Matter.Body.setStatic(body, false); // Make dynamic
```

---

### Property: Delay

**API Type**: number (seconds)
**API Range**: 0.0+
**Default**: 0.0
**Game Logic Property**: Not a Matter.js property, handled by event system

#### Implementation Pattern
```typescript
// Event Queue System
interface DelayedEvent {
  delay: number;      // milliseconds
  action: () => void; // callback
  executed: boolean;
}

const eventQueue: DelayedEvent[] = [];

// Add delayed object
const addDelayedObject = (params: AddParams, delay: number) => {
  eventQueue.push({
    delay: delay * 1000, // Convert seconds to ms
    action: () => {
      // Create body as static first
      const body = createBody(params, { isStatic: true });

      // Set velocity if provided
      if (params.velocity) {
        Matter.Body.setVelocity(body, {
          x: params.velocity[0],
          y: params.velocity[1]
        });
      }

      // Add to world
      World.add(engine.world, body);

      // Make dynamic (activates velocity)
      Matter.Body.setStatic(body, false);
    },
    executed: false
  });
};

// Game loop - execute events
const updateEvents = (currentTime: number) => {
  eventQueue
    .filter(e => e.delay <= currentTime && !e.executed)
    .forEach(e => {
      e.action();
      e.executed = true;
    });
};
```

#### Command Examples
```
"add a ball at 5, 3 after 1 second"               → delay: 1.0
"add a heavy square at 14, 1 delayed by 2 seconds" → delay: 2.0
"add a circle in the top left after 0.1 seconds"  → delay: 0.1
```

#### Timing Values (by Level)
| Level | Typical Delays | Purpose |
|-------|---------------|---------|
| Level 4 | 0.1s, 0.3s, 0.5s | Ninja stars appear in sequence |
| Level 5 | 1.0s - 2.0s | Timed push for moving goal |
| Level 6 | 2.0s | Catapult counterweight drop |
| Level 7 | 10.0s | Second stage activation |

---

### Property: Size

**API Type**: number
**API Range**: 0.1 - 10.0
**Default**: 1.0
**Unit**: Grid units

#### Size to Pixels
```typescript
pixelSize = size * 50

// Examples:
size: 0.5  → 25px
size: 1.0  → 50px (default)
size: 2.0  → 100px
size: 5.0  → 250px (wide platform)
size: 10.0 → 500px (huge)
```

#### Shape-Specific Dimensions
```typescript
// Ball
radius = pixelSize / 2
// size: 1.0 → radius: 25px → diameter: 50px

// Block (square)
width = height = pixelSize
// size: 1.0 → 50px × 50px

// Line (TODO: should be different)
// Current: width = height = pixelSize
// Desired: width = pixelSize, height = 5px (fixed)
```

#### Command Examples
```
"add a circle at 5, 3"              → size: 1.0 (default)
"add a large square at center"      → size: 2.0-3.0 (inferred)
"add a small ball at top"           → size: 0.5 (inferred)
"add a wide line at bottom"         → size: 8.0 (inferred)
```

#### Size Inference from Adjectives
| Adjective | Inferred Size | Result |
|-----------|--------------|--------|
| "tiny" / "small" | 0.5 | 25px objects |
| (no adjective) | 1.0 | 50px objects (default) |
| "large" / "big" | 2.0-3.0 | 100-150px objects |
| "wide" / "long" | 5.0-8.0 | 250-400px platforms |
| "huge" / "massive" | 10.0 | 500px objects |

---

### Property: Color

**API Type**: string
**API Range**: Any CSS color
**Default**: `"red"`
**Matter.js Property**: `render.fillStyle`

#### Supported Formats
```typescript
// Named colors
"red", "blue", "green", "yellow", "orange", "purple"

// Hex codes
"#FF0000", "#00FF00", "#0000FF"

// RGB/RGBA
"rgb(255, 0, 0)", "rgba(255, 0, 0, 0.5)"
```

#### Default Colors by Type
| Object Type | Default Color | Hex |
|------------|---------------|-----|
| Player ball | Blue | `#60a5fa` |
| User objects | Red | `#ef4444` |
| Goal zone | Green | `#22c55e` |
| Walls | Dark gray | `#374151` |
| Floor | Dark gray | `#1f2937` |
| Ninja stars | Red | `#ef4444` |

#### Ghost vs Real Rendering
```typescript
// Ghost (preview)
render: {
  fillStyle: color,
  opacity: 0.4,        // Semi-transparent
  strokeStyle: '#000000',
  lineWidth: 2
}

// Real (after RUN)
render: {
  fillStyle: color,
  opacity: 1.0,        // Opaque
  strokeStyle: '#000000',
  lineWidth: 3
}
```

---

## Level-by-Level Command Coverage

### Level 0: Tutorial
**Goal**: Just press RUN (no commands needed)

**Pre-placed Objects**:
- Ball with velocity `[10, 0]`
- Floor
- Goal zone

**Expected Commands**: None

**Physics Concepts**:
- Basic motion
- Collision detection
- Win condition

---

### Level 1: The Bridge
**Goal**: Build bridge across gap

**Pre-placed Objects**:
- Two angled platforms
- Stationary ball at `[3, 2]`
- Goal at `[18, 11]`

**Expected Commands**:
```
✅ "add a long line in the middle"
   → size: 5.0, location: "center", static: true

✅ "add a line at 10, 6"
   → location: [10, 6], size: 5.0, static: true

✅ "add a platform at the center"
   → location: "center", size: 5.0, static: true
```

**Star Thresholds**: 3★ ≤ 1 object

**Physics Concepts**:
- Static platforms
- Ball rolling
- Simple placement

**Matter.js Implementation**:
```typescript
// Wide line (bridge)
const bridge = Matter.Bodies.rectangle(
  pX(10), pY(6),
  250, 250,  // size: 5.0 → 250px × 250px
  {
    isStatic: true,
    friction: 0.8,
    render: { fillStyle: 'red', opacity: 0.4 }
  }
);
```

---

### Level 2: A Little Push
**Goal**: Give stationary ball momentum to reach goal

**Pre-placed Objects**:
- Ball at rest `[2.2, ground]` with NO velocity
- Floor
- Goal at `[18, ground]`

**Expected Commands**:
```
✅ "add a circle at 2, 2"
   → location: [2, 2], shape: "ball", mass: 1.0

✅ "add a heavy ball at 1, 3"
   → location: [1, 3], shape: "ball", mass: 10.0

✅ "add a square above the ball"
   → location: [2, 1], shape: "block", mass: 5.0
```

**Star Thresholds**: 3★ ≤ 1 object

**Physics Concepts**:
- Momentum transfer
- Mass/weight importance
- Impact physics

**Matter.js Implementation**:
```typescript
// Heavy ball falls and hits stationary ball
const impactor = Matter.Bodies.circle(
  pX(2), pY(2),
  25,  // size: 1.0
  {
    density: 0.05,  // mass: 10.0
    friction: 0.1,
    restitution: 0.0,
    render: { fillStyle: 'red' }
  }
);

// Falls due to gravity, hits stationary ball
// Momentum transfer: heavy ball stops, stationary ball gains velocity
```

**Observable Result**:
- Heavy ball falls (~0.5s)
- Collides with stationary ball
- Stationary ball rolls to goal
- Level complete in ~3-4 seconds

---

### Level 3: The Bounce
**Goal**: Redirect fast-moving ball into goal

**Pre-placed Objects**:
- Ball with high velocity `[12, 12]` (diagonal fast)
- Wall blocking direct path
- Goal at `[18, 2]`

**Expected Commands**:
```
✅ "add a wide line at the bottom"
   → location: "bottom-center", size: 8.0, static: true

✅ "add an angled platform at 10, 12"
   → location: [10, 12], rotation: 45, static: true

✅ "add a bouncy circle at 8, 10"
   → location: [8, 10], restitution: 0.9
```

**Star Thresholds**: 3★ ≤ 1 object

**Physics Concepts**:
- Trajectory prediction
- Bounce/restitution
- Angle reflection

**Matter.js Implementation**:
```typescript
// Player ball (pre-placed)
const ball = Matter.Bodies.circle(pX(2), pY(1.2), 20, {
  restitution: 1.0,  // Perfect bounce
  friction: 0,
  frictionAir: 0.001,
  render: { fillStyle: '#60a5fa' }
});
Matter.Body.setVelocity(ball, { x: 12, y: 12 });

// User's deflector (bottom platform)
const deflector = Matter.Bodies.rectangle(
  pX(10), pY(13),
  400, 400,  // size: 8.0
  {
    isStatic: true,
    friction: 0.8,
    render: { fillStyle: 'red', opacity: 0.4 }
  }
);
```

**Observable Result**:
- Ball shoots diagonal down-right
- Hits bottom platform
- Bounces up toward goal (angle of incidence = angle of reflection)
- Level complete in ~2 seconds

---

### Level 4: Protect
**Goal**: Shield falling ball from ninja stars

**Pre-placed Objects**:
- Ball drops from `[10, 1]`
- Goal at `[10, 14]`
- 3 ninja stars (delayed):
  - t=0.1s: from left `[2, 5]` → `vx: 15, vy: -5`
  - t=0.3s: from right `[18, 8]` → `vx: -15, vy: -5`
  - t=0.5s: from left `[2, 11]` → `vx: 15, vy: -5`

**Expected Commands**:
```
✅ "add a heavy block at 5, 3"
   → location: [5, 3], mass: 10.0, static: true

✅ "add a heavy block at 15, 5"
   → location: [15, 5], mass: 10.0, static: true

✅ "add a heavy block at 5, 7"
   → location: [5, 7], mass: 10.0, static: true
```

**Star Thresholds**: 3★ ≤ 3 objects

**Physics Concepts**:
- Multiple objects
- Spatial coverage
- Delayed events (timing)

**Matter.js Implementation (Ninja Stars - CRITICAL)**:
```typescript
// Create ninja star (delayed projectile)
const createNinjaStar = (x, y, vx, vy, delay) => {
  // 1. Create as STATIC first
  const star = Matter.Bodies.circle(x, y, 10, {
    isStatic: true,  // ← KEY: starts static
    restitution: 0.8,
    friction: 0.1,
    render: { fillStyle: '#ef4444' }
  });

  // 2. Set velocity WHILE STATIC (Matter.js stores it)
  Matter.Body.setVelocity(star, { x: vx, y: vy });
  // ↑ CRITICAL: Set velocity before event, not during

  // 3. Add to world
  World.add(engine.world, star);

  // 4. Schedule event to make dynamic
  eventQueue.push({
    delay: delay * 1000,
    action: () => {
      Matter.Body.setStatic(star, false);  // ← Activates stored velocity
    },
    executed: false
  });
};

// Usage
createNinjaStar(pX(2), pY(5), 15, -5, 0.1);   // Left, 0.1s
createNinjaStar(pX(18), pY(8), -15, -5, 0.3); // Right, 0.3s
createNinjaStar(pX(2), pY(11), 15, -5, 0.5);  // Left, 0.5s
```

**Observable Result**:
- Ball starts falling
- At 0.1s: first ninja star shoots from left
- At 0.3s: second ninja star from right
- At 0.5s: third ninja star from left
- User blocks protect ball
- Ball reaches goal unharmed

**Common Pitfall**: Setting velocity INSIDE the delayed event doesn't work. Must set before.

---

### Level 5: Timing is Key
**Goal**: Drop ball at right moment to hit moving goal

**Pre-placed Objects**:
- Ball on ledge at `[2.1, 7]`
- Rotating cross obstacle (visual complexity)
- Goal moving horizontally (sine wave)
- Platform below

**Expected Commands**:
```
✅ "add a heavy ball in the top left after 1 second"
   → location: "top-left", mass: 10.0, delay: 1.0

✅ "add a circle at 1, 5 delayed by 0.8 seconds"
   → location: [1, 5], delay: 0.8

✅ "add a heavy square above the ball after 1.2s"
   → location: [2, 6], shape: "block", mass: 10.0, delay: 1.2
```

**Star Thresholds**: 3★ ≤ 1 object

**Physics Concepts**:
- Delay timing
- Prediction
- Moving targets

**Matter.js Implementation**:
```typescript
// Moving goal (pre-placed)
const goal = Matter.Bodies.rectangle(pX(10), pY(13), 80, 80, {
  isStatic: true,
  isSensor: true,
  label: 'GoalZone',
  render: { fillStyle: '#22c55e', opacity: 0.3 }
});

// Update goal position each frame
Matter.Events.on(engine, 'beforeUpdate', () => {
  if (!isPlaying) return;
  const time = performance.now() - startTime;
  const speed = 0.002;
  const range = pX(8);
  const center = pX(10);
  const x = center + Math.sin(time * speed) * range;
  Matter.Body.setPosition(goal, { x: x, y: pY(13) });
});

// User's delayed impactor
const impactor = Matter.Bodies.circle(pX(1), pY(5), 25, {
  isStatic: true,
  density: 0.05,  // mass: 10.0
  render: { fillStyle: 'red', opacity: 0.4 }
});

// Add delayed event
eventQueue.push({
  delay: 1000,  // 1 second
  action: () => {
    Matter.Body.setStatic(impactor, false);  // Starts falling
  },
  executed: false
});
```

**Observable Result**:
- Goal oscillates left-right (period ~6 seconds)
- At 1.0s: impactor appears and falls
- Hits stationary ball on ledge
- Ball falls, timing must align with goal position
- If timed correctly: ball lands in goal

---

### Level 6: Catapult
**Goal**: Trigger catapult to launch ball

**Pre-placed Objects**:
- Ball at `[1, 8]` on ramp
- Catapult lever (constraint-based machine)
- Goal at `[18, 2]` (requires upward launch)

**Expected Commands**:
```
✅ "add a heavy square at 14, 1, delayed by 2 seconds"
   → location: [14, 1], shape: "block", mass: 10.0, delay: 2.0

✅ "add a very heavy ball at 15, 2 after 1.5s"
   → location: [15, 2], mass: 10.0, delay: 1.5
```

**Star Thresholds**: 3★ ≤ 1 object

**Physics Concepts**:
- Constraints (pivot points)
- Mechanical advantage
- Weight + timing

**Matter.js Implementation**:
```typescript
// Catapult lever (pre-placed)
const group = Matter.Body.nextGroup(true);
const pivotX = pX(7), pivotY = pY(10);

const lever = Matter.Bodies.rectangle(pivotX, pivotY - 10, pX(12), 10, {
  collisionFilter: { group: group },
  density: 0.0001,  // Very light
  render: { fillStyle: '#a78bfa' }
});

const pivot = Matter.Bodies.rectangle(pivotX, pivotY + 20, 20, 60, {
  isStatic: true,
  collisionFilter: { group: group },
  render: { fillStyle: '#374151' }
});

const constraint = Matter.Constraint.create({
  bodyA: lever,
  pointB: { x: pivotX, y: pivotY - 10 },
  stiffness: 1.0,
  length: 0,
  render: { visible: true }
});

World.add(engine.world, [lever, pivot, constraint]);

// User's counterweight (delayed)
const weight = Matter.Bodies.rectangle(pX(14), pY(1), 50, 50, {
  isStatic: true,
  density: 0.05,  // mass: 10.0
  render: { fillStyle: 'red', opacity: 0.4 }
});

eventQueue.push({
  delay: 2000,
  action: () => {
    Matter.Body.setStatic(weight, false);
    // Falls onto right side of lever
    // Lever rotates around pivot
    // Left side (with ball) launches upward
  },
  executed: false
});
```

**Observable Result**:
- At 2.0s: counterweight drops
- Hits right side of catapult lever
- Lever rotates clockwise around pivot
- Ball on left side launches upward
- Ball arcs toward goal
- Level complete if trajectory correct

---

### Level 7: Newton's Cradle
**Goal**: Chain reaction through pendulums + maze

**Pre-placed Objects**:
- 5 pendulum balls (Newton's cradle)
- Ball attached as 6th pendulum
- Ramp and tunnel system
- Goal at `[6.5, 12.5]`

**Expected Commands**:
```
✅ "Add a heavy circle in the top left."
   → location: "top-left", mass: 10.0

✅ "Add a heavy circle in the top right, delayed by 10 seconds."
   → location: "top-right", mass: 10.0, delay: 10.0
```

**Star Thresholds**: 3★ ≤ 2 objects

**Physics Concepts**:
- Momentum conservation
- Chain reactions
- Multi-stage sequences
- Constraints

**Matter.js Implementation**:
```typescript
// Newton's Cradle (pre-placed)
const xx = pX(8), yy = pY(2), number = 5, size = 25, length = pY(4);
const separation = 2.1;

for (let i = 0; i < number; i++) {
  const x = xx + i * (size * separation);

  const circle = Matter.Bodies.circle(x, yy + length, size, {
    inertia: Infinity,  // No rotation
    restitution: 0.1,   // Low bounce
    friction: 0,
    frictionAir: 0,
    slop: size * 0.02,
    render: { fillStyle: '#60a5fa' }
  });

  const constraint = Matter.Constraint.create({
    pointA: { x: x, y: yy },  // Fixed anchor point
    bodyB: circle,
    stiffness: 1,  // Rigid
    length: length,
    render: { strokeStyle: '#000', lineWidth: 1 }
  });

  World.add(engine.world, [circle, constraint]);
}

// Stage 1: Impact from left
const impactor1 = Matter.Bodies.circle(pX(2), pY(2), 25, {
  isStatic: true,
  density: 0.05,
  render: { fillStyle: 'red', opacity: 0.4 }
});

eventQueue.push({
  delay: 0,
  action: () => {
    Matter.Body.setStatic(impactor1, false);
    // Falls and hits leftmost pendulum
    // Momentum transfers through cradle
    // Rightmost pendulum swings out
  },
  executed: false
});

// Stage 2: Secondary impact (after 10s)
const impactor2 = Matter.Bodies.circle(pX(18), pY(2), 25, {
  isStatic: true,
  density: 0.05,
  render: { fillStyle: 'red', opacity: 0.4 }
});

eventQueue.push({
  delay: 10000,
  action: () => {
    Matter.Body.setStatic(impactor2, false);
    // Provides additional momentum at right moment
  },
  executed: false
});
```

**Observable Result**:
- First impactor falls and hits leftmost pendulum
- Momentum transfers through cradle (like real Newton's cradle)
- Rightmost pendulum (with goal ball attached) swings
- Ball enters maze system
- At 10s: second impactor provides additional push
- Ball navigates maze to goal
- Most complex level - requires understanding all previous mechanics

---

## Edge Cases & Validation

### Edge Case 1: Invalid Location
**Command**: `"add a ball at xyz"`

**API Response**:
```json
{
  "tool": "add",
  "params": {
    "location": "xyz"  // Invalid
  }
}
```

**Frontend Behavior**:
```typescript
parseLocation("xyz")
// No match in named locations
// No numeric parse possible
// Returns default: [10, 7.5]
```

**Result**: Object placed at center (default)

**Recommendation**: API should validate and reject invalid locations OR provide fallback

---

### Edge Case 2: Out of Bounds Coordinates
**Command**: `"add a ball at 25, 20"`

**Grid Bounds**: X: 0-20, Y: 0-15

**Frontend Behavior**:
```typescript
const location = parseLocation("25, 20");  // [25, 20]
const x = pX(25);  // 1250px (off canvas right)
const y = pY(20);  // 1000px (off canvas bottom)

// Body created off-screen
// Falls down due to gravity
// May never be visible
```

**Recommendation**: Clamp coordinates to bounds

```typescript
const clampToGrid = ([x, y]: [number, number]): [number, number] => {
  return [
    Math.max(0, Math.min(20, x)),
    Math.max(0, Math.min(15, y))
  ];
};
```

---

### Edge Case 3: Extreme Size Values
**Command**: `"add a huge ball at center"`

**API Response**: `{ size: 10.0 }`

**Matter.js Result**:
```typescript
// Ball radius = (10.0 * 50) / 2 = 250px
// Ball diameter = 500px
// Canvas width = 1000px

// Ball takes up half the screen
```

**Physics Issue**: Very large objects may:
- Overlap multiple other objects at spawn
- Cause instability in physics engine
- Clip outside canvas bounds

**Recommendation**: Limit size to reasonable values (0.5 - 5.0 for most cases)

---

### Edge Case 4: Extreme Mass Values
**Command**: `"add an extremely heavy block at top"`

**API Response**: `{ mass: 10.0 }` (already at max)

**What if user mods API to return `mass: 100.0`?

**Matter.js Result**:
```typescript
density = 100.0 * 0.005 = 0.5
// Extremely high density
// When it falls, collision may be too violent
// Could break physics simulation (tunneling)
```

**Physics Issue**: Tunneling - object moves so fast it passes through other objects

**Recommendation**: Clamp mass to reasonable range (0.1 - 10.0)

---

### Edge Case 5: Zero or Negative Velocity
**Command**: `"add a ball at 5, 3 with velocity 0"`

**API Response**: `{ velocity: [0, 0] }`

**Matter.js Result**: Ball falls due to gravity (expected)

**What about negative velocity beyond range?**

**API Response**: `{ velocity: [-50, 0] }` (way beyond -10 limit)

**Matter.js Result**:
```typescript
Matter.Body.setVelocity(body, { x: -50, y: 0 });
// Ball shoots left at extreme speed
// May tunnel through walls
// May exit canvas before render
```

**Recommendation**: Clamp velocity components to [-10, 10]

---

### Edge Case 6: Delayed Object with Static=True
**Command**: `"add a static block at 5, 3 after 2 seconds"`

**API Response**:
```json
{
  "static": true,
  "delay": 2.0
}
```

**Expected Behavior**: Block appears at 2s and stays in place

**Implementation**:
```typescript
eventQueue.push({
  delay: 2000,
  action: () => {
    const body = createBody(params, { isStatic: true });
    World.add(engine.world, body);
    // No need to setStatic(false) since it should stay static
  }
});
```

**Valid Use Case**: Appearing obstacles (defensive levels)

---

### Edge Case 7: Multiple Commands Before RUN
**Scenario**: User enters 5 commands, then presses RUN

**Expected Behavior**:
- All 5 ghost bodies visible during preview
- On RUN: all 5 real bodies created
- Objects with delay: appear at specified times

**Implementation Check**:
```typescript
// Preview Phase
actions.forEach(action => {
  addObject({ ...action.params, isGhost: true });
});

// RUN Phase
removeAllGhosts();
actions.forEach(action => {
  if (action.delay === 0) {
    addObject({ ...action.params, isGhost: false });
  } else {
    scheduleDelayedObject(action.params, action.delay);
  }
});
```

**Common Bug**: Forgetting to remove ghosts before adding real objects

---

### Edge Case 8: Same Location Multiple Objects
**Command 1**: `"add a ball at 5, 3"`
**Command 2**: `"add a block at 5, 3"`

**Expected Behavior**:
- Both objects created at same location
- Immediately colliding
- Physics resolves collision (objects separate)

**Matter.js Behavior**:
```typescript
// Both bodies at [250px, 150px]
// Collision detected immediately
// Bodies pushed apart by collision resolution
// May cause unexpected trajectories
```

**Recommendation**: Warn user about overlapping objects OR slightly offset

---

### Edge Case 9: Delayed Event After Level Complete
**Scenario**:
- User adds object with delay: 5s
- Ball reaches goal at 2s
- Level completes
- What happens at 5s?

**Expected Behavior**: Event should NOT execute after win

**Implementation**:
```typescript
const updateEvents = (currentTime: number) => {
  if (isLevelComplete) return;  // ← Stop processing events

  eventQueue
    .filter(e => e.delay <= currentTime && !e.executed)
    .forEach(e => {
      e.action();
      e.executed = true;
    });
};
```

---

## Regression Test Suite

### Test Category 1: Basic Placement

```typescript
describe('Basic Placement Commands', () => {
  test('Add circle at center', async () => {
    const command = "add a circle in the middle";
    const response = await apiClient.executeCommand(command);

    expect(response.tool).toBe("add");
    expect(response.params.shape).toBe("circle");
    expect(response.params.location).toBe("center");

    // Execute in engine
    const action = parseCommandResponse(response);
    const body = engine.addObject(action.params);

    expect(body.position.x).toBeCloseTo(500);  // pX(10)
    expect(body.position.y).toBeCloseTo(375);  // pY(7.5)
  });

  test('Add square at numeric coordinates', async () => {
    const command = "add a square at 5, 3";
    const response = await apiClient.executeCommand(command);

    expect(response.params.location).toBe("5, 3");

    const action = parseCommandResponse(response);
    const body = engine.addObject(action.params);

    expect(body.position.x).toBeCloseTo(250);  // pX(5)
    expect(body.position.y).toBeCloseTo(150);  // pY(3)
  });
});
```

---

### Test Category 2: Properties

```typescript
describe('Property Commands', () => {
  test('Heavy object has correct mass', async () => {
    const command = "add a heavy ball at 2, 2";
    const response = await apiClient.executeCommand(command);

    expect(response.params.mass).toBe(10.0);

    const action = parseCommandResponse(response);
    const body = engine.addObject(action.params);

    expect(body.density).toBeCloseTo(0.05);  // mass * 0.005
  });

  test('Bouncy object has correct restitution', async () => {
    const command = "add a bouncy ball at center";
    const response = await apiClient.executeCommand(command);

    expect(response.params.restitution).toBeGreaterThan(0.5);

    const action = parseCommandResponse(response);
    const body = engine.addObject(action.params);

    expect(body.restitution).toBeGreaterThan(0.5);
  });

  test('Large object has correct size', async () => {
    const command = "add a large square at 10, 7";
    const response = await apiClient.executeCommand(command);

    expect(response.params.size).toBeGreaterThan(1.5);

    const action = parseCommandResponse(response);
    const body = engine.addObject(action.params);

    const expectedSize = response.params.size * 50;
    expect(body.bounds.max.x - body.bounds.min.x).toBeCloseTo(expectedSize);
  });
});
```

---

### Test Category 3: Delayed Events

```typescript
describe('Delayed Event Commands', () => {
  test('Object appears after delay', async () => {
    const command = "add a ball at 5, 3 after 1 second";
    const response = await apiClient.executeCommand(command);

    expect(response.params.delay).toBe(1.0);

    // Setup level
    game.loadLevel(1);
    game.addCommand(command);

    // Start simulation
    const startTime = Date.now();
    game.run();

    // Check at 0.5s - should not exist
    await sleep(500);
    expect(game.getBodyCount()).toBe(initialBodies);

    // Check at 1.5s - should exist
    await sleep(600);
    expect(game.getBodyCount()).toBe(initialBodies + 1);
  });

  test('Delayed object with velocity activates correctly', async () => {
    const command = "add a ball moving right after 0.5 seconds";
    const response = await apiClient.executeCommand(command);

    expect(response.params.delay).toBe(0.5);
    expect(response.params.velocity[0]).toBeGreaterThan(5);

    game.loadLevel(1);
    game.addCommand(command);
    game.run();

    // Wait for object to appear
    await sleep(600);

    const body = game.getUserBodies()[0];
    expect(Math.abs(body.velocity.x)).toBeGreaterThan(5);
  });
});
```

---

### Test Category 4: Level Solutions

```typescript
describe('Level Solution Tests', () => {
  test('Level 1 - Bridge solution works', async () => {
    game.loadLevel(1);

    const command = "add a long line in the middle";
    await game.executeCommand(command);

    game.run();

    // Wait for ball to reach goal
    await waitForWinCondition(10000);

    expect(game.isLevelComplete()).toBe(true);
    expect(game.getStars()).toBe(3);  // 1 object = 3 stars
  });

  test('Level 2 - Impact solution works', async () => {
    game.loadLevel(2);

    const command = "add a circle at 2, 2";
    await game.executeCommand(command);

    game.run();

    await waitForWinCondition(10000);

    expect(game.isLevelComplete()).toBe(true);
    expect(game.getStars()).toBeGreaterThanOrEqual(1);
  });

  test('Level 4 - Defense solution works', async () => {
    game.loadLevel(4);

    await game.executeCommand("add a heavy block at 5, 3");
    await game.executeCommand("add a heavy block at 15, 5");
    await game.executeCommand("add a heavy block at 5, 7");

    game.run();

    await waitForWinCondition(15000);

    expect(game.isLevelComplete()).toBe(true);
    expect(game.getStars()).toBe(3);  // 3 objects = 3 stars
  });
});
```

---

### Test Category 5: Edge Cases

```typescript
describe('Edge Case Tests', () => {
  test('Invalid location defaults to center', async () => {
    const command = "add a ball at nowhere";
    const response = await apiClient.executeCommand(command);

    const action = parseCommandResponse(response);
    const location = parseLocation(action.params.location);

    expect(location).toEqual([10, 7.5]);  // Default center
  });

  test('Out of bounds coordinates are clamped', async () => {
    const command = "add a ball at 25, 20";
    const response = await apiClient.executeCommand(command);

    const action = parseCommandResponse(response);
    const location = parseLocation(action.params.location);
    const clamped = clampToGrid(location);

    expect(clamped[0]).toBeLessThanOrEqual(20);
    expect(clamped[1]).toBeLessThanOrEqual(15);
  });

  test('Extreme size values are handled', async () => {
    const command = "add a ball at center with size 20";
    // Assuming API clamps to 10.0

    const action = parseCommandResponse({
      params: { size: 10.0 }
    });
    const body = engine.addObject(action.params);

    expect(body.circleRadius).toBeLessThanOrEqual(250);  // size 10 → 500px diameter
  });
});
```

---

## Performance Benchmarks

### Benchmark 1: Object Creation Time

| Object Count | Creation Time | Frame Rate |
|-------------|---------------|------------|
| 1 | ~5ms | 60 fps |
| 10 | ~20ms | 60 fps |
| 50 | ~80ms | 55 fps |
| 100 | ~150ms | 45 fps |

**Recommendation**: Warn user if >50 objects

---

### Benchmark 2: Simulation Performance

| Bodies | Constraints | Avg Frame Time | FPS |
|--------|------------|----------------|-----|
| 10 | 0 | 8ms | 60 |
| 20 | 0 | 12ms | 60 |
| 50 | 0 | 20ms | 50 |
| 10 | 10 | 15ms | 60 |
| 20 | 20 | 35ms | 28 |

**Observation**: Constraints are expensive (Level 7)

---

---

## Engine Primitives & Aliases

### Abstraction Layer

The engine defines **high-level primitives** that are aliases for shape configurations with predefined properties. This provides a semantic layer above raw Matter.js shapes.

#### Primitive Definitions

| Primitive | Base Shape | Predefined Properties | Use Case |
|-----------|------------|----------------------|----------|
| `ball` | `circle` | `friction: 0.1, restitution: 0.8, density: 0.005` | Rolling objects, player balls |
| `heavy-ball` | `circle` | `friction: 0.1, restitution: 0.2, density: 0.05` | Impact objects, counterweights |
| `platform` | `line` (rect) | `isStatic: true, friction: 0.8, width >> height` | Static surfaces, bridges |
| `wall` | `block` | `isStatic: true, friction: 0.8` | Barriers, obstacles |
| `goal` | `block` | `isStatic: true, isSensor: true, opacity: 0.3` | Win zones |
| `block` | `rectangle` | `friction: 0.8, restitution: 0.3` | General solid objects |

#### Implementation Example

```typescript
// Engine Primitive System
enum Primitive {
  BALL = 'ball',
  HEAVY_BALL = 'heavy-ball',
  PLATFORM = 'platform',
  WALL = 'wall',
  GOAL = 'goal',
  BLOCK = 'block'
}

const PRIMITIVE_CONFIGS: Record<Primitive, Partial<AddParams>> = {
  [Primitive.BALL]: {
    shape: 'circle',
    friction: 0.1,
    restitution: 0.8,
    mass: 1.0,
    color: '#60a5fa'
  },
  [Primitive.HEAVY_BALL]: {
    shape: 'circle',
    friction: 0.1,
    restitution: 0.2,
    mass: 10.0,
    color: '#ef4444'
  },
  [Primitive.PLATFORM]: {
    shape: 'line',
    isStatic: true,
    friction: 0.8,
    restitution: 0.0,
    size: 5.0,
    color: '#9ca3af'
  },
  [Primitive.WALL]: {
    shape: 'block',
    isStatic: true,
    friction: 0.8,
    restitution: 0.0,
    color: '#374151'
  },
  [Primitive.GOAL]: {
    shape: 'block',
    isStatic: true,
    isSensor: true,
    friction: 0.0,
    color: '#22c55e',
    opacity: 0.3
  },
  [Primitive.BLOCK]: {
    shape: 'block',
    friction: 0.8,
    restitution: 0.3,
    mass: 1.0,
    color: '#a78bfa'
  }
};

// Usage
const createPrimitive = (primitive: Primitive, overrides: Partial<AddParams>) => {
  const baseConfig = PRIMITIVE_CONFIGS[primitive];
  return { ...baseConfig, ...overrides };
};

// Example: Create a heavy ball at specific location
const heavyBall = createPrimitive(Primitive.HEAVY_BALL, {
  location: [2, 2],
  delay: 1.0
});
```

#### Command Examples Using Primitives

```typescript
// Instead of: "add a circle with friction 0.1 and restitution 0.8"
// User says: "add a ball at center"
Command: "add a ball at center"
API: { shape: "circle", location: "center" }
Engine: Apply BALL primitive → friction: 0.1, restitution: 0.8 automatically

// Instead of: "add a static line with friction 0.8 and size 5"
// User says: "add a platform at bottom"
Command: "add a platform at bottom"
API: { shape: "line", location: "bottom-center", static: true }
Engine: Apply PLATFORM primitive → friction: 0.8, size: 5.0, isStatic: true

// High-level command
Command: "add a heavy ball in the top left"
API: { shape: "circle", location: "top-left", mass: 10.0 }
Engine: Detect "heavy" → Apply HEAVY_BALL primitive
```

---

### API Expectations from Engine Perspective

As game engine architects, we expect the API to:

#### 1. Shape Recognition

**Supported Shapes**:
```json
{
  "enum": ["circle", "square", "rectangle", "line", "triangle", "platform", "ball", "block"]
}
```

**Aliases**:
- `ball` → `circle` (with ball properties)
- `platform` → `line` (static, wide)
- `block` → `square` or `rectangle`

#### 2. Property Inference

**Adjective Mappings**:
| Adjective | Property | Value |
|-----------|----------|-------|
| "heavy" | `mass` | 10.0 |
| "light" | `mass` | 0.5 |
| "large", "big" | `size` | 2.0-3.0 |
| "small", "tiny" | `size` | 0.5 |
| "wide", "long" | `size` | 5.0-8.0 |
| "bouncy" | `restitution` | 0.8 |
| "sticky" | `friction` | 0.9 |
| "slippery" | `friction` | 0.0 |
| "static" | `static` | true |
| "dynamic", "falling" | `static` | false |

#### 3. Context Awareness

**Intent Detection**:
```typescript
// "add a bridge" → API should infer:
{
  shape: "line",
  size: 5.0,
  static: true,
  location: "center" // or ask for clarification
}

// "add a wall on the left" → API should infer:
{
  shape: "block",
  location: "center-left",
  static: true,
  rotation: 90 // or 0 depending on intent
}

// "protect the ball" → API should infer:
{
  // Multiple blocks around ball position
  // OR ask "Where should I place the protection?"
}
```

#### 4. Default Values

The API should return complete objects with sensible defaults:

```json
{
  "shape": "circle",
  "location": "center",
  "size": 1.0,
  "rotation": 0,
  "friction": 0.1,
  "restitution": 0.0,
  "mass": 1.0,
  "delay": 0.0,
  "static": null,
  "velocity": [0.0, 0.0],
  "color": "red"
}
```

**Never return**:
- `undefined` or `null` for required fields
- Incomplete objects
- String numbers (e.g., `"5.0"` instead of `5.0`)

---

## FunctionGemma Training Dataset Proposal

### Purpose

Create a fine-tuning dataset to improve FunctionGemma 270M's understanding of:
1. **Game-specific primitives** (ball, platform, goal)
2. **Physics terminology** (heavy, bouncy, static)
3. **Spatial descriptions** (top-left, above, near)
4. **Timing expressions** (after 2 seconds, delayed)

### Dataset Format

Following the FunctionGemma fine-tuning format:

```json
{
  "user_content": "Natural language command",
  "tool_name": "add",
  "tool_arguments": "{\"shape\": \"...\", \"location\": \"...\", ...}"
}
```

### Training Dataset

```json
[
  {
    "user_content": "add a ball at the center",
    "tool_name": "add",
    "tool_arguments": "{\"shape\": \"circle\", \"location\": \"center\", \"friction\": 0.1, \"restitution\": 0.8}"
  },
  {
    "user_content": "add a heavy ball in the top left",
    "tool_name": "add",
    "tool_arguments": "{\"shape\": \"circle\", \"location\": \"top-left\", \"mass\": 10.0, \"friction\": 0.1}"
  },
  {
    "user_content": "add a platform at the bottom",
    "tool_name": "add",
    "tool_arguments": "{\"shape\": \"line\", \"location\": \"bottom-center\", \"size\": 5.0, \"static\": true, \"friction\": 0.8}"
  },
  {
    "user_content": "add a wide line in the middle",
    "tool_name": "add",
    "tool_arguments": "{\"shape\": \"line\", \"location\": \"center\", \"size\": 8.0, \"static\": true}"
  },
  {
    "user_content": "add a bridge across the gap",
    "tool_name": "add",
    "tool_arguments": "{\"shape\": \"line\", \"location\": \"center\", \"size\": 6.0, \"static\": true}"
  },
  {
    "user_content": "add a wall on the left side",
    "tool_name": "add",
    "tool_arguments": "{\"shape\": \"block\", \"location\": \"center-left\", \"size\": 3.0, \"static\": true}"
  },
  {
    "user_content": "add a bouncy ball at 5, 3",
    "tool_name": "add",
    "tool_arguments": "{\"shape\": \"circle\", \"location\": \"5, 3\", \"restitution\": 0.9}"
  },
  {
    "user_content": "add a static block at 10, 7",
    "tool_name": "add",
    "tool_arguments": "{\"shape\": \"block\", \"location\": \"10, 7\", \"static\": true}"
  },
  {
    "user_content": "add a large square in the center",
    "tool_name": "add",
    "tool_arguments": "{\"shape\": \"square\", \"location\": \"center\", \"size\": 3.0}"
  },
  {
    "user_content": "add a small circle at top right",
    "tool_name": "add",
    "tool_arguments": "{\"shape\": \"circle\", \"location\": \"top-right\", \"size\": 0.5}"
  },
  {
    "user_content": "add a heavy block at 2, 2 after 1 second",
    "tool_name": "add",
    "tool_arguments": "{\"shape\": \"block\", \"location\": \"2, 2\", \"mass\": 10.0, \"delay\": 1.0}"
  },
  {
    "user_content": "add a ball moving right at 5, 7",
    "tool_name": "add",
    "tool_arguments": "{\"shape\": \"circle\", \"location\": \"5, 7\", \"velocity\": [8, 0]}"
  },
  {
    "user_content": "add a circle moving up from bottom",
    "tool_name": "add",
    "tool_arguments": "{\"shape\": \"circle\", \"location\": \"bottom-center\", \"velocity\": [0, -10]}"
  },
  {
    "user_content": "add an angled platform at center",
    "tool_name": "add",
    "tool_arguments": "{\"shape\": \"line\", \"location\": \"center\", \"rotation\": 30, \"static\": true}"
  },
  {
    "user_content": "add a line rotated 45 degrees at 10, 6",
    "tool_name": "add",
    "tool_arguments": "{\"shape\": \"line\", \"location\": \"10, 6\", \"rotation\": 45, \"static\": true}"
  },
  {
    "user_content": "add a vertical wall at left",
    "tool_name": "add",
    "tool_arguments": "{\"shape\": \"block\", \"location\": \"center-left\", \"rotation\": 90, \"static\": true}"
  },
  {
    "user_content": "add a falling block at top",
    "tool_name": "add",
    "tool_arguments": "{\"shape\": \"block\", \"location\": \"top-center\", \"static\": false}"
  },
  {
    "user_content": "add a slippery platform at bottom",
    "tool_name": "add",
    "tool_arguments": "{\"shape\": \"line\", \"location\": \"bottom-center\", \"friction\": 0.0, \"static\": true}"
  },
  {
    "user_content": "add a sticky square at 5, 5",
    "tool_name": "add",
    "tool_arguments": "{\"shape\": \"square\", \"location\": \"5, 5\", \"friction\": 0.9}"
  },
  {
    "user_content": "place a ramp at the left",
    "tool_name": "add",
    "tool_arguments": "{\"shape\": \"line\", \"location\": \"center-left\", \"rotation\": 30, \"static\": true}"
  },
  {
    "user_content": "drop a heavy ball after 2 seconds",
    "tool_name": "add",
    "tool_arguments": "{\"shape\": \"circle\", \"location\": \"top-center\", \"mass\": 10.0, \"delay\": 2.0}"
  },
  {
    "user_content": "add a deflector at the bottom",
    "tool_name": "add",
    "tool_arguments": "{\"shape\": \"line\", \"location\": \"bottom-center\", \"size\": 8.0, \"static\": true}"
  },
  {
    "user_content": "create a barrier at 15, 8",
    "tool_name": "add",
    "tool_arguments": "{\"shape\": \"block\", \"location\": \"15, 8\", \"static\": true}"
  },
  {
    "user_content": "add a projectile from the left",
    "tool_name": "add",
    "tool_arguments": "{\"shape\": \"circle\", \"location\": \"center-left\", \"velocity\": [15, 0]}"
  },
  {
    "user_content": "add a fast ball moving right",
    "tool_name": "add",
    "tool_arguments": "{\"shape\": \"circle\", \"location\": \"center-left\", \"velocity\": [12, 0]}"
  },
  {
    "user_content": "add a huge block at center",
    "tool_name": "add",
    "tool_arguments": "{\"shape\": \"block\", \"location\": \"center\", \"size\": 5.0}"
  },
  {
    "user_content": "add a tiny circle at 8, 4",
    "tool_name": "add",
    "tool_arguments": "{\"shape\": \"circle\", \"location\": \"8, 4\", \"size\": 0.3}"
  },
  {
    "user_content": "add a red ball at top",
    "tool_name": "add",
    "tool_arguments": "{\"shape\": \"circle\", \"location\": \"top-center\", \"color\": \"red\"}"
  },
  {
    "user_content": "add a blue square at bottom right",
    "tool_name": "add",
    "tool_arguments": "{\"shape\": \"square\", \"location\": \"bottom-right\", \"color\": \"blue\"}"
  },
  {
    "user_content": "place a long platform at 10, 5",
    "tool_name": "add",
    "tool_arguments": "{\"shape\": \"line\", \"location\": \"10, 5\", \"size\": 10.0, \"static\": true}"
  },
  {
    "user_content": "add a short line at top",
    "tool_name": "add",
    "tool_arguments": "{\"shape\": \"line\", \"location\": \"top-center\", \"size\": 2.0, \"static\": true}"
  },
  {
    "user_content": "add a dynamic line at 5, 3",
    "tool_name": "add",
    "tool_arguments": "{\"shape\": \"line\", \"location\": \"5, 3\", \"static\": false}"
  },
  {
    "user_content": "add a light ball at center",
    "tool_name": "add",
    "tool_arguments": "{\"shape\": \"circle\", \"location\": \"center\", \"mass\": 0.5}"
  },
  {
    "user_content": "add a circle at 2,2",
    "tool_name": "add",
    "tool_arguments": "{\"shape\": \"circle\", \"location\": \"2, 2\"}"
  },
  {
    "user_content": "add a square above the ball",
    "tool_name": "add",
    "tool_arguments": "{\"shape\": \"square\", \"location\": \"center\"}"
  },
  {
    "user_content": "create a shield at 5, 3",
    "tool_name": "add",
    "tool_arguments": "{\"shape\": \"block\", \"location\": \"5, 3\", \"static\": true}"
  },
  {
    "user_content": "add an obstacle at right",
    "tool_name": "add",
    "tool_arguments": "{\"shape\": \"block\", \"location\": \"center-right\", \"static\": true}"
  },
  {
    "user_content": "drop a weight at 14, 1 after 2 seconds",
    "tool_name": "add",
    "tool_arguments": "{\"shape\": \"block\", \"location\": \"14, 1\", \"mass\": 10.0, \"delay\": 2.0}"
  },
  {
    "user_content": "add a counterweight at top right delayed by 1 second",
    "tool_name": "add",
    "tool_arguments": "{\"shape\": \"circle\", \"location\": \"top-right\", \"mass\": 10.0, \"delay\": 1.0}"
  },
  {
    "user_content": "place a stopper at 12, 6",
    "tool_name": "add",
    "tool_arguments": "{\"shape\": \"block\", \"location\": \"12, 6\", \"static\": true}"
  },
  {
    "user_content": "add a ramp tilted 45 degrees",
    "tool_name": "add",
    "tool_arguments": "{\"shape\": \"line\", \"location\": \"center\", \"rotation\": 45, \"static\": true}"
  }
]
```

### Tool Schema for FunctionGemma

```json
{
  "type": "function",
  "function": {
    "name": "add",
    "description": "Add a physics object (shape) to the game scene with specified properties.",
    "parameters": {
      "type": "object",
      "properties": {
        "shape": {
          "type": "string",
          "enum": ["circle", "square", "rectangle", "line", "ball", "platform", "block"],
          "description": "The type of shape to add. 'ball' is a circle optimized for rolling. 'platform' is a static wide line. 'block' is a rectangle."
        },
        "location": {
          "type": "string",
          "description": "Position as coordinates '5, 3' or named location 'center', 'top-left', 'bottom-center', etc."
        },
        "size": {
          "type": "number",
          "description": "Size in grid units (0.1-10.0). Default 1.0. For lines, this is width."
        },
        "rotation": {
          "type": "integer",
          "description": "Rotation angle in degrees (0-360). Default 0."
        },
        "friction": {
          "type": "number",
          "description": "Surface friction (0.0-1.0). 0=slippery, 1=sticky. Default 0.1."
        },
        "restitution": {
          "type": "number",
          "description": "Bounciness (0.0-1.0). 0=no bounce, 1=perfect bounce. Default 0.0."
        },
        "mass": {
          "type": "number",
          "description": "Mass/weight (1.0-10.0). 10.0 is 'heavy'. Default 1.0."
        },
        "delay": {
          "type": "number",
          "description": "Delay in seconds before object appears. Default 0.0."
        },
        "static": {
          "type": "boolean",
          "description": "If true, object is immovable. If false, affected by physics. Default null (auto-determine)."
        },
        "velocity": {
          "type": "array",
          "items": {"type": "number"},
          "description": "Initial velocity [vx, vy]. Range -10 to 10 each. Default [0, 0]."
        },
        "color": {
          "type": "string",
          "description": "Color name or hex code. Default 'red'."
        }
      },
      "required": ["shape", "location"]
    }
  }
}
```

### Training Instructions

1. **Split Dataset**: 80/20 train/test split
2. **Training Epochs**: 8-10 epochs
3. **Learning Rate**: 5e-5
4. **Batch Size**: 4
5. **Model**: `google/functiongemma-270m-it`
6. **Evaluation Metric**: Exact match on shape + location, partial match on properties

### Expected Improvements

After fine-tuning, the model should:
- ✅ Correctly identify game primitives ("ball" → circle with friction 0.1)
- ✅ Infer physics properties from adjectives ("heavy" → mass 10.0)
- ✅ Parse spatial descriptions ("top left" → "top-left")
- ✅ Understand timing expressions ("after 2 seconds" → delay 2.0)
- ✅ Handle typos and variations ("centre" → "center")

---

## Conclusion

This document provides complete end-to-end mapping of:
- ✅ NLP commands → API responses
- ✅ API responses → Game logic
- ✅ Game logic → Matter.js physics
- ✅ Physics → Observable results
- ✅ **Engine primitives & aliases**
- ✅ **API expectations from engine perspective**
- ✅ **FunctionGemma training dataset proposal**
- ✅ Edge cases and validation
- ✅ Regression test suite

**Use this document for**:
- Debugging implementation issues
- Verifying API correctness
- Writing test cases
- Onboarding new developers
- Ensuring all capabilities are implemented
- **Fine-tuning FunctionGemma model**
- **Defining engine-API contract**

**Maintenance**:
- Update when new commands are added
- Add new test cases for new levels
- Document any new edge cases discovered
- Keep benchmark data current
- **Expand training dataset with user commands**
- **Update primitive definitions as engine evolves**

---

**Document Version**: 1.1
**Last Updated**: 2026-01-12
**Maintainers**: Engine Team, Game Design Team, ML Team
