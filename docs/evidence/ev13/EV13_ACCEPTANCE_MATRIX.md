# EV13 Acceptance Matrix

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
