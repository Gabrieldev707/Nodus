# Nodus Implementation Ledger

Current Gate: EV-GATE 3 — Canvas Interaction
Status: IN PROGRESS — EV1 and EV2 reviewed, approved and frozen PASS; STOP before EV4

## Repository recovery checkpoint — 2026-09-07

- User authorized versioning the recovered project, publishing to `git@github.com:Gabrieldev707/Nodus.git` on `main`, and committing/publishing subsequent implementation increments. Remote read-only preflight succeeded and returned no existing refs. No historical commits existed locally; this is an initial recovery snapshot, not a retrospective sequence of passed gates.
- Source of truth: this repository. Operational build/test copy: `C:\Dev\Nodus`. Remaining source-only changes at recovery are the keyboard-accessible minimap and its App/CanvasSurface/CSS integration. They still require validation. Source specs, EV3 plan/brief and ledger are retained.
- Imported all 177 existing EV3 evidence files (synthetic fixtures only) from the operational copy. Evidence logs are explicitly versioned; dependencies, build outputs, environment files and runtime databases remain excluded. Filename/content screening found no credential files or recognizable credential values among publishable files.
- Last historical quality run `quality-2026-09-07T15-44-36.799Z` passed typecheck/lint/164 tests (3 live opt-in skips)/build/Electron smoke. It predates the minimap fix. Native capture `2026-09-07T15-48-34.223Z` failed keyboard reachability; a source correction exists but is not yet validated.
- Latest recovered benchmark `benchmark-2026-09-07T15-49-41.649Z` is BELOW_TARGET: normal pan/zoom/Frame 59.69/60.00/60.00 fps; reference 100/200 57.44/60.00/59.32; stress 320/640 12.97/34.11/35.26. EV3 remains IN PROGRESS; no performance PASS.
- Fresh typecheck attempted in the source checkout triggered pnpm dependency restoration and failed restricted registry access before typechecking. That attempt was stopped; validation will use the already provisioned operational copy. No source validation PASS is claimed.
- EV1 and EV2 remain frozen PASS. Original Gate 10 remains PARTIAL (GitHub integration, packaging, final polish); publishing this repository does not complete the app's GitHub integration.

## EV-GATE 3 — execution, 2026-09-06

### Recovery continuation — 2026-09-07

- Final full benchmark on the verified build, with no exploratory flags: `benchmark-2026-09-07T16-46-41.902Z`, BELOW_TARGET, exit1. Pan/zoom/Frame fps: normal59.54/60.00/59.46; reference100/20042.21/52.03/53.28; stress320/6407.11/20.67/27.41. All three scenarios ran; no page errors or structural assertion failures. Prior measurements remain preserved; uncontrolled between-run variation is not presented as an isolated causal regression. Functional fixes are complete and verified, but reference/stress performance blocks EV3 PASS. No EV4 work started.

- Resumed after permission availability changed. Corrective editor tests GREEN:7/7. Native selection/gesture test `interactions-2026-09-07T16-30-12.509Z` PASS. A further real Ctrl+S-during-drag regression exposed a superseded navigation debounce splitting later history (`interactions-2026-09-07T16-38-47.351Z`, RED); explicit flush now cancels its queued timer. This narrow EV2 boundary correction is justified by the native regression. `interactions-2026-09-07T16-40-40.886Z` PASS includes checkpoint/continued pointer movement/exact two-step Undo.
- Final functional quality `quality-2026-09-07T16-41-21.138Z`: typecheck/lint/tests/build/smoke all exit0;57 files/168 tests passed,3 pre-existing opt-in skips. JS462.43/144.04gzip kB, CSS53.53/9.28gzip kB. Source and operational product/config parity:202 files compared,0 mismatches.
- Final runtime `runtime-2026-09-07T16-45-19.748Z` PASS:1,677 synthetic PTY bytes with surface2→2 and unchanged node/edge counters; real Usage samples13:45:31→13:45:37 with identical counters. Keep/Cancel/Stop/Undo lifecycle retains identity and restores STOPPED without respawn. Final native visual/restart matrix `2026-09-07T16-45-41.466Z` PASS.
- Graphics diagnostics identified91 root-document repaints for91 pan transformations. A viewport compositing probe created330+ layers without reaching the target. GPU complete data after readiness confirms active AMD/ANGLE D3D11; early basic data was incomplete. Synthetic benchmark now records shown/focused/unminimized window state to identify native occlusion effects. No experimental optimization CSS was shipped. See `docs/evolution/EV_GATE3_PROGRESS.md` for the retained performance limit and next investigation.

- At the earlier interruption after checkpoint `134bd7b`, the following changes were local and uncommitted: App selection-rectangle shortcut ownership; gesture finalization before history/structural commands and explicit flush; continued pointer gestures after checkpoint; associated unit/native regressions; diagnostic-only LayerTree instrumentation. Their subsequent validation is recorded above.
- RED was observed before fixes: focused unit test restored `created-during-session` after Undo/release; native modified-arrow test changed selected nodes by5px outside history. Product fixes now exist in the source checkout, but GREEN has not run. The new unit cases also cover first-drag Undo, checkpoint then continued drag, and commands/settings during gestures.
- Validation dispatch was rejected by automatic approval review because its account usage limit was exhausted (reported availability: 6:04 PM). The rejected command would have copied five explicit files to the operational checkout, run focused tests, built desktop and run isolated native interactions. It did not execute. No alternate route around that rejection was attempted. Source script syntax and `git diff --check` were checked locally; these do not establish runtime correctness.
- Resume instruction recorded at that interruption: synchronize/validate, collect opt-in layer diagnostics, investigate measured pan cost, rerun checks and commit/push the resulting increment. Those functional checks have since completed; EV3 remains IN PROGRESS on performance.

