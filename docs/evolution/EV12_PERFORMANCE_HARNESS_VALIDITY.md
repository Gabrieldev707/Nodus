# EV12 Performance Harness Validity

## Current classification

`EV12 PERFORMANCE HARNESS VALIDITY = BLOCKED`

The certification-only performance adapter now consumes the validated `EV12_COMPOSITE_EXISTING_ORACLE_V1` rather than requiring the smoke-only `NODUS_DESKTOP_READY` stdout marker. No production lifecycle, canonical launcher, GPU policy, threshold or canonical fixture was changed.

Automated harness-validity verification passed **68/68**. Current identities are:

- Harness SHA-256: `b96ecaec978d36e753157526142c7dbd2498a5aebf2d47c4b9390a26ec1454cb`
- Fixture SHA-256: `9bad1b5c01d7b8cabde53fe1864cac24ab509b9fab73ca4e8afb7160b591a960`
- Product SHA-256: `54271f6052c0e69f2fec5a1f820a4b334ed986db56b49cf06b21e2d42b51a4b0`
- Build SHA-256: `86a0d036aba74f2434a6fc807289fdb140c1b6d261a336f582f550e096d77616`

The required single native non-classificatory validation did not execute. The execution environment rejected the command before process creation. Native runs: `0`; retries: `0`. No workaround or indirect execution was attempted.

Evidence: `docs/evidence/ev12/native-certification-recovery/harness-validity-2026-09-15T01-26-53.777-03-00/`.

EV12 remains **FAIL / PENDING CERTIFICATION**. Classificatory native performance did not begin. EV13 and EV14 remain **NOT STARTED**.

`NEXT_ALLOWED_ACTION: STOP — renewed native-process execution permission is required.`

## Native-validation preflight — 2026-09-15T02:09:06-03:00

Renewed native-process authorization was received for exactly one non-classificatory launch, but it explicitly prohibited Permission Center, Import/Export and harness modification. Preflight inspection proved that the authorized harness SHA-256 `b96ecaec978d36e753157526142c7dbd2498a5aebf2d47c4b9390a26ec1454cb` selects `permission-ui`, opens Permission Center, and invokes `window.nodus.bundle.exportProject` during its sole validation path.

This is an authorization-scope conflict. STOP was applied before Electron launch: native runs `0`, retries `0`, scoped residual processes `0`. The prior process-authorization blocker remains preserved without reinterpretation.

Current classification remains:

`EV12 PERFORMANCE HARNESS VALIDITY = BLOCKED`

Evidence: `docs/evidence/ev12/native-certification-recovery/harness-native-validation-preflight-2026-09-15T02-09-06.184-03-00/`.

## Authorized single native validation — 2026-09-15T05:14:45.990Z

The expanded operational authorization was consumed exactly once by the authorized harness SHA-256 `b96ecaec978d36e753157526142c7dbd2498a5aebf2d47c4b9390a26ec1454cb`. The run was non-classificatory, used the canonical configuration, and performed no retry.

Current classification:

`EV12 PERFORMANCE HARNESS VALIDITY = FAIL`

- Automated harness-validity tests: **PASS** (`68/68`; runner exit code `0`).
- Native runs: `1`; retries: `0`; classificatory benchmark: **NOT STARTED**.
- Composite oracle: **FAIL** (`oracleReady=false`; `COMPOSITE_READINESS_MISSING`).
- Collector: **FAIL**; counters: **FAIL**.
- GPU observation: `NOT_STARTED`. The derived reason `GPU_VALIDATION_FAILED` records missing valid GPU evidence; it does not establish a GPU-fatal event or `0xC0000135`.
- Cleanup contract: **FAIL** (`cleanupCount=0`), while the temporary fixture was removed and the post-run scoped residual-process count was `0`.
- Host checks: **PASS** before and after the attempt.
- Threshold integrity: **PASS**.
- Production, launcher, oracle source and GPU policy: unchanged according to the captured manifests.
- Electron exit code: not recorded by the native-validation result; the outer harness validator exited with code `1`.

Classification reasons preserved exactly: `COMPOSITE_ORACLE_INVALID`, `COLLECTOR_INVALID`, `COUNTER_INVALID`, `GPU_VALIDATION_FAILED`, `CLEANUP_INVALID`.

Evidence: `docs/evidence/ev12/native-certification-recovery/harness-validity-2026-09-15T05-14-45.990Z/`.

