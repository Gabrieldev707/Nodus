# EV-GATE 3 — Canvas Interaction

## User ratification — 2026-09-08

EV3 reviewed and explicitly approved as **PASS**. The final five executions are sufficient for the current Performance Contract. Historical **19.62 fps (19,62 fps)** is preserved as an **unexplained anomaly**, without an assigned cause. All historical measurements and verdicts below remain evidence of their original rounds.

The user made a complete benchmark rerun, including a multiple-run **320 nodes / 640 connections** series, mandatory for EV14 to detect temporal recurrence; see [approved EV14 requirement](EV_GATE14_APPROVED_REQUIREMENT.md). EV4 and, after its real PASS, EV5 are now authorized. Earlier STOP wording below is historical and superseded by this dated authorization; it is not erased.

Status: **PASS — 2026-09-08, after the five-run performance verification series and complete regression.** EV1/EV2 remain approved and frozen PASS. Original Gate 10 remains PARTIAL: GitHub integration, packaging, final polish. **STOP; EV4 not started.**

## Current decision — performance fix loop

The user authorized profiling, bounded evidence-led optimization and repeated normal-build verification. The fixed final protocol required all five complete invocations to pass; **5/5 passed** with the same source/build, all 24/48, 100/200 and 320/640 workloads, no experimental flags, no injected CSS, and unchanged 57/30 fps thresholds. [All command exits](../evidence/ev3/performance-final-2026-09-08/runs.json), [summary](../evidence/ev3/performance-fix-2026-09-08/final-summary.json), [profile/A-B report](EV3_PERFORMANCE_FIX.md).

**Important causal limit:** no new optimization was retained. All 203 pre-loop product/config/test/script files remain byte-identical; only a diagnostic script, documentation and evidence were added by this loop. The shared edge-cache candidate was rejected and reverted after a failed complete benchmark. The difference from the required historical **19.62 fps** baseline is an observed between-run difference, not a demonstrated code improvement or a proven environmental fix. The earlier FAIL remains valid historical evidence; the present PASS records the predeclared repeated acceptance checks on this Windows host, not universal or long-duration performance.

| Final run (UTC, 2026-09-08) | Reference 100/200 pan | Stress 320/640 pan | Stress zoom | Stress Frame drag | Full verdict |
| --- | ---: | ---: | ---: | ---: | --- |
| [09:28:27](../evidence/ev3/benchmark-2026-09-08T09-28-27.036Z/result.json) | 58.31 | 54.86 | 59.47 | 56.86 | PASS |
| [09:29:25](../evidence/ev3/benchmark-2026-09-08T09-29-25.728Z/result.json) | 59.12 | 56.05 | 59.47 | 57.32 | PASS |
| [09:30:20](../evidence/ev3/benchmark-2026-09-08T09-30-20.718Z/result.json) | 58.84 | 55.45 | 60.00 | 56.10 | PASS |
| [09:31:15](../evidence/ev3/benchmark-2026-09-08T09-31-15.426Z/result.json) | 59.13 | 54.31 | 59.74 | 57.34 | PASS |
| [09:32:10](../evidence/ev3/benchmark-2026-09-08T09-32-10.236Z/result.json) | 59.11 | 53.73 | 59.74 | 56.82 | PASS |

Stress pan **median 54.86 / min 53.73 / max 56.05 fps**. Across the series, the worst normal interaction was 59.08 fps and the worst reference interaction 58.31 fps. No failed final run was replaced. All fifteen scenarios completed with zero page/structural errors. The historical 19.62 result and failed candidate 22.28 result remain separately linked and unchanged.

### Root cause / profiling evidence / remaining bottlenecks

The sampled pan rules out broad application rerender/state/persistence propagation as its primary observed work: 92 XYFlow updates, 90 transforms, zero nodes/edges reference changes, zero editor-store updates, and no custom node/edge/Frame/toolbar/Inspector work. React commits belonged to MiniMap, Background, pattern, Guides and pane gesture state. Source audit confirms viewport persistence only on gesture end plus 400 ms Session debounce; structural autosave is independently debounced 350 ms. No per-frame structural write was observed.

Native tracing points to painting/composition and hit-testing around the SVG workload; GC/layout were comparatively smaller in that instrumented sample. Removing all edge drawing increased a diagnostic sample to 58.31 fps, but is not an allowed final configuration. Minimap contributes some overhead; disabling it and secondary detail/labels/effects did not explain all variation. Initial stale fiber-flag counts and a later heavily instrumented ~1-second RAF anomaly are explicitly excluded from causal timing claims. Pulse hiding measured drawing only, not active SMIL execution. **The exclusive cause of historical run-to-run variation remains unresolved.** No speculative LOD, custom culling, architecture replacement or permanent feature removal was shipped.

