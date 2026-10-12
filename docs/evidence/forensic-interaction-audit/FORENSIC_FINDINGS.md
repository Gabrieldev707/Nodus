# Forensic findings

Discovery only. No finding was fixed. Code, runtime and UI-model claims are deliberately distinct; UI_MODEL describes implemented controls, not a current screenshot observation.

## F01 — Conversation

| Required field | Value |
| --- | --- |
| ID | F01 |
| DOMAIN | Conversation |
| OBSERVED_BEHAVIOR | Send persists locally and produces no assistant reply. |
| EXPECTED_OR_USER_MENTAL_MODEL | A Conversation Send may be expected to invoke the associated provider. |
| CODE_MODEL | Source creation with LOCAL_USER_MESSAGE, selected false. |
| RUNTIME_MODEL | R01 Send-equivalent persisted one Source; no Run/PTy. UI click not observed. |
| UI_MODEL | Provider chooser and local-status copy coexist; actual layout not inspected. |
| EVIDENCE | E01/E02/R01 |
| SEVERITY | P1 |
| CONFIDENCE | HIGH_CODE_MEDIUM_USABILITY |
| CLASSIFICATION | CONFUSING |
| POSSIBLE_IMPLICATION | Provider association can be mistaken for provider-backed Send. |
| DO_NOT_FIX_YET | YES |

## F02 — Result

| Required field | Value |
| --- | --- |
| ID | F02 |
| DOMAIN | Result |
| OBSERVED_BEHAVIOR | Agent answer remains in raw log and is absent from imported Result Source. |
| EXPECTED_OR_USER_MENTAL_MODEL | A completed agent answer is available as the next conversation turn/context. |
| CODE_MODEL | Formatter exposes status/files/duration/artifact availability; no narrative field. |
| RUNTIME_MODEL | One real Codex answer token present in log, absent in Source; three Shell output markers also omitted. |
| UI_MODEL | Run/Result cards provide metadata and explicit log access, not a narrative message. |
| EVIDENCE | E02/E09/E10/E23/R01 |
| SEVERITY | P1 |
| CONFIDENCE | HIGH |
| CLASSIFICATION | PROVEN |
| POSSIBLE_IMPLICATION | Metadata-only ping-pong loses the primary textual answer unless explicitly transferred from log. |
| DO_NOT_FIX_YET | YES |

## F03 — Tokens/Usage

| Required field | Value |
| --- | --- |
| ID | F03 |
| DOMAIN | Tokens/Usage |
| OBSERVED_BEHAVIOR | CLI reported 38715 input and 203 output tokens; Usage recorded null. |
| EXPECTED_OR_USER_MENTAL_MODEL | Per-cycle usage represents consumption. |
| CODE_MODEL | Adapter parses vendor thread UUID but does not ingest turn.completed usage. |
| RUNTIME_MODEL | R01 raw CLI usage observed; operational activity has tokens null and UNKNOWN_COST. |
| UI_MODEL | Usage explicitly displays unavailable tokens/cost, while Handoff shows estimated context tokens. |
| EVIDENCE | E03/E09/E30/E31/R01 |
| SEVERITY | P1 |
| CONFIDENCE | HIGH |
| CLASSIFICATION | PARTIAL |
| POSSIBLE_IMPLICATION | Local token estimate cannot establish total model consumption or billing. |
| DO_NOT_FIX_YET | YES |

## F04 — Context

| Required field | Value |
| --- | --- |
| ID | F04 |
| DOMAIN | Context |
| OBSERVED_BEHAVIOR | Content metrics exclude headers, metadata and prompt/CLI instructions. |
| EXPECTED_OR_USER_MENTAL_MODEL | The estimate describes everything a model receives. |
| CODE_MODEL | ceil(content.length/4), summed per item; serialization overhead measured separately. |
| RUNTIME_MODEL | Controlled 99-character excerpt = 25 content estimate, 171 serialized bytes = 43 character estimate. |
| UI_MODEL | Preview says estimated tokens; no total CLI context reconciliation. |
| EVIDENCE | E03/E07/R01 |
| SEVERITY | P2 |
| CONFIDENCE | HIGH |
| CLASSIFICATION | PROVEN |
| POSSIBLE_IMPLICATION | Small estimates may substantially underrepresent actual CLI context. |
| DO_NOT_FIX_YET | YES |

