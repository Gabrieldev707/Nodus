# EV-GATE 9 — Environment / Processes / Activity / Usage plan

Date: 2026-09-10  
Authority: frozen Master Spec + approved post-MASTER Evolution Spec + EV0 matrix + explicit continuation after EV8

## Gate boundary

EV9 completes truthful project environment, managed-process, durable Activity and local Usage surfaces. It preserves the existing project-scoped ProcessManager, RunService, BrowserService, EventBus, ActivityRepository and UsageService ownership. It does not add Nodus Flow, notifications, layouts, Quick Look, full Permissions/Recovery/Export, GitHub integration, packaging or EV10+ behavior.

## Requirements mapping

- R22: transient Environment / Project Info exposes workspace path, platform, Git availability/root/branch/revision/change count, execution adapter availability and saved project profiles.
- R25: Background Processes shows only Nodus-owned Terminal/Browser sessions, ownership, truthful state, duration and sampled resources. Supported actions are Open Terminal, Interrupt, Stop and View Log. Unsupported actions are absent or disabled with an explicit reason.
- R45: Usage keeps real PID/runtime/RAM/CPU/observed peak and deterministic context counts. Unavailable remains unavailable; estimates remain labeled estimates and never imply provider billing or AI scoring.
- R46: project Activity is concise durable history with deterministic filters and safe entity navigation. It is a history surface, not raw terminal output.
- R21/R42: surfaces are project-scoped, transient and driven by the existing lifecycle event projection. Illegal lifecycle transitions stay rejected by the owning services.

## Architecture and safety

1. `EnvironmentService` composes read-only project facts from ProjectRepository, GitService, ExecutionProfileService, adapter registry, Terminal/Browser repositories and UsageService. It never enumerates unrelated OS processes and never mutates Git.
2. Git observation uses argument-array `execFile`, bounded output and no shell. Git absence/non-repository/errors become truthful unavailable states.
3. `ProcessCenterService` accepts project/session identity, revalidates ownership and state on every action, and delegates Terminal interruption/stop to ProcessManager and Browser stop to BrowserService. It never accepts arbitrary PID operations.
4. `View Log` returns a bounded, UTF-8-safe tail only for the repository-owned terminal log path after session/project validation. It does not expose arbitrary file reads or paths from renderer input.
5. Activity queries are project-scoped, bounded and newest-first at the UI boundary while persistence remains append-only chronological history. Type/entity filters are deterministic. Deep links only select existing project-owned Canvas entities; historical or unavailable targets remain visibly historical and never create/execute anything.
6. Usage polling stays outside Canvas state. Opening or refreshing Environment, Processes, Activity or Usage must add zero Canvas-wide renders.
7. No state is labeled `SUSPENDED` unless ProcessManager can prove actual suspension. The current runtime has no suspension capability, so EV9 exposes no suspend/resume action.

## Expected implementation delta

- domain contracts for Environment snapshot, managed-process action/log result and bounded Activity query;
- GitService project facts and Core composition/action service;
- trusted, schema-validated Environment IPC with no PID/path input;
- project header Environment entry, modal/drawer with Overview, Processes and Activity tabs, filters, states, responsive layout and focus return;
- project-filtered Usage entry plus truthful unavailable/estimate language;
- unit, Core, IPC and renderer-contract tests before implementation.

## Pre-registered performance contract

Identifier: `EV9-ENVIRONMENT-PERF-V1`  
Harness: `EV9-ENVIRONMENT-HARNESS-V1`  
Validity: `WINDOW_VALIDITY_CONTRACT_V2`  
Experimental flags: none  
Automatic retry/replacement: none

Frozen workload:

- 3 projects;
- current project in a Git worktree with 120 changed-path records represented by a deterministic fixture;
- 4 execution adapters and 40 project profiles;
- 24 managed-session records (12 Terminal, 12 Browser) spanning live and historical truthful states, with metrics available and unavailable;
- 1,000 durable Activity entries across lifecycle categories;
- existing EV8 Canvas fixture remains mounted behind the transient surface.

Fixed segment order and thresholds:

| Segment | Threshold |
|---|---:|
| Environment snapshot and Overview render | ≤ 1,000 ms |
| Processes projection, filter and action-state render | ≤ 1,000 ms |
| Activity load, category filter and entity navigation | ≤ 1,500 ms |
| Usage project filter and refresh | ≤ 1,000 ms |
| Bounded terminal log tail | ≤ 500 ms |
| Close/reopen environment surface | ≤ 750 ms |
| maximum event-loop stall, every segment | ≤ 250 ms |
| Canvas-wide renders added, every segment | 0 |

The exact order is Overview → Processes → Activity → Usage → Log → Reopen. Any Window Validity Contract failure makes the whole series INVALID. Any valid threshold, ownership, action, truthfulness, bounded-output or zero-Canvas-render miss is `PERFORMANCE_FAIL`. No run is discarded, replaced or selectively repeated.

## Gate order and closure

Implementation must pass typecheck, lint, full unit/integration suite, build, Electron smoke and the complete deterministic performance series before Spec Audit, Engineering Audit and UX Audit. Auditors do not edit production. Mandatory findings are corrected and targeted re-audited; any performance-relevant correction reruns the benchmark. Final regression covers EV1–EV8 plus EV9 functional acceptance, followed by source/operational parity, integrity manifest, report and ledger decision.

EV9 can PASS only with all required evidence green. Preserve EV1–EV3 and EV5–EV8 PASS; EV4 FAIL/PENDING with `EV4-PERF-001` OPEN and `EV4-SEQUENCE-WAIVER-001` ACTIVE; EV3 19.62 fps `UNPROVEN`; EV4 6.38/51.21 fps INVALID; EV14 final-code EV4 certification and integral multi-run 320/640 debt; original Gate 10 PARTIAL.
