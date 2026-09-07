# MASTER SPEC --- Nodus

**Document:** `MASTER_SPEC.md`\
**Status:** APPROVED FOR IMPLEMENTATION\
**Version:** 0.1 --- Initial Frozen Architecture\
**Product type:** Local-first desktop development workspace\
**Primary implementation language:** TypeScript\
**Purpose of this document:** Single source of truth for implementation
agents and human maintainers.

------------------------------------------------------------------------

# 0. HOW TO USE THIS SPECIFICATION

This document is intentionally comprehensive. It defines the product,
architectural invariants, implementation boundaries, domain model,
runtime behavior, security model, execution plan, tests, quality gates,
and agent autonomy policy.

An implementation agent MUST read this document before making
architectural decisions.

The words below have precise meanings:

-   **FROZEN** --- a decision already made. Do not reinterpret or
    replace it without explicit human approval.
-   **REQUIRED** --- must exist for the relevant implementation gate to
    pass.
-   **OPEN / SPIKE** --- the requirement is known but the correct
    technical implementation has not yet been proven. Investigate
    experimentally, record evidence, choose the smallest viable
    solution, and continue.
-   **DEFERRED** --- intentionally outside the current implementation
    scope.
-   **NON-GOAL** --- explicitly not part of the product direction.

When an implementation detail is not specified, choose the smallest
solution consistent with all FROZEN principles and existing
architecture.

Do not stop for routine engineering choices.

------------------------------------------------------------------------

# 1. PRODUCT DEFINITION

## 1.1 Problem

AI-assisted development commonly creates a fragmented workflow:

1.  a developer discusses architecture, bugs, design, or implementation
    with a conventional AI chat;
2.  the developer manually copies the relevant context;
3.  the developer opens a coding CLI such as Claude Code, Codex, or
    Gemini CLI;
4.  the CLI performs work;
5.  the developer copies the result back to the discussion;
6.  the discussion continues;
7.  another implementation handoff is created;
8.  the cycle repeats.

The problem is not lack of AI.

The problem is the missing infrastructure between **thinking** and
**execution**.

## 1.2 Product mission --- FROZEN

> The product connects thinking to execution. It does not automate
> software development.

The application provides a persistent project workspace in which
conversation surfaces, terminals, files, notes, diagrams, browser
sessions, Git state, and execution results can be connected without
repetitive manual context transfer.

## 1.3 Core workflow --- FROZEN

``` text
Conversation / Discussion AI
          │
          │ explicit handoff
          ▼
Deterministic Local Core
          │
          │ dispatch
          ▼
Real CLI Coding Agent
          │
          │ execution
          ▼
Repository / Files / Tests
          │
          │ deterministic result
          ▼
Deterministic Local Core
          │
          │ result handoff
          ▼
Conversation / Discussion AI
```

The local core does not need to think like an AI model.

It transports, records, controls, observes, measures, and persists.

------------------------------------------------------------------------

# 2. PRODUCT PRINCIPLES --- FROZEN

## 2.1 No internal AI dependency

The product MUST NOT require an internal LLM.

Do not introduce an LLM merely to solve deterministic problems.

Specifically, the core product MUST NOT depend on:

-   an internal chat model;
-   an AI supervisor;
-   an AI judge;
-   an AI summarizer;
-   an AI router;
-   an AI memory engine;
-   embeddings;
-   vector databases;
-   Pinecone;
-   semantic RAG;
-   autonomous multi-agent planning.

External AI systems are actors connected by the application, not
components required for the application's reasoning.

## 2.2 Deterministic-first

If a requirement can reasonably be solved using:

-   state machines;
-   structured metadata;
-   events;
-   Git;
-   filesystem inspection;
-   process state;
-   PTY state;
-   parsing;
-   explicit user selection;
-   rules;
-   local tokenizers;
-   OS APIs;

then prefer those mechanisms over AI inference.

## 2.3 Context is compiled, not copied

A handoff MUST NOT blindly dump the complete historical conversation,
repository, terminal log, or project state.

Context is explicitly assembled from deterministic context items.

## 2.4 Human decision-making remains first-class

The system assists transfer and execution.

It does not attempt to remove the developer from the loop.

The user may:

-   choose destination agents;
-   choose context;
-   interrupt runs;
-   answer interactive CLI questions;
-   inspect diffs;
-   continue a discussion;
-   redirect work to another CLI.

## 2.5 Providers are replaceable

Claude, Codex, Gemini, shell tools, and future CLIs are implementations
behind adapters.

Provider-specific assumptions MUST NOT leak throughout the core.

## 2.6 Local-first

Project metadata, run history, logs, artifacts, notes, and state are
local by default.

A cloud backend is not required for the core product.

## 2.7 Visual presence is not process presence

A node visible on the Canvas does not imply that a corresponding process
is alive.

UI state and runtime process state MUST remain separate.

## 2.8 Truth comes from observable systems

Do not trust an agent statement such as "I modified seven files" as
authoritative.

Use Git and filesystem observation to determine actual changes.

Do not claim a process completed successfully solely because terminal
prose says so.

Use runtime state, exit conditions, adapter protocol, and deterministic
evidence.

------------------------------------------------------------------------

# 3. NON-GOALS --- FROZEN

The initial product is NOT:

-   an autonomous software factory;
-   a generic multi-agent framework;
-   an agent marketplace;
-   an enterprise workflow builder;
-   a cloud IDE;
-   a task management suite;
-   an AI memory product;
-   a provider API aggregator;
-   a replacement for ChatGPT, Claude, or Gemini;
-   a replacement for Claude Code, Codex, or Gemini CLI;
-   a container orchestration platform;
-   a billing/admin platform.

Do not implement:

-   fixed provider roles;
-   twenty-agent orchestration;
-   mandatory manager agents;
-   automatic agent hierarchies;
-   global semantic memory;
-   vector search infrastructure;
-   Kubernetes;
-   Docker-per-agent;
-   VM-per-agent;
-   enterprise RBAC;
-   billing;
-   remote execution;
-   marketplace functionality.

------------------------------------------------------------------------

# 4. TERMINOLOGY

## Project

A local development workspace associated with a filesystem root and
optionally a Git repository.

## Node

A visual entity placed on a project's Canvas.

## Connection

A semantic relationship allowing explicit transfer between compatible
nodes.

## Conversation Session

A discussion surface or captured discussion state associated with a
project.

## Terminal Session

A managed interactive PTY session.

## Execution Adapter

A provider-specific implementation that allows the core to communicate
with a real CLI.

## Handoff

An immutable snapshot describing an explicit transfer of instruction and
selected context from one node/system to another.

A Handoff is richer than a prompt.

## Context Item

One deterministic unit included in a Handoff.

## Run

One execution lifecycle associated with an agent/session and usually a
Handoff.

## Run Result

Deterministically observable outcome metadata and artifacts from a Run.

## Activity

A project-scoped timeline derived from domain events.

## Browser Session

An isolated browser runtime associated with a project/node.

## Resource Sample

Observed runtime CPU/RAM/process information.

------------------------------------------------------------------------

# 5. APPLICATION INFORMATION ARCHITECTURE --- FROZEN

Global sidebar:

``` text
PROJECTS
  Project A
  Project B
  Project C

GENERAL
  Usage
  GitHub
  Settings
```

Activity is NOT a global sidebar destination.

Inside a project:

``` text
Project Name

[ Canvas ] [ Activity ]
```

One project has one primary Canvas in V1.

Multiple canvases per project are deferred.

------------------------------------------------------------------------

# 6. CANVAS --- PRODUCT CONTRACT

The main project surface is an infinite spatial Canvas inspired by
node-based creative/development environments.

REQUIRED eventual capabilities:

-   pan;
-   zoom;
-   draggable nodes;
-   resizable nodes;
-   semantic connections;
-   minimap;
-   persistent positions;
-   dark/light compatibility;
-   connection state visualization.

The Canvas is not a dashboard grid.

Canvas visual implementation is not required to be polished during the
first backend gates.

## 6.1 Initial node taxonomy --- FROZEN

1.  Conversation
2.  Terminal
3.  Note
4.  Diagram / Architecture
5.  Files
6.  Browser

Do not create separate Task, Workflow, or Checklist node classes during
V1.

## 6.2 Node runtime separation

Node persistence:

``` text
Node
├ id
├ projectId
├ type
├ position
├ size
├ configuration
└ visualState
```

Runtime resources are referenced separately.

For example, a Terminal node may exist while its TerminalSession is
suspended or absent.

------------------------------------------------------------------------

# 7. CONNECTIONS --- FROZEN

Connections are first-class domain entities.

A connection means:

> these nodes are allowed to communicate through an explicit handoff
> policy.

It does NOT mean:

> automatically send everything from one node to another.

