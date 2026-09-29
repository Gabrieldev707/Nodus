# PRE-EV13 Execution and Connections Refresh Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a distinct, discoverable structured AI CLI Run experience and materially improve Canvas connection creation without changing Terminal semantics or starting EV13/EV14.

**Architecture:** Reuse the existing Execution Profile, Handoff, RunService, adapter, PTY, permission, RunResult, React Flow, CanvasEditor, and Command Palette infrastructure. Add a narrow generic Run facade and renderer workspace; add a pure connection acquisition model and validated delete boundary while retaining one Run lifecycle and one Canvas command surface.

**Tech Stack:** TypeScript, React 19, Electron IPC/preload, Vitest, Zustand, React Flow/XYFlow, SQLite/Drizzle.

**Spec:** `docs/evolution/PRE_EV13_EXECUTION_CONNECTIONS_REFRESH_DESIGN.md`

## Global Constraints

- Terminal remains a normal shell and never asks Shell/Codex/Claude/Gemini when opened.
- Only actually available Codex, Claude, and Gemini adapters may be offered.
- Existing Execution Profiles and their default protections remain authoritative.
- Do not introduce a second Run state machine or PTY manager.
- Do not redesign Conversation, add provider APIs, an internal LLM, or generated summaries.
- Preserve EV12 evidence and do not start EV13 or EV14.
- Do not investigate or retry the native Electron runtime blocker.
- Do not commit, push, or deploy.
- Preserve unrelated dirty-worktree changes.

## Review Focus

- An adapter disappearing between launcher load and dispatch must fail clearly without creating a phantom active Run; Task 2 tests this.
- Cancelling a connection through Escape, empty release, mode change, or persistence failure must clear every transient visual state; Task 5 tests this.
- Zoom and overlapping acquisition radii must choose the nearest compatible target deterministically; Task 5 tests this.
- Run actions must never expose arbitrary artifact paths or offer unsupported navigation; Task 3 tests this.
- Note and Handoff entry points must compile their exact saved/immutable context and never silently use unsaved editor bytes; Task 4 tests this.

---

### Task 1: Execution contracts and generic Run facade

**Files:**
- Modify: `packages/domain/src/execution.ts`
- Modify: `packages/domain/src/index.ts`
- Modify: `packages/orchestration/src/run-service.ts`
- Create: `packages/orchestration/src/structured-run-service.ts`
- Create: `packages/orchestration/src/structured-run-service.test.ts`
- Modify: `packages/orchestration/src/index.ts`
- Modify: `packages/core/src/application.ts`

**Interfaces:**
- Consumes: existing `ExecutionProfileService.snapshot`, `HandoffService`, adapter-specific `RunService`, repositories, and permission authorization.
- Produces: `StructuredRunPreview`, `StartStructuredRunInput`, `StructuredRunHandle`, `StructuredRunDetail`; `structuredRuns.preview`, `start`, and `detail`.

- [ ] Write tests proving preview exposes immutable executor/profile/model/context/scope, start returns after Run creation, canonical states are not remapped, unavailable adapters fail before a phantom Run, and details expose deterministic result/action availability only.
- [ ] Run `npm test -- packages/orchestration/src/structured-run-service.test.ts` and verify failure because the service/contracts do not exist.
- [ ] Implement the minimum facade by composing existing profiles, Handoffs, permissions, adapter RunServices, repositories, and `onCreated`; do not copy transition logic.
- [ ] Run the focused test and existing Run/Profile tests; verify green.
- [ ] Record the task test command/result in the plan ledger without committing.

### Task 2: Validated Electron execution boundary

**Files:**
- Modify: `apps/desktop/electron/main/execution-ipc.ts`
- Modify: `apps/desktop/electron/main/index.ts`
- Modify: `apps/desktop/electron/preload/index.cts`
- Modify: `apps/desktop/src/env.d.ts`
- Modify: `apps/desktop/electron/main/execution-ipc.test.ts`

**Interfaces:**
- Consumes: Task 1 `structuredRuns.preview/start/detail`.
- Produces: `window.nodus.execution.previewRun`, `startRun`, `runDetail`, and bounded result/log/diff accessors.

