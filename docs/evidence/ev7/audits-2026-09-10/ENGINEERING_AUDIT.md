# EV7 Engineering Audit

Date: 2026-09-10  
Mode: read-only audit; no production edits were made while this audit was performed.  
Authority: Master Spec, post-MASTER Evolution Spec, EV0 security/persistence/performance requirements, `EV_GATE7_PLAN.md`, current source, tests and recorded runtime evidence.

## Pre-fix decision

`FAIL — MANDATORY FINDINGS OPEN`

The implementation uses a versioned migration, project-scoped repositories, sender-validated IPC, schema-validated GraphQL, realpath boundary checks, UTF-8 validation, hash-checked artifacts, deterministic Git capture, immutable Handoff storage, explicit exclusion codes and disk-backed large content. The final deterministic performance series shows no event-loop stall above 250 ms and no Canvas-wide rerender regression.

## Findings

### EV7-ENG-001 — HIGH — metadata trust/storage boundary — mandatory

Source metadata is an unbounded `Record<string, unknown>` and is persisted verbatim. It can bypass the large-payload disk boundary and can persist common secret forms even though content follows the conservative redaction pipeline.

Required correction: bound serialized metadata, reject unsupported/non-JSON values, conservatively redact string leaves before persistence, and add size/redaction/corruption tests.

### EV7-ENG-002 — MEDIUM — artifact lifecycle atomicity — mandatory

Large captured Source payloads are written before the repository insert. A duplicate or failed insert can leave an orphan artifact; explicit Source removal also leaves its private payload artifact behind.

Required correction: preflight duplicate identity, clean up a newly written artifact if insertion fails, and remove the Source-owned payload artifact after a successful Source deletion. Historical Handoff artifacts must remain untouched.

### EV7-ENG-003 — MEDIUM — deterministic membership — mandatory

`compileSources.sourceIds` accepts duplicate IDs. The compiler then emits the same Source more than once with different ordinals, inflating metrics and manifest membership despite stable Source identity.

Required correction: reject duplicate IDs at the shared schema boundary and cover IPC/GraphQL/service behavior.

## Non-blocking observations

- Folder Sources compile a deterministic bounded directory listing rather than recursive file contents. This is truthful in current provenance and does not imply semantic selection.
- Exact historical content is transferred into the renderer only when the user opens that Handoff; individual large item text remains outside the DOM until explicitly selected.

Re-audit is required after all mandatory findings are corrected.

## Re-audit decision

`PASS — ALL MANDATORY FINDINGS RESOLVED`

- `EV7-ENG-001 RESOLVED`: Source metadata is JSON-only, limited to 64 KiB at the shared domain boundary and recursively redacted before persistence. Tests prove undefined rejection, oversize rejection, nested secret removal and fail-closed behavior for corrupted database metadata.
- `EV7-ENG-002 RESOLVED`: duplicate identity is checked before payload creation; insert failure cleans the newly created Source artifact; successful Source removal deletes its private payload directory while the independent immutable Handoff artifact remains readable and hash-checked.
- `EV7-ENG-003 RESOLVED`: duplicate Source IDs are rejected by the shared compilation schema, GraphQL boundary and service invariant. IPC already parses the shared schema. Focused domain/core/GraphQL validation passes 13/13.
- Full quality passes 69 test files and 222 active tests, plus typecheck, lint, build and Electron smoke. Final regression `regression-2026-09-10T17-09-31.455Z` passes EV1–EV6.

No blocking or major findings remain open.
