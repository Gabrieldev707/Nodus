# Gate 9 — truthful local Usage

Implements MASTER_SPEC sections 16, 51, 52, 74 and 84 under the user's gate-by-gate autonomy authorization. No routine design approval is required.

Core composes one UsageService over project, terminal, Browser and Handoff metadata. A host-injected process metrics port samples only PIDs associated with currently managed sessions; it does not inventory unrelated system processes, command lines, environments or credentials. The initial Windows adapter uses read-only System.Diagnostics process counters through PowerShell. Unsupported platforms report unavailable values. CPU is a delta of process CPU time over wall time, normalized by logical CPU count; the first sample is unavailable, never a fabricated zero. PID creation identity resets baselines to avoid reuse errors.

Usage reports session runtime/state/PID, RAM, sampled peak RAM and CPU availability, plus durable exact context character/UTF-8 byte/item/file counts and explicitly labeled estimatedTokens. Prepared Handoffs and actually sent Handoffs are separate totals (sentAt is the transfer oracle). Omitted/reused context is unavailable when no authoritative baseline exists. Process counters cover the managed root/renderer PID, not a claimed whole process tree.

Browser exposes only its own active renderer PIDs through its runtime port. Terminal metadata comes from Core-owned sessions. No arbitrary PID can be submitted through IPC. One trusted-sender read-only Usage IPC method exposes global data to the main renderer; GraphQL exposes the same typed snapshot. Sampling is on demand, coalesced and throttled to five seconds; no background analytics or automatic killing. Peaks are sampled current-app-lifetime peaks and are labeled accordingly.

The global Usage view uses a compact neutral engineering table, SVG icons and existing Pure Light/Pure Dark tokens. Canvas remains the default. Unavailable metrics display an em dash with explanation, not zero or decorative state labels.

Correct the discovered Terminal suspend claim: node-pty pause controls output flow, not guaranteed OS process suspension. Until a verified process-suspension implementation exists, expose suspension unavailable and reject it without changing the ACTIVE state.

Optimization is measurement-led: Gate 8 renderer build measured 492.18 kB (151.76 kB gzip). Inspect the Browser origin helper's barrel import; if separating its dependency-free entry actually reduces the measured bundle, keep the focused change. Do not add speculative freezing/process cleanup policies.

Acceptance: adversarial sampler inputs and CPU deltas/PID reuse; real Windows counters for a test-owned child; Core project/session/context aggregation with restart; trusted IPC denial; Electron Usage rendered in both themes with a synthetic Browser process and no external providers; complete quality gates, production smoke and measured before/after bundle evidence.
