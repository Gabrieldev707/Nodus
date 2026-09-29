# EV3 performance fix loop — 2026-09-08

Current status: **EV3 PASS after five complete normal-build acceptance runs and regression. STOP; EV4 not started.** No new optimization was retained; historical temporal variation is not causally explained. User-authorized loop preserves the 320-node/640-connection workload and >=30 fps stress target. Historical mandatory baseline: `benchmark-2026-09-08T04-22-15.093Z`, pan **19.62 fps**. No prior PASS or failed evidence is rewritten. The sections below retain the profile-first investigation chronology.

## Hypotheses and observations before product changes

Production build from final closure, unchanged. Diagnostic harness injects observation into an isolated Electron profile; no credentialed providers/user data. Full-content timing controls and selective drawing omissions are diagnostic only, never acceptance. RAF measures real viewport travel. CPU trace, JS profile, process CPU/memory, CDP task/script/layout/style counters, DOM mutations and custom render counters are recorded.

- First profile `profile-2026-09-08T04-38-25.560Z`: complete controls 42.63/45.83 fps; edge drawing omitted 58.31 fps; node secondary detail omitted 45.81; animation pulse omitted 46.50; effects omitted 39.65; background omitted 41.08; minimap drawing omitted 21.84; labels omitted 28.28. Host variation prevents attributing all these differences causally. No product omission is proposed from this screen.
- Normal pan CDP totals: TaskDuration 3.592 s, ScriptDuration 0.828 s, layout 0.0265 s, style 0.1868 s across 90 movements. Nodes/edges/surface render counters unchanged. Profiled trace showed paint/compositing and hit-testing cost; nested/cross-thread trace durations must not be summed as independent CPU time. Full instrumentation significantly perturbs frame time.
- First React fiber PerformedWork tally was found to include stale flags on bailed-out descendants. Those per-component counts are invalid and not evidence of node rerenders; the directly instrumented custom render counters remain valid. Corrected observer excludes identities retained from the preceding fiber tree. Earlier raw evidence retained.
- The condition named `no-connection-animation` hides pulse drawing only; it does not stop SVG animation execution. Shipped motion is finite (250 ms, fill=freeze) and the diagnostic waits 350 ms after Fit, so the settled workload cannot establish active-animation execution cost. No conclusion excluding active-animation cost is drawn from it. Shadows/filter removal is similarly a drawing-cost screen, not a full dynamic-state benchmark.
- Paired `profile-2026-09-08T04-41-58.399Z`: normal 25.29 -> edge layer 32.52 -> normal 22.38 -> edge layer 33.57 -> normal 25.68. The single diagnostic CSS change is `.react-flow__edges { will-change: transform; }`, preserving paths, markers, labels and drawing semantics. Adjacent-control averages give +8.69 and +9.54 fps. This supports a compositor-cache hypothesis with graphics cost, not an application state rewrite.
- External SVG bounds probe 25.84 fps did not establish useful improvement. A later diagnostic assertion encountered culling/remount counter changes, so that run ended early; no complete profile claim. No SVG dimensions change is proposed. Follow-up harness records render changes rather than treating every remount as an application-wide rerender failure.

## Viewport and persistence audit

CanvasSurface uses stable callbacks and only records Session viewport in onMoveEnd. The installed XYFlow Viewport writes CSS transforms directly through its store subscription. Its built-in visibility selectors compute node/edge visibility; no custom culling is introduced. CanvasEditor keeps geometry/reference identities independent of viewport; structural membership is evaluated by structural commands. Custom cards use memo and per-node runtime selectors. SemanticEdge memoizes rendering and derives paths only when rendered.

Background/Guides and native MiniMap subscribe to required viewport state. The minimap mask/viewBox and background pattern x/y mutate during pan; toolbar/Inspector/structural state do not need those updates. CanvasAutosave debounces 350 ms; Session visual persistence debounces 400 ms and receives viewport on gesture end, not each frame. Runtime polling is separate and bounded. Runtime subscription evidence and corrected React/store profiling will be recorded before optimization.

Corrected profile `profile-2026-09-08T04-44-51.929Z` observed 92 XYFlow updates, 90 transforms, zero node/edge reference changes, and zero editor-store updates (including selection, structure revision and saving). 92 React commits: Background, pattern, MiniMap, Panel and Guides each performed work on 90 updates; pane components twice. No custom card/edge/Frame/toolbar/Inspector work. Instrumentation overhead measured 634 ms; this trace developed ~1-second RAF intervals and its frame rate is not an acceptance or A/B timing result. No causal attribution of that timing anomaly is made without window-state evidence.

## Proposed bounded change (subsequently tested and rejected)

Cache the existing complete edge drawing in its own compositor layer. Do not alter XYFlow, node/edge counts, geometric paths, labels, lifecycle, persistence, EV1/EV2, or benchmark thresholds. No LOD is justified yet. Validate the normal production build with all scenarios and multiple independent stress runs, then full quality/native/runtime/three-theme regression and a fresh final repeated benchmark. Preserve FAIL if reproducibility is insufficient.

