# EV15-E — persistence, recovery, permissions, notifications and settings

**PASS_WITH_EXECUTOR_LIMITATIONS.** EV15-E closes functional lifecycle robustness on baseline `8aefd89`. Provider embedded authentication remains `OPEN / UNQUALIFIED`; Claude Code live execution remains `UNVERIFIED` on this host. EV15-F is not started.

[INITIAL_AUDIT.md](INITIAL_AUDIT.md) records the existing owners before edits. [AUDITS.md](AUDITS.md) separates the eight requested audits. [STATUS.json](STATUS.json) contains every requested return field. [VISUAL_DEBT.md](VISUAL_DEBT.md) retains future review areas without a visual overhaul.

## Resulting behavior

Temporary SESSION rules expire at runtime startup; one-use grants never become rules. Clean shutdown expires pending prompts and drains owned execution before closing SQLite. CREATED Runs recover as interrupted. A Result committed before lifecycle publication keeps its original outcome and gets a deduplicated outcome event, instead of being contradicted by an interrupted Run. Recovery wording describes reconciliation accurately.

Run context is reconstructed from the immutable, project-scoped historical Handoff after restart. Persisted outcome notifications reopen the corresponding Run workspace, enabling the existing explicit Result → Conversation action; missing/unavailable targets retain historical fallback. This is the only renderer behavior adjustment.

Invalid navigation/notification preferences use their established defaults without resetting the database. Invalid SQLite fails closed, preserves bytes and releases its handle. Unchanged historical drafts whose nodes disappeared no longer block unrelated checkpoints; new or edited dangling references still fail validation. A distinct grouped notification becomes unread, while replay of the same fingerprint does not.

## Validation

849 unique tests PASS: 521 package/renderer/Electron, 72 desktop-script Vitest, 253 node:test, and 3 separately opted-in live Codex tests. 31 tests added. The renderer subset adds 148 rechecks, not new unique tests. Focused lifecycle/settings/remote/files/recovery suites and the full release log are retained under [validation](validation).

35 recorded native checks PASS: 32 lifecycle checks and 3 post-restart notification/Result-return checks. The native app opened the actual Nodus checkout with fresh isolated databases/profiles. Settings, Conversation draft, Files/Source, saved Note/Diagram, favorites/My Library, Path, Builder draft, immutable History/Handoff, completed/failed Results and remote configuration survived their appropriate restart boundaries. Native permission removal returned the next action to ASK and required a new Allow once.

Five app trees were forcibly terminated: idle, checkpointed unsaved Note, checkpointed Builder draft, live Terminal and live Codex CLI. The latter two were confirmed RUNNING with an ACTIVE owned session and real PID before termination. Restart produced truthful interruption with cleared local process ownership. The committed-Result-before-lifecycle crash boundary is separately reproduced with real SQLite in the focused suite, including its recovered outcome notification. No PID is used as a vendor continuation identity.

Migration checks cover fresh/idempotent startup, populated pre-Library upgrade, subsequent restart, partial migration rollback and corrupt SQLite. Archives/Handoffs remain immutable. Live file deletion, rename, binary replacement, oversize replacement, missing workspace and removed Source fail/exclude explicitly; historical snapshots retain exact bytes. Native offline Library/Files and remote offline/consent tests pass. A remote-backed CLI still needs its provider for inference; installed CLI availability is not offline inference qualification.

Seven packages, Electron and renderer typecheck/build pass in a separate output tree using the unchanged portable build harness. The existing bundle-size warning remains. Product lint has zero errors; global lint retains 186 historical errors and introduces zero. Secret scans have zero findings.

## Durable and transient boundaries

The existing WorkSession visual checkpoint is debounced by 400 ms and clean close flushes it. The forced Note test waited for that checkpoint. Edits made after the last checkpoint can be lost on an abrupt kill; no per-keystroke durability or power-loss qualification is claimed. Builder form edits become durable at explicit Preview Changes; Apply is separate. History filters, open dialogs, toast dismissal and one-use previews are transient. Durable records and read/presentation state remain available after restart, without restoring stale consent or Stop controls.

The remote Builder still sends only explicit answers/request and approved public built-in metadata, with destination/model/purpose/included/excluded payload review. Protected credentials remain in the OS-encrypted profile store. No user credential or existing manual-auth window was read, reset or reused in EV15-E.

## Preserved evidence and attempts

EV14: 498/498 raw frozen hashes. EV15-C/D historical evidence: no changes. The 142 canonical blobs in D's original manifest still match `8aefd89`; 109 manifest entries are evidence. Four D-era production files evolve in E and are listed explicitly in [BOUNDARY_VERIFICATION.json](validation/BOUNDARY_VERIFICATION.json). The original manifest and historical commits are preserved.

Failed development attempts are retained in [attempts](validation/attempts): initial red tests reproduce product bugs; invalid test fixtures and selector/path/timing mistakes are classified as harness failures; one native taskkill tree attempt reported a Windows operation limitation and the subsequent isolated sequential attempt passed. The first live Codex attempt hit the account usage limit; all three passed after the CLI's stated reset time. `NEW_FAILURES = 0` refers to the final qualified runs, not removal of earlier failures.

The coherent E commit is normally pushed on `codex/ev14-full-regression-product-audit`. The concrete commit, remote-head comparison and 0/0 divergence are returned in the post-commit receipt; the in-commit status uses a self-reference to avoid an impossible circular hash. The pre-existing 50 untracked EV14 raw files remain untouched.

STOP before EV15-F.
