# EV12 Performance Protocol Addendum

Date: 2026-09-14  
Addendum id: `EV12-PERF-SPEC-GAP-RESOLUTION-001`  
Applies to: `EV12-PERMISSION-RECOVERY-BUNDLE-PERF-V1`  
Status: **NORMATIVE / SPEC GAP RESOLVED**

## Scope and precedence

This addendum resolves only the sampling, validity, fixture, timing, evidence, and classification semantics of the frozen EV12 performance protocol. It does not change product behavior, functional requirements, workloads, thresholds, historical evidence, or any earlier gate classification.

The existing Master Spec or Post-Master Evolution Spec prevails if it contains a more specific definition. No conflicting, more-specific definition was found at the time this addendum was adopted. The frozen thresholds and workload counts in `EV_GATE12_PLAN.md` remain authoritative.

This document authorizes subsequent repair of certification tooling. It is not harness-validity evidence, benchmark evidence, or EV12 PASS.

## 1. Sampling and classification

For each normative metric, the harness MUST:

1. execute exactly one warmup;
2. exclude that warmup from the product result while preserving its record;
3. collect exactly five valid measured samples;
4. preserve every attempt, valid or invalid, without silent replacement.

A metric is `PASS` only when all five valid samples individually satisfy its frozen threshold. One valid sample above the threshold makes the metric `FAIL`. The harness MUST still preserve and complete the five-valid-sample series unless a STOP condition occurs.

Mean, median, cross-sample percentile, majority vote, `4/5`, and outlier removal MUST NOT decide PASS. There is no retry or replacement of a valid slow sample.

For each five-sample series, record descriptive `min`, `median`, and `max`; mean MAY be recorded as auxiliary data. These aggregates never change classification.

For a metric whose requirement is itself a percentile, each measured sample computes its own internal percentile over the fixed per-sample workload. Thus each of the five permission-evaluation samples produces one internal p95, and all five p95 values MUST be `<= 10 ms`. A p95 across the five sample results is forbidden.

## 2. Valid and invalid attempts

A measured attempt is `VALID` when the application reaches the defined measurement condition and the metric is observable using the required clock and evidence path.

An attempt may be `INVALID` only for an objective instrumentation or environment failure, including:

- harness exception;
- fixture hash or exact-count mismatch;
- Electron not reaching `NODUS_DESKTOP_READY`;
- process crash before the measurement window;
- unavailable monotonic measurement source;
- failure of IPC used exclusively by the harness;
- incomplete or corrupt evidence;
- failed mandatory preflight;
- a documented external condition that makes the interval impossible to measure.

A high value, threshold miss, slow UI, GC, CPU spike, slow frame, anomalous-looking value, or comparison with faster samples never makes an observable sample invalid. Such a sample remains valid and may fail the metric.

Every invalid attempt MUST be retained with attempt id, timestamp, reason, stage, and all available raw evidence. Collection continues until five valid measured samples exist, except when a certification STOP condition applies. `0xC0000135`, loss of READY, abnormal exit, trivial-process failure, material orphan, invalid harness, need for a production-only certification change, contract divergence, ambiguous threshold/fixture, or inconsistent evidence is a STOP condition.

## 3. Canonical fixture

The certification tooling MUST introduce one declarative, versioned canonical fixture for `EV12-PERMISSION-RECOVERY-BUNDLE-PERF-V1`. The materialized fixture, not a recalculated prose distribution, is the authority.

It MUST contain exactly:

- 3 projects;
- 120 nodes;
- 180 connections;
- 80 Notes;
- 30 Diagrams;
- 24 Work Sessions;
- 30 Layouts;
- 50 Favorites;
- 1,000 Activity records;
- 100 permission rules;
- 40 permission requests;
- no external provider.

The fixture MUST concretely define deterministic IDs, project and node ownership, connection endpoints, Note content, Diagram payloads, Work Sessions, Layouts, Favorites, Activity payloads, permission rules, and permission requests. Its concrete contents determine the distribution among the three projects.

Random generation is forbidden unless it uses a frozen seed and algorithm and produces a hash-identical materialization. The final fixture artifact MUST have a recorded SHA-256, and the harness MUST validate both that hash and all exact counts before every warmup or measured attempt. A fixture-content change requires a new contract version.

