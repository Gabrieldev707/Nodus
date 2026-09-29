# Focused Screenshot Set

This set contains 33 materially distinct references. No image was generated, modified or copied. Paths point to preserved evidence already in the repository.

## Provenance labels

- `HISTORICAL NATIVE`: real Electron renderer evidence captured during accepted EV8-EV11 runs on 2026-09-13. It shows the implemented product then; it is not represented as a successful 2026-09-28 launch.
- `EV12 POST-REPAIR DETERMINISTIC`: EV12-UX-CLOSURE-001 deterministic evidence from 2026-09-23. It validates Permission Center structure/responsiveness, not current native runtime or full-app theme fidelity.

The current source inspection confirms that the named surfaces remain implemented. Current native rendering is `UNPROVEN` because the checkpoint launch stopped before renderer creation.

| ID | State | Evidence path | Provenance / why included |
|---|---|---|---|
| S01 | Canvas overview | `screenshots/post-ev11/21-overview/overview-01-canvas-complete.png` | HISTORICAL NATIVE; complete six-node Canvas in Graphite. |
| S02 | Sidebar expanded | `screenshots/post-ev11/01-shell/shell-sidebar-expanded-graphite.png` | HISTORICAL NATIVE; projects/general/pinned/recent navigation. |
| S03 | Conversation node + Inspector | `screenshots/post-ev11/03-conversation/conversation-node-selected-inspector.png` | HISTORICAL NATIVE; entry state. |
| S04 | Conversation configured | `screenshots/post-ev11/03-conversation/conversation-selected-populated-provider-neutral.png` | HISTORICAL NATIVE; explicit provider-neutral content. |
| S05 | Conversation Focus | `screenshots/post-ev11/03-conversation/conversation-focus-current.png` | HISTORICAL NATIVE; capture form/transcript/source relationship. |
| S06 | Terminal node + Inspector | `screenshots/post-ev11/04-terminal/terminal-node-selected-inspector.png` | HISTORICAL NATIVE; shell entry point. |
| S07 | Terminal Focus running | `screenshots/post-ev11/04-terminal/terminal-focus-current.png` | HISTORICAL NATIVE; active project shell, Interrupt/Stop. |
| S08 | Terminal Quick Look | `screenshots/post-ev11/15-quick-look/quick-look-terminal-current.png` | HISTORICAL NATIVE; compact terminal view. |
| S09 | Note node + Inspector | `screenshots/post-ev11/05-note/note-node-selected-inspector.png` | HISTORICAL NATIVE; saved Markdown/checklist entry. |
| S10 | Note Focus | `screenshots/post-ev11/05-note/note-focus-markdown-graphite.png` | HISTORICAL NATIVE; focused authoring. |
| S11 | Executable Note profile UI | `screenshots/post-ev11/10-context-sources-handoff/handoff-preview-execution-context.png` | HISTORICAL NATIVE; executable toggle, executor/profile editor and preview. |
| S12 | Execution Profile + Run | `screenshots/post-ev11/11-execution/execution-profile-run.png` | HISTORICAL NATIVE; Shell profile and completed/skipped items. |
| S13 | Execution Handoff Preview | `screenshots/post-ev11/11-execution/handoff-preview.png` | HISTORICAL NATIVE; frozen execution context confirmation. |
| S14 | Execution after restart | `screenshots/post-ev11/11-execution/execution-restart.png` | HISTORICAL NATIVE; durable executable Note configuration. |
| S15 | Failed/blocked and completed states | `screenshots/post-ev11/14-notifications/center-graphite-comfortable.png` | HISTORICAL NATIVE; blocked, failed, completed and started events. |
| S16 | Generic Handoff preview | `screenshots/post-ev11/10-context-sources-handoff/handoff-preview-connections.png` | HISTORICAL NATIVE; local handoff and connection context. |
| S17 | Context/Handoff overview | `screenshots/post-ev11/21-overview/overview-05-context-handoff.png` | HISTORICAL NATIVE; product-level context relation. |
| S18 | Environment overview | `screenshots/post-ev11/12-environment-processes/environment-overview.png` | HISTORICAL NATIVE; workspace, repository, adapters and Recent Runs. |
| S19 | Background process log | `screenshots/post-ev11/12-environment-processes/background-processes-log.png` | HISTORICAL NATIVE; managed terminal log. |
| S20 | Environment after restart | `screenshots/post-ev11/12-environment-processes/environment-restart.png` | HISTORICAL NATIVE; persisted run/process history. |
| S21 | Usage + managed processes | `screenshots/post-ev11/21-overview/overview-06-activity-usage.png` | HISTORICAL NATIVE; local process/run/context measurements. |
| S22 | Usage project overview | `screenshots/post-ev11/13-activity-usage/usage-current-project-overview.png` | HISTORICAL NATIVE; project aggregation. |
| S23 | Files node + Inspector | `screenshots/post-ev11/07-files/files-node-selected-inspector.png` | HISTORICAL NATIVE; files entry state. |
| S24 | Files Focus | `screenshots/post-ev11/07-files/files-focus-current.png` | HISTORICAL NATIVE; workspace tree/status. Not a Run-scoped Diff. |
| S25 | Diagram Focus | `screenshots/post-ev11/06-diagram/diagram-focus-graphite-complete.png` | HISTORICAL NATIVE; structured diagram surface. |
| S26 | Browser Focus | `screenshots/post-ev11/08-browser/browser-focus-current.png` | HISTORICAL NATIVE; isolated browser/read-page/Add as Source. |
| S27 | Notification Center | `screenshots/post-ev11/14-notifications/center-graphite-comfortable.png` | HISTORICAL NATIVE; durable event center and navigation. |
| S28 | Permission Center normal | `docs/evidence/ev12/final-certification/ux-closure-001-repair/deterministic-renderer-2026-09-23T17-55-41.652Z/graphite-normal.png` | EV12 POST-REPAIR DETERMINISTIC; repaired normal-width structure. |
| S29 | Permission Center 720 px | `docs/evidence/ev12/final-certification/ux-closure-001-repair/deterministic-renderer-2026-09-23T17-55-41.652Z/graphite-720.png` | EV12 POST-REPAIR DETERMINISTIC; threshold-width structure. |
| S30 | Permission Center below 720 px | `docs/evidence/ev12/final-certification/ux-closure-001-repair/deterministic-renderer-2026-09-23T17-55-41.652Z/graphite-below-720.png` | EV12 POST-REPAIR DETERMINISTIC; narrow responsive structure. |
| S31 | Settings / Appearance | `screenshots/post-ev11/18-settings/settings-appearance-current.png` | HISTORICAL NATIVE; Graphite, density and font controls. |
| S32 | Command Palette | `screenshots/post-ev11/16-command-palette/command-palette-all-context-aware.png` | HISTORICAL NATIVE; context-aware command inventory. |
| S33 | Quick Look / Note | `screenshots/post-ev11/15-quick-look/quick-look-note-graphite.png` | HISTORICAL NATIVE; compact inspection without Focus Mode. |

## Requested states not honestly screenshot-proven

- A distinct provider-backed active Conversation: unavailable without external provider access and not simulated.
- A current authenticated Codex/Claude Code/Gemini CLI run: `UNPROVEN`; adapter/profile UI exists, but no external execution was authorized.
- A dedicated running structured Run screen: `NOT IMPLEMENTED` as a single surface; lifecycle is distributed.
- A dedicated successful or failed RunResult detail: `NOT IMPLEMENTED`; notifications/Note/Environment show summaries.
- A result-scoped Files/Diff screen: `NOT IMPLEMENTED` in the inspected UI.
- Fresh 2026-09-28 native screenshots: unavailable due to the preserved pre-renderer launch limitation.
