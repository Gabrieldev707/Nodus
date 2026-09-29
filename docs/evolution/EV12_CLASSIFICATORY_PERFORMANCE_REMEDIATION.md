# EV12 classificatory performance remediation

## State and evidence custody

**STOP — remediation has not passed.** EV12 remains **FAIL / PENDING CERTIFICATION**; EV13 and EV14 remain **NOT STARTED**. This report records two valid native remediation rounds. No valid slow sample was retried, replaced, removed, or reclassified. The original 20-sample result remains the authoritative trigger: `docs/evidence/ev12/native-certification-recovery/performance-2026-09-20T17-43-19.554Z/`.

The authorized human STOP condition is reached: the dominant cause of the remaining Permission Center latency is **UNPROVEN**, and another production change would be speculative. The 500 ms Activity path also remains above threshold after removal of its proven catalog wait. No threshold, frozen collector, clock, visible endpoint, fixture semantics, launcher, oracle, or GPU policy was changed. No commit, push, deploy, EV13, or EV14 was performed.

## Original performance contract

All times are milliseconds. The table preserves every originally passing metric as a regression constraint. Sample values are rounded here; `samples.json` retains exact values.

| Metric | Limit | Five original valid samples | Max | Median | Original status |
| --- | ---: | --- | ---: | ---: | --- |
| Permission evaluation | 10 | 0.46, 0.43, 0.37, 0.38, 0.36 | 0.46 | 0.38 | PASS |
| Recovery startup overhead | 500 | -155.11, 178.56, -135.72, 1.60, -80.81 | 178.56 | -80.81 | PASS |
| Export | 1000 | 501.43, 484.16, 513.17, 532.04, 520.32 | 532.04 | 513.17 | PASS |
| Import preview | 1000 | 439.89, 466.70, 450.49, 451.49, 453.77 | 466.70 | 451.49 | PASS |
| Atomic import | 1500 | 581.84, 657.85, 606.69, 648.34, 636.57 | 657.85 | 636.57 | PASS |
| Canvas after import | 500 | 81.40, 44.22, 40.37, 47.54, 106.90 | 106.90 | 47.54 | PASS |

The original failures were Permission Center open, median **466.89**, 5/5 over 250; pending request render, median **350.66**, 5/5 over 250; and Activity after recovery, median **2522.07**, 5/5 over 500. Original execution validity was PASS, with four warmups, 20 valid samples, zero invalid samples, and no normative STOP.

## Profile and causal findings

| Failed metric | Observed breakdown | Root cause classification and confidence |
| --- | --- | --- |
| Permission Center open | A nonclassificatory native trace recorded 481.44 total: Playwright button action 256.47, dialog visibility 12.23, policy form 18.37, first Allow control 193.99. Renderer markers placed dialog DOM 32.8 after the click event, first card DOM 129.5 after it, and painted frame 262.5 after it. CSS-only rule and card containment probes did not materially improve the path. | **UNPROVEN** dominant cause. The parent and child each request a permissions snapshot on mount, but its measured contribution to the threshold failure was not established. No production change to this path is justified by the profile. |
| Pending request render | The original 400 ms refresh poll could delay visibility. A diagnostic measured 222 total, including one snapshot IPC call of 91 and matching card lookup of 62. | **UNNECESSARY_WAIT**, high confidence for the original polling component; remaining variation is unresolved. The existing notification change event now triggers refresh immediately, with the 400 ms poll retained as fallback. |
| Activity after recovery | A Core diagnostic on the frozen recovery fixture measured first `EnvironmentService.snapshot()` at 2347.81, of which provider `execution.catalog()` consumed 2304.63; recent Activity query took 2.51 and target-node lookup 2.22. A later renderer diagnostic showed the Activity section after the fast endpoint was built, while the full snapshot still took about 2292. In another trace the recovery notice was already in the DOM at observation start, yet `notice.waitFor` took 427.99 and the Playwright View Activity action 540.75; total was 1026.71. | **UNNECESSARY_WAIT** on unrelated catalog, high confidence for the original multi-second delay. Remaining measured time is mainly before the Activity view receives the click; its product cause is **UNPROVEN**. The native collector remains valid, so these slow samples remain product performance failures under the frozen contract. |

Profile sources: `docs/evidence/ev12/classificatory-performance-remediation/core-profile-2026-09-20T18-24-01.694Z/`, `profile-2026-09-20T18-28-20.827Z/`, `profile-2026-09-20T20-48-07.685Z/`, and `profile-2026-09-20T20-50-12.039Z/`. The UI diagnostic attempts ended `DIAGNOSTIC_STOP` when their additional temporary-fixture removal encountered `EBUSY`; their timing observations are nonclassificatory. Native benchmark attempt cleanup passed. The diagnostic cleanup failure is not used to invalidate either benchmark.

## Production repair identity and automated checks

One source repair identity was implemented, with test-first RED then GREEN checks:

