# Current interaction architecture

Baseline f62ff04352e7f072a66b171df1637945c862ad94. Definitions and edges below are code-proven. R01 separately exercised backend Send-equivalent, 3 Shell cycles, one Codex Run and clean core restart. R04 blocks current human UI qualification.

```mermaid
flowchart TD
 U[Local user composer] -->|Send: createSource| S[Source: LOCAL_USER_MESSAGE; unselected]
 S --> T[Local Conversation timeline]
 U -->|Prepare: explicit excerpt + chosen IDs| H[Ready immutable Handoff]
 H --> P[Executor profile + preview]
 P --> A[Reviewed Run start + scoped permission]
 A --> H2[Child execution Handoff]
 H2 --> R[RunService: context.txt + terminal.log]
 R --> SH[ShellAdapter: own PTY command + completion marker]
 R --> CX[CodexAdapter: spawned exec --json; stdin ignored]
 R --> CL[ClaudeAdapter: spawned --print; not installed here]
 SH --> RR[Structured RunResult]
 CX --> RR
 CL --> RR
 RR -->|if local Conversation origin resolves; deterministic metadata| RS[Unselected Result Source]
 RS --> T
 CX -->|raw narrative and usage JSON| LOG[Durable Run log]
 FT[Terminal Start] --> FP[Separate free Shell PTY via ProcessManager]
 FP --> XT[xterm view; navigation detaches view]
 WEB[Provider browser surface] -. explicit user paste only .-> U
```

Send has no assistant response step. Preparing/executing is a separate reviewed flow. The free Terminal is not the Codex execution surface. Structured non-Shell Runs have terminal_sessions metadata without owning a ProcessManager PTY. Conversation source links are local; provider website storage/history is a different ownership system. [E01/E02/E06/E09/E13/E16/E21/E33; R01]

Current golden path: type/request → Prepare → explicit excerpt/Source review → Ready Handoff → choose/review Executor/Profile → preview → confirm Run → permission if required → observe Run → inspect metadata Result and raw log → explicitly choose Result context + new instruction → new reviewed execution. It keeps local provenance but does not import a narrative assistant turn. [E01/E07/E36]
