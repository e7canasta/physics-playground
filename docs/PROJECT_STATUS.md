# Project Status - FunctionGemma Physics Playground

**Última actualización**: 2026-01-12
**Estado general**: 🟡 MVP funcional, testing pendiente

---

## ✅ Completado

### Core Implementation (Phases 1-7)

#### Phase 1: Setup & Foundation
- ✅ React 18 + TypeScript + Vite configurado
- ✅ Tailwind CSS con tema neo-brutalist
- ✅ Dependencias instaladas (Matter.js, TanStack Query, Zustand)
- ✅ Estructura de carpetas organizada

#### Phase 2: Physics Engine Integration
- ✅ Hook `usePhysicsEngine` con Matter.js lifecycle
- ✅ Canvas component con Matter.Render nativo
- ✅ Custom rendering (grid, velocity arrows, goal zone)
- ✅ Resize handling con CSS (sin ResizeObserver)

#### Phase 3: Level System
- ✅ 8 niveles porteados de REFERENCE/index.html
- ✅ Cada nivel en archivo TypeScript separado
- ✅ Level definitions con setup functions
- ✅ Type safety completo

#### Phase 4: Tools.add() & Location Parser
- ✅ Location parser con soporte multi-formato
  - Strings: `"5, 3"`, `"center"`, `"bottom-center"`
  - Arrays: `[5, 3]`
  - Objects: `{x: 5, y: 3}`
- ✅ Named positions (15 posiciones predefinidas)
- ✅ Tools.add() con soporte completo de parámetros:
  - shape, location, size, mass, friction, restitution
  - velocity, rotation, isStatic, color, delay

#### Phase 5: API Integration
- ✅ APIClient con fetch wrapper
- ✅ Hook `useExecuteCommand` con TanStack Query
- ✅ Parser de respuestas API → GameActions
- ✅ Shape normalization (square→block, circle→ball)
- ✅ Soporte de formato legacy del API

#### Phase 6: UI Components
- ✅ CommandEditor - input de comandos NL
- ✅ ActionList - lista de acciones planeadas
- ✅ ActionBar - botones RUN/RESET/CLEAR
- ✅ Sidebar - panel completo de controles
- ✅ LevelSelect - menú de selección de niveles
- ✅ Canvas - status badge + timer

#### Phase 7: Game Logic
- ✅ Hook `useGameLoop` para simulación
- ✅ Zustand store con estado completo
- ✅ Ghost bodies para preview
- ✅ Pending level pattern (fix engine initialization)
- ✅ Progress system (localStorage)
- ✅ Star calculation basado en level.stars

### Documentation
- ✅ ADR.md - 11 decisiones arquitectónicas documentadas
- ✅ API_REFERENCE.md - Documentación completa del API
- ✅ PHYSICS_MECHANICS.md - Objetos, propiedades, fórmulas

---

## 🔄 En Progreso

### Phase 8: Polish & Testing

#### Testing API Integration
**Status**: 🟡 Parcial
- ✅ API responde correctamente
- ✅ Parser convierte respuestas a GameActions
- ✅ Ghost bodies se crean
- ❌ **Falta**: Testing end-to-end con comandos reales
- ❌ **Falta**: Verificar que objetos aparecen correctamente al RUN

**Próximo paso**:
```bash
1. Seleccionar nivel 0 (Tutorial)
2. Ejecutar: "add a block at 5, 3"
3. Verificar: Ghost body aparece
4. Click RUN
5. Verificar: Objeto real aparece y tiene física
```

#### Win Condition
**Status**: 🟡 Implementado pero no probado
- ✅ Código existe en gameStore
  ```typescript
  winCondition: () => Matter.Collision.collides(ball, goal) !== null
  ```
- ✅ Game loop verifica win condition cada frame
- ❌ **Falta**: Testing con nivel real
- ❌ **Falta**: Verificar que endGame(true) se llama

#### Delayed Events
**Status**: 🟡 Estructura existe pero no probado
- ✅ `eventQueue` en state
- ✅ `delay` parameter soportado
- ❌ **Falta**: Implementar ejecución en game loop
  ```typescript
  eventQueue.forEach(event => {
    if (!event.executed && elapsed >= event.delay) {
      event.action();
      event.executed = true;
    }
  });
  ```
- ❌ **Falta**: Testing con comando delayed

---

## ❌ Pendientes

### P1: Critical Issues

#### 1. Line Shape Fix
**Problema**: Lines se crean como cuadrados en lugar de líneas horizontales.

```typescript
// Actual (incorrecto):
size: 5.0 → 250px × 250px square

// Expected (correcto):
size: 5.0 → 250px × 5px horizontal line
```

**Solución**:
```typescript
// En createBody()
case 'line':
  const lineThickness = 5; // pixels fijos
  return Matter.Bodies.rectangle(x, y, pixelSize, lineThickness, options);
```