- Initial recovery snapshot published: `a6ac9944c9d489600467197409aab56e80b11467`, verified identical to remote `main`. Subsequent increments will be committed and pushed under the user's standing authorization.
- Four source-only product files synchronized by path/hash to the provisioned operational checkout. Fresh quality `quality-2026-09-07T16-09-26.823Z`: all five checks exit 0, 164 tests passed / 3 existing opt-in skips. Renderer JS462.00/143.93gzip kB; CSS53.53/9.28gzip kB.
- Native capture `2026-09-07T16-12-54.870Z` PASS: keyboard minimap, durable node arrows, creation/Undo/Redo, Frames, project settings, 3 themes × 3 densities × expanded/rail, narrow/focus/reduced-motion and restart. Pure Light/Graphite/True Black screenshots opened and inspected. Native interactions `interactions-2026-09-07T16-13-20.225Z` PASS includes repeated arrows, pointer resize, SQLite failure/retry, rectangle selection, alignment, multiple Frames and membership Undo.
- Independent follow-up review reproduced additional cases: modified arrows on focused multi-selection bypass structural history (`interactions-2026-09-07T16-16-06.092Z`, +5px unexpected); releasing drag after Undo restores a discarded snapshot (unit RED). These are open until their corrective tests pass.
- Exploratory pan hit-testing probe `benchmark-2026-09-07T16-14-58.483Z` proved native dragging activation and hit-testing restoration with all320/640 visible. It did not support the proposed optimization: pan11.79fps, zoom26.17, Frame30.76. No probe CSS shipped. Next diagnosis inspects layer paint/compositing; EV3 remains IN PROGRESS.

- User approved EV2 and authorized only EV3. EV1/EV2 PASS and their historical evidence remain frozen. Original Gate 10 remains PARTIAL: GitHub integration, packaging, final polish.
- Baseline rerun: `pnpm test --maxWorkers=4`, exit 0, 49 files / 139 tests passed, 3 existing live opt-in tests skipped, 27.99 s. No external calls.
- Fresh pre-EV3 backup: `C:\Users\gabriel\AppData\Local\Temp\nodus-ev3-baseline-38e7b019a67642509ecd23811e647e35` (313 files including historical evidence).
- Plan: `docs/evolution/EV_GATE3_PLAN.md`. No EV3 PASS until deterministic checks, native visual matrix, continuity and real performance measurements are complete.
- Ruling: Frames are independent spatial entities with one level of membership, not a seventh NodeType or runtime owner. Nested Frames are rejected, which prevents cycles without adding future layout semantics.
- Ruling: structural removal hides visual presence and retains node/process/history identity; Undo never restarts a process. Explicit stop is a separate guarded runtime operation.
- Ruling: the existing repository has unborn HEAD and all baseline files untracked. Preserve this authorized checkout, use a file baseline for review, and do not fabricate commits or discard historical work to satisfy worktree tooling.
- Delegation was attempted but the worker never left pending initialization; it was interrupted before any edits. Implementation continues locally, with the same scoped contracts and test-first checks.
- First integrated typecheck/lint/build passed. New focused checks: 8 autosave/flush/registry tests, 12 Core/structure/store tests, IPC validation; containment extension 10 commands/store tests passed. First full suite: 155 passed, one expected inventory mismatch due to additive `canvas_documents`; inventory updated without removing baseline assertions. A ConPTY `AttachConsole failed` shutdown diagnostic was captured; final sequential rerun pending.
- Native first partial run passed creation, durable undo/redo, Shift selection, Frame naming/movement with children and keyboard undo/redo. Failed harness selector ambiguity and later transient-save wait were corrected; no application page errors observed in those attempts. Evidence retained under `docs/evidence/ev3/2026-09-06T19-19-32.909Z` and `2026-09-06T19-22-18.763Z` in operational checkout; full matrix pending.
- Bundle investigation: importing geometry constants through the domain barrel pulled schema runtime into renderer (554.22 kB /169.30 gzip). A pure geometry-constants subpath reduced build to 460.46 kB /143.35 gzip; CSS53.35/9.25 gzip, fonts unchanged. No warning threshold was relaxed. Frame resizer default blue was replaced with the existing neutral border token after screenshot inspection.
- A command approval transiently failed due to account usage limits. After the user's continuation the same scoped escalated command was accepted; no bypass or alternative write path was used.
- Continuation 2026-09-07 UTC: native capture `2026-09-07T00-11-41.767Z` exit 0; matrix behavior, Frame history and restart passed. Image inspection revealed rail screenshots could precede async navigation completion; capture now waits for actual collapsed state and rendered frames before accepting visual evidence.
- Real isolated PTY evidence `runtime-2026-09-07T00-19-07.176Z`: 1,639 synthetic output bytes during sampled interval, Canvas render counter stayed 2; all node/edge counters unchanged. Cancel/Keep/Stop/Undo lifecycle passed with one owned terminal identity, no respawn. Usage harness initially compared loading footer to first sample, not two samples; corrected to wait for two actual sampled timestamps and requires rerun.
- Independent read-only review identified four Important issues (no Critical): native focused-arrow movement bypassed persistence/history; legacy APIs diverged from Canvas document; starting Browser could falsely acknowledge stop; new-node inspectors could read before creation commit. RED tests reproduced all four. Corrections are scoped to those boundaries; final reruns/re-review pending.
- Benchmark normal/reference completed measurements, but stress Frame gesture hit the View toolbar because historical minimum zoom 0.2 prevented fitting 320 nodes. Actual target/screenshot recorded at `benchmark-2026-09-07T00-16-58.654Z`. Overview minimum extended to 0.05 with matching backward-compatible Session validation, supported by failing viewport test. No FPS PASS inferred from an unexecuted gesture. Full benchmark rerun pending.
- Inspector fault-injection fixture `interactions-2026-09-07T00-27-24.459Z` reproduced missing-row inspector on failed creation (1 inspector, expected 0). Its close correctly remained blocked by unsaved work; harness cleanup now clears only its own synthetic failure trigger before closing.
- Native corrections passed: interactions `interactions-2026-09-07T05-05-35.810Z`, real PTY/two Usage samples/deletion `runtime-2026-09-07T05-05-45.160Z`, visual matrix `2026-09-07T05-06-05.687Z`, all exit 0. PTY added 1,663 synthetic bytes with all counters unchanged; Usage timestamps advanced from 02:05:56 to 02:06:02 with identical counters. Scoped Core 8 tests/typecheck/build passed. Additional repeated-arrow test reproduced 81 vs expected 82; capture routing now handles repeats and blocks unsupported modifier-arrow fallthrough, rerun pending.
- Full real benchmark `benchmark-2026-09-07T05-07-09.904Z`: normal pan/zoom/Frame 59.43/60.00/60.00 fps; 100 nodes/200 edges 56.70/53.38/53.44; 320 nodes/640 edges 12.81/27.40/43.03. **BELOW_TARGET, not performance PASS.** Hardware Ryzen 5 5625U, 12 logical CPUs, 15.4 GiB RAM, Windows, viewport1442×912/DPR1.25. Trace/CPU investigation retained; GPU/raster/composition and hit testing dominate, not whole-Canvas React rerenders.
- Performance probes are exploratory only and not shipped: viewport will-change showed no improvement; disabling edge hit-testing partially improved but stayed below target; separate edge layer worsened; reduced card detail and small SVG bounds were investigated. None establishes product PASS or justifies suppressing nodes/connections. Original full workload and failed metrics remain recorded.
- The earlier failed inspector harness left only its own isolated Electron open because close correctly rejected unsaved work. Four processes were resolved by exact temporary profile and executable path and stopped; no user app/process was touched, no material files deleted, evidence retained.

