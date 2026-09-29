# EV-GATE 8 — Retrospective Reconciliation

Date opened: 2026-09-11  
Authority: frozen `MASTER_SPEC.md`, approved `NODUS_POST_MASTER_EVOLUTION_SPEC.md`, EV0 requirements matrix, frozen prior contracts and current repository state  
Checkpoint status: **CLOSED — PASS**  
EV9 status: **PASS after semantic integration correction and revalidation**  
EV10 authorization: **YES, but EV10 has not started**

The original EV8 report, integrity manifest, evidence, findings and re-audits remain immutable historical evidence. This reconciliation independently verifies the present implementation and the changes EV9 made around it. It does not reinterpret or delete earlier attempts.

## Scope

- Dynamic adapter capability and availability truth for Shell, Codex, Claude Code and Gemini CLI.
- Provider-specific argument isolation and absence of invented unsupported controls.
- Execution Profile create/edit/delete/default behavior and immutable per-Run configuration after later Profile mutation or deletion.
- Deterministic executable Markdown parsing, stable identities, legal states, manual/on-success progression, last-item behavior, BLOCKED stop and restart reconciliation without automatic resume.
- Provider-neutral lifecycle events and the effective permission intersection of Profile request, adapter capability and Nodus policy.
- Deterministic EV7→EV8→EV9 integration through Context Manifest, immutable Handoff, Profile snapshot, Run, RunResult, Activity, process truth and Usage, including a failed or blocked variant.

## Historical boundaries preserved

- EV1–EV3 PASS.
- EV4 FAIL / PENDING CERTIFICATION; `EV4-PERF-001` OPEN; `EV4-SEQUENCE-WAIVER-001` ACTIVE.
- EV5–EV7 PASS.
- EV8 and EV9 were reopened only for this reconciliation and are restored to PASS by the current evidence.
- EV3 19.62 fps remains unexplained with causality `UNPROVEN`.
- EV4 6.38 fps and 51.21 fps remain INVALID MEASUREMENTS.
- EV14 still requires the final-code EV4 Performance Contract and an integral valid multi-run 320 nodes / 640 connections series before final product PASS.
- Original Gate 10 remains PARTIAL. EV10 has not started.

## Findings

### EV8-RECON-001 — INFORMATIONAL — closed / no defect

The audit initially suspected that Codex placed the global `--ask-for-approval` option after `exec`, because that manual CLI form is rejected by Codex 0.154.0. Direct code review and the new order oracle prove that Nodus already places this option before `exec`, which is the supported global position. No production change is required; the stronger test is retained.

### EV8-RECON-002 — MAJOR — mandatory

A Custom Profile marked as project default can be demoted or deleted without first selecting a replacement. The subsequent seed path does not repair an existing built-in set, leaving the project without the required explicit default. Reject default removal until another Profile has been atomically promoted.

### EV8-RECON-003 — MAJOR — mandatory

Restart reconciliation transitions an orphaned active Run to `INTERRUPTED` and emits the correct provider-neutral event, but does not persist the corresponding `RunResult`, even though the domain explicitly supports `INTERRUPTED` results. This breaks deterministic reconstruction for the disappearance-during-RUNNING path. Reconciliation must create exactly one truthful interrupted result without claiming exit code, Git changes or successful completion.

### EV8-RECON-004 — MAJOR — mandatory

EV9 currently exposes Profiles, session/process history, generic Activity and context Usage, but it does not project the EV8 Run/config snapshot/checklist lineage. Executable checklist, Handoff and Run Activity cannot navigate back to the originating Note; Background Processes cannot identify associated Runs; Environment has no immutable Run summary; Usage has no exact Run counts/duration. Add bounded project-scoped projections from existing durable entities without changing their history or inventing provider metrics.

### EV8-RECON-005 — MINOR — mandatory

Claude/Gemini availability maps an observed detector timeout to `DEGRADED`, while Codex maps every detector failure to `UNAVAILABLE`. Align Codex timeout classification with the normalized availability contract while preserving actual absence as `UNAVAILABLE`.

### EV8-RECON-006 — MAJOR — mandatory

Two current-round Window-valid EV9 benchmark executions exceeded the frozen 500 ms composite log threshold at 529.9 ms and 578.5 ms. Profiling showed warm Environment snapshots at 11.6–19.5 ms and localized the remaining margin to the UI navigation/log layout sequence. The Processes tab retained and reflowed all process cards while inserting the bounded log. Render the log as the sole Processes body until explicit close, without changing log bounds, workload or thresholds.

## Validation

### EV8 RETROSPECTIVE STATUS

`PASS — CLOSED AFTER RECONCILIATION`

The original EV8 PASS evidence remains historical. This checkpoint independently reopened EV8, reproduced missing contracts with failing tests, corrected them and revalidated the current implementation.

### EV8 IMPLEMENTATION VERIFIED

`YES`

Verified adapter capabilities and statuses, provider argument isolation, Profile CRUD/default rules, immutable Run snapshots, deterministic executable Markdown identity/state/progression, restart behavior, provider-neutral events, permission intersection and full EV7 Context Manifest → Handoff → Profile snapshot → Run → RunResult lineage.

