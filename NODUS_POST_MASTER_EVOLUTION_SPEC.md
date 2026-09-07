# NODUS --- POST-MASTER EVOLUTION SPEC

**Baseline:** `MASTER_SPEC.md`\
**Status:** Approved post-Master delta\
**Date:** 2026-09-05

> Anything not explicitly changed by this specification continues to be
> governed by `MASTER_SPEC.md`.

## 0. Constitution

This document is a delta, not a replacement for the Master Spec.

Frozen principles remain: - "This product connects thinking to
execution. It does not automate software development." - "visual
presence ≠ live process" - "Context is compiled, not copied." - No
internal LLM, embeddings, vector DB, RAG, AI supervisor, AI judge, AI
summarizer, AI router, or hidden AI planner. - External AI remains in
conventional web conversations and official coding CLIs. - Nodus remains
deterministic local-first infrastructure.

Conflict rule: an implementation agent MUST NOT silently change a frozen
requirement. A real contradiction becomes `SPEC CONFLICT` and requires
human decision.

Loop used for this delta:

`INVENTORY → COMPLETENESS → CROSS-MODULE CONSISTENCY → FEASIBILITY → UX/DESIGN → SECURITY/RECOVERY/PERFORMANCE → ACCEPTANCE/TESTS → DEPENDENCIES → SPEC AUDIT`

------------------------------------------------------------------------

# 1. Design research foundation

Nodus translates established desktop-design principles; it does not
clone a single product.

### Apple HIG

Used for desktop hierarchy, sidebars, toolbars, menus, popovers,
typography, dark appearance, motion, control sizing, and accessibility.

Design consequences: - sidebar is navigational and collapsible; -
transient information prefers popovers over permanent panels; - toolbars
expose frequent actions without overcrowding; - typography uses
restrained hierarchy rather than excessive bold; - Light/Dark are
designed intentionally rather than inverted; - reduced motion is
respected; - focus, contrast, text legibility, and control sizing are
explicit requirements.

Sources: -
https://developer.apple.com/design/human-interface-guidelines/sidebars -
https://developer.apple.com/design/human-interface-guidelines/toolbars -
https://developer.apple.com/design/human-interface-guidelines/menus -
https://developer.apple.com/design/human-interface-guidelines/popovers -
https://developer.apple.com/design/human-interface-guidelines/typography -
https://developer.apple.com/design/human-interface-guidelines/motion -
https://developer.apple.com/design/human-interface-guidelines/accessibility

### Figma

Used for spatial editing, direct manipulation, frames/groups,
autosave/checkpoint mental model, and non-destructive restoration.

Source: -
https://help.figma.com/hc/en-us/articles/360038006754-View-a-file-s-version-history

### React Flow / XYFlow

Used for the Canvas performance contract: memoized custom nodes/edges,
stable callbacks/objects, granular subscriptions, and restrained
edge/style complexity.

Source: - https://reactflow.dev/learn/advanced-use/performance

### Fluent 2 + WCAG 2.2

Used for keyboard navigation, visible focus, semantic hierarchy,
contrast, and accessibility.

Sources: - https://fluent2.microsoft.design/accessibility -
https://www.w3.org/TR/WCAG22/ -
https://www.w3.org/WAI/WCAG22/Understanding/focus-appearance.html

### Electron

Used for remote-content security: no Node integration for remote
content, context isolation, sandboxing, permission handlers, constrained
navigation/windows, and safe privileged boundaries.

Sources: - https://www.electronjs.org/docs/latest/tutorial/security -
https://www.electronjs.org/docs/latest/tutorial/context-isolation

------------------------------------------------------------------------

# 2. Appearance & Design System

## 2.1 Theme model

``` text
appearance = LIGHT | DARK | SYSTEM
darkTone   = GRAPHITE | TRUE_BLACK
```

### Pure Light

-   genuinely neutral white/light surfaces;
-   no blue-tinted "AI SaaS" white;
-   hierarchy through subtle surface/border differences;
-   sufficient contrast for secondary/disabled text.

### Graphite Dark

Default dark tone: - comfortable neutral near-black; - layered
surfaces; - no purple/blue gradient identity; - avoid low-contrast
gray-on-gray.

### True Black

Optional: - real near-black foundational surface; - hierarchy remains
visible through tonal steps, borders, spacing, and elevation; - same
accessibility bar as Graphite.

