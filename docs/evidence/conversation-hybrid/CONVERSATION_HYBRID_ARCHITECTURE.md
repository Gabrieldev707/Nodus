# Conversation hybrid architecture

Baseline: 0387cf513c523aeb58b9a2a78cd1fc69a3847b16. Branch: codex/nodus-brand-integration.

## Ownership and additive scope

Conversation remains one of six Canvas primitives. Native chat is an additive domain/core/persistence/main-IPC capability. It is distinct from the official provider WEB surfaces, Archive, Sources, AgentSession, Shell and Builder. The existing Builder credential is never accessed by Conversation. No provider SDK or package was installed; only fixed official HTTP text endpoints are used. No destructive migration or broad architectural replacement was required.

The new 0015_native_conversation_hybrid migration appends three tables: native_conversations, native_conversation_messages and native_conversation_selection. Earlier migration bytes and historical Archive/Handoff records remain unchanged. Project ownership remains an SQL foreign key. Node IDs in native history are retained as historical identifiers rather than new foreign keys that would block existing visual deletion or silently cascade away chat history. Live operations validate the owned, existing CONVERSATION node in core; deleting a visual origin does not grant access to another project or rewrite a historical Handoff. Native chat is not added silently to existing project bundles.

## User paths

- Local notes: save a user message locally; no API assistant, model request, agent, PTY or automatic Source is created.
- WEB: choose ChatGPT, Claude or Gemini, use the existing isolated official surface or explicit browser fallback, and capture only an approved pasted excerpt. Provider history and authentication remain provider-owned; Nodus does not scrape messages, DOM, cookies or remote IDs.
- API: choose OpenAI, Anthropic or Gemini, enter an exact model available to the account and a dedicated protected key, then Send. The adapter is text-only and non-streaming. Models are not advertised as verified merely because a model identifier was entered.
- New conversation pins provider/model/configuration revision. Opening another thread or changing providers never transfers its history automatically and never calls a model. WEB selection temporarily keeps the native thread and its unsent draft; reselecting API restores that thread.

## Request and credential boundary

Renderer inputs are validated by strict domain schemas and nine trusted-main-frame IPC handlers. Credentials remain main-only, scoped by project/provider, encrypted through Electron safeStorage under the Windows account, and absent from snapshots and IPC results. There is no plaintext fallback. Protected-storage failure blocks setup/send. A model/key change increments configuration revision. The main transport rechecks the pinned revision before decrypting the key or dispatching, preventing an approval wait from sending an old conversation to a changed account.

Only Send compiles the current explicit Source IDs, current text attachments and optionally up to 20 completed recent message texts. Prior history is capped at 64 KiB; current text plus selected data is capped at 96 KiB. No workspace enumeration, all-Sources membership, raw terminal log, unrelated history or Result is added automatically. External Source data and text attachments are quoted as data. Every API send uses the existing EXTERNAL_INTEGRATION_ACTION permission gate, scoped to the owned conversation; a remembered decision remains an explicit user policy choice.

Fixed endpoints implement the official [OpenAI Responses text guide](https://developers.openai.com/api/docs/guides/text), [Anthropic Messages API](https://platform.claude.com/docs/en/api/messages/create) and [Gemini generateContent API](https://ai.google.dev/api/generate-content). Requests disable streaming, expose no arbitrary URL and request at most 2048 output tokens. These are adapter bounds, not a claim that every model/account supports every field. Provider errors remain failures; there is no fallback model, automatic retry or hidden continuation.

Request counts increment at dispatch. Requested and actually reported models are distinct. Tokens are taken from the provider reply; missing usage/model/cost remains Unknown. WEB subscriptions and official CLI authentication do not authenticate API chat. API prices are not invented.

## Durable lifecycle and context

Threads, selected thread, titles, chronological messages, errors, cancellation status, usage, explicit context manifests and unsent text/attachments/reference IDs persist in SQLite. Draft writes use version checks and serialized saves; opening a conversation reloads its authoritative version after flushing. Hydration blocks editing until restoration completes. Cancelling a permission wait denies that conversation's pending gate and dispatches nothing. Cancelling after dispatch records cancellation without fabricating a reply or claiming that a provider never received it. Startup reconciles unresolved pending messages to a readable cancelled state after migration. No pending model request is resumed automatically.

Initial history rendering loads the latest 50 messages. Earlier pages are loaded explicitly and anchored without forcing the reader to the tail; 200 messages require four pages, not 200 calls. Full chat uses structural node dimensions, independent of Canvas camera zoom. Smaller existing nodes remain compact and offer Focus; no project-wide resize/migration is performed.

Assistant text uses the existing safe bounded Markdown renderer, with code copy and copy-only HTTP(S) link addresses. HTML/images/embedded execution are not rendered or fetched. Attachments support up to four explicitly chosen UTF-8 text files (.txt/.md/.json/.csv), 64 KiB each; images, audio, tools and streaming are not advertised.

An explicit Use as Source preserves canonical authorship: USER text becomes a local CONVERSATION_SELECTION with verified LOCAL_USER_MESSAGE provenance; ASSISTANT text becomes an untrusted EXTERNAL_INTEGRATION Source. Prepare Handoff first retains the canonical Source and opens the existing human instruction/review path; it never executes from a model response. Existing Run/Result/Agent links remain in the secondary Excerpts & results surface, including navigation to a revealed Run. Builder, MCP and EV16 are not started.
