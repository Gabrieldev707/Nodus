# EV13-A accessibility foundation

Date: 2026-09-29. Branch: `codex/ev13-accessibility-performance-polish`.
Source baseline: `4ffb0c1b07fd3b6d058044ad7a80d0f16c779b3f`.

Result: **PASS within the authorized practical accessibility foundation**.
The evidence was generated from the uncommitted implementation that is being versioned separately from Phase 0. `a/result.json` binds the acceptance script, accepted fixture, compiled JS/CSS and screenshots by SHA-256. This is deterministic Chrome renderer evidence, not native Electron, physical-device, provider or live screen-reader certification.

## Changes and finding ownership

- EV13-I-001: overlay Inspector acquires and contains focus, names its modal role, disables covered content and restores origin. Wide/medium Inspector remains nonmodal. Existing SpatialNavigation state suspends Inspector ownership beneath Focus/Quick Look, including resize transitions.
- EV13-I-002, practical A portion: Environment and node tabs use roving navigation, Home/End and explicit panel relationships. Enter on the Canvas node wrapper opens Inspector without intercepting embedded controls. Pointer-only handles do not become meaningless accessibility stops. Native dialogs, XYFlow selection/connection machinery and editor keyboard ownership remain authoritative.
- EV13-I-003, A portion: frequently used close/navigation controls are at least 40 CSS px; focus outlines are visible in scrollers/composers. Representative scaling verifies primary Appearance, Inspector and Focus actions. Seven-width structural work and broad density/hierarchy changes remain B/D ownership.
- EV13-I-011: ordinary text and operational text pass 4.5:1 against the three reading surfaces; focus and meaningful strong boundaries pass 3:1. Only the shared strong-border token required correction. Decorative borders and genuinely disabled controls are not incorrectly classified as ordinary enabled text.
- EV13-P-009, semantic A portion: Run headline changes have a polite, atomic status region; elapsed duration stays outside it. Existing alert/status/log semantics and visible state labels are retained. No repeated timer announcement or color-only Run verdict is introduced.

Custom modal focus excludes disabled, hidden, inert and closed-disclosure content, except its native summary. Native `showModal` is retained. Browser chrome may be visited during native Tab cycling; tests prohibit focus in other application controls and prove subsequent return. Nonmodal Run does not trap Tab; Escape closes it and restores a connected focusable origin or the Commands control. Execute cancellation preserves Inspector; successful launch closes the originating Inspector before Run takes focus. The completion callback is UI-only and is never sent as execution data.

## Executed A matrix

This record supplements, rather than edits, the approved Phase 0 matrix.

| Row | Result | Evidence and boundary |
| --- | --- | --- |
| A11Y-01 | PASS, practical scope | Keyboard Canvas node entry, shell/Sidebar focus, primary actions, six Focus types, Usage return; full infinite-canvas equivalence excluded. |
| A11Y-02 | PASS | Inspector, Quick Look, six Focus types, Diagram, native dialogs, Run and nested Execute cancellation/launch; resize ownership regressions. |
| A11Y-03 | PASS | Typing/arrows/active descendant/Enter/Escape; disabled Enter does not dismiss or run. |
| A11Y-04 | PASS | Tab helper unit test plus Environment and node tab integration/panel naming. |
| A11Y-05 | PASS, audited scope | Named close/icon controls and six accessibility-tree snapshots; native labels retained. |
| A11Y-06 | PASS, semantic scope | Existing alerts/status/log regions reviewed; Run status regression executed. No live NVDA/JAWS certification claimed. |
| A11Y-07 | PASS | Keyboard-generated outlines in three themes, Inspector, palette, Quick Look, Execute and failed Run; clipped composer/scroller outline corrected. |
| A11Y-08 | PASS, audited surfaces | Six contrast tests, three-theme screenshots, textual/icon state semantics; no blanket certification of arbitrary user content. |
| A11Y-09 | PASS | Reduced-motion emulation: animations suppressed, transition duration zero, controls remain present; edge pulse suppression retained. |
| A11Y-10 | PASS, representative scope | Appearance at 100/125/150/200%; primary Inspector/Focus actions at 200% for physical widths 1280/900/640. CSS reflow/DPR emulation, not native OS scaling. |

