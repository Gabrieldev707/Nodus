# EV12 Historical Native Runtime Inventory

This inventory is reconstructed only from preserved evidence. `NOT_RECORDED` means the source artifact did not retain that field. A row represents a distinct preserved Electron launch; repeated GPU-child exits within one launch are recorded as a count, not promoted into separate launch records.

## Preserved `0xC0000135` / `STATUS_DLL_NOT_FOUND` launches

Common facts unless a row says otherwise: Electron `44.2.0`; executable `apps/desktop/node_modules/electron/dist/electron.exe`; failure occurred before READY; GPU child exit was `-1073741515`; exact missing DLL was not recorded; historical root cause remains unproven.

| IDs | UTC time/evidence | Phase and launch records | Command/CWD/environment | CDP/oracle/GPU/exit | Cleanup, host, next result |
| --- | --- | --- | --- | --- | --- |
| F001-F004 | 2026-09-13 23:53:44, 23:58:00; 2026-09-14 00:04:00, 00:18:16; `docs/evidence/ev12/acceptance-*` | Four native acceptance launches | Exact command/CWD/env hash `NOT_RECORDED` | Playwright launch timeout; DevTools text preserved; oracle not ready; GPU loader failure; main exit `NOT_RECORDED` | Cleanup/host `NOT_RECORDED`; followed by failing smoke F005-F007 |
| F005-F007 | batch `2026-09-14T00-31-49.465Z`; `docs/evidence/ev1/smoke-.../roundtrip.json` | Production smoke attempts 1-3 | `node apps/desktop/scripts/smoke-ev1.mjs`; repo CWD; env hash `NOT_RECORDED` | CDP not used; READY false; 9 GPU exits each; main `2147483651 / 0x80000003` | Smoke-managed cleanup; next F008 |
| F008-F010 | batch `2026-09-14T01-37-01.409Z`; same evidence pattern | Production smoke attempts 1-3 | Same smoke command; env hash `NOT_RECORDED` | READY false; 9 GPU exits each; main `0x80000003` | Followed by diagnostic F011 |
| F011-F018 | `2026-09-14T01:41:03.758Z` through `01:41:12.947Z`; `native-certification-recovery/diagnostic-2026-09-14T01-41-03.752Z/result.json` | Eight independent records: minimal inherited, Nodus inherited, minimal clean, Nodus clean, minimal `--disable-gpu`, Nodus `--disable-gpu`, minimal project-CWD, Nodus project-CWD | Exact executable/args/CWD retained. PATH hash `af2bf48295975e2323c04caf479f597d487e09983baa87fb5158198caf4add19` | Minimal: 2-3 GPU exits, exit 1. Nodus: 6-9 GPU exits, main `0x80000003`. No READY | Diagnostic fixture cleanup state `NOT_RECORDED`; next preserved native result was later failure F019 |
| F019 | `2026-09-14T05-09-40.182Z`; recovery acceptance result | Native acceptance | Exact executable, Nodus args, temp CWD retained; env hash `NOT_RECORDED` | Playwright launch timeout; GPU failure; oracle not ready | Followed by F020 |
| F020 | `2026-09-14T05-16-23.285Z`; Playwright GPU result | Minimal Electron Playwright probe | Exact executable, minimal args, temp CWD retained | Playwright launch timeout; GPU failure; READY false | Followed by F021 |
| F021 | `2026-09-14T05-20-43.819Z`; CDP GPU result | Minimal Electron direct-CDP probe | `--remote-debugging-port=0`, exact args/CWD retained | DevTools endpoint emitted; CDP connect timeout; GPU failure | Followed by F022 |
| F022 | `2026-09-14T05-22-11.362Z`; CDP GPU result | Minimal Electron direct-CDP probe | Same launch family, fresh temp profile | DevTools endpoint emitted; renderer-ready timeout; GPU failure | Followed by F023 |
| F023-F024 | `2026-09-14T05-31-19.075Z`, `05-34-30.644Z`; recovery acceptance results | Two Nodus acceptance launches | Exact executable/args/CWD retained; second used direct CDP | Launch/CDP timeout; GPU failure; oracle not ready | Followed by successful post-reboot controls S001-S002 |
| F025-F027 | batch `2026-09-14T06-26-52.235Z`; smoke roundtrip | Production smoke attempts 1-3 | Canonical smoke command | READY false; 9 GPU exits each; main `0x80000003` | Host sanity passed; next F028 |
| F028-F030 | batch `2026-09-14T06-41-30.831Z`; smoke roundtrip | Production smoke attempts 1-3 | Canonical smoke command | READY false; 9 GPU exits each; main `0x80000003` | Followed by F031 |
| F031-F033 | batch `2026-09-14T06-45-48.046Z`; smoke roundtrip | Production smoke attempts 1-3 | Canonical smoke command | READY false; 9 GPU exits each; main `0x80000003` | Followed by F034 |
| F034-F036 | batch `2026-09-14T06-49-24.683Z`; smoke roundtrip | Production smoke attempts 1-3 | Canonical smoke command | READY false; 9 GPU exits each; main `0x80000003` | Later bounded characterization passed S003-S022 |
| F037 | `2026-09-14T17-14-18.600Z`; native Path Safety result | Path Safety native launch | Product-default GPU, direct CDP; exact environment retained in artifact | CDP connect timeout; `STATUS_DLL_NOT_FOUND`; oracle not ready | Fixture removed; zero scoped residual; later recovery S028 |
| F038 | `2026-09-21T05:11:43.876Z`; Revision 1 harness-validity result | Single authorized nonclassificatory Nodus validation | Product-default GPU; `electron.exe --remote-debugging-port=0 ...`; launcher `ff0945...`; oracle `cc9cd...`; harness `971108...`; product `b58422...`; build `f905ec...` | Endpoint emitted, CDP disconnected 1006; GPU `0xC0000135`; main `0x80000003`; oracle not started | Host PASS before/after; fixture removed; zero residual; next native execution S029 PASS |
| F039 | `2026-09-22T05:02:54.551Z`; post-dispatch diagnostic result | Standard-product diagnostic, nonclassificatory | Same product/build/launcher/oracle family; temp CWD and full launch spec retained | Endpoint emitted, CDP disconnected 1006; 9 GPU exits; main `0x80000003`; before t0 | No metric; zero residual; no later native execution before this qualification |

