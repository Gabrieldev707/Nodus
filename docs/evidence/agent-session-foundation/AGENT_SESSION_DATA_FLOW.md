# Agent Session foundation data flow

Baseline: `afcafebb7c97ef8d9dcb70cedeabac583757591e`. This pass implements durable agent execution without a Conversation redesign.

```mermaid
flowchart LR
  C[Conversation: local Send, zero model calls] -->|explicit excerpt and chosen Sources| H[READY Handoff: durable exact snapshot]
  H -->|core prepares and human reviews| E[ExecutionContract v1: strict schema and SHA-256]
  E -->|permission gate and reservation| A[AgentSession: durable logical identity]
  A --> R[Run: one execution attempt]
  R --> O[Operational Result]
  R --> N[AgentResponse: official structured narrative]
  O -->|agentResponseId| N
  O -->|local unselected RUN_RESULT Source| C
```

The renderer sends identifiers, a bounded instruction, and an explicit Source selection through trusted IPC. It cannot supply an executor contract, command array, permission object, or vendor session handle. Core creates the contract from the persisted READY Handoff and current compatible profile. For an existing Handoff, it reuses that Handoff instead of creating a duplicate child snapshot at dispatch. Project/Note/checklist preparation persists a Handoff before review.

The canonical contract contains project/cwd, one task instruction, agent type/session/profile version/requested model and effort, explicit continuation identity, context references with content hashes/trust/byte sizes, effective sandbox/approval policy, the Nodus project permission gate, and provenance. Supporting excerpts remain in the Handoff; the contract does not duplicate full context. Existing Handoff instruction/content hashes and manifest remain provenance. Legacy USER_INSTRUCTION items and the Run's independently readable context artifact remain compatible.

The context hash covers exact serialized snapshot bytes, including headers. Contract byteSize measures that serialization; historical context metrics count content bytes and estimate tokens. Neither is provider billing. Contract SHA-256 uses recursively sorted JSON object keys; array order is preserved. A standalone JSON Schema accompanies the strict runtime Zod schema. Runtime validation additionally enforces agent/configuration/permission consistency, current project/profile/Handoff state, and reservation ownership.

Review shows instruction, selected items, exact serialized payload, requested model/effort, workspace, effective sandbox/approval/network policy, and contract hash. Start revalidates before and after Nodus authorization. Immediately before CLI dispatch it rechecks project/profile/Handoff against the reserved session. RunService independently checks instruction, project, cwd, continuation and serialized context against the exact contract; it writes the canonical contract artifact and passes that path to the official CLI.

Review-equals-dispatch means Nodus's explicit instruction/context/profile/scope bytes. Official CLI system instructions, tools, inherited configuration and resumed vendor history are CLI managed. Review explicitly discloses official continuation; Nodus does not claim to measure the whole provider prompt or disable vendor configuration.

Codex emits official thread.started, item.completed agent_message and turn.completed usage events. Only structured assistant narrative is captured; tool output and reasoning are excluded. Raw stdout/stderr remains in the local terminal log. AgentResponse stores up to 131072 characters, bounded message IDs, truncation/redaction/partial flags and provenance. Result references its ID; existing Result and Conversation surfaces show at most 8192 characters. No summarization model is called.

The automatic local return creates one unselected RUN_RESULT Source with Result/Run/AgentSession/AgentResponse references and a bounded narrative excerpt. Reconciliation is idempotent. This does not select the response for another agent or dispatch another Run. Chosen Result Sources are UNTRUSTED_DATA. The legacy node-scoped Conversation capture now preserves local node origin and untrusted provenance.

Migration 0013 adds agent_sessions, execution_contracts and agent_responses; nullable Run session/contract columns and Result response linkage preserve legacy rows. No historical AgentSession or vendor identity is fabricated. Contracts/responses are immutable SQLite records. Existing WorkSession navigation and terminal_sessions process records remain separate.