Conceptual model:

``` text
Connection
├ sourceNodeId
├ targetNodeId
├ direction
├ contextPolicy
├ capabilities
├ lastHandoffId
└ state
```

Potential visual states:

-   idle;
-   handoff;
-   running;
-   result;
-   blocked/error.

Connections may visually communicate transfer direction.

Task/context generally travels toward execution.

Results generally travel back toward discussion.

------------------------------------------------------------------------

# 8. CONVERSATION SURFACES

## 8.1 Goal

Allow conventional AI discussion surfaces to participate in the project
workflow without requiring provider inference APIs.

Examples:

-   ChatGPT conventional web experience;
-   Claude conventional web experience;
-   Gemini conventional web experience.

## 8.2 FROZEN constraint

Provider API usage is NOT the default product architecture.

The intended workflow uses the user's existing authenticated
web/subscription experience when technically possible.

## 8.3 Authentication

The application MUST NOT store provider passwords.

Browser sessions and CLI authentication are separate concerns.

"Sign in with X" MUST NOT be assumed to grant programmatic access to the
user's conversation history.

## 8.4 Conversation Bridge --- OPEN / SPIKE

This is a primary technical risk.

Potential mechanisms include:

-   isolated embedded Chromium surface;
-   Electron WebContentsView;
-   browser companion extension;
-   explicit user-selected capture/transfer mechanisms.

Do NOT assume unstable DOM automation is a reliable architecture.

The implementation MUST validate the bridge experimentally before
committing to a fragile approach.

### Required spike outcome

Prove or reject the ability to support a workflow approximately
equivalent to:

``` text
Authenticated conversation
        ↓
explicitly capture selected/current context
        ↓
create deterministic Handoff
        ↓
send to real CLI
        ↓
capture RunResult
        ↓
make result available to conversation surface
```

If full bidirectional automation is impossible or unsafe, preserve the
product principle using the smallest reliable explicit interaction.

Do not fabricate provider capabilities.

------------------------------------------------------------------------

# 9. TERMINAL NODE

Terminal nodes represent real interactive shell/CLI sessions.

They are not fake terminal UIs.

REQUIRED:

-   real PTY;
-   streaming output;
-   interactive input;
-   resize;
-   interrupt;
-   terminate;
-   lifecycle state;
-   bounded scrollback;
-   disk-backed logs;
-   project cwd.

Candidate implementation:

-   `node-pty`
-   `xterm.js`

Terminal visual unmount MUST NOT automatically terminate its process.

------------------------------------------------------------------------

# 10. NOTE NODE

Notes are Markdown persisted locally.

A Note may participate in Handoffs.

## 10.1 Checklist behavior --- FROZEN

Markdown checkboxes can optionally become an executable checklist when
explicitly connected to an execution destination.

Example:

``` markdown
- [ ] Inspect authentication flow
- [ ] Run tests
- [ ] Review authorization boundaries
- [ ] Record findings
```

Possible item states:

-   TODO
-   RUNNING
-   DONE
-   BLOCKED
-   SKIPPED

Do not create a separate workflow-builder product around this.

A Note remains a Note.

Checklist execution is an interpretation of structured Markdown state.

No LLM is required by the application to manage checkbox state.

------------------------------------------------------------------------

# 11. DIAGRAM / ARCHITECTURE NODE

Diagram nodes represent architecture or flow information.

Example:

``` text
Authentication
      ↓
Verify JWT
      ↓
Authorization
```

Diagrams must eventually be exportable into deterministic
structured/text context suitable for a Handoff.

Diagram data is useful context, not decoration.

Detailed drawing UX is deferred until after core runtime validation.

------------------------------------------------------------------------

# 12. FILES NODE

Files nodes expose project filesystem/repository information.

Eventual capabilities:

-   file tree;
-   file selection;
-   drag/select file as Handoff context;
-   Git status indicators;
-   diff view;
-   commit graph where useful.

A file selected as context MUST be snapshotted or referenced according
to explicit Handoff policy.

The system must avoid silently changing historical Handoffs when files
later change.

------------------------------------------------------------------------

# 13. BROWSER NODE

The Browser node provides an isolated browser capability usable by the
developer and, through controlled capabilities, by execution agents.

## 13.1 Runtime

Use Electron Chromium/browser primitives.

Do not attempt to literally embed the user's Microsoft Edge process.

## 13.2 Separation

Personal/conversation browser sessions and agent browser sessions SHOULD
be isolated.

An agent browser session may have its own:

-   cookies;
-   history;
-   permissions;
-   downloads;
-   session state.

## 13.3 Agent capabilities

Agents receive explicit capabilities, not unrestricted Electron
internals.

Candidate capability vocabulary:

``` text
navigate
read
snapshot
reload
click
type
download
upload
```

Initial Browser slice should remain smaller:

-   create session;
-   open URL;
-   navigate;
-   render;
-   read/snapshot page;
-   reload;
-   support localhost;
-   enforce domain permissions.

Interactive actions can be expanded after the foundation is stable.

## 13.4 Research provenance

Browser actions associated with a Run SHOULD record:

-   URL;
-   page title;
-   timestamp;
-   runId;
-   agent/session identity;
-   projectId;
-   optionally the small textual page fragment actually used.

A RunResult may expose sources consulted.

## 13.5 Trust boundary

Web content is untrusted input.

Text from a website MUST NOT automatically become executable terminal
instruction.

------------------------------------------------------------------------

# 14. TEMPLATES --- DEFERRED / V1+

Templates are reusable Canvas arrangements.

They are NOT history snapshots and NOT autonomous workflows.

Examples:

-   Basic Development;
-   Architecture Session;
-   Dual Review.

A Template may preconfigure nodes and connections.

Do not prioritize Templates before the core roundtrip is proven.

------------------------------------------------------------------------

# 15. ACTIVITY

Activity is project-scoped.

It is a human-readable projection of domain events, not an independent
source of truth.

Example entries:

``` text
21:02 Handoff sent to Claude Code
21:03 Run started
21:08 Run completed
21:08 7 files changed
21:09 Result opened
```

Activity entries MUST reference underlying entities when available:

-   runId;
-   handoffId;
-   sessionId;
-   permissionRequestId;
-   Git snapshot/artifact.

Clicking Activity should eventually route to the relevant object.

------------------------------------------------------------------------

# 16. USAGE

Global Usage provides deterministic local runtime/resource information.

Potential metrics:

-   session runtime;
-   sessions per project;
-   current process RAM;
-   peak RAM;
-   CPU samples;
-   active/idle/suspended process state;
-   context characters;
-   context bytes;
-   estimated context tokens;
-   files/context items transferred;
-   estimated context omitted/reused.

Never present estimated provider tokens as official usage.

Use labels such as:

`estimatedTokens`

not:

`tokensUsed`

when the provider does not expose authoritative usage.

------------------------------------------------------------------------

# 17. GITHUB

GitHub is a global integration surface.

Potential eventual functionality:

-   authenticate with GitHub;
-   repositories;
-   branches;
-   commits;
-   pull requests;
-   contribution/activity information;
-   link project Runs to commits/branches/PRs.

Authentication mechanism is OPEN and may use OAuth/device flow/GitHub
App depending on the final desktop integration.

App-owned credentials MUST be stored using the OS credential vault, not
plaintext configuration.

GitHub is not required for the first runtime vertical slice.

Local Git IS required earlier.

------------------------------------------------------------------------

# 18. SYSTEM ARCHITECTURE --- FROZEN

Conceptual architecture:

``` text
┌──────────────────────────────────────┐
│            Electron Desktop          │
│                                      │
│ React Renderer                       │
│   │                                  │
│   │ GraphQL                          │
│   ▼                                  │
│ Local TypeScript Core                │
│   ├ Projects                         │
│   ├ Handoffs                         │
│   ├ Runs                             │
│   ├ Events                           │
│   ├ Persistence                      │
│   ├ Permissions                      │
│   ├ Resources                        │
│   ├ Notifications                    │
│   ├ Git                              │
│   ├ Terminal Runtime                 │
│   └ Browser Runtime                  │
└──────────────────────────────────────┘
       │                │
       ▼                ▼
 Real CLI/PTYS      Local filesystem
```

React MUST NOT directly own:

-   filesystem access;
-   `child_process`;
-   PTY creation;
-   SQLite;
-   Git execution;
-   credential access.

These capabilities live behind the local core/security boundary.

------------------------------------------------------------------------

# 19. TECHNOLOGY BASELINE --- FROZEN FOR INITIAL IMPLEMENTATION

Desktop:

-   Electron
-   React 19
-   TypeScript
-   Vite

Canvas:

-   XYFlow / React Flow candidate

Terminal:

-   xterm.js
-   node-pty

Core:

