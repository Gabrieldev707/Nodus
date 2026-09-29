# EV12 functional certification — stopped on invalid performance harness

Date: 2026-09-14 12:09 -03:00  
Formal result: **EV12 FAIL**  
Stop reason: the available EV12 performance harness does not implement the frozen native performance protocol.

## Preserved execution

- Host preflight: PASS. A trivial Node process exited 0; zero Nodus-related residual Electron/Node processes were found before launch.
- Launch-policy contracts: PASS, 3/3. Product-default GPU, renderer-CDP-only instrumentation, and absence of diagnostic GPU flags were verified.
- Canonical native acceptance: PASS, exit 0, 18 captures, zero page errors, fresh temporary userData/database, zero residual Nodus processes after exit.
- Evidence: `../acceptance-2026-09-14T15-06-22.990Z/result.json` and its 18 preserved PNG captures.

## Final requirement matrix

| Requirement | Required evidence | Existing evidence | Result | Exact reference |
|---|---|---|---|---|
| Normal native launch / READY | Nodus opens under normal product GPU configuration without workaround or abnormal exit | Canonical acceptance completed all native assertions and exited 0 | PASS | `../acceptance-2026-09-14T15-06-22.990Z/result.json` (`launch`, `status`, `pageErrors`) |
| Permission pending / ASK / requesting entity | Pending card with ASK decision and project/node context | Pending card rendered capability, action, resource, Project and Node IDs | PASS | `../acceptance-2026-09-14T15-06-22.990Z/permission-center-pending-context-graphite.png` |
| Permission Allow | Guarded export remains paused, then continues only after Allow once | Export pause and successful secret-free bundle are asserted by the canonical run | PASS | `../acceptance-2026-09-14T15-06-22.990Z/export-paused-before-file-access.png`; `../acceptance-2026-09-14T15-06-22.990Z/result.json` (`checks[2]`) |
| Permission Deny and persistence | Native Deny persisted at required scope and observable in recent decisions | Project-scoped DENY and DENIED decision rendered | PASS | `../acceptance-2026-09-14T15-06-22.990Z/permission-deny-persisted-project.png` |
| Permission Activity | Durable requested/denied Activity records | Native Activity contains permission requested/denied lineage | PASS | `../acceptance-2026-09-14T15-06-22.990Z/permission-activity-events.png` |
| Permission deep link | Notification action opens the contextual Permission Center | Notification deep-link flow asserted and captured | PASS | `../acceptance-2026-09-14T15-06-22.990Z/permission-notification-deep-link.png` |
| Recovery: real unclean shutdown and restored workspace | Real RUNNING epoch recovered into visible workspace | Recovery notice and restored Canvas rendered | PASS | `../acceptance-2026-09-14T15-06-22.990Z/recovered-workspace-graphite.png`; `../acceptance-2026-09-14T15-06-22.990Z/result.json` (`fixture.uncleanEpoch`) |
| Recovery: process/run reconciliation without revival | Stale process is ORPHANED, Run is INTERRUPTED, no live process is fabricated | Native Environment shows 0 live processes, orphaned terminal and interrupted run | PASS | `../acceptance-2026-09-14T15-06-22.990Z/recovery-orphaned-process.png`; `../acceptance-2026-09-14T15-06-22.990Z/recovery-interrupted-run.png` |
| Export, summary, secret exclusion | Native export and summary; secrets excluded | Project Transfer reports format v1 and `Secrets Not included`; export completes after permission | PASS | `../acceptance-2026-09-14T15-06-22.990Z/export-ui-bundle-summary.png`; `../acceptance-2026-09-14T15-06-22.990Z/result.json` (`checks[2]`) |
| Import restore and no execution | Native current-v1 import creates a fresh project without executing content | Imported project appears; terminal state is idle; success message explicitly states no execution | PASS | `../acceptance-2026-09-14T15-06-22.990Z/import-complete-no-execution.png` |
| Corrupt import error | Malformed/corrupt input rejected readably and safely | Malformed JSON error rendered while existing project remains present | PASS | `../acceptance-2026-09-14T15-06-22.990Z/invalid-import-error.png` |
| Native traversal/path-safety rejection | A traversal or absolute-injection bundle rejected through native import without mutation | Current native run covers malformed input and external-reference relink behavior, but does not exercise a traversal/absolute-injection fixture through the native UI | UNPROVEN | `../acceptance-2026-09-14T15-06-22.990Z/result.json` (`checks[3]`); `../../../../evolution/EV_GATE12_PLAN.md` (`Test matrix`, Bundle) |
| Graphite / Pure Light / True Black | Native captures with requirement-level visual observation | All three themes captured; labels, hierarchy, contrast and controls remained legible | PASS | `../acceptance-2026-09-14T15-06-22.990Z/permission-center-pending-context-graphite.png`; `../acceptance-2026-09-14T15-06-22.990Z/permission-center-pure-light.png`; `../acceptance-2026-09-14T15-06-22.990Z/permission-center-true-black.png` |
| Normal and narrow layout | Required surfaces usable at normal and narrow widths | Normal views and narrow Permission Center captured without blocking clipping | PASS | `../acceptance-2026-09-14T15-06-22.990Z/permission-center-pending-context-graphite.png`; `../acceptance-2026-09-14T15-06-22.990Z/permission-center-narrow.png` |
| Preregistered native UI performance | Protocol `EV12-PERMISSION-RECOVERY-BUNDLE-PERF-V1`; fixed representative fixture; 1 warmup + 5 retained samples; native UI metrics and frozen thresholds | Available script declares `EV12-CORE-PERSISTENCE-PERF-V1`, uses a different fixture, performs single measurements, and marks Permission Center open/pending render as not measured | UNPROVEN | `../../../../evolution/EV_GATE12_PLAN.md` (`Preregistered performance contract`); `../../../../../apps/desktop/scripts/benchmark-ev12.mjs` (`preregistration`, `boundary`, measurement flow) |
| Final pending-only UX re-audit | Every pending UX item ends PASS or FAIL | Not executed after the performance-harness STOP | UNPROVEN | This stop record |
| Critical regressions and EV9 <= 500 ms | EV12 regression, EV9 log performance, direct production smoke and specified critical regressions | Not executed after the performance-harness STOP | UNPROVEN | This stop record; `../../../../evolution/EV_GATE12_PLAN.md` (`Preregistered performance contract`) |
| Final integrity/parity and evidence reconciliation | Regenerated integrity after all new evidence exists | Not regenerated because certification stopped before final integrity stage | UNPROVEN | This stop record; existing `../../../../evolution/EV_GATE12_INTEGRITY.json` predates this run |

## Independent findings and preserved classifications

- `0xC0000135`: NOT REPRODUCED in the accepted characterization and did not occur in this acceptance run; no causal investigation was reopened.
- `GPU state invalid`: remains an independent finding with the accepted sample of 13/16 Nodus and 0/4 minimal Electron; no READY loss, abnormal exit or `0xC0000135` in that sample; root cause remains UNPROVEN. This acceptance harness did not collect child-process stderr and therefore does not reclassify the finding.
- Residual/material orphan process: none before or after this acceptance launch. The deliberately seeded stale terminal entity was correctly reconciled to historical ORPHANED state and was not a live OS orphan.
- GPU/workaround protection: PASS, 3/3 contract tests; launch used product-default GPU and renderer-CDP-only instrumentation.
- Historical failed and harness-invalid attempts remain preserved and unchanged.
- EV13 started: NO. EV14 started: NO.

## Stop classification

The native functional acceptance produced valid PASS evidence, but the next mandatory stage cannot be certified with the available harness. Under the explicit stop rule for harness invalidity, no benchmark, UX final audit, regression, or final integrity run was attempted. Because mandatory path-safety native evidence and mandatory downstream stages remain UNPROVEN, the only permitted gate classification is **EV12 FAIL**.
