# Conversation baseline audit — before implementation

Baseline: 0387cf513c523aeb58b9a2a78cd1fc69a3847b16; branch codex/nodus-brand-integration; live Git sync 0/0, tracked clean, 50 previous raw EV14 files retained. This document was written before any implementation source edit.

## Twelve mandatory questions

1. **Send:** ConversationSurface.sendMessage in apps/desktop/src/canvas/NodeVisualSurface.tsx creates a CONVERSATION_SELECTION Source with captureMethod LOCAL_USER_MESSAGE, provider manual and associatedProvider set to the chosen label. It clears the composer and refreshes the local timeline. It dispatches no provider API request and no coding agent. The selected web label does not change that local-only behavior.
2. **Web surfaces:** ChatGPT, Claude and Gemini descriptors exist. ProviderFocusRuntime creates an isolated sandboxed WebContentsView with a provider partition, no privileged preload, navigation allowlist, denied permissions/downloads and explicit browser fallback. It does not read DOM, messages, cookies or remote IDs. Embedding/sign-in is not qualified merely by supportsEmbeddedSurface=true.
3. **Native API adapters:** No OpenAI/Anthropic/Gemini Conversation API transport exists. ConversationBridgeService captures reviewed text and formats RunResult; it is not a chat adapter. BuilderRemoteService has a separate OpenRouter-only Builder capability and credential; it must remain unchanged and must not silently authenticate Conversation.
4. **Authentication:** Web authentication is UNKNOWN or USER_CONFIRMED through a human event, not provider verification. External-browser sign-in is not transferred to embedding. No native Conversation API credential/configuration broker exists. API key setup capability is not an available connector in this session. No unrelated CLI/subscription/Builder credential will be reused.
5. **Assistant responses:** The timeline can render local captured excerpts and actual Agent Run/Result narratives. It currently cannot dispatch native chat Send and receive its API assistant response. API-native streaming/tools/media are absent; web response extraction is unsupported.
6. **Persistence:** Local user messages are Sources in SQLite, ordered by the existing conversation event projection. Work-session visual state preserves composer/provider/destination drafts. The nominal ConversationSession domain record does not provide native chat message history, New/Open thread UX or provider-qualified turns. Native API history must be separate from captured excerpts, web account history and Agent Runs.
7. **Source lifecycle:** SourceService.create validates inputs/project, derives stable type+origin+locator identity, rejects duplicate identity, redacts content/metadata, records byte counts and SHA-256, stores >256 KiB content in a bounded artifact, and persists it. FILE/NOTE and captured Result/archive/web types have different live/captured resolution. Archive provenance is verified separately. CONVERSATION_SELECTION currently defaults to TRUSTED_LOCAL regardless of whether pasted text came from a remote provider; new API assistant excerpts must not inherit that trust accidentally.
8. **Handoff inclusion:** SourceService.compile(projectId, explicitIds?) and ContextHandoffService resolve selected references, bounded content, hashes, changed/missing/corrupt/foreign references and exclusions. Existing UI can choose context and propose/capture a Handoff. Review and execution stay separate. A native API request must compile explicit reference IDs rather than silently copying project-selected Sources or raw logs.
9. **Run/Result references:** ConversationRunMessage and ConversationResultMessage render operational history and bounded links to the existing owned Agent session. These are executor outcomes, not native provider chat turns. The last pass qualified the Result link through Focus; preserve that boundary.
10. **Canvas/Focus:** Canvas displays a compact identity/activity representation without a full composer. Focus mounts the local chronological timeline, fixed lower composer, context sidebar and optional web controls. It does not have API mode, API-native history, attachment capabilities or native provider responses. Canvas zoom transforms the viewport; geometry is separately persisted by the structural editor.
11. **Dimensions:** NODE_MIN_SIZE currently permits Conversation at 260×160 CSS pixels; creation defaults to 320×220. These are compact-node minima, not a validated full chat minimum. 720×560 is a proposed full-layout threshold to measure, not a reason to resize or migrate all existing nodes. Keep valid compact geometry and distinguish structural size from Canvas zoom.
12. **Implemented/partial/absent:** See matrix below. No entity named discursos was found in the inspected domain; the relevant current entity is Source. This does not invent a separate speech domain.

## Capability matrix

| Capability | Baseline status |
|---|---|
| Local text persistence / drafts / Source/Handoff capture | IMPLEMENTED |
| Six primitives / Canvas geometry / Focus | IMPLEMENTED |
| Run/Result → Agent link | IMPLEMENTED |
| Web isolated surface and browser fallback | IMPLEMENTED, authentication/embedding compatibility PARTIAL |
| Automatic web message sending/reading/history scraping | UNSUPPORTED; must not implement |
| Native API provider abstraction/request/assistant persistence | ABSENT |
| Native New/Open Conversation history | ABSENT |
| Safe rich native conversation Markdown | ABSENT in current local message path; reusable bounded Agent renderer exists |
| Native provider key broker | ABSENT; existing safeStorage pattern available without reusing Builder state |
| Native streaming/tools/media upload | ABSENT |
| Empirically validated full Canvas chat size / scale matrix | ABSENT |

## Implementation decision and limits

The approved mission explicitly requests native API chat/history. It can be added within the existing domain/core/persistence/trusted main IPC layers using additive tables and separate scoped OS-protected provider keys. It requires no replacement architecture, destructive migration, seventh primitive, unsupported web automation or Builder/Terminal modification. Ordinary implementation of these requested missing capabilities proceeds within that scope. A change beyond these boundaries requires human review before implementation.

Official text APIs are supported integration paths: OpenAI Responses, Anthropic Messages and Gemini generateContent. API models must be explicitly configured; no working model/account/subscription or price is inferred. Live provider qualification requires an explicitly scoped Conversation credential and authorization. If unavailable, qualify transports with isolated fixtures and report PARTIAL/BLOCKED_BY_CONFIG for live API behavior, never a fabricated live PASS.

## Primary source references

- apps/desktop/src/canvas/NodeVisualSurface.tsx: ConversationSurface/sendMessage and compact/Focus surfaces.
- apps/desktop/electron/shared/conversation-provider.ts and main/provider-focus-runtime.ts: web capability/authentication truth.
- apps/desktop/electron/main/conversation-ipc.ts: current capture/propose/timeline only.
- packages/domain/src/entities.ts and canvas-constants.ts: nominal session model and 260×160 compact geometry.
- packages/orchestration/src/source-service.ts and context-handoff-service.ts: Source identity/redaction/hash/compile behavior.
- packages/core/src/conversation-continuity.ts: persisted owned provenance chains.
- apps/desktop/electron/main/builder-remote-service.ts/storage.ts: unrelated Builder-only OpenRouter configuration.
- [OpenAI text generation](https://developers.openai.com/api/docs/guides/text), [Anthropic Messages](https://platform.claude.com/docs/en/api/messages/create), [Gemini generateContent](https://ai.google.dev/api/generate-content): official integration contracts, not account qualification.

EV14 remains BLOCKED_BY_BENCHMARK_ENVIRONMENT; all 498 protected hashes must be preserved. EV16 remains NOT_STARTED. No API request, provider authentication change or migration has been performed by this audit.
