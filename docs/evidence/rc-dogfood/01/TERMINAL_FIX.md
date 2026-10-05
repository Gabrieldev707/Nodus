# RC Dogfood 01 — Terminal blocking fix

Observed blocker: Canvas and Focus terminal renderers could resize one PTY using scaled bounds and race when sharing its output stream. The user-visible output overlapped or stopped updating until the surface reopened. Screenshots 27/28 and the local chronological trace preserve the failures.

The fix gives the visible surface ownership of PTY sizing, uses local CSS dimensions, reference-counts renderer attachments, and prevents a late iterator cleanup from deleting its replacement. Trusted sender validation, project/session ownership and execution permissions are preserved.

Validation: 18 pertinent tests pass, including late iterator replacement; typecheck and isolated renderer/Electron/package build pass; product lint (113 files) and all three IPC/preload files have zero diagnostics. Native normal restart preserved BikeStore and its Sources/Result. A visible PTY emitted RC_FOCUS_LIVE_1…15; output advanced from 4 to 15 after Canvas/Focus and zoom while remaining focused, without reopening.

EV14 freeze: 498 hashes unchanged. Secret pattern scan: four changed files, zero detections; scope is changed files, not all history. The native package is isolated and previous packages remain preserved.

BikeStore: dogfood is still IN_PROGRESS. Account-switch retry implemented foundation; an official continuation completed. BIK-001 invalid CSS import was corrected by a timed-out Run; normal Nodus PTY build passed and Browser Home/navigation worked. Catalog and cart cycles are not yet certified. No EV14 certification or EV16 was run.
