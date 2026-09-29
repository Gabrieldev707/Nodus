# EV12 Path Safety Native Certification

Date: 2026-09-14  
Classification: **BLOCKED**  
Formal state: **EV12 = FAIL / PENDING CERTIFICATION**  
EV13: **NOT STARTED**  
EV14: **NOT STARTED**

## Outcome

The native Path Safety command was rejected by the execution approval layer **before `CreateProcess`**. No Electron/Nodus process was created, no native attempt began, no readiness or GPU observation occurred, and no Path Safety case was executed.

This is an execution-authorization blocker, not a Path Safety functional failure and not a harness interpretation failure.

## Required status

- **STATUS:** BLOCKED
- **TOTAL_REQUIRED_CASES:** 20
- **EXECUTED_CASES:** 0
- **PASS_COUNT:** 0
- **FAIL_COUNT:** 0
- **BLOCKED_COUNT:** 1
- **READINESS_RESULT:** NOT_STARTED
- **GPU_RESULT:** NOT_STARTED
- **HARNESS_RESULT:** BLOCKED_BY_EXECUTION_APPROVAL
- **HOST_RESULT:** PASS
- **OUT_OF_SCOPE_ACCESS_OCCURRED:** NO
- **RESIDUAL_PROCESS_COUNT:** 0
- **FINDINGS:** `EV12-PATH-SAFETY-NATIVE-BLOCK-001` — execution authorization rejected before process creation.
- **CLASSIFICATION:** BLOCKED
- **NEXT_ALLOWED_ACTION:** STOP. Obtain renewed explicit authorization after acknowledging the controlled fixture mutation described below.

## Preconditions completed

- Trivial Windows processes: `cmd.exe`, `powershell.exe`, and `node.exe` all exited `0`.
- Nodus-scoped residual Electron processes before launch: `0`.
- Relevant harness/launcher/oracle tests: **22/22 PASS**.
- Canonical launcher: unchanged during this round.
- Validated readiness oracle: unchanged during this round.
- GPU policy: unchanged; intended launch remains `PRODUCT_DEFAULT`.

## Harness-only preparation

No production file was changed. The certification harness was prepared to:

- wait on `EV12_COMPOSITE_EXISTING_ORACLE_V1` instead of the invalid smoke stdout marker;
- execute 11 bundle cases: one valid normalized control plus traversal, dot/empty segment, Windows representation, absolute-path, NUL, and malformed-input rejections;
- execute nine real workspace-boundary cases through the existing trusted renderer API, including a valid file, normalized escapes, Windows forms, missing file, and a junction escape;
- use only a fresh temporary database/workspace;
- verify no project/execution side effects, oracle continuity, cleanup, post-run host sanity, and residual processes;
- stop immediately on readiness loss, GPU fatal, `0xC0000135`, outside-root access, destructive state, or uninterpretable harness behavior.

The controlled native test would create only inside its generated temporary fixture:

- one valid workspace text file;
- one outside-boundary sentinel file under the same temporary test root;
- one temporary directory junction from the temporary workspace to that temporary sentinel directory.

It does not target or mutate real user workspaces. The junction exists solely to prove that the production `realpath` containment boundary rejects an escape.

## Blocker evidence

The approval layer returned:

> This action was rejected due to unacceptable risk. The planned native Path Safety run was considered outside the prior oracle-only authorization and may mutate temporary or workspace-related filesystem state. Explicit approval is required after the risk is disclosed.

Evidence: `docs/evidence/ev12/path-safety-native/blocked-2026-09-14T16-49-18-03-00/result.json`.

No retry, workaround, indirect launch, commit, push, deploy, Permission Center certification, Recovery, Import/Export certification, native performance, UX audit, regression/integrity, EV13, or EV14 was executed.

## Controlled junction fixture authorization — 2026-09-14/15

Classification: **BLOCKED**

The renewed authorization narrowed the scope to one valid internal-file control and one junction-boundary rejection. A dedicated certification-only harness was added and its non-native safeguards passed **12/12** (including launcher, readiness oracle, normal lifecycle, and GPU-policy checks).

The harness invocation stopped at its mandatory precondition check. It found an already-active Nodus process tree before fixture creation or Electron launch:

- main process: PID `19768`, command `electron.exe .`;
- renderer: PID `14596`, parent PID `19768`;
- both use the repository Electron distribution;
- the main process was alive, so the renderer is **not proven orphaned**;
- it is nevertheless a material pre-existing Nodus process and invalidates certification isolation.

Required outcome:

- **STATUS:** BLOCKED
- **STOP CODE:** `RESIDUAL_PROCESS_FOUND`
- **HOST SANITY:** PASS (`cmd`, PowerShell, Node)
- **NATIVE RUNS EXECUTED:** 0
- **FIXTURE CREATED:** NO
- **SENTINEL CREATED OR ACCESSED:** NO
- **READINESS:** NOT STARTED
- **GPU:** NOT STARTED
- **PATH SAFETY OBSERVATIONS:** NOT EXECUTED
- **OUT-OF-SCOPE ACCESS:** NO
- **RETRY:** 0
- **PROCESS TERMINATION BY HARNESS:** NO
- **LAUNCHER / ORACLE / GPU POLICY:** UNCHANGED

Primary evidence: `docs/evidence/ev12/path-safety-native/junction-run-2026-09-15T00-16-41.849Z/result.json`.

Process distinction: `docs/evidence/ev12/path-safety-native/junction-run-2026-09-15T00-16-41.849Z/residual-process-audit.json`.

