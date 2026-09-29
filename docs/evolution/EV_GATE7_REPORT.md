# EV-GATE 7 — Context & Sources final report

Date: 2026-09-10  
Authority: Master Spec + approved post-MASTER Evolution Spec + EV0 matrix + explicit human EV7 authorization  
Final status: **PASS**

## Preserved governance state

EV1–EV3 and EV5–EV6 remain frozen PASS. EV4 remains **FAIL / PENDING CERTIFICATION**; `EV4-PERF-001` is OPEN and `EV4-SEQUENCE-WAIVER-001` is ACTIVE. The EV3 **19.62 fps** result remains an unexplained historical anomaly with causality `UNPROVEN`. EV4 **6.38/51.21 fps** remain INVALID MEASUREMENTS and are not reclassified or attributed to Nodus. EV14 still requires the complete EV4 Performance Contract on final code and an integral valid multi-run series at 320 nodes / 640 connections, closing both EV4 debts before final product PASS. Original Gate 10 remains PARTIAL. EV8 was not started.

## Implemented contract

EV7 introduces first-class Sources for File, Folder, Note, Diagram, Git status, Git diff, Git commit, RunResult, Conversation selection, Web source, Documentation URL, Repository reference and neutral External integration. Each Source has stable identity, deterministic type/origin provenance, explicit project scope, live or captured reference mode, trust classification, inspection state and user-controlled membership.

Sources appear contextually in the Inspector and Handoff workflow. Users can add, select, remove, inspect metadata, open an origin preview and drag a stable Source reference to Canvas or Handoff. Membership never dispatches work. No permanent Sidebar section was added.

Context is compiled from explicit selections and deterministic rules. Context Manifest V1 records source id/type/origin, path/URL/reference, capture timestamp, exact bytes, estimated tokens, SHA-256, selected range, Git revision, inclusion reason, trust/reference mode and snapshot artifact. Confirmed Handoffs reopen exact captured bytes after live content changes, deletion, rename and Electron restart. Large captured payloads and Handoff items are stored as hash-checked disk artifacts.

The implementation adds no internal LLM, embeddings, vector database, RAG, semantic search/selection, summarizer, relevance scorer, AI router or provider dispatch. Web and external content is displayed as untrusted data and never executed.

## Deterministic gate

The deterministic gate is **PASS**:

- final quality: `quality-2026-09-10T17-15-27.250Z`;
- final native acceptance: `native-2026-09-10T13-53-42.159Z`;
- final performance: `benchmark-2026-09-10T16-58-24.926Z`;
- final regression: `regression-2026-09-10T17-09-31.455Z`.

All attempts remain preserved. Native failures at `12-43-12.784Z`, `12-48-07.575Z` and `12-50-52.280Z` were harness/UX findings and were not promoted to PASS. Quality failures at `13-15-27.301Z` and `13-19-28.009Z` retain their original lint/suite classifications. Regression failures at `17-01-46.603Z` and `17-05-50.023Z` retain their original status and led to objective runner corrections; no product behavior was weakened.

## Performance

Final preregistered series: `EV7-CONTEXT-PERF-V1-2026-09-10T16:58:25.115Z`  
Source fingerprint: `6b20e7581c1c7dd52b4ae257fc1e692bd0d5acdc7fe54a558bf9238817aa93d6`  
Build fingerprint: `e485dd78de1069346aa7c51ce77414e1a31556cb87262052fe625ee85b777e57`  
Harness: `EV7-CONTEXT-HARNESS-V1`  
Validity: `WINDOW_VALIDITY_CONTRACT_V2`  
Flags: none experimental  
Automatic retry/replacement: none

Frozen workload: 48 File Sources, 47 small files, one 1.1 MB file corpus item and one required artifact-backed immutable Handoff snapshot. Fixed order: list, compile, edit, confirm, history.

| Segment | Window valid | Result | Frozen threshold | Canvas renders added | Decision |
|---|---:|---:|---:|---:|---:|
| list | yes | 346.00 ms; max frame 116.90 ms | ≤ 1,000 ms; stall ≤ 250 ms | 1 | PASS |
| compile | yes | 210.90 ms; max frame 17.00 ms | ≤ 2,000 ms; stall ≤ 250 ms | 0 | PASS |
| edit | yes | 385.70 ms; max frame 50.10 ms | ≤ 1,500 ms; stall ≤ 250 ms | 0 | PASS |
| confirm | yes | 748.10 ms; max frame 100.00 ms | ≤ 2,000 ms; stall ≤ 250 ms | 1 | PASS |
| history | yes | 315.30 ms; max frame 49.60 ms | ≤ 1,500 ms; stall ≤ 250 ms | 0 | PASS |

