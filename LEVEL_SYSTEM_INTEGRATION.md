# Level System Integration Guide

## Overview

The Physics Playground now supports **two ways to define levels**:

1. **TypeScript Levels** (default) - Original system, code-based, type-safe
2. **JSON Levels** (optional) - Community-editable, hot-reloadable, no coding required

Both systems work seamlessly through a unified **Level Provider** that handles loading and initialization.

---

## Quick Start

### Using TypeScript Levels (Default)

**No configuration needed!** The app uses TypeScript levels by default.

```bash
npm run dev
```

Open browser console to see:
```
✅ Using 9 TypeScript levels
💡 Debug commands available:
   window.levels - Access LEVELS array
   printLevels() - Print level info
```

### Using JSON Levels

1. **Set the feature flag in `.env`:**

   ```bash
   VITE_USE_JSON_LEVELS=true
   ```

2. **Ensure JSON level files exist:**

   ```bash
   ls public/levels/
   # Should show: 000.json, 001.json, ..., 007.json
   ```

3. **Start the dev server:**

   ```bash
   npm run dev
   ```

4. **Check browser console:**

   ```
   🔄 Loading levels from JSON...
   ✅ Loaded 8 levels from JSON
   ✅ Loaded 8 levels from JSON files
   💡 Debug commands available:
      window.levels - Access LEVELS array
      printLevels() - Print level info
   ```

---

## Architecture

### System Components

```
┌─────────────────────────────────────────────────────────┐
│                    Application Code                      │
│  (Components, Store, Hooks - no changes needed!)        │
└────────────────────┬────────────────────────────────────┘
                     │ import { LEVELS } from '@/lib/levels'
                     ▼
┌─────────────────────────────────────────────────────────┐
│              Level Provider (NEW!)                       │
│  - Unified API (LEVELS array)                           │
│  - Feature flag detection                               │
│  - Async initialization                                 │
│  - Automatic fallback                                   │
└──────────────┬─────────────────────┬────────────────────┘
               │                     │
      ┌────────▼───────┐    ┌───────▼───────────┐
      │  TypeScript    │    │   JSON Loader     │
      │  Levels        │    │   + Validator     │
      │  (level-*.ts)  │    │   + Converter     │
      └────────────────┘    └───────────────────┘
```

### Key Files

| File | Purpose | Status |
|------|---------|--------|
| `src/lib/levels/provider.ts` | **Unified level provider** | ✅ NEW |
| `src/lib/levels/index.ts` | Re-exports from provider | ✅ MODIFIED |
| `src/main.tsx` | Async initialization + debug utils | ✅ MODIFIED |
| `src/lib/levels/level-*.ts` | TypeScript level definitions | ✅ UNCHANGED |
| `public/levels/*.json` | JSON level definitions | ✅ EXISTING |
| `.env.example` | Feature flag documentation | ✅ UPDATED |

---

## API Reference

### Level Provider Functions

```typescript
import {
  LEVELS,              // Main array (Proxy, backward compatible)
  initializeLevels,    // Async initialization
  getLevels,           // Get current levels array
  getLevelSource,      // Get source type ('typescript' | 'json')
  isInitialized,       // Check if initialized
} from '@/lib/levels';
```

#### `initializeLevels(): Promise<void>`

Initializes the level system. Must be called before accessing levels.

- **Reads** `VITE_USE_JSON_LEVELS` env var
- **Loads** appropriate level source
- **Falls back** to TypeScript if JSON loading fails
- **Idempotent** - safe to call multiple times

```typescript
await initializeLevels();
console.log(`Loaded from: ${getLevelSource()}`);
```

#### `getLevels(): Level[]`

Returns the current levels array.

```typescript
const levels = getLevels();
console.log(`Total levels: ${levels.length}`);
```

#### `getLevelSource(): 'typescript' | 'json'`

Returns the current level source type.

```typescript
if (getLevelSource() === 'json') {
  console.log('Using community levels!');
}
```

#### `LEVELS: Level[]`

**Proxy-based array** for backward compatibility. Works exactly like a normal array:

```typescript
// All of these work:
const level = LEVELS[0];
const count = LEVELS.length;
const titles = LEVELS.map(l => l.title);
for (const level of LEVELS) { ... }
```

**Important:** Ensure `initializeLevels()` is called first (already done in `main.tsx`).

---

## Debug Tools (DEV Mode Only)

Open browser console and use these commands:

### `printLevels()`

Prints level system info:

```javascript
printLevels()
// Output:
// 📦 Level System Info:
//    Source: typescript
//    Count: 9
//    Levels: [{ id: 0, title: 'Tutorial' }, ...]
```

### `window.levels`

Direct access to LEVELS array:

```javascript
window.levels[0]
// { id: 0, title: 'Tutorial', difficulty: 1, ... }

window.levels.length
// 9
```

### `getLevelSource()`

Check current source:

```javascript
getLevelSource()
// 'typescript' or 'json'
```

---

## Migration Guide

### For Developers: No Changes Required!

