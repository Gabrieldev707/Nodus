# EV13-E resume checkpoint — temporary benchmark-environment block

> **SUPERSEDED BY EV13-E FINAL CLOSURE (2026-10-01).** The host block and not-started statement below are historical at the time of this checkpoint, not current status. Later human-authorized controlled campaigns completed stress move, stress pan, reference move and Command Palette; final results and validation are in `EV13_E_CLOSURE.md`. No earlier gate or failed benchmark evidence was changed or erased.

## CURRENT_STATUS

`BLOCKED_BY_BENCHMARK_ENVIRONMENT`. EV13-E is **OPEN / NOT VERSIONED**. This is neither an EV13-E PASS nor an EV13-E FAIL, product-performance waiver, or replacement for the valid 28.65 fps stress-move result. The controlled ten-valid-run series has **not started**. No further benchmark attempt is authorized in this session; a human decides when the host is ready. Renderer-only evidence does not certify native Electron, EV4 or EV12 behavior.

## CURRENT_BRANCH / CURRENT_HEAD

- Branch: `codex/ev13-accessibility-performance-polish`
- HEAD: `8e3c0cb1bcf2072e05a65f8dbfafb7e2c9566828` (EV13-D baseline)

## WORKTREE_SUMMARY

- Six pre-existing tracked EV13-E modifications: `apps/desktop/src/canvas/CanvasSurface.tsx`, `canvas.css`, `connection-gesture.ts` and its test, `structure-commands.ts` and its test.
- EV13-E benchmark scripts and `docs/evidence/ev13/e/` remain untracked local work. The intentional `screenshots/pre-ev13-final-visual-micro-polish.zip` and ignored/local artifacts remain untouched.
- No files are staged; no EV13-E commit or push. The most recent continuation changed only host-gate documentation/evidence, not product code or the benchmark harness.

## ACCEPTED_OPTIMIZATIONS

These are existing, scoped local changes with supporting tests/renderer evidence, **not** an overall EV13-E acceptance decision:

1. Bounded-scan Canvas snap calculation, preserving snapping semantics and guide behavior. Its deterministic access-count test reduced one 320-node calculation from 205,120 array-element reads; FPS attribution remains qualified by host variance.
2. Geometric rejection before connection compatibility checks for targets that cannot be acquired, plus exact-geometry reuse of connection occlusion state. Full mask/target behavior remains in the five-run connection evidence; these changes are not on the ordinary node-move path.
3. One targeted viewport-compositing CSS rule for stress pan, without hiding graph content. A separate valid canonical series improved pan; the earlier 22.35 fps miss remains historical evidence.
4. Human-approved node-menu state isolation from `CanvasSurface`, retaining the same native modal, actions, focus/Escape restoration, accessibility, appearance and hierarchy. Opening/closing no longer renders `CanvasSurface` in the focused renderer fixture.

See [OPTIMIZATION_LOG.md](OPTIMIZATION_LOG.md), [RENDER_ISOLATION_AUDIT.md](RENDER_ISOLATION_AUDIT.md) and [EV13_E_CONTINUATION_REPORT.md](EV13_E_CONTINUATION_REPORT.md) for changes, test scope and limitations. No new optimization is authorized at this checkpoint.

## AUTHORITATIVE_MEASUREMENTS