### System

Follows OS appearance. When OS is dark, the selected `darkTone` applies.

## 2.2 Color semantics

Main UI is predominantly monochrome.

Operational colors only: - Running: green - Waiting: amber - Blocked:
orange - Failed/destructive: red

Color MUST NOT be the only state indicator. Diagram content may use
broader colors.

## 2.3 Typography

Defaults: - UI: Geist - Terminal/code: JetBrains Mono

Settings may expose reliable built-ins, System Font, and installed fonts
if cross-platform loading is robust.

Baseline: - Project title \~20px/600 - Node title \~13px/550--600 -
Sidebar \~14px/450--500 - Section label \~11px/550 - Body \~13px/400 -
Metadata \~11px/400 - Terminal 12--13px mono

Avoid Thin/Light weights at small sizes.

## 2.4 Density

`Compact | Comfortable (default) | Spacious`

Density changes controlled tokens, never global CSS zoom.

## 2.5 Tokens

One token system governs spacing, radii, typography, surfaces, borders,
elevation, motion, icon sizes, control heights, focus rings, and
operational colors.

Functional radius baseline: 6 / 8 / 12 / 16.

## 2.6 Motion

Targets: - hover 100--150ms - selection \~120ms - popover/menu
150--200ms - sidebar \~200ms - handoff pulse \~250ms

Respect `prefers-reduced-motion`.

## 2.7 Component language

The macOS-inspired finish applies to ALL interactive components:
buttons, icon buttons, selects, dropdowns, fields, tooltips, menus,
modals, popovers, checkboxes, switches, tabs, segmented controls,
command palette, toolbar, scrollbar, toast, focus, hover, pressed,
disabled, and destructive states.

This means familiar desktop behavior and refinement, not literal Apple
asset copying.

------------------------------------------------------------------------

# 3. Desktop Shell & Sidebar

Canonical sidebar:

``` text
NODUS

PROJECTS
▱ Nodus
▱ Sentinela
▱ Serra Club

GENERAL
◉ Usage
[official GitHub mark] GitHub
⌘ Integrations

FIXADOS
Gate 7 — Canvas
Master Architecture

RECENTES
Visual identity refinement
Execution Profiles
Conversation Bridge
Browser Runtime

[bottom]
⚙ Settings                 Gabriel [avatar]
```

Rules: - selected row gets the primary rounded selection surface;
ordinary rows stay plain; - Settings fixed at bottom; - avatar is
user-editable local Nodus profile; initials fallback; - sidebar
collapses to compact icon rail; - Focus Mode hides it; - narrow windows
may auto-collapse it; - removing a Project from Nodus does not delete
its repository/folder.

Sessions represent historical work context, not live-process truth.
Titles are human-editable with deterministic fallback. Recent/pinned
session restores visual/work context but never pretends dead processes
are alive.

Favorites exist through Project Context / Command Palette, not a new
permanent sidebar section.

------------------------------------------------------------------------

# 4. Canvas

Canvas is the protagonist.

Required: - pan/zoom; - drag/resize nodes; - minimap; - multi-select and
selection rectangle; - semantic operational connections; - undo/redo; -
autosave; - snap guides; - align/distribute; - Frames/Groups; -
contextual toolbar; - View/Edit; - Fit Canvas / Overview.

Default background: subtle Dots. Settings: Dots/Grid/Plain, intensity,
snap guides, connection animation, minimap opacity.

## View vs Edit

**View:** work inside nodes.\
**Edit:** manipulate spatial structure.

Content interaction must remain possible in View. Edit governs
structure, not whether terminal/note/browser contents function.

Autosave is continuous/debounced. `Cmd/Ctrl+S` forces immediate
persistence/checkpoint.

Undo/Redo: - `Cmd/Ctrl+Z` - `Shift+Cmd/Ctrl+Z`

Reversible visual deletion uses Undo where practical.

Removing a node with active process must distinguish: - Keep process
running - Stop process and remove - Cancel

## Frames / Groups

Approved. Frames organize named spatial areas and move children
together. They do not change context, execution, permissions, or process
ownership.

## Overview

`Cmd/Ctrl+1` should Fit Canvas when no unavoidable platform conflict
exists.

## Minimap

Small, low-opacity at rest, stronger on hover/focus, optional.

## Creation toolbar

