# EV9 Engineering Audit

Date: 2026-09-11  
Audit mode: read-only; production was not edited during this audit

## Initial result

`FINDINGS`

The Environment composition is project-scoped, IPC input is schema-validated and sender-validated, actions revalidate ownership and lifecycle, Git inspection uses argument arrays, logs are confined by `realpath`, Usage/Git stale reads retain truthful samples while refreshing in the background, and the renderer does not subscribe the Canvas to Environment data.

The final pre-audit performance series is Window-valid and passes every frozen threshold with zero added Canvas renders. No valid performance regression remains after the measured cold Git/process-sampling correction.

## Findings

### EV9-ENG-001 — MEDIUM — mandatory

`EnvironmentService.snapshot()` requests the complete project Activity history and only then applies `.slice(-1000)`. The UI result is bounded, but database work and memory are not. Add a repository query that orders newest-first and applies a SQL limit, then make Environment depend on that bounded contract. Preserve the existing chronological `listByProject()` API for prior consumers.

### EV9-ENG-002 — MEDIUM — mandatory

Startup reconciliation mutates live Terminal/Browser rows before `attachActivityProjector()`. This creates a split truth between restored process state and the durable event record. Reorder the lifecycle so the projector observes explicit recovery events for exactly the rows changed in that startup. Add an integration test proving one Terminal orphan and one Browser stop are recorded once, while already terminal states do not create duplicate recovery history.

## Reviewed boundaries

- No caller supplies a PID or arbitrary log path through Environment IPC.
- Terminal log reads validate project/session ownership and stay inside the managed log root.
- Browser sessions cannot be interrupted; unsupported actions remain disabled with a reason.
- Invalid/unavailable resource measurements are not converted to zero.
- Activity deep links resolve through current project-owned entities and do not execute or dispatch.

## Re-audit

`PASS`

`EV9-ENG-001 RESOLVED`: `ActivityRepository.listRecentByProject(projectId, limit)` applies `ORDER BY occurred_at DESC, id DESC LIMIT ?` in SQLite. Environment requests exactly 1,000 newest rows and no longer loads or reverses the unbounded project history. The existing chronological repository API remains unchanged for prior GraphQL/tests.

`EV9-ENG-002 RESOLVED`: Core captures the exact live rows, attaches the projector before recovery, updates persistence, and emits one normalized Terminal orphan/Browser stop event for each captured row. The integration test proves both entries and proves a subsequent restart adds none.

Directed persistence/Environment/startup suite: 13/13 PASS. Final Engineering Re-Audit: `PASS`, subject to the complete post-audit validation loop.

## Post-audit performance finding

### EV9-ENG-003 — MEDIUM — mandatory

The fully valid series `benchmark-2026-09-11T05-56-21.819Z` recorded a 266.7 ms Activity frame against the frozen 250 ms maximum. Profiling identified simultaneous DOM creation for all 1,000 loaded Activity entries before category filtering. Keep the 1,000-entry data contract while rendering deterministic 100-entry batches with an explicit `Show more` control, then repeat build, native acceptance, performance and full regression.

### EV9-ENG-004 — MEDIUM — mandatory

Valid series `benchmark-2026-09-11T05-52-35.186Z` and `benchmark-2026-09-11T06-29-28.705Z` failed the 500 ms aggregate Log path. The separate profiler `profile-log-2026-09-11T06-32-37.576Z` measured 224.5 ms while reopening Environment and code review found that resolving 1,000 Activity deep links issued hundreds of per-event SQLite lookups. Replace this N+1 resolution with project-scoped in-memory indices built from one bounded set of repository reads. Preserve identical safe target rules and repeat all affected gates.

## Final re-audit

`PASS`

`EV9-ENG-003 RESOLVED`: Environment keeps all 1,000 bounded Activity records in memory for deterministic filtering but mounts at most 100 at once. `Show more` exposes successive 100-entry batches and category changes reset only the visible window. The final valid Activity segment completed in 215.2 ms with a 16.8 ms maximum frame and zero added Canvas renders.

`EV9-ENG-004 RESOLVED`: deep-link resolution now reads project nodes, terminals, browsers, Runs and Handoffs once, builds in-memory ownership indices, and resolves the 1,000 bounded Activity entries without per-event SQL. The final valid Log segment completed in 449.7 ms, and Overview/Reopen fell to 162.8/203.5 ms. All six segments passed with zero invalid states and zero added Canvas renders.

Final evidence: directed Environment/startup tests 7/7 PASS; quality `quality-2026-09-11T06-41-56.627Z` PASS; native `native-2026-09-11T06-43-52.106Z` PASS; performance `benchmark-2026-09-11T06-40-15.746Z` PASS; regression `regression-2026-09-11T06-44-24.242Z` PASS. Final Engineering Re-Audit: `PASS`.
