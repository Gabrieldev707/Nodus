# EV13 Acceptance Matrix

## EV13-E execution overlay (2026-10-01)

The original Phase 0 matrix below is frozen planning history; its `PENDING` cells are not silently rewritten. The current EV13-E block-specific verdict is in `e/EV13_E_CLOSURE.md`, with raw-hash index `e/EV13_E_DURABLE_EVIDENCE.md`. It does not execute EV13-F quality/screenshot gates or certify native EV4/EV12 behavior.

| ID | EV13-E status | Scope / retained finding |
| --- | --- | --- |
| PERF-01 | **PASS OBSERVED** | Human EV13-E-only decision: five controlled Command Palette openings all <=100 ms; node menu 84.0 ms median/92.6 p95. Universal aggregation `UNDERSPECIFIED`; prior valid 115.7 ms retained; EV14 must preregister a decision rule. |
| PERF-02 | **PASS_RENDERER** | Normal Canvas ~60 fps in the production renderer fixture. |
| PERF-03 | **PASS_RENDERER** | Controlled 100/200 move median 60.001 fps, min 58.780, five valid, >=57 frozen tolerance; prior 55.46 remains. |
| PERF-04 | **PASS_RENDERER** | Controlled 320/640 pan 57.925 and move 46.653 fps medians, ten valid each; zoom 45.708 in latest full canonical series. Prior 22.35 pan and 28.65 move remain. |
| PERF-05 | **PASS_RENDERER** | Bounded output surrogate zero unrelated Canvas node/edge renders; native PTY **UNMEASURED_NATIVE**. |
| PERF-06 | **PASS_RENDERER** | Five Usage polls with Canvas still mounted/hidden, zero unrelated renders; 500-row interaction 97.9 ms median. Native unmeasured. |
| PERF-07 | **PASS_RENDERER** | Activity and notification updates zero unrelated Canvas-wide node/edge renders. 500-item first-mount 711 ms tail is **UX_DEBT**, not update isolation. |
| PERF-08 | **PASS_RENDERER / UX_DEBT** | Inspector resize/update no unintended viewport drift; node-selection latency and 31 fitView-related edge geometry changes disclosed, not called fixed. |
| PERF-09 | **PASS_RENDERER** | Reference/stress connection acquisition and all occlusion masks preserved; stress preview ~43.92 fps. |
| PERF-10 | **PASS** | Validity/provenance and renderer/native boundary explicit. |

The final EV13-E validation was 6 focused files/51 tests PASS, eight-package typecheck PASS, scoped lint zero findings, build/Electron/CSP PASS and headed renderer smoke PASS. The broad Vitest run was **not globally green**: exactly 22 pre-existing EV12 collection failures, 0 new paths, 0 resolved paths, 423 passing assertions, 3 skipped. EV13-F rows and historical EV4/EV12 debts remain outside this block.

Status: **DEFINED BEFORE IMPLEMENTATION**

Baseline commit: `576ccafee16ca8afd1127e8c345adc09b17471e5`

`PENDING` means not yet executed against an EV13 implementation. It does not mean failure.

## Accessibility and keyboard

