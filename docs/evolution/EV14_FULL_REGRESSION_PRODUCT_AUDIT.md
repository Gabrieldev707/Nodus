# EV14 — Full Regression & Product Audit

Date: 2026-10-01. **PHASE_0_PLAN = HUMAN_APPROVED / READY_FOR_DEDICATED_VERSIONING. EV14-A / EXECUTION = NOT_STARTED.** The three explicit human governance decisions below are incorporated prospectively. Plan approval is not product PASS or Phase U authorization.

## Authority and baseline

Governing sources: `MASTER_SPEC.md`; `NODUS_POST_MASTER_EVOLUTION_SPEC.md`; authoritative EV0–EV13 reports and active EV4/EV12 waivers, indexed in the [current-state audit](../evidence/ev14/PHASE_0_CURRENT_STATE.md). Evolution §32 defines EV14 as the final full regression/product audit before Phase U. Frozen principles remain unchanged.

Verified starting point: clean tracked `main`, upstream `origin/main`, ahead/behind0/0, live remote/local HEAD `003df5336a678b4c0cceffa8de5de8d001482e25`. EV13 final source `1baa3eb23ecf1cc0853f1a3599f6caafb0220691` entered main by normal PR#2 merge. Authorized new branch `codex/ev14-full-regression-product-audit` starts at the same HEAD; initial draft had no upstream/commit/push; the human now authorizes a separate documentation-only checkpoint and normal push to this branch. Git supplies its actual eventual commit/upstream identity.

Intentional ZIP, profiles, raw ProcMon, caches/temp, untracked evidence/local configs and graph artifacts are preserved. No production code, prior evidence or historical status file changed.

## Phase 0 deliverables

| Document                                                                              | Purpose                                                                                                |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| [PHASE_0_CURRENT_STATE.md](../evidence/ev14/PHASE_0_CURRENT_STATE.md)                 | Verified baseline, EV0–13 authoritative status, inherited validation and scope questions               |
| [EV14_CONTRACT_INVENTORY.md](../evidence/ev14/EV14_CONTRACT_INVENTORY.md)             | 39 modules/contracts with source, owner, inherited limitation and test mapping                         |
| [EV14_TEST_MATRIX.md](../evidence/ev14/EV14_TEST_MATRIX.md)                           | 49 planned groups, classes A–J plus Q; no executed results                                             |
| [EV14_PERFORMANCE_PROTOCOL.md](../evidence/ev14/EV14_PERFORMANCE_PROTOCOL.md)         | Prospective PERF-01, preserved host thresholds, actual full EV4 extraction, fixed performance lanes    |
| [EV14_ACCEPTANCE_MATRIX.md](../evidence/ev14/EV14_ACCEPTANCE_MATRIX.md)               | 19 acceptance criteria, evidence classes, severity and frozen outcome model                            |
| [EV14_HISTORICAL_DEBT_REGISTER.md](../evidence/ev14/EV14_HISTORICAL_DEBT_REGISTER.md) | EV4/EV12 debt/waiver preservation, explicit EV12 reconciliation fields, UX/engineering/native coverage |
| [EV14_PHASE_U_BOUNDARY.md](../evidence/ev14/EV14_PHASE_U_BOUNDARY.md)                 | Real-provider boundary and minimum later handoff/prerequisites, not exhaustive usability planning      |

This evolution document is the eighth deliverable. No new test harness/product fix is created by Phase 0. The human-approved protocol is frozen prospectively in the dedicated Phase 0 commit before any measurement; versioning does not start EV14-A.

## Purpose and immutable architectural contract

Determine final-code internal coherence, regression safety, security/governance and readiness for exhaustive usability. This is not another redesign/feature gate, distribution, Nodus1.0 or real-project dogfooding.

- Thinking-to-execution, not automated software development; visual presence != live process.
- Deterministic compilation, not copied context; immutable provenance/snapshots; explicit human Handoff.
- No internal LLM, supervisor/judge/router, automatic provider routing or hidden API fallback.
- CLI-first, optional explicit API executor only; no provider call without separate authority.
- Renderer no direct fs/child_process/shell/DB; minimal IPC/local GraphQL, Core/Event Bus, PTY lifetime outside React.
- SQLite metadata + disk artifacts; Git first-class; browser isolation and untrusted page observations.
- Actual Run/file/diff/exit truth, scoped permissions and safe recovery; no auto-respawn or restored auth grants.

## Native versus renderer certification matrix

These are planned future lanes, not current execution results. Every final criterion records its actual lane; absent coverage remains UNMEASURED. Only explicit mandatory native criteria block on missing evidence, with BLOCKED/PENDING rather than an invented product FAIL.