## F05 — Context

| Required field | Value |
| --- | --- |
| ID | F05 |
| DOMAIN | Context |
| OBSERVED_BEHAVIOR | Equal contents with different item IDs compile twice. |
| EXPECTED_OR_USER_MENTAL_MODEL | Selecting the same evidence through multiple entities avoids duplicate context. |
| CODE_MODEL | Identity and ordinal validation; no content hash deduplication. |
| RUNTIME_MODEL | Two 1000-character contents accepted; extra 1000 bytes / 250 estimated tokens. |
| UI_MODEL | Source picker lists entities independently. |
| EVIDENCE | E03/E12/E36/R01 |
| SEVERITY | P2 |
| CONFIDENCE | HIGH |
| CLASSIFICATION | PROVEN |
| POSSIBLE_IMPLICATION | Repeated Sources/excerpt can inflate context without an identity duplicate error. |
| DO_NOT_FIX_YET | YES |

## F06 — Context

| Required field | Value |
| --- | --- |
| ID | F06 |
| DOMAIN | Context |
| OBSERVED_BEHAVIOR | Default Conversation preparation uses the composer text for both instruction and excerpt. |
| EXPECTED_OR_USER_MENTAL_MODEL | Task instruction and supporting context are distinct. |
| CODE_MODEL | Prepare sets instruction=selection; propose stores excerpt and separate instruction; CLI prompt carries instruction again. |
| RUNTIME_MODEL | Three Shell snapshots contained command excerpt; CLI reads supporting file on demand, exact double ingestion not measured. |
| UI_MODEL | First preparation review permits editing instruction but inherits the same text. |
| EVIDENCE | E01/E02/E09/E36/R01 |
| SEVERITY | P2 |
| CONFIDENCE | HIGH_CODE |
| CLASSIFICATION | PARTIAL |
| POSSIBLE_IMPLICATION | N bytes of instruction can exist in prompt plus N bytes of snapshot; model-read duplication is conditional, not proven billing. |
| DO_NOT_FIX_YET | YES |

## F07 — Handoff/Usage

| Required field | Value |
| --- | --- |
| ID | F07 |
| DOMAIN | Handoff/Usage |
| OBSERVED_BEHAVIOR | Every structured execution of a Ready Handoff captures a child snapshot. |
| EXPECTED_OR_USER_MENTAL_MODEL | One cycle equals one prepared transfer. |
| CODE_MODEL | StructuredRunService.start creates another Handoff with HANDOFF origin. |
| RUNTIME_MODEL | Four cycles produced eight prepared and four sent Handoffs; estimates 488 prepared versus 244 transferred. |
| UI_MODEL | Usage distinguishes prepared/transferred but may require understanding two snapshots per cycle. |
| EVIDENCE | E02/E06/E30/R01 |
| SEVERITY | P2 |
| CONFIDENCE | HIGH |
| CLASSIFICATION | CONFUSING |
| POSSIBLE_IMPLICATION | Prepared-token totals are not model-call totals or paid tokens. |
| DO_NOT_FIX_YET | YES |

## F08 — Terminal/Executor

