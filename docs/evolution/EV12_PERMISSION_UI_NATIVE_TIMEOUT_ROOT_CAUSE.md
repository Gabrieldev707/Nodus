# EV12 Permission-UI Native Timeout Root-Cause Audit

Audit timestamp: `2026-09-15T14:12:58.4451602-03:00`  
Method: static source and preserved-evidence review only  
Native executions in this audit: `0`  
Harness under audit: `58e9fd76f66166a16d030bf2ea3f6cb8636f8fa9bfcb1a9e9e067c22cfe13749`  
Preserved native run: `harness-validity-2026-09-15T16-03-55.190Z`  

Formal state remains:

- `EV12 = FAIL / PENDING CERTIFICATION`
- `EV13 = NOT STARTED`
- `EV14 = NOT STARTED`

No product, harness, fixture, selector, timeout, permission state, launcher, oracle, or GPU-policy change was made. The preserved native execution was not repeated or reclassified.

## Executive finding

`ROOT_CAUSE_CLASSIFICATION: I. MULTIPLE INDEPENDENT DEFECTS`  
`ROOT_CAUSE_CONFIDENCE: HIGH`  
`REPAIR_OWNERSHIP: TEST-ONLY / CERTIFICATION INFRASTRUCTURE`

The timeout is not evidence that the product lacks an `Allow once` control or that the production permission service failed. Two independent harness defects are statically proven:

1. The performance harness supplies controlled export/import/workspace paths but sets `NODUS_EV12_FIXTURE=''`. The Electron main process consumes those controlled paths only when `NODUS_EV12_FIXTURE === '1'`; otherwise `nodus:bundle:export` awaits the native Save dialog before it can call `ProjectBundleService.exportFile` and therefore before `permissions.authorize`. The adapter does not drive that native dialog. This is the earliest divergence and prevents deterministic request materialization.
2. Even if the export request reaches `permissions.authorize`, the adapter filters for `Export project backup`, a label created only by the old synthetic EV12 fixture. The current production export intent is `Export Nodus project bundle`. The canonical performance fixture contains neither label. The selector would therefore still time out after the first defect was removed.

The 30-second timeout is not the cause. No established product timing contract justifies increasing it: request persistence is synchronous before event publication, and the UI polls snapshots every 400 ms.

## TIMELINE

| Sequence | Preserved time (UTC) | Observation | Classification |
|---:|---|---|---|
| 1-5 | 16:04:03.227-16:04:07.932 | Validator, preflight, fixture preparation, fixture readiness, and scenario selection completed. | REACHED |
| 6-11 | 16:04:07.943-16:04:11.414 | Launch requested; Electron process created; CDP connected; composite oracle reached READY. | REACHED |
| 12-15 | 16:04:11.416-16:04:11.508 | Cleanup registered; collector/counters marked started; `permission-ui` scenario marked started. | REACHED |
| source path before line 296 | not separately checkpointed | The adapter waited successfully for the canvas, opened `Permission Center`, found the policy form, and found an existing card with an `Allow once` button. Reaching the failure at line 298 proves the preceding awaits returned. | REACHED, inferred from control flow |
| line 296 | not separately checkpointed | Adapter invoked `window.nodus.bundle.exportProject(projectId)` without awaiting it. | REACHED, inferred from control flow |
| IPC path selection | not separately checkpointed | With `NODUS_EV12_FIXTURE=''`, main ignored `NODUS_EV12_EXPORT_PATH` and awaited `dialog.showSaveDialog`. No harness step selects a path. | FIRST DIVERGENCE |
| line 298 | 16:04:42.024 error checkpoint | Locator waited for a card containing `Export project backup` and its `Allow once` button; it timed out after 30 seconds. | PRIMARY ERROR |
| 17-22 | 16:04:42.025-16:04:50.106 | Cleanup called once; fixture removed; postflight passed; residual process count zero; exit code remained unobserved and cleanup was recorded FAIL. | SECONDARY |

Source of timestamps: `native-observability.json`, checkpoints 1-22. No request-specific checkpoint exists between `SCENARIO_STARTED` and `PRIMARY_ERROR_CAPTURED`.

## EXPECTED_PRODUCTION_FLOW