| ID      | Acceptance criterion                                                                                                                                   | Evidence                                                  | Status  |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------- | ------- |
| A11Y-01 | All primary shell, Sidebar, Canvas, Inspector and Focus actions are reachable and operable using keyboard only in logical order.                       | Deterministic keyboard trace at normal and narrow widths. | PENDING |
| A11Y-02 | Dialogs, Quick Look, Focus Mode and overlay Inspector contain focus when modal, close with Escape where safe, and restore focus to a connected origin. | Automated focus assertions plus manual keyboard review.   | PENDING |
| A11Y-03 | Command Palette combobox/listbox supports typing, Up/Down, Enter, Escape, disabled results and stable active descendant.                               | Integration test and accessibility tree.                  | PENDING |
| A11Y-04 | Tabs use correct selected/focus behavior, Arrow keys where required, and explicit panel relationships.                                                 | Unit/integration keyboard tests.                          | PENDING |
| A11Y-05 | Icon-only controls expose unique accessible names; native labels are not duplicated with mechanical ARIA.                                              | Accessibility-tree audit.                                 | PENDING |
| A11Y-06 | Errors, loading, completion and actionable status changes use appropriate alert/status semantics without duplicate/noisy announcements.                | Screen-reader-oriented semantic audit.                    | PENDING |
| A11Y-07 | Focus is always visible, unobscured and meets the post-Master perimeter/contrast intent.                                                               | Three-theme screenshots and contrast checks.              | PENDING |
| A11Y-08 | Ordinary text meets WCAG AA; state is never communicated by color alone in Graphite, Pure Light and True Black.                                        | Automated contrast report plus visual audit.              | PENDING |
| A11Y-09 | Reduced-motion preference removes nonessential motion, including Focus transition and edge pulse, without hiding state.                                | Media-emulation test.                                     | PENDING |
| A11Y-10 | At 200% text/zoom, no primary action, label, error or status is clipped or unreachable; compact controls retain useful targets.                        | 200% matrix at 1280, 900 and 640 widths.                  | PENDING |

## Adaptive desktop layout

| ID       | Acceptance criterion                                                                                                       | Evidence                                                  | Status  |
| -------- | -------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- | ------- |
| ADAPT-01 | Shell, Sidebar, header and session strip pass at 1600/1440/1280/1024/900/720/640 px.                                       | Seven-width screenshot and interaction trace.             | PENDING |
| ADAPT-02 | Inspector reserves space only when sufficient; overlay/full-width modes preserve Canvas state and correct focus ownership. | Width assertions and screenshots at threshold boundaries. | PENDING |
| ADAPT-03 | Canvas retains a useful viewport; toolbars/minimap do not cover each other or required feedback.                           | Pan/zoom/edit/inspect interaction at all widths.          | PENDING |
| ADAPT-04 | No close, back, save, deny/allow, stop or other primary action is inaccessible or off-screen.                              | Automated bounding-box assertions plus visual review.     | PENDING |
| ADAPT-05 | Wide tables/trees use scrolling or disclosure without page-level clipping or loss of row headers/actions.                  | Usage, Files, Activity and Permission narrow fixtures.    | PENDING |
| ADAPT-06 | Long project/session/path/provider/status text truncates safely with access to the full value where needed.                | Long-string fixture.                                      | PENDING |
| ADAPT-07 | Layout adapts progressively; no mobile-style redesign or dashboard grid is introduced.                                     | Spec and UX audit.                                        | PENDING |

## Content and visual polish

| ID       | Acceptance criterion                                                                                                  | Evidence                                               | Status  |
| -------- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ | ------- |
| FOCUS-01 | Conversation content/history/composer is primary; settings remain contextual and explicit-capture truth is unchanged. | Before/after wide/narrow captures and functional test. | PENDING |
| FOCUS-02 | Files Focus uses available space, demotes raw paths, handles large trees and preserves source selection truth.        | Representative/large tree fixtures.                    | PENDING |
| FOCUS-03 | Browser page observation is primary while isolated-session, untrusted-data and provenance boundaries remain visible.  | Browser Focus fixture and spec audit.                  | PENDING |
| FOCUS-04 | Note Focus has a readable working area at wide and constrained widths without changing Markdown/checklist behavior.   | Note fixtures and regression tests.                    | PENDING |
| FOCUS-05 | Terminal remains a normal shell; Run remains structured and separate; PTY ownership is unchanged.                     | Functional and architecture audit.                     | PENDING |
| FOCUS-06 | Run/RunResult preserve accepted PRE-EV13 hierarchy, technical disclosure and truthful failure states.                 | Deterministic lifecycle screenshots/tests.             | PENDING |
| VIS-01   | Shared spacing/type/icon/radius/border/elevation primitives are consistent across touched surfaces.                   | Token/use-site audit.                                  | PENDING |
| VIS-02   | Node types remain recognizable without arbitrary per-node theming.                                                    | Six-type Canvas comparison.                            | PENDING |
| VIS-03   | Loading, empty, error, disabled, hover, selection and focus states are consistent and readable.                       | State matrix in three themes.                          | PENDING |
| VIS-04   | Usage prioritizes meaningful local measurements and no longer reads as an undifferentiated admin grid.                | UX audit and captures.                                 | PENDING |
| VIS-05   | Inspector density uses progressive disclosure and avoids repeated low-value chrome.                                   | Normal/narrow Inspector comparison.                    | PENDING |
| VIS-06   | Raw paths/IDs remain available but do not dominate primary hierarchy.                                                 | Environment, Files, Permission and Run review.         | PENDING |
| VIS-07   | Scrollbars, popovers, dialogs, menus, buttons and segmented controls share the intended visual language.              | Cross-surface visual audit.                            | PENDING |
| VIS-08   | Graphite remains default; Pure Light and True Black architecture/identity remain intact.                              | Theme regression captures.                             | PENDING |

