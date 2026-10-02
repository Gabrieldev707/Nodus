# EV14-A harness trust / evidence audit

Status: PARTIAL / ACTUAL_ADAPTER_DRY_RUN_MISSING. Offline oracles validated; real execution adapters not qualified. No acceptance campaign executed. Review of benchmark-ev3.mjs / benchmark-ev4-series.mjs / benchmark-window-contract.mjs / ev13-e-metrics.mjs and EV13 acceptance scripts; small new oracles are ev14-methods.ts and qualify-ev14-a.ts.

## Timing, scheduling and environment

| Risk | Inspected finding | EV14 ruling / enforcement |
| --- | --- | --- |
| Pre-dispatch work / handler timing | EV13 opening collector begins at renderer event receipt, omitting harness dispatch→receipt | observeOpening prepares before timing, marks controlling dispatch before await, includes dispatch and visible wait in one driver clock; deterministic 700ms prep excluded,25ms dispatch+50ms visible included |
| Clock / endpoint | Pure oracle cannot prove browser clock mapping, trusted input, visible box/focus or double-rAF itself | Real adapter must qualify same-clock mapping and endpoint before formal cell; driver.now/waitVisible are a trust interface, not native proof |
| Retry / replacement | EV13 stress used valid-run fill-up; EV4 fixed four invocations | New PERF01 scheduler only IDs1..5; invalid retained and complete five only; sixth/reordered/duplicate rejected; no retry branch |
| Slow valid / invalid precedence | Valid140ms and invalid attempt in one synthetic cell | BLOCKED / INVALID_SERIES; MAX null until all five valid; no incomplete FAIL or PASS |
| Warmup / settling | Performance protocol separately registers warmup and two-second settling | Preparation outside five; future adapter must reset dialog/Escape/focus, fixture/font readiness and settle each cell; synthetic CLI contains no hidden real warmup |
| State leakage | Old renderer API doubles / mutable capture state; standalone pure graph builder fixed IDs | New pure calls fresh graph/attempt clones; future browser/SQLite fixtures must own fresh contexts, close/reset/settle and manifest versions |
| Profiler / flags | Legacy Electron Playwright launcher can add inspector flags; optional probes modify measurement configuration | Old code frozen reference only; no legacy launch here. Native adapter must use normal launcher, default GPU and no profiler/probes/content hiding |
| Host before measurement | Exact two samples with >=20s gap; first FAIL stops | Offline qualifier preserves thresholds and first-failure outcome; synthetic host fields are NOT real preflight; actual collector must run before future campaign |
| Async / safety | Pure scheduler awaits each callback and retains ordinary failures; callback cannot authorize unrelated work | Mandatory adapter timeout/settled-state/READY/page/GPU/ownership safety STOP before subsequent native launch; no diagnostic loops |
| Durable evidence | New CLI emits static synthetic record with source hashes and exclusive wx output | Cannot overwrite method-sanity.json; no acceptance CLI option; raw invalid evidence preserved, productVerdict=null |

## Dry-run evidence

[a/method-sanity.json](a/method-sanity.json): NON_ACCEPTANCE / HARNESS_SANITY_ONLY, STATIC, acceptanceEligible=false. Three exact workload constructors, interaction-name selection, synthetic host PASS/FAIL, synthetic latency75ms and synthetic intervals/rawFPS50; valid140ms plus invalid attempt produces BLOCKED / INVALID_SERIES, callbacks1–5, no6. These are hand-specified sanity inputs, **not observed real host, UI, latency or FPS**. No formal EV4 eighteen-segment series or real PERF01 cell, Electron/browser/provider/profiler or product configuration mutation.

This qualifies the offline construction/record/adjudication core. It does not exercise a native/renderer performance adapter or prove real-window stop/reset. The missing adapter dry-run is explicitly retained for the final EV14-A closure decision; values cannot become EV14 product acceptance.

## Exact EV4 extraction rechecked against original authority