## EV-GATE 2 — closure, 2026-09-06

- EV1 frozen PASS; its palette/tokens/fonts/primitives and evidence are preserved. User approved EV2 and requires STOP before EV3.
- Plan: `docs/evolution/EV_GATE2_PLAN.md`. Baseline 122 tests passed / 3 live skipped; 161 checked files matched both checkouts. Pre-EV2 backup retained outside app data.
- Implemented: approved Sidebar/General/Pins/Recents, fixed Settings/local profile, persistent expand/rail and narrow behavior; historical WorkSession with rename/fallback, viewport/selection/drafts and safe restore; central commands/shortcuts/transient palette and Settings Search foundation. No permanent Sessions/Favorites page, Layouts or Templates.
- Persistence/Core: additive migration 0003; optimistic versions and project-validated visual references; hide preserves folders/history; dead runtime becomes STOPPED/ORPHANED and stale Runs INTERRUPTED, with no respawn. Close/switch drains mutations and drafts; session-bound callbacks prevent cross-session writes; failed persistence retains current work.
- Final sequential checks all exit 0: typecheck, lint, 49 files / 139 tests PASS (29.44 s, 3 existing live opt-in tests skipped), build, full native matrix, explicit fault-injection harness and 3 Electron smoke attempts. Previous 122 tests retained/passing. No external test calls.
- Final native evidence: `docs/evidence/ev2/2026-09-06T15-59-54.146Z/` (25 PNGs; 3 themes × 3 densities × expand/rail, narrow, keyboard/focus, 80 Recents, empty lists, project switching, titles/pins/profile, restart, SQLite failure/retry, dead-process restore). Zero page errors; readiness sample 4,946 ms, not a benchmark.
- Faults: `docs/evidence/ev2/faults-2026-09-06T16-00-20.146Z/result.json`. Delayed Save Note retains the latest edit only in its origin Session; failed Diagram reads preserve data and disable editing; failed initialization without work permits close.
- Smoke: `docs/evidence/ev1/smoke-2026-09-06T16-00-30.041Z/roundtrip.json`. Three READY/exit-0 runs, no missing-handler/application IPC errors; Chromium GPU shutdown diagnostics retained in stderr, not hidden or called empty. Hidden smoke is distinct from rendered UI proof.
- Build: JS 436.24 / 136.30 gzip kB; CSS 50.04 / 8.68 gzip kB; fonts unchanged. No dependency changes. EV1 tokens/primitives/fonts/theme logic, Master/Evolution, EV0 audit/matrix and EV1 report preserved by hashes.
- Full report and limitations: `docs/evolution/EV_GATE2_REPORT.md`. Integrity: `docs/evolution/EV_GATE2_INTEGRITY.json`, 166 source files mirror/operational match; 130 KEEP / 16 changed / 20 new, excluding generated caches. All baseline files retained. No commit/remote changes or user-app restart.
- EV1 remains reviewed/approved/frozen PASS. EV2 PASS is local Windows implementation/native evidence, not full performance, crash-proof keystroke durability or cross-platform certification. STOP before EV3.
- Original Gate 10 remains PARTIAL: GitHub integration, packaging, final polish. No remote integration work during EV2.

## EV-GATE 1 closure — 2026-09-05 America/Sao_Paulo

Final evidence timestamps are 2026-09-06 UTC. Scope and complete acceptance report: `docs/evolution/EV_GATE1_REPORT.md`; executed plan: `docs/evolution/EV_GATE1_PLAN.md`.

### Implemented / extended

- Centralized neutral palette and design tokens; Pure Light / Graphite / True Black; LIGHT/DARK/SYSTEM plus GRAPHITE/TRUE_BLACK; Comfortable default with token-based Compact/Spacious.
- Local Geist and JetBrains Mono variable fonts with fallback; typography/spacing/radius/elevation/border/icon/control/motion/focus tokens, reduced motion and coherent current controls.
- Functional Settings Appearance, validated versioned local preferences and legacy migration, OS theme listener, keyboard/Escape/focus restoration. Canvas DOM and unsaved Note draft survive appearance changes.
- Native window chrome foundation and minimal three-theme IPC with exact main sender/frame checks. Windows native overlay, macOS hiddenInset, Linux native frame. Sandbox, contextIsolation, CSP and renderer isolation retained.
- Primary hover contrast and sidebar overflow fixed following independent scoped review. Final startup/quit race fixed by keeping Core-independent appearance IPC until window close; separate regression test reproduces RED and proves three GREEN attempts.

### Tests / build / visual / performance

