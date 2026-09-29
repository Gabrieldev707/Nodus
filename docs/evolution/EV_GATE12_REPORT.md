# EV-GATE 12 — Permissions, Recovery and Project Bundle

## EV12 functional certification attempt — 2026-09-14

Formal result: **EV12 FAIL**. Following the approved `READY FOR FUNCTIONAL CERTIFICATION` decision, one canonical native acceptance ran with product-default GPU, renderer-CDP-only instrumentation, a fresh temporary userData/database, no wrapper and no GPU workaround. It exited 0 with `PASS`, 18 captures, zero page errors and no residual Nodus process. Permission Center, recovery, import/export and the required theme/layout observations passed within the captured scope.

Certification then stopped before performance because `apps/desktop/scripts/benchmark-ev12.mjs` is not the frozen native benchmark. The plan requires protocol `EV12-PERMISSION-RECOVERY-BUNDLE-PERF-V1`, its fixed representative fixture, one warmup followed by five retained measurements, and native Permission Center-open/pending-render measurements. The available script instead declares `EV12-CORE-PERSISTENCE-PERF-V1`, uses a different fixture, takes single measurements, and explicitly leaves those native UI segments unmeasured. Executing it could not satisfy the normative requirement and would constitute an invalid harness run.

Per the explicit STOP condition, no benchmark, UX final re-audit, critical regression series or final integrity regeneration was attempted. Native traversal/absolute-injection rejection also remains UNPROVEN because this acceptance covered malformed JSON and external-reference relink safety but not a traversal fixture through the native UI. Therefore mandatory evidence remains open and EV12 cannot pass. Full matrix: `docs/evidence/ev12/native-certification-recovery/functional-certification-2026-09-14T15-06-22.990Z/final-matrix.md`; machine result: `docs/evidence/ev12/native-certification-recovery/functional-certification-2026-09-14T15-06-22.990Z/result.json`; native acceptance: `docs/evidence/ev12/native-certification-recovery/acceptance-2026-09-14T15-06-22.990Z/result.json`.

The accepted `0xC0000135` classification remains `C — NOT REPRODUCED`. `GPU state invalid` remains an independent, causally UNPROVEN finding with the accepted 13/16 Nodus and 0/4 minimal-Electron sample and no READY loss or abnormal exit in that sample. Historical failures and harness-invalid attempts remain unchanged. EV13 STARTED: NO. EV14 STARTED: NO.

Final status: **FAIL — FUNCTIONAL CERTIFICATION INCOMPLETE / INVALID PERFORMANCE HARNESS STOP**  
Date: 2026-09-14  
Next gate: **EV13 NOT STARTED / STOP**

## Decision

EV12 is implemented and passes deterministic domain, persistence, orchestration, IPC, security, build and Core-performance checks. The accepted characterization classified the target `0xC0000135` incident as `C — NOT REPRODUCED` and released the environmental block for functional certification without reclassifying historical failures. The fresh canonical native acceptance now passes, but EV12 does **not** receive PASS because the available performance harness does not implement the frozen native protocol and mandatory downstream certification evidence remains UNPROVEN.

## EV12 native certification recovery — historical post-reboot host sanity

The following classification is preserved as the result recorded at that earlier checkpoint. It was later superseded only for permission to resume certification by the accepted `C — NOT REPRODUCED` characterization; none of its individual failed attempts was reclassified.

Post-reboot classification: **HOST PROCESSES HEALTHY; ELECTRON/NODUS HOST UNRELIABLE; ENVIRONMENTAL BLOCKER REPRODUCED; EV12 CERTIFICATION MAY NOT RESUME**. `cmd.exe`, `where.exe`, `whoami.exe` and a child `powershell.exe` started normally and exited 0. The same minimal Electron configuration that had reproduced `-1073741515` / `0xC0000135` reached `DIAGNOSTIC_READY`, and one initial normal Nodus launch reached `NODUS_DESKTOP_READY`; both exited 0 with no recorded GPU-process exit.

The required normal stability smoke then failed in all three attempts. Each attempt produced no `NODUS_DESKTOP_READY`, recorded nine GPU subprocess exits at `-1073741515 / 0xC0000135`, ended with `GPU process isn't usable. Goodbye.`, and returned main-process code `2147483651 / 0x80000003`. Thus the reboot did not restore a reliable certification host. The isolated minimal Electron pass and one Nodus pass do not override the 3/3 normal-smoke reproduction. No EV12 code investigation or native acceptance continuation was performed. EV12 remains **FAIL / PENDING CERTIFICATION**.

