# EV13 Phase 0 — Current-State Audit

Date: 2026-09-29

Commit: `576ccafee16ca8afd1127e8c345adc09b17471e5`

Scope: static implementation audit, governing-document reconciliation, dependency mapping, and deliberate inspection of existing visual evidence. No production code, style, behavior, native runtime, provider, benchmark, or authentication operation was changed or invoked.

## Baseline integrity

- `origin/main` contains merge commit `576ccaf` and PRE-EV13 commit `d9743cd` is its ancestor.
- Local `main` was fast-forwarded only; EV13 work uses the fresh branch `codex/ev13-accessibility-performance-polish`.
- The tracked worktree was clean before Phase 0.
- The intentional local ZIP `screenshots/pre-ev13-final-visual-micro-polish.zip` remains untracked and untouched.
- Historical ignored evidence and diagnostics remain untouched.

## Method and evidence boundaries

The audit read the frozen Master Spec, post-Master evolution contract, EV13 visual backlog, EV4 and EV12 gate reports/waivers, POST-EV12 inventory, and both PRE-EV13 closure sets. The implementation graph covered 87 desktop source files and 521 code symbols. Targeted source review covered shell/navigation, Canvas/editor/store, node and edge renderers, Inspector, spatial surfaces, execution, environment/activity, Usage, notifications, permissions, settings, and transfer/recovery entry points.

Visual review sampled:

- the current deterministic 1600 × 1000 PRE-EV13 renderer Canvas/execution/connection captures;
- historical native post-EV11 Conversation, Files, Browser, Usage, Settings, Command Palette, Quick Look and system-surface captures;
- the explicitly renderer-only EV12 Permission Center normal, 720 px, and below-720 evidence.

No new screenshot was captured. The missing current full-product width states cannot be represented honestly by the existing execution fixture, while reopening native EV12 diagnostics is forbidden. The acceptance matrix therefore preregisters a small current-code baseline set for the relevant implementation block before changes. Historical images remain references, not claims of current native certification.

## Accessibility baseline

### Existing strengths

- Shared `:focus-visible` treatment and a two-to-three-pixel-equivalent focus perimeter are defined in `appearance/primitives.css` and tokens.
- Reduced motion globally suppresses animation and semantic-edge pulse.
- Native `<dialog>.showModal()` is used for Navigation dialogs, with Cancel handling and focus restoration.
- Focus Mode and Quick Look implement Escape handling and local Tab wrapping.
- Icon-only header, Inspector, notification, permission and execution controls generally have accessible names.
- Forms mostly use native labels; errors and save/loading states commonly use `role="alert"` or `role="status"`.
- tables in Usage use row/column headers; Conversation history is a labeled live log.

### Gaps

- Narrow/compact Inspector becomes an overlay but does not acquire focus, expose modal semantics, trap focus, or make the obscured Canvas inert. Escape only works after focus enters the panel.
- Canvas and Diagram retain pointer-heavy selection/relationship paths. Command shortcuts cover several structural operations, but end-to-end keyboard parity and screen-reader announcements are not proven.
- Environment tabs do not implement the roving-tab/Arrow-key interaction expected for `role="tablist"`; several tab-panel relationships are implicit.
- Compact controls and metadata use 22–28 px targets and 8–10 px text in nodes/Inspector. High zoom, scaling, truncation and minimum useful target behavior have no current matrix.
- Contrast is token-based but has no current three-theme measured AA record for ordinary text, statuses, disabled content and focus indicators.

Baseline classification: **FOUNDATION PRESENT / CONTRACT NOT YET PROVEN**.

## Adaptive-layout baseline

Current breakpoints exist at 1200, 1080, 920/1300 (Inspector logic), 900, 820/800, 760/720/700/680, and 620 px. This is useful progressive behavior, not a complete proof matrix.