Centered floating toolbar: Conversation / Terminal / Note / Diagram /
Files / Browser.

------------------------------------------------------------------------

# 5. Inspector & Transient Surfaces

Inspector is a right contextual panel: - closed when nothing useful is
selected; - opens for node/connection selection; - Canvas click closes
unless pinned; - `Cmd/Ctrl+I` toggles; - resizable and pinnable.

Node-specific configuration covers the relevant status,
executor/profile, permissions, context, connections, metadata,
Git/browser/diagram properties.

Multi-select Inspector offers align, distribute, group/frame, delete.

Surface hierarchy:

``` text
PERMANENT
Sidebar + Canvas

CONTEXTUAL
Inspector

TRANSIENT
Environment
Sources
Background Processes
Quick Look
Command Palette
Menus / Popovers

IMMERSIVE
Focus Mode
```

Do not show every secondary surface simultaneously.

------------------------------------------------------------------------

# 6. Environment, Sources & Background Processes

## Environment

Transient project context: Workspace / Repository / Branch / Changes /
Processes / Executor / Profile.

Raw OS/platform/path diagnostics leave primary header and go to Project
Info/Diagnostics.

## Sources

First-class deterministic context entity.

Types: File, Folder, Note, Diagram, Git diff, Git commit, Run result,
Conversation selection, Web source, Documentation URL, Repository
reference, External integration.

Sources can be selected, dragged to Canvas, and dragged to compatible
context destinations. Source membership never means automatic dispatch.

## Background Processes

Shows real runtime truth: - PID where available; - duration; - status; -
project/run ownership; - log availability.

Actions: Open Terminal / Interrupt / Stop / View Log.

Closing a visual terminal never implies killing the process.

------------------------------------------------------------------------

# 7. Quick Look & Focus Mode

Quick Look: - Space previews File/Source/Note/Diagram/Run
Result/diff/image; - read-only by default; - Space/Esc closes; - arrows
may navigate; - terminal/editor/input ownership of Space always wins.

Focus Mode: - universal; - same node instance/state; - hides sidebar and
secondary chrome; - exit restores exact previous viewport/selection.

Approved limited tabs:

Terminal: Terminal / Changes / Context / Run\
Conversation: Conversation / Sources / Handoffs\
Browser: Browser / Sources / Activity\
Files: Files / Changes / Git\
Diagram: Canvas / Structure / Sources where applicable

It must not become a generic mini-VS Code.

------------------------------------------------------------------------

# 8. Node Visual Language

Every node type must be identifiable by structure before title.

Conversation: provider identity + real session/capture state.\
Terminal: real xterm-like terminal structure.\
Note: notebook/paper structure.\
Files: explorer structure + Git state.\
Diagram: whiteboard structure.\
Browser: browser chrome + actual content.

Restricted customization only: size, density, title, icon, frame/group,
small tag/accent where justified. No arbitrary node-background theming.

------------------------------------------------------------------------

# 9. Diagram / Structured Whiteboard

Approved tools: - rectangle; - rounded rectangle; - circle/ellipse; -
diamond; - line; - arrow; - text; - freehand; - frames/groups; -
images/screenshots.

Interactions: - double-click shape to type; - free text; - relationship
labels; - resize; - rotate; - align/distribute; - multi-select; -
undo/redo; - zoom; - copy/duplicate.

Expanded editor fills most of the window; Esc returns.

Internal model remains structured and exports deterministic text.

Critical invariant:

> Diagram relationship ≠ Nodus operational connection.

Diagram lines never execute or trigger a Handoff/Flow. Separate data
types, rendering layers, inspectors, and commands.

------------------------------------------------------------------------

# 10. Operational Connections

Creation: 1. drag handle; 2. Connect/Draw tool; 3. context menu; 4.
Inspector.

While drawing, compatible destinations highlight and the line snaps.
Drop on empty Canvas offers target/create destination.

Routing: Smooth default / Straight / Step.

Operational semantics: Handoff / Result / Flow (future gate).

Connection Inspector configures context policy, e.g. Instruction,
Decisions, Selected messages, Notes, Files, Git status/diff, Previous
results, Diagram.

Connection policy only defines eligibility/defaults. Actual dispatch
still goes through Handoff Preview.

------------------------------------------------------------------------

# 11. Context, Handoff & Provenance

