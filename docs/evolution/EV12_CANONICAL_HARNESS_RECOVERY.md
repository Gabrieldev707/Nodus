# EV12 Canonical Harness Recovery

## Formal result

**CANONICAL HARNESS VALID AGAIN**

This result validates only the test-only evidence boundary. The single real native validation returned **STARTUP_FAILURE** because `NODUS_DESKTOP_READY` timed out. It does not certify EV12 or classify a five-run startup matrix.

- EV12: **FAIL / PENDING CERTIFICATION**
- EV13: **NOT STARTED**
- EV14: **NOT STARTED**

## HARNESS_ROOT_CAUSE

Playwright 1.63.0 received a CDP message containing an `id` for which the corresponding `CRSession` callback map no longer held a callback. Its installed `_CRSession._onMessage()` implementation asserts that such an unmatched message must not contain an `id`. The assertion was dispatched from the websocket message handler through `setImmediate`, outside the controller's awaited Promise boundary. Consequently, the original same-process controller could terminate before serializing a per-run result.

The original controller also allowed a thrown attempt-level harness error to advance the run loop unless it matched a narrow host-invalid regex. That is why three attempt roots existed before the asynchronous assertion became externally visible.

## CLASSIFICATION

**C. PLAYWRIGHT INTERNAL DEFECT / VERSION INTERACTION**

Confidence: **MEDIUM**.

The precise protocol/lifecycle trigger did not reproduce in either of the two permitted diagnostics. The ownership classification is supported by the internal Playwright assertion and by the fact that the repository uses the documented `connectOverCDP` pattern: connect, select the default context, acquire its first page, and close the connected Browser. Playwright documents CDP attachment as lower fidelity than its native protocol connection, but does not document an unmatched-response assertion as an expected caller failure.

No evidence supports changing Electron, Nodus startup, GPU behavior, preload, or renderer to repair this harness boundary.

## PLAYWRIGHT_ASSERTION

Versions during the incident and diagnostics:

- Node: `v24.17.0`
- Playwright: `1.63.0`
- Electron: `44.2.0`

Original assertion path:

```text
assert (coreBundle.js:838)
_CRSession._onMessage (coreBundle.js:35014)
CRConnection._onMessage (coreBundle.js:34951)
Immediate callback / websocket dispatch (coreBundle.js:39526)
process.processImmediate
```

Both permitted diagnostic attempts connected successfully and returned from `launchEv12ViaCdp()` in roughly 2.3–2.5 seconds. Neither reproduced the assertion. Each remained in `READINESS_WAIT` until the 60-second `NODUS_DESKTOP_READY` timeout, called canonical cleanup once, and left no residual Nodus Electron process. These attempts are diagnostic only and do not classify product behavior.

## ASYNC_CONTROL_FLOW

```text
parent recovery controller
  -> spawn one isolated Node worker
       -> prepare fresh canonical fixture/database
       -> launchEv12ViaCdp()
            -> spawn canonical Electron command
            -> discover DevTools websocket
            -> chromium.connectOverCDP()
            -> default context / first page
       -> waitForDesktopReady()
       -> classify READY or STARTUP_FAILURE
       -> app.close() exactly once
       -> atomically write worker-result.json
  -> observe worker exit and captured stdout/stderr
  -> if worker died without artifact: HARNESS_FAILURE
  -> verify/clean only exact residual Nodus Electron PID(s)
  -> atomically write parent result.json
```

The OS worker boundary contains an internal asynchronous assertion even when JavaScript `try/catch` cannot intercept its origin. There is no retry inside the worker or parent.

## FIX

- Added an isolated test-only worker for one canonical launch.
- Added a parent evidence boundary that always emits a durable result when the worker exits normally, rejects, or dies without an artifact.
- Limited canonical cleanup to at most one invocation.
- Distinguished `HARNESS_FAILURE`, `STARTUP_FAILURE`, `READY`, and `CLEAN_SHUTDOWN_FAILURE`.
- Preserved full error stacks and worker stderr.
- Added exact residual-process detection and scoped cleanup.
- Sanitized the recorded launch environment; secret-like names are redacted and unrelated values are omitted.

PRODUCTION_CHANGED: **NO**  
CANONICAL_LAUNCHER_CHANGED: **NO**  
GPU_POLICY_CHANGED: **NO**

The Electron executable, arguments, cwd strategy, fresh userData strategy, renderer/preload, CDP attachment, `PRODUCT_DEFAULT` GPU policy, and `launchEv12ViaCdp()` remain canonical.

## SELF_TEST_RESULT

**PASS — 8/8**

The tests prove:

- identity with the canonical launcher;
- caught Playwright Promise rejection;
- cleanup after success and failure;
- at-most-once disconnect/close;
- explicit cleanup-failure classification;
- parent containment of a fatal worker exit without an artifact;
- durable `HARNESS_FAILURE` serialization;
- absence of GPU-disable APIs/flags in the recovery controller.

The TDD sequence was observed: the new suite first failed because the recovery module did not exist, and the environment-sanitization assertion subsequently failed before each corresponding implementation passed.

## SINGLE_NATIVE_VALIDATION_RESULT

**STARTUP_FAILURE**

- canonical launcher invoked: YES
- CDP connected: YES
- Electron PID captured: `3288`
- `NODUS_DESKTOP_READY`: NO; 60-second timeout
- feature actions: NONE
- cleanup calls: 1
- cleanup resolved: YES
- worker exit: 0 with durable `worker-result.json`
- parent durable result: YES
- GPU workaround: NONE
- captured stderr: DevTools endpoint only; no `0xC0000135` observed in this artifact

This single run is not enough to infer stable or blocked startup behavior. It only proves that the repaired harness preserves a classifiable `STARTUP_FAILURE` without losing its evidence boundary.

## RESIDUAL_PROCESS_RESULT

**PASS — zero Electron/Nodus residual processes after the validation.**

No automatic retry was performed.

## Evidence

- `docs/evidence/ev12/canonical-harness-recovery/diagnostic-01/result.json`
- `docs/evidence/ev12/canonical-harness-recovery/diagnostic-02/result.json`
- `docs/evidence/ev12/canonical-harness-recovery/single-native-validation/worker-result.json`
- `docs/evidence/ev12/canonical-harness-recovery/single-native-validation/result.json`
- `docs/evidence/ev12/canonical-harness-recovery/summary.json`

## NEXT_ALLOWED_ACTION

**STOP.** The five-run canonical startup matrix may be considered only after a separate explicit human decision. Native EV12 functional acceptance, Path Safety, Permission Center, Recovery, Import/Export, performance, EV13, and EV14 were not started in this round.