For recovery-overhead measurement, the fixture version MUST include deterministic clean and recovery-state materializations derived from the same canonical content. They may differ only in lifecycle/recovery state explicitly required to exercise recovery. Each materialization MUST be independently hash-validated before use.

## 4. Clock and timing markers

All intervals MUST use a monotonic, high-resolution clock. Wall-clock timestamps are metadata only. Each interval's `t0` and `t1` MUST be captured by one collector clock domain; cross-process wall-clock subtraction is forbidden. For native UI metrics, the harness collector starts immediately before the user-equivalent action and stops only after observing the required visible Electron state. Instrumentation MUST observe native Electron/UI state for every UI metric.

### Permission evaluation p95 — `<= 10 ms`

- `t0`: immediately before an evaluation enters the production permission-evaluation surface.
- `t1`: when that evaluation returns the corresponding `ALLOW`, `DENY`, or `ASK` decision.
- Each sample executes the same fixed evaluation batch derived from the canonical 100-rule/40-request fixture and computes one internal p95.

The canonical fixture MUST materialize the exact evaluation inputs and their order; the harness may not synthesize a different batch per execution.

### Permission Center open — `<= 250 ms`

- `t0`: immediately before the native user action requesting Permission Center open.
- `t1`: when the main Permission Center container is visibly rendered and its initial interaction state is visible.

Process or window creation alone is not `t1`.

### Pending request render — `<= 250 ms`

- `t0`: immediately before submitting the canonical permission request through the production request path.
- `t1`: when the matching request identity is visibly rendered as Pending in the native UI with its decision controls available.

### Recovery startup overhead — `<= 500 ms`

For every warmup or measured sample, first measure an equivalent clean startup and then a recovery startup:

- startup `t0`: immediately before spawning the normal Electron product process;
- startup `t1`: receipt of `NODUS_DESKTOP_READY` from that process;
- `recovery_overhead = recovery_startup_to_READY - clean_startup_to_READY`.

Both members of the pair MUST use the same build, host, product configuration, normal real-GPU policy, and hash-validated canonical fixture content. Each member uses a fresh copy of its corresponding clean or recovery-state fixture and fresh temporary userData so that prior attempts cannot mutate later samples. The frozen threshold applies to the delta, including negative deltas without clamping.

### Export — `<= 1,000 ms`

- `t0`: immediately before the native export action.
- `t1`: when the export is complete, the final artifact is fully written, and completion is confirmed by the product UI and harness.

### Import preview — `<= 1,000 ms`

- `t0`: immediately before supplying or confirming the canonical import file through the native import surface.
- `t1`: when the complete preview required for the user's decision is visibly rendered.

### Atomic import — `<= 1,500 ms`

- `t0`: immediately before native confirmation of the import.
- `t1`: when the atomic transaction is committed and the product visibly confirms completion.

### Canvas after import — `<= 500 ms`

- `t0`: the confirmed completion point of atomic import.
- `t1`: when the imported project's Canvas is visibly rendered in its product-defined ready and interactive state.

The harness MUST verify the imported project identity and expected canonical content before accepting `t1`.

### Activity after recovery — `<= 500 ms`

- `t0`: recovery startup reaches `NODUS_DESKTOP_READY`.
- `t1`: the matching recovery Activity identity is visibly available in the required native Activity surface.

Repository, service, or Core timings MAY be collected as diagnostics but cannot substitute for any required native UI interval.

## 5. Scenario isolation and order

The benchmark consists of four deterministic scenarios, executed in this order:

1. permission evaluation;
2. Permission Center open followed by pending-request render;
3. clean/recovery startup pair followed by Activity-after-recovery;
4. export followed by import preview, atomic import, and Canvas-after-import.

Each scenario executes once as warmup and then until exactly five valid scenario attempts exist. One scenario attempt produces one sample for every metric in that scenario. A valid threshold miss does not abort or replace the attempt. A STOP condition stops the whole benchmark.

Every scenario attempt MUST begin from a fresh copy of the canonical materialization and a fresh temporary userData/database appropriate to that scenario. State MUST NOT flow between warmup and measured attempts or between scenarios. Within scenario 3, Activity uses the same recovery startup event whose READY establishes its `t0`. Within scenario 4, import preview, atomic import, and Canvas use the same import flow, and Canvas `t0` is the atomic-import completion point. These required within-scenario dependencies are not reset between their component metrics.

