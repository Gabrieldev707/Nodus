# EV12 Classificatory Native Performance

## Preflight and frozen identities

On 2026-09-20, the exact validated harness identity was read from the passing frozen manifest, not from its abbreviated label: `49b4bda07fc386daa9eb5cbb026c68aa0c83f54284989914e8e065ec466bae2b` (28 files). The current harness manifest matches it exactly, so no later certification instrumentation is present. The passing harness gate is `docs/evidence/ev12/native-certification-recovery/harness-validity-2026-09-20T07-06-13.392Z/result.json`.

Current identities matched the validated evidence: product `54271f6052c0e69f2fec5a1f820a4b334ed986db56b49cf06b21e2d42b51a4b0`; build `86a0d036aba74f2434a6fc807289fdb140c1b6d261a336f582f550e096d77616`; fixture `9bad1b5c01d7b8cabde53fe1864cac24ab509b9fab73ca4e8afb7160b591a960`; launcher `ff0945a78184177f7054731a6191b87722fd07d4022b4903c7baa3a4a1cb9334`; oracle `cc9cd59e691a98c48e8816ad7002bf87328a892a3f43215bfc22b0d44f8012e4`. Frozen threshold mapping and `PRODUCT_DEFAULT` GPU mode with `RENDERER_CDP_ONLY` instrumentation matched the passing gate. No scoped residual Electron process was observed before invocation.

## Normative precondition and execution

The frozen `benchmark-ev12.mjs` requires both a passing harness-validity gate and a passing native path-safety gate before entering its scenario loop. The only path-safety result in the directory that the benchmark checks is `docs/evidence/ev12/native-certification-recovery/path-safety-2026-09-14T17-14-18.600Z/result.json`; its status is `STOP`, with `STATUS_DLL_NOT_FOUND` (`0xC0000135`). It cannot serve as `PASS`.

The official entry point was invoked once. It wrote `docs/evidence/ev12/native-certification-recovery/performance-2026-09-20T15-39-30.383Z/result.json` and exited before fixture creation, native launch, warmup, or sample. Its exact result is `status=HARNESS INVALID`, `classificatory=false`, `reason=PATH_SAFETY_PASS_REQUIRED`. This is a prerequisite block; it is not a performance threshold failure, and it does not negate the separate passing harness-validity result.

| Field | Observed |
| --- | --- |
| EV12 CLASSIFICATORY NATIVE PERFORMANCE | **BLOCKED** (`HARNESS INVALID` from frozen entry point) |
| VALIDATED_HARNESS_SHA256 | `49b4bda07fc386daa9eb5cbb026c68aa0c83f54284989914e8e065ec466bae2b` |
| TOTAL_SCENARIOS / TOTAL_WARMUPS | `0 / 0` |
| TOTAL_CLASSIFICATORY_SAMPLES / TOTAL_VALID_SAMPLES / TOTAL_INVALID_SAMPLES | `0 / 0 / 0` |
| PER_SCENARIO_RESULTS | None started; all four `NOT_STARTED` |
| THRESHOLD_FAILURES | `NOT_EVALUATED` |
| NORMATIVE_STOP_OCCURRED | Yes, prerequisite gate before native measurement |
| FIRST_DIVERGENCE | `PATH_SAFETY_PASS_REQUIRED`: frozen path-safety evidence is `STOP`, not `PASS` |
| PRODUCTION_CHANGED / HARNESS_CHANGED / THRESHOLDS_CHANGED | `false / false / false` |
| LAUNCHER_CHANGED / ORACLE_CHANGED / GPU_POLICY_CHANGED | `false / false / false` |
| CLASSIFICATORY_BENCHMARK_COMPLETED | `false` |
| EV12_STATUS | `FAIL / PENDING CERTIFICATION` |
| EV13_STATUS / EV14_STATUS | `NOT STARTED / NOT STARTED` |

The prior native `EBUSY` failures remain historical failures. Their owner and cause remain unproven. No previous non-classificatory measurement was counted as a warmup or sample.

