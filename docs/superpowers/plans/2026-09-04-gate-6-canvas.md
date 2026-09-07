# Gate 6 Core Product Canvas Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver a persisted, interactive project Canvas that projects Core state through a hardened Electron boundary.

**Architecture:** SQLite repositories and a Core CanvasService own state. GraphQL and narrow IPC expose validated commands/snapshots. React Flow renders controlled state with custom Nodus nodes/edges under the frozen Pure Light/Pure Dark identity.

**Tech Stack:** TypeScript strict, Drizzle/node:sqlite, GraphQL Yoga, Electron IPC/contextBridge, React 19, `@xyflow/react` 12.11.6, Vitest.

**Spec:** `docs/superpowers/specs/2026-09-04-gate-6-canvas-design.md`

## Global Constraints

- Canvas is a projection/control surface; it never owns backend truth.
- Initial node types are only Conversation, Terminal, Note, Diagram, Files, Browser.
- Connections authorize explicit Handoffs; they never imply automatic transfer.
- Themes are only Pure Light and Pure Dark using `docs/product/VISUAL_IDENTITY.md`.
- No provider APIs, internal LLM, vector memory, DOM automation, or unrelated gate work.

---

### Task 1: Persisted Canvas domain service

**Files:**
- Modify: `packages/domain/src/schemas.ts`
- Create: `packages/domain/src/canvas-schemas.test.ts`
- Modify: `packages/persistence/src/repositories.ts`
- Create: `packages/persistence/src/canvas-repositories.test.ts`
- Create: `packages/orchestration/src/canvas-service.ts`
- Create: `packages/orchestration/src/canvas-service.test.ts`

**Interfaces:**
- Produces: `CanvasService.snapshot(projectId)`, `createNode(input)`, `updateNodeGeometry(input)`, and `createConnection(input)`.

- [x] Write failing schema/repository/service tests for valid geometry, project isolation, deterministic ordering, drag/resize persistence, self-edge rejection, and duplicate-edge rejection.
- [x] Run the focused tests and confirm expected failures.
- [x] Implement Node/Connection repositories and minimal CanvasService behavior.
- [x] Run focused tests to green.

### Task 2: GraphQL and hardened Electron bridge

**Files:**
- Modify: `packages/graphql/src/api.ts`
- Modify: `packages/graphql/src/api.test.ts`
- Modify: `packages/core/src/application.ts`
- Create: `apps/desktop/electron/main/canvas-ipc.ts`
- Create: `apps/desktop/electron/main/canvas-ipc.test.ts`
- Modify: `apps/desktop/electron/main/index.ts`
- Modify: `apps/desktop/electron/preload/index.cts`
- Modify: `apps/desktop/src/env.d.ts`

**Interfaces:**
- Consumes: CanvasService operations from Task 1.
- Produces: narrow `window.nodus.canvas` snapshot/create/update/connect methods with serializable domain data.

- [x] Write failing GraphQL and IPC tests for validated project-scoped operations and rejected malformed/cross-project input.
- [x] Run focused tests and confirm expected failures.
- [x] Implement GraphQL resolvers, Core composition, sender validation, allowlisted IPC handlers, and frozen preload API.
- [x] Run focused tests to green.

### Task 3: Controlled spatial Canvas renderer

**Files:**
- Modify: `apps/desktop/package.json`
- Create: `apps/desktop/src/canvas/canvas-model.ts`
- Create: `apps/desktop/src/canvas/canvas-model.test.ts`
- Create: `apps/desktop/src/canvas/CanvasWorkspace.tsx`
- Create: `apps/desktop/src/canvas/NodusNode.tsx`
- Create: `apps/desktop/src/canvas/SemanticEdge.tsx`
- Create: `apps/desktop/src/icons.tsx`
- Modify: `apps/desktop/src/App.tsx`
- Modify: `apps/desktop/src/styles.css`

**Interfaces:**
- Consumes: `window.nodus.canvas` and domain snapshot entities.
- Produces: controlled React Flow UI with pan/zoom, drag, resize, explicit connect, minimap, semantic state, and both themes.

- [x] Install exactly `@xyflow/react@12.11.6` and `lucide-react` at a lockfile-pinned version compatible with React 19.
- [x] Write failing pure mapping tests for node/edge/runtime projection and mutation payloads.
- [x] Run focused tests and confirm expected failures.
- [x] Implement the controlled renderer, custom compact nodes/edges, empty state, theme switch, focus states, and reduced-motion behavior.
- [x] Run focused tests to green.

### Task 4: Real persistence and rendered acceptance

**Files:**
- Create: `packages/core/src/gate6-canvas-roundtrip.test.ts`
- Modify: `IMPLEMENTATION_LEDGER.md`

**Interfaces:**
- Consumes: full Core Canvas and desktop bridge.
- Produces: restart-safe geometry/connection evidence and rendered Pure Dark/Pure Light screenshots.

- [x] Write and run a real SQLite restart test proving nodes, sizes, positions, connections, and project isolation persist.
- [x] Run `pnpm typecheck`, `pnpm lint`, `pnpm test`, and `pnpm build` and correct every failure.
- [x] Launch the production Electron UI against persisted Core data, exercise pan/zoom/drag/resize/connect, and inspect screenshots in both themes.
- [x] Record exact results and remaining visual-polish work in the ledger; mark Gate 6 PASS only if all acceptance evidence passes.
