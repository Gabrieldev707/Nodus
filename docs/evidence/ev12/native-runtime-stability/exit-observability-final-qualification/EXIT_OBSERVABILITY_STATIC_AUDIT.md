# EV12 Exit-Observability Static Audit

Audit scope: certification-only lifecycle code in `ev12-cdp-launch.mjs`, `ev12-canonical-harness-recovery.mjs`, and `ev12-native-runtime-stability.mjs`. No native execution or performance measurement was used for this audit.

## Exact observation mechanism

- The launcher creates the Electron child with Node `spawn()` and immediately attaches `child.once('exit', ...)` through `createProcessExitObserver()`.
- The observer records the event payload itself: integer exit code when available, signal when available, observation timestamp, and whether a bounded wait timed out.
- It does not poll `child.exitCode` to manufacture an exit observation.
- The normal shutdown path calls `page.close({ runBeforeUnload: true })`. Both the minimal fixture and the Nodus application already use Electron's `window-all-closed` to call `app.quit()`; this audit introduces no production lifecycle behavior.
- A shutdown is treated as requested only when the page was open and the close request was actually issued. An exit event already observed before that request is recorded as preexisting and cannot prove requested clean shutdown.

## State distinctions

The persisted lifecycle distinguishes:

- process running / created;
- shutdown requested and request timestamp;
- child `exit` event observed;
- exit code observed and exact code;
- exit signal observed and exact signal;
- observation timeout;
- forced termination;
- browser/fixture cleanup completion;
- clean shutdown proven.

`CLEAN_SHUTDOWN_PROVEN` requires all of the following: a real close request, no prior exit observation, a subsequently observed child `exit` event, an observed integer code equal to `0`, no signal, no timeout, no forced termination, and no shutdown-request error. Therefore `EXIT_CODE = null`, signal-only termination, timeout, forced termination, a page already closed, or a spontaneous pre-request exit cannot become clean shutdown.

## Timeout and forced termination

The bounded exit wait is 5 seconds in the live launcher. If it expires, the timeout is retained, forced termination is recorded separately, and the later cleanup event cannot promote the execution to clean shutdown. Cleanup completion and clean native exit are independent fields.

## Qualification and STOP enforcement

- Missing process-exit or exit-code authority classifies an execution as `INVALID` and yields State E.
- An observed, authoritative non-clean lifecycle can classify as a runtime failure under the existing A-E contract.
- Automated preflight failure authorizes zero native attempts.
- The canary is exactly one non-classificatory minimal attempt. A non-PASS canary authorizes zero matrix attempts.
- After a passing canary, its result and identity are durably written, then the post-canary identity is durably frozen before the first matrix launch.
- The matrix executes at most five minimal attempts, then at most five Nodus attempts only after 5/5 minimal PASS. The first FAIL or INVALID execution sets the executable STOP and leaves all remaining plans `NOT_EXECUTED_DUE_TO_STOP`.

## Scope audit

The correction changes test/certification infrastructure only. It does not change production source, Revision 1 measurement semantics or thresholds, GPU policy, Electron/Node dependencies, product launch arguments, Windows, DLLs, or PATH. Performance executions authorized by this qualification: `0`.

