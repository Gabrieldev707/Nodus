# Nodus Implementation Ledger

## EV13-F final regression / EV13 closure — PASS in approved scope (2026-10-01)

- Product preserved at EV13-E `5c29f719f287c4923efbf5b5c354b88cca37e867`; F adds only regression harness, deliberate39-image evidence and final documentation, no production fix/refactor or benchmark campaign.
- Focused28 files/160 tests PASS; typecheck/build8 packages PASS with Electron/preload/renderer/CSP verifier; scoped ESLint zero findings; deterministic offline Chromium renderer41/41 PASS,zero page errors. Actual visual review compared the four pre-C Focus surfaces and inspected all39 deliberate F images.
- Broad suite ran once:138 file entries,116 passing and exactly22 unchanged EV12 collection failures;423 passed assertions/3 skipped/zero failed assertions. Exact comparison with E:22 known,zero new,zero resolved. Global suite is not called green.
- All51 EV13 acceptance criteria and25 modules have explicit current scoped verdicts; final UX,engineering,spec/security audit and findings/handoff are under `docs/evidence/ev13/EV13_FINAL_*`, `EV13_FINDINGS_FINAL.md` and `EV13_EV14_HANDOFF.md`. No new Critical/unresolved Important owned by EV13 remains.
- E current controlled measurements and historical misses remain unchanged; PERF-01 universal aggregation UNDERSPECIFIED requires prospective EV14 preregistration. Native Electron/PTY UNMEASURED_NATIVE and Conversation provider NOT_PERFORMED remain precise. Non-blocking selection/Notification500/Files/Sources debts and hidden secondary Sources engineering debt retained.
- EV4-PERF-001 OPEN, EV4-SEQUENCE-WAIVER-001 ACTIVE; EV12 FAIL/PENDING CERTIFICATION and its performance/permission/pending/native-exit debts remain OPEN. No native diagnostics,real-provider certification,Phase U or EV14 work was started.
- Versioning is conditional on exact-candidate secret scan, explicit F-only stage and normal existing-upstream push. Local ZIP,E raw JSONs,profiles,ProcMon,caches and user-local configuration are preserved/excluded. STOP after F versioning; EV14 requires new authorization.

## EV12 functional certification — FAIL / INVALID PERFORMANCE HARNESS STOP (2026-09-14)

- One canonical native acceptance used product-default GPU, renderer-CDP-only instrumentation, fresh temporary userData/database, no wrapper and no workaround. It exited 0 with PASS, 18 captures, zero page errors and zero residual Nodus processes.
- Permission Center, real unclean recovery, project export/import and Graphite/Pure Light/True Black plus normal/narrow observations passed within the recorded native scope. Native traversal/absolute-injection rejection remains UNPROVEN because the run covered malformed JSON and external-reference relink safety, not a traversal fixture through the native UI.
- Certification stopped before performance: the available benchmark is `EV12-CORE-PERSISTENCE-PERF-V1`, with a different fixture, single measurements and native Permission Center metrics explicitly unmeasured. It does not implement the frozen `EV12-PERMISSION-RECOVERY-BUNDLE-PERF-V1` contract of one warmup plus five retained samples and native UI measurements.
- The invalid harness was not executed or changed. Per the STOP condition, final UX re-audit, critical regressions/EV9 500 ms check, production smoke and final integrity regeneration were not run. These mandatory requirements remain UNPROVEN, so the formal result is **EV12 FAIL**.
- Evidence and final matrix: `docs/evidence/ev12/native-certification-recovery/functional-certification-2026-09-14T15-06-22.990Z/`; acceptance: `docs/evidence/ev12/native-certification-recovery/acceptance-2026-09-14T15-06-22.990Z/`.
- `0xC0000135` remains `C — NOT REPRODUCED`; `GPU state invalid` remains independent and causally UNPROVEN. Historical failures are not reclassified. EV13 STARTED: NO. EV14 STARTED: NO.

## EV12 post-reboot host sanity — HOST UNRELIABLE / ENVIRONMENTAL BLOCKER REPRODUCED (2026-09-14)

- Trivial Windows processes (`cmd.exe`, `where.exe`, `whoami.exe`, child `powershell.exe`) started normally and exited 0 after reboot.
- The prior minimal Electron reproducer ran normally with real/default GPU policy: `DIAGNOSTIC_READY`, exit `0 / 0x00000000`, no GPU-process exit. One initial Nodus run then reached `NODUS_DESKTOP_READY` under the same normal/no-workaround policy and exited 0 with no GPU-process exit.
- The required normal three-attempt stability smoke subsequently failed 3/3. No attempt reached `NODUS_DESKTOP_READY`; each recorded nine GPU subprocess exits at `-1073741515 / 0xC0000135`, then `GPU process isn't usable`, and returned main-process code `2147483651 / 0x80000003`.
- Final post-reboot decision: trivial host processes are healthy, but the Electron/Nodus execution environment is not reliable for certification. The environmental blocker is reproduced in normal Nodus stability smoke, so EV12 native certification may not resume. The isolated minimal pass does not prove host stability, and no EV12 code regression is inferred.
- This is not EV12 PASS. EV12 remains **FAIL / PENDING CERTIFICATION**. Earlier fixture screenshots are not native-certification evidence because the fixture had called `app.disableHardwareAcceleration()`; the masking call was removed and regression protection was added. All original failures remain preserved and unchanged.
- Evidence: `docs/evidence/ev12/native-certification-recovery/post-reboot-2026-09-14T06-22-30Z/host-sanity.json`; smoke: `docs/evidence/ev1/smoke-2026-09-14T06-26-52.235Z/roundtrip.json`. EV13 STARTED: NO. EV14 STARTED: NO.

## EV-GATE 12 — Permissions, Recovery and Project Bundle — FAIL / NATIVE CERTIFICATION BLOCKED (2026-09-13)

- Phase A post-EV11 design correction passed before EV12 began: native capture, EV1–EV11 regression, acceptance, three-attempt smoke, 91-file/298-test suite, typecheck, lint, UTF-8 audit and build all passed. The separate EV13 visual backlog was recorded only; EV13 was not started.
- Implemented deterministic capability permissions with `RUN > NODE > SESSION > PROJECT > GLOBAL` precedence, persisted ALLOW/ASK/DENY rules/requests, safe defaults, recent history and pre-side-effect guards across supported terminal/process, Browser, executor and transfer boundaries.
- Implemented durable clean/unclean recovery epochs, WAL plus `synchronous=FULL`, stale terminal/Browser/Run/checklist/pending-permission reconciliation, `WORKSPACE_RECOVERED` Activity lineage and a non-modal recovery notice. Recovery never revives execution or authorization state.
- Implemented strict version-1 `.nodus` preview/export/import with a 25 MB bound, secret/path/reference validation, default execution/artifact/credential exclusion, fresh identities, atomic SQLite import and persisted unresolved/relink-required external references.
- Audit corrections resolved the permission fast-decision lost-wakeup race, missing external-reference retention and the recovery notice's incorrect destination. Spec and Engineering re-audits PASS for implementation; Security PASS for the application boundary; UX PARTIAL because only Recovery/Activity was observed natively.
- Deterministic quality PASS: typecheck (8 packages), lint, 101 files / 334 tests with 3 opt-in skips, UTF-8 audit (70 files) and production build. Focused EV12 permission/recovery tests passed 16/16; bundle tests 7/7; fixture tests 2/2; persistence/EV7 regression 12/12.
- Core performance PASS within its declared boundary: permission p95 223.70 µs; recovery 28.60 ms; export 51.42 ms; import 108.54 ms; Canvas after import 8.70 ms; Activity after recovery 2.97 ms. Native Permission Center metrics remain unmeasured.
- Required native certification did not complete. One run rendered a real unclean recovery and Activity with zero page errors, then failed on a corrected selector ambiguity. Repeated subsequent Electron launches and 3/3 production smoke attempts failed before `NODUS_DESKTOP_READY` after GPU exit `-1073741515` / `GPU process isn't usable`. All failed/invalid evidence is preserved under `docs/evidence/ev12`; none was promoted.
- Formal decision: **EV12 FAIL — native certification blocked**. Automated regression passes, but required EV12 native acceptance/smoke does not. Canonical parity PASS across 348 scoped files with zero deltas; EV12 evidence contains 20 files. Report: `docs/evolution/EV_GATE12_REPORT.md`; integrity: `docs/evolution/EV_GATE12_INTEGRITY.json`; audits: `docs/evidence/ev12/audits-2026-09-13T22-14-29-03-00/`.
- Historical state remains unchanged: EV1–EV3 and EV5–EV11 PASS; EV4 FAIL / PENDING CERTIFICATION, `EV4-PERF-001` OPEN, `EV4-SEQUENCE-WAIVER-001` ACTIVE; EV3 19.62 UNPROVEN; EV4 6.38/51.21 INVALID; original Gate 10 PARTIAL.
- **STOP after EV12. EV13 and EV14 were not started. No commit, push or deploy.**

## Canonical repository migration to C:\Dev — COMPLETE (2026-09-13)

- The canonical source of truth is now `C:\Dev\Nodus`. The former OneDrive tree at `C:\Users\gabriel\OneDrive\Documents\ChatGPT\Nodus` is retained only as a safety copy and must not receive new project work.
- The real Git history was reconstructed from `origin/main` at `f935c052ca9eb3e417301c039127c8c0ec172573`; the local branch `codex/ev4-ev5`, remote `git@github.com:Gabrieldev707/Nodus.git`, working tree, untracked evidence and post-EV11 screenshots were restored in `C:\Dev\Nodus`.
- The OneDrive Git object store produced `mmap failed` and cloud-provider error 404 while reading placeholder objects. Those failures are migration-environment evidence, not Nodus product failures. The canonical `C:\Dev` Git object store passes `git fsck --full`.
- Pre-migration implementation parity was 314 source files / 314 operational files, with zero missing, extra or SHA-256 mismatches. Post-migration parity remains 314/314 with zero mismatches. Tracked working-state comparison is exact: 76 entries in each tree, delta zero.
- All 705 operational-only untracked entries were preserved rather than deleted. Nine installed `node_modules` trees, generated builds and existing operational evidence remain available. The post-EV11 checkpoint remains 152 PNG files / 152 manifest rows with `capture-result.json` PASS.
- Migration validation in the canonical path: typecheck PASS; lint PASS; focused EV8→EV9 restart test 2/2 PASS; full suite final PASS with 88 files / 287 tests and 3 existing opt-in skips; build PASS with Electron main, CommonJS preload, renderer and CSP artifacts verified.
- The first full-suite migration check is preserved as an environmental FAIL: 87 files / 286 tests passed, one EV8→EV9 restart test timed out after `node-pty AttachConsole failed` and SQLite cleanup reported `EBUSY`. No code, timeout, worker count or requirement changed. The isolated test and one unchanged full rerun then passed.
- Migration logs and the displaced operational Git metadata are retained at `C:\Dev\Nodus-migration-backup-20260913T0125`.
- No frozen specification, gate status or historical evidence was reinterpreted. EV1–EV3 and EV5–EV11 remain PASS; EV4 remains FAIL / PENDING CERTIFICATION with `EV4-PERF-001` OPEN and `EV4-SEQUENCE-WAIVER-001` ACTIVE; original Gate 10 remains PARTIAL; EV12 was not started.
- Report: `docs/evolution/REPOSITORY_CANONICAL_MIGRATION_2026-09-13.md`.

Current Gate: post-EV11 stop
Status: **EV11 PASS.** EV1–EV3 and EV5–EV11 are frozen PASS. EV4 remains **FAIL / PENDING CERTIFICATION** and `EV4-PERF-001` remains OPEN under active `EV4-SEQUENCE-WAIVER-001`. Original Gate 10 remains PARTIAL. EV12 has not started.

## EV-GATE 11 — Spatial Navigation & Focus — PASS (2026-09-12)

- Implemented Focus Mode, transient read-mostly Quick Look, project-scoped Workspace Layouts and stable Favorites through one target resolver and the central Command Registry. Note, Diagram, Browser, Terminal, Conversation and Files reuse the same entity/session state; presentation changes do not own process lifecycle.
- Final acceptance `acceptance-2026-09-12T23-00-03.594Z` PASS, 12/12: exact Canvas return, six Focus surfaces, editor/PTY keyboard ownership, same Terminal id/PID, Browser session reuse, layout CRUD without lifecycle effects, Favorite registry paths, notification→Focus, restart/session safety, themes/densities/narrow/reduced motion and zero page errors.
- Final deterministic performance `EV11-SPATIAL-PERF-V1` at `performance-EV11-SPATIAL-PERF-V1-2026-09-12T22-57-01.349Z` PASS: 12/12 Window-valid segments, all latency/FPS/Canvas-isolation thresholds satisfied, invalid runs 0, failed runs 0, page errors 0, Canvas renders added 0, no experimental flags or changed workload/thresholds. Performance regression: NO.
- Initial Spec, Engineering and UX audits correctly returned FAIL. `EV11-SPEC-001`, `EV11-ENG-001..004` and `EV11-UX-001..002` are RESOLVED; all three re-audits PASS. `EV11-LIMIT-QL-001` remains a disclosed non-blocking node-centric capability boundary; no Source/RunResult content is simulated.
- Final quality `quality-2026-09-12T23-13-08.659Z` PASS: typecheck, lint, 88 files / 287 tests, build and Electron smoke; 3 existing opt-in skips. Final regression `regression-2026-09-12T23-10-02.973Z` PASS, 12/12 across EV1–EV11, including EV4 Inspector and Connections without recertifying EV4 performance.
- All EV11 attempts remain preserved with their original classifications, including the two early performance FAILs, two acceptance FAILs and one full regression FAIL. None was deleted, replaced or promoted.
- Fresh closure verification found one lint defect in the newly added integrity generator, recorded it, added the missing `node:process` import and then passed typecheck, lint, 88 files / 287 tests, build and Electron smoke. No functional product file changed. Evidence: `closure-verification-2026-09-12T23-31-52.466Z`.
- Source/operational parity PASS across 314 scoped files: 0 missing, 0 extra, 0 SHA-256 mismatches; aggregate `75c5daa62ce4c686146b0b613d5e49cb568b80f9617ce1b5873438c112c5545c`. EV11 evidence: 261 files; aggregate `6e4cda9e8917a1ee67899eb758aab6bcb142f2cca2530bb25e27d0e5f9c75ea6`.
- Report: `docs/evolution/EV_GATE11_REPORT.md`; integrity: `docs/evolution/EV_GATE11_INTEGRITY.json`; audits: `docs/evidence/ev11/audits-2026-09-12T19-37-00-03-00/`.
- **Formal EV11 decision: PASS. Stop before EV12; EV12 was not started.**
- Preserved without reinterpretation: EV1–EV3 PASS; EV5–EV11 PASS; EV4 FAIL / PENDING CERTIFICATION; `EV4-PERF-001` OPEN; `EV4-SEQUENCE-WAIVER-001` ACTIVE; EV3 historical `19.62 fps` unexplained/`UNPROVEN`; EV4 `6.38 / 51.21 fps` INVALID MEASUREMENTS; EV14 final-code EV4 Performance Contract plus integral valid multi-run 320 nodes / 640 connections and closure of both EV4 debts; original Gate 10 PARTIAL.