The earlier EV12 fixture contained `app.disableHardwareAcceleration()`. That masking was removed, a regression test was added to reject GPU-disabling certification behavior, and earlier fixture screenshots do not count as native certification. The original failing and invalid runs remain preserved without reclassification. Evidence: `docs/evidence/ev12/native-certification-recovery/post-reboot-2026-09-14T06-22-30Z/host-sanity.json`; stability smoke: `docs/evidence/ev1/smoke-2026-09-14T06-26-52.235Z/roundtrip.json`.

One native attempt reached the renderer and proves only the recovery subset: a genuine unclean SQLite epoch was reconciled, the Canvas restored, the non-modal notice appeared and Activity lineage rendered with zero reported page errors. That attempt later failed on an ambiguous Permission Center selector. The selector was corrected, but subsequent launches were blocked by the host GPU failure. Permission Center and project-transfer native certification therefore remain **NOT OBSERVED**, not inferred from the partial run.

## Implemented

### Permissions

- Central deterministic policy with exact capabilities and precedence `RUN > NODE > SESSION > PROJECT > GLOBAL`.
- Capability-specific ALLOW/ASK/DENY defaults; destructive Git remains separately denied unless explicitly authorized.
- Persisted scoped rules, pending-request identity/deduplication, allow/deny once, persisted decisions, recent history and permission events projected to Activity.
- Permission checks guard supported terminal/process, Browser, external executor and project-transfer boundaries before their side effects.
- The final implementation registers the waiter before publishing `PERMISSION_REQUESTED`, preventing a fast human decision from being lost.

### Recovery

- Durable lifecycle epoch distinguishes clean and unclean shutdown; SQLite uses foreign keys, WAL and explicit `synchronous=FULL`.
- Startup reconciles stale terminal, Browser, Run, checklist and pending-permission state without reviving a PTY, process, Browser session, provider connection or authorization.
- A bounded `WORKSPACE_RECOVERED` event feeds Activity/Notification lineage and a non-blocking renderer notice whose action opens Environment Activity.

### Project bundle

- `.nodus` format `NODUS_PROJECT_BUNDLE`, version 1, strict UTF-8 JSON, maximum 25 MB.
- Full preview validation covers schema/version, unknown fields, size/count limits, IDs/duplicates, cross-entity references, traversal, absolute path injection and secret-shaped keys/values.
- Export excludes repository code, credentials, tokens, cookies, provider settings, grants/rules, terminal logs, Run artifacts and live process/Browser state.
- Atomic SQLite import assigns fresh project/content identities, remaps internal references and performs no execution. External references persist only as unresolved/relink-required metadata.
- Permission Center and Project Transfer UI are exposed through narrow trusted/Zod-validated IPC and minimal preload APIs.

## Corrections from audit

- `EV12-SPEC-001` lost-wakeup race: resolved by registering the permission waiter before event publication; covered by regression test.
- `EV12-SPEC-002` external-reference retention: resolved through additive migration `0010_ev12_bundle_references` and import/reload mapping.
- `EV12-SPEC-003` recovery deep link: resolved so the notice opens Activity rather than Notifications.
- The native harness's duplicate Permission Center locator was corrected to target the header control. The failed attempt remains preserved and was not promoted.

Final Spec re-audit: implementation PASS. Engineering audit: implementation PASS. Security audit: application boundary PASS. UX audit: PARTIAL because only recovery/Activity was natively observed.

## Quality

Deterministic checks completed successfully:

- typecheck PASS across 8 packages;
- lint PASS;
- isolated full suite PASS: 101 files passed, 3 skipped; 334 tests passed, 3 skipped;
- UTF-8 UI audit PASS across 70 files;
- production build PASS, including Electron main, CommonJS preload, renderer and CSP artifacts;
- focused EV12 suite PASS: 6 files / 16 tests;
- bundle domain/persistence PASS: 2 files / 7 tests;
- EV12 fixture PASS: 2 tests;
- persistence plus EV7 regression PASS: 12 tests.

The final production Electron smoke ran three attempts. All three exited before readiness with process code `2147483651` and the same GPU failure. For the gate's aggregate quality decision, that makes native quality **FAIL** despite all deterministic checks passing.

