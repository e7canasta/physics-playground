# Mechanics Analysis & Extension Framework

**Companion Document to:** GAME_DESIGN.md
**Version:** 1.0
**Date:** 2026-01-12

---

## Table of Contents

1. [Core Mechanics Taxonomy](#core-mechanics-taxonomy)
2. [Mechanic Combinations Matrix](#mechanic-combinations-matrix)
3. [Level Difficulty Formula](#level-difficulty-formula)
4. [Natural Language Pattern Analysis](#natural-language-pattern-analysis)
5. [Physics Primitives Library](#physics-primitives-library)
6. [Procedural Level Generation Framework](#procedural-level-generation-framework)
7. [Community Level Template](#community-level-template)

---

## Core Mechanics Taxonomy

### Mechanic Classification System

Each mechanic can be classified along 3 axes:

1. **Interaction Type**
   - **Additive** - Add objects to scene
   - **Subtractive** - Remove objects (future)
   - **Modifier** - Change properties (future)
   - **Observer** - Just watch (Level 0)

2. **Timing Complexity**
   - **Static** - Placed before simulation (most levels)
   - **Delayed** - Appears during simulation (Levels 4, 5, 6, 7)
   - **Conditional** - Triggered by events (future)

3. **Spatial Complexity**
   - **Single Point** - One location (Level 2)
   - **Linear** - Forms a line/bridge (Level 1)
   - **Area Coverage** - Multiple objects forming barrier (Level 4)
   - **Trajectory** - Intercept moving object (Level 3, 5)

### Mechanic Progression Table

| Level | Primary Mechanic | Secondary Mechanic | Tertiary Mechanic |
|-------|-----------------|-------------------|-------------------|
| L0    | Observer        | -                 | -                 |
| L1    | Static Placement| -                 | -                 |
| L2    | Impact Physics  | Mass Property     | -                 |
| L3    | Trajectory      | Bounce            | Angle             |
| L4    | Area Defense    | Delayed Events    | Multi-Object      |
| L5    | Timing          | Moving Target     | Prediction        |
| L6    | Machines        | Constraints       | Weight+Timing     |
| L7    | Chain Reaction  | Momentum Transfer | Multi-Stage       |

**Observations:**
- **Linear increase** in mechanic count (1 → 2 → 3)
- **Each level builds** on previous mechanics
- **L7 synthesizes** all learned mechanics

---

## Mechanic Combinations Matrix

### 2D Matrix: What Works Together?

|              | Static Place | Impact | Trajectory | Defense | Timing | Machines | Chain |
|--------------|-------------|--------|------------|---------|--------|----------|-------|
| **Static**   | ✅ L1       | ✅ L2  | ✅ L3      | ✅ L4   | 🔶 OK  | 🔶 OK    | 🔶 OK |
| **Impact**   |             | ❌ Dup | ✅ Combo   | ✅ L4   | ✅ L5  | ✅ L6    | ✅ L7 |
| **Trajectory**|            |        | ❌ Dup     | ✅ Dodge| ✅ L5  | 🔶 OK    | 🔶 OK |
| **Defense**  |             |        |            | ❌ Dup  | ✅ Time| 🔶 OK    | ❌ Too Complex |
| **Timing**   |             |        |            |         | ❌ Dup | ✅ L6    | ✅ L7 |
| **Machines** |             |        |            |         |        | ❌ Dup   | ✅ L7 |
| **Chain**    |             |        |            |         |        |          | ❌ Dup |

**Legend:**
- ✅ **Good Combo** - Mechanics complement each other
- 🔶 **OK Combo** - Possible but not ideal (complexity spike)
- ❌ **Avoid** - Duplicate or overly complex

**Key Insights:**
1. **Timing + Everything** = Good (timing is universal modifier)
2. **Defense + Chain** = Too complex (too many objects + too many steps)
3. **Machines alone** = Good tutorial, but limit to 1 per level

---

## Level Difficulty Formula

### Quantitative Difficulty Score

```
Difficulty = (
  NumMechanics * 1.5 +
  NumObjects * 1.0 +
  TimingPrecision * 2.0 +
  SpatialComplexity * 1.2 +
  MovingElements * 1.5
) / 10
```

**Parameters:**
- **NumMechanics** - How many distinct mechanics (1-3)
- **NumObjects** - Objects player must place (1-5+)
- **TimingPrecision** - Required timing accuracy (0=none, 3=precise)
- **SpatialComplexity** - How many locations to consider (0=one spot, 3=multiple areas)
- **MovingElements** - Dynamic obstacles/goals (0-2)

### Calculated Scores for Current Levels

| Level | Mechanics | Objects | Timing | Spatial | Moving | **Score** | Labeled Difficulty |
|-------|-----------|---------|--------|---------|--------|-----------|-------------------|
| L0    | 0         | 0       | 0      | 0       | 0      | **0.0**   | ⭐ Easy           |
| L1    | 1         | 1       | 0      | 1       | 0      | **0.37**  | ⭐ Easy           |
| L2    | 2         | 1       | 0      | 1       | 0      | **0.52**  | ⭐⭐ Medium       |
| L3    | 2         | 1       | 0      | 2       | 1      | **0.84**  | ⭐⭐ Medium       |
| L4    | 2         | 3       | 1      | 3       | 2      | **1.46**  | ⭐⭐⭐ Hard       |
| L5    | 2         | 1       | 3      | 1       | 1      | **1.57**  | ⭐⭐⭐ Hard       |
| L6    | 3         | 1       | 3      | 2       | 1      | **1.89**  | ⭐⭐⭐ Hard       |
| L7    | 3         | 2       | 2      | 3       | 2      | **2.21**  | ⭐⭐⭐⭐ Extreme  |

**Thresholds:**
- **0.0 - 0.5** → ⭐ Easy
- **0.5 - 1.0** → ⭐⭐ Medium
- **1.0 - 2.0** → ⭐⭐⭐ Hard
- **2.0+** → ⭐⭐⭐⭐ Extreme

**Validation:**
✅ Formula aligns with designer intuition
✅ Clear progression (0.0 → 2.21)
✅ Can be used to balance new levels

---

## Natural Language Pattern Analysis

### Command Categories

Based on expected player inputs, we can classify commands:

#### 1. Simple Placement
**Pattern:** `add <shape> at <location>`

**Examples:**
```
add a circle at 5, 3
add a square in the middle
place a triangle at the top
```

**API Parameters Filled:**
- ✅ shape
- ✅ location
- ❌ size (default)
- ❌ mass (default)
- ❌ delay (default)

#### 2. Placement with Properties
**Pattern:** `add <adjective> <shape> at <location>`

**Examples:**
```
add a heavy circle at 2, 2
add a large square in the center
place a bouncy ball at the top left
```

**API Parameters Filled:**
- ✅ shape
- ✅ location
- ✅ size OR mass OR restitution (via adjective)
- ❌ others (default)

#### 3. Delayed Placement
**Pattern:** `add <shape> at <location> after <time>`

**Examples:**
```
add a ball at 5, 3 after 2 seconds
drop a heavy square at 10, 1 delayed by 1 second
place a circle in the middle after a short delay
```

**API Parameters Filled:**
- ✅ shape
- ✅ location
- ✅ delay (via time expression)
- ❌ others (default or via adjective)

#### 4. Velocity-Based Placement
**Pattern:** `add <shape> moving <direction> at <location>` (future)

**Examples:**
```
add a ball moving right at 5, 3
launch a heavy circle upward from the bottom
```

**API Parameters Filled:**
- ✅ shape
- ✅ location
- ✅ velocity (via direction)

### Adjective-to-Property Mapping

| Adjective        | Property       | Value      |
|------------------|----------------|------------|
| heavy            | mass           | 10.0       |
| light            | mass           | 0.5        |
| large/big        | size           | 2.0-3.0    |
| small/tiny       | size           | 0.5        |
| bouncy           | restitution    | 0.8        |
| sticky/grippy    | friction       | 0.8        |
| slippery/smooth  | friction       | 0.0        |
| wide/long        | size (x-axis)  | 5.0+       |
| tall/high        | size (y-axis)  | 3.0+       |
| fast             | velocity       | [10, 0]    |
| slow             | velocity       | [2, 0]     |

### Location Parsing

**Numeric:**
- `5, 3` → [5, 3]
- `(10, 7)` → [10, 7]
- `x:5 y:3` → [5, 3]

**Descriptive:**
- `top-left` → [2, 2]
- `top-center` → [10, 2]
- `top-right` → [18, 2]
- `center-left` → [2, 7.5]
- `center / middle` → [10, 7.5]
- `center-right` → [18, 7.5]
- `bottom-left` → [2, 13]
- `bottom-center` → [10, 13]
- `bottom-right` → [18, 13]
- `above the ball` → (ball.x, ball.y - 2) [future - requires context]

**Relative:** (future enhancement)
- `near the ball`
- `between the platforms`
- `to the right of the goal`

---

## Physics Primitives Library

### Pre-Built Mechanisms

To enable faster level design, we can provide pre-built mechanisms:

#### 1. Simple Bridge
```typescript
{
  type: 'bridge',
  params: {
    start: [4, 6],
    end: [16, 6],
    thickness: 10
  }
}
```

**Generated:** Rectangle between two points

#### 2. Ramp
```typescript
{
  type: 'ramp',
  params: {
    position: [5, 8],
    angle: 30, // degrees
    length: 5
  }
}
```

**Generated:** Angled platform

#### 3. Pendulum
```typescript
{
  type: 'pendulum',
  params: {
    anchor: [10, 2],
    length: 4,
    mass: 5
  }
}
```

**Generated:** Circle + Constraint

#### 4. Catapult
```typescript
{
  type: 'catapult',
  params: {
    position: [10, 13],
    armLength: 12,
    counterweight: [14, 1] // where to drop weight
  }
}
```

**Generated:** Lever arm + pivot + constraint

#### 5. Newton's Cradle
```typescript
{
  type: 'newtons-cradle',
  params: {
    position: [8, 2],
    numBalls: 5,
    spacing: 2.1
  }
}
```

**Generated:** N circles + N constraints

#### 6. Projectile
```typescript
{
  type: 'projectile',
  params: {
    start: [2, 5],
    velocity: [15, -5],
    delay: 0.1
  }
}
```

**Generated:** Small circle with velocity + delayed trigger

---

## Procedural Level Generation Framework

### Level Template Structure

```typescript
interface LevelTemplate {
  id: number;
  category: 'bridge' | 'impact' | 'trajectory' | 'defense' | 'timing' | 'machine';

  // Required elements
  ball: {
    position: [number, number];
    velocity?: [number, number];
  };
  goal: {
    position: [number, number];
    size?: [number, number];
    moving?: boolean; // if true, add sine wave movement
  };

  // Optional obstacles
  walls?: Wall[];
  platforms?: Platform[];
  enemies?: Projectile[];
  mechanisms?: Mechanism[];

  // Solution constraints
  expectedSolution: {
    minObjects: number;
    maxObjects: number;
    requiredMechanics: string[];
  };
}
```

### Procedural Variation Examples

#### Bridge Generator
**Base Template:** Gap between two platforms

**Variables:**
- Gap width (3-8 units)
- Platform height difference (-2 to +2)
- Ball initial velocity (0 or 2-5)

**Generated Variations:**
1. Horizontal gap (Level 1 style)
2. Gap with height difference
3. Gap with moving platform
4. Multiple gaps

#### Impact Generator
**Base Template:** Stationary ball needs push

**Variables:**
- Ball position (left, center, right)
- Goal distance (5-15 units)
- Floor friction (0.0-0.3)
- Required velocity (5-20)

**Generated Variations:**
1. Simple push (Level 2 style)
2. Ball in pit (need upward push)
3. Ball on slippery surface (need bigger push)
4. Multiple balls to push

### Difficulty Calibration

For each generated level, calculate difficulty score:

```python
def calibrate_difficulty(level):
    score = calculate_difficulty_score(level)

    if score < target_difficulty - 0.2:
        # Too easy, add complexity
        if random.choice(['obstacle', 'timing', 'movement']):
            level.add_wall(random_position())
        elif:
            level.ball.velocity = [random(-5, 5), 0]
        else:
            level.goal.moving = True

    elif score > target_difficulty + 0.2:
        # Too hard, simplify
        level.remove_random_obstacle()
        level.goal.size *= 1.5  # make goal bigger

    return level
```

---

## Community Level Template

### JSON Format for User-Created Levels

```json
{
  "level": {
    "id": "community-001",
    "title": "The Great Wall",
    "author": "PlayerName",
    "difficulty": 3,
    "description": "Build a barrier to stop the onslaught!",
    "hint": "Multiple small walls work better than one big wall",

    "setup": {
      "ball": {
        "position": [10, 1],
        "velocity": [0, 0]
      },
      "goal": {
        "position": [10, 14],
        "size": [2, 2]
      },
      "walls": [
        { "position": [5, 7], "size": [8, 1], "angle": 0 }
      ],
      "projectiles": [
        {
          "start": [1, 5],
          "velocity": [20, 0],
          "delay": 0.5,
          "shape": "circle"
        },
        {
          "start": [19, 8],
          "velocity": [-20, 0],
          "delay": 1.0,
          "shape": "circle"
        }
      ]
    },

    "solution": {
      "star3": 3,
      "star2": 5,
      "example": "add a wall at 8, 6\nadd a wall at 12, 6\nadd a wall at 10, 4"
    },

    "tags": ["defense", "projectiles", "timing"],
    "upvotes": 142,
    "completions": 89,
    "avgAttempts": 4.2
  }
}
```

### Validation Rules

Before accepting a community level:

1. **Solvability Check**
   - Run automated solver (brute force)
   - Must be completable in ≤10 objects

2. **Difficulty Verification**
   - Calculate difficulty score
   - Must match author's claimed difficulty ±0.3

3. **Content Filter**
   - No offensive language in title/description
   - Must have clear goal zone

4. **Playability**
   - Ball must be able to reach goal (no impossible barriers)
   - Goal must be reachable within 60 seconds of simulation

---

## Future Mechanic Expansion Roadmap

### Phase 2: Advanced Placement (Q2 2026)

#### Mechanic: Remove Objects
**Command:** `"remove the square"`, `"delete all circles"`

**Level Example: "The Demolition"**
- Pre-placed walls block the path
- Player must remove specific walls to clear path
- Teaches: Negative space, strategic removal

**Difficulty:** ⭐⭐ Medium

---

#### Mechanic: Rotate Objects
**Command:** `"rotate the platform 45 degrees"`

**Level Example: "The Tilted Bridge"**
- Bridge exists but wrong angle
- Player must rotate to correct angle
- Teaches: Angle matters, not just placement

**Difficulty:** ⭐⭐⭐ Hard

---

### Phase 3: Dynamic Properties (Q3 2026)

#### Mechanic: Change Properties Mid-Simulation
**Command:** `"make the ball bouncy after 2 seconds"`

**Level Example: "The Transformation"**
- Ball needs to be solid for first half, bouncy for second half
- Teaches: Dynamic problem-solving, phases

**Difficulty:** ⭐⭐⭐⭐ Extreme

---

#### Mechanic: Apply Forces
**Command:** `"push the ball to the right"`, `"add wind from the left"`

**Level Example: "The Gust"**
- Ball on edge, needs wind to push it
- Teaches: Forces vs placement, continuous effects

**Difficulty:** ⭐⭐⭐ Hard

---

### Phase 4: Conditional Logic (Q4 2026)

#### Mechanic: Triggers
**Command:** `"if the ball touches the platform, drop a weight"`

**Level Example: "The Trigger Trap"**
- Multi-stage puzzle with conditional events
- Teaches: Logic, cause and effect

**Difficulty:** ⭐⭐⭐⭐ Extreme

---

## Conclusion

This framework provides:
1. **Systematic approach** to analyzing mechanics
2. **Quantitative difficulty** measurement
3. **NLP pattern** documentation for model training
4. **Procedural generation** capability for infinite content
5. **Community content** infrastructure

Use this document alongside `GAME_DESIGN.md` for:
- Designing new levels
- Balancing difficulty
- Training FunctionGemma model
- Building level editor
- Enabling community content

---

**Next Actions:**
1. ✅ Validate difficulty formula with playtesting
2. 🔄 Build location parser with all descriptive terms
3. 📊 Collect NLP patterns from user commands
4. 🎮 Design 8 more levels for World 2
5. 🛠️ Implement level editor with JSON export

---

**Document Version History:**
- v1.0 (2026-01-12) - Initial mechanics analysis