- Final product `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`: all exit 0. Suite: 44 passed files / 122 passed tests, 30.08 s; 3 credentialed live opt-in files/tests skipped, not rerun.
- `node apps/desktop/scripts/smoke-ev1.mjs`: 3 isolated startup/quit attempts PASS, exit 0, empty stderr. Evidence: `docs/evidence/ev1/smoke-2026-09-06T02-42-19.515Z/roundtrip.json`. Hidden launch is not a visible-window assertion.
- `node apps/desktop/scripts/capture-ev1.mjs`: real Electron acceptance PASS, exit 0; final evidence `docs/evidence/ev1/2026-09-06T02-44-45.658Z/roundtrip.json` and seven PNGs. Final capture-only animation-settling improvement revalidated with lint and full native acceptance, both exit 0; product build unchanged.
- Visually inspected Pure Light, Graphite and True Black. Native acceptance covers SYSTEM emulation, 28/34/40 px density without CSS zoom, loaded local fonts and forced failure fallback, reduced motion, focus, persist/reload, no Canvas remount or draft loss, 18-project sidebar at minimum window size, native minimize/maximize/restore and Electron hardening. No page errors.
- Basic minimum text contrast 5.36 / 6.46 / 7.54:1 across the three themes; primary hover >=4.5:1; visible focus 2.4 computed px at DPR 1.25. Not a full AA claim.
- Build verified main/CommonJS preload/renderer/CSP. Renderer JS 415.66 kB / 130.29 gzip (+6.37 / +1.87 vs EV0); CSS 43.38 / 7.71 gzip; fonts 101.50 kB local. Final fixture readiness sample 5,344 ms; not a comparative or large-canvas benchmark.

### Preservation / limitations / conflicts

- Core/domain/persistence/process/context services unchanged: all 90 package files identical to pre-EV1 backup. 151 compared product/config/test/script files match operational checkout and mirror; 127 unchanged, 12 changed, 12 new; no baseline source removals. Integrity inventory: `docs/evolution/EV_GATE1_INTEGRITY.json`.
- Master, Evolution, EV0 audit/matrix and historical ledger evidence preserved. No SPEC CONFLICT; the explicit approved Evolution appearance delta supersedes the historical two-theme presentation only.
- Native runtime tested on Windows; macOS/Linux and physical Snap/drag remain unvalidated. SYSTEM was emulated. Appearance is origin/profile-local, not the entire EV2 Settings feature. Future module visual polish, full accessibility and performance passes remain pending.
- **Original Gate 10 remains PARTIAL. Pending: GitHub integration; packaging; final polish. All must close before final PASS / EV-GATE 14.** No authentication-only promotion.
- No provider calls, private-data access, remote writes, commit/push or destructive action. Existing user app on 5175 was left running; native chrome/preload requires manual reopening after saving active work.

### Next

**STOP before EV-GATE 2**, exactly as requested. No EV2 implementation started.

## Historical EV-GATE 0 closure (preserved below)

The following EV0 review boundary was subsequently satisfied by the user's approval. Its audit record and original Master history remain unchanged.

## NODUS EVOLUTION LEDGER — 2026-09-05

### Completed

- Saved the approved `NODUS_POST_MASTER_EVOLUTION_SPEC.md` byte-for-byte in the repository and operational checkout `C:\Dev\Nodus`. SHA-256: `9E65916B8779D418EC5045A512D2C11DD4572E4DBFE8D4C964C915D9CB5F3254`.
- Master remains the frozen original source of truth; Evolution overrides only explicitly changed requirements. The prior visual addendum remains historical; Evolution explicitly supersedes its two-theme presentation with LIGHT/DARK/SYSTEM and GRAPHITE/TRUE_BLACK.
- Preserved the complete pre-audit ledger in `docs/evolution/EV_GATE0_LEDGER_BASELINE.md` (SHA-256 `8207E4CF2FDE45664B9102EC02218B9C2F513B0737F86DEB37E0403FBB5924A5`). Existing historical evidence and PASS records were not rewritten.
- Completed `docs/evolution/EV_GATE0_AUDIT.md` and `EV_GATE0_REQUIREMENTS_MATRIX.md`: 67 requirement groups, 9 KEEP / 30 EXTEND / 7 CHANGE / 19 NEW / 2 DEFERRED. Included existing functionality, UX gaps, domain/persistence migration direction, gate dependencies, regression risks, reusable tests and new acceptance tests.
- EV-GATE 0 PASS means this inventory and planning task is complete. It does not claim implementation of the Evolution Spec or completion of original Gate 10.

### In Progress

- None. Implementation intentionally paused before EV-GATE 1 for the user's requested review.

### Blocked

- Review boundary explicitly requested by the user; not a technical failure or new credential requirement. No original next gate or Evolution implementation was started.

### Deterministic Tests / Integration / E2E / Build / Performance

- Fresh `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build` in `C:\Dev\Nodus`: all exit 0 on 2026-09-05. Test result: 42 files / 106 tests passed, 3 live opt-in files/tests skipped; runner duration 36.48 s.
- Existing suite includes real local PTY, SQLite migrations/restart, Git fixtures, GraphQL, guarded state machines, context immutability, trusted IPC, path/origin security and Usage counters. Browser Core roundtrip uses its simulated runtime port.
- E2E: prior native screenshots/JSON are historical evidence, not rerun in EV0. Visual audit compared the historical Gate 7 Diagram capture against current components; Gate 9 JSON was also inspected. No capture artifact was overwritten and no fresh native E2E PASS is claimed.
- Build: workspace packages and desktop passed; main/CommonJS preload/CSP verification passed. Renderer JS 409.29 kB / 128.42 kB gzip; CSS 33.42 kB / 6.18 kB gzip.
- Performance: bundle evidence only. No FPS/menu/100-node/300-node benchmark PASS. Static risks include broad Canvas polling/remapping and an unbounded CLI event queue; quantitative effects are unmeasured.
- Durability probe on a new in-memory database reported synchronous=2 (FULL), journal_mode=memory. Production code does not explicitly set synchronous FULL; file-backed crash durability remains future acceptance, not a diagnosed NORMAL setting.

### Spec / Engineering / UX / Security Audit

- Preserved Master Gates 0–9 PASS evidence. User reports original Gate 10 ended and external authorization is complete; current code/ledger still show Gate 10 PARTIAL. Authentication success alone does not implement GitHub integration, packaging or final polish. Recorded as EV0-F01, not silently promoted or invalidated.
- Existing Core, Event Bus, persistence, process ownership, adapter neutrality, Git foundations, explicit snapshots, Browser isolation and real Usage are reusable. Domain scaffolds are not counted as complete UI features.
- Every EV-GATE 1–13 has actual implementation delta; EV14 is integrated regression/product audit. Permission enforcement must exist before profiles/checklists expose expanded execution, even though full Permission Center closes in EV12.
- UX gaps: themes/tokens/fonts/density; sidebar sessions/profile; generic cards; terminal/capture/browser content integration; whiteboard; Inspector; preview/manifest; Focus/Quick Look/layouts; keyboard/AA and measured performance.
- No external account/authentication/provider test or private browsing was performed in EV0. No commit, push, publication, remote mutation, dependency change or destructive action. Product code, migrations and tests remain unchanged; integrity evidence is recorded in `docs/evolution/EV_GATE0_EVIDENCE.json`.

