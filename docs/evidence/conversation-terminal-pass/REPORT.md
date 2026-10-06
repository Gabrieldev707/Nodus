# Nodus — Conversation + Terminal Experience Pass

Conversation now gives priority to reading, the local draft and one explicit Prepare Handoff action. Provider identity remains compact and truthful; advanced capture/context controls remain accessible in Details. Terminal has project/shell/status identity, compact session navigation and clearer close/shortcut actions. The real xterm/PTY, execution boundaries, provenance and existing shell/Canvas architecture are preserved.

## Closure

```text
CONVERSATION_TERMINAL_PASS_STATUS = PASS
BASELINE_COMMIT = 71321032b01bd431b94c9300066fc0c8cef7d5a3
FINAL_COMMIT = COMMIT_CONTAINING_THIS_REPORT; exact published SHA in local PUBLICATION.json
BRANCH = codex/nodus-brand-integration
PUSH_RESULT = VERIFIED_IN_PUBLICATION.json

CONVERSATION_USABILITY = PASS
CONVERSATION_VISUAL_CLARITY = PASS
CONVERSATION_NAVIGATION = PASS
CONVERSATION_PROVIDER_IDENTITY = PASS; disconnected stays disconnected
CONVERSATION_MODEL_EFFORT = PASS; provider-managed/unknown when unreported
CONVERSATION_CONTEXT_CLARITY = PASS; available Sources are chosen explicitly in review
CONVERSATION_TO_HANDOFF = PASS; explicit review, prepare, cancellation and return

TERMINAL_USABILITY = PASS
TERMINAL_VISUAL_COHERENCE = PASS
TERMINAL_SESSION_IDENTITY = PASS
TERMINAL_MULTI_SESSION = PASS; 1 / 2 / 5 active sessions
TERMINAL_ACTION_AUDIT = PASS
TERMINAL_FAVORITE_DECISION = KEEP_AS_SECONDARY_COMMAND_SHORTCUT

PURE_LIGHT_GRID = PASS; only Light dot-color token changed; physical size preserved
GRAPHITE_GRID = PASS; token unchanged
TRUE_BLACK_GRID = PASS; token unchanged
GLASS_TOOLBAR_STATUS = PASS; restrained existing floating controls
GLASS_MODAL_STATUS = PASS; representative existing modal chrome

GLOBAL_PLACEHOLDER_AUDIT = PASS_REPRESENTATIVE_SURFACES
GLOBAL_BUTTON_AUDIT = PASS_REPRESENTATIVE_SURFACES
GLOBAL_MODAL_AUDIT = PASS_REPRESENTATIVE_SURFACES
GLOBAL_ALIGNMENT_AUDIT = PASS_REPRESENTATIVE_SURFACES
VISUAL_ISSUES_FOUND = 8
VISUAL_ISSUES_FIXED = 8
VISUAL_ISSUES_DEFERRED = 0
NAVIGATION_ISSUES_FOUND = 2
NAVIGATION_ISSUES_FIXED = 2

PROJECT_TIMESTAMP_VALIDATION = PASS; creation UTC distinct from updated/last-opened; local display America/Fortaleza
CONNECTIONS_FUTURE_REQUIREMENTS = RECORDED; no connector/OAuth implementation
GITHUB_FUTURE_REQUIREMENTS = RECORDED
DRIVE_FUTURE_REQUIREMENTS = RECORDED
FIRST_USE_USABILITY_SCORE = 7.5/10; auditor heuristic, not a human study
LEARNED_USE_USABILITY_SCORE = 8.5/10; auditor heuristic, not a human study

TESTS = PASS; broad regression 592 passed / 3 skipped / 0 failed; focused 41 passed; final navigation rerun 3 passed
TYPECHECK = PASS; packages, Electron and renderer; final renderer rerun
LINT = PASS; 130 product files, zero diagnostics
BUILD = PASS; final renderer and Windows Electron package
SECRET_SCAN = PASS; changed/new source and published evidence; no credentials read
HEADED_UI_VALIDATION = PASS; actual packaged Electron, existing isolated normal profile
SCREENSHOT_ROOT = screenshots/; full local gallery has 55 captures

REGRESSIONS_FOUND = 1; candidate active-tab correction
REGRESSIONS_FIXED = 1
REGRESSIONS_OPEN = 0
EV14_STATUS = BLOCKED_BY_BENCHMARK_ENVIRONMENT
EV14_FREEZE = PRESERVED; 498 frozen file hashes unchanged; 50 preexisting untracked EV14 files untouched
EV16_STATUS = NOT_STARTED
STOP
```

