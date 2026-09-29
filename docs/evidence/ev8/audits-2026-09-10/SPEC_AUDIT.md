# EV8 Spec Audit

Date: 2026-09-10  
Authority: frozen `MASTER_SPEC.md`, approved `NODUS_POST_MASTER_EVOLUTION_SPEC.md`, EV0 requirements matrix, EV8 plan, and the implemented EV8 state  
Audit mode: read-only; production was not edited during this audit

## Result

`FINDINGS` (initial)

R39 is satisfied by four registered adapters whose capabilities and availability drive the profile UI; unsupported controls are absent. R40 is satisfied by a persisted, immutable per-Run profile snapshot and the capability/policy intersection. R41 is satisfied by canonical Markdown, deterministic identities, the five explicit states, manual/on-success progression, BLOCKED stop, restart reconciliation, and Run/Handoff lineage.

The implementation preserves Executable Notes as distinct from Nodus Flow. It does not start EV9, the full Permission Center, Notification Center, GitHub integration, packaging, or final polish.

## Evidence reviewed

- `EV8-EXECUTION-PERF-V1-2026-09-10T19:50:45.776Z`: six valid segments, all thresholds PASS.
- `native-2026-09-10T19-49-56.498Z`: explicit Shell profile selection, deterministic DONE/SKIPPED, immutable Handoff/Run, restart restore.
- `quality-2026-09-10T19-47-22.938Z`: typecheck, lint, full suite, build, smoke PASS.
- Domain, orchestration, persistence, adapter, Core, IPC and renderer implementation at the recorded source fingerprint.

## Initial finding

### EV8-SPEC-001 — MEDIUM — mandatory

R42 requires real event delivery rather than declarations alone. `VALIDATION_STARTED`, `VALIDATION_PASSED`, `VALIDATION_FAILED` and `HANDOFF_FAILED` have emitters, but Activity did not subscribe to them. Add provider-neutral projections and directed evidence, without inventing `RUN_WAITING` or permission events for lifecycles that cannot currently expose them.

The full project/user Permission Center remains owned by EV12. EV8 exposes only the safe capability subset and proves that an injected policy ceiling rejects escalation; it does not claim the later Permission Center UI or persistence.

## Re-audit

`FINDINGS` (second review)

`EV8-SPEC-001 RESOLVED`: Activity now persists provider-neutral entries for `VALIDATION_STARTED`, `VALIDATION_PASSED`, `VALIDATION_FAILED` and `HANDOFF_FAILED`, retaining Run/Handoff identity and the explicit failure reason. Directed event/history and Handoff-failure/last-item tests pass 7/7; typecheck and lint pass. `RUN_WAITING` and permission events remain emitted only when an adapter/lifecycle actually produces those states.

### EV8-SPEC-002 — HIGH — mandatory

The checklist Run control dispatched directly from the Note Inspector. That path did compile selected EV7 Sources into an immutable Handoff and preserved provenance, but it did not expose the required item-scoped Handoff Preview before execution. Add an explicit preview and confirmation boundary that freezes the selected Profile and Context Manifest, rejects Note/Profile changes, and cannot be bypassed through IPC.

## Final re-audit

`PASS`

`EV8-SPEC-002 RESOLVED`: Run now creates a scoped, expiring, single-use Handoff Preview before any checklist transition, Handoff creation, terminal/session creation or adapter dispatch. The preview contains the exact checklist instruction, EV7-compiled Sources/Context Manifest, provenance, metrics and a deep-frozen Profile snapshot. Confirmation rejects a missing preview, Note changes, execution-configuration changes and Profile version changes. `ON_SUCCESS` remains an explicit human-selected policy; subsequent items use their own human-written instruction with the same frozen Source snapshot and stop on the first failure. IPC requires the preview id, so the renderer cannot call a direct dispatch route.

Directed preview/state/IPC tests pass 9/9. Native evidence `native-2026-09-11T00-50-42.590Z` shows the complete preview and explicit confirmation before a real Shell Run. Final quality `quality-2026-09-11T00-49-11.824Z` and valid performance `benchmark-2026-09-11T00-51-25.349Z` pass. Final Spec Re-Audit: `PASS`.