- `PermissionRequests` subscribes to the existing notification change event and retains its polling fallback. This targets the proven polling delay without changing permission decisions, identities, or provenance. Regression test: `permission-refresh.test.ts`.
- `EnvironmentService.activity(projectId)` supplies the existing bounded, ordered, project-scoped Activity mapping without awaiting provider catalog. A trusted `nodus:environment:activity` IPC/preload method lets the Activity tab show that complete Activity list while the full environment snapshot loads. Regression tests: `environment-service.test.ts` and `environment-ipc.test.ts`.
- No production path boundary, recovery reconciliation, event persistence, or Activity ordering rule was modified. The temporary renderer timing marks were removed before the native rounds.

Focused permission, Activity, recovery, persistence, event-bus, and IPC tests passed **38/38** across 12 files. Path Safety and performance harness automated tests passed **83/83**. Desktop typecheck, scoped ESLint, and build passed before native measurement. A final focused rerun passed **7/7** across three files, desktop typecheck PASS, and scoped ESLint PASS. The authoritative lint gate is scoped; the repository-wide 49 historical errors were not treated as waived or repaired. The prior native Path Safety certification remains 20/20 PASS; this work did not touch path-boundary production behavior.

## Native remediation rounds

Each round used the frozen native scenario adapters for permission UI and recovery, one warmup and five valid measured attempts per scenario. Values are rounded here; each round's `result.json`, `samples.json`, `attempts.jsonl`, raw records, and manifests preserve exact values. All six attempts per scenario are distinct. Both rounds had execution validity PASS, 12 total attempts, zero invalid attempts, no normative STOP, and normal product GPU launch.

| Round and metric | Warmup | Five valid samples | Limit | Result |
| --- | ---: | --- | ---: | --- |
| 1 — Permission Center open | 653.75 | 481.69, 592.74, 663.07, 439.92, 596.54 | 250 | FAIL 5/5 |
| 1 — Pending request render | 143.21 | 139.79, 142.78, 147.86, 169.70, 136.95 | 250 | PASS 5/5 |
| 1 — Activity after recovery | 3298.28 | 3256.66, 3108.72, 3223.15, 2652.86, 3085.09 | 500 | FAIL 5/5 |
| 2 — Permission Center open | 753.65 | 531.20, 736.42, 441.04, 578.84, 714.79 | 250 | FAIL 5/5 |
| 2 — Pending request render | 168.50 | 166.11, 133.48, 180.06, 154.60, 288.16 | 250 | FAIL 1/5 |
| 2 — Activity after recovery | 913.07 | 845.05, 877.89, 795.41, 1132.57, 957.35 | 500 | FAIL 5/5 |

Round 1 evidence: `docs/evidence/ev12/classificatory-performance-remediation/round-1-2026-09-20T18-41-30.605Z/`. Its desktop build had been refreshed, but `packages/core/dist` was stale, so the new Activity IPC called an older Core runtime without `activity(projectId)`. This was discovered after the round; **the valid Round 1 failures remain FAIL**. The workspace was then fully rebuilt with `pnpm build`, and the compiled Core method was verified. Round 2 evidence: `docs/evidence/ev12/classificatory-performance-remediation/round-2-2026-09-20T20-52-05.428Z/`. Its additional runtime package manifest records SHA-256 `97e8997b6ead6658ec1d648ec8844cb5e1a4c04efa13f71b2a7fdb2cf20801c5`. Round 2 Activity median improved to **877.89**, still above 500 in all five samples. Pending render had one valid 288.16 sample, which remains FAIL and was not replaced.

## Audits, regressions, and STOP

The source review found no permission decision, request identity, Activity persistence/order, recovery reconciliation, or Path Safety boundary change. Focused tests support those narrow invariants. Full engineering, spec, security/governance, and UX audit **PASS was not established**, because the three target metrics did not all pass and the residual root causes were not proven. The originally passing native metrics and EV9 critical log path were **not remeasured**: the authorization schedules those regression measurements after all three failed metrics pass. Their historical PASS evidence remains historical and does not certify this repair identity.

The loop stops after **one source repair identity and two native remediation rounds**, below the five-identity/five-round limit, because another production optimization would be speculative. Current classification is **EV12 CLASSIFICATORY NATIVE PERFORMANCE REMEDIATION = FAIL / STOP**. No final EV12 closure was performed.

## ROOT-CAUSE DEEP DIAGNOSTIC — 2026-09-20

### Scope, identities, and historical sequence

The later authorization reopened **diagnosis first**. Production remained read-only throughout this phase. The round 2 manifests were checked path by path before and after native observation: product 182/182, desktop build 83/83, runtime packages 264/264, and frozen harness 28/28 files matched. `docs/evidence/ev12/classificatory-performance-remediation/root-cause-deep-diagnostic/identity.json` records the SHA-256 identities, fixture, oracle, `PRODUCT_DEFAULT` GPU policy, thresholds, and the seven production files changed in the earlier remediation. The new scripts and evidence are diagnostic only; they are outside those identities.