| Evidence class | Can establish                                                                                     | Cannot establish by itself                                                      | Planned rows                                                                       |
| -------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| STATIC         | Specs, schema/state/domain invariants, deterministic unit/integration assertions, boundary review | Native lifecycle/UI timing, live authentication or universal usability          | A/B(nonruntime)/H/Q/I02/J                                                          |
| RENDERER       | Offline headed production UI, focus/ARIA/geometry/themes and trusted input-visible timing         | Win32/window validity, Electron exit/real PTY or disk restart/provider sessions | C/D02–03/E/F                                                                       |
| SURROGATE      | Deterministic injected output/event propagation with explicit doubles                             | Real PTY/Event Bus/native CPU throughput certification                          | D04 separate observation lane                                                      |
| BOUNDED_SANITY | Narrow safe local fixture, finite cycle/observer evidence                                         | Exhaustive crash recovery, leak-free lifetime, remote provider behavior         | H04 and explicit bounded subsets                                                   |
| NATIVE         | Actual production Electron/Core/SQLite/PTY/window/exit and guarded runtime operations             | Universal usability/AT, provider authentication not actually exercised          | B02/D01/D04–10/G/H02–03/I01                                                        |
| UNMEASURED     | Honest absence/inconclusive qualification                                                         | Any PASS inference                                                              | Final-baseline native debts until run; live Conversation providers remain deferred |

One native result does not certify every native surface. Real provider login/session/Handoff qualification belongs to later authorized Phase U per EV13 handoff; EV14 tests explicit fallback and governance offline. A contrary mandatory scope ruling blocks authorization, not permission for an automatic provider call.

## Proposed execution blocks — NOT AUTHORIZED HERE

The writing-plans structure below makes dependency/STOP gates explicit. The bounded native category is now approved within this plan, but beginning any execution block still needs a separate instruction; remediation is separate from audit authority.

### EV14-A — method and governing-scope readiness

- [x] Human approved the eight-document plan and prospective PERF-01 rule; separate documentation-only versioning is authorized here. Execution is still NOT_STARTED.
- [x] EV14-P0-I01 governance disposition recorded: original Gate10 HISTORICAL_PARTIAL / NONBLOCKING_FOR_EV14; preserve history and require exact frozen contract proof for any specific exception.
- [x] EV14-P0-I02 native boundary recorded: future bounded ordinary acceptance allowed, old diagnostic investigation forbidden; mandatory versus nonmandatory missing evidence explicitly classified.
- [ ] Freeze product/build/fixture/harness identities, measurement clocks/selectors, native window contract, existing host collector and output roots before any results.
- [ ] Audit exact coverage of broader Settings/onboarding/diagnostics/update/i18n obligations; classify partial/unimplemented honestly.
- [ ] Offline-test future evidence/invalid-policy oracles without product optimization or historical writes. Missing method => BLOCKED.

Expected output: reviewed/frozen method identity, explicit scope disposition, source-linked complete matrix; no performance outcome selected during preparation.

### EV14-B — deterministic quality / supported contracts / native qualification

- [ ] Q01: existing `pnpm typecheck`; all eight workspace packages.
- [ ] Q02: reuse supported scoped ESLint contract from EV13 final regression; exact scope/zero findings recorded. Do not report `pnpm lint` globally PASS unless actually supported and passing.
- [ ] Q03: single broad `pnpm test` outcome plus frozen exact known22 collection file comparison and correct supported `node:test` partition coverage. Register command/file set before results; no silent exclusion or collector repair.
- [ ] Q04: `pnpm build`, exact production asset hashes and existing chunk advisory retained.
- [ ] B01–B07/H static offline contracts using isolated fixtures; real local shell smoke B02 separate from doubles.
- [ ] I01 separately approved bounded normal-GPU launch/READY/actual child clean exit. Null/forced cleanup not PASS. Abnormal exit/READY loss/orphan => STOP, no diagnostic retry.

Expected output: fresh deterministic quality results, coverage accounting, safe native eligibility or explicit BLOCKED. No benchmark on unqualified runtime.

### EV14-C — representative renderer / accessibility / adaptation

- [ ] Execute C01–C10 production offline E2E, explicit local fallback and deterministic cross-module loop; C10 additionally needs separate real local-shell/isolated SQLite/Git evidence, not a renderer-double substitute.
- [ ] E01/E02 required focus/keyboard/contrast/scale/motion checks with manual review, not only assertions.
- [ ] F01 three-theme/density/seven-width matrix, exact viewport and screenshot hash index; human visual review.
- [ ] Label all fixture-backed browser/PTY/provider observations honestly; no native promotion or exhaustive Phase U testing.

Expected output: essential supported flows/focus/provenance correct; classified findings and actual reviewed screenshots. No redesign/fix automatically follows a finding.

### EV14-D — preregistered controlled performance

