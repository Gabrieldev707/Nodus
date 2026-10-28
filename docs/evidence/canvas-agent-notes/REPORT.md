# Canvas agents, notes and terminal appearance

Date: 2026-10-14. Implemented locally and qualified in the packaged Electron application using a synthetic profile. Human visual review remains open.

## Product behavior

- The bottom creation dock includes Agent, Conversation, Terminal, Note, Diagram, Files, Browser and Start Builder, with icons. Builder is part of the same responsive dock rather than an overlapping floating action.
- Agent opens a picker for Codex, Claude Code or API. A CLI choice binds an existing managed AgentSession to a TERMINAL node and renders its task, context, permissions and timeline inside the Canvas. No process or task is dispatched by creation. Installed executable availability is checked. Existing managed sessions and ordinary Shell terminals remain available.
- CLI agent content has a dark console background, monospaced text and prompt markers. This is the managed CLI task interface, not an interactive CLI TUI.
- API requires a previously configured protected key and model. It creates a native Conversation node; autonomous API tool execution is not implemented. This distinction is shown in the picker.
- Notes display their text even when not selected and support direct editing on the Canvas. Drafts, autosave, version checks and normal-close checkpoints preserve text. An unhydrated surface cannot replace a persisted draft with an empty draft. The editable limit matches the existing 100000-character session draft schema.
- New sizes: Agent and Conversation 720×560, Shell 680×460, Note 400×300. Existing stored geometry is preserved. New blocks are positioned clear of the upper controls and lower dock.

## Validation

Renderer typecheck and isolated production build passed. Lint passed; Git diff check passed. All 498 EV14 frozen files retain their expected SHA-256 hashes. No dependency or manifest change was made.

Full regression: 836 passed, 1 timed out, 3 pending, 840 total. The existing Source test timed out at 5000ms and its six-test file then passed in isolation with unchanged assertions and timeout. After that retest, 837 unique tests pass. The initial timeout and SQLite cleanup contention are retained as local diagnostic evidence rather than reported as a clean single full-suite run. Eight tests added in this pass cover scope/type rejection, duplicate binding, configuration requirements and bounded session flushing.

Packaged UI: Note and Shell default sizes; direct note editing; note visibility after selection changes and viewport culling; scoped Codex binding; unsent draft; API creation with a fake fixture-only key; zero model requests; Builder opening and hit testing at 1320/980/720px; normal close and cold restart all passed. Terminal content fills the node. Light, graphite and true-black preferences were loaded and rendered. Builder is reachable beside the docked Inspector; at narrow widths the existing modal Inspector must be closed before Canvas controls can be used.

## Limits

The requested ordinary ChatGPT-site allowance remains unresolved. Current Sign in with ChatGPT inference shares the Work/Codex allowance. These Canvas changes do not alter billing, provide a free-chat route or implement a new Nodus account backend. No live model task or paid API call was executed for this pass.

The patch is local, with no new commit or push. Existing work and the EV14 freeze are preserved; EV16 is not started.

## Sanitized visual evidence

![CLI agent inside Canvas](canvas-agent-inline.png)

![Readable note and persistent Canvas blocks](canvas-overview.png)

![Responsive creation dock](canvas-dock-720.png)

![Graphite theme](canvas-theme-graphite.png)
