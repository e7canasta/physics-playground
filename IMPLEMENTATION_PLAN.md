# Implementation Plan - Pragmatic Engine Architecture V2

**Start Date:** 2026-01-12
**Status:** 🚀 In Progress
**Current Phase:** Phase 0 (Foundation)

---

## Overview

This document tracks the implementation of the V2 architecture proposal.
See `docs/game_engine/ENGINE_ARCHITECTURE_V2.md` for full architecture details.

---

## Phase 0: Foundation (Week 1) - 🚀 IN PROGRESS

**Goal:** Measurement, determinism, and stability

### Tasks

- [ ] **Task 0.1:** Performance Budget System
  - File: `src/lib/performance/PerformanceBudget.ts`
  - Description: Frame timing monitor with budget tracking
  - Priority: HIGH
  - Estimated: 2 hours

- [ ] **Task 0.2:** Deterministic Physics Engine
  - File: `src/lib/physics/DeterministicPhysicsEngine.ts`
  - Description: Fixed timestep wrapper around Matter.js
  - Priority: CRITICAL
  - Estimated: 3 hours

- [ ] **Task 0.3:** Seeded Random Utility
  - File: `src/lib/utils/SeededRandom.ts`
  - Description: LCG-based PRNG for deterministic randomness
  - Priority: MEDIUM
  - Estimated: 1 hour

- [ ] **Task 0.4:** Error Boundaries
  - File: `src/components/ErrorBoundary.tsx`
  - Description: React error boundary for crash recovery
  - Priority: HIGH
  - Estimated: 1 hour

- [ ] **Task 0.5:** Analytics Hooks
  - File: `src/lib/analytics/tracker.ts`
  - Description: Basic event tracking (console for now)
  - Priority: LOW
  - Estimated: 1 hour

- [ ] **Task 0.6:** Dev Tools Dashboard
  - File: `src/components/DevTools/PerformancePanel.tsx`
  - Description: In-game performance monitor (DEV only)
  - Priority: MEDIUM
  - Estimated: 2 hours

- [ ] **Task 0.7:** Integration Tests
  - Description: Verify fixed timestep determinism
  - Priority: HIGH
  - Estimated: 2 hours

### Success Criteria

- [ ] Physics runs at stable 60fps (±0.5ms)
- [ ] Performance dashboard shows real-time metrics
- [ ] Fixed timestep produces identical results (10 runs)
- [ ] Error boundary catches and logs crashes
- [ ] Analytics track level start/complete events

### Estimated Completion: Day 3 (2026-01-15)

---

## Phase 1: Data-Driven Levels (Week 2-3) - ⏳ PENDING

**Goal:** Convert levels from TypeScript to JSON

### Tasks

- [ ] **Task 1.1:** Level Definition Types
  - File: `src/types/level.ts`
  - Description: TypeScript interfaces for JSON schema
  - Estimated: 2 hours

- [ ] **Task 1.2:** Level Loader Implementation
  - File: `src/lib/levels/LevelLoader.ts`
  - Description: JSON parser with validation
  - Estimated: 4 hours

- [ ] **Task 1.3:** Level Validator
  - File: `src/lib/levels/validator.ts`
  - Description: Schema validation + error messages
  - Estimated: 3 hours

- [ ] **Task 1.4:** Convert Tutorial Level
  - File: `public/levels/000-tutorial.json`
  - Description: Migrate level-00-tutorial.ts
  - Estimated: 2 hours

- [ ] **Task 1.5:** Convert Remaining Levels (7)
  - Files: `public/levels/001-*.json` through `007-*.json`
  - Description: Bulk migration
  - Estimated: 6 hours

- [ ] **Task 1.6:** Level Migration System
  - File: `src/lib/levels/migrations.ts`
  - Description: Handle version upgrades
  - Estimated: 3 hours

- [ ] **Task 1.7:** Hot Reload Support
  - Description: Watch JSON files in dev mode
  - Estimated: 2 hours

- [ ] **Task 1.8:** Unit Tests
  - Description: Loader, validator, migrations
  - Estimated: 4 hours

### Success Criteria

- [ ] All 8 levels load from JSON without errors
- [ ] Validator catches malformed data with helpful errors
- [ ] Hot reload works (<1s latency)
- [ ] Migration system handles v1.0 → v1.1
- [ ] 80%+ test coverage for loader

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
