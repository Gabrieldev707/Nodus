# Token and context audit

Context compilation is deterministic selection, sanitization, validation, ordering, byte/token measurement, provenance and integrity serialization. It does not automatically summarize history. The principle “Context is compiled, not copied” is PARTIAL if interpreted as semantic compression: contents remain text inside the compiled payload. If interpreted as structured explicit selection, it is supported. No product-principle contradiction is forced from an ambiguous slogan. [E03/E04/E12]

| Path | Compiler use | Included/excluded |
| --- | --- | --- |
| Conversation Send | No compilation/model call | Save one local message unselected. |
| Conversation propose | SourceService.compile(explicit IDs), Handoff ContextService | Explicit excerpt + selected IDs; no full Conversation/provider history. |
| Legacy capture | Handoff ContextService | Explicit excerpt from user, eligible Canvas connection. |
| Surface Handoff | ContextService preview/confirm | Saved context eligible under explicit connection policy. |
| Project execution | SourceService + ContextService | Instruction + globally selected Sources; no implicit full project files. |
| Note execution | SourceService + ContextService | Instruction, saved Note if not already selected, chosen Sources. |
| Handoff execution | Handoff snapshot reconstruction | Immutable captured context; child Handoff captures it again. |
| Guided Builder | Local Library/recipe logic | Does not use full Conversation compiler as LLM history. |
| Remote Builder | Separate constrained payload builder | Explicit request/answers + public Library. |
| Result continuation | No model call at Use Result; later explicit Source compilation | Operational Source text; raw narrative/log not automatically included. |

Metrics exclude generated provenance, CLI prompt, CLI tools/system instructions, resume history and any workspace reads. No soft token-window limit, semantic summarizer or automatic truncation was found in this compiler. Hard bytes: 10MB content and serialization; file Sources 2MB/item; input contracts have their own text limits. [E03/E09/E12]

| Messages | Fixture variant | Content bytes | Content estimate | Serialized bytes | Serialization char estimate | Explicit all-history estimate |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | none | 99 | 25 | 171 | 43 | 25 |
| 1 | small | 227 | 57 | 381 | 96 | 25 |
| 1 | multiple | 995 | 249 | 1313 | 329 | 25 |
| 1 | large | 262243 | 65561 | 262397 | 65600 | 25 |
| 1 | previous_result | 146 | 37 | 288 | 72 | 25 |
| 1 | long_logs | 80099 | 20025 | 80253 | 20064 | 25 |
| 10 | none | 99 | 25 | 171 | 43 | 250 |
| 10 | small | 227 | 57 | 381 | 96 | 250 |
| 10 | multiple | 995 | 249 | 1313 | 329 | 250 |
| 10 | large | 262243 | 65561 | 262397 | 65600 | 250 |
| 10 | previous_result | 146 | 37 | 288 | 72 | 250 |
| 10 | long_logs | 80099 | 20025 | 80253 | 20064 | 250 |
| 50 | none | 99 | 25 | 171 | 43 | 1250 |
| 50 | small | 227 | 57 | 381 | 96 | 1250 |
| 50 | multiple | 995 | 249 | 1313 | 329 | 1250 |
| 50 | large | 262243 | 65561 | 262397 | 65600 | 1250 |
| 50 | previous_result | 146 | 37 | 288 | 72 | 1250 |
| 50 | long_logs | 80099 | 20025 | 80253 | 20064 | 1250 |
| 100 | none | 99 | 25 | 171 | 43 | 2500 |
| 100 | small | 227 | 57 | 381 | 96 | 2500 |
| 100 | multiple | 995 | 249 | 1313 | 329 | 2500 |
| 100 | large | 262243 | 65561 | 262397 | 65600 | 2500 |
| 100 | previous_result | 146 | 37 | 288 | 72 | 2500 |
| 100 | long_logs | 80099 | 20025 | 80253 | 20064 | 2500 |
| 200 | none | 99 | 25 | 171 | 43 | 5000 |
| 200 | small | 227 | 57 | 381 | 96 | 5000 |
| 200 | multiple | 995 | 249 | 1313 | 329 | 5000 |
| 200 | large | 262243 | 65561 | 262397 | 65600 | 5000 |
| 200 | previous_result | 146 | 37 | 288 | 72 | 5000 |
| 200 | long_logs | 80099 | 20025 | 80253 | 20064 | 5000 |

Every row is a controlled compiler fixture, not a paid request or rendered long-history measurement. Synthetic excerpt is 99 characters at each count. Sources are 128 bytes, 3 small items (128/512/256), 262144-byte large item, one deterministic previous-result sample, or 80000 bytes of synthetic logs. Source variants only enter if explicitly included. Actual normal Send sends zero tokens to a model.

Duplication: distinct IDs with 1000 identical bytes compile twice, adding 1000 bytes and 250 estimated tokens. Same composer text defaults into separate instruction plus excerpt (N bytes duplicated in representation; conditional model ingestion). Child Handoff recapture increases durable prepared metrics: observed 488 prepared vs 244 transferred estimated tokens across four cycles. Result Source + full log duplication is not automatic, but can be created by explicit manual captures. [E01/E02/E03/E06/R01]

Real Codex stdout reported input_tokens=38715, cached_input_tokens=32512, cache_write_input_tokens=0, output_tokens=203, reasoning_output_tokens=62. These are CLI event values, not an audited invoice or exact per-request ledger. Usage did not ingest them. Requested model/effort were null; effective values remain UNKNOWN. [E09/E30/R01]