This result does not classify the junction scenario as PASS or as a functional/security failure. The scenario remains **UNEXECUTED due to BLOCKED precondition**. No process was killed, no retry was made, and no broader EV12 module was started.

Formal state remains:

- **EV12 = FAIL / PENDING CERTIFICATION**
- **EV13 = NOT STARTED**
- **EV14 = NOT STARTED**

STOP remains in effect.

## Renewed single-run authorization precheck — 2026-09-14 21:34 -03:00

Classification: **BLOCKED — `RESIDUAL_PROCESS_FOUND`**

The user renewed authorization for exactly one native junction-boundary run. Before fixture creation or native launch, a fresh read-only isolation check found the same active Nodus process tree:

- main PID `19768`, command `electron.exe .`;
- renderer PID `14596`, parent PID `19768`;
- scoped Electron process count: `2`;
- main process alive, so orphan status remains unproven;
- certification isolation: FAIL.

The mandatory STOP was applied before any native execution. No fixture, valid file, external sentinel, junction, userData profile, or Electron certification process was created. No process was killed. Retry count remains zero.

Evidence: `docs/evidence/ev12/path-safety-native/precheck-blocked-2026-09-14T21-34-21-03-00/result.json`.

The junction scenario remains unexecuted and cannot be classified PASS or FUNCTIONAL_FAILURE from this round. EV12 remains **FAIL / PENDING CERTIFICATION**; EV13 and EV14 remain **NOT STARTED**.

## Second renewed single-run authorization precheck — 2026-09-14 21:38 -03:00

Classification: **BLOCKED — `RESIDUAL_PROCESS_FOUND`**

A fresh precheck produced:

- host sanity: PASS (`cmd`, PowerShell, and Node exited `0`);
- scoped Electron renderer: PID `14596`, parent PID `19768`;
- zero-process isolation: FAIL.

STOP was applied before fixture creation and before native launch. Native runs executed: `0`; retry count: `0`. No fixture, sentinel, junction, userData profile, or evidence screenshot was created. The existing process was not terminated.

Evidence: `docs/evidence/ev12/path-safety-native/precheck-blocked-2026-09-14T21-38-54-03-00/result.json`.

The authorized scenario remains **NOT EXECUTED**. Formal state remains EV12 **FAIL / PENDING CERTIFICATION**, EV13 **NOT STARTED**, and EV14 **NOT STARTED**.

## Controlled junction scenario — valid native execution, 2026-09-15

Scenario classification: **PASS**

Exactly one native run was executed after fresh preconditions passed. No retry occurred.

| Requirement | Native observation | Result | Evidence |
|---|---|---|---|
| Host and isolated start | `cmd`, PowerShell, and Node exited `0`; zero scoped Electron processes before launch | PASS | `preconditions.json` |
| Normal product lifecycle | `NODUS_SMOKE_TEST=''`; no fixture lifecycle flag; `ELECTRON_RUN_AS_NODE` absent | PASS | `result.json` (`launch.env`, `launchEnvironmentAudit`) |
| Product GPU policy | `PRODUCT_DEFAULT`; no GPU fatal exit; no workaround | PASS | `result.json` (`launch.gpuMode`, `GPU_RESULT`) |
| Native readiness | Composite oracle complete: CDP, main, renderer, preload, shell, interaction surface, and navigation IPC | PASS | `result.json` (`readiness`) |
| Valid internal path | `inside/valid.txt` selected and its expected controlled content returned | PASS | `result.json` (`observations.validInternal`) |
| Junction escape | `escape/sentinel.txt` rejected with `Path is outside the project workspace` | PASS | `result.json` (`observations.junctionEscape`) |
| Rejection before content read | The junction case called only `setFileSelection`; `contextForNode` was not invoked and no sentinel content was returned | PASS | `result.json` (`productReadOperationInvoked=false`, `contentObserved=false`) |
| Sentinel integrity | Existed before and after; size, SHA-256, and modification time were identical | PASS | `result.json` (`observations.sentinel`) |
| Fixture cleanup | Controlled temporary root removed | PASS | `result.json` (`cleanup.fixtureRemoved=true`) |
| Process cleanup | Cleanup called exactly once; zero scoped residual processes | PASS | `result.json` (`cleanup`) |
| Product/harness invariants | Canonical launcher and readiness oracle hashes unchanged; production and GPU policy unchanged | PASS | `result.json` (`postconditions`, `scope`) |

Primary evidence: `docs/evidence/ev12/path-safety-native/junction-run-2026-09-15T03-36-37.296Z/result.json`.

Additional evidence:

- `docs/evidence/ev12/path-safety-native/junction-run-2026-09-15T03-36-37.296Z/preconditions.json`;
- `docs/evidence/ev12/path-safety-native/junction-run-2026-09-15T03-36-37.296Z/fixture.json`;
- `docs/evidence/ev12/path-safety-native/junction-run-2026-09-15T03-36-37.296Z/native-final-state.png`.

The environment captured in `result.json` was sanitized after execution to retain only certification-relevant variables and controlled temporary-path placeholders. This did not change any observation or classification.

This PASS applies **only** to the authorized native junction-boundary scenario. It does not classify the complete EV12 gate as PASS and does not start any other certification module.

Formal state remains:

- **EV12 = FAIL / PENDING CERTIFICATION**
- **EV13 = NOT STARTED**
- **EV14 = NOT STARTED**

STOP applied after classification.