- Sidebar automatically becomes a 64 px rail at 1080 px.
- Inspector reserves Canvas at 1080 px and above, overlays between 920–1079 px, and becomes full-workspace width below 920 px.
- Canvas toolbar labels and minimap adapt at 1200/800 px.
- Diagram and Focus surfaces have constrained-width adaptations.
- Permission Center and Notifications have 720 px rules; transfer has a 620 px rule.

Risks remain at the requested 1600, 1440, 1280, 1024, 900, 720 and 640 px checkpoints: competing toolbars, hidden save status, full-width Inspector focus ownership, off-screen actions, table overflow, and Focus-view vertical density. The implementation has breakpoints but no single deterministic seven-width acceptance record.

Baseline classification: **PARTIAL / SEVEN-WIDTH EVIDENCE MISSING**.

## Performance and render-isolation baseline

### Existing strengths

- `NodusNode` and `SemanticEdge` are memoized.
- editor consumers use granular Zustand selectors; only `CanvasSurface` intentionally subscribes to whole node/edge arrays.
- React Flow uses stable module-level type/config objects and `onlyRenderVisibleElements`.
- Canvas callbacks are mostly stable and viewport callbacks are ref-backed.
- PTY/xterm attachment, output and resize observation are contained inside `TerminalSurface`; bounded log ownership remains outside the Canvas tree.
- Activity is filtered and revealed in pages of 100; terminal logs are bounded tails.
- Usage polling exists only while Usage is mounted and runs every five seconds.
- Notifications are event-driven rather than globally polled.

### Measurement risks

- Each node derives a destination key by filtering and sorting the complete edge array on store updates. At the reference/stress sizes this selector cost scales across nodes and edges.
- Connection pointer movement scans all nodes, queries all rendered node elements, calls `getBoundingClientRect()` on each and updates React state on every pointer event.
- App reconstructs the command collection/registry on every render. Notification state lives at App level and selected callbacks passed into the memoized Canvas workspace are not all stable; the actual propagation cost must be profiled.
- Usage tables and Diagram element/edge trees render complete result sets. Activity has an explicit page size; these surfaces do not yet have measured large-data thresholds.
- Inspector uses ResizeObserver and may invoke a zero-duration `fitView` on opening in reserved modes. The path is intentional but needs interaction-latency and viewport-stability measurement.

No current benchmark was executed in Phase 0. Historical EV4 native performance evidence remains non-integral, and EV12 is not a substitute for an EV13 baseline. Current status is therefore **UNMEASURED AT `576ccaf`**, not PASS or FAIL. EV13-E must capture valid pre-change renderer metrics before performance edits and must not reopen the EV12 native-exit investigation.

## Visual baseline

The accepted PRE-EV13 micro-polish provides a coherent shell, restrained connection language, corrected execution hierarchy and consistent core icon sizing at 1600 × 1000. The broader historical screenshots support the EV13 backlog:

- Conversation Focus still gives configuration substantial visual weight relative to content.
- Files Focus can become a sparse full-width tree, and raw paths/cache-like names can dominate.
- Browser Focus presents controls and provenance correctly but underweights page content.
- Note Focus has excess unused width/space.
- Usage reads as a wide administrative table rather than a focused local-product surface.
- Inspector remains dense; several 8–10 px metadata styles and repeated border boxes compete for hierarchy.
- Node silhouette differentiation is present, but selected node interiors still share substantial visual structure.

Baseline classification: **COHERENT PRE-EV13 FOUNDATION / TARGETED HIERARCHY AND DENSITY WORK REQUIRED**.

## Module classification