### Architecture Deviations / Known Limitations / Spec Conflicts

- No new architecture deviation introduced. Historical deviations/limitations below remain evidence, not newly resolved claims.
- Git checkout has no commits and no remote; audit provenance uses file hashes, not an invented HEAD. The 142 product/config/test/script files matched between the operational checkout and thread mirror before audit.
- No SPEC CONFLICT proved. Explicit appearance delta is authorized. DEFERRED internal AI/vectors in Evolution §31 does not override the Constitution/Master prohibition; no such feature is authorized by this inventory.
- No full Evolution, original Gate 10, AA, crash recovery, installer or benchmark PASS is claimed.

### Next

- Await user review of `docs/evolution/EV_GATE0_AUDIT.md` and its requirement matrix. **Do not start EV-GATE 1 automatically.**

## Historical Master ledger (preserved record below)

The original pre-Evolution status and sections below are historical. The Evolution section above is the current task status; the complete original file is also preserved separately.

Original Current Gate: Gate 10 — GitHub / Packaging / Polish
Original Status: PARTIAL — GitHub authentication verified; Gate 10 implementation remains pending

## Completed

- Registered the approved Master Spec in the repository with the product name Nodus.
- Created the pnpm workspace and strict shared TypeScript configuration.
- Added the independent `@nodus/core` runtime bootstrap with an explicit lifecycle.
- Added the Electron/React/Vite desktop shell.
- Added hardened BrowserWindow options, navigation denial, a minimal preload API, and CSP.
- Added focused lifecycle and Electron-boundary tests using Vitest.
- Gate 0 PASS: `pnpm install`, `pnpm typecheck`, `pnpm lint`, `pnpm test`, and `pnpm build` all exited 0 on 2026-09-04.
- Gate 0 production smoke PASS: Electron emitted `NODUS_DESKTOP_READY` with title `Nodus`, `visible: true`, `destroyed: false`, and exit code 0.
- Added explicit Gate 1 domain entities, Zod boundary schemas, and guarded Run/TerminalSession state machines.
- Added a typed sequential Event Bus with unsubscribe, noncritical subscriber isolation, and critical error propagation.
- Added SQLite/Drizzle schema, an idempotent versioned migration, and repositories for Projects, Runs, and Activity.
- Added Activity projection from typed events and an in-process GraphQL Yoga API with validated Project creation.
- Composed database ownership, migrations, repositories, events, Activity, GraphQL, and lifecycle in the renderer-independent Core.
- Gate 1 PASS: `pnpm typecheck`, `pnpm lint`, `pnpm test`, and `pnpm build` all exited 0 on 2026-09-04.
- Gate 1 test evidence: 8 test files and 27 tests passed, including real in-memory SQLite migration/persistence and composed close/reopen persistence.
- Gate 1 production smoke PASS: Electron started the composed Core with an in-memory database, emitted `NODUS_DESKTOP_READY`, and exited 0.
- Added a Core-owned `ProcessManager` backed by the official `node-pty` native module with platform shell detection.
- Added real interactive session input, resize, suspend/resume, interrupt, termination, bounded 10k-line default scrollback, streamed disk logs, and a three-session default capacity.
- Added provider-neutral `ExecutionAdapter` contracts and a fully testable `ShellAdapter` with async observation.
- Added terminal metadata/resource repositories, restart orphan detection, GraphQL terminal operations, and `terminalOutput` subscription streaming.
- Gate 2 PASS: install, typecheck, lint, 11 test files / 36 tests, production build, and Electron smoke all exited 0 on 2026-09-04.
- Gate 2 real PTY acceptance PASS: a native interactive shell ran in the requested project directory, streamed its output, and persisted the same output to disk.
- Gate 2 renderer-remount acceptance PASS: detaching and reattaching independent output observers did not terminate or recreate the Core-owned PTY session.
- Added deterministic ContextService ordering, explicit inclusion, exact character/byte/item metrics, labeled token estimates, stable serialization, and deep-frozen snapshots.
- Added guarded Handoff lifecycle plus transactional Handoff/context, Run, and RunResult persistence/history.
- Added Shell Run orchestration with immutable context artifacts, explicit completion sentinels, disk output, deterministic status transitions, Git status/diff observation, and noncritical notification delivery.
- Added GraphQL Handoff creation/dispatch and Handoff/Run/RunResult history queries; native notifications are injected only by Electron main.
- Gate 3 PASS: typecheck, lint, 15 test files / 45 tests, production build, and Electron smoke all exited 0 on 2026-09-04.
- Gate 3 real roundtrip PASS: GraphQL Handoff → native PTY command → tracked file change → Git diff → RunResult/Activity/notification → clean shutdown/restart → durable history.
- Added a provider-neutral `RunExecutionAdapter` contract whose implementations own provider-specific launch and completion protocols.
- Added a real `CodexAdapter` for the installed official Codex CLI 0.144.6, preserving its existing authentication/configuration and transporting an explicit immutable Handoff context path.
- Added CODEX Handoff dispatch through the composed Core and GraphQL, with streamed logs, scoped interrupt/termination, logical terminal lifecycle, deterministic RunResult, Git observation, Activity, and notifications.
- Made adapter launch/stream exceptions deterministic: they now produce a FAILED Run, FAILED RunResult, failure event with cause, and a durable empty-or-populated terminal log.
- Gate 4 real Codex adapter acceptance PASS: official `codex exec --ephemeral --json` completed a harmless read-only request in an isolated temporary Git project and returned the required token with exit code 0.
- Gate 4 full Core roundtrip PASS: GraphQL Handoff → official Codex CLI → deterministic RunResult/session/log/notification completed with exit code 0 and durable observable state.
- Gate 4 PASS: typecheck, lint, 16 standard test files / 48 tests, production build, and Electron smoke all exited 0 on 2026-09-04; two credentialed live tests were separately enabled and both passed.
- Selected the Gate 5 explicit-selection bridge: the provider owns authentication/session/history, while only user-selected text crosses into a provenance-bearing immutable Handoff.
- Added exact-text conversation selection boundary validation, `ConversationBridgeService`, and in-process GraphQL capture/result-transfer operations.
- Added deterministic result transfer text containing Run ID, status, exit code, duration, changed files, diff availability, and timestamp without leaking local artifact paths or inventing a summary.
- Documented the Gate 5 candidate evaluation. Existing private-tab attachment was denied by the browser security boundary; no page content was accessed and no circumvention was attempted.
- Gate 5 local evidence PASS: typecheck, lint, 18 standard test files / 53 tests, production build, and Electron smoke all exited 0 on 2026-09-04.
- Gate 5 live acceptance PASS on 2026-09-04: 1/1 test passed in 92.70s with process exit 0 against the official authenticated Codex CLI in `read-only` and `--ephemeral` mode.
- Gate 5 exact external prompt was: `Respond with exactly NODUS_GATE5_BRIDGE_OK. Do not run tools or change files.`, followed by the adapter control suffix `Nodus immutable context snapshot: <ephemeral context.txt path>` and `Use that file as explicit supporting context.`
- Gate 5 exact local Handoff context was `[CONVERSATION_SELECTION]`, `source={"providerId":"chatgpt","transfer":"EXPLICIT_SELECTION"}`, and `The explicitly selected acceptance token is NODUS_GATE5_BRIDGE_OK.` No project file was attached or modified.
- Gate 5 received evidence: Codex output contained `NODUS_GATE5_BRIDGE_OK`; the persisted Run and RunResult were `COMPLETED`, exit code `0`, changed files `[]`, and the safe return text reported `Changed files (0): - none` without the ephemeral/private path.
- Gate 5 PASS real: explicit selection → immutable Handoff → official Codex → persisted deterministic RunResult → safe conversation return text completed successfully.
- Registered `docs/product/VISUAL_IDENTITY.md` as the frozen Nodus visual addendum: Pure Light/Pure Dark only, neutral monochrome Canvas-first IDE direction, SVG icon consistency, semantic status color, and restrained functional motion.
- Added bounded Canvas schemas and SQLite repositories for the six frozen node types, geometry, semantic directed connections, project isolation, duplicate/self-edge rejection, and deterministic snapshots.
- Added a renderer-independent `CanvasService`, GraphQL operations, and six narrow Electron IPC channels with Zod validation, exact trusted-sender checks, frozen preload exposure, and no renderer database/GraphQL authority.
- Added the controlled React Flow Canvas with pan/zoom, persisted drag/resize/connect, minimap, runtime status projection, semantic connection states, compact Lucide-based nodes, collapsible labeled sidebar, functional empty states, and Pure Light/Pure Dark switching.
- Gate 6 real restart evidence PASS: all six node types, geometry, and connections survived an actual SQLite close/reopen without moving backend truth into the renderer.
- Gate 6 rendered acceptance PASS: the production Electron application rendered six Core-backed nodes and five initial connections, exercised zoom and pan, persisted drag and resize through narrow IPC, persisted a sixth explicit connection, switched both frozen themes, and emitted zero renderer page errors.
- Gate 6 visual evidence: `docs/evidence/gate6-pure-dark.png` and `docs/evidence/gate6-pure-light.png`, captured from the native Electron window after automated behavioral assertions.
- Gate 6 quality PASS on 2026-09-04: `pnpm lint`, `pnpm typecheck`, `pnpm test` (25 files passed, 3 credentialed live files skipped; 67 tests passed, 3 skipped), `pnpm build`, and the production Electron smoke all exited 0.
- Gate 6 PASS real: the Canvas is a persisted projection/control surface over Core state and meets the frozen visual addendum without claiming final Gate 10 polish.

