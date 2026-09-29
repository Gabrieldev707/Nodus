# EV8 Retrospective Validation Evidence

## Test-driven correction

- Baseline directed suite: 12 files / 38 tests PASS before new oracles.
- Red phase 1: 3 new tests failed for default Profile removal, missing orphan RunResult and Codex timeout normalization.
- Red phase 2: 2 new tests failed for missing Environment/Background Process/Usage Run projections.
- Green focused suite: 5 files / 20 tests PASS.
- Consolidated directed suite: 14 files / 42 tests PASS.
- Integrated EV7 to EV8 to EV9 suite: 2 tests PASS, covering Shell success, failed/BLOCKED execution, immutable Source/Handoff/Profile/Run lineage and restart `INTERRUPTED` reconciliation.

## Native and visual

- `native-2026-09-11T16-14-12.376Z`: FAIL, harness regex required the wrong rendered field order; preserved.
- `native-2026-09-11T16-15-09.978Z`: FAIL, harness assumed a project name not supplied by the real fixture; preserved.
- `native-2026-09-11T16-16-55.599Z`: PASS, integrated Run projections and restart.
- `native-2026-09-11T16-34-11.669Z`: PASS after focused-log rendering correction.
- Overview, Processes/log and Usage captures were inspected at original resolution.

## Performance

- `benchmark-2026-09-11T16-18-23.497Z`: valid `PERFORMANCE_FAIL`; log 529.9 ms. Preserved.
- `profile-log-2026-09-11T16-22-05.277Z`: diagnostic `PERFORMANCE_FAIL`; log 611.5 ms with operation timings. Preserved.
- Warm Environment snapshots over the same 24-process/1,000-event fixture: 11.6-19.5 ms after initial adapter discovery.
- `benchmark-2026-09-11T16-28-22.359Z`: pre-registered valid `PERFORMANCE_FAIL`; log 578.5 ms. Preserved.
- Focused-log product correction: process cards unmount while the bounded log is visible; close returns to the unchanged process list.
- `benchmark-2026-09-11T16-35-34.629Z`: post-fix PASS, 6/6 Window-valid segments; overview 259.7 ms, processes 132.0 ms, activity 254.3 ms, usage 145.1 ms, log 487.1 ms, reopen 208.2 ms; zero Canvas renders added.

All thresholds, workload, Window Validity Contract and experimental-flag settings remained unchanged.
