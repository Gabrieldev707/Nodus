# EV14-B closure — code quality, static, unit and integration regression

EV14_B_STATUS: **PASS within the authorized EV14-B scope**. Baseline commit: `6c767119f81ae324357cb00ef322d90bd81ac758`, branch `codex/ev14-full-regression-product-audit`. This is a static/code/unit/integration result, not EV14 final acceptance or native/renderer/performance certification.

## Results

| Gate | Outcome |
| --- | --- |
| TYPECHECK / Q01 | `pnpm typecheck` PASS, all eight packages. Canonical `tsconfig.base.json` has `skipLibCheck: true`; no override or secondary diagnostic was used. |
| LINT / Q02 | Supported `apps/desktop/src`, `apps/desktop/electron`, `packages`, EV14 script scope PASS with zero findings. Broader `apps packages` lint failed on 12 pre-existing errors in four unchanged EV12 scripts; global lint is not claimed PASS. |
| UNIT_TESTS / INTEGRATION_TESTS | Focused Vitest 70 files/248 tests PASS; broad Vitest 475 assertions PASS, 3 skipped, 0 failed assertions; supported 22-file EV12 `node:test` partition 176/176 PASS after LF checkout correction. |
| FRAME_UNDO_REGRESSION | PASS: one Frame drag, one history transaction, one Undo for Frame and six children, one Redo; ordinary node/connection/autosave/snap/membership tests PASS. |
| ARCHITECTURE_INVARIANTS | PASS in static/code-level scope: renderer effect boundary, isolated Electron window, Core/PTY/Event Bus/SQLite separation, no new internal LLM/router/supervisor. |
| IPC_VALIDATION | PASS registered static/unit checks: trusted main-frame sender plus domain/Zod validation; native runtime boundary deferred. |
| PERSISTENCE_CONTRACTS | PASS code-level: WAL/FULL, migrations, typed repositories, Run/Handoff, events/settings/recovery/bundle tests; native crash/restart deferred. |
| SECURITY_GOVERNANCE_STATIC | PASS registered static/unit checks for CSP, isolation, browser partition, paths/symlinks, permissions, provenance and redaction. |
| DEPENDENCY_SANITY | PASS: no EV14-B manifest/lockfile or product dependency changes; pinned package boundaries retained. |
| BUILD / Q04 | `pnpm build` PASS, eight packages; retained Vite >500 kB advisory. |
| BROAD_SUITE / Q03 | One canonical `pnpm test` execution, exit 1 solely from the exact 22 inherited EV12 `node:test` collection files. Not globally green. |
| KNOWN_BASELINE_FAILURES / NEW_FAILURES / RESOLVED_BASELINE_FAILURES | 22 exact path/signature matches / 0 / 0. Exact list in [baseline comparison](EV14_B_BASELINE_COMPARISON.md). |
| INTERMITTENT_HISTORICAL_FAILURES | Four historically intermittent paths remained separate; all passed in this broad run. |

## Audit disposition

| Audit | Result | Record |
| --- | --- | --- |
| SPEC_ARCHITECTURE_AUDIT | PASS, EV14-B static scope | [Architecture audit](EV14_B_ARCHITECTURE_AUDIT.md) |
| CODE_QUALITY_AUDIT | PASS, supported scope; global legacy lint limitation explicit | [Code quality audit](EV14_B_CODE_QUALITY_AUDIT.md) |
| UNIT_INTEGRATION_AUDIT | PASS, registered EV14-B code-level groups | [Unit/integration results](EV14_B_UNIT_INTEGRATION_RESULTS.md) |
| SECURITY_STATIC_AUDIT | PASS, static/unit scope | [Security audit](EV14_B_SECURITY_STATIC_AUDIT.md) |
| PERSISTENCE_AUDIT | PASS, code-level scope | [Persistence audit](EV14_B_PERSISTENCE_AUDIT.md) |
| ENGINEERING_AUDIT | PASS, no open EV14-B Critical/Important finding | [Code quality audit](EV14_B_CODE_QUALITY_AUDIT.md) |

FINDINGS_ADDRESSED: the frozen EV12 fixture's Windows working-tree CRLF conversion. A path-specific `.gitattributes` rule pins LF; local bytes now exactly equal the committed blob and unchanged manifest. The failed initial runner evidence and successful focused/partition reruns are retained separately. No production behavior changed.

FINDINGS_DEFERRED: inherited 22 Vitest collection failures remain non-green under the wrong runner, but their 176 supported assertions pass; 12 inherited broad-lint errors in four EV12 scripts remain outside the registered lint scope; the Vite chunk advisory remains. EV4 performance and EV12 native debts, renderer/native/visual/performance groups and Phase U real-provider work keep their historical/later classifications. None is reclassified as a new EV14-B product PASS or silently waived.

Open EV14-B Critical findings: **0**. Open EV14-B Important findings: **0**. No formal EV4/PERF-01 acceptance, EV14-C/D/E/F, Phase U, dogfooding, real-provider call, EV12 native investigation, merge, rebase, deploy or release package occurred.

Evidence: [compact summary](EV14_B_EVIDENCE_SUMMARY.json), local raw logs under `b/` with SHA-256 hashes in that summary. The broad raw run was not repeated; its collection exit remains 1. Versioning result is recorded in the final checkpoint below after the exact-candidate scan and index review.

## Final versioning checkpoint

The exact candidate scan examined the nine intended files (`.gitattributes`, seven audit/closure Markdown files and the compact JSON summary) for private keys, provider/GitHub/AWS tokens, credential assignments and machine-local user paths: **0 matches**. The staged review found exactly those nine paths, 306 added lines, zero product-source or frozen-fixture blob deltas, and no whitespace errors. Raw logs, local profiles, caches, ZIPs and prior evidence were not staged. The dedicated commit and normal push outcomes are reported in the final operator return; no historical EV14-A commit is amended.
