# EV12 Performance Harness Observability Repair

Date: 2026-09-15  
Scope: certification tooling only  
Status: **OBSERVABILITY REPAIR = PASS**

Formal state remains:

- **EV12 = FAIL / PENDING CERTIFICATION**
- **EV13 = NOT STARTED**
- **EV14 = NOT STARTED**

## STATUS

The failure-path observability contract is implemented and verified offline. No Electron process, native validation, classificatory benchmark, real Permission Center flow, real export, Path Safety, Recovery, UX audit, final regression, or final integrity run was executed in this repair round.

The previous root-cause classification remains **H — EVIDENCE INSUFFICIENT / UNPROVEN**. This repair does not reinterpret the failed native run; it prevents a future run from losing the material exception in the same way.

## FILES_CHANGED

Certification tooling:

- `apps/desktop/scripts/ev12-performance-observability.mjs` — new durable journal and explicit lifecycle schema.
- `apps/desktop/scripts/ev12-performance-native.mjs` — stage checkpoints, primary-error propagation, process observation hook and cleanup accounting for the authorized `permission-ui` validation path.
- `apps/desktop/scripts/ev12-performance-validity-native.mjs` — journal ownership, durable artifact linkage, explicit `NOT_STARTED`/`NOT_OBSERVED` values, primary-error classification and cascade suppression.
- `apps/desktop/scripts/validate-ev12-performance-harness.mjs` — primary-error-aware final state machine and inclusion of the new tooling/tests in harness identity.

Automated tests:

- `apps/desktop/scripts/ev12-performance-observability.test.mjs` — new.
- `apps/desktop/scripts/ev12-performance-native.test.mjs`.
- `apps/desktop/scripts/ev12-performance-validity-native.test.mjs`.
- `apps/desktop/scripts/validate-ev12-performance-harness.test.mjs`.

Documentation/evidence:

- `docs/evolution/EV12_PERFORMANCE_HARNESS_OBSERVABILITY_REPAIR.md`.
- `docs/evidence/ev12/performance-harness-observability-repair/test-results.json`.
- `docs/evidence/ev12/performance-harness-observability-repair/identity.json`.

## TEST_ONLY_CONFIRMATION

The changed executable files are all under `apps/desktop/scripts/`. Product sources under `apps/desktop/electron`, `apps/desktop/src`, and `packages` were not modified by this repair. The product aggregate remains byte-identical to the prior performance-harness run.

The canonical launcher and oracle contract were not edited. The only adapter behavior change is certification evidence/checkpoint propagation and STOP classification; cleanup still delegates to the existing `closePerformanceLaunch` exactly once.

## PRIMARY_ERROR_CONTRACT

The durable journal uses schema `EV12_PERFORMANCE_OBSERVABILITY_V1`. The first material exception is stored once under `PRIMARY_ERROR` with:

- `ERROR_TYPE`, `ERROR_MESSAGE`, `ERROR_STACK`, `ERROR_STAGE`, `ERROR_TIMESTAMP`;
- `SOURCE_COMPONENT`, `SCENARIO`, `LAST_SUCCESSFUL_CHECKPOINT`.

Subsequent propagation layers cannot overwrite the first error or add a second `PRIMARY_ERROR_CAPTURED` checkpoint. A cleanup error is stored separately under `CLEANUP_ERROR`.

The native and final validators emit one primary reason (`PRIMARY_ERROR:<code>` / `NATIVE_PRIMARY_ERROR:<code>`) and do not promote missing oracle, collector, counter, GPU or cleanup evidence to independent root causes. A preflight block likewise remains the single blocking reason when no native component started.

## CHECKPOINT_CONTRACT

Each checkpoint is persisted immediately with a monotonically increasing `sequence`, monotonic `monotonicMs`, wall-clock metadata, id and success flag. The normal permission UI path can record:

`VALIDATOR_STARTED -> PREFLIGHT_COMPLETED -> FIXTURE_PREPARATION_STARTED -> FIXTURE_READY -> SCENARIO_SELECTED -> LAUNCH_REQUESTED -> CDP_CONNECTING -> PROCESS_CREATED -> CDP_CONNECTED -> ORACLE_STARTED -> ORACLE_READY -> CLEANUP_REGISTERED -> COLLECTOR_STARTED -> COUNTERS_STARTED -> SCENARIO_STARTED -> SCENARIO_COMPLETED -> CLEANUP_STARTED -> CLEANUP_COMPLETED -> FIXTURE_CLEANUP_STARTED -> FIXTURE_CLEANUP_COMPLETED -> POSTFLIGHT_COMPLETED -> GPU_VALIDATION_COMPLETED -> VALIDATOR_COMPLETED`

