# Source integrity audit

The complete lifecycle was inspected in production SourceService, native Conversation service, domain schemas, Source details and the existing reviewed Handoff path. Automated tests exercise the real core and SQLite. This audit distinguishes code inspection, contract regression and headed UI observation; it is not a claim that every Source type was manually re-created in this pass.

| # | Audit item | Result / evidence |
|---|---|---|
| 1 | Local messages | Local notes persist as messages, not automatic Sources; explicit capture remains available. Legacy and canonical native USER selections retain verified local authorship; assistant selections cannot be recast as local authority. |
| 2 | Provider content | Native assistant selection is EXTERNAL_INTEGRATION, origin external, integrationKind native-conversation, UNTRUSTED_DATA, initially unselected. |
| 3 | Selected excerpts | Canonical raw-text offsets, SHA-256 and UTF-16 surrogate-boundary validation; no fabricated provider-web selection offsets. |
| 4 | Files and Notes | Existing SourceService safe relative paths, workspace containment and supported Note reference resolution retained. No automatic directory scan. |
| 5 | Agent Results | Existing RUN_RESULT captured reference/run linkage and explicit reuse remain separate from API message history. |
| 6 | Association | Project/node/conversation/message identity checked in core and again when native Source compiles. |
| 7 | Stable identity | Source identity hashes type/origin/locator; native locator includes message ID, range and selection hash. |
| 8 | Trust | Pasted CONVERSATION_SELECTION without LOCAL_USER_MESSAGE is conservatively untrusted in new capture, list projection and future compilation. Historical Handoff bytes remain immutable. |
| 9 | Provenance | Message hash, role, provider, requested/reported model, capture method, range and selection hash must match the canonical durable message. |
| 10 | Deduplication | Repeated native capture of the same message/range/hash returns the existing Source; broader SourceService duplicate identity remains rejected. |
| 11 | Hashing | Native message text hash is checked on read; Source payload/baseline hash and artifact checks remain in SourceService. |
| 12 | Persistence | Native records and existing Sources survive restart; no message/Source equivalence or invented remote history. |
| 13 | Selection | Capture leaves Source unselected. Each API request uses explicit IDs from its composer, rather than all globally selected Sources. |
| 14 | Handoff | Only reviewed user instruction and explicit bounded selections enter immutable Handoff. Native response context is never promoted into execution authority. |
| 15 | Stale/missing | Missing, foreign, corrupted or mismatched canonical native content fails closed before compilation/dispatch; unavailable selected IDs also block Send. |
| 16 | Project isolation | Owner validation rejects foreign project/node/message associations; project SQL ownership remains enforced. |
| 17 | Secrets | Source content/metadata and outbound message/attachments are redacted by the existing routines. API keys stay main-only and are excluded from publication. |
| 18 | Long content | Existing Source item/total bounds and verified large-payload artifacts retained; native request adds tighter 96 KiB data plus 64 KiB history caps. |
| 19 | Details | Existing Source details show origin/type/trust/content/metadata; native Source stores actual provider/model and message/range hashes for inspection. |
| 20 | Actual inclusion | Saved request manifest records explicit Source IDs, content hashes, bytes/trust, attachment hashes and history message count. No hidden entire-project inclusion. |

Native provenance cannot be recast through createSource as a trusted local selection: canonical ASSISTANT metadata requires the external/untrusted Source type, origin and integration kind; canonical USER metadata requires the local Source type and verified local-message capture method. Role/provider/hash verification rejects forged authorship. Stored preexisting Sources are not bulk-rewritten. Future compilation of ambiguous pasted selections is conservative. Existing immutable Handoffs/archive snapshots retain original bytes and hashes.

“Discursos” was not found as a separate current domain/product entity. The relevant current entities are messages, Sources, captured archive excerpts, Handoffs and Results.

Remaining limits: provider WEB identity is user-confirmed, not server-certified; manual pasted excerpts do not carry a verified remote message ID. Canonical native provenance verifies local durable records and integrity, not cryptographic provider authorship. Deleted visual origins preserve historical IDs but live access requires an existing owned node. Native history does not silently enter existing project bundles.
