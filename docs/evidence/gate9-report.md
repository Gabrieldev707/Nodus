# Gate 9 report

VERDICT: PASS

GATE: Resource / Usage, 2026-09-05.

IMPLEMENTED: Core-owned Usage projection; Windows root/renderer process RAM and CPU deltas; sampled peaks; runtime/state; prepared/transferred context counts and labeled estimatedTokens; typed GraphQL and trusted read-only IPC; neutral global Usage view; measured Browser helper import optimization.

NOT IMPLEMENTED: complete process-tree/app-shell totals, non-Windows counters, authoritative provider billing, omitted/reused metrics without a baseline, persistent peak history or automatic process suspension. Gate 10 integration/packaging/polish is pending.

FILES CREATED:

- `packages/domain/src/usage.ts`
- `packages/terminal-runtime/src/process-metrics.ts` and `.test.ts`
- `packages/orchestration/src/usage-service.ts` and `.test.ts`
- `packages/core/src/gate9-usage.test.ts`
- `apps/desktop/electron/main/usage-ipc.ts` and `.test.ts`
- `apps/desktop/src/usage/UsageView.tsx`
- `apps/desktop/scripts/capture-gate9.mjs`
- Gate 9 design/plan, native screenshot and JSON evidence.

FILES MODIFIED: domain exports/package manifest; terminal-runtime exports/manager/tests; orchestration exports/Browser port; persistence metric-only query; Core composition; GraphQL API; Electron main/Browser adapter/preload; renderer types/App/styles/Browser helper import; implementation ledger.

MIGRATIONS: None; read-only projection over existing persisted metadata.

TESTS EXECUTED: `pnpm test`; `node apps/desktop/scripts/capture-gate9.mjs`; `node apps/desktop/scripts/capture-gate8.mjs`; isolated Electron production smoke.

TEST RESULTS: 42 files / 106 tests passed; 3 authenticated live tests skipped. Native Usage and Browser regression PASS. Production smoke exit 0 with visible Nodus window. No provider calls or external telemetry.

TYPECHECK: PASS. LINT: PASS. BUILD: PASS. Each command exited 0.

SECURITY CHECKS: managed numeric PIDs only, no renderer PID input, trusted IPC sender, root-process counters without command lines/credentials; Browser origin/navigation/redirect/download/popup/permission denial and restart isolation regression passed.

KNOWN LIMITATIONS: counters and peaks are sampled, not accounting guarantees; first CPU and unavailable counters are null. Unknown historical Browser uptime is null. Prepared context does not imply a dispatched Run.

ARCHITECTURE DEVIATIONS: None. Corrected false SUSPENDED labeling caused by PTY output pause; capability now honestly unavailable.

RESOURCE OBSERVATIONS: final synthetic Browser sample 101240832 RAM/peak bytes, CPU 0% after first unavailable sample. Bundle 497.89 → 409.29 kB raw, 153.35 → 128.42 kB gzip. Values are historical acceptance evidence only.

BLOCKERS: None for Gate 9. Gate 10 entered and stopped at new GitHub live-authorization boundary; see ledger.

NEXT RECOMMENDED ACTION: obtain narrow external GitHub check authorization and continue Gate 10 without treating unfinished packaging/UI polish as PASS.
