# EV14-A contract-to-test traceability

Baseline: `2339d774569f79d810d6e228259c0acd9ae24613`. **39/39 mapped; planned verification, not 39 product PASS results.** Master/Evolution source sections control expectations, historical reports qualify implementation scope. Each source below is the original document, not authority derived from this inventory. Test IDs use the separate matrix namespace; C01 inventory and C01 test group are not the same identifier.

SOURCE_DOCUMENT / SOURCE_SECTION are recorded together in the authority column. CURRENT_PRODUCT_SURFACE is a current ownership anchor, not an exhaustive implementation review. BLOCKING_STATUS names the corresponding future criterion, not the EV14-A result. A result can cover multiple rows only with matching assertions and lane.

| CONTRACT_ID | Source document / section | Current product surface | EV14 test group | Test type | Evidence class | Blocking status | Historical relationship |
| --- | --- | --- | --- | --- | --- | --- | --- |
| C01 Shell | MASTER_SPEC.md §5; NODUS_POST_MASTER_EVOLUTION_SPEC.md §3 | `apps/desktop/src/App.tsx` | C01,F01 | Offline production E2E; Fixed screenshot/reachability matrix | RENDERER required lane; lower lanes separate | Required linked criteria BLOCKING; Phase U excluded | EV1/2/13-F; preserved, not final-code certification |
| C02 Sidebar | NODUS_POST_MASTER_EVOLUTION_SPEC.md §3; EV2 report | `apps/desktop/src/navigation` | C01,F01,G01 | Offline production E2E; Fixed screenshot/reachability matrix; Disposable real database/restart | RENDERER required lane; lower lanes separate | Required linked criteria BLOCKING; Phase U excluded | EV2/13-B/F; preserved, not final-code certification |
| C03 Canvas | MASTER_SPEC.md §6; NODUS_POST_MASTER_EVOLUTION_SPEC.md §4 | `apps/desktop/src/canvas/CanvasSurface.tsx` | C02,C07,D01,D03,D04 | Offline production E2E; Fixed four-invocation campaign; Protocol fixed supplemental campaign; Fixed output/poll observation | NATIVE required lane; lower lanes separate | Required linked criteria BLOCKING; Phase U excluded | EV3/13-E/F; preserved, not final-code certification |
| C04 Inspector | NODUS_POST_MASTER_EVOLUTION_SPEC.md §5; EV4 report; EV13-B | `apps/desktop/src/canvas/CanvasInspector.tsx` | C03,D03 | Offline production E2E; Protocol fixed supplemental campaign | RENDERER required lane; lower lanes separate | Required linked criteria BLOCKING; Phase U excluded | EV4/13-B/F; preserved, not final-code certification |
| C05 Conversation | MASTER_SPEC.md §8/§70; NODUS_POST_MASTER_EVOLUTION_SPEC.md §7/§8 | `packages/orchestration/src/conversation-bridge-service.ts` | C04,B03,J02 | Offline production E2E; Unit integration; Scope disposition only | BOUNDED_SANITY required lane; lower lanes separate | Required linked criteria BLOCKING; Phase U excluded | Original bridge fallback; EV5/11/13-C; preserved, not final-code certification |
| C06 Terminal | MASTER_SPEC.md §9/§25/§26 | `packages/terminal-runtime; apps/desktop/src/canvas/NodeVisualSurface.tsx` | B02,C05,D04 | Core integration + local shell smoke; Offline production E2E; Fixed output/poll observation | NATIVE required lane; lower lanes separate | Required linked criteria BLOCKING; Phase U excluded | EV3/5/11; E surrogate only; preserved, not final-code certification |
| C07 Note | MASTER_SPEC.md §10/§86; NODUS_POST_MASTER_EVOLUTION_SPEC.md §13 | `packages/orchestration/src/executable-note-service.ts` | B04,C04,G01 | Unit integration with offline adapters; Offline production E2E; Disposable real database/restart | RENDERER required lane; lower lanes separate | Required linked criteria BLOCKING; Phase U excluded | EV7/8/13-C; preserved, not final-code certification |
| C08 Diagram | MASTER_SPEC.md §11; NODUS_POST_MASTER_EVOLUTION_SPEC.md §9 | `apps/desktop/src/diagram/DiagramEditor.tsx` | B03,C05,D07 | Unit integration; Offline production E2E; Frozen six + five segments | RENDERER required lane; lower lanes separate | Required linked criteria BLOCKING; Phase U excluded | EV6/13-F; preserved, not final-code certification |
| C09 Files | MASTER_SPEC.md §12; NODUS_POST_MASTER_EVOLUTION_SPEC.md §6/§11 | `apps/desktop/src/context/ContextInspector.tsx` | B03,C04,C06,D03 | Unit integration; Offline production E2E; Protocol fixed supplemental campaign | RENDERER required lane; lower lanes separate | Required linked criteria BLOCKING; Phase U excluded | EV7/13-C/F; first-open UX debt; preserved, not final-code certification |
| C10 Browser | MASTER_SPEC.md §13/§42/§83; NODUS_POST_MASTER_EVOLUTION_SPEC.md §20 | `apps/desktop/electron/main/browser-runtime.ts` | C04,H03 | Offline production E2E; Disposable offline browser fixture | NATIVE required lane; lower lanes separate | Required linked criteria BLOCKING; Phase U excluded | Browser native history; EV13 renderer offline; preserved, not final-code certification |
| C11 Execution | MASTER_SPEC.md §27/§28; NODUS_POST_MASTER_EVOLUTION_SPEC.md §12 | `packages/terminal-runtime/src/execution-adapter.ts; packages/orchestration/src/structured-run-service.ts` | B04,C08,H04 | Unit integration with offline adapters; Offline production E2E; Offline negative integration + safe fixture logs | STATIC required lane; lower lanes separate | Required linked criteria BLOCKING; Phase U excluded | EV8 reconciliation; PRE-EV13; preserved, not final-code certification |
| C12 Execute With | NODUS_POST_MASTER_EVOLUTION_SPEC.md §12; PRE_EV13_EXECUTION_CONNECTIONS_REFRESH.md | `apps/desktop/src/execution/ExecuteWithDialog.tsx` | C08,H04 | Offline production E2E; Offline negative integration + safe fixture logs | RENDERER required lane; lower lanes separate | Required linked criteria BLOCKING; Phase U excluded | PRE-EV13; EV13-F; preserved, not final-code certification |
| C13 Run | MASTER_SPEC.md §31–34; NODUS_POST_MASTER_EVOLUTION_SPEC.md §14 | `packages/orchestration/src/run-service.ts` | B01,B04,C08 | Unit integration; Unit integration with offline adapters; Offline production E2E | STATIC required lane; lower lanes separate | Required linked criteria BLOCKING; Phase U excluded | EV8 reconciliation; PRE-EV13; preserved, not final-code certification |
| C14 Run Result | MASTER_SPEC.md §35/§36/§39 | `apps/desktop/src/execution/RunWorkspace.tsx` | B04,C08,C10 | Unit integration with offline adapters; Offline production E2E; Offline renderer + real local-shell E2E | RENDERER/STATIC for bounded subtests; C10-LOCAL_SHELL requires distinct NATIVE SQLite/Git/Shell evidence | Required linked criteria BLOCKING; Phase U excluded | EV8/9/PRE-EV13/13-F; preserved, not final-code certification |
| C15 Sources | NODUS_POST_MASTER_EVOLUTION_SPEC.md §6/§11; EV7 report | `packages/orchestration/src/source-service.ts` | B03,C06,D03 | Unit integration; Offline production E2E; Protocol fixed supplemental campaign | STATIC required lane; lower lanes separate | Required linked criteria BLOCKING; Phase U excluded | EV7; E Sources200 debt; preserved, not final-code certification |
| C16 Handoff | MASTER_SPEC.md §29/§30; NODUS_POST_MASTER_EVOLUTION_SPEC.md §11 | `packages/orchestration/src/context-handoff-service.ts` | B03,C06,C10 | Unit integration; Offline production E2E; Offline renderer + real local-shell E2E | RENDERER/STATIC for bounded subtests; C10-LOCAL_SHELL requires distinct NATIVE SQLite/Git/Shell evidence | Required linked criteria BLOCKING; Phase U excluded | EV4/7/8; preserved, not final-code certification |
| C17 Context Provenance | MASTER_SPEC.md §13.4/§30/§87; NODUS_POST_MASTER_EVOLUTION_SPEC.md §11 | `packages/orchestration/src/context-service.ts` | B03,H04 | Unit integration; Offline negative integration + safe fixture logs | STATIC required lane; lower lanes separate | Required linked criteria BLOCKING; Phase U excluded | EV7 manifest + historical tests; preserved, not final-code certification |
| C18 Environment | NODUS_POST_MASTER_EVOLUTION_SPEC.md §6/§16; EV9 report | `packages/core/src/environment-service.ts` | C09,D05 | Offline production E2E; Six-segment frozen workload | RENDERER required lane; lower lanes separate | Required linked criteria BLOCKING; Phase U excluded | EV8 reconciliation/EV9/13-D; preserved, not final-code certification |
| C19 Background Processes | MASTER_SPEC.md §25/§51; NODUS_POST_MASTER_EVOLUTION_SPEC.md §6 | `apps/desktop/src/environment; packages/terminal-runtime` | B02,C09,D05 | Core integration + local shell smoke; Offline production E2E; Six-segment frozen workload | NATIVE required lane; lower lanes separate | Required linked criteria BLOCKING; Phase U excluded | EV9/8 reconciliation; preserved, not final-code certification |
| C20 Activity | MASTER_SPEC.md §15/§37; NODUS_POST_MASTER_EVOLUTION_SPEC.md §16 | `packages/core/src/activity-projector.ts` | B05,C09,D05,G02 | Unit integration; Offline production E2E; Six-segment frozen workload; Bounded disposable unclean-epoch fixture | RENDERER required lane; lower lanes separate | Required linked criteria BLOCKING; Phase U excluded | EV9 reconciliation/EV12 activity; preserved, not final-code certification |
| C21 Usage | MASTER_SPEC.md §16/§51/§52; NODUS_POST_MASTER_EVOLUTION_SPEC.md §16 | `packages/orchestration/src/usage-service.ts` | B05,C09,D04,D05 | Unit integration; Offline production E2E; Fixed output/poll observation; Six-segment frozen workload | RENDERER required lane; lower lanes separate | Required linked criteria BLOCKING; Phase U excluded | EV9/13-E; preserved, not final-code certification |
| C22 Notification Service | MASTER_SPEC.md §50; NODUS_POST_MASTER_EVOLUTION_SPEC.md §14/§15 | `packages/orchestration/src/notification-service.ts` | B05,D06 | Unit integration; Fixed service burst/Center | STATIC required lane; lower lanes separate | Required linked criteria BLOCKING; Phase U excluded | EV10; preserved, not final-code certification |
| C23 Notification Center | NODUS_POST_MASTER_EVOLUTION_SPEC.md §15 | `apps/desktop/src/notifications` | C09,D04,D06 | Offline production E2E; Fixed output/poll observation; Fixed service burst/Center | RENDERER required lane; lower lanes separate | Required linked criteria BLOCKING; Phase U excluded | EV10/13-F; 500 mount debt; preserved, not final-code certification |
| C24 Command Palette | NODUS_POST_MASTER_EVOLUTION_SPEC.md §22/§28; EV13 PERF-01 | `apps/desktop/src/navigation/NavigationDialogs.tsx` | C01,D02,E01 | Offline production E2E; Four fixed latency cells; Manual + automated keyboard | RENDERER required lane; lower lanes separate | Required linked criteria BLOCKING; Phase U excluded | EV2/11/13-A/E; preserved, not final-code certification |
| C25 Quick Look | NODUS_POST_MASTER_EVOLUTION_SPEC.md §7/§22 | `apps/desktop/src/spatial/QuickLook.tsx` | C04,E01,D08 | Offline production E2E; Manual + automated keyboard; Fixed twelve segments | RENDERER required lane; lower lanes separate | Required linked criteria BLOCKING; Phase U excluded | EV11-LIMIT-QL-001; EV13-F; preserved, not final-code certification |
| C26 Focus Mode | NODUS_POST_MASTER_EVOLUTION_SPEC.md §7/§29 | `apps/desktop/src/spatial/FocusMode.tsx` | C04,C05,E01,G01,D08 | Offline production E2E; Manual + automated keyboard; Disposable real database/restart; Fixed twelve segments | RENDERER required lane; lower lanes separate | Required linked criteria BLOCKING; Phase U excluded | EV11/13-C/F; preserved, not final-code certification |
| C27 Permission Center | MASTER_SPEC.md §45; NODUS_POST_MASTER_EVOLUTION_SPEC.md §18; EV12 Revision1 | `apps/desktop/src/permissions/PermissionCenter.tsx` | B06,C09,D09,D10,H04 | Unit integration; Offline production E2E; Revision1 warmup + five valid; Addendum warmup + five valid; Offline negative integration + safe fixture logs | NATIVE required lane; lower lanes separate | Required linked criteria BLOCKING; Phase U excluded | EV12 repaired narrow UX; performance debt; preserved, not final-code certification |
| C28 Settings | NODUS_POST_MASTER_EVOLUTION_SPEC.md §21/§22; EV1/2 | `apps/desktop/src/appearance/AppearanceSettings.tsx` | C09,E02,F01,G01 | Offline production E2E; Computed contrast + manual review; Fixed screenshot/reachability matrix; Disposable real database/restart | RENDERER required lane; lower lanes separate | Required linked criteria BLOCKING; Phase U excluded | EV1/2/13-F; preserved, not final-code certification |
| C29 Recovery | MASTER_SPEC.md §48; NODUS_POST_MASTER_EVOLUTION_SPEC.md §19/§30 | `packages/orchestration/src/recovery-service.ts` | G02,I01 | Bounded disposable unclean-epoch fixture; Future authorized bounded normal smoke/acceptance; no old investigation | NATIVE required lane; lower lanes separate | Required linked criteria BLOCKING; Phase U excluded | EV12 formal debt + functional evidence; preserved, not final-code certification |
| C30 Import | NODUS_POST_MASTER_EVOLUTION_SPEC.md §24; EV12 report | `packages/orchestration/src/project-bundle-service.ts` | G03,H01 | Versioned fixture roundtrip/rejection; Negative unit integration | NATIVE required lane; lower lanes separate | Required linked criteria BLOCKING; Phase U excluded | EV12 bundle tests/native history; preserved, not final-code certification |
| C31 Export | NODUS_POST_MASTER_EVOLUTION_SPEC.md §24; EV12 report | `packages/persistence/src/project-bundle-repository.ts` | G03,H04 | Versioned fixture roundtrip/rejection; Offline negative integration + safe fixture logs | STATIC required lane; lower lanes separate | Required linked criteria BLOCKING; Phase U excluded | EV12 bundle defaults; preserved, not final-code certification |
| C32 Git | MASTER_SPEC.md §39; NODUS_POST_MASTER_EVOLUTION_SPEC.md §6 | `packages/orchestration/src/git-service.ts` | B07,C09,H04 | Disposable repository integration; Offline production E2E; Offline negative integration + safe fixture logs | STATIC required lane; lower lanes separate | Required linked criteria BLOCKING; Phase U excluded | Original Git + EV9 facts; preserved, not final-code certification |
| C33 Diff | MASTER_SPEC.md §34–36/§39 | `apps/desktop/src/execution/RunWorkspace.tsx` | B07,C08,C10 | Disposable repository integration; Offline production E2E; Offline renderer + real local-shell E2E | RENDERER/STATIC for bounded subtests; C10-LOCAL_SHELL requires distinct NATIVE SQLite/Git/Shell evidence | Required linked criteria BLOCKING; Phase U excluded | PRE-EV13/13-F; preserved, not final-code certification |
| C34 File State | MASTER_SPEC.md §40; NODUS_POST_MASTER_EVOLUTION_SPEC.md §11 | `packages/orchestration/src/context-surface-service.ts` | B03,B07,H01 | Unit integration; Disposable repository integration; Negative unit integration | STATIC required lane; lower lanes separate | Required linked criteria BLOCKING; Phase U excluded | EV7/12 paths/history; preserved, not final-code certification |
| C35 Themes | NODUS_POST_MASTER_EVOLUTION_SPEC.md §2/§23; EV1 report | `apps/desktop/src/appearance; apps/desktop/electron/shared/theme-palette.ts` | E02,F01 | Computed contrast + manual review; Fixed screenshot/reachability matrix | RENDERER required lane; lower lanes separate | Required linked criteria BLOCKING; Phase U excluded | EV1/13-D/F; preserved, not final-code certification |
| C36 Accessibility | NODUS_POST_MASTER_EVOLUTION_SPEC.md §23; EV13 A11Y-01..10 | `apps/desktop/src/accessibility` | E01,E02 | Manual + automated keyboard; Computed contrast + manual review | RENDERER required lane; lower lanes separate | Required linked criteria BLOCKING; Phase U excluded | EV13-A/F bounded keyboard audit; preserved, not final-code certification |
| C37 Adaptive Layout | EV13 ADAPT-01..07; EV13-B | `apps/desktop/src/styles.css; canvas/inspector-presentation.ts` | C03,F01 | Offline production E2E; Fixed screenshot/reachability matrix | RENDERER required lane; lower lanes separate | Required linked criteria BLOCKING; Phase U excluded | EV13-B/F; preserved, not final-code certification |
| C38 Persistence / Continuity | MASTER_SPEC.md §38/§48; NODUS_POST_MASTER_EVOLUTION_SPEC.md §17/§19 | `packages/persistence; packages/orchestration/src/work-session-service.ts` | G01,G02,G03 | Disposable real database/restart; Bounded disposable unclean-epoch fixture; Versioned fixture roundtrip/rejection | NATIVE required lane; lower lanes separate | Required linked criteria BLOCKING; Phase U excluded | EV2/11/12; F bounded doubles; preserved, not final-code certification |
| C39 Security / Governance | MASTER_SPEC.md §18/§41/§43–47/§88; NODUS_POST_MASTER_EVOLUTION_SPEC.md §20 | `apps/desktop/electron; packages/domain; packages/orchestration` | A01,H01,H02,H03,H04 | Static boundary review; Negative unit integration; Schema/bridge review + bounded smoke; Disposable offline browser fixture; Offline negative integration + safe fixture logs | STATIC required lane; lower lanes separate | Required linked criteria BLOCKING; Phase U excluded | EV7/12 security + EV13 bounded audit; preserved, not final-code certification |

