# Current concept map

| Current term | Exact current meaning | Evidence |
| --- | --- | --- |
| CONVERSATION | Local project Conversation node combining saved user-message Sources, provenance-linked Run cards, deterministic Result Sources and an optional separate provider browser surface. | E01/E02/E06/E09/E10/E17/E23 |
| TERMINAL | Project-owned free Shell surface, xterm renderer plus scoped IPC to a main/core-owned PTY; one live session per node. | E01/E15/E16/E21 |
| PTY | Live native pseudoterminal owned by ProcessManager; UUID identity, stdin/output/resize/kill, logs and bounded scrollback; metadata persists, OS process does not restart. | E01/E15/E16/E21 |
| SHELL | Platform shell command interpreter (cmd.exe here); free interactive Terminal and structured Run share ShellAdapter/ProcessManager but structured Runs create their own session. | E01/E15/E16/E21 |
| EXECUTOR | Registered adapter selected through a versioned Execution Profile and reviewed immutable snapshot; owns execution mechanics for a Run. | E01/E02/E06/E09/E10/E17/E23 |
| CODEX_INTEGRATION | Noninteractive official codex exec --json child process; piped output, no input continuation in the live child; official thread UUID persisted and guarded resume starts a new child. | E01/E02/E06/E09/E10/E17/E23 |
| CLAUDE_CODE_INTEGRATION | Implemented noninteractive --print stream-json adapter with model/effort configuration; no official resume; CLI not found on current PATH, no live qualification. | E13/E14 |
| RUN | One adapter execution lifecycle with Handoff provenance, terminal metadata relation, immutable profile snapshot and local context/log/result/diff artifacts. | E01/E02/E06/E09/E10/E17/E23 |
| RESULT | Durable structured operational outcome with status, exit, elapsed time, changed files, artifact references and nullable tests; no narrative field. | E01/E02/E06/E09/E10/E17/E23 |
| HANDOFF | Durable instruction and deterministic context snapshot with provenance, hashes and DRAFT/READY/SENT/FAILED lifecycle; preparation does not dispatch. | E01/E02/E06/E09/E10/E17/E23 |
| AGENT_SESSION | NOT_IMPLEMENTED as independently owned interactive agent lifecycle/entity. PARTIAL continuity primitives exist through Codex vendorSession on Run. WorkSession is navigation/drafts, not an agent process. | E01/E02/E06/E09/E10/E17/E23 |

Process sessionId (codex-PID), terminal metadata UUID, official vendor thread UUID, WorkSession UUID and Conversation node UUID are distinct. Only the vendor UUID supports official Codex history resume; none implies a continuously live process after a completed Run.
