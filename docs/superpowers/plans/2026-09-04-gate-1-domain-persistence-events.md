# Nodus Gate 1 Domain, Persistence, and Events Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Materialize the Nodus domain model, typed event flow, durable SQLite/Drizzle persistence, Activity projection, and in-process GraphQL foundation.

**Architecture:** Explicit TypeScript domain types and state machines live in `@nodus/domain`; a resilient typed local event bus lives in `@nodus/events`; `@nodus/persistence` owns Node's built-in SQLite connection, Drizzle schema, versioned migrations, and repositories; `@nodus/graphql` exposes thin Yoga resolvers over injected services. The Core composes these packages without exposing a network listener or privileged APIs to React.

**Tech Stack:** TypeScript 6 strict, Zod, Node `node:sqlite`, Drizzle ORM, GraphQL Yoga, GraphQL.js, Vitest.

**Spec:** `MASTER_SPEC.md`

## Global Constraints

- Use stable UUIDs, consistent ISO timestamps, explicit enums, and guarded state transitions.
- SQLite/Core is authoritative for persistent domain state; large future artifacts stay on disk.
- The event bus cannot depend on React, and a failing noncritical subscriber cannot crash dispatch.
- GraphQL remains local/in-process in Gate 1; no unauthenticated external listener is created.
- Resolvers stay thin and all external GraphQL input is validated.
- No PTY, provider, Canvas, browser runtime, internal LLM, vector database, or autonomous planning.

---

### Task 1: Domain contracts and state invariants

**Files:**
- Create: `packages/domain/package.json`
- Create: `packages/domain/tsconfig.json`
- Create: `packages/domain/src/entities.ts`
- Create: `packages/domain/src/schemas.ts`
- Create: `packages/domain/src/run-state.ts`
- Create: `packages/domain/src/session-state.ts`
- Create: `packages/domain/src/state-machines.test.ts`
- Create: `packages/domain/src/index.ts`

**Interfaces:**
- Produces: all Gate 1 entity/enumeration contracts; `transitionRun(current, next)` and `transitionTerminalSession(current, next)`; Zod inputs for project creation and IDs.

- [x] **Step 1: Write failing tests for legal and illegal Run/TerminalSession transitions**

```ts
expect(transitionRun('CREATED', 'STARTING')).toBe('STARTING')
expect(() => transitionRun('CREATED', 'COMPLETED')).toThrow(InvalidRunTransitionError)
expect(transitionTerminalSession('ACTIVE', 'IDLE')).toBe('IDLE')
expect(() => transitionTerminalSession('STOPPED', 'ACTIVE')).toThrow(InvalidSessionTransitionError)
```

- [x] **Step 2: Verify RED, implement explicit transition maps, and verify GREEN**

Run: `pnpm test -- packages/domain/src/state-machines.test.ts`
Expected before implementation: missing-module failure. Expected after implementation: all transition tests pass.

- [x] **Step 3: Define the minimum entities and validated boundary inputs**

Represent every entity named in section 24 with readonly explicit fields. Reuse domain enums instead of boolean status flags and use Zod `uuid()`/path/name validation for external creation inputs.

### Task 2: Typed resilient event bus

**Files:**
- Create: `packages/events/package.json`
- Create: `packages/events/tsconfig.json`
- Create: `packages/events/src/event-map.ts`
- Create: `packages/events/src/event-bus.ts`
- Create: `packages/events/src/event-bus.test.ts`
- Create: `packages/events/src/index.ts`

**Interfaces:**
- Consumes: entity IDs and status enums from `@nodus/domain`.
- Produces: `EventBus.publish(event)` and `EventBus.subscribe(type, handler, { critical? })` with unsubscribe.

- [x] **Step 1: Write failing behavior tests**

Test ordered delivery, unsubscribe, isolation of a throwing noncritical subscriber, and rejection from a critical subscriber.

- [x] **Step 2: Verify RED, implement the smallest typed bus, and verify GREEN**

Run: `pnpm test -- packages/events/src/event-bus.test.ts`
Expected: tests first fail for the missing bus, then pass with deterministic sequential dispatch.

### Task 3: SQLite/Drizzle schema, migrations, and repositories

