# Terminal / Agent product issues

Records distinguish product changes from qualification limits. Test results do not substitute for live UX or resource observations.

## TAP-01

ID: TAP-01

DOMAIN: Creation

SEVERITY: HIGH

OBSERVED: A free Shell required a Canvas node and separate Start.

ROOT_CAUSE: Foundation prototype routed Shell creation through Canvas.

CHANGE: Project Terminal creates a real free PTY without a node.

SECURITY_IMPACT: Existing PROCESS_START and project ownership retained.

RESOURCE_IMPACT: One explicit PTY per Shell.

VALIDATION: Headed prompt + Canvas node inventory.

STATUS: FIXED

## TAP-02

ID: TAP-02

DOMAIN: Identity

SEVERITY: HIGH

OBSERVED: Agent list exposed UUID fragments as primary names.

ROOT_CAUSE: Backend identity doubled as presentation identity.

CHANGE: Deterministic names, local rename, type/state/time.

SECURITY_IMPACT: No identity or scope changes on rename.

RESOURCE_IMPACT: No model naming call.

VALIDATION: Core metadata and headed rename.

STATUS: FIXED

## TAP-03

ID: TAP-03

DOMAIN: Narrative

SEVERITY: HIGH

OBSERVED: Agent response required a Run/Result detour.

ROOT_CAUSE: Foundation panel exposed runs before narrative.

CHANGE: Response and multi-task timeline are primary.

SECURITY_IMPACT: Escaped official stored text, Result pointer retained.

RESOURCE_IMPACT: No summary invocation or raw-log preload.

VALIDATION: Real Codex narrative and Result association.

STATUS: FIXED

## TAP-04

ID: TAP-04

DOMAIN: Review

SEVERITY: HIGH

OBSERVED: Technical contract details dominated preparation.

ROOT_CAUSE: Foundation view mixed human review and provenance.

CHANGE: Quick task/project/context/permission review with exact Details.

SECURITY_IMPACT: Same immutable Handoff/contract and dispatch guard.

RESOURCE_IMPACT: No automatic recompilation or execution.

VALIDATION: Source-selection, hash/drift and real artifact checks.

STATUS: FIXED

## TAP-05

ID: TAP-05

DOMAIN: Rendering

SEVERITY: HIGH

OBSERVED: Hidden Canvas Terminal surfaces could retain xterm.

ROOT_CAUSE: Visibility was not part of viewport ownership.

CHANGE: Canvas visibility context prevents hidden Terminal mounts.

SECURITY_IMPACT: No executor change.

RESOURCE_IMPACT: Visible Shell only; idle agents import no terminal instance.

VALIDATION: Headed xterm counts and switching.

STATUS: FIXED

## TAP-06

ID: TAP-06

DOMAIN: Output lifecycle

SEVERITY: HIGH

OBSERVED: Late detach could end a replacement view stream.

ROOT_CAUSE: Sender/session stream key did not identify the view lease.

CHANGE: Subscription UUIDs, session-qualified keys, ownership validation.

SECURITY_IMPACT: Trusted main-frame and owned Shell/node guards preserved.

RESOURCE_IMPACT: Old cleanup releases only its own observer.

VALIDATION: IPC race/idempotence coverage and repeated headed switches.

STATUS: FIXED

## TAP-07

ID: TAP-07

DOMAIN: Focus

SEVERITY: MEDIUM

OBSERVED: Closing the launcher restored focus away from the task.

ROOT_CAUSE: Modal cleanup and initial focus ran in the wrong order.

CHANGE: Focus after authoritative hydration and launcher closure.

SECURITY_IMPACT: No action dispatch from focus.

RESOURCE_IMPACT: No process effect.

VALIDATION: Headed ready-input assertion.

STATUS: FIXED

## TAP-08

ID: TAP-08

DOMAIN: Draft continuity

SEVERITY: HIGH

OBSERVED: The first product build lost a draft on Shell/agent switching.

ROOT_CAUSE: A stale list snapshot hydrated the remounted input and overwrote durable text.

CHANGE: Authoritative detail hydration before enabling input; guarded persistence and switch flush.

SECURITY_IMPACT: Draft remains local until explicit review.

RESOURCE_IMPACT: Local metadata I/O only.

VALIDATION: Original failure retained; corrected headed switching/close/restart passed.

STATUS: FIXED

## TAP-09

ID: TAP-09

DOMAIN: Close durability

SEVERITY: HIGH

