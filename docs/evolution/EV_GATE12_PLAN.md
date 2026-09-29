# EV-GATE 12 Plan — Permissions, Recovery, Import/Export

Date: 2026-09-13
Entry condition: Post-EV11 Design Correction PASS
Status: AUDIT COMPLETE / IMPLEMENTATION NOT YET COMPLETE

## Preserved historical state

- EV1–EV3 PASS; EV3 19.62 remains UNPROVEN.
- EV4 remains FAIL / PENDING CERTIFICATION; EV4-PERF-001 OPEN; EV4-SEQUENCE-WAIVER-001 ACTIVE.
- EV4 6.38 / 51.21 remain INVALID.
- EV5–EV11 PASS.
- Original Gate10 remains PARTIAL.
- EV13 and EV14 are NOT STARTED.

## Current-state audit

### Reusable

- Domain already has a minimal `PermissionRequest` and `PermissionStatus`.
- SQLite already has `permission_requests`; Event Bus already has `PERMISSION_REQUESTED`, `PERMISSION_GRANTED`, and `PERMISSION_DENIED`.
- Activity projects permission requests and Notifications classifies them as action-required with a durable deep link.
- Project, Canvas, nodes, connections, Notes, Diagrams, Work Sessions, Layouts, Favorites, Sources, Execution Profiles, Runs, Activity, and notification preferences already have durable repositories.
- Startup already reconciles stale terminal/browser/run state and does not respawn dead processes.
- Work Session restore already preserves Canvas visual state, drafts, selection, viewport, Inspector, layouts, and favorites subject to valid entity references.
- Electron preserves `contextIsolation=true`, `nodeIntegration=false`, CSP, trusted IPC sender checks, strict Zod validation, Browser isolation, and renderer separation from `fs`/`child_process`.
- SQLite already enables foreign keys and WAL.

### Missing or partial

- No Permission repository, scoped rule model, central deterministic policy engine, pending-request resolution, or Permission Center UI.
- Existing execution-profile permission modes describe provider CLI flags; they are not Nodus authorization decisions.
- Side-effect entry points do not consult one central Nodus permission service.
- Existing `permission_requests.session_id` points to a terminal session, not a Work Session; project/session/node/run context is incomplete.
- No persistent clean/unclean lifecycle marker or recovery epoch.
- `synchronous=FULL` is not explicit in the database open contract.
- Startup reconciliation does not expose one concise recovery summary/UX.
- No versioned project bundle, preview, atomic import, portable-reference classification, or default secret exclusion contract.
- No EV12 UI/IPC/preload surface, performance series, integrity manifest, or EV1–EV12 regression runner.

No frozen requirement, existing authority, or current bundle format blocks implementation.

## Frozen permission contract

### Capabilities

`FILESYSTEM_READ`, `FILESYSTEM_WRITE`, `PROCESS_START`, `PROCESS_INTERRUPT`, `PROCESS_TERMINATE`, `NETWORK_ACCESS`, `BROWSER_NAVIGATE`, `BROWSER_INTERACT`, `BROWSER_DOWNLOAD`, `BROWSER_UPLOAD`, `GIT_WRITE`, `GIT_PUSH`, `GIT_DESTRUCTIVE`, `OUTSIDE_WORKSPACE_ACCESS`, and `EXTERNAL_INTEGRATION_ACTION`.

### Decisions and scopes

- Decisions: `ALLOW`, `ASK`, `DENY`.
- Scopes, most specific first: `RUN`, `NODE`, `SESSION`, `PROJECT`, `GLOBAL`.
- A rule applies only to its exact capability and scope key. An `ALLOW` for another capability never authorizes a destructive capability.
- Equal-scope duplicate rules are prohibited. The most-specific explicit rule wins.
- Pending intents have stable persisted identity and are deduplicated while pending.
- `ALLOW once` resolves only the request. Persisted Allow/Deny for run/session/project creates an explicit rule.
- Permission checks occur before the guarded side effect. An ASK waits for a human decision while the originating process is alive.
- Pending requests from a dead app epoch are expired on recovery; they remain in recent history and never replay a missing side effect.

### Safe defaults

- `ALLOW`: in-workspace reads/writes already bounded by existing path validation; project-owned process start/interrupt/terminate; isolated Browser navigate/interact after the existing origin policy; local/loopback network.
- `ASK`: non-local network access, Browser download/upload, Git write/push, outside-workspace access, and external integration action.
- `DENY`: Git destructive actions without an explicit capability-specific override.

Existing path/origin/process ownership checks remain mandatory and cannot be weakened by permission ALLOW.

## Frozen recovery contract

- Add an additive lifecycle table with one durable row: epoch, state (`RUNNING` or `CLEAN`), start/clean timestamps, and latest recovery summary.
- Startup transaction observes the previous marker and immediately starts a new RUNNING epoch.
- Normal `stop()` reconciles Browser/terminal state, drains owned processes, then marks the epoch CLEAN before closing SQLite.
- Unclean startup reconciles stale terminal states to `ORPHANED`/`STOPPED`, active Runs to `INTERRUPTED`, waiting checklist state to a non-running state under existing semantics, Browser state to stopped, and pending permission requests to `EXPIRED`.
- Recovery never respawns a PTY, child process, Browser session, provider connection, or external authorization.
- Publish one bounded `WORKSPACE_RECOVERED` event only when relevant state changed; persist concise Activity/Notification lineage and expose a non-blocking renderer notice with Activity deep link.
- Make `PRAGMA synchronous = FULL` explicit and test WAL/FULL on a temporary file database.