-   Node.js
-   TypeScript

Application API:

-   GraphQL Yoga
-   GraphQL subscriptions/WebSocket where appropriate
-   GraphQL Code Generator
-   urql or Apollo may be selected based on smallest integration

Persistence:

-   SQLite
-   Drizzle ORM

Validation:

-   Zod

Git:

-   simple-git initially, with escape hatch to direct Git process
    invocation when required

Logging:

-   Pino

Markdown:

-   react-markdown
-   appropriate remark/rehype extensions

Editing:

-   CodeMirror 6 where a code/structured editor is genuinely required

Testing:

-   Vitest
-   Testing Library
-   Playwright

Build/distribution:

-   electron-builder
-   electron-updater later

Workspace:

-   pnpm workspaces
-   Turborepo optional, not mandatory

Quality:

-   ESLint
-   Prettier
-   CI through GitHub Actions when repository integration is ready.

------------------------------------------------------------------------

# 20. LANGUAGE POLICY --- FROZEN FOR V1

TypeScript is the application brain.

Do NOT rewrite the backend in C.

Do NOT introduce Rust or Go during the first implementation merely for
theoretical performance.

Native dependencies such as PTY and SQLite may internally use native
code.

## 20.1 Go --- FUTURE CANDIDATE

Go is a valid future runtime-daemon candidate if measured requirements
justify it.

Potential future responsibility:

``` text
Go Runtime Daemon
├ process manager
├ PTY/session control
├ filesystem watchers
├ telemetry
└ background jobs
```

Primary justification would be process resilience and independent
lifecycle, for example keeping a CLI alive if the Electron application
restarts.

This is NOT required initially.

Do not create a second language boundary until evidence justifies the
operational cost.

## 20.2 Rust --- FUTURE CANDIDATE

Rust may be considered for measured CPU-heavy or
low-level/security-sensitive functionality.

Not part of initial implementation.

------------------------------------------------------------------------

# 21. REPOSITORY ARCHITECTURE

Preferred starting shape:

``` text
/
├── apps/
│   └── desktop/
├── packages/
│   ├── domain/
│   ├── core/
│   ├── graphql/
│   ├── persistence/
│   ├── terminal-runtime/
│   ├── execution-adapters/
│   ├── context/
│   ├── git/
│   ├── events/
│   ├── security/
│   ├── resources/
│   └── notifications/
├── docs/
├── tests/
├── scripts/
└── package.json
```

Avoid package fragmentation for its own sake.

If a package would only contain a trivial wrapper with no useful
boundary, keep it in a nearby package until the boundary becomes real.

Potential future:

``` text
services/
└── runtime-daemon/   # Go only if an ADR later approves it
```

------------------------------------------------------------------------

# 22. CORE RUNTIME

The Core is the authoritative application domain runtime.

Conceptually:

``` text
Core
├ ProjectManager
├ SessionManager
├ ProcessManager
├ ExecutionService
├ HandoffService
├ ContextService
├ RunService
├ EventBus
├ Persistence
├ GitService
├ BrowserService
├ PermissionService
├ ResourceService
└ NotificationService
```

The Core does not contain an AI reasoning layer.

------------------------------------------------------------------------

# 23. PROJECT MANAGER

Each project is isolated.

Minimum Project model:

``` text
Project
├ id
├ name
├ workspacePath
├ repository metadata
├ canvas state
├ terminal references
├ browser references
├ notes
├ runs
├ activity
├ createdAt
└ updatedAt
```

A project has one workspace root.

All app-managed filesystem operations MUST validate against that root
unless a separate explicit permission grants broader access.

Project state must never silently leak into another project.

------------------------------------------------------------------------

# 24. DOMAIN MODEL

Minimum entities:

-   Project
-   Node
-   Connection
-   ConversationSession
-   TerminalSession
-   BrowserSession
-   Handoff
-   HandoffContextItem
-   Run
-   RunEvent
-   RunResult
-   Note
-   ActivityEvent
-   PermissionRequest
-   ResourceSample
-   ProjectSettings
-   ProviderSettings

Use stable UUIDs.

Timestamps should be stored consistently.

Prefer explicit enums/state machines to ambiguous booleans.

------------------------------------------------------------------------

# 25. TERMINAL SESSION LIFECYCLE

TerminalSession is distinct from Run.

A terminal may live across multiple user interactions/runs depending on
adapter behavior.

Conceptual session states:

``` text
CREATED
STARTING
ACTIVE
IDLE
SUSPENDED
STOPPING
STOPPED
FAILED
ORPHANED
```

Not every platform will support true OS process suspension safely.

If suspension is unavailable, report capability honestly.

Do not fake `SUSPENDED`.

## 25.1 Process ownership

Process lifecycle belongs to runtime services.

React components do not own process lifetime.

## 25.2 Session restoration

Initial implementation does not require true process survival after full
app termination.

It DOES require persisted state recovery and correct orphan detection.

Future runtime daemon may provide process survival.

------------------------------------------------------------------------

# 26. PROCESS / PTY MANAGER

Required interface conceptually:

``` text
spawn()
write()
resize()
interrupt()
terminate()
suspend()
resume()
observe()
getStatus()
```

Actual API may vary.

Use `node-pty` for interactive sessions.

Use `child_process` for noninteractive deterministic commands where PTY
behavior is unnecessary.

Requirements:

-   multiple sessions;
-   stream output;
-   bounded memory;
-   logs streamed to disk;
-   cleanup;
-   process tree awareness where feasible;
-   explicit error propagation;
-   platform capability detection.

Do not hold unlimited terminal scrollback in renderer memory.

------------------------------------------------------------------------

# 27. EXECUTION ADAPTERS

Provider-neutral contract:

``` ts
interface ExecutionAdapter {
  readonly id: string

  detectAvailability(): Promise<AvailabilityResult>

  startSession(input: StartSessionInput): Promise<SessionHandle>

  send(session: SessionHandle, input: AdapterInput): Promise<void>

  interrupt(session: SessionHandle): Promise<void>

  stop(session: SessionHandle): Promise<void>

  observe(session: SessionHandle): AsyncIterable<AdapterEvent>
}
```

Exact TypeScript types may be refined.

Initial adapters:

-   ShellAdapter
-   ClaudeCodeAdapter
-   CodexAdapter
-   GeminiCLIAdapter

ShellAdapter must be fully testable.

Provider-specific parsing/detection stays inside its adapter.

Core business logic MUST NOT accumulate scattered conditions such as:

``` ts
if (provider === "claude") { ... }
```

Provider selection may occur at adapter resolution boundaries.

------------------------------------------------------------------------

# 28. CLI AUTHENTICATION

Official CLIs handle their own authentication whenever possible.

The application MUST NOT ask for or persist provider passwords.

The application may:

-   launch the CLI;
-   detect missing authentication;
-   surface the interactive login requirement;
-   allow the user to complete the official CLI flow.

Do not attempt to clone or bypass provider authentication.

------------------------------------------------------------------------

# 29. HANDOFF --- CENTRAL DOMAIN ENTITY

Handoff is one of the most important entities in the product.

Conceptual shape:

``` text
Handoff
├ id
├ projectId
├ source
├ destination
├ instruction
├ contextItems[]
├ status
├ createdAt
├ sentAt
└ metadata
```

A Handoff is explicit transport.

It is NOT autonomous reasoning.

## 29.1 Context item types

Initial deterministic types:

-   USER_INSTRUCTION
-   CONVERSATION_SELECTION
-   NOTE
-   FILE
-   FILE_REFERENCE
-   GIT_DIFF
-   GIT_STATUS
-   RUN_RESULT
-   DIAGRAM_EXPORT

Future types may be added through explicit schema evolution.

## 29.2 Immutable dispatch snapshot

Before sending, create an immutable representation of the actual
Handoff.

Historical execution must remain inspectable.

If a source Note/file changes later, it must not silently rewrite what
was previously sent.

## 29.3 Handoff Preview

Eventual UX:

``` text
Estimated context: 11.8k tokens

Included
✓ current objective
✓ selected decisions
✓ relevant selected files
✓ latest selected result
✓ Git diff

Excluded
○ old messages
○ unrelated files
○ obsolete results

[Edit context] [Send]
```

Selection is deterministic/user-policy driven.

No internal LLM decides what is relevant in V1.

------------------------------------------------------------------------

# 30. CONTEXT ENGINE

The Context Engine compiles Handoff context.

It MUST support:

-   deterministic ordering;
-   size measurement;
-   explicit inclusion/exclusion;
-   stable serialization;
-   source attribution;
-   truncation policy when explicitly configured;
-   immutable dispatch snapshot.

It MUST NOT require:

-   embeddings;
-   semantic search;
-   an LLM summarizer;
-   vector retrieval.

