# EV15-E distinct audits

## PERSISTENCE_AUDIT — PASS

Existing SQLite/Drizzle owners remain authoritative for project/Canvas, nodes/connections, context surfaces, versioned WorkSession visuals, Library/Path/drafts and workflow artifacts. The immutable archive trigger and Handoff serialization hashes are preserved. Appearance and remote configuration retain their existing profile stores; native theme is derived. Native before/after inventories compare durable state, not incidental timestamps or restored live ownership. Unsaved visual edits use the documented 400 ms checkpoint; Builder durability starts at explicit preview.

## RECOVERY_AUDIT — PASS at durable checkpoints

CREATED/STARTING/RUNNING/WAITING_FOR_INPUT without an owning runtime become INTERRUPTED. Durable completed/failed Results are retained, reconciled and published as their actual outcomes, with exact Result bytes and no new invented completion. Clean close drains finalization and expires waiters before closing SQLite. Five owned app-tree kills pass. Official Codex UUIDs remain historical vendor identities; stale PIDs are cleared and never killed/resumed from persisted metadata. Missing-node historical drafts remain immutable while unrelated session checkpoints continue.

## PERMISSIONS_AUDIT — PASS

Existing capability/scope precedence is retained. Once decisions only resolve the pending request. SESSION decisions apply within the running app epoch and are deleted at startup; PROJECT/GLOBAL/NODE/RUN decisions remain scoped persistent policies. Both ALLOW and DENY have deliberate semantics. Persistent removal through native Permission Center returns a PROCESS_START action to the configured global ASK gate. Existing workspace/origin/process guards still apply independently. Permission request history survives expiry/revocation, without authorizing a new side effect.

## NOTIFICATIONS_AUDIT — PASS

Persistent fingerprints suppress exact duplicates; distinct grouped outcomes reset unread state. Read/presented state survives restart. Dismissing a toast is transient presentation dismissal, retaining its Center record; persistent presentation marking prevents old toast replay. Normal model response events are not subscribed. Failure/completion notifications navigate to the corresponding structured Run after restart, and Result return remains an explicit local action. Unavailable/foreign/deleted targets keep safe fallback. Provider authentication expiry is still reported through the existing gateway, with no invented live-auth qualification.

## SETTINGS_AUDIT — PASS

Navigation and notifications use their established repositories; Appearance uses versioned localStorage with legacy/default validation; remote provider/model configuration uses atomic profile JSON. Invalid JSON or invalid preference schemas recover to defaults without swallowing SQLite database errors. Existing project-override reset, Builder reset/discard, provider reset and credential removal retain their owners. No parallel global settings store or broad reset was introduced. UI duplication is recorded for the future visual audit.

## SECURITY_AUDIT — PASS with existing provider qualification debt

No plaintext credential moved into project files, SQLite, History, Handoff, logs or evidence. Remote consent is one-use, expiring, revision-bound and lost on runtime restart; configuration/revocation invalidate old requests. Payload excludes private Sources/project files/History/user Library/Canvas and credentials. Offline transport consumes the attempt and yields an understandable failure without credential access, inference fabrication or paid fallback. External browser launch remains UNKNOWN authentication. Expired/released provider surfaces cannot reuse human-confirmed auth; external integrations remain unconfigured capabilities unless actually configured.

## ENGINEERING_AUDIT — PASS

31 added meaningful tests; 849 unique final PASS, zero final failures/pending. Typecheck/build uses isolated output so frozen generated files are untouched. Product lint is clean; the 186 historical global errors remain unchanged in occurrence count. Fresh/populated/idempotent/partial rollback/corrupt database checks preserve prior data. Corrupt database open now closes its handle. Native assertions wait for actual live ownership, not a CREATED handle alone. Scoped diffs/evidence are inspected and secret scanned before normal versioning. Development failures remain in raw attempt logs.

## SPEC_AUDIT — PASS_WITH_EXECUTOR_LIMITATIONS

All EV15-E functional areas have evidence; no frontend overhaul, visual polish, schema duplication, provider-auth reopening or EV15-F work. The first audit predates edits. Twelve narrow corrections cover epoch permissions, pending waiters, orphan CREATED state, committed Result reconciliation/event delivery, shutdown drain, invalid preferences, dangling historical drafts, historical Run context, corrupt-open handle release, grouped unread state, accurate recovery wording and post-restart Run access. Historical EV14/C/D evidence is preserved. Provider auth and Claude Code remain the two pre-existing qualification debts; checkpoint/remote-backed CLI limits are stated explicitly.
