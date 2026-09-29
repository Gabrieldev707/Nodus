# EV12 Revision 1 Classificatory Performance

Final state: `REVISION_1 HARNESS VALIDITY PASS / CLASSIFICATORY PERFORMANCE FAIL — STOP`.

The benchmark ran under frozen harness SHA-256 `971108280fc8b5eecb8189a0eeb3ae078ff107f18ce221d46b3d1c48b8298780`. Execution validity passed, there was no normative lifecycle stop, no invalid attempt, no sample replacement, and every native attempt cleaned up successfully without a fatal GPU state.

| Metric | Threshold | Five classificatory samples (ms) | Result |
| --- | ---: | --- | --- |
| Permission Center | 250 | 242.13, 208.38, 260.83, 351.14, 291.27 | FAIL (3/5 over) |
| Pending Request | 250 | 150.54, 181.09, 247.90, 290.38, 261.39 | FAIL (2/5 over) |
| Activity after recovery | 500 | 208.84, 232.71, 265.76, 236.29, 273.19 | PASS (5/5) |

The two scenario warmups and all fifteen classificatory metric samples remain preserved in the canonical source evidence at `../../classificatory-2026-09-22T03-53-21.276Z/`. Separate automation-preparation and product-response durations are retained there for both click-driven metrics. Because a valid metric failed, affected performance regressions, including EV9, were not started.