| Metric | Original baseline, five valid samples | Round 1, five valid samples | Round 2, five valid samples |
| --- | --- | --- | --- |
| Permission Center open (≤250) | 493.15, 347.70, 466.89, 494.86, 429.90 — FAIL 5/5 | 481.69, 592.74, 663.07, 439.92, 596.54 — FAIL 5/5 | 531.20, 736.42, 441.04, 578.84, 714.79 — FAIL 5/5 |
| Pending request render (≤250) | 415.44, 371.66, 350.66, 337.41, 331.18 — FAIL 5/5 | 139.79, 142.78, 147.86, 169.70, 136.95 — PASS 5/5 | 166.11, 133.48, 180.06, 154.60, 288.16 — FAIL 1/5 |
| Activity after recovery (≤500) | 2496.60, 2555.11, 2522.07, 2518.08, 2530.23 — FAIL 5/5 | 3256.66, 3108.72, 3223.15, 2652.86, 3085.09 — FAIL 5/5 | 845.05, 877.89, 795.41, 1132.57, 957.35 — FAIL 5/5 |

This diagnostic did **not** rerun or replace any classificatory sample. Its five permission and five recovery observations are in `root-cause-deep-diagnostic/observation-2026-09-20T21-10-07.037Z/`, `observation-2026-09-20T21-11-19.901Z/`, and `observation-2026-09-20T21-14-52.915Z/`. The fourth observation also has `root-cause-deep-diagnostic/playwright-api-observation-4.txt`. Each used the frozen synthetic fixture, normal GPU launch, composite readiness oracle, native UI, and a fresh process. These results are **nonclassificatory**. Cleanup passed in all ten scenario observations. Temporary synthetic fixture directories were retained for read-only SQL inspection because the older diagnostic's extra recursive removal had encountered `EBUSY`.

### Instrumentation and clock accounting

`diagnose-ev12-root-cause.mjs` used the Node monotonic `performance.now()` clock for the same outer UI intervals as the native adapter. Renderer `performance.timeOrigin + performance.now()` markers were calibrated against a Node midpoint; calibration round trips were about 8–55 ms, so cross-process partitions below that uncertainty are approximate. Markers capture DOM click dispatch, dialog/card or Activity row insertion, and a later animation frame. A `PerformanceObserver` recorded renderer long tasks; a passive 50 ms timer recorded maximum drift; the fifth observation also recorded frame intervals. The fourth observation enabled Playwright's action log. `analyze-ev12-root-cause-sql.mjs` opened retained synthetic SQLite files read-only for counts and query plans. Diagnostic scripts passed `node --check` and scoped ESLint. The product, build, runtime package, and harness manifests still matched after observation.

The context bridge did not permit replacement of `window.nodus` methods (`permissionSnapshot`, `environmentActivity`, `environmentSnapshot`, `bundleExport` wrappers all returned false). Therefore the probe does **not** claim native IPC call totals, backend receive times, React component render counts, transaction durations, or exact main-process event-loop delay. DOM mutation counts and SQL rows are labeled as such; they are not substitutes for render, statement, or event-delivery counts. No fake timeline stage was filled in.

### Permission Center timelines and counters

The five fresh-launch diagnostic intervals used the frozen visible condition: dialog, policy form, and first `Allow once` control. The coarse accounting partitions the complete interval at the actual renderer click event. Cross-process values below are approximate because of the clock calibration; the two partitions sum to the measured total by construction.

| Observation | Total | Before click dispatch | Click dispatch to visible-ready | First card DOM after click | Long tasks | Permission DOM mutations / cards visible |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 635.94 | 401.10 | 234.84 | 63.60 | 2 | 143 / 41 |
| 2 | 746.26 | 481.68 | 264.58 | 69.70 | 1 | 143 / 41 |
| 3 | 675.47 | 403.49 | 271.98 | 60.90 | 1 | 143 / 41 |
| 4 | 596.07 | 263.39 | 332.68 | 128.20 | 1 | 143 / 41 |
| 5 | 945.88 | 547.30 | 398.59 | 114.90 | 2 | 143 / 41 |

The before-click region correlates with total duration across these five observations (`r≈0.89`), and in four of five observations it alone exceeded the 250 ms contract. The fourth Playwright log attributes 241 ms specifically to its *visible, enabled, stable* actionability wait for the already resolved Permission Center button. The action log also shows about 24 ms to resolve the locator and 57 ms for the click action; then the policy form lookup took about 173 ms. Those are observed boundaries, not proof of why actionability or locator resolution was slow. The fifth probe recorded a maximum 474.5 ms frame interval across the combined open/pending window, but did not localize that interval to one call.

The source has two initial permission snapshot requests, one in `PermissionCenter` and one in `PermissionRequests`. Each snapshot issues repository reads for pending, recent, and rules. This establishes possible duplicate acquisition, but native IPC/query counts and its share of the measured latency were not captured; it is **not** an established dominant root cause. The fixture had 40 baseline permission requests and 100 rules; the dialog displayed 41 cards after the new request. Canvas stayed at 40 nodes while Permission Center opened; Canvas DOM mutations were 0–5, versus 143 permission mutations. Actual React render counts, shell component renders, and first-mount versus warm-mount comparison remain unmeasured. The observations are cold, fresh-process paths only. **ACCOUNTED TIME:** the before/after-click partitions account for each whole interval. **UNACCOUNTED CAUSE:** work inside the actionability and post-click/visible-ready waits cannot be causally assigned to a particular product component.