**NEXT_ALLOWED_ACTION:** Establish a valid frozen native path-safety `PASS` through an authorized path-safety certification step, then recheck identities and prerequisites before starting classificatory performance. The current STOP ends this authorized attempt; no benchmark scenario, UX re-audit, critical regression, final parity work, EV13 or EV14 was started.

## Subsequent prerequisite recovery — 2026-09-20

A separately authorized native Path Safety recovery later produced a new `PASS` for all 20 cases. See `docs/evolution/EV12_NATIVE_PATH_SAFETY.md` and `docs/evidence/ev12/native-certification-recovery/path-safety-2026-09-20T16-03-24.910Z/result.json`. This does not reclassify the blocked benchmark invocation above: it still consumed zero classificatory samples. The Path Safety certification script changed, so the performance harness aggregate SHA-256 also changed; the new aggregate requires validity reconciliation before a fresh classificatory run under separate authorization.

## Contingent performance attempt — Phase A blocked, 2026-09-20

The newly authorized sequence required aggregate harness revalidation `PASS` before any new classificatory warmup. Its preflight encountered `pnpm lint` failure (49 errors in unchanged scripts and historical evidence); see `docs/evidence/ev12/performance-harness-revalidation/preflight-2026-09-20T16-17-25Z/`. Targeted tests and lint passed, but the required aggregate automated gate did not. Phase A is **BLOCKED**. Phase B entry was **NOT_REACHED**: zero new scenarios, warmups, valid or invalid samples, and no native revalidation run. The previous blocked benchmark invocation and Path Safety PASS retain their separate historical statuses.

## Completed classificatory run after gate recovery — 2026-09-20

The preceding blocked attempts remain historical. A separate authorization reconciled the EV12 lint contract, then passed the authoritative automated gates, the 20/20 native Path Safety gate, and one non-classificatory native performance-harness validation for aggregate SHA-256 `2c8b234a0ac3958569fb30b170f076cc93fb00ec92e0fe17a0aceca2a446e024`. `CLASSIFICATORY_ENTRY_GATE=PASS` was recorded before warmup in `docs/evidence/ev12/lint-gate-reconciliation/reconciliation-2026-09-20T17-37-37Z/classificatory-entry.json`. The benchmark preregistration and result retained that aggregate identity, product `54271f6052c0e69f2fec5a1f820a4b334ed986db56b49cf06b21e2d42b51a4b0`, build `86a0d036aba74f2434a6fc807289fdb140c1b6d261a336f582f550e096d77616`, and fixture `9bad1b5c01d7b8cabde53fe1864cac24ab509b9fab73ca4e8afb7160b591a960`.

The frozen entry point `node apps/desktop/scripts/benchmark-ev12.mjs` was invoked once. It ran all four scenarios in the frozen order: permission evaluation, permission UI, clean/recovery/activity, export/import/canvas. Each had one preserved warmup and five valid measured attempts: **4 warmups, 20 measured attempts, 0 invalid attempts, 0 replacements or retries**. `attempts.jsonl` holds all 24 attempt records. The benchmark recorded `executionValidity=PASS`, no normative stop, no observed fatal GPU state, and no page errors in the native measured attempts. Native attempt cleanup was PASS. The required visible Electron states were reached: Permission Center dialog and matching pending request/Allow once control; recovery notice and Activity dialog; export, import preview, import completion and canvas nodes. Timings use the recorded `node-performance` clock; recovery startup overhead is the difference between two startup durations from that same monotonic clock.

All values below are milliseconds, rounded to two decimals only for this report. The exact values, thresholds, classifications, and failure indexes are preserved in `samples.json`. With five values, the nearest-rank p95 equals the maximum.