## EV-GATE 10 — Notifications — PASS (2026-09-11)

- Implemented one local NotificationService subscribed noncritically to the provider-neutral Event Bus, with compact SQLite projection, idempotent source fingerprints, five-minute grouping, explicit severity, Center/read state, bounded toasts, real Electron native delivery, global/project settings, app DND and safe Project→Session→Node→Run/Event deep links.
- Events remain authoritative. Notification cannot mutate Run/Profile/Checklist/Session/Handoff/Permission/Activity truth. `RUN_OUTPUT` produced zero records in the 800-event anti-storm segment. Conversation response remains unavailable rather than inferred; Permission action is Open only.
- Final acceptance `acceptance-2026-09-11T22-08-55.847Z` PASS: background delivery retained minimized state with native capability true; Center, toast, grouping, severity, exact Note/Run navigation, reads, project override/Use Global, restart and three themes/densities/narrow layout passed with zero page errors.
- Final performance `EV10-NOTIFICATIONS-PERF-V1-2026-09-11T22:09:50.927Z` PASS: 1,000 events 741.35 ms, p95 4.09 ms, 200 waiting sources→one record/one presentation, Center 78.10 ms, max frame 16.70 ms, zero Canvas renders, valid window. Frozen EV9 log remains 487.10/500 ms.
- Spec Audit PASS; Engineering Re-Audit PASS; UX Re-Audit PASS. Mandatory toast/Center competition, Settings evidence and checkbox inheritance findings are resolved. Windows test-runner contention was reproduced with four workers and resolved with two without changing tests, timeouts or workloads.
- Final quality `quality-2026-09-11T22-20-22.162Z` PASS: typecheck, lint, 86 files / 274 tests, build and Electron smoke; 3 existing opt-in skips. Final regression `regression-2026-09-11T22-23-38.535Z` PASS across EV1–EV10.
- Source/operational parity PASS across 299 scoped files: 0 missing, 0 extra, 0 SHA-256 mismatches; aggregate `32293af4b14bb8f82561897619a0f783069cb25e75829b8482f5f8465943ff82`. EV10 evidence: 139 files; aggregate `e16b5aa5453377c8007fa8cad30adcf50b8736020fbfc54a34dffb952ec03659`.
- All EV10 FAIL attempts remain preserved: two selector defects, three deliberately red UX oracles, one harness lint declaration and one four-worker suite contention attempt. None was deleted or promoted.
- Report: `docs/evolution/EV_GATE10_REPORT.md`; integrity: `docs/evolution/EV_GATE10_INTEGRITY.json`; audits: `docs/evidence/ev10/audits-2026-09-11/`.
- **Formal EV10 decision: PASS. Stop before EV11.**
- Preserved without reinterpretation: EV1–EV3 PASS; EV4 FAIL / PENDING CERTIFICATION; `EV4-PERF-001` OPEN; `EV4-SEQUENCE-WAIVER-001` ACTIVE; EV5–EV9 PASS; EV3 historical `19.62 fps` unexplained/`UNPROVEN`; EV4 `6.38 / 51.21 fps` INVALID MEASUREMENTS; EV14 final-code EV4 Performance Contract plus integral valid multi-run 320/640 and closure of both EV4 debts; original Gate 10 PARTIAL.

## EV8 retrospective reconciliation final closure — 2026-09-11

- EV8 was formally REOPENED and EV9 was subsequently reopened because `EV8-RECON-004` proved a semantic integration gap. Neither prior report nor historical evidence was deleted or reclassified.
- Findings closed: `EV8-RECON-001` INFORMATIONAL / NO DEFECT; `EV8-RECON-002` MAJOR default-Profile invariant RESOLVED; `EV8-RECON-003` MAJOR orphan RunResult gap RESOLVED; `EV8-RECON-004` MAJOR EV8→EV9 projection gap RESOLVED; `EV8-RECON-005` MINOR timeout normalization RESOLVED; `EV8-RECON-006` MAJOR composite log performance margin RESOLVED.
- Current implementation proof PASS: normalized four-adapter capabilities/availability and isolated flags; versioned Profile CRUD/default; immutable Run configuration after Profile edit/delete; deterministic executable Markdown identity/state/manual/on-success/BLOCKED/last-item behavior; provider-neutral events; capability/policy permission intersection; restart ORPHANED/INTERRUPTED/BLOCKED truth with one idempotent interrupted RunResult and no respawn.
- EV8→EV9 integration PASS: bounded recent Run/config/result/checklist/Note lineage in Environment, Run associations in Background Processes, safe Note navigation from Run/Handoff/checklist Activity, and exact lifecycle/executor/duration aggregates in Usage. No provider billing or quality inference was added.
- Test-driven evidence: initial 12 files / 38 tests PASS did not detect the gaps; new red oracles failed as expected; focused 5 files / 20 tests PASS after correction; consolidated directed 14 files / 42 tests PASS; integrated real ShellAdapter success/failure/restart 2/2 PASS.
- Final quality `quality-2026-09-11T16-42-00.984Z` PASS: typecheck, lint, 80 files / 258 active tests, build and Electron smoke; 3 existing opt-in skips.
- Native evidence preserves two harness-oracle FAIL attempts (`16-14-12.376Z`, `16-15-09.978Z`) and two subsequent PASS attempts (`16-16-55.599Z`, post-fix `16-34-11.669Z`). Original-resolution Overview, Processes/log and Usage captures PASS visual review with zero page errors.
- Performance evidence preserves valid pre-fix failures: `benchmark-2026-09-11T16-18-23.497Z` log 529.9 ms and the single pre-registered confirmation `benchmark-2026-09-11T16-28-22.359Z` log 578.5 ms. Warm 24-process/1,000-activity snapshots measured 11.6–19.5 ms; existing historical profiler evidence also showed composite Playwright timing variance. `EV8-RECON-006` then removed avoidable process-card reflow while the bounded log is open.
- Final post-fix benchmark `benchmark-2026-09-11T16-35-34.629Z` PASS with 6/6 Window-valid segments and frozen thresholds/workload: overview 259.7 ms; processes 132.0 ms; activity 254.3 ms; usage 145.1 ms; log 487.1 ms; reopen 208.2 ms; zero Canvas renders added; no experimental flags. Current performance regression: NO, issue resolved.
- Read-only retrospective Spec Audit PASS, Engineering Audit PASS and UX Audit PASS. Final regression `regression-2026-09-11T16-45-43.451Z` PASS across EV1–EV9.
- Source/operational parity PASS across 288 scoped implementation/configuration files: 0 missing, 0 extra, 0 SHA-256 mismatches; aggregate `eb6a14783a3f15ceb19080cf6f07e41607b66021c71a57ac0890ab07f3ce056a`. Documentation, evidence, dependencies and generated builds are recorded separately. Current reconciliation evidence: 128 files. Integrity manifest: `docs/evolution/EV_GATE8_RECONCILIATION_INTEGRITY.json`.
- **Formal current decisions: EV8 PASS; EV9 PASS. EV10 authorization YES, but EV10 was not started.** Reconciliation report: `docs/evolution/EV_GATE8_RECONCILIATION_REPORT.md`; evidence: `docs/evidence/ev8/reconciliation-2026-09-11T14-48-46.830Z/`.
- Preserved without reinterpretation: EV1–EV3 and EV5–EV7 PASS; EV4 FAIL / PENDING CERTIFICATION; `EV4-PERF-001` OPEN; `EV4-SEQUENCE-WAIVER-001` ACTIVE; EV3 historical 19.62 fps unexplained/`UNPROVEN`; EV4 6.38/51.21 fps INVALID MEASUREMENTS; EV14 final-code EV4 Performance Contract plus integral valid multi-run 320/640 and closure of both EV4 debts; original Gate 10 PARTIAL.

## EV8 retrospective reconciliation opened — 2026-09-11

- Human direction formally reopened EV8 for evidence-led verification of its recorded PASS and of the EV8→EV9 integration. The prior EV8 report, integrity manifest, evidence, audits, findings and re-audits remain preserved unchanged as historical evidence.
- Reconciliation authority is the frozen MASTER, approved post-MASTER Evolution Spec, EV0 matrix, prior frozen contracts and the current implementation. The label `EV8 PASS` is not accepted as proof by itself.
- Required proof covers adapter capability truth, provider encapsulation, supported flags, Execution Profile lifecycle and immutable Run snapshot, deterministic Executable Note parsing/state/progression/restart behavior, provider-neutral events, permission intersection and the deterministic EV7→EV8→EV9 lineage through Handoff, Run, RunResult, Activity, Background Processes and Usage.
- Any finding uses `EV8-RECON-xxx` with explicit severity. Mandatory defects are corrected before restoring EV8 PASS. EV9 is reopened only if its semantics depend on incorrect EV8 behavior.
- This checkpoint adds no Notifications or EV10+ scope, does not alter historical thresholds/evidence, does not attempt EV4 certification and does not close original Gate 10.
- Evidence root: `docs/evidence/ev8/reconciliation-2026-09-11T14-48-46.830Z/`. Formal reconciliation report: `docs/evolution/EV_GATE8_RECONCILIATION_REPORT.md`.

## EV9 final closure — 2026-09-11

- Implemented truthful project Environment/Project Info, Nodus-owned Background Processes/actions, SQL-bounded/filterable durable Activity with safe Canvas deep links, and project-filtered deterministic Usage. No Nodus Flow, Notifications, Quick Look/Layouts, Permission Center/Recovery/Export, GitHub integration, packaging or EV10+ work was added.
- Security/lifecycle boundaries PASS: Environment IPC accepts validated project/session identities rather than PIDs/paths; actions revalidate ownership/state; terminal logs stay within the managed realpath root, return a 64 KiB tail, preserve byte/truncation evidence and strip VT controls only for display; restart records actual Terminal orphan/Browser stop recovery exactly once without respawn.
- Final quality `quality-2026-09-11T06-41-56.627Z` PASS: typecheck, lint, 78 files / 253 active tests, build and Electron smoke; 3 existing opt-in skips. Final native `native-2026-09-11T06-43-52.106Z` PASS with zero page errors.
- Final deterministic series `EV9-ENVIRONMENT-PERF-V1-2026-09-11T06:40:16.218Z` PASS with 6/6 Window-valid segments: Overview 162.8 ms; Processes 119.9 ms; Activity 215.2 ms; Usage 121.6 ms; Log 449.7 ms; Reopen 203.5 ms. Maximum frame 50.0 ms, zero Canvas renders, invalid segments 0, failures 0, no experimental flags or threshold/workload change. **PERFORMANCE REGRESSION: NO.**
- Spec finding `EV9-SPEC-001`, Engineering findings `EV9-ENG-001..004` and UX findings `EV9-UX-001..002` are RESOLVED; all three final re-audits PASS. Corrections bounded Activity in SQL, recorded restart transitions, removed raw ANSI presentation, batched the Activity DOM, replaced deep-link N+1 queries with project indices and stabilized current-project Usage scope/oracle.
- Final regression `regression-2026-09-11T06-44-24.242Z` PASS across EV1–EV9. Earlier quality/native/benchmark/regression failures and invalid attempts remain preserved with their original files and classifications; none was deleted or promoted.
- Source/operational parity PASS: 283 files, 0 missing, 0 extra, 0 mismatches. EV9 evidence manifest: 389 files. Report: `docs/evolution/EV_GATE9_REPORT.md`; integrity: `docs/evolution/EV_GATE9_INTEGRITY.json`; audits: `docs/evidence/ev9/audits-2026-09-11/`.
- **Formal EV9 decision: PASS.** Stop before EV10.
- Preserved without reinterpretation: EV1–EV3 PASS; EV4 FAIL / PENDING CERTIFICATION; `EV4-PERF-001` OPEN; `EV4-SEQUENCE-WAIVER-001` ACTIVE; EV5–EV8 PASS; EV3 historical 19.62 fps unexplained/`UNPROVEN`; EV4 6.38/51.21 fps INVALID MEASUREMENTS; EV14 final-code complete EV4 Performance Contract plus integral valid multi-run 320/640 and closure of both EV4 debts; original Gate 10 PARTIAL.

## EV9 entry and preregistration — 2026-09-10

- The post-EV8 stop was honored. The subsequent explicit continuation starts EV9 as an independent gate; EV8 remains frozen PASS.
- EV9 is limited to truthful project Environment/Project Info, Nodus-owned Background Processes, concise durable project Activity and real local Usage. It adds no Flow, Notifications, Layouts, Quick Look, broad Permissions/Recovery/Export, GitHub integration or packaging.
- Ownership, trust, action, bounded-log and lifecycle boundaries plus requirements mapping R22/R25/R45/R46 are frozen in `docs/evolution/EV_GATE9_PLAN.md` before production edits.
- Pre-registered `EV9-ENVIRONMENT-PERF-V1` uses 3 projects, 120 changed-path fixture records, 4 adapters, 40 profiles, 24 managed-session records and 1,000 Activity entries in six fixed segments under Window Validity Contract V2. It requires zero added Canvas-wide renders and has no retries, replacements or experimental flags.
- Preserve without reinterpretation: EV1–EV3 and EV5–EV8 PASS; EV4 FAIL / PENDING CERTIFICATION; `EV4-PERF-001` OPEN; `EV4-SEQUENCE-WAIVER-001` ACTIVE; EV3 historical 19.62 fps unexplained/`UNPROVEN`; EV4 6.38/51.21 INVALID; EV14 final-code EV4 certification and integral multi-run 320/640 debt; original Gate 10 PARTIAL.
- EV9 requires its own deterministic gate before Spec/Engineering/UX audits, mandatory finding correction, re-audits, full regression, report, evidence and integrity/parity closure.

