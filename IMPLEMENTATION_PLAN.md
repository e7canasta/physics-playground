# Implementation Plan - Pragmatic Engine Architecture V2

**Start Date:** 2026-01-12
**Last Updated:** 2026-01-13
**Status:** 🚀 In Progress
**Current Phase:** Phase 2 (Command Pattern)
**Completed Phases:** Phase 0 ✅, Phase 1 ✅ (+ v1.1.0 Extension)

---

## Overview

This document tracks the implementation of the V2 architecture proposal.
See `docs/game_engine/ENGINE_ARCHITECTURE_V2.md` for full architecture details.

## Progress Summary

| Phase | Status | Completion Date | Deliverables |
|-------|--------|----------------|--------------|
| Phase 0: Foundation | ✅ DONE | 2026-01-12 | Performance monitoring, deterministic physics, analytics, error handling |
| Phase 1: Data-Driven Levels | ✅ DONE | 2026-01-13 | JSON level system v1.0.0 + v1.1.0 (behaviors, constraints, events) |
| Phase 2: Command Pattern | ⏳ PENDING | TBD | Undo/redo, command serialization |
| Phase 3: Replay System | ⏳ PENDING | TBD | Record/playback, ghost runner |
| Phase 4: Testing Framework | ⏳ PENDING | TBD | Automated level validation |

**Total Lines of Code:** ~5,190 lines
**Total Documentation:** ~5,300 lines
**JSON Levels:** 8 (3 with advanced mechanics)

---

## Phase 0: Foundation - ✅ COMPLETED (2026-01-12)

**Goal:** Measurement, determinism, and stability

### Tasks

- [x] **Task 0.1:** Performance Budget System
  - File: `src/lib/performance/PerformanceBudget.ts` ✅
  - Description: Frame timing monitor with budget tracking
  - Status: DONE - 287 lines
  - Features: Frame budgets, measurement zones, warning/danger thresholds

- [x] **Task 0.2:** Deterministic Physics Engine
  - File: `src/lib/physics/DeterministicPhysicsEngine.ts` ✅
  - Description: Fixed timestep wrapper around Matter.js
  - Status: DONE - 173 lines
  - Features: Fixed 60fps timestep, accumulator pattern, max substeps

- [x] **Task 0.3:** Seeded Random Utility
  - File: `src/lib/utils/SeededRandom.ts` ✅
  - Description: LCG-based PRNG for deterministic randomness
  - Status: DONE - 84 lines
  - Features: Seeded RNG, int/float/range methods

- [x] **Task 0.4:** Error Boundaries
  - File: `src/components/ErrorBoundary.tsx` ✅
  - Description: React error boundary for crash recovery
  - Status: DONE - 120 lines
  - Features: Error screen, retry/reload/reset options

- [x] **Task 0.5:** Analytics Hooks
  - File: `src/lib/analytics/tracker.ts` ✅
  - Description: Basic event tracking (console for now)
  - Status: DONE - 134 lines
  - Features: Type-safe event tracking, summary report

- [x] **Task 0.6:** Dev Tools Dashboard
  - Status: DONE - Window globals (`printPerf()`, `printAnalytics()`)
  - Features: Browser console utilities for debugging

- [x] **Task 0.7:** Integration
  - Status: DONE - Integrated into `main.tsx` and `useGameLoop.ts`
  - Features: Performance monitoring active by default

### Success Criteria

- [x] Performance budget tracks physics/rendering
- [x] Fixed timestep engine implemented
- [x] Seeded random available
- [x] Error boundary prevents crashes
- [x] Analytics track events
- [x] Dev tools in console

### Completion: Day 1 (2026-01-12)
### Documentation: `PHASE_0_COMPLETION_SUMMARY.md`

---

## Phase 1: Data-Driven Levels - ✅ COMPLETED + EXTENDED (2026-01-12 to 2026-01-13)

**Goal:** Convert levels from TypeScript to JSON + Advanced mechanics support

### Schema v1.0.0 (Basic Levels)

- [x] **Task 1.1:** Level Definition Types
  - File: `src/types/level.ts` ✅
  - Status: DONE - 300 lines (v1.0.0)
  - Features: Entity definitions, physics properties, visual properties

- [x] **Task 1.2:** Level Loader Implementation
  - File: `src/lib/levels/LevelLoader.ts` ✅
  - Status: DONE - 200 lines
  - Features: Async loading, caching, error handling

- [x] **Task 1.3:** Level Validator
  - File: `src/lib/levels/validator.ts` ✅
  - Status: DONE - 490 lines (v1.0.0), +200 lines (v1.1.0)
  - Features: Schema validation, detailed error messages

