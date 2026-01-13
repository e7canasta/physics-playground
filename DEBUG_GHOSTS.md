# Debug: Objetos que aparecen y desaparecen

## Problema Reportado
Los objetos agregados antes del RUN aparecen y luego desaparecen rápidamente.

## Diagnóstico

### 1. Verificar estado del Turn System
Abre la consola del navegador y ejecuta:

```javascript
const store = useGameStore.getState();
console.log('Turn system enabled:', store.turnState.enabled);
console.log('Planned actions:', store.plannedActions.length);
console.log('Command queue:', store.turnState.commandQueue.length);
```

**Esperado**:
- `turnState.enabled` debería ser `false` (el turn system NO debería activarse automáticamente)
- `plannedActions` debería tener los objetos que agregaste
- `commandQueue` debería estar vacío

### 2. Verificar ghost bodies en el mundo
```javascript
const engine = useGameStore.getState().engine;
if (engine) {
  const bodies = engine.world.bodies;
  console.log('Total bodies:', bodies.length);
  console.log('Ghost bodies:', bodies.filter(b => b.isStatic && b.isSensor).length);
  bodies.forEach(b => console.log(`Body: ${b.label}, static: ${b.isStatic}, sensor: ${b.isSensor}`));
}
```

**Esperado**: Deberías ver tus ghost bodies (static + sensor = true)

### 3. Verificar si loadLevel se ejecuta múltiples veces
En `src/store/gameStore.ts`, línea 81, agrega este console.log:

```typescript
loadLevel: (levelId, level) => {
  console.log('[DEBUG] loadLevel called for level:', levelId); // <-- AGREGAR ESTO
  const { engine } = get();
  // ... resto del código
```

**Esperado**: Solo debería aparecer UNA VEZ cuando cargas el nivel.

## Posibles Causas

### Causa 1: Turn System habilitado accidentalmente
Si `turnState.enabled = true`, el sistema puede estar interfiriendo con el flujo legacy de `plannedActions`.

**Solución**: Asegúrate de que los niveles 0-5 NO activen el turn system automáticamente.

### Causa 2: loadLevel ejecutándose múltiples veces
Si loadLevel se llama repetidamente, limpia el mundo cada vez y borra los ghosts.

**Solución**: Verificar el efecto en Canvas/index.tsx línea 35-51.

### Causa 3: Ghost bodies no se están creando correctamente
Si `addAction()` falla silenciosamente.

**Solución**: Revisar console logs cuando ejecutas un comando.

## Fix Rápido (Temporal)

Si el problema es que el turn system se está habilitando, puedes deshabilitarlo forzosamente en la consola:

```javascript
const store = useGameStore.getState();
store.disableTurnSystem();
console.log('Turn system disabled');
```

Luego intenta agregar objetos de nuevo.

## Siguiente Paso

Por favor corre estos scripts en la consola y reporta qué ves. Eso nos ayudará a identificar la causa exacta.