| Metric | Limit | Five valid samples, in order | Min | Median | Mean | p95/max | Result |
| --- | ---: | --- | ---: | ---: | ---: | ---: | --- |
| Permission evaluation | 10 | 0.46, 0.43, 0.37, 0.38, 0.36 | 0.36 | 0.38 | 0.40 | 0.46 | PASS |
| Permission Center open | 250 | 493.15, 347.70, 466.89, 494.86, 429.90 | 347.70 | 466.89 | 446.50 | 494.86 | **FAIL 5/5** |
| Pending request render | 250 | 415.44, 371.66, 350.66, 337.41, 331.18 | 331.18 | 350.66 | 361.27 | 415.44 | **FAIL 5/5** |
| Recovery startup overhead | 500 | -155.11, 178.56, -135.72, 1.60, -80.81 | -155.11 | -80.81 | -38.30 | 178.56 | PASS |
| Activity after recovery | 500 | 2496.60, 2555.11, 2522.07, 2518.08, 2530.23 | 2496.60 | 2522.07 | 2524.42 | 2555.11 | **FAIL 5/5** |
| Export | 1000 | 501.43, 484.16, 513.17, 532.04, 520.32 | 484.16 | 513.17 | 510.22 | 532.04 | PASS |
| Import preview | 1000 | 439.89, 466.70, 450.49, 451.49, 453.77 | 439.89 | 451.49 | 452.47 | 466.70 | PASS |
| Atomic import | 1500 | 581.84, 657.85, 606.69, 648.34, 636.57 | 581.84 | 636.57 | 626.26 | 657.85 | PASS |
| Canvas after import | 500 | 81.40, 44.22, 40.37, 47.54, 106.90 | 40.37 | 47.54 | 64.09 | 106.90 | PASS |

The three failed metrics contain valid slow samples; none was reclassified as invalid or replaced. **EV12 CLASSIFICATORY NATIVE PERFORMANCE = FAIL** from threshold exceedance, despite valid execution and passing prerequisites. The first failing scenario was Permission UI. There is no proven root cause for the latency in this run. Complete source evidence: `docs/evidence/ev12/native-certification-recovery/performance-2026-09-20T17-43-19.554Z/` (`preregistration.json`, `attempts.jsonl`, `raw/`, `samples.json`, `result.json`). The concise cross-gate result is in `docs/evidence/ev12/lint-gate-reconciliation/reconciliation-2026-09-20T17-37-37Z/completion.json`.

**FINAL STOP: benchmark completed.** No performance retry, production repair, UX re-audit, critical regression suite, final integrity/parity reconciliation, EV13 or EV14 was started under this authorization. **EV12 = FAIL / PENDING CERTIFICATION; EV13 = NOT STARTED; EV14 = NOT STARTED.**

## Measurement Boundary Revision 1 — entry blocked, 2026-09-21

The human decision in `EV12_PERFORMANCE_MEASUREMENT_BOUNDARY_REVISION_1.md` authorized a new harness contract and a fresh three-metric benchmark only after native harness validity PASS. Historical performance FAIL evidence above remains unchanged.

The revised implementation passed its automated gates and froze harness SHA-256 `971108280fc8b5eecb8189a0eeb3ae078ff107f18ce221d46b3d1c48b8298780` over 30 files. Product and build identities remained `b58422caed98c67cf67642abe873a16514cfce4b0a790a252a5919b04eb4883b` and `f905ecb2cfffb2735a9f87f1c598c50f8feb42b0f67917c07bb31930b05d0c9e`.

The single permitted nonclassificatory native validation stopped at CDP connection with `STATUS_DLL_NOT_FOUND` (`0xC0000135`). Harness validity is **BLOCKED**, so the Revision 1 benchmark entry condition was not met.

| Field | Revision 1 result |
| --- | --- |
| Native harness validation | **BLOCKED** |
| Native executions / retries | `1 / 0` |
| Classificatory benchmark started | `false` |
| Warmups / valid samples / invalid samples | `0 / 0 / 0` |
| Per-sample automation preparation | `NOT_COLLECTED` |
| Per-sample product response | `NOT_COLLECTED` |
| Permission Center / Pending Request / Activity | `NOT_EVALUATED` |
| Historical result preserved | `true` |
| Production changed | `false` |