## EV8 final closure — 2026-09-10

- Implemented four normalized Execution Adapters (Shell, Codex, Claude Code, Gemini CLI), project-scoped versioned Execution Profiles, immutable per-Run configuration, deterministic executable Markdown checklist state, explicit manual/on-success progression, provider-neutral lifecycle events and persistent Run/Handoff lineage. No Task/Workflow/Checklist/Planner node and no EV9 work were added.
- EV7 context cannot be bypassed: Run first creates a scoped, expiring, single-use item Handoff Preview containing the exact instruction, selected Sources, Context Manifest/provenance, metrics and recursively frozen Profile snapshot. Explicit confirmation is required; missing/stale Note/Profile/config previews fail before state transition, Handoff, session or adapter invocation.
- Final quality `quality-2026-09-11T00-49-11.824Z` PASS: typecheck, lint, 76 files / 243 active tests, build and Electron smoke; 3 existing external opt-in skips. Final native `native-2026-09-11T00-50-42.590Z` PASS, including rendered preview/confirmation, real Shell Run, immutable Run/Handoff, Skip and restart restore.
- Final preregistered benchmark `EV8-EXECUTION-PERF-V1-2026-09-11T00:51:25.388Z` PASS with 6/6 Window-valid segments: capabilities 4.70 ms; profiles 9.60 ms; parse/reconcile 126.40 ms; context preview 177.00 ms; Shell preview+run 663.40 ms; history 133.50 ms. Maximum frame 33.50 ms; zero Canvas renders added; invalid segments 0; performance failures 0; no flags, retry, replacement, workload or threshold change. **PERFORMANCE REGRESSION: NO.**
- Spec findings `EV8-SPEC-001..002`, Engineering findings `EV8-ENG-001..004` and UX finding `EV8-UX-001` are RESOLVED; all three final re-audits PASS. Final directed preview/state/IPC suite: 9/9 PASS.
- Final regression `regression-2026-09-11T00-58-13.798Z` PASS for EV1, EV2, EV3, EV4 Inspector, EV4 Connections/Handoff, EV5, EV6 and EV7; EV8 is covered by its final native acceptance and directed suite. The prior `00-53-17.698Z` FAIL remains preserved: an EV6 harness race queried Add image before asynchronous document loading; its failure capture showed the product control present afterward. Condition-based waiting passed in a focused EV6 reproduction and in the complete rerun. No EV6 product code or frozen requirement changed.
- All earlier EV8 attempts remain preserved with their original classifications, including two benchmark `HARNESS_OR_PRODUCT_FAILURE` records, six native FAIL records and one native directory without a result. No invalid or failed attempt was reclassified or discarded.
- Source/operational parity PASS: 269 files, 0 missing, 0 extra, 0 mismatches. EV8 evidence manifest: 338 files. Formal report: `docs/evolution/EV_GATE8_REPORT.md`; integrity: `docs/evolution/EV_GATE8_INTEGRITY.json`; audits: `docs/evidence/ev8/audits-2026-09-10/`.
- **Formal EV8 decision: PASS.** Stop before EV9.
- Preserved without reinterpretation: EV1–EV3 PASS; EV4 FAIL / PENDING CERTIFICATION; `EV4-PERF-001` OPEN; `EV4-SEQUENCE-WAIVER-001` ACTIVE; EV5–EV7 PASS; EV3 historical 19.62 fps unexplained with causality `UNPROVEN`; EV4 6.38/51.21 fps INVALID MEASUREMENTS; EV14 complete final-code EV4 Performance Contract plus integral valid multi-run 320 nodes / 640 connections and closure of both EV4 debts; original Gate 10 PARTIAL.

## EV8 entry and preregistration — 2026-09-10

- Human review approved and froze EV7 as PASS and explicitly authorized EV8. EV7 implementation, audits and evidence remain unchanged.
- EV8 is limited to normalized adapter capabilities, explicit versioned Execution Profiles, immutable per-Run execution configuration and deterministic execution of human-written Markdown checklist items. It adds no Task/Workflow/Checklist/Planner node and no AI planning or success inference.
- CLI capability evidence and the architecture/state/permission boundaries are frozen in `docs/evolution/EV_GATE8_PLAN.md` before production edits. Provider-specific arguments remain inside adapters; Core receives normalized capabilities.
- Pre-registered `EV8-EXECUTION-PERF-V1` uses 4 adapters, 40 profiles, 160 checklist items in 400 Markdown lines, 48 EV7 Sources with at least 1 MiB and one artifact-backed snapshot, one deterministic Shell Run and six fixed segments under Window Validity Contract V2.
- Preserved without reinterpretation: EV1–EV3 PASS; EV4 FAIL / PENDING CERTIFICATION; `EV4-PERF-001` OPEN; `EV4-SEQUENCE-WAIVER-001` ACTIVE; EV5–EV7 PASS; EV3 historical 19.62 fps unexplained/`UNPROVEN`; EV4 6.38/51.21 INVALID; EV14 final-code EV4 certification and integral multi-run 320/640 debt; original Gate 10 PARTIAL.
- EV8 requires its own deterministic gate, Spec Audit, Engineering Audit, UX Audit, mandatory fixes, targeted re-audits and final EV1–EV7 regression. Stop after EV8; do not start EV9.

## EV7 final closure — 2026-09-10

- Implemented 13 first-class Source types with stable identity, deterministic type/origin provenance, explicit project-scoped selection and removal, contextual Inspector/Handoff UI, Canvas/Handoff drag semantics and no automatic dispatch.
- Context compilation is explicit and deterministic. Immutable Context Manifest V1 records source identity/type/origin/reference, capture time, exact bytes, estimated tokens, SHA-256, selected range, Git revision, inclusion reason, trust/reference mode and artifact location. Historical Handoffs reopen exact captured bytes after origin change, rename, deletion or restart.
- Security/storage boundaries PASS: normalized project-relative paths, `realpath` containment, junction/symlink escape rejection, UTF-8/corruption detection, HTTP(S) URLs without credentials, untrusted web/external data marked non-executable, JSON-only metadata capped at 64 KiB, conservative content/metadata redaction, 2 MB per File Source and 10 MB compiled-context limits, disk-backed large payloads/snapshots with hash verification and explicit artifact lifecycle.
- Final quality `quality-2026-09-10T17-15-27.250Z` PASS: typecheck, lint, 69 files / 222 active tests, build and Electron smoke; 3 existing external opt-in skips.
- Final native `native-2026-09-10T13-53-42.159Z` PASS: add/select/remove/inspect/open, stable drag to Canvas/Handoff, range capture, provenance/trust/metrics, Edit/Cancel/local confirmation, restart, missing live origin and exact historical reopen. `historical-exact.png` was visually reviewed at original resolution.
- Final preregistered benchmark `EV7-CONTEXT-PERF-V1-2026-09-10T16:58:25.115Z` PASS with 5/5 Window-valid segments: list 346.00 ms; compile 210.90 ms; edit 385.70 ms; confirm 748.10 ms; history 315.30 ms. Maximum frame 116.90 ms and maximum Canvas renders added 1 satisfy the frozen limits. Invalid segments: 0; performance failures: 0; no retry, replacement, experimental flag, workload or threshold change. **PERFORMANCE REGRESSION: NO.**
- Spec findings `EV7-SPEC-001..002`, Engineering findings `EV7-ENG-001..003` and UX findings `EV7-UX-001..002` are RESOLVED; Spec, Engineering and UX re-audits PASS. Focused correction suite: 13/13 PASS.
- Final regression `regression-2026-09-10T17-09-31.455Z` PASS for EV1, EV2, EV3, EV4 Inspector, EV4 Connections/Handoff, EV5 and EV6. Earlier regression attempts `17-01-46.603Z` and `17-05-50.023Z` remain preserved as harness failures; the fixes only align current `estimatedTokens` wording and await persisted resize/undo state.
- All earlier EV7 quality/native/benchmark/regression attempts retain their original classifications. Formal report: `docs/evolution/EV_GATE7_REPORT.md`; integrity: `docs/evolution/EV_GATE7_INTEGRITY.json`; audits: `docs/evidence/ev7/audits-2026-09-10/`.
- **Formal EV7 decision: PASS.** Stop before EV8.
- Preserved without reinterpretation: EV1–EV3 PASS; EV4 FAIL / PENDING CERTIFICATION; `EV4-PERF-001` OPEN; `EV4-SEQUENCE-WAIVER-001` ACTIVE; EV5–EV6 PASS; EV3 historical 19.62 fps unexplained with causality `UNPROVEN`; EV4 6.38/51.21 fps INVALID MEASUREMENTS; EV14 final-code EV4 Performance Contract and integral multi-run 320 nodes / 640 connections remain mandatory; original Gate 10 PARTIAL.

## EV7 entry and preregistration — 2026-09-10

- Human review approved EV6 as PASS and explicitly authorized EV7. EV6 is frozen; its implementation, audits and evidence remain unchanged.
- EV7 is limited to first-class deterministic Sources, compiled Context, immutable Context Manifest/provenance, truthful Handoff Preview/Edit Context and contextual Source interactions. It contains no LLM, embeddings, RAG, semantic selection/search, summarizer, relevance scorer or AI router.
- The thirteen approved Source types, filesystem/trust boundaries, disk-backed large-snapshot rule and historical byte-integrity rules are frozen in `docs/evolution/EV_GATE7_PLAN.md` before implementation.
- Pre-registered workload `EV7-CONTEXT-PERF-V1`: 48 Sources, at least 1 MiB of file content, one artifact-backed large item, and five fixed segments (`list`, `compile`, `edit`, `confirm`, `history`) with frozen thresholds and Window Validity Contract V2.
- Preserved without reinterpretation: EV1–EV3 PASS; EV4 FAIL / PENDING CERTIFICATION; `EV4-PERF-001` OPEN; `EV4-SEQUENCE-WAIVER-001` ACTIVE; EV5–EV6 PASS; EV3 historical 19.62 fps unexplained/`UNPROVEN`; EV4 6.38/51.21 INVALID; EV14 final-code EV4 certification and integral multi-run 320/640 debt; original Gate 10 PARTIAL.
- EV7 requires its own deterministic gate, Spec Audit, Engineering Audit, UX Audit, mandatory fixes and final regression. Stop after EV7; do not start EV8.

## EV6 final closure — 2026-09-10

- Implemented the structured Diagram whiteboard with approved shapes, text, freehand, frames/groups, safe image artifacts, documentary line/arrow relationships, direct editing, multiselect, move/resize/rotate, align/distribute, layer order, duplicate/delete, local undo/redo, zoom/pan, explicit save and focus-safe Escape return.
- V2 schema/migration/export PASS: stable structured geometry/style/order/parents, deterministic legacy normalization and `NODUS_DIAGRAM_V2`, with immutable historical Handoff bytes. Diagram relationships remain separate from operational Connections and never dispatch/execute.
- Final quality `quality-2026-09-10T03-43-39.065Z` PASS: typecheck, lint, 66 files / 210 tests, build and Electron smoke; 3 existing external opt-in skips.
- Final native `native-2026-09-10T03-45-29.950Z` PASS: all required tools/interactions, compact/expanded Relationship terminology, safe image, persistence/export, unchanged operational Connection count, real Light/Graphite/True Black themes, Escape and Electron restart.
- Final preregistered benchmark `EV6-DIAGRAM-PERF-V1-2026-09-10T03:46:21.917Z` PASS with 6/6 valid segments: open 112.57 ms; pan 58.08 fps / p95 16.80 ms; zoom 51.86 / 32.30 ms; move 57.74 / 16.80 ms; freehand 58.28 / 16.80 ms; save 71.30 ms. No experimental flags, automatic retry, replacement, workload or threshold change. **PERFORMANCE REGRESSION: NO.**
- Spec findings `EV6-SPEC-001..002`, Engineering findings `EV6-ENG-001..003`, and UX findings `EV6-UX-001..003` are RESOLVED; all three re-audits PASS. The post-audit rendering correction triggered and passed a complete new benchmark.
- Final EV1–EV5 regression `regression-2026-09-10T03-47-56.868Z` PASS. Source/operational parity PASS: 241 files, 0 missing, 0 mismatches. All EV6 failed/invalid/valid attempts remain preserved; evidence manifest: 166 files.
- **Formal EV6 decision: PASS.** Report: `docs/evolution/EV_GATE6_REPORT.md`; integrity: `docs/evolution/EV_GATE6_INTEGRITY.json`; audits: `docs/evidence/ev6/audits-2026-09-10/`. Stop before EV7.
- Preserved without reinterpretation: EV1–EV3 PASS; EV5 PASS; EV4 FAIL / PENDING CERTIFICATION; `EV4-PERF-001` OPEN; `EV4-SEQUENCE-WAIVER-001` ACTIVE; EV3 historical 19.62 fps unexplained/`UNPROVEN`; EV4 6.38/51.21 INVALID; EV14 final-code EV4 certification and multi-run 320/640 debt; original Gate 10 PARTIAL.

## EV6 entry and preregistration — 2026-09-09

- Human review approved EV5 as PASS and explicitly authorized EV6. EV5 is frozen; its implementation, audit and evidence artifacts remain unchanged.
- EV6 is limited to a real structured Diagram whiteboard. Internal Diagram relationships remain documentary data in separate domain/persistence types and never acquire operational Connection, Handoff, execution, process or permission semantics.
- The format will be versioned/migratable, image bytes will live in safe artifacts rather than SQLite, and `DIAGRAM_EXPORT` will remain deterministic while immutable Handoff snapshots retain their original bytes.
- Pre-registered workload `EV6-DIAGRAM-PERF-V1`: 96 elements (44 shapes, 16 text, 8 frames, 24 freehand with 24 points each, 4 image assets), 160 internal relationships and six fixed segments (`open`, `pan`, `zoom`, `move`, `freehand`, `save`). Thresholds and validity rules are frozen in `docs/evolution/EV_GATE6_PLAN.md` before implementation or measurement.
- Preserved without reinterpretation: EV1–EV3 PASS; EV4 FAIL / PENDING CERTIFICATION; `EV4-PERF-001` OPEN; `EV4-SEQUENCE-WAIVER-001` ACTIVE; EV5 PASS; EV3 historical 19.62 fps `UNPROVEN`; EV4 6.38/51.21 INVALID; EV14 final-code 320/640 multi-run debt; original Gate 10 PARTIAL.
- EV6 requires its own deterministic gate, Spec Audit, Engineering Audit, UX Audit, mandatory fixes and final regression. Stop after EV6; do not start EV7.