- [x] **Task 1.4-1.11:** Convert All Levels
  - Files: `public/levels/000.json` through `007.json` ✅
  - Status: DONE - 8 levels converted
  - Format: 5 levels in v1.0.0, 3 levels in v1.1.0

- [x] **Task 1.12:** Converter Implementation
  - File: `src/lib/levels/converter.ts` ✅
  - Status: DONE - 183 lines (v1.0.0), +180 lines (v1.1.0)
  - Features: JSON → TypeScript Level bridge

- [x] **Task 1.13:** Migration System
  - File: `src/lib/levels/migrations.ts` ✅
  - Status: DONE - 150 lines
  - Features: Version migration, backward compatibility

- [x] **Task 1.14:** CLI Validator
  - File: `scripts/validate-levels.ts` ✅
  - Status: DONE - 250 lines
  - Command: `npm run validate:levels`

- [x] **Task 1.15:** Integration
  - Files: `src/lib/levels/provider.ts`, `src/main.tsx` ✅
  - Status: DONE - Unified level system with feature flag
  - Features: TypeScript/JSON switching, async initialization

### Schema v1.1.0 Extension (Advanced Mechanics)

**Motivation:** Enable advanced levels (Protect, Timing, Newton's Cradle) in JSON

- [x] **Task 1.16:** Behaviors System
  - Type: `BehaviorDefinition` (+50 lines in types)
  - Handlers: `rotate`, `oscillate` behaviors
  - Architecture: Registry pattern for extensibility

- [x] **Task 1.17:** Constraints System
  - Type: `ConstraintDefinition` (+60 lines in types)
  - Processor: `processConstraints()` (+80 lines in converter)
  - Features: Point constraints, entity references, visual rendering

- [x] **Task 1.18:** Events System
  - Type: `EventDefinition` (+40 lines in types)
  - Processor: `processEvents()` (+30 lines in converter)
  - Features: Delayed spawning, action types

- [x] **Task 1.19:** Extended Physics
  - Properties: `angularVelocity`, `inertia`, `slop`
  - Support: Matter.js specific properties for advanced mechanics

- [x] **Task 1.20:** Recreate Advanced Levels
  - 004.json (Protect): Events for delayed projectiles ✅
  - 005.json (Timing): Behaviors for rotation + oscillation ✅
  - 007.json (Newton's Cradle): Constraints for pendulums ✅

### Success Criteria

- [x] All 8 levels converted to JSON
- [x] Validation passes for all levels
- [x] Feature flag switches between TS/JSON
- [x] Hot-reload works for JSON levels
- [x] Advanced mechanics work identically to TypeScript
- [x] Extensible architecture for future mechanics

### Completion: Day 2 (2026-01-13)
### Documentation:
- `PHASE_1_COMPLETION_SUMMARY.md` (v1.0.0)
- `SCHEMA_V1_1_COMPLETION.md` (v1.1.0 extension)
- `docs/architecture/JSON_LEVEL_EXTENSIBILITY_DESIGN.md` (architecture)

### Estimated Completion: Day 17 (2026-01-29)

---

## Phase 2: Command Pattern (Week 4) - ⏳ PENDING

**Goal:** Enable undo/redo and replay

### Tasks

- [ ] **Task 2.1:** Command Interfaces
  - File: `src/lib/commands/Command.ts`
  - Description: Base command interface + abstract class
  - Estimated: 2 hours

- [ ] **Task 2.2:** AddObjectCommand
  - File: `src/lib/commands/AddObjectCommand.ts`
  - Description: Concrete command for add tool
  - Estimated: 3 hours

- [ ] **Task 2.3:** Command Executor
  - File: `src/lib/commands/CommandExecutor.ts`
  - Description: History management + undo/redo
  - Estimated: 4 hours

- [ ] **Task 2.4:** Integrate with Game Store
  - File: `src/store/gameStore.ts`
  - Description: Replace direct actions with commands
  - Estimated: 3 hours

- [ ] **Task 2.5:** UI Controls
  - File: `src/components/CommandControls.tsx`
  - Description: Undo/Redo buttons + keyboard shortcuts
  - Estimated: 2 hours

- [ ] **Task 2.6:** Replay System
  - File: `src/lib/replay/ReplayManager.ts`
  - Description: Serialize/deserialize command history
  - Estimated: 4 hours

- [ ] **Task 2.7:** Determinism Tests
  - Description: Verify replay produces identical results
  - Estimated: 3 hours

### Success Criteria

- [ ] Undo reverts last command correctly
- [ ] Redo replays undone command
- [ ] Keyboard shortcuts work (Ctrl+Z, Ctrl+Shift+Z)
- [ ] Replay produces bit-identical physics (100 runs)
- [ ] Command history exports to JSON

### Estimated Completion: Day 24 (2026-02-05)

---

## Phase 3: Polish & Testing (Week 5-6) - ⏳ PENDING

**Goal:** Quality assurance and documentation

### Tasks

- [ ] **Task 3.1:** Unit Test Coverage
  - Target: 60%+ overall coverage
  - Focus: Utils, parsers, commands
  - Estimated: 8 hours

- [ ] **Task 3.2:** E2E Tests
  - Tool: Playwright
  - Scenarios: Level completion, command execution
  - Estimated: 6 hours

- [ ] **Task 3.3:** Performance Optimization
  - Based on PerformanceBudget reports
  - Profile-guided improvements
  - Estimated: 6 hours

- [ ] **Task 3.4:** Level Creation Guide
  - File: `docs/LEVEL_CREATION_GUIDE.md`
  - Description: How to create JSON levels
  - Estimated: 3 hours

- [ ] **Task 3.5:** API Documentation
  - Tool: TypeDoc
  - Generate from TSDoc comments
  - Estimated: 2 hours

- [ ] **Task 3.6:** CLI Level Validator
  - File: `scripts/validate-level.ts`
  - Description: Command-line tool for validation
  - Estimated: 3 hours

### Success Criteria

- [ ] 60%+ test coverage (unit + integration)
- [ ] E2E tests pass on all levels
- [ ] Performance budget met 95%+ of frames
- [ ] Documentation complete and reviewed
- [ ] CLI validator catches common errors

### Estimated Completion: Day 38 (2026-02-19)

---

## Risk Management

### High Risk Items

| Risk | Impact | Mitigation |
|------|--------|------------|
| **Fixed timestep breaks existing levels** | HIGH | Feature flag + parallel implementation |
| **JSON migration introduces bugs** | MEDIUM | Convert one level at a time, test each |
| **Performance regressions** | MEDIUM | Continuous monitoring, rollback plan |
| **Determinism failures** | LOW | Extensive testing, seeded random |

### Rollback Plan

```bash
# If Phase 0 breaks production:
git revert HEAD
VITE_USE_NEW_PHYSICS=false npm run dev

# If JSON levels fail:
VITE_USE_JSON_LEVELS=false npm run dev
```

---

## Progress Tracking

### Daily Standup Template

```markdown
## Date: YYYY-MM-DD

### Completed Yesterday
- Task X.Y: Description

### Today's Focus
- Task X.Z: Description

### Blockers
- None / [Issue description]

### Metrics
- Test coverage: X%
- Performance budget: Y% within target
```

---

## Milestones

- **M1 (Day 3):** Foundation complete, performance monitoring live
- **M2 (Day 10):** First JSON level loads
- **M3 (Day 17):** All levels migrated to JSON
- **M4 (Day 24):** Undo/redo + replay working
- **M5 (Day 38):** Production-ready, all tests passing

---

## Team Communication

### Code Review Checklist

- [ ] TypeScript strict mode passes
- [ ] Unit tests added/updated
- [ ] Performance impact measured
- [ ] Documentation updated
- [ ] No console errors
- [ ] Backwards compatible (feature flags)

### Pull Request Template

```markdown
## Description
Brief summary of changes

## Related Task
Task X.Y from IMPLEMENTATION_PLAN.md

## Testing
- Unit tests: [Added/Updated/N/A]
- Manual testing: [Steps to verify]
- Performance impact: [Measured/No change]

## Checklist
- [ ] TypeScript builds without errors
- [ ] Tests pass locally
- [ ] Documentation updated
- [ ] Feature flag added (if applicable)
```

---

## Post-Launch (Phase 4+)

### Future Enhancements (Not in scope for v2)

- [ ] Web Workers for physics (if needed)
- [ ] WebAssembly physics engine (Rapier)
- [ ] Level editor UI
- [ ] Community level sharing
- [ ] Multiplayer synchronization
- [ ] Mobile touch controls

**Decision:** Implement only if metrics show demand.

---

## Metrics Dashboard

### Key Performance Indicators

Track weekly:

| Metric | Current | Target | Status |
|--------|---------|--------|--------|
| Frame Time (avg) | - | <16.67ms | 🔴 Not measured |
| Test Coverage | 0% | 60% | 🔴 Not started |
| Bundle Size | ~800KB | <600KB | 🟡 Baseline |
| Build Time | 15s | <10s | 🟢 OK |
| Level Load Time | - | <100ms | 🔴 Not measured |

### Update Schedule

- Daily: Update task status
- Weekly: Review metrics, adjust plan
- Phase completion: Retrospective document

---

## Notes

- Use feature flags for all major changes
- Profile before optimizing
- Document decisions in ADR.md
- Keep CLAUDE.md updated with architecture changes

---

**Last Updated:** 2026-01-12
**Next Review:** 2026-01-13 (Daily standup)
