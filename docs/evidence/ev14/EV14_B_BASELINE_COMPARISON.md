# EV14-B exact baseline comparison

Baseline source: [EV14-A exact historical baseline](EV14_A_BASELINE_SET.md) and `a/collector-baseline.json` (path plus signature). Current collection: **one** `pnpm test --reporter=json --outputFile=docs/evidence/ev14/b/broad-vitest.json` execution at baseline HEAD `6c767119f81ae324357cb00ef322d90bd81ac758`. Raw report and console output remain local; hashes are in [EV14_B_EVIDENCE_SUMMARY.json](EV14_B_EVIDENCE_SUMMARY.json).

| Metric | Result |
| --- | --- |
| Vitest file entries | 251 total; 22 failed collection; remaining 229 not collection failures |
| Assertions | 475 passed, 0 failed, 3 skipped |
| Stable baseline comparison | `KNOWN_BASELINE_FAILURES=22`, `NEW_FAILURES=0`, `RESOLVED_BASELINE_FAILURES=0` |
| Signature | Each of the 22 retains `VITEST_NO_TEST_SUITE_FOUND` and zero collected assertions |
| Supported partition | `node --test` on the exact 22 paths: 176/176 PASS after checkout LF rule |
| Four historical intermittent files | All passed in this broad run; no new intermittent failure observed |

Exact 22 current and historical failed paths (all with the signature above):

1. `apps/desktop/scripts/acceptance-ev12-path-safety.test.mjs`
2. `apps/desktop/scripts/ev12-canonical-harness-recovery.test.mjs`
3. `apps/desktop/scripts/ev12-canonical-native-startup-control.test.mjs`
4. `apps/desktop/scripts/ev12-canonical-native-startup-matrix.test.mjs`
5. `apps/desktop/scripts/ev12-cdp-launch.test.mjs`
6. `apps/desktop/scripts/ev12-native-gpu-policy.test.mjs`
7. `apps/desktop/scripts/ev12-native-launch-config.test.mjs`
8. `apps/desktop/scripts/ev12-native-readiness-oracle.test.mjs`
9. `apps/desktop/scripts/ev12-native-runtime-stability-policy.test.mjs`
10. `apps/desktop/scripts/ev12-native-runtime-stability.test.mjs`
11. `apps/desktop/scripts/ev12-native-runtime-static-inspection.test.mjs`
12. `apps/desktop/scripts/ev12-path-safety-junction.test.mjs`
13. `apps/desktop/scripts/ev12-performance-contract.test.mjs`
14. `apps/desktop/scripts/ev12-performance-fixture.test.mjs`
15. `apps/desktop/scripts/ev12-performance-native.test.mjs`
16. `apps/desktop/scripts/ev12-performance-observability.test.mjs`
17. `apps/desktop/scripts/ev12-performance-runner.test.mjs`
18. `apps/desktop/scripts/ev12-performance-validity-native.test.mjs`
19. `apps/desktop/scripts/ev12-ux-closure-001-evidence.test.mjs`
20. `apps/desktop/scripts/ev12-ux-closure-001-oracle.test.mjs`
21. `apps/desktop/scripts/sanitize-ev12-procmon.test.mjs`
22. `apps/desktop/scripts/validate-ev12-performance-harness.test.mjs`

The four separate historical intermittent files are `packages/core/src/ev7-sources.test.ts` (EBUSY history), `packages/core/src/ev8-ev9-reconciliation.test.ts` (EBUSY history), `packages/orchestration/src/context-surface-service.test.ts` (TIMEOUT history), and `packages/orchestration/src/git-service.test.ts` (TIMEOUT history). Their current broad statuses were all `passed`; this one run does not erase intermittent history.

## Supported-runner diagnostic and resolution

The first `node --test` partition had 174 passes and two failures in `ev12-performance-fixture.test.mjs`. The isolated file reproduced them (5/7): a large `assert.deepEqual` byte-diff attempted an excessive allocation, and the seeder rejected the artifact's hash. The root cause was `core.autocrlf=true` smudging 36,583 LF endings of the 1,049,080-byte committed JSON blob to a 1,085,663-byte working-tree file. The committed blob OID `bc65c35b45bf074a8447971a736747f62f9798bc` and LF SHA-256 `9bad1b5c01d7b8cabde53fe1864cac24ab509b9fab73ca4e8afb7160b591a960` match the frozen manifest. A path-specific `.gitattributes` `text eol=lf` rule restores those original bytes in Windows checkouts; no fixture content or manifest changed. The isolated file then passed 7/7, and the exact 22-file supported partition passed 176/176. The failed raw logs remain local alongside the successful logs.

The broad Vitest run was **not rerun** after this fix: it is still correctly classified as failed collection with the exact historical set. Its zero failed assertions do not make the broad command globally green. EV12 native certification and performance debts remain open.
