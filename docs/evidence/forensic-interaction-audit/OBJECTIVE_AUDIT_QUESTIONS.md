# Objective audit question bank

302 curated questions. Evidence references resolve in [EVIDENCE_INDEX.md](EVIDENCE_INDEX.md). A source-level answer is qualified to the implementation inspected; unobserved human behavior remains NOT_TESTED. The question bank does not replace runtime evidence.

| Classification | Count |
| --- | --- |
| PROVEN | 229 |
| NOT_IMPLEMENTED | 24 |
| NOT_TESTED | 23 |
| PARTIAL | 15 |
| CONFUSING | 6 |
| BLOCKED_BY_CONFIG | 1 |
| UNKNOWN | 4 |

| ID | Domain | Question | Classification | Concise answer | Evidence |
| --- | --- | --- | --- | --- | --- |
| Q001 | Conversation | What is normal Send implemented as? | PROVEN | Creating an unselected CONVERSATION_SELECTION Source with LOCAL_USER_MESSAGE metadata. | E01/E02/R01 |
| Q002 | Conversation | Does Send request an assistant reply? | PROVEN | No provider or LLM request exists on this Send path. | E01/E02/R01 |
| Q003 | Conversation | Does choosing ChatGPT change Send into an API request? | PROVEN | No; it changes association metadata and provider controls. | E01/E02/R01 |
| Q004 | Conversation | Does normal Send create a Run? | PROVEN | No; direct core observation had zero Run delta. | E01/E02/R01 |
| Q005 | Conversation | Does normal Send spawn a PTY? | PROVEN | No; zero live PTYs after the audited message operation. | E01/E02/R01 |
| Q006 | Conversation | Where does local user text enter the timeline? | PROVEN | timeline filters Sources by conversationNodeId and LOCAL_USER_MESSAGE. | E01/E02/R01 |
| Q007 | Conversation | Is Conversation a Result timeline as well as a message container? | PROVEN | It combines local message Sources, provenance-related Runs and Result Sources. | E01/E02/R01 |
| Q008 | Conversation | Is this a provider-owned full conversation history? | NOT_IMPLEMENTED | Local timeline owns no synchronized remote message history. | E01/E02/R01 |
| Q009 | Conversation | Is ordinary Send visually indistinguishable from provider chat? | NOT_TESTED | Current headed comparison was blocked; code supplies explicit local-status labels. | E01/E02/R01 |
| Q010 | Conversation | Can preparing one historical message automatically select every prior message? | PROVEN | The button copies only that message payload into the composer. | E01/E02/R01 |
| Q011 | Conversation | Can Ctrl+Enter send? | PROVEN | The textarea key handler calls sendMessage for Ctrl or Meta plus Enter. | E01/E02/R01 |
| Q012 | Conversation | Is Enter alone a Send shortcut? | PROVEN | That handler does not send for unmodified Enter. | E01/E02/R01 |
| Q013 | Local messages and drafts | Is there a separate local Message table on the Send path? | PROVEN | No; the Source record is the local message representation. | E01/E02/E17 |
| Q014 | Local messages and drafts | Is a sent message selected for context by default? | PROVEN | selected is false. | E01/E02/E17 |
| Q015 | Local messages and drafts | Does sending clear the same composer text after persistence? | PROVEN | It clears only if current selection still equals the submitted text. | E01/E02/E17 |
| Q016 | Local messages and drafts | Is a double Send guarded while saving? | PROVEN | The sending ref guards concurrent Send invocation. | E01/E02/E17 |
| Q017 | Local messages and drafts | Are draft provider, selection, instruction and destination stored together? | PROVEN | They are fields of WorkSession visual conversationDrafts. | E01/E02/E17 |
| Q018 | Local messages and drafts | What is the draft selection text limit? | PROVEN | 100000 characters in the WorkSession schema and composer. | E01/E02/E17 |
| Q019 | Local messages and drafts | What is the draft instruction limit? | PROVEN | 10000 characters in the WorkSession visual schema. | E01/E02/E17 |
| Q020 | Local messages and drafts | What is the total visual-state serialization limit? | PROVEN | 500000 characters in the Session visual schema. | E01/E02/E17 |
| Q021 | Local messages and drafts | Does WorkSession include a provider conversation UUID? | NOT_IMPLEMENTED | Its visual draft has a provider label and local node key, not an official provider conversation ID. | E01/E02/E17 |
| Q022 | Local messages and drafts | Does changing project preserve this composer in visible runtime? | NOT_TESTED | No current UI navigation trace; schema and save service exist. | E01/E02/E17 |
| Q023 | Local messages and drafts | Does a persisted local message survive clean core restart? | PROVEN | The observed five Sources survived restart with no duplicate Result import. | E01/E02/E17 |
| Q024 | Local messages and drafts | Does a draft survive Electron restart in this audit? | NOT_TESTED | Only the clean core restart was exercised. | E01/E02/E17 |
| Q025 | Context inclusion | What does Conversation propose include first? | PROVEN | The explicit selectedText excerpt at ordinal zero. | E02/E03/E04/E12/R01 |
| Q026 | Context inclusion | Does propose include unchosen globally selected Sources? | PROVEN | No; it passes explicit sourceIds, including an empty array. | E02/E03/E04/E12/R01 |
| Q027 | Context inclusion | Does Project execution use global Source selection? | PROVEN | Yes; previewRun for PROJECT compiles Sources without an explicit ID list. | E02/E03/E04/E12/R01 |
| Q028 | Context inclusion | Does Handoff execution recompute current file Sources? | PROVEN | It loads the captured Handoff snapshot instead. | E02/E03/E04/E12/R01 |
| Q029 | Context inclusion | Is a previous Result implicitly context after returning? | PROVEN | No; the returned Source is selected false. | E02/E03/E04/E12/R01 |
| Q030 | Context inclusion | What does Use Result do in the composer? | PROVEN | Adds its Source ID to local contextIds; it does not paste narrative or dispatch. | E02/E03/E04/E12/R01 |
| Q031 | Context inclusion | Are Notes included automatically in Conversation propose? | PROVEN | Only if represented by explicitly chosen Sources. | E02/E03/E04/E12/R01 |
| Q032 | Context inclusion | Are all project files serialized automatically? | PROVEN | No; the explicit context selection determines serialization. | E02/E03/E04/E12/R01 |
| Q033 | Context inclusion | Can an executor read workspace files beyond the snapshot? | PARTIAL | CLI tools retain their workspace/sandbox capabilities; inclusion is not filesystem access control. | E02/E03/E04/E12/R01 |
| Q034 | Context inclusion | Is remote provider history included by Conversation propose? | NOT_IMPLEMENTED | There is no provider history extraction mechanism on this path. | E02/E03/E04/E12/R01 |
| Q035 | Context inclusion | Is a Run log automatically included with a Result Source? | PROVEN | No; formatRunResult omits log bytes. | E02/E03/E04/E12/R01 |
| Q036 | Context inclusion | Does a Note-origin execution include the saved Note? | PROVEN | previewRun inserts it unless the selected compilation already includes that Note. | E02/E03/E04/E12/R01 |
| Q037 | Compiler and tokens | What is the default token estimator? | PROVEN | ceil(JavaScript string length divided by four), per content item. | E03/E04/E12/R01 |
| Q038 | Compiler and tokens | Is it a model tokenizer? | PROVEN | No; it is a character heuristic. | E03/E04/E12/R01 |
| Q039 | Compiler and tokens | Does the displayed metric count provenance serialization? | PROVEN | No; content metrics exclude generated type/source headers. | E03/E04/E12/R01 |
| Q040 | Compiler and tokens | What is the content byte hard limit? | PROVEN | 10000000 bytes, rejected rather than silently truncated. | E03/E04/E12/R01 |
| Q041 | Compiler and tokens | Is serialized context also byte bounded? | PROVEN | Yes, including provenance, at 10000000 bytes. | E03/E04/E12/R01 |
| Q042 | Compiler and tokens | Are excluded items serialized? | PROVEN | No; included false items are filtered out. | E03/E04/E12/R01 |
| Q043 | Compiler and tokens | How is included context ordered? | PROVEN | By ascending ordinal. | E03/E04/E12/R01 |
| Q044 | Compiler and tokens | Are duplicate included ordinals allowed? | PROVEN | No; compile throws. | E03/E04/E12/R01 |
| Q045 | Compiler and tokens | Are duplicate included item IDs allowed? | PROVEN | No; compile throws. | E03/E04/E12/R01 |
| Q046 | Compiler and tokens | Is equal text under different IDs deduplicated? | PROVEN | No; the runtime accepted two identical 1000-character contents. | E03/E04/E12/R01 |
| Q047 | Compiler and tokens | What was the avoidable duplication in that fixture? | PROVEN | 1000 bytes and 250 estimated content tokens. | E03/E04/E12/R01 |
| Q048 | Compiler and tokens | Does compilation summarize using an LLM? | PROVEN | No; it validates, measures, hashes and serializes deterministic content. | E03/E04/E12/R01 |
| Q049 | Compiler and tokens | Is context copied verbatim inside compiled serialization? | PROVEN | Yes; compilation retains included content after capture sanitization. | E03/E04/E12/R01 |
| Q050 | Compiler and tokens | Are actual CLI input tokens equal to context estimates? | PROVEN | No; the observed CLI reported 38715 input tokens independently of the much smaller local snapshot. | E03/E04/E12/R01 |
| Q051 | Long Conversation behavior | Does message count alone increase the implicit executor snapshot? | PROVEN | No full history is included by propose; last-excerpt fixture remained 25 content tokens at every tested count. | E01/E02/E03/R01 |
| Q052 | Long Conversation behavior | What did one-message no-Source fixture estimate? | PROVEN | 25 content tokens; 43 serialization-character tokens. | E01/E02/E03/R01 |
| Q053 | Long Conversation behavior | What did ten-message no-Source fixture estimate? | PROVEN | 25 for the last excerpt; 250 only for explicitly selecting all synthetic messages. | E01/E02/E03/R01 |
| Q054 | Long Conversation behavior | What did fifty-message no-Source fixture estimate? | PROVEN | 25 for the last excerpt; 1250 only for explicit all-history compilation. | E01/E02/E03/R01 |
| Q055 | Long Conversation behavior | What did hundred-message no-Source fixture estimate? | PROVEN | 25 for the last excerpt; 2500 only for explicit all-history compilation. | E01/E02/E03/R01 |
| Q056 | Long Conversation behavior | Was a two-hundred-message compiler fixture safe? | PROVEN | It completed locally; last excerpt 25, explicit synthetic history 5000 estimated tokens. | E01/E02/E03/R01 |
| Q057 | Long Conversation behavior | Were those compiler scenarios actual rendered long histories? | PROVEN | No; controlled deterministic fixture, explicitly labeled separate from UI. | E01/E02/E03/R01 |
| Q058 | Long Conversation behavior | Is the Conversation history list virtualized in this component? | PROVEN | No; events.map mounts the complete returned event list. | E01/E02/E03/R01 |
| Q059 | Long Conversation behavior | Does timeline load all project Sources before filtering? | PROVEN | Yes; it calls listByProject and filters by local Conversation metadata. | E01/E02/E03/R01 |
| Q060 | Long Conversation behavior | Is focus timeline polling independent of message count? | PROVEN | The interval is 1500ms but per-poll work scans persisted project objects. | E01/E02/E03/R01 |
| Q061 | Long Conversation behavior | What is actual render latency at 200 messages? | NOT_TESTED | No current headed long-history measurement. | E01/E02/E03/R01 |
| Q062 | Long Conversation behavior | Does model history grow on official Codex resume? | PARTIAL | Vendor history is retained by official resume; size is not represented by local context metrics. | E01/E02/E03/R01 |
| Q063 | Handoff | What is Handoff currently? | PROVEN | Durable instruction, origin/destination references, immutable context snapshot and lifecycle. | E02/E04/E05/E06 |
| Q064 | Handoff | Does creating a Handoff execute immediately? | PROVEN | No; creation publishes HANDOFF_CREATED only. | E02/E04/E05/E06 |
| Q065 | Handoff | What are Handoff states? | PROVEN | DRAFT, READY, SENT, FAILED. | E02/E04/E05/E06 |
| Q066 | Handoff | Does propose require a Canvas connection? | PROVEN | No; destination is EXECUTOR_SELECTION and no connection is passed. | E02/E04/E05/E06 |
| Q067 | Handoff | Does node-scoped legacy capture require a directed eligible connection? | PROVEN | Yes; source and destination project/type and explicit connection are validated. The separate generic bridge API has a different contract. | E02/E04/E05/E06 |
| Q068 | Handoff | Does surface preview itself dispatch? | PROVEN | No; it captures saved context into an in-memory preview. | E02/E04/E05/E06 |
| Q069 | Handoff | How long does surface preview remain valid? | PROVEN | Ten minutes. | E02/E04/E05/E06 |
| Q070 | Handoff | Can a preview be confirmed concurrently twice? | PROVEN | It is consumed before the asynchronous creation boundary. | E02/E04/E05/E06 |
| Q071 | Handoff | What changes invalidate a surface Handoff preview? | PROVEN | Expiry, connection fingerprint change and node kind/scope changes. | E02/E04/E05/E06 |
| Q072 | Handoff | Where do large Handoff items live? | PROVEN | Above 256KiB they are hash-named context-snapshot artifacts rather than inline DB content. | E02/E04/E05/E06 |
| Q073 | Handoff | Are instruction and serialization hashes stored? | PROVEN | Yes, in Handoff metadata. | E02/E04/E05/E06 |
| Q074 | Handoff | Does execution create another Handoff from an existing Handoff source? | PROVEN | StructuredRunService.start creates a child Handoff snapshot. | E02/E04/E05/E06 |
| Q075 | Executor selection and approval | Which CLI executors are registered in core? | PROVEN | Shell, Codex, Claude and Gemini adapters. | E06/E07/E08/E19 |
| Q076 | Executor selection and approval | Which executors are primary UI choices? | PROVEN | Codex, Claude Code, Terminal/Shell and an API card in CONFIGURE state; Gemini is not a primary card. See E42. | E06/E07/E08/E19 |
| Q077 | Executor selection and approval | Does opening executor choices call a model? | PROVEN | It reads profiles and CLI availability, not a model request. | E06/E07/E08/E19 |
| Q078 | Executor selection and approval | Does availability detection establish login? | PROVEN | No; Codex runs --version and provider adapters detect versions. | E06/E07/E08/E19 |
| Q079 | Executor selection and approval | What is initially seeded Quick executor? | PROVEN | The first interactive adapter, Shell. | E06/E07/E08/E19 |
| Q080 | Executor selection and approval | What is initially seeded Deep Work executor? | PROVEN | The first noninteractive adapter, Codex. | E06/E07/E08/E19 |
| Q081 | Executor selection and approval | What does Review request for Codex? | PROVEN | Read-only sandbox and deny approval mode; model and reasoning default null. | E06/E07/E08/E19 |
| Q082 | Executor selection and approval | Is the launcher initialized to the stored default profile? | CONFUSING | It chooses the first AVAILABLE executor choice; the seeded default may instead be Quick/Shell. | E06/E07/E08/E19 |
| Q083 | Executor selection and approval | Does a Run retain selected profile version? | PROVEN | Yes, immutable executionConfig snapshots profileId and profileVersion. | E06/E07/E08/E19 |
| Q084 | Executor selection and approval | Can changed profile settings start from an old preview? | PROVEN | Start revalidates profile version before and after authorization. | E06/E07/E08/E19 |
| Q085 | Executor selection and approval | What permission capability starts a Shell Run? | PROVEN | PROCESS_START for executor:shell. | E06/E07/E08/E19 |
| Q086 | Executor selection and approval | What permission capability starts an AI CLI Run? | PROVEN | EXTERNAL_INTEGRATION_ACTION for its executor resource. | E06/E07/E08/E19 |
| Q087 | Codex launch and output | Is the Codex execution path PTY-backed? | PROVEN | No; child_process.spawn with ignored stdin and piped stdout/stderr. | E09/E10/E02/R01 |
| Q088 | Codex launch and output | Which Codex subcommand is used? | PROVEN | exec --json; continuation adds resume and the verified official thread ID. | E09/E10/E02/R01 |
| Q089 | Codex launch and output | Can the Run write another user message to stdin? | NOT_IMPLEMENTED | The child is spawned with stdin ignore; adapter advertises no interactive input. | E09/E10/E02/R01 |
| Q090 | Codex launch and output | Does starting a Codex Run launch the interactive CLI menu? | NOT_IMPLEMENTED | It uses batch exec, not the interactive command surface. | E09/E10/E02/R01 |
| Q091 | Codex launch and output | How is the supporting snapshot conveyed? | PROVEN | Prompt includes a path and an instruction to use the immutable context file. | E09/E10/E02/R01 |
| Q092 | Codex launch and output | Is snapshot content necessarily read by the model? | PARTIAL | CLI decides tool use; passing a file path does not itself prove every byte entered a model request. | E09/E10/E02/R01 |
| Q093 | Codex launch and output | How is requested model passed? | PROVEN | Optional --model argument. | E09/E10/E02/R01 |
| Q094 | Codex launch and output | How is requested effort passed? | PROVEN | Optional --config model_reasoning_effort JSON value. | E09/E10/E02/R01 |
| Q095 | Codex launch and output | Does Nodus expose the effective model from stdout? | NOT_IMPLEMENTED | The adapter parses thread.started, not model-resolution telemetry. | E09/E10/E02/R01 |
| Q096 | Codex launch and output | Did the real tiny Codex task complete? | PROVEN | COMPLETED, exit 0, 36291ms, no changed files. | E09/E10/E02/R01 |
| Q097 | Codex launch and output | Did stdout contain natural-language answer? | PROVEN | The audit response token exists in raw log output. | E09/E10/E02/R01 |
| Q098 | Codex launch and output | Did that answer reach the imported Result Source? | PROVEN | No; responseInResultSource is false. | E09/E10/E02/R01 |
| Q099 | Codex continuity | Is an official Codex session identity persisted? | PROVEN | Valid thread.started UUID is stored in Run.metadata.vendorSession. | E09/E10/E11/E07/R01 |
| Q100 | Codex continuity | Is the temporary codex-PID handle the durable official thread? | PROVEN | No; process sessionId and vendorSessionId are distinct values. | E09/E10/E11/E07/R01 |
| Q101 | Codex continuity | Can the code launch a new process for the same official thread? | PROVEN | It supplies codex exec resume with verified vendorSessionId. | E09/E10/E11/E07/R01 |
| Q102 | Codex continuity | Was official resume exercised in this audit's real task? | NOT_TESTED | One new real Codex task; no second paid continuation. | E09/E10/E11/E07/R01 |
| Q103 | Codex continuity | What identifies the previous Run for UI continuation? | PROVEN | A manually entered previous Nodus Run ID in advanced continuation controls. | E09/E10/E11/E07/R01 |
| Q104 | Codex continuity | Can a foreign-project Run be resumed? | PROVEN | resolveContinuation rejects mismatched project and adapter. | E09/E10/E11/E07/R01 |
| Q105 | Codex continuity | Can resume change the workspace? | PROVEN | No; both recorded vendor cwd and Run cwd must match. | E09/E10/E11/E07/R01 |
| Q106 | Codex continuity | Can resume change model or effort? | PROVEN | No; original execution profile fields/version must be unchanged. | E09/E10/E11/E07/R01 |
| Q107 | Codex continuity | Can two active continuations share a vendor session? | PROVEN | Pending reservation and durable active-Run guards reject duplicates. | E09/E10/E11/E07/R01 |
| Q108 | Codex continuity | Can a completed Codex child remain live for another turn? | NOT_IMPLEMENTED | A completed Run ends the child; continuation creates a different process. | E09/E10/E11/E07/R01 |
| Q109 | Codex continuity | Does the existing identity satisfy a full Agent Session abstraction? | PARTIAL | Durable vendor identity exists on Runs, but no independently owned interactive agent lifecycle/entity. | E09/E10/E11/E07/R01 |
| Q110 | Codex continuity | Does the code falsely claim that no durable Codex identity exists? | PROVEN | No; such a conclusion would ignore current vendorSession persistence. | E09/E10/E11/E07/R01 |
| Q111 | Claude Code | Does Claude Code adapter code exist? | PROVEN | ClaudeAdapter extends ProviderCliAdapter. | E13/E14/E08 |
| Q112 | Claude Code | What Claude command mode is constructed? | PROVEN | --print --output-format stream-json --verbose. | E13/E14/E08 |
| Q113 | Claude Code | Does the adapter offer interactive input? | PROVEN | No; piped output and ignored stdin. | E13/E14/E08 |
| Q114 | Claude Code | Does it support official resume in this contract? | PROVEN | No; supportsResume false and resume requests are rejected. | E13/E14/E08 |
| Q115 | Claude Code | Does it accept model selection? | PROVEN | Yes, optional --model. | E13/E14/E08 |
| Q116 | Claude Code | Does it accept effort selection? | PROVEN | Yes, validated --effort values. | E13/E14/E08 |
| Q117 | Claude Code | Does it expose sandbox/permission selection here? | PROVEN | No; non-null config values are rejected. | E13/E14/E08 |
| Q118 | Claude Code | Was Claude Code installed in the audited PATH? | BLOCKED_BY_CONFIG | Get-Command found no Claude command; none was installed. | E13/E14/E08 |
| Q119 | Claude Code | Was Claude Code run live? | NOT_TESTED | No purchase or installation; implementation inspected only. | E13/E14/E08 |
| Q120 | Claude Code | Can Nodus show a persistent Claude interactive narrative through this adapter? | NOT_IMPLEMENTED | This adapter is a noninteractive print invocation with no continuation contract. | E13/E14/E08 |
| Q121 | Terminal surface | What is Terminal today? | PROVEN | A project-owned terminal node rendering an interactive Shell PTY via xterm and scoped IPC. | E01/E15/E16/E18/R01/R03 |
| Q122 | Terminal surface | Does opening Terminal automatically spawn a shell? | PROVEN | No; explicit Start calls terminal.start. | E01/E15/E16/E18/R01/R03 |
| Q123 | Terminal surface | Does Start select Codex or Claude? | PROVEN | No; it starts the platform Shell. | E01/E15/E16/E18/R01/R03 |
| Q124 | Terminal surface | Can Terminal type arbitrary shell bytes without Handoff? | PROVEN | terminal.write forwards scoped data to the live PTY; safe echo was observed through core. | E01/E15/E16/E18/R01/R03 |
| Q125 | Terminal surface | What Shell was actually selected on Windows? | PROVEN | cmd.exe through ComSpec/platform default. | E01/E15/E16/E18/R01/R03 |
| Q126 | Terminal surface | Does Terminal need Source selection for ordinary commands? | PROVEN | No Source selection is part of Start/write. | E01/E15/E16/E18/R01/R03 |
| Q127 | Terminal surface | Is shell cwd derived from project workspace? | PROVEN | Main service passes project.workspacePath; direct core observation matched the disposable workspace. | E01/E15/E16/E18/R01/R03 |
| Q128 | Terminal surface | Does the current node allow two live sessions at once? | PROVEN | Main rejects another live session for the same node. | E01/E15/E16/E18/R01/R03 |
| Q129 | Terminal surface | Are multiple terminal nodes possible? | PROVEN | Each project Terminal node can own its own session within global capacity. | E01/E15/E16/E18/R01/R03 |
| Q130 | Terminal surface | Is there an agent-selection launcher inside the free Terminal? | NOT_IMPLEMENTED | TerminalSurface only supplies Start, Interrupt and Stop/Close. | E01/E15/E16/E18/R01/R03 |
| Q131 | Terminal surface | Were actual viewport resize and text readability visually inspected? | NOT_TESTED | Core resize was invoked; visual renderer was not accessible. | E01/E15/E16/E18/R01/R03 |
| Q132 | Terminal surface | Was project-to-free-shell click count measured? | NOT_TESTED | No current headed click trace; structural steps are separately documented. | E01/E15/E16/E18/R01/R03 |
| Q133 | PTY lifecycle | Who creates the PTY? | PROVEN | Core ProcessManager through node-pty.spawn in main-owned core. | E15/E16/E18/E20/R01/R03 |
| Q134 | PTY lifecycle | Who owns stdin? | PROVEN | ProcessManager holds the live PTY and forwards scoped write data. | E15/E16/E18/E20/R01/R03 |
| Q135 | PTY lifecycle | Who receives stdout? | PROVEN | ProcessManager updates scrollback/logs and observers; main forwards output to renderer. | E15/E16/E18/E20/R01/R03 |
| Q136 | PTY lifecycle | Who resizes the PTY? | PROVEN | Renderer dimensions pass through validated terminal.resize to ProcessManager. | E15/E16/E18/E20/R01/R03 |
| Q137 | PTY lifecycle | What identifies the session? | PROVEN | A local UUID distinct from process PID and node ID. | E15/E16/E18/E20/R01/R03 |
| Q138 | PTY lifecycle | Does view unmount kill the PTY? | PROVEN | xterm cleanup detaches output; only explicit Stop or shutdown kills the PTY. | E15/E16/E18/E20/R01/R03 |
| Q139 | PTY lifecycle | Was navigation survival exercised in the headed product? | NOT_TESTED | Code shows separate ownership, but no current headed navigation trace. | E15/E16/E18/E20/R01/R03 |
| Q140 | PTY lifecycle | Does a PTY process survive application restart by design? | PROVEN | No; core shutdown terminates owned PTYs and startup reconciles stale metadata. | E15/E16/E18/E20/R01/R03 |
| Q141 | PTY lifecycle | Does historical terminal output restore a live process? | PROVEN | No; stopped-output recovery is a bounded transcript reader. | E15/E16/E18/E20/R01/R03 |
| Q142 | PTY lifecycle | What is live scrollback bound? | PROVEN | 10000 lines in ProcessManager. | E15/E16/E18/E20/R01/R03 |
| Q143 | PTY lifecycle | What is recovered stopped-log byte bound? | PROVEN | Two MiB plus a final 10000-line limit, with VT controls stripped. | E15/E16/E18/E20/R01/R03 |
| Q144 | PTY lifecycle | Were closed audit shell PIDs checked externally? | PROVEN | PTY_RESOURCES records created PIDs and bounded survivor check; consult R03 result rather than infer from session count. | E15/E16/E18/E20/R01/R03 |
| Q145 | Shell execution | Does structured Shell Run use the same PTY abstraction as free Terminal? | PROVEN | Yes, ShellAdapter and ProcessManager. | E16/E21/E06/R01 |
| Q146 | Shell execution | Does it execute in the visible Terminal node's current PTY? | PROVEN | Structured launch creates a separate node-null terminal session. | E16/E21/E06/R01 |
| Q147 | Shell execution | How is the command completed? | PROVEN | Adapter recognizes a Run-specific marker and captured exit code in output. | E16/E21/E06/R01 |
| Q148 | Shell execution | Is Shell instruction passed as literal command text? | PROVEN | Yes; it is intentionally executable reviewed shell instruction. | E16/E21/E06/R01 |
| Q149 | Shell execution | Is Source content itself sent as Shell command text? | PROVEN | No; context is referenced by NODUS_HANDOFF_CONTEXT file path. | E16/E21/E06/R01 |
| Q150 | Shell execution | Does structured Shell leave its PTY open after Result? | PROVEN | Core terminates it after execution completes. | E16/E21/E06/R01 |
| Q151 | Shell execution | How does Interrupt differ from Stop? | PROVEN | Interrupt writes Ctrl+C; Stop kills the PTY/process. | E16/E21/E06/R01 |
| Q152 | Shell execution | Did three Shell cycles complete without model calls? | PROVEN | Three local cycles completed with markers and exit 0; no LLM adapter was involved. | E16/E21/E06/R01 |
| Q153 | Shell execution | Was invalid shell command recovery dogfooded? | NOT_TESTED | No headed invalid-command flow in this audit. | E16/E21/E06/R01 |
| Q154 | Shell execution | Was free-shell clear and exit visually tested? | NOT_TESTED | Only safe echo and core resize/interrupt were exercised. | E16/E21/E06/R01 |
| Q155 | Run lifecycle | What is a Run currently? | PROVEN | One adapter execution with immutable config, origin Handoff, terminal metadata, lifecycle and local artifacts. | E06/E10/E22/R01 |
| Q156 | Run lifecycle | Is a Run synonymous with a live agent session? | PROVEN | No; it ends in a terminal status and may reference a reusable vendor thread. | E06/E10/E22/R01 |
| Q157 | Run lifecycle | Which active Run states exist? | PROVEN | CREATED, STARTING, RUNNING, WAITING_FOR_INPUT. | E06/E10/E22/R01 |
| Q158 | Run lifecycle | Which terminal Run states exist? | PROVEN | COMPLETED, FAILED, INTERRUPTED. | E06/E10/E22/R01 |
| Q159 | Run lifecycle | Does RunService actually route stdin for WAITING_FOR_INPUT? | NOT_IMPLEMENTED | The state exists but Codex adapter does not expose interactive input. | E06/E10/E22/R01 |
| Q160 | Run lifecycle | What is the default execution deadline? | PROVEN | 600000ms, ten minutes. | E06/E10/E22/R01 |
| Q161 | Run lifecycle | Does timeout issue adapter Stop? | PROVEN | The failure path attempts stopRun and records timeout terminationReason. | E06/E10/E22/R01 |
| Q162 | Run lifecycle | Does user Stop become FAILED? | PROVEN | It is recorded as INTERRUPTED with USER_STOP. | E06/E10/E22/R01 |
| Q163 | Run lifecycle | Can a Run be stopped by an unowned service? | PROVEN | RunService rejects when executingRuns does not own its ID. | E06/E10/E22/R01 |
| Q164 | Run lifecycle | What artifacts are created before Run insertion? | PROVEN | Run directory, context.txt and empty terminal.log. | E06/E10/E22/R01 |
| Q165 | Run lifecycle | Is Result inserted before final Run lifecycle publication? | PROVEN | Yes; reconciliation explicitly accounts for that crash window. | E06/E10/E22/R01 |
| Q166 | Run lifecycle | Does a missing live owner recreate execution at restart? | PROVEN | No; it reconciles to durable Result status or INTERRUPTED. | E06/E10/E22/R01 |
| Q167 | Result and narrative | What is RunResult currently? | PROVEN | Structured observable completion data: status, files, diff reference, duration, exit code, artifacts and nullable tests. | E02/E10/E23/R01 |
| Q168 | Result and narrative | Does RunResult have a natural-language answer field? | PROVEN | No dedicated narrative field in the inspected schema/service. | E02/E10/E23/R01 |
| Q169 | Result and narrative | Does formatter invoke another LLM? | PROVEN | No; deterministic field-to-text formatting. | E02/E10/E23/R01 |
| Q170 | Result and narrative | Are sourcesConsulted inferred from CLI tools? | PROVEN | No; RunService stores an empty array in these executions. | E02/E10/E23/R01 |
| Q171 | Result and narrative | Are successful tests inferred from exit 0? | PROVEN | No; testResults remains null and UI says not observed. | E02/E10/E23/R01 |
| Q172 | Result and narrative | Does formatted Result include full stdout? | PROVEN | No. | E02/E10/E23/R01 |
| Q173 | Result and narrative | Where is agent output durable? | PROVEN | Run terminal.log, included among artifacts; JSON events and narrative remain raw log content. | E02/E10/E23/R01 |
| Q174 | Result and narrative | Does Conversation reference the Run as well as import a Source? | PROVEN | Timeline presents Run details plus Result Source metadata, reconciled without dispatch. | E02/E10/E23/R01 |
| Q175 | Result and narrative | Can repeated timeline refresh duplicate the same Result Source? | PROVEN | Existing runId and conversationNodeId Source is reused; observed restart counts were unchanged. | E02/E10/E23/R01 |
| Q176 | Result and narrative | Can importing Result silently select it for execution? | PROVEN | No; selected false. | E02/E10/E23/R01 |
| Q177 | Result and narrative | What was lost in three Shell Result Sources? | PROVEN | The echoed command output; Result Sources omitted audit markers. | E02/E10/E23/R01 |
| Q178 | Result and narrative | What was lost in the Codex Result Source? | PROVEN | The requested natural-language answer token present in the raw log. | E02/E10/E23/R01 |
| Q179 | Source provenance and selection | What is Source currently? | PROVEN | A project-scoped context candidate with locator, trust, selection, payload/hash and metadata. | E12/E02/E24 |
| Q180 | Source provenance and selection | Does sending a local message create a Source? | PROVEN | Yes; local messages and context candidates share this entity family. | E12/E02/E24 |
| Q181 | Source provenance and selection | Does selected false prevent explicit Source-ID compilation? | PROVEN | No; an explicitly passed sourceIds list determines inclusion. | E12/E02/E24 |
| Q182 | Source provenance and selection | Does deselecting a Source delete it? | PROVEN | No; remove from active context changes selection while retaining historical data. | E12/E02/E24 |
| Q183 | Source provenance and selection | Are duplicate Source IDs in one compilation allowed? | PROVEN | No. | E12/E02/E24 |
| Q184 | Source provenance and selection | Are web Sources treated as executable instructions? | PROVEN | Compilation records trust and executable false; dispatch still requires explicit instruction review. | E12/E02/E24 |
| Q185 | Source provenance and selection | Is UNTRUSTED_DATA a model-enforced policy? | PARTIAL | It is serialized provenance, not proof of a model's instruction-following behavior. | E12/E02/E24 |
| Q186 | Source provenance and selection | Are file references resolved inside project scope? | PROVEN | SourceService safePath enforces project ownership/path boundaries. | E12/E02/E24 |
| Q187 | Source provenance and selection | What is the file Source item limit? | PROVEN | Two MB. | E12/E02/E24 |
| Q188 | Source provenance and selection | Do corrupt captured payload hashes compile silently? | PROVEN | No; hash mismatch becomes an exclusion or rejected snapshot creation. | E12/E02/E24 |
| Q189 | Source provenance and selection | Does Source compilation fetch every URL automatically? | PROVEN | Captured payload/reference resolution does not add a general remote Conversation scraper. | E12/E02/E24 |
| Q190 | Source provenance and selection | Can selecting the same text through two Source entities duplicate it? | PROVEN | Content deduplication is not part of ContextService identity validation. | E12/E02/E24 |
| Q191 | Persistence and restart | What database is actually used? | PROVEN | Embedded node:sqlite DatabaseSync with Drizzle ORM. | E17/E24/E25/E10/R01 |
| Q192 | Persistence and restart | Does Nodus start a PostgreSQL child for this database? | PROVEN | No such database process exists in the core database implementation. | E17/E24/E25/E10/R01 |
| Q193 | Persistence and restart | Which SQLite durability settings are enabled? | PROVEN | Foreign keys, WAL journal and synchronous FULL. | E17/E24/E25/E10/R01 |
| Q194 | Persistence and restart | Where is Conversation node metadata stored? | PROVEN | nodes plus Source metadata and WorkSession visual state; provider session table is distinct. | E17/E24/E25/E10/R01 |
| Q195 | Persistence and restart | Where are Terminal process IDs stored? | PROVEN | terminal_sessions process_id metadata; live PTY objects remain in ProcessManager memory. | E17/E24/E25/E10/R01 |
| Q196 | Persistence and restart | Where are executor model and effort stored? | PROVEN | execution_profiles and immutable runs.execution_config. | E17/E24/E25/E10/R01 |
| Q197 | Persistence and restart | Where is vendor identity stored? | PROVEN | runs.metadata.vendorSession. | E17/E24/E25/E10/R01 |
| Q198 | Persistence and restart | Where is Usage billing data persisted? | NOT_IMPLEMENTED | No billing ingestion populated by current CLI adapter; Usage aggregates durable metadata. | E17/E24/E25/E10/R01 |
| Q199 | Persistence and restart | Do completed Run/Result IDs persist after clean core restart? | PROVEN | Four Runs and Results remained after reopen. | E17/E24/E25/E10/R01 |
| Q200 | Persistence and restart | Does restart increase Result Source count? | PROVEN | No; five Sources before and after observed reconciliation. | E17/E24/E25/E10/R01 |
| Q201 | Persistence and restart | Was a running Electron process crash/restart tested? | NOT_TESTED | Only clean core lifecycle reopen was tested. | E17/E24/E25/E10/R01 |
| Q202 | Persistence and restart | Does historical display prove process continuation? | PROVEN | No; recovery displays durable state and does not resume an OS process. | E17/E24/E25/E10/R01 |
| Q203 | Resources and CPU | Was packaged Nodus launched in a separate local profile? | PROVEN | External monitor launched existing package with a new audit user-data directory. | E16/E26/R02/R03 |
| Q204 | Resources and CPU | Was a responding native window handle present? | PROVEN | Host process reported Responding true and nonzero MainWindowHandle. | E16/E26/R02/R03 |
| Q205 | Resources and CPU | Does that prove current visual layout was inspected? | PROVEN | No; host handle observation is separate from screenshot/interactive verification. | E16/E26/R02/R03 |
| Q206 | Resources and CPU | What processes appeared after startup settled? | PROVEN | External sampling observed main, renderer, GPU and utility processes. | E16/E26/R02/R03 |
| Q207 | Resources and CPU | What was initial six-second working set? | PROVEN | 66584576 bytes for the early single-process sample; not stable full-app memory. | E16/E26/R02/R03 |
| Q208 | Resources and CPU | What was settled 37-second working set? | PROVEN | 378523648 aggregate bytes across four processes in this run. | E16/E26/R02/R03 |
| Q209 | Resources and CPU | What is Conversation-open Electron memory? | NOT_TESTED | Fresh idle profile remained without an observed project/Conversation navigation. | E16/E26/R02/R03 |
| Q210 | Resources and CPU | What is one-PTY and five-PTY Electron memory? | NOT_TESTED | Direct core host measurements exist separately; renderer-state equivalents were not measured. | E16/E26/R02/R03 |
| Q211 | Resources and CPU | Was RAM during the real Codex child sampled? | NOT_TESTED | Its completion was traced, but no synchronized external memory sample was captured. | E16/E26/R02/R03 |
| Q212 | Resources and CPU | Does RSS retention alone prove a leak? | PROVEN | No; GC/OS retention and synthetic fixture allocations were not controlled as a leak experiment. | E16/E26/R02/R03 |
| Q213 | Resources and CPU | Did created shell processes survive the bounded close check? | PARTIAL | See R03 survivingShellPids; native helper cleanup diagnostics also occurred, so no general leak-free certification. | E16/E26/R02/R03 |
| Q214 | Resources and CPU | Was 15-minute idle CPU externally sampled? | PARTIAL | R02 records CPU-total samples; this is fresh packaged idle, not post-terminal-close idle. | E16/E26/R02/R03 |
| Q215 | Listeners and background work | How often does focused Conversation poll timeline? | PROVEN | Every 1500ms with a polling guard. | E01/E15/E16/E26/E27 |
| Q216 | Listeners and background work | How often does a terminal with session metadata refresh? | PROVEN | Every 750ms, including stopped metadata while mounted. | E01/E15/E16/E26/E27 |
| Q217 | Listeners and background work | How often does RunWorkspace refresh? | PROVEN | Every 1000ms while mounted. | E01/E15/E16/E26/E27 |
| Q218 | Listeners and background work | Does hidden Terminal ownership keep xterm necessarily mounted? | PROVEN | No; ownsViewport and active-tab gates dispose/recreate xterm. | E01/E15/E16/E26/E27 |
| Q219 | Listeners and background work | Does xterm unmount disconnect its ResizeObserver? | PROVEN | Yes; cleanup explicitly disconnects it. | E01/E15/E16/E26/E27 |
| Q220 | Listeners and background work | Does xterm cleanup dispose input and output subscriptions? | PROVEN | Yes, including scoped terminal.detach. | E01/E15/E16/E26/E27 |
| Q221 | Listeners and background work | Does IPC attach duplicate an already attached session for the same sender? | PROVEN | No; existing owned iterator returns true. | E01/E15/E16/E26/E27 |
| Q222 | Listeners and background work | Does TerminalOutputStream automatically close on PTY exit? | PARTIAL | It closes on return; its stream does not receive an exit-close event, requiring detach/shutdown cleanup. | E01/E15/E16/E26/E27 |
| Q223 | Listeners and background work | Is ProcessManager history bounded independently of live sessions? | PROVEN | No size bound is shown for historical metadata during application lifetime. | E01/E15/E16/E26/E27 |
| Q224 | Listeners and background work | Is structured contextByRun bounded or evicted? | PROVEN | No eviction is shown; it retains summaries per created Run until application lifetime ends. | E01/E15/E16/E26/E27 |
| Q225 | Listeners and background work | Were listener counts tested through repeated headed navigation? | NOT_TESTED | Native UI tool was unavailable; tests and cleanup inspection are not that measurement. | E01/E15/E16/E26/E27 |
| Q226 | Listeners and background work | Are idle DB writes completely absent? | UNKNOWN | Host sampled main DB timestamp only; WAL/query activity was not traced at statement level. | E01/E15/E16/E26/E27 |
| Q227 | Model calls and retries | How many Nodus model calls does normal Send make? | PROVEN | Zero on the audited local Send implementation. | E02/E09/E13/E28/E29/R01 |
| Q228 | Model calls and retries | How many model calls does preparing Handoff make? | PROVEN | Zero; deterministic compilation and persistence. | E02/E09/E13/E28/E29/R01 |
| Q229 | Model calls and retries | How many model calls does opening Result make? | PROVEN | Zero on the local Result presentation path. | E02/E09/E13/E28/E29/R01 |
| Q230 | Model calls and retries | Does Result return trigger an LLM summary? | PROVEN | No; deterministic formatting. | E02/E09/E13/E28/E29/R01 |
| Q231 | Model calls and retries | Does Use Result trigger a model request? | PROVEN | No; it updates selected Source IDs in renderer state. | E02/E09/E13/E28/E29/R01 |
| Q232 | Model calls and retries | Is there auto-title LLM logic in inspected production paths? | NOT_IMPLEMENTED | Production source search found no auto-title model dispatch. | E02/E09/E13/E28/E29/R01 |
| Q233 | Model calls and retries | Is there auto-summary LLM logic in these paths? | NOT_IMPLEMENTED | Context/Result summaries are deterministic metadata, not model calls. | E02/E09/E13/E28/E29/R01 |
| Q234 | Model calls and retries | Does one Codex execution imply one underlying model inference request? | UNKNOWN | Nodus launches one CLI; CLI may make multiple requests/tool turns or internal retries. | E02/E09/E13/E28/E29/R01 |
| Q235 | Model calls and retries | Does the Codex adapter automatically retry a failed Run? | PROVEN | No retry loop in its execute implementation. | E02/E09/E13/E28/E29/R01 |
| Q236 | Model calls and retries | Does opening guided Builder call an LLM? | PROVEN | No; remote assistance requires a configured credential, explicit preview and confirmation. | E02/E09/E13/E28/E29/R01 |
| Q237 | Model calls and retries | How many remote Builder LLM requests are coded per confirmed action? | PROVEN | One chat completion after a separate model catalog GET; no automatic completion retry loop. | E02/E09/E13/E28/E29/R01 |
| Q238 | Model calls and retries | Are provider website clicks covered by the local call ledger? | UNKNOWN | Provider internals are outside Nodus adapter telemetry and were not exercised. | E02/E09/E13/E28/E29/R01 |
| Q239 | Usage and cost | Does Usage record durable Run counts? | PROVEN | Observed four Runs grouped by executor. | E30/E31/R01 |
| Q240 | Usage and cost | Does Usage count Conversation messages? | PROVEN | No; it counts local Conversation spaces as activities. | E30/E31/R01 |
| Q241 | Usage and cost | Does Usage store tokens emitted by the Codex CLI? | PROVEN | No; current Run activities have tokens null despite usage in raw stdout. | E30/E31/R01 |
| Q242 | Usage and cost | Does Usage populate monetary cost from CLI events? | PROVEN | No; UNKNOWN_COST amount null currency null. | E30/E31/R01 |
| Q243 | Usage and cost | Does unknown cost appear as zero? | PROVEN | OperationalUsage distinguishes unknown cost; it does not zero-fill unknown records. | E30/E31/R01 |
| Q244 | Usage and cost | Does Usage know whether auth is subscription or API key? | NOT_IMPLEMENTED | Current activity telemetry does not resolve billing route. | E30/E31/R01 |
| Q245 | Usage and cost | Were CLI input/output tokens available outside Usage? | PROVEN | Raw turn.completed usage reported 38715 input and 203 output tokens. | E30/E31/R01 |
| Q246 | Usage and cost | Does Usage context count represent actual billed tokens? | PROVEN | No; prepared/transferred context estimates are local metadata. | E30/E31/R01 |
| Q247 | Usage and cost | Can prepared context double-count copies through child Handoffs? | PROVEN | Observed eight prepared Handoffs versus four sent, 488 versus 244 estimated tokens. | E30/E31/R01 |
| Q248 | Usage and cost | Does a per-project monetary cap exist in this path? | NOT_IMPLEMENTED | No monetary accounting/enforcement field in inspected Run/Usage services. | E30/E31/R01 |
| Q249 | Usage and cost | Does ten-minute deadline bound model cost? | PARTIAL | It bounds executor wall time, not tokens, calls or currency. | E30/E31/R01 |
| Q250 | Usage and cost | Can Nodus prove full per-cycle consumption today? | PARTIAL | Local snapshot and duration exist; billing/model-call telemetry is incomplete. | E30/E31/R01 |
| Q251 | Remote provider surfaces | Are ChatGPT, Claude and Gemini provider choices implemented? | PROVEN | Provider adapters configure embedded surfaces and external fallback. | E32/E33/E34/E02 |
| Q252 | Remote provider surfaces | Does public page load prove sign-in? | PROVEN | No; transition leaves authentication unknown until explicit user confirmation. | E32/E33/E34/E02 |
| Q253 | Remote provider surfaces | Does the provider embed get the privileged Nodus preload? | PROVEN | No; it has sandbox/contextIsolation and no Node integration or preload authority. | E32/E33/E34/E02 |
| Q254 | Remote provider surfaces | Is provider remoteSessionId populated? | PROVEN | The gateway contract fixes it to null. | E32/E33/E34/E02 |
| Q255 | Remote provider surfaces | Does Nodus read provider website messages automatically? | NOT_IMPLEMENTED | No extraction bridge in the inspected provider runtime. | E32/E33/E34/E02 |
| Q256 | Remote provider surfaces | Does Nodus send local composer text to provider web chat? | NOT_IMPLEMENTED | Local Send creates Source; no supported message-send integration. | E32/E33/E34/E02 |
| Q257 | Remote provider surfaces | Can external browser cookies be transferred into embedded provider? | NOT_IMPLEMENTED | No session-transfer mechanism; runtime guidance explicitly separates them. | E32/E33/E34/E02 |
| Q258 | Remote provider surfaces | What persists for a provider surface? | PROVEN | A provider-specific Electron browser partition; this is web storage, not owned message history. | E32/E33/E34/E02 |
| Q259 | Remote provider surfaces | Is supportsPersistentSession the same as persistent agent session? | CONFUSING | The adapter flag describes browser storage/session surface, not an interactive executor entity. | E32/E33/E34/E02 |
| Q260 | Remote provider surfaces | Can provider output directly trigger local execution IPC? | PROVEN | Provider WebContents has no privileged preload; local reviewed UI owns the execution boundary. | E32/E33/E34/E02 |
| Q261 | Remote provider surfaces | Was provider sign-in exercised here? | NOT_TESTED | No authentication dialogs were automated or credentials inspected. | E32/E33/E34/E02 |
| Q262 | Remote provider surfaces | Does signing into provider website establish an API billing capability in Nodus? | PROVEN | No such capability is granted by the local gateway contract. | E32/E33/E34/E02 |
| Q263 | Security and command boundaries | Can the main renderer directly use child_process via Node? | PROVEN | WindowOptions uses nodeIntegration false, contextIsolation and sandbox. | E15/E19/E21/E12/E33/E35 |
| Q264 | Security and command boundaries | Are terminal IPC requests sender-checked? | PROVEN | Trusted main window/main frame check precedes scope validation. | E15/E19/E21/E12/E33/E35 |
| Q265 | Security and command boundaries | Are Terminal project and node IDs validated? | PROVEN | Zod schemas plus main terminalScope ownership/type checks. | E15/E19/E21/E12/E33/E35 |
| Q266 | Security and command boundaries | Can renderer choose arbitrary cwd for terminal.start? | PROVEN | Start schema omits cwd; main chooses the project's workspace. | E15/E19/E21/E12/E33/E35 |
| Q267 | Security and command boundaries | Are CLI args passed as an argv array? | PROVEN | Codex/Claude spawn use file plus separate args without shell:true. | E15/E19/E21/E12/E33/E35 |
| Q268 | Security and command boundaries | Is a user-entered Shell instruction intentionally interpreted by the shell? | PROVEN | Yes; explicit execution review and authorization precede it. | E15/E19/E21/E12/E33/E35 |
| Q269 | Security and command boundaries | Is snapshot filename alone equivalent to a secure prompt boundary? | PARTIAL | It preserves local artifact provenance but cannot prove model resistance to untrusted content. | E15/E19/E21/E12/E33/E35 |
| Q270 | Security and command boundaries | Are Source secrets redacted at capture/compilation? | PROVEN | Source/Handoff services use redactContextContent and metadata redaction. | E15/E19/E21/E12/E33/E35 |
| Q271 | Security and command boundaries | Were real credentials read or copied in this audit? | PROVEN | No audit harness reads auth files, keys, cookies or personal database. | E15/E19/E21/E12/E33/E35 |
| Q272 | Security and command boundaries | Can model output automatically execute another Run? | NOT_IMPLEMENTED | No auto-dispatch loop connects Result output to new Run execution. | E15/E19/E21/E12/E33/E35 |
| Q273 | Security and command boundaries | Are permission decisions persisted automatically as permanent grants? | PROVEN | The audit resolves one-shot ALLOW with persistScope null; product supports explicit scoped choices separately. | E15/E19/E21/E12/E33/E35 |
| Q274 | Security and command boundaries | Were exploit/injection attacks performed? | NOT_TESTED | No exploitation; construction and ownership boundaries were inspected only. | E15/E19/E21/E12/E33/E35 |
| Q275 | Interaction and visual friction | How many actual clicks from project to Send were measured? | NOT_TESTED | No current headed UI tool access. | E01/E07/E36/R04 |
| Q276 | Interaction and visual friction | How many actual clicks from message to Codex were measured? | NOT_TESTED | Only source-derived procedural lower bounds exist. | E01/E07/E36/R04 |
| Q277 | Interaction and visual friction | How many actual clicks from Result to next execution were measured? | NOT_TESTED | No claimed measured count. | E01/E07/E36/R04 |
| Q278 | Interaction and visual friction | Does executing from a sent message copy it into composer first? | PROVEN | The historical message Prepare button sets selection and instruction. | E01/E07/E36/R04 |
| Q279 | Interaction and visual friction | Does composer Prepare immediately dispatch? | PROVEN | No; it opens SendToAgent, then Handoff preparation, inline executor preview and Run confirmation. | E01/E07/E36/R04 |
| Q280 | Interaction and visual friction | Which observed code steps are security-required? | PROVEN | Review explicit transferred data, immutable execution snapshot and permission authorization boundaries. | E01/E07/E36/R04 |
| Q281 | Interaction and visual friction | Which steps expose internal terms? | PROVEN | Handoff, execution profile, previous Run ID and exact snapshot manifest appear in normal execution controls. | E01/E07/E36/R04 |
| Q282 | Interaction and visual friction | Which choices are reinitialized in each launcher? | PROVEN | Executor and profile state are recreated from first AVAILABLE choice; resumeRunId starts empty. | E01/E07/E36/R04 |
| Q283 | Interaction and visual friction | Was five-second unfamiliar-user comprehension tested? | NOT_TESTED | No unfamiliar participant or headed UI session was available. | E01/E07/E36/R04 |
| Q284 | Interaction and visual friction | Can current fatigue or cognitive-load scores be certified? | NOT_TESTED | No current visual observation; user report remains a hypothesis, with code-level density evidence. | E01/E07/E36/R04 |
| Q285 | Interaction and visual friction | Does the context counter equal included items in next Handoff? | CONFUSING | It shows all project Source count, while propose includes excerpt plus explicit chosen IDs. | E01/E07/E36/R04 |
| Q286 | Interaction and visual friction | Does Stop in Terminal mean close the surface or kill the shell? | CONFUSING | The Close/Stop control invokes terminal.stop; navigation/dismissal has separate detach semantics. | E01/E07/E36/R04 |
| Q287 | Agent concept and feasibility | Does WorkSession represent an agent process? | PROVEN | No; it stores navigation state, drafts and append-only Run/Handoff references. | E02/E06/E09/E11/E17/E13 |
| Q288 | Agent concept and feasibility | Does Nodus have an independently owned AgentSession entity? | NOT_IMPLEMENTED | No such schema/service lifecycle was found in audited production entity paths. | E02/E06/E09/E11/E17/E13 |
| Q289 | Agent concept and feasibility | Does durable Codex thread metadata partly support continuation? | PROVEN | Yes; official thread UUID provenance and resume validation exist. | E02/E06/E09/E11/E17/E13 |
| Q290 | Agent concept and feasibility | Can existing PTY technically keep a CLI process alive? | PARTIAL | PTY supports arbitrary input/output during its lifetime; agent-aware management is not implemented. | E02/E06/E09/E11/E17/E13 |
| Q291 | Agent concept and feasibility | Can current adapters transfer Codex narrative directly to Claude automatically? | NOT_IMPLEMENTED | No narrative extraction plus bounded orchestration loop exists. | E02/E06/E09/E11/E17/E13 |
| Q292 | Agent concept and feasibility | Can local artifacts support manual agent-to-agent transfer? | PARTIAL | Explicit Sources/Handoffs and Run logs exist; Result summaries omit narrative and official Claude resume is absent. | E02/E06/E09/E11/E17/E13 |
| Q293 | Agent concept and feasibility | Does current architecture implement recursive agent loops? | NOT_IMPLEMENTED | No automatic agent-to-agent dispatch in inspected execution/Result paths. | E02/E06/E09/E11/E17/E13 |
| Q294 | Agent concept and feasibility | Can provider-backed Conversation be claimed available now? | NOT_IMPLEMENTED | Browser embedding exists; message read/send, remote identity and synchronized history do not. | E02/E06/E09/E11/E17/E13 |
| Q295 | Agent concept and feasibility | What must any future agent orchestration evidence establish? | PARTIAL | Bounded steps, costs, explicit authorization, provenance, stop, project ownership and context isolation; implication only. | E02/E06/E09/E11/E17/E13 |
| Q296 | Agent concept and feasibility | Is a full rewrite requirement established by this audit? | UNKNOWN | Current primitives suggest reusable parts; an implementation feasibility claim needs design/runtime work beyond this audit. | E02/E06/E09/E11/E17/E13 |
| Q297 | API and Gemini exposure | Is the primary API card a registered execution adapter? | NOT_IMPLEMENTED | No api adapter is registered in current core; CONFIGURE has no executable profile target. | E02/E07/E42 |
| Q298 | API and Gemini exposure | Is Gemini registered in core but omitted from primary executor cards? | PROVEN | Yes; GeminiAdapter is registered, while executorChoices only emits Codex, Claude, Shell and API Configure. | E02/E07/E42 |
| Q299 | API and Gemini exposure | Does the execution command description name Gemini despite that primary-card omission? | CONFUSING | Yes; the command advertises Codex/Claude/Gemini while the current primary launcher omits Gemini; headed discoverability not tested. | E02/E07/E42 |
| Q300 | Legacy capture trust and origin | Does node-scoped legacy capture preserve the same trust label as primary propose? | CONFUSING | No; controlled same-content/provider-association fixture produced TRUSTED_LOCAL for legacy capture and UNTRUSTED_DATA for primary propose. | E01/E02/E03/E43/R07 |
| Q301 | Legacy capture trust and origin | Does legacy capture with null conversationSessionId store the local node ID as Handoff source origin? | PROVEN | No; observed Handoff source.id was null despite a validated local node and eligible connection. | E01/E02/E03/E43/R07 |
| Q302 | Legacy capture trust and origin | Can that null legacy origin automatically resolve the originating local Conversation on Run return? | PARTIAL | conversationOrigin follows Handoff source.id and returns null; automatic local return is therefore unavailable on this origin chain. A legacy Run was not executed in this fixture. | E01/E02/E03/E43/R07 |
