# EV14-B spec and architecture audit

Status: **PASS for registered static and unit/integration boundaries**. Authority: `MASTER_SPEC.md` §§18, 41, 43–47, 88; `NODUS_POST_MASTER_EVOLUTION_SPEC.md` §§20, 24, 32; [EV14 contract inventory](EV14_CONTRACT_INVENTORY.md) and [test matrix](EV14_TEST_MATRIX.md). The inventory's 39 source links are traceability, not 39 new product PASS results.

| Boundary | Current evidence | EV14-B result |
| --- | --- | --- |
| Renderer effects | No direct `node:fs`, `node:child_process`, `node:sqlite`, or Drizzle import in `apps/desktop/src` TS/TSX scan; effects reside in Electron main/Core/services | PASS static |
| Electron isolation | `window-options.ts` sets `contextIsolation:true`, `nodeIntegration:false`, `sandbox:true`, `webSecurity:true`; window tests passed | PASS static/unit |
| Browser isolation | `browser-security.ts` requires a unique nonpersistent partition, disables preload/webview and privileged features; tests passed | PASS static/unit; native browser behavior later |
| Preload and IPC | `electron/preload/index.cts` exposes named capabilities rather than raw `ipcRenderer`; main handlers validate sender frame and parse inputs with domain/Zod schemas | PASS registered static/unit; bounded native IPC later |
| Core and PTY | `packages/core` composes domain/events/GraphQL/orchestration/persistence/terminal-runtime; PTY manager resides outside React | PASS code boundary/integration |
| Event Bus | `packages/events/src/event-bus.ts` has typed subscriptions and critical/noncritical failure behavior; `event-bus.test.ts` passed | PASS unit |
| SQLite boundary | `packages/persistence` owns database, migrations, repositories; renderer imports no database API | PASS static/unit |
| Deterministic context | Context and Sources services plus provenance/schema tests passed; no internal LLM, supervisor or implicit provider routing added | PASS static/unit |

The broad Vitest run covered 251 file entries, including Core, GraphQL, orchestration, persistence, terminal runtime, domain, desktop model and IPC tests. It had 475 passing assertions, three skips, zero failed assertions and the exact inherited 22 EV12 `node:test` collection failures. The 22 files passed 176/176 in their supported runner after the checkout line-ending fix. No provider was called.

Module scope checked at code level: Projects/Sessions/Canvas/Inspector/Conversation/Terminal/Note/Diagram/Files/Browser/Execution/Execute With/Run/Run Result/Sources/Handoff/Environment/Background/Activity/Usage/Notifications/Palette/Quick Look/Focus/Permissions/Settings/Recovery/Import/Export/Git/Diff/Persistence/Event Bus/Preload/IPC. Existing unit, integration, typecheck, build and source-boundary evidence applies only to the assertions those files actually contain. Renderer visual, accessibility, native browser/PTY lifecycle certification, performance, and Phase U provider behavior stay with their later EV14 lanes.

SPEC_ARCHITECTURE_AUDIT: **PASS within EV14-B**. No new Critical or Important architecture finding was established. Historical Gate10 remains `HISTORICAL_PARTIAL / NONBLOCKING_FOR_EV14`; EV4/EV12 debts and Phase U limits are unchanged.
