# EV8 Retrospective Spec Audit

Date: 2026-09-11  
Audit mode: read-only  
Authority: frozen `MASTER_SPEC.md`, approved `NODUS_POST_MASTER_EVOLUTION_SPEC.md`, EV0 matrix R39-R46, frozen EV7/EV8/EV9 contracts, current implementation and preserved evidence

## Result

`PASS`

R39 is satisfied by a normalized four-adapter catalog whose real capabilities and availability drive Profile controls. Provider arguments remain encapsulated and the reconciliation found no invented Codex, Claude or Gemini option. `EV8-RECON-001` was closed as INFORMATIONAL / NO DEFECT after code review and a directed argument-order oracle proved that Codex already places its global approval option before `exec`.

R40 is satisfied by project-scoped versioned Profiles, exactly one explicit default, capability and policy intersection, and an immutable per-Run configuration snapshot. `EV8-RECON-002` is resolved: the current default cannot be demoted or deleted before another Profile is atomically selected. Integrated evidence edits and deletes the originating Custom Profile after a successful Run and proves that the stored Run snapshot remains unchanged.

R41 is satisfied by deterministic parsing of human-written Markdown checklist items, stable identity across reorder, inactive history after edit/removal, five legal states, explicit MANUAL/ON_SUCCESS progression, first failure BLOCKED stop, last-item termination and restart blocking without automatic resume. `EV8-RECON-003` is resolved: an orphan active Run now produces exactly one truthful `INTERRUPTED` RunResult with no exit-code or Git-change claim.

R42 is satisfied by emitted and durable provider-neutral Run, Validation, Handoff and Executable Checklist lifecycle events. The integrated success, failed and restart paths prove that Activity can recover these events and navigate to the originating Note.

R45 and R46 remain truthful after the integration correction. Usage reports exact persisted Run lifecycle counts, observed duration and executor history while retaining explicit local-estimate and unavailable semantics. Environment and Background Processes expose bounded project-scoped Run/config/checklist/process lineage. `EV8-RECON-004` is resolved without adding provider billing, AI scoring or future-gate semantics.

The reconciliation does not add Nodus Flow, an AI planner, Notification Center, Permission Center, GitHub integration, packaging, final polish or EV10 work. EV4 certification debt and original Gate 10 PARTIAL remain unchanged.

## Evidence reviewed

- Directed reconciliation: 14 files / 42 tests PASS.
- Integrated ShellAdapter success, failed/BLOCKED and restart/INTERRUPTED flows: 2/2 PASS.
- Native integration: `native-2026-09-11T16-34-11.669Z` PASS with zero page errors.
- Post-fix frozen EV9 performance: `benchmark-2026-09-11T16-35-34.629Z` PASS, 6/6 valid segments.
- Earlier current-round native and performance failures remain preserved and retain their original classifications.

## Findings

No open Spec finding remains. `EV8-RECON-001..006` are accounted for in the reconciliation report; mandatory findings are resolved.

