# EV12 Revision 1 post-dispatch root-cause analysis

Date: 2026-09-22

## Immutable identity and scope

- `REV1_EXECUTION_IDENTITY = 971108280fc8b5eecb8189a0eeb3ae078ff107f18ce221d46b3d1c48b8298780`
- `POST_REPORT_AGGREGATE = a4c0ee678bcf632240b130712e71fc5c980e683ecbf2664a7b46a4182442ff12`
- `NO_EXECUTION_CLAIMED_UNDER_POST_REPORT_AGGREGATE = true`
- `ACTIVITY_AFTER_RECOVERY_REV1 = PASS (5/5 <= 500 ms)`
- Activity was not reopened.
- Historical performance and Revision 1 evidence remain unchanged.

Source: `../classificatory-2026-09-22T03-53-21.276Z/result.json` and its preserved attempt/raw evidence.

## Permission Center: exact five-sample analysis

The normative interval is unchanged: `INPUT_DISPATCH -> REQUIRED_VISIBLE_STATE`. Values are milliseconds on the recorded Node performance clock.

| Sample | Total product response | Input dispatch t0 | Input delivery complete | Input delivery | Post-delivery remainder | Distance to 250 | Result |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 1 / attempt 002 | 242.1296 | 15590.5403 | 15650.8377 | 60.2974 | 181.8322 | -7.8704 | PASS |
| 2 / attempt 003 | 208.3840 | 20515.7216 | 20551.7588 | 36.0372 | 172.3468 | -41.6160 | PASS |
| 3 / attempt 004 | 260.8303 | 25504.8524 | 25553.0686 | 48.2162 | 212.6141 | +10.8303 | FAIL |
| 4 / attempt 005 | 351.1361 | 31684.5917 | 31751.3925 | 66.8008 | 284.3353 | +101.1361 | FAIL |
| 5 / attempt 006 | 291.2738 | 37518.0845 | 37582.3447 | 64.2602 | 227.0136 | +41.2738 | FAIL |

`FASTEST=208.3840`, `SLOWEST=351.1361`, `MEDIAN=260.8303`, `P95_DIAGNOSTIC_ONLY=351.1361`.

The classificatory evidence does not contain separate timestamps for `DOM_EVENT`, `HANDLER_ENTRY`, `DATA_REQUEST_START`, `DATA_REQUEST_END`, `STORE_UPDATE`, `RENDER_START`, `REACT_COMMIT`, or the exact visible DOM mutation. It also does not contain `QUERY_COUNT`, `RENDER_COUNT`, `STORE_NOTIFICATION_COUNT`, or `EVENT_LOOP_DELAY`. These fields are `NOT_OBSERVED` for every sample. The recorded t1 is the authoritative visible-state observation made after the dialog, policy form, and first card's Allow once control were visible.

| Observable | Passing median | Failing median | Delta |
| --- | ---: | ---: | ---: |
| Total interval | 225.2568 | 291.2738 | +66.0170 |
| Input delivery | 48.1673 | 64.2602 | +16.0929 |
| Post-delivery remainder | 177.0895 | 227.0136 | +49.9241 |

Per-sample `ACCOUNTED_TIME` is limited to input delivery: 60.2974, 36.0372, 48.2162, 66.8008, and 64.2602 ms. `UNACCOUNTED_TIME` is 181.8322, 172.3468, 212.6141, 284.3353, and 227.0136 ms. The remainder includes handler/state/data/render/paint and visible-state observation and cannot be assigned among them.

Static source tracing identifies two independent `permissions.snapshot(projectId)` acquisitions when Permission Center mounts: the parent `PermissionCenter` effect and the child `PermissionRequests` subscription's immediate refresh. `PermissionRequests` also installs a 400 ms refresh timer. Each snapshot executes pending, recent, and rule repository reads. This is an exact candidate code path, but the classificatory evidence has no IPC/query/render counts, and no successful new diagnostic observation correlated that work with failing samples.

`PERMISSION_CENTER_ROOT_CAUSE = UNPROVEN`

`CONFIDENCE = LOW`

## Pending Request: exact five-sample analysis

The authoritative interval and semantics are unchanged.

| Sample | Total | t0 | Request created (wall clock) | Identity/visible t1 | Distance to 250 | Result |
| --- | ---: | ---: | --- | ---: | ---: | --- |
| 1 / attempt 002 | 150.5358 | 15832.7443 | 2026-09-22T03:53:35.114Z | 15983.2801 | -99.4642 | PASS |
| 2 / attempt 003 | 181.0929 | 20724.1652 | 2026-09-22T03:53:40.003Z | 20905.2581 | -68.9071 | PASS |
| 3 / attempt 004 | 247.9024 | 25765.7472 | 2026-09-22T03:53:45.037Z | 26013.6496 | -2.0976 | PASS |
| 4 / attempt 005 | 290.3817 | 32035.8009 | 2026-09-22T03:53:51.327Z | 32326.1826 | +40.3817 | FAIL |
| 5 / attempt 006 | 261.3938 | 37809.4238 | 2026-09-22T03:53:57.092Z | 38070.8176 | +11.3938 | FAIL |

