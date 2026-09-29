# EV4-SEQUENCE-WAIVER-001

Date: 2026-09-09  
Authority: explicit human decision  
Status: **ACTIVE**

## Decision

EV4 remains **FAIL / PENDING CERTIFICATION** and `EV4-PERF-001` remains **OPEN**. EV5 may start as an independent gate under this controlled sequencing exception.

Reason: `External validation environment prevents reproducible post-fix performance certification; no product performance regression has been demonstrated.`

## Exact scope

The waiver only unlocks the start of EV5. It does not:

- make EV4 PASS;
- constitute performance evidence or replace the pending performance gate;
- alter the frozen workload or thresholds;
- reclassify or discard any invalid benchmark or previous attempt;
- close `EV4-PERF-001`;
- waive any other EV4 requirement.

EV1–EV3 remain PASS. EV4 remains FAIL / PENDING CERTIFICATION. Original Gate 10 remains PARTIAL.

## Mandatory closure at EV14

Before EV14 or final product PASS, the final code must satisfy all of the following:

1. repeat the complete EV4 Performance Contract;
2. execute a multiple-run series with 320 nodes / 640 connections;
3. use the Window Validity Contract;
4. produce a complete, integral and valid series;
5. close `EV4-PERF-001`;
6. close `EV4-SEQUENCE-WAIVER-001`.

A valid performance result below a frozen threshold blocks final product PASS. The waiver is not evidence of performance and cannot satisfy this debt.

## Preserved evidence

All EV4 attempts and classifications remain unchanged, including the pre-audit 18/18 valid series, later valid stress series, invalid 6.38/51.21 fps measurements, valid 58.93/60.00/46.16 stress result, completed audits and re-audit, 195-test regression, integrity/parity evidence, and `EV4-PERF-001 OPEN`. The EV3 19.62 fps result remains an unexplained anomaly with causality `UNPROVEN`.
