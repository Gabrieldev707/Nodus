# EV12 Performance Harness Failure Root-Cause Audit

Date: 2026-09-15  
Mode: forensic, preserved evidence and source only  
Formal state: **EV12 = FAIL / PENDING CERTIFICATION**  
EV13: **NOT STARTED**  
EV14: **NOT STARTED**

## Executive finding

- **FIRST_DIVERGENCE:** the `permission-ui` adapter returned a non-STOP, non-observable result without `ready`, `readinessOracle`, `launch`, metrics, timing markers, or a durable `raw.file`. The validator then discarded the returned `raw.error`/`stack` and derived the five top-level failures from absent fields and defaults.
- **ROOT_CAUSE_CLASSIFICATION:** **H. EVIDENCE INSUFFICIENT / UNPROVEN**.
- **ROOT_CAUSE_CONFIDENCE:** **HIGH** that the preserved bundle cannot distinguish the underlying exception; **LOW** for any specific material cause before evidence loss.
- **CONFIRMED HARNESS DEFECT:** failure-path evidence propagation and lifecycle accounting are incomplete. This is a validator/adapter observability defect, but the preserved evidence does not prove that it was the original exception that interrupted the native path.
- **NATIVE STARTUP / READINESS FAILURE:** **UNPROVEN**.
- **COMPOSITE ORACLE DEFECT:** **NOT PROVEN**; the already validated oracle contract is not reopened.
- **GPU FAILURE / `0xC0000135`:** **NOT OBSERVED** in this run.
- **NEXT_ALLOWED_ACTION:** authorize a test-only repair that preserves the first exception and stage/lifecycle evidence before any new native validation.

## Evidence basis

- Failed run: `docs/evidence/ev12/native-certification-recovery/harness-validity-2026-09-15T05-14-45.990Z/`.
- Native result: `native-non-classificatory/native-non-classificatory.json:1-94`.
- Preconditions: `native-non-classificatory/native-preconditions.json:1-24`.
- Adapter: `apps/desktop/scripts/ev12-performance-native.mjs:250-282`.
- Native validity state machine: `apps/desktop/scripts/ev12-performance-validity-native.mjs:86-178`.
- Final validity state machine: `apps/desktop/scripts/validate-ev12-performance-harness.mjs:19-45`.
- CDP launcher: `apps/desktop/scripts/ev12-cdp-launch.mjs:16-51`.
- Oracle: `apps/desktop/scripts/ev12-native-readiness-oracle.mjs:36-126`.
- Validated oracle contract: `docs/evolution/EV12_NATIVE_READINESS_ORACLE.md:8-31`.
- Performance protocol: `docs/evolution/EV12_PERFORMANCE_PROTOCOL_ADDENDUM.md:33-51,78-100,141-167`.

## TIMELINE

| Stage | Status | Preserved observation | Interpretation |
|---|---|---|---|
| Validator start | REACHED | Evidence directory stamp `2026-09-15T05-14-45.990Z` | Outer validator began. |
| Automated validity tests | REACHED | `68/68 PASS`; artifact written `05:14:59Z` | Pure/controlled contracts passed before native path. |
| Native validator entry | REACHED | `nativeRunsExecuted=1`, preconditions artifact | Native validity function ran. |
| Host sanity before | REACHED | cmd, PowerShell and Node all exit `0` | Host precondition passed. |
| Residual-process precheck | REACHED | `residualBefore=[]` | No preexisting scoped Electron process. |
| Fixture preparation | REACHED | `nativeRunsExecuted` is incremented only after `createNativeScenarioState` resolves; controlled raw directory exists | Canonical fixture load/materialization completed sufficiently to return state. |
| Scenario selection | REACHED | `measurement.scenario="permission-ui"` | Correct non-classificatory scenario selected. |
| Launcher invocation | REACHED | Adapter necessarily calls `launchPrepared`, which calls `launchEv12ViaCdp` before any UI step | Invocation was attempted. |
| Electron process creation | UNKNOWN | No PID, `launchProcess`, exit code, stdout or stderr survived | `spawn()` was reached in source flow, but successful Windows process creation is not evidenced. |
| CDP endpoint / connection | UNKNOWN | `oracle=null`, no raw launch record | No durable endpoint or connection observation. |
| Composite oracle evaluation | UNKNOWN | `oracleReady=false` is computed from `rawRecord?.readiness?.oracleReady === true`; `rawRecord=null` | This is a default caused by missing raw evidence, not a preserved negative oracle observation. |
| Renderer/preload/shell/navigation observations | UNKNOWN | No `readiness.requiredComponents` object exists | No component result survived. |
| Collector initialization | UNKNOWN | No timing markers; `clockId=null` | It may never have started, or markers may have been created and discarded by a later exception. |
| Counter initialization | UNKNOWN | No metrics persisted | It may never have completed, or metrics may have been discarded before successful return. |
| Permission Center interaction | UNKNOWN | No screenshot, locator result, or stage checkpoint | Not provable. |
| `bundle.exportProject` | UNKNOWN | No operation/result artifact | Not provable; no controlled export artifact survived. |
| GPU observation | NOT_REACHED | `gpuResult=NOT_STARTED`; GPU evaluation runs only when `output.launch` exists | Validator did not execute GPU evidence validation. This says nothing about whether a GPU subprocess existed. |
| Launch cleanup registration | UNKNOWN | Successful `launchPrepared` would create `launch.cleanup`; no launch object was preserved | Registration cannot be established. |
| Launch cleanup execution | UNKNOWN | Adapter `finally` always calls `closePerformanceLaunch(launch)`, but catch output does not retain the cleanup object | `cleanupCount=0` is an accounting default, not proof that close did not execute. |
| Temporary fixture cleanup | REACHED | `fixtureRemoved=true`, `cleanupError=null` | Outer fixture removal passed. |
| Host sanity after | REACHED | cmd, PowerShell and Node all exit `0` | Host remained sane. |
| Residual-process postcheck | REACHED | `residualProcessCount=0` | No scoped material orphan remained. |
| Validator termination | REACHED | Native result `FAIL`; outer process exit `1` | Classification completed and STOP applied. |

