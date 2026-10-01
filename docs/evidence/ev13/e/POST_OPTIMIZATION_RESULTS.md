# EV13-E post-optimization results

## Final controlled reconciliation (2026-10-01)

The unchanged production renderer build `af0eb5191ae671f29fb693fb48083903dd52900fbd9abe4142f44b3721ccb1a9` and deterministic fixture `93a2d8cd8fb7f413abc5c7fbd467a7a04d41f87733fef13ff670cb043635d225` produced three separate controlled campaigns after their required passing host gates. Stress move 320/640: **10/10 valid, median 46.6525 fps, range 44.7053–47.1144, IQR 0.4957, 10/10 >=30**. Stress pan 320/640: **10/10 valid, median 57.9251 fps, range 57.1068–58.4226, IQR 0.5559, 10/10 >=30**. Reference move 100/200: **5/5 valid, median 60.0010 fps, range 58.7800–60.0041, 5/5 >=57**. Command Palette 100/200: **5/5 valid, individual latencies 41.6, 38.8, 43.7, 38.6, 44.3 ms; median 41.6, p95/max 44.3**. The approved EV13-E-only PERF-01 decision is PASS OBSERVED because all five meet <=100 ms; no universal median/p95/max decision rule is inferred.

The previous valid 22.35 fps pan, 28.65 fps stress move, 55.46 fps reference move and 115.7 ms Palette opening are **preserved**, as are invalid attempts. Separate latest canonical stress zoom was 45.71 fps; connection preview was 43.92 fps with acquisition/occlusion intact. Different historical Chrome/build identities are not treated as paired experiments. Raw local artifacts, hashes and durable subsets are indexed in `EV13_E_DURABLE_EVIDENCE.md`. Renderer-only results do not close native EV4/EV12 debt.

This first post series measured the Canvas snap candidate change *before* the later connection-preview changes. Production renderer build `index.html` SHA-256 `5d3cffa952db5fc9a21f636cf8340843370b3afe8f7a6d6c0a500327760443c6`. The series `post-2026-09-30T13-38-04.103Z.json` is `MEASURED_VALID`: five valid attempts in every Canvas and latency scenario, and valid PTY-output surrogate, Activity and notification isolation. The paired baseline Canvas/latency attempts are preserved in the first overall-invalid baseline file; its isolation-tail failure is not concealed. Both use the same headed Chrome, host, viewport, theme, fixture cardinalities, input schedule, frame validity and aggregation. The supplemental baseline isolation series is recorded separately.

| Fixture | Operation | Baseline median FPS (valid) | Post median FPS (valid) | Post range FPS |
| --- | --- | ---: | ---: | ---: |
| 24/48 | Pan / zoom / move | 60.00 / 60.00 / 60.01 (5 each) | 60.00 / 60.00 / 60.00 (5 each) | 59.7–60.0 / 59.6–60.0 / 59.7–60.0 |
| 100/200 | Pan / zoom / move | 60.00 / 60.00 / 59.77 (5 each) | 60.00 / 60.00 / 59.78 (5 each) | 59.7–60.0 / 60.0–60.0 / 59.4–60.0 |
| 320/640 | Pan | 53.88 (5) | 45.73 (5) | 38.2–51.9 |
| 320/640 | Zoom | 59.08 (5) | 54.52 (5) | 51.9–55.5 |
| 320/640 | Move | 27.96 (4 valid, 1 invalid) | 33.98 (5) | 29.5–37.3 |

The stress-move median now exceeds the approximately 30 fps floor, with one of five valid post attempts at 29.5 fps. This individual miss is retained. Stress pan/zoom medians declined in the post series, but remained above the stress floor; their code paths do not execute snap calculations and the evidence does not establish an EV13-E-caused regression. Long tasks during stress movement remain numerous (73–93 per post attempt), so the optimization is bounded rather than a claim of complete frame-time repair. Full per-attempt frame intervals, p95 frame times, maxima, long-task durations and render deltas are in the JSON.