### Pending request: passing versus failing diagnostic observation

The fifth diagnostic reproduced an over-threshold pending interval at **366.74 ms**. It is separate from the preserved 288.16 ms classificatory failure in round 2. All five diagnostic paths performed one identity poll and persisted one new request; no extra poll explains the slow observation. SQL `created_at` places creation 4–7 ms after interval start in all five, including the slow case. The table decomposes the same Node clock interval into disjoint stages.

| Observation | Total | Export call dispatch | Dispatch to identity observed | Matching card lookup | Allow control observation | Polls |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 185.48 | 31.33 | 70.46 | 48.56 | 35.13 | 1 |
| 2 | 182.48 | 25.89 | 62.05 | 48.49 | 46.04 | 1 |
| 3 | 176.42 | 40.02 | 68.80 | 48.49 | 19.11 | 1 |
| 4 | 221.29 | 37.73 | 101.72 | 55.54 | 26.29 | 1 |
| **5, diagnostic FAIL** | **366.74** | **46.90** | **216.29** | **62.08** | **41.47** | **1** |

Against the four passing diagnostic observations, the fifth's dispatch-to-identity interval grew by about **140.5 ms**, accounting for about **80%** of its total increase. Total and that stage correlate (`r≈0.998`) across five observations. The new row was created near the beginning of the interval, and the slow case observed its identity about 256 ms after `created_at`, versus about 84–132 ms in the four passing cases. The narrowed region includes export/permission publication, IPC snapshot, renderer/host scheduling, and polling response. The context bridge blocked passive method wrapping, and no native backend or main-process event-loop timestamps were captured. Thus the exact substage and code cause of the 1/5 classificatory failure remain **UNPROVEN**. The notification subscription retained from the earlier repair is present; this diagnostic did not alter or revalidate its semantics.

### Activity timelines, dependency graph, database, events, and rendering

All five recovery observations began after the composite readiness oracle, matching the frozen metric start boundary. The recovery notice was already present in the DOM when the probe attached. The `notice.waitFor` call still took 276–637 ms; the action call then spent additional time before the renderer received the click. The click partition accounts for the complete measured interval at the calibrated clock boundary.

| Observation | Total | Notice wait | Ready to click dispatch | Click dispatch to visible-ready | Long tasks | Canvas nodes before → after | Activity rows visible |
| ---: | ---: | ---: | ---: | ---: | ---: | --- | ---: |
| 1 | 859.08 | 278.87 | 655.80 | 203.29 | 1 | 0 → 40 | 100 |
| 2 | 982.01 | 276.04 | 799.77 | 182.24 | 2 | 0 → 40 | 100 |
| 3 | 1175.12 | 637.22 | 942.22 | 232.90 | 4 | 0 → 40 | 100 |
| 4 | 1083.36 | 322.34 | 865.07 | 218.29 | 2 | 0 → 40 | 100 |
| 5 | 966.41 | 285.56 | 743.48 | 222.93 | 3 | 0 → 40 | 100 |

Ready-to-click time correlates with total Activity time (`r≈0.99`). In the fourth Playwright action log, the already present notice took 286 ms to resolve as a visible role; resolving View Activity took about 81 ms, its *visible, enabled, stable* actionability wait took **451 ms**, and the click action took about 118 ms. The renderer then inserted the dialog about 33 ms after click dispatch, the Activity section and recovery row about 120 ms after, and a later frame about 178 ms after. The fifth observation recorded a 433.4 ms maximum frame interval during the whole Activity window, but did not tie that interval to a specific product task. Recovery observations had 73 Canvas DOM mutations and 0→40 Canvas nodes while the notice was already present. That concurrency is observed; **causation by Canvas hydration is not established**. The probe did not capture actual React render or selector notification counts.

The source dependency graph for the visible recovered Activity row is:

```text
recovery beginStartup / unclean detection
  → reconcile interrupted state and persist summary
  → publish WORKSPACE_RECOVERED
  → Activity projector inserts the event
  → renderer recovery notice and View Activity action
  → trusted environment.activity IPC
  → bounded, ordered Activity query and target mapping
  → Activity list commit and visible recovered row
```

The first four steps are required for the correct durable recovery record. The Activity query and renderer commit are required for the frozen visible condition. Full environment snapshot catalog, git, profiles, usage, and process information are **not required before the recovered Activity row**; the previous repair already separated that query, and round 2 used the rebuilt Core runtime. Canvas hydration is concurrent with the notice in these observations, but the code/semantic evidence does not prove it can be deferred without affecting workspace restoration. No additional serial dependency has been proven dispensable.

