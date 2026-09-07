# Gate 5 Conversation Bridge Spike

## Decision

Nodus V1 uses an **explicit selection bridge**. The conversation provider retains authentication, cookies, history, and its own UI. Nodus receives only text the user deliberately selects/transfers and returns a deterministic, provenance-bearing RunResult text block for deliberate transfer back.

This is a real bridge architecture, not simulated provider integration. It deliberately defines integration at the user-controlled transfer boundary instead of claiming access to provider-private history.

## Candidate evaluation

| Candidate | Reliability | Authentication isolation | DOM fragility | Security | Session persistence | UX friction | Decision |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Embedded Chromium/WebContentsView with DOM automation | Unproven across providers | Requires separate provider login in an app partition | High | Broad remote-page authority | Chromium cookies could persist | Low after setup | Rejected for V1 pending separate authorized provider spike |
| Companion access to an existing browser tab | The environment exposed tab metadata, but private-page attachment was denied | Reuses browser auth but crosses a sensitive-page boundary | Medium/high if DOM-driven | Requires explicit per-surface authority | Browser-owned | Potentially low | Rejected under current authority; denial was not circumvented |
| Explicit selected-text transfer | Deterministic local input/output | Complete: provider credentials/session never enter Nodus | None | Only user-selected text crosses the boundary | Provider-owned | One explicit transfer each direction | Selected |

## Roundtrip contract

```text
Authenticated provider UI (provider-owned)
  -> user explicitly transfers selected text
  -> captureConversationSelection validates and labels provenance
  -> immutable Handoff
  -> provider-neutral RunExecutionAdapter (real Codex acceptance)
  -> deterministic RunResult
  -> conversationResultTransfer renders observable facts
  -> user explicitly transfers result to provider UI
```

## Security and policy properties

- No provider passwords, cookies, tokens, or conversation history are requested or stored.
- No provider inference API is used.
- No DOM selectors or injected page scripts are part of the selected architecture.
- External transfer is understandable and occurs only through explicit user action.
- Result text contains observable Run facts and local-artifact availability, not inferred summaries.

## Known friction and future experiments

The selected V1 fallback requires one explicit transfer in each direction. Provider-specific embedded or companion automation may be tested later only with an isolated session, explicit external authorization, navigation allowlists, and independent provider-policy review. It must outperform this fallback without weakening authentication isolation or depending on unstable DOM structure.

