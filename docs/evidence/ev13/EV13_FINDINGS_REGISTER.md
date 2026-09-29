# EV13 Findings Register

Baseline: `576ccafee16ca8afd1127e8c345adc09b17471e5`

Phase: 0 audit only

Severity means EV13 delivery priority, not a historical-gate reclassification.

## Critical

No critical finding was established during the static and visual Phase 0 audit.

## Important

| ID         | Area                         | Finding and evidence                                                                                                                                                                                                                            | Required closure                                                                                                     |
| ---------- | ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| EV13-I-001 | Inspector / focus            | At `<1080 px` the Inspector overlays the Canvas; at `<920 px` it occupies the workspace. `CanvasInspector` has a backdrop and Escape handler but does not acquire/trap focus, expose modal semantics, or inert the covered Canvas.              | Define nonmodal vs modal behavior by presentation mode; prove entry, containment, Escape and return focus.           |
| EV13-I-002 | Keyboard / semantics         | Canvas and Diagram include keyboard commands, but node/edge selection, relationship interaction and embedded tab sets do not have complete end-to-end keyboard/assistive proof. Environment tab roles lack roving focus and Arrow-key handling. | Add only necessary semantics/keyboard behavior and execute the keyboard matrix without replacing native semantics.   |
| EV13-I-003 | Scaling / targets            | Node tabs and actions, Inspector actions and compact density can be 22–28 px with 8–10 px text. Critical-action clipping and useful target sizes at high zoom are unproven.                                                                     | Establish target/text rules by context; pass 200% text/zoom and compact-density inspection without hidden actions.   |
| EV13-I-004 | Adaptive layout              | Breakpoints are distributed across modules, but no deterministic record covers 1600/1440/1280/1024/900/720/640. Toolbars, full-width Inspector, Focus views and wide tables can compete at thresholds.                                          | Pass the seven-width matrix in Graphite and representative cross-theme/scaling states.                               |
| EV13-I-005 | Raw identifiers              | Files, Environment, Permission and execution metadata can give raw paths/UUID-like values primary visual weight.                                                                                                                                | Keep exact data accessible but move it behind secondary hierarchy, truncation with full-name access, or disclosure.  |
| EV13-I-006 | Current performance evidence | No valid current-code EV13 baseline exists for menu latency, Canvas 100/200, Canvas 300+, PTY isolation, Usage, Activity, notifications or Inspector. Historical EV4/EV12 evidence cannot be promoted.                                          | Record preregistered pre-change metrics at `576ccaf` or a content-identical build before performance edits.          |
| EV13-I-007 | Node selector cost           | Every `NodusNode` filters and sorts the whole edge list to derive destination identity on store updates.                                                                                                                                        | Profile reference/stress workloads; replace only if measured cost is material, preserving exact connection behavior. |
| EV13-I-008 | Connection hot path          | Pointer movement scans nodes, reads bounding boxes for rendered nodes and updates React state per event.                                                                                                                                        | Measure frame/long-task cost and reduce work only with behavior-equivalent tests for acquisition/occlusion.          |
| EV13-I-009 | App render boundary          | App owns notification state and recreates the command registry plus some callback props per render. The Canvas workspace is memoized, but background-event propagation has no measured render proof.                                            | Instrument render counts; prove notification/Usage/PTY events do not cause Canvas-wide node/edge rerenders.          |
| EV13-I-010 | Large data                   | Usage renders full tables and Diagram renders full element/edge collections. Activity alone has an explicit page limit.                                                                                                                         | Define representative large-data fixtures, measure them, and add paging/windowing only where data demonstrates need. |
| EV13-I-011 | Contrast/status proof        | Token architecture, icons and labels are promising, but no current WCAG AA record covers three themes, statuses, disabled states, focus and non-color-only communication.                                                                       | Record automated contrast checks plus visual/semantic review across Graphite, Pure Light and True Black.             |

## Polish

| ID         | Area                 | Finding                                                                                                                   | Required closure                                                                                         |
| ---------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| EV13-P-001 | Conversation Focus   | Configuration still competes with the local excerpt/composer.                                                             | Keep explicit capture truth while making content primary and settings contextual.                        |
| EV13-P-002 | Files Focus          | The full-width tree underuses space and can expose low-value path/cache detail prominently.                               | Improve scan density, columns/preview use and path hierarchy without inventing a new Files architecture. |
| EV13-P-003 | Browser Focus        | Browser controls/provenance are correct but the observed page is not visually dominant.                                   | Make content protagonist while preserving isolated-browser and untrusted-data messaging.                 |
| EV13-P-004 | Note Focus           | The editing surface does not fully use available Focus space.                                                             | Improve readable measure and working area without redesigning Note semantics.                            |
| EV13-P-005 | Usage                | Wide tables read as an admin dashboard and hierarchy is flat.                                                             | Preserve truthful local metrics while prioritizing useful summaries and responsive disclosure.           |
| EV13-P-006 | Node differentiation | Silhouettes differ, but selected node interiors share strong structural similarity.                                       | Strengthen type recognition with restrained shared primitives, not arbitrary theming.                    |
| EV13-P-007 | Inspector density    | Repeated borders, small metadata and stacked actions compete in a narrow panel.                                           | Apply progressive disclosure and a consistent density hierarchy.                                         |
| EV13-P-008 | Shared primitives    | Spacing, borders, compact buttons, empty/loading/error/disabled states still include module-specific exceptions.          | Consolidate reusable state/control patterns before adding local CSS exceptions.                          |
| EV13-P-009 | Status language      | Statuses are often truthful but visual and assistive treatment varies among inline text, badges, alerts and live regions. | Define consistent semantics and tone by urgency without noisy announcements.                             |
| EV13-P-010 | Constrained headers  | Focus/system headers can wrap or displace secondary actions at narrow widths.                                             | Preserve primary back/close actions and progressively disclose secondary controls.                       |

## No-change-required findings

| ID         | Area                           | Reason                                                                                                                                                 |
| ---------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| EV13-N-001 | Native modal foundation        | Navigation dialogs use `showModal`, Cancel and focus restoration. Extend this primitive rather than create a parallel modal system.                    |
| EV13-N-002 | Reduced motion                 | Global reduced-motion handling and edge-pulse suppression already exist. Preserve and regression-test.                                                 |
| EV13-N-003 | Theme architecture             | Graphite/Pure Light/True Black use shared semantic tokens. Do not redesign themes.                                                                     |
| EV13-N-004 | Render foundations             | Memoized nodes/edges, granular selectors, visible-element rendering and PTY containment are the correct architecture. Optimize only measured hotspots. |
| EV13-N-005 | PRE-EV13 execution/connections | Execute With, Run hierarchy, magnetic acquisition, edge rendering and `Reconnect = NOT SUPPORTED` are accepted. Regression only.                       |
| EV13-N-006 | Activity/log bounds            | Activity has page-sized disclosure and terminal logs are bounded/disk-backed. Preserve the model.                                                      |

## Counts

- CRITICAL: **0**
- IMPORTANT: **11**
- POLISH: **10**
- NO_CHANGE_REQUIRED: **6**
