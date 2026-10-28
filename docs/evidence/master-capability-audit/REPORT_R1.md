# Nodus master capability audit — closure

MASTER_CAPABILITY_AUDIT_STATUS = PARTIAL. Independent local audit/fixes/regression completed; remote/fresh-machine qualification remains blocked or unvalidated. This is not EV16, release approval or EV14 performance certification.

Baseline 4278375ed1bad0c89629153693f44830d8d36cf0; branch codex/nodus-brand-integration. Ten bounded fixes, 621/624 passed, 0 failed, 3 live skips. Product typecheck/lint/isolated build/native restart passed. Earlier timeout attempts remain as contradictory environment evidence; unchanged closure EV8/EV9 case passed in 29.216s against its original 30s bound.

## Counts and interpretation

{"PASS":220,"NOT_VALIDATED":116,"PARTIAL":129,"BLOCKED_BY_AUTH":25,"NOT_IMPLEMENTED":85,"BLOCKED_BY_CONFIG":15,"BLOCKED_BY_ENVIRONMENT":1,"DEFERRED_BY_DESIGN":3}

594 granular requirements were inventoried and classified; PASS count is not a count of complete features. NOT_VALIDATED rows explicitly preserve untested behavior rather than awarding code-only green. Status details and evidence limits: [matrix](MASTER_CAPABILITY_MATRIX.md), [status](AUDIT_STATUS.json), [fixes](ISSUES.md).

## Validation scope

Named native cases used public headed DOM, pointer and keyboard on an isolated normal RC profile and disposable local project. No project/database seeding or product IPC shortcuts. Separate fresh normal profile proved empty startup, unconfigured Connections and Library project gating; full chooser flow blocked because native OS automation is unavailable. CDP/Playwright is support transport, not a Nodus feature. Second executable retained one main window. All audit-owned PTYs were stopped. EN/PT, Pure Light/Graphite/True Black, real narrow 962x642 viewport, keyboard/focus and emulated reduced motion were tested on targeted surfaces, not every possible state.

No current API key was available. The prior revoked secret was never recovered or reused. No provider password/cookie/token read; password input snapshots suppressed. No current live connection qualified. Current live CLI/model/quota execution not repeated; historical Runs do not qualify current account configuration. Sources and captured Results stayed untrusted context requiring explicit authorization. No remote writes, paid purchases or personal avatar publication.

## Usability scores

Ordinal reviewer scores 1=poor, 3=usable with guidance, 5=clear self-guided workflow. They are observations, not measured user-study results. Only observed surfaces scored; remote Drive/Gmail/Calendar N/A. No synthetic numerical before-score; before/after defects are explicit in ISSUES.md.

| Surface/dimension | Score / 5 |
|---|---|
|Overall|3|
|First-use|2|
|Learned-use|4|
|Conversation|4|
|Canvas|3|
|Files|4|
|Notes|3|
|Diagram|3|
|Terminal|4|
|Browser|3|
|Builder|3|
|Library|4|
|Path|3|
|Handoff|4|
|Run|4|
|Result|3|
|Connections|2|
|GitHub (local)|3|
|Drive|N/A|
|Gmail|N/A|
|Calendar|N/A|
|Settings|4|
|Profile|3|
|History|4|
|Permissions|3|
|Notifications|4|
|Learnability|2|
|Discoverability|3|
|Visual clarity|4|
|Workflow continuity|4|
|System feedback|3|
|Error recovery|3|
|Consistency|3|

## Critical product questions

1. Can reliably open a local project, compose primitives, inspect files, edit saved Notes/Diagram, explicitly select context, review/authorize Shell, see logs/Result and continue in Conversation. Qualified details and limits are in the matrix.

2. Current provider login/session/chat, live LLM Builder quality, exhaustive Canvas/Diagram/Notes interactions, avatar uploads, OS delivery and current CLI effective model/effort are not newly proven.

