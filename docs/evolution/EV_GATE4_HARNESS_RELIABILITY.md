# EV-GATE 4 — Benchmark Harness Reliability

Date: 2026-09-09  
Decision: **BENCHMARK_INVALID — EV4 remains FAIL**

## INVALID_WINDOW_STATE ROOT CAUSE

The invalid measurements came from an uncontrolled Windows foreground/minimize transition and a gap in the old harness validity oracle. The old oracle trusted `BrowserWindow.isFocused()` and `document.hasFocus()`; controlled evidence shows those values can remain `true` while Win32 reports another application as the actual foreground window.

In `diagnostic-2026-09-09T03-53-29.906Z`, the 320-node/640-connection application became hidden, minimized and unfocused during an eight-second **idle** phase. Electron recorded `move → minimize → blur` at `2026-09-09T03:53:41.603Z`. The Win32 monitor showed Chrome (`Entrega Final da Fase 1`) as foreground before and immediately after the event. No capture, pan, zoom, frame action or product command was running. The diagnostic contained no call to `minimize()` during the phase.

The later series identified the same external boundary more precisely. ChatGPT was foreground when `full-1` normal pan failed preflight. Claude was foreground when `stress-1` lost foreground during pan and when `stress-2` returned to preflight already minimized. The Win32 recovery call briefly made Nodus foreground, but the host application reclaimed foreground before measurement. The harness correctly invalidated those intervals.

Repository search found no functional Nodus path that minimizes the main window. Source/operational parity is 217 compared files with zero mismatches. Invalidation occurred in idle, pan, zoom and frame positions across retained attempts, so screenshot/capture, one gesture and scenario order are not sufficient causes. The exact external actor that issued the Windows minimize command cannot be identified from the available events and is not asserted.

Root cause classification:

- window invalidation: **external Windows foreground/minimize interaction in the active desktop session**;
- prior harness defect: **Electron/renderer-local focus was accepted without authoritative Win32 foreground state**;
- Nodus product regression: **not supported by the invalid measurements**.

## HARNESS CHANGES

- Added `benchmark-window-contract.mjs` and 20 tests covering native window, Win32 state, renderer responsiveness, document state, bounds, viewport, DPR and active Canvas surface.
- Added `window-win32-state.ps1` for explicit pre-measure recovery plus immediate Win32 verification.
- Added `window-foreground-monitor.ps1` for timestamped foreground, PID/process, visibility, minimize and bounds samples.
- Added `benchmark-window-observer.mjs` to record Electron events, renderer events and Win32 checkpoints without recovery during measurement.
- Updated the benchmark to distinguish `BENCHMARK_INVALID`, `PERFORMANCE_FAIL` and valid PASS. Invalid segments expose `fps: null`; their raw observations remain under `rawFps` and raw frame fields.
- Removed the minimize handler that restored the window during measurement.
- Added explicit `actionExecuted` tracking so a preflight-invalid frame does not attempt a structural Undo for an action that never ran. The series retains the earlier timeout that exposed this harness finding.
- Added `benchmark-ev4.mjs` and a pre-registered series runner containing exactly `full-1`, `stress-1`, `stress-2`, `stress-3`, with no automatic retry and no experimental flags.
- No functional Nodus source under renderer/Core/domain/persistence was changed in this reliability round.

## WINDOW VALIDITY CONTRACT

One recovery is permitted before a scenario/measurement and is recorded with before/after state and Win32 operation results. No recovery occurs after the measurement begins.

A segment is performance-eligible only when every available precondition, checkpoint and final observation confirms:

- target HWND exists and Electron BrowserWindow is not destroyed;
- Win32 and Electron both report visible and not minimized;
- Win32 reports the Nodus HWND as foreground when the input scenario requires focus;
- expected Win32 and Electron bounds remain unchanged;
- renderer remains responsive and `document.readyState` is complete;
- document is visible and focused;
- viewport width/height and devicePixelRatio remain unchanged;
- `.canvas-flow-surface` exists, is connected and retains expected bounds.