## 6. Execution environment

Every execution bundle MUST record:

- contract id;
- fixture version and SHA-256 for every used materialization;
- harness version and SHA-256;
- product aggregate SHA-256 and Git HEAD/dirty-state metadata;
- build identity and bundle hashes;
- attempt and sample timestamps;
- OS, CPU, RAM, GPU, hardware-acceleration state, and relevant display scaling;
- relevant product and launch configuration.

`product aggregate SHA-256` means a deterministic path/size/content-hash aggregate over production and production-build inputs only: `apps/desktop/electron`, `apps/desktop/src`, `packages`, `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `tsconfig.base.json`, and `eslint.config.mjs`, excluding certification scripts, evidence, documentation, generated output, dependencies, and Git metadata. The execution bundle MUST preserve the sorted per-file manifest used to calculate it. Harness/tooling identity is recorded separately and never changes the product aggregate. Git HEAD alone is insufficient for a dirty operational checkout. The benchmark MUST use the normal product configuration, real GPU, no wrapper, no GPU workaround, no experimental flag, no workload reduction, and no threshold change.

## 7. Evidence bundle

The classificatory execution MUST write under:

`docs/evidence/ev12/native-certification-recovery/performance-<timestamp>/`

At minimum it MUST preserve:

- `preregistration.json`: contract, frozen thresholds, fixture/harness/product/build identities, configuration, and classification rules written before measurement;
- `fixture-manifest.json`: versions, hashes, counts, and deterministic materialization identities;
- `hardware.json`: required host and display metadata;
- `attempts.jsonl`: append-only warmup, valid, invalid, and STOP attempt records;
- one raw-evidence directory per attempt;
- `samples.json`: all five valid samples for every metric plus descriptive aggregates;
- `result.json`: validity result, per-metric `PASS`/`FAIL`, integral `PASS`/`FAIL`, failures, invalid attempts, STOP state, and exact evidence references.

No valid or invalid attempt may be deleted, rewritten, or omitted from the final manifest. The normative product result contains only `PASS` or `FAIL`. `PARTIAL`, `CORE_PASS_NATIVE_UI_PENDING`, and `PASS_WITH_WARNINGS` are forbidden. A tooling-validity failure is `HARNESS INVALID`, not product PASS/FAIL.

## 8. Harness validity gate

Before classificatory execution, automated tests and a non-classificatory validation MUST establish:

- exact contract id;
- exact fixture hashes and counts;
- exactly one warmup and five valid samples per metric;
- preservation of invalid attempts;
- no replacement of a valid slow sample;
- exact frozen thresholds;
- correct timing markers;
- correct recovery-delta computation;
- native measurement of every required UI metric;
- serialization of every sample and attempt;
- deterministic PASS/FAIL classification;
- forced metric FAIL from any one valid threshold miss;
- absence of GPU workaround flags or calls;
- output under the normative directory.

The gate output is exactly:

`EV12 PERFORMANCE HARNESS VALIDITY = PASS | FAIL`

Only `PASS` authorizes use of the harness for classificatory evidence. Validation does not authorize EV12 PASS and does not itself count as a benchmark sample.

## 9. Integral performance result

Each normative metric ends in `PASS` or `FAIL` after five valid samples. The integral EV12 performance result is `PASS` only if every normative metric is `PASS`, there is no STOP condition, the harness-validity gate is PASS, all required evidence is complete, and no page/process/fixture validity check is open. Otherwise, if measurement completes validly, the integral product result is `FAIL`; if validity or a STOP condition prevents completion, classification follows the applicable `HARNESS INVALID` or certification STOP record and never fabricates a product PASS.

## Final normative effect

This addendum resolves the previously identified ambiguity in sample aggregation, invalid-attempt handling, fixture authority, timing boundaries, recovery-overhead calculation, native UI measurement, environment identity, evidence serialization, and harness validity. Repair and validation of certification tooling may begin only in a separately authorized round.

EV12 remains `FAIL / PENDING CERTIFICATION`. EV13 and EV14 remain not started.
