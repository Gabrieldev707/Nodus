# EV7 Spec Audit

Date: 2026-09-10  
Mode: read-only audit; no production edits were made while this audit was performed.  
Authority: `MASTER_SPEC.md` Context/Handoff, security and performance contracts; `NODUS_POST_MASTER_EVOLUTION_SPEC.md` sections 6, 11, 29, 30 and 32; EV0 matrix; `EV_GATE7_PLAN.md`; the approved EV7 instruction; current source and deterministic evidence.

## Pre-fix decision

`FAIL — MANDATORY FINDINGS OPEN`

First-class Sources, deterministic compilation, Context Manifest V1, exact historical snapshots, local estimatedTokens wording, contextual UI, Git sources, Diagram V2, web trust boundary, filesystem boundaries, restart and a valid five-segment performance series are implemented and evidenced. No LLM, embedding, vector, semantic-selection or provider dispatch path was added.

## Findings

### EV7-SPEC-001 — HIGH — provenance truth — mandatory

`CreateSourceInput.origin` accepts any caller-provided string. A File can therefore be persisted as origin `external`, or a Web Source as origin `workspace`, while trust and resolution still follow `type`. The immutable manifest would preserve a false origin even though every approved Source type has a deterministic origin class.

Required correction: validate the approved type/origin mapping at the domain boundary and prove invalid provenance is rejected through schema/API paths.

### EV7-SPEC-002 — MEDIUM — explicit acceptance coverage — mandatory

The current suite does not explicitly prove the approved RunResult Source path, aggregate Context size overflow, corrupted Source metadata handling, or Source selection continuity across Session switching. Related mechanisms exist, but the EV7 instruction requires direct tests for these cases.

Required correction: add focused deterministic tests for all four cases without changing frozen limits or reinterpreting prior evidence.

## Conforming evidence

- `quality-2026-09-10T13-22-43.143Z`: typecheck, lint, full suite, build and Electron smoke PASS.
- `benchmark-2026-09-10T13-25-10.940Z`: all five preregistered Window-valid segments PASS with 48 File Sources and a 1.1 MB corpus.
- `native-2026-09-10T13-26-48.122Z`: add/select/remove, Canvas/Handoff drag, redaction, preview/edit/cancel/send, restart, missing live origin and exact historical reopen PASS.

Re-audit is required after both mandatory findings are resolved.

## Re-audit decision

`PASS — ALL MANDATORY FINDINGS RESOLVED`

- `EV7-SPEC-001 RESOLVED`: the domain schema now owns an exhaustive Source type/origin map. False File/Web provenance is rejected before persistence, and the GraphQL create boundary uses that same schema.
- `EV7-SPEC-002 RESOLVED`: focused tests now cover failed `RUN_RESULT`, aggregate context overflow, corrupted persisted metadata and Source selection continuity across two restored work sessions.
- The final deterministic series `EV7-CONTEXT-PERF-V1-2026-09-10T16:58:25.115Z` is PASS with 5/5 Window-valid segments, unchanged workload and thresholds.
- Final native acceptance `native-2026-09-10T13-53-42.159Z` and final quality `quality-2026-09-10T13-51-07.324Z` are PASS.

No frozen requirement was changed. EV7 conforms to the Master Spec, approved post-MASTER Evolution Spec, EV0 matrix and approved EV7 delta.