- [ ] Add IPC tests for trusted sender enforcement, strict schemas, project/run ownership, adapter availability changes, and bounded artifact access.
- [ ] Run the focused IPC test and verify the new channel assertions fail.
- [ ] Add strict IPC schemas, handlers, preload methods, and renderer typings; never expose a filesystem path or arbitrary read primitive.
- [ ] Run focused IPC/preload/type tests and verify green.
- [ ] Record the task test command/result in the plan ledger without committing.

### Task 3: Execute launcher and Run workspace

**Files:**
- Create: `apps/desktop/src/execution/run-presentation.ts`
- Create: `apps/desktop/src/execution/run-presentation.test.ts`
- Create: `apps/desktop/src/execution/ExecuteWithDialog.tsx`
- Create: `apps/desktop/src/execution/RunWorkspace.tsx`
- Create: `apps/desktop/src/execution/execution.css`
- Modify: `apps/desktop/src/App.tsx`
- Modify: `apps/desktop/src/navigation/command-registry.test.ts`

**Interfaces:**
- Consumes: Task 2 renderer execution API and existing App navigation/reveal-node callbacks.
- Produces: App-level `openExecuteWith(source)` and persistent Run workspace state.

- [ ] Add presentation/component tests for actual adapter choices, executor/profile/model/context/scope visibility, canonical active/result states, elapsed time, conditional actions, unavailable action suppression, and Terminal remaining absent from the executor chooser.
- [ ] Run focused renderer tests and verify failure because the launcher/workspace do not exist.
- [ ] Implement the dialog, workspace, polling lifecycle, Command Palette command, and capability-gated navigation using existing Graphite tokens.
- [ ] Run focused renderer and command registry tests; verify green.
- [ ] Record the task test command/result in the plan ledger without committing.

### Task 4: Note and Handoff entry-point compatibility

**Files:**
- Modify: `apps/desktop/src/context/ContextInspector.tsx`
- Modify: `apps/desktop/src/context/ContextHandoff.tsx`
- Modify: `apps/desktop/src/canvas/CanvasInspector.tsx`
- Modify: `apps/desktop/src/canvas/CanvasWorkspace.tsx`
- Create or modify focused tests beside the affected context components.

**Interfaces:**
- Consumes: Task 3 `openExecuteWith(source)` callback where source is project, saved Note/checklist item, or immutable Handoff.
- Produces: discoverable `Execute with...` actions without replacing existing Executable Note or Handoff flows.

- [ ] Add tests proving saved Note bytes are required, confirmed Handoff IDs are reused, unsaved Note bytes are never silently compiled, existing Note execution still works, and Handoff creation still performs no execution.
- [ ] Run focused context tests and verify failure on missing actions/callbacks.
- [ ] Thread the narrow callback through existing inspectors and add actions only at saved Note and confirmed/current historical Handoff surfaces.
- [ ] Run focused context, EV7 Handoff, and EV8 Executable Note tests; verify green.
- [ ] Record the task test command/result in the plan ledger without committing.

### Task 5: Deterministic connection gesture and cleanup

**Files:**
- Create: `apps/desktop/src/canvas/connection-gesture.ts`
- Create: `apps/desktop/src/canvas/connection-gesture.test.ts`
- Modify: `apps/desktop/src/canvas/CanvasSurface.tsx`
- Modify: `apps/desktop/src/canvas/NodusNode.tsx`
- Modify: `apps/desktop/src/canvas/canvas.css`
- Modify: `apps/desktop/src/canvas/connection-actions.ts`
- Modify: `apps/desktop/src/canvas/connection-actions.test.ts`

**Interfaces:**
- Consumes: existing node geometry, zoom, edges, Edit/View mode, and canonical `canConnect` rules.
- Produces: pure `acquireConnectionTarget`, explicit gesture state, and idempotent cleanup.

- [ ] Add tests for normal creation, compatible/incompatible/self/duplicate targets, nearby/distant nodes, deterministic tie-breaking, zoom in/out, Escape, empty release, mode changes, sequential gestures, pan, node movement, and cleanup after failure.
- [ ] Run focused tests and verify failure because acquisition/cleanup APIs do not exist.
- [ ] Implement pure screen-space acquisition, larger handle hitboxes, restrained compatible/acquired styles, snapping, and one cleanup path. Preserve explicit create-destination mode; raw handle empty release cancels.
- [ ] Run focused gesture/action tests and verify green.
- [ ] Record the task test command/result in the plan ledger without committing.