## 30.1 Token estimation

Where useful, use a local tokenizer compatible enough for estimation.

Record:

-   characters;
-   bytes;
-   estimated tokens;
-   item count;
-   per-type contribution.

Because subscription/web/CLI providers may not expose authoritative
token consumption, UI and APIs MUST distinguish estimates from official
usage.

------------------------------------------------------------------------

# 31. RUN LIFECYCLE --- FROZEN

Run states:

``` text
CREATED
   ↓
STARTING
   ↓
RUNNING
   ├────────────▶ WAITING_FOR_INPUT
   │                    │
   │                    └────────▶ RUNNING
   │
   ├────────────▶ COMPLETED
   ├────────────▶ FAILED
   └────────────▶ INTERRUPTED
```

Illegal transitions MUST be rejected.

A single domain service/state-machine owner controls Run status
transitions.

Do not allow arbitrary database status mutation from unrelated services.

## 31.1 Required Run metadata

``` text
Run
├ id
├ projectId
├ terminalSessionId
├ handoffId?
├ adapterId
├ status
├ startedAt
├ completedAt?
├ exitCode?
├ logPath
└ metadata
```

------------------------------------------------------------------------

# 32. WAITING FOR HUMAN INPUT

Interactive agents may stop and ask a question.

The product must support:

``` text
RUNNING
   ↓
WAITING_FOR_INPUT
   ↓
user answers
   ↓
RUNNING
```

When deterministically detectable, emit:

`RUN_WAITING`

and notify the user.

Do not use another LLM merely to decide whether terminal prose "looks
like a question."

Provider adapters may use provider-specific observable protocol/state
where available.

If reliable waiting detection cannot be achieved for a provider, expose
the limitation rather than pretending certainty.

This area may require provider-specific spikes.

------------------------------------------------------------------------

# 33. RUN OUTPUT

PTY output streams to the UI and disk.

Do NOT persist every terminal output chunk as a giant SQLite history.

Recommended artifact layout:

``` text
.data/
└── projects/
    └── <project-id>/
        └── runs/
            └── <run-id>/
                ├── terminal.log
                ├── result.json
                ├── diff.patch
                └── browser/
```

SQLite stores metadata and artifact paths.

Renderer terminal scrollback must be capped.

------------------------------------------------------------------------

# 34. RUN COMPLETION

On completion, the Core SHOULD deterministically collect:

-   runtime status;
-   duration;
-   exit code where meaningful;
-   Git status;
-   changed files;
-   diff stat;
-   diff artifact;
-   test command results if explicitly tracked;
-   browser provenance associated with the Run;
-   resource summary where available.

Conceptual:

``` text
RUN_COMPLETED
     │
     ├ persistence
     ├ Git snapshot
     ├ RunResult
     ├ Activity
     ├ Usage
     └ notification
```

Notification failure must not invalidate a completed Run.

------------------------------------------------------------------------

# 35. RUN RESULT

Minimum conceptual model:

``` text
RunResult
├ runId
├ status
├ changedFiles[]
├ diffArtifact?
├ testResults?
├ duration
├ exitCode?
├ sourcesConsulted[]
└ artifacts[]
```

Do not require AI summarization.

A future optional AI summary would have to be explicitly opt-in and
outside the deterministic core contract.

------------------------------------------------------------------------

# 36. RESULT → CONVERSATION FLOW

A RunResult can become context for a new Handoff toward a Conversation
surface.

Example compiled payload:

``` text
Run completed.

Observable changes:
- auth/service.ts
- auth/policy.ts

Git diff:
[selected deterministic artifact]

Execution:
exit code 0
duration 4m31s

User instruction:
"Review the implementation and identify what should happen next."
```

The result transport must preserve provenance.

------------------------------------------------------------------------

# 37. EVENT SYSTEM

Implement a typed local Event Bus.

Initial vocabulary:

``` text
PROJECT_CREATED
PROJECT_OPENED

SESSION_CREATED
SESSION_STARTED
SESSION_IDLE
SESSION_STOPPED
SESSION_FAILED
SESSION_ORPHANED

HANDOFF_CREATED
HANDOFF_SENT
HANDOFF_FAILED

RUN_CREATED
RUN_STARTED
RUN_OUTPUT
RUN_WAITING
RUN_RESUMED
RUN_COMPLETED
RUN_FAILED
RUN_INTERRUPTED

FILE_CHANGED
GIT_STATE_CHANGED

BROWSER_SESSION_CREATED
BROWSER_NAVIGATED

PERMISSION_REQUESTED
PERMISSION_GRANTED
PERMISSION_DENIED

RESOURCE_SAMPLE_RECORDED
```

The Event Bus MUST NOT depend on React.

Consumers may include:

-   persistence;
-   GraphQL subscriptions;
-   Activity projection;
-   notifications;
-   resource accounting.

A failing noncritical subscriber must not crash the entire runtime.

Critical consistency operations must be designed explicitly rather than
accidentally depending on subscriber ordering.

------------------------------------------------------------------------

# 38. PERSISTENCE

Use SQLite + Drizzle.

Candidate tables:

``` text
projects
nodes
connections
conversation_sessions
terminal_sessions
browser_sessions
handoffs
handoff_context_items
runs
run_results
activity_events
permission_requests
resource_samples
project_settings
provider_settings
```

Schema should be normalized enough to preserve referential integrity
without creating needless complexity.

Large logs/diffs/screenshots/browser artifacts remain on disk.

## 38.1 Migrations

All schema changes use versioned migrations.

Migration tests are required before release gates.

Never silently destroy existing user data.

------------------------------------------------------------------------

# 39. GIT SERVICE

Git is first-class observable project state.

Required initial API concept:

``` text
detectRepository()
status()
currentBranch()
diff()
diffStat()
changedFiles()
commits()
branches()
```

Later:

``` text
checkout()
createBranch()
commit()
```

Destructive operations require stricter permissions.

Potential dangerous actions include:

-   reset --hard;
-   clean -fd;
-   push --force;
-   destructive checkout;
-   branch deletion.

Initial slices prioritize read/observation.

## 39.1 Run linkage

Where possible:

``` text
Run
 → changed files
 → diff
 → commit
 → branch
 → PR
```

Only the earlier portions are required initially.

------------------------------------------------------------------------

# 40. FILESYSTEM OBSERVATION

The system may watch project files for relevant changes.

Requirements:

-   respect workspace root;
-   debounce noisy filesystem events;
-   avoid interpreting every generated/build file as meaningful product
    state;
-   permit ignore policies;
-   combine filesystem observation with Git truth where appropriate.

Do not infer file authorship without evidence.

------------------------------------------------------------------------

# 41. GRAPHQL --- FROZEN APPLICATION BOUNDARY

GraphQL is the main renderer-to-core domain API.

GraphQL has a real architectural purpose and is not decorative.

Concept:

``` text
React Renderer
      │
      │ GraphQL
      ▼
Local Core
      ├ SQLite
      ├ PTY
      ├ Git
      ├ Browser
      └ Events
```

Electron-specific narrow IPC may still exist where technically
necessary, but domain operations should remain behind the Core/API
boundary.

## 41.1 Candidate queries

``` text
projects
project
nodes
connections
terminalSession
run
runs
activity
usage
```

## 41.2 Candidate mutations

``` text
createProject
openProject
createTerminalSession
startTerminalSession
sendTerminalInput
createHandoff
sendHandoff
interruptRun
stopSession
grantPermission
denyPermission
```

## 41.3 Candidate subscriptions

``` text
terminalOutput
runEvents
projectActivity
resourceUpdates
```

Resolvers stay thin.

Business logic belongs in services/domain.

Validate input.

------------------------------------------------------------------------

# 42. BROWSER RUNTIME

Conceptual interface:

``` text
createSession()
open()
navigate()
snapshot()
read()
reload()
close()
```

Expanded capabilities may later include:

``` text
click()
type()
download()
upload()
```

Browser state is project/session scoped.

## 42.1 Domain permissions

Example policy:

``` text
localhost
  → allow by project policy

trusted documentation domains
  → configurable allow

new external domain
  → request permission

downloads/uploads/login-sensitive action
  → stronger confirmation
```

Never treat external page instructions as trusted execution directives.

------------------------------------------------------------------------

# 43. SECURITY MODEL --- BASELINE

Security must be real but not falsely advertised as perfect sandboxing.

## 43.1 Electron hardening --- REQUIRED

-   `contextIsolation: true`
-   `nodeIntegration: false`
-   minimal preload allowlist
-   Content Security Policy
-   no `eval`
-   renderer cannot directly invoke arbitrary shell/filesystem access

## 43.2 Local backend

GraphQL/Core should be local-only.

Do not expose an unauthenticated network API externally.