1. Renderer calls `window.nodus.bundle.exportProject(projectId)` through preload channel `nodus:bundle:export` (`apps/desktop/electron/preload/index.cts:133-137`).
2. IPC validates the sender/input and awaits `dialogs.exportPath(projectId)` (`apps/desktop/electron/main/ev12-ipc.ts:35-44`).
3. In controlled EV12 fixture mode, main returns the validated `NODUS_EV12_EXPORT_PATH`; otherwise it opens the native Save dialog and returns either the selected path or `null` (`apps/desktop/electron/main/index.ts:43-50,135-140`).
4. Only when a path exists does IPC call `ProjectBundleService.exportFile(projectId, path)` (`apps/desktop/electron/main/ev12-ipc.ts:42`).
5. `exportFile` calls `permissions.authorize` with capability `OUTSIDE_WORKSPACE_ACCESS`, resource equal to the chosen target, and action `Export Nodus project bundle` before serialization or file I/O (`packages/orchestration/src/project-bundle-service.ts:94-100`).
6. Permission evaluation applies RUN, NODE, SESSION, PROJECT, then GLOBAL precedence. `OUTSIDE_WORKSPACE_ACCESS` defaults to ASK (`packages/orchestration/src/permission-service.ts:34-36,65-78`).
7. For ASK, `authorize` finds or synchronously inserts a PENDING request, registers a waiter, publishes `PERMISSION_REQUESTED`, and awaits resolution (`permission-service.ts:90-113`).
8. Permission Center snapshots the service immediately and every 400 ms. Each `.permission-card` renders `request.action`, `request.resource`, requesting context, `Deny once`, and `Allow once` (`apps/desktop/src/permissions/PermissionCenter.tsx:13-32`).
9. `Allow once` invokes resolution with `decision='ALLOW'` and `persistScope=null`; the service resolves the request, publishes `PERMISSION_GRANTED`, and releases the export waiter (`PermissionCenter.tsx:17-29`; `permission-service.ts:116-135`).
10. Only then does export serialize and atomically write the bundle (`project-bundle-service.ts:96-100`).

## EXPECTED_HARNESS_FLOW

The intended performance scenario is:

`launch canonical database -> composite READY -> open Permission Center -> invoke controlled export -> prove matching pending request -> observe Allow once -> deny it to stop external write -> record UI timings -> cleanup`

The harness already has a resource-based helper, `approvePendingPath`, used by the export/import scenario (`apps/desktop/scripts/ev12-performance-native.mjs:272-276,374-399`). The permission-ui path instead uses a literal action label and does not first snapshot/prove the newly created request (`ev12-performance-native.mjs:278-310`).

## OBSERVED_NATIVE_FLOW

The preserved evidence proves process creation, CDP connection, complete composite readiness, and entry into `permission-ui`. It also proves the Permission Center was open and at least one pre-existing pending card exposed an `Allow once` button, because all prior awaits at lines 282-292 completed before the line-298 timeout.

The adapter then initiated bundle export and immediately waited for a card containing `Export project backup`. It recorded no checkpoint for path acquisition, request creation, pending state, UI visibility, or rendering. The only preserved primary error is the exact locator timeout at `ev12-performance-native.mjs:298:77`.

The controlled launch environment is deterministically inconsistent with the main-process dialog contract:

- harness: `NODUS_EV12_FIXTURE=''` while defining `NODUS_EV12_EXPORT_PATH` (`ev12-performance-native.mjs:21-31`);
- main: returns the controlled path only when `NODUS_EV12_FIXTURE === '1'`; otherwise awaits `showSaveDialog` (`main/index.ts:43-50,135-140`);
- adapter: contains no native Save-dialog interaction before waiting for the permission card.

Therefore the new export permission request is not deterministically reached. The existing canonical pending cards explain why the generic precondition at line 292 passed; they do not prove that the export request existed.

## FIRST_DIVERGENCE

`FIRST_DIVERGENCE: HARNESS CONTROLLED-PATH MODE DISABLED BEFORE PERMISSION AUTHORIZATION`

At the call to `bundle.exportProject`, the adapter expects its configured export path to be consumed automatically. Main ignores that path because the harness explicitly disables `NODUS_EV12_FIXTURE`, then awaits a native Save dialog the adapter never drives. This occurs before `ProjectBundleService.exportFile`, permission evaluation, request insertion, event publication, or UI rendering.

The stale text selector is a second independent defect, not the first divergence.

## PERMISSION_STATE_ANALYSIS

The canonical fixture deterministically establishes the required decision for the first project:

- first project: `00000001-0000-4000-8000-000000000001`;
- GLOBAL `OUTSIDE_WORKSPACE_ACCESS`: `ASK`;
- PROJECT rule for the first project: `ASK`;
- export intent has no run, node, work-session, or terminal-session scope, so no more-specific fixture rule applies;
- 40 pre-existing PENDING requests exist for that project, but their actions are `Canonical permission action 1` through `Canonical permission action 40` and their intent keys/resources do not match a new export target;
- neither `Export project backup` nor `Export Nodus project bundle` exists in the frozen fixture before the operation.

