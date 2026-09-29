# EV11 Engineering Re-Audit

Status: **PASS**  
Evidence: post-fix source review, typecheck PASS, lint PASS, build PASS, acceptance PASS, valid performance PASS.

- `EV11-ENG-001` **RESOLVED**: spatial preference writes are awaited behind a synchronous ref guard; mutating controls disable while pending; save/rename UI changes only after success; failures remain visible and the action can be retried.
- `EV11-ENG-002` **RESOLVED**: the existing EV6 Diagram editor now takes deterministic initial focus and wraps Tab/Shift+Tab within its modal focusables. No parallel editor was created.
- `EV11-ENG-003` **RESOLVED**: global `focus.exit` no longer runs inside keyboard owners. Generic Focus preserves Escape for input/editor/xterm owners, and acceptance proves Diagram edit Escape does not close Focus.
- The failed restart acceptance `acceptance-2026-09-12T22-51-36.617Z` was investigated without reclassification. Its SQLite fixture contained the complete Note, Conversation and Diagram drafts at version 9; the harness now waits for asynchronous hydration before evaluating the UI value.
- The post-fix performance series is 12/12 valid, has no reason codes/page errors, satisfies every latency/FPS threshold and retains Canvas render isolation.

No blocking engineering finding remains.

## Final regression correction

`EV11-ENG-004` — MAJOR — **RESOLVED**: the first EV1–EV11 regression stopped at EV6 because Diagram initial focus landed on the editable title. The EV6 one-Escape return therefore blurred the field instead of closing the editor. Initial focus now lands on the explicit `Back to Canvas` action; a user-focused title still owns Escape as verified by EV11. The failed regression remains preserved at `regression-2026-09-12T23-05-26.221Z`.
