# Terminal and Agent Session product model

Baseline: 81b5cc382b1952a5c5763f04ac0deff939287e31, branch codex/nodus-brand-integration.

The project header opens Terminal. Its local session list contains independent free Shells and durable Codex/Claude identities. Creating these sessions adds no Canvas nodes. The six node primitives remain Conversation, Terminal, Files, Note, Diagram and Browser.

## Owners and lifetimes

| Object | Owner | Lifetime and effect |
|---|---|---|
| WorkSession | Existing navigation service | Canvas/editor continuity; independent of agent identity |
| Free Shell | Existing ProcessManager + TerminalSession | Explicit creation starts one real PTY in the project directory |
| AgentSession | Foundation service/repository | Durable identity/configuration; creation launches no executor or PTY |
| Run | Existing structured dispatch/RunService | One approved task, one invocation; Codex resume uses a new Run and process |
| AgentResponse | Immutable response repository | Official structured narrative; separate from raw output and operational Result |
| Result | Existing Result repository | Observed exit, changes, tests and artifact pointers; unknown facts stay unknown |
| Presentation/preferences | New 0014 metadata tables | Friendly title, draft, hide, selection and preferred profile; no permission grants |

Agent identity and execution configuration remain immutable across continuation. A profile edit that conflicts with the captured configuration requires a new session; it cannot silently change the resumed agent's scope.

## Shell freedom

The free Shell uses the existing available system-shell implementation. On this host that is Command Prompt through ComSpec. Its prompt reports the actual directory after cd; Details deliberately says Started in. Input, paste, resize, Ctrl+C, exit and child commands use the real PTY. Shell OS access follows the existing local process capability and user OS privileges; the agent contract is a separate boundary.

Only the visible Shell creates xterm. Closing a view or switching sessions detaches its renderer, retains the PTY and bounded output, and does not dispatch anything. Terminate Shell ends the process. Historical Shells offer Start new Shell; their stored PID is never used to resurrect or terminate another process.

The in-memory raw scrollback retains at most 10,000 lines and 1,048,576 UTF-16 units, without splitting a surrogate pair. The disk log retains the complete received output. Details can read its bounded tail. Output streams drain final queued bytes on exit and release their listeners. View subscription IDs prevent late cleanup from detaching a replacement view of the same Shell.

## Agent work

Creation persists an idle identity. The primary workspace shows its friendly name, requested model/effort, current state, actual response, task history and task input. Internal IDs, contract, hashes, raw output and full operational Result are behind Details. Text rendering escapes agent markup; no generated HTML or links execute.

Enter prepares a review; Shift+Enter adds a line. IME composition is guarded. Preparation includes the explicit task and checked Sources only, independent of global Source selections. The previous Result/response excerpt is opt-in and becomes an unselected, idempotent RUN_RESULT Source with a structural reference. Raw logs are never copied into the task.

Start sends the exact stored Handoff/contract through the existing permission gate, drift checks and reservation. One approved dispatch creates one invocation. The next task resolves the latest compatible Run and official vendor UUID internally. Codex live stdin is not implemented. Claude availability is shown truthfully; no installation or unsupported continuation is invented.

Hide and Close view retain identity, history and active work. Stop affects the active owned execution tree. Restart restores metadata/narratives and reconciles stale activity without starting a process. The existing continuity close gate flushes the latest agent draft before closing the application. Draft hydration reads the authoritative presentation record before enabling input, preventing stale list snapshots from overwriting it.

## Compatibility

0014 adds execution_presentation and execution_workspace_preferences without modifying existing AgentSessions, immutable Handoffs, Results, Sources or archive records. Legacy Terminal nodes retain their existing controls. A node-less CLI TerminalSession cannot be used as a free Shell: trusted main-frame IPC also requires the owned SHELL presentation record. No seventh Canvas primitive, agent-to-agent orchestrator or Conversation redesign was introduced.
