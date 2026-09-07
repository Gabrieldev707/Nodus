# Gate 7 Files, Notes, and Diagram Implementation Plan

**Goal:** Deliver practical, persisted Files/Notes/Diagram surfaces and deterministic Handoff inclusion without widening Canvas ownership.

**Architecture:** Domain schemas and SQLite repositories own durable state; a renderer-independent ContextSurfaceService enforces workspace and project boundaries and exports existing `ContextSelection` contracts; GraphQL/narrow IPC expose commands; a contextual inspector augments the Canvas.

**Spec:** `docs/superpowers/specs/2026-09-04-gate-7-context-surfaces-design.md`

### Task 1: Domain and persistence

- [x] Write failing schemas/tests for file selections, Markdown updates/checklist toggles, and bounded structured diagrams.
- [x] Add versioned Gate 7 migration plus repositories for selections, Notes, and Diagrams.
- [x] Prove project/node isolation, deterministic ordering, optimistic Note/Diagram versions, and restart persistence.

### Task 2: Core context services

- [x] Write failing service tests using real temporary workspaces and Git repositories.
- [x] Implement safe workspace tree/status projection, explicit file selection, Note/checklist commands, Diagram commands/export, and deterministic context selections.
- [x] Prove traversal and symlink escape rejection and immutable Handoff inclusion.

### Task 3: GraphQL and hardened Electron bridge

- [x] Add validated project-scoped GraphQL operations and focused tests.
- [x] Add narrow allowlisted IPC/preload operations with sender validation and focused tests.
- [x] Compose services in Core without giving the renderer filesystem/database authority.

### Task 4: Canvas inspectors and acceptance

- [x] Add Files, Note, and Diagram inspectors under the frozen Pure Light/Pure Dark identity.
- [x] Add renderer model/component tests and an Electron-capable Gate 7 acceptance using real Core data.
- [x] Run typecheck, lint, full tests, migrations, build, smoke, rendered review, and update the ledger only on real PASS.