**Files:**
- Create: `packages/persistence/package.json`
- Create: `packages/persistence/tsconfig.json`
- Create: `packages/persistence/src/schema.ts`
- Create: `packages/persistence/src/database.ts`
- Create: `packages/persistence/src/migrations.ts`
- Create: `packages/persistence/src/repositories.ts`
- Create: `packages/persistence/src/persistence.test.ts`
- Create: `packages/persistence/src/index.ts`
- Create: `packages/persistence/drizzle/0000_gate_1_foundation.sql`

**Interfaces:**
- Consumes: domain entities.
- Produces: `openNodusDatabase(path)`, `migrate(database)`, `ProjectRepository`, `RunRepository`, and `ActivityRepository` backed by Drizzle/node:sqlite.

- [x] **Step 1: Write failing migration and repository integration tests**

Use temporary databases. Assert migration idempotence, presence of every required Gate 1 table, Project roundtrip, Run status persistence, and Activity ordering.

- [x] **Step 2: Verify RED, create schema and versioned migration, and verify GREEN**

Run: `pnpm test -- packages/persistence/src/persistence.test.ts`
Expected: missing persistence API first; then all tests pass against real SQLite, not a mock.

### Task 4: Activity projection

**Files:**
- Create: `packages/core/src/activity-projector.ts`
- Create: `packages/core/src/activity-projector.test.ts`
- Modify: `packages/core/package.json`
- Modify: `packages/core/src/index.ts`

**Interfaces:**
- Consumes: typed domain events and `ActivityRepository`.
- Produces: `attachActivityProjector(eventBus, repository)` and deterministic human-readable Activity rows referencing source entity IDs.

- [x] **Step 1: Write a failing projection test using the real event bus and SQLite repository**

Publish `PROJECT_CREATED` and `RUN_STARTED`; assert persisted ordered Activity entries reference the project and run.

- [x] **Step 2: Verify RED, implement deterministic projection, and verify GREEN**

Run: `pnpm test -- packages/core/src/activity-projector.test.ts`
Expected: missing projector failure, then persisted Activity assertions pass.

### Task 5: In-process GraphQL Yoga foundation

**Files:**
- Create: `packages/graphql/package.json`
- Create: `packages/graphql/tsconfig.json`
- Create: `packages/graphql/src/api.ts`
- Create: `packages/graphql/src/api.test.ts`
- Create: `packages/graphql/src/index.ts`

**Interfaces:**
- Consumes: injected Project and Activity services/repositories.
- Produces: `createNodusGraphQLApi(services)` returning a Yoga instance usable through `fetch()` without binding a TCP listener.

- [x] **Step 1: Write failing GraphQL integration tests**

Execute `health`, `projects`, `activity(projectId:)`, and validated `createProject(input:)` operations through `yoga.fetch`; assert GraphQL data and errors.

- [x] **Step 2: Verify RED, implement thin resolvers, and verify GREEN**

Run: `pnpm test -- packages/graphql/src/api.test.ts`
Expected: missing API failure, then queries/mutation pass against injected real services.

### Task 6: Core composition and Gate 1 closure

**Files:**
- Modify: `packages/core/src/runtime.ts`
- Modify: `packages/core/src/runtime.test.ts`
- Modify: `apps/desktop/electron/main/index.ts`
- Modify: `IMPLEMENTATION_LEDGER.md`

**Interfaces:**
- Consumes: database, migrations, repositories, event bus, Activity projector, and GraphQL API.
- Produces: a Core application composition root whose lifecycle owns persistent resources while preserving the existing deterministic snapshot contract.

- [x] **Step 1: Extend lifecycle tests before composition changes**

Test startup migration, project persistence across close/reopen, and a GraphQL health response through the composed Core.

- [x] **Step 2: Verify RED, implement composition, and verify GREEN**

Keep Electron's user-data path selection in the privileged main process; keep all persistence and GraphQL domain behavior out of React/preload.

- [x] **Step 3: Run Gate 1 quality gates**

Run `pnpm install`, `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`, migration tests, and the Electron production smoke. Correct every failure and rerun the full sequence.

- [x] **Step 4: Record exact PASS/PARTIAL/FAIL evidence**

Update the ledger with implemented tables, migrations, test counts, limitations, deviations, and Gate 2 as next only after a real PASS.
