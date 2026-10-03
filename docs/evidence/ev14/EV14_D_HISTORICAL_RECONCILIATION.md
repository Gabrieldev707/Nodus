# EV14-D historical reconciliation — pending current evidence

Date: 2026-10-02. No EV14-D formal performance measurement exists. The [preflight method block](performance/ev14-d-host-20261002-194105/summary.json) prevents a current-code threshold comparison.

## EV4

The [frozen protocol](EV14_PERFORMANCE_PROTOCOL.md) retains the historical 6.38 fps pan and 51.21 fps zoom as `INVALID_WINDOW_STATE`, and the incomplete/invalid four-run series without reclassification. The [sequencing waiver](../../evolution/EV4_SEQUENCE_WAIVER_001.md) records prior valid and invalid attempts, including the valid 58.93/60.00/46.16 stress result, while `EV4-PERF-001` remains OPEN and the waiver ACTIVE. Historical observations are not a substitute for a complete valid 18-segment final-code run.

EV4_CURRENT_RESULT: **UNMEASURED / BLOCKED_BY_METHOD**. EV4_HISTORICAL_RECONCILIATION: **PENDING_CURRENT_FORMAL_SERIES; HISTORY_PRESERVED**. EV4_PERF_001_DISPOSITION: **OPEN**. EV4_SEQUENCE_WAIVER_DISPOSITION: **REMAINS_ACTIVE** under the waiver's explicit EV14 closure requirements.

## PERF-01

EV13's prior valid 115.7 ms measurement and later controlled 5/5 under 100 ms retain their historical classifications. Its decision rule was `UNDERSPECIFIED`; the prospective EV14 five-attempt MAX<=100 ms rule is not applied retroactively. PERF_01_EV14_RESULT: **UNMEASURED / BLOCKED_BY_METHOD**. PERF_01_HISTORICAL_RECONCILIATION: **EV13_HISTORY_PRESERVED; EV14_RULE_UNEXECUTED**.

## 2026-10-03 terminal formal checkpoint

Formal series `ev14-d-formal-20261003t042645z` [sealed BLOCKED](performance/formal/ev14-d-formal-20261003t042645z/seal.json) after host sample 1 was `BLOCKED_BY_METHOD`; host sample 2, D02 and EV4 did not run. Thus no current performance value can be compared with EV13 or the historical EV4 observations. The EV13 115.7 ms and controlled 5/5 observations retain their own rules and status. All prior EV4 failed, invalid, sanity and non-acceptance evidence remains unchanged. `EV4-PERF-001=OPEN`; `EV4-SEQUENCE-WAIVER-001=REMAINS_ACTIVE`, ineligible to retire without a complete valid current formal EV4 series.

## 2026-10-03 V2 formal terminal reconciliation

The [new V2 formal series](EV14_D_FORMAL_V2_HOST_GATE_INDEX.md) is separate from sealed V1, host-method qualification, D02/EV4 non-acceptance sanity, and diagnostic Palette observations. V2 stopped on a coherent host sample **VALID / FAIL** due to frozen host CPU limits. It contains no D02 latency or EV4 segment. Historical EV13 PERF-01 and EV4 classifications are unchanged; no prior sanity evidence is promoted and no old result is reinterpreted. EV4_HISTORICAL_RECONCILIATION: **PENDING_COMPLETE_VALID_CURRENT_SERIES; HISTORY_PRESERVED**. EV4-PERF-001 stays **OPEN**; EV4-SEQUENCE-WAIVER-001 **REMAINS_ACTIVE**.

## 2026-10-03 single frozen V3 formal terminal checkpoint

The sole authorized V3 formal series `ev14-d-formal-v3-20261003tformal01` reached **OPEN / BLOCKED_BY_METHOD**. Start HEAD was `e49245112f5dd37d83032aeb6d388071a47e48cf`, tracked-clean and synchronized at 0/0. Host ID: `ev14-v3-host-1118ff14c3944631a3b6c327fa6b7712`. The V3 manifest SHA-256 `6eb504c9a23467c85d889f1fc5c3d6c4a0b8193d1fdaecb3f8d886bd5e8bbd6b`, all 160 protected paths and exact Node/Electron/Chrome runtime identities passed before creation and after termination.

The frozen collector failed during bootstrap because the formal invocation did not include Git in its inherited PATH. The source HEAD lookup failed before durable host plan or sample creation. This invocation prerequisite was omitted by the executing agent. **Neither sample was collected**; no CPU, memory, GPU or process-churn result exists. The formal host envelope correctly records **INVALID / BLOCKED_BY_METHOD**, and the runner stopped at HOST_GATE_UNQUALIFIED. No renderer launched, so actual formal renderer identity is unobserved. Qualified Intel UHD sanity remains historical NON_ACCEPTANCE evidence.

D02: **0/20 attempts**, zero warmups, all four cells blocked before start; no MAX or product performance verdict. EV4: **0/18 segments**, all three workloads, Frame Undo and continuity unmeasured. Render isolation remains **UNMEASURED**. EV4-PERF-001 remains **OPEN**; EV4-SEQUENCE-WAIVER-001 **REMAINS_ACTIVE**. Historical EV13 decision rules, V1/V2 failures and invalid/blocked runs, V3 sanities and qualification remain unchanged.

[Safe formal index](v3/formal/ev14-d-formal-v3-20261003tformal01/terminal.json) binds this host, series and manifest and records hashes for all four original local events and their immutable seal. All four record hashes pass. Frozen event envelopes omit explicit HOST_ID; the terminal index does not retroactively repair the required per-unit field. The original sealed records are preserved locally and excluded from staging. No record was overwritten.

Audits: V3_MANIFEST **PASS 160/160**; HOST_GATE **PASS for STOP / BLOCKED for eligibility**; HOST_ENVELOPE_INVARIANT **PASS**; PERF_01_PROTOCOL and EV4_CONTRACT **PASS for no unauthorized execution, acceptance UNMEASURED**; PERFORMANCE_METHODOLOGY **BLOCKED**; EVIDENCE_INTEGRITY and ENGINEERING **PARTIAL**. Two Important findings remain: missing invocation PATH prerequisite and absent explicit frozen envelope host field. Critical findings: 0. Important findings: 2. No tooling/product/build/protocol/threshold changes, repeat series, sampling retry, favorable window selection or downstream phase occurred. **STOP**.