The raw attempt directory was created at `05:15:06Z`; the native result was written at `05:15:52.627Z`. The approximately 46-second interval does not uniquely identify a 60-second CDP timeout or a 30-second UI locator timeout. Timing correlation is therefore not promoted to causality.

## FIRST_DIVERGENCE

Expected control flow was:

`permission-ui adapter -> launch -> composite readiness -> UI actions -> metrics/markers -> preserveLaunch(raw.file) -> cleanup -> validation`

Observed control flow first becomes distinguishable at the adapter boundary:

`permission-ui adapter -> unknown internal exception before durable successful return -> { observable:false, reason, raw:{error,stack} } -> raw.error dropped -> defaults converted to multiple FAIL reasons`

This correspondence is proved by source structure:

1. `runPermissionUiAttempt` has only three result families: success, explicit STOP, or non-STOP `observable:false` catch (`ev12-performance-native.mjs:250-282`).
2. The preserved result has `stop=null`, an output-derived `measurement` object, but no metrics, markers, launch or raw file (`native-non-classificatory.json:79-84`).
3. `runSingleNonClassificatoryNativeValidation` reads only `output.raw.file`; it does not copy `output.reason`, `output.raw.error`, `stack`, `launchLog`, or `launchProcess` (`ev12-performance-validity-native.mjs:124-174`).

The exact earlier failing operation remains **UNPROVEN** within the interval from `launchPrepared(state.primary)` through `preserveLaunch(...)` (`ev12-performance-native.mjs:253-270`).

## ROOT_CAUSE_CLASSIFICATION

**H. EVIDENCE INSUFFICIENT / UNPROVEN**

This classification is required because the underlying exception was caught but not preserved. Choosing A, B, C, D, E, F, or G as the material root cause would exceed the evidence. A failure-path state-machine/evidence defect is independently proven and explains why the root cannot be resolved from this run.

## ORACLE_ANALYSIS

The certified `EV12_COMPOSITE_EXISTING_ORACLE_V1` is the conjunction of seven existing signals. No preserved evidence from this failed run contradicts its prior certification.

| Component | Expected | Observed | Source of observation | Result |
|---|---|---|---|---|
| CDP connected | `app.endpoint` present | No endpoint persisted | Oracle source; failed result | UNKNOWN |
| Main process alive | `app.process.exitCode === null` | No PID/exit state persisted | Oracle source; failed result | UNKNOWN |
| Canonical renderer frame complete | canonical URL + DOM complete | No renderer URL/DOM state | Oracle source; failed result | UNKNOWN |
| Preload ready | runtime `Nodus` + navigation method | No renderer evaluation | Oracle source; failed result | UNKNOWN |
| App shell ready | `main.workspace-shell` present | No DOM observation | Oracle source; failed result | UNKNOWN |
| Interaction surface ready | Permission Center button present | No DOM observation | Oracle source; failed result | UNKNOWN |
| Navigation IPC ready | snapshot arrays/preferences shape | No IPC observation | Oracle source; failed result | UNKNOWN |

Decision matrix:

- A. Application failed readiness: **UNPROVEN**.
- B. Adapter implemented the oracle incorrectly: **NOT PROVEN**; it calls the certified waiter.
- C. Adapter observed correct signals incorrectly: **UNPROVEN**.
- D. Evidence was lost before oracle evaluation completed: **PROVEN at or before persistence**, but whether evaluation itself completed is unknown.
- E. Earlier harness failure prevented evaluation: **POSSIBLE / UNPROVEN**.
- F. Overall: **UNPROVEN**.

