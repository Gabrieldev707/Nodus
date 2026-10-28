# EV14-A exact historical baseline set

Status: VERIFIED_STATIC; not a new broad-suite execution. Retained EV13-E and EV13-F reports have identical **path + signature sets**, 22 entries, all zero collected assertions. Source hashes and the machine-readable set are in [collector-baseline.json](a/collector-baseline.json). Original reports remain local and untouched. Original runner ownership is node:test, not Vitest.

| Path | Signature | Historical owner | Blocking status |
| --- | --- | --- | --- |
| `apps/desktop/scripts/acceptance-ev12-path-safety.test.mjs` | VITEST_NO_TEST_SUITE_FOUND | EV12 node:test infrastructure | Collector defect nonblocking; missing required contract coverage blocks |
| `apps/desktop/scripts/ev12-canonical-harness-recovery.test.mjs` | VITEST_NO_TEST_SUITE_FOUND | EV12 node:test infrastructure | Collector defect nonblocking; missing required contract coverage blocks |
| `apps/desktop/scripts/ev12-canonical-native-startup-control.test.mjs` | VITEST_NO_TEST_SUITE_FOUND | EV12 node:test infrastructure | Collector defect nonblocking; missing required contract coverage blocks |
| `apps/desktop/scripts/ev12-canonical-native-startup-matrix.test.mjs` | VITEST_NO_TEST_SUITE_FOUND | EV12 node:test infrastructure | Collector defect nonblocking; missing required contract coverage blocks |
| `apps/desktop/scripts/ev12-cdp-launch.test.mjs` | VITEST_NO_TEST_SUITE_FOUND | EV12 node:test infrastructure | Collector defect nonblocking; missing required contract coverage blocks |
| `apps/desktop/scripts/ev12-native-gpu-policy.test.mjs` | VITEST_NO_TEST_SUITE_FOUND | EV12 node:test infrastructure | Collector defect nonblocking; missing required contract coverage blocks |
| `apps/desktop/scripts/ev12-native-launch-config.test.mjs` | VITEST_NO_TEST_SUITE_FOUND | EV12 node:test infrastructure | Collector defect nonblocking; missing required contract coverage blocks |
| `apps/desktop/scripts/ev12-native-readiness-oracle.test.mjs` | VITEST_NO_TEST_SUITE_FOUND | EV12 node:test infrastructure | Collector defect nonblocking; missing required contract coverage blocks |
| `apps/desktop/scripts/ev12-native-runtime-stability-policy.test.mjs` | VITEST_NO_TEST_SUITE_FOUND | EV12 node:test infrastructure | Collector defect nonblocking; missing required contract coverage blocks |
| `apps/desktop/scripts/ev12-native-runtime-stability.test.mjs` | VITEST_NO_TEST_SUITE_FOUND | EV12 node:test infrastructure | Collector defect nonblocking; missing required contract coverage blocks |
| `apps/desktop/scripts/ev12-native-runtime-static-inspection.test.mjs` | VITEST_NO_TEST_SUITE_FOUND | EV12 node:test infrastructure | Collector defect nonblocking; missing required contract coverage blocks |
| `apps/desktop/scripts/ev12-path-safety-junction.test.mjs` | VITEST_NO_TEST_SUITE_FOUND | EV12 node:test infrastructure | Collector defect nonblocking; missing required contract coverage blocks |
| `apps/desktop/scripts/ev12-performance-contract.test.mjs` | VITEST_NO_TEST_SUITE_FOUND | EV12 node:test infrastructure | Collector defect nonblocking; missing required contract coverage blocks |
| `apps/desktop/scripts/ev12-performance-fixture.test.mjs` | VITEST_NO_TEST_SUITE_FOUND | EV12 node:test infrastructure | Collector defect nonblocking; missing required contract coverage blocks |
| `apps/desktop/scripts/ev12-performance-native.test.mjs` | VITEST_NO_TEST_SUITE_FOUND | EV12 node:test infrastructure | Collector defect nonblocking; missing required contract coverage blocks |
| `apps/desktop/scripts/ev12-performance-observability.test.mjs` | VITEST_NO_TEST_SUITE_FOUND | EV12 node:test infrastructure | Collector defect nonblocking; missing required contract coverage blocks |
| `apps/desktop/scripts/ev12-performance-runner.test.mjs` | VITEST_NO_TEST_SUITE_FOUND | EV12 node:test infrastructure | Collector defect nonblocking; missing required contract coverage blocks |
| `apps/desktop/scripts/ev12-performance-validity-native.test.mjs` | VITEST_NO_TEST_SUITE_FOUND | EV12 node:test infrastructure | Collector defect nonblocking; missing required contract coverage blocks |
| `apps/desktop/scripts/ev12-ux-closure-001-evidence.test.mjs` | VITEST_NO_TEST_SUITE_FOUND | EV12 node:test infrastructure | Collector defect nonblocking; missing required contract coverage blocks |
| `apps/desktop/scripts/ev12-ux-closure-001-oracle.test.mjs` | VITEST_NO_TEST_SUITE_FOUND | EV12 node:test infrastructure | Collector defect nonblocking; missing required contract coverage blocks |
| `apps/desktop/scripts/sanitize-ev12-procmon.test.mjs` | VITEST_NO_TEST_SUITE_FOUND | EV12 node:test infrastructure | Collector defect nonblocking; missing required contract coverage blocks |
| `apps/desktop/scripts/validate-ev12-performance-harness.test.mjs` | VITEST_NO_TEST_SUITE_FOUND | EV12 node:test infrastructure | Collector defect nonblocking; missing required contract coverage blocks |

