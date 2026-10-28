# EV14-A continuation2 — reset lifecycle before code changes

Baseline2339d774569f79d810d6e228259c0acd9ae24613. Original synthetic checkpoint and native-sanity-2026-10-01T17-28-53-691Z remain immutable. User continuation2 is authority; no production change, formal acceptance or EV14-B.

## Bounded source/build diagnosis

Record05 retains Frame delta172/48 and all6children before TimeoutError. The next awaited call in the adapter is getByRole(button,name='Undo structure',exact=true). Actual CanvasTools.tsx exposes aria-label='Undo Canvas change'. Both executed renderer JS assets were searched safely for these labels: current label present, legacy label absent. Thus the exact-name legacy locator cannot resolve in that build and its15s locator timeout occurs before Undo dispatch. This supports HARNESS_WAIT_CONDITION_BUG, not a product persistence/Undo regression. Old record's generic stage remains unchanged; this new source/build inference supplements it, never rewrites it. No native diagnosis/retry was performed.

|Phase|START / dependencies|Expected completion|Actual retained completion|Timeout / async / possible race|Observed result|
|---|---|---|---|---|---|
|RUN_COMPLETION|trusted Frame mouseup|Frame/allchildren delta|dx172dy48/all6 checked|input/React/rAF async; visible-endpoint parity not yet qualified|observed|
|EVIDENCE_FLUSH|after result capture|exclusive durable record before cleanup|old emitter runs after reset/owned cleanup|write awaited late; teardown rejection could lose evidence|gap|
|INTERACTION_CLEANUP|stop rAF/remove listeners|no active owned collector|old removal follows Undo-save|not reached; old listener/timer survives until owned app closes|unqualified|
|UNDO / STATE_RESTORE|saved moved structure/edit/history|real supported Undo dispatch then geometry restored|legacy exact-name locator absent from build|Playwright15s locator timeout; no Undo dispatch possible|identified harness defect|
|SAVE / PERSIST|after Undo|Saved locally plus expected IPC database snapshot|secondCtrlS/wait not reached|autosave350ms serialized flush; a prior saved label alone can race|unobserved|
|RENDER_SETTLE|after durable restore|two rAF and expected geometry|not reached|React/rAF async; must compare state not sleep only|unobserved|
|DATABASE_STATE_CHECK|supported canvas/structure IPC|expected full structure/counts/identity|old snapshot after reset not reached|commit/version acknowledgement async|unobserved|
|FIXTURE_ASSERTION|all prior phases|full structure/edges/selection/viewport/transients/history|old assertion nodes only, not reached|incomplete assertion cannot establish reset|gap|
|NEXT_CELL_READINESS|reset and owned collector cleanup|reset contract proven|STOP followed, next paths skipped|no replacement/fresh fixture continuation allowed|STOP observed|

## Reset contract / implementation ledger

Expected fixture comparison must include full nodes and frames (positions,size,hierarchy,preferences), full connection semantics/counts, project/SQLite identity, mounted geometry, selection, viewport, connection/dialog/gesture transients, mode, undo/redo policy, save status/errors, and removal of owned rAF/listeners. Persisted snapshot and visible state must agree. Normal product poll subscriptions remain enabled; methodology must remove only its own observers. No private React/store injection or new product interface. Undo creates a redo entry by product semantics; expected history for a restored Frame is canUndo=false/canRedo=true, not an invented cleared history.

Ruling: existing EV14 branch/durable audit ledger is retained instead of new worktree/hidden workspace or cleanup; exact candidates and production diff guard isolation. No dependency installation or broad suite, as user explicitly bounds tooling validation. Cost: dirty local artifacts remain and must never be swept into staging.
Ruling: all candidate behavior changes use TDD; immutable old artifacts bind old hashes, new run has separate identity. Cost: no old result is promoted by a new tooling test.

Tasks: [ ] deterministic reset/lifecycle/lane tests; [ ] implement only tooling corrections; [ ] focused tests/typecheck/lint; [ ] new fixed native qualification with first-invalid STOP; [ ] one fresh final review; [ ] append audits/dispositions; [ ] version only if all required methods truly qualified.

## Corrections before new qualification

RED→GREEN: reset equality rejects stale Frame/save/viewport/owned collector; reset rejection executes no replacement; disk interaction evidence precedes rejecting cleanup with separate failed cleanup record; pre-native blocked setup uses existing STATIC_INSPECTION→STATIC vocabulary with NATIVE_OBSERVATION_BEGAN=false and EXECUTION_STATUS=BLOCKED. Existing oracle requires UNOBSERVED verdict UNMEASURED, incompatible with NON_ACCEPTANCE/HARNESS_SANITY_ONLY; STATIC harness failures preserve vocabulary without changing old oracle or inventing a lane.

Runner now uses current Undo accessible name, marks Undo/save phases before their calls, writes exclusive interaction capture and fsync before reset/teardown, emits cleanup separately and retains failed reset first. Full structure/edges/counts/SQLite identity and DOM geometry, selection, viewport, mode, connection/dialog/dragging, history policy, save/errors, own collector absence are compared against pre-cell state; stable repeated IPC/visible snapshot follows saved acknowledgement. Existing product poll/animation subscriptions remain enabled. Frame Undo's redo entry is explicit expected state. Timed region now includes visible two-rAF checkpoint before stopping capture; original artifacts remain bound to original boundaries.

Remaining epistemic limit: no supported interface proves absence of every product-internal timer/save promise beyond acknowledged save/stable snapshots. No new private-store/production hook added. This limitation must remain explicit in final audit and cannot be silently called complete reset if the contract requires stronger internal proof.

## New fixed series outcome

New immutable identity native-sanity-2026-10-02T01-20-18-007Z (2026-10-01 local).24PAN reset equality and stable second snapshot passed;100PAN/ZOOM reset comparisons passed.100Frame delta/all6children passed, current Undo click and save-status wait completed, then full structure assertReset threw. That assertion's expected/actual structure pair was not saved before the throw, so the precise mismatch cause remains UNRESOLVED. No product failure inferred, no second series or weakening equality. Fail record09 was fsynced before cleanup; separate10cleanup COMPLETE persisted. Connection/native320/Palette skipped. Original selector defect is corrected but complete Frame reset remains BLOCKED.

35focused tests PASS,9TS scoped strict typecheck PASS,11tooling files scoped lint PASS. No broad suite. First-failure STOP means later reviewer gaps are retained, not fixed in this turn. Final review limitations and candidate scan are appended in closure. No stage/commit/push.
