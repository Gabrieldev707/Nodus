# EV-GATE 3 — Canvas Interaction

Status: final verification in progress. This report does not declare PASS until the final production benchmark and regression run complete. EV1/EV2 remain approved and frozen. Original Gate 10 remains PARTIAL: GitHub integration, packaging, final polish.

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

The final run executes typecheck, lint, the complete test suite, build and Electron smoke sequentially, then native interactions, three-theme visual/restart capture, runtime isolation and the complete production benchmark. Final identifiers/results will be recorded below after completion.

## VISUAL VALIDATION

The capture harness exercises Pure Light, Graphite and True Black; Compact/Comfortable/Spacious; expanded Sidebar and icon rail; narrow window; keyboard focus; reduced motion; Frames, selection, backgrounds and minimap. Screenshots are native Electron web-content captures of synthetic isolated profiles. OS titlebar button pixels and physical trackpad/device behavior are not certified.

The performance changes preserve every node, connection, title, status and card detail. No low-detail mode, omitted text, straight-line replacement or experimental hidden drawing is shipped. The only product CSS changes cache complete nodes for compositing and suspend hit-testing of the captured viewport during native pan; hit targets return immediately at gesture end.

## PERFORMANCE VALIDATION / BENCHMARK RESULTS

The original full workload failed and remains recorded. Early CSS probes around the viewport and inner cards did not establish a solution. Root-document paint counters and independent render counters separated graphics cost from application-wide React rerenders.

Paired diagnostic `paint-2026-09-07T23-20-08.829Z` used one unchanged 320-node/640-edge graph: full drawing measured 12.04 fps before; complete-node composition measured 35.21 and 41.77 fps on successive pans; removing the change returned to 12.71 fps. Omission diagnostics isolated content drawing cost but are explicitly NOT acceptance evidence.

The first production composition-only full benchmark (`benchmark-2026-09-07T23-22-21.825Z`) preserved all content and improved reference to about 60 fps and stress zoom/Frame to 49.86/43.79 fps, but stress pan remained 27.83 fps. It is BELOW_TARGET. A subsequent isolated pan hit-testing probe on the optimized nodes reached minimum 41.07 fps and verified all 320/640 elements plus pointer restoration. The final combined product change must pass a fresh unflagged benchmark to establish acceptance.

Benchmark methodology: native Windows Electron production build, real mouse/wheel input and RAF intervals; normal 24 nodes/48 edges, reference 100/200 and stress 320/640. The existing threshold is 57 fps for the approximate 60 fps objective and 30 fps for stress. The synthetic benchmark window is shown, focused and kept above other windows to avoid occlusion throttling; product background throttling remains enabled. Hardware: AMD Ryzen 5 5625U, 12 logical CPUs, roughly 15.4 GiB RAM, AMD/ANGLE D3D11, viewport 1442×912 CSS pixels, DPR 1.25. Results include memory and actual viewport transformations; automation overhead is not removed from latency.

## RENDER ISOLATION EVIDENCE

Runtime instrumentation samples Canvas, node and edge render counters. Real synthetic local PTY output and two actual Usage sample timestamps must leave those counters unchanged. Runtime is subscribed per node independently of geometry; viewport motion does not replace application node/edge arrays. No performance claim is inferred from unit-test duration.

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

## NEXT

Complete the final verification and publish its real result. Stop before EV-GATE 4.