## Separate intermittent history

Source `.tmp/ev13-phase0-triage-global.json`, SHA256 `80ebc400e034a893ff0c06c7e1788a12c42db5c89f70df9b68e77f4b08f3143c`. These four results are **not** members of the stable collector baseline and must not be silently excluded in EV14-B:

| Path | Preserved signature class |
| --- | --- |
| `packages/core/src/ev7-sources.test.ts` | EBUSY |
| `packages/core/src/ev8-ev9-reconciliation.test.ts` | EBUSY |
| `packages/orchestration/src/context-surface-service.test.ts` | TIMEOUT |
| `packages/orchestration/src/git-service.test.ts` | TIMEOUT |

## Later comparison and coverage

`compareBaseline` compares normalized repository-relative path/signature pairs. Added, resolved and signature-changed entries are distinct; equal counts with swapped paths are not baseline-equivalent. Focused tooling tests prove this. Future report extraction must normalize absolute paths to this root before comparison; no basenames-only matching. Record the original global collection failure honestly. Supported contract runners must supply missing coverage or the corresponding required criterion remains BLOCKED. Do not repair the historic collector or run live/native diagnostics merely to make this count green.

No EV14-B suite was run in EV14-A. Baseline equality is historical metadata, not product PASS.

## Post-fix methodology continuation (append-only)

The new NON_ACCEPTANCE run `native-sanity-2026-10-02T04-45-24-688Z` did not run a product regression or baseline collection. The preserved four path/signature entries above remain unchanged. Focused offline comparator tests passed within the 6-file/44-test tooling set; no current broad-suite failure set exists for comparison. Baseline-set equivalence for EV14-B remains UNMEASURED, with no historical result promoted.

## Single Palette continuation (append-only)

`palette-sanity-2026-10-02T05-13-03-828Z` was a one-cell NON_ACCEPTANCE adapter sanity, not an EV14-B regression or baseline collection. It captured a real Palette opening but stopped on a post-capture harness context error. The historical four signatures and earlier BLOCKED records remain unchanged. Baseline equality for EV14-B remains UNMEASURED; no product PASS/FAIL is inferred.

## Final methodology continuation (append-only)

`palette-sanity-2026-10-02T05-27-46-176Z` qualified one actual Palette adapter path under NON_ACCEPTANCE/HARNESS_SANITY_ONLY. It did not execute EV14-B groups, a full regression or baseline comparison. The preserved historical signatures remain unchanged; baseline equality for later EV14-B execution remains UNMEASURED. Informational Palette latency is not a PERF-01 acceptance result.