- Workloads: normal24/48, reference100/200, stress320/640.
- Interactions at each: pan, pinch-wheel-zoom, Frame drag with children.
- Thresholds: every segment >=57 /57 /30fps, not cross-run median substitution.
- Run counts/sequence: full-1 (normal/reference/stress), stress-1,stress-2,stress-3; four invocations,18segments, no replacement/stress-4.
- Sources: EV_GATE4_DEDICATED_VALIDATION_REPORT.md §Frozen contract, EV_GATE4_HARNESS_RELIABILITY.md preregistration/window contract; code benchmark-ev4-series.mjs plan and benchmark-ev3.mjs actions.
- Native normal/default-GPU production full content, WindowValidityV2 Win32 foreground/visibility/minimize/bounds, Electron state, renderer responsive/visible/focused/viewport/DPR before/during/after. Blur/minimize/hide/move/resize/unresponsive/renderer blur/visibility/resize invalidates even after recovery.
- Invalid exposes fps=null, raw observations/reasons retained; BENCHMARK_INVALID exit2 differs from valid PERFORMANCE_FAIL exit1.
- Historical6.38pan/51.21zoom INVALID_WINDOW_STATE preserved, later full-1/stress-1 invalid/incomplete; later stress-2/3 valid do not close complete post-fix contract.
- EV4-PERF-001 OPEN reason: post-fix integral valid certification was not established in the external validation environment. EV4-SEQUENCE-WAIVER-001 ACTIVE; EV14 closure mandatory. EV3 anomaly19.62 cause UNPROVEN.
- Pan90steps16ms sine/cosine; Ctrl-wheel60steps16ms (-4then+4); Frame60steps16ms dx=step,dy=step/2. Fit between operations; intervals after first discarded; FPS=count*1000/sum.
- Phase0 says verify children move: this is a **future required assertion**, not an assertion present in the old source. Legacy frame handler checks Frame style + Undo but not each child position delta. The future adapter must add that assertion without product changes.

No wrong workload/count/threshold extraction was found. Add explicit source sequence and Frame-child assertion limitation prospectively; historical reports/code remain unchanged.

## Evidence lane enforcement

qualifyEvidence accepts only exact origin→lane pairs: real native runtime=NATIVE, offline renderer=RENDERER, injected runtime=SURROGATE, bounded runtime=BOUNDED_SANITY, static inspection/synthetic=STATIC, unobserved=UNMEASURED. Non-acceptance cannot emit product PASS; synthetic cannot be acceptance. Unsupported certification claims and provider claims rejected. Renderer→native and injected→native promotions tested. Prospective ingestCriterionResult additionally binds required lane to named criterion and actual producer mode. D01/C10-LOCAL_SHELL/I01/H03 require NATIVE; C10-RENDERER/D02 require RENDERER; I02/HARNESS-SANITY require STATIC. Unknown criteria fail closed; absent observation can remain UNMEASURED, never PASS. This is a limited explicit registry, not a claim all future result producers are implemented.

Origin is producer provenance, not cryptographic proof of physical runtime. Future result producers must bind their actual mode/source/build/fixture/hardware to the record and use the criterion-ingestion boundary; merely writing origin=NATIVE_RUNTIME does not qualify native. The current synthetic writer uses HARNESS-SANITY/SYNTHETIC and cannot create an acceptance record. Existing historical schemas are preserved and are not claimed migrated. Visual Browser/Conversation fixtures and surrogate PTY remain their stated lanes. No automatic native summary inherits renderer PASS.

After reporting correction, new immutable identity [a/method-sanity-reporting.json](a/method-sanity-reporting.json) records current tooling hashes. Original method-sanity.json remains unchanged and describes its older source identity, not the final source. Both are synthetic NON_ACCEPTANCE supporting evidence; neither resolves the real-adapter dry-run blocker.

Final minor-review correction uses Object.hasOwn for exact registry identity rejection. [a/method-sanity-final.json](a/method-sanity-final.json) binds the final source hashes; earlier two artifacts retain their own historical source identities. No evidence overwrite or formal acceptance rerun occurred.

## Actual native adapter continuation — 2026-10-01

New `qualify-ev14-a-runtime.mjs --dry-run` exposes no acceptance route and authorizes before Core import/fixture/native launch. Unit test observed RED→GREEN refusal of --acceptance. Runtime policy tests bind lane/purpose, failed/synthetic host metadata, fixed invalid-stop scheduling, clock bracket intersection/drift, first-interval-only FPS exclusion and retained slow frames. Existing five/MAX oracle and exact22baseline comparator remain unchanged and passing.

The single native sanity identity is `a/runtime/native-sanity-2026-10-01T17-28-53-691Z`. Source/build hashes were frozen before interaction. Four VALID_SANITY records include one owned cleanup; fifth is BLOCKED Frame reset. All records explicitly NON_ACCEPTANCE/HARNESS_SANITY_ONLY with native producer, workload, interaction, validity, synthetic host metadata, measurements and output identity; raw logs/environment/profiles were not copied. These records do not count as any product acceptance result.