Read-only SQL inspection of the retained synthetic databases found **one** `WORKSPACE_RECOVERED` Activity row per recovery fixture and 335 Activity rows for the active project. The ordered, bounded project query used `activity_project_time_idx`; measured read time was **0.81–12.60 ms** across the three first-recovery fixture copies and **1.69 ms** in the fifth. The SQLite files reported WAL mode and WAL/SHM sizes in each `sqlite-readonly-profile.json`. The Activity row appeared once, so no duplicate persisted recovery event was observed. The database also contained 1001 total Activity rows and 40 permission requests after recovery. These observations do not establish total native SQL statement/transaction counts, write durations, event delivery counts, index use by every internal target lookup, or absence of transient duplicate delivery. The earlier direct Core profile measured `listRecentActivity` at 2.51 ms and target mapping at 2.22 ms, consistent with the indexed query being much smaller than the present ~878 ms median. No full-history replay or repeat recovery reconciliation was observed, but the available probes do not prove their global absence.

**ACCOUNTED TIME:** the ready-to-click and click-to-visible partitions account for each Activity interval; the observed interval after click dispatch is roughly 182–233 ms and includes both rendering and collector observation. **UNACCOUNTED CAUSE:** what makes the role/element actionability and scheduling region take 656–942 ms is not causally isolated. The frozen measurement remains valid, and every over-threshold sample remains FAIL.

### Root-cause and repair decision

| Metric | Narrowest supported dominant region | Root-cause confidence | Minimum repair decision |
| --- | --- | --- | --- |
| Permission Center open | Before renderer click dispatch, including Playwright stable-element wait; then 41-card mount/paint and visible-control lookup | **UNPROVEN** product cause | No production repair. Duplicate snapshots and card rendering have not been shown to explain the dominant pre-click delay or to remove enough time for ≤250 ms. |
| Pending request render | From an already persisted request through one identity snapshot observation; the slow diagnostic observation expanded this region by ~140.5 ms | **UNPROVEN** exact IPC/scheduler/product cause | No production repair. One poll and one persisted request rule out extra polling or duplicate insertion in these observations; the expanding substage was not resolved. |
| Activity after recovery | After readiness but before click dispatch, including notice locator/actionability wait, concurrent with Canvas hydration and renderer long tasks | **UNPROVEN** causal product path | No production repair. Deferring Canvas or changing the frozen action/visible endpoint would need semantic proof or a prohibited benchmark-contract change. |

`SHARED_ROOT_CAUSE` for Permission Center open and Pending Request render = **UNPROVEN**. Both use permission snapshots and the same dialog, but their dominant observed intervals occur on opposite sides of the initial click, and no measured common code operation explains both. The evidence satisfies timing attribution to narrow regions, but **does not** satisfy the authorization's HIGH-confidence standard for a production change: the exact removable product work, repeated causal relationship, and semantic safety are unproven. Engineering, spec, security/governance, and UX audit PASS for a new repair were therefore **not** asserted.

Diagnostic limit: **5/5 observations per failed metric**, **0/3 new production repair iterations**, **0/3 new native remediation benchmark rounds**. No affected passing-metric regression or EV9 critical-path regression was run because the three failed metrics have not passed. No historical result was rewritten. Final state under this authorization: **EV12 PERFORMANCE REMEDIATION = STOP — REMAINING ROOT CAUSE UNPROVEN; EV12 = FAIL / PENDING CERTIFICATION; EV13 = NOT STARTED; EV14 = NOT STARTED.**

## INPUT-TO-RENDERER / ACTIONABILITY BOUNDARY INVESTIGATION — 2026-09-20

### Measurement contract audit

The authoritative sources are `EV_GATE12_PLAN.md` (thresholds and fixture), normative `EV12_PERFORMANCE_PROTOCOL_ADDENDUM.md` (§4, start/end definitions), frozen `ev12-performance-contract.mjs`, and the unchanged `ev12-performance-native.mjs` adapter. This diagnostic did not modify any of them. `actionability-boundary/identity.json` records path-by-path SHA-256 verification before and after observation: 182/182 product, 83/83 desktop build, 264/264 runtime package, and 28/28 frozen harness files matched round 2, with no divergence. Oracle, fixture, `PRODUCT_DEFAULT` GPU policy, and 250/500 ms thresholds were preserved.

| Metric | Specified contract | Implemented and actual measured contract |
| --- | --- | --- |
| Permission Center open | Start immediately before the native user action requesting open; end when the container and initial interaction state are visible. ≤250 ms. | Node `performance.now()` starts immediately before `await button.click()` in `runPermissionUiAttempt`. The locator is `.navigation-actions` → role button `Permission Center`. The same Node clock stops after visible dialog, policy form, and first card's `Allow once` control. Actual samples include Playwright locator resolution, actionability wait, input dispatch, product reaction, and visible-state lookup. |
| Activity after recovery | Start when recovery startup reaches `NODUS_DESKTOP_READY`; end when matching recovery Activity is visible in native Activity. ≤500 ms. | The same Node clock starts at `recoveryLaunch.readyAt`. The adapter resolves the recovery notice, waits for it, invokes its `View Activity` role-button `locator.click()`, waits for the environment dialog and recovered Activity text, and then stops. Actual samples include notice lookup, actionability, input dispatch, product reaction, and visible-state lookup. |