EV12 remains **FAIL / PENDING CERTIFICATION**. EV13 and EV14 remain **NOT STARTED**.

`NEXT_ALLOWED_ACTION: STOP`

## Observable-harness native validation — 2026-09-15T16:03:55.190Z

The separately authorized execution under observable harness identity
`58e9fd76f66166a16d030bf2ea3f6cb8636f8fa9bfcb1a9e9e067c22cfe13749`
was consumed exactly once. No retry or classificatory benchmark was started.

`EV12 PERFORMANCE HARNESS VALIDITY = BLOCKED`

- **HARNESS_SHA256:** `58e9fd76f66166a16d030bf2ea3f6cb8636f8fa9bfcb1a9e9e067c22cfe13749`
- **AUTOMATED_TESTS:** `PASS — 93/93`
- **NATIVE_EXECUTIONS:** `1`
- **RETRIES:** `0`
- **FIRST_DIVERGENCE:** during `permission-ui`, the expected `Allow once` control for the pending `Export project backup` request was not observed within 30 seconds.
- **PRIMARY_ERROR:** `TimeoutError — locator.waitFor: Timeout 30000ms exceeded`
- **PRIMARY_ERROR stage/source:** `SCENARIO_STARTED` / `permission-ui-adapter`
- **LAST_SUCCESSFUL_CHECKPOINT captured with PRIMARY_ERROR:** `SCENARIO_STARTED`
- **PROCESS_CREATED:** `true`; Electron PID `26108`; renderer PID `7612`; GPU PID `26332`; utility PID `27224`.
- **CDP_CONNECTED:** `true`
- **ORACLE_READY:** `true` using `EV12_COMPOSITE_EXISTING_ORACLE_V1`; all required oracle components were `true`.
- **COLLECTOR_RESULT:** `PENDING`
- **COUNTER_RESULT:** `PENDING`
- **SCENARIO_RESULT:** `NOT_COMPLETED`; no `SCENARIO_COMPLETED` checkpoint was reached.
- **GPU_RESULT:** `NOT_STARTED`; this is not a GPU failure and no `0xC0000135` was reported.
- **CLEANUP_RESULT:** `FAIL`; cleanup was registered and started, `cleanupCount=1`, no cleanup exception was captured, fixture removal passed, and scoped residual processes were `0`. Electron exit remained `NOT_OBSERVED`, so the cleanup result is preserved without causal inference.
- **ELECTRON_EXIT_CODE:** `NOT_OBSERVED`
- **VALIDATOR_EXIT_CODE:** `1`
- **RESIDUAL_PROCESS_COUNT:** `0`
- **HOST_SANITY_BEFORE:** `PASS` (`cmd`, PowerShell and Node all exit `0`)
- **HOST_SANITY_AFTER:** `PASS` (`cmd`, PowerShell and Node all exit `0`)
- **PRODUCTION_CHANGED:** `false`
- **LAUNCHER_CHANGED:** `false`
- **ORACLE_CHANGED:** `false`
- **GPU_POLICY_CHANGED:** `false`
- **THRESHOLDS_CHANGED:** `false`
- **FIXTURE_CHANGED:** `false`; frozen fixture identity matched and the temporary fixture was removed.
- **CLASSIFICATORY_BENCHMARK_STARTED:** `false`

Failure separation:

- **PRIMARY FAILURE:** scenario timeout described above.
- **SECONDARY FAILURE:** cleanup accounting/result is `FAIL` with exit code `NOT_OBSERVED`, despite exactly one cleanup call and zero residual processes.
- **CASCADE:** no oracle, collector, counter or GPU default was promoted to an additional root cause. Final reason: `NATIVE_PRIMARY_ERROR:HARNESS_MATERIAL_ERROR`.
- **NOT_STARTED:** GPU validation and classificatory benchmark.
- **UNKNOWN / NOT_OBSERVED:** Electron exit code and the cause of the missing pending-request control.

Evidence: `docs/evidence/ev12/native-certification-recovery/harness-validity-2026-09-15T16-03-55.190Z/`.

`NEXT_ALLOWED_ACTION: STOP — diagnose the preserved permission-ui scenario divergence and cleanup accounting only under separate human authorization. Classificatory native performance may not begin.`

Formal state remains:

- **EV12 = FAIL / PENDING CERTIFICATION**
- **EV13 = NOT STARTED**
- **EV14 = NOT STARTED**