### Optimization / A-B / CPU / memory

Shared edge-cache A/B: neighboring normal controls 22.38–25.68 fps versus candidate 32.52/33.57 fps (+8.69/+9.54 against adjacent-control averages). Full production verification then failed (stress 22.28; reference Frame 20.18), so the candidate was reverted. Later viewport-cache, hit-path and LOD diagnostics lacked a consistent useful gain. No causal CPU/memory saving is claimed.

Final stress renderer snapshots: working set **396.59–406.91 MiB**, private memory **333.67–343.77 MiB**; cumulative renderer CPU **12.72–13.28 seconds** for the whole scenario/process through the snapshot, including startup and other operations, not pan-only CPU. Instantaneous `percentCPUUsage: 0` at the final snapshot is not interpreted as zero workload CPU. Paired pan CPU and complete process/heap/GC records are in the profiling report. Compositor VRAM and long thermal-soak behavior are not certified.

### Regression / visual / integrity

- [Final quality](../evidence/ev3/quality-2026-09-08T09-23-38.227Z/result.json): typecheck/lint, **168 tests / 57 files PASS**, 3 existing external opt-in skips, build and three Electron smoke attempts all exit 0.
- [Interactions](../evidence/ev3/interactions-2026-09-08T09-27-37.782Z/result.json): Frames, exact Undo, active-drag checkpoint, View/Edit and failed-save/retry paths PASS.
- [Visual/restart](../evidence/ev3/2026-09-08T09-27-47.254Z/result.json): three themes × three densities × rail/expanded, focus/reduced motion, minimap and restart PASS. Primary opened Pure Light, Graphite, True Black and narrow screenshots; no material visual regression observed.
- [Runtime](../evidence/ev3/runtime-2026-09-08T09-28-07.828Z/result.json): 1,659 real synthetic PTY bytes and Usage samples 06:28:15→06:28:21 with unchanged Canvas/node/edge counters. Keep/Cancel/Stop/Undo retains identity and never respawns.
- [Loop integrity](EV3_PERFORMANCE_FIX_INTEGRITY.json): frozen Master/Evolution and EV1/EV2 preserved; pre-loop product unchanged; historical evidence hashes verified. Independent review accepted the evidence corrections and did not run or fabricate tests.

**EV3 final status: PASS under the recorded repeated local acceptance protocol.** Historical failure EV3-PERF-001 is preserved; its budget condition is not present in the five-run final series. Temporal variability remains an explicit limitation, not a claimed fixed cause. Stop here. EV4 is not initiated or implicitly authorized.

## Earlier closure record (04:22 UTC) and implementation scope

The sections below retain the earlier implementation and failed verification record. Their earlier final/FAIL statements are dated historical evidence, superseded for current gate status by the five-run decision above. The complete pre-loop report is also preserved under performance-fix evidence.

## IMPLEMENTED

- Project-scoped, versioned Canvas structure with additive SQLite persistence and optimistic atomic writes. Narrow validated GraphQL/IPC/preload transport; Core remains independent of renderer state.
- View/Edit, pan/zoom/fit, single and rectangle/Shift multi-selection, world-space geometry, type-specific minimum sizes, resize, alignment/distribution and snap guides. Project preferences include Dots/Grid/Plain, intensity and optional minimap. Viewport and relevant selection remain Session context.
- Spatial Frames with naming, movement, resizing and reversible membership. Moving a Frame moves its children exactly once. One level of membership; Frames cannot contain Frames and do not own runtime lifecycle.
- Bounded structural Undo/Redo and debounced autosave. Explicit save/close/switch flush pending geometry. Keyboard ownership protects editors, terminal/input controls and minimap. Commands during gestures do not restore stale snapshots; continuing a pointer gesture after a checkpoint remains undoable.
- Reversible visual removal preserves persisted node/content/history identity. Active process removal offers Keep/Stop/Cancel, checks ownership and current runtime, and never silently respawns during Undo or restore.

## EXTENDED / CHANGED