| Input-to-visible surface, 100/200 | Baseline median / p95 ms | Post median / p95 ms |
| --- | ---: | ---: |
| Command Palette | 77.1 / 124.6 | 74.5 / 80.2 |
| Node menu | 76.5 / 133.6 | 92.0 / 153.4 |
| Node selection | 131.7 / 146.5 | 136.0 / 182.5 |
| Inspector open | 56.9 / 80.3 | 66.9 / 77.4 |
| Inspector disclosure | 29.5 / 35.9 | 29.3 / 29.8 |
| Quick Look | 33.6 / 53.1 | 39.0 / 41.3 |
| Notification Center | 48.0 / 56.2 | 98.9 / 213.7 |

All values are retained, including over-100 ms menu and Notification Center tails. The Command Palette median and p95 meet the lightweight target after optimization; the node-menu median meets it but p95 does not. The snap change does not run on these opening paths; the divergent tails are not claimed as caused or fixed by this change. No numeric target is invented for node selection. A `--smoke --interactions --stress` headed E2E check found the full 320/640 DOM workload and all seven interaction surfaces visible, with no page errors.

Large-surface post series `post-surfaces-2026-09-30T13-47-29.625Z.json` has five valid attempts each. Usage 500-row median was 194.6 ms (range 150.7–283.4), Activity 1,000-event first 100-row page median 34.2 ms (28.1–57.0), Notification Center 500-row median 271.3 ms (261.8–711.0). The 711.0 ms outlier is a valid attempt, not discarded. The snap optimization has no execution path in these views; this is current renderer responsiveness evidence, not proof of a causal product regression or large-list PASS.

The current results are renderer-only. Native Electron, native PTY throughput, EV4-PERF-001 and EV12 performance/exit debts remain outside this evidence.

## Final build after connection-preview changes

The final build `index.html` SHA-256 is `053e8a5fc0cf769dde9ebce3f1dd9955a92f46b43113135d1f28dd5a04d1678e`. Final full series `post-2026-09-30T14-32-59.724Z.json` is methodologically `MEASURED_VALID`, but **does not meet the performance acceptance target**: five valid 320/640 pan attempts had median 22.35 fps (18.87–25.19), below 30. Stress zoom median was approximately 46.7 fps and stress move median 34.32 fps (32.76–36.56); reference 100/200 pan/zoom/move medians were approximately 58.9/60.0/58.0 fps. The pan miss had 35–62 long tasks per attempt and zero Canvas surface renders; all 90 pointer transforms were observed. It is a genuine measured miss under the recorded validity contract, not an invalidated run or a reason to cherry-pick the earlier, faster series. The connection-specific improvements do not execute on the pan path, so causality of the pan variance is **undetermined**. Concurrent active Chrome processes were observed after the run, but their exact load during the five pan attempts was not recorded; this cannot retroactively invalidate or excuse the series.

The final full-series lightweight response medians were Command Palette 75.5 ms (p95 101.0) and node menu 58.9 ms (p95 60.0). Inspector open was 55.3 ms, Inspector disclosure 28.5 ms, Quick Look 38.5 ms and Notification Center 56.0 ms. Node selection remained above 100 ms (median 138.8 ms), with no separately approved threshold. Five valid Terminal-output, Activity and notification isolation checks remained at zero unrelated Canvas node/edge renders. The final raw JSON, rather than this rounded summary, is the authority for each attempt.

A subsequent one-attempt `diagnostic-pan-2026-09-30T14-58-00.141Z.json` on the same final build observed 25.10 fps and 41 long tasks. CDP CPU self-samples were dominated by `(program)`/`(idle)` rather than an identifiable app JavaScript function; the minified profile does not isolate the paint/compositor or external-host cause. This is supporting diagnostic evidence, **not** a replacement five-run benchmark, and provides no safe localized basis for a speculative product change.

Connection preview has separate pre/intermediate/final valid five-run series in `connection-2026-09-30T14-17-53.424Z.json`, `connection-2026-09-30T14-24-14.123Z.json` and `connection-2026-09-30T14-30-24.879Z.json`. At 100/200, medians were 57.50, 57.62 and 59.69 fps. At 320/640, medians were 14.81, 17.75 and 43.92 fps. Every final attempt acquired its target, retained 320 preview-mask occlusions and canceled correctly; no workload was reduced. The connection-specific result meets the stress floor, but does not override the independent general pan failure.

## Continuation after targeted pan remediation