## EV5 final closure — 2026-09-09

- EV5 ran independently under `EV4-SEQUENCE-WAIVER-001`; the waiver remains ACTIVE and does not alter EV4's FAIL/PENDING status or provide EV4 performance certification.
- Implemented six structure-identifiable node systems with exact approved tabs: real xterm/node-pty Terminal, controlled explicit Conversation capture, persisted Note/Files/Diagram views, and actual untrusted Browser observation in isolated chrome. Diagram authoring remains deferred to EV6.
- Final quality `quality-2026-09-09T20-54-01.954Z` PASS: typecheck, lint, 65 files / 202 tests, build and Electron smoke; 3 existing opt-in skips.
- Final native acceptance `native-2026-09-09T20-57-33.418Z` PASS: exact node structures/tabs, persisted data, atomic Conversation Handoff/Connection linkage without dispatch, isolated Browser truth and real PTY input/output/resize/interrupt/terminate/unmount lifecycle.
- Spec Audit/Recheck PASS. Engineering findings `EV5-ENG-001..004` RESOLVED and final Re-Audit PASS. UX findings `EV5-UX-001..002` RESOLVED and Re-Audit PASS. All read-only audit records are under `docs/evidence/ev5/audits-2026-09-09/`.
- Final benchmark `benchmark-2026-09-09T21-06-29.302Z` PASS with 9/9 valid segments and no experimental flags: normal 59.39 fps, reference 59.43 fps, stress 320/640 38.14 fps; **PERFORMANCE REGRESSION: NO**.
- Pre-measurement harness failure `benchmark-2026-09-09T21-02-53.295Z` remains preserved with zero evaluated results. Its objective Win32 title-control-character serialization defect was fixed and proven separately; workload and thresholds were unchanged.
- Final regression PASS: EV1 `20-58-23`, EV2 `20-59-17`, EV3 interactions `21-00-12`, EV3 runtime `21-00-47`, EV4 Inspector `21-01-37`, EV4 Connections/Handoff `21-02-12`. Source/operational parity PASS: 230 files, 0 missing, 0 mismatches.
- **Formal EV5 decision: PASS.** EV6 was not started. Full report: `docs/evolution/EV_GATE5_REPORT.md`; integrity: `docs/evolution/EV_GATE5_INTEGRITY.json`.
- Preserved without reinterpretation: EV1–EV3 PASS; EV3 historical 19.62 fps unexplained/`UNPROVEN`; EV4 invalid 6.38/51.21 measurements; EV4 valid 58.93/60.00/46.16 evidence; EV14 multi-run 320/640 debt and mandatory closure of `EV4-PERF-001` plus `EV4-SEQUENCE-WAIVER-001`; original Gate 10 PARTIAL.

## EV4 controlled sequence waiver — 2026-09-09

- Human decision: `EV4-SEQUENCE-WAIVER-001` is **ACTIVE**.
- Reason: `External validation environment prevents reproducible post-fix performance certification; no product performance regression has been demonstrated.`
- The waiver authorizes only the start of EV5. It does not make EV4 PASS, provide performance evidence, replace the pending deterministic gate, alter thresholds, reclassify invalid benchmarks, discard prior attempts or waive any other EV4 requirement.
- `EV4-PERF-001` remains OPEN. EV4 remains **FAIL / PENDING CERTIFICATION**. The pre-audit 18/18 valid series, later valid stress runs, all invalid attempts and measurements, audits, fixes, regression and integrity/parity evidence retain their existing classifications.
- Before EV14/final product PASS, the final code must repeat the complete EV4 Performance Contract, run a multiple series at 320 nodes / 640 connections, use the Window Validity Contract, produce an integral valid series, and close both `EV4-PERF-001` and `EV4-SEQUENCE-WAIVER-001`. Any valid result below a frozen threshold blocks final product PASS.
- EV5 remains an independent gate and receives no inherited PASS from this waiver. EV6 is not authorized in this continuation.

## EV4 dedicated validation attempt — 2026-09-09

- Series `ev4-dedicated-series-2026-09-09T06-43-25.525Z` was sealed before execution with exact order `full-1`, `stress-1..3`, fixed workloads/thresholds, no flags, retries, replacements or `stress-4`; source/operational parity was 217/0 and frozen harness/contract hashes matched.
- Targeted Engineering Re-Audit PASS. `EV4-ENG-001` and `EV4-ENG-002` are RESOLVED; no architectural or covered UX regression was found. Spec Audit and UX Audit remain PASS.
- Fresh regression PASS: typecheck, lint, 61 files / 195 tests, build, Electron smoke, EV1, EV2, EV3 interactions/runtime, EV4 Inspector, Connections, immediate Handoff Preview, live `HANDOFF` projection and restart persistence.
- After graceful-close preparation repeatedly disrupted the active user interface, the effective run kept applications open and relied on the unchanged Window Validity Contract. The exact four-run series completed once. `stress-2` and `stress-3` were fully valid and above threshold. `stress-1` pan was invalid before measurement after ChatGPT `PID 16000 / HWND 196820` took foreground and Nodus became minimized. `full-1` had invalid reference segments and then an objective Playwright click-interception timeout, recorded as `RUN_OUTPUT_INVALID`.
- Series result: `BENCHMARK_INVALID`; valid runs `stress-2/3`, invalid `stress-1`, execution-failed/unexpected `full-1`, no performance-failed run. No Nodus performance regression was confirmed. No retry, replacement, harness change or further series occurred.
- **Final EV4 decision: FAIL — EXTERNAL VALIDATION ENVIRONMENT NOT RELIABLE. EV4-PERF-001 remains OPEN.** EV5 remains blocked and was not started. Full current report: `docs/evolution/EV_GATE4_DEDICATED_VALIDATION_REPORT.md`.
- Historical evidence remains unchanged: invalid 6.38/51.21 fps; valid 58.93/60.00/46.16; pre-audit 18/18 valid series; EV3 19.62 fps `UNPROVEN`; EV14 320/640; EV1–EV3 PASS; Gate 10 PARTIAL.

## EV4 controlled validation continuation — 2026-09-09

- Entry preregistration `ev4-controlled-series-2026-09-09T04-59-30.457Z` was sealed before execution. Its exact `full-1`, `stress-1..3` series passed with all four runs and all 18 segments valid; no retries, replacements, flags, workload or threshold changes. This opened the audit phase.
- Spec Audit PASS and UX Audit PASS found no mandatory issue. Engineering Audit found `EV4-ENG-001` and `EV4-ENG-002` MAJOR: confirmed Handoffs did not atomically update Connection lifecycle, and an Inspector-open Connection could remain absent from Handoff destinations. Audit files are under `docs/evidence/ev4/audits-2026-09-09-controlled-series/`.
- Both Engineering findings were corrected: Handoff + Connection linkage is transactional and rollback-tested; live edges receive authoritative `HANDOFF`/`lastHandoffId`; Inspector destinations derive from current edges. EV2 regression also exposed and fixed missing focus-visible styling for `<summary>`. Objective stale/ambiguous selectors were corrected only in the EV1/EV2 regression harnesses. The frozen performance harness and validity contract did not change.
- Final quality `quality-2026-09-09T05-48-36.887Z` PASS: typecheck, lint, 61 files / 195 tests, build and Electron smoke; 3 existing opt-in skips. EV1 `05-37-28.228Z`, EV2 `05-44-52.000Z`, EV3 interactions `05-45-29.628Z`, EV3 runtime `05-45-35.607Z`, EV4 Inspector `05-45-48.727Z` and EV4 Connections/findings `05-48-00.397Z` all PASS.
- Because the fixes changed Connection persistence/projection, `ev4-post-audit-series-2026-09-09T05-51-02.443Z` was separately preregistered before execution. `full-1` became `BENCHMARK_INVALID`: reference zoom lost foreground to ChatGPT during measurement; stress pan began invalid with Claude foreground. Both recorded `OS_FOREGROUND_MISMATCH` and `WINDOW_UNFOCUSED`; no invalid FPS is evaluated. `stress-1..3` were fully valid and passed at minimums 44.72/44.91/46.16 fps. No retry or replacement followed.
- **Final EV4 decision: FAIL — VALIDATION ENVIRONMENT UNSTABLE. EV4-PERF-001 remains OPEN.** Engineering re-audit did not run after the explicit invalid-series STOP. EV5 remains blocked and was not started. Full current report: `docs/evolution/EV_GATE4_CONTROLLED_VALIDATION_REPORT.md`.
- All earlier invalid attempts and 6.38/51.21 invalid measurements remain preserved. Prior valid stress-3 58.93/60.00/46.16 remains separate. EV3 19.62 remains an unexplained anomaly; foreground instability is only a possible historical confounder and causality is `UNPROVEN`. EV14 320/640 multi-run and original Gate 10 PARTIAL remain unchanged.

## Approved continuation — 2026-09-08

- User reviewed and approved EV3 as PASS. The final five complete runs satisfy the current Performance Contract. Historical **19.62 fps (19,62 fps)** remains an **unexplained anomaly**; neither the measurement nor its historical FAIL is removed or assigned a cause without evidence.
- Mandatory EV14 requirement: repeat the complete benchmark, including a multiple-run series of **320 nodes / 640 connections**, to detect recurrence of temporal variation. Preserve all attempts and compare their distribution with EV3; no experimental flags or changed thresholds. See `docs/evolution/EV_GATE14_APPROVED_REQUIREMENT.md`.
- EV4 and then EV5 authorized sequentially, with independent deterministic gates before Spec, Engineering and UX audits, findings corrected before PASS, separate evidence and ledger closure after each. EV4 FAIL blocks EV5. Original Gate 10 remains PARTIAL: GitHub integration, packaging and final polish.
- Pre-continuation report and ledger retained in `docs/evidence/ev4/preflight/`; historical dated STOP entries below describe their original scope and are superseded only by this explicit authorization.

## EV4 formal decision — 2026-09-09

- Implemented the centralized resizable/pinnable/focus-safe Inspector for six node types, connections and multi-selection; four connection creation paths; compatible highlighting and empty-canvas destination creation; Smooth/Straight/Step routing; persisted context eligibility; exact immutable Handoff Preview/confirmation with no implicit dispatch.
- Final quality `quality-2026-09-09T02-40-01.777Z` PASS: typecheck, lint, 60 files / 173 tests passed with 3 existing opt-in skips, production build and three Electron smoke attempts. Final Inspector `02-42-23.380Z`, Connections `02-42-45.348Z`, EV3 interactions `02-43-08.621Z` and runtime `02-43-32.246Z` all PASS.
- Final unflagged full benchmark `benchmark-2026-09-09T03-01-33.088Z` returned `INVALID_WINDOW_STATE`, exit 1. Normal minimum 59.38 fps and reference minimum 59.40 fps were valid. Stress Frame 39.72 fps was valid. Stress pan 6.38 fps and zoom 51.21 fps are invalid because the host minimized the native window during pan and BrowserWindow focus was absent afterward. These invalid values are preserved and are not attributed to product performance.
- Harness preparation, before/after visibility checks and recorded minimize recovery did not yield one complete valid run. Workload, durations, thresholds, product background throttling and experimental flags remained unchanged. All attempts, including failures and the scoped reference run, remain under `docs/evidence/ev4/performance/`; none substitutes for the required complete run.
- **Formal EV4 decision: FAIL. EV4-PERF-001 MAJOR remains OPEN.** Spec Audit, Engineering Audit and UX Audit are `NOT RUN` because deterministic checks must precede audits. EV5 was not started. Full report: `docs/evolution/EV_GATE4_REPORT.md`; integrity: `docs/evolution/EV_GATE4_INTEGRITY.json`.
- EV1–EV3 remain preserved. Historical **19.62 fps (19,62 fps)** remains an unexplained anomaly with no assigned cause. EV14 still mandates the complete benchmark and a multiple-run 320-node / 640-connection series. Original Gate 10 remains PARTIAL: GitHub integration, packaging and final polish.

## EV4 harness reliability continuation — 2026-09-09

- **EV4 remains FAIL; EV5 remains blocked.** No functional Nodus code changed. The 173 functional tests and prior Inspector/Connections/Handoff/EV3/runtime evidence remain valid.
- Controlled 320/640 reproduction `diagnostic-2026-09-09T03-53-29.906Z` invalidated during idle: Electron recorded move/minimize/blur while Win32 showed Chrome foreground. Capture, pan, zoom and frame were not active. A second diagnostic with recorded Win32 pre-phase recovery kept all five phases valid. Product search found no main-window minimize action; source/operational parity is now 217 files / 0 mismatches.
- Root cause: the active Windows desktop allowed external foreground/minimize transitions, while the prior harness accepted Electron/renderer-local focus without checking authoritative Win32 foreground. Later series evidence showed ChatGPT and Claude reclaiming foreground after recovery; the exact issuer of the minimize command is not asserted.
- Harness now permits one explicit recorded recovery before measurement, then observes Win32/Electron/renderer state without mid-measure recovery. Invalid intervals return `BENCHMARK_INVALID`, exit 2, reason codes and `fps:null`; raw observations remain separately preserved. Workload and thresholds are unchanged. Twenty contract tests are GREEN.
- Fresh quality `quality-2026-09-09T04-25-51.374Z` PASS: typecheck, lint, 61 files / 193 tests passed with 3 existing opt-in skips, build and Electron smoke. The total adds 20 harness-contract tests to the preserved 173 functional tests. Later harness-only skipped-action cleanup passed lint and its 20 focused tests.
- Pre-registered series `performance-series-2026-09-09T04-29-43.666Z` ran exactly `full-1` plus `stress-1..3`, no retry and no experimental flags. `full-1` and `stress-2` were `BENCHMARK_INVALID`; `stress-1` retained invalid-window evidence plus a now-fixed Undo-after-skipped-action timeout; `stress-3` was fully valid at 58.93/60.00/46.16 fps. No valid result missed a frozen threshold, so **PERFORMANCE REGRESSION CONFIRMED: NO**. The series still cannot satisfy the deterministic gate.
- Spec Audit, Engineering Audit and UX Audit remain `NOT RUN`. EV4 final status stays **FAIL / EV4-PERF-001 OPEN**. Detailed evidence: `docs/evolution/EV_GATE4_HARNESS_RELIABILITY.md`.
- Historical invalid 6.38/51.21 measurements remain invalid; EV3 19.62 remains an unexplained historical anomaly; EV14 320/640 multi-run, nine earlier EV4 performance directories, integrity evidence and original Gate 10 PARTIAL remain preserved.

