# EV14-D EV4 — blocked before formal sequence

Date: 2026-10-02. Authority: [EV14 performance protocol](EV14_PERFORMANCE_PROTOCOL.md), Actual EV4 contract extraction; [EV4 waiver](../../evolution/EV4_SEQUENCE_WAIVER_001.md); [test matrix](EV14_TEST_MATRIX.md), D01; original EV4 gate reports and fixed series.

The frozen native contract is 24 nodes/48 connections, 100/200 and canonical 320/640; pan, pinch-wheel zoom and Frame drag with children in each workload; `full-1` followed by `stress-1`, `stress-2`, `stress-3`. This is four invocations and 18 segments. Every eligible normal/reference segment requires >=57 fps and every stress segment >=30 fps. A fresh fixture begins each workload; the historical interaction sequence and state continuity within that workload remain binding. Native Window Validity Contract V2, fixture identity, Frame/children movement and one-Undo restoration are required. Invalid segments are neither PASS nor FAIL and are not replaced.

The [host preflight](performance/ev14-d-host-20261002-194105/summary.json) failed inside its process CPU aggregator before sample 1 qualification. No native EV4 app was launched. No fixture, workload, segment, FPS, state assertion or cleanup for a formal EV4 invocation was observed. The previous Frame Undo corrective verification is product-baseline evidence, not an EV4 formal segment.

| Workload | Required segments | Completed | Validity | FPS/result |
| --- | ---: | ---: | --- | --- |
| 24/48 | 3 | 0 | NOT_EXECUTED | UNMEASURED |
| 100/200 | 3 | 0 | NOT_EXECUTED | UNMEASURED |
| 320/640 (`full-1` plus three stress invocations) | 12 | 0 | NOT_EXECUTED | UNMEASURED |

The workload rows total **18** segments: nine in `full-1` and three in each of the three additional stress invocations. No segment is inferred PASS here.

EV4_SEQUENCE_STATUS: **NOT_STARTED / BLOCKED_BY_METHOD**. EV4_SEGMENTS_COMPLETED: **0**. EV4_SEGMENTS_REQUIRED: **18**. EV4_INVALID_SEGMENTS: **0 measured; series unstarted**. EV4_CURRENT_RESULT: **UNMEASURED**. `EV4-PERF-001` remains **OPEN** and `EV4-SEQUENCE-WAIVER-001` remains **ACTIVE**. Historical failed and invalid observations are preserved in [reconciliation](EV14_D_HISTORICAL_RECONCILIATION.md).

## Prospective collector correction

The later [non-acceptance host collector qualification](performance/ev14-d-host-qual-20261002-201156/summary.json) produced two complete host records, both above at least one frozen host limit. It is not a formal host gate or an EV4 segment. The historical EV4 runner writes to the old evidence root and has not been frozen as a dedicated EV14-D 18-segment native runner. The counts and debt dispositions above remain unchanged.

## 2026-10-03 frozen formal series checkpoint

The [new formal series](performance/formal/ev14-d-formal-20261003t042645z/seal.json) stopped at host sample 1 (`BLOCKED_BY_METHOD`: process identity changed during CPU collection). The native adapter did not start. EV4_SEQUENCE_STATUS: **NOT_STARTED / BLOCKED_BY_METHOD**; EV4_SEGMENTS_COMPLETED: **0/18**; EV4_INVALID_SEGMENTS: **0 measured**. All three workloads, Frame/Undo, state continuity, FPS and thresholds remain unmeasured in this series. `EV4-PERF-001` stays **OPEN** and `EV4-SEQUENCE-WAIVER-001` **REMAINS_ACTIVE**.

## 2026-10-03 V2 formal host environment stop

The separately authorized [V2 series](EV14_D_FORMAL_V2_HOST_GATE_INDEX.md) stopped on host sample 1 **VALID / FAIL**, before native EV4 preparation. EV4_SEQUENCE_STATUS: **NOT_STARTED / BLOCKED_BY_ENVIRONMENT**; EV4_SEGMENTS_COMPLETED: **0/18**; EV4_INVALID_SEGMENTS: **0 measured**. The 24/48, 100/200 and 320/640 workloads, Frame/Undo correctness, state continuity, FPS and thresholds remain unmeasured in V2. EV4_CURRENT_RESULT: **UNMEASURED / BLOCKED_BY_ENVIRONMENT**. EV4-PERF-001 remains **OPEN** and EV4-SEQUENCE-WAIVER-001 **REMAINS_ACTIVE**.

