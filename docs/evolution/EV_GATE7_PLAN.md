# EV-GATE 7 — Context & Sources plan

Date: 2026-09-10  
Authority: Master Spec + post-MASTER Evolution Spec + EV0 matrix + explicit human EV7 authorization

## Gate boundary

EV7 makes Sources, deterministic context compilation and Handoff provenance first-class. The frozen rule is **Context is compiled, not copied**: only explicit selections and deterministic policies participate. The implementation contains no LLM, embeddings, RAG, semantic search, relevance scoring, summarizer or AI context router. Sources remain contextual to Project/Session, Inspector, Canvas and Handoff surfaces; no permanent Sidebar section is added. EV8 and later features remain outside this loop.

## Domain and persistence contract

- `Source` has a stable id, project scope, one of the twelve approved explicit types, origin, live locator, trust classification, inclusion state and provenance metadata.
- Duplicate identity is deterministic within a project. Remove and selection changes are explicit and durable.
- A live Source can report `AVAILABLE`, `CHANGED`, `MISSING`, `TOO_LARGE` or `CORRUPT` without rewriting historical Handoffs.
- Each confirmed Handoff stores an immutable Context Manifest. Applicable fields include Source id/type, origin, path/URL/id, capture timestamp, exact byte size, local `estimatedTokens`, SHA-256, selected range, Git revision, inclusion reason and snapshot artifact.
- Small snapshot content may remain inline. Large snapshot content is written under project-scoped artifact storage and SQLite retains metadata/reference rather than the large body.
- Snapshot reads verify artifact scope and SHA-256. Missing or corrupted artifacts fail explicitly and cannot fall back to a mutable live origin.
- Historical content remains byte-identical after edit, deletion, rename or restart.

## Source resolution contract

- File and Folder resolution enforces normalized project-relative paths, canonical workspace containment, traversal rejection and symlink-boundary rejection.
- File ranges use explicit one-based inclusive line bounds and snapshot only those exact UTF-8 bytes.
- Note and Diagram resolve from project-owned persisted entities; Diagram uses the deterministic `NODUS_DIAGRAM_V2` export.
- Git status/diff are live deterministic repository observations. Git commit is tied to an exact verified revision.
- Run result and Conversation selection resolve from existing project-owned immutable records.
- Web source and Documentation URL accept only explicit user capture/reference. Web content is `UNTRUSTED_DATA`; it cannot alter instruction, grant permission or trigger execution.
- Repository reference and External integration use neutral metadata contracts. EV7 adds no GitHub module or integration-specific adapter.
- Missing/oversize/unavailable Sources are shown as excluded with reason codes and never silently included.

## Handoff Preview and interaction contract

- Preview displays destination, truthful local estimates, exact chars/bytes/item/file counts, Included and Excluded groups, and progressive provenance details.
- `Edit Context` returns to explicit Source selection. Cancel consumes no Handoff and starts no Run. `Send` confirms exactly the previewed snapshot; source mutation after Preview cannot replace captured bytes.
- Drag payloads use an allowlisted `application/x-nodus-source` reference. A Canvas drop selects the Source contextually; compatible Handoff destinations accept the same stable Source reference without implicit dispatch or a seventh node type.
- Source internal state remains outside the Canvas editor store so Source/Handoff changes do not cause Canvas-wide structural rerenders.

## Pre-registered Context performance workload

Identifier: `EV7-CONTEXT-PERF-V1`  
Harness contract: Window Validity Contract V2 for renderer segments, no recovery during measurement and no automatic retry/replacement.

Frozen workload:

- 48 Sources: 24 UTF-8 files, 4 folders, 4 Notes, 2 Diagram V2 exports, 3 Git sources, 3 Run results, 2 Conversation selections, 2 Web sources, 1 Documentation URL, 1 Repository reference and 2 neutral External integration references.
- File corpus totals at least 1 MiB; one selected context item exceeds the inline threshold and must be artifact-backed.
- One Preview compiles all 48 Sources in stable order, edits the set by excluding four fixed ids, confirms the remaining 44 items, reopens the historical snapshot and verifies its manifest.

Measured sequence, exactly once per preregistered series:

1. `list` — load and render the 48-Source contextual surface.
2. `compile` — resolve and compile the full selected set.
3. `edit` — exclude the four predeclared Sources and rebuild Preview.
4. `confirm` — persist the immutable 44-item snapshot/manifest, including the large artifact.
5. `history` — read, hash-verify and render the stored historical manifest/context.

Frozen thresholds:

- `list` <= 1,000 ms.
- `compile` <= 2,000 ms.
- `edit` <= 1,500 ms.
- `confirm` <= 2,000 ms.
- `history` <= 1,500 ms.
- No renderer page error, event-loop stall above 250 ms, invalid Source count, manifest mismatch, snapshot hash failure or Window Validity failure.

Classification:

- Any Window Validity Contract failure during a renderer segment makes the series `BENCHMARK_INVALID`.
- Any valid threshold or integrity miss is `PERFORMANCE_FAIL` and blocks EV7 PASS.
- All five valid segments and a separate unchanged Canvas performance/regression check are required for `DETERMINISTIC PERFORMANCE GATE = PASS`.

## Deterministic gate sequence

1. Domain schemas, persistence migration/repositories, Source resolution, security and immutable manifest tests.
2. Core/IPC/UI tests including every mandated mutation, missing/corrupt case, dispatch failure/retry, project switching and restart.
3. Native Electron acceptance for Source surface, drag/select, Preview/Edit/Cancel/Send, progressive provenance, trust labels, missing/changed states and historical bytes.
4. Full typecheck, lint, suite, build, Electron smoke and EV1–EV6 regression.
5. Run the pre-registered Context benchmark and unchanged Canvas performance check under Window Validity Contract V2.
6. Only after the deterministic gate passes: separate read-only Spec, Engineering and UX audits.
7. Correct mandatory findings, perform targeted re-audits, rerun affected checks and rerun performance when a correction can affect it.
8. Close report, evidence, integrity/parity and ledger. Stop before EV8.

## PASS rule

EV7 can PASS only with the complete deterministic gate, valid performance evidence, all three audits, resolved mandatory findings, final full regression, persistence/restart proof and integrity/parity closure. EV1–EV3 and EV5–EV6 remain PASS. EV4 remains FAIL / PENDING CERTIFICATION with `EV4-PERF-001` OPEN and `EV4-SEQUENCE-WAIVER-001` ACTIVE. The EV3 19.62 fps anomaly remains unexplained/`UNPROVEN`; EV4 6.38/51.21 fps remain invalid measurements; EV14 retains final-code EV4 certification and integral multi-run 320/640 obligations; original Gate 10 remains PARTIAL.
