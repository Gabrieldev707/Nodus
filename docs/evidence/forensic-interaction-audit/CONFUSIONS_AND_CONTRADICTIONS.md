# Confusions and contradictions

The strongest proven mismatch in the intended workflow is narrative loss: actual agent answer in log, operational Result Source without that answer (F02). The strongest terminology ambiguity is non-PTY CLI sessions represented in terminal_sessions (F08). Current native UI observation is blocked, so no forced three-way code/UI/runtime contradiction is invented. CONTRADICTIONS_CONFIRMED = 0; this does not prove their absence.

## F01

| Required field | Value |
| --- | --- |
| ID | F01 |
| WHAT_IS_CONFUSING | Send persists locally and produces no assistant reply. |
| WHY | A Conversation Send may be expected to invoke the associated provider. |
| CODE_SAYS | Source creation with LOCAL_USER_MESSAGE, selected false. |
| UI_SAYS | Provider chooser and local-status copy coexist; actual layout not inspected. |
| RUNTIME_SAYS | R01 Send-equivalent persisted one Source; no Run/PTy. UI click not observed. |
| RISK | Provider association can be mistaken for provider-backed Send. |
| WHAT_EVIDENCE_IS_MISSING | Headed zero-knowledge user journey/current screenshots; additional capability runtime tests where indicated. |
| EVIDENCE | E01/E02/R01 |

## F02

| Required field | Value |
| --- | --- |
| ID | F02 |
| WHAT_IS_CONFUSING | Agent answer remains in raw log and is absent from imported Result Source. |
| WHY | A completed agent answer is available as the next conversation turn/context. |
| CODE_SAYS | Formatter exposes status/files/duration/artifact availability; no narrative field. |
| UI_SAYS | Run/Result cards provide metadata and explicit log access, not a narrative message. |
| RUNTIME_SAYS | One real Codex answer token present in log, absent in Source; three Shell output markers also omitted. |
| RISK | Metadata-only ping-pong loses the primary textual answer unless explicitly transferred from log. |
| WHAT_EVIDENCE_IS_MISSING | Headed zero-knowledge user journey/current screenshots; additional capability runtime tests where indicated. |
| EVIDENCE | E02/E09/E10/E23/R01 |

## F07

| Required field | Value |
| --- | --- |
| ID | F07 |
| WHAT_IS_CONFUSING | Every structured execution of a Ready Handoff captures a child snapshot. |
| WHY | One cycle equals one prepared transfer. |
| CODE_SAYS | StructuredRunService.start creates another Handoff with HANDOFF origin. |
| UI_SAYS | Usage distinguishes prepared/transferred but may require understanding two snapshots per cycle. |
| RUNTIME_SAYS | Four cycles produced eight prepared and four sent Handoffs; estimates 488 prepared versus 244 transferred. |
| RISK | Prepared-token totals are not model-call totals or paid tokens. |
| WHAT_EVIDENCE_IS_MISSING | Headed zero-knowledge user journey/current screenshots; additional capability runtime tests where indicated. |
| EVIDENCE | E02/E06/E30/R01 |

## F08

| Required field | Value |
| --- | --- |
| ID | F08 |
| WHAT_IS_CONFUSING | Non-Shell Runs use terminal_sessions rows without a live ProcessManager PTY. |
| WHY | Terminal session means a real interactive shell. |
| CODE_SAYS | CLI metadata session created with nodeId null; Codex child is piped. |
| UI_SAYS | Run details refer to Terminal/session concepts; free Terminal is a separate surface. |
| RUNTIME_SAYS | Codex launched while ProcessManager live PTY count was zero. |
| RISK | Shared metadata naming can obscure stdin capability and process ownership. |
| WHAT_EVIDENCE_IS_MISSING | Headed zero-knowledge user journey/current screenshots; additional capability runtime tests where indicated. |
| EVIDENCE | E02/E06/E09/E23/R01 |

## F09

