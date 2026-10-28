# Current system truth

The audit is PARTIAL, not a full UX qualification. Evidence index separates implementation proof, core runtime, external process samples and blocked native observation. The most material proven workflow mismatch is missing narrative in Result; the most material consumption gap is CLI tokens absent from Usage. [F02/F03]

## PROVEN

| Truth | Current definition |
| --- | --- |
| CONVERSATION | Local project Conversation node combining saved user-message Sources, provenance-linked Run cards, deterministic Result Sources and an optional separate provider browser surface. |
| TERMINAL | Project-owned free Shell surface, xterm renderer plus scoped IPC to a main/core-owned PTY; one live session per node. |
| PTY | Live native pseudoterminal owned by ProcessManager; UUID identity, stdin/output/resize/kill, logs and bounded scrollback; metadata persists, OS process does not restart. |
| SHELL | Platform shell command interpreter (cmd.exe here); free interactive Terminal and structured Run share ShellAdapter/ProcessManager but structured Runs create their own session. |
| EXECUTOR | Registered adapter selected through a versioned Execution Profile and reviewed immutable snapshot; owns execution mechanics for a Run. |
| CODEX_INTEGRATION | Noninteractive official codex exec --json child process; piped output, no input continuation in the live child; official thread UUID persisted and guarded resume starts a new child. |
| CLAUDE_CODE_INTEGRATION | Implemented noninteractive --print stream-json adapter with model/effort configuration; no official resume; CLI not found on current PATH, no live qualification. |
| RUN | One adapter execution lifecycle with Handoff provenance, terminal metadata relation, immutable profile snapshot and local context/log/result/diff artifacts. |
| RESULT | Durable structured operational outcome with status, exit, elapsed time, changed files, artifact references and nullable tests; no narrative field. |
| HANDOFF | Durable instruction and deterministic context snapshot with provenance, hashes and DRAFT/READY/SENT/FAILED lifecycle; preparation does not dispatch. |

Normal Send, Handoff preparation and Result formatting are local. Three actual Shell cycles and one real Codex task completed. Official Codex UUID persisted. Four Runs/four Results/five Sources survived clean core restart without duplicate import. Embedded SQLite owns durable state. [R01]

## PARTIAL

Official resume is code-backed, not live-retested. PTY navigation ownership is code-backed; headed navigation unavailable. Direct-core process closure and fresh packaged idle resources are measured; they do not replace required per-surface Electron RAM/restart/listener tests. Context estimates are deterministic, not billed model-token totals.

## CONFUSING

See prominent [confusions](CONFUSIONS_AND_CONTRADICTIONS.md): local Send/provider surface, Result/log narrative, Run/vendor thread/WorkSession, TerminalSession/non-PTY child, available/included context and two prepared snapshots per cycle.

## CONTRADICTIONS

No three-way code/UI/runtime contradiction confirmed. Current screenshot/UI observation is blocked; absence of confirmed contradiction is not proof the UI agrees with runtime.

## NOT_TESTED

Actual clicks/visual fatigue/zero-knowledge user test, headed three-cycle dogfood, active/paused/stopped Electron restart, 200-message renderer performance, effective model/effort, CLI billing route/internal request count, synchronized Codex RAM/tree, browser/focus memory release, runtime listener multiplicity and post-close Electron fifteen-minute idle.

## NOT_IMPLEMENTED

Independent interactive AgentSession; live multi-turn stdin in Codex/Claude Run path; Claude official resume; automatic remote Conversation message sync/UUID/export; narrative Result field/automatic narrative import; CLI billing-token ingestion or per-project monetary budget. Existing durable Codex vendor identity is explicitly preserved in this assessment.

## BLOCKED_BY_CONFIG / ENVIRONMENT

Claude CLI not found; native UI tooling repeatedly failed during Windows sandbox initialization. Direct-core node-pty helper closure emitted AttachConsole diagnostics, while safe commands and bounded shell PID release were observed. No model authentication/quota blocker was encountered for the one tiny Codex task.
