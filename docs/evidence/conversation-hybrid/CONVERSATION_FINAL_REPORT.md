# Conversation hybrid final report

**Overall: PARTIAL / BLOCKED_BY_CONFIG. Local implementation and exercised core/UI gates passed; real-provider qualification is open. Recommendation: BLOCKED_BY_PROVIDER_INTEGRATION. Stop for human review.**

| Delivery field | Result |
|---|---|
| Baseline | 0387cf513c523aeb58b9a2a78cd1fc69a3847b16 |
| Final commit | Delivery HEAD containing this report; exact SHA and upstream verification are reported in the final chat delivery |
| Branch | codex/nodus-brand-integration |
| Publication | Source/tests and sanitized evidence prepared; final Git push/0–0 verification reported in chat |
| WEB support | ChatGPT, Claude, Gemini official isolated gateways and fallback preserved; all reached AUTH_IN_PROGRESS without login |
| API support | OpenAI Responses, Anthropic Messages, Gemini generateContent; text-only, non-streaming, protected credentials |
| Configured/qualified | Protected synthetic keys in owned test profile only; no live account/model qualified |
| Native Send | Real production permission/request/persistence/render path passed with controlled transport for all three adapters; live BLOCKED_BY_CONFIG |
| Identity | WEB/API/Local distinct; Focus secondary provider/draft identity corrected; no subscription/CLI/Builder auth reuse |
| Node minimum | Actual structural 720×560 full chat; 710×560 and 720×550 compact; camera zoom is separate |
| Compact / Focus | Old compact geometry preserved; actual Focus and full Canvas each passed 36 scale/window/locale/theme cases |
| History | Selected thread, chronology/status, draft, attachments/reference selection restored after restart with zero request |
| Long history | 1/20/50/100/200 UI corpus; last 50 initially mounted; explicit chronological paging to 200; input remained available |
| Markdown/code | Safe renderer reused; real clipboard observed; raw HTML/images/embedded execution absent; links copy addresses |
| Attachments | Four chosen UTF-8 text files maximum, 64 KiB each, within bounded request; filenames and content are redacted before transfer; images/audio unsupported and disclosed |
| Source integrity | 20-item audit; actual canonical message/range/hash/role/provider/model; local authorship vs untrusted assistant; dedup/stale/foreign/secret guards |
| Handoff | Human instruction/review path, canonical chosen Source; no automatic executor or instruction promotion |
| Conversation → Agent | Existing explicit reviewed Handoff and secondary Run/Result/Agent linkage retained; reveal Run opens the operational surface |
| Usage/cost | Actual reported model/tokens only; requested model separately retained; missing usage/model/cost Unknown; dispatch counter observable |
| Resources | 666–691 MiB observational summed working set, four owned Electron processes; bounded initial DOM; no formal performance/unique-RAM claim |
| Tests | 728/728 offline regression; 4/4 additional new-IPC tests; 3/3 Focus JSX tests |
| Typecheck/lint/build | Seven packages + Electron + renderer and isolated Vite build passed; lint 0 errors/0 warnings; existing large-chunk advisory retained |
| Headed qualification | Packaged Electron, actual UI creation/Send/history/Source/Stop/restart/resize; controlled API fixture responses explicitly labelled; public WEB auth gates observed |
| Environment limits | Chromium device-scale simulation, not physical Windows scale certification; no authenticated web/native account or human usability study |
| Issues | Resolved/open details in CONVERSATION_ISSUES.md; no live qualification PASS invented |
| EV14 / EV16 | EV14 BLOCKED_BY_BENCHMARK_ENVIRONMENT; all 498 frozen hashes checked at publication; EV16 NOT_STARTED |

The installed distribution was not replaced by this validation package. Compiled EXE, profiles, encrypted test credentials, raw logs, screenshots, DOM dumps and process identities are private artifacts. Only sanitized evidence and portable synthetic harnesses are published. No Builder/MCP/EV16 action follows this report.