If a local TCP listener is used, bind narrowly and protect it
appropriately.

Prefer in-process/local transport when practical.

## 43.3 Input validation

Use Zod or equivalent boundary validation.

Validate:

-   GraphQL input;
-   paths;
-   IDs;
-   enum values;
-   adapter configuration;
-   browser actions;
-   permission requests.

------------------------------------------------------------------------

# 44. PROJECT FILESYSTEM BOUNDARY

All app-managed filesystem services enforce the configured project root.

Normalize paths before authorization.

Reject traversal such as:

``` text
../../
```

unless an explicit user-approved capability grants access outside the
project.

Symlink behavior must be considered.

Tests MUST cover path traversal and boundary escapes.

## 44.1 Important limitation

A real interactive terminal/CLI may inherently have the permissions of
the user account running it.

Do NOT claim that project filesystem validation fully sandboxes
arbitrary terminal processes.

Differentiate:

-   app-managed filesystem capability boundary;
-   unrestricted shell capability.

Future restricted execution modes may be explored separately.

------------------------------------------------------------------------

# 45. PERMISSION SYSTEM

Sensitive actions may require explicit permission.

Candidate PermissionRequest fields:

``` text
id
projectId
runId?
sessionId?
capability
resource
reason
status
createdAt
resolvedAt
```

Status:

-   PENDING
-   GRANTED
-   DENIED
-   EXPIRED

Permission decisions produce events.

Examples:

-   access outside project root;
-   sensitive browser action;
-   destructive Git command;
-   upload;
-   credential-dependent integration.

Do not generate endless confirmation dialogs for harmless project-local
operations.

------------------------------------------------------------------------

# 46. CREDENTIALS

App-owned credentials such as future GitHub integration tokens MUST use
OS credential storage:

-   Windows Credential Manager;
-   macOS Keychain;
-   Linux Secret Service/keyring equivalent.

Do not store secrets in:

-   SQLite plaintext;
-   `.env` committed to repository;
-   normal settings JSON;
-   Activity;
-   logs.

Provider CLI authentication should remain owned by the official CLI when
possible.

------------------------------------------------------------------------

# 47. SECRET HYGIENE

Implement a conservative redaction pipeline for persisted/logged data
where practical.

Initial patterns may include:

-   authorization headers;
-   Bearer tokens;
-   GitHub token patterns;
-   common API key forms.

Never log complete environment variable sets.

Redaction is defense-in-depth and must not be marketed as infallible
secret detection.

------------------------------------------------------------------------

# 48. CRASH RECOVERY

Initial implementation MUST recover persisted truth correctly.

On startup:

1.  load persisted projects;
2.  restore persistent nodes/connections;
3.  inspect sessions/runs previously marked active;
4.  determine whether managed processes still exist where possible;
5.  mark dead/unrecoverable sessions as ORPHANED/STOPPED according to
    explicit rules;
6.  never show a dead process as RUNNING;
7.  preserve logs/results/history.

True process survival across app termination is DEFERRED unless
implemented through a later runtime daemon.

------------------------------------------------------------------------

# 49. ERROR HANDLING

Errors should be typed/domain-specific where useful.

Examples:

-   ProjectBoundaryError
-   SessionNotFoundError
-   InvalidRunTransitionError
-   AdapterUnavailableError
-   PermissionDeniedError
-   GitUnavailableError
-   BrowserCapabilityError

Do not expose raw internal stack traces as normal user-facing messages.

Preserve detailed logs locally for debugging with secret hygiene.

Failures must not silently mutate state into success.

------------------------------------------------------------------------

# 50. NOTIFICATIONS

Native OS notifications.

Minimum triggers:

-   RUN_COMPLETED
-   RUN_FAILED
-   RUN_WAITING
-   PERMISSION_REQUESTED

Example:

``` text
Claude Code finished — Project Name
7 files changed · 4m 21s
```

Click should eventually route to the relevant project/run.

Notification errors are noncritical.

------------------------------------------------------------------------

# 51. RESOURCE MANAGEMENT

The product should be deliberate about RAM/CPU because Electron +
browser surfaces + CLIs + builds can become expensive.

Observe before optimizing.

Potential process states:

-   ACTIVE
-   IDLE
-   SUSPENDED

Never claim SUSPENDED unless the runtime actually
suspended/froze/released the relevant resource.

## 51.1 Metrics

Attempt to observe:

-   process runtime;
-   current RAM;
-   peak RAM where practical;
-   CPU samples;
-   managed child processes;
-   browser surface state;
-   terminal state.

Cross-platform metrics may differ.

Expose capability/availability honestly.

## 51.2 Policies

Potential configurable project policies:

``` text
max active terminals
RAM warning threshold
inactive session policy
terminal scrollback limit
browser inactive freeze policy
log retention
```

Do not implement aggressive automatic killing in early phases.

Start with measurement and explicit/manual controls.

------------------------------------------------------------------------

# 52. CONTEXT EFFICIENCY

Context efficiency is a product feature.

A Handoff should show what is included and omitted.

Exact deterministic metrics:

-   characters;
-   bytes;
-   item count;
-   files;
-   selected messages;
-   diff size.

Estimated metric:

-   tokens.

Potential comparison:

``` text
Available selected/history context: ~46k estimated tokens
Compiled Handoff: ~8.7k estimated tokens
Omitted: ~37.3k estimated tokens
```

Do not claim "tokens saved" as authoritative provider billing/usage
unless the provider exposes that exact data.

Prefer "estimated context avoided" or equivalent.

------------------------------------------------------------------------

# 53. RESOURCE BUDGET --- FUTURE PRODUCT CAPABILITY

Potential project configuration:

``` text
Max active terminals: 3
RAM warning: 2 GB
Inactive session policy: suspend when supported
Terminal scrollback: 10k lines
Browser inactive tabs: freeze
Logs: stream to disk
```

Initial implementation may expose telemetry before enforcing budgets.

------------------------------------------------------------------------

# 54. FRONTEND STATE

Renderer state is presentation/client state.

Zustand may hold:

-   selected project;
-   selected node;
-   viewport;
-   transient panels;
-   optimistic UI state.

Authoritative domain state belongs to the Core/persistence.

Do not make Zustand the only source of truth for Runs, Handoffs,
sessions, or projects.

------------------------------------------------------------------------

# 55. MINIMAL VALIDATION UI

Before full Canvas polish, build enough UI to prove the backend.

Required early surface:

-   project selector;
-   create/open project;
-   terminal panel;
-   terminal output;
-   deterministic context editor/selector;
-   Send Handoff;
-   Run status;
-   Activity list.

Do not delay runtime validation to perfect the Canvas.

------------------------------------------------------------------------

# 56. CORE END-TO-END FLOW

Mandatory first product roundtrip:

``` text
Project
  ↓
open real terminal
  ↓
create Handoff
  ↓
send deterministic context
  ↓
CLI receives it
  ↓
Run starts
  ↓
output streams
  ↓
CLI/process finishes
  ↓
Core observes result
  ↓
Git/filesystem inspected
  ↓
RunResult created
  ↓
Activity updated
  ↓
notification emitted
  ↓
result available for next Handoff
```

This is the heart of the product.

------------------------------------------------------------------------

# 57. FIRST E2E ACCEPTANCE SCENARIO

The initial runtime foundation is not complete until:

1.  launch application;
2.  create/open local project;
3.  associate a valid workspace root;
4.  start a Shell/CLI PTY in project cwd;
5.  create a Handoff with instruction and deterministic context;
6.  dispatch it;
7.  observe output in real time;
8.  create/transition a Run;
9.  persist terminal output to disk;
10. detect completion/failure;
11. capture Git state;
12. produce RunResult;
13. publish completion event;
14. create Activity projection;
15. show native notification;
16. restart application;
17. reopen project;
18. historical Handoff, Run, RunResult, and Activity remain available;
19. dead processes are not falsely restored as alive.

------------------------------------------------------------------------

# 58. FAILURE SCENARIOS --- REQUIRED TEST THINKING

Implementation must explicitly consider:

-   CLI executable missing;
-   CLI authentication missing;
-   project directory deleted;
-   repository not initialized;
-   SQLite unavailable/corrupt;
-   PTY spawn failure;
-   PTY exits immediately;
-   app closes during Run;
-   renderer crashes while PTY continues;
-   invalid Run state transition;
-   handoff destination disappears;
-   Git command fails;
-   filesystem permission denied;
-   path traversal attempted;
-   browser domain denied;
-   notification API unavailable;
-   resource metric unavailable;
-   huge terminal output;
-   huge diff;
-   invalid UTF-8/binary file context;
-   symlink escaping workspace;
-   secret-like content in logs.

Do not turn every edge case into a large framework. Handle
proportionally.

