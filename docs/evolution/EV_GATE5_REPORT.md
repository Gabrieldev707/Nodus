# EV-GATE 5 — Node Visual Systems final report

Date: 2026-09-09  
Formal EV5 status: **PASS**  
Sequence authority: `EV4-SEQUENCE-WAIVER-001`

## Boundary and preserved status

EV5 was executed as an independent gate under the human sequence waiver. EV1–EV3 remain PASS. EV4 remains **FAIL / PENDING CERTIFICATION**, `EV4-PERF-001` remains OPEN, and the waiver remains ACTIVE. Original Gate 10 remains PARTIAL. EV6 has not started.

The EV3 19.62 fps result remains an unexplained historical anomaly with causality `UNPROVEN`. EV4's 6.38/51.21 fps values remain INVALID MEASUREMENTS; valid 58.93/60.00/46.16 evidence and all prior EV4 attempts retain their classifications. EV14 still requires the complete EV4 Performance Contract, an integral multi-run 320/640 series under the Window Validity Contract, and closure of both EV4 debts.

## Implementation

- Six structurally distinct node systems render before title: Conversation, Terminal, Note, Files, Diagram and Browser.
- Selected nodes expose only the approved tab families; Diagram authoring remains deferred to EV6.
- Terminal uses lazy-loaded xterm with the real Core-owned node-pty session: project cwd, streaming, input, resize, interrupt, terminate, lifecycle polling, bounded scrollback/log ownership and detach without process termination.
- Conversation shows controlled provider/capture truth and creates only explicit selected-text Handoffs. Core validates project/source/destination/Connection eligibility and atomically links the READY, undispatched Handoff to the Connection.
- Note, Files and Diagram render persisted service data. Browser renders an actual explicit observation from the isolated runtime as untrusted content without iframe/webview privilege.

## Deterministic and performance gates

Pre-audit quality and native acceptance passed. The pre-audit performance run `benchmark-2026-09-09T18-59-54.232Z` was integral and valid: normal 59.41 fps, reference 58.13 fps and stress 320/640 34.35 fps minimums.

Final quality `quality-2026-09-09T20-54-01.954Z` PASS:

- typecheck PASS;
- lint PASS;
- 65 test files / 202 tests PASS; 3 existing opt-in skips;
- full build PASS;
- Electron smoke PASS.

Final performance `benchmark-2026-09-09T21-06-29.302Z` PASS with no experimental flags: 9/9 measured segments valid, 0 invalid segments, normal minimum 59.39 fps, reference minimum 59.43 fps and stress 320 nodes / 640 connections minimum 38.14 fps against the frozen 30 fps stress floor. **PERFORMANCE REGRESSION: NO.**

The intervening `benchmark-2026-09-09T21-02-53.295Z` is preserved as a harness execution failure before measurement: a foreground window title contained `U+0007`, producing invalid JSON and zero results. No FPS was produced or evaluated. The objective title-serialization fix is separately proven in `harness-serialization-2026-09-09T21-04-00Z`; workload, thresholds and product behavior did not change.

## Audits and fixes

Initial Spec Audit PASS. Initial Engineering Audit found `EV5-ENG-001..003`; initial UX Audit found `EV5-UX-001..002`. Corrections added authoritative Terminal lifecycle refresh, sender-identity stream isolation, Core-owned Conversation eligibility, reachable/token-correct/keyboard-operable tabs and a controlled provider source.

The initial Engineering Re-Audit then found `EV5-ENG-004`: Conversation capture validated but did not link its Connection. The fix routes the validated connection id through the existing transactional Handoff persistence. Final Engineering Re-Audit PASS, UX Re-Audit PASS and Spec Recheck PASS. No mandatory EV5 finding remains open.

All audit files are preserved under `docs/evidence/ev5/audits-2026-09-09/`.

## Native acceptance and preserved attempts

Final native acceptance `native-2026-09-09T20-57-33.418Z` PASS covers exact tabs/structures, persisted Note/Files/Diagram, controlled Conversation capture plus atomic Connection linkage, actual isolated Browser observation and real PTY lifecycle.

All earlier attempts remain preserved. The failures at `18-28-56`, `18-33-06`, `20-26-42`, `20-35-26` and `20-36-36` record, respectively, a fixture workspace placement error, an invalid DOM oracle for canvas-rendered xterm, an opaque Conversation wait, stale Core runtime artifacts during an isolated desktop-only build, and a blocking error-locator diagnostic. None is discarded or promoted to product PASS/FAIL.

## Final regression

- EV1 PASS: `docs/evidence/ev1/2026-09-09T20-58-23.273Z/roundtrip.json`.
- EV2 PASS: `docs/evidence/ev2/2026-09-09T20-59-17.489Z/result.json`.
- EV3 interactions PASS: `docs/evidence/ev3/interactions-2026-09-09T21-00-12.094Z/result.json`.
- EV3 runtime PASS: `docs/evidence/ev3/runtime-2026-09-09T21-00-47.736Z/result.json`; real PTY streaming caused no Canvas/node/edge rerender.
- EV4 Inspector PASS: `docs/evidence/ev4/inspector-2026-09-09T21-01-37.924Z/result.json`.
- EV4 Connections/Handoff PASS: `docs/evidence/ev4/connections-2026-09-09T21-02-12.991Z/result.json`.

Source and operational code parity: 230 files checked, 0 missing, 0 mismatches.

## Decision

**EV-GATE 5 PASS.** Its deterministic gate, valid performance, Spec Audit, Engineering Audit/Re-Audit, UX Audit/Re-Audit, mandatory fixes, native acceptance, final regression and integrity/parity closure are complete. This PASS does not alter EV4's FAIL/PENDING status or satisfy its EV14 debt. Work stops before EV6.
