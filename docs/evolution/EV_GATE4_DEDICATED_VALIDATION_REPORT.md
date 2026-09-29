# EV-GATE 4 — Dedicated Validation Attempt

Date: 2026-09-09  
Final decision: **EV4 FAIL — EXTERNAL VALIDATION ENVIRONMENT NOT RELIABLE**  
Open finding: **EV4-PERF-001**  
Sequence status: **EV5 AUTHORIZED UNDER EV4-SEQUENCE-WAIVER-001**

## HUMAN SEQUENCE-WAIVER DECISION

`EV4-SEQUENCE-WAIVER-001` is **ACTIVE** by explicit human decision.

Reason: `External validation environment prevents reproducible post-fix performance certification; no product performance regression has been demonstrated.`

This waiver only removes the sequencing block for starting EV5. It is not performance evidence, does not substitute for the deterministic performance gate, and does not change this report's EV4 decision. EV4 remains **FAIL / PENDING CERTIFICATION** and `EV4-PERF-001` remains OPEN. Thresholds, workloads, invalid classifications, prior attempts and every other EV4 requirement remain unchanged.

Before EV14/final product PASS, final code must repeat the complete EV4 Performance Contract, execute a multiple-run 320-node / 640-connection series under the Window Validity Contract, obtain an integral valid series, and close both `EV4-PERF-001` and `EV4-SEQUENCE-WAIVER-001`. A valid threshold miss blocks final product PASS.

## SERIES ID

`ev4-dedicated-series-2026-09-09T06-43-25.525Z`

The immutable preregistration SHA-256 is `2FD26DE48F1697EE6A138DA7D16D5E1F8C5812F05698577B13BB5F2DAEBAFD90`. It fixed the order `full-1`, `stress-1`, `stress-2`, `stress-3`, four total runs, the 24/48, 100/200 and 320/640 workloads, the 57/57/30 fps minimums, and no retries, replacements, `stress-4` or experimental flags.

One preparation directory created before registration failed while enumerating stale source-side build artifact names. It contains no preregistration and no benchmark. Three later graphical preflights also started no benchmark and remain preserved separately. The four-run performance series was launched once, directly, after the user required all applications to remain open.

## GRAPHICAL ENVIRONMENT

The initial inventory recorded ChatGPT, Chrome, Claude and VS Code. Graceful-close preparation disrupted the active user interface and was stopped. The effective run inventory retained ChatGPT, VS Code and Windows Settings; Chrome and Claude had closed during the earlier preflight. No application was closed during the actual direct launch, no process was killed, and no global Windows or security setting changed.

During `stress-1`, Win32 recorded ChatGPT as foreground at `PID 16000 / HWND 196820`, while the Electron target was minimized. This is external validation-environment evidence. It is not attributed to Nodus product performance.

## WINDOW VALIDITY

**FAIL for the series.** The Window Validity Contract remained unchanged and active.

- `full-1` produced invalid reference segments and later exited through an automation timeout.
- `stress-1` pan was rejected before measurement with `OS_WINDOW_MINIMIZED`, `OS_FOREGROUND_MISMATCH`, `OS_WINDOW_BOUNDS_CHANGED`, `WINDOW_HIDDEN`, `WINDOW_MINIMIZED` and `WINDOW_UNFOCUSED`.
- The invalid pan exposes `fps: null` and `rawFps: null`; its action was not executed.
- `stress-2` and `stress-3` remained valid throughout all measured segments.

## FULL-1

**EXECUTION FAILED / RUN_OUTPUT_INVALID**, exit code 1.

The normal scenario completed with three valid measurements: pan `59.70`, zoom `60.01` and frame `60.01` fps. Reference segments were invalid. Afterward Playwright timed out because the EV4 Inspector button intercepted the benchmark's node click. The child result, stdout and stderr are preserved under `benchmark-2026-09-09T15-35-23.737Z` and `performance-series-2026-09-09T15-35-12.584Z`.

This is an objective harness automation defect exposed by the run. Per the current instruction, the harness was not changed and `full-1` was not repeated.

## STRESS-1

**BENCHMARK_INVALID**, exit code 2.