## Measurement Boundary Revision 1 validation — 2026-09-21

The authorized human decision moved click driven product response starts to actual trusted input dispatch and retained automation preparation separately. The implementation, contract, tests, and versioned amendment are recorded in `EV12_PERFORMANCE_MEASUREMENT_BOUNDARY_REVISION_1.md`.

The new 30-file harness manifest froze aggregate SHA-256 `971108280fc8b5eecb8189a0eeb3ae078ff107f18ce221d46b3d1c48b8298780`. Product `b58422caed98c67cf67642abe873a16514cfce4b0a790a252a5919b04eb4883b`, build `f905ecb2cfffb2735a9f87f1c598c50f8feb42b0f67917c07bb31930b05d0c9e`, fixture `9bad1b5c01d7b8cabde53fe1864cac24ab509b9fab73ca4e8afb7160b591a960`, launcher `ff0945a78184177f7054731a6191b87722fd07d4022b4903c7baa3a4a1cb9334`, oracle `cc9cd59e691a98c48e8816ad7002bf87328a892a3f43215bfc22b0d44f8012e4`, thresholds, and `PRODUCT_DEFAULT / RENDERER_CDP_ONLY` policy matched the authorized inputs. `PRODUCTION_CHANGED=false`.

Automated gates passed: the frozen validator subset was 110/110; the combined harness plus automated Path Safety regression was 119/119; permission and Activity focused tests were 8/8; typecheck, scoped lint, and build passed.

Exactly one native nonclassificatory validation ran with zero retries. It stopped at `CDP_CONNECTING`: the endpoint connected and disconnected with code 1006 before `connectOverCDP` completed, and retained launch evidence classified `STATUS_DLL_NOT_FOUND` (`0xC0000135`). Composite oracle, collector, counters, default GPU observation, and timing decomposition remained `NOT_STARTED`. Host sanity was `PASS`; the controlled fixture was removed; scoped residual Electron processes were zero. Cleanup of a registered launch was `NOT_STARTED` because launch construction did not complete.

**EV12 PERFORMANCE HARNESS VALIDITY = BLOCKED.** Evidence: `docs/evidence/ev12/performance-measurement-boundary-revision-1/harness-validity-2026-09-21T05-10-20.601Z/`. Under the authorized condition D, classificatory performance was not started.

`NEXT_ALLOWED_ACTION: STOP — recover normal product-default Electron/CDP startup under separate authorization before another native harness validation.`

Formal state remains:

- **EV12 = FAIL / PENDING CERTIFICATION**
- **EV13 = NOT STARTED**
- **EV14 = NOT STARTED**

## Aggregate revalidation after lint contract reconciliation — 2026-09-20

The authoritative current-phase lint contract and the 49 repository-wide errors were reconciled in `docs/evolution/EV12_LINT_GATE_RECONCILIATION.md`. The current Path Safety change introduced zero lint errors. Scoped lint on `acceptance-ev12-path-safety.mjs` and its test passed; the global lint failure remains recorded debt and was not a frozen harness-validity prerequisite. No waiver was used.

The frozen 28-file aggregate harness identity remained `2c8b234a0ac3958569fb30b170f076cc93fb00ec92e0fe17a0aceca2a446e024`. Product, build, fixture, launcher, oracle, thresholds and GPU policy matched the frozen manifest; the freeze is at `docs/evidence/ev12/lint-gate-reconciliation/reconciliation-2026-09-20T17-37-37Z/freeze.json`. Automated gates passed: harness/Path Safety Node tests 116/116, permission/IPC tests 10/10, desktop typecheck, and authoritative scoped lint.

Exactly one native **non-classificatory** validation ran for that identity, with zero native retries: `docs/evidence/ev12/native-certification-recovery/harness-validity-2026-09-20T17-40-58.746Z/result.json`. Its aggregate status is `PASS`; its 107 internal tests passed. Process creation, CDP, composite oracle, controlled fixture, structurally matched permission, `ALLOW_ONCE`, resumed and completed export, scenario, collector, counters, default GPU, cleanup, fixture removal, zero scoped residual Electron processes, and host sanity passed. No unexpected native Save Dialog was observed. The separate Path Safety gate remained 20/20 PASS at `docs/evidence/ev12/native-certification-recovery/path-safety-2026-09-20T16-03-24.910Z/result.json`.

