# EV14-D EV4 native orchestration methodology checkpoint

Authority: [EV14 performance protocol](EV14_PERFORMANCE_PROTOCOL.md), Actual EV4 contract extraction; [test matrix](EV14_TEST_MATRIX.md), D01; original [EV4 dedicated report](../../evolution/EV_GATE4_DEDICATED_VALIDATION_REPORT.md). This is a prospective schedule, **not** a formal EV4 result.

| Order | Invocation / workload | Interaction | FPS minimum |
| ---: | --- | --- | ---: |
| 1–3 | `full-1` / normal 24/48 | pan → pinch-wheel zoom → Frame drag with children | 57 each |
| 4–6 | `full-1` / reference 100/200 | pan → pinch-wheel zoom → Frame drag with children | 57 each |
| 7–9 | `full-1` / canonical stress 320/640 | pan → pinch-wheel zoom → Frame drag with children | 30 each |
| 10–12 | `stress-1` / 320/640 | pan → pinch-wheel zoom → Frame drag with children | 30 each |
| 13–15 | `stress-2` / 320/640 | pan → pinch-wheel zoom → Frame drag with children | 30 each |
| 16–18 | `stress-3` / 320/640 | pan → pinch-wheel zoom → Frame drag with children | 30 each |

`ev14-d-contract.mjs` assigns a stable ID to each of the 18 ordered segments. `ev14-d-ev4-adapter.mjs` is the prospective native driver: a fresh SQLite/Core fixture per workload, one Electron instance kept across the three in-workload interactions, normal product GPU mode, real pointer/wheel actions, rAF interval FPS after discarding the first interval, and the Win32/Electron/renderer Window Validity Contract observer. It checks movement, fixture identities, parent/Frame relationships, six children moving with the Frame, one atomic Undo, settled save and restored structure. Invalid native/window/state evidence withholds FPS and blocks subsequent segments. A valid threshold miss remains a FAIL and is not replaced. The current EV4 fixture helper received an optional project name for a formal identity; its EV14-A default remains unchanged.

Exactly one `TOOLING_QUALIFICATION / NON_ACCEPTANCE` native wiring sanity was attempted at [ev4-sanity-2026-10-03t00-09-19-720z](d/tooling/ev4-sanity-2026-10-03t00-09-19-720z/summary.json). It stopped during fixture setup: the first immediate renderer snapshot had 24 nodes but 0 of 48 expected semantic edges. The owned Electron process closed normally. No trusted pan, FPS segment or formal result occurred. The prospective adapter now waits for **both** mounted counts before its assertion; this changed runtime path has not been requalified in this continuation. The failure is a harness readiness observation, not proof that the product cannot render edges.

EV4_ORCHESTRATION_AUDIT: **PARTIAL**. Exact count/order, thresholds, mixed state model, invalid-segment STOP and Frame Undo gates pass offline tests; native runtime qualification is blocked. `EV4-PERF-001` remains OPEN, `EV4-SEQUENCE-WAIVER-001` remains ACTIVE, and all historical invalid/failed runs remain unchanged.

## 2026-10-03 fixture-ready continuation

The prior 24-node/0-edge snapshot was a fixture-readiness timing defect, not a product finding. A bounded observable gate now requires the exact rendered and persisted node/edge counts plus the Frame identity and six expected child identities before the first interaction. It polls product state; it has a 15-second readiness deadline, accepts cancellation from the enclosing cell deadline, records the last partial state on failure, and has no partial-state fallback or retry. The gate runs before any measured gesture.

Exactly one new `TOOLING_QUALIFICATION / NON_ACCEPTANCE` native sanity was run at [ev4-sanity-2026-10-03t00-29-50-901z](d/tooling/ev4-sanity-2026-10-03t00-29-50-901z/summary.json). It observed the canonical 24/48 graph and Frame with six children, then ran pan, Control-wheel zoom and Frame drag with children in one continuing product state. Each gesture recorded a trusted input, a valid native window observation and a passing state assertion; Frame Undo restored the initial structure. Each segment was written and synced before cleanup; cleanup completed. These are three **non-acceptance** method observations, not any of the 18 formal EV4 segments or an FPS threshold verdict.

Current FIXTURE_READINESS_AUDIT: **PASS for 24/48 sanity and deterministic offline partial/timeout/late-completion tests**. EV4_ORCHESTRATION_AUDIT: **QUALIFIED for the 24/48 native wiring path; formal 18-segment execution remains NOT_EXECUTED**. Higher-workload fixture readiness is covered by the same assertion code but was not runtime exercised in this continuation. Historical `EV4-PERF-001` and the sequence waiver remain unchanged.

## 2026-10-03 tooling-freeze audit

The new D02 correction does not alter shared EV4 helper code or the prior [qualified 24/48 NON_ACCEPTANCE native sanity](d/tooling/ev4-sanity-2026-10-03t00-29-50-901z/summary.json). The 18-segment schedule, fixed workload/interaction order, state model, invalid STOP, valid slow-result retention, Frame Undo and fixture-readiness timeout/late-result tests remain green. `EV4_ORCHESTRATION_AUDIT=PASS` for the methodology and bounded native wiring that were qualified; the three higher-workload formal paths and all 18 acceptance segments remain NOT_EXECUTED. No native EV4 rerun, FPS verdict, historical debt closure or waiver change occurred.