| Area | Current evidence and boundary |
| --- | --- |
| Node menu, 100/200 | Previous valid median/p95 **101.3/118.1 ms**; after isolation **84.0/92.6 ms**, 5/5 valid menu attempts. Focused open/close `CanvasSurface` transition renders **1 → 0**. Prior miss is retained. |
| Normal Canvas, 100/200 | Approximately **58–60 fps** in the recorded full renderer series; not a native claim. |
| Stress pan, 320/640 | Earlier valid **22.35 fps** median (5/5) remains recorded; later canonical post-compositing series reached **33.55 fps** (5/5) and post-menu series **34.29 fps** (5/5). Neither erases the earlier miss. |
| Stress move, 320/640 | Latest canonical post-menu series: **28.65 fps** median, **4 valid** (28.25–29.96) and **1 `TIMER_DISCONTINUITY` invalid**. Below the approved 30 fps median floor; no controlled reconfirmation yet. |
| Stress zoom and connection | Post-menu zoom **45.71 fps** (5/5); separate final connection-preview series **43.92 fps** stress median, with acquisition and occlusion retained. Different operation/evidence class from stress move. |
| Node selection | Targeted diagnostic: selected DOM mutation **24.1 ms**, earliest first-rAF visible-feedback proxy **89.3 ms**, second-rAF settled checkpoint **125.0 ms**. Historical canonical total **138.8 ms** and later full-series **181.6 ms** remain distinct. Inspector `fitView` changed geometry of 31 unrelated mounted edges during intended recentering; no production change followed. |
| PERF-06 | **PASS in headed renderer evidence**: five 500-row Usage polls with mounted/hidden Canvas had zero surface/node/edge counter deltas; 500-row interaction median **97.9 ms**, p95 **176.0 ms**. Native behavior remains unmeasured. |
| Notification Center, 500 existing records | Initial mount: first fixed series median **271.3 ms**, valid p95/tail **711.0 ms**; separate fixed series median **450.1 ms**. **UX_DEBT / no numeric mount contract**; steady 500-item refresh median **98.0 ms** is a distinct operation. |
| Files / Sources | Supplemental 5/5 valid coverage: Files 1,000-entry first mount **265.1 ms** and visible-file activation **85.7 ms** medians; Sources 200-visible-entry open **116.6 ms** and toggle **125.5 ms** medians. **UX_DEBT / no numeric large-list latency contract**; hidden duplicate Sources panel is disclosed. |
| Settings | Actual six-command product search coverage **PASS**: dialog-open ~**81 ms** and final-key-to-three-results **23.1 ms** medians. A literal 200-result Settings fixture is **NOT_APPLICABLE / NOT REPRESENTABLE**, not an invented PASS. |

Raw attempts, frame intervals and validity labels outrank these rounded summaries. The latest full-series file is `MEASURED_WITH_INVALID_ATTEMPTS`, not globally all-valid. See [POST_OPTIMIZATION_RESULTS.md](POST_OPTIMIZATION_RESULTS.md) and [EV13_E_STRESS_MOVE_DIAGNOSIS.md](EV13_E_STRESS_MOVE_DIAGNOSIS.md).

## VALID_EVIDENCE_FILES

- [post-2026-09-30T20-31-38.578Z.json](post-2026-09-30T20-31-38.578Z.json): latest canonical full series; valid menu/pan/zoom subseries and four valid stress moves; **one invalid stress move explicitly retained**.
- [post-2026-09-30T16-16-54.630Z.json](post-2026-09-30T16-16-54.630Z.json): separate complete post-compositing full series. [post-2026-09-30T14-32-59.724Z.json](post-2026-09-30T14-32-59.724Z.json): earlier valid 22.35 fps stress-pan miss, not discarded.
- [menu-isolation-2026-09-30T20-27-59.481Z.json](menu-isolation-2026-09-30T20-27-59.481Z.json) and [menu-isolation-2026-09-30T20-31-05.117Z.json](menu-isolation-2026-09-30T20-31-05.117Z.json): red/green render, modality and focus evidence. [menu-actions-2026-09-30T20-54-20.924Z.json](menu-actions-2026-09-30T20-54-20.924Z.json): scoped action check.
- [connection-2026-09-30T14-30-24.879Z.json](connection-2026-09-30T14-30-24.879Z.json) and [connection-2026-09-30T20-42-12.206Z.json](connection-2026-09-30T20-42-12.206Z.json): connection performance and later functional recheck. [lifecycle-2026-09-30T20-41-38.731Z.json](lifecycle-2026-09-30T20-41-38.731Z.json): bounded sanity, not leak-free certification.
- [continuation-local-updates-2026-09-30T16-41-13.778Z.json](continuation-local-updates-2026-09-30T16-41-13.778Z.json) and [continuation-usage-table-2026-09-30T16-45-50.831Z.json](continuation-usage-table-2026-09-30T16-45-50.831Z.json): PERF-06 and other local-update renderer isolation.
- [post-surfaces-2026-09-30T13-47-29.625Z.json](post-surfaces-2026-09-30T13-47-29.625Z.json) and [post-surfaces-2026-09-30T16-34-23.071Z.json](post-surfaces-2026-09-30T16-34-23.071Z.json): separate valid large-surface series, including the retained 711 ms Notification mount tail.
- [diagnostic-large-coverage-2026-09-30T22-49-02.589Z.json](diagnostic-large-coverage-2026-09-30T22-49-02.589Z.json) and [diagnostic-large-coverage-2026-09-30T22-51-43.119Z.json](diagnostic-large-coverage-2026-09-30T22-51-43.119Z.json): **valid supplemental coverage**, not the original preregistered Canvas acceptance series.