OBSERVED: Debounced final typing could precede window closure.

ROOT_CAUSE: Agent draft was outside the existing close flush registry.

CHANGE: Register agent draft with the existing continuity close gate.

SECURITY_IMPACT: Close fails closed when durable saving fails.

RESOURCE_IMPACT: No executor start during flush.

VALIDATION: Core persistence and headed close/restart.

STATUS: FIXED

## TAP-10

ID: TAP-10

DOMAIN: Metadata reads

SEVERITY: MEDIUM

OBSERVED: Session refresh could materialize captured Source payloads.

ROOT_CAUSE: Generic Source list selected all columns.

CHANGE: Source-header projection; idle detail does not poll full run history.

SECURITY_IMPACT: No context selection or trust changes.

RESOURCE_IMPACT: No payload read in session-list projection.

VALIDATION: Projection assertion + resource samples.

STATUS: FIXED

## TAP-11

ID: TAP-11

DOMAIN: Resource retention

SEVERITY: MEDIUM

OBSERVED: A huge single output line exceeded a line-only scrollback bound.

ROOT_CAUSE: Raw cache was bounded only by newline count.

CHANGE: UTF-16 ceiling with surrogate-safe tail; complete disk log retained.

SECURITY_IMPACT: Raw Shell semantics and saved evidence retained.

RESOURCE_IMPACT: At most 1,048,576 code units in raw scrollback per PTY.

VALIDATION: Long Unicode-line/log preservation test.

STATUS: FIXED

## TAP-12

ID: TAP-12

DOMAIN: Exit lifecycle

SEVERITY: MEDIUM

OBSERVED: Output iterators could wait after the PTY exited.

ROOT_CAUSE: Output streams lacked exit completion.

CHANGE: Drain queued final bytes, detach listeners, close on EXIT.

SECURITY_IMPACT: No stored PID operations.

RESOURCE_IMPACT: Ended streams release ownership and callback references.

VALIDATION: Output draining and disposal test.

STATUS: FIXED

## TAP-13

ID: TAP-13

DOMAIN: Theme

SEVERITY: MEDIUM

OBSERVED: A visible xterm could retain its initial theme after a change.

ROOT_CAUSE: Theme values were read only on mount.

CHANGE: Observe root appearance changes and update the visible instance.

SECURITY_IMPACT: No input/action inference.

RESOURCE_IMPACT: One observer per visible Shell, disposed with it.

VALIDATION: Three-theme headed qualification.

STATUS: FIXED

## TAP-14

ID: TAP-14

DOMAIN: History truth

SEVERITY: MEDIUM

OBSERVED: A retained live flag could resize an ended Shell.

ROOT_CAUSE: Resize/input closures captured initial liveness.

CHANGE: Use current authoritative live state; stop historical cursor blinking.

SECURITY_IMPACT: Historical PID is never used to act.

RESOURCE_IMPACT: No failed resize polling against a dead process.

VALIDATION: Historical Shell and theme/restart qualification.

STATUS: FIXED

## TAP-15

ID: TAP-15

DOMAIN: Response bounds

SEVERITY: MEDIUM

OBSERVED: A long primary response could be silently excerpted.

ROOT_CAUSE: UI bound lacked full saved text/partial indicators.

CHANGE: Full saved-response disclosure and authoritative partial/bounded labels.

SECURITY_IMPACT: Markup remains escaped; no generated actions.

RESOURCE_IMPACT: No summary model.

VALIDATION: Untrusted markup and long/partial response presentation tests.

STATUS: FIXED

## TAP-16

ID: TAP-16

DOMAIN: Status clarity

SEVERITY: MEDIUM

OBSERVED: General header claimed no external account requests while an agent ran.

ROOT_CAUSE: Terminal inherited a general-view subtitle.

CHANGE: Terminal-specific identity subtitle.

SECURITY_IMPACT: Availability is not an authentication badge.

RESOURCE_IMPACT: No network or model effect.

VALIDATION: Headed Terminal screenshots.

STATUS: FIXED

## TAP-17

ID: TAP-17

DOMAIN: Visual/live experience

SEVERITY: MEDIUM

OBSERVED: Markdown is literal and narrative normally arrives when the batch finishes.

ROOT_CAUSE: Foundation captures completed structured messages, without a streaming renderer.

CHANGE: Primary body typography and full saved text improve readability.

SECURITY_IMPACT: Safe text boundary retained.