| Required field | Value |
| --- | --- |
| ID | F08 |
| DOMAIN | Terminal/Executor |
| OBSERVED_BEHAVIOR | Non-Shell Runs use terminal_sessions rows without a live ProcessManager PTY. |
| EXPECTED_OR_USER_MENTAL_MODEL | Terminal session means a real interactive shell. |
| CODE_MODEL | CLI metadata session created with nodeId null; Codex child is piped. |
| RUNTIME_MODEL | Codex launched while ProcessManager live PTY count was zero. |
| UI_MODEL | Run details refer to Terminal/session concepts; free Terminal is a separate surface. |
| EVIDENCE | E02/E06/E09/E23/R01 |
| SEVERITY | P1 |
| CONFIDENCE | HIGH |
| CLASSIFICATION | CONFUSING |
| POSSIBLE_IMPLICATION | Shared metadata naming can obscure stdin capability and process ownership. |
| DO_NOT_FIX_YET | YES |

## F09 — Agent continuity

| Required field | Value |
| --- | --- |
| ID | F09 |
| DOMAIN | Agent continuity |
| OBSERVED_BEHAVIOR | Official Codex thread UUID is durable, but the child has no live second-turn input. |
| EXPECTED_OR_USER_MENTAL_MODEL | Continue means retain the same interactive process. |
| CODE_MODEL | supportsResume true, supportsInteractiveInput false; exec resume creates another child. |
| RUNTIME_MODEL | One real new thread ID persisted; live resume was not run in this audit. |
| UI_MODEL | Advanced continuation requires manually entering previous Run ID. |
| EVIDENCE | E07/E09/E11/R01 |
| SEVERITY | P2 |
| CONFIDENCE | HIGH_CODE |
| CLASSIFICATION | PARTIAL |
| POSSIBLE_IMPLICATION | Neither no-durable-session nor persistent-interactive-agent describes the complete current reality. |
| DO_NOT_FIX_YET | YES |

## F10 — Defaults

| Required field | Value |
| --- | --- |
| ID | F10 |
| DOMAIN | Defaults |
| OBSERVED_BEHAVIOR | Launcher recreates executor/profile selection from first available choice. |
| EXPECTED_OR_USER_MENTAL_MODEL | Unchanged choices need not be reselected every cycle. |
| CODE_MODEL | ExecuteWithDialog initializes codex and preferred AVAILABLE choice; profile default seeded as Quick/Shell. |
| RUNTIME_MODEL | No headed repeated-selection count. |
| UI_MODEL | Default profile and preferred launcher executor are separate concepts. |
| EVIDENCE | E07/E08 |
| SEVERITY | P2 |
| CONFIDENCE | HIGH_CODE_MEDIUM_USABILITY |
| CLASSIFICATION | CONFUSING |
| POSSIBLE_IMPLICATION | Project profile durability does not guarantee last-used launcher choice continuity. |
| DO_NOT_FIX_YET | YES |

## F11 — Long sessions

| Required field | Value |
| --- | --- |
| ID | F11 |
| DOMAIN | Long sessions |
| OBSERVED_BEHAVIOR | Full timeline is repeatedly queried and mapped into DOM. |
| EXPECTED_OR_USER_MENTAL_MODEL | Long conversation cost is bounded/paginated. |
| CODE_MODEL | 1500ms poll; listByProject filtering; events.map with no virtualization in this component. |
| RUNTIME_MODEL | 200-message compiler fixture succeeded; UI render latency was not measured. |
| UI_MODEL | All local events are presented together. |
| EVIDENCE | E01/E02/E40/R01 |
| SEVERITY | P2 |
| CONFIDENCE | HIGH_CODE |
| CLASSIFICATION | PARTIAL |
| POSSIBLE_IMPLICATION | UI/DB work can grow with stored project history even when model snapshot does not. |
| DO_NOT_FIX_YET | YES |

## F12 — Context indicator

| Required field | Value |
| --- | --- |
| ID | F12 |
| DOMAIN | Context indicator |
| OBSERVED_BEHAVIOR | Composer counts all project Sources, not chosen transfer items. |
| EXPECTED_OR_USER_MENTAL_MODEL | Context counter describes what the next executor sees. |
| CODE_MODEL | availableSourceCount = project Sources; contextIds separately controls propose. |
| RUNTIME_MODEL | R01 explicit selection excluded unselected local messages; counter itself not visually observed. |
| UI_MODEL | Counter shares composer with selected-Result indicator and Prepare. |
| EVIDENCE | E01/E02/E36/R01 |
| SEVERITY | P2 |
| CONFIDENCE | HIGH_CODE |
| CLASSIFICATION | CONFUSING |
| POSSIBLE_IMPLICATION | Available context inventory can be read as active inclusion. |
| DO_NOT_FIX_YET | YES |