## EV3 performance loop decision — 2026-09-08, 09:33 UTC

- **Current EV3 PASS** from the predeclared five complete independent production benchmarks, all normal/reference/stress workloads, no experimental flags or injected CSS, same source/build and unchanged budgets. Runs: `09-28-27.036Z`, `09-29-25.728Z`, `09-30-20.718Z`, `09-31-15.426Z`, `09-32-10.236Z` (all `benchmark-2026-09-08T...`). Five exits 0; no failed final run replaced. Stress pan 54.86/56.05/55.45/54.31/53.73 fps, median54.86/min53.73/max56.05. Reference minimum58.31, normal minimum59.08 fps.
- **No new optimization retained:** all203 pre-loop source/config/test/script files unchanged; new diagnostic harness/docs/evidence only. Shared edge cache had encouraging A/B samples but failed the complete production benchmark (stress22.28/referenceFrame20.18), and was reverted. Do not attribute the final series to that candidate or invent a causal environmental fix. Historical baseline19.62fps and its FAIL remain preserved.
- Corrected profiling:92 XYFlow updates/90transforms,0 node/edge reference changes,0 editor-store updates; custom nodes/edges/Frames/toolbar/Inspector did no sampled pan work. Native paint/composite/hit-testing is a supported bottleneck hypothesis; the exclusive cause of temporal variation remains unresolved. Invalid stale-fiber counts and the heavy-profile timing anomaly are explicitly excluded from timing conclusions.
- Final quality `quality-2026-09-08T09-23-38.227Z`: typecheck/lint/168tests+3existingopt-inskips/build/threeElectronSmoke PASS. Final interactions09:27:37, visual/restart09:27:47 and runtime09:28:07 PASS. Primary inspected final Light/Graphite/TrueBlack/narrow images. PTY1,659bytes and Usage06:28:15→06:28:21 leave render counters unchanged; lifecycle/Undo safe.
- Final renderer stress working set396.59–406.91MiB, private333.67–343.77MiB; cumulative scenario CPU12.72–13.28seconds (not pan-only CPU, no zero-CPU claim from an idle snapshot). No demonstrated CPU/memory saving.
- Full report: `docs/evolution/EV_GATE3_REPORT.md`; diagnosis and A/B: `docs/evolution/EV3_PERFORMANCE_FIX.md`; current integrity: `docs/evolution/EV3_PERFORMANCE_FIX_INTEGRITY.json`. Local five-run acceptance is not cross-device/long-duration certification; unexplained historical variability remains a limitation.
- **STOP after EV3. EV4 not started or implicitly authorized.** Original Gate10 remains PARTIAL. No commit/publication, credentials or user-process changes. Earlier ledger entries below retain their historical dates and verdicts.

## EV3 final verification decision — 2026-09-08

- Scope: closure only. Current source/specs read first; no product edits, EV4 work, commit or remote publication in this round. Historical entries below remain evidence of their original dates.
- Full sequential quality `quality-2026-09-08T04-15-56.330Z`: typecheck/lint/168 tests (57 files, 3 pre-existing external opt-in skips)/build/three Electron smoke attempts all PASS, exit 0. All 52 pre-EV3 test files retained; no previous tests removed in independent review.
- Final native interactions `interactions-2026-09-08T04-21-06.662Z`, visual/restart matrix `2026-09-08T04-21-23.271Z` and runtime `runtime-2026-09-08T04-21-52.677Z` PASS. Opened/inspected final Pure Light, Graphite and True Black images. Real PTY 1,666 bytes and two Usage timestamps leave Canvas/node/edge render counters unchanged. Keep/Stop/Cancel/Undo preserves lifecycle semantics.
- Final complete production benchmark `benchmark-2026-09-08T04-22-15.093Z`: **BELOW_TARGET, exit 1**, no experimental flags, all three scenarios complete. Pan/zoom/Frame fps: normal 58.54/60.00/60.00; reference 100/200 58.64/60.00/59.06; stress 320/640 **19.62**/39.79/38.85. Stress pan p95 83.20 ms. Required floor remains 30 fps. No page errors/structural failures. No retry substituted for the failed result.
- Independent read-only engineering review: no blocking code defect in reviewed boundaries; performance acceptance is a separate failed check. MASTER, Evolution, EV1/EV2 report/inventory hashes match pre-EV3 baseline; 203 source/config/test/script files match operational build copy. Historical evidence preserved. See `docs/evolution/EV_GATE3_INTEGRITY.json` and `docs/evolution/EV_GATE3_REPORT.md`.
- **Formal decision: EV3 FAIL; EV3-PERF-001 MAJOR remains OPEN.** Requested verification round is complete, gate acceptance is not. Stop before EV4. Original Gate 10 remains PARTIAL (GitHub integration, packaging, final polish). A future EV3 correction/validation round must retain this evidence and existing targets.

## Repository recovery checkpoint — 2026-09-07

- User authorized versioning the recovered project, publishing to `git@github.com:Gabrieldev707/Nodus.git` on `main`, and committing/publishing subsequent implementation increments. Remote read-only preflight succeeded and returned no existing refs. No historical commits existed locally; this is an initial recovery snapshot, not a retrospective sequence of passed gates.
- Source of truth: this repository. Operational build/test copy: `C:\Dev\Nodus`. Remaining source-only changes at recovery are the keyboard-accessible minimap and its App/CanvasSurface/CSS integration. They still require validation. Source specs, EV3 plan/brief and ledger are retained.
- Imported all 177 existing EV3 evidence files (synthetic fixtures only) from the operational copy. Evidence logs are explicitly versioned; dependencies, build outputs, environment files and runtime databases remain excluded. Filename/content screening found no credential files or recognizable credential values among publishable files.
- Last historical quality run `quality-2026-09-07T15-44-36.799Z` passed typecheck/lint/164 tests (3 live opt-in skips)/build/Electron smoke. It predates the minimap fix. Native capture `2026-09-07T15-48-34.223Z` failed keyboard reachability; a source correction exists but is not yet validated.
- Latest recovered benchmark `benchmark-2026-09-07T15-49-41.649Z` is BELOW_TARGET: normal pan/zoom/Frame 59.69/60.00/60.00 fps; reference 100/200 57.44/60.00/59.32; stress 320/640 12.97/34.11/35.26. EV3 remains IN PROGRESS; no performance PASS.
- Fresh typecheck attempted in the source checkout triggered pnpm dependency restoration and failed restricted registry access before typechecking. That attempt was stopped; validation will use the already provisioned operational copy. No source validation PASS is claimed.
- EV1 and EV2 remain frozen PASS. Original Gate 10 remains PARTIAL (GitHub integration, packaging, final polish); publishing this repository does not complete the app's GitHub integration.

## EV-GATE 3 — execution, 2026-09-06

### Recovery continuation — 2026-09-07

- Final full benchmark on the verified build, with no exploratory flags: `benchmark-2026-09-07T16-46-41.902Z`, BELOW_TARGET, exit1. Pan/zoom/Frame fps: normal59.54/60.00/59.46; reference100/20042.21/52.03/53.28; stress320/6407.11/20.67/27.41. All three scenarios ran; no page errors or structural assertion failures. Prior measurements remain preserved; uncontrolled between-run variation is not presented as an isolated causal regression. Functional fixes are complete and verified, but reference/stress performance blocks EV3 PASS. No EV4 work started.

- Resumed after permission availability changed. Corrective editor tests GREEN:7/7. Native selection/gesture test `interactions-2026-09-07T16-30-12.509Z` PASS. A further real Ctrl+S-during-drag regression exposed a superseded navigation debounce splitting later history (`interactions-2026-09-07T16-38-47.351Z`, RED); explicit flush now cancels its queued timer. This narrow EV2 boundary correction is justified by the native regression. `interactions-2026-09-07T16-40-40.886Z` PASS includes checkpoint/continued pointer movement/exact two-step Undo.
- Final functional quality `quality-2026-09-07T16-41-21.138Z`: typecheck/lint/tests/build/smoke all exit0;57 files/168 tests passed,3 pre-existing opt-in skips. JS462.43/144.04gzip kB, CSS53.53/9.28gzip kB. Source and operational product/config parity:202 files compared,0 mismatches.
- Final runtime `runtime-2026-09-07T16-45-19.748Z` PASS:1,677 synthetic PTY bytes with surface2→2 and unchanged node/edge counters; real Usage samples13:45:31→13:45:37 with identical counters. Keep/Cancel/Stop/Undo lifecycle retains identity and restores STOPPED without respawn. Final native visual/restart matrix `2026-09-07T16-45-41.466Z` PASS.
- Graphics diagnostics identified91 root-document repaints for91 pan transformations. A viewport compositing probe created330+ layers without reaching the target. GPU complete data after readiness confirms active AMD/ANGLE D3D11; early basic data was incomplete. Synthetic benchmark now records shown/focused/unminimized window state to identify native occlusion effects. No experimental optimization CSS was shipped. See `docs/evolution/EV_GATE3_PROGRESS.md` for the retained performance limit and next investigation.

- At the earlier interruption after checkpoint `134bd7b`, the following changes were local and uncommitted: App selection-rectangle shortcut ownership; gesture finalization before history/structural commands and explicit flush; continued pointer gestures after checkpoint; associated unit/native regressions; diagnostic-only LayerTree instrumentation. Their subsequent validation is recorded above.
- RED was observed before fixes: focused unit test restored `created-during-session` after Undo/release; native modified-arrow test changed selected nodes by5px outside history. Product fixes now exist in the source checkout, but GREEN has not run. The new unit cases also cover first-drag Undo, checkpoint then continued drag, and commands/settings during gestures.
- Validation dispatch was rejected by automatic approval review because its account usage limit was exhausted (reported availability: 6:04 PM). The rejected command would have copied five explicit files to the operational checkout, run focused tests, built desktop and run isolated native interactions. It did not execute. No alternate route around that rejection was attempted. Source script syntax and `git diff --check` were checked locally; these do not establish runtime correctness.
- Resume instruction recorded at that interruption: synchronize/validate, collect opt-in layer diagnostics, investigate measured pan cost, rerun checks and commit/push the resulting increment. Those functional checks have since completed; EV3 remains IN PROGRESS on performance.

- Initial recovery snapshot published: `a6ac9944c9d489600467197409aab56e80b11467`, verified identical to remote `main`. Subsequent increments will be committed and pushed under the user's standing authorization.
- Four source-only product files synchronized by path/hash to the provisioned operational checkout. Fresh quality `quality-2026-09-07T16-09-26.823Z`: all five checks exit 0, 164 tests passed / 3 existing opt-in skips. Renderer JS462.00/143.93gzip kB; CSS53.53/9.28gzip kB.
- Native capture `2026-09-07T16-12-54.870Z` PASS: keyboard minimap, durable node arrows, creation/Undo/Redo, Frames, project settings, 3 themes × 3 densities × expanded/rail, narrow/focus/reduced-motion and restart. Pure Light/Graphite/True Black screenshots opened and inspected. Native interactions `interactions-2026-09-07T16-13-20.225Z` PASS includes repeated arrows, pointer resize, SQLite failure/retry, rectangle selection, alignment, multiple Frames and membership Undo.
- Independent follow-up review reproduced additional cases: modified arrows on focused multi-selection bypass structural history (`interactions-2026-09-07T16-16-06.092Z`, +5px unexpected); releasing drag after Undo restores a discarded snapshot (unit RED). These are open until their corrective tests pass.
- Exploratory pan hit-testing probe `benchmark-2026-09-07T16-14-58.483Z` proved native dragging activation and hit-testing restoration with all320/640 visible. It did not support the proposed optimization: pan11.79fps, zoom26.17, Frame30.76. No probe CSS shipped. Next diagnosis inspects layer paint/compositing; EV3 remains IN PROGRESS.