Timing qualification remains PARTIAL: current monotonic harness marker includes input transport; renderer rAF endpoints/intervals and bracket uncertainty are retained. Real Palette endpoint/clock/focus restoration were not executed; Frame reset failed, and Native WindowValidityV2 is explicitly NOT_QUALIFIED_BY_THIS_SANITY. No formal FPS/latency verdict or runtime-complete claim is permitted. Full protocol adherence must be reviewed before any later acceptance; offline clock arithmetic alone cannot satisfy it.

Stop integration observed: first failed reset emitted BLOCKED then skipped connection, Palette and stress workload. No profiler, sixth attempt, fallback, retry or favorable-host wait. Ownership cleanup followed the normal launcher's observed shutdown; the actual series did not investigate or resolve EV12 debts. No production behavior changed. Final audit remains PARTIAL / BLOCKED.
## Independent final review — actual continuation

Read-only fresh-context review found no Critical and four Important unresolved methodology gaps: (I01) incomplete actual qualification/reset, with Palette/connection/native320 skipped; (I02) native catch awaits cleanup before durable failed-path emission, so cleanup rejection can lose failure evidence; (I03) planned reset assertion compares nodes only, not complete Frame/full structure restoration; (I04) pre-native failures are labelled NATIVE by current emitter and its UNOBSERVED/non-acceptance combination is incompatible with the existing evidence oracle. Current observed native records are not retroactively reclassified. One Minor: RESET stage is assigned after the reset sequence, obscuring exact timeout location.

Ruling: retain these findings OPEN; do not fix tooling or rerun after the user-required first-failure STOP. No waived threshold, promoted verdict or EV14-A PASS. Full FPS visible-endpoint parity, Palette clock/focus, Native WindowValidityV2 and complete executed payload provenance are UNQUALIFIED limitations, not demonstrated product defects. These are EV14-A methodology prerequisites, not authorized later-block deferrals. Product performance, unexecuted paths, native window validity, full payload hashing and timeout causality were outside the review's supported observations and are not claimed verified. Historical/source/Git/safety checks remain executor responsibilities.

Engineering review influenced the closure by retaining exceptional-path durability, complete reset and unobserved-lane gaps explicitly, without repairing them after STOP. Original historical checkpoint and immutable runtime evidence remain preserved.

## EV12 debt qualification

| Debt | Exact original authority/evidence | Allowed later verification | Prohibited / blocking / owner |
| --- | --- | --- | --- |
| EV12-DEBT-PERF-PERMISSION | EV12_PERFORMANCE_MEASUREMENT_BOUNDARY_REVISION_1.md; EV12_FINAL_CERTIFICATION.md:3/5 valid >250ms | D09 canonical workload, normal native trusted dispatch→visible, five individually <=250ms | No old diagnostics/slow-sample deletion; mandatory unmet blocks final satisfaction; Permission/performance owner retains OPEN if unmet |
| EV12-DEBT-PERF-PENDING | EV12_PERFORMANCE_PROTOCOL_ADDENDUM.md; EV12_FINAL_CERTIFICATION.md:2/5 valid >250ms | D10 actual pending-request boundary, same frozen workload/budget | No handler-only replacement/retry-to-green; mandatory unmet blocks; Permission/performance owner retains OPEN |
| EV12-DEBT-CERT-NATIVE-EXIT | EV12_FINAL_CERTIFICATION.md; EV12_SEQUENCE_WAIVER_001.md: QUALIFICATION_INCONCLUSIVE / EXIT_CODE_NOT_PROVEN | I01 bounded normal launch/READY/actual natural child exit, scoped fixture ownership | READY/null/forced cleanup not clean exit; no ProcMon/old0xC0000135 matrix; native infrastructure owner retains OPEN, final required exit remains PENDING/BLOCKED |

All three debts OPEN; EV12 FAIL / PENDING CERTIFICATION, waiver ACTIVE unchanged. Missing native is UNMEASURED_NATIVE, not automatic product FAIL. Mandatory missing evidence does block its exact criterion; no new waiver.

## Provider / Phase U / block plan

Real provider login/session/bridge certification is Phase U under the approved EV14_PHASE_U_BOUNDARY.md; local explicit selected capture/fallback/capability honesty remains EV14. No provider call/login. Exhaustive combinations, real-project dogfooding, long use, full AT and broad failure injection remain Phase U.