## F13 — Background polling

| Required field | Value |
| --- | --- |
| ID | F13 |
| DOMAIN | Background polling |
| OBSERVED_BEHAVIOR | A mounted terminal with stopped session metadata keeps refreshing. |
| EXPECTED_OR_USER_MENTAL_MODEL | Closing the process stops recurring surface work. |
| CODE_MODEL | 750ms timer only checks session existence, not live state. |
| RUNTIME_MODEL | No headed stopped-terminal idle timing. |
| UI_MODEL | Stopped output is still visible historical content. |
| EVIDENCE | E01/E20 |
| SEVERITY | P2 |
| CONFIDENCE | HIGH_CODE |
| CLASSIFICATION | PARTIAL |
| POSSIBLE_IMPLICATION | No live PTY does not mean no renderer polling. |
| DO_NOT_FIX_YET | YES |

## F14 — Listener lifecycle

| Required field | Value |
| --- | --- |
| ID | F14 |
| DOMAIN | Listener lifecycle |
| OBSERVED_BEHAVIOR | TerminalOutputStream waits until return; native exit does not itself close this output iterator. |
| EXPECTED_OR_USER_MENTAL_MODEL | PTY exit releases all observation waiters immediately. |
| CODE_MODEL | Stream receives only output events and is closed on return; main detach/disposal returns iterators. |
| RUNTIME_MODEL | Native close/PID cleanup observed; no renderer reload waiter-count measurement. |
| UI_MODEL | Renderer polls status then detaches on xterm lifecycle cleanup. |
| EVIDENCE | E15/E16/E27/R03 |
| SEVERITY | P2 |
| CONFIDENCE | HIGH_CODE |
| CLASSIFICATION | PARTIAL |
| POSSIBLE_IMPLICATION | Unusual reload/detach paths need runtime waiter evidence; a leak is not proven. |
| DO_NOT_FIX_YET | YES |

## F15 — Memory retention

| Required field | Value |
| --- | --- |
| ID | F15 |
| DOMAIN | Memory retention |
| OBSERVED_BEHAVIOR | Run context summaries and terminal historical metadata stay in in-memory maps. |
| EXPECTED_OR_USER_MENTAL_MODEL | Finished entities do not retain runtime state indefinitely. |
| CODE_MODEL | contextByRun and ProcessManager.history have no observed eviction policy. |
| RUNTIME_MODEL | Bounded PTY cycles reclaimed created shells; long-lifetime heap growth was not measured. |
| UI_MODEL | Historical summaries remain accessible; no retention limits exposed. |
| EVIDENCE | E06/E16/R03 |
| SEVERITY | P2 |
| CONFIDENCE | HIGH_CODE |
| CLASSIFICATION | PARTIAL |
| POSSIBLE_IMPLICATION | Retained metadata is a plausible growth source, not demonstrated process leak. |
| DO_NOT_FIX_YET | YES |

## F16 — State/capabilities

| Required field | Value |
| --- | --- |
| ID | F16 |
| DOMAIN | State/capabilities |
| OBSERVED_BEHAVIOR | Shared schema includes SUSPENDED and WAITING_FOR_INPUT beyond implemented interactive capabilities. |
| EXPECTED_OR_USER_MENTAL_MODEL | A listed lifecycle state means a usable pause/input action. |
| CODE_MODEL | ProcessManager explicitly rejects suspend/resume; Codex stdin ignore. |
| RUNTIME_MODEL | No pause/interactive prompt test attempted. |
| UI_MODEL | Current free Terminal only exposes Start/Interrupt/Close; schema states are not controls. |
| EVIDENCE | E01/E09/E16/E22 |
| SEVERITY | P2 |
| CONFIDENCE | HIGH_CODE |
| CLASSIFICATION | CONFUSING |
| POSSIBLE_IMPLICATION | State vocabulary requires capability-specific interpretation. |
| DO_NOT_FIX_YET | YES |

