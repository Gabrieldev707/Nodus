# Regression Audit

Result: PASS for affected scopes; global baselines remain non-green.

## Execution

- Terminal remains shell-only and absent from executor choices.
- Default Profile protections and profile versions remain authoritative.
- Adapter disappearance before start is rejected before a phantom Run.
- Executable Note behavior remains available.
- Handoff capture remains local and non-dispatching.
- Canonical Run states and deterministic result actions are preserved.

## Connections

- Normal create: PASS.
- Escape and mode-change cleanup: PASS.
- Empty raw release cancels; explicit mode retains destination creation: PASS.
- Compatible/incompatible/self/duplicate: PASS.
- Sequential gestures: PASS.
- Nearby/distant targets: PASS.
- Zoom in/out and pan transform: PASS.
- Node movement uses current geometry: PASS.
- View refuses mutation; Edit enables mutation: PASS.
- Delete, undo, redo, authoritative recreated ID: PASS.
- Reconnect: NOT SUPPORTED before and after this delta.
- Ghost edge, stale target/source, stuck drag state: not observed in focused tests or deterministic browser capture.

## Repository-wide context

The full build and typecheck pass. Global lint and global Vitest remain baseline failures described in `VALIDATION_RESULTS.md`; therefore this audit makes no repository-wide all-green claim.