- User approved EV2 and authorized only EV3. EV1/EV2 PASS and their historical evidence remain frozen. Original Gate 10 remains PARTIAL: GitHub integration, packaging, final polish.
- Baseline rerun: `pnpm test --maxWorkers=4`, exit 0, 49 files / 139 tests passed, 3 existing live opt-in tests skipped, 27.99 s. No external calls.
- Fresh pre-EV3 backup: `C:\Users\gabriel\AppData\Local\Temp\nodus-ev3-baseline-38e7b019a67642509ecd23811e647e35` (313 files including historical evidence).
- Plan: `docs/evolution/EV_GATE3_PLAN.md`. No EV3 PASS until deterministic checks, native visual matrix, continuity and real performance measurements are complete.
- Ruling: Frames are independent spatial entities with one level of membership, not a seventh NodeType or runtime owner. Nested Frames are rejected, which prevents cycles without adding future layout semantics.
- Ruling: structural removal hides visual presence and retains node/process/history identity; Undo never restarts a process. Explicit stop is a separate guarded runtime operation.
- Ruling: the existing repository has unborn HEAD and all baseline files untracked. Preserve this authorized checkout, use a file baseline for review, and do not fabricate commits or discard historical work to satisfy worktree tooling.
- Delegation was attempted but the worker never left pending initialization; it was interrupted before any edits. Implementation continues locally, with the same scoped contracts and test-first checks.
- First integrated typecheck/lint/build passed. New focused checks: 8 autosave/flush/registry tests, 12 Core/structure/store tests, IPC validation; containment extension 10 commands/store tests passed. First full suite: 155 passed, one expected inventory mismatch due to additive `canvas_documents`; inventory updated without removing baseline assertions. A ConPTY `AttachConsole failed` shutdown diagnostic was captured; final sequential rerun pending.
- Native first partial run passed creation, durable undo/redo, Shift selection, Frame naming/movement with children and keyboard undo/redo. Failed harness selector ambiguity and later transient-save wait were corrected; no application page errors observed in those attempts. Evidence retained under `docs/evidence/ev3/2026-09-06T19-19-32.909Z` and `2026-09-06T19-22-18.763Z` in operational checkout; full matrix pending.
- Bundle investigation: importing geometry constants through the domain barrel pulled schema runtime into renderer (554.22 kB /169.30 gzip). A pure geometry-constants subpath reduced build to 460.46 kB /143.35 gzip; CSS53.35/9.25 gzip, fonts unchanged. No warning threshold was relaxed. Frame resizer default blue was replaced with the existing neutral border token after screenshot inspection.
- A command approval transiently failed due to account usage limits. After the user's continuation the same scoped escalated command was accepted; no bypass or alternative write path was used.
- Continuation 2026-09-07 UTC: native capture `2026-09-07T00-11-41.767Z` exit 0; matrix behavior, Frame history and restart passed. Image inspection revealed rail screenshots could precede async navigation completion; capture now waits for actual collapsed state and rendered frames before accepting visual evidence.
- Real isolated PTY evidence `runtime-2026-09-07T00-19-07.176Z`: 1,639 synthetic output bytes during sampled interval, Canvas render counter stayed 2; all node/edge counters unchanged. Cancel/Keep/Stop/Undo lifecycle passed with one owned terminal identity, no respawn. Usage harness initially compared loading footer to first sample, not two samples; corrected to wait for two actual sampled timestamps and requires rerun.
- Independent read-only review identified four Important issues (no Critical): native focused-arrow movement bypassed persistence/history; legacy APIs diverged from Canvas document; starting Browser could falsely acknowledge stop; new-node inspectors could read before creation commit. RED tests reproduced all four. Corrections are scoped to those boundaries; final reruns/re-review pending.
- Benchmark normal/reference completed measurements, but stress Frame gesture hit the View toolbar because historical minimum zoom 0.2 prevented fitting 320 nodes. Actual target/screenshot recorded at `benchmark-2026-09-07T00-16-58.654Z`. Overview minimum extended to 0.05 with matching backward-compatible Session validation, supported by failing viewport test. No FPS PASS inferred from an unexecuted gesture. Full benchmark rerun pending.
- Inspector fault-injection fixture `interactions-2026-09-07T00-27-24.459Z` reproduced missing-row inspector on failed creation (1 inspector, expected 0). Its close correctly remained blocked by unsaved work; harness cleanup now clears only its own synthetic failure trigger before closing.
- Native corrections passed: interactions `interactions-2026-09-07T05-05-35.810Z`, real PTY/two Usage samples/deletion `runtime-2026-09-07T05-05-45.160Z`, visual matrix `2026-09-07T05-06-05.687Z`, all exit 0. PTY added 1,663 synthetic bytes with all counters unchanged; Usage timestamps advanced from 02:05:56 to 02:06:02 with identical counters. Scoped Core 8 tests/typecheck/build passed. Additional repeated-arrow test reproduced 81 vs expected 82; capture routing now handles repeats and blocks unsupported modifier-arrow fallthrough, rerun pending.
- Full real benchmark `benchmark-2026-09-07T05-07-09.904Z`: normal pan/zoom/Frame 59.43/60.00/60.00 fps; 100 nodes/200 edges 56.70/53.38/53.44; 320 nodes/640 edges 12.81/27.40/43.03. **BELOW_TARGET, not performance PASS.** Hardware Ryzen 5 5625U, 12 logical CPUs, 15.4 GiB RAM, Windows, viewport1442×912/DPR1.25. Trace/CPU investigation retained; GPU/raster/composition and hit testing dominate, not whole-Canvas React rerenders.
- Performance probes are exploratory only and not shipped: viewport will-change showed no improvement; disabling edge hit-testing partially improved but stayed below target; separate edge layer worsened; reduced card detail and small SVG bounds were investigated. None establishes product PASS or justifies suppressing nodes/connections. Original full workload and failed metrics remain recorded.
- The earlier failed inspector harness left only its own isolated Electron open because close correctly rejected unsaved work. Four processes were resolved by exact temporary profile and executable path and stopped; no user app/process was touched, no material files deleted, evidence retained.

## EV-GATE 2 — closure, 2026-09-06

- EV1 frozen PASS; its palette/tokens/fonts/primitives and evidence are preserved. User approved EV2 and requires STOP before EV3.
- Plan: `docs/evolution/EV_GATE2_PLAN.md`. Baseline 122 tests passed / 3 live skipped; 161 checked files matched both checkouts. Pre-EV2 backup retained outside app data.
- Implemented: approved Sidebar/General/Pins/Recents, fixed Settings/local profile, persistent expand/rail and narrow behavior; historical WorkSession with rename/fallback, viewport/selection/drafts and safe restore; central commands/shortcuts/transient palette and Settings Search foundation. No permanent Sessions/Favorites page, Layouts or Templates.
- Persistence/Core: additive migration 0003; optimistic versions and project-validated visual references; hide preserves folders/history; dead runtime becomes STOPPED/ORPHANED and stale Runs INTERRUPTED, with no respawn. Close/switch drains mutations and drafts; session-bound callbacks prevent cross-session writes; failed persistence retains current work.
- Final sequential checks all exit 0: typecheck, lint, 49 files / 139 tests PASS (29.44 s, 3 existing live opt-in tests skipped), build, full native matrix, explicit fault-injection harness and 3 Electron smoke attempts. Previous 122 tests retained/passing. No external test calls.
- Final native evidence: `docs/evidence/ev2/2026-09-06T15-59-54.146Z/` (25 PNGs; 3 themes × 3 densities × expand/rail, narrow, keyboard/focus, 80 Recents, empty lists, project switching, titles/pins/profile, restart, SQLite failure/retry, dead-process restore). Zero page errors; readiness sample 4,946 ms, not a benchmark.
- Faults: `docs/evidence/ev2/faults-2026-09-06T16-00-20.146Z/result.json`. Delayed Save Note retains the latest edit only in its origin Session; failed Diagram reads preserve data and disable editing; failed initialization without work permits close.
- Smoke: `docs/evidence/ev1/smoke-2026-09-06T16-00-30.041Z/roundtrip.json`. Three READY/exit-0 runs, no missing-handler/application IPC errors; Chromium GPU shutdown diagnostics retained in stderr, not hidden or called empty. Hidden smoke is distinct from rendered UI proof.
- Build: JS 436.24 / 136.30 gzip kB; CSS 50.04 / 8.68 gzip kB; fonts unchanged. No dependency changes. EV1 tokens/primitives/fonts/theme logic, Master/Evolution, EV0 audit/matrix and EV1 report preserved by hashes.
- Full report and limitations: `docs/evolution/EV_GATE2_REPORT.md`. Integrity: `docs/evolution/EV_GATE2_INTEGRITY.json`, 166 source files mirror/operational match; 130 KEEP / 16 changed / 20 new, excluding generated caches. All baseline files retained. No commit/remote changes or user-app restart.
- EV1 remains reviewed/approved/frozen PASS. EV2 PASS is local Windows implementation/native evidence, not full performance, crash-proof keystroke durability or cross-platform certification. STOP before EV3.
- Original Gate 10 remains PARTIAL: GitHub integration, packaging, final polish. No remote integration work during EV2.

## EV-GATE 1 closure — 2026-09-05 America/Sao_Paulo

Final evidence timestamps are 2026-09-06 UTC. Scope and complete acceptance report: `docs/evolution/EV_GATE1_REPORT.md`; executed plan: `docs/evolution/EV_GATE1_PLAN.md`.

### Implemented / extended

- Centralized neutral palette and design tokens; Pure Light / Graphite / True Black; LIGHT/DARK/SYSTEM plus GRAPHITE/TRUE_BLACK; Comfortable default with token-based Compact/Spacious.
- Local Geist and JetBrains Mono variable fonts with fallback; typography/spacing/radius/elevation/border/icon/control/motion/focus tokens, reduced motion and coherent current controls.
- Functional Settings Appearance, validated versioned local preferences and legacy migration, OS theme listener, keyboard/Escape/focus restoration. Canvas DOM and unsaved Note draft survive appearance changes.
- Native window chrome foundation and minimal three-theme IPC with exact main sender/frame checks. Windows native overlay, macOS hiddenInset, Linux native frame. Sandbox, contextIsolation, CSP and renderer isolation retained.
- Primary hover contrast and sidebar overflow fixed following independent scoped review. Final startup/quit race fixed by keeping Core-independent appearance IPC until window close; separate regression test reproduces RED and proves three GREEN attempts.

### Tests / build / visual / performance

- Final product `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`: all exit 0. Suite: 44 passed files / 122 passed tests, 30.08 s; 3 credentialed live opt-in files/tests skipped, not rerun.
- `node apps/desktop/scripts/smoke-ev1.mjs`: 3 isolated startup/quit attempts PASS, exit 0, empty stderr. Evidence: `docs/evidence/ev1/smoke-2026-09-06T02-42-19.515Z/roundtrip.json`. Hidden launch is not a visible-window assertion.
- `node apps/desktop/scripts/capture-ev1.mjs`: real Electron acceptance PASS, exit 0; final evidence `docs/evidence/ev1/2026-09-06T02-44-45.658Z/roundtrip.json` and seven PNGs. Final capture-only animation-settling improvement revalidated with lint and full native acceptance, both exit 0; product build unchanged.
- Visually inspected Pure Light, Graphite and True Black. Native acceptance covers SYSTEM emulation, 28/34/40 px density without CSS zoom, loaded local fonts and forced failure fallback, reduced motion, focus, persist/reload, no Canvas remount or draft loss, 18-project sidebar at minimum window size, native minimize/maximize/restore and Electron hardening. No page errors.
- Basic minimum text contrast 5.36 / 6.46 / 7.54:1 across the three themes; primary hover >=4.5:1; visible focus 2.4 computed px at DPR 1.25. Not a full AA claim.
- Build verified main/CommonJS preload/renderer/CSP. Renderer JS 415.66 kB / 130.29 gzip (+6.37 / +1.87 vs EV0); CSS 43.38 / 7.71 gzip; fonts 101.50 kB local. Final fixture readiness sample 5,344 ms; not a comparative or large-canvas benchmark.

### Preservation / limitations / conflicts

- Core/domain/persistence/process/context services unchanged: all 90 package files identical to pre-EV1 backup. 151 compared product/config/test/script files match operational checkout and mirror; 127 unchanged, 12 changed, 12 new; no baseline source removals. Integrity inventory: `docs/evolution/EV_GATE1_INTEGRITY.json`.
- Master, Evolution, EV0 audit/matrix and historical ledger evidence preserved. No SPEC CONFLICT; the explicit approved Evolution appearance delta supersedes the historical two-theme presentation only.
- Native runtime tested on Windows; macOS/Linux and physical Snap/drag remain unvalidated. SYSTEM was emulated. Appearance is origin/profile-local, not the entire EV2 Settings feature. Future module visual polish, full accessibility and performance passes remain pending.
- **Original Gate 10 remains PARTIAL. Pending: GitHub integration; packaging; final polish. All must close before final PASS / EV-GATE 14.** No authentication-only promotion.
- No provider calls, private-data access, remote writes, commit/push or destructive action. Existing user app on 5175 was left running; native chrome/preload requires manual reopening after saving active work.

### Next

**STOP before EV-GATE 2**, exactly as requested. No EV2 implementation started.

## Historical EV-GATE 0 closure (preserved below)

The following EV0 review boundary was subsequently satisfied by the user's approval. Its audit record and original Master history remain unchanged.

## NODUS EVOLUTION LEDGER — 2026-09-05

### Completed

- Saved the approved `NODUS_POST_MASTER_EVOLUTION_SPEC.md` byte-for-byte in the repository and operational checkout `C:\Dev\Nodus`. SHA-256: `9E65916B8779D418EC5045A512D2C11DD4572E4DBFE8D4C964C915D9CB5F3254`.
- Master remains the frozen original source of truth; Evolution overrides only explicitly changed requirements. The prior visual addendum remains historical; Evolution explicitly supersedes its two-theme presentation with LIGHT/DARK/SYSTEM and GRAPHITE/TRUE_BLACK.
- Preserved the complete pre-audit ledger in `docs/evolution/EV_GATE0_LEDGER_BASELINE.md` (SHA-256 `8207E4CF2FDE45664B9102EC02218B9C2F513B0737F86DEB37E0403FBB5924A5`). Existing historical evidence and PASS records were not rewritten.
- Completed `docs/evolution/EV_GATE0_AUDIT.md` and `EV_GATE0_REQUIREMENTS_MATRIX.md`: 67 requirement groups, 9 KEEP / 30 EXTEND / 7 CHANGE / 19 NEW / 2 DEFERRED. Included existing functionality, UX gaps, domain/persistence migration direction, gate dependencies, regression risks, reusable tests and new acceptance tests.
- EV-GATE 0 PASS means this inventory and planning task is complete. It does not claim implementation of the Evolution Spec or completion of original Gate 10.

### In Progress

- None. Implementation intentionally paused before EV-GATE 1 for the user's requested review.

### Blocked

- Review boundary explicitly requested by the user; not a technical failure or new credential requirement. No original next gate or Evolution implementation was started.

### Deterministic Tests / Integration / E2E / Build / Performance

- Fresh `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build` in `C:\Dev\Nodus`: all exit 0 on 2026-09-05. Test result: 42 files / 106 tests passed, 3 live opt-in files/tests skipped; runner duration 36.48 s.
- Existing suite includes real local PTY, SQLite migrations/restart, Git fixtures, GraphQL, guarded state machines, context immutability, trusted IPC, path/origin security and Usage counters. Browser Core roundtrip uses its simulated runtime port.
- E2E: prior native screenshots/JSON are historical evidence, not rerun in EV0. Visual audit compared the historical Gate 7 Diagram capture against current components; Gate 9 JSON was also inspected. No capture artifact was overwritten and no fresh native E2E PASS is claimed.
- Build: workspace packages and desktop passed; main/CommonJS preload/CSP verification passed. Renderer JS 409.29 kB / 128.42 kB gzip; CSS 33.42 kB / 6.18 kB gzip.
- Performance: bundle evidence only. No FPS/menu/100-node/300-node benchmark PASS. Static risks include broad Canvas polling/remapping and an unbounded CLI event queue; quantitative effects are unmeasured.
- Durability probe on a new in-memory database reported synchronous=2 (FULL), journal_mode=memory. Production code does not explicitly set synchronous FULL; file-backed crash durability remains future acceptance, not a diagnosed NORMAL setting.

### Spec / Engineering / UX / Security Audit

