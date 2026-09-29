# EV12 Canonical Native Startup Control

## Formal state

- EV12: **FAIL / PENDING CERTIFICATION**
- EV13: **NOT STARTED**
- EV14: **NOT STARTED**
- Control status: **HARNESS INVALID / CANONICAL STARTUP UNPROVEN**

This control is not EV12 certification. Native functional acceptance was not started.

## Frozen configuration

The test-only controller is wired directly to `launchEv12ViaCdp()` and uses `createNativeScenarioState()` with the same `export-import` clean fixture preparation used by native EV12 Path Safety. The effective launch remains:

- Electron: `apps/desktop/node_modules/electron/dist/electron.exe`
- arguments: `--remote-debugging-port=0`, the desktop application path, and a fresh temporary `--user-data-dir`
- GPU: `PRODUCT_DEFAULT`
- instrumentation: `RENDERER_CDP_ONLY`
- spawn and cleanup: the canonical helper's existing `spawn()` and `close()` paths

No GPU-disabling flag, wrapper, threshold change, production change, feature navigation, or feature action was used.

The wiring test passed: `CANONICAL_STARTUP_LAUNCHER` is the same function object exported as `launchEv12ViaCdp()`.

## Execution

Pre-control host sanity passed: `cmd.exe /d /c exit 0` returned 0 and no Nodus Electron process existed.

The command `node apps/desktop/scripts/ev12-canonical-native-startup-control.mjs` ended with parent exit 1 after an unhandled internal Playwright assertion in the CDP message path. The evidence directory shows three attempted run roots. Run 1 and run 2 reached the monitor-stop marker; run 3 had begun fixture materialization. No per-run `result.json` or process-tree result was durably produced before the parent terminated.

The failure became externally observable only after the controller had already advanced to the third attempted run. The STOP was then applied immediately: runs 4 and 5 were not started.

Post-failure host sanity again passed with exit 0. A process snapshot found zero Nodus `electron.exe` processes and zero residual process-tree monitors.

## Required result fields

| Field | Result |
|---|---|
| STATUS | HARNESS INVALID / UNPROVEN |
| RUNS | 3 attempted; 0 valid; stopped before run 4 |
| READY_COUNT | UNPROVEN |
| FAIL_COUNT | UNPROVEN |
| GPU_EXIT_COUNT | UNPROVEN |
| 0xC0000135_COUNT | UNPROVEN |
| CDP_RESULTS | UNPROVEN for all three attempted runs |
| SHUTDOWN_RESULTS | UNPROVEN for all three attempted runs |
| ORPHAN_PROCESS_RESULTS | Post-failure snapshot PASS: 0 Nodus Electron, 0 monitor residual |
| CLASSIFICATION | No A-D classification is defensible; explicit harness-invalid STOP applies |
| NEXT_ALLOWED_ACTION | STOP; do not run functional acceptance |

## Why A-D was not assigned

- A requires 5/5 valid READY runs with clean GPU and shutdown; no valid run record exists.
- B requires valid evidence of a mixture of READY and startup failure; none exists.
- C requires repeated evidenced startup failure before READY; none exists.
- D requires an unreliable host; the before/after trivial-process checks both passed.

Assigning any of A-D would therefore invent a fact not preserved by the failed harness. The canonical native startup question remains **UNPROVEN**.

## Preserved evidence

- `docs/evidence/ev12/canonical-native-startup-control/result.json`
- `docs/evidence/ev12/canonical-native-startup-control/harness-failure.log`
- the untouched `run-01/`, `run-02/`, and `run-03/` attempt directories

Historical `0xC0000135` failures, the prior harness-invalid evidence, and all earlier classifications remain unchanged.

## STOP

EV12 native functional certification remains blocked. No further launch, repair, causal GPU investigation, EV13 work, or EV14 work was performed.
