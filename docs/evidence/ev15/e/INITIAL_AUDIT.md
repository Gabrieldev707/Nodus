# EV15-E initial audit — before changes

Baseline: `8aefd898712dc31fffe7a56f0df0fa7a71ad7eb4`, branch `codex/ev14-full-regression-product-audit`, upstream 0/0, no tracked modifications. Existing EV14 untracked evidence is excluded. EV15-C/D and all EV14 frozen artifacts remain historical evidence.

## Existing owners

| State | Authoritative owner and lifecycle |
| --- | --- |
| Projects, nodes, connections, Canvas documents | SQLite repositories; Drizzle with foreign keys, WAL and synchronous FULL |
| Conversation local drafts, focus, viewport, selections | Versioned WorkSession visual; renderer debounced checkpoint and explicit close flush gate |
| History | Immutable archive records/trigger; no reconstruction from live provider pages |
| Files selection, Sources, saved Notes/Diagram | Existing context repositories; paths re-read when compiling, historical Handoff remains immutable |
| Library favorites, My Library, Paths, durable Builder drafts | Existing Library repository, immutable Blueprint versions; form edits before explicit draft save are transient |
| Handoffs and Results | Existing workflow repositories and artifact files; process PID is observational metadata, official Codex session UUID is a separate contract |
| Runtime recovery | Recovery epoch and startup reconciler; terminal/browser ownership exists only in the current runtime |
| Permissions | Capability-scoped Core service and SQLite rules/requests; visible remove-rule action in Permission Center |
| Remote consent | One-use expiring in-memory preview; configuration is atomic profile JSON, credential is Electron safeStorage encrypted file |
| Provider metadata | Isolated surface session metadata; external browser opening is explicitly separate, never authenticated Connected |
| Notifications | Event projection, persistent fingerprints/read/presentation state; transient toast dismissal, retained unread Center record |
| Settings | Navigation and notification values in their existing SQLite owners; appearance profile localStorage (validated version/legacy migration); runtime theme is derived |
| Connections/Usage | Provider external state is descriptive, auth unknown; integrations and runtime process measurements remain distinct |
| Electron lifecycle | Renderer flush request/ack veto; Core shutdown, then bridge disposal and native quit |

## Findings to reproduce

1. SESSION rules are stored without epoch expiry; a durable WorkSession ID can carry a temporary grant across process restart.
2. CREATED Runs are omitted from orphan reconciliation. A durable Result is currently retained but its Run is marked INTERRUPTED, creating contradictory provenance after a crash between Result insert and lifecycle update.
3. Core shuts down adapters and closes SQLite without draining Run finalization. Clean shutdown can race asynchronous artifact/Git/Result writes.
4. Notification and navigation preferences parse persisted invalid values without a fallback. Appearance and remote configuration already recover to documented defaults.
5. Pending permission prompts only expire in unclean recovery; clean shutdown with a pending waiter needs explicit termination.

No parallel persistence/permission/notification system or frontend redesign is needed. Tests must reproduce these findings before fixes. Migration rollback must preserve already-applied data; no auto-reset of corrupted databases.

## Validation design

Use fresh owned profiles/databases and a separate build directory. Native restart covers idle, Conversation/History, selected Files, saved Note/Diagram, Library/Path/Builder draft, Handoff, success/failure Results, settings and provider/remote metadata. Kill only newly launched owned app trees for idle/draft/Terminal/CLI interruption; durable Result before Run update is tested at the repository crash boundary. Check process identity is never inferred from old PID.

Focused suites cover scoped grants/denials/revocation, invalid settings, migration fresh/populated/partial failure, immutable archive/Handoff/Results, file deletion/rename/binary/size/unavailable workspace and offline remote rejection. Full regression, isolated typecheck/build, scoped lint, historical global lint classification, secret scan and canonical Git-blob freeze checks follow. Record actual failures/limitations rather than treating unknown execution as completed.

## Preserved qualification and visual debt

`PROVIDER-AUTH-001 = OPEN / UNQUALIFIED`; `CLAUDE-CODE-LIVE = UNVERIFIED`. External Chrome sessions cannot qualify embedded authentication. Appearance/General/Notifications/Permission Center ownership is functional but settings navigation, technical policy text, button density, provider icons and modal consistency remain future visual audit debt. EV15-F is excluded.