## Cross-check findings and prospective correction

- All 39 contract identities are unique; all point to at least one of the 49 distinct test groups. Shared Run/Result/Diff owners are separate obligations, not duplicate acceptance results. Sources membership, explicit inclusion and immutable provenance are also separate obligations.
- C07 connection creation has direct authority in Evolution §10 and Master §7. It belongs to inventory C03 Canvas operational structure (and context semantics C16), not a fortieth invented requirement. The Phase 0 inventory did not list C07 under C03; this audit explicitly adds the cross-reference prospectively.
- A02, I02, J01 and Q01–Q04 are audit/quality obligations, not new product features. Their authority is the approved EV14 brief and Evolution §32. D11 is descriptive resource coverage under Master §51 / Evolution §28, not a universal 100ms threshold.
- J02 deliberately has DEFERRED_PHASE_U for live provider qualification; the offline explicit-selection/fallback contract still maps C05→B03/C04. No unqualified web capture is relabelled as real provider history. Master §70 permits explicit fallback after an unreliable integration spike; the approved Phase U boundary preserves that limit.
- EV11 Quick Look implementation limit conflicts with the full aspirational enumeration in Evolution §7 only if the full feature scope is silently claimed. Preserve EV11-LIMIT-QL-001 and test supported node-centric paths; no new requirement or feature expansion here.
- C37 adaptive seven-width scope comes from approved EV13 ADAPT-01..07 and `EV13_B_ADAPTIVE_LAYOUT_CLOSURE.md`, not an invented mobile requirement.
- Historical Gate10 PARTIAL is not an automatic current blocker. No specific new mandatory exception was established. EV4/EV12 exact mandatory contracts remain blockers despite that governance disposition.