Final blocks unchanged: A methods; B static/unit/integration; C renderer/a11y/adaptive/visual; D controlled performance/EV4; E persistence/recovery/security/governance/bounded native; F final audit/reconciliation/Phase U readiness. D necessarily requires bounded native eligibility before native measurement; E owns full clean-exit/recovery qualification. This does not authorize any later block now.
## Continuation2 — reset / cleanup / lane checkpoint (2026-10-01 Sao Paulo)

Original two checkpoints and all artifacts remain immutable. Exact original timeout diagnosis and phase trace: EV14_A_RESET_LIFECYCLE.md. HARNESS_WAIT_CONDITION_BUG: legacy exact Undo structure locator absent from executed assets/current source; current Undo Canvas change exists. No product regression established.

TDD corrections: complete-state equality policy (Frame/save/viewport/collector mutations), reset rejection stops with no replacement, disk evidence precedes rejecting cleanup with separate cleanup outcome, STATIC pre-native failure with explicit NATIVE_OBSERVATION_BEGAN=false / EXECUTION_STATUS=BLOCKED. Runner captures/fsyncs result before reset/cleanup, uses tested durableLifecycle for failure/teardown, corrects accessible Undo selector and assigns phase before call. Existing synthetic/host/MAX/invalid/baseline oracles unchanged.

New fixed identity: a/runtime/native-sanity-2026-10-02T01-20-18-007Z (local2026-10-01). Ten numbered records: four raw captures, three completed interaction/reset records (24PAN,100PAN,100ZOOM), one owned normal-close record, one BLOCKED100Frame, one separate COMPLETE failure-cleanup record. Raw captures explicitly qualificationComplete=false and never acceptance. No product numerical verdict.

First new blocker: Frame/all6child delta observed; current Undo click and Saved locally wait reached; following full persisted-structure comparison raised RESET_BLOCKED under SAVE_PERSIST stage. Exact differing field was not serialized, so new mismatch cause is UNRESOLVED; do not infer product failure or silently weaken equality. STOP, no repair/rerun/replacement. Connection/native320/Palette skipped. Old missing-selector timeout is diagnosed/corrected but this does not qualify complete reset.

Runtime fixtures:24/48 qualified for NON_ACCEPTANCE wiring/reset;100/200 BLOCKED Frame reset;320/640 native NOT_EXECUTED (Core construction test passed only). Frame path partial; Palette unexecuted. Host gate tested synthetic only, formal acceptance unavailable. Timing includes first double-rAF checkpoint in new FPS region, but Palette/timing/nativeWindowValidityV2/full eligibility remain incomplete.

Focused tests5files/35tests PASS. Scoped strict TypeScript9TS/test files PASS; scoped lint of changed5tooling files PASS plus runner syntax check. No broad product suite/build/acceptance, provider calls, production behavior changes or EV14-B. Complete internal product pending-save/timer state has no dedicated supported observational interface; stable acknowledged IPC/UI snapshots are limited evidence, not private-state proof.

Final49 dispositions unchanged from preceding continuation: READY20(A01,A02,B01-B07,E02,H01,H02,H04,I02,J01,J03,Q01-Q04); STILL_NEEDS_HARNESS_FIX27(C01-C10,D02-D11,E01,F01,G01-G03,H03,I01); BLOCKED1D01; DEFERRED_PHASE_U1J02. Each existing per-group prerequisite remains unqualified, not automatically READY. Contract trace39/39,22stable/fourintermittent and all EV4/EV12/PhaseU history preserved.

Audits: TEST_METHODOLOGY BLOCKED; FIXTURE PARTIAL/BLOCKED; EVIDENCE PARTIAL (durability/pre-native deterministic tests passed, full producer qualification incomplete); ENGINEERING PARTIAL/BLOCKED; SPEC_AUTHORITY STOP/no threshold/lane invention/history rewrite. Final fresh read-only review findings appended below. EV14-A OPEN / BLOCKED_BY_METHOD, no stage/commit/push. Ruling: user first-invalid STOP overrides skill final-fix-pass suggestions; unresolved findings stay open without another qualification series. Cost: methodology remains incomplete rather than a guessed green closure.
## Continuation2 final independent review / STOP