## Independent quality grades

Expert judgments based on the evidence above; automated correctness and appearance are not a human usability study or real-provider proof.

| Criterion | Score | Reason | Biggest strength | Biggest weakness | What prevents 10 |
|---|---|---|---|---|---|
| Conversation overall | 8.3 | Coherent durable chat; live qualification remains open | Distinct thinking/chat/context paths | Accounts not qualified | Minimal real-provider qualification and user study |
| Visual design | 8.8 | Both chat surfaces passed theme/layout checks | Quiet chronology and fixed composer | Secondary tools remain dense | More real-content and accessibility observation |
| First-use clarity | 8.4 | WEB/API/Local labels and configuration state explicit | Subscription/auth distinction | Two levels of node/thread navigation | First-time-user study |
| Reading comfort | 8.8 | Chronology, safe formatting and independent history scroll | Expanded Focus | Canvas camera can make text small | Broader device/physical-scale reading study |
| Composer usability | 8.9 | Draft/attachment restoration and menus stayed within bounds | Durable input and explicit Send/Stop | No rich media/streaming | Live cancellation and broader keyboard/device study |
| Provider selection | 8.7 | Changing mode preserves drafts without requests | Separate histories/configuration revision | Model identifiers are manual | Verified account/model availability |
| Web/API distinction | 9.2 | UI/auth/history boundaries are explicit | Separate credential and data-transfer paths | Integration concepts need explanation | First-use comprehension evidence |
| Native API chat | 7.1 | Production paths observed with controlled replies | Actual transport text persists | No live account qualified | Authorized real-provider calls |
| Web-provider experience | 7.4 | All official public gateways reached AUTH_IN_PROGRESS | Isolated surface and browser fallback | Authenticated chat/SSO unqualified | Human login and approved live web chat |
| History | 8.9 | Restart and 1–200 records observed | 50-message pages and preserved drafts | Native history not in automatic bundles | Larger corpus and explicit export design |
| Context selection | 9 | Only chosen references/text enter bounded request | Saved hashes/trust/bytes | Long data can exceed tighter request bound | More mixed-source live requests |
| Source integrity | 9.2 | Canonical identity/range/hash/role and authorship validated | No assistant-to-local trust promotion | Web provenance remains manual/local | Verified provider identity where available |
| Canvas node sizing | 8.8 | Actual 720×560 and below-minimum transitions verified | Structural size separated from zoom | Physical OS scale not certified | Physical-scale/device checks |
| Compact mode | 8.9 | Old sizes remain usable and preserve drafts | Metadata and explicit Focus | Full typing requires expansion/Focus | First-use discovery study |
| Focus mode | 8.9 | 36 cases passed; provider/draft identity corrected | Comfortable full reading surface | Settings require returning to Canvas | Broader keyboard/usability study |
| Markdown/code | 8.8 | Code clipboard and escaped HTML observed | Safe code and copy-only links | No tables/images/rich rendering | Expanded safe formatting requirements |
| Long-conversation behavior | 8.7 | 1/20/50/100/200 UI corpus passed | Bounded initial DOM | Loading all pages grows DOM | Larger/worst-case corpus |
| Resource efficiency | 7.8 | Bounded rendering and zero navigation requests | No hidden executor processes | Electron base working set | Formal isolated measurements when EV14 permits |
| Security clarity | 9.1 | Protected keys, explicit gate and trust boundaries | No subscription/CLI credential reuse | Account/backend behavior not qualified | Live failure/cancellation review |
| Integration readiness | 7.7 | Local/core/UI foundation qualified | Canonical reviewed transfer retained | Provider qualification gate open | Human-approved minimal live qualification |
| Overall Nodus product coherence | 8.7 | Six primitives and execution boundaries preserved | Conversation supports thinking and reviewed context | Multiple surface types remain complex | End-to-end human workflow study |
