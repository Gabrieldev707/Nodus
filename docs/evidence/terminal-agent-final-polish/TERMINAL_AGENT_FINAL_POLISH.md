# Terminal / Agent final polish

The primary Shell path is **Project → Terminal → New Shell → prompt (two actions from open project)**. The primary Codex path is **Project → Agents → New agent → Codex**. Terminal is a shell workspace; Agents is a coding agent workspace. Codex is not a terminal type.

User copy uses Session rather than WorkSession/AgentSession implementation names. Internal concepts remain distinct. Agent identity, formatted answer, execution summary and follow-up are primary; requested/effective configuration, IDs, contract, raw logs and provenance remain behind Details. Effective model/effort are never inferred from the requested configuration. Only selected context is sent; stored profile choices carry forward without broadening authorization.

## Entry-point hierarchy

| Entry | Classification | Decision and purpose |
|---|---|---|
| Project Terminal → New Shell | PRIMARY | Real shell prompt; direct start, no agent options. |
| Project Agents → New agent → Codex | PRIMARY | Durable coding agent tasks, review, answer and follow-up. |
| Project Environment agent link / compatibility panel | SECONDARY | Opens the existing Agents surface. |
| Canvas Terminal node | LEGACY | Preserved shell/project execution context; remains a Terminal primitive. |
| Global Execute With / Note execution | ADVANCED | Explicit selected-context structured dispatch, distinct from the durable Agent primary path. |
| Conversation Result → Open agent session | SECONDARY | Preserves the bounded owned-session link; no Conversation redesign. |
| Agent Details → logs/full Run result | ADVANCED | Technical inspection only; not a primary task route. |

## Resolved issues

Safe React Markdown subset supports paragraphs, headings, lists, emphasis, inline code, fences and HTTP(S) links. HTML is escaped; images/embedded content are not rendered. Links explicitly copy a validated address instead of navigating the privileged renderer. Code copy uses the clipboard, with select-to-copy fallback; native clipboard was verified. Code horizontally scrolls, language labels are bounded and reliable, and response width is capped at 900 CSS pixels. No highlighter/table/full CommonMark claim is made.

Progress shows actual active state, elapsed time and Stop. It invents no token stream, file read/edit/test activity or test success. Changes/test information is shown only when the existing RunResult reports it. A Run can be recorded before its adapter process exists; the headed immediate Stop exposed that race. The new canStop presentation flag requires an ACTIVE owned process, and the UI waits for it. No process ownership or permission semantics changed. A delayed-launch unit regression and actual owned Codex Stop passed.

Completion never navigates. Metadata polling marks observed active-to-ended sessions; a restrained indicator identifies background outcomes. Follow-up stays on screen. The previous completion autofocus effect was removed; any explicit dispatch return-focus is restricted to the still-mounted view, focused document, body and absence of another modal. Reading position is bounded per session; users near the bottom follow updates, upward readers retain their position.

## Remaining qualification limits

- Original prior completion-navigation cause was not reproduced. New qualified flows were stable; original evidence remains retained.
- Long-history working-set observations are substantial and not a heap/private-memory/EV14 benchmark. Reading position is bounded in-memory and not restored across app restart.
- Claude is still not installed; physical IME and real human five-second/ten-minute mental-model trials remain NOT_QUALIFIED.

The implementation supports a next Conversation pass after human review. This run did not begin it, add MCP, orchestrate agents, change Builder/Files/Diagram/Browser, alter the six primitives, benchmark EV14 or start EV16.