## In Progress

- Gate 8 isolated agent Browser runtime: sessions, origin policy, rendering, explicit read/snapshot, provenance, and Activity.

## Blocked

- None.

## Tests

- unit/integration: 106 passing in 42 files; 3 credentialed live tests remain skipped. Gate 9 adds real Windows process counters, CPU/PID/peak semantics, prepared-versus-sent context, SQLite/GraphQL restart and trusted Usage IPC, plus prior gates.
- integration: real SQLite migrations are idempotent; Project and terminal metadata persist; stale live sessions become `ORPHANED` on restart.
- acceptance: real native PTY command/output/cwd/disk-log roundtrip passed on Windows.
- live acceptance: one direct official Codex adapter test and one full GraphQL/Core/Codex roundtrip test passed against the installed authenticated CLI; both remain opt-in and are skipped by the standard offline suite.
- Gate 5 live acceptance: the third opt-in test passed separately against the official authenticated Codex CLI in read-only mode after explicit authorization.
- e2e: Electron production launch/render smoke passed; the Gate 6 Electron-capable acceptance exercised pan, zoom, drag, resize, connect, both themes, and real Core snapshots, with native-window screenshots retained as evidence.

## Build

- Gate 9 production build passed for all workspace packages; Electron main, CommonJS preload, renderer and CSP artifacts verified. Typecheck/lint/test/build and isolated production smoke all exited 0. Renderer JavaScript: 409.29 kB / 128.42 kB gzip after measured import optimization.

## Security Checks

- Electron renderer isolation is behaviorally protected by tests.
- Unexpected renderer windows are denied.
- Cross-origin renderer navigation is denied.
- CSP is declared in the renderer document.
- GraphQL is in-process only and binds no unauthenticated network listener.
- Renderer/preload expose no persistence, event, database, or GraphQL authority.
- Canvas IPC exposes only six allowlisted operations, validates inputs at the privileged boundary, and rejects any sender other than the main renderer webContents.
- Context IPC adds nine allowlisted commands with trusted-sender/input validation; context Handoff creation verifies project ownership, an explicit directed connection, and current saved selections. It never dispatches an adapter.
- Gate 7 file reads reject traversal, drive-relative/ADS/NUL paths, resolved junction escapes, invalid UTF-8 and binary text; reads are bounded to 2 MB per file / 10 MB total.
- Optional external dependency audit was not executed: the approval boundary rejected sending dependency metadata to an advisory service. No audit PASS is claimed, and no bypass was attempted.
- `node-pty` is explicitly allowlisted under pnpm 11 `allowBuilds`; unreviewed dependency build scripts remain denied by default.

