# EV13_E_PRE_OPTIMIZATION_BASELINE

> Historical EV13-D baseline, preserved without reclassification. The final EV13-E controlled results and the earlier valid misses coexist; see `EV13_E_CLOSURE.md` and `EV13_E_DURABLE_EVIDENCE.md`. This document does not become a post-change PASS or a native EV4/EV12 certification.

Product identity: EV13-D commit `8e3c0cb1bcf2072e05a65f8dbfafb7e2c9566828`, unchanged production source and production renderer build (`index.html` SHA-256 `5be283757c8ac88b6f402a3a7b4db55567a72dd00e19ea8c5166f33b8ec21fcc`). Evidence class: headed, foreground Chrome 153 production renderer on the preregistered Windows/AMD host, deterministic offline IPC fixture. This does **not** certify native Electron, PTY, EV4 or EV12.

The primary series is `baseline-2026-09-30T08-20-12.481Z.json`. Its overall status is `BENCHMARK_INVALID` because the isolation tail had a harness setup failure. All previously completed attempts remain recorded and are not relabeled or silently replaced. The first supplemental isolation file (`baseline-isolation-2026-09-30T13-16-21.370Z.json`) is also invalid due to a harness dispatch failure after its observations. The corrected supplemental series is `baseline-isolation-2026-09-30T13-19-39.686Z.json`, `MEASURED_VALID`. Both corrections are recorded in `BENCHMARK_PROTOCOL.md`.

## Canvas, five scheduled attempts per workload/interaction

All counts represent the complete fixture, not just mounted elements. FPS is the median of valid attempts, with range; raw frame intervals, frame-time distributions, long tasks, validity and individual attempts are in the primary JSON. The 100/200 reference meets the approximate 60 fps target. The 320/640 stress move does not meet the 30 fps floor at its valid-attempt median.

| Fixture | Pan FPS | Zoom FPS | Move FPS | Validity |
| --- | ---: | ---: | ---: | --- |
| 24 nodes / 48 edges | 60.00 (59.69–60.02) | 60.00 (59.79–60.02) | 60.01 (60.00–60.01) | 5/5 each |
| 100 nodes / 200 edges | 60.00 (59.70–60.00) | 60.00 (60.00–60.00) | 59.77 (59.57–60.00) | 5/5 each |
| 320 nodes / 640 edges | 53.88 (38.27–55.37) | 59.08 (55.17–59.64) | 27.96 (25.06–44.17) | Pan/zoom 5/5; move 4 valid, 1 invalid (`TIMER_DISCONTINUITY`) |

Stress move produced approximately 35–89 renderer long tasks in each valid attempt and 35–89 Canvas surface renders; only the dragged node's render counter changed, with zero unrelated node and zero edge counter changes. The observed bottleneck is therefore on the Canvas/React Flow drag update path, not demonstrated widespread child-node rerendering. The invalid attempt recorded 93 long tasks and a >250 ms scheduling gap; it is excluded from the median. A separate unchanged-source CPU-sampling diagnostic (`baseline-profile-2026-09-30T13-23-37.560Z.json`) observed 38.85 fps with 64 long tasks; the minified profile is only localization evidence, not a replacement benchmark result.

## Input-to-visible response, 100/200 fixture

Five of five attempts were valid for each surface. Start is the trusted renderer input timestamp; end is the preregistered double-rAF visible-state checkpoint. Values are milliseconds, median (p95, range). No Playwright setup duration is counted.

| Surface | Latency |
| --- | ---: |
| Command Palette | 77.1 (124.6, 50.5–124.6) |
| Node menu | 76.5 (133.6, 51.1–133.6) |
| Node selection | 131.7 (146.5, 101.4–146.5) |
| Inspector open | 56.9 (80.3, 44.3–80.3) |
| Inspector disclosure | 29.5 (35.9, 28.1–35.9) |
| Quick Look | 33.6 (53.1, 32.7–53.1) |
| Notification Center | 48.0 (56.2, 43.9–56.2) |

Command Palette and menu medians meet 100 ms but each has an over-target tail; node selection is slower in every valid attempt. These are recorded as measured latency findings, not converted into PASS by aggregation. No approved numeric target is invented for node selection or the heavier surfaces.

## Large-surface response and Inspector selection

The additional unchanged-product series `baseline-surfaces-2026-09-30T13-33-03.351Z.json` completed five valid input-to-visible attempts for each surface. Usage populated all 500 fixture rows with median 224.5 ms (p95 293.7, range 177.0–293.7). Activity held 1,000 fixture events, correctly displayed its bounded first page of 100, and responded in median 36.3 ms (p95 41.2, range 28.3–41.2). Notification Center displayed all 500 fixture records in median 240.2 ms (p95 293.7, range 224.0–293.7). These large-surface values are observations, not violations of an invented 100 ms target. Usage navigation unmounts Canvas, so its page-load result alone is not proof of global Canvas isolation.

Changing the selected/inspected node from fixture node 1 to node 2 produced one Canvas surface render, exactly the two affected node renders, zero unrelated node renders and 32 changed semantic-edge render counters. Those 32 edges require endpoint/selection analysis before being called unnecessary. The result is not generalized to every Inspector local update.

## Initial isolation and unmeasured work

The corrected supplemental 100/200 series observed actual Terminal xterm output delivery (offline surrogate), 1,000 Activity-event view population and 500-notification arrival/toast. All three had zero Canvas surface, unrelated node and edge counter changes, with valid foreground/focus/page-error checks. Native PTY/process throughput is not inferred. Usage update during its 5-second polling cycle, Environment/Processes update, Inspector local content update, Focus/resize lifecycle, remaining large lists and leak sanity remain to be measured; they are not claimed green by this baseline document. Any following optimization must cite a specific measured bottleneck or structural isolation defect and compare the same workload and validity contract.