| Required field | Value |
| --- | --- |
| ID | F09 |
| WHAT_IS_CONFUSING | Official Codex thread UUID is durable, but the child has no live second-turn input. |
| WHY | Continue means retain the same interactive process. |
| CODE_SAYS | supportsResume true, supportsInteractiveInput false; exec resume creates another child. |
| UI_SAYS | Advanced continuation requires manually entering previous Run ID. |
| RUNTIME_SAYS | One real new thread ID persisted; live resume was not run in this audit. |
| RISK | Neither no-durable-session nor persistent-interactive-agent describes the complete current reality. |
| WHAT_EVIDENCE_IS_MISSING | Headed zero-knowledge user journey/current screenshots; additional capability runtime tests where indicated. |
| EVIDENCE | E07/E09/E11/R01 |

## F10

| Required field | Value |
| --- | --- |
| ID | F10 |
| WHAT_IS_CONFUSING | Launcher recreates executor/profile selection from first available choice. |
| WHY | Unchanged choices need not be reselected every cycle. |
| CODE_SAYS | ExecuteWithDialog initializes codex and preferred AVAILABLE choice; profile default seeded as Quick/Shell. |
| UI_SAYS | Default profile and preferred launcher executor are separate concepts. |
| RUNTIME_SAYS | No headed repeated-selection count. |
| RISK | Project profile durability does not guarantee last-used launcher choice continuity. |
| WHAT_EVIDENCE_IS_MISSING | Headed zero-knowledge user journey/current screenshots; additional capability runtime tests where indicated. |
| EVIDENCE | E07/E08 |

## F12

| Required field | Value |
| --- | --- |
| ID | F12 |
| WHAT_IS_CONFUSING | Composer counts all project Sources, not chosen transfer items. |
| WHY | Context counter describes what the next executor sees. |
| CODE_SAYS | availableSourceCount = project Sources; contextIds separately controls propose. |
| UI_SAYS | Counter shares composer with selected-Result indicator and Prepare. |
| RUNTIME_SAYS | R01 explicit selection excluded unselected local messages; counter itself not visually observed. |
| RISK | Available context inventory can be read as active inclusion. |
| WHAT_EVIDENCE_IS_MISSING | Headed zero-knowledge user journey/current screenshots; additional capability runtime tests where indicated. |
| EVIDENCE | E01/E02/E36/R01 |

## F16

| Required field | Value |
| --- | --- |
| ID | F16 |
| WHAT_IS_CONFUSING | Shared schema includes SUSPENDED and WAITING_FOR_INPUT beyond implemented interactive capabilities. |
| WHY | A listed lifecycle state means a usable pause/input action. |
| CODE_SAYS | ProcessManager explicitly rejects suspend/resume; Codex stdin ignore. |
| UI_SAYS | Current free Terminal only exposes Start/Interrupt/Close; schema states are not controls. |
| RUNTIME_SAYS | No pause/interactive prompt test attempted. |
| RISK | State vocabulary requires capability-specific interpretation. |
| WHAT_EVIDENCE_IS_MISSING | Headed zero-knowledge user journey/current screenshots; additional capability runtime tests where indicated. |
| EVIDENCE | E01/E09/E16/E22 |

## F17

| Required field | Value |
| --- | --- |
| ID | F17 |
| WHAT_IS_CONFUSING | Provider browser persistence is distinct from remote message/session identity. |
| WHY | Provider association means synchronized assistant conversation. |
| CODE_SAYS | Persistent Electron partition; gateway remoteSessionId null; no privileged extraction/send. |
| UI_SAYS | Provider choices expose browser/open/auth controls beside local composer. |
| RUNTIME_SAYS | No provider auth or remote message operation tested. |
| RISK | The local timeline cannot be treated as mirrored provider history. |
| WHAT_EVIDENCE_IS_MISSING | Headed zero-knowledge user journey/current screenshots; additional capability runtime tests where indicated. |
| EVIDENCE | E01/E32/E33/E34 |

## F19

| Required field | Value |
| --- | --- |
| ID | F19 |
| WHAT_IS_CONFUSING | One visible Run starts one CLI, with unknown internal model-call count. |
| WHY | One click can be budgeted as one paid inference. |
| CODE_SAYS | Run deadline ten minutes; no per-project currency or model-request counter. |
| UI_SAYS | Usage reports unknown, not reconciled CLI billing. |
| RUNTIME_SAYS | One turn.completed usage event observed, underlying requests/tools/retries not counted. |
| RISK | No evidence supports a universal one-call/one-charge guarantee. |
| WHAT_EVIDENCE_IS_MISSING | Headed zero-knowledge user journey/current screenshots; additional capability runtime tests where indicated. |
| EVIDENCE | E09/E10/E28/E30/R01 |

