# EV-GATE 9 — Environment / Processes / Activity / Usage

Date: 2026-09-11  
Gate: EV-GATE 9  
Final status: **PASS**  
Next gate: **EV10 NOT STARTED**

## SCOPE

EV9 completes the approved deltas for R22, R25, R45 and R46: truthful project Environment/Project Info, Nodus-owned Background Processes, concise durable project Activity and deterministic local Usage. It reuses the existing ProcessManager, BrowserService, GitService, execution registry/profiles, EventBus, ActivityRepository and UsageService ownership.

The gate does not add Nodus Flow, Notifications, Quick Look, Layouts, Permission Center, Recovery/Export, GitHub integration, packaging or final polish.

## IMPLEMENTED RESULT

- A transient project-scoped Environment dialog exposes the real workspace path, platform, shell, read-only Git root/branch/revision/change count, four registered execution adapters and saved project profiles.
- Background Processes lists only persisted Nodus-owned Terminal and isolated Browser sessions. It shows truthful state, PID/runtime/RAM/peak/CPU availability and revalidates project/session lifecycle before Open Terminal, Interrupt, Stop or View Log.
- Terminal log access accepts no renderer-supplied path, resolves within the managed log root, returns at most the final 64 KiB, preserves byte/truncation evidence and removes VT/ANSI controls only from displayed text.
- Activity returns the newest 1,000 project events through a SQL-bounded newest-first query, classifies them deterministically, keeps terminal output in logs, filters by category and opens only current project-owned Canvas targets. It mounts 100 entries at a time with an explicit `Show more` action while retaining all 1,000 in the filterable snapshot.
- Restart reconciliation records exactly the live Terminal sessions changed to `ORPHANED` and live Browser sessions changed to `STOPPED`; a later restart does not duplicate those recovery events and no process is respawned.
- Usage defaults to the current project, supports an explicit all-projects scope, retains real/unavailable resource semantics and keeps prepared/transferred context and estimated tokens truthfully labeled.
- Git and Usage stale reads return the latest real sample immediately and refresh in the background. No fabricated zero or synthetic availability is introduced.
- Environment IPC is sender-validated and schema-validated and accepts project/session identifiers rather than PIDs or filesystem paths.

## QUALITY

Final quality evidence: `docs/evidence/ev9/quality-2026-09-11T06-41-56.627Z`.

- typecheck: PASS
- lint: PASS
- tests: 78 files PASS, 253 active tests PASS; 3 existing opt-in suites/tests remain skipped
- build: PASS
- Electron smoke: PASS

Final renderer artifacts:

- `index-CC1ls8w2.js`: 562,773 bytes, SHA-256 `ab225adcc96a9f24f48eef8f30caf1adb2a5d84ff859c15b086fbd273385bce6`
- `index-DSXTl1iC.css`: 84,883 bytes, SHA-256 `4813feebfbaeab9439b9393aa00bc34e16fafab6c2216f88cb05c90fb30506c0`

The existing Vite advisory for a renderer chunk above 500 kB remains non-failing and belongs to later polish.

## NATIVE ACCEPTANCE

Final evidence: `docs/evidence/ev9/native-2026-09-11T06-43-52.106Z` — **PASS** with zero page errors.

The native Electron run proves Environment facts, managed-process ownership/actions, readable bounded log, durable/filterable Activity, non-executing Canvas deep link, project-filtered Usage and restart restoration of Activity/dead-process history without respawn. The final log screenshot was visually inspected at original resolution and contains readable text without raw ANSI sequences.

## DETERMINISTIC PERFORMANCE

Final series: `EV9-ENVIRONMENT-PERF-V1-2026-09-11T06:40:16.218Z`  
Evidence: `docs/evidence/ev9/benchmark-2026-09-11T06-40-15.746Z`  
Harness: `EV9-ENVIRONMENT-HARNESS-V1`  
Validity: `WINDOW_VALIDITY_CONTRACT_V2`  
Source fingerprint: `e3712cd04b42fc537faa48d9f8410f6e7669e941dd999b9749e639e2bd14956b`  
Build fingerprint: `ab225adcc96a9f24f48eef8f30caf1adb2a5d84ff859c15b086fbd273385bce6`

Workload remained frozen at 3 projects, 120 changed paths, 4 adapters, 40 profiles, 24 managed sessions and 1,000 Activity entries. No experimental flags or automatic retry were used.

| Segment | Duration | Frozen limit | Maximum frame | Frozen stall limit | Canvas renders added | Result |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Overview | 162.8 ms | 1,000 ms | 16.8 ms | 250 ms | 0 | PASS |
| Processes | 119.9 ms | 1,000 ms | 16.7 ms | 250 ms | 0 | PASS |
| Activity | 215.2 ms | 1,500 ms | 16.8 ms | 250 ms | 0 | PASS |
| Usage | 121.6 ms | 1,000 ms | 16.7 ms | 250 ms | 0 | PASS |
| Log | 449.7 ms | 500 ms | 50.0 ms | 250 ms | 0 | PASS |
| Reopen | 203.5 ms | 750 ms | 16.8 ms | 250 ms | 0 | PASS |

