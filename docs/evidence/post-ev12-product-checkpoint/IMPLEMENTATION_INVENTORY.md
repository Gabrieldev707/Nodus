# Post-EV12 Implementation Inventory

Classification is conservative: `IMPLEMENTED AND VISIBLE`, `IMPLEMENTED BUT NOT USER-FACING`, `PARTIAL`, `NOT IMPLEMENTED`, or `UNPROVEN`.

| Feature | Implemented | Visible to user | Current entry point | Current UX | Evidence | Notes |
|---|---|---|---|---|---|---|
| Conversation | Yes | Yes | Conversation node / Focus | `IMPLEMENTED AND VISIBLE` provider-neutral explicit capture | S03-S05; `NodeVisualSurface.tsx` | Mixture of conversation transcript preview, configuration form and handoff controller; not a provider chat client. |
| Terminal | Yes | Yes | Terminal node / Focus | `IMPLEMENTED AND VISIBLE` project shell | S06-S08; `NodeVisualSurface.tsx` | Opening it does not ask for an AI executor. |
| Execution Profiles | Yes | Yes | Saved Note → Inspector → Execution → Edit profile | `IMPLEMENTED AND VISIBLE` but deeply nested | S11-S14; `ContextInspector.tsx` | Versioned profile snapshot is frozen into each Run. |
| Executor selection | Yes | Yes | Profile editor | `IMPLEMENTED AND VISIBLE` | S11-S12; adapter catalog | Shell, Codex, Claude Code and Gemini CLI are profile choices, not Terminal launch modes. |
| Model selection | Yes | Yes, conditional | Profile editor for adapters supporting model selection | `PARTIAL` | `ContextInspector.tsx`; adapter capability definitions | Free-text provider model id; no visible discovered model list. |
| Codex | Yes | Profile-level only | Executor dropdown | `PARTIAL` | adapter catalog/current source | Adapter and capability UI exist; current authenticated execution is unproven. |
| Claude Code | Yes | Profile-level only | Executor dropdown | `PARTIAL` | adapter catalog/current source | Adapter and capability UI exist; current authenticated execution is unproven. |
| Gemini CLI | Yes | Profile-level only | Executor dropdown | `PARTIAL` | adapter catalog/current source | Adapter and capability UI exist; current authenticated execution is unproven. |
| Executable Notes | Yes | Yes | Note Inspector | `IMPLEMENTED AND VISIBLE` | S09-S15; EV8 accepted capture | Run/Skip/Restore and Manual/On success are present. |
| Handoff | Yes | Yes | Node Inspector / Conversation Focus / execution preview | `IMPLEMENTED AND VISIBLE` | S16-S17; `ContextHandoff.tsx` | Generic Handoff creates a local immutable snapshot and explicitly does not execute. |
| Run | Yes | Yes, distributed | Confirm execution on an executable Note | `IMPLEMENTED AND VISIBLE` | S13-S15, S18-S22; application service | Lifecycle is visible through checklist, notifications, environment and logs rather than one run screen. |
| RunResult | Yes | Summary only | Environment recent runs / notifications / Usage | `PARTIAL` | S18-S22; `RunService`; `EnvironmentPanel.tsx` | Persisted result has exit code, duration, changed files and diff metadata; no dedicated detail view found. |
| Files | Yes | Yes | Files node / Focus / Quick Look | `IMPLEMENTED AND VISIBLE` | S23-S24 | Workspace tree and status exist. |
| Diff integration | Yes below UI | No result-scoped view found | Terminal Changes tab / persisted RunResult | `IMPLEMENTED BUT NOT USER-FACING` | current source inspection | No verified RunResult → exact diff/changed-files action. |
| Diagram | Yes | Yes | Diagram node / Focus | `IMPLEMENTED AND VISIBLE` | S25 | Current source retains editor/focus implementation. |
| Browser | Yes | Yes | Browser node / Focus / Quick Look | `IMPLEMENTED AND VISIBLE` | S26 | Isolated Chromium, read-page observation and Add as Source are visible. |
| Environment | Yes | Yes | header environment action | `IMPLEMENTED AND VISIBLE` | S18-S20 | Overview, Processes and Activity tabs. |
| Background Processes | Yes | Yes | Environment → Processes | `IMPLEMENTED AND VISIBLE` | S19 | Project-owned process scope and logs are explicit. |
| Activity | Yes | Yes | Environment → Activity | `IMPLEMENTED AND VISIBLE`, current native rendering unproven | S20 and source | One historical capture caught loading; accepted EV9 implementation and source establish the surface. |
| Usage | Yes | Yes | Sidebar → Usage | `IMPLEMENTED AND VISIBLE` | S21-S22 | Local measurements; explicitly not provider billing/quality. |
| Permission Center | Yes | Yes | permission prompt / policy center | `IMPLEMENTED AND VISIBLE` structurally | S28-S30 | Current deterministic EV12 evidence validates repaired structure; current native theme rendering is unproven. |
| Notification Center | Yes | Yes | header bell / Sidebar | `IMPLEMENTED AND VISIBLE` | S27 | Shows start/completion/blocked/failure events and navigation actions. |
| Settings | Yes | Yes | Sidebar → Settings | `IMPLEMENTED AND VISIBLE` | S31 | Appearance/density/fonts; no separate execution settings page found. |
| Command Palette | Yes | Yes | Commands / search | `IMPLEMENTED AND VISIBLE` | S32 | Context-aware navigation and canvas actions. |
| Quick Look | Yes | Yes | selected node toolbar | `IMPLEMENTED AND VISIBLE` | S33 | Node preview without leaving Canvas. |

## Current source anchors

- `apps/desktop/src/canvas/NodeVisualSurface.tsx`: node and Focus surfaces, including Terminal/Conversation truth boundaries.
- `apps/desktop/src/context/ContextInspector.tsx`: Note execution, profiles, adapter/model options and execution preview.
- `apps/desktop/src/context/ContextHandoff.tsx`: local Handoff preview, confirmation and immutable history.
- `apps/desktop/src/environment/EnvironmentPanel.tsx`: recent Run summaries and source-Note navigation.
- `packages/core/src/application.ts`: permission, immutable execution snapshot, Handoff creation, adapter dispatch and lifecycle publication.
- `packages/orchestration/src/run-service.ts`: persisted RunResult fields.