## What changed and what was exercised

Conversation Focus has an existing-conversation rail, an obvious New conversation action, a readable local-draft/message area and a compact composer. New surfaces use the existing Canvas creation and persistence commands. Switching preserves drafts; returning from Focus preserves its original Canvas return state. A restart retained the local provider association and draft. Unicode/accents rendered correctly in Geist, with existing fallbacks; Terminal retains JetBrains Mono.

Results use the existing qualified Run presentation for human-readable outcomes. Full captured Source payloads remain available under Provenance. The visible Use Result action copied the exact original payload into the next local selection, verified by equality and hash. Existing Run → Add Result → Conversation was exercised explicitly; no remote send or new paid execution was started.

Terminal tests ran real shell commands, a local development server and four application tests through the visible PTY. Five owned shells ran concurrently; switching did not mix output, and the development process stayed available. Interrupt, close/reopen and `exit` behaved correctly. All QA processes were stopped. Stopped sessions do not show an active PID. A persistent favorite was found in Commands and reopened the existing surface without starting a process; its label now explains that purpose.

Session tabs keep their active item visible after asynchronous status labels and locale changes. The first candidate correction failed this native check; the final package passes. Backend process ownership and stream handling were not replaced. Cached output can be displayed read-only for stopped sessions; writing, resizing and attachment remain restricted to live owned sessions.

## Actual visual and accessibility review

Reviewed 20 representative surfaces: Canvas, Conversation, Terminal, Files, Notes, Diagram, Library, Builder, History, Connections, GitHub, Settings, Permissions, Notifications, Profile, Handoff, Run, Result, Browser and Usage. [VISUAL_AUDIT.md](VISUAL_AUDIT.md) records each meaningful issue before its correction and links the evidence.

Pure Light, Graphite and True Black were inspected on Conversation, Terminal, Canvas/floating toolbars, representative modals and inputs. EN/PT-BR, explicit context, empty conversation, focus/Tab/Escape and reduced-motion media preference were exercised. The native narrow window was requested at 960 × 700 and measured at 962 × 700 DIP after Windows rounding; composer actions stayed inside its bounds without page zoom. Native wide-window content was 1442 × 816 DIP. Screenshot exports use the actual display pixel ratio.

The fallback work-session title deliberately formats `createdAt` in UTC. `updatedAt` and `lastOpenedAt` remain separate schema fields. Result presentation uses the chosen UI locale and local timezone; source/run/capture timestamps retain their distinct meanings. No timestamp behavior was changed.

## Validation evidence and qualification limits

[VALIDATION.json](VALIDATION.json) summarizes the automated gates. [NATIVE_CHECKS.json](NATIVE_CHECKS.json) preserves native outcomes, including the resolved candidate failure and an early cleanup assertion taken before the 1500 ms tab refresh. The authoritative refreshed cleanup passed. [SOURCE_CHECKS.json](SOURCE_CHECKS.json) records secret/UTF-8/diff checks and the EV14 freeze audit.

The broad regression excludes the two frozen EV14 benchmark-method/CLI suites; no EV14 benchmark ran. Focused tests initially hit sandbox cache/load restrictions; the elevated rerun passed. Native observers encountered startup-window replacement and stale connection errors, which were recovered as tooling errors. The narrow test used support-only native BrowserWindow sizing; product state was manipulated through visible controls, not hidden fixtures/IPC. No authentication, permission policy or personal browser-cookie automation was used.

Remote provider auth was unavailable in this isolated profile. The primary text remains a local draft, and Prepare Handoff remains an explicit execution boundary. This pass does not implement remote chat transport or pretend that a browser login is a Nodus connection. Existing unsupported connectors and the preexisting bundle-size warning remain outside this pass. They are not new functional regressions. [FUTURE_INTEGRATIONS.md](FUTURE_INTEGRATIONS.md) records the next integration requirements.

The usability scores describe the audited local preparation/execution workflow. They are judgment-based estimates, not measured outcomes from independent users. macOS was preserved as visual direction; native execution was validated on Windows only.