## F17 — Providers

| Required field | Value |
| --- | --- |
| ID | F17 |
| DOMAIN | Providers |
| OBSERVED_BEHAVIOR | Provider browser persistence is distinct from remote message/session identity. |
| EXPECTED_OR_USER_MENTAL_MODEL | Provider association means synchronized assistant conversation. |
| CODE_MODEL | Persistent Electron partition; gateway remoteSessionId null; no privileged extraction/send. |
| RUNTIME_MODEL | No provider auth or remote message operation tested. |
| UI_MODEL | Provider choices expose browser/open/auth controls beside local composer. |
| EVIDENCE | E01/E32/E33/E34 |
| SEVERITY | P1 |
| CONFIDENCE | HIGH_CODE_MEDIUM_USABILITY |
| CLASSIFICATION | CONFUSING |
| POSSIBLE_IMPLICATION | The local timeline cannot be treated as mirrored provider history. |
| DO_NOT_FIX_YET | YES |

## F18 — Claude Code

| Required field | Value |
| --- | --- |
| ID | F18 |
| DOMAIN | Claude Code |
| OBSERVED_BEHAVIOR | Adapter exists but installed/live availability was absent. |
| EXPECTED_OR_USER_MENTAL_MODEL | Visible executor identity means qualified interactive Claude CLI. |
| CODE_MODEL | Print adapter, no interactive input and no resume. |
| RUNTIME_MODEL | Claude command not found; no install or paid call. |
| UI_MODEL | Choice availability is version detection; unavailable does not mean missing implementation. |
| EVIDENCE | E07/E13/E14 |
| SEVERITY | P2 |
| CONFIDENCE | HIGH_CODE |
| CLASSIFICATION | BLOCKED_BY_CONFIG |
| POSSIBLE_IMPLICATION | Implemented and usable are different capability states. |
| DO_NOT_FIX_YET | YES |

## F19 — Cost bounds

| Required field | Value |
| --- | --- |
| ID | F19 |
| DOMAIN | Cost bounds |
| OBSERVED_BEHAVIOR | One visible Run starts one CLI, with unknown internal model-call count. |
| EXPECTED_OR_USER_MENTAL_MODEL | One click can be budgeted as one paid inference. |
| CODE_MODEL | Run deadline ten minutes; no per-project currency or model-request counter. |
| RUNTIME_MODEL | One turn.completed usage event observed, underlying requests/tools/retries not counted. |
| UI_MODEL | Usage reports unknown, not reconciled CLI billing. |
| EVIDENCE | E09/E10/E28/E30/R01 |
| SEVERITY | P1 |
| CONFIDENCE | HIGH_LIMIT |
| CLASSIFICATION | UNKNOWN |
| POSSIBLE_IMPLICATION | No evidence supports a universal one-call/one-charge guarantee. |
| DO_NOT_FIX_YET | YES |

## F20 — Source boundary

| Required field | Value |
| --- | --- |
| ID | F20 |
| DOMAIN | Source boundary |
| OBSERVED_BEHAVIOR | Untrusted trust metadata is serialized, not proof of model isolation. |
| EXPECTED_OR_USER_MENTAL_MODEL | Compilation makes external text unable to influence tool instructions. |
| CODE_MODEL | Explicit review, scoped ownership, hashing/redaction; content still enters supporting snapshot. |
| RUNTIME_MODEL | No exploit or adversarial model test performed. |
| UI_MODEL | Review shows manifest/exact payload and excluded content. |
| EVIDENCE | E03/E07/E12/E36 |
| SEVERITY | P1 |
| CONFIDENCE | HIGH_LIMIT |
| CLASSIFICATION | PARTIAL |
| POSSIBLE_IMPLICATION | Capture integrity and human review do not demonstrate prompt-injection resistance. |
| DO_NOT_FIX_YET | YES |