**EV12 PERFORMANCE HARNESS REVALIDATION = PASS.** This validates the measurement harness and entry prerequisites, not the eventual metric thresholds. The subsequent single classificatory benchmark completed `FAIL` on three valid slow metrics; see `docs/evolution/EV12_CLASSIFICATORY_NATIVE_PERFORMANCE.md`. EV12 remains `FAIL / PENDING CERTIFICATION`; EV13 and EV14 remain `NOT STARTED`.

## Aggregate revalidation preflight — 2026-09-20T16:17:25Z

After the separate Path Safety `PASS`, the current 28-file aggregate harness candidate is `2c8b234a0ac3958569fb30b170f076cc93fb00ec92e0fe17a0aceca2a446e024`. Comparing it with the previously validated `49b4bda07fc386daa9eb5cbb026c68aa0c83f54284989914e8e065ec466bae2b` manifest found exactly one changed aggregate file, `acceptance-ev12-path-safety.mjs`, classified as `PATH_SAFETY_CERTIFICATION_CHANGE`. It is hashed by the aggregate validator but is not runtime-imported by the performance benchmark or native performance adapter. Its changed fixture, junction, import-alert and cleanup code affects Path Safety certification only. It has no runtime path to performance startup, readiness, scenario or process lifecycle, permission/export flows, collector, counters, GPU validation, cleanup, benchmark measurements, clock, visible-state observation or threshold evaluation; it does change the aggregate identity gate. Product, build, fixture, launcher, oracle, thresholds and GPU policy matched the prior evidence.

The applicable Node harness and Path Safety suite passed **116/116** tests; focused permission/IPC Vitest passed **10/10**; desktop typecheck and lint of the changed Path Safety and selected performance scripts passed. The repository `pnpm lint` gate failed with **49 pre-existing errors** in unchanged certification scripts and historical evidence fixtures, including the frozen readiness oracle. The user-required condition that all applicable automated gates pass was therefore not met. Repairing the oracle or repository lint configuration would change a frozen identity outside this revalidation. No identity was frozen for native revalidation, no non-classificatory native execution occurred, and classificatory performance did not start. The prior harness `PASS` remains historical for its own identity; current revalidation is **BLOCKED / ROOT_LINT_FAILED**.

Preflight manifest, diff and lint output: `docs/evidence/ev12/performance-harness-revalidation/preflight-2026-09-20T16-17-25Z/`. Path Safety remains `PASS`. EV12 remains `FAIL / PENDING CERTIFICATION`; EV13 and EV14 remain `NOT STARTED`.

## EBUSY differential and new harness identity — 2026-09-20T07:06:13.392Z

The synthetic Windows matrix reproduced `EBUSY / rmdir primary` when a live process held `primary` as its cwd. It did not prove the owner of the earlier native failure. A new test-only diagnostic identity, `49b4bda07fc386daa9eb5cbb026c68aa0c83f54284989914e8e065ec466bae2b`, added passive pre-delete and conditional post-EBUSY tree snapshots without a retry or cleanup policy change. The 107-test regression, lint and typecheck passed before its one non-classificatory native execution.

That new execution returned **EV12 PERFORMANCE HARNESS VALIDITY = PASS**, with one native run, zero retries, successful fixture cleanup, no residual scoped Electron processes, and passing composite oracle, collector, counters, GPU and host checks. The previous `ff378338...` failure remains a historical failure; its owner is still `UNPROVEN`. No classificatory benchmark ran. EV12 overall remains `FAIL / PENDING CERTIFICATION`; EV13 and EV14 remain `NOT STARTED`.

Differential report: `docs/evolution/EV12_EBUSY_DIFFERENTIAL_DIAGNOSIS.md`. New native evidence: `docs/evidence/ev12/native-certification-recovery/harness-validity-2026-09-20T07-06-13.392Z/`.

## Repaired-harness native-validation preflight — 2026-09-15T15:51:57.945-03:00

The authorization for one native non-classificatory validation named harness SHA-256
`337ea88d0bea8f4b8372d3e912357ae9be236c96ad03b2555732a45bcd78bfd0` and required
the structurally matched permission request to be resolved through the exact `Allow once`
control, followed by continuation of `bundle.exportProject` through its expected controlled-fixture flow.

