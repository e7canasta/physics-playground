# 🚀 Quick Start: Nueva UI del Turn System

## Paso 1: Refresca el Navegador
```bash
# IMPORTANTE: Refresca para cargar los cambios
Presiona F5 o Ctrl+R en el navegador
```

## Paso 2: Encuentra el Sandbox

En el **menú de niveles** (Level Select), busca:

**Level 99** con badge verde **"🧪 TEST"**
- Título: "Sandbox: Turn System Lab"
- Color verde (diferente a los otros niveles)
- Badge "🧪 TEST" en la esquina

**Ubicación**: Última tarjeta en el grid de niveles

```
┌────┬────┬────┬────┐
│ 0  │ 1  │ 2  │ 3  │
├────┼────┼────┼────┤
│ 4  │ 5  │ 6  │ 7  │
├────┴────┴────┴────┤
│  99 🧪 TEST       │ ← ESTE!
│  Sandbox: Turn... │
│  (Verde)          │
└───────────────────┘
```

## Paso 3: Carga el Sandbox

1. **Click** en la tarjeta verde "99"
2. Espera a que cargue
3. **Verás**:
   - Canvas con grid en el centro
   - **Panel DERECHO aparece** (Turn Control Panel) ⭐
   - Toolbar arriba en el centro

## Paso 4: Usa la Nueva UI

**Panel Derecho (Turn Control Panel)**:

1. Click **"▶️ START TURN"**
2. El input field se activa (abajo del panel)
3. Escribe: `add ball at 10, 5`
4. Press Enter
5. **Verás**: Comando aparece en el historial con status ⏳
6. Espera 2 segundos
7. **Verás**: Status cambia a ⏰ READY
8. Click **"⏹️ END TURN"**
9. **Verás**: Ball aparece en el canvas!

---

## ⚠️ Si No Ves el Sandbox

### Opción 1: Probar con Level 6
El Level 6 (Catapult) también tiene turn system:

1. En Level Select, click **Level 6** (Catapult)
2. Debería aparecer el panel derecho también

### Opción 2: Verificar en Consola
```javascript
console.log(window.levels.length)  // Debería ser 9 (0-7 + Sandbox)
console.log(window.levels[8])      // Debería mostrar Sandbox
console.log(window.levels[8].id)   // Debería ser 99
console.log(window.levels[8].title) // "Sandbox: Turn System Lab"
```

### Opción 3: Forzar Carga
```javascript
// En consola del navegador
const store = useGameStore.getState();
store.selectLevel(99);  // Fuerza cargar el Sandbox
```

---

## 📍 Dónde Aparece Cada Componente

### Antes de Cargar un Nivel:
```
┌─────────────────────────────────────┐
│     LEVEL SELECT                    │
│     (Menú de niveles)               │
│                                     │
│  ┌───┬───┬───┬───┐                │
│  │ 0 │ 1 │ 2 │ 3 │                │
│  ├───┼───┼───┼───┤                │
│  │ 4 │ 5 │ 6 │ 7 │                │
│  ├───┴───┴───┴───┤                │
│  │  99 🧪        │ ← Click aquí    │
│  └───────────────┘                │
└─────────────────────────────────────┘
```

### Después de Cargar Sandbox:
```
┌─────────────────[Toolbar]──────────┬──────────────┐
│ 📋 Planning│Turn 1│[START]         │              │
├────────────────────────────────────┤ TURN CONTROL │
│                                    │ ⏱️ Your Turn  │
│                                    │              │
│         CANVAS                     │ [▶️ START]    │
│      (Grid visible)                │              │
│                                    │ Commands:    │
│                                    │ (historial)  │
│                                    │              │
│                                    │ Type here... │
│                                    │ [        ] 📤│
└────────────────────────────────────┴──────────────┘
        ↑ Canvas                         ↑ Panel Derecho
```

---

## ✅ Checklist Visual

Después de refrescar y cargar Sandbox, deberías ver:

- [ ] Canvas con grid gris (líneas cada 2 unidades)
- [ ] Crosshair azul en el centro
- [ ] **Panel derecho blanco** con "TURN CONTROL" header morado
- [ ] Toolbar compacto arriba al centro
- [ ] Botón "START TURN" en el panel derecho
- [ ] Input field (deshabilitado hasta START)

---

## 🐛 Troubleshooting

**"No veo el panel derecho"**
→ Verifica que cargaste el Sandbox o Level 6
→ Verifica en consola: `useGameStore.getState().turnState.enabled`
→ Debería ser `true`

**"No veo el Sandbox en el menú"**
→ Refresca el navegador (F5)
→ Verifica: `window.levels.length` debería ser 9
→ Busca tarjeta VERDE con "99" y "🧪 TEST"

**"El panel aparece pero está vacío"**
→ Click "START TURN" primero
→ Debería cambiar a "Your Turn" y activar input

---

## 🎯 Test de 30 Segundos

```bash
1. F5 (refrescar)                           ✓
2. Click tarjeta verde "99"                 ✓
3. Panel derecho aparece                    ✓
4. Click "START TURN"                       ✓
5. Input se activa                          ✓
6. Type "add ball at center" + Enter       ✓
7. Ver ⏳ en historial                       ✓
8. Click "END TURN"                         ✓
9. Ball aparece en canvas                   ✓
```

---

**¿Listo para probar?** 🚀

1. Refresca (F5)
2. Busca tarjeta verde "99"
3. Cárgala
4. Reporta qué ves!
