# EV-GATE 2 — Navigation & Continuity

Status: **PASS — 2026-09-06**, after the final sequential verification run. EV1 remains approved/frozen PASS. **STOP before EV3.** Original Master Gate 10 remains PARTIAL.

## IMPLEMENTED

- Sidebar: Projects; General with Usage, GitHub and Integrations; Fixados; Recentes; fixed Settings and local profile footer. Consistent SVGs, initials fallback, optional bounded local raster avatar. No permanent Sessions or Favorites page/section.
- Expanded sidebar and compact icon rail, durable SQLite preference, automatic narrow-window rail without overwriting the saved choice. Selected navigation item alone has rounded emphasis. Lists scroll within bounded regions; long names truncate and retain accessible names/tooltips. Settings retains its full label even with a long profile in Spacious.
- Historical WorkSession separate from process sessions, Layouts and Templates. Editable title, deterministic project/date fallback, pins, recents and project switching restore the latest project session even outside the recent window.
- Central CommandRegistry for menu/shortcut/transient Ctrl/Cmd+K dispatch, enabled predicates, titles/descriptions/aliases and scope. Settings Search routes only to implemented Appearance, local Profile and Sidebar settings.
- Additive SQLite migration 0003: work_sessions, navigation_state, hidden_projects. Removing a project from navigation hides membership only; its folder and history remain intact and reopening the folder restores access.

## EXTENDED-CHANGED

- Core composes WorkSessionService and reconciles real managed ownership. GraphQL navigationSnapshot/navigationCommand and one allowlisted navigation IPC route; renderer does not receive arbitrary GraphQL, shell or process authority.
- Canvas persists viewport/selection and session-local Note/Diagram drafts with canonical base versions. Restoring a session never writes those drafts into canonical content. Existing primary Canvas geometry remains project-authoritative.
- Flush before switching/closing, optimistic version checks, serialized saves, pending mutation drain and session-bound callbacks protect edits from late responses. Persistence failure keeps the draft open and cancels switching/closing. A failed initial load without work does not trap the application open. Failed Diagram reads preserve drafts and do not expose an editor until a successful read.
- Main/preload coordinate a correlated, trusted-frame close acknowledgement. Closing freezes renderer interaction before draining work; timeout/failure cancels close and restores interaction. No Electron event object is exposed to renderer callbacks.
- AppearanceSettings only gained a Settings Search entry point. EV1 tokens, primitives, font declarations, theme palette and theme logic are byte-identical to baseline. No new dependency or lockfile change.

## TESTS

Final commands in `C:\Dev\Nodus`, sequential, all exit 0:

| Check | Evidence/result |
| --- | --- |
| `pnpm typecheck` | All workspace packages and both desktop TypeScript targets pass |
| `pnpm lint` | Zero ESLint errors/warnings |
| `pnpm test --maxWorkers=4` | **49 files / 139 tests PASS**, 29.44 s; 3 existing credentialed live files/tests skipped |
| `pnpm build` | All packages and main/preload/renderer/CSP artifact checks pass |
| `node apps/desktop/scripts/capture-ev2.mjs` | Real Electron/SQLite matrix PASS, 25 PNGs, zero page errors |
| `node apps/desktop/scripts/verify-ev2-faults.mjs` | Real Electron with explicit synthetic latency/read/init failures PASS |
| `node apps/desktop/scripts/smoke-ev1.mjs` | Three isolated startup/quit attempts, exit 0, READY event, no missing-handler/application IPC errors |

The previous 122 tests remain present and passing; 17 tests were added. The existing migration-table inventory was extended for the three additive tables. New coverage includes populated frozen-EV1-schema migration, SQLite reopen, profile/collapse/pin/title persistence, stale versions, cross-project rejection, query-only write failure/retry, 201 hidden sessions, 2,001 historical Run IDs without truncation, real local PTY exit, stale process/Run reconciliation, command/shortcut behavior, trusted IPC and close/mutation coordination.

Intermediate failures were retained and resolved, not relabeled PASS: missing modules during RED; historical-ID cap; hidden filtering after LIMIT; migration inventory expectation; a filesystem-test timeout during concurrent workload; new-wrapper Canvas height zero; layout-transition measurement before animation completion; non-exact test selector matching long session names; asynchronous test polling before transition completion; lint declaration for test-only setTimeout. Final suite used four workers and no concurrent build. No assertions were weakened to permit process respawn or data loss.

## BUILD

Final renderer JS: **436.24 kB / 136.30 kB gzip**. CSS: **50.04 kB / 8.68 kB gzip**. Local font assets unchanged (101.50 kB). Main, CommonJS preload, renderer and CSP artifact validation passed. No packaging/publication performed.

## VISUAL VALIDATION

Final real Windows Electron capture set: [acceptance result](../evidence/ev2/2026-09-06T15-59-54.146Z/result.json).

- [Pure Light / Comfortable / expanded](../evidence/ev2/2026-09-06T15-59-54.146Z/light-comfortable-expanded.png)
- [Graphite / Comfortable / expanded](../evidence/ev2/2026-09-06T15-59-54.146Z/graphite-comfortable-expanded.png)
- [True Black / Comfortable / rail](../evidence/ev2/2026-09-06T15-59-54.146Z/true-black-comfortable-rail.png)
- [Narrow window](../evidence/ev2/2026-09-06T15-59-54.146Z/narrow-window.png)
- [Many recents / long names / fixed footer](../evidence/ev2/2026-09-06T15-59-54.146Z/many-recents-long-names.png)
- [Empty navigation](../evidence/ev2/2026-09-06T15-59-54.146Z/empty-navigation.png)

