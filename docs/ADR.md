# Architecture Decision Records (ADR)

Este documento registra todas las decisiones arquitectónicas importantes tomadas durante el desarrollo del frontend React+TypeScript del Physics Playground.

---

## ADR-001: Stack Tecnológico Principal

**Fecha**: 2026-01-12
**Estado**: ✅ Implementado

### Contexto
Necesitábamos crear un frontend moderno para el Physics Playground que reemplaza la versión HTML monolítica.

### Decisión
- **Framework**: React 18 + TypeScript (strict mode)
- **Build Tool**: Vite 7.2.4
- **Styling**: Tailwind CSS 3.4.17 (neo-brutalist theme)
- **Physics Engine**: Matter.js 0.20.0

### Razones
1. React + TS proporciona type safety y mejor DX
2. Vite ofrece HMR instantáneo y build optimizado
3. Tailwind permite diseño consistente con utility classes
4. Matter.js es el engine usado en REFERENCE/index.html

### Consecuencias
- ✅ Desarrollo rápido con HMR
- ✅ Type safety completo
- ✅ Compatibilidad directa con código de referencia
- ⚠️ Bundle size incrementado vs HTML puro

---

## ADR-002: Arquitectura de Estado (Zustand + TanStack Query)

**Fecha**: 2026-01-12
**Estado**: ✅ Implementado

### Contexto
Necesitábamos manejar dos tipos de estado:
1. **Estado del servidor**: Respuestas del API de FunctionGemma
2. **Estado del cliente**: Física, UI, progreso del juego

### Decisión
**Híbrido**: Zustand + TanStack Query

```typescript
// Server state (API calls)
TanStack Query → useExecuteCommand()

// Client state (game physics, UI)
Zustand → useGameStore()
```

### Alternativas Consideradas
1. ❌ Redux Toolkit - demasiado boilerplate
2. ❌ Solo Context API - no optimizado para re-renders
3. ❌ Solo Zustand - no especializado en server state
4. ✅ **Zustand + TanStack Query** - best of both worlds

### Razones
- TanStack Query: caching automático, retry logic, loading states
- Zustand: simple, performante, sin boilerplate
- Separación clara de responsabilidades

### Consecuencias
- ✅ Código más limpio y mantenible
- ✅ Caching automático de comandos API
- ✅ DevTools para ambos (Zustand DevTools + React Query DevTools)
- ⚠️ Dos librerías de estado en lugar de una

---

## ADR-003: Matter.js Renderer Nativo (Sin Abstracciones)

**Fecha**: 2026-01-12
**Estado**: ✅ Implementado

### Contexto
Teníamos que elegir cómo renderizar el canvas de física.

### Alternativas
1. Matter.Render nativo (usado en REFERENCE)
2. react-konva (abstracción React)
3. Pixi.js (WebGL renderer)
4. Canvas API manual

### Decisión
**Matter.Render nativo** sin abstracciones React.

```typescript
// Hook que encapsula Matter.js lifecycle
usePhysicsEngine(containerRef)
```

### Razones
1. ✅ Compatibilidad directa con REFERENCE/index.html
2. ✅ Zero overhead - sin capas de abstracción
3. ✅ Rendering customizado vía `afterRender` events
4. ✅ Menor bundle size

### Consecuencias
- ✅ Portabilidad del código de referencia
- ✅ Performance óptimo
- ⚠️ Manejo manual del lifecycle (refs, cleanup)
- ⚠️ No hay primitivas React para shapes

---

## ADR-004: Estructura Modular de Niveles

**Fecha**: 2026-01-12
**Estado**: ✅ Implementado

### Contexto
Los 8 niveles estaban en un archivo HTML monolítico de 2000+ líneas.

### Decisión
**Separar cada nivel en su propio archivo TypeScript**.

```
/src/lib/levels/
  ├── level-00-tutorial.ts
  ├── level-01-bridge.ts
  ├── level-02-push.ts
  ├── level-03-bounce.ts
  ├── level-04-protect.ts
  ├── level-05-timing.ts
  ├── level-06-catapult.ts
  ├── level-07-newtons-cradle.ts
  └── index.ts (exports LEVELS array)
```

### Razones
1. Separación de concerns
2. Fácil navegación y mantenimiento
3. Type safety por nivel
4. Escalabilidad (fácil agregar nuevos niveles)

### Consecuencias
- ✅ Código más organizado
- ✅ Type checking por nivel
- ✅ Fácil agregar nuevos niveles
- ✅ Mejor DX con imports específicos

---