## Forty-nine method dispositions

### Broader capability scope accounting

Original Evolution sections were inspected directly. Filename/content searches and current App/Settings/navigation sources were inspected, not executed. STATIC_NOT_FOUND means no surface was located in this inspection; not an implemented feature or product PASS. These are sub-obligations of A02/C28/C01/C39, not new contract IDs or an EV14-G block.

| Capability | Original source | Current surface / scope | Test mapping | Method / blocking disposition |
| --- | --- | --- | --- | --- |
| Broader Settings | Evolution §21 | AppearanceSettings, Canvas preferences, ProfileDialog, PermissionCenter, notification policy and Execution Profile expose implemented subsets; no general language/shortcut editor found | A02,C09,H04,G01 | Partial: test actual scopes/search/persistence; missing settings not implemented; exact §21 completeness review required in final audit |
| First project | Evolution §25 | App.tsx project-empty/Open project folder, project.open command, Sidebar recents; Environment detects capabilities | A02,C01,C09 | Supported bounded initial-open path; no SaaS wizard claimed |
| Clone / contextual first-use hints | Evolution §25 | No Clone repository action or one-time Connection/Inspector/Focus/Handoff hint subsystem located | A02,C01,J03 | STATIC_NOT_FOUND / product scope gap; final exact-contract review required, not automatically deferred by Gate10 |
| Hidden diagnostics UI | Evolution §26 | Environment exposes runtime/adapter/log facts; no complete hidden event/GraphQL/partition/DB/performance UI located | A02,H02,I02 | Partial observability, not full diagnostics implementation; explicit product scope gap; no native investigation authorized here |
| Updates | Evolution §26; approved Gate10 governance | No update-check/install subsystem located; auto-check says may, install requires consent | A02,H04,J03 | Absent optional auto-check; packaging/update integration deferred to release preparation; any future install still needs consent |
| i18n | Evolution §26: architecture ready, initial PT-BR+EN, never auto-translate user content | App/NavigationDialogs/AppearanceSettings have English literals; no locale catalog/language switch located; toLocaleString is not UI translation | A02,C09,J01 | STATIC_NOT_FOUND bilingual UI/readiness; explicit product/spec gap, not Phase U-only usability. Final completeness cannot claim bilingual PASS |

