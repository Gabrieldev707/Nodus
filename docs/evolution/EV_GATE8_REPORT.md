# EV-GATE 8 — Execution Profiles & Executable Notes

Date: 2026-09-10  
Authority: frozen `MASTER_SPEC.md`, approved post-MASTER Evolution Spec, EV0 requirements matrix, frozen EV8 plan and current repository state  
Decision: **PASS**  
Next gate: **EV9 NOT STARTED**

EV1–EV3 and EV5–EV7 remain frozen PASS. EV4 remains **FAIL / PENDING CERTIFICATION**; `EV4-PERF-001` is OPEN and `EV4-SEQUENCE-WAIVER-001` is ACTIVE. This EV8 decision does not certify EV4 performance or alter any earlier gate.

## IMPLEMENTED

- Four provider-neutral Execution Adapters: Shell, Codex, Claude Code and Gemini CLI.
- Human-created, versioned Execution Profiles plus seeded Quick, Deep Work and Review profiles.
- Immutable Profile/capability snapshot on every Run.
- Optional executable interpretation of persisted Markdown checklist items inside the existing Note node.
- Deterministic checklist identity, state transitions, manual progression, explicit on-success progression and first-failure stop.
- Item-scoped Handoff Preview and explicit confirmation before checklist execution.
- Immutable EV7 Source/Context Manifest integration with provenance and exact Run/Handoff lineage.
- Provider-neutral checklist, validation and Handoff-failure Activity projections.

No Task, Workflow, Checklist or Planner node was added. EV9 Nodus Flow, the EV12 Permission Center, GitHub integration, packaging and final polish were not started.

## EXECUTION ADAPTER CAPABILITIES

| Adapter | Model | Reasoning | Sandbox | Permission | Interactive | Resume |
| --- | --- | --- | --- | --- | --- | --- |
| Shell | unsupported | unsupported | unsupported | unsupported | yes | no |
| Codex | explicit provider id | provider default | `read-only`, `workspace-write` | `deny`, `ask` | no | no |
| Claude Code | explicit provider id | `low` through `max` | unsupported in this adapter | unsupported in this adapter | no | no |
| Gemini CLI | explicit provider id | unsupported | `sandbox` | `default`, `auto_edit`, `plan` | no | no |

Unsupported controls are absent. Resume is not advertised because the Nodus adapter API does not implement it. Final live discovery reported Shell, Codex 0.154.0, Claude Code 2.1.233 and Gemini CLI 0.47.0 as AVAILABLE; timeout is classified DEGRADED rather than absent.

## EXECUTION PROFILES

Profiles are project-scoped, optimistic-versioned and explicitly selected by the user. Default replacement is atomic. Built-ins cannot be deleted; custom profiles can be created, edited and deleted. Provider arguments remain inside adapters. Core consumes the normalized capability contract and rejects unsupported model/reasoning/sandbox/permission selections.

## RUN SNAPSHOT

Every Run persists the exact Profile id/version, executor, adapter version, model, reasoning, sandbox, permission and capabilities captured before dispatch. The preview retains the same recursively frozen snapshot. A Profile edit or execution-configuration change after preview invalidates confirmation before any checklist transition, Handoff, session or adapter invocation.

## EXECUTABLE NOTES

A Note remains canonical Markdown. Only human-written checkbox items are interpreted. Reconciliation preserves stable identities across reorder, keeps removed items as inactive history and never derives an illegal state transition from checkbox text. The renderer does not infer execution success.

## CHECKLIST STATE MACHINE

The explicit states are `TODO`, `RUNNING`, `DONE`, `BLOCKED` and `SKIPPED`. Run uses observable adapter exit state: success reaches DONE; failure reaches BLOCKED with a reason. Manual mode runs one item. `ON_SUCCESS` advances only after success, uses the next human-written instruction with the same frozen selected Source snapshot, and stops at the first failure. Skip and Restore are explicit actions. No work is invented after the last item.

## EVENT LIFECYCLE