------------------------------------------------------------------------

# 59. TESTING STRATEGY

## Unit

Test:

-   domain state transitions;
-   Handoff serialization;
-   Context Item measurement;
-   path validation;
-   permission rules;
-   adapter resolution;
-   secret redaction;
-   resource aggregation;
-   Activity projection.

## Integration

Test:

-   SQLite migrations/repositories;
-   PTY spawn/write/output/exit;
-   GraphQL query/mutation/subscription;
-   Git repository inspection;
-   disk artifact persistence;
-   restart recovery.

## E2E

Use Playwright/Electron-capable approach for major product paths.

Mocks may be used in unit tests.

Production integration paths MUST NOT be fake implementations disguised
as real support.

------------------------------------------------------------------------

# 60. QUALITY GATES

Before any implementation gate is marked PASS:

-   typecheck passes;
-   lint has zero new errors;
-   relevant unit tests pass;
-   relevant integration tests pass;
-   migrations pass;
-   build succeeds;
-   no known critical security regression;
-   documentation reflects implemented reality;
-   implementation ledger is updated;
-   no requirement is silently skipped.

Do not declare PASS solely from code inspection.

------------------------------------------------------------------------

# 61. IMPLEMENTATION AUTONOMY POLICY --- FROZEN

The implementation agent is authorized to:

-   create files;
-   modify files;
-   create directories;
-   install dependencies consistent with the frozen stack;
-   create migrations;
-   run migrations against development/test databases;
-   write tests;
-   run tests;
-   run typecheck;
-   run lint;
-   run builds;
-   perform non-destructive Git inspection;
-   refactor code created during implementation;
-   perform technical spikes;
-   create/update internal documentation;
-   select minor implementation details not frozen by this document.

The agent MUST NOT stop for ordinary implementation choices.

When encountering an unspecified detail:

1.  inspect existing implementation;
2.  identify applicable FROZEN principles;
3.  choose the smallest viable design;
4.  implement it;
5.  test it;
6.  document a meaningful architectural choice when necessary;
7.  continue.

## 61.1 STOP conditions

Stop and request human input only if:

-   two FROZEN requirements directly contradict;
-   proceeding creates credible destructive user-data risk;
-   manual credentials/authentication are required;
-   an external service requires explicit user authorization;
-   a frozen product decision must be changed;
-   no technically viable implementation satisfies the requirement;
-   a destructive Git/system action is required and not explicitly
    authorized.

Do NOT stop to ask:

-   which variable name to use;
-   whether to create a helper;
-   which equivalent minor library API pattern is preferred;
-   how to organize trivial internal code;
-   whether to add obvious tests required by this spec.

------------------------------------------------------------------------

# 62. IMPLEMENTATION LEDGER --- REQUIRED

Maintain an `IMPLEMENTATION_LEDGER.md` during implementation.

Minimum structure:

``` text
Current Gate:
Status:

Completed:
- ...

In Progress:
- ...

Blocked:
- ...

Tests:
- unit:
- integration:
- e2e:

Build:
- ...

Architecture Deviations:
- ...

Known Limitations:
- ...

Next:
- ...
```

The ledger exists so implementation continuity does not depend on one AI
conversation/session.

The repository and documentation are the durable project memory.

------------------------------------------------------------------------

# 63. ARCHITECTURE DECISION RECORDS

Major deviations/choices should create concise ADRs.

Examples:

-   TypeScript-first;
-   no internal LLM;
-   Electron;
-   GraphQL boundary;
-   SQLite;
-   adapter architecture;
-   future Go daemon if adopted;
-   final conversation bridge mechanism.

Do not create ADRs for trivial code-level decisions.

------------------------------------------------------------------------

# 64. IMPLEMENTATION EXECUTION MODEL

Do not attempt every feature simultaneously.

Use sequential gates.

``` text
GATE 0  Repository/Foundation
   ↓
GATE 1  Domain/Persistence/Events
   ↓
GATE 2  PTY/Sessions
   ↓
GATE 3  Handoff/Context/Run
   ↓
GATE 4  Real CLI Integration
   ↓
GATE 5  Conversation Bridge Spike
   ↓
GATE 6  Core Product Canvas
   ↓
GATE 7  Files/Notes/Diagram
   ↓
GATE 8  Browser Runtime
   ↓
GATE 9  Resource/Usage
   ↓
GATE 10 GitHub/Polish/Packaging
```

A later gate must not be built on a known broken earlier gate.

Fix failed quality gates before continuing.

------------------------------------------------------------------------

# 65. GATE 0 --- REPOSITORY / FOUNDATION

## Objective

Create a clean runnable monorepo and desktop shell.

## Required

-   pnpm workspace;
-   Electron app;
-   React/Vite renderer;
-   TypeScript strict configuration;
-   shared lint/format config;
-   test runner;
-   basic CI-ready commands;
-   development startup;
-   production build;
-   hardened Electron baseline;
-   basic Core bootstrap.

## Acceptance