## 2026-10-03 single frozen V3 formal terminal checkpoint

The sole authorized V3 formal series `ev14-d-formal-v3-20261003tformal01` reached **OPEN / BLOCKED_BY_METHOD**. Start HEAD was `e49245112f5dd37d83032aeb6d388071a47e48cf`, tracked-clean and synchronized at 0/0. Host ID: `ev14-v3-host-1118ff14c3944631a3b6c327fa6b7712`. The V3 manifest SHA-256 `6eb504c9a23467c85d889f1fc5c3d6c4a0b8193d1fdaecb3f8d886bd5e8bbd6b`, all 160 protected paths and exact Node/Electron/Chrome runtime identities passed before creation and after termination.

The frozen collector failed during bootstrap because the formal invocation did not include Git in its inherited PATH. The source HEAD lookup failed before durable host plan or sample creation. This invocation prerequisite was omitted by the executing agent. **Neither sample was collected**; no CPU, memory, GPU or process-churn result exists. The formal host envelope correctly records **INVALID / BLOCKED_BY_METHOD**, and the runner stopped at HOST_GATE_UNQUALIFIED. No renderer launched, so actual formal renderer identity is unobserved. Qualified Intel UHD sanity remains historical NON_ACCEPTANCE evidence.

D02: **0/20 attempts**, zero warmups, all four cells blocked before start; no MAX or product performance verdict. EV4: **0/18 segments**, all three workloads, Frame Undo and continuity unmeasured. Render isolation remains **UNMEASURED**. EV4-PERF-001 remains **OPEN**; EV4-SEQUENCE-WAIVER-001 **REMAINS_ACTIVE**. Historical EV13 decision rules, V1/V2 failures and invalid/blocked runs, V3 sanities and qualification remain unchanged.

[Safe formal index](v3/formal/ev14-d-formal-v3-20261003tformal01/terminal.json) binds this host, series and manifest and records hashes for all four original local events and their immutable seal. All four record hashes pass. Frozen event envelopes omit explicit HOST_ID; the terminal index does not retroactively repair the required per-unit field. The original sealed records are preserved locally and excluded from staging. No record was overwritten.

Audits: V3_MANIFEST **PASS 160/160**; HOST_GATE **PASS for STOP / BLOCKED for eligibility**; HOST_ENVELOPE_INVARIANT **PASS**; PERF_01_PROTOCOL and EV4_CONTRACT **PASS for no unauthorized execution, acceptance UNMEASURED**; PERFORMANCE_METHODOLOGY **BLOCKED**; EVIDENCE_INTEGRITY and ENGINEERING **PARTIAL**. Two Important findings remain: missing invocation PATH prerequisite and absent explicit frozen envelope host field. Critical findings: 0. Important findings: 2. No tooling/product/build/protocol/threshold changes, repeat series, sampling retry, favorable window selection or downstream phase occurred. **STOP**.


## 2026-10-03 formal V4.2 — environment STOP

Series **ev14-d-formal-v4-2-20261003-01**, execution HEAD `267f0595dc793136702bd5bc40308144cf107d56`, canonical HOST_ID `ev14-host-d47a483da67d991e2f5fcf61108be3577a5e9b275c0ea467484d703b9dcb332e`, metadata digest `2014b511cc304d8cd4aa9a5ec2029959df174f0e8216e9defc5c632c3f678cd5`. V4.2 manifest SHA-256 `90a870baba4cb97db301a5a354a149cf2f489944ca47d3f0b2853009f0100bee` verified **169/169 before and after**. Qualified frozen environment and persisted host binding preceded series creation; all nine emitted formal/collector JSON records and the terminal seal share the seven binding fields. Four sealed event hashes verified. [Safe terminal index](v4/formal/ev14-d-formal-v4-2-20261003-01/index.json) records aggregate results and hashes; process rosters and original telemetry stay local.

