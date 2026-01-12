# FunctionGemma Physics Playground - Game Design Document

**Version:** 1.0
**Date:** 2026-01-12
**Author:** Game Design Team

---

## Table of Contents

1. [High Concept](#high-concept)
2. [Core Mechanics](#core-mechanics)
3. [Player Experience](#player-experience)
4. [Level Design Philosophy](#level-design-philosophy)
5. [Level Breakdown](#level-breakdown)
6. [Progression System](#progression-system)
7. [Difficulty Curve](#difficulty-curve)
8. [Future Expansion Ideas](#future-expansion-ideas)

---

## High Concept

**Elevator Pitch:**
> "Use natural language to solve physics puzzles. Describe what you want, and FunctionGemma makes it happen."

**Core Loop:**
1. **Observe** - Analyze the level setup (ball, goal, obstacles)
2. **Plan** - Think about what physics objects you need
3. **Command** - Describe your solution in plain English
4. **Execute** - Run the simulation and watch your solution play out
5. **Iterate** - Adjust if needed, optimize for fewer objects (stars)

**Unique Selling Points:**
- **Natural Language Interface** - No coding required, just describe what you want
- **Physics-Based Puzzles** - Realistic Matter.js physics simulation
- **AI-Powered** - FunctionGemma model translates intent to game actions
- **Star Rating System** - Encourages optimization and creative solutions

---

## Core Mechanics

### 1. Object Placement
**Description:** Players can add physics objects to the scene.

**Available Shapes:**
- **Circle/Ball** - Rolls smoothly, good for momentum transfer
- **Square/Rectangle** - Stable platforms, good for blocking
- **Triangle** - Can act as ramps or wedges
- **Line/Platform** - Long horizontal surfaces, ideal for bridges

**Properties:**
- **Location** - Grid coordinates (0-20 x, 0-15 y) or descriptive ("top-left", "center")
- **Size** - Scale from 0.1 to 10.0 (default 1.0)
- **Mass/Weight** - Affects gravity and impact (1.0 to 10.0)
- **Friction** - How slippery the surface is (0.0 to 1.0)
- **Restitution** - Bounciness (0.0 to 1.0)
- **Color** - Visual identification
- **Delay** - Time before object appears (in seconds)
- **Velocity** - Initial movement vector [vx, vy]
- **Static/Dynamic** - Fixed in place vs affected by physics

### 2. Timing & Delays
**Description:** Objects can be set to appear after a delay.

**Use Cases:**
- Sequential actions (domino effects)
- Precise timing puzzles (moving targets)
- Chain reactions

### 3. Physics Simulation
**Engine:** Matter.js 2D physics

**Properties:**
- **Gravity:** 1.0 (downward)
- **Time Scale:** 0.5 (slower for visibility)
- **Realistic collisions, friction, bounce**

### 4. Win Condition
**Goal:** The **blue ball** must touch the **green goal zone**.

**Constraints:**
- Goal is a sensor (ball passes through, doesn't bounce)
- Collision detection is frame-based
- Timer starts on RUN, stops on win

### 5. Star Rating System
**3 Stars:** Use ≤ threshold₁ objects
**2 Stars:** Use ≤ threshold₂ objects
**1 Star:** Complete the level (any number of objects)

**Purpose:**
- Encourages optimization
- Promotes creative, minimal solutions
- Adds replayability

---

## Player Experience

### Target Audience
- **Primary:** Puzzle enthusiasts, casual gamers
- **Secondary:** AI/ML curious users, educators

### Learning Curve
1. **Tutorial (Level 0):** Passive observation - just press RUN
2. **Basic Placement (Level 1):** Add a single object to bridge a gap
3. **Impact Physics (Level 2):** Use weight to push the ball
4. **Trajectory (Level 3):** Redirect moving objects
5. **Defense (Level 4):** Block incoming threats
6. **Timing (Level 5):** Delayed actions for moving targets
7. **Complex Machines (Level 6):** Catapult mechanics
8. **Chain Reactions (Level 7):** Newton's cradle physics

### Emotional Journey
- **Wonder** (Tutorial) - "Wow, physics works!"
- **Confidence** (Levels 1-2) - "I can do this!"
- **Challenge** (Levels 3-4) - "Hmm, tricky..."
- **Mastery** (Levels 5-7) - "I'm a physics genius!"

---

## Level Design Philosophy

### Design Pillars

1. **Teach Through Play**
   - Each level introduces or reinforces one core mechanic
   - No explicit tutorials beyond level 0
   - Learning by experimentation

2. **Multiple Solutions**
   - Encourage creativity
   - Star system rewards optimization, not just completion
   - Example: Bridge can be one long line OR multiple small platforms

3. **Progressive Complexity**
   - Early levels: 1-2 objects, single mechanic
   - Mid levels: 3-5 objects, combined mechanics
   - Late levels: 5+ objects, precise timing

4. **Physics Clarity**
   - Grid overlay for spatial understanding
   - Velocity arrows show movement
   - Ghost preview before running simulation

---

## Level Breakdown

### Level 0: Tutorial
**ID:** 0
**Difficulty:** ⭐ Easy
**Theme:** Passive introduction

**Setup:**
- Ball starts at (2, ground) with velocity (10, 0)
- Goal at (18, ground)
- Floor below

**Objective:** Press RUN and watch the ball roll into the goal.

**Mechanics Taught:**
- Basic physics (ball rolls)
- Goal zone concept
- RUN button

**Solution:**
```
// No code needed!
```

**Star Thresholds:**
- 3★: 0 objects
- 2★: 1 object
- 1★: Any

**Designer Notes:**
- Sets expectations (physics is realistic)
- Zero friction for player - just observe
- Builds confidence

---

### Level 1: The Bridge
**ID:** 1
**Difficulty:** ⭐ Easy
**Theme:** Basic placement

**Setup:**
- Two angled platforms with a gap
- Ball at (3, 2)
- Goal at (18, 11)

**Objective:** Build a bridge across the gap.

**Mechanics Taught:**
- Object placement (line/platform)
- Spatial reasoning

**Solution:**
```
add a long line in the middle
```

**Alternative Solutions:**
```
add a line at 10, 6
add a platform at the center
add a square at 8, 5 and another at 12, 5
```

**Star Thresholds:**
- 3★: 1 object
- 2★: 2 objects
- 1★: Any

**Designer Notes:**
- First interactive level
- Teaches "size matters" (wide line better than narrow)
- Introduces coordinate system

**Possible Variations:**
- Wider gap (require multiple platforms)
- Angled gap (require precise angle)
- Moving platforms

---

### Level 2: A Little Push
**ID:** 2
**Difficulty:** ⭐⭐ Medium
**Theme:** Impact physics

**Setup:**
- Ball at rest at (2.2, ground)
- Goal at (18, ground)
- Ball has NO initial velocity

**Objective:** Give the ball momentum to reach the goal.

**Mechanics Taught:**
- Mass/weight property
- Impact transfer
- Kinetic energy

**Solution:**
```
Add a circle at 2,2
```

**Alternative Solutions:**
```
add a heavy ball at 1, 3
add a square above the ball
drop a triangle at 2.5, 1
```

**Star Thresholds:**
- 3★: 1 object
- 2★: 3 objects
- 1★: Any

**Designer Notes:**
- Introduces "domino effect"
- Teaches gravity as a tool
- Weight matters (heavy object = more impact)

**Possible Variations:**
- Ball in a pit (need to launch upward)
- Multiple balls (need to push all)

---

### Level 3: The Bounce
**ID:** 3
**Difficulty:** ⭐⭐ Medium
**Theme:** Trajectory redirection

**Setup:**
- Ball starts with high velocity (12, 12)
- Wall in center blocks direct path
- Goal at (18, 2)

**Objective:** Redirect the ball's path into the goal.

**Mechanics Taught:**
- Restitution (bounce)
- Angle reflection
- Trajectory prediction

**Solution:**
```
add a wide line at the bottom
```

**Alternative Solutions:**
```
add an angled platform at 10, 12
add a bouncy circle at 8, 10
```

**Star Thresholds:**
- 3★: 1 object
- 2★: 2 objects
- 1★: Any

**Designer Notes:**
- First level with pre-existing velocity
- Teaches "bank shot" concept
- Angle matters (visual feedback via velocity arrows)

**Possible Variations:**
- Multiple bounces required
- Moving wall
- Target moving goal

---

### Level 4: Protect
**ID:** 4
**Difficulty:** ⭐⭐⭐ Hard
**Theme:** Defense

**Setup:**
- Ball drops from top (10, 1)
- Goal at bottom (10, 14)
- **3 ninja stars** flying in from sides at different times:
  - t=0.1s: from left (2, 5) → right
  - t=0.3s: from right (18, 8) → left
  - t=0.5s: from left (2, 11) → right

**Objective:** Shield the ball from incoming projectiles.

**Mechanics Taught:**
- Multiple objects
- Spatial coverage
- Delayed events (enemies appear over time)

**Solution:**
```
add a heavy block at 5, 3
add a heavy block at 15, 5
add a heavy block at 5, 7
```

**Alternative Solutions:**
```
add a wall at 8, 6
add a platform at 10, 4
add multiple small shields
```

**Star Thresholds:**
- 3★: 3 objects
- 2★: 5 objects
- 1★: Any

**Designer Notes:**
- First "active threat" level
- Teaches strategic placement
- Introduces time-based events
- Multiple blocks better than one big wall (efficiency)

**Possible Variations:**
- More stars, different patterns
- Stars from all directions
- Moving goal

---

### Level 5: Timing is Key
**ID:** 5
**Difficulty:** ⭐⭐⭐ Hard
**Theme:** Precise timing

**Setup:**
- Ball on ledge at (2.1, 7)
- Rotating cross obstacle at center
- **Goal moves horizontally** (sine wave, ~8 unit range)
- Platform below

**Objective:** Drop the ball at the right time to land in moving goal.

**Mechanics Taught:**
- Delay property
- Timing prediction
- Moving targets

**Solution:**
```
add a heavy ball in the top left after 1 second
```

**Alternative Solutions:**
```
add a circle at 1, 5 delayed by 0.8 seconds
add a heavy square above the ball after 1.2s
```

**Star Thresholds:**
- 3★: 1 object
- 2★: 2 objects
- 1★: Any

**Designer Notes:**
- First level requiring precise timing
- Goal movement is predictable (sine wave)
- Trial and error encouraged (delay adjustment)
- Rotating cross adds visual complexity

**Possible Variations:**
- Faster goal movement
- Random goal pattern
- Multiple falling balls

---

### Level 6: Catapult
**ID:** 6
**Difficulty:** ⭐⭐⭐ Hard
**Theme:** Complex machines

**Setup:**
- Ball at (1, 8) on a ramp
- Catapult (lever arm with constraint) at center
- Goal at (18, 2) - requires upward launch

**Objective:** Trigger the catapult to launch the ball.

**Mechanics Taught:**
- Constraints (pivot points)
- Mechanical advantage
- Trajectory calculation

**Solution:**
```
add a heavy square at 14, 1, delayed by 2 seconds
```

**Alternative Solutions:**
```
add a very heavy ball at 15, 2 after 1.5s
add multiple objects on the right side
```

**Star Thresholds:**
- 3★: 1 object
- 2★: 2 objects
- 1★: Any

**Designer Notes:**
- Most complex level mechanically
- Teaches "machines as tools"
- Catapult is pre-built (player just triggers it)
- Weight placement AND timing matter

**Possible Variations:**
- Adjustable catapult angle
- Multiple catapults
- Moving target

---

### Level 7: Newton's Cradle
**ID:** 7
**Difficulty:** ⭐⭐⭐⭐ Extreme
**Theme:** Chain reactions

**Setup:**
- 5 pendulum balls (Newton's cradle) at top
- Ball attached as 6th pendulum
- Ramp and tunnel system
- Goal at (6.5, 12.5)

**Objective:** Start the cradle to transfer momentum and guide ball through maze.

**Mechanics Taught:**
- Momentum conservation
- Chain reactions
- Multiple-step sequences

**Solution:**
```
Add a heavy circle in the top left.
Add a heavy circle in the top right, delayed by 10 seconds.
```

**Alternative Solutions:**
```
add a heavy ball at 7, 1
add a ball at 5, 1 and another at 12, 1 after 8s
```

**Star Thresholds:**
- 3★: 2 objects
- 2★: 4 objects
- 1★: Any

**Designer Notes:**
- Climax level (all mechanics combined)
- Requires understanding of momentum transfer
- Two-stage solution (start motion, then redirect)
- Tunnel adds constraint (can't just drop ball directly)

**Possible Variations:**
- More pendulums
- Multiple balls in cradle
- Branching paths in maze

---

## Progression System

### Unlocking Levels
- **Linear progression** - Must complete Level N to unlock Level N+1
- **No gating on stars** - 1 star is enough to progress
- **Replayable** - Go back to improve star ratings

### Star Collection
- **Purpose:** Mastery indicator, not requirement
- **Visibility:** Display on level select screen
- **Motivation:** Completionists will optimize

### Difficulty Labels
- ⭐ **Easy** (Levels 0-1) - Tutorial, single mechanic
- ⭐⭐ **Medium** (Levels 2-3) - Two mechanics, simple combinations
- ⭐⭐⭐ **Hard** (Levels 4-6) - Multiple mechanics, precise execution
- ⭐⭐⭐⭐ **Extreme** (Level 7) - All mechanics, perfect timing

---

## Difficulty Curve

```
Difficulty
    ^
  4 |                                              ┌───┐ L7
    |                                              │   │
  3 |                      ┌───┐     ┌───┐  ┌───┐ │   │
    |                      │ L4│     │ L5│  │ L6│ │   │
  2 |          ┌───┐  ┌───┐   │     │   │  │   │ │   │
    |          │ L2│  │ L3│   │     │   │  │   │ │   │
  1 |  ┌───┐  │   │  │   │   │     │   │  │   │ │   │
    |  │ L0│  │   │  │   │   │     │   │  │   │ │   │
  0 +──┴───┴──┴───┴──┴───┴───┴─────┴───┴──┴───┴─┴───┴───>
     0   1    2    3    4    5     6     7    Levels
```

**Design Notes:**
- **Gradual increase** from 0 to 4
- **Spike at L7** (boss level)
- **Plateaus** at 2 and 3 (let skills settle)

---

## Future Expansion Ideas

### New Mechanics

#### 1. **Remove/Destroy Objects**
**Command:** `"remove the square at 5,3"` or `"destroy all circles"`
**Use Case:** Levels where you must clear obstacles, not just add
**Complexity:** Medium (requires object tracking)

#### 2. **Modify Properties Mid-Simulation**
**Command:** `"make the ball bouncy after 2 seconds"`
**Use Case:** Dynamic puzzle solving
**Complexity:** High (requires runtime property changes)

#### 3. **Joints & Constraints**
**Command:** `"connect the two squares with a rope"`
**Use Case:** Swinging bridges, pendulums
**Complexity:** High (constraint management)

#### 4. **Forces & Impulses**
**Command:** `"push the ball to the right"`
**Use Case:** Wind, explosions, magnets
**Complexity:** Medium (apply forces to bodies)

#### 5. **Triggers & Logic**
**Command:** `"if the ball touches the platform, drop a weight"`
**Use Case:** Conditional puzzles, Rube Goldberg machines
**Complexity:** Very High (event system)

### New Level Themes

#### World 2: Water Physics
- Buoyancy
- Fluid dynamics
- Floating objects

#### World 3: Zero Gravity
- No gravity (or reversed)
- Thrusters for movement
- Orbital mechanics

#### World 4: Magnetic Forces
- Attract/repel mechanics
- Magnetic fields
- Polarity puzzles

#### World 5: Destruction
- Breakable objects
- Explosions
- Structural integrity challenges

### Multiplayer Ideas

#### Co-op Mode
- Two players, one scene
- Each controls different object types
- Must coordinate timing

#### Competitive Mode
- Race to solve puzzle fastest
- Fewest objects used wins
- Leaderboards

#### Level Editor
- Community-created levels
- Share via codes
- Upvote best levels

### Accessibility Features

#### Visual Aids
- **Trajectory preview** - Show arc before running
- **Slow motion** - 0.25x speed for analysis
- **Step-by-step** - Pause and step through frames

#### Hints System
- **Progressive hints** - Start vague, get specific
  1. "Think about momentum"
  2. "You need to drop something heavy"
  3. "Try a circle at coordinates (2, 2)"

#### Difficulty Options
- **Relaxed mode** - No star requirements, unlimited objects
- **Assisted mode** - Show solution after 5 failed attempts

---

## Analytics & Metrics

### Key Performance Indicators (KPIs)

1. **Completion Rate** - % of players finishing each level
2. **Average Attempts** - How many tries before success
3. **Star Distribution** - How many 3★ vs 1★ completions
4. **Drop-off Points** - Where players quit
5. **Command Patterns** - Most common phrases used

### Balance Adjustments

**If Level N has:**
- **>80% 3★ rate** → Too easy, tighten star thresholds
- **<30% completion** → Too hard, add hint or simplify
- **>10 avg attempts** → Frustrating, add tutorial element

---

## Conclusion

FunctionGemma Physics Playground combines:
- **Approachable mechanics** (natural language)
- **Deep physics simulation** (Matter.js)
- **Progressive difficulty** (8 handcrafted levels)
- **Replayability** (star optimization)

The game teaches physics intuitively through experimentation, rewarding both completion and mastery. Future expansions can add new mechanics, themes, and multiplayer without changing the core loop.

---

**Next Steps:**
1. ✅ Implement base 8 levels
2. 🔄 Playtest with real users
3. 📊 Collect analytics data
4. 🎮 Design World 2 (levels 8-15)
5. 🌟 Add advanced mechanics (remove, modify, triggers)

---

**Document Version History:**
- v1.0 (2026-01-12) - Initial GDD with 8 levels
