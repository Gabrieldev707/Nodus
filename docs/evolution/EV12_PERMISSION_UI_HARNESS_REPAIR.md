# EV12 Permission-UI Harness Repair

Repair completed: `2026-09-15T14:59:17.8338704-03:00`  
Scope: test-only / certification infrastructure  
Native executions: `0`

## STATUS

`EV12 PERMISSION-UI HARNESS REPAIR = PASS`

This result repairs and freezes certification infrastructure only. It is not native validation, performance classification, or EV12 closure.

Formal state remains:

- `EV12 = FAIL / PENDING CERTIFICATION`
- `EV13 = NOT STARTED`
- `EV14 = NOT STARTED`

## ROOT_CAUSES_ADDRESSED

1. **Controlled path was configured but disabled.** `buildAttemptEnvironment` now sets `NODUS_EV12_FIXTURE='1'`, activating the already-existing main-process controlled dialog-path contract while retaining `NODUS_CANVAS_FIXTURE=''`. The canonical performance database remains the source of project data; synthetic EV12 seeding is not enabled.
2. **Request lookup depended on obsolete copy.** The adapter no longer uses `Export project backup` as a selector. It first proves exactly one PENDING request through the permissions snapshot using project, capability, resource, and null subordinate scopes. Human action text is retained only as `PERMISSION_REQUEST_ACTION_OBSERVED` evidence.
3. **Cleanup result conflated close completion with exit-code visibility.** Cleanup now records operation start/completion/failure separately from `ELECTRON_EXIT_OBSERVED`, `ELECTRON_EXIT_CODE`, signal observation, and later residual-process accounting.

## FILES_CHANGED

Certification infrastructure:

- `apps/desktop/scripts/ev12-performance-native.mjs`
- `apps/desktop/scripts/ev12-performance-native.test.mjs`
- `apps/desktop/scripts/ev12-performance-observability.mjs`
- `apps/desktop/scripts/ev12-performance-observability.test.mjs`

Evidence/report:

- `docs/evolution/EV12_PERMISSION_UI_HARNESS_REPAIR.md`
- `docs/evidence/ev12/permission-ui-harness-repair/result.json`

No production file, launcher, oracle, fixture, threshold, or GPU-policy file changed.

## TEST_ONLY_CONFIRMATION

The aggregate product identity is unchanged from before the repair:

`54271f6052c0e69f2fec5a1f820a4b334ed986db56b49cf06b21e2d42b51a4b0`

The build identity is also unchanged:

`86a0d036aba74f2434a6fc807289fdb140c1b6d261a336f582f550e096d77616`

`PRODUCTION_CHANGED = false`

## FIXTURE_PATH_CONTRACT

The attempt environment now establishes:

- `NODUS_EV12_FIXTURE='1'`;
- `NODUS_CANVAS_FIXTURE=''`;
- a fresh temporary `NODUS_DATA_PATH`;
- controlled export/import/workspace paths within the attempt root;
- `NODUS_SMOKE_TEST=''`;
- no diagnostic GPU flag or wrapper.

The existing main-process contract in `apps/desktop/electron/main/index.ts:43-50,135-143` consumes the controlled paths only when `NODUS_EV12_FIXTURE==='1'`, avoiding the native Save/Open dialogs. Synthetic data injection remains disabled because `ensureEv12Fixture` is nested under `NODUS_CANVAS_FIXTURE==='1'` at lines 323-326.

No real user project or path is selected by the harness.

## PERMISSION_REQUEST_IDENTITY_CONTRACT

The target request is selected from `window.nodus.permissions.snapshot(projectId).pending` using exact equality for:

- `status = PENDING`;
- `projectId`;
- `capability = OUTSIDE_WORKSPACE_ACCESS`;
- controlled export `resource`;
- `workSessionId = null`;
- `nodeId = null`;
- `runId = null`;
- `sessionId = null`.

Zero matches remains pending until the existing 30-second scenario contract expires. More than one structural match is a material harness error. The harness does not choose an arbitrary duplicate.

After snapshot proof, the rendered card is located by the controlled resource. Exactly one rendered resource card is required.

## LABEL_INDEPENDENCE_CONTRACT

`request.action` is not part of structural selection. It is preserved as diagnostic evidence under `PERMISSION_REQUEST_ACTION_OBSERVED`. Focused tests prove that current copy, old copy, and arbitrary changed copy do not alter identity selection, while a request with matching copy and the wrong resource/project/scope is rejected.

The obsolete literal `Export project backup` was removed from the performance adapter.

## ALLOW_ONCE_CONTRACT

After the correct request is proven and its card is uniquely rendered, the harness uses the production control through:

`role='button', name='Allow once', exact=true`

