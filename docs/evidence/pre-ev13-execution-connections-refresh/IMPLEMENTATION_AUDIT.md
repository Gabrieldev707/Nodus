# Implementation Audit

## Scope

The implementation is limited to the two approved PRE-EV13 deltas: structured AI CLI Runs and Canvas connection creation. EV13 and EV14 were not started. EV12 evidence and classifications were not modified.

## Execution architecture

- `StructuredRunService` composes existing Execution Profiles, adapter availability, immutable Handoff/saved Note context, `RunService`, PTY sessions, permissions, `RunResult`, and repositories.
- There is one canonical Run lifecycle. The renderer presents its existing states; it does not remap or duplicate them.
- Terminal creation remains a direct normal shell path. Shell is deliberately excluded from `Execute with...`.
- Only available implemented `codex`, `claude`, and `gemini` profiles appear. Availability and profile version are rechecked before start.
- Preview freezes executor, profile version, model, context summary, and workspace scope before dispatch.
- Run workspace actions are emitted only when the backend proves the capability: diff, files, log, Terminal, deterministic Conversation result, and Stop.
- Result text uses existing persisted/deterministic data. No generated summary or fake provider chat was added.

## Entry points

- Command Palette provides the project-level `Execute with...` entry.
- Saved Note content provides an entry only when editor bytes exactly match the persisted Note.
- READY Handoffs provide an entry using the immutable Handoff identity.
- Existing Executable Note and Handoff capture flows remain intact.

## Connection architecture

- Target acquisition is a pure screen-space function with a 64 px radius, nearest-distance ordering, stable ID tie-break, zoom/pan transforms, and canonical compatibility checks.
- Handles remain visually restrained while CSS expands their pointer hit area.
- Raw handle release on empty Canvas cancels. Explicit Connect mode retains the existing create-destination dialog.
- Escape, pointer cancellation, mode changes, successful saves, and persistence failures clear source, target, drag, mode, and preview state.
- Deletion is project-owned and validated from renderer IPC through service and SQLite repository.
- Canvas history now owns graph snapshots (structure and connections). Undo/redo reconciles connection creation/deletion with persistence and replaces recreated IDs with authoritative IDs.
- Reconnect remains `NOT SUPPORTED`; no speculative reconnect implementation was added.

## Changed surfaces

- Domain/event/persistence: delete-connection schema, deletion event, repository removal.
- Orchestration/Core: structured Run facade and connection deletion.
- Electron: narrow execution and connection IPC/preload methods with strict validation.
- Renderer: launcher, Run workspace, Note/Handoff entries, deterministic gesture, connection deletion, and graph history.
- Evidence: deterministic browser capture harness, 13 screenshots, validation, and audits.

## Boundary result

No second Run state machine, PTY manager, provider API, internal LLM, Conversation redesign, Section architecture, EV13 work, or EV14 work was introduced.