`DETERMINISTIC PERFORMANCE GATE = PASS`. Valid segments: 5; invalid segments: 0; failed valid segments: 0. **PERFORMANCE REGRESSION: NO.** The two earlier passing benchmark directories remain separate evidence. No result was selected by retry or used to replace an invalid/failing segment.

## Security and storage validation

The shared schema enforces the type/origin map, normalized project-relative locators, HTTP(S) URLs without embedded credentials, JSON-only metadata limited to 64 KiB and duplicate-free compilation membership. Runtime resolution uses `realpath` containment and rejects traversal and junction/symlink escape. File compilation validates bounded UTF-8 text; missing, oversized and corrupt sources receive explicit exclusion/status codes.

Conservative secret redaction runs before captured content and recursive metadata are persisted. Large Source payload creation preflights duplicate identity and cleans artifacts on insert failure; successful Source deletion removes only its private payload artifact. Independent Handoff artifacts remain immutable and hash-verified. Aggregate context beyond 10 MB is explicitly excluded, and a single File Source above 2 MB is rejected from compilation.

## Native acceptance and historical evidence

The final native run passes add/select/remove, File range selection, Source inspection, origin preview, redaction, stable drag to Handoff, drag to Canvas without dispatch, truthful preview metrics/provenance, untrusted-data labeling, Edit Context, Cancel, local confirmation, restart, missing-origin state and exact historical reopen.

`historical-exact.png` was inspected at original resolution. It visibly shows the Historical Handoff Context modal, immutable serialization hash, per-item byte/hash information and exact persisted content `alpha / API_KEY=[REDACTED] / omega` while the renamed live origin is reported separately as missing. Page errors: 0.

## Spec Audit

Initial decision: FAIL with mandatory `EV7-SPEC-001` and `EV7-SPEC-002`. Both are **RESOLVED**. The type/origin map is enforced at the domain/API boundary, and explicit tests cover RunResult, aggregate overflow, corrupted metadata and restored Session selection. Re-audit: **PASS**.

## Engineering Audit

Initial decision: FAIL with mandatory `EV7-ENG-001..003`. All are **RESOLVED**. Metadata is bounded/redacted/JSON-only; Source artifacts have deterministic cleanup ownership; duplicate membership is rejected by schema, GraphQL and service, with IPC already using the shared schema. Focused correction suite: 13/13 PASS. Re-audit: **PASS**.

## UX Audit

Initial decision: FAIL with mandatory `EV7-UX-001..002`. Both are **RESOLVED**. The Source selector has a stable accessible name, state labels use plain language, and the historical exact-content modal has dedicated reviewed visual evidence. Re-audit: **PASS**.

## Fixes after audit

Post-audit changes were limited to provenance validation, JSON/size/redaction metadata boundaries, duplicate Source membership, artifact lifecycle cleanup, stable UI labeling/accessibility and the requested historical capture. Production-affecting changes triggered a complete rebuild, native acceptance and fresh performance series with unchanged contract.

Two later regression-harness findings were fixed without changing product code: EV4 now checks the current approved `estimatedTokens` wording, and EV3 waits for persisted resize/undo state instead of accepting a stale save label. Both failed attempts remain evidence.

## Final quality and regression

Final quality is PASS: typecheck, lint, build and Electron smoke all exit 0. The full Vitest suite passes **69 files / 222 active tests**, with 3 existing external opt-in tests skipped.

Final regression `regression-2026-09-10T17-09-31.455Z` is PASS for EV1, EV2, EV3 interactions, EV4 Inspector, EV4 Connections/Handoff, EV5 and EV6. EV7 native acceptance and restart/history behavior are independently PASS.

## Integrity and parity

Source/operational parity and the final evidence manifest are recorded in `EV_GATE7_INTEGRITY.json`. Generated build outputs, dependencies, coverage, evidence and TypeScript build metadata are excluded from source parity; all EV7 evidence directories, including failures, are included in the evidence manifest.

## Formal decision

**EV-GATE 7 PASS.** The deterministic gate, fully valid performance series, Spec Audit/Re-Audit, Engineering Audit/Re-Audit, UX Audit/Re-Audit, mandatory fixes, complete quality suite, native persistence/history proof, final EV1–EV6 regression and integrity/parity closure are complete.

This decision does not alter EV4, its open performance debt/waiver, EV14 obligations, the unexplained EV3 anomaly or original Gate 10 PARTIAL. Work stops before EV8.