## F21 — Native audit tooling

| Required field | Value |
| --- | --- |
| ID | F21 |
| DOMAIN | Native audit tooling |
| OBSERVED_BEHAVIOR | Native UI initialization failed before observing the product. |
| EXPECTED_OR_USER_MENTAL_MODEL | Required headed dogfood, visual scores and actual click counts are measured. |
| CODE_MODEL | Product source unchanged; kernel itself fails during sandbox setup. |
| RUNTIME_MODEL | Repeated error: helper_unknown_error: setup refresh had errors, including after explicit reset. |
| UI_MODEL | No current screenshot or interactive observation available. |
| EVIDENCE | R04 |
| SEVERITY | P1 |
| CONFIDENCE | HIGH |
| CLASSIFICATION | BLOCKED_BY_ENVIRONMENT |
| POSSIBLE_IMPLICATION | Audit cannot be marked fully complete or UX qualified. |
| DO_NOT_FIX_YET | YES |

## F22 — ConPTY audit environment

| Required field | Value |
| --- | --- |
| ID | F22 |
| DOMAIN | ConPTY audit environment |
| OBSERVED_BEHAVIOR | AttachConsole helper errors occurred during direct-core terminal cleanup. |
| EXPECTED_OR_USER_MENTAL_MODEL | Native terminal closure is consistently clean in this environment. |
| CODE_MODEL | node-pty console-list helper emitted AttachConsole failed. |
| RUNTIME_MODEL | Actual safe commands succeeded and all ten created shell PIDs disappeared; helper/root-console overhead distinguished. |
| UI_MODEL | Packaged free Terminal UI was not exercised. |
| EVIDENCE | R01/R03/R04 |
| SEVERITY | P2 |
| CONFIDENCE | HIGH_OBSERVATION_LOW_ATTRIBUTION |
| CLASSIFICATION | BLOCKED_BY_ENVIRONMENT |
| POSSIBLE_IMPLICATION | Preserve diagnostic; attribution to packaged product remains unknown. |
| DO_NOT_FIX_YET | YES |

## F23 — Regression baseline

| Required field | Value |
| --- | --- |
| ID | F23 |
| DOMAIN | Regression baseline |
| OBSERVED_BEHAVIOR | Broad product lint has one pre-existing consistent-type-imports violation. |
| EXPECTED_OR_USER_MENTAL_MODEL | Minimum lint gate is green. |
| CODE_MODEL | codex-byte-stream.test.ts line 4 uses import() type annotation. |
| RUNTIME_MODEL | 93 focused tests and isolated build passed; lint FAIL with one diagnostic over 388 product files. |
| UI_MODEL | No UI implication established. |
| EVIDENCE | E41/R05 |
| SEVERITY | P2 |
| CONFIDENCE | HIGH |
| CLASSIFICATION | PROVEN |
| POSSIBLE_IMPLICATION | Audit publication must disclose inherited lint failure instead of repairing during discovery. |
| DO_NOT_FIX_YET | YES |

## F24 — API executor exposure

| Required field | Value |
| --- | --- |
| ID | F24 |
| DOMAIN | API executor exposure |
| OBSERVED_BEHAVIOR | Primary API card is CONFIGURE, with no registered api execution adapter. |
| EXPECTED_OR_USER_MENTAL_MODEL | An executor choice provides a callable execution target after configuration. |
| CODE_MODEL | executorChoices returns api/configure/profileId null; core registers only shell/codex/claude/gemini. |
| RUNTIME_MODEL | No API execution or provider configuration attempt in current audit. |
| UI_MODEL | API card explicitly says Configure; it is not a qualified executor. |
| EVIDENCE | E02/E07/E42 |
| SEVERITY | P2 |
| CONFIDENCE | HIGH_CODE |
| CLASSIFICATION | NOT_IMPLEMENTED |
| POSSIBLE_IMPLICATION | Distinguish API-labelled UI configuration affordance from a functioning provider-backed Conversation/executor. |
| DO_NOT_FIX_YET | YES |