3. Builder live free-model requests need a new protected key/endpoint; optional local Composer needs a configured bounded endpoint. Missing Google/GitHub connectors are not solved by config.

4. Provider-owned ChatGPT/Claude/Gemini website login/send/receive needs human official login. It does not enable absent Nodus Drive/Gmail/Calendar/GitHub APIs.

5. Ten confirmed bounded defects were fixed. No remaining row is claimed BROKEN without reproduction; partial clarity issues and unvalidated states remain. Earlier environment-sensitive regression timeout is retained although closure passed.

6. Remote Google/GitHub/Notion/search connectors, automated deep research, voice, cloud account/sync, semantic diagram layout, full reference asset packs and signed/public installation/update pipeline are absent or deliberately deferred.

7. Already present: local Result-to-Conversation continuation, immutable historical context, research finding schemas, diagram manual align/distribute, conservative Builder/Library composition, remote Builder consent/secure-storage boundaries. Presence is not live qualification.

8. Not established for a fresh user. Empty startup gives next actions, but native chooser blocked full fresh dogfood. Learned local use succeeds with explicit context/ownership knowledge; advanced setup still requires product internals.

9. Mostly for the qualified local loop: talk/local capture -> explicit Handoff review -> authorized Shell -> inline Result -> explicit next context. Live remote account continuity remains partial.

10. Local Git is real. Remote connector cards are still absent runtimes; provider website isolation/fallback and remote Builder transport boundaries exist but no current live connection was qualified.

11. Deterministic Builder is useful as conservative library composition: six required ideas preview, ecommerce maps to generic Web App. Live-model quality is unknown without the comparative benchmark, not inferred from preview screenshots.

12. Highest value: (1) qualified real provider loop, (2) comparative live Builder, (3) fresh-user project-to-development completion, (4) Run-specific changed-file truth, (5) one real explicitly scoped connector.

## Top ten remaining gaps

1. Qualify provider-owned login/send/receive and honest session identity; requires human official login.
2. Configure a new protected free-model Builder key, then compare at least ten fixed prompts; no revoked-key reuse.
3. Complete fresh-profile folder opening and full development dogfood with native chooser access.
4. Distinguish Run-caused changed files from preexisting workspace changes; design baseline semantics before implementation.
5. Implement one real remote connector under separately approved API/OAuth scope.
6. Qualify current Codex/Claude CLI model/effort/auth/quota through bounded UI execution.
7. Improve generic ecommerce/frontend plans using evidence from a live comparative benchmark.
8. Finish specialized Diagram geometry/semantic layout and Notes executable checklist qualification.
9. Complete screen reader/OS notifications/taskbar/clean-machine release checks.
10. Resolve duplicate-History-source feedback and remaining raw technical labels without obscuring exact diagnostics.

## Top ten strongest qualified behaviors

1. Explicit immutable local Handoff provenance
2. Conversation-local review -> Shell -> Result continuity
3. Success/failure/owned Stop persistence
4. Five isolated PTYs with actionable capacity feedback
5. Bounded owned stopped-output recovery
6. Project-scoped Files and traversal denial
7. Exact-origin isolated Browser capture as explicit Source
8. Immutable History hash/provenance and explicit continuation
9. 15 Library previews and conservative deterministic Builder composition
10. Existing permission/IPC boundaries with broad green controlled regression

## Required closure fields

