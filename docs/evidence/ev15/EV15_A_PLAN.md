# EV15-A plan and audit checkpoint

2026-10-04 · EV15=OPEN / PLANNED. EV15-A=COMPLETE_PLAN_ONLY. Human roadmap EV14→EV15 replaces prospective Phase U. No separate Phase U or EV16. Target Nodus0.0.1. Product connects thinking to execution; it does not automate software development. Context is compiled, not copied. No internal LLM, AI supervisor/judge/router or hidden embeddings/RAG. Visual presence != live process.

Read EV14_FREEZE_REENTRY.md, EV15_A_PRODUCT_INVENTORY.md, EV15_A_FINDINGS.json and EV15_TEST_MATRIX.json together. Inventory 21 surfaces; matrix 217 planned cases; 0 Critical,5 Important,2 Polish open EV15 backlog findings. A is an inventory milestone, not product PASS. No feature/runtime/testability code changed and no audit silently edited production.

## Dependencies and proposed phases

| Phase | Scope | State |
| --- | --- | --- |
| EV15-A | Inventory + matrix + freeze overlay | COMPLETE_PLAN_ONLY |
| EV15-B | Real Conversation/provider surface and Browser architecture feasibility; bounded UX | NOT_STARTED |
| EV15-C | History/Archive explicit capture and truthful continuation semantics | NOT_STARTED |
| EV15-D | Official CLI, Handoff, context, Sources, Files, Notes and Diagram workflows | NOT_STARTED |
| EV15-E | Persistence/recovery/permissions/notifications/settings | NOT_STARTED |
| EV15-F | Substantial real project dogfood plus exhaustive interactions/accessibility | NOT_STARTED |
| EV15-G | Final engineering/governance/UX audit, stabilization,0.0.1 readiness recommendation | NOT_STARTED |

B must resolve real provider surface ownership and browser authentication/session limitations before C promises continuation. C defines immutable transcript vs compiled context and official-ID slots; D verifies installed CLI contracts and integrates supported continuation without fake IDs. D may expose additional Files/Note/Diagram work; E proves native durable recovery. F integrates all in one real project and tests failures as well as success. G may recommend dogfood readiness only after mandatory workflows and zero unresolved/unwaived Critical/Important. EV14 debt remains explicitly deferred regardless of EV15 result.

## Recommended EV15-B bounded scope

1. Establish ChatGPT/Claude/Gemini compatibility matrix from real surfaces, supported official interfaces, authentication ownership, origin/isolation policies and session persistence. No scraping, undocumented harvesting or model-API replacement. Capability exclusions must be explicit; compatibility is not assumed.
2. Design a truthful provider-neutral Conversation surface: composer only sends where a real provider bridge supports it; local excerpt capture stays clearly labeled. Make content dominate Focus; preserve code/Markdown/copy/selection fidelity and long-conversation navigation. Sources and Handoff capture remain explicit.
3. Validate provider loading/error/offline/reconnect/attachments according to supported capabilities. Distinguish saved local drafts, open remote session, official remote identity and new-session creation. Ephemeral BrowserWindow behavior is a dependency, not a resume feature.
4. Run bounded real-provider use plus local fallback regression, keyboard/focus/contrast/narrow layout and source/Handoff provenance. Never automatically dispatch a CLI or API. Authentication remains user-owned. Proposed small testability instrumentation, only if necessary: safe capability/session-state receipts and separate provider-vs-local status labels; no such change is implemented in A.
5. Return implementation/test/product-use/UX/engineering/governance/regression evidence and findings before C. B begins only with a separate user instruction; this checkpoint STOPs after A publication.

## Evidence and audit protocol

Each future case records ID, product/build/provider/CLI versions, prerequisite/expected result, exact user steps, safe screenshot/log references, observed result, lane, all8dimensions and findings. Original transcript/raw output remains local unless explicitly safe to publish; redacted derivatives retain hashes/provenance and must not claim full original fidelity. Do not commit credentials, personal transcripts or raw rosters. Evidence hash index and immutable workflow records replace unsupported PASS claims. Off/Ask/Always policy must visibly match capture actions.

For each workstream: IMPLEMENT→TYPECHECK/LINT/UNIT→INTEGRATION/E2E→PRODUCT USE→UX AUDIT→ENGINEERING AUDIT→GOVERNANCE AUDIT→FIX→REGRESSION→PASS. Typecheck/lint/unit suites must use supported existing runner partitions and state exclusions; no blanket PASS from historical results. Native app restart and SQLite interruption use disposable fixtures and actual ownership/exit proof. Native results never inferred from doubles. No hidden automatic permission escalation or API credential storage; API stays unavailable absent OS vault.

A checks are documentation/schema/reference/matrix coverage/secret-scope/integrity checks, not typecheck/unit/E2E/product acceptance. No builds or benchmark measurements. Existing historical screenshot/quality evidence is referenced only as history. UI debt includes both historical observed UX01–04 and current product-review targets; an old fixed collision is not newly reproduced here. EV15 performance observations are diagnostic and do not close EV14.

Governance audit of plan: PASS for roadmap/freeze/no hidden AI/no fake session/no automatic dispatch/external credential scope. Engineering audit of inventory: PASS for source-backed distinctions and immutable baseline; actual runtime/official CLI authentication remains UNMEASURED. UX audit: PLANNED, no fresh visual/product-use certification. Remaining5Important are product-plan blockers for later closure, not a failed A inventory. No waiver is inferred.

STOP after EV15-A. Do not begin EV15-B automatically; no merge/release/deploy.
