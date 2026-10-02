# EV14-A-FRAME-UNDO-001 — corrective disposition

Status: **FIX VERIFIED**, 2026-10-02. Severity: Important; EV14 blocking defect resolved for the bounded 24/48 Frame path. EV14-A remains **OPEN / BLOCKED_BY_METHOD**. This is product correctness verification, not EV4 or PERF-01 acceptance.

## Authority and observed defect

`NODUS_POST_MASTER_EVOLUTION_SPEC.md` §4 and `docs/evolution/EV_GATE3_REPORT.md` require Frame movement with children and structural Undo/Redo. One uninterrupted drag must be one history action. The prior native diagnostic at `docs/evidence/ev14/a/frame-undo/frame-undo-diagnostic-2026-10-02T03-04-35-790Z/` captured Frame and six children at (+35,+28) after drag; one Undo left (+32,+28), and save persisted that incorrect state. Preserve that diagnostic unchanged.

## Transaction diagnosis

Before drag, `EditorHistory.current` held the canonical structure and `past` was empty. `CanvasEditor.changes` updated transient React Flow nodes without committing history; it propagated Frame deltas to all six children. `CanvasEditor.finishGesture` projected these transient positions into a new structure and pushed `current` to `past` via `commit`.

Selection/visual changes schedule a navigation flush after 400 ms (`useNavigation.ts`). The Canvas workspace had registered a flush callback that called `finishGesture` even if the pointer gesture was still active. Thus an intermediate flush could push the partly moved structure to `past` and clear the gesture; subsequent drag updates opened another gesture and drag-stop pushed another entry. One Undo then targeted the intermediate position. A regression test with a flush between intermediate Frame updates failed before the fix with **two** history entries instead of one. The previous native run did not instrument the exact flush callback timestamp; source tracing, this reproduction, and the one post-fix native run establish the mechanism and correction without claiming a private runtime trace from the old run.

After the fix, `CanvasWorkspace` calls `flushGesture` at save/session durability boundaries. That method leaves an active gesture transient. `onNodeDragStop` still calls `finishGesture`, creating one history entry containing Frame and all child movement; it schedules ordinary autosave. Undo returns to the canonical snapshot and Redo to the complete moved snapshot. Structural commands and explicit Undo still retain their existing transaction behavior. No benchmark-specific branch, repeated Undo, disabled autosave, or persistence compensation was added.

## Validation and audits

- Test-first Frame + six-child reproduction: **FAIL before** (two entries), **PASS after**, including exact pre-drag Undo and exact post-drag Redo; snap enabled.
- Focused Canvas suite plus authority test: **10 files, 70 tests PASS**. Includes existing node, connection, selection, Frame, snap, and autosave coverage. Desktop typecheck and scoped lint passed; desktop build and artifact verification passed.
- One new native `NON_ACCEPTANCE / DEFECT_VERIFICATION` run: `frame-undo-fix-verification-2026-10-02T03-53-41-633Z/`. Exclusive writes and fsync preserve each record. PRE_DRAG Frame (48,32), children (80,430,780,1130,1480,1830; y=80). POST_DRAG Frame (83,60), each child (+35,+28). POST_UNDO_RUNTIME, POST_SAVE_RUNTIME and PERSISTED_AFTER_UNDO match PRE_DRAG positions; all six persisted `frameId` relationships remain. One Redo matches POST_DRAG positions for all seven. Native observation began after trusted Frame pointerdown. Cleanup COMPLETE. No retry.
- Correctness audit: PASS for this defect and bounded path. History transaction audit: PASS; one user-visible entry in the reproduced flush path. Engineering audit: PASS for scoped change, tests, build and dependency review. Regression audit: PASS for focused Canvas tests; no broad EV14 product regression was run.

The prior EV14-A methodology findings, 100/200 reset qualification, 320/640, Command Palette and 49-group disposition remain open as previously recorded. This fix does not retroactively qualify them.