Missing mandatory capabilities require a later product finding/decision; do not hide them as Gate10 release polish or certify them with appearance fixtures. No feature implementation or deferral waiver is created here. This distinguishes method scope accounting from actual product acceptance.

READY means the method is specified and its existing runner can be selected under later authority; **it does not mean it was executed or passed**. NEEDS_HARNESS_FIX means a later execution entrypoint is not qualified; no results may be collected with the historical writer unchanged. This audit does not hide that prerequisite.

| TEST_ID | Planned obligation | Disposition | Entry point / exact prerequisite |
| --- | --- | --- | --- |
| A01 | Architecture | READY | Master §§18,41,43–47,88 + Electron main/preload static boundary review |
| A02 | Spec/current capability map | READY | Approved 39-row contract inventory and historical final reports |
| B01 | Domain/state machines | READY | packages/domain/src/state-machines.test.ts; execution.test.ts |
| B02 | PTY/process ownership | READY | packages/terminal-runtime/src/process-manager.test.ts; real-pty.test.ts; real local Shell only, live CLI suites excluded |
| B03 | Sources/context/Diagram | READY | packages/core/src/ev7-sources.test.ts; orchestration context/source/bridge tests; domain canvas/browser schemas |
| B04 | Execution/Run/Note | READY | packages/orchestration/src/structured-run-service.test.ts; executable-note-service.test.ts; core/pre-ev13-structured-run.test.ts |
| B05 | Activity/Usage/Notifications | READY | packages/orchestration/src/notification-service.test.ts; usage-service.test.ts; packages/core/src/activity-projector.test.ts |
| B06 | Permission policies | READY | packages/orchestration/src/permission-service.test.ts; packages/domain/src/permission.test.ts |
| B07 | Git/diff/file truth | READY | packages/orchestration/src/git-service.test.ts; context-surface-service.test.ts; disposable repository only |
| C01 | Shell/Sidebar/Palette | NEEDS_HARNESS_FIX | EV13 A/B/C/D/F renderer fixtures/selectors are references; migrate initializer to explicit hashed EV14 fixture, fresh evidence root and current source identity; RENDERER only |
| C02 | Canvas structure | NEEDS_HARNESS_FIX | EV13 A/B/C/D/F renderer fixtures/selectors are references; migrate initializer to explicit hashed EV14 fixture, fresh evidence root and current source identity; RENDERER only |
| C03 | Inspector | NEEDS_HARNESS_FIX | EV13 A/B/C/D/F renderer fixtures/selectors are references; migrate initializer to explicit hashed EV14 fixture, fresh evidence root and current source identity; RENDERER only |
| C04 | Focus/Quick Look/six-type reading | NEEDS_HARNESS_FIX | EV13 A/B/C/D/F renderer fixtures/selectors are references; migrate initializer to explicit hashed EV14 fixture, fresh evidence root and current source identity; RENDERER only |
| C05 | Terminal/Diagram keyboard | NEEDS_HARNESS_FIX | EV13 A/B/C/D/F renderer fixtures/selectors are references; migrate initializer to explicit hashed EV14 fixture, fresh evidence root and current source identity; RENDERER only |
| C06 | Sources preview/Handoff | NEEDS_HARNESS_FIX | EV13 A/B/C/D/F renderer fixtures/selectors are references; migrate initializer to explicit hashed EV14 fixture, fresh evidence root and current source identity; RENDERER only |
| C07 | Connections | NEEDS_HARNESS_FIX | EV13 A/B/C/D/F renderer fixtures/selectors are references; migrate initializer to explicit hashed EV14 fixture, fresh evidence root and current source identity; RENDERER only |
| C08 | Execute With/Run/Result | NEEDS_HARNESS_FIX | EV13 A/B/C/D/F renderer fixtures/selectors are references; migrate initializer to explicit hashed EV14 fixture, fresh evidence root and current source identity; RENDERER only |
| C09 | Environment/Activity/Usage/Permissions/Settings | NEEDS_HARNESS_FIX | EV13 A/B/C/D/F renderer fixtures/selectors are references; migrate initializer to explicit hashed EV14 fixture, fresh evidence root and current source identity; RENDERER only |
| C10 | Cross-module core loop | NEEDS_HARNESS_FIX | Two separately identified paths: hashed offline RENDERER loop and actual local-shell/isolated SQLite/Git NATIVE loop. Fresh EV14 roots, real files/diff/exit and immutable Handoff lineage; no direct Run completion mutation in the native path |
| D01 | EV4 complete Canvas contract | NEEDS_HARNESS_FIX | Do not invoke benchmark-ev4-series unchanged: new root, normal native launcher without inspector/probes, stop on unsafe runtime, assert each Frame child delta/Undo; fixed 18 segments |
| D02 | PERF-01 Palette/menu | NEEDS_HARNESS_FIX | Five-attempt/MAX oracle qualified offline; real input→visible same-clock adapter + foreground/fixture/page/GPU validity and reset/warmup must be qualified before real cells |
| D03 | Move/connection/Inspector | NEEDS_HARNESS_FIX | Fresh EV14 entrypoint/evidence root, fixture/source/build hashes, actual lane eligibility, no historical output overwrite; qualify adapter before this row executes |
| D04 | Render isolation | NEEDS_HARNESS_FIX | Fresh EV14 entrypoint/evidence root, fixture/source/build hashes, actual lane eligibility, no historical output overwrite; qualify adapter before this row executes |
| D05 | EV9 system surfaces | NEEDS_HARNESS_FIX | Fresh EV14 entrypoint/evidence root, fixture/source/build hashes, actual lane eligibility, no historical output overwrite; qualify adapter before this row executes |
| D06 | EV10 notifications | NEEDS_HARNESS_FIX | Fresh EV14 entrypoint/evidence root, fixture/source/build hashes, actual lane eligibility, no historical output overwrite; qualify adapter before this row executes |
| D07 | EV6/7 Diagram/context | NEEDS_HARNESS_FIX | Fresh EV14 entrypoint/evidence root, fixture/source/build hashes, actual lane eligibility, no historical output overwrite; qualify adapter before this row executes |
| D08 | EV11 spatial/navigation | NEEDS_HARNESS_FIX | Fresh EV14 entrypoint/evidence root, fixture/source/build hashes, actual lane eligibility, no historical output overwrite; qualify adapter before this row executes |
| D09 | EV12 Permission Center | NEEDS_HARNESS_FIX | EV12 canonical builder exists; new identity/native Revision1 dispatch boundary+all-sample budgets; never reuse frozen old root or apply E outlier invalidation |
| D10 | EV12 Pending Request | NEEDS_HARNESS_FIX | EV12 canonical builder exists; new identity/native Revision1 dispatch boundary+all-sample budgets; never reuse frozen old root or apply E outlier invalidation |
| D11 | Large surfaces/resources/lifecycle | NEEDS_HARNESS_FIX | Fresh EV14 entrypoint/evidence root, fixture/source/build hashes, actual lane eligibility, no historical output overwrite; qualify adapter before this row executes |
| E01 | Keyboard/focus | NEEDS_HARNESS_FIX | EV13 A/B/C/D/F renderer fixtures/selectors are references; migrate initializer to explicit hashed EV14 fixture, fresh evidence root and current source identity; RENDERER only |
| E02 | Contrast/scale/motion | READY | apps/desktop/scripts/acceptance-ev13-a.mjs contrast calculations as reference; fresh EV14 visual manifest required |
| F01 | Themes/density/adaptation | NEEDS_HARNESS_FIX | EV13 A/B/C/D/F renderer fixtures/selectors are references; migrate initializer to explicit hashed EV14 fixture, fresh evidence root and current source identity; RENDERER only |
| G01 | Persistence/normal continuity | NEEDS_HARNESS_FIX | Core/persistence tests exist; actual isolated SQLite/restart/bundle driver must distinguish service doubles from durable real native continuity before acceptance |
| G02 | Recovery | NEEDS_HARNESS_FIX | Core/persistence tests exist; actual isolated SQLite/restart/bundle driver must distinguish service doubles from durable real native continuity before acceptance |
| G03 | Import/export | NEEDS_HARNESS_FIX | Core/persistence tests exist; actual isolated SQLite/restart/bundle driver must distinguish service doubles from durable real native continuity before acceptance |
| H01 | Paths/files/bundle validation | READY | packages/domain/src/project-bundle.test.ts; packages/core/src/ev12-permission-recovery.test.ts; approved path-safety node:test partition |
| H02 | IPC/GraphQL privilege | READY | packages/graphql/src/api.test.ts; apps/desktop/electron IPC/preload source review; actual bounded bridge smoke separate |
| H03 | Browser isolation | NEEDS_HARNESS_FIX | Fresh EV14 entrypoint/evidence root, fixture/source/build hashes, actual lane eligibility, no historical output overwrite; qualify adapter before this row executes |
| H04 | Governance/provenance/redaction | READY | packages/domain/src/permission.test.ts; orchestration permission/context/Git tests; no live upload/provider |
| I01 | Native READY/exit qualification | NEEDS_HARNESS_FIX | Bounded ordinary native launch/READY/authoritative natural child exit only; no ProcMon/repeated 0xC0000135 investigation or forced-cleanup clean-exit claim |
| I02 | Evidence lane integrity | READY | ev14-methods.ts qualifyEvidence and exact origin/claim tests; per-record provenance mandatory |
| J01 | Historical debt overlay | READY | EV14 historical debt register + immutable source reports + new criterion-scoped overlay |
| J02 | Provider/Phase U boundary | DEFERRED_PHASE_U | Live provider login/bridge/session certification in separately authorized Phase U; offline explicit-selection regression retained in B03/C04 |
| J03 | Historical Gate10 disposition / specific contract exception | READY | Human governance overlay; exception requires named exact frozen contract |
| Q01 | Workspace typecheck | READY | pnpm typecheck in EV14-B; not run in EV14-A |
| Q02 | Lint | READY | Declared supported scoped ESLint in EV14-B; no false global PASS |
| Q03 | Unit/integration collection accounting | READY | Broad Vitest outcome + exact collector-baseline.json comparator + safe supported node:test partition; historical diagnostic campaigns excluded |
| Q04 | Build | READY | pnpm build in EV14-B; not run in EV14-A |