The existing codebase **works without modifications**:

```typescript
// This code continues to work exactly as before:
import { LEVELS } from '@/lib/levels';

const level = LEVELS[currentLevelId];
loadLevel(levelId, level);
```

The provider ensures `LEVELS` always returns the correct array, whether from TypeScript or JSON.

### For Level Creators: Switch to JSON

If you want to create levels without coding:

1. **Convert existing TypeScript level** (optional):

   ```bash
   # Use existing converter or manually create JSON
   # See public/levels/000.json for reference
   ```

2. **Create new JSON level:**

   ```json
   {
     "version": "1.0.0",
     "id": 8,
     "title": "My Custom Level",
     "difficulty": 2,
     "description": "Description here",
     "world": {
       "gravity": [0, 1],
       "bounds": [0, 0, 20, 15]
     },
     "entities": [
       {
         "id": "player_ball",
         "type": "ball",
         "position": [2, 2],
         "shape": { "type": "circle", "radius": 0.4 }
       },
       {
         "id": "goal",
         "type": "goal",
         "position": [18, 13],
         "shape": { "type": "rectangle", "width": 2, "height": 2 },
         "physics": { "static": true, "sensor": true }
       }
     ],
     "winCondition": {
       "type": "collision",
       "entities": ["player_ball", "goal"]
     },
     "solution": {
       "starThresholds": [1, 2],
       "hint": "Try adding a ramp",
       "exampleCommands": ["add a block at 5, 10"]
     }
   }
   ```

3. **Validate:**

   ```bash
   npm run validate:levels
   ```

4. **Enable JSON levels:**

   ```bash
   echo "VITE_USE_JSON_LEVELS=true" >> .env
   ```

5. **Test:**

   ```bash
   npm run dev
   ```

---

## How It Works

### 1. Initialization Flow

```
App Start
   ↓
main.tsx: AppLoader mounts
   ↓
useEffect: initializeLevels()
   ↓
provider.ts: Check VITE_USE_JSON_LEVELS
   ↓
┌──────────────┴──────────────┐
│                             │
▼ (true)                ▼ (false)
Load JSON levels        Use TypeScript levels
   ↓                          ↓
json-levels.ts          TYPESCRIPT_LEVELS array
   ↓                          ↓
LevelLoader.load()            │
   ↓                          │
validator.validateLevel()     │
   ↓                          │
converter.convertJsonLevel()  │
   ↓                          │
└──────────────┬──────────────┘
               ▼
   Set _levels array
               ▼
   Set _initialized = true
               ▼
   Show loading screen → App
```

### 2. LEVELS Proxy

The `LEVELS` export uses a JavaScript Proxy to dynamically return the current levels:

```typescript
export const LEVELS = new Proxy([] as Level[], {
  get(_target, prop) {
    const levels = getLevels();  // Get current levels

    // Handle array index: LEVELS[0]
    if (typeof prop === 'string' && !isNaN(parseInt(prop))) {
      return levels[parseInt(prop)];
    }

    // Handle .length: LEVELS.length
    if (prop === 'length') {
      return levels.length;
    }

    // Handle methods: LEVELS.map(...)
    const value = (levels as any)[prop];
    if (typeof value === 'function') {
      return value.bind(levels);
    }

    return value;
  }
});
```

This ensures that:
- `LEVELS[id]` always returns the correct level
- `LEVELS.length` reflects the current count
- Array methods like `.map()`, `.filter()` work normally
- No code changes needed in existing components

### 3. Fallback Strategy

If JSON loading fails (missing files, invalid JSON, validation errors):

1. **Log error** to console
2. **Fall back** to TypeScript levels automatically
3. **Continue** app initialization (no crash)
4. **Show warning** in DEV mode

This ensures the app **always works**, even with misconfigured JSON levels.

---

## Testing

### Manual Testing Checklist

#### TypeScript Levels (Default)

- [ ] Set `VITE_USE_JSON_LEVELS=false` (or omit from `.env`)
- [ ] Run `npm run dev`
- [ ] Check console: Should see "✅ Using 9 TypeScript levels"
- [ ] Run `printLevels()` in console: Should show `source: 'typescript'`
- [ ] Open game: All 9 levels should be playable
- [ ] Verify levels load correctly (Tutorial, Bridge, Push, etc.)

#### JSON Levels

- [ ] Set `VITE_USE_JSON_LEVELS=true` in `.env`
- [ ] Run `npm run validate:levels` → Should pass
- [ ] Run `npm run dev`
- [ ] Check console: Should see "✅ Loaded 8 levels from JSON files"
- [ ] Run `printLevels()` in console: Should show `source: 'json'`
- [ ] Open game: All 8 levels should be playable
- [ ] Verify JSON levels match TypeScript originals

#### Fallback Behavior

- [ ] Set `VITE_USE_JSON_LEVELS=true`
- [ ] Rename `public/levels/` to `public/levels-backup/`
- [ ] Run `npm run dev`
- [ ] Check console: Should see "❌ Failed to load JSON levels, falling back..."
- [ ] App should still work with TypeScript levels
- [ ] Restore: `mv public/levels-backup/ public/levels/`

