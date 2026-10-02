# EV14-A representative fixture integrity audit

Evidence: STATIC source inspection, plus offline deterministic construction tests. No native, provider, renderer acceptance or production behavior changed. Fixture injection is allowed only where the declared unit/renderer test contract is presentation or isolated service semantics; it is prohibited as proof of real runtime behavior.

| Surface | Inspected fixture/source | Construction / contract | Lane and limits |
| --- | --- | --- | --- |
| Canvas | ev13-e-fixture.mjs; ev3-fixture.mjs; ev14-methods.ts | Exact 24/48,100/200,320/640; six types, full operational edges, one Frame/six children; row-major geometry | New offline construction is STATIC, not native materialization or measured FPS |
| Execution | structured-run-service.test.ts fixture; capture-pre-ev13-execution-connections.mjs | Injected adapter availability, frozen Profile and explicit Handoff; controlled completion promise | Unit STATIC / execution SURROGATE; does not execute Claude or prove authentication |
| Run / RunResult | structured-run-service.test.ts; acceptance-ev13-f.mjs lines393–424,596–603 | Canned COMPLETED/changedFiles/diff fixtures; renderer status is directly changed | Valid renderer presentation fixture, forbidden as observed real file/Git/exit proof |
| Conversation | conversation-bridge-service.test.ts; acceptance-ev13-c.mjs | Explicit selected text/provenance; manual selected excerpt, no actual provider session/history | STATIC service / RENDERER presentation; provider qualification deferred |
| Files | context-surface-service.test.ts; acceptance-ev13-c.mjs | Real isolated local Git tree for service tests; renderer hierarchical long-path tree and explicit selected source | Actual filesystem service assertions separate from canned renderer bytes |
| Browser | capture-pre-ev13-execution-connections.mjs; acceptance-ev13-f.mjs | API create/navigate/reload counters and local snapshot; nonlocal requests aborted | RENDERER fixture only; native isolation/navigation/permission requires real Browser runtime |
| Note | executable-note-service.test.ts; renderer initializer | Markdown canonical; in-memory deterministic Store; injected executor success/failure; restart reconciliation | Service sequencing valid unit fixture; not real PTY, disk restart or provider success |
| Diagram | context-surface-service.test.ts; acceptance-ev13-d.mjs / f | V2 structured elements/edges; actual artifact byte test distinct from injected visual snapshot | STATIC integration + RENDERER; no operational execution from DiagramEdge |
| Sources | context-surface-service.test.ts; c initializer | Only explicit selected file compiled; unrelated export deliberately rejects; origin/trust/range retained | No project membership→dispatch inference; no canned digest used as authoritative observed hash |
| Permissions | permission-service.test.ts; ev12-performance-fixture.mjs | In-memory migrated SQLite rule precedence and pending identity; canonical 100 rules/40 requests | STATIC functional proof only; browser grants and native dispatch latency not certified |
| Recovery | recovery-service.test.ts; core/ev12-permission-recovery.test.ts | vi.fn stores for unit epochs; separate actual temporary disk SQLite reopen expires requests | Unit test does not prove exit; actual disk test is bounded Core integration, not Electron natural clean exit |
| Notifications | notification-service.test.ts; a/d initializers | Fixed Run/event lineage, grouped/deduped waiting; DND/category policy; no output spam | STATIC projection / RENDERER Center; callback invocation does not prove OS delivery |
| Activity | core/activity-projector.test.ts; d initializer | Domain event projection vs canned UI rows | Durable real event assertion required separately; display does not establish event persistence |
| Usage | usage-service.test.ts; a/d initializers | Managed-PID injected sampler and fixed CPU/RAM/time; exact prepared/transferred context | Synthetic process values not actual host or native PTY telemetry; missing ≠0 |
| Settings | a/f initializers; core/work-session.test.ts | Controlled preference snapshot/command patch; actual service persistence tested separately | Renderer appearance/search only; real restart/SQLite owns durable truth |

Paths without package prefix: scripts are under apps/desktop/scripts; service tests under packages/orchestration/src; Core tests under packages/core/src. Source anchors are representative, not a claim every future fixture was executed.

## Determinism / provenance findings

