# EV-GATE 11 — Spatial Navigation & Focus

Final status: **PASS**  
Date: 2026-09-12  
Next gate: **EV12 NOT STARTED / STOP**

## IMPLEMENTED

EV11 adds four coordinated systems over the existing Canvas and navigation model: Focus Mode, transient Quick Look, project-scoped Workspace Layouts and stable Favorites. They use one target identity and resolver across the Canvas, Command Registry, notification deep links and spatial surfaces. No duplicate node, process, session or provider-specific conversation domain was introduced.

## FOCUS MODE

Focus Mode presents one existing node as the primary workspace while preserving the mounted Canvas, originating viewport, selection and Inspector state. Exiting returns to the exact originating context. Focus never owns Terminal or Browser lifecycle and never restarts, stops or duplicates a process.

## NODE FOCUS SURFACES

The six frozen node types are supported: Note, Diagram, Browser, Terminal, Conversation and Files. Note and Files use a responsive centered working measure; Diagram reuses the EV6 editor; Browser and Terminal attach to their existing sessions; Conversation uses the existing provider-neutral bridge and draft state.

Final acceptance proves that the Terminal retains the same session id and PID while output advances, Browser reuses the same isolated session without reload, and unsaved Note, Diagram and Conversation drafts remain attached to their original entities.

## CONVERSATION FOCUS

Conversation Focus uses a bounded two-column composition at wide widths and a single-column fallback at narrow widths. Provider, source, instruction and destination remain explicit. The current bridge has no reliable remote-history or response capability, so the surface reports that limitation and captures only supported local state; it does not simulate a response.

## QUICK LOOK

Quick Look is transient and read-mostly. It opens only when keyboard ownership permits, closes with Space or Escape, exposes no mutation action and is never restored after restart or session switching. Input, editor, composer and PTY ownership takes precedence over the global Space/Escape shortcuts.

## WORKSPACE LAYOUTS

Layouts save, apply, update, rename and delete project-scoped presentation state. Applying a layout affects only existing nodes, frames, viewport and selection references; stale entities degrade safely. Layout actions cannot create/delete content, execute a Run, dispatch a Handoff or start/stop a process. Durable writes are awaited, overlapping controls are disabled and failures remain visible for retry.

## FAVORITES

Favorites store bounded stable target references and appear through Canvas context actions and the Command Palette without a permanent sidebar section. Missing targets degrade safely. Add and Remove are distinct central commands with mutually exclusive state-aware predicates.

## COMMAND REGISTRY

The central registry exposes Enter/Exit Focus, Quick Look, Save/Apply/Update/Rename/Delete Layout and distinct Add/Remove Favorite commands. Focus, Quick Look, Favorites and notification reveal share the same target resolver and stable identity.

## NAVIGATION-DEEP LINKS

Notification targets continue through Project → Session → Canvas → entity and may explicitly request Focus. Routing selects the existing entity; it does not create a replacement or trigger execution. Final acceptance verifies optional notification-to-Focus navigation.

## PERSISTENCE-RESTART

Navigation preferences restore durable Layouts and Favorites. Note, Conversation and Diagram drafts restore on their original session/entity identities. Focus and Quick Look remain transient and closed after restart and project/session changes. Acceptance verifies that no process-start action occurs during restoration.

## ACCESSIBILITY

Modal Focus surfaces have deterministic initial focus, Tab/Shift+Tab containment and safe focus return. Diagram initial focus lands on `Back to Canvas`; when the title editor is explicitly focused, its Escape ownership is preserved. Labels, visible focus treatment, reduced motion, all three themes, all three densities and narrow layout were exercised. Whole-product accessibility certification remains assigned to EV13.

## TESTS

Final quality evidence: `quality-2026-09-12T23-13-08.659Z` — **PASS**.

- typecheck PASS;
- lint PASS;
- 88 test files and 287 tests PASS;
- 3 existing opt-in tests SKIPPED;
- Electron smoke PASS.

Final native acceptance: `acceptance-2026-09-12T23-00-03.594Z` — **PASS**, 12/12 behavioral checks and zero reported page errors.

## BUILD

Production build PASS. The final renderer bundles recorded by the integrity manifest are `index-CcIg0-zN.js` (704,106 bytes, SHA-256 `af413fcf8b15036af7e8492bd4ee105e233805430b43b67347d7947f453b9705`) and `index-wUa0jsd1.css` (96,514 bytes, SHA-256 `d261c39860542206ca217cf0d1d83b62ef16d51f82c45ec98735cb207e229f12`).

## PERFORMANCE

Final deterministic series: `EV11-SPATIAL-PERF-V1`, evidence `performance-EV11-SPATIAL-PERF-V1-2026-09-12T22-57-01.349Z` — **PASS**.

All 12 preregistered segments remained valid under `WINDOW_VALIDITY_CONTRACT_V2`; invalid runs: 0; failed runs: 0; page errors: 0; Canvas renders added: 0. No experimental flags, workload changes, threshold changes, discarded segments or replacement runs were used.

| Surface | Latency runs (ms) | FPS runs | Result |
|---|---|---|---|
| Command Palette | 32.124 / 41.865 / 30.508 | 51.164 / 56.098 / 57.818 | PASS |
| Quick Look | 11.402 / 11.207 / 8.801 | 57.174 / 56.803 / 56.391 | PASS |
| Focus | 24.349 / 18.656 / 19.318 | 56.921 / 56.906 / 58.589 | PASS |
| Layouts | 44.954 / 48.613 / 48.532 | 58.281 / 59.377 / 55.448 | PASS |