Identity preflight passed, but contract preflight found that this frozen harness observes the
`Allow once` control and then clicks `Deny once`, recording `DENY_ONCE` in
`apps/desktop/scripts/ev12-performance-native.mjs`. Demonstrating the newly mandatory
`ALLOW_ONCE` resolution contract would therefore require a harness change, which this round
explicitly prohibits.

STOP was applied before `CreateProcess`. The authorized native attempt was not consumed.

`EV12 PERFORMANCE HARNESS VALIDITY = BLOCKED`

- **HARNESS_SHA256:** `337ea88d0bea8f4b8372d3e912357ae9be236c96ad03b2555732a45bcd78bfd0` — identity match **PASS**.
- **AUTOMATED_TEST_STATUS:** `NOT_RUN_THIS_ROUND`; the accepted repaired-harness evidence remains `99/99 PASS`.
- **NATIVE_EXECUTIONS:** `0`
- **RETRIES:** `0`
- **FIRST_DIVERGENCE:** `AUTHORIZATION_CONTRACT_MISMATCH` before `CreateProcess`.
- **PRIMARY_ERROR:** `PREFLIGHT_CONTRACT_BLOCKER` — frozen adapter resolves with `Deny once`; authorization requires resolution with `Allow once` and export continuation.
- **LAST_SUCCESSFUL_CHECKPOINT:** `FROZEN_IDENTITY_PREFLIGHT_PASSED`
- **PROCESS_CREATED:** `false`
- **CDP_CONNECTED:** `NOT_STARTED`
- **ORACLE_READY:** `NOT_STARTED`
- **CONTROLLED_FIXTURE_RESULT:** `NOT_STARTED`
- **PERMISSION_REQUEST_RESULT:** `NOT_STARTED`
- **ALLOW_ONCE_RESULT:** `NOT_STARTED`
- **COLLECTOR_RESULT:** `NOT_STARTED`
- **COUNTER_RESULT:** `NOT_STARTED`
- **SCENARIO_RESULT:** `NOT_STARTED`
- **GPU_RESULT:** `NOT_STARTED`
- **CLEANUP_RESULT:** `NOT_APPLICABLE`; no native process or temporary fixture was created.
- **ELECTRON_EXIT_CODE:** `NOT_APPLICABLE`
- **VALIDATOR_EXIT_CODE:** `NOT_RUN`
- **RESIDUAL_PROCESS_COUNT:** `NOT_MEASURED_NO_CREATEPROCESS`
- **HOST_SANITY_BEFORE / AFTER:** `NOT_RUN_NO_CREATEPROCESS`
- **PRODUCTION_CHANGED:** `false`
- **LAUNCHER_CHANGED:** `false`
- **ORACLE_CHANGED:** `false`
- **GPU_POLICY_CHANGED:** `false`
- **THRESHOLDS_CHANGED:** `false`
- **FIXTURE_CHANGED:** `false`
- **CLASSIFICATORY_BENCHMARK_STARTED:** `false`

Frozen identities observed:

- fixture: `9bad1b5c01d7b8cabde53fe1864cac24ab509b9fab73ca4e8afb7160b591a960`
- product: `54271f6052c0e69f2fec5a1f820a4b334ed986db56b49cf06b21e2d42b51a4b0`
- build: `86a0d036aba74f2434a6fc807289fdb140c1b6d261a336f582f550e096d77616`
- launcher: `ff0945a78184177f7054731a6191b87722fd07d4022b4903c7baa3a4a1cb9334`
- composite oracle: `cc9cd59e691a98c48e8816ad7002bf87328a892a3f43215bfc22b0d44f8012e4`
- GPU policy test: `a3b6272e288b930a9428b7bd1f3e852de80a37ac2878425c0952cc87f1f25738`

Evidence: `docs/evidence/ev12/native-certification-recovery/harness-native-validation-preflight-2026-09-15T15-51-57.945-03-00/result.json`.

`NEXT_ALLOWED_ACTION: STOP — separately authorize reconciliation of the frozen permission-ui adapter with the mandatory ALLOW_ONCE resolution-and-continuation contract, freeze a new harness identity, and validate its automated tests before any native execution.`

Formal state remains:

- **EV12 = FAIL / PENDING CERTIFICATION**
- **EV13 = NOT STARTED**
- **EV14 = NOT STARTED**

## Final non-classificatory native validation — 2026-09-20T05:12:00.461Z

`EV12 PERFORMANCE HARNESS VALIDITY = FAIL`