Sample 1 **VALID / FAIL**: total CPU **77%** (limit20), free memory **913.605469 MiB** (minimum2048), largest unrelated CPU **8.272957%** (limit5), combined unrelated CPU **22.362835%** (limit15); available GPU **0.2061954715745658%** (limit10). No process churn/issues; no concurrent build/test/profiler reported. The frozen summary's collectorWorks=false reflects its two-sample qualification predicate, not invalidity of this sample. Sample 2 **NOT_EXECUTED** because sample1 failed. Terminal **OPEN / BLOCKED_BY_BENCHMARK_ENVIRONMENT**; no product performance or correctness verdict.

D02 **0/20**, zero warmups; EV4 **0/18**, zero invalid segments because none started; Frame Undo and state continuity **UNMEASURED**; render isolation **UNMEASURED**. EV4-PERF-001 **OPEN**; EV4-SEQUENCE-WAIVER-001 **REMAINS_ACTIVE**. Exactly one series; no retry, new sanity, build, install, optimization or methodology repair. Historical identities, runs, seals and decision rules remain unchanged; EV13 115.7 ms / under100 results are not retrospectively assessed with the prospective MAX rule.

Manifest, host authority, emitted identity propagation, environment ordering, envelope and evidence integrity audits **PASS**. Host gate audit **PASS for required STOP / FAIL for eligibility**. PERF-01 and EV4 audits **PASS for STOP compliance / acceptance UNMEASURED**. Methodology and engineering pass for the executed gate and checkpoint; full product acceptance remains unproven. New methodology findings **0 Critical / 0 Important**; environment eligibility and all unmeasured acceptance work remain open. **STOP; no EV14-E, EV14-F, Phase U or main merge.**

| Workload | Completed / required | Result |
| --- | --- | --- |
| 24/48 | 0/3 | UNMEASURED |
| 100/200 | 0/3 | UNMEASURED |
| 320/640 | 0/12 | UNMEASURED |


## 2026-10-03 formal V4.2 — environment STOP

Series **ev14-d-formal-v4-2-20261003-02**, execution HEAD `95690a313bbbaa2202f819ddc901f1675fe98c79`, canonical HOST_ID `ev14-host-d47a483da67d991e2f5fcf61108be3577a5e9b275c0ea467484d703b9dcb332e`, metadata digest `2014b511cc304d8cd4aa9a5ec2029959df174f0e8216e9defc5c632c3f678cd5`. V4.2 manifest SHA-256 `90a870baba4cb97db301a5a354a149cf2f489944ca47d3f0b2853009f0100bee` verified **169/169 before and after**. Qualified frozen environment and persisted host binding preceded series creation; all nine emitted formal/collector JSON records and the terminal seal share the seven binding fields. Four sealed event hashes verified. [Safe terminal index](v4/formal/ev14-d-formal-v4-2-20261003-02/index.json) records aggregate results and hashes; process rosters and original telemetry stay local.

Sample 1 **INVALID / BLOCKED_BY_METHOD**: two processes exited and one started during the fixed interval. Largest/combined unrelated CPU are null and were not fabricated as zero. Diagnostic snapshots: total CPU **68%**, free memory **1534.96875 MiB**, available GPU **4.211967772538413%**. These snapshots do not turn an invalid gate into a valid FAIL or product verdict. No concurrent build/test/profiler was reported. Sample 2 **NOT_EXECUTED** because sample1 was invalid. Terminal **OPEN / BLOCKED_BY_METHOD / INVALID_HOST_SAMPLE**; no product performance or correctness verdict.

D02 **0/20**, zero warmups; EV4 **0/18**, zero invalid segments because none started; Frame Undo and state continuity **UNMEASURED**; render isolation **UNMEASURED**. EV4-PERF-001 **OPEN**; EV4-SEQUENCE-WAIVER-001 **REMAINS_ACTIVE**. Exactly one newly authorized series in this continuation, after the prior immutable series01 and GPU configuration. The new explicit user instruction authorized series02. GTX preference was set before this series; no GPU change occurred during it. Actual acceptance renderer remains unobserved because no product test launched. No retry, new sanity, build, install, optimization or methodology repair. Historical identities, runs, seals and decision rules remain unchanged; EV13 115.7 ms / under100 results are not retrospectively assessed with the prospective MAX rule.