`oracleReady=false` is therefore a validator default, not evidence of an oracle-negative application state.

## COLLECTOR_ANALYSIS

- The collector begins only after `launchPrepared` returns, which itself requires the composite oracle to return ready.
- `permissionCenterOpen.t0` begins immediately before clicking Permission Center; `pendingRequestRender.t0` begins immediately before `bundle.exportProject`.
- A successful output returns both metrics and same-clock markers only after both visible states are observed.
- The failed catch path returns neither markers nor metrics. The upper validator cannot determine whether no collector started or a later exception caused already-created local markers to be discarded.

Conclusion: **COLLECTOR_INVALID is a cascade/default classification, not an independently demonstrated collector defect.**

## COUNTER_ANALYSIS

- Counter validity is computed only from the final returned metric object.
- The two expected keys are `permissionCenterOpen` and `pendingRequestRender`.
- Because the catch path returned no metrics, `counterValidity` defaulted to FAIL.

Conclusion: **COUNTER_INVALID is a cascade/default classification. No counter execution failure is independently evidenced.**

## GPU_ANALYSIS

`gpuResult` starts as `NOT_STARTED`. GPU validation runs only inside `if (output?.launch)`. The catch result omitted `launch`, so that branch was not executed. Both native and outer state machines then require `PRODUCT_DEFAULT_NO_FATAL_EXIT` and emit `GPU_VALIDATION_FAILED` for any other value.

Conclusion: **GPU_VALIDATION_FAILED means required GPU evidence was absent because GPU validation was not reached. It is not an actual GPU failure.** No `0xC0000135`, GPU fatal exit, or historical causal relationship is present in the preserved run.

## CLEANUP_ANALYSIS

- `launch.cleanup` is registered only after `launchEv12ViaCdp` and readiness both succeed inside `launchPrepared`.
- The adapter's `finally` always calls `closePerformanceLaunch(launch)`.
- On a non-STOP catch, however, the returned `raw` object contains only error/stack. It does not retain `launch.cleanup`; the upper layer therefore defaults `cleanupCount` to `0` and `cleanupResult` to FAIL.
- Separately, the outer native validator removed the controlled temporary fixture and found zero scoped residual processes. The CDP launcher also calls `child.kill()` on its own catch path.

Conclusion: **contractual cleanup accounting failed; actual launch cleanup is UNKNOWN; actual final residual state is PASS (zero).** `CLEANUP_INVALID` is not proved to be the primary interruption.

## EXIT / PROCESS EVIDENCE

| Question | Finding |
|---|---|
| Was launcher code invoked? | REACHED by deterministic source flow after `nativeRunsExecuted=1`. |
| Was Electron actually created? | UNKNOWN. `spawn()` was attempted, but successful CreateProcess is not evidenced. |
| Electron PID | UNAVAILABLE. |
| Renderer/GPU/utility creation | UNKNOWN. |
| CDP connection state | UNKNOWN. |
| Process disappearance timing | UNKNOWN. |
| Who terminated/observed termination? | UNKNOWN. Possible owners include the CDP launcher catch, adapter finally, natural exit, or failed process creation; none is evidenced. |
| Why is Electron exit code absent? | The adapter catch returned diagnostic data only in memory, and the upper validator neither persisted it nor copied `error.launchProcess`; the CDP launcher also snapshots exit state immediately after `kill()`, before guaranteeing final exit. |
| External validator exit | `1`, caused by final harness status not being PASS. |

## AUTOMATED_VS_NATIVE_DIFFERENTIAL

| Behavior | Automated path | Native path | Difference | Potential causality |
|---|---|---|---|---|
| Composite oracle | Fake page/app with all seven values supplied | Requires real CDP, Electron page, preload, DOM and IPC | No real lifecycle in unit test | Can hide integration failure; actual locus unknown. |
| CDP | Tests only launch-spec construction | Spawns Electron, parses stderr endpoint, connects Playwright | No test exercises real endpoint/error propagation | High relevance to missing evidence. |
| Electron lifecycle | Mock `process.exitCode`, mock close | Real child/process tree | No real CreateProcess, exit race or child error coverage | High relevance. |
| Collector clock | Synthetic markers/objects | Local `performance.now()` around real UI actions | No native visible-state wait in validity unit tests | Could hide UI-path exception, not proved. |
| Counters | Complete fabricated metric object | Depends on full adapter success return | Failure paths are not tested for partial preservation | Explains cascade defaults. |
| Cleanup ownership | Mock close changes exit code synchronously | Launcher catch, adapter finally and outer fixture cleanup are separate owners | No test covers failure before/after launch assignment or asynchronous exit | Explains `cleanupCount=0` ambiguity. |
| GPU observation | Valid launch object and explicit strings | Depends on preserved launch/log/exit evidence | Missing launch is mislabeled as GPU validation failure | Cascade label, not GPU evidence. |
| Permission Center | Not exercised by these 68 tests as a real Electron UI | Real locator sequence and pending cards | Locator/action failures possible but unpreserved | Possible, unproven. |
| `bundle.exportProject` | Not executed through real preload/IPC/UI in harness-validity tests | Called from renderer after UI opens | Real permission/IPC path absent from automated proof | Possible, unproven. |