Handoff Preview shows estimated context, included/excluded items,
provenance, destination/profile, Edit Context, Send.

Use `estimatedTokens`, never misleading `tokensUsed` unless
authoritative provider data exists.

Every dispatched Handoff gets immutable Context Manifest data: -
sourceType; - origin; - path/URL/id; - timestamp; - byte size; -
estimated tokens; - hash; - selected range; - Git revision; - inclusion
reason; - snapshot artifact.

Historical dispatch must show exact prior content even after the current
file changes.

Clipboard is deterministic: - text → Note/Text choice; - path → File
Reference/Source; - URL → Browser/Source; - image → Diagram asset; -
multiple files → Files/Source selection.

Ambiguity gets a small menu, not AI classification.

Universal language: - Open With = choose surface; - Send To = Handoff; -
Use As = Source/Context/etc.

------------------------------------------------------------------------

# 12. Execution Profiles

Human chooses provider/executor, model, reasoning/effort, sandbox, and
permissions.

Adapters expose capabilities dynamically. Unsupported settings are
hidden/disabled rather than faked.

Potential profiles: Quick / Deep Work / Review / Custom.

Run stores immutable config snapshot.

A profile can request a permission mode but cannot escalate beyond
Permission Center policy.

------------------------------------------------------------------------

# 13. Executable Notes

Markdown remains canonical.

Explicit executable checkbox states: TODO / RUNNING / DONE / BLOCKED /
SKIPPED.

Rules: - deterministic parser; - no AI planner; - Nodus never invents
the next task; - progression follows explicit human-written
sequence/configuration; - blocked stops and notifies; - item execution
links to auditable Run/Handoff; - executor/profile is explicit.

Executable Note and Nodus Flow remain distinct concepts.

------------------------------------------------------------------------

# 14. Event Lifecycle

Provider-specific events translate into provider-independent Nodus
events.

Families: - RUN_STARTED / WAITING / COMPLETED / FAILED / INTERRUPTED -
CHECKLIST_ITEM_STARTED / COMPLETED / BLOCKED - HANDOFF_SENT / FAILED -
VALIDATION_STARTED / PASSED / FAILED - PERMISSION_REQUESTED / GRANTED /
DENIED - notification/activity/resource events as needed.

One service owns state transitions. Illegal transitions are rejected.

------------------------------------------------------------------------

# 15. Notification Service & Center

Notification Service subscribes to Event Bus and can deliver: - Canvas
status; - in-app toast; - Activity; - native OS notification.

High-value events: - agent started; - agent completed; - waiting for
input; - failed; - conversation response/session event when reliably
detectable; - validation result; - permission request; - important Git
result.

Severity: - Informational → normally Activity/in-app - Success → in-app,
optional OS - Attention → OS eligible - Error → OS eligible

Not every internal event deserves a notification.

Anti-spam: - coalesce; - group; - rate-limit low-value noise; - never
notify every command/tool call.

Preferences: - global; - project override; - Off / In-app / System; -
Normal / Important only / mute duration / mute project.

Nodus respects OS Focus/DND.

Notification deep link: `Project → Session → Node → Run/Event`

Historical/dead target opens historical result, never fake live state.

Activity is durable history; Notification is delivery. Dismissing
notification never deletes Activity.

------------------------------------------------------------------------

# 16. Activity & Usage

Activity is concise durable event history, not a duplicate terminal log.

Usage is deterministic: - session time; - sessions/project; -
current/peak RAM; - truthful process state; - context transferred; -
estimated tokens; - estimated reused/avoided; - CPU/RAM.

No AI quality scoring.

Optional minimal status strip may show branch, active-process count,
persistence state, resource warning. It must remain compact/hideable.

------------------------------------------------------------------------

# 17. Session Restore, Layouts & History

Persist session/project, viewport/zoom, nodes, panels, selected Sources,
drafts, and relevant visual state.

Restart reconciles actual processes: dead → STOPPED/ORPHANED. Never
silently respawn.

Concept separation: - Session = historical work; - Template = reusable
starting arrangement; - Layout = visual arrangement; - History = state
over time.

Layout stores positions/sizes/groups/viewport/panels, never live
process/auth/Run state.

Canvas History has in-memory Undo/Redo plus persistent checkpoints.

Before restoring an old checkpoint, snapshot current state so restore
remains reversible. Named versions are protected from cleanup.

