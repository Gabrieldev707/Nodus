# EV12-SEQUENCE-WAIVER-001

Date: 2026-09-26  
Authority: explicit human owner decision  
Status: **ACTIVE**

## Decision

The human owner explicitly accepts the three documented EV12 debts for sequence advancement. `SEQUENCE_ADVANCEMENT_TO_EV13` is **AUTHORIZED** under this controlled sequencing exception.

EV12 remains **FAIL / PENDING CERTIFICATION**. EV13 remains **NOT STARTED** until separately authorized. EV14 remains **NOT STARTED**.

This is the governing-specification equivalent of owner acceptance with documented debt: it authorizes sequence progression without creating a new gate verdict or changing EV12 to PASS.

## Exact scope

The waiver only authorizes EV13 to be started by a later, separate owner instruction. It does not:

- convert a failed threshold into PASS;
- convert inconclusive native certification into PASS;
- alter, delete, hide, or reclassify historical evidence;
- change a frozen workload or threshold;
- prove a root cause for `0xC0000135`;
- waive EV14 verification;
- authorize EV13 implementation in the recording turn;
- authorize EV14, production changes, benchmarks, native probes, commits, pushes, or deployment.

## Open debts accepted for sequence advancement

1. `EV12-DEBT-PERF-PERMISSION` remains **OPEN / UNRESOLVED_PERFORMANCE_DEBT**. Carry forward to EV13 Performance / Polish; verification remains required in EV14.
2. `EV12-DEBT-PERF-PENDING` remains **OPEN / UNRESOLVED_PERFORMANCE_DEBT**. Carry forward to EV13 Performance / Polish; verification remains required in EV14.
3. `EV12-DEBT-CERT-NATIVE-EXIT` remains **OPEN / CERTIFICATION_INFRASTRUCTURE_DEBT**. Native Runtime Stability remains `QUALIFICATION_INCONCLUSIVE / EXIT_CODE_NOT_PROVEN`; root cause remains `UNPROVEN`; historical `0xC0000135` evidence is preserved. Certification-infrastructure review remains required before or during EV14.

## Preserved repair result

`EV12-UX-CLOSURE-001` remains **RESOLVED**. No additional EV12 remediation is authorized or requested.

## Future closure obligations

Before final product certification may represent these obligations as satisfied, EV14 must verify the two frozen performance requirements under their unchanged contracts and obtain authoritative Native Runtime Stability clean-exit evidence. `EV12-SEQUENCE-WAIVER-001` may be closed only when its carried debts are resolved under separately authorized work.
