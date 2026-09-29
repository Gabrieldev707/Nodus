# EV-GATE 3 — Canvas Interaction

Goal: a vertically functional spatial editor preserving EV1/EV2 and visual presence ≠ live process.
Architecture: additive versioned project Canvas document; separate spatial Frames; renderer-local bounded command history; debounced atomic persistence; narrow fixed GraphQL/IPC boundary. Zustand owns structural state; runtime status is a separate per-node subscription. Only the Flow surface subscribes to geometry arrays.
Tech stack: existing React 19 / React Flow 12 / Electron / TypeScript strict / SQLite; direct Zustand dependency compatible with installed React Flow.
Spec: MASTER_SPEC.md baseline; NODUS_POST_MASTER_EVOLUTION_SPEC.md approved delta; EV0 matrix/audit; EV1/EV2 reports; user's EV3 acceptance request dated 2026-09-06.

## Global Constraints

- EV1 and EV2 are frozen PASS. Gate 10 is PARTIAL (GitHub integration, packaging, final polish). Stop before EV4.
- Six NodeTypes only. Frame is spatial only; no implicit execution, permissions, handoff or process lifecycle changes. No silent respawn. Preserve content and historical references.
- One Frame membership per node; Frames cannot contain Frames. All geometry uses world coordinates, making membership removal and frame movement deterministic.
- Removing visual nodes is reversible without deleting persisted node rows. Stop is explicit, project-scoped and ownership-checked; Undo restores only visual presence.
- No full Connection Inspector, Handoff Preview, Diagram whiteboard, Sources, Focus, Quick Look, Layouts or Nodus Flow.
- Existing private user data/app processes must not be inspected or disrupted. Synthetic isolated local fixtures only. No credentialed/remote provider operations.
- Evidence must distinguish tests, rendered native proof, benchmark and limitations. No invented performance PASS.

## Task 1: Structural domain, persistence and transport

Brief: `docs/evolution/EV_GATE3_CORE_BRIEF.md`. Implement additive validated document storage, optimistic atomic commits, runtime-only snapshots and explicit guarded node stop. Preserve legacy Canvas service/API. Cover migrations, reload, geometry limits, cross-project access, frame membership, reversible visual deletion and runtime continuity with RED/GREEN tests. Files: domain/canvas-structure.ts, persistence/canvas-structure-repository.ts + additive migration, orchestration/canvas-structure-service.ts, Core composition, GraphQL and fixed Electron IPC/preload/env declarations. Do not edit renderer implementation.

## Task 2: Structural store and interaction

TDD pure structural commands before UI wiring. Add granular Zustand selectors, per-node runtime store, bounded undo/redo; node create/remove/move/resize and Frame create/name/move/resize/membership/remove. Align/distribute, snap guides and persistent selected IDs. Atomic autosave must drain on CtrlS/session switch/close; failures retain local work and surface errors. Add View/Edit, centered six-type toolbar, selection/rectangle/pan/zoom/fit, optional minimap and project Canvas settings using EV1 primitives. Extend central Command Registry for contextual shortcuts and shift modifiers; never consume text/terminal undo.

## Task 3: Native behavior, render isolation and benchmark

Extend isolated Electron harness, not user profile. Verify 3 themes × 3 densities, modes, rail/narrow, keyboard/mouse/wheel, focus/reduced motion, all structure/history actions and reload. Record screenshots. Benchmark normal, 100 complex nodes/200 edges and 300+ stress; real RAF frame metrics, pan/zoom/drag, selection, fit, frames, creation/deletion, memory where available. Record hardware/viewport/DPR and renderer counters proving runtime/Usage isolation. Fix measured regressions rather than weaken acceptance.

## Task 4: Closure

Run typecheck, lint, entire test suite (139 previous tests retained), build, Electron smoke and final native/performance scripts. Independent scoped review of changes using pre-EV3 file baseline (unborn repository). Update report, evidence integrity and ledger. PASS only after real evidence; STOP before EV4.

## Preflight shared-interface review

| Tasks | Producer → consumer | Resolution |
|---|---|---|
| 1 → 2 | CanvasDocument / commit / runtime / stop IPC | Exact public contract in Core brief; one owner per boundary file. |
| 2 → 3 | Store, controls and native selectors | Harness drives shipped UI, no synthetic FPS assertions. |
| 1 → 3 | Additive migration / runtime fixtures | Isolated databases, no user profile or external provider access. |
| 1–4 | Existing specs and EV1/EV2 | Preserve historical files and baseline hashes; reports state only observed evidence. |
| 1 | Domain vs persistence | World geometry; no frame nesting; atomic document+node writes; no hard deletes. |
| 2 | History vs runtime | Undo only structure; runtime status stored separately. |
| 3 | Benchmark vs acceptance | Real hardware metrics and render counts, not test timestamps as FPS. |
| 4 | Gate status vs scope | No EV4 and no Gate10 closure. |

## Progress

- [x] Pre-EV3 backup and 139-test baseline
- [x] Task 1 — implementation/regression verified; see final report
- [x] Task 2 — implementation/native interactions verified; see final report
- [x] Task 3 — final native/runtime regression PASS; five full normal-build performance runs PASS, stress pan min53.73/median54.86/max56.05fps. Historical19.62FAIL preserved, temporal cause unresolved.
- [x] Task 4 — five-run verification, independent review, evidence/integrity and formal PASS recorded 2026-09-08. No new optimization retained; STOP, EV4 not started.