### EV8 FINDINGS

- `EV8-RECON-001` INFORMATIONAL / NO DEFECT — CLOSED.
- `EV8-RECON-002` MAJOR — RESOLVED.
- `EV8-RECON-003` MAJOR — RESOLVED.
- `EV8-RECON-004` MAJOR — RESOLVED.
- `EV8-RECON-005` MINOR — RESOLVED.
- `EV8-RECON-006` MAJOR — RESOLVED.

### EV8 FIXES

- Prevented demotion or deletion of the current default Profile until another default is selected.
- Persisted one truthful idempotent `INTERRUPTED` RunResult during orphan Run reconciliation.
- Normalized an observed Codex detector timeout as `DEGRADED`.
- Added bounded Run/config/checklist/result lineage to Environment, process Run associations, Note-target Activity navigation and exact Usage Run aggregates.
- Added real integrated success, failed/BLOCKED and restart/INTERRUPTED tests using ShellAdapter.
- Changed the bounded-log presentation to avoid retaining and reflowing the process-card list while the log is open.

### EV8 RE-AUDIT

`SPEC PASS / ENGINEERING PASS / UX PASS`

Separate read-only records are stored under `docs/evidence/ev8/reconciliation-2026-09-11T14-48-46.830Z/`.

### EV8→EV9 INTEGRATION STATUS

`PASS`

EV9 now projects EV8 lifecycle, immutable executor/Profile configuration, RunResult, process liveness, duration and Note provenance in Environment, Background Processes, Activity and Usage.

### INTEGRATION FINDINGS

`EV8-RECON-004` exposed the semantic EV9 projection gap. `EV8-RECON-006` exposed insufficient performance margin in the composite log path. Both are resolved. EV9 was reopened because its semantics depended on incomplete EV8 integration; no unrelated EV9 requirement was changed.

### INTEGRATION FIXES

Environment exposes up to 100 recent project Runs with exact durable lineage; process entries list associated Run ids; Activity resolves Run/Handoff/checklist events to the source Note; Usage reports exact Run lifecycle totals and observed duration; focused log rendering restores the frozen performance margin.

### TESTS

`PASS — 80 files / 258 active tests; 3 opt-in files/tests skipped.` Directed reconciliation: 14 files / 42 tests PASS. Integrated EV7→EV8→EV9: 2/2 PASS.

### TYPECHECK

`PASS`

### LINT

`PASS`

### BUILD

`PASS`, including Electron main, CommonJS preload, renderer and CSP artifact verification.

### ELECTRON SMOKE

`PASS`

### INTEGRATED FLOW

`PASS`: Shell success reached DONE/COMPLETED, Shell exit 7 reached BLOCKED/FAILED, immutable Handoff/Profile/Run snapshots survived later source/Profile mutation and deletion, and restart produced ORPHANED/INTERRUPTED/BLOCKED state with exactly one RunResult and no respawn.

### REGRESSION

`PASS`: EV1, EV2, EV3, EV4 Inspector, EV4 Connections, EV5, EV6, EV7, EV8 and EV9 native harnesses all passed in `regression-2026-09-11T16-45-43.451Z`.

### Performance evidence

The valid `529.9 ms` and `578.5 ms` log failures remain preserved as current-round performance failures before `EV8-RECON-006` was corrected. The post-fix frozen benchmark `benchmark-2026-09-11T16-35-34.629Z` passed 6/6 valid segments: overview 259.7 ms, processes 132.0 ms, activity 254.3 ms, usage 145.1 ms, log 487.1 ms and reopen 208.2 ms, with zero added Canvas renders and no experimental flags. Current performance regression: `NO — CONFIRMED ISSUE RESOLVED`.

### Integrity and parity

`PASS`: source and operational copy contain the same 288 scoped implementation/configuration files, with zero missing, zero extra and zero SHA-256 mismatch. Aggregate SHA-256: `eb6a14783a3f15ceb19080cf6f07e41607b66021c71a57ac0890ab07f3ce056a`. Documentation, evidence, dependencies and generated build files are outside this parity hash and are recorded separately. The current reconciliation evidence set contains 128 files. Manifest: `docs/evolution/EV_GATE8_RECONCILIATION_INTEGRITY.json`.

## Decision

### EV8 FINAL STATUS

`PASS`

### EV9 FINAL STATUS

`PASS`

### EV10 AUTHORIZATION

`YES — AUTHORIZED FOR A FUTURE TURN, NOT STARTED.` This checkpoint stops before EV10 as ordered.

EV1–EV3 and EV5–EV7 remain frozen PASS. EV4 remains FAIL / PENDING CERTIFICATION with `EV4-PERF-001` OPEN and `EV4-SEQUENCE-WAIVER-001` ACTIVE. The EV3 19.62 fps anomaly remains unexplained with causality `UNPROVEN`; EV4 6.38/51.21 fps remain INVALID MEASUREMENTS. EV14 must still repeat the complete final-code EV4 Performance Contract, require an integral valid multi-run 320/640 series and close both EV4 debts. Original Gate 10 remains PARTIAL.
