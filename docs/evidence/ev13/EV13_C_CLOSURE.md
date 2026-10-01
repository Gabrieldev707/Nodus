# EV13-C Focus surfaces closure

Status: implementation and offline renderer validation complete on `codex/ev13-accessibility-performance-polish`, based on `a688e92dd7bf6fe467094dacb141d10cdae35f49`. This is an EV13-C-only change set; versioning and remote push are recorded by Git, not claimed by this pre-commit document.

## Findings addressed

- Conversation Focus prioritizes the real local selected excerpt and explicit capture while preserving provider/session truth, Sources and Handoff. The canonical Handoff panel retains its draft when tabs change and can scroll at 640×600.
- Files Focus has a navigable nested tree, active-file detail, long-name handling, path-aware accessible controls and an opt-in preview compiled from exactly one already-selected registered full-file Source. General file read/diff was not added.
- Browser Focus gives the latest untrusted Manual observation the practical viewport, with existing isolated-session controls and origin gate intact.
- Note Focus presents Markdown and checklist together, with Save, execution and context actions retained. Local unsaved draft continuity was verified.
- Independent engineering review's five C findings (one Critical, two Important, two Minor) were resolved and re-reviewed.

## Evidence and validation

`c/before/result.json` records 21 passing checks and three expected pre-change RED checks at 1280 (Conversation Sources, Files navigation, Browser content viewport), with zero page errors. `c/after/result.json` records 38/38 passing renderer checks and zero page errors. Both JSONs contain fixture/build/script and screenshot hashes. The 30 PNGs are 8 before plus 22 after; the final set includes content, empty, Sources/Handoff, selected Source preview, execution disclosure, constrained widths and representative themes. The before script hash reflects the baseline harness before C review additions; the after script hash reflects the final harness. Renderer screenshots are not native Electron or provider certification.

| Gate | Final result |
| --- | --- |
| Focused tests | PASS — 25 files, 138 tests |
| Typecheck | PASS — 8 workspace packages |
| Scoped lint | PASS — zero findings |
| Build | PASS — 8 packages; Electron main/preload, renderer and CSP artifacts verified; pre-existing chunk-size advisory |
| Offline renderer E2E | PASS — 38/38, zero page errors; four surfaces × six widths; Graphite/Pure Light/True Black each exercised for each surface |
| Broad suite | BASELINE ONLY — 215/237 files passed, 401 tests passed, 0 failed assertions; same 22 EV12 collection-failure files as EV13-B |
| Spec audit | PASS within C boundaries; see `EV13_C_SPEC_AUDIT.md` |
| Engineering audit | PASS after independent review fixes; see `EV13_C_ENGINEERING_AUDIT.md` |
| Focus UX audit | PASS for inspected renderer fixtures; see `EV13_C_FOCUS_UX_AUDIT.md` |

Known baseline failed-file set, unchanged from EV13-B (all relative to `apps/desktop/scripts/`):

```text
acceptance-ev12-path-safety.test.mjs
ev12-canonical-harness-recovery.test.mjs
ev12-canonical-native-startup-control.test.mjs
ev12-canonical-native-startup-matrix.test.mjs
ev12-cdp-launch.test.mjs
ev12-native-gpu-policy.test.mjs
ev12-native-launch-config.test.mjs
ev12-native-readiness-oracle.test.mjs
ev12-native-runtime-stability-policy.test.mjs
ev12-native-runtime-stability.test.mjs
ev12-native-runtime-static-inspection.test.mjs
ev12-path-safety-junction.test.mjs
ev12-performance-contract.test.mjs
ev12-performance-fixture.test.mjs
ev12-performance-native.test.mjs
ev12-performance-observability.test.mjs
ev12-performance-runner.test.mjs
ev12-performance-validity-native.test.mjs
ev12-ux-closure-001-evidence.test.mjs
ev12-ux-closure-001-oracle.test.mjs
sanitize-ev12-procmon.test.mjs
validate-ev12-performance-harness.test.mjs
```

`NEW_FAILURES=[]`; `RESOLVED_BASELINE_FAILURES=[]`. The broad suite was rerun after the independent review fixes; this is a classification result, not a green global-suite claim. The ignored JSON run outputs in `.tmp` and all pre-existing local/ignored artifacts are intentionally excluded from the commit.

## Deferred boundaries

The Files surface cannot view unselected files or render diffs without an approved capability. Browser currently models `LOCAL_USER` observations only, so no Agent mode was invented. The real external Conversation provider bridge/login/session persistence remains uncertified and must be tested in a later real flow. EV13-D visual-system density/tokens and EV13-E measured performance are separate blocks. No native EV12 investigation, deployment or EV14 work was performed.
