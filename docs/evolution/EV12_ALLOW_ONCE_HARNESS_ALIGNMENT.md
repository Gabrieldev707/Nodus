# EV12 ALLOW_ONCE HARNESS ALIGNMENT

## Formal status

`EV12 ALLOW_ONCE HARNESS ALIGNMENT = PASS`

- EV12: **FAIL / PENDING CERTIFICATION**
- EV13: **NOT STARTED**
- EV14: **NOT STARTED**
- Native executions in this round: `0`
- Classificatory benchmark: **NOT STARTED**

## Defect confirmed and repaired

The frozen permission-ui adapter located and observed the exact `Allow once` control but
then clicked `Deny once` and recorded `DENY_ONCE`. That action could not prove the
authorized EV12 contract.

The test-only adapter now:

1. selects the pending request by canonical structural identity;
2. locates the unique rendered card by the controlled resource;
3. clicks the exact `Allow once` control;
4. awaits the existing `bundle.exportProject` promise;
5. verifies the same structurally matched request in recent history as `GRANTED` with
   `decisionScope = null`;
6. requires the controlled export result and expected output path;
7. confirms the controlled export file exists;
8. completes the scenario and preserves the existing cleanup contract.

Neither labels nor emitted evidence can substitute for the real action. A dedicated negative
test proves that `DENIED`/`DENY_ONCE` cannot satisfy the continuation contract.

## Files changed

- `apps/desktop/scripts/ev12-performance-native.mjs`
- `apps/desktop/scripts/ev12-performance-native.test.mjs`
- `apps/desktop/scripts/ev12-performance-observability.mjs`
- `apps/desktop/scripts/ev12-performance-observability.test.mjs`
- this report and its controlled evidence files

All runtime application files, Permission Service, Permission UI, bundle implementation,
launcher, oracle, fixture, thresholds and GPU policy remained unchanged.

## Contracts

### ALLOW_ONCE_ACTION_CONTRACT

`PASS` — the adapter performs `role='button', name='Allow once', exact=true` and records
`ALLOW_ONCE_TRIGGERED` only after the click completes.

### DENY_ONCE_REJECTION_CONTRACT

`PASS` — the focused negative case rejects a `DENIED` request and denied export result. The
complete adapter simulation throws if any `Deny once` selector is requested and observes
exactly one `Allow once` click.

### PERMISSION_REQUEST_IDENTITY_CONTRACT

`PASS` — request selection remains independent of human copy and uses:

- `projectId`
- `capability`
- `resource`
- `workSessionId`
- `nodeId`
- `runId`
- `sessionId`

Post-resolution verification requires the same request ID and every structural field. A
concurrent wrong request cannot satisfy the contract.

### EXPORT_CONTINUATION_CONTRACT

`PASS` — the pending export must resolve to the existing result shape containing the exact
controlled path and preview. `EXPORT_RESUMED` is recorded after that successful result;
`EXPORT_COMPLETED` is recorded only after filesystem observation of the controlled export.

### CONTROLLED_FIXTURE_REGRESSION

`PASS` — `NODUS_EV12_FIXTURE='1'` and the exact controlled export path are asserted before
the permission request is initiated. `NATIVE_SAVE_DIALOG_INTERCEPTED=false` is recorded only
after the controlled result and output file are observed. No real user project is involved.

### CLEANUP_REGRESSION

`PASS` — cleanup registration/start/completion/count remain separate from Electron exit and
residual-process observations. The full adapter simulation records exactly one successful
cleanup.

### OBSERVABILITY_REGRESSION

`PASS` — the new fields begin as `NOT_STARTED` or `NOT_OBSERVED`. Durable checkpoints now
distinguish:

- `ALLOW_ONCE_TRIGGERED`
- `PERMISSION_RESOLVED_ALLOW_ONCE`
- `EXPORT_RESUMED`
- `EXPORT_COMPLETED`

Existing primary-error, process, CDP, oracle, collector/counter, GPU and cleanup lifecycle
semantics remain covered by the relevant regression suite.

## TDD and automated validation

### TDD_RED_RESULT

- Native adapter test: `15/17 PASS`, `2 FAIL`; both expected failures proved the missing
  executable `resolvePermissionUiExportWithAllowOnce` contract.
- Observability test: `20/21 PASS`, `1 FAIL`; the expected failure proved that the new fields
  were absent rather than initialized with non-failure lifecycle states.

An intermediate integration-test run produced `38/39 PASS`: the newly added test omitted its
test-only `writeFile` import. Adding that import corrected the test fixture; harness behavior
was not changed by that correction.

The first final aggregate verification produced `102/103 PASS`: a pre-existing two-poll unit
test used a 50 ms wall-clock budget and expired under concurrent verification load before its
second poll. Its test-local budget was changed to 1000 ms. The native/runtime request timeout
remains 30000 ms and no runtime behavior changed. Sequential revalidation then passed
`103/103`.

### TDD_GREEN_RESULT / FOCUSED_TEST_RESULTS

`39/39 PASS`, `0 FAIL`, exit code `0`.

Command:

`node --test apps/desktop/scripts/ev12-performance-native.test.mjs apps/desktop/scripts/ev12-performance-observability.test.mjs`

### RELEVANT_REGRESSION_RESULTS

The 11 frozen harness/oracle/launcher/GPU-policy test files completed:

`103/103 PASS`, `0 FAIL`, exit code `0`.

No Electron process was started by either test command.

### LINT_RESULT

`PASS`, exit code `0`, no output or warning over the four changed script/test files.

### TYPECHECK_RESULT

`PASS`, exit code `0`:

`pnpm --filter @nodus/desktop typecheck`

## Identity freeze

- `OLD_HARNESS_SHA256 = 337ea88d0bea8f4b8372d3e912357ae9be236c96ad03b2555732a45bcd78bfd0`
- `NEW_HARNESS_SHA256 = 41c6ef2d89e24a0f1465ff98df68a31e7e371bfe26f9efe452e0541e65fd0009`
- `FIXTURE_IDENTITY = 9bad1b5c01d7b8cabde53fe1864cac24ab509b9fab73ca4e8afb7160b591a960`
- `PRODUCT_IDENTITY = 54271f6052c0e69f2fec5a1f820a4b334ed986db56b49cf06b21e2d42b51a4b0`
- `BUILD_IDENTITY = 86a0d036aba74f2434a6fc807289fdb140c1b6d261a336f582f550e096d77616`
- `LAUNCHER_IDENTITY = ff0945a78184177f7054731a6191b87722fd07d4022b4903c7baa3a4a1cb9334`
- `ORACLE_IDENTITY = cc9cd59e691a98c48e8816ad7002bf87328a892a3f43215bfc22b0d44f8012e4`
- `THRESHOLD_INTEGRITY = PASS`
- `GPU_POLICY_INTEGRITY = PASS`
- `PRODUCTION_CHANGED = false`
- `NATIVE_EXECUTIONS = 0`

The participant set and per-file hashes are frozen in
`docs/evidence/ev12/allow-once-harness-alignment/harness-manifest.json`.

## NEXT_ALLOWED_ACTION

`STOP — a separate explicit human authorization is required for exactly one Electron native, non-classificatory validation using NEW_HARNESS_SHA256 41c6ef2d89e24a0f1465ff98df68a31e7e371bfe26f9efe452e0541e65fd0009.`

## STOP

`EV12 ALLOW_ONCE HARNESS ALIGNED — NEW HARNESS IDENTITY FROZEN`