Only reached checkpoints are emitted. Failure adds exactly one `PRIMARY_ERROR_CAPTURED`; cleanup failure adds a distinct `CLEANUP_ERROR_CAPTURED`.

## PROCESS_OBSERVABILITY_CONTRACT

The journal explicitly represents:

- CreateProcess attempt and process creation state;
- Electron PID when reported by Node;
- renderer, GPU and utility PIDs when present in the scoped Win32 snapshot;
- CDP attempted/connected state;
- oracle evaluation start, component results and readiness;
- Electron exit/signal and known cleanup requester;
- final residual-process count and validator exit code.

Unavailable observations remain `UNKNOWN`, `NOT_STARTED`, or `NOT_OBSERVED`. They are not converted into a specific functional or GPU failure.

## CLEANUP_ACCOUNTING_CONTRACT

Cleanup state distinguishes registration, start, count, completion and failure. `CLEANUP_COUNT` changes only from the existing cleanup result. A missing launch is recorded as `CLEANUP_REGISTERED=false` and `CLEANUP_RESULT=NOT_STARTED`; zero residual processes remains a separate observation. Primary and cleanup errors can coexist without overwriting one another.

## NEW_TESTS

Added **25** automated cases covering:

- before/after CreateProcess errors;
- before-CDP and CDP failure;
- oracle exception and observed false state;
- collector/counter not started and collector exception;
- adapter exception and STOP propagation;
- cleanup success, cleanup exception, and simultaneous primary/cleanup errors;
- durable artifact and original stack preservation;
- ordered checkpoints;
- explicit `NOT_STARTED` semantics;
- GPU `NOT_STARTED` without GPU-failure promotion;
- zero cleanup count without root-cause inference;
- renderer/GPU/utility PID separation;
- native and final validator cascade suppression.
- preflight-block cascade suppression in both validator layers.

TDD RED stages were observed before implementation: missing observability module; missing explicit GPU state; missing adapter STOP propagation; cascade promotion in both validators; missing process-tree summarizer; duplicate primary-error checkpoint.

## TOTAL_TEST_RESULTS

- Relevant complete harness suite: **PASS — 93/93**, failures `0`, skips `0`.
- Focused ESLint for all changed harness/test files: **PASS**, errors `0`, warnings `0`.
- Native executions: **0**.

See `docs/evidence/ev12/performance-harness-observability-repair/test-results.json`.

## IDENTITY FREEZE

- **OLD_HARNESS_SHA256:** `b96ecaec978d36e753157526142c7dbd2498a5aebf2d47c4b9390a26ec1454cb`
- **NEW_HARNESS_SHA256:** `58e9fd76f66166a16d030bf2ea3f6cb8636f8fa9bfcb1a9e9e067c22cfe13749`
- **FIXTURE_SHA256:** `9bad1b5c01d7b8cabde53fe1864cac24ab509b9fab73ca4e8afb7160b591a960`
- **PRODUCT_IDENTITY:** `54271f6052c0e69f2fec5a1f820a4b334ed986db56b49cf06b21e2d42b51a4b0` — unchanged.
- **BUILD_IDENTITY:** `86a0d036aba74f2434a6fc807289fdb140c1b6d261a336f582f550e096d77616` — unchanged.
- **LAUNCHER_IDENTITY:** `ff0945a78184177f7054731a6191b87722fd07d4022b4903c7baa3a4a1cb9334` — unchanged.
- **ORACLE_IDENTITY:** `cc9cd59e691a98c48e8816ad7002bf87328a892a3f43215bfc22b0d44f8012e4` — unchanged.
- **THRESHOLD_INTEGRITY:** **PASS**; all nine frozen values unchanged.
- **GPU_POLICY_INTEGRITY:** **PASS**; product-default policy/no-workaround tests pass and launcher identity is unchanged.

The complete participating-file manifest is in `docs/evidence/ev12/performance-harness-observability-repair/identity.json`.

## NATIVE_EXECUTIONS

`0`

No Electron/Nodus process was started by this round.

## NEXT_ALLOWED_ACTION

**STOP.** A future native non-classificatory validation under new harness identity `58e9fd76f66166a16d030bf2ea3f6cb8636f8fa9bfcb1a9e9e067c22cfe13749` requires separate explicit human authorization. It must not begin automatically and does not authorize the classificatory benchmark.

**EV12 PERFORMANCE HARNESS OBSERVABILITY REPAIRED — NEW HARNESS IDENTITY FROZEN**
