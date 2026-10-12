# Current state machines

Source evidence E01/E06/E10/E16/E22/E32. Runtime E02/R01 shows completed paths and clean restart; unobserved transitions remain code-defined, not UI qualification.

```mermaid
stateDiagram-v2
 state "Local composer" as C {
  Editing --> Saving: Send
  Saving --> Editing: Source saved, clear same submitted text
  Saving --> Error: persistence rejected
  Error --> Saving: explicit retry
 }
 state "Handoff" as H {
  DRAFT --> READY
  DRAFT --> FAILED
  READY --> SENT
  READY --> FAILED
 }
 state "Run" as R {
  CREATED --> STARTING
  CREATED --> INTERRUPTED
  STARTING --> RUNNING
  STARTING --> FAILED
  STARTING --> INTERRUPTED
  RUNNING --> WAITING_FOR_INPUT
  WAITING_FOR_INPUT --> RUNNING
  WAITING_FOR_INPUT --> FAILED
  WAITING_FOR_INPUT --> INTERRUPTED
  RUNNING --> COMPLETED
  RUNNING --> FAILED
  RUNNING --> INTERRUPTED
 }
```

```mermaid
stateDiagram-v2
 CREATED --> STARTING
 CREATED --> STOPPED
 STARTING --> ACTIVE
 STARTING --> STOPPING
 STARTING --> FAILED
 STARTING --> ORPHANED
 ACTIVE --> IDLE
 ACTIVE --> SUSPENDED
 ACTIVE --> STOPPING
 ACTIVE --> FAILED
 ACTIVE --> ORPHANED
 IDLE --> ACTIVE
 IDLE --> SUSPENDED
 IDLE --> STOPPING
 IDLE --> FAILED
 IDLE --> ORPHANED
 SUSPENDED --> ACTIVE
 SUSPENDED --> IDLE
 SUSPENDED --> STOPPING
 SUSPENDED --> FAILED
 SUSPENDED --> ORPHANED
 STOPPING --> STOPPED
 STOPPING --> FAILED
 STOPPING --> ORPHANED
 ORPHANED --> STOPPED
```

The second graph is the shared TerminalSession domain transition model, not a claim every adapter implements every state. ProcessManager.suspend/resume explicitly throw; processSuspension is false. WAITING_FOR_INPUT similarly exists in Run state but does not add live Codex input. These are capability gaps/overloaded contracts, not evidence of a currently usable interactive agent. [E16/E22]

Result is inserted once per Run (unique relation); no separate Result lifecycle or automatic reinterpretation exists. Executor previews live in memory for ten minutes and are consumed at start; they are not restored as executable grants after restart. Provider gateway has its own DISCONNECTED/AUTH_REQUIRED/CONNECTING/AUTH_IN_PROGRESS/CONNECTED/etc states, with USER_CONFIRMED auth, remoteSessionId null. [E06/E23/E32]
