# Current workflow complexity

Actual interaction cost is NOT_TESTED because R04 blocks UI input/observation. Source-derived button lower bounds are scenario-specific, exclude typing, and must not be published as measured clicks. They show existing procedures without claiming which review is unnecessary.

| Journey | Initial condition | Code-derived procedural steps | Buttons lower bound | Surfaces | Step class |
| --- | --- | --- | --- | --- | --- |
| A: Project → normal Send | Existing Conversation node | Choose/focus Conversation; enter text; Send (or Ctrl+Enter) | 2 | Conversation | USER_INTENT_REQUIRED |
| B: Saved normal message → Codex execution | Existing Codex CLI/profile available | Message Prepare; composer Prepare; Prepare Handoff; Preview Handoff; Run; permission if prompted | 5 + conditional permission | Conversation → preparation dialog → inline execution review → conditional permission | USER_INTENT_REQUIRED; ARCHITECTURE_REQUIRED; SECURITY_REQUIRED |
| C: Saved normal message → Shell execution | Existing Shell profile | As B, select Shell if needed; shell instruction must be explicit executable command | 5 + executor selection + conditional permission | Same as B | USER_INTENT_REQUIRED; CONFIG_REQUIRED; SECURITY_REQUIRED |
| D: Completed Result → send follow-up | Same Conversation open | Enter follow-up; Send | 1 | Conversation | USER_INTENT_REQUIRED |
| E: Completed Result → execute follow-up | Same Conversation open; optional Result context | Optional Use Result; enter instruction; Prepare; Prepare Handoff; Preview; Run; permission | 4 + optional Use Result + conditional permission | Conversation → preparation dialog → inline review → conditional permission | USER_INTENT_REQUIRED; ARCHITECTURE_REQUIRED; SECURITY_REQUIRED |
| F: Project → free Shell | Existing Terminal node | Choose/focus Terminal; Start; permission if prompted | 2 + conditional permission | Project → Terminal → conditional permission | USER_INTENT_REQUIRED; SECURITY_REQUIRED |
| G: Project → Codex interactive surface | None exists as agent launcher | NOT_IMPLEMENTED; Run is noninteractive; free Shell could manually run installed CLI, unqualified |  | NOT_IMPLEMENTED | UNKNOWN |
| H: Terminal → new session | Existing stopped node | Start; permission if prompted | 1 + conditional permission | Terminal | USER_INTENT_REQUIRED; SECURITY_REQUIRED |
| I: Terminal → second live session | Current node already live | Current node rejects another live session; create/select another Terminal node then Start |  | Canvas/node creation + Terminal | ARCHITECTURE_REQUIRED; USER_INTENT_REQUIRED |
| J: Stop executor | Owned active Run accessible | Stop in existing Run/Environment control; terminate authorization if required | 1 + conditional permission | Run/Environment → conditional permission | USER_INTENT_REQUIRED; SECURITY_REQUIRED |

| Workflow | Technical concepts | Permissions | LLM calls | Processes |
| --- | --- | --- | --- | --- |
| Send | Conversation/Source association is mostly hidden; local/provider distinction exposed | No execution permission | 0 | No new executor child |
| Conversation execution | Handoff, context Source, executor/profile, Run, Result, snapshot, permission; optional vendor resume | Explicit transfer review + scoped start; inner CLI approval separate | Shell 0; AI CLI internal unknown | Shell own PTY or spawned AI CLI |
| Result follow-up | Operational Result vs narrative log; explicit context ID | Fresh start authorization if scope demands it | No call on selection; next executor independent | New Run child; official resume can retain vendor history but not process |
| Free Shell | Project/cwd, Shell, Terminal session; no Handoff/Source required | Start/interrupt/terminate as scoped | 0 Nodus LLM until user manually launches own AI command | Native interactive shell + helper |
| Capture Source | Source/trust/context vs durable History capture | Explicit transfer consent for external action where configured | Local capture 0; connector request distinct | No dedicated Source process |

Security-required: explicit recipient/payload review, immutable execution snapshot validation, scoped process/integration approval. User-intent-required: choosing text, recipient/command, Result context and continuation. Configuration-required: available installed CLI, valid profile/model. Architecture-required: current snapshot/Handoff/Run representation. UX_ARTIFACT/REDUNDANT judgments beyond these code-defined duplications need headed evidence; do not automatically mark security review as bad UX.