## F25 — Gemini capability exposure

| Required field | Value |
| --- | --- |
| ID | F25 |
| DOMAIN | Gemini capability exposure |
| OBSERVED_BEHAVIOR | Gemini core adapter is absent from primary executor cards while command description names it. |
| EXPECTED_OR_USER_MENTAL_MODEL | Advertised structured Gemini execution is discoverable through the normal executor launcher. |
| CODE_MODEL | GeminiAdapter registered; availableAiProfiles recognizes it; executorChoices emits only codex/claude/shell/api. |
| RUNTIME_MODEL | No headed Gemini launch/discovery test or real Gemini call. |
| UI_MODEL | Structured command description advertises Codex, Claude Code or Gemini; primary cards omit Gemini. |
| EVIDENCE | E02/E07/E29/E42 |
| SEVERITY | P2 |
| CONFIDENCE | HIGH_CODE_MEDIUM_USABILITY |
| CLASSIFICATION | CONFUSING |
| POSSIBLE_IMPLICATION | Implemented adapter capability and primary launcher exposure differ; preserve this code/UI gap without inventing runtime behavior. |
| DO_NOT_FIX_YET | YES |

## F26 — Legacy context trust

| Required field | Value |
| --- | --- |
| ID | F26 |
| DOMAIN | Legacy context trust |
| OBSERVED_BEHAVIOR | Same associated provider/text receives different trust labels through primary versus legacy capture. |
| EXPECTED_OR_USER_MENTAL_MODEL | External-associated excerpt trust is consistent across local transfer paths. |
| CODE_MODEL | Primary propose explicitly sets UNTRUSTED_DATA; generic/node-scoped legacy bridge omits trust and ContextService defaults TRUSTED_LOCAL. |
| RUNTIME_MODEL | R07 controlled same-content fixture reproduced both labels, including eligible node-scoped capture, with zero Runs/PTys/provider calls. |
| UI_MODEL | Primary Prepare and Context-panel Add to Handoff are distinct controls; current visual inspection remains blocked. |
| EVIDENCE | E01/E02/E03/E43/R07 |
| SEVERITY | P1 |
| CONFIDENCE | HIGH_ASYMMETRY_UNKNOWN_POLICY_INTENT |
| CLASSIFICATION | CONFUSING |
| POSSIBLE_IMPLICATION | Manifest trust can depend on chosen transfer path; no privilege escalation or model bypass was tested or claimed. |
| DO_NOT_FIX_YET | YES |

## F27 — Legacy Conversation provenance

| Required field | Value |
| --- | --- |
| ID | F27 |
| DOMAIN | Legacy Conversation provenance |
| OBSERVED_BEHAVIOR | Eligible node-scoped capture stored source.id null when UI input conversationSessionId is null. |
| EXPECTED_OR_USER_MENTAL_MODEL | Local execution provenance resolves the originating Conversation for automatic Result return. |
| CODE_MODEL | Bridge writes conversationSessionId as origin, ignoring nodeId; conversationOrigin traverses source.id and returns null for this capture. |
| RUNTIME_MODEL | R07 observed null source.id with valid local node/connection; legacy Run return was not executed. |
| UI_MODEL | Context-panel capture passes null remote session; primary Prepare instead persists local node.id. |
| EVIDENCE | E01/E02/E43/R07 |
| SEVERITY | P1 |
| CONFIDENCE | HIGH_ORIGIN_FACT_PARTIAL_RETURN_BEHAVIOR |
| CLASSIFICATION | PARTIAL |
| POSSIBLE_IMPLICATION | Automatic return path cannot derive local node from this origin chain; manual addResultToConversation remains available. |
| DO_NOT_FIX_YET | YES |
