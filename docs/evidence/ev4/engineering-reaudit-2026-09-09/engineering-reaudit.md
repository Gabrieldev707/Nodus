# EV-GATE 4 — Engineering Re-Audit

Date: 2026-09-09  
Mode: read-only audit  
Decision: **PASS**

No production file was edited during this audit. The audit compared the current post-fix implementation and tests against `MASTER_SPEC.md`, `NODUS_POST_MASTER_EVOLUTION_SPEC.md`, `docs/evolution/EV_GATE0_REQUIREMENTS_MATRIX.md`, and the original findings in `docs/evidence/ev4/audits-2026-09-09-controlled-series/engineering-audit.md`.

## EV4-ENG-001

**RESOLVED.** `ContextHandoffService.confirm` passes the validated `connectionId` to `HandoffService`. The Handoff is created as `READY`, and the repository persists the Handoff, context items, and Connection `lastHandoffId/state=HANDOFF` in one SQLite transaction. A missing Connection throws inside that transaction and rolls all Handoff writes back.

Evidence:

- `packages/orchestration/src/context-handoff-service.ts`
- `packages/orchestration/src/handoff-service.ts`
- `packages/persistence/src/repositories.ts`
- `packages/core/src/ev4-connections.test.ts`
- `apps/desktop/scripts/connections-ev4.mjs`

The tests cover immediate projection, restart persistence, exact preview bytes, no implicit Run, and rollback without an orphan Handoff.

## EV4-ENG-002

**RESOLVED.** Handoff destinations are derived from the current editor nodes and semantic edges. The derivation enforces direction, HANDOFF capability, and explicit context policy. `ContextHandoff` reacts to the derived destination list, so a Connection created while the Inspector is open becomes available without remounting.

Evidence:

- `apps/desktop/src/canvas/CanvasInspector.tsx`
- `apps/desktop/src/canvas/connection-actions.ts`
- `apps/desktop/src/context/ContextHandoff.tsx`
- `apps/desktop/src/canvas/connection-actions.test.ts`
- `apps/desktop/scripts/connections-ev4.mjs`

The unit test reproduces the original cause by adding an edge to the live editor and immediately deriving its destination. The Electron test covers Connection creation through the Inspector followed by immediate Handoff Preview.

## Architecture and regression assessment

- Core and persistence remain authoritative for Connection lifecycle.
- Renderer state is a projection of the Connection returned by the Core.
- Handoff preview remains immutable, expiry-aware, single-use, and explicitly confirmed.
- Confirmation does not dispatch a Run.
- No superficial workaround was found.
- No requirement or covered UX behavior changed, so the existing Spec Audit and UX Audit do not need to be reopened.

## Decision

Engineering Re-Audit: **PASS**  
`EV4-ENG-001`: **RESOLVED**  
`EV4-ENG-002`: **RESOLVED**
