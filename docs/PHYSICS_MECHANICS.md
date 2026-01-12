# Physics Mechanics - Objetos y Propiedades

Documentación completa del sistema de física basado en Matter.js v0.20.0.

---

## Table of Contents

1. [Sistema de Coordenadas](#sistema-de-coordenadas)
2. [Objetos Físicos](#objetos-físicos)
3. [Propiedades Físicas](#propiedades-físicas)
4. [Engine Configuration](#engine-configuration)
5. [Collision Detection](#collision-detection)
6. [Preview System (Ghost Bodies)](#preview-system-ghost-bodies)
7. [Ejemplos Prácticos](#ejemplos-prácticos)

---

## Sistema de Coordenadas

### Grid System

El canvas está dividido en una grilla de **20 × 15 unidades**.

```typescript
CONFIG = {
  width: 1000,      // pixels
  height: 750,      // pixels
  gridWidth: 20,    // grid units
  gridHeight: 15    // grid units
}
```

### Conversión Grid ↔ Pixels

```typescript
// Grid units → Pixels
pX(units: number) = (units * 1000) / 20 = units * 50
pY(units: number) = (units * 750) / 15 = units * 50

// Ejemplos:
pX(1) = 50px
pX(2) = 100px
pX(10) = 500px (centro X)
pY(7.5) = 375px (centro Y)
```

### Coordenadas Named

```typescript
center: [10, 7.5]        → [500px, 375px]
top-left: [2, 2]         → [100px, 100px]
bottom-center: [10, 13]  → [500px, 650px]
```

### Bounds del Canvas

```
X: 0 - 20 grid units (0 - 1000px)
Y: 0 - 15 grid units (0 - 750px)
```

---

## Objetos Físicos

### Tipos de Objetos (Shapes)

#### 1. Ball (Círculo)

```typescript
type: 'ball'
dimensions: radio = (size * 50) / 2
```

**Creación**:
```typescript
Matter.Bodies.circle(x, y, radius, options)
```

**Propiedades típicas**:
- Radius: `25px` (size=1.0)
- Friction: `0.1`
- Restitution: `0.8` (muy rebotador)
- Density: `0.005` (masa=1.0)

**Comportamiento**:
- ✅ Rueda suavemente
- ✅ Rebota bien
- ✅ Fácil de mover por otros objetos

#### 2. Block (Cuadrado/Rectángulo)

```typescript
type: 'block'
dimensions: width = size * 50, height = size * 50
```

**Creación**:
```typescript
Matter.Bodies.rectangle(x, y, width, height, options)
```

**Propiedades típicas**:
- Width/Height: `50px × 50px` (size=1.0)
- Friction: `0.8`
- Restitution: `0.3` (poco rebote)
- Density: `0.005` (masa=1.0)

**Comportamiento**:
- ✅ Estable (no rueda)
- ✅ Buena fricción
- ✅ Ideal para plataformas y obstáculos

#### 3. Line (Línea/Plataforma)

```typescript
type: 'block' (es un block con size grande)
dimensions: width = size * 50, height = size * 50
```

**Nota**: Una "line" es simplemente un block con `size` alto (5.0-10.0).

**Ejemplo**:
```typescript
// "add a wide line at the bottom"
size: 8.0
→ width: 400px, height: 400px

// Para hacer línea horizontal real necesitarías:
width: 400px, height: 5px
```

**⚠️ TODO**: Implementar líneas reales con height fijo.

---

## Propiedades Físicas

### 1. Mass / Weight (Masa)

**Rango**: 1.0 - 10.0
**Default**: 1.0

**Conversión a Density**:
```typescript
density = mass * 0.005

// Ejemplos:
mass: 1.0  → density: 0.005  (normal)
mass: 5.0  → density: 0.025  (medium)
mass: 10.0 → density: 0.05   (heavy)
```

**Efecto**:
- Mayor mass → más difícil de mover
- Mayor mass → más fuerza en colisiones
- Mayor mass → más gravedad

**Ejemplo**:
```typescript
// Normal block
mass: 1.0

// Heavy block (empuja objetos fácilmente)
mass: 10.0
```

### 2. Friction (Fricción)

**Rango**: 0.0 - 1.0
**Default**: 0.1

**Valores típicos**:
```typescript
0.0  - Sin fricción (hielo)
0.1  - Baja fricción (default)
0.5  - Fricción media
0.8  - Alta fricción (bloques estables)
1.0  - Máxima fricción (goma)
```

**Efecto**:
- Mayor friction → menos deslizamiento
- Afecta contacto con otras superficies
- Importante para plataformas

**Ejemplo**:
```typescript
// Ball - low friction (rueda bien)
friction: 0.1

// Block - high friction (estable)
friction: 0.8
```

### 3. Restitution (Rebote/Bounciness)

**Rango**: 0.0 - 1.0
**Default**: 0.0

**Valores típicos**:
```typescript
0.0  - Sin rebote (se pega)
0.3  - Rebote bajo (bloques)
0.6  - Rebote medio
0.8  - Rebote alto (pelotas)
1.0  - Rebote perfecto (energía conservada)
```

**Efecto**:
- Mayor restitution → más rebote
- 1.0 = rebote infinito (conserva 100% energía)
- 0.0 = absorbe toda la energía

**Ejemplo**:
```typescript
// Bouncy ball
restitution: 0.8

// Dead ball (no rebota)
restitution: 0.0
```

### 4. Velocity (Velocidad Inicial)

**Tipo**: `[vx, vy]`
**Rango**: -10.0 a 10.0 cada componente
**Default**: `[0.0, 0.0]`

**Componentes**:
```typescript
vx: velocidad horizontal
  positivo = derecha
  negativo = izquierda

vy: velocidad vertical
  positivo = abajo
  negativo = arriba
```

**Ejemplos**:
```typescript
[5, 0]    - Moviendose a la derecha
[-5, 0]   - Moviendose a la izquierda
[0, -5]   - Moviendose hacia arriba
[5, -5]   - Moviendose diagonal (arriba-derecha)
```

**En Matter.js**:
```typescript
body.velocity = { x: vx, y: vy }
```

### 5. Rotation / Angle (Rotación)

**Tipo**: number (grados)
**Rango**: 0 - 360
**Default**: 0

**Conversión**:
```typescript
angleRadians = (angleDegrees * Math.PI) / 180
```

**Ejemplos**:
```typescript
0°   - Sin rotación
45°  - Inclinado 45°
90°  - Vertical
180° - Invertido
```

### 6. Static (Estático)

**Tipo**: boolean | null
**Default**: null (determina automáticamente)

**Comportamiento**:
```typescript
true  - Objeto inmóvil (no afectado por física)
false - Objeto dinámico (afectado por gravedad y fuerzas)
null  - Auto-determina (lines/platforms = static)
```

**Ejemplo**:
```typescript
// Platform (never moves)
isStatic: true

// Ball (affected by physics)
isStatic: false
```

### 7. Size (Tamaño)

**Tipo**: number
**Rango**: 0.1 - 10.0
**Default**: 1.0
**Unidad**: Grid units

**Conversión**:
```typescript
pixelSize = size * 50

// Ejemplos:
size: 0.5  → 25px
size: 1.0  → 50px
size: 2.0  → 100px
size: 5.0  → 250px
size: 10.0 → 500px
```

**Efecto por shape**:
```typescript
// Ball
radius = pixelSize / 2

// Block
width = height = pixelSize

// Line (TODO: fix)
width = pixelSize, height = pixelSize (debería ser height fijo)
```

### 8. Color (Color Visual)

**Tipo**: string
**Default**: `"red"`

**Formatos soportados**:
```typescript
"red", "blue", "green"      - Nombres CSS
"#FF0000", "#00FF00"        - Hex codes
"rgb(255, 0, 0)"            - RGB
"rgba(255, 0, 0, 0.5)"      - RGBA
```

**En Matter.js**:
```typescript
render: {
  fillStyle: color,
  strokeStyle: '#000000',
  lineWidth: 3
}
```

### 9. Delay (Retraso)

**Tipo**: number
**Rango**: 0.0+
**Default**: 0.0
**Unidad**: Segundos

**Comportamiento**:
- Objeto aparece después de N segundos de presionar RUN
- Útil para puzzles con timing
- Implementado en game loop

**Ejemplo**:
```typescript
delay: 0.0  - Aparece inmediatamente
delay: 1.0  - Aparece después de 1 segundo
delay: 2.5  - Aparece después de 2.5 segundos
```

---

## Engine Configuration

### Gravity

```typescript
engine.world.gravity.y = 1;
```

**Nota**: Gravedad es 1 (baja) en lugar del default de Matter.js (1.0).

### Time Scale

```typescript
engine.timing.timeScale = 0.5;
```

**Efecto**: Simulación al 50% de velocidad real (slow motion).

### Runner

```typescript
runner = Matter.Runner.create({
  isFixed: true,
  delta: 1000 / 60  // 60 FPS
});
```

**Características**:
- Fixed timestep
- 60 FPS target
- Determinista

---

## Collision Detection

### Labels

Cada body tiene un label para identificación:

```typescript
// Ghost bodies (preview)
label: 'Ghostball' | 'Ghostblock'

// User objects (after RUN)
label: 'Userball' | 'Userblock'

// Level objects
label: 'Floor' | 'Wall' | 'Ball' | 'GoalZone'
```

### Win Condition

```typescript
winCondition = () => Matter.Collision.collides(ball, goal) !== null
```

Verifica si el ball colisiona con la GoalZone.

### Collision Filters

#### Ghost Bodies (No Collision)

```typescript
collisionFilter: {
  group: -1,       // Negative group = never collides
  category: 0x0000,
  mask: 0x0000
}
```

#### Normal Bodies (Default Collision)

```typescript
// No custom filter = collides with everything
collisionFilter: undefined
```

---

## Preview System (Ghost Bodies)

### Concepto

Los **ghost bodies** son objetos físicos que se muestran como preview antes de ejecutar la simulación.

### Propiedades

```typescript
{
  isStatic: true,      // No se mueven
  isSensor: true,      // No afectan física
  collisionFilter: {   // No colisionan
    group: -1,
    category: 0x0000,
    mask: 0x0000
  },
  render: {
    fillStyle: color,
    opacity: 0.4,      // Semi-transparente
    strokeStyle: '#000000',
    lineWidth: 2
  }
}
```

### Lifecycle

```
1. User adds command
   ↓
2. API parses command
   ↓
3. Frontend creates ghost body
   ↓
4. User clicks RUN
   ↓
5. Ghost bodies removed
   ↓
6. Real bodies created with same params
```

### Conversión Ghost → Real

```typescript
// Ghost
const ghostParams = {
  ...params,
  isGhost: true
};
const ghost = addObject(ghostParams);

// Real (on RUN)
const realParams = {
  ...params,
  isGhost: false
};
const real = addObject(realParams);
```

---

## Ejemplos Prácticos

### Ejemplo 1: Pelota Rebotadora

```typescript
const bouncyBall = {
  shape: 'ball',
  location: 'top-center',
  size: 1.0,
  mass: 1.0,
  friction: 0.1,
  restitution: 0.9,  // ← Muy rebotador
  velocity: [0, 0],
  color: '#60a5fa'
};

// Comando: "add a bouncy ball at the top"
```

**Comportamiento**:
- Cae por gravedad
- Rebota alto (90% energía conservada)
- Rueda suavemente (baja fricción)

### Ejemplo 2: Plataforma Pesada

```typescript
const heavyPlatform = {
  shape: 'block',
  location: 'center',
  size: 5.0,          // ← Grande
  mass: 10.0,         // ← Pesado
  friction: 0.8,
  restitution: 0.1,
  isStatic: false,    // ← Puede moverse
  color: '#a78bfa'
};

// Comando: "add a heavy wide line in the middle"
```

**Comportamiento**:
- Grande (250px × 250px)
- Pesado (difícil de mover)
- Alta fricción (no desliza)
- Puede caer pero no rebota

### Ejemplo 3: Proyectil Rápido

```typescript
const projectile = {
  shape: 'ball',
  location: [2, 7.5],  // Izquierda centro
  size: 0.8,
  mass: 2.0,
  friction: 0.1,
  restitution: 0.6,
  velocity: [8, 0],    // ← Velocidad horizontal
  color: '#ef4444'
};

// Comando: "add a ball moving to the right"
```

**Comportamiento**:
- Inicia moviéndose rápido a la derecha
- Masa media (empuja otros objetos)
- Rebota moderadamente

### Ejemplo 4: Objeto Delayed

```typescript
const delayedBlock = {
  shape: 'block',
  location: 'top-left',
  size: 1.0,
  mass: 10.0,
  delay: 2.0,          // ← Aparece después de 2s
  color: '#facc15'
};

// Comando: "add a heavy block at top left after 2 seconds"
```

**Comportamiento**:
- No aparece inmediatamente
- Aparece 2 segundos después de RUN
- Útil para puzzles con timing

### Ejemplo 5: Muro Estático

```typescript
const wall = {
  shape: 'block',
  location: [10, 7.5],
  size: 1.0,
  mass: 1.0,
  friction: 0.8,
  restitution: 0.0,
  isStatic: true,      // ← Inmóvil
  color: '#1a1a1a'
};

// Comando: "add a static block in the center"
```

**Comportamiento**:
- Completamente inmóvil
- No afectado por colisiones
- Sirve como obstáculo fijo

---

## Formulas Físicas

### Density Calculation

```typescript
density = mass * 0.005
```

**Razón**: Escala la masa a valores apropiados para Matter.js.

### Momentum

```typescript
momentum = mass * velocity
```

**En colisiones**:
- Objeto pesado (mass=10) empuja objeto liviano (mass=1)
- Conservación de momentum total

### Kinetic Energy

```typescript
KE = 0.5 * mass * velocity²
```

**En rebotes**:
- `restitution = 1.0` → conserva 100% energía
- `restitution = 0.5` → pierde 50% energía por rebote

---

## Debugging

### Visualización de Física

```typescript
// Velocity arrows (en afterRender)
drawVelocityArrows(context, engine.world);

// Grid con coordenadas
drawGrid(context, width, height);

// Goal zone highlight
drawGoalZone(context, engine.world);
```

### Logs Útiles

```typescript
// Inspect body properties
console.log({
  position: body.position,
  velocity: body.velocity,
  mass: body.mass,
  density: body.density,
  angle: body.angle
});

// Check collisions
Matter.Events.on(engine, 'collisionStart', (event) => {
  console.log('Collision:', event.pairs);
});
```

---

## Performance Considerations

### Cantidad de Objetos

- **Óptimo**: <20 objetos
- **Bueno**: 20-50 objetos
- **Lag**: >50 objetos

### Object Pooling

**TODO**: Implementar object pooling para niveles con muchos objetos delayed.

### Spatial Partitioning

Matter.js usa **grid-based broadphase** automáticamente.

---

## Próximas Mejoras

### Pendientes

1. ❌ **Líneas reales** - height fijo de 5px
2. ❌ **Triángulos** - soporte de shape="triangle"
3. ❌ **Estrellas** - soporte de shape="star"
4. ❌ **Constraints** - juntas, cadenas, resortes
5. ❌ **Composite bodies** - objetos compuestos
6. ❌ **Body removal** - comando "remove"
7. ❌ **Body modification** - comando "modify"

### Física Avanzada

```typescript
// Springs
Matter.Constraint.create({
  bodyA: ball,
  bodyB: anchor,
  stiffness: 0.1,
  damping: 0.01
});

// Chains
const chain = Matter.Composites.chain(/*...*/);

// Soft bodies
const softBody = Matter.Bodies.softBody(/*...*/);
```

---

## Referencias

- **Matter.js Docs**: https://brm.io/matter-js/docs/
- **Matter.js Examples**: https://brm.io/matter-js/demo/
- **Physics Engine Guide**: https://brm.io/matter-js/docs/guides.html