## ADR-005: Location Parser Flexible

**Fecha**: 2026-01-12
**Estado**: ✅ Implementado

### Contexto
La API retorna ubicaciones en múltiples formatos:
- Strings: `"5, 3"`, `"center"`, `"bottom-center"`
- Arrays: `[5, 3]`
- Objects: `{x: 5, y: 3}`

### Decisión
**Parser unificado** que soporta todos los formatos.

```typescript
parseLocation(input: LocationInput): ParsedLocation
```

### Implementación
```typescript
// Named positions
'center' → [10, 7.5]
'top-left' → [2, 2]
'bottom-center' → [10, 13]

// Coordinate parsing
'5, 3' → [5, 3]
[5, 3] → [5, 3]
{x: 5, y: 3} → [5, 3]
```

### Razones
- API retorna diferentes formatos según el comando
- Compatibilidad con REFERENCE/index.html
- UX mejorado (nombres descriptivos)

### Consecuencias
- ✅ Flexibilidad total en input
- ✅ Validación de bounds
- ✅ Mensajes de error descriptivos

---

## ADR-006: Shape Normalization Layer

**Fecha**: 2026-01-12
**Estado**: ✅ Implementado

### Contexto
El API retorna shapes que no coinciden exactamente con nuestro sistema:
- API: `"square"`, `"circle"`, `"line"`
- Frontend: `"block"`, `"ball"`, `"heavy-block"`

### Decisión
**Capa de normalización** en el parser de comandos.

```typescript
const SHAPE_MAPPING: Record<string, ShapeType> = {
  square: 'block',
  rectangle: 'block',
  circle: 'ball',
  sphere: 'ball',
  line: 'block',
  // ...
};
```

### Razones
1. El API no puede cambiar fácilmente (modelo entrenado)
2. Frontend necesita types estrictos
3. Compatibilidad futura con más shapes

### Consecuencias
- ✅ Tipo seguro en frontend
- ✅ Flexible ante cambios del API
- ⚠️ Requiere mantenimiento del mapping

---

## ADR-007: Mass-Based Heavy Objects (No Shape Separado)

**Fecha**: 2026-01-12
**Estado**: ✅ Implementado (Refactor)

### Contexto
Inicialmente teníamos `"heavy-block"` como shape separado, pero el API identifica objetos pesados por `mass: 10.0`, NO por el shape.

### Decisión Inicial (❌ Incorrecta)
```typescript
shape: 'heavy-block' → crea block especial
```

### Decisión Final (✅ Correcta)
```typescript
shape: 'square', mass: 10.0 → crea block con densidad alta
```

### Implementación
```typescript
// Density calculation (matches REFERENCE)
const density = weight * 0.005;

// mass: 1.0 → density: 0.005 (normal)
// mass: 10.0 → density: 0.05 (heavy)
```

### Razones
- Coincide con REFERENCE/index.html
- Más flexible (cualquier shape puede ser heavy)
- El API ya lo hace así

### Consecuencias
- ✅ Compatibilidad total con API
- ✅ Más realista físicamente
- ✅ Menos código (no necesitamos shape especial)

---

## ADR-008: Ghost Bodies para Preview

**Fecha**: 2026-01-12
**Estado**: ✅ Implementado

### Contexto
Necesitábamos mostrar preview de objetos antes de ejecutar la simulación.

### Decisión
**Ghost bodies** - objetos físicos con propiedades especiales.

```typescript
const ghostProps = {
  isStatic: true,      // No se mueven
  isSensor: true,      // No colisionan
  opacity: 0.4,        // Semi-transparente
  collisionFilter: {   // Disabled
    group: -1,
    category: 0x0000,
    mask: 0x0000
  }
};
```

### Alternativas
1. ❌ Renderizar manualmente en canvas - más trabajo
2. ❌ Overlay HTML - posicionamiento complejo
3. ✅ **Ghost bodies en Matter.js** - nativo y eficiente

### Razones
- Aprovecha el rendering de Matter.js
- Posicionamiento automático correcto
- Fácil conversión a objetos reales (cambiar flags)

### Consecuencias
- ✅ Preview visual exacto
- ✅ Zero overhead de rendering
- ✅ Transición suave ghost → real

---

## ADR-009: Pending Level Pattern

**Fecha**: 2026-01-12
**Estado**: ✅ Implementado (Fix)

### Contexto
Al seleccionar un nivel desde el menú, el engine aún no estaba inicializado, causando error "Engine not initialized".

### Problema
```typescript
// ❌ Flujo incorrecto
User clicks level → loadLevel() → ERROR (engine = null)
```