1. EV13-E pure Canvas builder freezes project UUID, node/edge/frame identity and timestamps. Calling construction twice must yield the same serialized hash; all three full workloads retain six types, six Frame children, unique nonself edges and endpoints. No feature hiding or benchmark-only production branch is introduced.
2. Historical EV3 native seeding uses real Core/dist and fresh SQLite. Node/edge order and geometry are deterministic but project/Frame UUIDs/time are not fully frozen. Do not claim byte-identical native fixture hashes across runs. Future EV14 materialization must bind an exact manifest before timing, preserving the original graph semantics rather than reuse old identity.
3. EV12 canonical fixture freezes seed/time/counts; local paths are symbolic owned fixture workspaces, not user directories. New EV14 execution must create fresh isolated materialization and preserve canonical hashes/ownership. No frozen EV12 identity is consumed here.
4. Historical F dynamically extracts initializers from prior scripts using source substring boundaries. Syntax is checked, but stale selection/initializer composition is a future migration hazard. Do not run its EV13 writer as an EV14 entrypoint.
5. Synthetic adapter/Profile/provider labels never prove availability of real providers. Unit snapshot hashes such as repeated a/b are shape fixtures, not observed byte-integrity evidence. New real-provenance results must compute actual digests.
6. Internal Run/Recovery state mutation is permitted only for isolated service or renderer fixture setup. For C10's user-level real-shell loop and G/I native criteria it is a bypass and therefore prohibited. The exact group dispositions preserve these boundaries; no renderer fixture is eligible for those native criteria.

No production benchmark switch, feature disabling or hidden live provider call was added. Existing intentional ignored/local artifacts, profiles, raw ProcMon and ZIP remain untouched. Future adapter assembly still needs its fixture/hash/reset prerequisite; this audit does not grant that adapter product PASS.

## Runtime continuation — 2026-10-01

Actual Core fixture construction uses fresh owned SQLite, real repositories and canvasStructure commit; all3cardinalities/six types/six Frame children passed focused tests. Construction is setup, never final interaction-state injection. Normal native runtime is distinct from these Core tests and from the old synthetic records.

| Fixture | Observed native state | Qualification |
| --- | --- | --- |
|24/48|All24shipped cards/48semantic edges mounted, six saved types/six Frame children; trusted PAN changed viewport; owned natural close|QUALIFIED for minimal NON_ACCEPTANCE wiring only|
|100/200|All100cards/200edges mounted; PAN and Ctrl-wheel changed viewport; real Frame/all6children moved together; Frame reset/Undo-save sequence timed out, precise failing call unobserved|BLOCKED: reset/isolation not qualified|
|320/640|Core SQLite construction test passed; native launch/render/interaction skipped after first invalid path|BLOCKED: no native runtime observation|

Evidence: `a/runtime/native-sanity-2026-10-01T17-28-53-691Z/01-24-pan.json`,03-100-pan.json,04-100-pinch-wheel-zoom.json,05-100-frame-drag-with-children.json. No missing path is promoted from construction evidence to native qualification. First failure preserved; no rerun or historical evidence change.
## Continuation2 — reset / cleanup / lane checkpoint (2026-10-01 Sao Paulo)

Original two checkpoints and all artifacts remain immutable. Exact original timeout diagnosis and phase trace: EV14_A_RESET_LIFECYCLE.md. HARNESS_WAIT_CONDITION_BUG: legacy exact Undo structure locator absent from executed assets/current source; current Undo Canvas change exists. No product regression established.

TDD corrections: complete-state equality policy (Frame/save/viewport/collector mutations), reset rejection stops with no replacement, disk evidence precedes rejecting cleanup with separate cleanup outcome, STATIC pre-native failure with explicit NATIVE_OBSERVATION_BEGAN=false / EXECUTION_STATUS=BLOCKED. Runner captures/fsyncs result before reset/cleanup, uses tested durableLifecycle for failure/teardown, corrects accessible Undo selector and assigns phase before call. Existing synthetic/host/MAX/invalid/baseline oracles unchanged.

New fixed identity: a/runtime/native-sanity-2026-10-02T01-20-18-007Z (local2026-10-01). Ten numbered records: four raw captures, three completed interaction/reset records (24PAN,100PAN,100ZOOM), one owned normal-close record, one BLOCKED100Frame, one separate COMPLETE failure-cleanup record. Raw captures explicitly qualificationComplete=false and never acceptance. No product numerical verdict.

First new blocker: Frame/all6child delta observed; current Undo click and Saved locally wait reached; following full persisted-structure comparison raised RESET_BLOCKED under SAVE_PERSIST stage. Exact differing field was not serialized, so new mismatch cause is UNRESOLVED; do not infer product failure or silently weaken equality. STOP, no repair/rerun/replacement. Connection/native320/Palette skipped. Old missing-selector timeout is diagnosed/corrected but this does not qualify complete reset.