------------------------------------------------------------------------

# 18. Permission Center

Policy: ALLOW / ASK / DENY.

Safe scopes: once / session / project / global.

Presets: Restricted / Standard / Trusted.

Underlying capabilities remain visible.

Even Trusted protects high-risk actions such as: - outside-workspace
writes; - destructive Git / force push; - sensitive upload/download; -
external protocols; - credential changes.

------------------------------------------------------------------------

# 19. Recovery & Persistence

Maintain: - clean shutdown marker; - debounced structural persistence; -
drafts/recovery journal; - disk-backed artifacts; - crash
reconciliation.

After crash: - recover visual state/drafts; - reconcile processes; -
never rerun commands automatically; - explain what recovered and what is
no longer alive.

Approved durability direction remains SQLite + Drizzle, large artifacts
on filesystem, WAL, synchronous FULL for critical metadata, batched
Usage/resource writes.

------------------------------------------------------------------------

# 20. Electron / Browser Security

Remote content: - Node integration disabled; - context isolation
enabled; - renderer sandboxing enabled where applicable; - permission
handlers; - constrained navigation/new windows; - no untrusted
`openExternal`; - no web content automatically becoming terminal
instruction.

Personal/conversation browser, agent browser, and CLI auth remain
isolated.

------------------------------------------------------------------------

# 21. Settings

Global/User: theme, dark tone, fonts, text size, density, motion,
shortcuts, language, window behavior, notifications.

Project: workspace, repository, Sources, Git prefs, permissions, browser
allowlist, resource budget, default Execution Profile.

Session/Node: contextual/transient.

Run: immutable snapshot.

Project override wins over Global where appropriate.

Settings Search is local/fuzzy by title, description, aliases, keywords
and shows Global/Project scope.

------------------------------------------------------------------------

# 22. Command Palette & Keyboard

`Cmd/Ctrl+K` is Command Palette + Universal Search.

Central command registry powers menus, shortcuts, palette, and context
actions.

Search includes commands, projects/sessions, files/sources, settings,
recent commands, favorites.

Structured/FTS search precedes any deferred vector experiment.

Baseline shortcuts: - C Conversation - T Terminal - N Note - D Diagram -
F Files - B Browser - Cmd/Ctrl+K Palette - Cmd/Ctrl+Z Undo -
Shift+Cmd/Ctrl+Z Redo - Cmd/Ctrl+S force persist/checkpoint - Cmd/Ctrl+I
Inspector - Cmd/Ctrl+1 Fit Canvas - Space Quick Look when safe - Esc
close transient/exit Focus - Cmd/Ctrl+D duplicate compatible selection

All are context-aware; text editor/terminal/input ownership wins.

------------------------------------------------------------------------

# 23. Accessibility Contract

MUST: - keyboard navigation; - visible focus; - correct focus
restoration after menus/dialogs/popovers; - WCAG AA contrast for
ordinary text; - state not encoded by color alone; - semantic labels for
icon-only controls; - reduced motion; - text scaling without clipping
critical actions; - tests in Pure Light, Graphite, True Black; - avoid
focus obscuration.

Focus indicator should be clearly visible and target roughly a 2
CSS-pixel-equivalent perimeter/area with adequate contrast.

------------------------------------------------------------------------

# 24. Import / Export / Backup

Versioned `.nodus`-like bundle may include: manifest, Canvas, Layouts,
Notes, Diagrams, Sources metadata, project settings, optional
Sessions/Handoffs/Run metadata/artifacts.

Default excludes: repository code, tokens, cookies, provider auth,
credential vault, browser profiles, sensitive terminal logs.

Logs/artifacts opt-in.

Bundle has schemaVersion and import preview.

------------------------------------------------------------------------

# 25. First Run & Onboarding

No SaaS tutorial wizard.

``` text
NODUS
Open a project

[Open folder…]
[Clone repository…]

Recent
```

Detect Git/CLIs and expose via Environment.

Contextual learning uses short one-time hints for first Connection,
Inspector, Focus Mode, Handoff Preview, etc. Never blocks work.

------------------------------------------------------------------------

# 26. Diagnostics, Updates & i18n

Hidden Developer/Diagnostics Mode: event stream, GraphQL,
process/session IDs, adapter capabilities, browser partitions,
DB/migrations, performance samples, persistence/recovery status.

