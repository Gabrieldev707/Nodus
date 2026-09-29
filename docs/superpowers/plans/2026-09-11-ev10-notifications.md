# EV10 Notifications Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Build EV10 as a durable, local-first notification projection of the existing Event Bus, with a focused Center, bounded toasts, native Electron delivery, settings, safe deep links and complete gate evidence.

**Architecture:** `NotificationService` subscribes noncritically to existing provider-neutral events. It derives compact notification records and lineage links from authoritative repositories, persists them in SQLite, applies deterministic grouping and presentation policy, then emits optional in-app and native delivery through a host port. Renderer access remains behind validated Electron IPC; Activity remains a separate durable audit projection.

**Tech Stack:** TypeScript, Zod, Drizzle/SQLite, Vitest, React, Electron IPC and native `Notification`.

**Spec:** `MASTER_SPEC.md` sections 18, 22, 34, 50, 56-59, 89 and 100; `NODUS_POST_MASTER_EVOLUTION_SPEC.md` sections 13-16, 21, 28-32; `docs/evolution/EV_GATE0_REQUIREMENTS_MATRIX.md` R42-R46; authorized EV10 instruction attached to this run.

## Global Constraints

- EV1-EV3 and EV5-EV9 remain frozen PASS; EV4 remains FAIL / PENDING CERTIFICATION with `EV4-PERF-001` OPEN and `EV4-SEQUENCE-WAIVER-001` ACTIVE.
- Original Master Gate 10 remains PARTIAL; GitHub integration, packaging and final polish are outside EV10.
- EV10 is the only implementation scope. EV11 must not start.
- Events remain authoritative; notifications never create or alter Run, Session, Checklist, Handoff, Permission or Activity truth.
- No AI, cloud push, fabricated test status, fragile conversation-response inference, threshold change or workload reduction.
- Native/in-app delivery failure is noncritical. Broken or historical targets degrade to truthful project/history context.
- High-frequency output/progress events do not produce write storms, toast storms, native-notification storms or Canvas-wide subscriptions.
- OS Focus/DND capability is reported truthfully. App mute affects presentation and preserves persisted notification records and Activity.
- Use the EV1 Design System across Pure Light, Graphite, True Black, normal/compact density and narrow windows.
- Existing dirty work is protected; do not reset, clean, commit or discard unrelated files.

---

### Task 1: Domain contract and SQLite projection

**Files:**
- Create: `packages/domain/src/notification.ts`
- Modify: `packages/domain/src/index.ts`
- Modify: `packages/persistence/src/schema.ts`
- Modify: `packages/persistence/src/migrations.ts`
- Modify: `packages/persistence/src/repositories.ts`
- Test: `packages/persistence/src/notification-repository.test.ts`

**Interfaces:**
- Consumes: existing project/entity IDs and Event Bus event names.
- Produces: `NotificationRecord`, `NotificationDeepLink`, `NotificationPreferences`, `NotificationCapabilities`, validated preference patches, and `NotificationRepository` CRUD/grouping APIs.

- [x] Write failing persistence tests for insertion, source fingerprint idempotency, grouping, read/unread, mark-all, global/project settings, restart, stale/corrupt source metadata and project isolation.
- [x] Run the focused test and verify it fails because the EV10 schema/repository is absent.
- [x] Add migration `0008_ev10_notifications`, typed schema and repository with bounded metadata and indexed unread/project ordering.
- [x] Run focused persistence tests to green.

### Task 2: Event subscriber, policy and lineage

**Files:**
- Create: `packages/orchestration/src/notification-service.ts`
- Modify: `packages/orchestration/src/index.ts`
- Modify: `packages/orchestration/src/run-service.ts`
- Test: `packages/orchestration/src/notification-service.test.ts`
- Modify: existing RunService tests that asserted the legacy direct native port.

**Interfaces:**
- Consumes: `EventBus`, NotificationRepository-compatible store, authoritative Project/Run/Result/Terminal/Handoff/Checklist/Note/Node/WorkSession lookups, and `NotificationPresentationPort`.
- Produces: `attach()`, `detach()`, `list()`, `markRead()`, `markAllRead()`, `preferences()`, `saveGlobalPreferences()`, `saveProjectOverride()` and capability reporting.

- [x] Write failing service tests for severity/category policy, ignored high-frequency events, grouping/debounce semantics, no retry, app DND, Important-only behavior, project override/Use Global, delivery errors and full EV8-EV9 checklist-to-Run lineage.
- [x] Verify RED with the focused orchestration test.
- [x] Implement the subscriber and compact deterministic resolver; remove direct RunService native delivery so events have one projection path.
- [x] Verify focused orchestration tests and affected RunService/Core roundtrip tests.

### Task 3: Core composition and trusted Electron boundary