### Solución
**Pending Level Pattern** - guardar nivel a cargar y esperar engine.

```typescript
// ✅ Flujo correcto
User clicks level → set pendingLevelId → switch to game view
Canvas mounts → engine ready → load pendingLevelId
```

### Implementación
```typescript
// State
pendingLevelId: number | null

// Actions
selectLevel(id) → set pendingLevelId, switch view
loadLevel(id, level) → load + clear pendingLevelId

// Canvas effect
useEffect(() => {
  if (engine && pendingLevelId) {
    loadLevel(pendingLevelId, LEVELS[pendingLevelId])
  }
}, [engine, pendingLevelId])
```

### Consecuencias
- ✅ Sin errores de inicialización
- ✅ Carga lazy del engine
- ✅ Pattern reusable

---

## ADR-010: Parámetros Completos del API

**Fecha**: 2026-01-12
**Estado**: ✅ Implementado (Refactor)

### Contexto
Inicialmente solo usábamos `shape`, `location`, `size`. Pero el API retorna 11 parámetros.

### Decisión
**Soportar TODOS los parámetros del API**.

```typescript
interface AddObjectParams {
  // Básicos
  shape: ShapeType;
  location: LocationInput;
  size?: number;

  // Físicas
  mass?: number;
  friction?: number;
  restitution?: number;
  velocity?: [number, number];
  rotation?: number;
  isStatic?: boolean;

  // Visuales
  color?: string;

  // Timing
  delay?: number;
}
```

### Razones
1. Comandos como "add a bouncy ball" necesitan `restitution`
2. "add a heavy block" necesita `mass`
3. "add a ball moving to the right" necesita `velocity`
4. Compatibilidad completa con REFERENCE/index.html

### Consecuencias
- ✅ Feature parity con original
- ✅ Comandos más expresivos
- ✅ Física más realista

---

## ADR-011: ResizeObserver Disabled (CSS Scaling)

**Fecha**: 2026-01-12
**Estado**: ✅ Implementado (Fix)

### Contexto
ResizeObserver causaba un loop infinito de re-renders:

```
ResizeObserver detects change → resize canvas
→ container adjusts → ResizeObserver triggered
→ INFINITE LOOP
```

### Solución
**CSS-based scaling** sin JavaScript.

```typescript
// ❌ Before: JavaScript resize
const resizeObserver = new ResizeObserver(() => {
  canvas.style.width = `${newWidth}px`;
  canvas.style.height = `${newHeight}px`;
});

// ✅ After: CSS scaling
canvas.style.maxWidth = '100%';
canvas.style.maxHeight = '100%';
canvas.style.objectFit = 'contain';
```

### Razones
- CSS scaling es nativo y optimizado
- Sin eventos de resize
- Mantiene aspect ratio automáticamente

### Consecuencias
- ✅ Sin loops infinitos
- ✅ Mejor performance
- ✅ Menos código

---

## Decisiones Pendientes

### PEN-001: Delayed Events System
**Estado**: 🔄 Parcialmente implementado

Falta implementar el sistema de eventos diferidos para comandos como:
```
"add a ball after 2 seconds"
```

Implementación requerida:
```typescript
eventQueue: DelayedEvent[]
// Procesar eventos en game loop basado en elapsed time
```

### PEN-002: Win Condition Checking
**Estado**: 🔄 Parcialmente implementado

Falta detectar la condición de victoria en el game loop:
```typescript
if (Matter.Collision.collides(ball, goal)) {
  endGame(true);
}
```

### PEN-003: Star Calculation Based on Level Thresholds
**Estado**: ✅ Implementado

Calculamos estrellas basado en `level.stars`:
```typescript
// level.stars = [3-star threshold, 2-star threshold]
if (used <= level.stars[0]) stars = 3;
else if (used <= level.stars[1]) stars = 2;
else stars = 1;
```

---

## Lecciones Aprendidas

### ✅ Lo que funcionó bien
1. **Estructura modular** - fácil navegar y mantener
2. **Type safety estricto** - catchó muchos bugs early
3. **Separación server/client state** - código más limpio
4. **Ghost bodies pattern** - elegante y performante

### ⚠️ Lo que necesitó refactoring
1. **Shape system** - inicialmente mal diseñado (heavy-block separado)
2. **ResizeObserver** - causó loops infinitos
3. **Level loading** - necesitó pending pattern
4. **Parámetros incompletos** - inicialmente solo shape+location