## Performance and isolation

| ID      | Acceptance criterion                                                                                                 | Evidence                                              | Status  |
| ------- | -------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- | ------- |
| PERF-01 | Menu/Command Palette open response is `<=100 ms` under the preregistered fixture.                                    | Raw latency samples and method.                       | PENDING |
| PERF-02 | Normal Canvas aims for ~60 fps with no known material regression.                                                    | Valid frame-time/FPS trace.                           | PENDING |
| PERF-03 | 100 complex nodes/200 edges satisfy the frozen reference contract.                                                   | Valid reference benchmark.                            | PENDING |
| PERF-04 | 300+ node stress remains usable at approximately `>=30 fps`.                                                         | Valid stress benchmark.                               | PENDING |
| PERF-05 | PTY output does not cause Canvas-wide node/edge rerenders.                                                           | Render counters during bounded output fixture.        | PENDING |
| PERF-06 | Usage refresh does not rerender a mounted Canvas; its own large tables stay responsive.                              | Render counters and interaction trace.                | PENDING |
| PERF-07 | Activity/notification updates do not cause Canvas-wide node/edge rerenders.                                          | Render counters for each event class.                 | PENDING |
| PERF-08 | Inspector open/update/resize avoids visible interaction stalls and unintended viewport drift.                        | Latency/viewport assertions.                          | PENDING |
| PERF-09 | Connection acquisition/preview stays within frame budget at reference/stress sizes and preserves occlusion behavior. | Pointer trace, long tasks and interaction assertions. | PENDING |
| PERF-10 | Every result records validity/provenance; renderer-only evidence does not close native EV4/EV12 debt.                | Evidence manifest and audit.                          | PENDING |

## Quality and closure

| ID      | Acceptance criterion                                                                           | Status  |
| ------- | ---------------------------------------------------------------------------------------------- | ------- |
| GATE-01 | Workspace typecheck passes.                                                                    | PENDING |
| GATE-02 | Required scoped/repository lint passes with zero new findings.                                 | PENDING |
| GATE-03 | Unit and integration suites pass, including new accessibility/adaptive/performance invariants. | PENDING |
| GATE-04 | Deterministic renderer E2E passes for representative workflows and seven-width boundaries.     | PENDING |
| GATE-05 | Production build passes and evidence is bound to the build identity.                           | PENDING |
| GATE-06 | Final screenshot set is deliberate, provenance-labeled and compared to baseline.               | PENDING |
| GATE-07 | Spec audit records no silent Master/evolution deviation.                                       | PENDING |
| GATE-08 | Engineering audit closes all EV13 critical/important findings or blocks closure.               | PENDING |
| GATE-09 | UX/accessibility audit includes visual and keyboard inspection, not tests alone.               | PENDING |
| GATE-10 | EV4/EV12 history and open debt remain unchanged; EV14 has not started.                         | PENDING |

## Phase 0 matrix status

The criteria and evidence types are frozen before implementation: **READY FOR HUMAN REVIEW**. Execution remains **PENDING**. EV13-A must not start without approval.
