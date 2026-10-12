# Persistence map

Embedded SQLite via node:sqlite and Drizzle; foreign_keys=ON, WAL, synchronous=FULL. Artifact bytes live in app-owned local storage. No PostgreSQL or app-owned database child is started. Defaults use Electron userData/nodus.sqlite; audit used a fresh path. Personal paths and raw DB are excluded. [E18/E23/E25]

| Object | Stored where / relationship IDs | Write/update | Owner and restart durability |
| --- | --- | --- | --- |
| Conversation | nodes(type CONVERSATION); Sources metadata.conversationNodeId; optional conversation_sessions(provider metadata) | Node creation; explicit Source creation; visual draft save | Project/local node. History durable; remote history not synchronized. |
| Message | sources(type CONVERSATION_SELECTION), captureMethod LOCAL_USER_MESSAGE; locator reference | Send creates unselected Source; payload/hash or artifact | Local project, durable after core restart; no separate assistant Message object on this path. |
| Source | sources: project_id, locator/trust/selected, payload/hash/artifact/metadata | Explicit capture/selection; compiler resolves current live reference or captured snapshot | Project; historic entity survives deselect. Imported Result starts unselected. |
| Handoff | handoffs and handoff_context_items; origin/destination/connection IDs and manifest | Capture writes snapshot; markSent/markFailed lifecycle updates | Project. Snapshot integrity verified on read; byte artifacts above 256KiB. |
| Run | runs: project_id, terminal_session_id, handoff_id, adapter_id, execution_config, metadata | Created/started/output log appended; lifecycle/UUID/failure metadata updates | Adapter-owned task. Durable; ownerless active state reconciles, not restarted automatically. |
| Result | run_results unique run_id plus local result.json/diff.patch/log/context artifacts | On completion/interruption; no model interpretation | Durable structured outcome. Raw narrative remains separate log. |
| Terminal session | terminal_sessions: project/node UUID, status,cwd,pid,log_path | Spawn/status/exit updates; non-Shell execution also uses this metadata table | Metadata durable; live process/core references are not restart durable. |
| PTY metadata | terminal_sessions plus ProcessManager live map/scrollback; separate terminal log | Native spawn/exit/output callbacks | Live map in memory. Closed transcript reader limited to 2MiB/10000 lines. |
| Provider identity | conversation_sessions and node/provider metadata; browser-specific partition | Association or browser navigation/auth confirmation | Local association and browser storage, not verified remote Conversation UUID; gateway remoteSessionId null. |
| Executor profile | execution_profiles project_id, ID, version, is_default | Seed Quick/Deep/Review; explicit optimistic-version save | Durable project choices; launcher defaults independently computed. |
| Model / effort | execution_profiles.model/reasoning_mode; runs.execution_config snapshot | Explicit profile edit and immutable Run capture | Requested values durable; effective model/effort not ingested. |
| Permission | permission_requests/rules; work_session/project/run/session scopes | Explicit authorization/decision; pending/session rules expired at startup | Scopes distinguish one-shot, session, persistent grants; OS/CLI approval is separate. |
| Usage | Aggregate reads of durable Run/node/context metadata; RAM/CPU sampled on demand | Snapshot cache ~5s; no CLI billing-event ingestion | Operational counts reconstruct; token/cost fields remain null/UNKNOWN_COST. |
| Context relation | Source selection; Handoff items/manifest; Run contextPath; Conversation origin chain | Compile/capture/start; Result-to-Conversation Source creation | Selected context is captured; unchanged contents may be stored again in child Handoff. |
| WorkSession | navigation repository: visual state, drafts, Run/Handoff references, preferences | Versioned save/restore/open; append-only references | Navigation/draft history durable; does not own a live agent process. |

R01: before/after core reopen = five Sources, four Runs, four Results; zero live PTYs. Electron draft/running/stopped-process UI restart remains NOT_TESTED. Schema presence never proves provider authentication or live process continuity.