Core emits and Activity persists provider-neutral `CHECKLIST_ITEM_STARTED`, `CHECKLIST_ITEM_COMPLETED`, `CHECKLIST_ITEM_BLOCKED`, `CHECKLIST_ITEM_SKIPPED`, `VALIDATION_STARTED`, `VALIDATION_PASSED`, `VALIDATION_FAILED` and `HANDOFF_FAILED` events with underlying ids/reasons. Events that a current adapter lifecycle cannot observe are not fabricated.

## CONTEXT INTEGRATION

Run opens an item-scoped Handoff Preview before dispatch. It shows the exact instruction, item/byte/`estimatedTokens` metrics, executor, model, progression and warnings. The preview compiles only selected EV7 Sources, stores the immutable Context Manifest/provenance and requires explicit Confirm execution. Missing, expired, out-of-scope or already-consumed preview ids are rejected. Note changes invalidate the preview. IPC exposes no direct execution bypass.

## PERMISSION INTERSECTION

The effective selection is the intersection of the human Profile, adapter capabilities and the current Nodus policy ceiling. A Profile cannot silently widen sandbox or permission authority. EV8 proves this bounded intersection and does not claim the complete EV12 Permission Center.

## TESTS

Final quality evidence: `docs/evidence/ev8/quality-2026-09-11T00-49-11.824Z`.

- Typecheck: PASS.
- Lint: PASS.
- Full suite: **76 files / 243 active tests PASS**.
- Three existing external opt-in tests: SKIPPED by design.
- Directed preview/state/IPC suite: 3 files / 9 tests PASS.
- Electron smoke: PASS.

## BUILD

Build PASS. Electron main, CommonJS preload, renderer and CSP artifacts were verified. Final renderer artifacts:

- `index-5ZtPycxw.js`: 551,593 bytes, SHA-256 `d13d6ea82bb9ce8bd900cbc85fc454c823f83ff2af2a711ef152468940abc4b6`.
- `index-D3NJxUw5.css`: 78,905 bytes, SHA-256 `33dbbf3c2527e5406d8e147802c6f5f88a2d19967e7ce7d783bba6e6cc418ffd`.

## PERFORMANCE

Final preregistered series: `EV8-EXECUTION-PERF-V1-2026-09-11T00:51:25.388Z` under `EV8-EXECUTION-HARNESS-V1` and `WINDOW_VALIDITY_CONTRACT_V2`, with no experimental flags, automatic retry, replacement, workload or threshold change.

| Segment | Duration | Frozen limit | Max frame | Canvas renders added | Result |
| --- | ---: | ---: | ---: | ---: | --- |
| capabilities | 4.70 ms | 1,000 ms | 0.00 ms | 0 | PASS |
| profiles | 9.60 ms | 1,000 ms | 0.00 ms | 0 | PASS |
| parse-reconcile | 126.40 ms | 1,500 ms | 16.70 ms | 0 | PASS |
| context-preview | 177.00 ms | 2,000 ms | 16.80 ms | 0 | PASS |
| shell-run, including item preview and confirmation | 663.40 ms | 3,000 ms | 16.80 ms | 0 | PASS |
| history | 133.50 ms | 1,500 ms | 33.50 ms | 0 | PASS |

All 6/6 segments were Window-valid. Maximum allowed event-loop stall was 250 ms and maximum Canvas renders added was 1. Invalid segments: 0. Performance failures: 0. **PERFORMANCE REGRESSION: NO.** Evidence: `docs/evidence/ev8/benchmark-2026-09-11T00-51-25.349Z`.

Earlier EV8 attempts remain preserved with their original classification: two benchmark `HARNESS_OR_PRODUCT_FAILURE` records (the second contains Window-invalid evidence and no evaluable performance result), six native FAIL records, one native directory without a result, and the later passing attempts. None was deleted, converted into PASS or used to select favorable metrics.

## PERSISTENCE-RESTART

SQLite migration 0007 persists Profiles, executable Note configuration/items and Run execution snapshots with Note foreign keys. Electron restart restores the selected Profile, executable configuration, DONE/SKIPPED state and history. A RUNNING item found on restart becomes BLOCKED with `APP_RESTARTED_DURING_EXECUTION`; it never resumes automatically. Final native evidence: `docs/evidence/ev8/native-2026-09-11T00-50-42.590Z`.

## SPEC AUDIT

