# EV-GATE 4 — Controlled Validation Continuation

Date: 2026-09-09  
Historical decision for this continuation: **EV4 FAIL — VALIDATION ENVIRONMENT UNSTABLE**  
Open finding: **EV4-PERF-001**  
EV5: **BLOCKED / NOT STARTED**

This report preserves the preceding controlled-validation round. The later dedicated attempt, Engineering Re-Audit and current terminal decision are recorded in `docs/evolution/EV_GATE4_DEDICATED_VALIDATION_REPORT.md`.

## PRE-REGISTERED SERIES ID

- Entry series: `ev4-controlled-series-2026-09-09T04-59-30.457Z`, sealed before execution with SHA-256 `CFEF306C7D78FF543917D2ECD56BC7890887A95D23D41A5E20E59A488161035B`.
- Mandatory post-audit-fix series: `ev4-post-audit-series-2026-09-09T05-51-02.443Z`, sealed before execution with SHA-256 `BEE3B06BF5BB0A413E76D3BBB6EEC4603AFFDC2420B9243F3C82C2B6E7F09E79`.
- Both fixed `full-1`, `stress-1`, `stress-2`, `stress-3`; no automatic retry, replacement run, experimental flag, workload change or threshold change.

The entry series was fully valid and passed, allowing the three audits to begin. Post-audit fixes changed persisted Connection lifecycle and live edge projection, so the required second series was preregistered and executed before any final PASS decision. It became invalid; no third series was run.

## ENVIRONMENT

- Operational copy: `C:\Dev\Nodus`.
- Before both series, `rg --files apps packages scripts` parity was 217 files / zero mismatches.
- Production build and `verify-desktop-build.mjs` passed. The final post-fix quality evidence also rebuilt the product successfully.
- Chrome and Claude main windows were closed through graceful application requests. One initial environment-preparation attempt stopped before benchmark launch because another Chrome window remained; that non-run is retained. No process kill, global Windows change or security change occurred.
- Measurements ran as uninterrupted shell sessions with no user manipulation of Nodus. The Window Validity Contract remained active throughout.

## WINDOW VALIDITY

The entry series contained 18/18 `PERFORMANCE_VALID` segments and no reason codes.

In the post-fix series, `full-1` reference zoom lost native/Win32 foreground to ChatGPT during measurement and received `OS_FOREGROUND_MISMATCH` plus `WINDOW_UNFOCUSED`. The following stress pan was invalid at preflight with Claude in foreground and the same reason codes. Invalid segments expose `fps: null`; reference zoom retains raw timing separately and stress pan did not execute. No recovery occurred during either measurement.

## FULL-1

Entry series: **PASS**. Minimums were normal 59.70 fps, reference 60.00 fps and stress 50.98 fps.

Post-fix series: **BENCHMARK_INVALID**. Valid segments were normal 59.38/60.01/60.01, reference pan 59.70 and frame 59.37, stress zoom 59.73 and frame 34.29 fps. Reference zoom and stress pan were invalid and withheld from performance evaluation.

## STRESS-1

Post-fix 320/640 run: **SCOPED_TARGET_MET**, fully valid — pan 57.61, zoom 60.00, frame 44.72 fps.

## STRESS-2

Post-fix 320/640 run: **SCOPED_TARGET_MET**, fully valid — pan 56.58, zoom 60.00, frame 44.91 fps.

## STRESS-3

Post-fix 320/640 run: **SCOPED_TARGET_MET**, fully valid — pan 58.73, zoom 60.01, frame 46.16 fps.

The previously retained valid stress-3 result 58.93/60.00/46.16 remains preserved separately and is not substituted for any run in either new series.

## INVALID RUNS

- Entry series: none.
- Post-fix series: `full-1` only.
- Historical 6.38 fps and 51.21 fps remain **INVALID MEASUREMENTS**.
- No invalid run was replaced and no compensating `stress-4` was executed.

## PERFORMANCE RESULT

Entry deterministic performance series: **PASS**.

Final post-fix performance revalidation: **BENCHMARK_INVALID**. No valid measurement missed a frozen threshold, so `PERFORMANCE_FAIL` and product regression were not established. The invalid final series cannot support performance PASS.

## SPEC AUDIT

**PASS.** No mandatory finding. Detailed read-only record: `docs/evidence/ev4/audits-2026-09-09-controlled-series/spec-audit.md`.

## ENGINEERING AUDIT

**FAIL at audit time.** `EV4-ENG-001` and `EV4-ENG-002` were MAJOR. Both were corrected and tested afterward. A re-audit was not run because the post-fix performance series triggered the explicit invalid-environment STOP.

## UX AUDIT

**PASS.** No mandatory finding. UX-01 and UX-02 remain informational notes. Detailed read-only record: `docs/evidence/ev4/audits-2026-09-09-controlled-series/ux-audit.md`.

## FIXES AFTER AUDIT

- Handoff creation and Connection `lastHandoffId/state=HANDOFF` update now share one SQLite transaction. Missing-Connection linkage rolls back the Handoff.
- The Canvas projects the authoritative updated Connection to the live semantic edge after confirmation.
- Handoff destinations inside the open Inspector derive from reactive editor edges, so a newly created Connection exposes Handoff Preview immediately.
- Focus-visible styling now includes native `<summary>` controls, correcting a regression found by the EV2 harness.
- Objective legacy harness defects were corrected: EV1's obsolete sidebar selector, EV2's ambiguous Command Palette selectors, and diagnostic logging for focus/label dimensions. The frozen EV4 performance harness and Window Validity Contract were not changed.

## FINAL REGRESSION

- Final quality `quality-2026-09-09T05-48-36.887Z`: PASS — typecheck, lint, 61 test files / 195 tests, build and Electron smoke; 3 existing opt-in files/tests skipped.
- EV1 native roundtrip `2026-09-09T05-37-28.228Z`: PASS.
- EV2 continuity/native `2026-09-09T05-44-52.000Z`: PASS.
- EV3 interactions `interactions-2026-09-09T05-45-29.628Z`: PASS.
- EV3 runtime `runtime-2026-09-09T05-45-35.607Z`: PASS.
- EV4 Inspector `inspector-2026-09-09T05-45-48.727Z`: PASS.
- EV4 Connections/findings `connections-2026-09-09T05-48-00.397Z`: PASS, including immediate preview, live HANDOFF projection and restart linkage.

## EV4 FINAL STATUS

**EV4 FAIL — VALIDATION ENVIRONMENT UNSTABLE.** `EV4-PERF-001` remains OPEN. The final required performance evidence is invalid, Engineering re-audit was not allowed to proceed after that STOP, and EV4 cannot be promoted to PASS.

EV5 remains blocked and was not started. EV1–EV3 PASS, all invalid attempts, 6.38/51.21 invalid values, the retained valid 58.93/60.00/46.16 stress run, the unexplained EV3 19.62 fps anomaly, EV14 320/640 multi-run and original Gate 10 PARTIAL remain preserved. The current foreground finding is only a possible historical confounder for 19.62 fps; causality remains `UNPROVEN`.
