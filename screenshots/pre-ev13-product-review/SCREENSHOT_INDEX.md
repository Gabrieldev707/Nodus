# Nodus Pre-EV13 Product Review — Screenshot Index

Capture date: 2026-09-28  
Folder: `C:\Dev\Nodus\screenshots\pre-ev13-product-review`  
Screenshot count: 45

## Capture boundary

No Nodus window was present in the current Windows app inventory. The known native launcher limitation was not retried or investigated. Therefore this set contains:

- 42 `HISTORICAL_REFERENCE` images from the repository-approved post-EV11 native set, captured from the real Electron renderer on 2026-09-13 at source HEAD `f935c052ca9eb3e417301c039127c8c0ec172573`;
- 3 `CURRENT_DETERMINISTIC_RENDERER_CAPTURE` images from the final EV12 Permission Center repair evidence on 2026-09-23;
- 0 `CURRENT_NATIVE_CAPTURE` images.

The copied PNG bytes are unchanged. The new filenames provide a review order; source paths preserve provenance.

| Number | Filename | Area | State | What to look at | Capture type | Notes / source |
|---:|---|---|---|---|---|---|
| 01 | `01-canvas-graphite-workspace.png` | Canvas | Populated Graphite workspace | Six node types, connections, toolbar and overall density. | HISTORICAL_REFERENCE | `screenshots/post-ev11/02-canvas/canvas-graphite-populated.png` |
| 02 | `02-sidebar-expanded-graphite.png` | Shell / navigation | Expanded Sidebar | Project, general navigation, sessions and profile hierarchy. | HISTORICAL_REFERENCE | `screenshots/post-ev11/01-shell/shell-sidebar-expanded-graphite.png` |
| 03 | `03-canvas-view-mode.png` | Canvas | View mode | Read-only interaction mode and disabled structural controls. | HISTORICAL_REFERENCE | `screenshots/post-ev11/02-canvas/canvas-view-mode-toolbar-disabled.png` |
| 04 | `04-canvas-edit-mode.png` | Canvas | Edit mode / multi-select | Structural editing tools and selection affordances. | HISTORICAL_REFERENCE | `screenshots/post-ev11/02-canvas/canvas-edit-mode-multi-select-tools.png` |
| 05 | `05-canvas-connection-policy.png` | Canvas / connections | Connection policy step | How direction/capabilities are configured. | HISTORICAL_REFERENCE | `screenshots/post-ev11/02-canvas/canvas-connections-policy.png` |
| 06 | `06-canvas-compatible-targets.png` | Canvas / connections | Compatible targets highlighted | Connection handles and valid destination feedback. | HISTORICAL_REFERENCE | `screenshots/post-ev11/02-canvas/canvas-compatible-target-highlighting.png` |
| 07 | `07-canvas-selected-node.png` | Canvas / Inspector | Selected node | Selected-state visual language and Inspector relationship. | HISTORICAL_REFERENCE | `screenshots/post-ev11/02-canvas/canvas-selected-node-visual.png` |
| 08 | `08-canvas-minimap-distant.png` | Canvas | Distant zoom | Minimap, zoom controls and spatial overview. | HISTORICAL_REFERENCE | `screenshots/post-ev11/02-canvas/canvas-zoom-distant-minimap.png` |
| 09 | `09-conversation-node-inspector.png` | Conversation | Node selected / Inspector open | Conversation entry point and contextual controls. | HISTORICAL_REFERENCE | `screenshots/post-ev11/03-conversation/conversation-node-selected-inspector.png` |
| 10 | `10-conversation-configured-provider-neutral.png` | Conversation | Populated provider-neutral selection | Explicit transcript content without implying a live provider. | HISTORICAL_REFERENCE | `screenshots/post-ev11/03-conversation/conversation-selected-populated-provider-neutral.png` |
| 11 | `11-conversation-focus.png` | Conversation | Focus Mode | Provider state, source selector, instruction, destination and capture action. | HISTORICAL_REFERENCE | `screenshots/post-ev11/03-conversation/conversation-focus-current.png` |
| 12 | `12-terminal-node-inspector.png` | Terminal | Terminal node selected | Terminal Inspector and normal-shell entry point. | HISTORICAL_REFERENCE | `screenshots/post-ev11/04-terminal/terminal-node-selected-inspector.png` |
| 13 | `13-terminal-focus-active-shell.png` | Terminal | Active shell / long output | Project shell output, process state, Interrupt and Stop. | HISTORICAL_REFERENCE | `screenshots/post-ev11/04-terminal/terminal-focus-current.png` |
| 14 | `14-terminal-quick-look.png` | Terminal | Quick Look | Compact terminal inspection without entering Focus Mode. | HISTORICAL_REFERENCE | `screenshots/post-ev11/15-quick-look/quick-look-terminal-current.png` |
| 15 | `15-note-node-inspector.png` | Note | Note selected / Inspector | Markdown and checklist entry surface. | HISTORICAL_REFERENCE | `screenshots/post-ev11/05-note/note-node-selected-inspector.png` |
| 16 | `16-note-focus-graphite.png` | Note | Focus Mode / Graphite | Focused Markdown work surface. | HISTORICAL_REFERENCE | `screenshots/post-ev11/05-note/note-focus-markdown-graphite.png` |
| 17 | `17-executable-note-profile-editor-preview.png` | Execution / EV8 | Executable Note, profile editor and Handoff Preview | Profile hierarchy, Shell executor, availability, immutable context and confirmation. | HISTORICAL_REFERENCE | `screenshots/post-ev11/10-context-sources-handoff/handoff-preview-execution-context.png` |
| 18 | `18-execution-success-and-skipped.png` | Execution / EV8 | Completed and skipped checklist items | Post-run Note state, selected profile and completion toast. | HISTORICAL_REFERENCE | `screenshots/post-ev11/11-execution/execution-profile-run.png` |
| 19 | `19-execution-handoff-preview.png` | Execution / EV8 | Pre-dispatch preview | Context size, executor/model, advance policy and confirm/cancel controls. | HISTORICAL_REFERENCE | `screenshots/post-ev11/11-execution/handoff-preview.png` |
| 20 | `20-execution-profile-after-restart.png` | Execution / EV8 | Restored executable Note | Profile/configuration persistence after restart; no automatic resume. | HISTORICAL_REFERENCE | `screenshots/post-ev11/11-execution/execution-restart.png` |
| 21 | `21-generic-handoff-preview.png` | Handoff | Local Handoff Preview | Included context and distinction between local snapshot and execution. | HISTORICAL_REFERENCE | `screenshots/post-ev11/10-context-sources-handoff/handoff-preview-connections.png` |
| 22 | `22-run-states-notification-center.png` | Run / result | Started, completed, failed and blocked events | Current user-facing representation of multiple run outcomes. | HISTORICAL_REFERENCE | `screenshots/post-ev11/14-notifications/center-graphite-comfortable.png`; no dedicated RunResult page. |
| 23 | `23-run-completion-toast.png` | Run / result | Background completion toast | Files-changed summary and Open action after completion. | HISTORICAL_REFERENCE | `screenshots/post-ev11/14-notifications/toast-background-delivery.png` |
| 24 | `24-environment-executors-recent-run.png` | Environment / execution | Overview with adapters and Recent Runs | Shell/Codex/Claude/Gemini availability plus profile/run summary. | HISTORICAL_REFERENCE | `screenshots/post-ev11/12-environment-processes/environment-overview.png` |
| 25 | `25-background-process-live-terminal.png` | Environment / processes | Live managed terminal | Process ownership, state and actions. | HISTORICAL_REFERENCE | `screenshots/post-ev11/12-environment-processes/background-processes-current-live-terminal.png` |
| 26 | `26-background-process-log.png` | Environment / processes | Terminal log | Command output surfaced through managed process history. | HISTORICAL_REFERENCE | `screenshots/post-ev11/12-environment-processes/background-processes-log.png` |
| 27 | `27-environment-run-after-restart.png` | Environment / execution | Restored environment | Persisted run/process representation after restart. | HISTORICAL_REFERENCE | `screenshots/post-ev11/12-environment-processes/environment-restart.png` |
| 28 | `28-usage-run-history.png` | Usage | Project usage | Managed processes, run-history totals and local-only measurement language. | HISTORICAL_REFERENCE | `screenshots/post-ev11/13-activity-usage/usage-current-project-overview.png` |
| 29 | `29-files-node-inspector.png` | Files | Files node selected | Files entry point and contextual Inspector. | HISTORICAL_REFERENCE | `screenshots/post-ev11/07-files/files-node-selected-inspector.png` |
| 30 | `30-files-focus-git-status.png` | Files / Git | Files Focus Mode | Workspace tree and Git status; this is not a Run-scoped diff. | HISTORICAL_REFERENCE | `screenshots/post-ev11/07-files/files-focus-current.png` |
| 31 | `31-browser-node-inspector.png` | Browser | Browser node selected | Isolated browser entry and Inspector. | HISTORICAL_REFERENCE | `screenshots/post-ev11/08-browser/browser-node-selected-inspector.png` |
| 32 | `32-browser-focus.png` | Browser | Active Focus Mode | Isolated Chromium, read-page observation and Add as Source. | HISTORICAL_REFERENCE | `screenshots/post-ev11/08-browser/browser-focus-current.png` |
| 33 | `33-diagram-node-inspector.png` | Diagram | Diagram selected | Diagram entry point and Inspector controls. | HISTORICAL_REFERENCE | `screenshots/post-ev11/06-diagram/diagram-node-selected-inspector.png` |
| 34 | `34-diagram-focus-graphite.png` | Diagram | Focus Mode / Graphite | Structured-canvas editing at useful scale. | HISTORICAL_REFERENCE | `screenshots/post-ev11/06-diagram/diagram-focus-graphite-complete.png` |
| 35 | `35-quick-look-browser-true-black-narrow.png` | Quick Look / responsive | Browser Quick Look, True Black, narrow | Compact overlay behavior and secondary theme reference. | HISTORICAL_REFERENCE | `screenshots/post-ev11/15-quick-look/quick-look-browser-true-black-narrow.png` |
| 36 | `36-settings-appearance.png` | Settings | Appearance | Theme, Graphite/True Black tone, density and fonts. | HISTORICAL_REFERENCE | `screenshots/post-ev11/18-settings/settings-appearance-current.png` |
| 37 | `37-command-palette-context-aware.png` | Command Palette | Full context-aware list | Command grouping, shortcuts and Canvas actions. | HISTORICAL_REFERENCE | `screenshots/post-ev11/16-command-palette/command-palette-all-context-aware.png` |
| 38 | `38-command-palette-search.png` | Search | Search focused | Search affordance and filtered command flow. | HISTORICAL_REFERENCE | `screenshots/post-ev11/16-command-palette/command-palette-search-focus.png` |
| 39 | `39-workspace-layout-restore-controls.png` | Workspace continuity | Saved layout | Apply/update/rename/delete controls; layout restores presentation only. | HISTORICAL_REFERENCE | `screenshots/post-ev11/17-layouts-favorites/layouts-saved-apply-update-rename-delete.png` |
| 40 | `40-responsive-narrow-layout.png` | Responsive layout | Narrow shell/panel | Sidebar rail, Canvas and Inspector pressure at reduced width. | HISTORICAL_REFERENCE | `screenshots/post-ev11/20-states-edge-cases/narrow-current-shell-panel-layout.png` |
| 41 | `41-canvas-pure-light.png` | Theme | Pure Light Canvas | Secondary theme comparison without repeating all surfaces. | HISTORICAL_REFERENCE | `screenshots/post-ev11/02-canvas/canvas-light-populated.png` |
| 42 | `42-canvas-true-black.png` | Theme | True Black Canvas | Secondary theme comparison and node contrast. | HISTORICAL_REFERENCE | `screenshots/post-ev11/02-canvas/canvas-true-black-populated.png` |
| 43 | `43-permission-center-graphite-normal.png` | Permission Center | Normal width | Request identity, Allow/Deny, remembered decision and policy hierarchy. | CURRENT_DETERMINISTIC_RENDERER_CAPTURE | `docs/evidence/ev12/final-certification/ux-closure-001-repair/deterministic-renderer-2026-09-23T17-55-41.652Z/graphite-normal.png`; structural evidence, not native-theme proof. |
| 44 | `44-permission-center-graphite-720.png` | Permission Center | 720 px width | Threshold-width layout after EV12-UX-CLOSURE-001. | CURRENT_DETERMINISTIC_RENDERER_CAPTURE | `docs/evidence/ev12/final-certification/ux-closure-001-repair/deterministic-renderer-2026-09-23T17-55-41.652Z/graphite-720.png` |
| 45 | `45-permission-center-graphite-below-720.png` | Permission Center | Below 720 px | Narrow action/policy wrapping after the repair. | CURRENT_DETERMINISTIC_RENDERER_CAPTURE | `docs/evidence/ev12/final-certification/ux-closure-001-repair/deterministic-renderer-2026-09-23T17-55-41.652Z/graphite-below-720.png` |

## Important absences

- `CURRENT_NATIVE_CAPTURE`: unavailable because the known native startup path remains blocked before renderer creation; no retry was made.
- Provider model dropdown/catalog: the implemented field is free-text and no preserved screenshot shows the Codex/Claude/Gemini executor dropdown open.
- Authenticated Codex, Claude Code or Gemini CLI execution: unproven; no external-provider run was authorized.
- Dedicated running structured-Run view: absent; running state is distributed across Note status, process surfaces and notifications.
- Dedicated RunResult detail: absent; only summaries are visible.
- Direct Run → Diff, Run → Files or Run → Conversation action: absent in the inspected UI.
- Run-scoped changed-files/diff view: absent; Files Focus shows workspace/Git state generally.
- Activity populated view: not included because the available capture showed an accidental loading state, contrary to the capture-quality requirement.