| Module                     | Classification     | Phase 0 disposition                                                                       |
| -------------------------- | ------------------ | ----------------------------------------------------------------------------------------- |
| Shell                      | IMPORTANT          | Prove scaling and prevent App-level background events from disturbing Canvas.             |
| Sidebar                    | POLISH             | Architecture is sound; validate rail labels, focus, truncation and 640–1080 behavior.     |
| Canvas                     | IMPORTANT          | Keyboard parity and current reference/stress measurements are missing.                    |
| Inspector                  | IMPORTANT          | Overlay focus ownership plus narrow-width usability need correction.                      |
| Conversation               | POLISH             | Preserve explicit capture; make local content the protagonist.                            |
| Terminal                   | IMPORTANT          | Isolation foundation exists; prove no Canvas-wide rerender/latency regression.            |
| Note                       | POLISH             | Use Focus space better without changing Markdown/checklist behavior.                      |
| Diagram                    | IMPORTANT          | Preserve whiteboard; prove keyboard/large-document behavior.                              |
| Files                      | IMPORTANT          | Improve path hierarchy, large-tree behavior and space use.                                |
| Browser                    | POLISH             | Preserve trust boundary; elevate captured content and provenance hierarchy.               |
| Execution                  | NO_CHANGE_REQUIRED | PRE-EV13 hierarchy is accepted; only shared accessibility/regression coverage applies.    |
| Run                        | NO_CHANGE_REQUIRED | Structured Run architecture is preserved; validate focus/state semantics only.            |
| Run Result                 | NO_CHANGE_REQUIRED | Accepted progressive disclosure is preserved; validate status readability only.           |
| Sources                    | NO_CHANGE_REQUIRED | Provenance architecture is preserved; shared accessibility coverage applies.              |
| Environment                | POLISH             | Demote raw paths/IDs and tighten state hierarchy.                                         |
| Background Processes       | NO_CHANGE_REQUIRED | Ownership/actions/log bounds are explicit; regression coverage remains required.          |
| Activity                   | POLISH             | Existing page bound is good; refine density and focus navigation.                         |
| Usage                      | IMPORTANT          | Large tables and admin-dashboard visual language need measured adaptation.                |
| Notification Center        | POLISH             | Architecture is preserved; validate focus, narrow actions and status language.            |
| Command Palette            | IMPORTANT          | Native modal base is good; measure <=100 ms and complete combobox/listbox keyboard proof. |
| Quick Look                 | POLISH             | Existing modal model is good; verify focus return and long-content scaling.               |
| Focus Mode                 | IMPORTANT          | Manual trap exists; prove all embedded keyboard owners and constrained layouts.           |
| Permission Center          | IMPORTANT          | Responsive repair exists; carry performance debts without reopening native certification. |
| Settings                   | POLISH             | Shared controls are sound; verify 200% scaling and three-theme contrast.                  |
| Import / Export / Recovery | NO_CHANGE_REQUIRED | Security/recovery architecture is preserved; shared modal/state regression applies.       |

## Versioning validation and blocker triage

Human review approved the five Phase 0 documents. The closure candidate remains exactly those five Markdown files. Prettier initially flagged `EV13_ACCESSIBILITY_PERFORMANCE_POLISH.md`, `PHASE_0_CURRENT_STATE_AUDIT.md`, `EV13_FINDINGS_REGISTER.md`, and `EV13_ACCEPTANCE_MATRIX.md`; formatting was restricted to these approved documents. The implementation plan was already formatted. Prettier changes normalize Markdown layout and table alignment without changing the approved planning content.

### Original global run

`pnpm test` at the unchanged baseline `576ccaf` returned FAIL: 23 failed files, 107 passed files, 3 skipped files; 1 failed test, 376 passed tests, 3 skipped tests. This result is preserved and is not called global PASS.

The historical comparison source is `docs/evidence/pre-ev13-ux-refinement-round-2/VALIDATION_RESULTS.md` (22 failed / 108 passed / 3 skipped files), corroborated by the recorded PRE-EV13 console output. All 22 EV12 collector-failure paths match exactly. The additional path is `packages/core/src/ev8-ev9-reconciliation.test.ts`, whose orphan-recovery test timed out at 5000 ms and whose cleanup then reported `EBUSY` unlinking its temporary SQLite database. It is not an EV12 suite or a duplicate collector entry. It previously passed in the PRE-EV13 global run.

