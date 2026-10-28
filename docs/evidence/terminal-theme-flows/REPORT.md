# Terminal themes, notebook notes and agent-aware flows

2026-10-14. Implemented locally; human visual review remains open.

## Behavior

- Agent and Shell terminals inherit the active Nodus palette: white in Light, gray in Graphite, black in True Black. Canvas and Focus mode use the same palette. Agent identity, monospaced text and prompt markers remain; xterm updates its text and cursor colors when appearance changes.
- Canvas notes have notebook ruling in read and edit modes with matching line height. Saved content, plain text rendering and existing version/draft protection are preserved.
- Newly applied execution steps create a persistent Agent setup block on the existing TERMINAL primitive. Choose Codex or Claude Code and an execution profile in that block. Configuration retains the step title, Path identity and connections; it does not send a task or start a Shell.
- The web-app Build flow now includes an implementation agent step. Planning and research compositions remain appropriate to their purpose. There are still 25 built-in compositions and six primitives.
- Flow layout, persisted sizes and Builder preview share geometry. Agent/Conversation sizes are 720×560; notes are 400×300. The preview includes an agent icon.
- Saving or duplicating a flow preserves the Agent role as the existing execution Recipe and creates fresh unconfigured steps. Session identifiers, task drafts and live execution state are not copied. Existing stored Paths and their sessions are not automatically migrated.
- Agent Focus mode identifies the executor and avoids Shell-only status/actions. The console fills its available content area.

## Validation

68 related tests passed, zero failed: composition geometry, every built-in flow, real SQLite Apply/restart, duplicate protection, binding authority, retained step title, IPC, spatial navigation and localization. Isolated domain/core/Electron/renderer typecheck/build and final renderer build passed. Lint and Git diff check passed; all 498 frozen EV14 files retain their hashes. No dependency or manifest change.

Packaged Electron validation used a synthetic local profile: apply a flow; configure Codex inside its execution step; retain title, Path and connections; save/copy the flow without copying its session; edit/read ruled note; render a real idle Shell viewport; verify terminal colors in all three themes; preserve the unsent task through appearance reloads, normal close and cold restart. Final Focus geometry and Shell chrome colors were checked in all three themes. No CLI task, model inference or paid API request was dispatched.

## Visual evidence

![White agent terminal](agent-light.png)

![Graphite agent terminal](agent-graphite.png)

![Black agent terminal](agent-true-black.png)

![Notebook note](notebook-light.png)

## Delivery

Local source and an isolated review package are prepared. No new commit or push was made. Human-created notes, agents and project data remain in the normal app profile.