**Files:**
- Modify: `packages/core/src/application.ts`
- Create: `packages/core/src/ev10-notifications.test.ts`
- Create: `apps/desktop/electron/main/notification-ipc.ts`
- Create: `apps/desktop/electron/main/notification-ipc.test.ts`
- Modify: `apps/desktop/electron/main/index.ts`
- Modify: `apps/desktop/electron/preload/index.cts`
- Modify: `apps/desktop/src/env.d.ts`

**Interfaces:**
- Consumes: `NotificationPresentationPort` implemented by Electron main and service APIs composed in Core.
- Produces: validated IPC for snapshots, read state, settings, capability state and renderer events; native-click deep-link event.

- [x] Write failing integration and IPC tests for restart, entity deletion, project switching, native unsupported/error behavior and untrusted/malformed IPC.
- [x] Verify RED.
- [x] Compose one NotificationService after Activity, register/dispose it with Core lifecycle, and expose minimal trusted IPC/preload methods.
- [x] Implement Electron native delivery with click routing; foreground/restore occurs only after an explicit notification click. Report DND observability as unavailable and delegate presentation suppression to the OS.
- [x] Verify Core and IPC tests.

### Task 4: Notification Center, toasts, settings and deep links

**Files:**
- Create: `apps/desktop/src/notifications/notification-model.ts`
- Create: `apps/desktop/src/notifications/notification-model.test.ts`
- Create: `apps/desktop/src/notifications/NotificationCenter.tsx`
- Create: `apps/desktop/src/notifications/NotificationToasts.tsx`
- Create: `apps/desktop/src/notifications/NotificationSettings.tsx`
- Create: `apps/desktop/src/notifications/notifications.css`
- Modify: `apps/desktop/src/App.tsx`
- Modify: `apps/desktop/src/navigation/Sidebar.tsx`
- Modify: `apps/desktop/src/environment/EnvironmentPanel.tsx`

**Interfaces:**
- Consumes: trusted preload notification API and existing navigation/session/canvas reveal callbacks.
- Produces: unread badge, Center actions, bounded toast stack, global/project settings with explicit Use Global, and safe deep-link routing to work session/node or historical Environment Activity.

- [x] Write failing model tests for deep-link routing, missing entities, historical fallback, timestamps and bounded toast selection.
- [x] Verify RED.
- [x] Implement model/UI using EV1 tokens and accessible labels/live regions; keep Canvas dominant.
- [x] Wire deep links through existing project/session selection, Canvas reveal and Environment historical fallback.
- [x] Verify renderer tests and typecheck.

### Task 5: Deterministic EV10 acceptance, burst benchmark and visual evidence

**Files:**
- Create: `apps/desktop/scripts/acceptance-ev10.mjs`
- Create: `apps/desktop/scripts/benchmark-ev10.mjs`
- Create: `apps/desktop/scripts/capture-ev10.mjs`
- Create: `apps/desktop/scripts/quality-ev10.mjs`
- Create: `apps/desktop/scripts/regression-ev10.mjs`
- Modify: `apps/desktop/package.json`
- Modify: root `package.json`

**Interfaces:**
- Consumes: normal production build, isolated EV10 fixture/database/profile and frozen prior gate scripts.
- Produces: separate quality, native acceptance, burst/performance and original-resolution visual evidence directories.

- [x] Add acceptance scenarios for event→service→Center/Toast/OS lineage, restart, reads, settings, DND, grouping, broken targets and delivery failure.
- [x] Add a preregistered representative event burst that records writes, grouped rows, toast/native counts, Canvas render count and existing EV9 log latency against the frozen 500 ms threshold.
- [x] Capture Pure Light, Graphite, True Black, density and narrow-window surfaces at original resolution.
- [x] Synchronize source to the operational copy without deleting unrelated files, prove source/operational parity, build normally and run deterministic gate checks before audits.

### Task 6: Independent audits, fixes, regression and gate decision

**Files:**
- Create: `docs/evidence/ev10/<gate-run>/spec-audit.md`
- Create: `docs/evidence/ev10/<gate-run>/engineering-audit.md`
- Create: `docs/evidence/ev10/<gate-run>/ux-audit.md`
- Create: `docs/evolution/EV_GATE10_REPORT.md`
- Create: `docs/evolution/EV_GATE10_INTEGRITY.json`
- Modify: `IMPLEMENTATION_LEDGER.md`

**Interfaces:**
- Consumes: Master Spec, Evolution Spec, EV0 matrix, real implementation and deterministic evidence.
- Produces: finding classifications, correction/re-audit evidence, final regression and formal EV10 PASS/FAIL.

- [x] Run Spec, Engineering and UX audits only after the deterministic gate is green; auditors identify findings and do not edit production during audit.
- [x] Correct every mandatory finding with a failing regression test first and re-audit affected requirements.
- [x] Run fresh typecheck, lint, complete suite, build, Electron smoke, EV10 acceptance, required performance, EV1-EV9 regression and integrity/parity verification.
- [x] Record all attempts without reclassifying failures, document real OS DND/sound/conversation-response limits, update ledger/report, decide EV10 PASS or FAIL from evidence, and stop before EV11.