| Failed file in original run                                           | Signature                             | EV12 infrastructure | In historical 22-file failure set | Phase 0 documents can affect this failure |
| --------------------------------------------------------------------- | ------------------------------------- | ------------------- | --------------------------------- | ----------------------------------------- |
| `apps/desktop/scripts/acceptance-ev12-path-safety.test.mjs`           | No test suite found in file           | Yes                 | Yes                               | No                                        |
| `apps/desktop/scripts/ev12-canonical-harness-recovery.test.mjs`       | No test suite found in file           | Yes                 | Yes                               | No                                        |
| `apps/desktop/scripts/ev12-canonical-native-startup-control.test.mjs` | No test suite found in file           | Yes                 | Yes                               | No                                        |
| `apps/desktop/scripts/ev12-canonical-native-startup-matrix.test.mjs`  | No test suite found in file           | Yes                 | Yes                               | No                                        |
| `apps/desktop/scripts/ev12-cdp-launch.test.mjs`                       | No test suite found in file           | Yes                 | Yes                               | No                                        |
| `apps/desktop/scripts/ev12-native-gpu-policy.test.mjs`                | No test suite found in file           | Yes                 | Yes                               | No                                        |
| `apps/desktop/scripts/ev12-native-launch-config.test.mjs`             | No test suite found in file           | Yes                 | Yes                               | No                                        |
| `apps/desktop/scripts/ev12-native-readiness-oracle.test.mjs`          | No test suite found in file           | Yes                 | Yes                               | No                                        |
| `apps/desktop/scripts/ev12-native-runtime-stability.test.mjs`         | No test suite found in file           | Yes                 | Yes                               | No                                        |
| `apps/desktop/scripts/ev12-native-runtime-stability-policy.test.mjs`  | No test suite found in file           | Yes                 | Yes                               | No                                        |
| `apps/desktop/scripts/ev12-native-runtime-static-inspection.test.mjs` | No test suite found in file           | Yes                 | Yes                               | No                                        |
| `apps/desktop/scripts/ev12-path-safety-junction.test.mjs`             | No test suite found in file           | Yes                 | Yes                               | No                                        |
| `apps/desktop/scripts/ev12-performance-contract.test.mjs`             | No test suite found in file           | Yes                 | Yes                               | No                                        |
| `apps/desktop/scripts/ev12-performance-fixture.test.mjs`              | No test suite found in file           | Yes                 | Yes                               | No                                        |
| `apps/desktop/scripts/ev12-performance-native.test.mjs`               | No test suite found in file           | Yes                 | Yes                               | No                                        |
| `apps/desktop/scripts/ev12-performance-observability.test.mjs`        | No test suite found in file           | Yes                 | Yes                               | No                                        |
| `apps/desktop/scripts/ev12-performance-runner.test.mjs`               | No test suite found in file           | Yes                 | Yes                               | No                                        |
| `apps/desktop/scripts/ev12-performance-validity-native.test.mjs`      | No test suite found in file           | Yes                 | Yes                               | No                                        |
| `apps/desktop/scripts/ev12-ux-closure-001-evidence.test.mjs`          | No test suite found in file           | Yes                 | Yes                               | No                                        |
| `apps/desktop/scripts/ev12-ux-closure-001-oracle.test.mjs`            | No test suite found in file           | Yes                 | Yes                               | No                                        |
| `apps/desktop/scripts/sanitize-ev12-procmon.test.mjs`                 | No test suite found in file           | Yes                 | Yes                               | No                                        |
| `apps/desktop/scripts/validate-ev12-performance-harness.test.mjs`     | No test suite found in file           | Yes                 | Yes                               | No                                        |
| `packages/core/src/ev8-ev9-reconciliation.test.ts`                    | 5000 ms timeout; cleanup SQLite EBUSY | No                  | No; previously passed             | No                                        |

The raw observed set difference is one additional failed file, zero removed historical failures. This raw difference must not be reported as an identical 22-file run.

### Isolated confirmation and causality

