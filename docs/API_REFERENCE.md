# API Reference - FunctionGemma Physics Playground

Documentación completa del backend FastAPI que procesa comandos en lenguaje natural.

```

add a dynamic line at center
add a line at 5,3 that is not static
add a falling line at top
add a line at center, static false

add a heavy ball in the top left after 1 second

add a heavy ball in the top left after 1 second
Add a line at center with size 3, not static
```


---

## Base URL

```
http://localhost:8000
```

Configurable en `/web/.env`:
```bash
VITE_API_URL=http://localhost:8000
```

---

## Endpoints

### `GET /`

Health check endpoint.

**Response**:
```json
{
  "status": "ok",
  "model": "/path/to/model",
  "model_folder": "./models/functiongemma-270m-game-bf16",
  "model_id": null,
  "device": "cpu"
}
```

**Uso**:
```typescript
const health = await apiClient.healthCheck();
```

---

### `POST /api/execute`

Ejecuta un comando en lenguaje natural y retorna la función call parseada.

#### Request

**Headers**:
```
Content-Type: application/json
```

**Body**:
```typescript
{
  command: string  // Comando en lenguaje natural
}
```

**Ejemplo**:
```json
{
  "command": "add a circle in the middle"
}
```

#### Response

**Success (200)**:
```typescript
{
  tool: string,      // Siempre "add"
  params: {
    shape: string,           // circle, square, line, etc.
    location: string,        // "center", "5, 3", "top-left", etc.
    size: number,            // 0.1 - 10.0 (default: 1.0)
    rotation: number,        // 0 - 360 degrees (default: 0)
    friction: number,        // 0.0 - 1.0 (default: 0.1)
    restitution: number,     // 0.0 - 1.0 (default: 0.0)
    mass: number,            // 1.0 - 10.0 (default: 1.0)
    delay: number,           // seconds (default: 0.0)
    static: boolean | null,  // true/false/null (default: null)
    velocity: [number, number], // [vx, vy] -10 to 10 (default: [0.0, 0.0])
    color: string            // "red", "#FF0000", etc. (default: "red")
  }
}
```

**Error (400)**:
```json
{
  "detail": "Error message"
}
```

**Error (500)**:
```json
{
  "detail": "Internal error: ..."
}
```

---

## Ejemplos de Comandos

### Comandos Básicos

#### 1. Agregar círculo en el centro
```bash
curl -X POST http://localhost:8000/api/execute \
  -H "Content-Type: application/json" \
  -d '{"command": "add a circle in the middle"}'
```

**Response**:
```json
{
  "tool": "add",
  "params": {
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
}
```

#### 2. Línea larga en el medio
```bash
curl -X POST http://localhost:8000/api/execute \
  -H "Content-Type: application/json" \
  -d '{"command": "add a long line in the middle"}'
```

**Response**:
```json
{
  "tool": "add",
  "params": {
    "shape": "line",
    "location": "center",
    "size": 5.0,
    ...
  }
}
```

#### 3. Línea ancha en el fondo
```bash
curl -X POST http://localhost:8000/api/execute \
  -H "Content-Type: application/json" \
  -d '{"command": "add a wide line at the bottom"}'
```

**Response**:
```json
{
  "tool": "add",
  "params": {
    "shape": "line",
    "location": "bottom-center",
    "size": 8.0,
    ...
  }
}
```

### Comandos con Coordenadas

#### 4. Círculo en posición específica
```bash
curl -X POST http://localhost:8000/api/execute \
  -H "Content-Type: application/json" \
  -d '{"command": "add a circle at 2, 2"}'
```

**Response**:
```json
{
  "tool": "add",
  "params": {
    "shape": "circle",
    "location": "2, 2",
    ...
  }
}
```

### Comandos con Propiedades Físicas

#### 5. Bloque pesado
```bash
curl -X POST http://localhost:8000/api/execute \
  -H "Content-Type: application/json" \
  -d '{"command": "add a heavy block at 5, 3"}'
```

**Response**:
```json
{
  "tool": "add",
  "params": {
    "shape": "square",
    "location": "5, 3",
    "size": 1.0,
    "mass": 10.0,  // ← Identifica "heavy"
    ...
  }
}
```

#### 6. Pelota pesada en esquina superior izquierda
```bash
curl -X POST http://localhost:8000/api/execute \
  -H "Content-Type: application/json" \
  -d '{"command": "add a heavy ball in the top left"}'
```

**Response**:
```json
{
  "tool": "add",
  "params": {
    "shape": "circle",
    "location": "top-left",
    "mass": 10.0,
    ...
  }
}
```

### Comandos con Delays

#### 7. Pelota con delay de 1 segundo
```bash
curl -X POST http://localhost:8000/api/execute \
  -H "Content-Type: application/json" \
  -d '{"command": "add a heavy ball in the top left after 1 second"}'
```

