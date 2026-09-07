# Nodus Gate 3 Handoff, Context, and Run Implementation Plan

**Goal:** Prove the deterministic product core by transporting an explicit immutable Handoff into an existing Shell session, observing completion, collecting Git state, persisting a RunResult, projecting Activity, notifying noncritically, and retaining history across restart.

**Architecture:** `@nodus/orchestration` owns pure context compilation plus Handoff/Run services over injected repositories, Event Bus, ShellAdapter, Git observer, artifact store, and notification port. Core supplies concrete local adapters; GraphQL stays thin and in-process.

**Constraints:** Context selection is explicit and deterministic. No internal LLM, semantic selection, coding-provider parsing, hidden shell execution, fake completion inference, or provider authentication.

## Tasks

- [x] Write RED tests for deterministic ordering, byte/character/token estimates, explicit inclusion, stable serialization, and immutable snapshots.
- [x] Implement ContextService and filesystem-boundary-safe artifact layout.
- [x] Add Handoff, context-item, Run, RunResult, and history repositories.
- [x] Write RED service tests for Handoff creation and one Shell Run lifecycle including failure and noncritical notification error.
- [x] Implement HandoffService, RunService, explicit Run state ownership, sentinel-based Shell completion, and disk artifacts.
- [x] Add deterministic Git post-run status/diff observation and changed-file provenance.
- [x] Extend Activity and GraphQL for Handoff/Run/RunResult/history operations.
- [x] Compose services in Core and inject native Electron notifications at the privileged main boundary.
- [x] Run complete quality gates and a real Handoff-to-shell acceptance roundtrip; update the ledger only on real PASS.