Disposition counts: READY=20; NEEDS_HARNESS_FIX=28; DEFERRED_PHASE_U=1. NEEDS_FIXTURE_FIX=0; NEEDS_AUTHORITY_CLARIFICATION=0; NOT_APPLICABLE=0. Future harness prerequisites are explicit unresolved execution preparation, not product FAIL. Whether they prevent EV14-A closure is adjudicated in the methods/closure audit, not concealed by READY prose.

## Actual-adapter continuation dispositions — 2026-10-01

The preceding original49table/counts remain the first checkpoint. Revisit of each original28NEEDS_HARNESS_FIX follows. Actual sanity is partial and stopped; there is no automatic READY promotion. BLOCKED is a methodology/run disposition, not product FAIL.

|Group|Current disposition|Reason after actual sanity|
|---|---|---|
|C01|STILL_NEEDS_HARNESS_FIX|Native Palette skipped; shell/sidebar/renderer fixture driver not qualified|
|C02|STILL_NEEDS_HARNESS_FIX|Full Canvas operations/reset contract not qualified by PAN|
|C03|STILL_NEEDS_HARNESS_FIX|Inspector driver not exercised|
|C04|STILL_NEEDS_HARNESS_FIX|Focus/QuickLook/six-type reading driver not exercised|
|C05|STILL_NEEDS_HARNESS_FIX|Terminal/Diagram keyboard driver not exercised|
|C06|STILL_NEEDS_HARNESS_FIX|Sources/Handoff real presentation driver not exercised|
|C07|STILL_NEEDS_HARNESS_FIX|Connection path skipped after first invalid|
|C08|STILL_NEEDS_HARNESS_FIX|ExecuteWith/Run/Result driver unchanged/unqualified|
|C09|STILL_NEEDS_HARNESS_FIX|Environment/system/settings driver unchanged/unqualified|
|C10|STILL_NEEDS_HARNESS_FIX|Renderer/native-shell loop drivers not exercised; cannot inherit Canvas evidence|
|D01|BLOCKED|Frame/all6children movement observed, reset timed out;320runtime skipped; NativeWindowValidityV2 unqualified|
|D02|STILL_NEEDS_HARNESS_FIX|Actual Palette skipped; same-clock/endpoint/foreground/reset not qualified|
|D03|STILL_NEEDS_HARNESS_FIX|Frame path incomplete; connection and Inspector unexecuted|
|D04|STILL_NEEDS_HARNESS_FIX|Isolation producer/registry not assembled or exercised|
|D05|STILL_NEEDS_HARNESS_FIX|EV9surface producer not assembled or exercised|
|D06|STILL_NEEDS_HARNESS_FIX|EV10notification producer not assembled or exercised|
|D07|STILL_NEEDS_HARNESS_FIX|Diagram/context producer not assembled or exercised|
|D08|STILL_NEEDS_HARNESS_FIX|Spatial/navigation producer not assembled or exercised|
|D09|STILL_NEEDS_HARNESS_FIX|PermissionCenter Revision1 boundary/fixture producer unchanged; no EV12 campaign|
|D10|STILL_NEEDS_HARNESS_FIX|PendingRequest Revision1 producer unchanged; no EV12 campaign|
|D11|STILL_NEEDS_HARNESS_FIX|Large surface/resources/lifecycle producer not assembled or exercised|
|E01|STILL_NEEDS_HARNESS_FIX|Keyboard/focus producer not exercised; Palette focus restoration skipped|
|F01|STILL_NEEDS_HARNESS_FIX|Theme/density/adaptation manifest/producer not exercised|
|G01|STILL_NEEDS_HARNESS_FIX|Owned native close is not full persistence/continuity/restart qualification|
|G02|STILL_NEEDS_HARNESS_FIX|Real recovery producer unchanged; no recovery observation|
|G03|STILL_NEEDS_HARNESS_FIX|Import/export driver unchanged; no bundle observation|
|H03|STILL_NEEDS_HARNESS_FIX|Native Browser isolation producer not exercised|
|I01|STILL_NEEDS_HARNESS_FIX|Two normal launches/owned closes observed; full dedicated criterion producer/eligibility remains unqualified|

