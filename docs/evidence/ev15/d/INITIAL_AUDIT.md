# EV15-D initial repository audit

Baseline: `048bdc612dcdd1557c44b8030a38f672e1f1b74c`, branch `codex/ev14-full-regression-product-audit`, upstream divergence `0 / 0`. No tracked edits before this audit. Pre-existing untracked EV14 evidence remains outside this change.

`POST_EV15_C_EXTERNAL_BOUNDARY = PASS_WITH_PROVIDER_AUTH_UNQUALIFIED`.

`PROVIDER-AUTH-001`: embedded authenticated ChatGPT / Claude / Gemini session; **OPEN / UNQUALIFIED**. External Chrome authentication does not qualify. External-boundary implementation, provider assets, remote consent, protected credentials, Library, Paths and Builder are frozen for this phase unless a demonstrated regression requires a narrow repair.

## Findings before implementation

- Files exposes a persisted workspace tree and selection, but text preview requires a selected full-file Source. There is no independent file viewer or file diff. Existing realpath confinement, UTF-8 validation and 2 MB Source limit should be reused.
- Sources already supports typed provenance, capture/live resolution, ranges, explicit ordering, duplicate identity rejection, limits, hash verification, archive linkage, persistence and deletion. Standalone provider-key patterns need context redaction.
- Compiler stabilizes and freezes snapshots but needs universal ordinal, identity, supplied-hash and aggregate-size guards.
- Renderer drops an explicit empty Source selection, restoring surface context after deselection. Preserve selection intent.
- Notes and Diagram have saved versions and deterministic exports. Relationships are documentation only; verify mixed context and restart without new execution edges.
- Codex adapter uses `exec --ephemeral --json`. Local `codex-PID` is process control, never a vendor ID. Installed help advertises `exec resume [SESSION_ID] [PROMPT]`. Capture official `thread.started.thread_id`, persist separately, constrain explicit resume to original project/cwd/config, and disclose vendor-retained history.
- Claude Code is absent from PATH. Invocation/auth/resume remain UNVERIFIED; validate unavailable state and command construction without invented IDs.
- Terminal uses node-pty, explicit commands and `NODUS_HANDOFF_CONTEXT`; no vendor resume. Restart means new session from compiled context. Verify deadlines and durable failures.

## Plan

Complete bounded file read/diff through trusted IPC; harden compiler/redaction; explicit official Codex continuation and bounded execution. Fresh native UI checks, two real executions (Nodus through Codex, mixed context through Terminal), actual Codex resume and restart, focused/full regression, typecheck, lint classification, build, freeze and secret scans. Do not start EV15-E or visual refinement.