RESOURCE_IMPACT: Avoids invented progress and extra models.

VALIDATION: Observed UI; not a rich Markdown or live tool-progress qualification.

STATUS: OPEN

## TAP-18

ID: TAP-18

DOMAIN: Navigation terminology

SEVERITY: MEDIUM

OBSERVED: WorkSession recents and Terminal sessions still share a word.

ROOT_CAUSE: Existing navigation vocabulary.

CHANGE: Project-local Terminal scope and explicit ownership document.

SECURITY_IMPACT: No cross-identity migration.

RESOURCE_IMPACT: No extra global subsystem.

VALIDATION: Observed app hierarchy.

STATUS: OPEN

## TAP-19

ID: TAP-19

DOMAIN: Scale/resource stress

SEVERITY: MEDIUM

OBSERVED: Long histories and sustained output flooding are not qualified here.

ROOT_CAUSE: The scope is focused productization and bounded normal-use observation.

CHANGE: Header-only refresh, bounded scrollback and lazy xterm reduce known costs.

SECURITY_IMPACT: No raw logs published or automatically sent.

RESOURCE_IMPACT: Disk-write backlog/history pagination still need dedicated stress work.

VALIDATION: Normal-use samples do not certify unbounded workloads.

STATUS: OPEN

## TAP-20

ID: TAP-20

DOMAIN: CLI availability

SEVERITY: LOW

OBSERVED: Claude CLI and physical IME are not available/qualified in this environment.

ROOT_CAUSE: Host/tool environment and scope.

CHANGE: Unavailable choice is explicit; no installation or invented live behavior.

SECURITY_IMPACT: No account claim or unsupported resume.

RESOURCE_IMPACT: Zero Claude invocation.

VALIDATION: Structural Claude tests; IME simulation only.

STATUS: OPEN_ENVIRONMENT


## TAP-21

ID: TAP-21

DOMAIN: Completion navigation qualification

SEVERITY: HIGH

OBSERVED: Two earlier live automation checkpoints found another view after completion.

ROOT_CAUSE: Unresolved; the local app has explicit navigation handlers, and this pass did not establish which external/user/automation event caused the change.

CHANGE: Retain original failures; preserve the completed Runs without repeated dispatch; qualify active background switching, Stop and restart separately.

SECURITY_IMPACT: No extra dispatch or scope grant was observed.

RESOURCE_IMPACT: No model retry was generated by the product.

VALIDATION: Real completed Run records and later separate lifecycle checks; completion-focus qualification remains inconclusive.

STATUS: OPEN_QUALIFICATION_ANOMALY


## Final polish follow-up (baseline 7f3005e)

Original records above remain historical evidence.

| Existing finding | Follow-up status | New evidence / change |
|---|---|---|
| TAP-17 literal Markdown / batch narrative | PARTIAL | Required safe Markdown/code rendering FIXED; token streaming intentionally not simulated. Actual state/elapsed fallback added. |
| TAP-18 WorkSession / AgentSession vocabulary | FIXED | Session copy; distinct Terminal/Agents primary navigation and kind-filtered lists. |
| TAP-19 history / resource qualification | PARTIAL | 20/50 synthetic turns, numeric scroll restore, no upward auto-scroll yank passed. Large working sets retained; no heap/EV14 claim. |
| TAP-20 Claude / physical IME | PARTIAL | Unavailable display improved; Claude not installed, physical IME and real human trials NOT_QUALIFIED. |
| TAP-21 completion navigation anomaly | NOT_REPRODUCED | Two real completions plus ten synthetic cases across five surfaces stable; historical cause remains unproven and original failures retained. |

### TAP-22 — Stop before adapter registration

DOMAIN: AGENT UX / READINESS

SEVERITY: HIGH

OBSERVED: Clicking Stop immediately after approved start produced a task error while Run remained active; the failed harness later closed and interrupted it.

ROOT_CAUSE: Run RUNNING is recorded before the adapter process is registered; Stop could be offered before that owned process exists.

CHANGE: A derived canStop flag requires an ACTIVE project-owned terminal record and live RunService ownership. The existing Stop action is disabled until ready.

SECURITY_IMPACT: No grants, new channels or arbitrary PID action; existing ownership/authorization unchanged.

RESOURCE_IMPACT: Metadata boolean only; no execution allocation.

VALIDATION: Delayed-launch unit test and actual Codex owned-tree Stop PASS; one additional real invocation explicitly counted.

STATUS: FIXED
