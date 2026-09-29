# EV12 permission-ui timeout source map

This is a static audit artifact. It does not contain evidence from a new native execution.

| Fact | Exact source/evidence |
|---|---|
| Performance launch disables controlled EV12 dialog paths | `apps/desktop/scripts/ev12-performance-native.mjs:21-31` |
| Controlled paths require `NODUS_EV12_FIXTURE === '1'` | `apps/desktop/electron/main/index.ts:43-50` |
| Normal export awaits native Save dialog | `apps/desktop/electron/main/index.ts:135-140` |
| IPC obtains path before calling bundle service | `apps/desktop/electron/main/ev12-ipc.ts:35-44` |
| Production export action and permission-before-write | `packages/orchestration/src/project-bundle-service.ts:94-100` |
| ASK precedence/default and request insertion | `packages/orchestration/src/permission-service.ts:34-36,61-78,90-113` |
| Resolution releases waiter | `packages/orchestration/src/permission-service.ts:116-135` |
| UI polls every 400 ms | `apps/desktop/src/permissions/PermissionCenter.tsx:13-18` |
| Current card/action/resource/buttons | `apps/desktop/src/permissions/PermissionCenter.tsx:20-32` |
| Permission Center dialog | `apps/desktop/src/permissions/PermissionCenter.tsx:35-47` |
| Old synthetic-fixture label | `apps/desktop/electron/main/ev12-fixture.ts:34-35` |
| Harness opens center, invokes export, then waits stale label | `apps/desktop/scripts/ev12-performance-native.mjs:278-310` |
| Existing robust resource-path helper | `apps/desktop/scripts/ev12-performance-native.mjs:272-276,374-399` |
| Cleanup exit-code rule | `apps/desktop/scripts/ev12-performance-native.mjs:168-181` |
| Launcher closes CDP then kills child without awaiting exit | `apps/desktop/scripts/ev12-cdp-launch.mjs:16-50` |
| Canonical ASK rule generation and 40 pending requests | `apps/desktop/scripts/ev12-performance-fixture.mjs:119-132` |
| Exact timeout and lifecycle evidence | `docs/evidence/ev12/native-certification-recovery/harness-validity-2026-09-15T16-03-55.190Z/native-non-classificatory/native-observability.json` |
| Gate classification and preserved run metadata | `docs/evidence/ev12/native-certification-recovery/harness-validity-2026-09-15T16-03-55.190Z/result.json` |
| Automated 93/93 ledger | `docs/evidence/ev12/native-certification-recovery/harness-validity-2026-09-15T16-03-55.190Z/automated-tests.json` |