**Response**:
```json
{
  "tool": "add",
  "params": {
    "shape": "circle",
    "location": "top-left",
    "delay": 1.0,  // ← Delay en segundos
    "mass": 10.0,
    ...
  }
}
```

#### 8. Cuadrado con delay de 2 segundos
```bash
curl -X POST http://localhost:8000/api/execute \
  -H "Content-Type: application/json" \
  -d '{"command": "add a heavy square at 14, 1, delayed by 2 seconds"}'
```

**Response**:
```json
{
  "tool": "add",
  "params": {
    "shape": "square",
    "location": "14, 1",
    "delay": 2.0,
    "mass": 10.0,
    ...
  }
}
```

---

## Shape Types

El API puede retornar los siguientes shapes:

| API Shape | Frontend Shape | Descripción |
|-----------|----------------|-------------|
| `circle` | `ball` | Círculo/esfera |
| `square` | `block` | Cuadrado |
| `rectangle` | `block` | Rectángulo (mapeado a block) |
| `line` | `block` | Línea horizontal (block con `size` grande) |
| `triangle` | ❌ No soportado | Triángulo (pendiente) |
| `star` | ❌ No soportado | Estrella (pendiente) |
| `ellipse` | ❌ No soportado | Elipse (pendiente) |

### Shape Mapping en Frontend

```typescript
const SHAPE_MAPPING: Record<string, ShapeType> = {
  square: 'block',
  rectangle: 'block',
  block: 'block',
  line: 'block',      // Line es un block ancho
  platform: 'block',
  circle: 'ball',
  ball: 'ball',
  sphere: 'ball',
  'heavy-block': 'heavy-block',
  'heavy-square': 'heavy-block',
  'heavy-rectangle': 'heavy-block',
};
```

---

## Location Formats

El API retorna ubicaciones en formato string que el frontend parsea:

### Named Locations

| String | Coordenadas Grid | Descripción |
|--------|------------------|-------------|
| `"center"` / `"middle"` | `[10, 7.5]` | Centro del canvas |
| `"top-left"` | `[2, 2]` | Esquina superior izquierda |
| `"top-center"` / `"top-middle"` | `[10, 2]` | Centro superior |
| `"top-right"` | `[18, 2]` | Esquina superior derecha |
| `"center-left"` / `"left-center"` | `[2, 7.5]` | Centro izquierdo |
| `"center-right"` / `"right-center"` | `[18, 7.5]` | Centro derecho |
| `"bottom-left"` | `[2, 13]` | Esquina inferior izquierda |
| `"bottom-center"` / `"bottom-middle"` | `[10, 13]` | Centro inferior |
| `"bottom-right"` | `[18, 13]` | Esquina inferior derecha |

### Coordinate Strings

```
"5, 3"  → [5, 3]
"2, 2"  → [2, 2]
"14, 1" → [14, 1]
```

El frontend parsea estos strings extrayendo los números.

---

## Parameter Ranges

| Parámetro | Tipo | Rango | Default | Descripción |
|-----------|------|-------|---------|-------------|
| `shape` | string | Ver tabla shapes | `"square"` | Tipo de forma |
| `location` | string | Ver tabla locations | `"center"` | Ubicación |
| `size` | number | 0.1 - 10.0 | 1.0 | Tamaño en grid units |
| `rotation` | integer | 0 - 360 | 0 | Rotación en grados |
| `friction` | number | 0.0 - 1.0 | 0.1 | Fricción del objeto |
| `restitution` | number | 0.0 - 1.0 | 0.0 | Rebote (bounciness) |
| `mass` | number | 1.0 - 10.0 | 1.0 | Masa/peso del objeto |
| `delay` | number | 0.0+ | 0.0 | Delay en segundos |
| `static` | boolean\|null | true/false/null | null | Si es estático (inmóvil) |
| `velocity` | [number, number] | [-10, 10] cada | [0.0, 0.0] | Velocidad inicial [vx, vy] |
| `color` | string | Cualquier color | `"red"` | Color CSS o hex |

---

## Integración Frontend

### Client TypeScript

```typescript
import { apiClient } from '@/api/client';

// Execute command
const response = await apiClient.executeCommand("add a circle in the middle");

// Response type
interface APICommandResponse {
  tool: string;
  params: {
    shape: string;
    location: string;
    size: number;
    rotation: number;
    friction: number;
    restitution: number;
    mass: number;
    delay: number;
    static: boolean | null;
    velocity: [number, number];
    color: string;
  };
}
```

### React Hook

```typescript
import { useExecuteCommand } from '@/hooks/useExecuteCommand';

function Component() {
  const { executeCommandAsync, isExecuting } = useExecuteCommand();

  const handleCommand = async (command: string) => {
    const result = await executeCommandAsync({
      command,
      levelContext: {
        levelId: 0,
        levelTitle: "Tutorial"
      }
    });

    // result.actions contiene las GameActions parseadas
    result.actions.forEach(action => {
      gameStore.addAction(action);
    });
  };
}
```