## Architecture Deviations

- Drizzle's stable 0.45 line did not export the official `node:sqlite` driver required by this architecture. Gate 1 uses the official `drizzle-orm@1.0.0-rc.4` driver surface and protects it with real SQLite integration tests.
- The noninteractive Codex Run path uses Node child-process pipes instead of a PTY because Windows ConPTY altered/wrapped the CLI JSONL stream during the spike. Interactive Shell sessions remain real `node-pty` sessions; the provider-neutral adapter boundary is unchanged.

## Known Limitations

- The renderer now includes the persisted Canvas, context inspectors and local immutable Handoff creation. Interactive PTY/provider dispatch UI and whole-product integration remain unfinished; a local snapshot is not represented as a dispatched Run.
- Preload exposes immutable runtime metadata plus narrow Canvas/context commands, not arbitrary IPC, filesystem, database, or GraphQL access.
- GraphQL Yoga uses unmasked errors at the current in-process-only boundary so validated input errors remain inspectable; this must be tightened before any network exposure.
- Global Usage measures Windows managed root/Browser renderer PID RAM and normalized CPU deltas. First/unsupported samples are unavailable, not zero. Other platforms currently expose metadata only; complete process trees and application-shell totals are not claimed. Legacy per-terminal sample endpoints still expose basic metadata only.
- Sampled RAM peaks cover observed process samples during the current app session. Historical Browser runtime is unavailable because crash recovery cannot reconstruct the exact exit time. No automatic suspension/killing or external telemetry is implemented.
- Corrected a Gate 2 capability overclaim: node-pty pause/resume only controls the output socket. Process suspension now explicitly reports unavailable and refuses to set a false SUSPENDED state.
- Interactive shells inherit the desktop user's OS permissions; project path validation is not advertised as an OS sandbox.
- The Shell completion protocol uses an explicit per-Run sentinel, buffers across PTY chunk boundaries, and preserves raw output on disk.
- Codex startup inherits the user's own CLI config/plugins and can therefore be slower or emit nonfatal provider/plugin diagnostics; Nodus never reads or stores the CLI credential material.
- Codex waiting-for-human-input detection is not claimed for noninteractive `codex exec`; completion is grounded in the child-process exit event.
- On Windows, graceful SIGINT delivery to a piped Codex child is best-effort; forced termination remains scoped to that child process.
- The passing Windows suite can emit nonfatal `AttachConsole failed` diagnostics from node-pty's ConPTY process-list helper during teardown; the final Gate 7 suite exited 0 with all 87 standard assertions passing.
- The selected Conversation Bridge is intentionally explicit and adds one user transfer in each direction; no automatic provider-history access or result insertion is claimed.
- Provider-specific embedded/companion automation remains unvalidated and would require isolated human authentication, explicit sensitive-page authorization, and provider-policy review.
- Gate 6 establishes the neutral Canvas-first Pure Light/Pure Dark system, but final accessibility, density, motion, packaging, and whole-product visual polish remain explicit Gate 10 work; functional UI is not being treated as final polish.
- Browser and Usage are implemented. Disabled Activity/GitHub surfaces do not claim capabilities from later gates.
- Browser origin/permission enforcement is an Electron application boundary, not an OS network sandbox. Agent click/type/upload and provider authentication are not claimed. Each session has a unique nonpersistent partition; metadata and explicit bounded observations persist, not personal browser state.
- Gate 7 tree is bounded to 2,000 entries / 12 levels. Larger trees report the limit; selected unavailable sources stay visible for explicit removal. Binary files are not silently converted to textual Handoff context.
- Gate 10 still owns final accessibility/contrast, full responsive density, inspector ergonomics, unsaved-close warnings, motion and whole-product visual polish. The structured Diagram editor is intentionally not a general design tool.

## Next

- The authorized GitHub authentication check is complete. User-facing integration, packaging and visual/accessibility refinement remain pending; no Gate 10 or V1 completion claim. This turn is limited to authentication verification and ledger recording; no repository access or remote mutation is authorized by this check.

## Gate 7 acceptance — 2026-09-05

- PASS real: practical Files tree/selection/Git status; persisted Markdown/checklists; structured Diagram; explicit immutable Handoff inclusion for each surface; project-scoped Core ownership maintained.
- Versioned migration `0001_gate_7_context_surfaces` and composed SQLite restart tests preserve selections, Notes, Diagrams and original Handoff bytes after source changes.
- Final full suite: `pnpm test`, exit 0, 32 files / 87 tests passed, 3 live files/tests skipped. Full typecheck/lint/build passed; the final renderer load guard was separately revalidated with desktop typecheck, repository lint and desktop build, all exit 0.
- `node apps/desktop/scripts/capture-gate7.mjs` passed twice consecutively after visible-state synchronization: 3 local Handoffs, 0 external dispatches, restart persistence, draft/checklist protection, and no page errors. Each run used a newly generated synthetic workspace, local SQLite file and isolated Electron profile.
- Final production smoke exited 0 and emitted `NODUS_DESKTOP_READY`, title `Nodus`, visible true, destroyed false.
- Native screenshots reviewed: `docs/evidence/gate7-note-dark.png`, `gate7-files-dark.png`, `gate7-diagram-dark.png`, `gate7-diagram-light.png`; machine-readable result: `gate7-ui-roundtrip.json`.
- Independent read-only review found three P2 issues (unavailable selections, nested Git paths, late Note responses); each was corrected with regression tests and reviewer confirmation. Initial failing tests/visual attempts were not counted as PASS.
- Visual work applied the frozen neutral themes to all new inspectors, inputs and SVG controls; final Gate 10 polish remains explicitly pending.

## Gate 8 acceptance — 2026-09-05