```json
{
  "MASTER_CAPABILITY_AUDIT_STATUS": "PARTIAL",
  "BASELINE_COMMIT": "4278375ed1bad0c89629153693f44830d8d36cf0",
  "FINAL_COMMIT": "See PUBLICATION.json (written after commit; outside the commit to avoid circular hash)",
  "BRANCH": "codex/nodus-brand-integration",
  "PUSH_RESULT": "See PUBLICATION.json",
  "TOTAL_CAPABILITIES_AUDITED": 594,
  "PASS_COUNT": 220,
  "PARTIAL_COUNT": 129,
  "BLOCKED_BY_CONFIG_COUNT": 15,
  "BLOCKED_BY_AUTH_COUNT": 25,
  "BLOCKED_BY_ENVIRONMENT_COUNT": 1,
  "BROKEN_COUNT": 0,
  "NOT_IMPLEMENTED_COUNT": 85,
  "NOT_VALIDATED_COUNT": 116,
  "DEFERRED_COUNT": 3,
  "CORE_WORKFLOW_STATUS": "PASS for qualified explicit local Shell loop; live development intelligence remains NOT_VALIDATED",
  "CANVAS_STATUS": "PARTIAL",
  "CONVERSATION_LOCAL_STATUS": "PASS for qualified local message/draft/Result and review loop",
  "CONVERSATION_REMOTE_STATUS": "BLOCKED_BY_AUTH",
  "HANDOFF_STATUS": "PASS for explicit immutable local capture/review; exhaustive edge cases PARTIAL",
  "RUN_STATUS": "PASS for qualified Shell success/failure/Stop/restart; live CLI NOT_VALIDATED",
  "RESULT_STATUS": "PARTIAL: provenance/continuation PASS, causal changed-files attribution not proven",
  "TERMINAL_STATUS": "PASS for qualified interactive PTY/isolation/capacity/denial/recovery; exhaustive terminal behavior PARTIAL",
  "FILES_STATUS": "PASS for qualified read/diff/tree/scope; other edge cases NOT_VALIDATED",
  "NOTES_STATUS": "PARTIAL",
  "DIAGRAM_STATUS": "PARTIAL: bounded diamond fix PASS; semantic layout NOT_IMPLEMENTED",
  "BROWSER_STATUS": "PASS for explicit local origin/capture/Source; authenticated external providers NOT_VALIDATED",
  "BUILDER_DETERMINISTIC_STATUS": "PASS for six bounded idea previews and existing Path application; ecommerce specialist depth PARTIAL",
  "BUILDER_LLM_STATUS": "BLOCKED_BY_CONFIG",
  "BUILDER_DEEP_RESEARCH_STATUS": "NOT_IMPLEMENTED as automated live research; manual structured findings PARTIAL",
  "FRONTEND_SKILLS_STATUS": "PARTIAL: existing guidance, no specialist quality benchmark",
  "LIBRARY_STATUS": "PASS for 15 built-in previews and local copy/edit; full reference packs NOT_IMPLEMENTED",
  "PATH_STATUS": "PARTIAL",
  "CONNECTIONS_STATUS": "PARTIAL: truthful surfaces, no currently qualified live connections",
  "GITHUB_LOCAL_STATUS": "PASS for audit local repository branch/status/diff; not every Git action",
  "GITHUB_REMOTE_STATUS": "NOT_IMPLEMENTED",
  "GOOGLE_AUTH_STATUS": "NOT_IMPLEMENTED as Nodus Google connector OAuth; website provider login distinct",
  "GOOGLE_DRIVE_STATUS": "NOT_IMPLEMENTED",
  "GMAIL_STATUS": "NOT_IMPLEMENTED",
  "GOOGLE_CALENDAR_STATUS": "NOT_IMPLEMENTED",
  "NOTION_STATUS": "NOT_IMPLEMENTED",
  "WEB_SEARCH_CONNECTOR_STATUS": "NOT_IMPLEMENTED",
  "CHROME_SOURCE_STATUS": "PARTIAL: explicit manual/browser capture; current Chrome-to-Nodus auth not qualified",
  "EDGE_SOURCE_STATUS": "PARTIAL: explicit manual/browser capture; current Edge-to-Nodus auth not qualified",
  "PROFILE_STATUS": "PARTIAL: local metadata edit/restart PASS, avatar and cloud identity not qualified",
  "FIRST_RUN_STATUS": "PARTIAL",
  "SETTINGS_STATUS": "PARTIAL: qualified theme/language/profile/notification changes PASS",
  "PERMISSIONS_STATUS": "PASS for owned deny/revoke/retry/restart; exhaustive grants/scopes PARTIAL",
  "NOTIFICATIONS_STATUS": "PASS for qualified read/destination/preferences/restart; OS delivery NOT_VALIDATED",
  "HISTORY_STATUS": "PASS for immutable manual import/explicit Source/context/policy settings/restart; all capture triggers PARTIAL",
  "THEME_STATUS": "PASS for targeted Pure Light/Graphite/True Black",
  "TASKBAR_ICON_STATUS": "NOT_VALIDATED by current OS automation",
  "MODAL_STATUS": "PARTIAL: keyboard/focus/ownership tested on targeted surfaces",
  "ACCESSIBILITY_STATUS": "PARTIAL: narrow/keyboard/focus/reduced-motion targeted; no full screen-reader certification",
  "LOCALIZATION_STATUS": "PARTIAL: EN/PT and Unicode targeted; controlled title/warning fixes; raw technical labels remain",
  "VOICE_STATUS": "NOT_IMPLEMENTED",
  "COMPLETION_REVIEW_STATUS": "PARTIAL: manual Result/validation review; no separate review agent",
  "SECURITY_STATUS": "PASS for selected publication secret scan, 498 frozen hashes and qualified scope/ownership regression; not general penetration certification",
  "PACKAGING_STATUS": "PASS for internal unsigned Windows directory native startup",
  "INSTALLER_STATUS": "DEFERRED_BY_DESIGN",
  "SIGNING_STATUS": "NOT_IMPLEMENTED",
  "UPDATER_STATUS": "DEFERRED_BY_DESIGN",
  "FRESH_PROFILE_DOGFOOD_STATUS": "PARTIAL / BLOCKED_BY_ENVIRONMENT at native folder chooser",
  "CONNECTED_PROFILE_DOGFOOD_STATUS": "BLOCKED_BY_AUTH for provider websites; remote GitHub/Google NOT_IMPLEMENTED",
  "BUILDER_INTELLIGENCE_DOGFOOD_STATUS": "PARTIAL: deterministic previews done; comparative live LLM BLOCKED_BY_CONFIG",
  "ACTUAL_LIVE_CONNECTIONS": "NONE qualified in this audit. Protected Builder credential absent; revoked prior chat key not recovered.",
  "PROVEN_CAPABILITIES": "PROVEN_CAPABILITIES.md",
  "NEEDS_VALIDATION": "NEEDS_VALIDATION.md",
  "BLOCKED_CAPABILITIES": "BLOCKED_CAPABILITIES.md",
  "ACTUALLY_MISSING": "ACTUALLY_MISSING.md",
  "BUGS_FOUND": 10,
  "BUGS_FIXED": 10,
  "BUGS_OPEN": "No confirmed unfixed functional defect classified BROKEN; seven clarity/qualification findings remain in ISSUES.md",
  "USABILITY_BEFORE": "Known defects: reordered Result, transient permission error, lost stopped output, clipped diamond labels, raw capacity errors, untranslated owned titles and connector ambiguity.",
  "USABILITY_AFTER": "Observed local loop stays in Conversation, explicit review/authorization, honest failed/interrupted Result, retained output, bounded labels and persistent denial feedback. Broader first-use/live experience remains partial.",
  "REQUIRED_INTERNAL_PRODUCT_KNOWLEDGE": "YES for reliable advanced setup/triage in this audit",
  "NODUS_CENTER_OF_WORKFLOW": "MOSTLY for local Shell loop; PARTIALLY across remote services",
  "NODUS_TOLD_USER_WHAT_TO_DO_NEXT": "PARTIALLY",
  "TESTS": {
    "status": "PASS",
    "total": 624,
    "passed": 621,
    "failed": 0,
    "skipped": 3,
    "files": 155,
    "previous": "Earlier broad run 612 passed/1 timeout/3 skipped; unchanged isolated retake repeated. Closure unchanged test passed at 29.216s against original 30s bound. Earlier evidence retained; no EV14 protocol or original test timeout changed.",
    "skippedTests": [
      "Gate 4 live Codex roundtrip turns an explicit Handoff into a deterministic persisted RunResult through the official CLI",
      "Gate 5 live explicit conversation bridge transfers an explicit selection through real Codex and renders observable result text",
      "live Codex CLI adapter preserves official auth and maps a persisted read-only invocation to deterministic events"
    ]
  },
  "TYPECHECK": "PASS",
  "LINT": "PASS: 146 files, 0 diagnostics",
  "BUILD": "PASS: isolated v6 package, existing large-chunk warning",
  "SECRET_SCAN": "PASS: selected changed sources/tests and public audit evidence; high-confidence patterns, no matches. See evidence/PUBLICATION_CHECKS.json.",
  "HEADED_UI_VALIDATION": "PASS for named qualified cases; observer failures preserved and do not qualify failed steps",
  "RESTART_VALIDATION": "PASS for qualified normal recovery, including final three Run states/History/notifications",
  "EV14_STATUS": "BLOCKED_BY_BENCHMARK_ENVIRONMENT",
  "EV14_FREEZE": "PRESERVED: 498 hashes, no protocol changes",
  "EV16_STATUS": "NOT_STARTED",
  "TOP_10_REMAINING_GAPS": [
    "Qualify provider-owned login/send/receive and honest session identity; requires human official login.",
    "Configure a new protected free-model Builder key, then compare at least ten fixed prompts; no revoked-key reuse.",
    "Complete fresh-profile folder opening and full development dogfood with native chooser access.",
    "Distinguish Run-caused changed files from preexisting workspace changes; design baseline semantics before implementation.",
    "Implement one real remote connector under separately approved API/OAuth scope.",
    "Qualify current Codex/Claude CLI model/effort/auth/quota through bounded UI execution.",
    "Improve generic ecommerce/frontend plans using evidence from a live comparative benchmark.",
    "Finish specialized Diagram geometry/semantic layout and Notes executable checklist qualification.",
    "Complete screen reader/OS notifications/taskbar/clean-machine release checks.",
    "Resolve duplicate-History-source feedback and remaining raw technical labels without obscuring exact diagnostics."
  ],
  "TOP_10_STRONGEST_CAPABILITIES": [
    "Explicit immutable local Handoff provenance",
    "Conversation-local review -> Shell -> Result continuity",
    "Success/failure/owned Stop persistence",
    "Five isolated PTYs with actionable capacity feedback",
    "Bounded owned stopped-output recovery",
    "Project-scoped Files and traversal denial",
    "Exact-origin isolated Browser capture as explicit Source",
    "Immutable History hash/provenance and explicit continuation",
    "15 Library previews and conservative deterministic Builder composition",
    "Existing permission/IPC boundaries with broad green controlled regression"
  ],
  "SOURCE_FIXES_COMMIT": "bfe1447e86e95d7ab26224837474fc10857e98ef"
}
```

## Evidence and publication

Full UI DOM traces and PNGs remain in the local review package. Repository evidence contains sanitized assertion/action/test summaries and source pointers; it excludes profiles, credentials, personal images, fixture files, installers, caches and full unrelated historical project details. Evidence repo/ paths resolve from repository root. Publication commit/upstream result is recorded after commit in local PUBLICATION.json; repository report intentionally avoids a circular final-commit claim. EV14 frozen output was never rebuilt in place; all 498 hashes verified. Fifty preexisting untracked EV14 files remain outside this publication.





Recorded UI support evidence: 817 fulfilled/controller operations across 76 headed observation cases, including 27 observer failures preserved. These are automation operations/retakes, not a measured human-user-study or 27 product defects. Case status and fulfilled assertions limit each qualification.