READY20 unchanged IDs: A01,A02,B01,B02,B03,B04,B05,B06,B07,E02,H01,H02,H04,I02,J01,J03,Q01,Q02,Q03,Q04.
STILL_NEEDS_HARNESS_FIX27 IDs: C01,C02,C03,C04,C05,C06,C07,C08,C09,C10,D02,D03,D04,D05,D06,D07,D08,D09,D10,D11,E01,F01,G01,G02,G03,H03,I01.
BLOCKED1: D01. NEEDS_FIXTURE_FIX0. DEFERRED_PHASE_U1: J02. Total49; traceability39/39 unchanged. EV14-A cannot close while the required actual-adapter/reset/fixture320/Palette gaps remain.

## Post-fix continuation disposition — 2026-10-02 (append-only)

The new 100/200 and 320/640 Canvas sanity paths passed, including Frame/children reset. The Palette actual-adapter path stopped before a qualified visible-open observation; full native window eligibility and the other group-specific producers remain unqualified. No group becomes READY solely from this narrower Canvas run. For the requested three-way disposition, every previously unqualified path is BLOCKED pending its relevant later methodology qualification; this is not a product FAIL.

READY (20): A01,A02,B01,B02,B03,B04,B05,B06,B07,E02,H01,H02,H04,I02,J01,J03,Q01,Q02,Q03,Q04.