The authorized frozen harness passed preflight: SHA-256, all 26 manifest participants,
fixture, product, build, launcher, composite oracle, thresholds, and product-default GPU
policy matched the approved identities. No scoped Electron process was present before launch.
The validator's 103/103 automated harness tests passed. Exactly one Electron native
execution was consumed, with zero retries and no classificatory benchmark.

- **HARNESS_SHA256:** `41c6ef2d89e24a0f1465ff98df68a31e7e371bfe26f9efe452e0541e65fd0009`
- **NATIVE_EXECUTIONS:** `1`; **RETRIES:** `0`
- **FIRST_DIVERGENCE:** `FIXTURE_CLEANUP_STARTED` — removal of the controlled temporary fixture failed with `EBUSY` on `C:\Users\gabriel\AppData\Local\Temp\nodus-ev12-permission-ui-46v493\primary`.
- **PRIMARY_ERROR:** `null`; **CLEANUP_ERROR:** `EBUSY: resource busy or locked, rmdir ...\primary`. The cleanup error is recorded separately and was not promoted to a scenario error.
- **LAST_SUCCESSFUL_CHECKPOINT:** `FIXTURE_CLEANUP_STARTED` at the cleanup error; the final observability snapshot advanced through `VALIDATOR_COMPLETED`.
- **PROCESS_CREATED:** `true`; **CDP_CONNECTED:** `true`; **ORACLE_READY:** `true` (`EV12_COMPOSITE_EXISTING_ORACLE_V1`).
- **CONTROLLED_FIXTURE_RESULT:** `PASS` (`CONTROLLED_FIXTURE_ACTIVE=true`, `NATIVE_SAVE_DIALOG_INTERCEPTED=false`).
- **PERMISSION_REQUEST_RESULT:** `PASS` (created, rendered, and matched by canonical structural identity).
- **ALLOW_ONCE_RESULT:** `PASS` (control ready and action triggered).
- **PERMISSION_RESOLUTION_RESULT:** `PASS` (`GRANTED`, `decisionScope=null`, resolution `ALLOW_ONCE`).
- **EXPORT_RESUME_RESULT / EXPORT_COMPLETION_RESULT:** `PASS / PASS`; the controlled output file was observed and `SCENARIO_COMPLETED` was reached.
- **COLLECTOR_RESULT / COUNTER_RESULT / SCENARIO_RESULT:** `PASS / PASS / PASS`; the native adapter output was valid. The two timing observations are non-classificatory.
- **GPU_RESULT:** `PRODUCT_DEFAULT_NO_FATAL_EXIT`.
- **CLEANUP_RESULT:** `FAIL`; cleanup was registered and invoked once. Electron cleanup reached its own `CLEANUP_COMPLETED` checkpoint, but fixture removal failed and `fixtureRemoved=false`.
- **ELECTRON_EXIT_OBSERVED:** `true`; **ELECTRON_EXIT_CODE:** `NOT_OBSERVED`; **ELECTRON_SIGNAL_CODE:** `SIGTERM`.
- **VALIDATOR_EXIT_CODE:** `1`; **RESIDUAL_PROCESS_COUNT:** `0` scoped Electron processes. The temporary fixture root remained on disk when checked after the validator returned.
- **HOST_SANITY_BEFORE / HOST_SANITY_AFTER:** `PASS / PASS` for cmd, PowerShell, and Node.
- **PRODUCTION_CHANGED:** `false`; launcher and oracle identities remained equal before and after execution; fixture artifact, build, thresholds, and GPU policy identities matched preflight.
- **CLASSIFICATORY_BENCHMARK_STARTED:** `false`.

The native and outer validators both classified `CLEANUP_INVALID`, with no other final
reason. The successful permission/export observations do not satisfy the full PASS contract
because fixture cleanup failed. The single authorized native attempt is consumed. No retry,
manual cleanup, harness change, benchmark, or subsequent gate was performed in this round.

Evidence: `docs/evidence/ev12/native-certification-recovery/harness-validity-2026-09-20T05-12-00.461Z/`.

`NEXT_ALLOWED_ACTION: STOP — investigate the preserved fixture-cleanup EBUSY evidence under separate authorization before any further native validation or classificatory performance.`

Formal state remains:

- **EV12 = FAIL / PENDING CERTIFICATION**
- **EV13 = NOT STARTED**
- **EV14 = NOT STARTED**

