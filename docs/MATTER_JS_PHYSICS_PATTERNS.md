# Matter.js Physics Patterns - Análisis del sample.html

Este documento analiza todos los patrones de física usados en `sample.html` para entender cómo implementarlos correctamente en el port a React.

---

## 1. Configuración del Engine

```javascript
// Crear engine
STATE.engine = Matter.Engine.create();
STATE.engine.world.gravity.y = 1;        // Gravedad normal (1 = estándar)
STATE.engine.timing.timeScale = 0.5;     // Velocidad de simulación al 50%

// Crear runner con delta fijo para consistencia
STATE.runner = Matter.Runner.create({ isFixed: true, delta: 1000 / 60 });
```

**Puntos clave:**
- `timeScale: 0.5` hace todo más lento (incluye caída y velocidades)
- `isFixed: true` asegura simulación consistente

---

## 2. Propiedades de Cuerpos Físicos

### 2.1 Ball (Objeto Principal del Jugador)

```javascript
// Level 0 - Tutorial (movimiento horizontal)
const ball = Bodies.circle(pX(2), CONFIG.height - 50 - 20, 20, {
  restitution: 0.6,      // Rebote moderado
  friction: 0,           // SIN fricción
  frictionAir: 0,        // SIN resistencia al aire
  frictionStatic: 0,     // SIN fricción estática
  render: { fillStyle: CONFIG.colors.ball, ...strokeStyle },
});
Matter.Body.setVelocity(ball, { x: 10, y: 0 });  // Velocidad inicial

// Level 3 - Bounce (alta velocidad con rebote perfecto)
const ball = Bodies.circle(pX(2), pY(1.2), 20, {
  restitution: 1.0,      // Rebote perfecto (100% energía conservada)
  friction: 0,
  frictionAir: 0.001,    // Mínima resistencia al aire
  render: { fillStyle: CONFIG.colors.ball, ...strokeStyle },
});
Matter.Body.setVelocity(ball, { x: 12, y: 12 });  // Velocidad diagonal
```

**Patrón para objetos que deben moverse libremente:**
```javascript
{
  friction: 0,
  frictionAir: 0,
  frictionStatic: 0,
  restitution: 0.5 - 1.0  // Según necesidad de rebote
}
```

### 2.2 Plataformas Estáticas

```javascript
// Plataforma inclinada
const platform = Bodies.rectangle(pX(4), pY(4), pX(6), 20, {
  isStatic: true,
  angle: Math.PI / 8,  // Rotación en radianes
  render: { fillStyle: CONFIG.colors.wall, ...strokeStyle }
});
```

### 2.3 Goal Zone (Zona Objetivo - Sensor)

```javascript
const goal = Bodies.rectangle(pX(18), pY(11), 80, 80, {
  isStatic: true,
  isSensor: true,       // NO colisiona físicamente, solo detecta
  label: "GoalZone",    // Identificador para detección
  render: { fillStyle: CONFIG.colors.goal, opacity: 0.3, ...strokeStyle },
});
```

---

## 3. Patrón de Eventos con Delay (Ninja Stars - Level 4)

Este es el patrón **CRÍTICO** que no funcionaba:

```javascript
const createNinjaStar = (x, y, vx, vy, angVel, delay) => {
  // 1. Crear cuerpo ESTÁTICO inicialmente
  const star = Matter.Bodies.fromVertices(x, y, starVerts, {
    render: { fillStyle: "#ef4444", strokeStyle: "#ef4444", lineWidth: 1 },
    restitution: 0.8,
    isStatic: true      // IMPORTANTE: Empieza estático
  }, true);
  
  // 2. Escalar si es necesario
  Matter.Body.scale(star, 0.5, 0.5);
  
  // 3. Setear velocidad MIENTRAS ES ESTÁTICO
  // Matter.js guarda estos valores y los aplica cuando se hace dinámico
  Matter.Body.setVelocity(star, { x: vx, y: vy });
  Matter.Body.setAngularVelocity(star, angVel);
  
  // 4. Agregar al mundo
  World.add(Composite, star);
  
  // 5. Programar evento para hacer dinámico después de delay
  if (addEvent) {
    addEvent(delay, () => {
      Matter.Body.setStatic(star, false);  // Ahora se mueve con la velocidad guardada
    });
  }
  return star;
};

// Uso - velocidades altas con componente vertical negativo (hacia arriba)
createNinjaStar(pX(2), pY(5), 15, -5, 0.3, 0.1);   // Desde izquierda
createNinjaStar(pX(18), pY(8), -15, -5, -0.3, 0.3); // Desde derecha
createNinjaStar(pX(2), pY(11), 15, -5, 0.3, 0.50);  // Desde izquierda
```

