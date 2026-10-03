# EV14-D render isolation — not measured

Date: 2026-10-02. Authority: [EV14 performance protocol](EV14_PERFORMANCE_PROTOCOL.md), D04 and inherited isolation contracts; [test matrix](EV14_TEST_MATRIX.md), D04.

The required native observations include actual local Shell/PTY output, Usage polls while Canvas remains mounted, Activity and notification updates, Environment/Processes and Menu where the registered contracts require them. Before/after custom Canvas node and edge render counters must be compared with intended surface updates separately. Renderer and surrogate evidence stay in their own lanes.

The EV14-D [preflight](performance/ev14-d-host-20261002-194105/summary.json) stopped before a complete host sample. No D04 native or surrogate observation window was launched. RENDER_ISOLATION: **UNMEASURED**. Existing EV13 renderer/surrogate results and EV14-C visual/functional results are not promoted to native EV14-D certification.

The later [METHOD_QUALIFICATION host samples](performance/ev14-d-host-qual-20261002-201156/summary.json) qualify only the host collector. No render-isolation observation was added; RENDER_ISOLATION remains **UNMEASURED**.

## 2026-10-03 formal host stop

The [frozen formal series](performance/formal/ev14-d-formal-20261003t042645z/seal.json) stopped after an unqualified first host sample. It produced no renderer or native performance interaction and no D04 isolation window. RENDER_ISOLATION remains **UNMEASURED**; no lane was promoted.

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