Fresh read-only reviewer:0Critical,6Important OPEN: incomplete Frame reset/remaining runtime qualification; future Palette fixture100 directory collision(EEXIST); native-observation flag set before input receipt; provisional raw capture labelled VALID_SANITY before validity checks; app ownership cleared before unqualified-close outcome can be retained, allowing false COMPLETE cleanup; no global deadline around IPC/rAF reset promises. One Minor deferred: expected/actual mismatch not persisted before the Frame assertion throws. No product regression or unexecuted-path verdict inferred.

Evidence durability improvement confirmed in examined paths: interaction capture uses exclusive write/fsync before reset/teardown; rejecting cleanup cannot erase that existing capture. Current failure09 and separate cleanup10 preserved. This does not certify all cleanup outcomes. Pre-native STATIC policy and explicit flag are unit-tested, but actual receipt boundary remains incorrectly early; label enforcement is PARTIAL, not closed.

Ruling on review exclusions: product acceptance/performance, unexecuted paths, NativeWindowValidityV2, absence of every private pending timer/promise and complete historical asset parity remain unqualified; no claim is made. Cost: EV14-A cannot pass without required real method qualification. Secret/Git/validation were executor-verified, not reviewer-run. User first-invalid STOP overrides final fix-pass: no code repair/retry after this new blocked identity. Six Important findings remain open; Minor retained for future decision.

Final verification: focused5files/35tests PASS, strict scoped9TS files PASS, scoped11tooling ESLint files zero findings; mjs syntax checked, not semantic TypeScript certification. Exact42candidate scan found no sensitive paths. Tracked product diff/index empty; HEAD2339d774569f79d810d6e228259c0acd9ae24613 unchanged; branch/upstream codex/ev14-full-regression-product-audit / origin/codex/ev14-full-regression-product-audit; local tracking0/0,82untracked top-level entries,0tracked edits. Intentional localZIP/profiles/ProcMon/cache/temp preserved and excluded. AST-only graph update complete; two historical missing SQL parser warnings retained without installation/API. No stage/commit/push, formal acceptance, product change, later block or provider activity. STOP.

## Continuation4 — history diagnostic boundary (append-only)

The focused Frame editor model test passed: one uninterrupted drag creates one whole-structure history entry; one Undo restores Frame, six children and membership. The single native diagnostic `frame-undo-diagnostic-2026-10-02T02-41-25-512Z` could not locate CanvasEditor through read-only React Fiber inspection. It failed before pointer dispatch and emitted BLOCKED with `NATIVE_OBSERVATION_BEGAN=false`, followed by a separate COMPLETE owned-cleanup record. The Fiber lookup is not a supported product observation API and no native history-stack claim follows from its failure. PRE_DRAG and later five-state evidence were not recorded. The earlier 100/200 post-Undo cause remains UNRESOLVED; no product defect or harness expectation defect is established. No second attempt or further harness repair occurred in this continuation.

## Stable observation continuation — diagnostic adapter result (append-only)

The adapter now uses mounted DOM transforms for read-only CANVAS_STATE_SNAPSHOT geometry and supported canvasStructure IPC for persisted structure/revision. It rejects missing/non-finite geometry and never requires React Fiber; private stack depth remains unavailable. Focused adapter tests, lint, JS syntax and scoped TS passed before one new native identity. In `frame-undo-diagnostic-2026-10-02T03-04-35-790Z`, PRE_DRAG native flag was false; trusted Frame pointerdown crossed the boundary and subsequent records show true. Raw stages were written exclusively with fsync; no automatic retry. Undo click, Redo enabled, two-rAF stable geometry, Saving->Saved locally and persisted version/membership are distinct signals. Product Undo restored only 3 horizontal world units from the observed (+35,+28) drag, leaving (+32,+28). Save/persistence matched that displaced state. This supports PRODUCT_UNDO_TRANSACTION_DEFECT, not a save timing or persistence introduction. No production implementation was changed. Owned cleanup COMPLETE. Other EV14-A methodology findings remain open.

## Corrective native adapter run (append-only)

`verify-ev14-a-frame-undo-fix.mjs` performed one bounded NON_ACCEPTANCE/DEFECT_VERIFICATION run in a new evidence directory, using the same mounted DOM and persisted IPC boundaries. Records 01 through 06 separately capture pre-drag, post-drag, post-Undo runtime, post-save runtime, persisted after Undo, and post-Redo runtime. Exclusive fsynced writes preceded cleanup; record 91 reports COMPLETE. One Undo and one Redo each matched the exact expected seven positions. No retry or acceptance threshold was applied. The existing EV14-A harness methodology findings are not closed by this product correction.