#### Hot Reload (JSON Only)

- [ ] Set `VITE_USE_JSON_LEVELS=true`
- [ ] Run `npm run dev`
- [ ] Edit `public/levels/000.json` (change title)
- [ ] Refresh browser
- [ ] New title should appear (no rebuild needed!)

---

## Troubleshooting

### Issue: "Failed to load JSON levels"

**Symptoms:**
- Console shows error message
- App falls back to TypeScript levels

**Causes & Solutions:**

1. **Missing JSON files**
   ```bash
   # Check if files exist
   ls public/levels/*.json

   # Should have: 000.json, 001.json, ..., 007.json
   ```

2. **Invalid JSON syntax**
   ```bash
   # Validate JSON files
   npm run validate:levels

   # Fix any errors shown
   ```

3. **Wrong feature flag value**
   ```bash
   # Check .env file
   cat .env | grep JSON

   # Should be: VITE_USE_JSON_LEVELS=true
   # NOT: VITE_USE_JSON_LEVELS="true" (no quotes!)
   ```

### Issue: LEVELS array is empty

**Symptoms:**
- `LEVELS.length` is 0
- Game shows no levels

**Solution:**
```typescript
// Check if initialized
import { isInitialized } from '@/lib/levels';

if (!isInitialized()) {
  console.error('Levels not initialized!');
  // This should not happen if main.tsx is set up correctly
}
```

### Issue: Changes to TypeScript levels not reflected

**Cause:** JSON levels are enabled

**Solution:**
```bash
# Disable JSON levels
echo "VITE_USE_JSON_LEVELS=false" > .env

# Or remove the line entirely
```

### Issue: Changes to JSON levels not reflected

**Cause:** Browser cache or wrong flag

**Solution:**
```bash
# 1. Ensure flag is enabled
cat .env | grep JSON
# Should show: VITE_USE_JSON_LEVELS=true

# 2. Hard refresh browser
# Chrome/Firefox: Ctrl+Shift+R (Cmd+Shift+R on Mac)

# 3. Clear cache in DevTools
# → Application → Clear Storage → Clear site data
```

---

## Performance

### TypeScript Levels
- **Load time:** Instant (bundled with app)
- **Bundle size:** ~10KB (negligible)
- **Hot reload:** Requires rebuild

### JSON Levels
- **Load time:** ~50-100ms (8 levels, async fetch)
- **Bundle size:** 0KB (not bundled)
- **Hot reload:** Instant (just refresh browser)

### Recommendation

- **Development:** Use JSON levels for fast iteration
- **Production:** Either works fine (JSON levels are fetched on demand)
- **Distribution:** TypeScript levels if you want everything bundled

---

## Future Enhancements

Potential improvements to the level system:

### 1. Dynamic Level Discovery
Instead of hardcoded level count, scan directory:
```typescript
// Fetch /public/levels/manifest.json
{ "levels": [0, 1, 2, 3, 4, 5, 6, 7] }
```

### 2. Level Hot-Reload Without Page Refresh
Use Vite's HMR API to reload levels in-place:
```typescript
if (import.meta.hot) {
  import.meta.hot.accept('./json-levels', (newModule) => {
    // Update LEVELS array without page refresh
  });
}
```

### 3. Community Level Marketplace
- Upload/download levels from web API
- User ratings and comments
- Level packs and collections

### 4. Level Editor UI
- Visual level builder
- Drag-and-drop entities
- Real-time preview
- Export to JSON

---

## Summary

✅ **What Changed:**
- Added `src/lib/levels/provider.ts` (unified level loading)
- Modified `src/lib/levels/index.ts` (re-exports)
- Modified `src/main.tsx` (async init + debug utils)
- Updated `.env.example` (feature flag docs)

✅ **Backward Compatibility:**
- All existing code works without changes
- `LEVELS` array works exactly as before
- TypeScript levels still default

✅ **New Capabilities:**
- Switch between TypeScript and JSON levels via feature flag
- Community can create levels without coding
- Hot-reload JSON levels without rebuilding
- Automatic fallback if JSON loading fails

✅ **Developer Experience:**
- Debug commands in browser console
- Type-safe throughout
- Clear error messages
- Comprehensive validation

---

## Next Steps

Want to try it out?

### Option 1: Test TypeScript Levels (Default)
```bash
npm run dev
# Open http://localhost:5173
# Run printLevels() in console
```

### Option 2: Test JSON Levels
```bash
echo "VITE_USE_JSON_LEVELS=true" >> .env
npm run dev
# Open http://localhost:5173
# Run printLevels() in console
```

### Option 3: Create Your Own JSON Level
```bash
# Copy template
cp public/levels/000.json public/levels/008.json

# Edit in your favorite editor
code public/levels/008.json

# Validate
npm run validate:levels

# Test
npm run dev
```

Happy level building! 🎮