Accordingly, if and only if `ProjectBundleService.exportFile` is reached with the controlled path, evaluation should be ASK and a new, distinct pending request should be created. There is no static evidence of a pre-existing ALLOW, DENY, matching pending request, stale persisted decision, wrong requesting entity, duplicate intent, or automatic resolution for that export intent.

The fixture guarantees ASK state, but the harness does not guarantee reaching the permission boundary because it fails to resolve the preceding native path-selection boundary.

## REQUEST_MATERIALIZATION_ANALYSIS

| Stage | Classification | Evidence and reason |
|---|---|---|
| REQUEST_CREATED | NOT_REACHED | IPC must first obtain a non-null path. The configured controlled path is disabled and the adapter has no Save-dialog action. No request checkpoint/snapshot exists. |
| REQUEST_PENDING | NOT_REACHED | Pending insertion occurs only inside `permissions.authorize`, downstream of path acquisition and `exportFile`. |
| REQUEST_VISIBLE_TO_UI | NOT_REACHED | UI polling is available, but no matching request was deterministically created. Existing canonical cards are unrelated. |
| REQUEST_RENDERED | NOT_REACHED | No card matched or was evidenced for the export resource/action. |
| REQUEST_RESOLVED | NOT_REACHED | The matching `Deny once` click at line 300 was never reached. |

These classifications concern the new export request. The preserved run proves that unrelated canonical requests were already pending and rendered.

The adapter's direct transition from an asynchronous export invocation to a button locator, without first proving a new request in `window.nodus.permissions.snapshot(projectId)`, is a harness contract defect. It collapses path acquisition, permission creation, state propagation, and DOM selection into one ambiguous timeout.

## SELECTOR_ANALYSIS

`SELECTOR_STALE`

Current selector:

`dialog -> .permission-card -> hasText('Export project backup') -> first -> role=button, accessible name='Allow once', exact`

Findings:

- `Allow once` is the exact current visible text and accessible name of an enabled native HTML button when that card is not busy (`PermissionCenter.tsx:27`).
- The dialog role/name and `.permission-card` structure match current production (`PermissionCenter.tsx:20-39`).
- The invalid portion is the card text filter. Current production export uses `Export Nodus project bundle` (`project-bundle-service.ts:95`).
- `Export project backup` is created only by `ensureEv12Fixture` (`apps/desktop/electron/main/ev12-fixture.ts:34-35`) and does not exist in the canonical performance fixture.
- The selector is not localization-, animation-, viewport-, popover-, or portal-dependent. Its deterministic semantic mismatch is sufficient to fail.

Matching by the controlled resource path is the smallest robust contract: the path is rendered in the card and the harness already contains a path-based locator for export/import flows.

## NAVIGATION_ANALYSIS

The harness opens the correct Permission Center surface before starting export. Reaching line 298 proves that it found the dialog, policy form, and an existing card's `Allow once` button. It is not waiting on a wrong renderer panel.

However, operation ordering is incomplete: opening Permission Center first is valid because it polls every 400 ms, but the harness then invokes an operation that opens a separate native Save dialog and does not drive that surface. This is a fixture/path-selection navigation omission, followed by a stale in-dialog selector.

## ASYNC_ANALYSIS

No production propagation race is evidenced:

- request insertion occurs synchronously before `PERMISSION_REQUESTED` is awaited;
- the waiter is registered before event publication;
- Permission Center polls every 400 ms independently of Event Bus delivery;
- 30 seconds is 75 polling periods.

The deterministic waits are instead on prerequisites that cannot satisfy the harness contract: unresolved/uncontrolled native path selection and a non-current action label. Increasing the selector timeout would not repair either defect and is not proposed.

## AUTOMATED_VS_NATIVE_DIFFERENTIAL