- PASS real: project-associated isolated Chromium sessions, exact-origin grants, rendering/navigation/reload, explicit bounded read with provenance, durable observations, Activity events and restart STOPPED semantics.
- Migration `0002_gate_8_browser_runtime`; Core remains renderer-independent. Six trusted-sender IPC commands and narrow GraphQL operations expose no Electron objects or arbitrary page scripts. Web text never becomes an automatic shell instruction.
- Fresh `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`: exit 0. Full suite 38 files / 98 tests passed, 3 live tests skipped. Production smoke emitted `NODUS_DESKTOP_READY`, visible true / destroyed false, exit 0.
- Native acceptance `node apps/desktop/scripts/capture-gate8.mjs`, exit 0: only two test-owned loopback servers; separate synthetic cookie jars; no guest Node/preload authority; denied cross-origin requests/navigation/redirect, download, popup and notifications/geolocation; two observations persisted after restart, zero page errors. No authenticated provider or private browser content accessed.
- The first native attempt timed out waiting for a deliberately canceled navigation; changed only test synchronization to `noWaitAfter` plus explicit denial oracles. A separate regression reproduced a late callback touching a disposed database; active-session guards and retired-partition cancel-all cleanup fixed it (red then green).
- Evidence reviewed in Pure Dark and Pure Light: `docs/evidence/gate8-browser-dark.png`, `gate8-browser-light.png`, `gate8-local-page.png`, `gate8-ui-roundtrip.json`. Synthetic fixture retained at `C:\Users\gabriel\AppData\Local\Temp\nodus-gate8-ui-87QsYd`.
- Auxiliary security review ended at an account usage limit; no final reviewer approval is claimed. Local inspection and behavioral automated/native security checks completed. No critical finding remains known.
- Gate 10 retains final contrast/accessibility, density and whole-product polish. Gate 9 baseline renderer bundle: 492.18 kB / 151.76 kB gzip; investigate measured bundle growth before optimization.

## Gate 9 acceptance — 2026-09-05

- PASS real: global Usage shows managed sessions, PID/state/runtime, Windows RAM, normalized CPU deltas and sampled peaks. Core owns the read-only aggregation; one trusted IPC capability accepts no arbitrary PID. Polling is coalesced/throttled and only driven while the view is open.
- Context counts use persisted metadata, not reloaded file/page content. Prepared and sentAt-backed transferred Handoffs are separate. UTF-16 characters, UTF-8 bytes, items/files and estimatedTokens are explicit; estimates are not provider billing. Omitted/reused estimates remain unavailable without a baseline.
- `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`: exit 0; 42 files / 106 tests passed, 3 live files/tests skipped. Real Windows test measured only its own worker PID. No migration required for this read-only projection.
- Native `capture-gate9.mjs` passed twice (before and after final changes). Final fixture `C:\Users\gabriel\AppData\Local\Temp\nodus-gate9-ui-UAQOfo`: Browser renderer PID 37860, RAM/peak 101240832 bytes, measured CPU 0%, first CPU unavailable, prepared Handoffs 1, transferred 0, page errors 0. Values are sample evidence, not current process state.
- Final production smoke: `NODUS_DESKTOP_READY`, visible true, destroyed false, exit 0. Gate 8 native security regression also passed again with all origin/permission/download/popup/restart oracles.
- Native evidence in both frozen themes: `docs/evidence/gate9-usage-dark.png`, `gate9-usage-light.png`, `gate9-ui-roundtrip.json`; inspected rendered layouts. Frontend design skill guided the neutral engineering table, explicit unavailable values and persistent Canvas-first navigation; final whole-product polish remains pending.
- Measured optimization: before dependency-free Browser policy import, renderer was 497.89 kB / 153.35 kB gzip. After: 409.29 kB / 128.42 kB gzip (88.60 kB raw / 24.93 kB gzip reduction). No runtime security policy changed; native Browser regression passed.
- Red/green regressions corrected false process-suspension labeling and historical Browser runtime including restart downtime. An initial UI test correctly caught disabled Usage; a later fixture mismatch was corrected to supply Note expectedVersion, without weakening input validation.

## Gate 10 entry / explicit STOP — 2026-09-05

- Entered automatically after Gate 9 PASS. Local read-only preflight: working checkout `C:\Dev\Nodus`, branch `main`, no remote names, no HEAD commit. `git rev-parse --verify HEAD` reports `Needed a single revision`; this is an unborn repository, not data loss.
- Official `gh` is installed at `C:\Program Files\GitHub CLI\gh.exe`, version 2.97.0. Only `gh --version` and `gh auth status --help` were run. No authentication files, tokens, account history, private repositories or network-authenticated GitHub content were read.
- CLI help confirms that `gh auth status` actively tests account authentication. The existing external live authorization covers only the earlier `NODUS_GATE5_BRIDGE_OK` Codex test, not a new GitHub account check.
- STOP under MASTER_SPEC 61.1: new explicit external-service authorization is required before GitHub live validation. Proposed minimum check: `gh auth status --active --hostname github.com`, without `--show-token`. This must not create a repository, alter remote configuration, commit, push, create a PR, list private repository contents or publish a build.
- Authentication status is UNKNOWN, not declared missing or failed. No new credentials are requested in chat. Gate 10 is not PASS; packaging, final V1 UI integration and whole-product visual/accessibility polish remain unfinished.

## Authorized GitHub authentication check — 2026-09-05

- User explicitly authorized only a read-only official CLI authentication check and recording its result. No private code/repository access, publication or remote mutation was authorized.
- Executed `gh auth status --active --hostname github.com --json hosts` with a CLI-side `--jq` projection retaining only host, active and state. Did not use `--show-token`; no token or account identity was displayed or stored in this ledger.
- Result: `[{"accounts":[{"active":true,"state":"success"}],"host":"github.com"}]`. Authentication of the active github.com account is VALID. Command exit code 0; validity is established by the explicit `state: success`, not exit code alone (JSON mode can exit 0 for authentication problems).
- No repositories or private code were accessed. No repository creation, commit, push, PR, publication, account/configuration change or other remote mutation was performed.
- This resolves only the authentication-status check described in the historical STOP entry above. It does not establish GitHub product integration or Gate 10 PASS. Work this turn ends after recording the authorized result, as requested.
