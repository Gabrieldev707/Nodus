# EV5 Engineering Audit

Status: **FAIL — mandatory findings open**  
Mode: read-only; auditor did not edit production during this audit.

## EV5-ENG-001 — MAJOR — R29 lifecycle truth

The selected Terminal surface refreshes its snapshot after a command, but it has no periodic or exit-driven authoritative refresh. A PTY that exits asynchronously can leave the visible lifecycle label stale while the Core repository has already transitioned to STOPPED/FAILED.

Required correction: update the selected live Terminal from authoritative snapshot/exit state without respawning or terminating it.

## EV5-ENG-002 — MAJOR — R29 stream isolation

The Terminal IPC registry keys streams using `String(sender)`, which collapses distinct sender objects to the same text. A future second trusted renderer could collide for the same session and detach another renderer's observer.

Required correction: key observers by sender identity and session, and clean them deterministically.

## EV5-ENG-003 — MAJOR — Core ownership / R30

Conversation connection eligibility is enforced in Electron main by direct repository access before calling `ConversationBridgeService`. This duplicates business-policy authority outside Core even though the Handoff/Connection policy is Core-owned.

Required correction: move source/destination/Connection eligibility validation into a Core service and keep Electron IPC as validation/delegation only.

## Positive evidence

Input schemas are narrow; sender/frame checks are explicit; Terminal start forces the stored project workspace as cwd; session actions validate project/node/session ownership; xterm is lazy-loaded; browser content remains observation-only and unprivileged; unmount does not stop PTY. Full tests and valid performance passed before audit.