| Behavior | Automated test | Native path | Difference | Causal relevance |
|---|---|---|---|---|
| Fixture counts and ASK rules | Fixture tests validate cardinalities and project `OUTSIDE_WORKSPACE_ACCESS=ASK`. | Canonical DB contains 40 existing requests and ASK rules. | Does not invoke export or distinguish the new card. | Explains why generic first-card precondition passes but export request is not proved. |
| Permission service ASK lifecycle | `permission-service.test.ts:45-68` uses in-memory DB/EventBus and direct `authorize`. | Must traverse preload, IPC, path dialog, bundle service, database, polling UI. | Bypasses path acquisition and renderer. | Cannot detect the first divergence. |
| Export permission-before-write | `project-bundle-service.test.ts:24-30` directly calls `exportFile` with a target and mocks `authorize`. | IPC must first obtain the target from controlled mode or Save dialog. | Bypasses Electron dialog and real permission UI. | Cannot detect the disabled controlled-path mode. |
| EV12 IPC | `ev12-ipc.test.ts:6-16` registers mocked services/dialogs; export dialog returns `null`; export flow is not asserted. | Real handler awaits main-process dialog then bundle service. | No end-to-end export request. | Cannot prove request materialization. |
| Attempt environment | `ev12-performance-native.test.mjs:28-34` checks data path and absence of GPU-disable keys. | Main gates controlled paths on `NODUS_EV12_FIXTURE==='1'`. | Test never asserts that controlled paths are actually consumable. | Direct coverage gap for the first defect. |
| Permission Center rendering | No automated test renders current Permission Center against real IPC and canonical fixture. | Real React DOM/polling. | UI contract is untested end-to-end. | Allows stale action selector to pass 93/93. |
| Permission UI adapter | Existing test injects a pre-create exception and verifies error preservation (`ev12-performance-native.test.mjs:123-139`). | Native run reaches line 298. | No test executes adapter navigation/selector with current product action. | Direct coverage gap for stale selector. |
| Accessible selector | No automated test asserts the new export card plus exact button role/name. | `Allow once` button exists, but requested card label is stale. | Button contract and card identity are conflated. | Produces ambiguous timeout. |
| Event propagation | Permission service unit test proves in-process events; UI polls snapshots. | Full IPC/renderer state not specifically checkpointed. | No native request checkpoint. | Not causal on present evidence; observability gap remains. |
| Cleanup exit observation | Unit test mutates `exitCode=0` synchronously inside mocked close. | Real Windows child remained `exitCode=null` at five-second cutoff, later zero residuals. | Mock excludes delayed/unobserved exit. | Explains secondary cleanup FAIL. |

The preserved `93/93 PASS` result is valid for its automated scope and was not rerun. It does not certify the real dialog-to-permission-to-DOM chain.

## ROOT_CAUSE_CLASSIFICATION

`I. MULTIPLE INDEPENDENT DEFECTS`

- Defect 1: harness fixture/path-selection contract defect. Controlled path variables are supplied but disabled, so request materialization is not deterministically reached.
- Defect 2: harness selector defect. The card selector uses an old synthetic-fixture action label instead of the current production action/resource.

No production defect is established. `Allow once` should exist for a correctly materialized ASK request, so classification H does not apply. Categories E, F, and G are unsupported because the failed run did not deterministically reach the relevant production boundary.

## ROOT_CAUSE_CONFIDENCE

`HIGH`

Confidence is based on direct source contracts, the frozen fixture contents, and the exact line-specific native timeout. No causal claim is made beyond the permission-ui timeout.

## REPAIR_OWNERSHIP

`TEST-ONLY / CERTIFICATION INFRASTRUCTURE`

Production already provides:

- a controlled EV12 dialog-path mechanism;
- ASK permission insertion and resolution;
- a correct `Allow once` control;
- path/action/context rendering;
- permission-before-write enforcement.

The harness fails to activate and observe those existing contracts. A production change is neither necessary nor justified by this evidence.

## MINIMUM_REPAIR_PLAN

Do not implement under this audit authorization.

### 1. Make the controlled export path reachable

- **FILE:** `apps/desktop/scripts/ev12-performance-native.mjs`
- **CURRENT BEHAVIOR:** `buildAttemptEnvironment` sets `NODUS_EV12_FIXTURE=''` while setting `NODUS_EV12_EXPORT_PATH`; main ignores the latter and opens a native Save dialog.
- **EXPECTED BEHAVIOR:** the non-classificatory performance fixture supplies its controlled export destination to the existing main-process test dialog contract, with no access to a real user project/path.
- **WHY IT IS WRONG:** the scenario cannot reach `ProjectBundleService.exportFile` or materialize its permission request without external/manual dialog interaction.
- **MINIMUM CHANGE:** set `NODUS_EV12_FIXTURE='1'` in the performance attempt environment while keeping `NODUS_CANVAS_FIXTURE=''`. This activates only the existing controlled dialog-path lookup; because EV12 data seeding is nested under `NODUS_CANVAS_FIXTURE==='1'`, it does not inject the old synthetic permission request into the canonical database.
- **TESTS REQUIRED:** assert the exact environment pair (`NODUS_EV12_FIXTURE='1'`, `NODUS_CANVAS_FIXTURE=''`), controlled paths present, no smoke lifecycle, no GPU flags/wrapper, and no synthetic fixture seeding path.

### 2. Identify the newly materialized request by its stable resource

