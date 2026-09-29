# EV12 Engineering Audit

Result: **PASS for implementation; native certification remains blocking**

- One central permission service evaluates exact capabilities and deterministic scope precedence, deduplicates pending intents and places the permission check before terminal, process, Browser and transfer side effects.
- SQLite explicitly enables `foreign_keys`, WAL and `synchronous=FULL`. Additive migrations own permission rules/requests, recovery lifecycle and bundle references.
- Unclean-start reconciliation is bounded and deterministic. It expires pending permissions and reconciles stale terminal, Browser, Run and checklist state without respawning anything.
- Import validation covers format/version, unknown fields, size/count limits, duplicate IDs, cross-entity references, traversal, absolute paths, secret-shaped keys and secret-shaped values. Import is one SQLite transaction with fresh project/content identities.
- IPC uses a fixed allowlist, trusted-sender checks and Zod validation. The preload exports only narrow EV12 methods.
- Export uses a temporary file plus rename. On Windows, replacement of an already-existing destination can fail safely rather than overwrite; no partial bundle is promoted.

No unresolved implementation defect was found in the final static/tested path. The native host failure prevents an end-to-end engineering PASS for the gate as a whole.