### Task 6: Connection deletion and undo/redo ownership

**Files:**
- Modify: `packages/persistence/src/repositories.ts`
- Modify: `packages/orchestration/src/canvas-service.ts`
- Modify: `packages/orchestration/src/canvas-service.test.ts`
- Modify: `apps/desktop/electron/main/canvas-ipc.ts`
- Modify: `apps/desktop/electron/main/index.ts`
- Modify: `apps/desktop/electron/preload/index.cts`
- Modify: `apps/desktop/src/env.d.ts`
- Modify: `apps/desktop/src/canvas/editor-store.ts`
- Modify: `apps/desktop/src/canvas/editor-store.test.ts`
- Modify: `apps/desktop/src/canvas/ConnectionInspector.tsx`

**Interfaces:**
- Consumes: existing Canvas connection persistence and CanvasEditor undo/redo command routing.
- Produces: validated `deleteConnection`, reversible create/delete editor commands, and Inspector deletion.

- [ ] Add tests for project ownership, delete, undo create, redo create, undo delete, redo delete, duplicate prevention, stale selection cleanup, node movement retaining edges, and View mode refusing mutation.
- [ ] Run focused service/IPC/editor tests and verify the delete and reversible actions fail.
- [ ] Add repository/service/IPC deletion and serialize reversible connection operations through the existing Canvas command ownership. Do not add reconnect.
- [ ] Run focused service/IPC/editor tests and verify green; explicitly record reconnect as NOT SUPPORTED.
- [ ] Record the task test command/result in the plan ledger without committing.

### Task 7: Integrated validation and visual evidence

**Files:**
- Create: `docs/evidence/pre-ev13-execution-connections-refresh/IMPLEMENTATION_AUDIT.md`
- Create: `docs/evidence/pre-ev13-execution-connections-refresh/VALIDATION_RESULTS.md`
- Create: `screenshots/pre-ev13-execution-connections-refresh/SCREENSHOT_INDEX.md`
- Create: up to 30 PNG files under the screenshot directory.

**Interfaces:**
- Consumes: Tasks 1-6 and deterministic renderer fixtures.
- Produces: scoped test evidence and curated current-renderer screenshots.

- [ ] Run focused orchestration, Core, IPC, renderer, EV7/EV8, connection, profile, lifecycle, and Handoff suites.
- [ ] Run `npm run typecheck`, authoritative scoped `npm run lint`, `npm test`, and `npm run build`; preserve every failure classification.
- [ ] Capture deterministic renderer states for the approved execution and connection scenarios; do not retry native Electron.
- [ ] Create the screenshot index with state, provenance, and limitation for every image.
- [ ] Record exact commands, counts, failures, and native blocker status in validation evidence.

### Task 8: Final report and audits

**Files:**
- Create: `docs/evolution/PRE_EV13_EXECUTION_CONNECTIONS_REFRESH.md`
- Create: `docs/evidence/pre-ev13-execution-connections-refresh/SPEC_AUDIT.md`
- Create: `docs/evidence/pre-ev13-execution-connections-refresh/ENGINEERING_AUDIT.md`
- Create: `docs/evidence/pre-ev13-execution-connections-refresh/UX_AUDIT.md`
- Create: `docs/evidence/pre-ev13-execution-connections-refresh/REGRESSION_AUDIT.md`

**Interfaces:**
- Consumes: all implementation, test, screenshot, and ledger evidence.
- Produces: final governed PRE-EV13 record and explicit open findings.

- [ ] Audit every approved requirement and non-goal against code and evidence.
- [ ] Record Terminal/Run distinction, reuse of EV8 infrastructure, connection acquisition behavior, unsupported reconnect, deterministic evidence, and native limitation.
- [ ] If any Critical or Important defect exists, stop without expanding scope.
- [ ] Write the final report sections: IMPLEMENTATION_AUDIT, DESIGN_DECISIONS, PRODUCTION_CHANGES, TEST_RESULTS, EXECUTION_UX_RESULT, CONNECTION_UX_RESULT, VISUAL_EVIDENCE, AUDIT_RESULTS, and OPEN_FINDINGS.
- [ ] Verify paths, screenshot count, report links, dirty-worktree preservation, and absence of commit/push/deploy.