## INVALID / DIAGNOSTIC-ONLY EVIDENCE

- The [latest canonical post-menu file](post-2026-09-30T20-31-38.578Z.json) retains one `TIMER_DISCONTINUITY` stress-move attempt; its four valid attempts still yield the 28.65 fps median. Neither the invalid attempt nor the valid miss is erased.
- [baseline-2026-09-30T08-20-12.481Z.json](baseline-2026-09-30T08-20-12.481Z.json) and [baseline-isolation-2026-09-30T13-16-21.370Z.json](baseline-isolation-2026-09-30T13-16-21.370Z.json) have documented harness/setup invalidity. Early lifecycle attempts and earlier large-coverage preparation/count-assumption attempts remain separate invalid or mixed-status files, as mapped in [BENCHMARK_PROTOCOL.md](BENCHMARK_PROTOCOL.md) and [EV13_E_STRESS_MOVE_DIAGNOSIS.md](EV13_E_STRESS_MOVE_DIAGNOSIS.md).
- [diagnostic-dom-move-2026-09-30T22-30-27.036Z.json](diagnostic-dom-move-2026-09-30T22-30-27.036Z.json), [diagnostic-move-trace-2026-09-30T22-30-55.742Z.json](diagnostic-move-trace-2026-09-30T22-30-55.742Z.json), [diagnostic-move-profile-2026-09-30T22-31-30.473Z.json](diagnostic-move-profile-2026-09-30T22-31-30.473Z.json), [diagnostic-react-move-2026-09-30T22-56-00.483Z.json](diagnostic-react-move-2026-09-30T22-56-00.483Z.json) and [diagnostic-move-ab-2026-09-30T22-33-04.675Z.json](diagnostic-move-ab-2026-09-30T22-33-04.675Z.json) support the `MULTIPLE_COMPARABLE_COSTS` diagnosis only. The A/B control drifted **37.79 → 29.91 fps**; profiler/observer results are not acceptance FPS or grounds for another speculative optimization.
- Five targeted `diagnostic-selection-trace-2026-09-30T22-37-*.json` files are selection diagnostics, not replacements for canonical total latency. Temporary hidden-edge, snap-off and effect-off interventions are diagnostic only and absent from product.
- [host-gate-2026-09-30T21-51-29.json](host-gate-2026-09-30T21-51-29.json) is **preflight only**: three failing host samples, zero new stress-move attempts. It cannot validate or invalidate product FPS.

## OPEN_BLOCKER

The controlled benchmark host gate repeatedly failed. Latest bounded preflight samples at 21:51:29, 21:52:22 and 21:53:23 local time had Windows CPU **37% / 91% / 30%** and free memory **1650 / 833 / 1859 MiB**; the first GPU-engine maximum was **11.7%**. No two qualifying samples were obtained. No benchmark renderer was launched or user process terminated. The prior 28.65 fps valid median remains below the accepted 30.00 fps floor, but a stable-host reconfirmation is pending; the overall phase cannot close on this evidence.

## EXACT_HOST_GATE

Use the existing [BENCHMARK_PROTOCOL.md](BENCHMARK_PROTOCOL.md) stability addendum **unchanged**: two read-only preflight samples at least **20 seconds apart**; Windows processor load **≤20%**; free physical memory **≥2 GiB**; no single unrelated browser/editor/helper process sustaining **>5%** of whole-machine CPU and their combined sampled CPU **≤15%**; maximum GPU-engine counter **≤10%** when available; no concurrent benchmark-owned build, test or profiler and only one benchmark-owned headed Chrome context during measurement. Do not terminate unrelated user applications to meet the gate. The fixed canonical workload remains **320 nodes/640 edges**, ten valid stress-move runs (invalid attempts recorded, maximum 20 total attempts), and an unrounded median **≥30.00 fps** for this metric.

## EXACT_NEXT_ACTION

> When a human confirms the machine has been made idle enough for the preregistered host gate, rerun the host preflight. Only after the gate passes, execute the fixed canonical 10-valid-run stress-move series.

Do NOT reprofile. Do NOT redesign. Do NOT rerun previous diagnostics. Do NOT reinterpret prior results. Do not run further benchmarks in this session; do not stage, commit, push or start EV13-F. Stop for human direction.