Both use **Playwright 1.63.0 `locator.click()`** with no `force` option. The official [Locator API](https://playwright.dev/docs/api/class-locator#locator-click) specifies actionability checks, optional scrolling, `page.mouse` input, and any initiated-navigation wait. The official [actionability definition](https://playwright.dev/docs/actionability) lists visible, stable, receives-events, and enabled for click; *stable* means the same bounding box over at least two consecutive animation frames. Attachment is required for locator resolution and detachment causes retry. The observed Playwright log recorded a 241 ms *visible, enabled, stable* wait for Permission Center and a 451 ms wait for View Activity in the earlier fourth deep-diagnostic observation. Those waits occur **after the frozen clock starts and before the renderer click**. The local source shows the user-equivalent API boundary; the spec does not explicitly say whether internal actionability preparation is included or excluded. Thus a **contract divergence is not established**, and neither an intentional allowance for this overhead nor a harness defect can be asserted from the written contract alone.

### Diagnostic design and event boundaries

`diagnose-ev12-actionability-boundary.mjs` collected five fresh synthetic observations per interaction: three with the existing `locator.click()` sequence, one **NO-INPUT STABILITY CONTROL**, and one **NON_CLASSIFICATORY_DIAGNOSTIC_CONTROL** using trusted CDP `Input.dispatchMouseEvent` mouse move/press/release on a visible, enabled target. The control inputs were never used in a classificatory run. All ten observations reached their diagnostic endpoint, retained raw `result.json`, and had native cleanup PASS. `analyze-ev12-actionability-boundary.mjs` derives the disjoint timing and element-state summary in `analysis.json` under `docs/evidence/ev12/classificatory-performance-remediation/actionability-boundary/diagnostic-2026-09-20T21-36-21.608Z/`.

The passive renderer probe recorded target and immediate-ancestor rectangles, connection, disabled/visible state, computed transform, opacity, pointer-events, transition/animation state, center-point hit target, and animation-frame cadence. It recorded trusted `pointerdown`, `mousedown`, `pointerup`, `mouseup`, and `click` at target capture and document bubble. A diagnostic wrapper around the existing React `onClick` recorded actual Permission Center handler entry; it called the original handler unchanged. The wrapper produced no Activity entry mark, so **exact Activity handler entry was not observed**; a React rerender replacing the wrapper is possible but unproven. Its click capture and later document-bubble/Activity DOM markers bound the interval without inventing a handler timestamp. Renderer events were aligned approximately with the Node monotonic clock by a midpoint calibration; round trips ranged about 8–75 ms. Cross-process partitions carry that uncertainty and do not replace the same-clock normative totals.

### Existing interaction: measured input and renderer timeline

The following are **nonclassificatory diagnostic** values in ms. `Pre-pointer` spans frozen-equivalent clock start to the first trusted `pointerdown`. It includes locator/notice work, actionability, and dispatch transport. `Click→handler` is directly observed only for Permission Center. `Handler→visible` includes product rendering and the unchanged collector's visible-control observation. The exact pointer-to-click interval was 0.7–2.6 ms in these runs.

| Interaction | Observation | Total | Pre-pointer | Click→handler | Handler→visible or click→visible | Element/ancestor rectangle changes before input |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Permission Center | 1 | 650.40 | 437.75 | 0.20 | 210.25 | 0 / 0 |
| Permission Center | 2 | 717.73 | 426.85 | 0.10 | 289.58 | 0 / 0 |
| Permission Center | 3 | 598.71 | 256.26 | 0.40 | 339.46 | 0 / 0 |
| Activity after recovery | 1 | 959.08 | 736.05 | unobserved | 221.33 from click | 0 / 0 |
| Activity after recovery | 2 | 992.16 | 735.29 | unobserved | 255.57 from click | 0 / 0 |
| Activity after recovery | 3 | 849.59 | 661.42 | unobserved | 187.47 from click | 0 / 0 |

Before input in every existing-interaction observation, both targets were attached, visible, enabled, at fixed target/ancestor bounds, with `transform:none`, `opacity:1`, `pointer-events:auto`, no running animation/transition, and the target or its descendant was the center-point hit target. Therefore **BUTTON_MOVED=false, BOUNDING_BOX_CHANGED=false, ANCESTOR_MOVED=false, CSS_TRANSITION_ACTIVE=false, CSS_ANIMATION_ACTIVE=false, OVERLAY_BLOCKING=false, LAYOUT_CHANGED=false** for the observed pre-input frames. A CSS transition property existed on buttons, but it was not actively changing them in those frames. Permission Center's React handler began within 0.1–0.4 ms of target click capture. Activity handler entry was not captured; document-bubble click followed target capture by about 21–36 ms, and the recovered Activity DOM appeared later. The recovery notice button detached only **after** click because its handler dismisses the notice; this is expected product behavior, not pre-input instability.

The framework wait is therefore **not explained by target movement, an overlay, disabled state, or an active layout animation** in these observations. It is consistent with waiting for stability checks tied to animation frames while the element itself remains stable. The diagnostic does not identify why those frames are delayed.

### No-input stability and low-level input controls

The **NO-INPUT STABILITY CONTROL** retained the same fresh product state without dispatching any click. Permission Center's target and ancestor remained at one bounding box for the full ~900 ms observation; the first frame callback arrived 382.3 ms after probe installation, and two equal-box frames had arrived by 389.9 ms. Activity's target and ancestor remained at one bounding box for ~1100 ms; its first two equal-box frames arrived by 8.0 ms, but an unrelated **389.4 ms** gap later occurred between sampled frames. The element remained visible, enabled, attached, and unobstructed. This proves a long frame-cadence gap can occur **without a Playwright click**, while it does not establish whether its source is Nodus work, Electron/Chromium scheduling, GPU, or host scheduling.

The **CDP input control** used visible, enabled coordinates and generated the same trusted pointer/mouse/click event sequence. It bypassed Playwright locator actionability but did not make delivery instantaneous:

| Control | Diagnostic total | CDP dispatch request→first `pointerdown` | CDP send sequence | Click→handler/visible |
| --- | ---: | ---: | ---: | ---: |
| Permission Center | 461.48 | 201.77 | 279.39 | handler at +0.30; visible +235.07 after handler |
| Activity after recovery | 544.58 | 192.41 | 325.67 | Activity visible +277.99 after click; exact handler unobserved |

These are single fresh-fixture controls, not paired counterfactuals or certifications. They show a material pre-event communication/scheduling interval remains even when the locator's actionability checks are bypassed. The control's mouse-move briefly activated a hover color transition, with **no bounding-box change**. The smaller diagnostic totals cannot be substituted for the frozen samples or used to certify either threshold.

### Pending request boundary retained separately

The prior deep diagnostic's four faster pending observations and one slower observation remain the only directly comparable fast/slow set. The new existing-interaction observations measured 170.76–212.26 ms and the CDP-control observation measured 194.45 ms, all with one identity poll; none replaced the valid round 2 failure. For the prior set:

| Stage | Four faster observations, median | Slow diagnostic observation | Increase |
| --- | ---: | ---: | ---: |
| Export call dispatch | 34.53 | 46.90 | 12.37 |
| Dispatch→request identity observed | **69.63** | **216.29** | **146.66** |
| Matching card lookup | 48.53 | 62.08 | 13.55 |
| Allow control observation | 30.71 | 41.47 | 10.76 |
| Total | 183.98 | 366.74 | 182.76 |

SQLite `created_at` placed the slow request's insertion about 7 ms after metric start, and the four faster insertions about 4–7 ms after start. The narrowest observed expansion remains **persisted request → identity returned by one production snapshot poll**. `PermissionService.authorize()` inserts then publishes `PERMISSION_REQUESTED`; the frozen collector polls `window.nodus.permissions.snapshot(projectId)`. This path does not contain a separate renderer store selector for the collector's identity lookup. The context bridge prevented passive wrapping of IPC methods in the prior probe, and no main-process event-loop, event-publication, transport, or snapshot serialization timestamp was captured for the failing attempt. Renderer long-task/animation observations did not localize the slow pending interval. **PENDING_DELAY_SOURCE = UNPROVEN** beyond that bounded stage; assigning its 146.66 ms increase to scheduler, GC, event bus, or database would be speculation.

### Classification and next allowed action

| Question | Evidence-based result |
| --- | --- |
| `PRE_HANDLER_DELAY_SOURCE` — Permission Center | **AUTOMATION_ACTIONABILITY_OVERHEAD is proven as a component (MEDIUM confidence for the entire pre-handler interval).** Playwright logged a 241 ms stability wait while repeated element/ancestor observations showed no geometry or visibility change. The direct CDP control still had ~202 ms to first pointer event, and the origin of frame/transport delay is unproven. |
| `PRE_HANDLER_DELAY_SOURCE` — Activity | **AUTOMATION_ACTIONABILITY_OVERHEAD is proven as a component (MEDIUM confidence for the entire pre-handler interval).** The earlier action log showed 451 ms stability wait on an already present, stable button; new no-input and existing-action probes showed 0 geometric changes. Notice lookup and ~192 ms direct-CDP pre-event time also contribute. Exact product handler entry and frame-gap cause remain unproven. |
| `PRODUCT_UI_INSTABILITY` | **Not observed** in five observations per interaction. The controls reject movement/overlay/animation of the target or immediate parent as the reason for the observed actionability waits; they do not prove absence of unrelated product work. |
| `PERFORMANCE_MEASUREMENT_CONTRACT_DIVERGENCE` | **NOT PROVEN.** The normative clock boundaries match the frozen adapter. The specification does not settle whether Playwright's internal preparation time is intended within “native user action”; deciding whether this is a harness implementation defect or an intentional frozen contract requires human authority. |

**Final classification: PERFORMANCE MEASUREMENT OVERHEAD PROVEN as a material component; remaining renderer-frame/CDP-delivery cause UNPROVEN.** This finding does **not** invalidate, replace, or reclassify any original or remediation benchmark failure. It does not prove a production optimization or authorize a harness change. `NEXT_ALLOWED_ACTION: STOP for human decision on whether internal actionability preparation belongs inside the frozen performance interval, with a separate causal investigation if the residual frame/transport delay is to be attributed to product code.` No production edit, frozen harness edit, new classificatory benchmark, EV13, EV14, commit, push, or deploy occurred. EV12 remains **FAIL / PENDING CERTIFICATION**.

## Revision 1 classificatory result — 2026-09-22

After an exact-identity native recovery control passed, the authorized Revision 1 benchmark completed with valid execution. Permission Center still failed its 250 ms threshold in 3/5 valid samples and the semantically unchanged Pending Request metric failed its 250 ms threshold in 2/5. Activity after recovery passed its 500 ms threshold in all five samples.

The result does not reclassify the historical benchmark or remediation evidence. It isolates automation preparation from the two click-driven normative intervals, but it does not establish a new latency root cause. Under the all-samples rule, the valid slow samples are failures and remain preserved.

`FINAL_STATE = REVISION_1 HARNESS VALIDITY PASS / CLASSIFICATORY PERFORMANCE FAIL — STOP`

No production remediation or affected regression was started. EV9 was not rerun because Phase 7 entry requires 3/3 performance PASS.

Evidence: `docs/evidence/ev12/performance-measurement-boundary-revision-1/classificatory-performance/run-2026-09-22T03-53-21.276Z/`.

## Revision 1 post-dispatch root-cause stop — 2026-09-22

The exact five-sample review preserved execution identity `971108280fc8b5eecb8189a0eeb3ae078ff107f18ce221d46b3d1c48b8298780` and the distinct post-report aggregate `a4c0ee678bcf632240b130712e71fc5c980e683ecbf2664a7b46a4182442ff12`; no execution is claimed under the latter. Activity remains certified PASS at 5/5 and was not reopened.

Permission Center passing versus failing medians were 225.2568 versus 291.2738 ms. Input-delivery medians differed by 16.0929 ms, while the unattributed post-delivery remainder differed by 49.9241 ms. Pending Request passing versus failing medians were 181.0929 versus 275.8878 ms, but the classificatory evidence has no same-clock internal stage markers. IPC/query/render/store/event-loop counts are absent for both metrics. Static duplicate snapshot and 400 ms refresh paths remain candidates only; they did not meet the HIGH-confidence standard.

Additional diagnostic instrumentation produced zero metric observations because startup never reached t0. The final preserved standard launch recorded GPU exit `-1073741515` (`0xC0000135 / STATUS_DLL_NOT_FOUND`), requiring STOP. No production change, TDD repair, automated repair gate, Phase 10 native validation, or re-benchmark occurred.

Detailed evidence: `docs/evidence/ev12/performance-measurement-boundary-revision-1/post-dispatch-remediation/ROOT_CAUSE_ANALYSIS.md`.

## Final bounded Permission/Pending cycle — 2026-09-23

The Native Runtime Stability Gate remains `QUALIFICATION_INCONCLUSIVE` because `EXIT_CODE_NOT_PROVEN`. This is recorded as nonblocking `CERTIFICATION_INFRASTRUCTURE_DEBT` for this final performance adjudication; it is not a PASS, does not claim that `0xC0000135` is fixed, and did not trigger another native execution.

The final bounded cycle used the immutable Revision 1 samples. Permission Center has PASS/FAIL medians of 225.2568/291.2738 ms (delta +66.0170 ms): input-delivery medians explain +16.0929 ms and the unattributed remainder explains +49.9241 ms. Pending Request has PASS/FAIL medians of 181.0929/275.8878 ms (delta +94.7949 ms), with no same-clock internal stage markers. Activity remains PASS 5/5 at 208.8397, 232.7114, 265.7616, 236.2937, and 273.1863 ms.

Static snapshot, refresh, persistence, and event-publication paths are candidates only. The evidence does not prove an exact causal stage, material stage contribution, repeated slow-sample correlation, a passing-sample stage difference, or a repair that directly targets a measured stage. Therefore neither metric met the six-condition HIGH-confidence gate.

No new observation was necessary: the existing instrumentation would only repeat end-to-end totals without supplying the missing query, IPC, store, render, layout, paint, or event-loop stages. The cycle used 0/3 authorized observations for Permission Center and 0/3 for Pending Request. It made zero production changes and ran no repair gate, targeted benchmark, Activity regression, EV9 regression, or native process.

**Final option C: `EV12_REMAINING_PERFORMANCE = UNRESOLVED_PERFORMANCE_DEBT`.** Performance diagnostics are permanently stopped for the current scope. EV12 final-closure preparation may begin only under new explicit authorization and must keep both certification-infrastructure debt and unresolved-performance debt visible. EV13 and EV14 remain not started.

Evidence: `docs/evidence/ev12/performance-measurement-boundary-revision-1/final-bounded-performance-cycle/`.

`EV12 REVISION 1 REMAINING PERFORMANCE ROOT CAUSE UNPROVEN — STOP`
