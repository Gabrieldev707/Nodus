# Provider qualification

Overall live status: PARTIAL / BLOCKED_BY_CONFIG. No real native Conversation account/key/model was supplied and qualified in this pass. No Builder key, CLI login, web subscription, agent platform key, cookie or token was reused. No billing/credits/provider installation was changed. Protected synthetic credentials were used only in an owned test profile and are excluded from Git.

| Provider | Mode | Implementation | Qualification |
|---|---|---|---|
| ChatGPT | WEB | Existing isolated official surface, auth gate, explicit browser fallback, chosen pasted capture | Controls available; account login and real chat not qualified |
| Claude | WEB | Same owned gateway model, separate provider partition | Controls available; account login and real chat not qualified |
| Gemini | WEB | Same owned gateway model, separate provider partition | Controls available; account login and real chat not qualified |
| OpenAI | API | Fixed Responses text endpoint; actual response/model/usage parser | Offline contract and headed controlled-response checks; live BLOCKED_BY_CONFIG |
| Anthropic | API | Fixed Messages endpoint and version header; actual text/model/usage parser | Offline contract and headed controlled-response checks; live BLOCKED_BY_CONFIG |
| Gemini | API | Fixed generateContent endpoint; user/model roles; reported modelVersion/usage | Offline contract and headed controlled-response checks; live BLOCKED_BY_CONFIG |

Native Send receives and persists the actual text returned by its adapter; headed tests replace only the fixed official transport with synthetic replies. That validates the production request, permission, persistence and renderer paths, not connectivity, account rights, model availability, provider price or real-world quality. The fixture model/key names never appear as a list of supported live models.

The implemented native adapter capability is text and selected text attachments. Streaming, tools, images/audio and automatic execution are unsupported and disclosed. Model capabilities/account availability remain unverified until an actual supported model replies. Usage is reported only from the reply; cost is Unknown. Credentials configured locally are distinct from RESPONSE_OBSERVED qualification. Configuration changes invalidate old thread dispatch without copying history.

Follow-up requires a human-configured legitimate account/key/model and a minimal authorized live call per provider to check real permission, cancellation and failure behavior. If WEB embedding/sign-in is blocked, use the explicit official-browser/copy/paste boundary; do not scrape or weaken sandboxing. This pass does not approve purchase or provider installation.

Official API contracts: [OpenAI Responses text](https://developers.openai.com/api/docs/guides/text), [Anthropic Messages](https://platform.claude.com/docs/en/api/messages/create), [Gemini generateContent](https://ai.google.dev/api/generate-content).