The permission-ui metric scenario observes that control, then uses the corresponding exact `Deny once` control to resolve the request without allowing the instrument-only export write. Neither production button nor Permission Center was modified.

## CLEANUP_ACCOUNTING_CONTRACT

The adapter preserves separately:

- `CLEANUP_REGISTERED`;
- `CLEANUP_STARTED`;
- `CLEANUP_COUNT`;
- `CLEANUP_COMPLETED`;
- `CLEANUP_FAILED`;
- `CLEANUP_RESULT`;
- `CLEANUP_ERROR`;
- `ELECTRON_EXIT_OBSERVED`;
- `ELECTRON_EXIT_CODE`;
- `ELECTRON_SIGNAL_CODE`;
- `RESIDUAL_PROCESS_COUNT` in the outer postflight.

A resolved `app.close()` with no error records contractual cleanup completion even when exit code/signal is not yet observed. An unobserved exit remains explicit and does not become a false cleanup failure. A thrown close error remains FAIL and is preserved independently. Zero residual processes remains a separate mandatory postflight invariant and is not used as a substitute for cleanup invocation/completion.

## OBSERVABILITY_REGRESSION_STATUS

`PASS`

The existing primary-error contract, original stack/stage, last successful checkpoint, durable checkpoint order, component lifecycle states, non-promotion of cascades, GPU `NOT_STARTED`, and primary-versus-cleanup error separation all passed the directly relevant regression suite.

New successful request checkpoints are:

- `PERMISSION_REQUEST_PENDING`;
- `PERMISSION_REQUEST_RENDERED`;
- `PERMISSION_REQUEST_RESOLVED`.

They occur only after their corresponding state is observed.

## TEST_RESULTS

TDD RED evidence:

- command: `node --test apps/desktop/scripts/ev12-performance-native.test.mjs apps/desktop/scripts/ev12-performance-observability.test.mjs`
- result before implementation: `25/34 PASS`, `9 FAIL`;
- expected failures: empty controlled-fixture flag, missing structural-selection/wait/card helpers, and cleanup/observability fields still using old accounting.

Focused GREEN evidence:

- same command after implementation;
- result: `35/35 PASS`, `0 FAIL`.

Relevant automated regression:

- 11 harness/oracle/launcher/GPU-policy test files from the canonical automated harness ledger;
- result: `99/99 PASS`, `0 FAIL`, exit code `0`;
- native execution: `0`.

The validator executable itself was not invoked because it would start the prohibited native validation after automated success.

## LINT_RESULT

`PASS`

Focused ESLint over the four modified script/test files completed with exit code `0` and no output/warnings.

## TYPECHECK_RESULT

`PASS`

`pnpm --filter @nodus/desktop typecheck` completed with exit code `0`:

`tsc -p tsconfig.electron.json --noEmit && tsc -p tsconfig.renderer.json --noEmit`

## Identity freeze

- `OLD_HARNESS_SHA256 = 58e9fd76f66166a16d030bf2ea3f6cb8636f8fa9bfcb1a9e9e067c22cfe13749`
- `NEW_HARNESS_SHA256 = 337ea88d0bea8f4b8372d3e912357ae9be236c96ad03b2555732a45bcd78bfd0`
- `FIXTURE_SHA256 = 9bad1b5c01d7b8cabde53fe1864cac24ab509b9fab73ca4e8afb7160b591a960`
- `PRODUCT_IDENTITY = 54271f6052c0e69f2fec5a1f820a4b334ed986db56b49cf06b21e2d42b51a4b0`
- `BUILD_IDENTITY = 86a0d036aba74f2434a6fc807289fdb140c1b6d261a336f582f550e096d77616`
- `LAUNCHER_IDENTITY = ff0945a78184177f7054731a6191b87722fd07d4022b4903c7baa3a4a1cb9334`
- `ORACLE_IDENTITY = cc9cd59e691a98c48e8816ad7002bf87328a892a3f43215bfc22b0d44f8012e4`
- `THRESHOLD_INTEGRITY = PASS`
- `GPU_POLICY_INTEGRITY = PASS`
- `NATIVE_EXECUTIONS = 0`
- `PRODUCTION_CHANGED = false`

The harness aggregate uses `sha256-path-size-content-v1` over the frozen participant set listed in `result.json`.

## NEXT_ALLOWED_ACTION

`STOP — a separate explicit human authorization is required for exactly one Electron native, non-classificatory validation using NEW_HARNESS_SHA256 337ea88d0bea8f4b8372d3e912357ae9be236c96ad03b2555732a45bcd78bfd0.`

That future authorization does not implicitly permit the classificatory benchmark, EV13, EV14, commit, push, or deploy.

## STOP

`EV12 PERMISSION-UI HARNESS REPAIRED — NEW HARNESS IDENTITY FROZEN`