BLOCKED (28): C01,C02,C03,C04,C05,C06,C07,C08,C09,C10,D01,D02,D03,D04,D05,D06,D07,D08,D09,D10,D11,E01,F01,G01,G02,G03,H03,I01.

DEFERRED_PHASE_U (1): J02. Total 49/49; contract traceability 39/39 remains registered. D01's Frame/fixture prerequisites improved, but formal native window validity and full series readiness are not established; D02 remains blocked by the first Palette actual-adapter failure. Earlier table and dispositions remain historical checkpoints.

## Single Palette continuation disposition, 2026-10-02 (append-only)

The one new Palette cell proved trusted shortcut delivery and visible Commands dialog through the actual product path, then blocked on a harness-only post-capture renderer-context error before focus/clock/reset validation. The common Palette actual adapter and deadline cancellation remain unqualified; group-specific producers and native window eligibility remain as previously described. No additional group has a fully qualified execution path. The three-way methodology readiness disposition is therefore unchanged:

READY (20): A01,A02,B01,B02,B03,B04,B05,B06,B07,E02,H01,H02,H04,I02,J01,J03,Q01,Q02,Q03,Q04.

BLOCKED (28): C01,C02,C03,C04,C05,C06,C07,C08,C09,C10,D01,D02,D03,D04,D05,D06,D07,D08,D09,D10,D11,E01,F01,G01,G02,G03,H03,I01.

