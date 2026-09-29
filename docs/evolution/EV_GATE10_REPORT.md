# EV-GATE 10 — Notifications

Final status: **PASS**  
Date: 2026-09-11  
Next gate: **EV11 NOT STARTED**

## Implemented scope

EV10 implements a local notification system as a noncritical projection of the existing provider-neutral Event Bus:

`Event Bus → NotificationService → Center / Toast / Activity link / native OS`

Events remain authoritative. Notifications do not create or transition Runs, Sessions, Checklists, Handoffs, Permission requests or Activity. RunService no longer performs a second direct native delivery.

The projection covers Run start/wait/completion/failure/interruption, checklist start/completion/block, validation result, permission request, handoff failure and session failure/orphan recovery. Severity is explicit (`informational`, `success`, `warning`, `error`, `action-required`). High-frequency `RUN_OUTPUT` remains on the Event Bus and is deliberately not projected.

## Center, toast and native delivery

- Center persists read/unread state, timestamp, project, severity, source event, grouped count and safe deep-link metadata in SQLite migration `0008_ev10_notifications`.
- Event source fingerprints make replay idempotent. Related events coalesce within the frozen five-minute window while retaining every source row.
- Toast delivery is bounded to three and expires after six seconds. Opening Center or Settings clears transient toasts while leaving Center and Activity history intact.
- Electron native delivery uses the actual platform `Notification` API when supported. Background acceptance reported `nativeSupported: true`; delivery left the Nodus window minimized. Restore/focus and deep-link routing occur only on explicit native notification click.
- Native delivery failure, renderer absence and toast failure cannot fail the authoritative event path.

## Settings and platform truth

Global settings and project overrides support Off / In-app / In-app + system, Normal / Important only, sound where supported, five event categories and one/eight-hour app DND. `Use Global` deletes the project override rather than copying it. App DND suppresses presentation only; Center and Activity remain durable.

Electron cannot reliably observe Windows Focus/DND state, so the UI says the OS applies its own policy. Reliable conversation-response notification remains unavailable because the current bridge exposes no trustworthy response event. No response is inferred. Permission notification action is `Open`; EV12 Permission Center behavior was not implemented.

## Deterministic acceptance

Final native acceptance: `acceptance-2026-09-11T22-08-55.847Z` — **PASS**.

It verifies Event Bus lineage through real successful/failed Shell execution, minimized-window delivery, bounded toast, Center metadata/grouping/severity, exact Note/Run deep link without execution, mark-read/mark-all, global/project override and Use Global, SQLite restart restoration, three themes, Compact/Comfortable/Spacious density paths and narrow layout. All page errors: zero.

The final EV10 regression also ran the same acceptance as `acceptance-2026-09-11T22-25-40.447Z` — **PASS**.

## Performance

Final pre-registered series: `EV10-NOTIFICATIONS-PERF-V1-2026-09-11T22:09:50.927Z` — **PASS**.

| Segment | Result | Contract | Status |
|---|---:|---:|---|
| 1,000 Event Bus events | 741.35 ms | ≤ 1,500 ms | PASS |
| Event p95 | 4.09 ms | ≤ 20 ms | PASS |
| 800 `RUN_OUTPUT` events | 0 notification records | 0 | PASS |
| 200 waiting events | 1 record / group count 200 | grouped, no loss | PASS |
| Presentation callbacks | 1 toast / 1 native | ≤ 1 each | PASS |
| Center open | 78.10 ms | ≤ 750 ms | PASS |
| Max frame | 16.70 ms | ≤ 250 ms | PASS |
| Canvas renders added | 0 | 0 | PASS |

The Center measurement was Window-valid throughout. No run was discarded or replaced. No experimental flags were used. The frozen valid EV9 managed-log evidence remains `487.10 ms` against `500 ms`; it was referenced as historical regression evidence and not rerun or reclassified.

Performance regression: **NO**.

## Audits and fixes

- Spec Audit: **PASS**, no mandatory findings.
- Engineering Audit and Re-Audit: **PASS**. `EV10-ENG-001` records the accepted Action Center automation limitation. `EV10-ENG-002` resolved Windows test-runner contention by using two workers; every test, timeout and workload is unchanged.
- UX Audit and Re-Audit: **PASS**. `EV10-UX-001` removed toast/Center competition. `EV10-UX-002` added explicit Settings evidence. The follow-up checkbox inheritance finding was resolved with scoped 16 × 16 aligned controls and automated layout oracles.

## Final quality and regression

Final quality: `quality-2026-09-11T22-20-22.162Z` — **PASS**.

- typecheck PASS;
- lint PASS;
- 86 test files PASS, 274 tests PASS, 3 existing opt-in SKIP;
- build PASS with Electron main, CommonJS preload, renderer and CSP artifacts verified;
- Electron smoke PASS.

Final regression: `regression-2026-09-11T22-23-38.535Z` — **PASS** across EV1, EV2, EV3, EV4 Inspector, EV4 Connections, EV5, EV6, EV7, EV8, EV9 and EV10.

All EV10 attempts remain preserved. Acceptance FAIL attempts record two early selector defects and three deliberately red UX oracles before their fixes. Quality FAIL attempts preserve a harness lint declaration defect and the four-worker Windows contention failure. None was deleted or promoted.

## Integrity and parity

Source/operational parity is **PASS** across 299 scoped implementation/configuration files: 0 missing, 0 extra and 0 SHA-256 mismatches. Aggregate SHA-256: `32293af4b14bb8f82561897619a0f783069cb25e75829b8482f5f8465943ff82`.

The EV10 evidence manifest contains 139 files, including every failed and successful attempt, with aggregate SHA-256 `e16b5aa5453377c8007fa8cad30adcf50b8736020fbfc54a34dffb952ec03659`. Manifest: `docs/evolution/EV_GATE10_INTEGRITY.json`.

## Preserved state

- EV1–EV3: PASS.
- EV4: **FAIL / PENDING CERTIFICATION**; `EV4-PERF-001` OPEN; `EV4-SEQUENCE-WAIVER-001` ACTIVE.
- EV5–EV10: PASS.
- EV3 `19.62 fps`: unexplained historical anomaly; causality `UNPROVEN`.
- EV4 `6.38 fps` and `51.21 fps`: INVALID MEASUREMENTS, not product regressions.
- EV14: complete final-code EV4 Performance Contract, integral valid multi-run 320 nodes / 640 connections, Window Validity Contract, and closure of both EV4 debts remain mandatory.
- Original Master Gate 10: PARTIAL; GitHub integration, packaging and final polish remain pending.

## Formal decision

**EV-GATE 10 = PASS.** All deterministic checks, audits, mandatory fixes, re-audits, full quality, functional regression and integrity/parity requirements are satisfied. Stop before EV11.
