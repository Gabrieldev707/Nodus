# History validation

Native Conversation owns a separate local SQLite history. Official WEB history, approved Archive excerpts, Sources and Agent Results remain distinct. The selected native thread, provider, auto title/recency, messages/status, unsent text, text attachments and chosen reference IDs persist. A cold restart restored provider, chronological history, draft and attachment through Canvas → Focus, with zero automatic request. Restoring the app's Canvas view is not a claim that it automatically restores the prior Focus overlay.

## Headed synthetic history stress

An owned test profile was seeded offline with 1/20/50/100/200 synthetic records solely as corpus setup. Selection/Open, typing, paging and focus were exercised through visible UI controls; this was not 200 provider calls. Core independently tests chronology and page bounds with real SQLite. The table below records complete observation time, including the system process probe, and is **not renderer latency**.

| Messages | Initially rendered | After explicit paging | Pages | Initial / final DOM elements | Observation ms |
|---|---|---|---|---|---|
| 1 | 1 | 1 | 1 | 43 / 43 | 1254 |
| 20 | 20 | 20 | 1 | 347 / 347 | 1197 |
| 50 | 50 | 50 | 1 | 827 / 827 | 1203 |
| 100 | 50 | 100 | 2 | 827 / 1627 | 1271 |
| 200 | 50 | 200 | 4 | 828 / 3227 | 1779 |

Latest-page rendering is capped at 50 messages. Earlier pages prepend chronologically and preserve the reading anchor; reaching the first message requires explicit paging. The viewport does not force the user to the tail while reading older content; Latest messages returns explicitly. Composer input/focus remained available across all corpus sizes. There is no silent deletion/truncation of saved messages. Pagination is used instead of unmeasured virtualization.

Draft writes serialize and compare versions. Hydration blocks editing until the owned authoritative record is loaded. Switching native/WEB/provider/history flushes the current draft and restores the target's own draft without copying confidential history or making a request. Attachments/reference IDs are per-thread drafts. API context includes only optional recent completed text history, capped at 20 messages/64 KiB, and current explicitly selected context; this request bound is distinct from visible/saved history.

Pending messages survive as cancelled on startup; no request is resumed automatically. Failed/cancelled attempts stay readable and require explicit Prepare retry and Send. Only actual returned assistant content creates an assistant message. Local notes create no fake assistant.

Limits: stress uses synthetic text, not every possible 200-message maximum-sized adversarial transcript. Native history is local and is not silently included in existing project bundles. No authenticated provider WEB history was harvested or qualified.