#### 2. Error Handling & User Feedback
**Problema**: No hay feedback visual cuando comandos fallan.

**Solución requerida**:
- Toast notifications para errores
- Loading states más claros
- Error messages en UI (no solo console)

#### 3. Delayed Events Implementation
**Problema**: Eventos delayed no se ejecutan.

**Solución**:
```typescript
// En useGameLoop
eventQueue.forEach((event) => {
  if (!event.executed && elapsed >= event.delay * 1000) {
    // Create real object after delay
    addObjectToWorld(engine.world, event.params);
    event.executed = true;
  }
});
```

### P2: Testing

- ❌ Test nivel 0 (Tutorial)
- ❌ Test nivel 1 (Bridge)
- ❌ Test nivel 2 (Push)
- ❌ Test nivel 3 (Bounce)
- ❌ Test nivel 4 (Protect) - tiene ninja stars complejas
- ❌ Test nivel 5 (Timing) - tiene goal móvil
- ❌ Test nivel 6 (Catapult) - constraints
- ❌ Test nivel 7 (Newton's Cradle) - péndulos

### P3: Polish

- ❌ Animaciones de transición entre vistas
- ❌ Sound effects (opcional)
- ❌ Particle effects en win condition (opcional)
- ❌ Better mobile responsiveness
- ❌ Keyboard shortcuts

### P4: Advanced Features

- ❌ Shape types: triangle, star, ellipse
- ❌ Multi-command execution en paralelo
- ❌ Command history & undo
- ❌ Level editor mode
- ❌ Procedural level generation

---

## 🐛 Known Issues

### Issue #1: Engine Initialization Race Condition
**Status**: ✅ FIXED (Pending Level Pattern)

**Problema**: Al seleccionar nivel, engine no estaba listo.

**Solución**: Pattern de `pendingLevelId` que espera engine.

### Issue #2: ResizeObserver Infinite Loop
**Status**: ✅ FIXED (CSS Scaling)

**Problema**: ResizeObserver causaba loop infinito de re-renders.

**Solución**: Eliminado ResizeObserver, usar CSS puro.

### Issue #3: Shape Mapping Incorrecto
**Status**: ✅ FIXED (Refactor)

**Problema**: "heavy-block" como shape separado.

**Solución**: Identificar heavy por `mass` parameter.

### Issue #4: Missing Parameters
**Status**: ✅ FIXED (Refactor)

**Problema**: Solo usábamos shape+location+size.

**Solución**: Soporte completo de 11 parámetros del API.

### Issue #5: Line Shapes
**Status**: ❌ OPEN

**Problema**: Lines son cuadrados.

**Solución**: Ver P1.1 arriba.

---

## 📊 Métricas

### Code Stats

```
Total files:     ~40 files
Total lines:     ~3500 LOC (TypeScript)
Components:      8 React components
Hooks:           4 custom hooks
Store:           1 Zustand store
Levels:          8 level files
```

### Type Safety

```
TypeScript:      strict mode ✅
Lint errors:     0
Type errors:     0
Build warnings:  0
```

### Bundle Size

```
Total:           ~500KB (uncompressed)
Main chunk:      ~300KB
Matter.js:       ~150KB
React+deps:      ~50KB
```

---

## 🚀 Quick Start (Próxima Sesión)

### 1. Verificar Servidores

```bash
# Terminal 1: Frontend (debería estar corriendo)
cd web
npm run dev
# http://localhost:5173

# Terminal 2: Backend API (debería estar corriendo)
cd api
uvicorn api.main:app --reload
# http://localhost:8000
```

### 2. Testing Básico

```bash
# Test API health
curl http://localhost:8000/

# Test comando
curl -X POST http://localhost:8000/api/execute \
  -H "Content-Type: application/json" \
  -d '{"command": "add a block at 5, 3"}'
```

### 3. Testing Frontend

1. Abrir http://localhost:5173
2. Seleccionar "Level 0 - Tutorial"
3. Escribir: `add a block at 5, 3`
4. Click "EXECUTE COMMAND"
5. Verificar:
   - ✅ Ghost body aparece (semi-transparente)
   - ✅ Aparece en "Planned Actions"
6. Click "▶ RUN"
7. Verificar:
   - ✅ Ghost desaparece
   - ✅ Objeto real aparece
   - ✅ Física funciona
8. Click "↻ RESET"
9. Verificar:
   - ✅ Nivel se resetea
   - ✅ Ghost vuelve a aparecer

### 4. Revisar Logs

Abrir DevTools Console (F12) y buscar:
```
[Canvas] Component render
[CommandEditor] Executing command: ...
[APIClient] Sending request to: ...
[APIClient] Success response: {...}
[useExecuteCommand] Parsed response: {...}
[CommandEditor] Adding action: {...}
```

---

## 📁 Estructura del Proyecto

```
/web/
├── docs/                    # Documentación
│   ├── ADR.md              # Decisiones arquitectónicas
│   ├── API_REFERENCE.md    # Doc del API
│   ├── PHYSICS_MECHANICS.md # Mecánicas físicas
│   └── PROJECT_STATUS.md   # Este archivo
│
├── src/
│   ├── api/                # API client
│   │   └── client.ts
│   ├── components/         # React components
│   │   ├── Canvas/
│   │   ├── CommandEditor/
│   │   ├── ActionList/
│   │   ├── ActionBar/
│   │   ├── Sidebar/
│   │   └── LevelSelect/
│   ├── hooks/              # Custom hooks
│   │   ├── usePhysicsEngine.ts
│   │   ├── useGameLoop.ts
│   │   └── useExecuteCommand.ts
│   ├── lib/
│   │   ├── levels/         # 8 level definitions
│   │   ├── tools/
│   │   │   └── add.ts      # Tools.add() implementation
│   │   ├── utils/
│   │   │   └── location.ts # Location parser
│   │   └── engine/
│   │       └── renderer.ts # Custom rendering
│   ├── store/
│   │   └── gameStore.ts    # Zustand store
│   ├── types/
│   │   ├── game.ts
│   │   └── api.ts
│   ├── constants/
│   │   └── config.ts
│   ├── styles/
│   │   └── globals.css
│   ├── App.tsx
│   └── main.tsx
│
├── package.json
├── tsconfig.json
├── tailwind.config.js
├── vite.config.ts
└── .env
```

---

## 🔑 Key Files para Próxima Sesión

### Para Testing
1. `/src/hooks/useGameLoop.ts` - implementar delayed events
2. `/src/lib/tools/add.ts` - fix line shapes
3. `/src/components/CommandEditor/index.tsx` - add error UI

### Para Reference
1. `/docs/ADR.md` - decisiones previas
2. `/docs/API_REFERENCE.md` - formato API
3. `/docs/PHYSICS_MECHANICS.md` - propiedades físicas
4. `/REFERENCE/index.html` - código original

### Para Debug
1. Chrome DevTools Console - ver logs
2. React DevTools - inspeccionar state
3. Zustand DevTools - ver store updates
4. Network tab - ver API calls

---

## 💡 Tips para Retomar

### Si algo no funciona

1. **Verificar servidores**:
   ```bash
   # Frontend
   lsof -ti:5173

   # Backend
   lsof -ti:8000
   ```

2. **Reinstalar deps**:
   ```bash
   cd web
   rm -rf node_modules
   npm install
   ```

3. **Clear build cache**:
   ```bash
   rm -rf .vite
   npm run dev
   ```

4. **Verificar TypeScript**:
   ```bash
   npm run type-check
   ```

### Si el API no responde

1. **Check backend logs**:
   ```bash
   cd api
   tail -f logs/api.log
   ```

2. **Test health endpoint**:
   ```bash
   curl http://localhost:8000/
   ```

3. **Restart API**:
   ```bash
   cd api
   uvicorn api.main:app --reload
   ```

---

## 🎯 Prioridades para Próxima Sesión

### Alta Prioridad
1. ✅ **Testing end-to-end** - verificar flujo completo
2. ✅ **Fix line shapes** - líneas horizontales reales
3. ✅ **Implement delayed events** - eventos diferidos funcionales

### Media Prioridad
4. ⚠️ **Error handling** - UI feedback para errores
5. ⚠️ **Test all levels** - verificar 8 niveles
6. ⚠️ **Win condition verification** - confirmar que funciona

### Baja Prioridad
7. 🔵 **Polish animations** - transiciones suaves
8. 🔵 **Mobile responsive** - mejorar mobile
9. 🔵 **Additional shapes** - triangle, star, ellipse

---

## 📝 Notas Finales

### Lo que funciona bien
- ✅ Arquitectura limpia y modular
- ✅ Type safety completo
- ✅ State management híbrido funciona perfecto
- ✅ Ghost bodies pattern es elegante
- ✅ Documentation completa

### Lo que necesita atención
- ⚠️ Testing real del flujo completo
- ⚠️ Line shapes incorrectos
- ⚠️ Delayed events no implementados
- ⚠️ Error handling básico

### Lecciones aprendidas
1. ResizeObserver puede causar loops - preferir CSS
2. Pending pattern útil para async initialization
3. Ghost bodies mejor que overlay HTML
4. Documentación temprana ayuda mucho

---

**Estado**: Listo para testing y fixes finales 🚀

**Próximo milestone**: MVP totalmente funcional con todos los tests pasando.
