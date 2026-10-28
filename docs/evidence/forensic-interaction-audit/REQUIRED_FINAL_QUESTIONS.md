# Required final questions

| # | Question | Classification | Answer | Evidence |
| --- | --- | --- | --- | --- |
| 1 | What is Conversation today? | PROVEN | Local project Conversation node combining saved user-message Sources, provenance-linked Run cards, deterministic Result Sources and an optional separate provider browser surface. | E01/E02 |
| 2 | Does normal Send call an LLM today? | PROVEN | No. It creates an unselected local Source; no provider request on this path. | E01/E12/R01 |
| 3 | What context is sent? | PROVEN | None to a model on Send. Explicit execution gets an excerpt plus explicitly chosen Sources; Project execution has a different global selected-Source path. | E02/E12 |
| 4 | How does context grow? | PARTIAL | With explicit selections and text size, not implicit Conversation message count; vendor resume history can grow outside local metrics. | E03/E09/R01 |
| 5 | How many model calls can one action trigger? | UNKNOWN | Zero for local Send/prepare/Result. One AI CLI launch can make unknown internal model calls. Remote Builder codes one completion after catalog GET. | E09/E28 |
| 6 | Is Result interpreted by another LLM? | PROVEN | No; deterministic formatter. | E02/E10 |
| 7 | What is Terminal today? | PROVEN | Project-owned free Shell surface, xterm renderer plus scoped IPC to a main/core-owned PTY; one live session per node. | E01/E15/E16 |
| 8 | Is Terminal a completely free shell? | PARTIAL | Input is arbitrary shell bytes without Handoff/Source selection, bounded by project start/ownership/capacity permissions. Core echo works; full headed command-freedom journey untested. | E15/E16/R01 |
| 9 | What is PTY today? | PROVEN | Live native pseudoterminal owned by ProcessManager; UUID identity, stdin/output/resize/kill, logs and bounded scrollback; metadata persists, OS process does not restart. | E16 |
| 10 | When does PTY spawn? | PROVEN | Explicit free Terminal Start or structured Shell Run session creation; not on normal Send or Codex batch spawn. | E02/E16 |
| 11 | Does PTY survive navigation? | PARTIAL | Core owns it independently and renderer unmount detaches; actual headed navigation not tested. | E01/E16/R04 |
| 12 | Does PTY survive restart? | PROVEN | Live process no. Metadata and bounded stopped transcript can persist. | E02/E20/R01 |
| 13 | What is Codex today? | PROVEN | Noninteractive official codex exec --json child process; piped output, no input continuation in the live child; official thread UUID persisted and guarded resume starts a new child. | E09/R01 |
| 14 | Is Codex interactive or one-shot? | PROVEN | One noninteractive exec invocation per Run, optionally official resume; no live stdin multi-turn surface. | E09 |
| 15 | Can user continue the same Codex session? | PARTIAL | Code supports guarded official thread resume via previous Run ID/new process. This audit did not spend a second live continuation call. | E07/E11 |
| 16 | Does Codex have durable session identity? | PROVEN | Yes, official UUID emitted by CLI and stored in Run metadata; observed in the real task. | E09/E10/R01 |
| 17 | What is Claude Code support today? | BLOCKED_BY_CONFIG | Implemented noninteractive --print stream-json adapter with model/effort configuration; no official resume; CLI not found on current PATH, no live qualification. | E13/E14 |
| 18 | Does Nodus have Agent Session abstraction? | PARTIAL | No independent interactive agent entity/lifecycle. Partial durable Codex continuity primitives exist on Runs. | E09/E11/E17 |
| 19 | What is Run? | PROVEN | One adapter execution lifecycle with Handoff provenance, terminal metadata relation, immutable profile snapshot and local context/log/result/diff artifacts. | E10/E23 |
| 20 | What is Result? | PROVEN | Durable structured operational outcome with status, exit, elapsed time, changed files, artifact references and nullable tests; no narrative field. | E10/E23 |
| 21 | Where does agent natural-language output live? | PROVEN | In raw Run terminal.log/artifact, not imported operational Result Source. | E10/R01 |
| 22 | What is lost between agent output and Result? | PROVEN | Narrative answer, raw tool output, usage events, detailed tool chronology; structured Result retains operational fields/artifact references. | E10/E23/R01 |
| 23 | How many steps from Conversation request to execution? | NOT_TESTED | Actual counts unmeasured. From saved message, code requires Message Prepare → composer Prepare → Prepare Handoff → Preview → Run, plus optional executor selection/permission. | E01/E07/E36/R04 |
| 24 | Which steps are security-required? | PROVEN | Explicit transfer review, immutable snapshot/profile verification and scoped process/integration permission; inner CLI security remains separate. | E06/E19/E36 |
| 25 | Which steps are UX artifacts? | PARTIAL | Repeated text preparation, manually keyed continuation ID and launcher reinitialization are source-derived candidates; necessity of each click is not dogfooded. | F06/F09/F10 |
| 26 | How many steps project to free shell? | NOT_TESTED | With existing node, choose/focus Terminal then Start plus permission if prompted; not measured clicks. Node creation adds procedures. | E01/E18/R04 |
| 27 | How many steps Result to next execution? | NOT_TESTED | Code minimum from open composer: optional Use Result, type instruction, Prepare → Prepare Handoff → Preview → Run plus conditional permission. | E01/E07/E36/R04 |
| 28 | Where does copy/paste remain? | PROVEN | Provider website selection into local composer; full narrative from Run log into explicitly selected Source/excerpt; previous Run ID for official resume. Internal Handoff/Result metadata transfer needs no external clipboard. | COPY_PASTE_MAP.md |
| 29 | Which user choices are unnecessarily repeated? | PARTIAL | Launcher recreates executor/profile choice and continuation ID; context picker has separate local selection. Unnecessary measured repetition not established. | E07/E36 |
| 30 | What runs in background idle? | PARTIAL | Fresh packaged main/renderer/GPU/utility observed; surface polls/subscriptions/SQLite depend on mounted views. No automatic model loop found. | R02/E01/E30 |
| 31 | What is startup RAM? | PROVEN | Early 6.1s sample 66584576 bytes / 1 process; settled 36.9s sample 378523648 bytes / 4 processes. Aggregate working sets are approximate/shared. | R02 |
| 32 | What is RAM with one PTY? | PARTIAL | Direct Node-hosted core total 278257664 bytes / 4 processes; Electron one-PTY state NOT_TESTED. | R03 |
| 33 | What is RAM with five PTYs? | PARTIAL | Direct Node-hosted core total 383115264 bytes / 12 processes; Electron five-PTY state NOT_TESTED. | R03 |
| 34 | What is RAM during Codex? | NOT_TESTED | No synchronized memory sample captured during the one real Run. | R01/R04 |
| 35 | Do resources release after close? | PARTIAL | Direct core returned to baseline host/console process shape and no created shell PIDs; Browser/Focus/project transitions untested. | R03 |
| 36 | Are there process leaks? | PARTIAL | No surviving ten created shell PIDs in bounded check; general product leak freedom unproven. ConPTY helper errors not attributed to product. | R03/R04 |
| 37 | Are there watcher/listener leaks? | NOT_TESTED | Cleanup exists in code, with stream/map-retention risks; no repeated headed navigation/count instrumentation. | E01/E15/E16/F14/F15 |
| 38 | What actions can cost money? | PARTIAL | Explicit AI CLI execution according to existing CLI auth/provider route, manual provider website actions or arbitrary Shell network commands. Remote Builder rejects non-free model pricing by current code. | E09/E13/E21/E28 |
| 39 | Which calls are API-billed vs CLI/subscription? | UNKNOWN | CLI auth route not inspected. Remote Builder uses an API with enforced free pricing; normal local actions do not make model calls. Subscription billing cannot be inferred from CLI availability. | E09/E28/R01 |
| 40 | Can one click cause multiple paid calls? | UNKNOWN | One CLI dispatch can cause several inference/tool steps internally; Nodus lacks per-request monetary telemetry. | F19 |
| 41 | Does Usage capture reality? | PARTIAL | Durable operational counts/context estimates yes; observed CLI tokens and billing route/cost no. | E30/E31/R01 |
| 42 | Can Nodus prove per-cycle consumption? | PARTIAL | Not completely. Snapshot/duration/Run counts available, raw CLI usage may exist but is not reconciled in Usage. | R01/F03 |
| 43 | Biggest Conversation usability failure? | PARTIAL | High-confidence structural obstacle: completed agent narrative is not a conversation answer/selected Result context. Visual fatigue ranking not tested. | F02/R04 |
| 44 | Biggest Terminal usability failure? | NOT_TESTED | Current visual problem cannot be ranked; source gap is that free Shell and CLI executor sessions are separate, with no direct agent-session launcher. | F08/E01/R04 |
| 45 | Biggest executor usability failure? | PARTIAL | Narrative/result discontinuity plus uncertain consumption; repeated review and continuation-ID cost need headed confirmation. | F02/F03/F09 |
| 46 | What terminology causes confusion? | CONFUSING | TerminalSession vs PTY vs CLI process; Run vs vendor thread vs WorkSession; available context vs included context; provider association vs provider-backed conversation. | F01/F08/F09/F12/F17 |
| 47 | Strongest capability poorly exposed? | PARTIAL | Explicit provenance/context snapshots and guarded official Codex resume exist; discoverability of advanced previous-Run-ID input not runtime-qualified. | E04/E07/E11 |
| 48 | Which UI suggests absent capability? | PARTIAL | Provider association can suggest provider chat; schema input/suspended states can suggest capability beyond adapters. Local-status/unavailable labels mitigate; no current screenshot contradiction proven. | F01/F16/F17 |
| 49 | Which architecture exists but UI hides? | PARTIAL | Official vendor thread identity, origin-chain reconciliation and immutable snapshot provenance are behind advanced/detail controls; hiding/discoverability not measured. | E02/E07/E11 |
| 50 | What are ten highest-confidence truths? | PROVEN | 1 local Send; 2 explicit snapshot compilation; 3 free Shell PTY; 4 Codex non-PTY batch process; 5 durable official UUID; 6 no independent interactive AgentSession; 7 one Run per invocation; 8 metadata Result loses narrative; 9 embedded SQLite; 10 Usage lacks CLI billing-token ingestion. | E01/E02/E03/E09/E10/E16/E17/E23/E25/E30/R01 |