## F24

| Required field | Value |
| --- | --- |
| ID | F24 |
| WHAT_IS_CONFUSING | Primary API card is CONFIGURE, with no registered api execution adapter. |
| WHY | An executor choice provides a callable execution target after configuration. |
| CODE_SAYS | executorChoices returns api/configure/profileId null; core registers only shell/codex/claude/gemini. |
| UI_SAYS | API card explicitly says Configure; it is not a qualified executor. |
| RUNTIME_SAYS | No API execution or provider configuration attempt in current audit. |
| RISK | Distinguish API-labelled UI configuration affordance from a functioning provider-backed Conversation/executor. |
| WHAT_EVIDENCE_IS_MISSING | Headed zero-knowledge user journey/current screenshots; additional capability runtime tests where indicated. |
| EVIDENCE | E02/E07/E42 |

## F25

| Required field | Value |
| --- | --- |
| ID | F25 |
| WHAT_IS_CONFUSING | Gemini core adapter is absent from primary executor cards while command description names it. |
| WHY | Advertised structured Gemini execution is discoverable through the normal executor launcher. |
| CODE_SAYS | GeminiAdapter registered; availableAiProfiles recognizes it; executorChoices emits only codex/claude/shell/api. |
| UI_SAYS | Structured command description advertises Codex, Claude Code or Gemini; primary cards omit Gemini. |
| RUNTIME_SAYS | No headed Gemini launch/discovery test or real Gemini call. |
| RISK | Implemented adapter capability and primary launcher exposure differ; preserve this code/UI gap without inventing runtime behavior. |
| WHAT_EVIDENCE_IS_MISSING | Headed zero-knowledge user journey/current screenshots; additional capability runtime tests where indicated. |
| EVIDENCE | E02/E07/E29/E42 |

## F26

| Required field | Value |
| --- | --- |
| ID | F26 |
| WHAT_IS_CONFUSING | Same associated provider/text receives different trust labels through primary versus legacy capture. |
| WHY | External-associated excerpt trust is consistent across local transfer paths. |
| CODE_SAYS | Primary propose explicitly sets UNTRUSTED_DATA; generic/node-scoped legacy bridge omits trust and ContextService defaults TRUSTED_LOCAL. |
| UI_SAYS | Primary Prepare and Context-panel Add to Handoff are distinct controls; current visual inspection remains blocked. |
| RUNTIME_SAYS | R07 controlled same-content fixture reproduced both labels, including eligible node-scoped capture, with zero Runs/PTys/provider calls. |
| RISK | Manifest trust can depend on chosen transfer path; no privilege escalation or model bypass was tested or claimed. |
| WHAT_EVIDENCE_IS_MISSING | Headed zero-knowledge user journey/current screenshots; additional capability runtime tests where indicated. |
| EVIDENCE | E01/E02/E03/E43/R07 |

## F27

| Required field | Value |
| --- | --- |
| ID | F27 |
| WHAT_IS_CONFUSING | Eligible node-scoped capture stored source.id null when UI input conversationSessionId is null. |
| WHY | Local execution provenance resolves the originating Conversation for automatic Result return. |
| CODE_SAYS | Bridge writes conversationSessionId as origin, ignoring nodeId; conversationOrigin traverses source.id and returns null for this capture. |
| UI_SAYS | Context-panel capture passes null remote session; primary Prepare instead persists local node.id. |
| RUNTIME_SAYS | R07 observed null source.id with valid local node/connection; legacy Run return was not executed. |
| RISK | Automatic return path cannot derive local node from this origin chain; manual addResultToConversation remains available. |
| WHAT_EVIDENCE_IS_MISSING | Headed zero-knowledge user journey/current screenshots; additional capability runtime tests where indicated. |
| EVIDENCE | E01/E02/E43/R07 |