- **FILE:** `apps/desktop/scripts/ev12-performance-native.mjs`
- **CURRENT BEHAVIOR:** line 297 filters by stale text `Export project backup` and line 298 waits for its `Allow once` button.
- **EXPECTED BEHAVIOR:** prove and operate on the new request for `state.primary.exportPath`, whose production action is `Export Nodus project bundle` and whose capability is `OUTSIDE_WORKSPACE_ACCESS`.
- **WHY IT IS WRONG:** the old text belongs to a different synthetic fixture and cannot identify the production export request in the canonical fixture.
- **MINIMUM CHANGE:** before DOM interaction, query `window.nodus.permissions.snapshot(projectId)` until exactly one PENDING request matches the controlled resource, capability, current action, project, and null subordinate scopes; record request-created/pending evidence. Then locate that card by the controlled resource path and use the existing exact-role `Allow once`/`Deny once` controls. Do not alter production labels or add timeout.
- **TESTS REQUIRED:** adapter test with existing unrelated pending cards; proof that stale label is rejected; proof that matching resource/action/scope selects exactly one request; request-not-created produces a material harness error at a distinct checkpoint; current accessible button contract passes.

### 3. Repair cleanup exit observation separately

- **FILE:** `apps/desktop/scripts/ev12-performance-native.mjs` and its tests; if needed, the test-only launcher `apps/desktop/scripts/ev12-cdp-launch.mjs`.
- **CURRENT BEHAVIOR:** `closePerformanceLaunch` treats cleanup as PASS only when `child.exitCode` becomes non-null within five seconds. The preserved run had no close exception, one cleanup call, fixture removal, zero residual processes, and a healthy host, yet remained FAIL because exit code was not observed at that cutoff.
- **EXPECTED BEHAVIOR:** distinguish process termination/residual absence from exit-code observability, preserving an unobserved exit code without falsely converting verified cleanup into FAIL.
- **WHY IT IS WRONG:** the current mock forces synchronous `exitCode=0` and does not cover delayed Windows child-process observation; the gate reports an accounting failure even when scoped postflight proves no process remains.
- **MINIMUM CHANGE:** await a bounded child `exit`/`close` observation registered before termination and/or reconcile against the existing scoped process-tree postflight. Record termination result and exit-code observability as separate fields. Do not weaken the zero-residual requirement or reinterpret abnormal exit as PASS.
- **TESTS REQUIRED:** delayed exit event, absent exit code with confirmed scoped disappearance, real nonzero exit, close exception, timeout with a surviving process, idempotent exactly-once cleanup, and preservation of primary versus cleanup errors.

## CLEANUP_ANALYSIS

Secondary cleanup classification: `B. accounting/exit-observation defect`.

Preserved facts:

- cleanup registered and invoked exactly once;
- `app.close()` produced no captured exception;
- fixture removal succeeded;
- scoped residual process count was zero;
- postflight host sanity passed;
- `child.exitCode` was still null at the fixed five-second observation cutoff;
- cleanup result was therefore set to FAIL by `closePerformanceLaunch` lines 176-180.

The evidence proves final absence of residual processes, but it does not prove a normal Electron exit code. Those are distinct facts. This secondary defect neither caused nor replaces the permission-ui timeout.

## CLEANUP_REPAIR_DECISION

`CLEANUP_REPAIR_REQUIRED`

The next native validation contract requires cleanup PASS. Re-running unchanged would retain a known risk of another accounting-only FAIL even if permission-ui succeeds. The repair must remain test-only and separate from the permission root cause.

## Change-impact declarations

- `HARNESS_HASH_WILL_CHANGE = true`
- `PRODUCTION_HASH_WILL_CHANGE = false`
- `NEW_AUTOMATED_VALIDATION_REQUIRED = true`
- `NEW_NATIVE_VALIDATION_REQUIRED = true`

The new native validation must not be bundled into repair authorization. It requires a later, separate authorization after the repaired harness identity and automated evidence are frozen.

## NEXT_ALLOWED_ACTION

Minimum action requiring human authorization:

> Authorize a test-only certification-infrastructure repair limited to `ev12-performance-native.mjs`, its focused tests, and—only if required for exit observation—`ev12-cdp-launch.mjs`: activate the existing controlled EV12 dialog paths without enabling synthetic canvas seeding; replace the stale action-label lookup with an exact request snapshot/resource/scope contract; and separate cleanup termination proof from exit-code observability. Run only focused automated validation, freeze the new harness hash, preserve all historical evidence, then STOP before any Electron/native execution.

No native retry, classificatory benchmark, production modification, EV13, EV14, commit, push, or deploy is authorized by this audit.

