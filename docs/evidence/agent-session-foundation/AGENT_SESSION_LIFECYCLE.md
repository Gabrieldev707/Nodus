# Agent Session lifecycle

AgentSession is a durable project/CLI/profile relationship, not a continuously running process. Initial types are CODEX and CLAUDE_CODE. Free Shell is independent; no SHELL_AGENT is invented.

States: IDLE, PREPARING, RUNNING, COMPLETED, INTERRUPTED, FAILED, UNAVAILABLE. WAITING_FOR_USER is deliberately absent because the current batch adapters do not expose live questions or stdin.

Create stores metadata only: no availability subprocess, model call, PTY, TerminalSession, or xterm. Listing, inspecting, switching and restoring session metadata are local. CLI availability is checked on explicit preparation; failure marks a selected idle session UNAVAILABLE. Default model/effort remain null when the CLI does not report them.

A reviewed Start reserves a compatible session synchronously after authorization. A reservation prevents parallel Runs and binds one Run to the session. PID ownership remains in the live adapter handle and Run service, never a restored SQLite PID. Finalization links the completed operational Result and response, updates verified vendor identity, clears active Run/reservation, and preserves history.

Codex continuation requires an explicit session or previous Run choice, the latest terminal Run, the same project/cwd/adapter/profile version/model/effort/sandbox/approval policy, a verified official UUID, and no competing continuation. It uses codex exec resume --json in a new OS process and new Run. No live stdin or continuously alive CLI chat is claimed.

A failed/interrupted attempt without any official vendor identity may receive a fresh explicitly reviewed instruction in the same logical session. It starts a new official thread and does not invent prior vendor history. Once a verified UUID exists, continuation must preserve it. Unsupported Claude resume requires a new logical session after a completed batch; structural Claude narrative parsing is fixture tested, live CLI execution remains unavailable.

Stop acts on a currently owned Run after the project permission gate. Windows batch termination stops the owned child tree using a live handle, rather than a stored PID. The native two-process transport fixture reached INTERRUPTED for Run, Result and AgentSession and left neither process alive. The fixture is an OS control test, not an additional provider call or a qualification of live Claude.

At clean restart, session/history/vendor/response links persist and no process is respawned. Dead reservations/active Runs reconcile to their durable Result status or INTERRUPTED. Legacy Runs/Results with null new fields remain readable. A completed response is actual structured output; interrupted/failed response text is labelled partial.

Closing inspection or changing views does not execute or summarize. Active execution remains an explicit managed Run until completion or Stop. Agent metadata UI imports no xterm; hidden renderer/xterm retention and physical headed interactions remain unqualified because the native automation tool failed to initialize.

Direct legacy GraphQL Codex dispatch fails closed and tells callers to prepare/review/start a contract. Agent checklist ON_SUCCESS is rejected: each agent item requires MANUAL review. Shell's existing explicit workflow is retained. Gemini remains outside this foundation's supported agent dispatch surface.

No automatic retry, agent-to-agent loop, new provider integration, Conversation redesign, final Terminal redesign, Cloud Terminal or EV16 work is included.
