# Visual and reference-gap audit boundary

HEADED_UI_AUDIT = BLOCKED_BY_ENVIRONMENT. The native UI tool failed during Windows sandbox initialization, including after reset. No current screenshot, eye-tracking, five-second participant test, actual wrong-choice attempt, measured clicks or visual usability score was obtained. A responding native window handle and a process tree establish launch, not visual qualification. [R02/R04]

The user's report that Conversation feels confusing/tiring and Terminal looks poor is retained as a real usability hypothesis. This audit does not dismiss it on the strength of previous green reports. It also does not pretend source inspection reproduces that experience.

| Required visual observation | Current evidence |
| --- | --- |
| First visual target, reading width, header/composer weight | NOT_TESTED in current headed UI. |
| White surfaces, borders, spacing, nested-card appearance | NOT_TESTED; no screenshot-based visual judgment. |
| Scrolling and long-message readability | NOT_TESTED; code mounts the whole returned timeline without virtualization. |
| Primary action and competing actions | Source shows primary Send, secondary Prepare, Context and provider controls; relative visual prominence NOT_TESTED. |
| Run/Result cognitive competition | Source presents local messages, operational Run cards and Result Sources in one log; user comprehension NOT_TESTED. |
| Terminal empty/starting/output states | Source exposes explicit Start, status, shell/PID, project/cwd and Interrupt/Close; visual appearance NOT_TESTED. |
| xterm reading/cell dimensions | Code uses 12/13px font and ResizeObserver; actual readable layout/resize NOT_TESTED. |
| Unfamiliar-user five-second test | NOT_TESTED; no participant score fabricated. |
| Three-cycle headed ping-pong | NOT_TESTED; three actual backend Shell cycles are separate evidence. |

Code references: E01/E07/E15/E16/E36/E40. The structural friction hypotheses are ranked in TOP_FRICTIONS.md; they are not ranked participant observations.

The supplied request describes a reference experience with agent narrative, visible work, continuing input, project path and session identity. The current-system comparison below uses those criteria without copying or proposing its design.

| Reference criterion | Free Terminal path today | Codex/Claude executor path today |
| --- | --- | --- |
| Immediacy | Explicit Start after selecting/opening node; actual latency/clicks unmeasured. | Handoff, profile, preview and authorization procedures; actual clicks unmeasured. |
| Readability / visual hierarchy | NOT_TESTED. | NOT_TESTED. |
| Session identity | Local PTY UUID/PID and cwd; OS process stops at shutdown. | Run/session metadata; Codex additionally persists official vendor UUID. |
| Interactivity | Arbitrary input bytes forwarded to live Shell. | Ignored stdin; one batch invocation per Run. |
| Visible progress | Native output through xterm; rendering unobserved. | Raw output log plus operational Run lifecycle; current headed presentation unobserved. |
| Agent narrative | A manually launched CLI could emit text through free Shell; not exercised/qualified here. | Actual Codex narrative in log, omitted from imported Result Source. |
| Project awareness | Start cwd comes from project. | CLI cwd/sandbox and immutable context-file path come from reviewed execution. |
| Continuity | Core-owned process survives view detach by code; navigation not dogfooded. | Codex guarded official resume starts another child; live resume not tested. Claude resume absent. |
| Command freedom | No Handoff/Source/agent choice needed to write ordinary commands; safe core echo observed. | Reviewed instruction to selected adapter; no free interactive input stream. |
| Direct agent launch choice | No Codex/Claude selector inside TerminalSurface. Manual shell launch is technically distinct and unqualified. | Primary Codex/Claude choices launch batch executors after review. |

E01/E09/E11/E13/E16/E21; R01/R03. No numeric visual/reference-gap score is justified by these observations. No redesign or implementation pass is included.