All 6/6 segments remained Window-valid. Invalid segments: 0. Performance failures: 0. **PERFORMANCE REGRESSION: NO** in the final certified series.

## PRESERVED PERFORMANCE HISTORY

No earlier attempt was deleted or promoted:

- `benchmark-2026-09-11T02-25-16.880Z` contains a real initial performance failure in Overview/Usage/Reopen before stale-while-revalidate correction.
- `benchmark-2026-09-11T02-30-21.901Z` is the valid six-segment pre-audit PASS.
- `benchmark-2026-09-11T05-45-11.979Z`, `06-00-59.045Z` and `06-16-35.905Z` preserve Window-invalid segments caused by external foreground ownership. Raw values from those segments are not performance evidence.
- `benchmark-2026-09-11T05-47-34.289Z` preserves the pre-measurement harness failure caused by a foreign window title containing literal `U+0007`. The parser/PowerShell helpers now sanitize diagnostic control characters; Window Contract tests pass 21/21. Workload and thresholds did not change.
- Valid series `05-52-35.186Z` and `06-29-28.705Z` preserve Log performance failures at 536.2 ms and 551.9 ms. Valid series `05-56-21.819Z` preserves the 266.7 ms Activity maximum-frame failure. They led to the 100-entry render batches and batched deep-link ownership indices.
- `profile-log-2026-09-11T06-32-37.576Z` is profiling evidence, not a gate series. It isolated Environment reopening and exposed the Activity deep-link N+1.

Several non-PASS benchmark directories have a wrapper-level `HARNESS_OR_PRODUCT_FAILURE` status because the script's final assertion records the computed non-PASS result as an exception; their segment-level validity and threshold fields remain intact and are reported without reinterpretation.

## AUDITS AND FINDINGS

Spec Audit: **PASS**. `EV9-SPEC-001` is RESOLVED by observed restart reconciliation events without duplicate history or respawn. Evidence: `docs/evidence/ev9/audits-2026-09-11/SPEC_AUDIT.md`.

Engineering Audit: **PASS**. `EV9-ENG-001..004` are RESOLVED: SQL-bounded recent Activity, observed startup reconciliation, bounded Activity DOM batches and removal of per-event SQLite deep-link lookups. Evidence: `docs/evidence/ev9/audits-2026-09-11/ENGINEERING_AUDIT.md`.

UX Audit: **PASS**. `EV9-UX-001..002` are RESOLVED: readable diagnostic log display and stable current-project Usage scope with an asynchronous-state-aware native oracle. Evidence: `docs/evidence/ev9/audits-2026-09-11/UX_AUDIT.md`.

All mandatory findings are closed. The audits remained read-only while identifying findings; production corrections occurred afterward and were separately re-audited.

## FINAL REGRESSION

`docs/evidence/ev9/regression-2026-09-11T06-44-24.242Z` — **PASS** for EV1, EV2, EV3, EV4 Inspector, EV4 Connections/Handoff, EV5, EV6, EV7, EV8 and EV9.

Earlier regressions `06-08-06.639Z` and `06-21-15.464Z` remain FAIL because the EV9 acceptance oracle inspected Usage before its asynchronous project option existed. The focused native failure `06-25-04.041Z` then incorrectly required a native `<option>` to become visually visible. The final oracle waits for the option to be attached and verifies the default value without selecting it; no frozen product requirement changed.

## INTEGRITY AND PARITY

Source/operational parity: **PASS** across 283 implementation/configuration files, with 0 missing, 0 extra and 0 SHA-256 mismatches. Aggregate source SHA-256: `3cbd2501f3d9fad22e67c33b190d67ef7a6db6258000b357fdff0728ea0b7df9`.

EV9 evidence manifest: 389 files, aggregate SHA-256 `c050642d183e0d80a9721e31d99a65c79c1116c180159c4e6a8066ea19cfbf64`. Integrity record: `docs/evolution/EV_GATE9_INTEGRITY.json`.

## PRESERVED GOVERNANCE

- EV1–EV3 remain PASS.
- EV4 remains **FAIL / PENDING CERTIFICATION**; `EV4-PERF-001` is OPEN and `EV4-SEQUENCE-WAIVER-001` is ACTIVE.
- EV5–EV8 remain PASS.
- EV3 historical 19.62 fps remains an unexplained anomaly with causality `UNPROVEN`.
- EV4 6.38 fps and 51.21 fps remain INVALID MEASUREMENTS and are not attributed to Nodus.
- EV14 must repeat the complete EV4 Performance Contract on final code, require an integral valid multiple series at 320 nodes / 640 connections under the Window Validity Contract, and close both EV4 debts. Any valid threshold failure blocks final product PASS.
- Original Gate 10 remains PARTIAL: GitHub integration, packaging and final polish are pending.

## EV9 FINAL STATUS

**EV-GATE 9 = PASS.**

EV1–EV3 PASS; EV4 FAIL / PENDING CERTIFICATION; EV5–EV9 PASS; original Gate 10 PARTIAL. EV10 was not started.