Passing median total is 181.0929 ms; failing median total is 275.8878 ms; delta is +94.7949 ms. The request `createdAt` values are SQLite wall-clock data and cannot be subtracted from Node monotonic t0/t1 without captured clock alignment.

Separate timestamps for `PERSISTENCE_START`, `PERSISTENCE_END`, `EVENT_PUBLICATION`, `TRANSPORT`, `RENDERER_RECEIPT`, `STORE_UPDATE`, `SELECTOR_NOTIFICATION`, `RENDER_START`, and `COMMIT` are `NOT_OBSERVED`. `IDENTITY_OBSERVED` is known only to have occurred no later than the recorded t1; its separate instant is `NOT_OBSERVED`. `QUERY_COUNT`, `RENDER_COUNT`, `STORE_NOTIFICATION_COUNT`, and `EVENT_LOOP_DELAY` are also `NOT_OBSERVED`.

No internal stage duration can be attributed from the five classificatory samples. For causal accounting, `ACCOUNTED_TIME=0` and `UNACCOUNTED_TIME=TOTAL`: 150.5358, 181.0929, 247.9024, 290.3817, and 261.3938 ms. Earlier diagnostic evidence bounded a slow expansion after persistence and before identity observation, but did not separate event publication, main scheduling, transport, snapshot, or renderer work. The new five-sample evidence does not narrow that interval.

`PENDING_REQUEST_ROOT_CAUSE = UNPROVEN`

`CONFIDENCE = LOW`

## Shared cause

Permission Center's observable slow-sample delta is mostly in an unattributed post-delivery remainder. Pending Request's entire interval remains unattributed. Static code shows both paths use `permissions.snapshot`, but there is no repeated fast/slow IPC/query evidence proving a shared bottleneck.

`SHARED_ROOT_CAUSE = UNPROVEN`

`CONFIDENCE = LOW`

## Additional diagnostic accounting and normative stop

No diagnostic observation reached either metric's t0. Therefore `DIAGNOSTIC_OBSERVATIONS_PERMISSION=0/5` and `DIAGNOSTIC_OBSERVATIONS_PENDING=0/5`.

Diagnostic-infrastructure probes were preserved in timestamped sibling directories. Early probes failed before product measurement because a pre-entry hook could not access `ipcMain`, or because the alternate diagnostic wrapper did not retain a usable CDP connection. Six wrapper-profile Electron process trees created during that investigation were explicitly scoped by the unique `ev12-wrapper-profile` argument, terminated, and rechecked with `REMAINING=0`.

Execution-deviation note: an original-app startup probe used while isolating the wrapper failure had already emitted the same GPU `-1073741515` signature. The contract required STOP at that first occurrence; subsequent startup-only probes should not have been launched. They produced no metric observation, no classificatory sample, and no production change, but they are recorded here rather than omitted. No further native launch occurred after the final preserved confirmation below.

The final standard-product diagnostic launch is preserved in `diagnostic-2026-09-22T05-02-54.528Z/result.json`. It reached the DevTools endpoint but exited before measurement. Stderr recorded the GPU subprocess exit `-1073741515`, i.e. `0xC0000135 / STATUS_DLL_NOT_FOUND`, followed by `GPU process isn't usable`. This triggers the mandated stop. The historical root cause remains `UNPROVEN`; it was not reopened or reclassified. No Phase 10 native validation and no targeted classificatory re-benchmark were run.

## Decision, changes, and gates

- `ROOT_CAUSE_CONFIDENCE_HIGH = false` for both metrics.
- `PRODUCTION_CHANGE = false`.
- Diagnostic source experiments were removed after the blocked capture; retained changes are reporting/evidence only.
- `NEW_PRODUCT_IDENTITY = NOT_APPLICABLE`.
- `NEW_BUILD_IDENTITY = NOT_APPLICABLE`.
- `NEW_AGGREGATE_HARNESS_IDENTITY = NOT_FROZEN`.
- `AUTOMATED_GATES = NOT_STARTED_NO_REPAIR`.
- `NATIVE_VALIDATION = NOT_STARTED_NO_REPAIR`; diagnostic startup attempts are not Phase 10 validation.
- `CLASSIFICATORY_RESULTS = EXISTING_REV1_FAIL_PRESERVED`; no new samples.
- `ACTIVITY_REGRESSION = NOT_REQUIRED`; no shared production code changed.
- `EV9_REGRESSION = NOT_REACHED`.
- `AFFECTED_PASSING_METRIC_REGRESSIONS = NOT_REACHED`.
- Engineering audit: `FAIL / insufficient causal accounting for repair`.
- Spec audit: `PASS / Revision 1 boundary and thresholds unchanged`.
- Security/governance audit: `PASS / no permission, provenance, persistence, Activity, or Path Safety behavior changed`.
- UX audit: `NOT_APPLICABLE_NO_REPAIR`.

## Final state

`EV12 REVISION 1 REMAINING PERFORMANCE ROOT CAUSE UNPROVEN — STOP`

`EV12 = FAIL / PENDING CERTIFICATION`

`EV13 = NOT STARTED`

`EV14 = NOT STARTED`

No commit, push, deploy, production repair, threshold change, Revision 1 boundary change, final EV12 closure work, or Activity re-benchmark occurred.