## Autonomous recovery investigation — 2026-09-20T05:48:04Z

`LOOP STATUS = STOP / UNPROVEN ROOT CAUSE`

The new authorization permitted up to five test-only repair iterations, each followed by
automated gates, a new frozen harness identity, and at most one native validation for that
identity. The first audit did not establish who held the controlled fixture directory at the
instant of the preserved `EBUSY` failure, so no repair iteration or new native validation
was started.

The previous run's Electron launch used the controlled `primary` directory as its cwd.
The CDP launcher can send `child.kill()` while the main child has no exit code, and the
observed main-process termination was `SIGTERM`. The harness then waits for the main
child's exit code or signal before recursively removing the fixture. It does not record a
handle-owner snapshot or confirm that every descendant released the directory first.
The production `before-quit` path performs asynchronous `core.stop()`, but the preserved
evidence cannot establish whether that shutdown completed before the signal.

The fixture remained on disk when inspected; the source run observed zero scoped residual
Electron processes after cleanup. A later process query found no relevant command line
owner. Windows `openfiles` local-object tracking was disabled, and no handle-inspection
utility was available in the checked locations. These later observations cannot identify
the historical handle owner. An Electron descendant, an interrupted SQLite lifecycle, or
an external transient handle would require materially different responses. Applying a
cleanup delay, retry, forced deletion, or lifecycle change now would be speculative.

- **ROOT_CAUSE / OWNERSHIP:** `UNPROVEN / UNPROVEN`
- **LOOP_ITERATIONS:** `0` repairs; **HARNESS_IDENTITIES_CREATED:** `0`
- **NATIVE_EXECUTIONS in this loop:** `0`; **RETRIES:** `0`
- **FINAL_HARNESS_SHA256:** `41c6ef2d89e24a0f1465ff98df68a31e7e371bfe26f9efe452e0541e65fd0009` (unchanged; its historical native attempt remains consumed).
- **ROOT_CAUSES_FOUND / REPAIRS_APPLIED:** `0 / 0`
- **TDD_RED / TDD_GREEN / FOCUSED_TESTS / RELEVANT_REGRESSION / LINT / TYPECHECK:** `NOT_STARTED_NO_REPAIR`.
- **PRODUCTION_CHANGED / SPEC_CHANGED / THRESHOLDS_CHANGED / LAUNCHER_CHANGED / ORACLE_CHANGED / GPU_POLICY_CHANGED:** `false`.
- **CLASSIFICATORY_BENCHMARK_STARTED:** `false`.
- **FINAL_VALIDITY_STATUS:** `FAIL`, preserving the prior native result. **EV12_STATUS:** `FAIL / PENDING CERTIFICATION`; **EV13_STATUS / EV14_STATUS:** `NOT STARTED / NOT STARTED`.

The prior run's `FIRST_DIVERGENCE`, `PRIMARY_ERROR`, `CLEANUP_ERROR`, checkpoints, native
observations, and exit accounting remain in the timestamped source evidence above. This
investigation did not reclassify that result.

Investigation evidence: `docs/evidence/ev12/autonomous-certification-recovery/investigation-2026-09-20T05-48-04Z/result.json`.

`NEXT_ALLOWED_ACTION: STOP — determine the handle owner at the EBUSY instant before choosing a test-only repair or another native validation.`

## Handle-owner diagnostic validation — 2026-09-20T06:02:14.758Z

`EV12 PERFORMANCE HARNESS VALIDITY = FAIL`

The diagnostic-only harness identity
`ff3783384a200ef97b0a4c7959f1d826c049a4ccf664b62e737ba118c8e9cc81`
passed 56 focused tests, 106 relevant regression tests, lint, desktop typecheck, and
preflight identity checks. Exactly one non-classificatory native execution was consumed;
retries were zero. Process, CDP, composite oracle, controlled fixture, structurally matched
permission request, `ALLOW_ONCE`, export completion, collector, counters, GPU, and host
checks passed. No unexpected native Save Dialog was observed.

The first divergence was again `EBUSY` at `FIXTURE_CLEANUP_STARTED`, removing the controlled
`primary` directory. `PRIMARY_ERROR=null`; the original `CLEANUP_ERROR` was preserved.
`LAST_SUCCESSFUL_CHECKPOINT` at the error was `FIXTURE_CLEANUP_STARTED`. Cleanup and the
validator returned `FAIL` / exit code `1`; Electron exit code remained `NOT_OBSERVED` with
`SIGTERM` observed, and the scoped residual Electron process count was zero.

