# EV12 Canonical Native Startup Matrix

## Formal state

- EV12: **FAIL / PENDING CERTIFICATION**
- EV13: **NOT STARTED**
- EV14: **NOT STARTED**
- Matrix status: **COMPLETE**
- Classification: **C. CANONICAL STARTUP BLOCKED**

The matrix answers only whether the required canonical startup boundary was reached reliably. It is not functional EV12 acceptance.

## Summary

| Field | Result |
|---|---|
| STATUS | COMPLETE |
| CLASSIFICATION | C. CANONICAL STARTUP BLOCKED |
| VALID_RUNS | 5 |
| READY_COUNT | 0 |
| STARTUP_FAILURE_COUNT | 5 |
| HARNESS_FAILURE_COUNT | 0 |
| HOST_FAILURE_COUNT | 0 |
| READY_TIMEOUT_COUNT | 5 |
| GPU_FATAL_COUNT | 0 |
| 0xC0000135_COUNT | 0 |
| CDP_CONNECTED_COUNT | 5 |
| CLEAN_SHUTDOWN_COUNT | 5 |
| RESIDUAL_PROCESS_COUNT | 0 |
| HOST_SANITY_BEFORE | PASS — trivial child exit 0; residual 0 |
| HOST_SANITY_AFTER | PASS — trivial child exit 0; residual 0 |

No run was retried. No STOP condition occurred before the fifth run.

## Run matrix

| Run | Parent / worker / Electron | GPU / renderer / utility | CDP | READY | Renderer milestone at timeout | GPU exits | Cleanup | Residual | Final result |
|---|---|---|---|---|---|---:|---|---:|---|
| RUN-01 | 10572 / 35372 / 34596 | 24752 / 31684 / 29920 | YES, 3690.27 ms | NO | responsive; DOM complete; preload YES; shell YES | 0 | 1 call, PASS | 0 | STARTUP_FAILURE / READY_TIMEOUT |
| RUN-02 | 10572 / 29900 / 14064 | 28020 / 33712 / 31600 | YES, 2983.58 ms | NO | responsive; DOM complete; preload YES; shell YES | 0 | 1 call, PASS | 0 | STARTUP_FAILURE / READY_TIMEOUT |
| RUN-03 | 10572 / 32164 / 22848 | 9144 / 12960 / 19152 | YES, 1907.60 ms | NO | responsive; DOM complete; preload YES; shell YES | 0 | 1 call, PASS | 0 | STARTUP_FAILURE / READY_TIMEOUT |
| RUN-04 | 10572 / 23032 / 34564 | 10748 / 34716 / 33304 | YES, 1755.34 ms | NO | responsive; DOM complete; preload YES; shell YES | 0 | 1 call, PASS | 0 | STARTUP_FAILURE / READY_TIMEOUT |
| RUN-05 | 10572 / 29800 / 21172 | 11376 / 34880 / 6044 | YES, 1918.58 ms | NO | responsive; DOM complete; preload YES; shell YES | 0 | 1 call, PASS | 0 | STARTUP_FAILURE / READY_TIMEOUT |

All renderer URLs were `file:///C:/Dev/Nodus/apps/desktop/dist/index.html`. All five had `document.readyState = complete`, a responsive renderer, initialized `window.nodus`, the `.workspace-shell`, three root children, zero page crash, and zero captured page error.

`ELECTRON_EXIT_CODE` was `null` at the worker's post-close snapshot in all five runs. This is retained rather than rewritten. The canonical close resolved once per run, and the parent subsequently confirmed no Electron, GPU, renderer, or utility residual process. Clean shutdown in this matrix therefore means completed canonical cleanup plus zero residual; it does not invent an unobserved numeric exit code.

## STARTUP_FAILURE subclassification

Pattern:

```text
RUN-01 READY_TIMEOUT
RUN-02 READY_TIMEOUT
RUN-03 READY_TIMEOUT
RUN-04 READY_TIMEOUT
RUN-05 READY_TIMEOUT
```

No timeout was subclassified as GPU failure. Each run had a live GPU PID, renderer PID, utility PID, connected CDP session, and functional renderer milestone. No GPU exit code, `0xC0000135`, Electron exit, renderer crash, CDP disconnect, page crash, or page error was captured.

## READY timeout investigation

The required stdout marker and the normal product configuration are incompatible:

1. `buildAttemptEnvironment()` sets `NODUS_SMOKE_TEST` to an empty value for the canonical EV12 fixture.
2. The preload exposes `navigation.onFlush()` and sends `nodus:continuity:ready` when the renderer registers its continuity callback.
3. `useNavigation()` registers that callback from a React effect.
4. The Electron main process listens for `nodus:continuity:ready`, but emits the literal `NODUS_DESKTOP_READY` stdout record only inside `if (process.env['NODUS_SMOKE_TEST'] === '1')`.
5. That same smoke-only branch calls `app.quit()` immediately after emitting the marker.

The native matrix correctly preserved normal configuration and therefore did not activate the smoke-only branch. Runtime evidence shows that the renderer reached the loaded application shell in every run, while the stdout oracle remained absent.

READY signal registration source evidence:

- main listener: `apps/desktop/electron/main/index.ts:87`
- smoke-only stdout marker and quit: `apps/desktop/electron/main/index.ts:276-286`
- preload signal send: `apps/desktop/electron/preload/index.cts:10-19`
- renderer registration: `apps/desktop/src/navigation/useNavigation.ts:71-81`

The exact runtime arrival of the internal `nodus:continuity:ready` IPC was not instrumented and remains **UNPROVEN**. The five renderer milestones prove application-shell progress, not that specific IPC delivery.

## Root cause

ROOT_CAUSE: **READY oracle/configuration mismatch.** The normal canonical configuration disables the only code branch that prints `NODUS_DESKTOP_READY`; enabling that branch would change the configuration and immediately terminate the app.

ROOT_CAUSE_CONFIDENCE: **HIGH for the five READY timeouts.**

This finding does not establish a product startup bug and does not explain the historical GPU incident. The historical `0xC0000135` root cause remains **UNPROVEN**.

## Controls preserved

- canonical `launchEv12ViaCdp()` used through the recovered isolated worker;
- real product-default GPU policy;
- fresh temporary userData/database per run;
- no wrapper or GPU workaround;
- no feature navigation or acceptance;
- no threshold change;
- all five attempts preserved;
- host sanity before and after;
- zero residual process after every run.

## Evidence

- `docs/evidence/ev12/canonical-native-startup-matrix/result.json`
- `docs/evidence/ev12/canonical-native-startup-matrix/run-01/`
- `docs/evidence/ev12/canonical-native-startup-matrix/run-02/`
- `docs/evidence/ev12/canonical-native-startup-matrix/run-03/`
- `docs/evidence/ev12/canonical-native-startup-matrix/run-04/`
- `docs/evidence/ev12/canonical-native-startup-matrix/run-05/`

Each run directory contains the worker result, isolated-parent result, and normalized matrix record.

## NEXT_ALLOWED_ACTION

**EV12 NATIVE CERTIFICATION REMAINS BLOCKED.**

An explicit human/normative decision is required to define a READY observation that works in normal product configuration without enabling the smoke-only quit path. Functional EV12 acceptance must not resume from this matrix as currently defined.

## STOP

Path Safety, Permission Center, Recovery, Import/Export, native performance, UX re-audit, regression, integrity, EV13, and EV14 were not executed.