The previous valid 22.35 fps pan failure immediately above remains preserved. On one additional viewport-compositing CSS rule, a **separate** full real-product five-run series `post-2026-09-30T16-16-54.630Z.json` achieved stress pan **33.55 fps median** (31.58–35.59; 5 valid, 0 invalid), zoom 49.62 (37.99–49.77) and move 30.14 (29.81–31.38). Normal 24/48 pan/zoom/move medians were 59.71/60.00/59.76; reference 100/200 were 59.42/60.00/59.47. Pan p95 frame time across attempts was 50.1–66.7 ms; the floor is met by median, not by every frame being within 33 ms. The final build/fixture/browser/host hashes and individual intervals are in raw JSON. Connection recheck `connection-2026-09-30T16-32-08.881Z.json` was 58.75 fps reference and 43.86 fps stress, 5/5 each, target acquired and 320 masks retained. Inspector resize `resize-2026-09-30T16-53-20.761Z.json` was 55.32 fps median, no drift, 5/5 valid.

Lightweight response medians/p95 were Command Palette 87.3/99.4 ms, node menu **101.3/118.1 ms**, node selection 177.9/193.8 ms, Inspector open 88.2/97.2 ms, disclosure 28.5/34.0 ms, Quick Look 42.6/65.8 ms and ordinary Notification Center 58.5/95.4 ms. The prior Command Palette 101 ms p95 was not reproduced; the valid node-menu miss remains open under PERF-01. The lower stress-move margin and higher selection/menu observations are not concealed or ascribed causally to the CSS without proof. A paired layer-on/off diagnostic became partially invalid due to timer discontinuities on both sides.

The second large-surface series `post-surfaces-2026-09-30T16-34-23.071Z.json` had 5/5 valid attempts: 500-row Usage initial mount median 315.0 ms (304.3–419.7), Activity first 100 of 1,000 median 60.4 ms (47.2–65.8), and 500-notification initial mount median 450.1 ms (420.6–480.9). The previous **valid 711 ms** notification initial-mount tail was not repeated in these five but remains part of the full evidence. Its workload class is bulk initial mount, not normal notification-open or steady update. `continuation-local-updates-2026-09-30T16-41-13.778Z.json` measured 5/5 actual Usage polls with Canvas still mounted/hidden, 200-process refreshes, Inspector local disclosures and 500-notification steady updates, all with zero unrelated Canvas node/edge rerenders. Steady notification update median was 98.0 ms (81.7–120.8). `continuation-usage-table-2026-09-30T16-45-50.831Z.json` measured trusted 500-row scope interaction median 97.9 ms (77.6–176.0), 5/5 valid.

PERF-04 pan now clears its approved median floor. EV13-E as a whole remains **OPEN** because valid lightweight/selection responsiveness findings and the notification bulk tail prevent an unconditional closure. Diagnostic A/B and traces are not substituted for the complete series; `EV13_E_CONTINUATION_REPORT.md` carries the detailed root-cause and four-audit record. No commit or push occurred.

## Human-approved node-menu isolation, subsequent full protocol

The new product build and unchanged preregistered `--post` protocol produced `post-2026-09-30T20-31-38.578Z.json`. The 100/200 node-menu subseries is 5/5 valid: median **84.0 ms**, p95 **92.6 ms**, range 68.9-92.6, versus the previous valid 101.3/118.1 ms. This is a material 17.3 ms (17.1%) median improvement. It is not a new threshold or a replacement for the earlier valid failure. Normal pan/zoom/move medians were 60.00/60.00/59.75 fps; reference 100/200 were 59.42/60.00/55.46; stress 320/640 were 34.29/45.71/28.65. Pan and zoom each have five valid attempts, while stress move has **four valid and one `TIMER_DISCONTINUITY` invalid attempt**, making the overall file `MEASURED_WITH_INVALID_ATTEMPTS`. Its valid stress-move median is below the approximate 30 fps floor; this is an open result, not a PASS. Command Palette was 91.5/115.7 ms median/p95 and node selection 181.6/203.2, so the full UX audit remains open despite the menu-specific improvement. No result was cherry-picked or substituted for a fixed-series acceptance result.

The focused red/green render-isolation traces, functional menu-action check, five-cycle lifecycle check and 5/5 reference/stress connection recheck are documented in `RENDER_ISOLATION_AUDIT.md` and `EV13_E_CONTINUATION_REPORT.md`. This is headed renderer evidence only, with no native Electron or historical EV12/EV4 claim.