## Frozen bundle contract

- Extension: `.nodus`.
- Encoding: UTF-8 strict JSON; no archive extraction surface in EV12.
- Identity: `format = NODUS_PROJECT_BUNDLE`, `formatVersion = 1`.
- Strict manifest declares included sections, `secretsIncluded=false`, `artifactPolicy=NONE`, source project label, timestamps, and counts.
- Default payload: project metadata without original absolute workspace path; Canvas; nodes; connections; Notes; Diagrams; project Work Sessions/drafts; project-scoped Layouts/Favorites; safe notification settings; portable/reference metadata.
- Excluded by default: repository code, terminal logs, Run artifacts, provider settings, execution profiles, credentials, cookies, tokens, vault material, Browser auth state, permission grants/rules, live process state, and external authorization.
- References are classified `PORTABLE`, `WORKSPACE_RELATIVE`, `EXTERNAL_REFERENCE`, or `UNRESOLVED`. External references import as unresolved/relink-required metadata and never cause an outside-workspace write.
- Preview validates the whole file before database mutation: strict schema/version, size, IDs/duplicates, reference paths, traversal/absolute injection, malformed JSON, unknown fields, and secret-shaped values.
- Import is one SQLite transaction, assigns fresh entity identities, remaps internal references, restores data only, and performs no terminal/CLI/Browser/script/Git action.
- Current version is accepted; unsupported versions fail with a readable error and an explicit future migration boundary.

## Implementation sequence

1. Domain schemas/types/tests for capabilities, decisions, scopes, intents, rules, requests, recovery summary, and bundle V1.
2. Additive migration and repositories for permission rules/requests and lifecycle recovery; explicit WAL/FULL database contract.
3. `PermissionService` and `RecoveryService` with precedence, safe defaults, request waiting/resolution, persistence, event integration, and restart behavior.
4. Guard actual supported side-effect boundaries: terminal/process actions, external Browser navigation/interactions, provider execution, and project import/export file access. Preserve ownership/path/origin checks.
5. `ProjectBundleService` preview/export/import/backup with strict validation, secret exclusion, portable references, fresh-ID remapping, and atomic writes/import.
6. Typed trusted IPC and minimal preload APIs for permissions, recovery, and transfer. Renderer never receives `fs` or `child_process`.
7. Permission Center, scoped progressive disclosure, pending/recent decisions, recovery notice, export/import UI, bundle summary, invalid import state, command registry, sidebar/deep links, themes, and narrow layout.
8. Native acceptance and screenshot capture using only temporary workspaces/databases and clearly labeled real local fixtures.
9. Performance series, audits, fixes, EV1–EV12 regression, integrity/parity, report, and ledger update.

## Test matrix

### Permission

- ALLOW/ASK/DENY; exact capability; precedence run > node > session > project > global.
- Pending/deduplication; allow once; allow/deny persisted scope; grant/deny events; restart persistence/expiration.
- No side effect before grant; dangerous Git action remains denied by generic allows; outside-workspace intent asks.
- Activity, Notification, deep link, keyboard-accessible Center, narrow/themed states.

### Recovery

- Clean and unclean shutdown; multiple restart cycles; RUNNING/WAITING reconciliation; dead PTY/Browser/provider not revived.
- Canvas, viewport/zoom/selection, node geometry, Note/Conversation/Diagram drafts, Layouts, Favorites, Inspector, settings, and historical references.
- WAL/FULL, pending writes, committed transaction recovery, rolled-back partial transaction fixture, and temporary/copy-only databases.

### Bundle

- Empty/populated/representative roundtrip; current/invalid version; malformed/corrupt JSON; unknown field; oversized file.
- Traversal, absolute workspace-relative path, duplicate IDs, secret-shaped fixture, credential/provider-setting exclusion.
- external/workspace-relative references; atomic failure; no execution/import side effect; imported Canvas/Activity/restart.

## Preregistered performance contract

Protocol id: `EV12-PERMISSION-RECOVERY-BUNDLE-PERF-V1`.

Normative clarification: `EV12_PERFORMANCE_PROTOCOL_ADDENDUM.md` (`EV12-PERF-SPEC-GAP-RESOLUTION-001`) defines the frozen sampling, validity, fixture-authority, timing, native-observation, evidence, and classification semantics for this protocol without changing the thresholds or workload counts below.

- Fixed representative fixture: 3 projects; 120 nodes; 180 connections; 80 Notes; 30 Diagrams; 24 Work Sessions; 30 Layouts; 50 Favorites; 1,000 Activity records; 100 permission rules; 40 permission requests; no external provider.
- Five measured samples after one warmup; no retries, replacements, experimental flags, workload reduction, or threshold changes.
- Permission evaluation p95 <= 10 ms.
- Permission Center open <= 250 ms; pending request render <= 250 ms.
- Recovery startup overhead <= 500 ms.
- Representative export <= 1,000 ms; import preview <= 1,000 ms; atomic import <= 1,500 ms.
- Canvas after import <= 500 ms; Activity after recovery <= frozen EV9 threshold 500 ms.
- Critical regressions remain: normal/reference/stress Canvas, PTY streaming, Usage isolation, Notification burst, Focus enter/exit, Quick Look, and EV9 log rendering. The EV9 487.1 ms observation remains PASS against 500 ms and the threshold is not changed.

## Stop boundary

Stop after EV12 PASS/FAIL. Do not start EV13 or EV14. No commit, push, deploy, destructive Git action, external provider authorization, or real-user database mutation is authorized by this plan.
