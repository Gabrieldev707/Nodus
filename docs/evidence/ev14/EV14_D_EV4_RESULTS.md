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