**Puntos críticos:**
1. El cuerpo empieza como `isStatic: true`
2. `setVelocity()` se llama ANTES de agregar el evento
3. El evento solo hace `setStatic(star, false)`
4. Velocidades: `vx: ±15` (rápido horizontal), `vy: -5` (ligero hacia arriba para contrarrestar gravedad)
5. Delays cortos: `0.1, 0.3, 0.5` segundos

---

## 4. Cuerpos Compuestos y Rotación (Level 5)

```javascript
// Crear cuerpo compuesto (cruz)
const cross = Matter.Body.create({
  parts: [
    Bodies.rectangle(pX(8), pY(4), pX(7), 10, { render: {...} }),
    Bodies.rectangle(pX(8), pY(4), 10, pX(7), { render: {...} })
  ],
  isStatic: true,
});

// Rotar durante el juego
Matter.Events.on(STATE.engine, 'beforeUpdate', () => {
  if (STATE.isPlaying) {
    Matter.Body.rotate(cross, -0.01);  // Rotación por frame
  }
});
```

---

## 5. Movimiento Programático de Cuerpos (Level 5 - Moving Goal)

```javascript
// Goal que se mueve de lado a lado
const updateGoal = () => {
  if (!STATE.isPlaying) return;
  const time = STATE.time;
  const speed = 0.002;
  const range = pX(8);
  const center = pX(10);
  const x = center + Math.sin(time * speed) * range;
  Matter.Body.setPosition(goal, { x: x, y: pY(13) });
};

Matter.Events.on(STATE.engine, 'beforeUpdate', updateGoal);
```

---

## 6. Constraints (Level 6 - Catapult & Level 7 - Newton's Cradle)

### 6.1 Catapult con Pivot

```javascript
const group = Matter.Body.nextGroup(true);  // Grupo para ignorar colisiones mutuas

// Palanca de catapulta (dinámica pero con constraint)
const catapult = Bodies.rectangle(pivotX, pivotY - 10, pX(12), 10, {
  collisionFilter: { group: group },  // Ignora colisiones con el pivot
  density: 0.0001,                    // Muy ligero
  render: {...}
});

// Pivot (estático)
const pivot = Bodies.rectangle(pivotX, pivotY + 20, 20, 60, {
  isStatic: true,
  collisionFilter: { group: group },
  render: {...}
});

// Constraint que une la catapulta al punto de pivot
const constraint = Matter.Constraint.create({
  bodyA: catapult,
  pointB: { x: pivotX, y: pivotY - 10 },  // Punto fijo en el mundo
  stiffness: 1.0,                         // Totalmente rígido
  length: 0,                               // Sin longitud (pivot directo)
  render: { visible: true }
});
```

### 6.2 Newton's Cradle (Péndulos)

```javascript
const xx = pX(8), yy = pY(2), number = 5, size = 25, length = pY(4);
const separation = 2.1;

for (let i = 0; i < number; i++) {
  const x = xx + i * (size * separation);
  
  const circle = Bodies.circle(x, yy + length, size, {
    inertia: Infinity,    // Previene rotación
    restitution: 0.1,     // Bajo rebote
    friction: 0,
    frictionAir: 0,
    slop: size * 0.02,    // Tolerancia de penetración
    render: {...}
  });
  
  const constraint = Matter.Constraint.create({
    pointA: { x: x, y: yy },  // Punto fijo (arriba)
    bodyB: circle,
    stiffness: 1,
    length: length,
    render: { strokeStyle: '#000', lineWidth: 1 }
  });
  
  World.add(Composite, [circle, constraint]);
}
```

