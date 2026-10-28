# Current sequence diagrams

Ten code-backed paths. UI event edges are code traces unless explicitly marked observed; the blocked native dogfood requirement is not waived. IPC is direct Electron preload/main for normal Send and terminal paths, not a network GraphQL request. GraphQL remains an alternative local core API.

## 1. Normal local Send

Evidence: E01/E02/E12; R01 backend equivalent, UI event not dogfooded.

```mermaid
sequenceDiagram
participant Renderer
participant IPC
participant Main
participant Core
participant DB
Renderer->>IPC: context.createSource(LOCAL_USER_MESSAGE, selected=false)
IPC->>Main: trusted scoped request
Main->>Core: contextSurfaces/source service
Core->>DB: persist Source/payload metadata
Core-->>Renderer: Source receipt
Renderer->>IPC: conversation.timeline
Main->>Core: timeline(scope)
Core->>DB: read/filter Sources + Runs; reconcile missing Result Sources
Core-->>Renderer: local timeline
Note over Renderer,DB: No PTY, executor or provider/model call in this Send path
```

## 2. Prepare Handoff

Evidence: E01/E02/E04/E36; R01 propose.

```mermaid
sequenceDiagram
participant Renderer
participant IPC
participant Main
participant Core
participant DB
Renderer->>IPC: conversation.propose(excerpt, chosen Source IDs)
IPC->>Main: schema + trusted sender
Main->>Core: SourceService.compile(explicit IDs)
Core->>DB: resolve chosen provenance/payload
Core->>Core: sanitize, order, hash, estimate, serialize
Core->>DB: Handoff + context items READY
Core-->>Renderer: immutable captured Handoff
Note over Renderer,DB: No dispatch or LLM call
```

## 3. Execute Shell

Evidence: E06/E10/E16/E21; R01 three actual cycles.

```mermaid
sequenceDiagram
participant Renderer
participant IPC
participant Main
participant Core
participant DB
participant Adapter
participant PTY
participant Shell
Renderer->>IPC: reviewed startRun(previewId)
Main->>Core: revalidate preview/profile and authorize
Core->>DB: child Handoff and Terminal metadata
Core->>PTY: ProcessManager.spawn(project cwd)
PTY->>Shell: cmd.exe
Core->>DB: Run CREATED/STARTING/RUNNING
Core->>Adapter: execute(instruction,contextPath)
Adapter->>PTY: write context env + reviewed command + marker
PTY-->>Adapter: output + marker exit code
Adapter-->>Core: COMPLETED
Core->>DB: RunResult and lifecycle
Core->>PTY: terminate structured Run shell
```

## 4. Execute Codex

Evidence: E06/E09/E10; R01 one actual Run.

```mermaid
sequenceDiagram
participant Renderer
participant IPC
participant Main
participant Core
participant DB
participant Adapter
participant Child
participant CLI
participant Provider
Renderer->>IPC: startRun after review
Main->>Core: profile/scope/permission checks
Core->>DB: Handoff + terminal metadata; no PTY
Core->>Adapter: instruction + snapshot file path + config
Adapter->>Child: spawn argv; ignored stdin, output pipes
Child->>CLI: codex exec --json
CLI->>Provider: official CLI-owned model interaction(s), count unknown
CLI-->>Adapter: JSON bytes incl. thread.started and turn.completed usage
Adapter-->>Core: vendorSession event + raw OUTPUT
Core->>DB: persist verified vendor UUID
Core->>Core: append raw bytes to terminal.log
Adapter-->>Core: exit completion
Note over CLI,Provider: Auth route/effective model not read; no assumed subscription billing
```

## 5. Stop execution

Evidence: E10/E19; focused tests, current headed action not observed.

```mermaid
sequenceDiagram
participant Renderer
participant IPC
participant Main
participant Core
participant DB
participant Adapter
participant Child
Renderer->>IPC: environment stop(project, session)
Main->>Core: project/session ownership + terminate authorization
Core->>Core: owned RunService.stop
Core->>Adapter: stopRun(runId)
Adapter->>Child: terminate PTY or child as applicable
Adapter-->>Core: output ends / completion
Core->>DB: Result INTERRUPTED + terminationReason USER_STOP
```

## 6. Complete execution

Evidence: E10/E02; R01 four completions.

```mermaid
sequenceDiagram
participant Adapter
participant Core
participant DB
participant Git
Adapter-->>Core: exit code
Core->>Git: observe current workspace status/diff
Git-->>Core: observed files/diff, not inferred task changes
Core->>Core: write result.json and optional diff.patch
Core->>DB: insert RunResult
Core->>DB: final Run status
Core->>Core: publish completion event
Note over Core,DB: Result precedes lifecycle publication; crash reconciliation accounts for this window
```

## 7. Result returns to Conversation

Evidence: E02/E10/E23; R01 automatic local return.

```mermaid
sequenceDiagram
participant Core
participant DB
participant Renderer
Core->>DB: follow immutable Handoff origin chain
Core->>DB: check Result Source for runId + nodeId
Core->>Core: deterministic operational formatter
Core->>DB: create unselected RUN_RESULT Source if missing
Renderer->>Core: timeline poll
Core-->>Renderer: Run details + Result Source
Note over Core,Renderer: No LLM interpretation; narrative stays in raw Run log
```

## 8. Start Terminal

Evidence: E01/E15/E16/E18; R01 core spawn, UI event not dogfooded.

```mermaid
sequenceDiagram
participant Renderer
participant IPC
participant Main
participant Core
participant DB
participant PTY
participant Shell
Renderer->>IPC: terminal.start(project,node,cols,rows)
Main->>Core: validate node/cwd/capacity and PROCESS_START approval
Core->>PTY: spawn platform shell
PTY->>Shell: native interactive process
Core->>DB: persist CREATED/STARTING/ACTIVE metadata
Renderer->>IPC: attach(scope)
PTY-->>Main: output stream
Main-->>Renderer: terminal output event
Renderer->>IPC: scoped write/resize
Main->>PTY: data/dimensions
Note over Core,Shell: ACTIVE is published immediately, not a proven first-prompt readiness signal
```

## 9. Close Terminal

Evidence: E01/E15/E16/E18; R03 core close/PID check, UI event not dogfooded.

```mermaid
sequenceDiagram
participant Renderer
participant IPC
participant Main
participant Core
participant DB
participant PTY
participant Shell
Renderer->>IPC: explicit terminal.stop(scope)
Main->>Core: validated scope + PROCESS_TERMINATE permission
Core->>PTY: kill
PTY->>Shell: terminate
PTY-->>Core: exit callback
Core->>DB: STOPPED/FAILED metadata
Core->>Core: dispose native listeners and remove live map entry
Renderer->>IPC: detach when xterm view cleans up
Note over Renderer,PTY: Navigation/view close alone detaches renderer and leaves live PTY owned by core
```

## 10. Restart

Evidence: E02/E10/E38; R01 clean core reopen only, Electron restart NOT_TESTED.

```mermaid
sequenceDiagram
participant Renderer
participant Main
participant Core
participant DB
participant PTY
participant Child
Renderer->>Main: draft/session flush (code path only)
Main->>Core: shutdown
Core->>Child: stop owned executor children
Core->>PTY: terminate live PTYs
Core->>DB: clean/recovery metadata and close
Main->>Core: new application start
Core->>DB: migrate, expire pending/session permissions, reconcile
Core->>Core: durable Result recovers terminal Run status; missing live owner becomes INTERRUPTED
Core-->>Renderer: history and saved visual state
Note over Core,PTY: No OS process resurrection; history is not a live session
```
