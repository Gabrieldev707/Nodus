# EV-GATE 3 — recovered implementation progress

Current status: **PASS — five complete repeated normal-build benchmarks plus regression, 2026-09-08.** EV1/EV2 remain approved and frozen PASS. Original Gate10 remains PARTIAL (GitHub integration, packaging, final polish). STOP; EV4 not started.

## Performance loop final update — 09:33 UTC

Five predeclared full benchmark runs PASS without flags or workload changes: stress pan median54.86/min53.73/max56.05fps; reference minimum58.31fps. Typecheck/lint/168tests/build/threeElectronSmoke, native interactions/visual/restart and PTY/Usage isolation PASS. No new optimization retained; failed shared-edge cache reverted. Original203 product/config/test/script files unchanged. Historical19.62fps FAIL remains valid; no causal explanation for the temporal improvement is established. [Current decision and limits](EV_GATE3_REPORT.md), [profile and A/B](EV3_PERFORMANCE_FIX.md). Independent review verified raw final evidence. No EV4 implementation or implied authorization.

The dated sections below retain earlier FAIL and recovery history; they do not override this current local five-run acceptance decision.

## Final verification update — 2026-09-08

Full quality suite passed: 168 tests, 3 existing opt-in skips, typecheck/lint/build and three Electron smoke attempts. Final interactions, visual/restart and runtime isolation checks passed. Complete production benchmark, without experimental flags, returned BELOW_TARGET (exit 1): normal minimum 58.54 fps, reference 58.64 fps, stress 19.62 fps versus the unchanged 30 fps floor. Independent scoped code review found no blocking code defect; it does not override the performance failure.

The requested verification round is complete with formal FAIL; EV3 is not accepted and EV4 is not started. Full evidence, limits and finding EV3-PERF-001 are in [the final report](EV_GATE3_REPORT.md). The sections below preserve the earlier recovery/investigation record; their pending-work language is historical, superseded by this dated decision.

## Recovery and implementation

The initial recovery commit `a6ac994` preserves the real partial EV3 state and historical evidence. `134bd7b` records recovered validation and the subsequent RED regressions. There is no invented pre-recovery Git history.

The Canvas has versioned project structure, additive SQLite storage, Frames with one-level membership, bounded structural history, debounced atomic saves, View/Edit, alignment/distribution, snapping, selection, resizing, optional minimap and background preferences. Runtime state is separately subscribed. Visual removal retains node/content/history identity and offers explicit runtime handling. Undo does not respawn processes.

The recovery continuation validates keyboard access to the minimap and fixes two reproduced interaction defects: modified arrows bypassing history through React Flow's selection rectangle, and stale gesture snapshots restoring discarded state after Undo. Commands and explicit persistence boundaries now finalize pending gesture geometry. Continued pointer movement forms a new history segment. A native checkpoint-during-drag test exposed an outstanding navigation debounce firing after explicit save; explicit flush now cancels that superseded timer. This is a targeted regression correction at the EV2/EV3 persistence boundary, not a navigation redesign.

## Evidence and acceptance limits

- `quality-2026-09-07T16-09-26.823Z`: historical continuation quality PASS, 164 tests plus3 opt-in skips; predates the latest gesture fixes.
- `2026-09-07T16-12-54.870Z`: native minimap/creation/history/Frames/preferences and three themes × three densities × expanded/rail, narrow/focus/reduced motion/restart PASS. Pure Light, Graphite and True Black screenshots were opened and inspected.
- `interactions-2026-09-07T16-16-06.092Z`: retained RED evidence, modified arrow incorrectly moved selection5px.
- Focused editor suite after gesture fixes:7 tests passed. Final `quality-2026-09-07T16-41-21.138Z`: typecheck/lint/168 tests (3 existing skips)/build/Electron smoke PASS.202 product/config files matched the operational copy. Renderer JS462.43/144.04gzip kB; CSS53.53/9.28gzip kB.
- `interactions-2026-09-07T16-40-40.886Z`: native PASS includes checkpoint during held-pointer drag, continued movement and exact Undo of each segment, selection-rectangle modifier protection, SQLite failure/retry, View/content ownership, resize, alignment and multiple Frames/membership.
- `runtime-2026-09-07T16-45-19.748Z`: real PTY1,677 bytes and two real Usage timestamps with unchanged Canvas/node/edge counters; explicit lifecycle/Undo PASS. `2026-09-07T16-45-41.466Z`: final visual/theme/density/rail/narrow/minimap/restart matrix PASS.

## Performance investigation

Final full run on the verified build: [benchmark-2026-09-07T16-46-41.902Z](../evidence/ev3/benchmark-2026-09-07T16-46-41.902Z/result.json), no exploratory flags, BELOW_TARGET (exit1). Native window state was recorded; no page errors or structural assertion failures.

| Scenario | Pan fps | Zoom fps | Frame drag fps |
| --- | ---: | ---: | ---: |
| Normal24 nodes/48 edges | 59.54 | 60.00 | 59.46 |
| Reference100/200 | 42.21 | 52.03 | 53.28 |
| Stress320/640 | 7.11 | 20.67 | 27.41 |

These are observed results on this Windows host, not a performance PASS. Differences from older runs are not claimed as an isolated causal effect: capture/window policy and host conditions were not held constant across the recovery history. The acceptance target was not weakened.

Original full benchmark `benchmark-2026-09-07T15-49-41.649Z`: normal minimum59.69fps, reference100 nodes/200 edges minimum57.44fps, stress320/640 pan12.97/zoom34.11/Frame35.26fps. This remains BELOW_TARGET. The visible load uses the shipped six custom card types and semantic edges, not embedded terminal/editor instances in every card.

The hit-testing probe preserved all320 nodes/640 connections and restored pointer handling after pan, but did not demonstrate a gain. No probe CSS was shipped. Layer diagnostics then showed the root document repainting91 times for91 viewport changes with no whole-Canvas/card rerender. Promoting the viewport with `will-change` increased layers from5 to over330 and did not meet the target. GPU information collected after readiness confirms active AMD/ANGLE D3D11; early `basic` GPU data had been incomplete, so GPU-disabled claims would be incorrect.

An exploratory Plain-background/compositing run (`benchmark-2026-09-07T16-33-34.566Z`) developed approximately1000ms RAF intervals. A read-only CDP check of its isolated profile confirmed a visible page; the run was terminated by verified synthetic-profile process identity and retained as FAIL. No user process was stopped. The harness now keeps its synthetic benchmark window shown/focused/above other windows and records native window state, without changing product background throttling. The controlled stress diagnostic `benchmark-2026-09-07T16-37-20.799Z` still measured minimum10.69fps. Diagnostic runs are marked exploratory, not acceptance PASS.

The current evidence identifies graphics repaint/compositing cost but does not yet establish a successful optimization. Background, transforms, hit-testing, content-reduction and edge-layer experiments must not be accumulated in the product merely to claim progress. Preserve the recorded workload and verify an isolated graphics change against it. Final closure requires a successful performance result or an explicitly approved change to the supported performance contract; this report grants neither.

## Next

Functional regression and source/operational hash parity are verified. EV3 remains open on stress performance. Continue its graphics diagnosis from the retained layer evidence; do not initiate EV4 or close original Gate10.