Updates may be checked automatically; install requires consent unless a
later explicit packaging policy changes this.

Architecture is i18n-ready from start. Initial languages: PT-BR + EN.
User-authored content is never auto-translated.

------------------------------------------------------------------------

# 27. Nodus Flow

Future approved evolution after foundations.

Model: `EVENT → CONDITION → ACTION`

Triggers: Manual, Checklist item, Run completed/failed, File changed,
Git state changed.

Actions: Run executor, Run command, Create Handoff, Browser action, Run
validation, Activity, Notify.

Control: Then / If / On success / On failure / Stop / Wait for human.

OUT: generic automation marketplace, arbitrary JS by default, public
webhook platform, generic SaaS clone, AI workflow generator/router,
uncontrolled arbitrary loops.

Nodus Flow does not alter the constitutional rule against autonomous
software development.

------------------------------------------------------------------------

# 28. Performance Contract

Targets, not marketing promises: - menu/palette opening target ≤100ms
after input; - normal Canvas aims for 60fps; - supported stress behavior
should remain usable around ≥30fps; - reference benchmark: 100 complex
nodes + 200 edges; - stress benchmark: 300+ nodes to measure actual
limit.

Rendering MUST: - memoize custom nodes/edges; - keep callbacks stable; -
memoize configuration objects; - use granular state selectors; - avoid
broad nodes/edges subscriptions; - isolate PTY output; - isolate Usage
samples; - bound terminal scrollback; - disk-back large logs; -
benchmark edge animation/shadow cost.

Measure cold start, project open, Canvas frame time, command latency,
PTY latency, RAM, CPU, recovery, checkpoint duration.

Performance-budget failure is a regression.

------------------------------------------------------------------------

# 29. Cross-module resolutions

1.  View/Edit governs spatial structure, not whether node content can
    function.
2.  Focus Mode preserves a return snapshot when a notification navigates
    elsewhere.
3.  Session restore never equates visual node presence with live
    process.
4.  Source membership never equals automatic Handoff inclusion.
5.  Execution Profile cannot override Permission Center.
6.  Executable Notes and Nodus Flow remain separate.
7.  History, Session, Layout, and Template remain separate.
8.  Diagram relationship and operational Connection are separate
    data/render/command types.
9.  Activity is history; Notification is delivery.
10. Historical Handoff always points to immutable sent context, not
    current mutable files.

------------------------------------------------------------------------

# 30. Acceptance Matrix

## Design

PASS only if all three appearance modes are coherent, typography
hierarchy is consistent, density uses tokens, controls share states,
reduced motion works, and no generic AI-purple aesthetic appears.

## Sidebar

PASS only if hierarchy, collapse, compact rail, Focus hiding,
pins/recents, avatar fallback, and safe project removal work.

## Canvas

PASS only if
pan/zoom/move/resize/multi-select/frames/snap/undo/autosave/fit work and
PTY does not rerender the whole graph.

## Inspector

PASS only if contextual, resizable, pinnable, keyboard-toggleable,
focus-safe, and non-obligatory.

## Diagram

PASS only if drawing primitives, text, images, alignment, resize/rotate,
expanded editor, deterministic export, and operational-edge separation
work.

## Connections

PASS only if handles + Connect tool, target highlighting, empty-canvas
destination flow, routing, policy editing, and final Handoff Preview
work.

## Sources/Context

PASS only if approved Source types exist, selection/drag works, no
auto-dispatch occurs, provenance is immutable, and token wording is
truthful.

## Execution

PASS only if adapter capabilities drive UI, unsupported settings are not
faked, Run snapshot is immutable, and permission escalation is
impossible.

## Notifications

PASS only if start/completion/wait/failure delivery, grouping, project
overrides, DND, OS respect, and deep links work.

## Recovery

PASS only if clean/unclean shutdown, draft/structure recovery, process
reconciliation, no silent respawn, reversible restore, and critical
metadata crash tests pass.

## Accessibility

PASS only if keyboard, visible focus, focus restoration, contrast,
non-color-only states, reduced motion, and text scaling pass.

## Security

PASS only if remote Node integration is off, context
isolation/sandbox/permission handling are correct, navigation is
constrained, and web content cannot become privileged instruction
automatically.

## Performance

PASS only if benchmark results are recorded and Canvas-wide rerenders
from PTY/Usage are absent.