`pnpm exec vitest run packages/core/src/ev8-ev9-reconciliation.test.ts --maxWorkers=2` passed both tests with no source, timeout, or configuration changes. `AttachConsole failed` stderr remained observable even during this passing run; it does not independently prove the timeout cause. The original additional failure is transient in the observed executions; its precise environmental mechanism is not established.

The tracked product, test files, package scripts, lockfile and test configuration remain unchanged at `576ccaf`. The candidates are untracked Markdown planning files, do not match test collection patterns, and are not imported or read by the failing test paths. The EV12 signature results from `node:test` suites collected by Vitest; the EV8–EV9 test operates on its own temporary database. Neither path consumes these documents. No Phase 0 causality or new product/test regression has been established; all historical debt remains preserved.

### Global repeat and final classification

One unchanged global repeat used `pnpm exec vitest run --maxWorkers=2 --reporter=json --outputFile=.tmp/ev13-phase0-triage-global.json`. It also returned FAIL. The structured report contains 133 file entries: 26 failed, including the same exact 22 EV12 collector paths plus these four integration files:

| Additional file in global repeat                             | Signature                                                     | Historical EV12 set | Phase 0 causality               |
| ------------------------------------------------------------ | ------------------------------------------------------------- | ------------------- | ------------------------------- |
| `packages/core/src/ev7-sources.test.ts`                      | 5000 ms timeout; temporary SQLite shared-memory cleanup EBUSY | No                  | None; own temporary fixture     |
| `packages/core/src/ev8-ev9-reconciliation.test.ts`           | 5000 ms timeout; temporary SQLite cleanup EBUSY               | No                  | None; own temporary fixture     |
| `packages/orchestration/src/context-surface-service.test.ts` | 5000 ms timeout; fixture Git commit command failed            | No                  | None; own temporary Git fixture |
| `packages/orchestration/src/git-service.test.ts`             | 5000 ms timeout                                               | No                  | None; own temporary Git fixture |

The repeat reported 5 failed assertions, 372 passed and 3 skipped. Its JSON `numFailedTestSuites=30` counts nested suites and must not be confused with the 26 failed file entries. A worker-termination timeout for `ev12-performance-fixture.test.mjs` was also observed. No historical harness was repaired or reclassified.

The three additional files other than EV8–EV9 passed together under `pnpm exec vitest run packages/core/src/ev7-sources.test.ts packages/orchestration/src/context-surface-service.test.ts packages/orchestration/src/git-service.test.ts --maxWorkers=2`: 3 files, 17 tests passed. With the separate EV8–EV9 run, all four integration files passed unchanged outside the full-suite execution. Their failures are execution-dependent and unrelated to the Markdown candidate. The exact host, contention or worker mechanism is not proven, and the global repeat remains FAIL.

The ignored raw repeat report remains local at `.tmp/ev13-phase0-triage-global.json`, SHA-256 `80EBC400E034A893FF0C06C7E1788A12C42DB5C89F70DF9B68E77F4B08F3143C`; it is excluded from the commit.

- `KNOWN_BASELINE_FAILURES`: the same 22 EV12 collector paths.
- Raw additional failed-file set versus PRE-EV13: 1 in the original run; 4 in the repeat.
- `NEW_FAILURES`: 0 new regressions attributable to Phase 0; this does not erase those raw set differences.
- `RESOLVED_BASELINE_FAILURES`: 0 of the historical 22 collector failures.
- `CURRENT_TOTAL`: original 23 failed files; repeat 26 failed files. Global result remains FAIL.
- `PHASE_0_CAUSALITY`: NONE; candidate consists only of Markdown, with no source/configuration changes or test references.
- `PHASE_0_TEST_GATE`: `PASS_WITH_PREEXISTING_GLOBAL_BASELINE_FAILURES`, using the authorized documentation-only gate and retaining unrelated execution-dependent failures above.

## Phase 0 conclusion

No spec conflict was found. The work can be executed in six controlled blocks without redesigning approved systems. There are no Phase 0 critical findings, but all IMPORTANT findings in the register are implementation gates. **STOP: EV13-A has not started.**