Evidence: `docs/evidence/ev12/quality-2026-09-13T22-14-29-03-00/result.json` and `docs/evidence/ev1/smoke-2026-09-14T00-31-49.465Z/roundtrip.json`.

## Performance

Core/SQLite series `EV12-CORE-PERSISTENCE-PERF-V1` is **PASS within its declared boundary**:

| Segment | Measurement | Threshold | Result |
|---|---:|---:|---|
| Permission evaluation p95, 10,000 evaluations | 223.70 µs | 250 µs | PASS |
| Recovery startup | 28.60 ms | 250 ms | PASS |
| Export, 240 nodes / 239 edges | 51.42 ms | 1,000 ms | PASS |
| Atomic import | 108.54 ms | 1,500 ms | PASS |
| Canvas after import | 8.70 ms | 100 ms | PASS |
| Activity after recovery | 2.97 ms | 100 ms | PASS |

The exported representative bundle was 220,412 bytes. Permission Center open and pending-request render were not measured because the native host was blocked. Performance evidence status remains `CORE_PASS_NATIVE_UI_PENDING`; it is not promoted to whole-gate PASS.

Evidence: `docs/evidence/ev12/performance-2026-09-14T00-31-28.969Z/result.json`.

## Native evidence

- `acceptance-2026-09-13T23-49-53.686Z`: `HARNESS_INVALID`, Playwright CDP assertion before the first checkpoint.
- `acceptance-2026-09-13T23-53-44.870Z`: recorded `FAIL`; Electron never reached the window because the GPU process crashed. The original classification is preserved.
- `acceptance-2026-09-13T23-58-00.820Z`: `HARNESS_INVALID`, the same pre-window GPU failure even with `--disable-gpu`.
- `acceptance-2026-09-14T00-01-52.262Z`: recorded `FAIL`; recovery and Activity captures succeeded, then the Permission Center selector was ambiguous.
- Later attempts through `acceptance-2026-09-14T00-18-16.889Z`: preserved `HARNESS_INVALID`; repeated pre-window launch/GPU failures.
- Production smoke `smoke-2026-09-14T00-31-49.465Z`: 0/3 reached readiness; same host failure.

No failed or invalid attempt was deleted, replaced or reclassified.

## Regression and historical status

Automated EV1–EV12 regression is PASS within the 101-file / 334-test suite. The most recent pre-EV12 native baseline remains the post-design-correction EV1–EV11 regression at `docs/evidence/ev11/regression-2026-09-13T17-17-29.280Z/result.json`, which passed before the host failure appeared. Required EV12 native regression is FAIL/blocked, so the aggregate EV12 regression result is **FAIL**.

Historical truth is preserved without reinterpretation:

- EV1–EV3 PASS; EV5–EV11 PASS.
- EV4 **FAIL / PENDING CERTIFICATION**; `EV4-PERF-001` OPEN; `EV4-SEQUENCE-WAIVER-001` ACTIVE.
- EV3 historical `19.62 fps` remains `UNPROVEN`.
- EV4 `6.38 fps` and `51.21 fps` remain INVALID measurements.
- Original Master Gate 10 remains PARTIAL.

## Integrity

The generated manifest records canonical source/operational parity PASS across 348 scoped implementation/configuration files: zero missing, zero extra and zero SHA-256 mismatches. Aggregate SHA-256 is `4974ddf79f8ffa0bb6311ce5f01d9cdb7578617f97c10def8ba7a7910d52a0a3`. The EV12 evidence tree contains 20 files with aggregate SHA-256 `e84192875ca02ab2a96fb702354f04681856c3a0b131c8b187708066cf281644`. Bundle hashes and final evidence pointers are recorded in `docs/evolution/EV_GATE12_INTEGRITY.json`. The manifest's gate status is deliberately FAIL even though parity passes.

## EV12 final status

**EV-GATE 12 = FAIL — functional certification incomplete.** Native acceptance is now valid and PASS, but the frozen native performance protocol was not available in the current harness. Native traversal/absolute-injection evidence, final UX re-audit, critical regressions/EV9, production smoke and final regenerated integrity therefore remain UNPROVEN. No conditional PASS is assigned.

**STOP after EV12. EV13 and EV14 were not started. No commit, push, deploy, provider authorization or real-user database mutation was performed.**