### Parser de Respuesta

El frontend parsea la respuesta y normaliza los shapes:

```typescript
function parseCommandResponse(response: APICommandResponse) {
  const action: GameAction = {
    type: 'add',
    params: {
      shape: normalizeShape(response.params.shape), // square → block
      location: response.params.location,
      size: response.params.size,
      mass: response.params.mass,
      friction: response.params.friction,
      restitution: response.params.restitution,
      rotation: response.params.rotation,
      velocity: response.params.velocity,
      color: response.params.color,
      isStatic: response.params.static,
    },
    delay: response.params.delay || 0
  };

  return action;
}
```

---

## Error Handling

### Network Errors

```typescript
try {
  const response = await apiClient.executeCommand(command);
} catch (error) {
  if (error instanceof TypeError) {
    // Network error (API not running)
    console.error('Cannot connect to API');
  }
}
```

### API Errors (400)

```json
{
  "detail": "Could not understand command: \"..."
}
```

Ocurre cuando:
- El comando no puede parsearse
- Parámetros inválidos
- Comando ambiguo

### API Errors (500)

```json
{
  "detail": "Internal error: ..."
}
```

Ocurre cuando:
- Error en el modelo
- Excepción no manejada
- Problema de memoria/recursos

---

## CORS Configuration

El API está configurado para aceptar requests desde cualquier origen:

```python
# api/src/api/main.py
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # En prod: ["http://localhost:5173"]
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

---

## Model Information

### FunctionGemma Model

- **Model ID**: `Xenova/functiongemma-270m-game` (in-browser) o custom local
- **Size**: 270M parameters
- **Framework**: Transformers.js (browser) / HuggingFace Transformers (backend)
- **Device**: CPU (backend) / WebGPU (browser REFERENCE)
- **Quantization**: bf16 (backend)

### Tool Schema

El modelo fue entrenado con este schema:

```json
{
  "type": "function",
  "function": {
    "name": "add",
    "description": "Add a shape into the game scene.",
    "parameters": {
      "type": "object",
      "properties": {
        "shape": {
          "type": "string",
          "enum": ["circle", "square", "triangle", "star", "rectangle", "line", "ellipse"],
          "description": "The kind shape to add. Required."
        },
        "location": {
          "type": "string",
          "description": "The [x, y] coordinates where the shape will be placed or a descriptive string. Required."
        },
        "size": { "type": "number", "description": "The size of the object (between 0.1 and 10.0). Default is 1.0." },
        "rotation": { "type": "integer", "description": "The initial clockwise rotation of the object in degrees (0-360). Default is 0." },
        "friction": { "type": "number", "description": "The friction of the object (between 0.0 and 1.0). Default is 0.0." },
        "restitution": { "type": "number", "description": "The bounciness of the object (between 0.0 and 1.0). Default is 0.0." },
        "mass": { "type": "number", "description": "The mass of the object (between 1.0 and 10.0). Default is 1.0." },
        "delay": { "type": "number", "description": "The time in seconds to wait before the object appears in the scene. Default is 0.0." },
        "static": { "type": "boolean", "description": "Whether the object is static (immovable) or dynamic. Default is False." },
        "velocity": { "type": "array", "items": { "type": "number" }, "description": "The initial [vx, vy] velocity vector of the object (values between -10.0 and 10.0). Default is [0.0, 0.0]." },
        "color": { "type": "string", "description": "The color of the object as a string or hex code (e.g., \"red\", \"blue\", \"#FF00FF\"). Default is \"red\"." }
      },
      "required": ["shape", "location"]
    }
  }
}
```

---

## Testing the API

### Usando curl

```bash
# Test health
curl http://localhost:8000/

# Test command
curl -X POST http://localhost:8000/api/execute \
  -H "Content-Type: application/json" \
  -d '{"command": "add a circle in the middle"}'
```

### Usando el test script

```bash
cd api
python test_commands.py
```

Este script prueba todos los comandos de `commands_example.txt` y genera un reporte JSON.

---

## Performance

### Tiempos Promedio

- **Model loading**: ~2-5 segundos (primera vez)
- **Command execution**: ~1-2 segundos por comando
- **Network latency**: <50ms (localhost)

### Optimizaciones

1. **Model caching**: El modelo se carga una vez al iniciar
2. **Keep-alive**: Conexiones HTTP persistentes
3. **JSON parsing**: Ultra-rápido con Pydantic

---

## Próximas Mejoras

### Pendientes

1. ✅ Batch execution - ejecutar múltiples comandos en paralelo
2. ❌ Streaming responses - SSE para comandos largos
3. ❌ Command history - guardar historial de comandos
4. ❌ Context awareness - usar comandos previos como contexto
5. ❌ Multi-tool support - otros tools además de `add`

### Futuros Tools

```
remove(id)         - Remover objeto por ID
modify(id, props)  - Modificar propiedades
clear()            - Limpiar todo
undo()             - Deshacer último comando
```