For F001-F037, exact historical harness/product/build hashes were not consistently preserved in each source result and are therefore `NOT_RECORDED` rather than backfilled from a later identity. Host sanity and residual-process fields are likewise `NOT_RECORDED` unless explicitly stated above.

## Successful or lifecycle-successful native executions between/after failures

| IDs | UTC time/evidence | Result | Runtime observations |
| --- | --- | --- | --- |
| S001 | `2026-09-14T06-22-30.422Z` diagnostic | Minimal Electron PASS | READY true; exit 0; zero GPU exits |
| S002 | `2026-09-14T06-23-15.791Z` diagnostic | Nodus PASS | `NODUS_DESKTOP_READY`; exit 0; zero GPU exits |
| S003-S022 | `2026-09-14T11:40:36.083Z` through `11:41:54.421Z`; GPU intermittency normalized result | 20/20 native launch PASS | Four minimal, four normal Nodus, twelve canonical direct-smoke launches; every launch READY, exit 0, zero `0xC0000135`; fixed Electron executable/PATH; cleanup and host checks passed |
| S023-S027 | canonical-native-startup matrix | Lifecycle/CDP/renderer success; harness READY timeout | Five independent Nodus launches connected CDP, had live GPU/renderer/utility processes, responsive complete renderer/preload/app shell, clean shutdown and zero residual; old stdout oracle made the matrix non-certifying |
| S028 | `native-certification-recovery/functional-certification-2026-09-14T15-06-22.990Z` | Native acceptance PASS | Functional native acceptance completed; historical GPU failures unchanged |
| S029 | `native-validation-recovery/recovery-2026-09-22T03-51-49.301Z` | Revision 1 native validation PASS | Process/CDP/composite oracle/collector/counters/GPU/cleanup/fixture/host all PASS; zero retries and residuals; execution harness `971108...` |
| S030-S041 | `classificatory-2026-09-22T03-53-21.276Z/result.json` | Twelve successful startup/measurement attempts; overall performance FAIL | Two scenario series, one warmup plus five retained samples each; startup and evidence validity passed. This is performance history only and was not rerun here |

## Fail/pass correlation

- The same Electron package has both failed and passed across preserved runs. The official cached-payload comparison previously matched 73/73 files, so persistent package corruption is not supported.
- Failures and passes occurred with Nodus, minimal Electron, normal GPU policy, fresh profiles, and multiple CWD/environment variants. No single product source/build difference explains all outcomes.
- Direct-smoke entrypoint identity correlated strongly with one historical failure period, but later direct-smoke runs passed 12/12. Correlation did not prove the external actor or missing DLL.
- CDP setup was present in both failures and passes. The failure boundary was typically GPU child loader exit before renderer readiness; the exact dependency remained unobserved.
- Historical evidence supports intermittency. It does not prove whether the cause was Electron, Windows, driver, security instrumentation, or another host interaction.

## Post-STOP probe audit

Six timestamped post-dispatch probe directories are preserved. None reached t0, produced a classificatory sample, or changed production.

| Probe | Purpose/result | Mutation | Classification |
| --- | --- | --- | --- |
| `04-46-03.708Z` | Pre-entry diagnostic hook; Electron exit 1 | Production false | `RETAINABLE_DIAGNOSTIC_EVIDENCE` |
| `04-47-23.840Z` | Wrapper experiment; raw directory only, no durable result | No production mutation proven; result incomplete | `NONAUTHORITATIVE_EVIDENCE` |
| `04-56-25.134Z` | Wrapper/CDP isolation; CDP timeout | Production false | `RETAINABLE_DIAGNOSTIC_EVIDENCE` |
| `04-58-27.217Z` | Wrapper/CDP isolation; CDP timeout | Production false | `RETAINABLE_DIAGNOSTIC_EVIDENCE` |
| `05-01-13.025Z` | Original-product startup isolation; CDP timeout | Production false | `RETAINABLE_DIAGNOSTIC_EVIDENCE` |
| `05-02-54.528Z` | Final standard-product confirmation; `0xC0000135` before t0 | Production false | `RETAINABLE_DIAGNOSTIC_EVIDENCE` |

All six remain non-classificatory. Launches after the first STOP-triggering occurrence remain `OPERATIONAL_PROTOCOL_DEVIATION` and do not validate the sequence retroactively.