Final Spec Re-Audit: **PASS**. `EV8-SPEC-001` (missing Activity projections) and `EV8-SPEC-002` (item execution bypassed Handoff Preview) are RESOLVED. Evidence: `docs/evidence/ev8/audits-2026-09-10/SPEC_AUDIT.md`.

## ENGINEERING AUDIT

Final Engineering Re-Audit: **PASS**. `EV8-ENG-001..004` are RESOLVED: normalized Core capability use, cache epoch proof, truthful native provider discovery and runtime-frozen preview Profile snapshot. Evidence: `docs/evidence/ev8/audits-2026-09-10/ENGINEERING_AUDIT.md`.

## UX AUDIT

Final UX Re-Audit: **PASS**. `EV8-UX-001` is RESOLVED: Handoff Preview scrolls into the nearest visible Inspector position and presents instruction, metrics, execution configuration, warnings, Confirm execution and Cancel together. Original-resolution capture: `docs/evidence/ev8/native-2026-09-11T00-50-42.590Z/handoff-preview.png`. Audit: `docs/evidence/ev8/audits-2026-09-10/UX_AUDIT.md`.

## FIXES-REAUDITS

- Added Activity projections for validation and Handoff failure.
- Replaced provider-aware Core branches with normalized adapter capabilities and registry lookup.
- Proved capability cache reuse/invalidation.
- Replaced hanging Windows shim discovery with provider-owned direct launchers and truthful timeout classification.
- Added mandatory item-scoped Handoff Preview, one-use scoped confirmation and stale Note/Profile/config rejection.
- Recursively froze the preview Profile/capability snapshot.
- Made the preview confirmation region immediately visible in the scrollable Inspector.
- Corrected an EV6 regression-harness race by waiting for the asynchronously loaded Add image control. The failed regression and its failure screenshot remain preserved; no EV6 product code or frozen requirement changed.

All mandatory findings are RESOLVED and all three re-audits PASS.

## FINAL REGRESSION

`docs/evidence/ev8/regression-2026-09-11T00-58-13.798Z` passes EV1, EV2, EV3, EV4 Inspector, EV4 Connections/Handoff, EV5, EV6 and EV7. EV8 functional regression is separately covered by the final native acceptance and directed tests.

The preceding `regression-2026-09-11T00-53-17.698Z` remains FAIL: EV1–EV5 passed, then the EV6 harness queried a control before asynchronous Diagram loading completed. The associated capture proves the control appeared after the assertion. A focused EV6 run and the complete replacement regression passed after condition-based waiting.

Source/operational parity: **PASS**, 269 files in each tree, 0 missing, 0 extra, 0 hash mismatches. EV8 evidence manifest: 338 files. Integrity: `docs/evolution/EV_GATE8_INTEGRITY.json`.

## KNOWN LIMITATIONS

- Resume remains unsupported by the Nodus execution adapter contract and is not advertised.
- Model ids are human-entered provider ids; EV8 does not invent or remotely fetch a provider catalog.
- Shell is the real deterministic native execution path used by acceptance; live Codex/Claude/Gemini availability and argument construction are validated without authorizing external model work.
- The renderer bundle remains above Vite's advisory 500 kB threshold; build verification passes and code-splitting/final polish remain later work.
- The complete Permission Center belongs to EV12. Nodus Flow belongs to EV9 and has not started.
- GitHub integration, packaging and final polish remain pending under original Gate 10 PARTIAL.

Historical governance remains unchanged: EV3's **19.62 fps** is an unexplained anomaly with causality `UNPROVEN`; EV4's **6.38 fps** and **51.21 fps** remain INVALID MEASUREMENTS and are not attributed to Nodus. EV14 must repeat the complete EV4 Performance Contract on final code, execute an integral valid multi-run series at **320 nodes / 640 connections** under the Window Validity Contract, and close both `EV4-PERF-001` and `EV4-SEQUENCE-WAIVER-001`. A valid threshold failure blocks final product PASS.

## EV8 FINAL STATUS

**EV-GATE 8 = PASS.**

EV1–EV3 PASS; EV4 FAIL / PENDING CERTIFICATION; EV5–EV8 PASS; original Gate 10 PARTIAL. EV9 was not started.