The 68/68 result proves pure contracts, fixture logic, mocked oracle behavior and synthetic validity classification. It does not prove the integrated native adapter failure path or its durable diagnostics.

## CASCADE_MAP

```text
PRIMARY MATERIAL EXCEPTION: UNKNOWN, inside permission-ui adapter before durable success evidence
    |
    v
NON-STOP catch returns observable=false plus in-memory error/stack
    |
    v
validator drops error/stack/launchLog/launchProcess and has rawRecord=null
    |
    +--> oracle=null / oracleReady=false ------> COMPOSITE_ORACLE_INVALID
    +--> no markers / clock ------------------> COLLECTOR_INVALID
    +--> no metrics --------------------------> COUNTER_INVALID
    +--> no output.launch; GPU NOT_STARTED ---> GPU_VALIDATION_FAILED
    +--> no output.raw.cleanup; count=0 ------> CLEANUP_INVALID
```

| Current reason | Classification | Basis |
|---|---|---|
| `COMPOSITE_ORACLE_INVALID` | CASCADE / MISLEADING LABEL | Missing oracle record was converted to false; no negative oracle observation exists. |
| `COLLECTOR_INVALID` | CASCADE | Missing returned markers and clock. |
| `COUNTER_INVALID` | CASCADE | Missing returned metrics. |
| `GPU_VALIDATION_FAILED` | CASCADE / MISLEADING LABEL | GPU validation was `NOT_STARTED`; no GPU failure was observed. |
| `CLEANUP_INVALID` | CASCADE / MISLEADING LABEL | Accounting absent; fixture removal and residual state passed; actual close unknown. |

None of the five top-level reasons is independently established as the material first exception.

## MINIMUM_REPAIR_PLAN — DO NOT IMPLEMENT

### Files

1. `apps/desktop/scripts/ev12-performance-native.mjs` — certification tooling only.
2. `apps/desktop/scripts/ev12-performance-validity-native.mjs` — certification tooling only.
3. `apps/desktop/scripts/ev12-cdp-launch.mjs` — canonical certification launcher; change only if needed to preserve final child state, not launch semantics.
4. Corresponding `.test.mjs` files for the three modules above.

No production file, oracle contract, threshold, fixture, product launcher semantics or GPU policy should change.

### Exact contract to repair

- Persist the first exception immediately with stage id, timestamp, sanitized error/stack, available stdout/stderr, sanitized launch spec, PID/exit/signal and last oracle observation.
- Preserve stage checkpoints independently of successful `preserveLaunch` completion.
- Preserve cleanup ownership/count/result even when the adapter returns through catch.
- Distinguish `NOT_REACHED`, `UNKNOWN`, and observed `FAIL`; do not turn absent GPU/oracle/collector/counter evidence into functional-negative labels.
- Propagate the adapter's `reason` and raw diagnostic object into the native result and final report.
- On launcher failure, await bounded child termination before snapshotting the final exit/signal state.

### Required tests

- Error before process creation retains the exact error and stage.
- CDP endpoint timeout retains PID, logs, process state and cleanup ownership.
- Readiness timeout retains the last seven-component oracle observation.
- Exception after readiness but before `preserveLaunch` retains oracle readiness and completed stage checkpoints.
- Permission Center locator and `bundle.exportProject` failures remain distinguishable.
- Cleanup is recorded exactly once across launcher catch, adapter finally and fixture cleanup.
- Absent GPU evidence is `NOT_REACHED/UNKNOWN`, never an actual GPU-failure claim.
- Final validity preserves one primary reason and marks dependent invariants as cascade.

### Hash and recertification impact

- **EXPECTED HASH IMPACT:** harness aggregate SHA-256 changes. If `ev12-cdp-launch.mjs` changes, its source hash changes too. Product aggregate should remain unchanged.
- **NEW HARNESS SHA-256 REQUIRED:** **YES**.
- **NEW NATIVE EXECUTION REQUIRED:** **YES**, but only after automated failure-path tests pass, the new aggregate hash is frozen, and a new human authorization explicitly permits exactly one non-classificatory validation.
- The classificatory benchmark must not start automatically.

## NEXT_ALLOWED_ACTION

Human authorization is required for exactly this minimum **test-only certification-infrastructure repair**, automated verification, new harness hash freeze, and a separately authorized single native non-classificatory recertification. No repair or native execution occurred in this audit.

**STOP.**
