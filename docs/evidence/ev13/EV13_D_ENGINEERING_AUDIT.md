# EV13-D engineering audit

Review class: read-only author audit of the complete D diff and generated evidence. A requested fresh-context reviewer could not run because the tool returned a usage-limit error; this is not represented as independent approval.

## Code and regression checks

- `StatusLabel` is a presentational mapping only. It neither subscribes to stores nor changes Run/process/canvas lifecycle state. Its visible text and CSS mark prevent color-only identification; raw Canvas runtime aliases preserve their canonical operational tones, while unknown values fall back to neutral. Canonical `runtimeStatus` remains unchanged.
- `CanvasInspector` uses native `<details>` for geometry and retains exact position, size, node ID and project ID. Permission request IDs likewise remain accessible. No execution/provenance data is deleted.
- Usage retains the same snapshot polling, scope filtering, data columns, unavailable-value convention and accounting prose. Only the prose's default visibility changed. The disclosures have no new state machine.
- Six node styles are CSS-only, cheap borders/radii and existing silhouettes; no observers, dynamic style generation, broad DOM duplication, expensive blur, or node-type color palette was added.
- Derived tokens are theme-independent and based on existing palette values. The previously referenced but undefined `--accent`, `--success`, and `--warning` names now resolve centrally. FAILED stays bound to `--failed`.
- CSS changes are scoped to existing components. No `!important` rule was added. One pre-existing `!important` panning rule and existing icon normalization remain unchanged.
- Navigation/Appearance dialogs keep their native focus behavior. Inspector adaptive role, focus trap and Canvas reservation logic were not touched. Permission decisions and notification grouping/anti-spam services were not touched.

## Verification classification

Focused Vitest: 22 files/126 tests passed. Workspace typecheck: 8 packages passed. Scoped ESLint: zero findings after a harness-only global declaration correction. Workspace build: 8 packages passed, Electron main/preload, renderer and CSP artifacts verified; the pre-existing Vite chunk-size advisory remains. Offline renderer: 25/25 final checks, zero page errors, 23 final captures, plus 12 pre-change captures. Broad Vitest classification ran twice: an earlier run had 215/237 passing suites and the same 22 EV12 collection-failure paths as EV13-C (401 passing tests, zero failed assertions); a later final-code run had 213/237 passing suites, the same 22 EV12 paths plus an EV8-EV9 timeout/Windows EBUSY in `packages/core/src/ev8-ev9-reconciliation.test.ts` (400 passing tests, one timed-out assertion). That EV8-EV9 test passed in an isolated rerun; the EV12 harness-recovery collection failure reproduced in isolation with `AttachConsole failed`. These are explicitly not a green global-suite claim. No new failure was attributable to D; no historical failure is claimed resolved.

Known limits: no formal Canvas/reference/stress performance measurement (EV13-E), no native Electron/provider certification, no full EV13-F regression matrix, and no independent fresh-context code review because the tool was unavailable. No Critical or Important D regression was found in the read-only diff review and scoped gates.
