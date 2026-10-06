# Conversation / Terminal visual audit

Recorded before implementation. Baseline 71321032.

## CT-01

ID: CT-01
AFTER: screenshots/final-conversation-light.png
SURFACE: Conversation
SCREENSHOT: screenshots/before-conversation.png
ISSUE: Five technical rows precede content; composer has four competing actions and wraps.
SEVERITY: USABILITY
EXPECTED: Compact identity, dominant reading pane, one Prepare Handoff action.
ACTUAL: Five technical rows precede content; composer has four competing actions and wraps.
FIX: Move provenance/history/source actions into Details; simplify composer.
VALIDATION: PASS — actual packaged Electron review; theme/localization/native checks in NATIVE_CHECKS.json
STATUS: FIXED

## CT-02

ID: CT-02
AFTER: screenshots/final-terminal-light.png
SURFACE: Terminal
SCREENSHOT: screenshots/before-terminal.png
ISSUE: No project or shell identity; no switching across existing terminals.
SEVERITY: USABILITY
EXPECTED: Compact project/session/shell identity and session tabs.
ACTUAL: No project or shell identity; no switching across existing terminals.
FIX: Use existing node/session ownership with Focus navigation; preserve PTY.
VALIDATION: PASS — actual packaged Electron review; theme/localization/native checks in NATIVE_CHECKS.json
STATUS: FIXED

## CT-03

ID: CT-03
AFTER: screenshots/final-terminal-graphite.png
SURFACE: Terminal
SCREENSHOT: screenshots/before-terminal.png
ISSUE: Favorite appears as a process action; stale PID displayed for stopped session.
SEVERITY: CONSISTENCY
EXPECTED: Explain persistent command shortcut and remove inactive PID from primary chrome.
ACTUAL: Favorite appears as a process action; stale PID displayed for stopped session.
FIX: De-emphasize favorite as labeled shortcut; status from snapshot.
VALIDATION: PASS — actual packaged Electron review; theme/localization/native checks in NATIVE_CHECKS.json
STATUS: FIXED

## CT-04

ID: CT-04
AFTER: screenshots/final-canvas-light.png
SURFACE: Pure Light Canvas
SCREENSHOT: screenshots/before-canvas-light.png
ISSUE: Dots are nearly invisible at normal display scale.
SEVERITY: CONTRAST
EXPECTED: Subtle but readable dots, unchanged physical size.
ACTUAL: Dots are nearly invisible at normal display scale.
FIX: Darken only Light canvas-dot token.
VALIDATION: PASS — actual packaged Electron review; theme/localization/native checks in NATIVE_CHECKS.json
STATUS: FIXED

## CT-05

ID: CT-05
AFTER: screenshots/final-canvas-light.png
SURFACE: Canvas toolbar
SCREENSHOT: screenshots/before-canvas-light.png
ISSUE: Connect/Inspector sit below structure controls without matching material frame.
SEVERITY: ALIGNMENT
EXPECTED: Existing groups should share material, padding and borders.
ACTUAL: Connect/Inspector sit below structure controls without matching material frame.
FIX: Apply existing restrained floating material to connection group and normalize buttons.
VALIDATION: PASS — actual packaged Electron review; theme/localization/native checks in NATIVE_CHECKS.json
STATUS: FIXED

## CT-06

ID: CT-06
AFTER: screenshots/final-handoff-en.png
SURFACE: Conversation context
SCREENSHOT: screenshots/before-conversation.png
ISSUE: Project Sources selection differs from the deliberate source selection in Handoff review; avoid suggesting automatic inclusion.
SEVERITY: USABILITY
EXPECTED: Availability and next-action inclusion distinguished.
ACTUAL: First draft count could imply inclusion.
FIX: Label sources as available; review keeps explicit per-source checkboxes.
VALIDATION: PASS — native Handoff review checked with zero automatically included Sources
STATUS: FIXED

## CT-07

ID: CT-07
AFTER: screenshots/final-result-conversation.png
SURFACE: Conversation Result
SCREENSHOT: screenshots/after-conversation-light.png
ISSUE: Full technical Result artifact dominates the reading pane.
SEVERITY: USABILITY
EXPECTED: Human outcome visible, provenance secondary and intact.
ACTUAL: Raw IDs and artifact fields fill the first message.
FIX: Read existing Run detail and reuse qualified runPresentation; keep immutable source in Details.
VALIDATION: PASS — authoritative Run outcome in primary message; exact original payload accessible and explicitly reusable
STATUS: FIXED