- Retained legacy Canvas API writes participate in the versioned Canvas document transaction without resurrecting hidden rows.
- Inspector opening waits for successful node creation persistence; failed writes retain local work and block missing-row inspectors. Starting Browser/runtime states cannot falsely acknowledge a successful stop.
- The existing command registry gained contextual Canvas commands. Focused node and selection-rectangle modified arrows cannot bypass history/persistence. A superseded navigation debounce is cancelled on explicit flush, justified by a native checkpoint-during-drag regression. EV2 navigation and Session architecture are otherwise preserved.
- Pure geometry constants use a small package subpath to avoid bringing domain validation runtime into the renderer bundle. EV1 palette, fonts, typography and density tokens remain unchanged.

## TESTS / BUILD

Historical RED failures and their subsequent GREEN evidence are retained under `docs/evidence/ev3`. They include persistence inventory, missing-row inspector, modified arrows, Undo during active drag and superseded debounce timing. The previous 139 tests remain in the suite. Credentialed opt-in tests are not silently enabled.

Final sequential quality run [quality-2026-09-08T04-15-56.330Z](../evidence/ev3/quality-2026-09-08T04-15-56.330Z/result.json): typecheck, lint, complete suite, build and Electron smoke all exited 0. **57 files / 168 tests passed; 3 existing external opt-in tests skipped.** All 52 pre-EV3 test files remain; independent review found 50 unchanged and two with additive expectations/regressions, without removing previous tests. Build: renderer JS 462.81 kB / 144.16 gzip; CSS 53.80 kB / 9.33 gzip. Electron smoke completed three startup/quit attempts.

Native final runs all exited 0: [interactions](../evidence/ev3/interactions-2026-09-08T04-21-06.662Z/result.json), [visual and restart](../evidence/ev3/2026-09-08T04-21-23.271Z/result.json), [runtime isolation and lifecycle](../evidence/ev3/runtime-2026-09-08T04-21-52.677Z/result.json). Command exits, including the benchmark exit 1, are retained in [native execution log](../evidence/ev3/closure-native-2026-09-08/runs.json). No product code was changed during this closure round.

## VISUAL VALIDATION

The capture harness exercises Pure Light, Graphite and True Black; Compact/Comfortable/Spacious; expanded Sidebar and icon rail; narrow window; keyboard focus; reduced motion; Frames, selection, backgrounds and minimap. Screenshots are native Electron web-content captures of synthetic isolated profiles. OS titlebar button pixels and physical trackpad/device behavior are not certified.

The performance changes preserve every node, connection, title, status and card detail. No low-detail mode, omitted text, straight-line replacement or experimental hidden drawing is shipped. The only product CSS changes cache complete nodes for compositing and suspend hit-testing of the captured viewport during native pan; hit targets return immediately at gesture end.

## PERFORMANCE VALIDATION / BENCHMARK RESULTS

The original full workload failed and remains recorded. Early CSS probes around the viewport and inner cards did not establish a solution. Root-document paint counters and independent render counters separated graphics cost from application-wide React rerenders.

Paired diagnostic `paint-2026-09-07T23-20-08.829Z` used one unchanged 320-node/640-edge graph: full drawing measured 12.04 fps before; complete-node composition measured 35.21 and 41.77 fps on successive pans; removing the change returned to 12.71 fps. Omission diagnostics isolated content drawing cost but are explicitly NOT acceptance evidence.

The first production composition-only full benchmark (`benchmark-2026-09-07T23-22-21.825Z`) preserved all content and improved reference to about 60 fps and stress zoom/Frame to 49.86/43.79 fps, but stress pan remained 27.83 fps. It is BELOW_TARGET. A subsequent isolated pan hit-testing probe on the optimized nodes reached minimum 41.07 fps and verified all 320/640 elements plus pointer restoration. That diagnostic result is not acceptance evidence.

Final [production benchmark](../evidence/ev3/benchmark-2026-09-08T04-22-15.093Z/result.json): **BELOW_TARGET, exit 1**, all three scenarios completed, `hardware.exploratory: false`, no EV3 environment flags, no page errors or structural assertion failures. The normal/reference minimum is 57 fps; stress minimum remains 30 fps. No threshold or workload was weakened.

| Workload | Pan fps | Zoom fps | Frame drag fps | Decision |
| --- | ---: | ---: | ---: | --- |
| Normal 24 nodes / 48 edges | 58.54 | 60.00 | 60.00 | PASS |
| Reference 100 / 200 | 58.64 | 60.00 | 59.06 | PASS |
| Stress 320 / 640 | **19.62** | 39.79 | 38.85 | **FAIL** |

Stress pan p95 frame time was 83.20 ms, with 86 frames over 33.34 ms. Every measured segment recorded a visible, focused, non-minimized, always-on-top window with product background throttling enabled. The run measures the current complete product drawing; it does not isolate the cause of differences from prior diagnostics. No retry was selected to replace this failed acceptance result.