Runtime fixtures:24/48 qualified for NON_ACCEPTANCE wiring/reset;100/200 BLOCKED Frame reset;320/640 native NOT_EXECUTED (Core construction test passed only). Frame path partial; Palette unexecuted. Host gate tested synthetic only, formal acceptance unavailable. Timing includes first double-rAF checkpoint in new FPS region, but Palette/timing/nativeWindowValidityV2/full eligibility remain incomplete.

Focused tests5files/35tests PASS. Scoped strict TypeScript9TS/test files PASS; scoped lint of changed5tooling files PASS plus runner syntax check. No broad product suite/build/acceptance, provider calls, production behavior changes or EV14-B. Complete internal product pending-save/timer state has no dedicated supported observational interface; stable acknowledged IPC/UI snapshots are limited evidence, not private-state proof.

Final49 dispositions unchanged from preceding continuation: READY20(A01,A02,B01-B07,E02,H01,H02,H04,I02,J01,J03,Q01-Q04); STILL_NEEDS_HARNESS_FIX27(C01-C10,D02-D11,E01,F01,G01-G03,H03,I01); BLOCKED1D01; DEFERRED_PHASE_U1J02. Each existing per-group prerequisite remains unqualified, not automatically READY. Contract trace39/39,22stable/fourintermittent and all EV4/EV12/PhaseU history preserved.

Audits: TEST_METHODOLOGY BLOCKED; FIXTURE PARTIAL/BLOCKED; EVIDENCE PARTIAL (durability/pre-native deterministic tests passed, full producer qualification incomplete); ENGINEERING PARTIAL/BLOCKED; SPEC_AUTHORITY STOP/no threshold/lane invention/history rewrite. Final fresh read-only review findings appended below. EV14-A OPEN / BLOCKED_BY_METHOD, no stage/commit/push. Ruling: user first-invalid STOP overrides skill final-fix-pass suggestions; unresolved findings stay open without another qualification series. Cost: methodology remains incomplete rather than a guessed green closure.
## Continuation2 final independent review / STOP

Fresh read-only reviewer:0Critical,6Important OPEN: incomplete Frame reset/remaining runtime qualification; future Palette fixture100 directory collision(EEXIST); native-observation flag set before input receipt; provisional raw capture labelled VALID_SANITY before validity checks; app ownership cleared before unqualified-close outcome can be retained, allowing false COMPLETE cleanup; no global deadline around IPC/rAF reset promises. One Minor deferred: expected/actual mismatch not persisted before the Frame assertion throws. No product regression or unexecuted-path verdict inferred.

Evidence durability improvement confirmed in examined paths: interaction capture uses exclusive write/fsync before reset/teardown; rejecting cleanup cannot erase that existing capture. Current failure09 and separate cleanup10 preserved. This does not certify all cleanup outcomes. Pre-native STATIC policy and explicit flag are unit-tested, but actual receipt boundary remains incorrectly early; label enforcement is PARTIAL, not closed.

Ruling on review exclusions: product acceptance/performance, unexecuted paths, NativeWindowValidityV2, absence of every private pending timer/promise and complete historical asset parity remain unqualified; no claim is made. Cost: EV14-A cannot pass without required real method qualification. Secret/Git/validation were executor-verified, not reviewer-run. User first-invalid STOP overrides final fix-pass: no code repair/retry after this new blocked identity. Six Important findings remain open; Minor retained for future decision.

Final verification: focused5files/35tests PASS, strict scoped9TS files PASS, scoped11tooling ESLint files zero findings; mjs syntax checked, not semantic TypeScript certification. Exact42candidate scan found no sensitive paths. Tracked product diff/index empty; HEAD2339d774569f79d810d6e228259c0acd9ae24613 unchanged; branch/upstream codex/ev14-full-regression-product-audit / origin/codex/ev14-full-regression-product-audit; local tracking0/0,82untracked top-level entries,0tracked edits. Intentional localZIP/profiles/ProcMon/cache/temp preserved and excluded. AST-only graph update complete; two historical missing SQL parser warnings retained without installation/API. No stage/commit/push, formal acceptance, product change, later block or provider activity. STOP.

## Continuation4 — isolated Frame fixture (append-only)

