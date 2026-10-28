# EV14-B unit and integration results

Baseline: `6c767119f81ae324357cb00ef322d90bd81ac758`. This is an EV14-B execution overlay on the preregistered [test matrix](EV14_TEST_MATRIX.md), not a rewrite of its Phase 0 `NOT_RUN` rows. Raw output is retained locally under `b/`; compact counts and SHA-256 hashes are in [EV14_B_EVIDENCE_SUMMARY.json](EV14_B_EVIDENCE_SUMMARY.json).

Focused Vitest: **70 files / 248 tests PASS**. Canonical broad Vitest: **251 file entries; 475 assertions passed, 3 skipped, 0 failed assertions; 22 historical EV12 collection failures**. Supported EV12 `node:test` partition after checkout-byte repair: **22 files / 176 assertions PASS**. The four historical intermittent files all passed in the one broad run. No broad retry occurred.

## EV14-B-owned group results

`PASS` below applies to the named EV14-B static/offline lane. Any compound native or renderer lane remains a separate later obligation.

| TEST_ID | CONTRACT_ID | TEST_TYPE | EVIDENCE_LANE | EXPECTED_RESULT | ACTUAL_RESULT | STATUS | BASELINE_RELATIONSHIP |
| --- | --- | --- | --- | --- | --- | --- | --- |
| A01 | C39 | Static boundary review | STATIC | Core/PTY/Event Bus ownership; no internal LLM or renderer direct effects | Source/import, package and isolation review satisfied | PASS | EV7/12 security and EV13 boundary retained |
| A02 | Cross-contract inventory | Spec to implementation review | STATIC | Capability owner and inherited missing scope explicit | 39-contract inventory linked; later renderer/native/Phase U scope kept separate | PASS | Historical Gate10 and EV12/EV4 limits retained |
| B01 | C13 | Domain/state unit/integration | STATIC | Legal lifecycle transitions; visual node not live process | Domain and Core state/reconciliation tests passed | PASS | EV8/EV9 history preserved |
| B02 | C06,C19 | PTY/process integration and local shell | LOCAL_SHELL_OFFLINE | Process ownership outside React; observable exit | Terminal-runtime process and real-PTY tests passed, including one real local shell test | PASS | Does not certify renderer/native UI or EV12 clean-exit debt |
| B03 | C05,C08,C09,C15,C16,C17,C34 | Sources/context/Diagram unit/integration | STATIC | Stable order/hash/provenance; no execution from Diagram | Context, Sources, Diagram and service tests passed | PASS | Provider-connected Phase U remains unmeasured |
| B04 | C07,C11,C13,C14 | Execution/Run/Note unit/integration | STATIC_OFFLINE | Explicit capability and deterministic lifecycle, no provider call | Structured Run, Note, domain and execution model tests passed | PASS | No provider/live runtime promotion |
| B05 | C20,C21,C22 | Activity/Usage/Notifications unit/integration | STATIC | Durable facts, honest estimate/observed distinction | Core, orchestration, domain, persistence and model tests passed | PASS | UX/performance debts unchanged |
| B06 | C27 | Permission policy unit/integration | STATIC | ALLOW/ASK/DENY and scope/pending identity before effects | Domain, orchestration and IPC tests passed | PASS | EV12 native permission debt unchanged |
| B07 | C32,C33,C34 | Git/diff/file unit/integration | STATIC_DISPOSABLE | Git/file truth from artifacts | Git service, context/file and Run Result tests passed | PASS | No real user repository mutation |
| H01 | C30,C34,C39 | Path/bundle negative integration | STATIC_DISPOSABLE | Traversal, symlink, root and schema rejection | Domain, context-surface, bundle and supported EV12 path tests passed | PASS | EV12 collector failure remains separately recorded |
| H02 | C39 | IPC/GraphQL boundary | STATIC | Sender and input validation | Main IPC/domain/GraphQL tests and code review passed | PASS | Bounded native sublane deferred to later EV14 block |
| H04 | C11,C12,C17,C27,C31,C32,C39 | Governance/provenance/redaction | STATIC_OFFLINE | Explicit selection, safe provenance/redaction | Context, execution, permission and supported EV12 redaction tests passed | PASS | Bounded runtime sublane deferred; no provider call |
| I02 | Evidence-lane integrity | Evidence manifest review | STATIC | No lane promotion or historical rewrite | One broad set compared by exact path/signature; raw and compact evidence separated | PASS | Four intermittents reported separately |
| J01 | Historical debt overlay | Historical/current comparison | STATIC | Frozen debt remains open until its later proof | EV4/EV12 debt and 22 collection entries unchanged | PASS | No retroactive PASS |
| J03 | Historical Gate10 | Authority review | STATIC | Specific-contract exception only | `HISTORICAL_PARTIAL / NONBLOCKING_FOR_EV14` retained | PASS | No general waiver introduced |
| Q01 | Workspace quality | Canonical workspace typecheck | STATIC | Eight packages compile | `pnpm typecheck` exit 0, 8 packages; inherited config uses `skipLibCheck: true` | PASS | No command-line override or secondary claim |
| Q02 | Workspace quality | Supported scoped ESLint | STATIC | Zero findings in declared scope | Product/desktop Electron/packages/EV14 scripts: zero; broader EV12 scripts: 12 inherited findings | PASS | Global lint not claimed green |
| Q03 | Workspace quality | Broad Vitest plus supported node:test | STATIC_OFFLINE | New failures 0; known22 exact; proper runner coverage | Broad exact22/0 new/0 resolved; node:test 176/176 after LF checkout fix | PASS | Collection defect remains historical |
| Q04 | Workspace quality | Eight-package production build | STATIC | Build and artifact checks succeed | Build exit 0; CSP/preload/main verified; old chunk advisory retained | PASS | No new bundle threshold invented |

The B02 real PTY test used a local shell and belongs to code-level process integration; it is not a native Electron UI or EV12 clean-exit certification. H02/H04 native/bounded sublanes, H03 Browser native lane, and all renderer/performance/visual groups are `DEFERRED_TO_LATER_EV14_BLOCK` from this EV14-B report. J02 live-provider behavior remains `DEFERRED_PHASE_U`. No EV14-C/D/E/F run occurred.

## Frame Undo regression

`apps/desktop/scripts/ev14-frame-undo-authority.test.ts` passed: one uninterrupted 24/48 Frame drag with six children, one history transaction despite an intermediate flush, one Undo restoring the complete structure, one Redo restoring Frame and children. `editor-store.test.ts`, `structure-commands.test.ts`, `connection-actions.test.ts`, and `canvas-autosave.test.ts` passed for ordinary node history, connection Undo/Redo, autosave failure/flush, snap and membership. This is code-level regression evidence. The earlier EV14-A native defect verification remains separate and unchanged.

UNIT_INTEGRATION_AUDIT: **PASS in EV14-B scope**. No failed current product assertions. The initial EV12 fixture failures were checkout line-ending failures, not product behavior; their diagnosis and resolved runner result are recorded in the baseline comparison.