Native `blur/minimize/hide/move/resize/unresponsive` and renderer `blur/visibility/resize` events invalidate the segment even if the final state later appears recovered. Reason codes are retained. `BENCHMARK_INVALID` exits 2 and never participates in threshold evaluation. A valid below-threshold run exits 1 as `PERFORMANCE_FAIL`. Only fully valid measurements expose `fps` for the Performance Contract.

## REPRODUCTION RESULTS

1. `diagnostic-2026-09-09T03-53-29.906Z`: `INVALID_STATE_REPRODUCED`. Idle was invalid with `WINDOW_HIDDEN`, `WINDOW_MINIMIZED`, `WINDOW_UNFOCUSED`; capture, pan, zoom and frame phases were valid after separate pre-phase recovery.
2. `diagnostic-2026-09-09T04-05-23.408Z`: `NO_INVALID_STATE_REPRODUCED`. A Win32-verified recovery before each phase kept idle, capture, pan, zoom and frame valid. This was a diagnostic run, not a Performance Contract run. The diagnostic process required manual terminal termination after writing its result because its first sidecar lifecycle kept the parent open; the sidecar was subsequently changed to ignored/unreferenced stdio.
3. Pre-registered performance series `performance-series-2026-09-09T04-29-43.666Z`: `BENCHMARK_INVALID`. Exactly four planned runs executed; none was replaced.

## INVALID RUNS

- `full-1` — `BENCHMARK_INVALID`: normal pan did not begin because ChatGPT reclaimed Win32 foreground after recovery. All later measured segments were valid, but the complete run is invalid.
- `stress-1` — invalid window plus `RUN_OUTPUT_INVALID`: pan lost Win32 foreground to Claude; zoom and frame preconditions were invalid, with frame already minimized. A harness timeout then attempted Undo after the skipped frame action. This attempt is retained; the control-flow defect was fixed without reclassifying or rerunning it.
- `stress-2` — `BENCHMARK_INVALID`: stress pan did not begin because Claude was foreground and the Nodus HWND was hidden/minimized with minimized Win32 bounds. Zoom and frame were valid, but the run remains invalid.

Historical invalid values **6.38 fps** and **51.21 fps** remain preserved as invalid measurements. They are not used here as product performance results.

## VALID PERFORMANCE RUNS

- `stress-3` — `SCOPED_TARGET_MET`, fully valid 320 nodes / 640 connections: pan **58.93 fps**, zoom **60.00 fps**, frame drag **46.16 fps**.

Valid segments inside `full-1` also met their unchanged budgets, including reference minimum **59.16 fps** and stress minimum **39.49 fps**, but partial valid segments do not make the complete run valid and are not promoted to a gate PASS.

## PERFORMANCE REGRESSION: NO

**NO — no valid measured segment or fully valid run fell below its frozen threshold.** This means a performance regression was not confirmed. It does not convert the invalid series into performance PASS and does not prove cross-run stability.

## DETERMINISTIC GATE

**BENCHMARK_INVALID / FAIL.** Fresh quality evidence `quality-2026-09-09T04-25-51.374Z` passed typecheck, lint, build, Electron smoke and 193 tests in 61 files, with 3 existing opt-in skips. The 193 comprise the preserved 173 functional tests plus 20 new harness-contract tests. Later harness-only control-flow cleanup passed repository lint and the 20 focused tests. The required valid and reproducible complete performance series was not obtained.

## SPEC AUDIT

**NOT RUN.** Deterministic gate did not pass.

## ENGINEERING AUDIT

**NOT RUN.** Deterministic gate did not pass.

## UX AUDIT

**NOT RUN.** Deterministic gate did not pass.

## REGRESSION

The previously accepted Inspector, Connections, Handoff Preview, EV3 interaction and runtime regressions remain valid and unchanged. Fresh full quality passed before the performance series. No post-audit regression exists because audits were not permitted to start. No functional Nodus code was modified in this reliability round.

## EV4 FINAL STATUS

**FAIL.** `EV4-PERF-001` remains open as inability to complete a valid, reproducible deterministic performance series in the current active Windows desktop session. EV5 remains blocked and was not started.

EV1–EV3, the unexplained EV3 **19.62 fps (19,62 fps)** anomaly, the EV14 multi-run 320/640 requirement, the nine pre-existing EV4 performance directories, parity/integrity evidence and original Gate 10 PARTIAL status remain preserved.