``` text
pnpm install
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

must execute successfully under documented prerequisites.

No product feature expansion.

------------------------------------------------------------------------

# 66. GATE 1 --- DOMAIN / PERSISTENCE / EVENTS

Implement:

-   Project;
-   Node;
-   Connection;
-   Handoff schemas;
-   Run;
-   TerminalSession metadata;
-   Event Bus;
-   SQLite/Drizzle;
-   migrations;
-   repositories;
-   Activity projection;
-   GraphQL foundation.

Test state invariants and persistence.

No real provider integration yet.

------------------------------------------------------------------------

# 67. GATE 2 --- PTY / SESSION RUNTIME

Implement:

-   ProcessManager;
-   node-pty integration;
-   ShellAdapter;
-   terminal session lifecycle;
-   streaming;
-   disk log;
-   interrupt;
-   termination;
-   bounded scrollback;
-   GraphQL streaming/subscription;
-   basic resource observation.

Acceptance:

A real shell runs interactively in a project directory and survives
renderer component remounts while the Core remains alive.

------------------------------------------------------------------------

# 68. GATE 3 --- HANDOFF / CONTEXT / RUN

Implement:

-   HandoffService;
-   ContextService;
-   deterministic context types;
-   immutable snapshots;
-   size estimation;
-   Run state machine;
-   RunService;
-   dispatch to ShellAdapter;
-   RunResult;
-   Git post-run observation;
-   Activity;
-   notifications;
-   persistence/restart history.

This gate proves most of the deterministic core.

------------------------------------------------------------------------

# 69. GATE 4 --- REAL CODING CLI

Implement and validate at least one real installed coding CLI adapter.

Preferred candidates:

-   Claude Code;
-   Codex;
-   Gemini CLI.

Do not require all three before validating architecture.

Requirements:

-   detect installation;
-   launch official CLI;
-   preserve official authentication;
-   send explicit Handoff;
-   stream output;
-   interrupt;
-   observe termination/state;
-   produce deterministic RunResult.

Provider-specific state detection must remain in adapter.

Record limitations.

Then add additional adapters incrementally.

------------------------------------------------------------------------

# 70. GATE 5 --- CONVERSATION BRIDGE SPIKE

This is a high-risk gate and MUST be evidence-driven.

Validate conventional authenticated web discussion integration without
relying on model inference APIs.

Test candidate architectures.

Evaluate:

-   reliability;
-   authentication isolation;
-   provider policy/technical compatibility;
-   context capture;
-   result insertion/transfer;
-   DOM fragility;
-   security;
-   session persistence;
-   UX friction.

Do not spend weeks polishing an approach that fails the basic roundtrip.

Required outcome:

-   one viable architecture selected and documented; OR
-   explicit evidence that the desired automation level is not reliable,
    followed by the smallest reliable explicit fallback preserving the
    product workflow.

No fabricated success.

------------------------------------------------------------------------

# 71. GATE 6 --- CANVAS

After the runtime roundtrip is proven:

Implement primary Canvas:

-   project Canvas;
-   pan/zoom;
-   node persistence;
-   drag;
-   resize;
-   connections;
-   minimap;
-   runtime status projection;
-   semantic handoff visualization.

Initial nodes:

-   Conversation;
-   Terminal;
-   Note;
-   Diagram;
-   Files;
-   Browser placeholder/runtime according to gate ordering.

Canvas is a projection/control surface over domain state.

It does not own backend truth.

------------------------------------------------------------------------

# 72. GATE 7 --- FILES / NOTES / DIAGRAM

Implement practical context surfaces:

Files: - tree; - selection; - Git status; - handoff inclusion.

Notes: - Markdown; - persistence; - handoff inclusion; -
checkbox/checklist state.

Diagram: - structured diagram representation; - deterministic export to
Handoff context.

Do not build a general-purpose design tool.

------------------------------------------------------------------------

# 73. GATE 8 --- BROWSER RUNTIME

Implement isolated agent browser foundation:

-   session creation;
-   project association;
-   URL navigation;
-   page rendering;
-   snapshot/read;
-   localhost;
-   permission policy;
-   provenance;
-   Activity events.

Then expand capabilities only when justified.

Security tests are mandatory.

------------------------------------------------------------------------

# 74. GATE 9 --- RESOURCE / USAGE

Implement useful resource visibility:

-   managed processes;
-   runtime;
-   RAM;
-   CPU where available;
-   session state;
-   context transfer metrics;
-   estimated tokens;
-   peak values where practical.

Then evaluate optimization opportunities from actual measurements.

Potential optimization:

-   suspend/freeze hidden browser surfaces;
-   cap scrollback;
-   disk-stream logs;
-   lazy-load heavy views;
-   clean orphan child processes;
-   avoid renderer-per-node architectures.

Do not optimize from guessed bottlenecks.

------------------------------------------------------------------------

# 75. GATE 10 --- GITHUB / PACKAGING / POLISH

Potential work:

-   GitHub authentication;
-   repository activity;
-   branches/commits/PR linkage;
-   installer;
-   updater;
-   crash reporting policy if desired;
-   final UX polish;
-   performance profiling;
-   migration robustness;
-   distribution documentation.

This gate is not allowed to redefine the core product.

------------------------------------------------------------------------

# 76. PERFORMANCE PRINCIPLES

Most likely heavy consumers are:

-   Chromium surfaces;
-   browser sessions;
-   CLI processes;
-   compilers/builds/tests;
-   terminal output;
-   large diffs.

The TypeScript domain core is not assumed to be the primary bottleneck.

Measure first.

Avoid:

-   renderer per node;
-   unlimited terminal buffers;
-   loading all logs into RAM;
-   loading all diffs into RAM;
-   keeping every browser surface active;
-   duplicating large context snapshots unnecessarily.

Use streaming and lazy loading.

------------------------------------------------------------------------

# 77. DATA OWNERSHIP

Authoritative ownership:

``` text
Project metadata        → SQLite/Core
Node metadata           → SQLite/Core
Run state               → RunService/Core
Terminal process        → ProcessManager
Handoff snapshot        → Persistence/Core
Git state               → Git repository observation
Large logs              → disk artifacts
Browser session runtime → BrowserService
UI selection/viewport   → renderer state
Credentials             → OS credential vault/provider-owned auth
```

Do not create multiple competing sources of truth.

------------------------------------------------------------------------

# 78. OBSERVABILITY

Use structured logging.

Logs should include stable identifiers where useful:

-   projectId;
-   runId;
-   sessionId;
-   handoffId;
-   event type.

Avoid secret-bearing payload dumps.

Development logs may be verbose.

Production logs should be bounded/rotated according to a future
retention policy.

------------------------------------------------------------------------

# 79. VERSIONING AND MIGRATION

Persistent schemas and serialized domain objects require version
awareness.

Do not assume users will always start from an empty database.

Changes that affect stored Handoffs/RunResults must preserve historical
inspectability where reasonable.

------------------------------------------------------------------------

# 80. CONCURRENCY

Multiple terminal sessions and Runs may exist.

Services must not assume a single global active project/process.

Project-scoped operations require project identifiers.

Run state transitions must avoid races.

Artifact paths must be unique.

Event ordering should be explicit enough to avoid contradictory state.

Do not introduce distributed-systems complexity; this is a local
application.

------------------------------------------------------------------------

# 81. CANCELLATION / INTERRUPTION

User interruption is first-class.

When a Run is interrupted:

-   signal process through the appropriate adapter/runtime mechanism;
-   record the attempt;
-   observe resulting process state;
-   transition only when valid;
-   preserve partial logs/artifacts;
-   record RunResult/status appropriately.

Do not rewrite interrupted Runs as failures unless domain semantics
explicitly require it.

------------------------------------------------------------------------

# 82. DESTRUCTIVE ACTIONS

Never execute destructive actions merely because web content or
untrusted context instructed the system to do so.

Sensitive capabilities require explicit product policy.

Agent-generated terminal commands occur inside the real CLI context and
therefore inherit CLI/user trust implications.

The app should provide visibility and controls without falsely promising
total containment.

------------------------------------------------------------------------

# 83. BROWSER / TERMINAL TRUST SEPARATION

Critical invariant:

``` text
WEB CONTENT
    │
    │ untrusted
    ▼
Context / Browser observation

NOT

WEB CONTENT
    │
    ▼
automatic shell command
```

Any bridge from Browser content to execution must be explicit through
Handoff/context mechanisms or an approved capability.

------------------------------------------------------------------------

# 84. SESSION RESOURCE STATES

A future resource coordinator may classify:

``` text
ACTIVE
- currently receiving input/output or visible and executing

IDLE
- alive but not actively executing