Benchmark methodology: native Windows Electron production build, real mouse/wheel input and RAF intervals; normal 24 nodes/48 edges, reference 100/200 and stress 320/640. The existing threshold is 57 fps for the approximate 60 fps objective and 30 fps for stress. The synthetic benchmark window is shown, focused and kept above other windows to avoid occlusion throttling; product background throttling remains enabled. Hardware: AMD Ryzen 5 5625U, 12 logical CPUs, roughly 15.4 GiB RAM, AMD/ANGLE D3D11, viewport 1442×912 CSS pixels, DPR 1.25. Results include memory and actual viewport transformations; automation overhead is not removed from latency.

## RENDER ISOLATION EVIDENCE

Final runtime instrumentation observed 1,666 bytes of real synthetic local PTY output and two actual Usage samples at 01:22:02 and 01:22:08 local time. Canvas surface stayed 2→2; node and edge counters were unchanged. Keep/Cancel/Stop/Undo passed, retaining process identity and restoring STOPPED without respawn. Runtime is subscribed per node independently of geometry; viewport motion does not replace application node/edge arrays. No performance claim is inferred from unit-test duration.

## CONTINUITY / PERSISTENCE

Native checks cover SQLite write failure/retry, persisted Undo/Redo, held-pointer checkpoint with continued movement, Frames/membership and exact restoration, settings and safe View mode on restart. Keep retains the same running process, explicit Stop exits it, and Undo restores visual presence with STOPPED state rather than starting another process. Core tests cover stale versions, cross-project rejection, migration compatibility and retained historical identity.

## KNOWN LIMITATIONS

- Local Windows and synthetic fixtures are validated; macOS/Linux, other GPUs and physical trackpad behavior need their own evidence.
- The benchmark uses shipped six-type cards, not hundreds of embedded terminal/browser/editor instances. It is not a universal 320-node performance guarantee or long-duration thermal soak.
- Compositor caches trade GPU memory for reduced repeated drawing. Their measured process memory is reported by the benchmark; memory differences between unrelated runs are not attributed solely to this change.
- Crash/power-loss within the debounce window can lose unsaved work. Normal-close durability does not imply crash-proof keystroke persistence. The structural Undo stack is bounded/in-memory; full persistent Time Travel remains in its future gate.
- Full Connection Inspector, Handoff Preview, Diagram whiteboard, Sources, Focus, Quick Look, Layouts and Nodus Flow remain out of scope. Original Gate 10 remains PARTIAL.

## SPEC DEVIATIONS / CONFLICTS

No SPEC CONFLICT was introduced. Master baseline and approved Evolution delta retain precedence. Frames remain spatial entities, not a seventh node type or process owner. No credentialed provider operations were performed for this gate. Repository publication was separately authorized by the user and does not complete product GitHub integration.

## AUDITS / INTEGRITY / FORMAL DECISION

Independent read-only engineering review found no blocking code defect in the reviewed optimization, structural history, atomic persistence and runtime ownership boundaries. It did not run native tests or certify performance. Spec audit preserves the six node types, spatial-only Frames and explicit process lifecycle; the recorded performance-budget failure blocks gate acceptance. Final Pure Light, Graphite and True Black captures were opened and inspected; the 22-image native matrix covers densities, rail, narrow width, focus and restart. This is not a new whole-product accessibility certification.

[Integrity inventory](EV_GATE3_INTEGRITY.json) ties this run to the working tree at HEAD `f935c052ca9eb3e417301c039127c8c0ec172573` plus the pre-existing uncommitted changes. All 203 source/config/test/script files matched the operational build copy before verification. MASTER, Evolution and EV1/EV2 reports/inventories match the pre-EV3 baseline. Historical failed runs retain their original status. The provisional report is retained in the closure evidence.

Finding **EV3-PERF-001 (MAJOR)**: stress pan 19.62 fps < 30 fps. Reproduction: build the recorded sources, ensure no `NODUS_EV3_*` variables are set, run `node apps/desktop/scripts/benchmark-ev3.mjs` on the recorded Windows environment. Expected: every stress segment ≥30 fps. Actual: pan below target; other scenarios complete. **OPEN; formal EV3 decision FAIL.** Future correction requires another bounded EV3 validation round; no causal optimization or supported-budget change is approved by this report.

## NEXT

The later five-run verification above completed with PASS. Preserve all earlier FAIL evidence and the unresolved causal limitation. Stop before EV4; no EV4 implementation, commit or remote publication was performed in this loop.