## CT-08

ID: CT-08
AFTER: screenshots/final-terminal-graphite.png
SURFACE: Terminal sessions
SCREENSHOT: screenshots/five-terminals-light.png
ISSUE: Active session can sit outside horizontally scrolled tab strip.
SEVERITY: USABILITY
EXPECTED: Active tab visible after create/switch.
ACTUAL: Terminal 12 viewport shown while its tab is off-screen.
FIX: Scroll active tab to nearest visible bounds on surface, locale and asynchronous session-label changes; no animation.
VALIDATION: PASS — final active tab bounds fit the strip after async status labels load; see ACTIVE_TERMINAL_TAB_VISIBLE_FINAL
STATUS: FIXED

## Review boundary

8 issues recorded and fixed, 0 deferred. Navigation findings: terminal switching and active-tab visibility, both fixed. The early active-tab correction failed its candidate native check; the final correction passes. A separate cleanup assertion ran before the 1500 ms status refresh and is preserved as an invalid observation. Tool connection/sandbox failures are validation-environment evidence, not product failures.

## Global representative audit

| Surface | Screenshot | Review |
| --- | --- | --- |
| Canvas | [capture](screenshots/final-canvas-light.png) | PASS: representative hierarchy, alignment, bounds and actions |
| Conversation | [capture](screenshots/final-conversation-light.png) | PASS: representative hierarchy, alignment, bounds and actions |
| Terminal | [capture](screenshots/final-terminal-graphite.png) | PASS: representative hierarchy, alignment, bounds and actions |
| Files | [capture](screenshots/audit-files-final.png) | PASS: representative hierarchy, alignment, bounds and actions |
| Notes | [capture](screenshots/audit-notes-final.png) | PASS: representative hierarchy, alignment, bounds and actions |
| Diagram | [capture](screenshots/audit-diagram-final.png) | PASS: representative hierarchy, alignment, bounds and actions |
| Library | [capture](screenshots/audit-library-final.png) | PASS: representative hierarchy, alignment, bounds and actions |
| Builder | [capture](screenshots/audit-builder-final.png) | PASS: representative hierarchy, alignment, bounds and actions |
| History | [capture](screenshots/audit-history-final.png) | PASS: representative hierarchy, alignment, bounds and actions |
| Connections | [capture](screenshots/audit-connections-final.png) | PASS: representative hierarchy, alignment, bounds and actions |
| GitHub | [capture](screenshots/audit-github-final.png) | PASS: representative hierarchy, alignment, bounds and actions |
| Settings | [capture](screenshots/audit-settings-final.png) | PASS: representative hierarchy, alignment, bounds and actions |
| Permissions | [capture](screenshots/audit-permissions-final.png) | PASS: representative hierarchy, alignment, bounds and actions |
| Notifications | [capture](screenshots/audit-notifications-final.png) | PASS: representative hierarchy, alignment, bounds and actions |
| Profile | [capture](screenshots/audit-profile-final.png) | PASS: representative hierarchy, alignment, bounds and actions |
| Handoff | [capture](screenshots/final-handoff-en.png) | PASS: representative hierarchy, alignment, bounds and actions |
| Run | [capture](screenshots/audit-run-final.png) | PASS: representative hierarchy, alignment, bounds and actions |
| Result | [capture](screenshots/audit-result-final.png) | PASS: representative hierarchy, alignment, bounds and actions |
| Browser | [capture](screenshots/audit-browser-final.png) | PASS: representative hierarchy, alignment, bounds and actions |
| Usage | [capture](screenshots/audit-usage-final.png) | PASS: representative hierarchy, alignment, bounds and actions |

This is representative review of reachable product surfaces, not exhaustive remote-account qualification. Existing disconnected/unavailable integration states are truthful. Long Canvas QA documents require Focus/Fit; existing node geometry was preserved. Fields without placeholders have explicit labels. Scrollable forms retain their footer/actions within their own scroll area.