Manifest, host authority, emitted identity propagation, environment ordering, envelope and evidence integrity audits **PASS**. Host gate audit **PASS for required STOP / eligibility UNPROVEN**. PERF-01 and EV4 audits **PASS for STOP compliance / acceptance UNMEASURED**. Methodology and engineering pass for the executed gate and checkpoint; full product acceptance remains unproven. New tooling-defect findings **0 Critical / 0 Important**; process churn, environment eligibility and all unmeasured acceptance work remain open. **STOP; no EV14-E, EV14-F, Phase U or main merge.**

| Workload | Completed / required | Result |
| --- | --- | --- |
| 24/48 | 0/3 | UNMEASURED |
| 100/200 | 0/3 | UNMEASURED |
| 320/640 | 0/12 | UNMEASURED |


## 2026-10-03 formal V4.3 — environment STOP

Series **ev14-d-formal-v4-3-20261003-01**, execution HEAD `fe7c06668f38a0e4cbef67e85a98333e88803aaa`, canonical HOST_ID `ev14-host-d47a483da67d991e2f5fcf61108be3577a5e9b275c0ea467484d703b9dcb332e`, metadata digest `2014b511cc304d8cd4aa9a5ec2029959df174f0e8216e9defc5c632c3f678cd5`. V4.3 manifest SHA-256 `c674b638ea9275bb88675e91b2bfa34df15f74974a3d5a4e0f4b5c42d9bdf9e1` verified **178/178 before and after**. Qualified frozen environment and persisted host binding preceded series creation; all eleven emitted formal/collector JSON records and the terminal seal share the seven binding fields. Four sealed event hashes verified. [Safe terminal index](v4/formal/ev14-d-formal-v4-3-20261003-01/index.json) records aggregate results and hashes; process rosters and original telemetry stay local.

Sample 1 **VALID / FAIL**: total CPU **58%** (limit20), free memory **861.617188 MiB** (minimum2048), largest unrelated CPU **0.908633%** (limit5), combined unrelated CPU **2.46629%** (limit15); available GPU **1.2421598858145844%** (limit10). No process churn/issues; no concurrent build/test/profiler reported. The frozen summary's collectorWorks=false reflects its two-sample qualification predicate, not invalidity of this sample. Sample 2 **NOT_EXECUTED** because sample1 failed. Terminal **OPEN / BLOCKED_BY_BENCHMARK_ENVIRONMENT**; no product performance or correctness verdict.

D02 **0/20**, zero warmups; EV4 **0/18**, zero invalid segments because none started; Frame Undo and state continuity **UNMEASURED**; render isolation **UNMEASURED**. EV4-PERF-001 **OPEN**; EV4-SEQUENCE-WAIVER-001 **REMAINS_ACTIVE**. Exactly one series; no retry, new sanity, build, install, optimization or methodology repair. Historical identities, runs, seals and decision rules remain unchanged; EV13 115.7 ms / under100 results are not retrospectively assessed with the prospective MAX rule.

Manifest, host authority, emitted identity propagation, environment ordering, envelope and evidence integrity audits **PASS**. Host gate audit **PASS for required STOP / FAIL for eligibility**. PERF-01 and EV4 audits **PASS for STOP compliance / acceptance UNMEASURED**. Methodology and engineering pass for the executed gate and checkpoint; full product acceptance remains unproven. New methodology findings **0 Critical / 0 Important**; environment eligibility and all unmeasured acceptance work remain open. **STOP; no EV14-E, EV14-F, Phase U or main merge.**

| Workload | Completed / required | Result |
| --- | --- | --- |
| 24/48 | 0/3 | UNMEASURED |
| 100/200 | 0/3 | UNMEASURED |
| 320/640 | 0/12 | UNMEASURED |

Canonical Git remains version2.56.0.windows.1, SHA2567cd588850959546663c81077af076835558c6a6af33506a64a65784743df92a1. Parent/child frozen oracles qualified before collection. Sample1 snapshots A/B each contain34classified identities:4KNOWN and30UNAVAILABLE, all34owner classifications UNKNOWN. Preserved provenance schema and original PID/start/name identity checks passed68/68. No provenance-based exclusion occurred.
