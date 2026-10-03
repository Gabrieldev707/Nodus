# EV14-D render isolation — not measured

Date: 2026-10-02. Authority: [EV14 performance protocol](EV14_PERFORMANCE_PROTOCOL.md), D04 and inherited isolation contracts; [test matrix](EV14_TEST_MATRIX.md), D04.

The required native observations include actual local Shell/PTY output, Usage polls while Canvas remains mounted, Activity and notification updates, Environment/Processes and Menu where the registered contracts require them. Before/after custom Canvas node and edge render counters must be compared with intended surface updates separately. Renderer and surrogate evidence stay in their own lanes.

The EV14-D [preflight](performance/ev14-d-host-20261002-194105/summary.json) stopped before a complete host sample. No D04 native or surrogate observation window was launched. RENDER_ISOLATION: **UNMEASURED**. Existing EV13 renderer/surrogate results and EV14-C visual/functional results are not promoted to native EV14-D certification.

The later [METHOD_QUALIFICATION host samples](performance/ev14-d-host-qual-20261002-201156/summary.json) qualify only the host collector. No render-isolation observation was added; RENDER_ISOLATION remains **UNMEASURED**.

## 2026-10-03 formal host stop

The [frozen formal series](performance/formal/ev14-d-formal-20261003t042645z/seal.json) stopped after an unqualified first host sample. It produced no renderer or native performance interaction and no D04 isolation window. RENDER_ISOLATION remains **UNMEASURED**; no lane was promoted.
