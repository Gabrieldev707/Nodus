# EV12 Performance Measurement Boundary — Revision 1

Date: 2026-09-21  
Status: **HUMAN DECISION — AUTHORIZED**  
Measurement contract revision: **1**

## Human decision

For click driven EV12 interaction response metrics, classificatory product latency starts immediately before synthetic input is dispatched toward the renderer and ends when the required visible product state is observed. Automation owned locator resolution, polling, stability checks, and scheduling before dispatch are outside the product response threshold and remain recorded as diagnostic preparation time.

## Previous and revised contracts

| Field | Previous boundary | Revision 1 boundary |
| --- | --- | --- |
| Start | Immediately before `locator.click()`, including Playwright preparation | Node `performance.now()` immediately before trusted CDP `Input.dispatchMouseEvent` `mousePressed` |
| End | Required visible state observed | Same required visible state observed |
| Clock | Node monotonic `performance.now()` | Same Node monotonic `performance.now()` for dispatch and visible state |
| Preparation | Included in product response | Recorded separately as `automationPreparationDurationMs` |
| Input delivery | Included indirectly | Explicitly included from the dispatch request onward |

The marker is not placed at product handler entry. CDP delivery, DOM event delivery, handler execution, React work, rendering, and visible state observation remain inside `productResponseDurationMs`.

## Rationale

The 2026-09-20 actionability investigation established that Playwright preparation was material while the observed targets and immediate ancestors remained attached, visible, enabled, unobstructed, geometrically stable, and without active layout animation. Residual renderer frame and CDP delivery causes remained unproven. The human decision therefore assigns framework owned pre-dispatch work to a separately retained diagnostic interval.

## Product readiness safeguard

Before dispatch, the revised harness observes that the target is attached, visible, enabled, stable across two animation frames, and is the center point event recipient. The full preparation duration and readiness state are retained. An unavailable, disabled, obscured, detached, moving, or unstable target causes `PRODUCT_INPUT_TARGET_NOT_READY`; it cannot silently become a shorter product response sample.

This safeguard records product readiness without inventing a new threshold. It does not use `force`, invoke a handler directly, or omit actual input delivery.

## Metric scope

Affected metrics:

- `permissionCenterOpen`: `INPUT_DISPATCH → PERMISSION_CENTER_REQUIRED_VISIBLE_STATE`, threshold unchanged at 250 ms.
- `activityAfterRecovery`: the click driven response portion is `INPUT_DISPATCH → RECOVERY_ACTIVITY_REQUIRED_VISIBLE_STATE`, threshold unchanged at 500 ms. `recoveryReadyToInputDispatchMs` is retained separately so product readiness after recovery is visible.

Unaffected metric:

- `pendingRequestRender`: its existing semantic start and end remain unchanged, threshold 250 ms. The unresolved persistence to identity observation expansion is not discarded or attributed to actionability.

All other EV12 thresholds, fixture semantics, launcher, composite readiness oracle, product default GPU policy, sample counts, and all samples rule remain unchanged.

## Historical evidence policy

The original EV12 classificatory native performance result and both remediation rounds remain immutable historical `FAIL` evidence under the broader measurement implementation used at that time. Revision 1 creates new evidence under `docs/evidence/ev12/performance-measurement-boundary-revision-1/`; it does not overwrite or reclassify any earlier result.

## Harness implementation

The revised adapter resolves and verifies the target and creates the renderer CDP session before the response clock starts. In one Node monotonic clock domain it then:

1. records `inputDispatchAt`;
2. sends trusted `mousePressed` and `mouseReleased` CDP input;
3. records input delivery completion;
4. observes the unchanged required visible state;
5. records the visible state endpoint;
6. emits separate automation preparation, input delivery, and product response durations.

`MEASUREMENT_CONTRACT_REVISION = 1`. Production code is read only for this correction.

## Native recovery and classificatory outcome — 2026-09-22

The exact 30-file identity remained `971108280fc8b5eecb8189a0eeb3ae078ff107f18ce221d46b3d1c48b8298780`. One newly authorized exact-identity control, with zero internal retries, passed 110/110 automated tests and the full native validity path: process creation, CDP, composite oracle, fixture, Revision 1 collector/counters, default GPU policy, cleanup, fixture removal, host sanity, and zero residual Electron processes. `CURRENT_VALIDITY=PASS`; the prior `0xC0000135` execution remains preserved and its root cause remains unproven.

The Revision 1 benchmark then executed two preserved warmups and five valid samples per metric. Permission Center failed 3/5 samples over 250 ms; unchanged Pending Request failed 2/5 over 250 ms; Activity after recovery passed 5/5 under 500 ms. Execution validity was PASS, with zero invalid attempts or replacements.

Final state: **REVISION_1 HARNESS VALIDITY PASS / CLASSIFICATORY PERFORMANCE FAIL — STOP**. No affected regression, production change, EV13, or EV14 followed.

Recovery evidence: `docs/evidence/ev12/performance-measurement-boundary-revision-1/native-validation-recovery/recovery-2026-09-22T03-51-49.301Z/`.

Classificatory evidence: `docs/evidence/ev12/performance-measurement-boundary-revision-1/classificatory-performance/run-2026-09-22T03-53-21.276Z/`.