------------------------------------------------------------------------

# 31. Migration from current Nodus

Every existing subsystem is classified:

`KEEP | EXTEND | CHANGE | NEW | DEFERRED`

Likely KEEP: frozen principles, Core separation, GraphQL boundary,
PTY/process foundations, Event Bus, persistence baseline, adapter
neutrality, Git foundations.

Likely EXTEND: Canvas state, Settings, Activity, Usage, Connections,
Session persistence, Notifications, Diagram domain, Sources.

Likely CHANGE: prototype visual language, sidebar hierarchy, node
presentation, toolbar, header clutter, theme tokens, Inspector behavior.

Likely NEW: three-theme token system, Frames/Groups, Quick Look, Focus
Mode, Context Manifest UI, Notification Center, Execution Profiles UI,
whiteboard expansion, Permission Center, Layouts, Favorites, Diagnostics
Mode, Settings Search.

DEFERRED: vectors/semantic index, broad Flow marketplace, internal AI,
arbitrary node theming.

------------------------------------------------------------------------

# 32. Evolution Implementation Gates

EV-GATE 0 --- Audit current implementation\
EV-GATE 1 --- Design System & Shell\
EV-GATE 2 --- Navigation & Continuity\
EV-GATE 3 --- Canvas Interaction\
EV-GATE 4 --- Inspector & Connections\
EV-GATE 5 --- Node Visual Systems\
EV-GATE 6 --- Diagram Whiteboard\
EV-GATE 7 --- Context & Sources\
EV-GATE 8 --- Execution Profiles & Executable Notes\
EV-GATE 9 --- Environment / Processes / Activity / Usage\
EV-GATE 10 --- Notifications\
EV-GATE 11 --- Focus / Quick Look / Layouts / Favorites\
EV-GATE 12 --- Permissions / Recovery / Export\
EV-GATE 13 --- Accessibility / Performance / Polish\
EV-GATE 14 --- Full Regression & Product Audit

Each gate runs:

`IMPLEMENT → TYPECHECK/LINT/UNIT → INTEGRATION/E2E → SPEC AUDIT → ENGINEERING AUDIT → UX AUDIT → FIX → REGRESSION → PASS`

Auditor does not modify production code during audit.

Deterministic checks precede AI audit: typecheck, lint, tests, build,
integrations, E2E, migrations, state-machine tests, path-security tests,
PTY smoke, GraphQL tests, restart/recovery tests, secret-log checks,
performance benchmarks.

------------------------------------------------------------------------

# 33. Implementation Ledger

``` text
NODUS EVOLUTION LEDGER

CURRENT GATE:
STATUS:

Completed:
In Progress:
Blocked:

Deterministic Tests:
Integration:
E2E:
Build:
Performance:

Spec Audit:
Engineering Audit:
UX Audit:
Security Audit:

Architecture Deviations:
Known Limitations:
Spec Conflicts:

Next:
```

Audit finding:

``` text
ID:
SEVERITY: CRITICAL | MAJOR | MINOR
GATE:
REQUIREMENT:
EXPECTED:
ACTUAL:
EVIDENCE:
REPRODUCTION:
RECOMMENDED DIRECTION:
STATUS:
```

SPEC CONFLICT:

``` text
ID:
BASELINE REQUIREMENT:
POST-MASTER REQUIREMENT:
CONFLICT:
EVIDENCE:
IMPACT:
ALTERNATIVE A:
ALTERNATIVE B:
RECOMMENDATION:
STATUS: BLOCKED — HUMAN DECISION REQUIRED
```

Routine implementation choices are not Spec Conflicts.

------------------------------------------------------------------------

# 34. Final Loop Verdict

Completeness: **PASS**\
Cross-module consistency: **PASS**\
Design-source grounding: **PASS**\
Technical feasibility: **PASS WITH EXISTING CONVERSATION-BRIDGE RISK**\
Frozen-principle preservation: **PASS**\
Implementation readiness: **PASS when paired with MASTER_SPEC.md**

Implementation input order:

1.  `MASTER_SPEC.md`
2.  `NODUS_POST_MASTER_EVOLUTION_SPEC.md`
3.  current repository
4.  current implementation ledger

Final interpretation rule:

> If this Evolution Spec explicitly changes a presentation/UX behavior,
> follow it. Otherwise preserve the Master Spec.