Evidence: `docs/evidence/ev12/performance-measurement-boundary-revision-1/harness-validity-2026-09-21T05-10-20.601Z/`.

**EV12 remains FAIL / PENDING CERTIFICATION. EV13 and EV14 remain NOT STARTED.**

## Measurement Boundary Revision 1 — recovered validation and classificatory FAIL, 2026-09-22

The exact frozen identity recovered native validity in one newly authorized control with zero retries. The subsequent Revision 1 benchmark had `executionValidity=PASS`, no normative lifecycle stop, zero invalid attempts, and no replaced or discarded sample. It ran one warmup per scenario and five valid samples for each of the three metrics.

| Metric | Threshold | Five valid samples in order (ms) | Result |
| --- | ---: | --- | --- |
| Permission Center open | 250 | 242.13, 208.38, 260.83, 351.14, 291.27 | **FAIL 3/5** |
| Pending request render | 250 | 150.54, 181.09, 247.90, 290.38, 261.39 | **FAIL 2/5** |
| Activity after recovery | 500 | 208.84, 232.71, 265.76, 236.29, 273.19 | PASS 5/5 |

The click-driven evidence separately records automation preparation and the normative `INPUT_DISPATCH` to visible-state product response. Cleanup passed for all twelve native attempts and no fatal GPU state was observed.

**Final state: REVISION_1 HARNESS VALIDITY PASS / CLASSIFICATORY PERFORMANCE FAIL — STOP.** Affected regressions, including EV9, were not started because Phase 7 requires all three metrics to pass. No automatic remediation was applied.

Evidence: `docs/evidence/ev12/performance-measurement-boundary-revision-1/classificatory-performance/run-2026-09-22T03-53-21.276Z/`.

**EV12 = FAIL / PENDING CERTIFICATION. EV13 = NOT STARTED. EV14 = NOT STARTED.**

## Revision 1 post-dispatch investigation — 2026-09-22

The five original Permission Center and Pending Request samples remain the only classificatory samples. No valid sample was discarded, replaced, retried, or reclassified. Activity after recovery remains PASS 5/5 and was not rerun.

The available evidence could not attribute the slow-sample deltas to a specific handler, query, IPC, store notification, React render/commit, layout/paint, or event-loop stage. Both metric root causes and a shared root cause remain `UNPROVEN / LOW`. No production remediation was authorized.

The attempted nonclassificatory diagnostic capture produced zero metric observations; the final standard startup recorded `0xC0000135` before t0 and triggered the required stop. No new native validation or classificatory benchmark exists, and no execution is claimed under post-report aggregate `a4c0ee678bcf632240b130712e71fc5c980e683ecbf2664a7b46a4182442ff12`.

Evidence: `docs/evidence/ev12/performance-measurement-boundary-revision-1/post-dispatch-remediation/ROOT_CAUSE_ANALYSIS.md`.

## Final bounded remaining-performance decision — 2026-09-23

Native Runtime Stability remains `QUALIFICATION_INCONCLUSIVE / EXIT_CODE_NOT_PROVEN`, recorded as `CERTIFICATION_INFRASTRUCTURE_DEBT`; it was not reclassified as PASS and was not rerun. Existing Revision 1 evidence remains Permission Center FAIL 3/5 (PASS/FAIL medians 225.2568/291.2738 ms), Pending Request FAIL 2/5 (181.0929/275.8878 ms), and Activity PASS 5/5.

The required HIGH-confidence causal conditions were not met. This terminal cycle therefore used zero new observations, made zero production changes, and ran no benchmark, regression, or native execution.

**Option C: `EV12_REMAINING_PERFORMANCE = UNRESOLVED_PERFORMANCE_DEBT`.** Performance diagnostics stop permanently for the current scope. Final closure is not started automatically; EV13 and EV14 remain not started.

Evidence: `docs/evidence/ev12/performance-measurement-boundary-revision-1/final-bounded-performance-cycle/`.

`EV12 REVISION 1 REMAINING PERFORMANCE ROOT CAUSE UNPROVEN — STOP`
