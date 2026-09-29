# EV8 Retrospective Engineering Audit

Date: 2026-09-11  
Audit mode: read-only  
Scope: current EV8 implementation plus its EV9 projections and restart behavior

## Result

`PASS`

Adapter isolation remains intact. Core composes adapters through the normalized registry and capability contract; provider-specific launchers and arguments stay inside their adapters. Codex timeout is now normalized as `DEGRADED`, consistent with the observed-timeout contract, while actual absence remains `UNAVAILABLE` (`EV8-RECON-005 RESOLVED`).

Profile persistence preserves optimistic versions and transactional default replacement. Default removal now fails before mutation, which prevents a project with an existing built-in set from reaching a zero-default state. The immutable configuration copied into Run survives later Profile edits and deletion.

Restart reconciliation is idempotent. It transitions only active orphan Runs, persists a single `INTERRUPTED` RunResult, reports null exit code, empty changed files, only known artifacts, and the observed timestamp duration. Repeated reconciliation does not add a second result or event. Executable checklist restart reconciliation blocks the prior RUNNING item with `APP_RESTARTED_DURING_EXECUTION` and never respawns work.

EV9 projections are project-scoped, bounded and derived from durable repositories. Environment limits recent Runs to 100, associates terminal history with Run ids, joins RunResult and checklist/note provenance, and reports process liveness independently of Run terminal state. Activity target resolution maps Run/Handoff/checklist records to an existing Note node when one exists. Usage aggregates persisted lifecycle state and timestamps and does not infer billing or quality.

The current-round valid performance failures exposed a real margin problem in the composite log interaction (`EV8-RECON-006`). The bounded-log view retained every process card while inserting the log, causing avoidable layout/reflow for the 12-terminal frozen workload. The correction renders the log as the sole Processes body until `Close log`; ownership validation, bounds, bytes, truncation and actions are unchanged. Typecheck/build/native acceptance passed before the post-fix benchmark. The post-fix benchmark passed all six valid segments; log measured 487.1 ms against the unchanged 500 ms limit.

## Verification reviewed

- Red oracles failed for default removal, missing interrupted RunResult, missing EV9 Run projections and Codex timeout classification before correction.
- Green focused correction suite: 5 files / 20 tests PASS.
- Consolidated directed suite: 14 files / 42 tests PASS.
- Integrated real ShellAdapter suite: 2/2 PASS; `node-pty` printed auxiliary `AttachConsole failed` helper messages while the parent test process and both assertions completed PASS. This output is retained and is not treated as product success evidence by itself.
- Typecheck PASS; build PASS; native integration PASS; frozen post-fix benchmark PASS.

## Findings

No open Engineering finding remains. Full quality, smoke and EV1-EV9 regression remain required after this audit before final status.