---

## 7. Density vs Mass

Matter.js usa `density` para calcular masa:

```javascript
// masa = density * area
// Para un círculo: area = π * r²
// Para un rectángulo: area = width * height

// El sample usa:
density: weight * 0.005  // Convertir peso (1-10) a density

// Ball muy ligera (catapult):
density: 0.00001
```

---

## 8. Sistema de Eventos Delayed

```javascript
// Registro de eventos
const addEvent = (delay, action) => {
  STATE.eventQueue.push({
    delay: delay * 1000,  // Convertir segundos a ms
    action: action,
    executed: false,
  });
};

// Ejecución en handleUpdate
function handleUpdate() {
  if (!STATE.isPlaying || STATE.isFinished) return;
  
  STATE.time = performance.now() - STATE.startTime;
  
  // Ejecutar eventos cuando llega su momento
  STATE.eventQueue
    .filter((e) => e.delay <= STATE.time && !e.executed)
    .forEach((e) => {
      e.action();
      e.executed = true;
    });
}
```

---

## 9. Flujo de Simulación

```
1. loadLevel() - Carga inicial (preview)
   └── setup() con addEvent = () => {}  (eventos deshabilitados)
   
2. runSimulation() - Ejecutar simulación
   └── Limpiar mundo
   └── setup() con addEvent REAL
   └── STATE.isPlaying = true
   └── Matter.Runner.run()
   
3. Durante simulación
   └── handleUpdate() cada frame
       └── Actualizar tiempo
       └── Ejecutar eventos delayed
       └── Verificar condición de victoria
```

---

## 10. Diferencias Críticas con el Port

| Aspecto | sample.html | Port (React) |
|---------|-------------|--------------|
| Velocity en static | Se setea antes del evento | Se seteaba en el evento (INCORRECTO) |
| Delays ninja stars | 0.1, 0.3, 0.5 | 0.3, 0.8, 1.3 (muy largo) |
| Velocidades | 15, -5 | 8, 0 (muy lento, sin Y) |
| Friction | No especificado (default) | No especificado |
| Setup en RUN | Re-ejecuta setup con addEvent real | No re-ejecuta (usa eventos guardados) |

---

## 11. Resumen de Propiedades Matter.js

| Propiedad | Rango | Default | Descripción |
|-----------|-------|---------|-------------|
| `friction` | 0-1 | 0.1 | Fricción al contacto |
| `frictionAir` | 0-1 | 0.01 | Resistencia al aire |
| `frictionStatic` | 0-1 | 0.5 | Fricción inicial para moverse |
| `restitution` | 0-1 | 0 | Rebote (1 = perfecto) |
| `density` | >0 | 0.001 | Densidad (masa = density * area) |
| `isStatic` | bool | false | Objeto inamovible |
| `isSensor` | bool | false | No colisiona, solo detecta |
| `inertia` | number | calc | Resistencia a rotar (Infinity = no rota) |
| `slop` | number | 0.05 | Tolerancia de penetración |

---

## 12. Checklist para Debugging

- [ ] ¿El cuerpo tiene `friction: 0` y `frictionAir: 0` si debe moverse libremente?
- [ ] ¿La velocidad se setea ANTES de programar el evento?
- [ ] ¿El evento solo cambia `isStatic` a `false`?
- [ ] ¿Los delays son cortos (< 1 segundo para acción rápida)?
- [ ] ¿Las velocidades son suficientemente altas (10-15)?
- [ ] ¿El componente Y de velocidad es negativo (hacia arriba) para contrarrestar gravedad?
- [ ] ¿El nivel se re-ejecuta con `addEvent` real cuando se presiona RUN?
