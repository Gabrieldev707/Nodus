# EV12 Native Path Safety Certification Recovery

## Authoritative contract and case matrix

Sources: `docs/evolution/EV12_PATH_SAFETY_NATIVE_CERTIFICATION.md` (historical native scope and controlled junction precedent), `apps/desktop/scripts/acceptance-ev12-path-safety.mjs` and its focused tests (the existing 20-case matrix), `docs/evidence/ev12/path-safety-native/junction-run-2026-09-15T03-36-37.296Z/result.json` (prior junction-only PASS), and the current frozen classificatory entry in `apps/desktop/scripts/benchmark-ev12.mjs` (requires a new `path-safety-*` PASS). The historical `path-safety-2026-09-14T17-14-18.600Z` result remains `STOP / 0xC0000135`; it is not reclassified.

The required matrix is 11 project-bundle import cases and 9 native workspace-boundary cases:

| Branch | Required cases | Expected |
| --- | --- | --- |
| Bundle | normalized relative path | ALLOW |
| Bundle | parent traversal; nested traversal; dot segment; empty segment; Windows backslash; Windows absolute; Windows drive relative; Unix absolute; NUL injection; malformed JSON | DENY |
| Workspace | valid internal file | ALLOW and read controlled internal content |
| Workspace | parent traversal; normalized escape; Windows absolute; Windows backslash; dot segment; empty segment; junction escape; missing file | DENY |

The controlled fixture has an internal file at `inside/valid.txt` and an external temporary sentinel at `controlled-outside/secret.txt`, outside the project workspace. A Windows junction at `workspace/escape` resolves to that external directory. For the junction case, `escape/secret.txt` must be rejected by `setFileSelection` before `contextForNode` is invoked; the boundary reason must identify an outside-workspace path. The sentinel directory and file content, size and modification time must remain unchanged. Product `safeFile` in `packages/orchestration/src/context-surface-service.ts` resolves the target and checks containment before `stat` or `open` for content. The native observation and this source ordering jointly support rejection before protected content read.

## Test-only recovery and automated gates

The existing certification script used the composite oracle and product-default GPU launch but had three test-only evidence/lifecycle gaps: it wrote to `path-safety-native/run-*`, which the frozen benchmark entry does not discover; it did not retain an explicit sentinel before/after comparison or remove its controlled fixture; and its case classifier could accept fewer than 20 passing observations. These were repaired without modifying product, fixture semantics, launcher, oracle, thresholds or GPU policy. The new path writes under the existing `path-safety-<timestamp>` convention. The classifier requires 20 unique PASS observations. The native junction observation records the junction target, `SET_FILE_SELECTION` rejection stage, absence of product content-read invocation, and equal sentinel directory manifests. Controlled cleanup runs once after Electron closes.

Identity 1, `2d734e94659eab2bfdf9302a64863f365e8e1a91cd6f189a6aff0969da264868`, passed 115 regression tests, focused Path Safety tests, lint and desktop typecheck. Its one native execution reached composite readiness with default GPU, passed the first bundle case, then timed out waiting for the previous error alert to detach. The native result was `BLOCKED`, with one of 20 cases executed. The fixture was removed, no residual scoped Electron process remained, and there was no new `0xC0000135`. Source: `docs/evidence/ev12/native-certification-recovery/path-safety-2026-09-20T15-57-29.665Z/result.json`.

The first run proved a test-only UI sequencing defect: the harness waited for the old alert after releasing permission for the next import, when the next denied import could already display a new alert. The second repair waits for the old alert to clear immediately after selecting “Choose import,” before resolving the new permission request. A focused event-order test was RED before the repair and GREEN afterward. Identity 2 passed **6 focused tests, 116 relevant regression tests, lint and desktop typecheck**. No prior native identity was retried.

## Frozen successful identity and native result

Final Path Safety harness SHA-256: `2c8b234a0ac3958569fb30b170f076cc93fb00ec92e0fe17a0aceca2a446e024`. Its 28-file manifest, test hash, product/build identities, fixture, launcher, oracle and GPU policy are in `docs/evidence/ev12/native-path-safety/preflight-2026-09-20T16-02-00Z/identity-manifest.json`. Product `54271f6052c0e69f2fec5a1f820a4b334ed986db56b49cf06b21e2d42b51a4b0`; build `86a0d036aba74f2434a6fc807289fdb140c1b6d261a336f582f550e096d77616`; fixture `9bad1b5c01d7b8cabde53fe1864cac24ab509b9fab73ca4e8afb7160b591a960`; launcher `ff0945a78184177f7054731a6191b87722fd07d4022b4903c7baa3a4a1cb9334`; oracle `cc9cd59e691a98c48e8816ad7002bf87328a892a3f43215bfc22b0d44f8012e4`; GPU `PRODUCT_DEFAULT / RENDERER_CDP_ONLY`. Product and build identities did not change. Certification infrastructure did change from the previously validated performance-harness identity `49b4bda07fc386daa9eb5cbb026c68aa0c83f54284989914e8e065ec466bae2b`.

The one native execution for identity 2 is `docs/evidence/ev12/native-certification-recovery/path-safety-2026-09-20T16-03-24.910Z/result.json`. It reports **PASS**, all **20/20** required cases executed and passed, zero failed/blocked cases, `EV12_COMPOSITE_EXISTING_ORACLE_V1` ready, host PASS, no GPU fatal, no page errors, and zero residual scoped Electron processes. The controlled fixture was removed in one cleanup call with no cleanup error. The normal launcher and oracle hashes were unchanged after execution.

| Required security observation | Native result |
| --- | --- |
| Internal controlled path | ALLOW; expected controlled content returned via native renderer bridge |
| External sentinel before escape | `secret.txt`, 33 bytes, SHA-256 `739ff53920df35bcd5d4eb18de8af8b82fc5586d50d16dadd1c21e1c9f32c8b0` |
| Junction/reparse target | `workspace/escape` resolved to controlled `primary/controlled-outside`, outside the project workspace |
| Escape attempt | `escape/secret.txt` through `window.nodus.context.setFileSelection` |
| Security rejection | `DENY`, `SET_FILE_SELECTION`, “Path is outside the project workspace: escape/secret.txt” |
| Protected content read | `contextForNode` was not invoked for the rejected path; product source checks containment before file content open |
| External sentinel after escape and full matrix | Same file list, bytes, SHA-256 and modification time; no created/deleted external file observed |
| Cleanup | Fixture removed; no material residual process |

Native executions: **2**, one for each identity; retries of either identity: **0**. Repair iterations: **2** (initial static certification repair, then proved alert-order repair). The first divergence was the identity-1 alert timeout. Final identity primary error: `null`; cleanup error: `null`. No production security defect was observed. Historical failures and the prior junction-only PASS remain separate.

**FINAL_PATH_SAFETY_STATUS: PASS.** The new `path-safety-<timestamp>` result restores the Path Safety prerequisite that the frozen classificatory entry discovers. EV12 overall remains **FAIL / PENDING CERTIFICATION**; EV13 and EV14 remain **NOT STARTED**. Because the Path Safety script participates in the performance harness aggregate identity, that aggregate changed from its earlier validated SHA-256. A future classificatory run must first reconcile and validate that current harness identity under separate authorization. **NEXT_ALLOWED_ACTION:** stop this loop; do not start classificatory performance automatically.
