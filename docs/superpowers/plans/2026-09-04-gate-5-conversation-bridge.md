# Nodus Gate 5 Conversation Bridge Spike Plan

**Goal:** Select and validate the smallest reliable bridge between a conventional authenticated discussion surface and Nodus without provider inference APIs, password storage, or fragile DOM coupling.

**Selected architecture:** Explicit selection transfer. Authentication and conversation history remain entirely inside the provider-owned browser session. The user explicitly supplies selected discussion text to Nodus; Core compiles it as a provenance-bearing `CONVERSATION_SELECTION` in an immutable Handoff. Nodus formats the observable RunResult as deterministic text that the user can explicitly paste back into the discussion.

**Rejected for V1:** Automatic access to an unrelated authenticated browser tab was denied by the browser security boundary. Embedded/provider DOM automation would additionally require human sign-in, provider-specific selectors, and broader sensitive-page authority. Those mechanisms are not prerequisites for the explicit bridge and are not claimed reliable.

## Evidence tasks

- [x] Inventory candidate architectures from the Master Spec.
- [x] Attempt only read-only discovery of an existing authenticated surface; preserve the security denial as evidence and do not circumvent it.
- [x] Add boundary validation for explicit conversation selection capture.
- [x] Add a provider-neutral ConversationBridgeService that creates a deterministic Handoff and formats deterministic result transfer text.
- [x] Expose capture/result-transfer operations through the in-process GraphQL boundary.
- [x] Prove the full explicit-selection → real Codex → RunResult → return-text roundtrip with the official authenticated CLI.
- [x] Run standard quality gates and Electron smoke; record security properties, friction, and limitations.

## Resolved STOP condition

The execution environment initially blocked the synthetic external transfer. The user then explicitly authorized the single read-only acceptance payload. The prepared test passed without accessing private browser/session data or modifying files, resolving the STOP condition.