Performance regression: **NO**.

Two earlier performance attempts remain preserved as FAIL because Canvas render-isolation thresholds were not yet satisfied: `performance-2026-09-12T18-36-29.556Z` and `performance-2026-09-12T18-43-09.716Z`. The earlier valid PASS `performance-2026-09-12T18-50-14.498Z` also remains preserved. None was deleted or reclassified.

## VISUAL VALIDATION

Final settled captures in `acceptance-2026-09-12T23-00-03.594Z` were inspected at rendered size. Note Focus is wide and centered, Conversation Focus has a composed two-column hierarchy, and Quick Look remains legible and transient. Pure Light, Graphite, True Black, Compact, Comfortable, Spacious, narrow viewport and reduced-motion states are covered.

## SPEC AUDIT

Initial result: **FAIL**. `EV11-SPEC-001` found that one toggle command did not meet the explicit central Add Favorite / Remove Favorite command requirement. The post-fix Spec Re-Audit is **PASS**: distinct `favorite.add` and `favorite.remove` commands have correct predicates and acceptance proves both states. No SPEC CONFLICT was found.

## ENGINEERING AUDIT

Initial result: **FAIL**. Mandatory findings covered serialized/visible preference mutations (`EV11-ENG-001`), Diagram modal focus containment (`EV11-ENG-002`) and global Escape ownership (`EV11-ENG-003`). All are resolved. The final regression exposed and resolved `EV11-ENG-004`: Diagram initial focus now lands on Back to Canvas while an explicitly focused title retains Escape. Engineering Re-Audit: **PASS**.

## UX AUDIT

Initial result: **FAIL**. `EV11-UX-001` found an excessively narrow Note/Files Focus surface; `EV11-UX-002` found stretched Conversation controls unsuitable for sustained use. Responsive working measures and the bounded Conversation composition resolve both. UX Re-Audit: **PASS**.

## FIXES-REAUDITS

All mandatory Spec, Engineering and UX findings are resolved and their re-audits are PASS. The acceptance failure at `acceptance-2026-09-12T22-48-28.832Z` remains evidence of the Escape ownership defect. The failure at `acceptance-2026-09-12T22-51-36.617Z` remains preserved; direct SQLite evidence showed complete version-9 drafts, and the harness was corrected to wait for asynchronous hydration. The first full regression failure at `regression-2026-09-12T23-05-26.221Z` remains preserved and led to `EV11-ENG-004`. No failed attempt was promoted.

## FINAL REGRESSION

`regression-2026-09-12T23-10-02.973Z` — **PASS**, 12/12 checks: EV1, EV2, EV3, EV4 Inspector, EV4 Connections, EV5, EV6, EV7, EV8, EV9, EV10 and EV11. This regression evidence does not recertify EV4 performance or change EV4's formal status.

Source/operational parity is **PASS** across 314 scoped implementation/configuration files: 0 missing, 0 extra and 0 SHA-256 mismatches. Aggregate SHA-256: `75c5daa62ce4c686146b0b613d5e49cb568b80f9617ce1b5873438c112c5545c`. The EV11 evidence manifest contains 261 files with aggregate SHA-256 `6e4cda9e8917a1ee67899eb758aab6bcb142f2cca2530bb25e27d0e5f9c75ea6`. Manifest: `docs/evolution/EV_GATE11_INTEGRITY.json`.

## KNOWN LIMITATIONS

- `EV11-LIMIT-QL-001`: Quick Look is currently node-centric. Individual EV7 Source, RunResult, diff and image entities do not yet have a stable global selection/navigation contract, so EV11 does not invent or simulate one.
- Conversation Focus cannot show reliable remote history or provider response because the current bridge does not expose that truth. The limitation is explicit.
- EV13 still owns whole-product accessibility and final polish; EV11 does not claim their completion.
- EV4 remains **FAIL / PENDING CERTIFICATION**. This gate provides no EV4 performance evidence and does not close its waiver or debt.

Fresh closure verification is preserved at `closure-verification-2026-09-12T23-31-52.466Z`. It records the initial lint failure in the newly added integrity generator, the single `node:process` import correction, and the subsequent typecheck, lint, 287-test suite, build and Electron smoke PASS. No functional product file changed in that correction.

## EV11 FINAL STATUS

**EV-GATE 11 = PASS.** Deterministic acceptance, valid performance, Spec Audit, Engineering Audit, UX Audit, mandatory fixes, re-audits, full quality, regression and integrity/parity are complete.

Preserved without reinterpretation:

- EV1–EV3 PASS; EV5–EV11 PASS.
- EV4 **FAIL / PENDING CERTIFICATION**; `EV4-PERF-001` OPEN; `EV4-SEQUENCE-WAIVER-001` ACTIVE.
- EV3 historical `19.62 fps` remains an unexplained anomaly with causality `UNPROVEN`.
- EV4 `6.38 fps` and `51.21 fps` remain INVALID MEASUREMENTS and are not product regressions.
- EV14 must repeat the complete final-code EV4 Performance Contract using the Window Validity Contract, including an integral valid multi-run series at 320 nodes / 640 connections, and close both EV4 debts. A valid below-threshold result blocks final product PASS.
- Original Master Gate 10 remains PARTIAL; GitHub integration, packaging and final polish remain pending.

**STOP before EV12. EV12 was not started.**
