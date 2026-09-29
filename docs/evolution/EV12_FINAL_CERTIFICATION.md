# EV12 Final Certification Closure

Initial closure date: 2026-09-23  
Waiver recorded: 2026-09-26  
Current primary result: **`EV12_SEQUENCE_ADVANCEMENT_AUTHORIZED_UNDER_HUMAN_WAIVER`**  
Formal state: **EV12 = FAIL / PENDING CERTIFICATION**  
EV13: **NOT STARTED**  
EV14: **NOT STARTED**

## Initial closure STOP (historical)

The first closure attempt ended as **E — `EV12_FINAL_CLOSURE_BLOCKED`** after the pending-only UX audit discovered `EV12-UX-CLOSURE-001`: at widths of 720 px or less, responsive CSS hid the Project/Session/Node/Run context for a pending permission decision. The mandatory STOP prevented repair or remaining closure work in that attempt. This historical result and its original UX audit remain preserved under `docs/evidence/ev12/final-certification/`.

## Authorized repair and verification

A separately authorized narrow cycle replaced only the hiding rule in `apps/desktop/src/permissions/permissions.css` with a one-column responsive detail layout. `PermissionCenter.tsx` remained byte-identical; permission authority, persistence, identity, provenance, Activity, and deep links did not change.

Affected automated evidence passed: offline oracle/evidence contract 8/8, targeted permission/governance 28/28, partitioned TypeScript suite 315/315 with three skips, typecheck, scoped lint, and build. The earlier native Path Safety certification remains 20/20 PASS and required no rerun because the CSS-only change does not affect filesystem boundaries. EV9 log rendering remains 487.1 ms against 500 ms and required no rerun. Activity after recovery separately preserves five passing samples: 208.8397, 232.7114, 265.7616, 236.2937, and 273.1863 ms.

Deterministic rendering passed at 1200, 720, and 640 px with exact Project/Session/Node/Run values and usable actions. The three theme-labelled narrow captures establish structural invariance only because Electron palette injection was unavailable.

Exactly one best-effort post-repair native attempt is present in observed history. It failed before renderer observation with the already recorded `0xC0000135`/CDP infrastructure failure and is classified `BLOCKED_BY_EXISTING_CERTIFICATION_INFRASTRUCTURE_DEBT`; it is not native UX or theme confirmation. No retry, workaround, performance benchmark, EV13, or EV14 was executed.

## Resumed independent closure audits

The repair passed independent Spec, Engineering, UX, Security/Governance, and Evidence/Certification review, with recorded limitations around native visual confirmation, scoped future-log redaction, retrospective fixture cleanup, and observed-history attempt counting. No new Critical or Important product defect remains. The repair evidence manifest verifies 27/27 entries, and the source/harness manifest verifies 11/11. Revision 1 frozen identities and historical classifications were not rewritten.

## Frozen debts

The following remain open and unchanged:

1. `EV12-DEBT-PERF-PERMISSION`: Permission Center is over 250 ms in 3/5 valid samples.
2. `EV12-DEBT-PERF-PENDING`: Pending Request is over 250 ms in 2/5 valid samples.
3. `EV12-DEBT-CERT-NATIVE-EXIT`: Native Runtime Stability remains `QUALIFICATION_INCONCLUSIVE / EXIT_CODE_NOT_PROVEN`.

## Current final decision

The human owner granted `EV12-SEQUENCE-WAIVER-001`. Its status is **ACTIVE**, and `SEQUENCE_ADVANCEMENT_TO_EV13` is **AUTHORIZED**. This is the specification-compatible equivalent of accepting EV12 with documented debt for sequencing purposes.

EV12 remains **FAIL / PENDING CERTIFICATION**: the waiver is not PASS evidence and does not create a new gate verdict. All three debts remain **OPEN**, thresholds and historical evidence remain unchanged, and EV14 verification remains mandatory. `EV12-UX-CLOSURE-001` remains **RESOLVED**.

EV13 remains **NOT STARTED** because this recording action does not authorize implementation; a separate owner instruction is required. EV14 remains **NOT STARTED**.

Evidence: `docs/evidence/ev12/final-certification/`.
Waiver: `docs/evolution/EV12_SEQUENCE_WAIVER_001.md`.