DEFERRED_PHASE_U (1): J02. Total 49/49, contracts registered 39/39. This is a prospective readiness audit, not a product group execution or a retroactive verdict.

## Final EV14-A method disposition after Palette qualification (append-only)

The shared Palette input/visible/timing adapter and deterministic deadline cancellation are now qualified for EV14-A methodology. The previously blocked C/D/E/F/G/H/I groups still have their own unqualified renderer, native-window, restart/recovery, visual, resource or criterion-specific producers listed above. D02 in particular still needs its preregistered full cell/foreground/warmup/five-attempt acceptance path; the single NON_ACCEPTANCE Palette sanity is not that producer. No group is promoted solely because the common adapter passed. Exact current readiness remains:

READY (20): A01,A02,B01,B02,B03,B04,B05,B06,B07,E02,H01,H02,H04,I02,J01,J03,Q01,Q02,Q03,Q04.

BLOCKED (28): C01,C02,C03,C04,C05,C06,C07,C08,C09,C10,D01,D02,D03,D04,D05,D06,D07,D08,D09,D10,D11,E01,F01,G01,G02,G03,H03,I01.

DEFERRED_PHASE_U (1): J02. Total 49/49; contracts traceable 39/39. READY/BLOCKED are methodology execution dispositions, never product PASS/FAIL results. The group-specific BLOCKED producers belong to later authorized execution blocks and remain explicit; prior dispositions are retained above.