The immediate EBUSY snapshot queried 41 remaining fixture files through Windows Restart
Manager. The tool ran without error and returned `NO_OWNER`; only the validator Node and
diagnostic PowerShell processes appeared in its process inventory. A controlled positive
probe had identified the holding Node PID, so the mechanism was functional for registered
file handles. The owner of this directory-level `EBUSY` remains `UNKNOWN`. No repair was
attempted and the current harness identity cannot be rerun.

Detailed report: `docs/evolution/EV12_FIXTURE_HANDLE_OWNER_DIAGNOSTIC.md`.
Native evidence: `docs/evidence/ev12/native-certification-recovery/harness-validity-2026-09-20T06-02-14.758Z/`.
Diagnostic manifest and summary: `docs/evidence/ev12/fixture-handle-owner-diagnostic/diagnostic-2026-09-20T06-01-14Z/`.

`NEXT_ALLOWED_ACTION: STOP — root cause and repair ownership remain UNPROVEN after the authorized capture; no benchmark or further native validation.`

Formal state remains:

- **EV12 = FAIL / PENDING CERTIFICATION**
- **EV13 = NOT STARTED**
- **EV14 = NOT STARTED**

## Revision 1 native validation recovery — 2026-09-22

`EV12 REVISION 1 PERFORMANCE HARNESS VALIDITY = PASS`

The recovery preflight reproduced harness SHA-256 `971108280fc8b5eecb8189a0eeb3ae078ff107f18ce221d46b3d1c48b8298780` over 30 files, product `b58422caed98c67cf67642abe873a16514cfce4b0a790a252a5919b04eb4883b`, build `f905ecb2cfffb2735a9f87f1c598c50f8feb42b0f67917c07bb31930b05d0c9e`, fixture `9bad1b5c01d7b8cabde53fe1864cac24ab509b9fab73ca4e8afb7160b591a960`, launcher `ff0945a78184177f7054731a6191b87722fd07d4022b4903c7baa3a4a1cb9334`, and oracle `cc9cd59e691a98c48e8816ad7002bf87328a892a3f43215bfc22b0d44f8012e4`.

One of three authorized new controls was used; internal retries were zero. Automated tests passed 110/110. Process creation, CDP connection, composite readiness, the controlled fixture, `ALLOW_ONCE` continuation, Revision 1 measurement decomposition, collector, counters, default GPU policy, cleanup, fixture removal, residual-process audit, and host sanity all passed. Production, launcher, oracle, fixture, thresholds, GPU policy, and build identities did not change.

The historical `0xC0000135` execution remains immutable evidence. Its root cause is still unproven; it is not retroactively repaired or reclassified. The successful later control establishes `NATIVE_VALIDATION_RECOVERED` without evidence of native runtime instability.

Evidence: `docs/evidence/ev12/performance-measurement-boundary-revision-1/native-validation-recovery/recovery-2026-09-22T03-51-49.301Z/`.

## Post-dispatch diagnostic startup stop — 2026-09-22

Revision 1 native validation PASS under frozen identity `971108280fc8b5eecb8189a0eeb3ae078ff107f18ce221d46b3d1c48b8298780` remains preserved. The later post-dispatch investigation did not rerun or reclassify that validation and did not claim execution under post-report aggregate `a4c0ee678bcf632240b130712e71fc5c980e683ecbf2664a7b46a4182442ff12`.

No additional diagnostic observation reached a performance metric boundary. The final standard diagnostic startup reached the DevTools endpoint and then recorded GPU child exit `-1073741515` (`0xC0000135 / STATUS_DLL_NOT_FOUND`) before t0. Per the authorized contract, investigation stopped without retrying the metric, reopening the historical missing-DLL cause, changing production, or entering Phase 10 native validation.

Evidence: `docs/evidence/ev12/performance-measurement-boundary-revision-1/post-dispatch-remediation/diagnostic-2026-09-22T05-02-54.528Z/result.json` and `docs/evidence/ev12/performance-measurement-boundary-revision-1/post-dispatch-remediation/ROOT_CAUSE_ANALYSIS.md`.

`EV12 REVISION 1 REMAINING PERFORMANCE ROOT CAUSE UNPROVEN — STOP`
