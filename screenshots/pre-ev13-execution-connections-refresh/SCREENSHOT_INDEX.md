# PRE-EV13 Execution + Connections Screenshot Index

Captured on 2026-09-28 from the current compiled renderer with `apps/desktop/scripts/capture-pre-ev13-execution-connections.mjs`.

Provenance: deterministic local browser fixture over `apps/desktop/dist`; IPC contracts are local fakes; no Electron native launch, provider/CLI process, network provider, benchmark, or user profile was used. These images prove renderer presentation and browser-level interaction only. They do not qualify native Electron runtime stability or real provider execution.

| File | State | What it demonstrates |
| --- | --- | --- |
| [01-realistic-canvas-graphite.png](01-realistic-canvas-graphite.png) | Canvas baseline | Current Graphite Canvas with Conversation, normal Project Shell, Note, Files, and a persisted connection. |
| [02-command-palette-execute-with.png](02-command-palette-execute-with.png) | Global entry | Discoverable `Execute with...` command in the existing Command Palette. |
| [03-executor-profile-model-context.png](03-executor-profile-model-context.png) | Launcher | Executor, authoritative profile, model, scope, permission mode, instruction, and context source before preview. |
| [04-run-preview-before-dispatch.png](04-run-preview-before-dispatch.png) | Frozen preview | Executor/profile/model plus deterministic context counts, source types, and workspace scope before Run. |
| [05-run-running-open-terminal.png](05-run-running-open-terminal.png) | Active Run | Distinct structured Run workspace, canonical `RUNNING`, elapsed duration, context, log, Terminal relationship, and Stop. |
| [06-run-success-result-actions.png](06-run-success-result-actions.png) | Completed Run | Canonical completion result, changed files, exit code, and capability-gated actions. |
| [06b-run-failed-result.png](06b-run-failed-result.png) | Failed Run | Canonical `FAILED` surface with deterministic result information and exit code 1. |
| [07-run-deterministic-diff.png](07-run-deterministic-diff.png) | Result artifact | Bounded deterministic diff displayed inside the Run workspace. |
| [08-note-execute-entry.png](08-note-execute-entry.png) | Note entry | Saved Note remains executable and exposes the new general `Execute with...` action. |
| [08b-handoff-execute-entry.png](08b-handoff-execute-entry.png) | Handoff entry | READY historical Handoff exposes `Execute with...` without dispatching or redesigning Conversation. |
| [09-connection-handles-selected.png](09-connection-handles-selected.png) | Discoverability | Edit-mode selected node, restrained visible handles, and existing Inspector architecture. |
| [10-connection-drag-magnetic-target.png](10-connection-drag-magnetic-target.png) | Acquisition | Real renderer pointer drag, compatible-target emphasis, snapped preview, and `Release to connect` feedback. |
| [11-successful-connection.png](11-successful-connection.png) | Connected | Persisted-looking completed connection with no ghost preview or stale target highlight. |

Count: 13 PNG files. Maximum allowed: 30.