### 🔮 Mejoras futuras
1. **Tests unitarios** - especialmente para physics y parser
2. **Error boundaries** - para fallos de Physics Engine
3. **Optimización de bundle** - code splitting por nivel
4. **Accessibility** - keyboard navigation, ARIA labels

---

## ADR-012: Pause/Resume System con State Machine

**Fecha**: 2026-01-13
**Estado**: ✅ Implementado

### Contexto
Los usuarios querían poder pausar la simulación en medio del juego para agregar o quitar objetos, y luego continuar desde ese punto.

### Problema
El estado anterior usaba booleans (`isPlaying`, `isFinished`) que no modelaban bien el flujo:
- No había estado "pausado" explícito
- Agregar objetos durante pausa no era posible
- No había forma de distinguir entre "nunca corrió" y "pausado"

### Decisión
**Reemplazar booleans con State Machine**

```typescript
type SimulationState = 'idle' | 'running' | 'paused' | 'finished'

// Transiciones:
idle → running (Run)
running → paused (Pause)
paused → running (Resume)
running → finished (Win)
```

### Implementación

#### 1. Nuevos campos en GameState
```typescript
simulationState: SimulationState;
totalPausedTime: number;  // Acumulado de pausas
pausedAt: number | null;  // Timestamp cuando se pausó
```

#### 2. Nuevas acciones
```typescript
pauseSimulation()   // Congela physics, permite edición
resumeSimulation()  // Convierte ghosts nuevos → real, continúa
```

#### 3. Lógica de tiempo correcta
```typescript
// elapsed accounting for pauses
const elapsed = (currentTime - startTime) - totalPausedTime;
```

Esto asegura que eventos con delay (`"add ball after 3 seconds"`) se disparen en el momento correcto incluso después de múltiples pausas.

#### 4. useGameLoop actualizado
```typescript
if (simulationState === 'running') {
  Matter.Runner.run(runner, engine);
  // game loop activo
}
else if (simulationState === 'paused') {
  Matter.Runner.stop(runner);
  // NO limpiamos el mundo - Matter.js sigue renderizando
  // Usuario puede agregar/quitar ghosts
}
```

#### 5. Ghost Bodies = Universal Pattern
Los ghost bodies funcionan igual en `idle` y `paused`:
- Semi-transparentes, no colisionan
- Al correr/resumir → se convierten en cuerpos reales
- Mismo mecanismo visual, UX consistente

### Alternativas Consideradas

#### ❌ Opción A: Dos booleans separados
```typescript
isPaused: boolean
isPlaying: boolean
```
**Rechazado:** Estados ambiguos posibles (`isPaused=true` + `isPlaying=true` = ?)

#### ❌ Opción B: Renderizado manual (estilo p5.js)
```typescript
function draw() {
  // Dibujar todo manualmente cada frame
}
```
**Rechazado:**
- Refactor mayor
- Perdemos rendering optimizado de Matter.js
- No hay beneficio sobre el approach actual

#### ✅ Opción C: State Machine (elegido)
**Ventajas:**
- Estados claros y no ambiguos
- Fácil de extender (slow-motion, rewind, etc.)
- Patrón estándar en game engines

### Razones
1. **Claridad** - Cada estado tiene operaciones permitidas claras
2. **Matter.js sigue controlando canvas** - Solo pausamos/resumimos el runner
3. **Ghost bodies reutilizados** - Mismo patrón para idle y paused
4. **Tiempo correcto** - totalPausedTime asegura eventos con delay funcionan
5. **Backwards compatible** - Mantuvimos isPlaying/isFinished deprecated temporalmente

### Consecuencias

#### ✅ Positivas
- UX mejorado: usuarios pueden experimentar mid-game
- Sin refactor del rendering loop
- Código más claro y mantenible
- Fácil de extender (slow-motion, frame stepping)
- Time tracking robusto

#### ⚠️ Trade-offs
- Más complejidad en state management
- Necesita documentación clara de transiciones

#### 🔮 Futuro
Con esta base podemos agregar fácilmente:
- **Slow motion** - `engine.timing.timeScale = 0.25`
- **Rewind** - Guardar snapshots del world
- **Frame stepping** - Pause + avanzar frame por frame

### Testing
- ✅ Type check: Pasó sin errores
- ✅ Build: Compiló exitosamente
- 🔄 Manual testing: Pendiente verificación de usuario

### Referencias
- Diseño detallado: `docs/PAUSE_RESUME_DESIGN.md`
- Patrón inspirado en Unity (Time.timeScale = 0 para pause)
- State machines: Patrón estándar en Godot, Phaser, etc.