## Validation

- `pnpm exec vitest run apps/desktop/src --maxWorkers=2`: **25 files, 121 tests PASS**; two new unit files contain seven tests.
- `pnpm typecheck`: **8 workspace packages PASS**.
- Scoped ESLint covering changed TS/TSX, accessibility helpers/tests and acceptance script with `--max-warnings=0`: **PASS, zero findings**. This is not a claim that historical repository-wide lint is clean.
- `pnpm build`: **8 workspace packages PASS**, desktop artifact/CSP verifier PASS. Existing Vite 500 kB advisory remains; no measured performance claim or bundling refactor is made.
- `node apps/desktop/scripts/acceptance-ev13-a.mjs`: **17 cases PASS**, zero page errors.
- Screenshots: **10/10 captured and visually inspected**; six theme/density accessibility trees retained. Agent inspection, not a new human visual approval.

### One global classification

`pnpm test --reporter=json --outputFile=.tmp/ev13-a-global.json` exited 1. Vitest reports 387 tests: 384 passed, three skipped, zero failed tests; 22 failed collection files remain. **GLOBAL TESTS ARE NOT PASS.**

The failed-file set is the same 22 historical `node:test` EV12 files already classified in Phase 0. It is a strict subset of the Phase 0 triage run's 26 failed files. No new failed file or test is attributable to EV13-A. The four Phase 0 integration files absent from this failure set are `ev7-sources`, `ev8-ev9-reconciliation`, `context-surface-service` and `git-service`; their timeout/EBUSY/native-host sensitivity is not declared fixed by unrelated UI work.

Preserved failure filenames under `apps/desktop/scripts/`:

```text
acceptance-ev12-path-safety.test.mjs
ev12-canonical-harness-recovery.test.mjs
ev12-canonical-native-startup-control.test.mjs
ev12-canonical-native-startup-matrix.test.mjs
ev12-cdp-launch.test.mjs
ev12-native-gpu-policy.test.mjs
ev12-native-launch-config.test.mjs
ev12-native-readiness-oracle.test.mjs
ev12-native-runtime-stability-policy.test.mjs
ev12-native-runtime-stability.test.mjs
ev12-native-runtime-static-inspection.test.mjs
ev12-path-safety-junction.test.mjs
ev12-performance-contract.test.mjs
ev12-performance-fixture.test.mjs
ev12-performance-native.test.mjs
ev12-performance-observability.test.mjs
ev12-performance-runner.test.mjs
ev12-performance-validity-native.test.mjs
ev12-ux-closure-001-evidence.test.mjs
ev12-ux-closure-001-oracle.test.mjs
sanitize-ev12-procmon.test.mjs
validate-ev12-performance-harness.test.mjs
```

Known baseline failures: retained. New failures attributable to A: **0**. Resolved historical baseline failures: **0 claimed**. Raw global/baseline diagnostics remain intentional ignored local evidence, not staged material. No EV12 investigation or qualification was reopened.

## Preservation and stop

Phase 0 documents, historical EV12 evidence, accepted execution/connections fixtures, local ZIP, ignored profiles, raw ProcMon material and other existing local artifacts are unchanged. New evidence contains only synthetic offline fixture content. No actual provider call, credentials, authentication operation, deployment, main merge, native certification or B+ implementation occurred.

Deferred: seven-width structural layout (B), content hierarchy (C), visual consolidation (D), measured performance/large-data work (E), full closure (F), EV14 and complete infinite-canvas screen-reader equivalence. Open Critical/Important findings within A: **0**.

**STOP after the authorized EV13-A commit/push. EV13-B is not authorized.**