The one diagnostic created a new 24-node/48-edge canonical Core/SQLite fixture with one Frame and six children under `docs/evidence/ev14/a/frame-undo/frame-undo-diagnostic-2026-10-02T02-41-25-512Z/`. The diagnostic stopped at PRE_DRAG because its read-only CanvasEditor history lookup was unavailable; fixture construction and renderer count passed, but no Frame drag, Undo or persisted-after-Undo state was observed. `NATIVE_OBSERVATION_BEGAN=false`; cleanup COMPLETE. Fixture runtime behavior is NOT_QUALIFIED by this attempt. The prior 100/200 +38/+28 divergence and all earlier BLOCKED classifications remain unchanged. No retry or replacement fixture was run.

## Stable observation continuation — fixture result (append-only)

New separately identified 24/48 fixture at `docs/evidence/ev14/a/frame-undo/frame-undo-diagnostic-2026-10-02T03-04-35-790Z/` loaded with Frame id `50000000-0000-4000-8000-000000000001`, six persisted children, and initial version1. Mounted DOM geometry matched the persisted canonical pre-state. Frame and all six children moved together (+35,+28) after requested world(+38,+28), consistent with snap. One Undo left all seven displaced (+32,+28); persisted version3 and child memberships matched the later runtime. This qualifies fixture identity and observation for this narrow diagnostic, not EV4/PERF-01 acceptance or 100/200/320/640 runtime methodology. Earlier blocked runs remain untouched.

## Corrective verification fixture (append-only)

The separate 24/48 fixture under `docs/evidence/ev14/fixes/frame-undo-fix-verification-2026-10-02T03-53-41-633Z/` began at Frame (48,32), six children x=80,430,780,1130,1480,1830/y=80 and the same Frame memberships. Post-drag was (+35,+28); one Undo, subsequent save and persisted structure returned to those canonical positions, with all six memberships preserved. One Redo returned to post-drag positions. This is defect verification only. Existing 100/200 reset and 320/640 methodology dispositions remain unchanged.

## Post-fix fixture qualification (append-only)

In new run `native-sanity-2026-10-02T04-45-24-688Z`, 100/200 and 320/640 Canvas fixtures had distinct run/cell/fixture IDs and evidence directories. Real Core/SQLite construction, persisted node/edge counts, mounted render counts, all six Frame memberships, pan/zoom/Frame addressing and reset assertions completed with VALID_SANITY records and separate COMPLETE owned-close records. The earlier BLOCKED 100/200 histories are preserved. The Palette used a third distinct `100-200-command-palette` fixture/evidence path; it failed at visible-open observation, so its runtime interaction and cleanup/reset path are not qualified even though its owned app close completed. No fixture/output directory was reused.

## Single Palette fixture continuation (append-only)

`palette-sanity-2026-10-02T05-13-03-828Z` reserved a new `RUN_ID`, `CELL_ID=100-200-command-palette`, matching unique `FIXTURE_ID`, and exclusive `EVIDENCE_DIR` under its own run root. It is distinct from every earlier Canvas and Palette cell; `wx` evidence creation prevented overwrite. Real Core/SQLite fixture construction and mounted 100/200 render assertion completed. Fixture-directory removal is hygiene only for this fresh-identity strategy: the directory is retained to preserve the failed cell, cannot be reused by a later cell, and is recorded as `FIXTURE_CLEANUP_STATUS=RETAINED_FOR_EVIDENCE`. `APP_SHUTDOWN_STATUS=COMPLETE` separately proves owned Electron close. Palette open was captured, but post-capture validation blocked; fixture/Palette adapter qualification remains PARTIAL.

## Final Palette fixture qualification (append-only)

Fresh run `palette-sanity-2026-10-02T05-27-46-176Z` has a unique `RUN_ID`, `CELL_ID=100-200-command-palette`, run-qualified `FIXTURE_ID`, and exclusive evidence directory, distinct from all earlier Canvas and blocked Palette identities. The current adapter's source hashes match the run metadata. Real Core/SQLite 100/200 construction and mounted counts passed before input. All seven evidence files are nonempty, and exclusive `wx` creation prevents replacement. The fixture directory is intentionally retained for evidence, with no reuse in later cells; this is disk hygiene, not a benchmark-equivalence or cell-isolation dependency. App shutdown is independently COMPLETE. FIXTURE_INTEGRITY_AUDIT=PASS for the qualified EV14-A fixture paths; no previous blocked fixture record is rewritten.