- Preserved Master Gates 0–9 PASS evidence. User reports original Gate 10 ended and external authorization is complete; current code/ledger still show Gate 10 PARTIAL. Authentication success alone does not implement GitHub integration, packaging or final polish. Recorded as EV0-F01, not silently promoted or invalidated.
- Existing Core, Event Bus, persistence, process ownership, adapter neutrality, Git foundations, explicit snapshots, Browser isolation and real Usage are reusable. Domain scaffolds are not counted as complete UI features.
- Every EV-GATE 1–13 has actual implementation delta; EV14 is integrated regression/product audit. Permission enforcement must exist before profiles/checklists expose expanded execution, even though full Permission Center closes in EV12.
- UX gaps: themes/tokens/fonts/density; sidebar sessions/profile; generic cards; terminal/capture/browser content integration; whiteboard; Inspector; preview/manifest; Focus/Quick Look/layouts; keyboard/AA and measured performance.
- No external account/authentication/provider test or private browsing was performed in EV0. No commit, push, publication, remote mutation, dependency change or destructive action. Product code, migrations and tests remain unchanged; integrity evidence is recorded in `docs/evolution/EV_GATE0_EVIDENCE.json`.

### Architecture Deviations / Known Limitations / Spec Conflicts

- No new architecture deviation introduced. Historical deviations/limitations below remain evidence, not newly resolved claims.
- Git checkout has no commits and no remote; audit provenance uses file hashes, not an invented HEAD. The 142 product/config/test/script files matched between the operational checkout and thread mirror before audit.
- No SPEC CONFLICT proved. Explicit appearance delta is authorized. DEFERRED internal AI/vectors in Evolution §31 does not override the Constitution/Master prohibition; no such feature is authorized by this inventory.
- No full Evolution, original Gate 10, AA, crash recovery, installer or benchmark PASS is claimed.

### Next

- Await user review of `docs/evolution/EV_GATE0_AUDIT.md` and its requirement matrix. **Do not start EV-GATE 1 automatically.**

## Historical Master ledger (preserved record below)

The original pre-Evolution status and sections below are historical. The Evolution section above is the current task status; the complete original file is also preserved separately.

Original Current Gate: Gate 10 — GitHub / Packaging / Polish
Original Status: PARTIAL — GitHub authentication verified; Gate 10 implementation remains pending

## Completed

- Registered the approved Master Spec in the repository with the product name Nodus.
- Created the pnpm workspace and strict shared TypeScript configuration.
- Added the independent `@nodus/core` runtime bootstrap with an explicit lifecycle.
- Added the Electron/React/Vite desktop shell.
- Added hardened BrowserWindow options, navigation denial, a minimal preload API, and CSP.
- Added focused lifecycle and Electron-boundary tests using Vitest.
- Gate 0 PASS: `pnpm install`, `pnpm typecheck`, `pnpm lint`, `pnpm test`, and `pnpm build` all exited 0 on 2026-09-04.
- Gate 0 production smoke PASS: Electron emitted `NODUS_DESKTOP_READY` with title `Nodus`, `visible: true`, `destroyed: false`, and exit code 0.
- Added explicit Gate 1 domain entities, Zod boundary schemas, and guarded Run/TerminalSession state machines.
- Added a typed sequential Event Bus with unsubscribe, noncritical subscriber isolation, and critical error propagation.
- Added SQLite/Drizzle schema, an idempotent versioned migration, and repositories for Projects, Runs, and Activity.
- Added Activity projection from typed events and an in-process GraphQL Yoga API with validated Project creation.
- Composed database ownership, migrations, repositories, events, Activity, GraphQL, and lifecycle in the renderer-independent Core.
- Gate 1 PASS: `pnpm typecheck`, `pnpm lint`, `pnpm test`, and `pnpm build` all exited 0 on 2026-09-04.
- Gate 1 test evidence: 8 test files and 27 tests passed, including real in-memory SQLite migration/persistence and composed close/reopen persistence.
- Gate 1 production smoke PASS: Electron started the composed Core with an in-memory database, emitted `NODUS_DESKTOP_READY`, and exited 0.
- Added a Core-owned `ProcessManager` backed by the official `node-pty` native module with platform shell detection.
- Added real interactive session input, resize, suspend/resume, interrupt, termination, bounded 10k-line default scrollback, streamed disk logs, and a three-session default capacity.
- Added provider-neutral `ExecutionAdapter` contracts and a fully testable `ShellAdapter` with async observation.
- Added terminal metadata/resource repositories, restart orphan detection, GraphQL terminal operations, and `terminalOutput` subscription streaming.
- Gate 2 PASS: install, typecheck, lint, 11 test files / 36 tests, production build, and Electron smoke all exited 0 on 2026-09-04.
- Gate 2 real PTY acceptance PASS: a native interactive shell ran in the requested project directory, streamed its output, and persisted the same output to disk.
- Gate 2 renderer-remount acceptance PASS: detaching and reattaching independent output observers did not terminate or recreate the Core-owned PTY session.
- Added deterministic ContextService ordering, explicit inclusion, exact character/byte/item metrics, labeled token estimates, stable serialization, and deep-frozen snapshots.
- Added guarded Handoff lifecycle plus transactional Handoff/context, Run, and RunResult persistence/history.
- Added Shell Run orchestration with immutable context artifacts, explicit completion sentinels, disk output, deterministic status transitions, Git status/diff observation, and noncritical notification delivery.
- Added GraphQL Handoff creation/dispatch and Handoff/Run/RunResult history queries; native notifications are injected only by Electron main.
- Gate 3 PASS: typecheck, lint, 15 test files / 45 tests, production build, and Electron smoke all exited 0 on 2026-09-04.
- Gate 3 real roundtrip PASS: GraphQL Handoff → native PTY command → tracked file change → Git diff → RunResult/Activity/notification → clean shutdown/restart → durable history.
- Added a provider-neutral `RunExecutionAdapter` contract whose implementations own provider-specific launch and completion protocols.
- Added a real `CodexAdapter` for the installed official Codex CLI 0.144.6, preserving its existing authentication/configuration and transporting an explicit immutable Handoff context path.
- Added CODEX Handoff dispatch through the composed Core and GraphQL, with streamed logs, scoped interrupt/termination, logical terminal lifecycle, deterministic RunResult, Git observation, Activity, and notifications.
- Made adapter launch/stream exceptions deterministic: they now produce a FAILED Run, FAILED RunResult, failure event with cause, and a durable empty-or-populated terminal log.
- Gate 4 real Codex adapter acceptance PASS: official `codex exec --ephemeral --json` completed a harmless read-only request in an isolated temporary Git project and returned the required token with exit code 0.
- Gate 4 full Core roundtrip PASS: GraphQL Handoff → official Codex CLI → deterministic RunResult/session/log/notification completed with exit code 0 and durable observable state.
- Gate 4 PASS: typecheck, lint, 16 standard test files / 48 tests, production build, and Electron smoke all exited 0 on 2026-09-04; two credentialed live tests were separately enabled and both passed.
- Selected the Gate 5 explicit-selection bridge: the provider owns authentication/session/history, while only user-selected text crosses into a provenance-bearing immutable Handoff.
- Added exact-text conversation selection boundary validation, `ConversationBridgeService`, and in-process GraphQL capture/result-transfer operations.
- Added deterministic result transfer text containing Run ID, status, exit code, duration, changed files, diff availability, and timestamp without leaking local artifact paths or inventing a summary.
- Documented the Gate 5 candidate evaluation. Existing private-tab attachment was denied by the browser security boundary; no page content was accessed and no circumvention was attempted.
- Gate 5 local evidence PASS: typecheck, lint, 18 standard test files / 53 tests, production build, and Electron smoke all exited 0 on 2026-09-04.
- Gate 5 live acceptance PASS on 2026-09-04: 1/1 test passed in 92.70s with process exit 0 against the official authenticated Codex CLI in `read-only` and `--ephemeral` mode.
- Gate 5 exact external prompt was: `Respond with exactly NODUS_GATE5_BRIDGE_OK. Do not run tools or change files.`, followed by the adapter control suffix `Nodus immutable context snapshot: <ephemeral context.txt path>` and `Use that file as explicit supporting context.`
- Gate 5 exact local Handoff context was `[CONVERSATION_SELECTION]`, `source={"providerId":"chatgpt","transfer":"EXPLICIT_SELECTION"}`, and `The explicitly selected acceptance token is NODUS_GATE5_BRIDGE_OK.` No project file was attached or modified.
- Gate 5 received evidence: Codex output contained `NODUS_GATE5_BRIDGE_OK`; the persisted Run and RunResult were `COMPLETED`, exit code `0`, changed files `[]`, and the safe return text reported `Changed files (0): - none` without the ephemeral/private path.
- Gate 5 PASS real: explicit selection → immutable Handoff → official Codex → persisted deterministic RunResult → safe conversation return text completed successfully.
- Registered `docs/product/VISUAL_IDENTITY.md` as the frozen Nodus visual addendum: Pure Light/Pure Dark only, neutral monochrome Canvas-first IDE direction, SVG icon consistency, semantic status color, and restrained functional motion.
- Added bounded Canvas schemas and SQLite repositories for the six frozen node types, geometry, semantic directed connections, project isolation, duplicate/self-edge rejection, and deterministic snapshots.
- Added a renderer-independent `CanvasService`, GraphQL operations, and six narrow Electron IPC channels with Zod validation, exact trusted-sender checks, frozen preload exposure, and no renderer database/GraphQL authority.
- Added the controlled React Flow Canvas with pan/zoom, persisted drag/resize/connect, minimap, runtime status projection, semantic connection states, compact Lucide-based nodes, collapsible labeled sidebar, functional empty states, and Pure Light/Pure Dark switching.
- Gate 6 real restart evidence PASS: all six node types, geometry, and connections survived an actual SQLite close/reopen without moving backend truth into the renderer.
- Gate 6 rendered acceptance PASS: the production Electron application rendered six Core-backed nodes and five initial connections, exercised zoom and pan, persisted drag and resize through narrow IPC, persisted a sixth explicit connection, switched both frozen themes, and emitted zero renderer page errors.
- Gate 6 visual evidence: `docs/evidence/gate6-pure-dark.png` and `docs/evidence/gate6-pure-light.png`, captured from the native Electron window after automated behavioral assertions.
- Gate 6 quality PASS on 2026-09-04: `pnpm lint`, `pnpm typecheck`, `pnpm test` (25 files passed, 3 credentialed live files skipped; 67 tests passed, 3 skipped), `pnpm build`, and the production Electron smoke all exited 0.
- Gate 6 PASS real: the Canvas is a persisted projection/control surface over Core state and meets the frozen visual addendum without claiming final Gate 10 polish.

## In Progress

- Gate 8 isolated agent Browser runtime: sessions, origin policy, rendering, explicit read/snapshot, provenance, and Activity.

## Blocked

- None.

## Tests

- unit/integration: 106 passing in 42 files; 3 credentialed live tests remain skipped. Gate 9 adds real Windows process counters, CPU/PID/peak semantics, prepared-versus-sent context, SQLite/GraphQL restart and trusted Usage IPC, plus prior gates.
- integration: real SQLite migrations are idempotent; Project and terminal metadata persist; stale live sessions become `ORPHANED` on restart.
- acceptance: real native PTY command/output/cwd/disk-log roundtrip passed on Windows.
- live acceptance: one direct official Codex adapter test and one full GraphQL/Core/Codex roundtrip test passed against the installed authenticated CLI; both remain opt-in and are skipped by the standard offline suite.
- Gate 5 live acceptance: the third opt-in test passed separately against the official authenticated Codex CLI in read-only mode after explicit authorization.
- e2e: Electron production launch/render smoke passed; the Gate 6 Electron-capable acceptance exercised pan, zoom, drag, resize, connect, both themes, and real Core snapshots, with native-window screenshots retained as evidence.

## Build

- Gate 9 production build passed for all workspace packages; Electron main, CommonJS preload, renderer and CSP artifacts verified. Typecheck/lint/test/build and isolated production smoke all exited 0. Renderer JavaScript: 409.29 kB / 128.42 kB gzip after measured import optimization.

## Security Checks

- Electron renderer isolation is behaviorally protected by tests.
- Unexpected renderer windows are denied.
- Cross-origin renderer navigation is denied.
- CSP is declared in the renderer document.
- GraphQL is in-process only and binds no unauthenticated network listener.
- Renderer/preload expose no persistence, event, database, or GraphQL authority.
- Canvas IPC exposes only six allowlisted operations, validates inputs at the privileged boundary, and rejects any sender other than the main renderer webContents.
- Context IPC adds nine allowlisted commands with trusted-sender/input validation; context Handoff creation verifies project ownership, an explicit directed connection, and current saved selections. It never dispatches an adapter.
- Gate 7 file reads reject traversal, drive-relative/ADS/NUL paths, resolved junction escapes, invalid UTF-8 and binary text; reads are bounded to 2 MB per file / 10 MB total.
- Optional external dependency audit was not executed: the approval boundary rejected sending dependency metadata to an advisory service. No audit PASS is claimed, and no bypass was attempted.
- `node-pty` is explicitly allowlisted under pnpm 11 `allowBuilds`; unreviewed dependency build scripts remain denied by default.

## Architecture Deviations

- Drizzle's stable 0.45 line did not export the official `node:sqlite` driver required by this architecture. Gate 1 uses the official `drizzle-orm@1.0.0-rc.4` driver surface and protects it with real SQLite integration tests.
- The noninteractive Codex Run path uses Node child-process pipes instead of a PTY because Windows ConPTY altered/wrapped the CLI JSONL stream during the spike. Interactive Shell sessions remain real `node-pty` sessions; the provider-neutral adapter boundary is unchanged.

## Known Limitations