- [ ] Complete all builds/tests first; freeze environment; exact two-sample EV13-E host gate before each registered campaign.
- [ ] D01 integral native EV4 four-invocation/18-segment contract: normal24/48, reference100/200, stress320/640; pan/zoom/Frame-with-children; every segment frozen57/57/30fps.
- [ ] D02 four PERF-01 cells: five scheduled acceptance attempts/cell; MAX<=100ms only if all five valid. Any invalid -> BLOCKED / INVALID_SERIES with neither PASS nor FAIL from incomplete set; no replacement/additional attempt. The separately recorded preparation warmup is not one of those five.
- [ ] D03 supplemental renderer move/connection/Inspector; D04 actual native PTY/Usage isolation separate from surrogate lane.
- [ ] D05–D08 exact frozen EV9/10/6/7/11 fixtures/budgets.
- [ ] D09/D10 EV12 canonical warmup + five individually passing <=250ms samples under exact native boundaries, with original STOP handling.
- [ ] D11 fixed descriptive large-surface/resource/lifecycle observations; no arbitrary new targets or leak-free claim.
- [ ] Preserve every invalid/valid miss; no extra acceptance batch, posthoc statistic or historical reinterpretation.

Expected output: lane-specific eligibility/raw results/dispersion, not benchmark-until-PASS. Any host/method/native STOP prevents further relevant launch.

### EV14-E — persistence / recovery / security / debt overlay

- [ ] G01–G03 real isolated disk/SQLite restart, bounded unclean epoch and atomic safe bundle flow; original limits where applicable.
- [ ] H01–H04 path/IPC/browser/permissions/provenance/redaction negative contracts without user data/real provider effects.
- [ ] I02 evidence lane/hash integrity; J01 historical comparison without edits to prior evidence.
- [ ] Assign EV12 current reproduction/measurement status only from eligible new evidence; never close through classification alone.
- [ ] Record UX/engineering queue ownership and any new mandatory-budget/functional impact, not speculative remediation.

Expected output: truthful current overlay and known unmeasured areas, with all required native obligations still blocking if absent.

### EV14-F — final product audit / closure / Phase U handoff

- [ ] Spec, engineering, UX, security/governance and evidence audits only after deterministic outcomes.
- [ ] Adjudicate 19 criteria using Master PASS/PARTIAL/FAIL and explicit execution PENDING/BLOCKED reasons.
- [ ] Zero unresolved Critical/Important within governing scope; mandatory EV4/EV12 closure overlays separately authorized only with actual evidence.
- [ ] Human accepts final audit/result and nonblocking debts; exact candidate scan/versioning requires a separate instruction.
- [ ] Produce Phase U boundary/handoff with baseline, debts, unmeasured native/provider areas, usability/recovery/governance targets and dogfooding prerequisites.
- [ ] STOP. No automatic Phase U, deployment, release, merge or further product implementation.

## Phase 0 completion and STOP

Phase 0 plan is HUMAN_APPROVED with all three decisions incorporated. Both original Important planning questions are DISPOSITIONED, not newly reproduced product defects and not closure of carried EV4/EV12 debts. Original Gate10 remains historically PARTIAL; no blanket EV14 blocker is created.

EV4-PERF-001 OPEN / EV4 waiver ACTIVE. EV12 FAIL / PENDING CERTIFICATION, three debts OPEN / waiver ACTIVE. Four inherited UX debts and three engineering debts remain explicit. All new EV14 execution rows NOT_RUN.

Only this approved eight-document Phase 0 checkpoint may be scanned, staged, committed and normally pushed under the current instruction. Do not start EV14-A, implement fixes, optimize, redesign, execute tests/host sampling/benchmarks, reopen native diagnostics/ProcMon, call real providers, build GitHub integration, package/deploy or start Phase U. Preserve local artifacts. STOP after versioning.

## Human governance decisions — approved before versioning

Original Gate10 remains PARTIAL historically and is classified HISTORICAL_PARTIAL / NONBLOCKING_FOR_EV14 by the explicit human decision. GitHub Section/deeper integration, optional integrations, packaging/release preparation and applicable release polish are outside the EV0–EV14 implementation sequence. A specific unresolved item blocks only if an exact frozen Master/Evolution contract proves that item mandatory for EV14 acceptance; name the item, source and criterion, never infer from historical PARTIAL alone. No such specific exception is established in Phase 0. Preserve older audit statements; carry deferred work to the appropriate post-EV14 / Phase U (use testing only) / release-preparation handoff.

Bounded native acceptance is authorized for later explicitly started EV14 execution blocks: normal smoke/launch/use, bounded interactions and contract-required measurements only. Phase 0 runs none. No ProcMon, historical 0xC0000135 re-investigation without genuinely new evidence and separate authority, repeated diagnostic loops, history edits or renderer/surrogate promotion. Missing native evidence is UNMEASURED_NATIVE; it blocks only an explicitly mandatory acceptance criterion (BLOCKED/PENDING, not automatic product FAIL).

PERF-01: exactly five scheduled acceptance attempts per cell; actual input dispatch -> visible/open product response. MAX of all five valid measurements <=100ms inclusive. Any objectively invalid scheduled attempt makes that cell BLOCKED / INVALID_SERIES, with no PERF-01 PASS or FAIL from the incomplete set, regardless of remaining valid latencies. All attempts remain evidence; no replacements or automatic new batch. A new separately versioned/evidenced series needs explicit methodological justification and human authority. EV13 UNDERSPECIFIED remains historical truth.