Three themes × three densities × expanded/rail captured and asserted; narrow 960×680 tested. Sidebar row heights 30/36/42 CSS px; no CSS zoom. Keyboard/focus check: solid 2.4 computed px at Windows display scaling. Theme colors and focus primitives are frozen EV1 values; this is not a new full WCAG audit. Screenshots were actually opened/inspected, including the final footer fix. Canvas remains the primary surface, with neutral surfaces and no decorative provider colors. The frontend-design skill guided scope-specific hierarchy and restrained navigation, not a redesign of EV1.

## CONTINUITY VALIDATION

`visual presence ≠ live process` holds in the tested paths:

- Real local PTY: live managed state preserved while running; after actual shell exit, restore reports STOPPED with no replacement process and one retained session row.
- Persisted stale ACTIVE terminal/RUNNING Run: restore reports ORPHANED/INTERRUPTED, retains IDs/log references and does not spawn. [Visible reconciliation](../evidence/ev2/2026-09-06T15-59-54.146Z/historical-dead-process.png).
- Restart restores title/pin/profile/rail, selection and a draft entered immediately before normal close. [Restart evidence](../evidence/ev2/2026-09-06T15-59-54.146Z/restart-continuity.png).
- Real SQLite trigger failure blocks switching without losing the draft, followed by successful retry. [Failure retained in UI](../evidence/ev2/2026-09-06T15-59-54.146Z/persistence-failure-retains-draft.png).
- Delayed Note result is drained before switching: edit made during save remains in its origin Session, and the new Session is uncontaminated. Diagram read failures with/without prior drafts preserve stored data; failed startup still permits normal close. [Fault-injection evidence](../evidence/ev2/faults-2026-09-06T16-00-20.146Z/result.json). These IPC faults are explicitly simulated; they are not external-provider roundtrips.
- [Three startup/quit records](../evidence/ev1/smoke-2026-09-06T16-00-30.041Z/roundtrip.json). Smoke runs are hidden (`visible: false`); the separate native capture harness proves rendered UI.

## PERFORMANCE IMPACT

- Compared with frozen EV1: JS +20.58 kB (~4.95%), gzip +6.01 kB; CSS +6.66 kB, gzip +0.97 kB. No additional runtime dependencies or font downloads.
- Final isolated six-node readiness sample: 4,946 ms; not a controlled comparative benchmark. Large-canvas/FPS/process-scale acceptance remains EV13.
- Snapshot lists bounded to 200 metadata rows; sidebar Recentes shows 50, global pins capped at 50, lists internally scroll. Project switching queries latest context independently of the recent limit. Drafts debounce 400 ms and flush on explicit continuity boundaries; visual payload is bounded to 500,000 serialized characters.
- Historical Core-owned references are preserved without truncation. Very large history pagination/virtualization and relational reference optimization remain future scale work, not fabricated performance PASS.

## KNOWN LIMITATIONS

- Windows runtime validated; macOS/Linux and physical window dragging/Snap are not claimed. Screenshots capture Electron web content, not OS caption-button pixels.
- Final hidden smoke stderr contains Chromium `GPU state invalid after WaitForGetOffsetInRange` shutdown diagnostics. All three exits are 0 with READY; no missing-handler/application IPC error, and final native UI has zero page errors. Diagnostics are preserved; GPU acceleration was not disabled to hide them.
- Normal-close durability is tested. Forced OS kill/power loss can lose edits within the debounce window; no process resurrection or crash-proof unsaved-keystroke guarantee is claimed.
- Profile is local/user-entered, not a GitHub identity. GitHub/Integrations destinations are honest navigation foundations, not completed account integrations. Credentialed live tests were not rerun and no external authorization was consumed.
- Existing Notes/Diagrams and Canvas geometry remain project-authoritative; Session is not an independent Canvas/Layout/Template clone. Missing-node drafts remain historical and are not silently recreated.
- The already-open user dev instance was not terminated/restarted. New native/preload capabilities require saving active work and reopening Electron.
- **Original Gate 10 remains PARTIAL: GitHub integration, packaging, final polish.** Those must close before final PASS / EV-GATE 14, not during EV2.

## SPEC DEVIATIONS-CONFLICTS

No SPEC CONFLICT identified. Master and approved Evolution documents, EV0 audit/matrix and EV1 report remain byte-identical. No remote mutation, publication, credential/private-data access, provider call, project reset or deletion of user data. The only deletion-like test operations remove synthetic SQLite triggers from isolated temporary fixtures; navigation hide retains projects and history.

Integrity: [source inventory](EV_GATE2_INTEGRITY.json), 166 product/config/test/script files compared mirror↔operational checkout, zero mismatches; 130 KEEP / 16 changed / 20 new. Generated build caches are excluded. All 161 baseline files remain present; 144 unchanged, 17 changed including the ledger. Git remains unborn, so no commit provenance is invented. Independent scoped reviews found concrete issues; fixes were inspected and relevant automated/native regressions run by the primary agent.

## NEXT

EV-GATE 2 is complete. **STOP before EV-GATE 3 for user review.** No EV3 implementation started. Full future settings, session layouts/templates, integration setup and performance/polish gates remain in their approved order.
