# EV9 Spec Audit

Date: 2026-09-11  
Authority: frozen `MASTER_SPEC.md`, approved `NODUS_POST_MASTER_EVOLUTION_SPEC.md`, `EV_GATE0_REQUIREMENTS_MATRIX.md`, `EV_GATE0_AUDIT.md`, `EV_GATE9_PLAN.md`, and the implemented EV9 state  
Audit mode: read-only; production was not edited during this audit

## Initial result

`FINDINGS`

R22 is implemented through a transient project-scoped Environment surface showing the real workspace, platform, shell, read-only Git state, registered adapters and saved execution profiles. R25 is implemented through Nodus-owned Terminal and isolated Browser session history, truthful resource availability, and revalidated actions that accept project/session identity rather than an arbitrary PID. R45 retains deterministic local Usage with project filtering and explicit unavailable semantics. R46 provides concise, durable, filterable Activity with safe links to existing project-owned Canvas entities and keeps terminal output in bounded logs.

The implementation does not start Notifications, Quick Look, Layouts, Permission Center, Recovery/Export, GitHub integration, packaging, or EV10+ behavior. Activity remains project-scoped and is not added as a global sidebar destination.

## Evidence reviewed

- Final pre-audit performance series `EV9-ENVIRONMENT-PERF-V1-2026-09-11T02:30:22.387Z`: six valid segments, all thresholds PASS, zero added Canvas renders.
- Native acceptance `native-2026-09-11T02-24-37.769Z`: Overview, managed processes/log, Activity/filter/deep link, project-filtered Usage, and restart history PASS.
- Quality `quality-2026-09-11T02-20-12.330Z`: typecheck, lint, full suite, build and Electron smoke PASS.
- Domain, persistence, orchestration, Core, trusted IPC, preload and renderer implementation at source fingerprint `ad49400adf18e8a869e724bf3af890c8e8fa63d4751ea5ab3fa9b56d3639a384`.

## Finding

### EV9-SPEC-001 — MEDIUM — mandatory

R25 and R46 require restart truth to remain visible in durable Activity. Startup currently changes persisted live Terminal sessions to `ORPHANED` and live Browser sessions to `STOPPED` before the Activity projector is attached, so those recovery transitions are absent from Activity even though the process list later shows the reconciled state. Capture only the sessions that are live before reconciliation, attach the projector, reconcile them once, and publish the corresponding real transition events without respawning or inventing history.

## Re-audit

`PASS`

`EV9-SPEC-001 RESOLVED`: startup now snapshots only persisted Terminal `STARTING/ACTIVE/IDLE/SUSPENDED/STOPPING` and Browser `CREATED/ACTIVE/IDLE` rows before reconciliation, attaches Activity first, performs the existing state recovery, and publishes the matching provider-neutral transition once. A second restart proves already terminal states produce no duplicate recovery history. No process is respawned and prior Activity is unchanged.

Directed persistence/Environment/startup suite: 13/13 PASS. Full post-audit quality, native acceptance, performance and regression remain required before final EV9 closure.

Final evidence closes that condition: quality `quality-2026-09-11T06-41-56.627Z`, native acceptance `native-2026-09-11T06-43-52.106Z`, the fully valid benchmark `benchmark-2026-09-11T06-40-15.746Z`, and regression `regression-2026-09-11T06-44-24.242Z` all PASS. Final Spec Re-Audit: `PASS`.