## Candidate outcome and further diagnosis

The shared edge cache was tested in a real production build, `benchmark-2026-09-08T04-49-20.251Z`: BELOW_TARGET, stress pan 22.28 fps, reference Frame drag 20.18 fps. The result does not support shipping it. The three-line CSS addition was reverted exactly to the recorded pre-loop product; the pre-existing node cache/pan behavior is preserved. A failed candidate is not accumulated as progress.

`profile-2026-09-08T09-18-49.962Z` used alternating controls with the rejected edge cache overridden back to normal: controls ranged 44.66–56.53 fps, viewport cache 56.08/55.16, no transparent edge hit paths 42.58, no markers 58.27, secondary detail/icon/label omission 54.59. No material reproducible improvement is established for viewport caching, hit-path removal or LOD. Markers remain essential direction semantics; a small omission result does not justify removing them.

`profile-2026-09-08T09-21-37.652Z` actually disabled the supported minimap setting (unmounting subscriptions), not just painting: normal 55.53 -> minimap off 58.10 -> normal 56.15; later normal 53.39 -> minimap off 57.91 -> normal 41.25. Background Plain measured 53.54 between normal 56.15 and 53.39. Minimap has a measurable contribution, but neither comparison explains the full historical shortfall or justifies disabling approved normal functionality. The last control again shows variation. All are diagnostics, not acceptance.

A/B renderer CPU across the two edge-cache pairs did not improve: normal 5.31/5.61/5.19 CPU-seconds versus candidate 5.49/5.40 over ~4.6–5.1 seconds per pan. Working set grew across the whole same-process sequence (327→356 MiB); this is not an isolated cache-memory delta. Candidate memory snapshots were 336/356 MiB, between nearby controls. Full snapshots and heap/GC traces are retained.

## Fixed final verification protocol

After quality and native regression, run **five complete independent production benchmark invocations**, each with normal 24/48, reference 100/200 and stress 320/640, no diagnostic environment variables or injected styling. Every invocation uses the unchanged benchmark and shipped normal configuration. Report all runs and median/min/max stress pan, plus worst stress interaction per run. Do not replace failures with extra favorable runs. For PASS, all five must meet the existing full benchmark budgets, alongside quality, runtime, interaction, continuity and visual checks. Otherwise preserve EV3 FAIL and the remaining native graphics-pipeline finding. No new product optimization remains shipped by this loop at this point.

## Final results and decision

All five scheduled runs completed PASS, not a selected favorable subset. [Raw summary](../evidence/ev3/performance-fix-2026-09-08/final-summary.json); [all process exits](../evidence/ev3/performance-final-2026-09-08/runs.json).

| Run UTC | 100/200 pan | 320/640 pan | Stress zoom | Stress Frame |
| --- | ---: | ---: | ---: | ---: |
| 09:28:27 | 58.31 | 54.86 | 59.47 | 56.86 |
| 09:29:25 | 59.12 | 56.05 | 59.47 | 57.32 |
| 09:30:20 | 58.84 | 55.45 | 60.00 | 56.10 |
| 09:31:15 | 59.13 | 54.31 | 59.74 | 57.34 |
| 09:32:10 | 59.11 | 53.73 | 59.74 | 56.82 |

Stress pan is also each run's slowest stress interaction. Median/min/max: **54.86 / 53.73 / 56.05 fps**. Normal minimum59.08, reference minimum58.31. Unchanged workloads and thresholds; all flags off, no injected styles and no page/structural errors. The +35.24 fps difference between historical19.62 and current median is **not a causal optimization delta**: the203 original source/config/test/script files are identical. Do not attribute it to the rejected candidate, machine tuning, driver changes or an environmental intervention; none was established by this loop.

Final stress renderer working set396.59–406.91MiB/private333.67–343.77MiB; cumulative renderer scenario CPU12.72–13.28seconds including startup/other operations. The end snapshot's zero percent is not workload CPU. Initial traced Minor/Major GC spans were much smaller than native paint/layerize/hit-test spans; nested/cross-thread intervals are not additive or uninstrumented performance measurements. No attributable CPU/RAM reduction, measured VRAM guarantee or memory-soak claim.

Quality09:23:38: typecheck/lint/168tests+3existingopt-inskips/build/threeElectronSmoke PASS. Native interactions09:27:37, three-theme/density/rail/narrow/restart09:27:47 and real runtime09:28:07 PASS; primary inspected Light, Graphite, TrueBlack and narrow screenshots. PTY1,659bytes and real Usage timestamps left geometry rendering untouched. No approved functionality changed.

Independent review checked the five raw benchmark files and quality/runtime results: no remaining blocker for this explicitly bounded gate decision. **EV3 final status PASS** under the predeclared repeated local acceptance protocol. The graphics-path hypothesis and unexplained temporal variability remain limitations; this is not a claimed causal repair, cross-device or longitudinal guarantee. Stop after recording this result; no EV4 work.