- The renderer now includes the persisted Canvas, context inspectors and local immutable Handoff creation. Interactive PTY/provider dispatch UI and whole-product integration remain unfinished; a local snapshot is not represented as a dispatched Run.
- Preload exposes immutable runtime metadata plus narrow Canvas/context commands, not arbitrary IPC, filesystem, database, or GraphQL access.
- GraphQL Yoga uses unmasked errors at the current in-process-only boundary so validated input errors remain inspectable; this must be tightened before any network exposure.
- Global Usage measures Windows managed root/Browser renderer PID RAM and normalized CPU deltas. First/unsupported samples are unavailable, not zero. Other platforms currently expose metadata only; complete process trees and application-shell totals are not claimed. Legacy per-terminal sample endpoints still expose basic metadata only.
- Sampled RAM peaks cover observed process samples during the current app session. Historical Browser runtime is unavailable because crash recovery cannot reconstruct the exact exit time. No automatic suspension/killing or external telemetry is implemented.
- Corrected a Gate 2 capability overclaim: node-pty pause/resume only controls the output socket. Process suspension now explicitly reports unavailable and refuses to set a false SUSPENDED state.
- Interactive shells inherit the desktop user's OS permissions; project path validation is not advertised as an OS sandbox.
- The Shell completion protocol uses an explicit per-Run sentinel, buffers across PTY chunk boundaries, and preserves raw output on disk.
- Codex startup inherits the user's own CLI config/plugins and can therefore be slower or emit nonfatal provider/plugin diagnostics; Nodus never reads or stores the CLI credential material.
- Codex waiting-for-human-input detection is not claimed for noninteractive `codex exec`; completion is grounded in the child-process exit event.
- On Windows, graceful SIGINT delivery to a piped Codex child is best-effort; forced termination remains scoped to that child process.
- The passing Windows suite can emit nonfatal `AttachConsole failed` diagnostics from node-pty's ConPTY process-list helper during teardown; the final Gate 7 suite exited 0 with all 87 standard assertions passing.
- The selected Conversation Bridge is intentionally explicit and adds one user transfer in each direction; no automatic provider-history access or result insertion is claimed.
- Provider-specific embedded/companion automation remains unvalidated and would require isolated human authentication, explicit sensitive-page authorization, and provider-policy review.
- Gate 6 establishes the neutral Canvas-first Pure Light/Pure Dark system, but final accessibility, density, motion, packaging, and whole-product visual polish remain explicit Gate 10 work; functional UI is not being treated as final polish.
- Browser and Usage are implemented. Disabled Activity/GitHub surfaces do not claim capabilities from later gates.
- Browser origin/permission enforcement is an Electron application boundary, not an OS network sandbox. Agent click/type/upload and provider authentication are not claimed. Each session has a unique nonpersistent partition; metadata and explicit bounded observations persist, not personal browser state.
- Gate 7 tree is bounded to 2,000 entries / 12 levels. Larger trees report the limit; selected unavailable sources stay visible for explicit removal. Binary files are not silently converted to textual Handoff context.
- Gate 10 still owns final accessibility/contrast, full responsive density, inspector ergonomics, unsaved-close warnings, motion and whole-product visual polish. The structured Diagram editor is intentionally not a general design tool.

## Next

- The authorized GitHub authentication check is complete. User-facing integration, packaging and visual/accessibility refinement remain pending; no Gate 10 or V1 completion claim. This turn is limited to authentication verification and ledger recording; no repository access or remote mutation is authorized by this check.

## Gate 7 acceptance — 2026-09-05

- PASS real: practical Files tree/selection/Git status; persisted Markdown/checklists; structured Diagram; explicit immutable Handoff inclusion for each surface; project-scoped Core ownership maintained.
- Versioned migration `0001_gate_7_context_surfaces` and composed SQLite restart tests preserve selections, Notes, Diagrams and original Handoff bytes after source changes.
- Final full suite: `pnpm test`, exit 0, 32 files / 87 tests passed, 3 live files/tests skipped. Full typecheck/lint/build passed; the final renderer load guard was separately revalidated with desktop typecheck, repository lint and desktop build, all exit 0.
- `node apps/desktop/scripts/capture-gate7.mjs` passed twice consecutively after visible-state synchronization: 3 local Handoffs, 0 external dispatches, restart persistence, draft/checklist protection, and no page errors. Each run used a newly generated synthetic workspace, local SQLite file and isolated Electron profile.
- Final production smoke exited 0 and emitted `NODUS_DESKTOP_READY`, title `Nodus`, visible true, destroyed false.
- Native screenshots reviewed: `docs/evidence/gate7-note-dark.png`, `gate7-files-dark.png`, `gate7-diagram-dark.png`, `gate7-diagram-light.png`; machine-readable result: `gate7-ui-roundtrip.json`.
- Independent read-only review found three P2 issues (unavailable selections, nested Git paths, late Note responses); each was corrected with regression tests and reviewer confirmation. Initial failing tests/visual attempts were not counted as PASS.
- Visual work applied the frozen neutral themes to all new inspectors, inputs and SVG controls; final Gate 10 polish remains explicitly pending.

## Gate 8 acceptance — 2026-09-05

- PASS real: project-associated isolated Chromium sessions, exact-origin grants, rendering/navigation/reload, explicit bounded read with provenance, durable observations, Activity events and restart STOPPED semantics.
- Migration `0002_gate_8_browser_runtime`; Core remains renderer-independent. Six trusted-sender IPC commands and narrow GraphQL operations expose no Electron objects or arbitrary page scripts. Web text never becomes an automatic shell instruction.
- Fresh `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`: exit 0. Full suite 38 files / 98 tests passed, 3 live tests skipped. Production smoke emitted `NODUS_DESKTOP_READY`, visible true / destroyed false, exit 0.
- Native acceptance `node apps/desktop/scripts/capture-gate8.mjs`, exit 0: only two test-owned loopback servers; separate synthetic cookie jars; no guest Node/preload authority; denied cross-origin requests/navigation/redirect, download, popup and notifications/geolocation; two observations persisted after restart, zero page errors. No authenticated provider or private browser content accessed.
- The first native attempt timed out waiting for a deliberately canceled navigation; changed only test synchronization to `noWaitAfter` plus explicit denial oracles. A separate regression reproduced a late callback touching a disposed database; active-session guards and retired-partition cancel-all cleanup fixed it (red then green).
- Evidence reviewed in Pure Dark and Pure Light: `docs/evidence/gate8-browser-dark.png`, `gate8-browser-light.png`, `gate8-local-page.png`, `gate8-ui-roundtrip.json`. Synthetic fixture retained at `C:\Users\gabriel\AppData\Local\Temp\nodus-gate8-ui-87QsYd`.
- Auxiliary security review ended at an account usage limit; no final reviewer approval is claimed. Local inspection and behavioral automated/native security checks completed. No critical finding remains known.
- Gate 10 retains final contrast/accessibility, density and whole-product polish. Gate 9 baseline renderer bundle: 492.18 kB / 151.76 kB gzip; investigate measured bundle growth before optimization.

## Gate 9 acceptance — 2026-09-05

- PASS real: global Usage shows managed sessions, PID/state/runtime, Windows RAM, normalized CPU deltas and sampled peaks. Core owns the read-only aggregation; one trusted IPC capability accepts no arbitrary PID. Polling is coalesced/throttled and only driven while the view is open.
- Context counts use persisted metadata, not reloaded file/page content. Prepared and sentAt-backed transferred Handoffs are separate. UTF-16 characters, UTF-8 bytes, items/files and estimatedTokens are explicit; estimates are not provider billing. Omitted/reused estimates remain unavailable without a baseline.
- `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`: exit 0; 42 files / 106 tests passed, 3 live files/tests skipped. Real Windows test measured only its own worker PID. No migration required for this read-only projection.
- Native `capture-gate9.mjs` passed twice (before and after final changes). Final fixture `C:\Users\gabriel\AppData\Local\Temp\nodus-gate9-ui-UAQOfo`: Browser renderer PID 37860, RAM/peak 101240832 bytes, measured CPU 0%, first CPU unavailable, prepared Handoffs 1, transferred 0, page errors 0. Values are sample evidence, not current process state.
- Final production smoke: `NODUS_DESKTOP_READY`, visible true, destroyed false, exit 0. Gate 8 native security regression also passed again with all origin/permission/download/popup/restart oracles.
- Native evidence in both frozen themes: `docs/evidence/gate9-usage-dark.png`, `gate9-usage-light.png`, `gate9-ui-roundtrip.json`; inspected rendered layouts. Frontend design skill guided the neutral engineering table, explicit unavailable values and persistent Canvas-first navigation; final whole-product polish remains pending.
- Measured optimization: before dependency-free Browser policy import, renderer was 497.89 kB / 153.35 kB gzip. After: 409.29 kB / 128.42 kB gzip (88.60 kB raw / 24.93 kB gzip reduction). No runtime security policy changed; native Browser regression passed.
- Red/green regressions corrected false process-suspension labeling and historical Browser runtime including restart downtime. An initial UI test correctly caught disabled Usage; a later fixture mismatch was corrected to supply Note expectedVersion, without weakening input validation.

## Gate 10 entry / explicit STOP — 2026-09-05

- Entered automatically after Gate 9 PASS. Local read-only preflight: working checkout `C:\Dev\Nodus`, branch `main`, no remote names, no HEAD commit. `git rev-parse --verify HEAD` reports `Needed a single revision`; this is an unborn repository, not data loss.
- Official `gh` is installed at `C:\Program Files\GitHub CLI\gh.exe`, version 2.97.0. Only `gh --version` and `gh auth status --help` were run. No authentication files, tokens, account history, private repositories or network-authenticated GitHub content were read.
- CLI help confirms that `gh auth status` actively tests account authentication. The existing external live authorization covers only the earlier `NODUS_GATE5_BRIDGE_OK` Codex test, not a new GitHub account check.
- STOP under MASTER_SPEC 61.1: new explicit external-service authorization is required before GitHub live validation. Proposed minimum check: `gh auth status --active --hostname github.com`, without `--show-token`. This must not create a repository, alter remote configuration, commit, push, create a PR, list private repository contents or publish a build.
- Authentication status is UNKNOWN, not declared missing or failed. No new credentials are requested in chat. Gate 10 is not PASS; packaging, final V1 UI integration and whole-product visual/accessibility polish remain unfinished.

## Authorized GitHub authentication check — 2026-09-05

- User explicitly authorized only a read-only official CLI authentication check and recording its result. No private code/repository access, publication or remote mutation was authorized.
- Executed `gh auth status --active --hostname github.com --json hosts` with a CLI-side `--jq` projection retaining only host, active and state. Did not use `--show-token`; no token or account identity was displayed or stored in this ledger.
- Result: `[{"accounts":[{"active":true,"state":"success"}],"host":"github.com"}]`. Authentication of the active github.com account is VALID. Command exit code 0; validity is established by the explicit `state: success`, not exit code alone (JSON mode can exit 0 for authentication problems).
- No repositories or private code were accessed. No repository creation, commit, push, PR, publication, account/configuration change or other remote mutation was performed.
- This resolves only the authentication-status check described in the historical STOP entry above. It does not establish GitHub product integration or Gate 10 PASS. Work this turn ends after recording the authorized result, as requested.
## EV12 final certification closure — BLOCKED BY IMPORTANT UX DEFECT (2026-09-23)

- Primary result: **E — `EV12_FINAL_CLOSURE_BLOCKED`**. EV12 remains **FAIL / PENDING CERTIFICATION**; EV13 and EV14 remain **NOT STARTED**.
- Pending-only UX audit found `EV12-UX-CLOSURE-001` (Important): at viewport width <=720 px, Permission Center hides the entire Project/Session/Node/Run context block for pending permission decisions. The prior narrow capture had no pending request and did not cover this state. Current source hashes match the Revision 1 product manifest.
- The mandatory STOP fired. No repair, fresh critical regression, build, EV9 rerun, full integrity reconciliation, remaining audit, native execution, performance benchmark, canary, runtime matrix, commit, push, or deploy followed the finding.
- The three frozen debts remain unchanged: Permission Center performance 3/5 over 250 ms; Pending Request performance 2/5 over 250 ms; Native Runtime Stability `QUALIFICATION_INCONCLUSIVE / EXIT_CODE_NOT_PROVEN`.
- Spec audit found no approved `CLOSED / ACCEPTED WITH DOCUMENTED DEBT` state. The existing sequence-waiver precedent could only authorize EV13 while keeping EV12 FAIL/PENDING, but no EV12 waiver exists and the new product blocker must be resolved before that decision is reachable.
- Report: `docs/evolution/EV12_FINAL_CERTIFICATION.md`. Evidence: `docs/evidence/ev12/final-certification/`.

## EV12 UX closure repair and resumed certification — 2026-09-23

- `EV12-UX-CLOSURE-001` is resolved by a minimum CSS-only repair: pending Project/Session/Node/Run context now remains rendered at and below 720 px. `PermissionCenter.tsx` is unchanged.
- Authoritative automated evidence: oracle/evidence contract 8/8, targeted permission/governance 28/28, partitioned TypeScript suite 315/315 with 3 skips, typecheck PASS, scoped lint PASS, build PASS. The broad unpartitioned test/lint failures remain explicitly non-authoritative and are not represented as repository-wide PASS.
- Deterministic responsive validation passed at normal, 720 px and below 720 px. Theme-labelled captures prove structure only; native visual theme certification remains blocked.
- One observed-history native post-repair attempt failed before renderer observation under the existing `0xC0000135`/CDP certification-infrastructure debt. No retry, workaround, performance benchmark, EV13, or EV14 occurred.
- Evidence reconciliation: repair evidence manifest 27/27 and source/harness manifest 11/11; Revision 1 frozen identities and historical results were not rewritten or reclassified.
- Final state: **`EV12_CLOSURE_REQUIRES_HUMAN_WAIVER`**. EV12 remains **FAIL / PENDING CERTIFICATION**; EV13/EV14 remain **NOT STARTED**. The three frozen debts remain open, and no waiver is granted or fabricated.

## EV12 controlled sequence waiver — 2026-09-26

- Human owner decision: `EV12-SEQUENCE-WAIVER-001` is **ACTIVE** and `SEQUENCE_ADVANCEMENT_TO_EV13 = AUTHORIZED`.
- EV12 remains **FAIL / PENDING CERTIFICATION**. The waiver is the specification-compatible sequencing equivalent of acceptance with documented debt; it does not create PASS or change any frozen threshold or classification.
- `EV12-DEBT-PERF-PERMISSION` and `EV12-DEBT-PERF-PENDING` remain **OPEN** and carry forward to EV13 Performance / Polish, with verification mandatory in EV14.
- `EV12-DEBT-CERT-NATIVE-EXIT` remains **OPEN / CERTIFICATION_INFRASTRUCTURE_DEBT**. Native Runtime Stability remains `QUALIFICATION_INCONCLUSIVE / EXIT_CODE_NOT_PROVEN`; root cause remains `UNPROVEN`; historical `0xC0000135` evidence is preserved. Review remains required before or during EV14.
- `EV12-UX-CLOSURE-001` remains **RESOLVED**. No further EV12 remediation was requested.
- EV13 and EV14 remain **NOT STARTED**. The waiver establishes sequence eligibility only; EV13 implementation requires a separate explicit owner authorization.
- This recording turn changed documentation/evidence only. It ran no benchmark, native probe, performance rerun, 0xC0000135 investigation, production code, commit, push, or deploy.
