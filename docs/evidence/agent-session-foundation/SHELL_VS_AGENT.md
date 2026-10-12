# Shell versus Agent Session

| Concept | Free Shell | Agent Session |
|---|---|---|
| Purpose | Project-owned arbitrary command input | Reviewed task for an official CLI adapter |
| Durable identity | Existing Terminal node/session history | AgentSession independent of Runs and OS processes |
| Start boundary | Explicit Terminal Start | Explicit Handoff review, permission and Start |
| Transport | Real PTY, stdin/stdout/stderr | Codex/Claude noninteractive piped batch |
| Resize / Ctrl+C | Existing PTY controls retained | No xterm/live stdin API is fabricated |
| Idle process | A started shell can remain live until Stop | Session creation/view/restore creates no child or PTY |
| History | Terminal log and optional structured Shell Run | Multiple Run/Result/AgentResponse references |
| Continuation | User types in live shell | Codex official resume in a new Run/process |
| Narrative | Arbitrary terminal output | Structured assistant message events, separate raw log |
| Context | Independent of Handoff for free commands | Exact reviewed Handoff and ExecutionContract |
| Cost | No model implied | No model call on creation; explicit Run may call provider |

The existing Environment overview has a minimal New Session entry: Shell, Codex and Claude Code. Shell creates the existing Terminal primitive and opens it; PTY creation still requires explicit Start. Codex/Claude create local AgentSession metadata with an explicit existing profile or an identified CLI-default profile, then route Prepare through the existing execution review. No unrelated Note/Files/Conversation nodes are forced into agent session creation.

Legacy terminal_sessions rows for CLI process metadata remain for compatible Environment/Usage/control queries. They are not PTYs and are not the new logical AgentSession. Active agents have no interactive xterm input.
