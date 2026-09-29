# EV8 Engineering Audit

Date: 2026-09-10  
Audit mode: read-only; production was not edited during this audit

## Initial result

`FINDINGS`

### EV8-ENG-001 — MEDIUM — mandatory

Requirement: adapter details stay inside adapters and Core consumes a normalized contract.

Core still branches on literal executor ids for the current permission ceiling and for interactive versus batch terminal-session lifecycle. The behavior is correct in the validated paths, but adding another adapter would require provider-aware Core edits. Replace these branches with the normalized adapter registry and capability fields. Keep composition of concrete adapters at the application boundary.

### EV8-ENG-002 — LOW — mandatory evidence gap

Requirement: capability and availability detection is cached and explicitly invalidatable.

The cache and invalidation method exist, but the directed tests prove installed/absent detection without proving one detection per cache epoch. Add a deterministic call-count test that verifies cache reuse and a fresh detection after invalidation.

### EV8-ENG-003 — MEDIUM — mandatory

Requirement: installed/absent/degraded adapter status must be truthful and provider details must stay in adapters.

Live discovery found Claude Code 2.1.233 and Gemini CLI 0.47.0 installed, while the application reported both `UNAVAILABLE`. The shared Windows launcher used PowerShell `.ps1` shims; when captured through Node child-process pipes these shims exceeded the timeout, and every detection exception was classified as absence. Give Claude/Gemini their direct provider-specific launchers, allow the observed Gemini startup latency, and classify an actual timeout as `DEGRADED` rather than absent.

## Reviewed risks already resolved before audit

- Default-profile replacement is one SQLite transaction and stale optimistic edits do not clear the active default.
- Drizzle and SQL migration both declare Note foreign keys for executable config/items.
- Provider adapters do not advertise resume because the Nodus adapter API does not implement it.
- Run creation emits `VALIDATION_STARTED`; completion emits PASSED/FAILED.
- Shell and provider-managed sessions receive explicit cleanup on exceptional execution paths.
- Markdown reconciliation cannot bypass the checklist transition table.

## Re-audit

`PASS`

`EV8-ENG-001 RESOLVED`: the registry now supplies the current safe policy ceiling generically from adapter capabilities, checklist execution chooses the interactive or managed session lifecycle from `supportsInteractiveInput`, and reconciliation checks all registered Run services. Provider ids remain only in composition/wiring and provider adapters.

`EV8-ENG-002 RESOLVED`: a directed test proves two catalog reads perform one detection, explicit invalidation starts a new epoch, and the next read performs exactly one new detection.

`EV8-ENG-003 RESOLVED`: Claude uses its installed native executable and Gemini uses the installed Node entrypoint directly, both resolved inside their provider adapters. Detection allows the measured Gemini startup latency and maps a killed timeout to `DEGRADED`. Live recheck reports Codex 0.154.0, Claude Code 2.1.233 and Gemini CLI 0.47.0 as `AVAILABLE`; the directed available/absent/degraded test passes.

Directed re-audit validation: ENG-001/002 suite 12/12 PASS; ENG-003 suite 3/3 PASS; typecheck PASS; lint PASS. Final Engineering Re-Audit: `PASS`. Because the corrections affect runtime discovery/execution, full quality, native acceptance, the pre-registered performance benchmark and EV1–EV7 regression must be repeated before final PASS.

## Final preview-boundary review

### EV8-ENG-004 — LOW — mandatory

The new item-scoped preview retained the exact Profile snapshot, but the service returned that same object reference to in-process callers without runtime freezing. Deep-freeze the stored Profile/capability snapshot so every caller observes the same immutable configuration contract that IPC structured cloning already provided to the renderer.

`EV8-ENG-004 RESOLVED`: Core recursively freezes the exact per-preview Profile and capability snapshot before retaining or returning it. The directed test asserts both levels are frozen and also proves missing/stale confirmations fail before state transition or adapter invocation.

Final directed preview/state/IPC suite: 9/9 PASS. Final quality evidence `quality-2026-09-11T00-49-11.824Z` passes typecheck, lint, 243 tests, build and smoke. Final valid performance evidence `benchmark-2026-09-11T00-51-25.349Z` passes all six segments. Final Engineering Re-Audit: `PASS`.