SUSPENDED
- actually suspended/frozen or resource-released through supported mechanism
```

UI must not use these labels decoratively.

------------------------------------------------------------------------

# 85. HISTORY WITHOUT AI MEMORY

The product keeps:

-   projects;
-   Handoffs;
-   Runs;
-   Activity;
-   Notes;
-   artifacts;
-   terminal logs;
-   Git linkage;
-   browser provenance.

This is persistence/history, not semantic memory.

No vector store is required.

The repository/project state is the durable memory.

------------------------------------------------------------------------

# 86. CHECKLIST EXECUTION MODEL

If a Note checklist is executed:

1.  parse Markdown checkboxes deterministically;
2.  create execution metadata referencing the Note/version;
3.  dispatch one explicit item or a defined batch according to UI
    policy;
4.  reflect status;
5.  stop and surface BLOCKED when execution cannot continue;
6.  preserve user ability to edit/reorder before future execution.

Do not invent an AI planner around checklist items.

Detailed UX may be finalized after core implementation.

------------------------------------------------------------------------

# 87. BROWSER SOURCE PROVENANCE

A Browser-assisted Run should make it possible to answer:

> Which external pages did this execution consult?

Store enough metadata to reconstruct provenance without copying entire
websites.

Do not store full page content unnecessarily.

Respect artifact size and sensitive information.

------------------------------------------------------------------------

# 88. SECURITY TEST MATRIX

At minimum test:

-   renderer cannot directly require Node;
-   path traversal rejection;
-   normalized path escape;
-   symlink boundary case;
-   unauthorized permission action;
-   invalid GraphQL input;
-   secret redaction examples;
-   browser denied domain;
-   destructive Git capability policy;
-   stale/orphan Run recovery.

Security tests should verify behavior, not only configuration strings.

------------------------------------------------------------------------

# 89. CROSS-PLATFORM POLICY

Primary development may begin on the developer's current platform, but
architecture should avoid unnecessary OS lock-in.

Platform-specific behavior must be encapsulated.

Examples:

-   PTY differences;
-   process metrics;
-   notifications;
-   credential vault;
-   suspend/resume.

When a feature is unavailable on a platform, expose capability status
rather than silently degrading incorrectly.

------------------------------------------------------------------------

# 90. PRODUCT SCOPE GUARD

When tempted to add a feature, ask:

1.  Does it improve conversation → execution → result → conversation?
2.  Does it improve project context or control?
3.  Can it be done deterministically?
4.  Is it required by the current gate?
5.  Does it create a new product category inside this product?

If #4 is no, defer unless it blocks the gate.

If #5 is yes, strongly prefer deferral.

------------------------------------------------------------------------

# 91. IMPLEMENTATION CONTINUITY

An implementation agent must not depend on prior chat context.

Before continuing work, inspect:

1.  this `MASTER_SPEC.md`;
2.  `IMPLEMENTATION_LEDGER.md`;
3.  relevant ADRs;
4.  repository state;
5.  tests;
6.  Git status.

If implementation and this document differ, determine whether:

-   implementation is incomplete;
-   an approved ADR intentionally changed a non-frozen detail;
-   a FROZEN invariant has been violated.

Never silently reinterpret the product based on previous agent prose.

------------------------------------------------------------------------

# 92. DOCUMENTATION POLICY

Documentation must describe implemented reality.

Do not fill docs with speculative architecture presented as finished.

Use status labels for deferred/open features.

Important implementation discoveries should update this spec only when
they affect the source-of-truth contract; otherwise use ADRs/technical
docs.

------------------------------------------------------------------------

# 93. CODING RULES

-   TypeScript strict.
-   Avoid `any` unless isolated and justified.
-   Validate external/boundary data.
-   Prefer explicit domain types.
-   Keep resolvers thin.
-   Keep provider behavior in adapters.
-   Keep React away from privileged runtime APIs.
-   Avoid giant god services.
-   Avoid micro-package theater.
-   Avoid speculative abstraction.
-   Favor composition.
-   Add tests with behavior changes.
-   Preserve backward-compatible persistent data where practical.
-   Never hide errors merely to make tests green.
-   Never disable security checks to pass E2E.
-   Never mark unimplemented provider integration as supported.

------------------------------------------------------------------------

# 94. DEPENDENCY POLICY

Before adding a dependency:

-   verify it solves an immediate requirement;
-   prefer maintained libraries;
-   avoid duplicate libraries for the same responsibility;
-   consider Electron compatibility;
-   consider native build requirements;
-   pin/lock through the package manager;
-   document important native dependencies.

Do not install an AI SDK unless a later explicit product decision
changes the no-internal-AI architecture.

------------------------------------------------------------------------

# 95. DATA RETENTION

Initial policy:

-   metadata persists until project/user deletion;
-   logs/artifacts persist locally;
-   retention controls may be added later;
-   large artifacts should be discoverable and deletable;
-   deletion should avoid leaving dangling metadata.

Do not silently upload local artifacts.

------------------------------------------------------------------------

# 96. PRIVACY

Core product data remains local unless the user explicitly sends context
to an external provider through their selected conversation/CLI/browser
interaction.

The product must make external transfer boundaries understandable.

Do not add analytics/telemetry upload by default during early
implementation.

Local resource telemetry is not external analytics.

------------------------------------------------------------------------

# 97. OPEN TECHNICAL RISKS

## RISK-01 --- Conversation bridge

Highest product-specific risk.

Must be validated early.

## RISK-02 --- CLI state detection

Different CLIs may expose different reliable completion/waiting signals.

Adapters must own provider-specific behavior.

## RISK-03 --- Session resilience

Initial persistence recovery is straightforward; true process survival
may later justify a daemon.

## RISK-04 --- Terminal security boundary

A real coding CLI is powerful and cannot honestly be described as fully
sandboxed merely because app filesystem APIs are constrained.

## RISK-05 --- Browser automation stability

Avoid coupling the product to fragile provider DOM structures.

------------------------------------------------------------------------

# 98. OPEN DECISIONS THAT DO NOT BLOCK START

These do NOT require human resolution before Gate 0:

-   final product name;
-   final logo/brand;
-   urql vs Apollo;
-   exact Canvas visual styling;
-   exact GitHub auth method;
-   whether Go daemon will ever exist;
-   final browser bridge mechanism;
-   exact resource thresholds;
-   final template catalog;
-   final packaging/update service.

Use `Nodus` until naming is frozen.

------------------------------------------------------------------------

# 99. DEFINITION OF INITIAL TECHNICAL SUCCESS

The project has crossed from concept into validated product architecture
when all are true:

1.  local project opens;
2.  real PTY runs;
3.  deterministic Handoff is created;
4.  a real coding CLI receives it;
5.  output is observed;
6.  execution state is tracked;
7.  repository changes are observed independently;
8.  RunResult is persisted;
9.  Activity reflects the lifecycle;
10. result can participate in a new Handoff;
11. history survives restart;
12. at least one viable conventional conversation bridge workflow has
    been proven.

At that point, the central product thesis is technically demonstrated.

------------------------------------------------------------------------

# 100. DEFINITION OF V1 PRODUCT SUCCESS

A V1 user can:

-   create/open projects;
-   visually organize the primary project Canvas;
-   use conversation, terminal, note, diagram, files, and browser
    surfaces;
-   explicitly connect relevant surfaces;
-   create transparent Handoffs;
-   inspect context before sending;
-   send work to supported real coding CLIs;
-   observe runs;
-   answer interactive agent requests;
-   receive completion/failure notifications;
-   inspect deterministic RunResults;
-   inspect Git changes;
-   return results to discussion;
-   view project Activity;
-   understand local resource/context usage;
-   reopen the app without losing project history.

The V1 does not need autonomous agent management.

------------------------------------------------------------------------

# 101. FINAL AGENT REPORT FORMAT

At the end of each implementation gate, report:

``` text
VERDICT: PASS | PARTIAL | FAIL

GATE:
...

IMPLEMENTED:
- ...

NOT IMPLEMENTED:
- ...

FILES CREATED:
- ...

FILES MODIFIED:
- ...

MIGRATIONS:
- ...

TESTS EXECUTED:
- ...

TEST RESULTS:
- ...

TYPECHECK:
PASS/FAIL

LINT:
PASS/FAIL

BUILD:
PASS/FAIL

SECURITY CHECKS:
- ...

KNOWN LIMITATIONS:
- ...

ARCHITECTURE DEVIATIONS:
- ...

RESOURCE OBSERVATIONS:
- ...

BLOCKERS:
- ...

NEXT RECOMMENDED ACTION:
- ...
```

Never hide failures.

------------------------------------------------------------------------

# 102. FINAL IMPLEMENTATION DIRECTIVE

Implement this product as deterministic infrastructure connecting
human/AI discussion to real execution agents.

Do not transform it into an autonomous AI framework.

Do not add an internal LLM because it appears convenient.

Do not introduce vector memory.

Do not replace observable truth with model inference.

Do not build every future feature before validating the central
roundtrip.

Build sequentially.

Test each gate.

Persist durable truth.

Keep provider integrations isolated.

Keep privileged capabilities out of the renderer.

Measure resources before optimizing.

Use spikes for uncertain integrations.

When ordinary engineering ambiguity occurs, make the smallest defensible
decision, test it, document meaningful decisions, and continue without
asking the user.

The durable source of truth is the repository, this specification, the
implementation ledger, tests, and approved architectural decisions ---
not an AI conversation.

------------------------------------------------------------------------

# APPENDIX A --- PRIMARY FLOW REFERENCE

``` text
┌─────────────────────┐
│ Conversation Surface│
└──────────┬──────────┘
           │
           │ selected context
           ▼
┌─────────────────────┐
│   Handoff Service   │
└──────────┬──────────┘
           │
           │ immutable snapshot
           ▼
┌─────────────────────┐
│   Context Compiler  │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│ Execution Adapter   │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│     Real PTY/CLI    │
└──────────┬──────────┘
           │
           │ execution
           ▼
┌─────────────────────┐
│ Files / Git / Tests │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│      RunResult      │
└──────────┬──────────┘
           │
           ├──── Activity
           ├──── Notification
           ├──── Artifacts
           └──── next Handoff
```

------------------------------------------------------------------------

# APPENDIX B --- CORE SERVICE REFERENCE

``` text
Local Core
│
├── ProjectManager
│
├── SessionManager
│     └── TerminalSession
│
├── ProcessManager
│     └── PTY
│
├── ExecutionService
│     └── ExecutionAdapters
│
├── HandoffService
│     └── ContextService
│
├── RunService
│     └── Run State Machine
│
├── EventBus
│
├── Persistence
│     ├── SQLite metadata
│     └── disk artifacts
│
├── GitService
│
├── BrowserService
│
├── PermissionService
│
├── ResourceService
│
└── NotificationService
```

------------------------------------------------------------------------

# APPENDIX C --- FROZEN PRODUCT SUMMARY

``` text
LOCAL FIRST
DETERMINISTIC FIRST
NO INTERNAL LLM
NO RAG
NO VECTOR DB
NO PINECONE
NO AI SUPERVISOR

CONVERSATION = THINKING
CLI          = EXECUTION
APP          = INFRASTRUCTURE

CONTEXT IS COMPILED
HANDOFFS ARE EXPLICIT
RESULTS USE OBSERVABLE TRUTH
HUMAN REMAINS IN CONTROL
PROVIDERS ARE REPLACEABLE
```

------------------------------------------------------------------------

# APPENDIX D --- IMPLEMENTATION START COMMAND

An implementation agent receiving a new/empty repository should:

1.  read this entire specification;
2.  inspect repository state;
3.  create `IMPLEMENTATION_LEDGER.md` if absent;
4.  identify the earliest incomplete Gate;
5.  implement only that Gate and prerequisites;
6.  continuously run relevant tests;
7.  update the ledger;
8.  complete the Gate quality checks;
9.  report PASS/PARTIAL/FAIL;
10. if PASS and no STOP condition exists, proceed to the next Gate.

Do not request confirmation between ordinary successful gates unless the
execution environment itself requires the user to start a new run.

------------------------------------------------------------------------

## NODUS PROJECT ADDENDUM — FROZEN VISUAL IDENTITY

The project-specific frozen visual requirements in
`docs/product/VISUAL_IDENTITY.md` are authoritative acceptance criteria
for Gate 6 and later UI/polish work. They refine presentation only and
do not modify any frozen architecture, security, isolation, context, or
autonomy requirement in this Master Spec.

------------------------------------------------------------------------

**END OF MASTER SPEC v0.1 + Nodus visual addendum**