- Pan: invalid before measurement; no FPS evaluated.
- Zoom: valid at `60.01` fps.
- Frame drag: valid at `51.50` fps.

The recovery record shows Nodus valid and foreground before recovery. At the final pre-measure state, ChatGPT `PID 16000 / HWND 196820` held foreground and the Nodus window was minimized.

## STRESS-2

**SCOPED_TARGET_MET**, fully valid — pan `59.20`, zoom `59.44`, frame drag `52.11` fps.

## STRESS-3

**SCOPED_TARGET_MET**, fully valid — pan `58.68`, zoom `60.00`, frame drag `49.56` fps.

## PERFORMANCE RESULT

**BENCHMARK_INVALID.** Categories are:

- valid runs: `stress-2`, `stress-3`;
- invalid runs: `stress-1`;
- execution-failed/unexpected runs: `full-1`;
- performance-failed runs: none.

No valid measurement fell below a frozen threshold, so `PERFORMANCE_FAIL` and a Nodus performance regression were not established. The incomplete series cannot produce `PERFORMANCE_PASS`. No retry, replacement or additional series followed.

## ENGINEERING RE-AUDIT

**PASS.** The targeted, read-only re-audit found no mandatory finding remaining and no architectural or covered UX regression. It found that the fixes are Core-owned/persistent rather than renderer-only workarounds. Spec Audit and UX Audit remain valid and were not reopened.

Evidence: `docs/evidence/ev4/engineering-reaudit-2026-09-09/engineering-reaudit.md`, SHA-256 `6F6FD9803C822BD7489CFA5354D79AD30705BEB3E69D82DAA225E9A9EB4E0BB4`.

## EV4-ENG-001

**RESOLVED.** Handoff creation, context items and Connection `lastHandoffId/state=HANDOFF` are persisted in one SQLite transaction. Missing-Connection linkage rolls the Handoff back. Immediate projection and restart persistence are covered.

## EV4-ENG-002

**RESOLVED.** Handoff destinations derive from current editor nodes and edges with direction/capability/policy checks. A Connection created while the Inspector is open becomes available to Handoff Preview without remounting.

## FINAL REGRESSION

**PASS before the performance series.** No production code changed afterward.

- Typecheck PASS.
- Lint PASS.
- Full suite PASS: 61 files / 195 tests, with 3 existing opt-in skips.
- Build PASS.
- Electron smoke PASS.
- EV1 native regression PASS.
- EV2 native regression PASS.
- EV3 interactions and runtime/persistence PASS.
- EV4 Inspector PASS.
- EV4 Connections, Handoff Preview, live `HANDOFF` projection and restart persistence PASS.
- Targeted Engineering tests: 3 files / 7 tests PASS.
- `git diff --check`: PASS.

Primary quality evidence: `docs/evidence/ev4/quality-2026-09-09T06-28-45.256Z/result.json`, SHA-256 `B39CD84DC5888A23234331B7C2A7E0E42D37078170FE218B83494EB11D7F1AB8`.

## INTEGRITY/PARITY

**PASS for artifact integrity and source/operational parity.** The final comparison covered 217 files under `apps`, `packages` and `scripts` with zero mismatches. The preregistration, source manifest, build manifest, audit, regression and benchmark results have recorded SHA-256 fingerprints. Frozen harness and Window Validity Contract hashes match the accepted baseline exactly.

## EV4 FINAL STATUS

**EV4 FAIL — EXTERNAL VALIDATION ENVIRONMENT NOT RELIABLE.** `EV4-PERF-001` remains OPEN because the required post-fix series was not integral and valid. Engineering Re-Audit and final regression passed, but they cannot substitute for the missing deterministic performance certification.

EV5 was subsequently authorized to start only through `EV4-SEQUENCE-WAIVER-001`; the waiver does not change the EV4 status. All previous invalid series, the pre-audit 18/18 valid series, invalid 6.38/51.21 fps measurements, historical valid 58.93/60.00/46.16 stress result, EV3 19.62 fps anomaly with causality `UNPROVEN`, EV14 320/640 multi-run requirement, EV1–EV3 PASS and original Gate 10 PARTIAL remain preserved without reinterpretation.
