# Nodus Terminal / Agent final polish report

**Functional acceptance: PASS with explicit qualification limits. Product score: 8.7/10, previously 8.2. Recommendation: READY_FOR_CONVERSATION_PASS.**

For durable, explicitly reviewed project work I would MOSTLY prefer this Agent experience over opening Codex directly. For a trivial task, the raw CLI remains faster and offers token streaming. For Shell-only work I would SOMETIMES prefer Nodus; mature standalone terminals still provide more tooling. The score does not reach the desired 9.0 because evidence does not justify forcing it.

These are engineering judgments from visible packaged UI, not physical-human discovery timing or an independent usability study. The local navigation makes both entries visible, but no fabricated five-second or ten-minute human mental-model PASS is reported.

## Validation and cost

696/696 offline tests, final typecheck/build and zero-diagnostic lint passed. Two real completed tasks used the same official Codex identity with distinct Runs and official resume. A corrected Stop worked on its owned process. One earlier immediate Stop attempt failed before adapter registration and ended when the harness closed; it is retained and counted. Total distinct real invocations: four. The missing-CWD negative attempt created no model call. Idle creation, switching, Details, fixtures, rendering and summary produced no automatic model calls. Claude was not installed.

Twenty and fifty local synthetic turns cover short/medium/long, code-heavy and list-heavy responses. Ten explicitly synthetic completions cover current agent, another agent, Shell, Canvas and History, twice each. Two real completions qualify stay/current and real background Shell. No navigation or focus steal was observed in corrected qualification. Earlier source of historical anomalies remains NOT_REPRODUCED, not retrospectively explained away. Physical IME remains NOT_QUALIFIED; composition tests were simulated.

Native clipboard copy, three themes and narrow Portuguese layout passed. The existing Conversation Result button was clicked in its Focus view and opened the owned Agent session; setup used a local result fixture, with zero model calls and no Conversation changes. Final direct-Shell affordance was then compiled and rechecked in the final packaged renderer; the Agent branch and backend semantics were unchanged by that final affordance. Shell takes two actions from an open project, with observed ready/echo upper bound 1569 ms.

## Resource observations

- project-idle: 550 MiB summed working set, 0 xterms, 0 active agents.
- one-shell: 607.2 MiB summed working set, 1 xterms, 0 active agents.
- one-idle-agent-with-shell: 607.7 MiB summed working set, 0 xterms, 0 active agents.
- active-codex: 631 MiB summed working set, 0 xterms, 1 active agents.
- post-completion-no-live-shell: 601.5 MiB summed working set, 1 xterms, 0 active agents.
- history-50: 584.6 MiB summed working set, 0 xterms, 0 active agents.
- idle-long-history: 784.6 MiB summed working set, 0 xterms, 0 active agents.
- idle-settled: 753.6 MiB summed working set, 0 xterms, 0 active agents.

Samples span fresh/restarted applications, warmed UI and fixture churn, and some earlier samples overlap offline checks. Shared working-set pages are summed. The increase during 50-turn history is retained rather than called a memory win. No private-memory, heap, CPU benchmark or EV14 qualification is claimed. Agent views allocate zero xterms; all sampled PID+creation-time identities were absent after clean close. This does not prove every detached-child workload leak-free.

## Entry paths

| Entry | Classification | Decision and purpose |
|---|---|---|
| Project Terminal → New Shell | PRIMARY | Real shell prompt; direct start, no agent options. |
| Project Agents → New agent → Codex | PRIMARY | Durable coding agent tasks, review, answer and follow-up. |
| Project Environment agent link / compatibility panel | SECONDARY | Opens the existing Agents surface. |
| Canvas Terminal node | LEGACY | Preserved shell/project execution context; remains a Terminal primitive. |
| Global Execute With / Note execution | ADVANCED | Explicit selected-context structured dispatch, distinct from the durable Agent primary path. |
| Conversation Result → Open agent session | SECONDARY | Preserves the bounded owned-session link; no Conversation redesign. |
| Agent Details → logs/full Run result | ADVANCED | Technical inspection only; not a primary task route. |

## Issues and retained failures

Six targeted corrections are fixed: rich response, Session copy, split primary routes, human Handoff copy, reading/scroll behavior, and Stop readiness. Three qualification items are partial: historical anomaly causality, resource/longitudinal limits, and environment/human qualification. No acceptance-blocking issue remains open in the qualified flows. Prior issue records are preserved and appended, not erased.

Harness failures remain in private evidence: premature answer assertion, immediate Stop race, fixture FK ordering, explicit-switch hydration mistaken for background focus, SQLite writer contention, and asynchronous Electron clipboard API misuse. The Stop race produced a source fix; the others corrected harness synchronization/setup. No completed model call was repeated to fix harness assertions. A fourth invocation was necessary to qualify corrected Stop.

## Required status fields

```json
{
  "TERMINAL_AGENT_FINAL_POLISH_STATUS": "PASS_WITH_EXPLICIT_QUALIFICATION_LIMITS",
  "BASELINE_COMMIT": "7f3005ed7795a3ef4322221daba4a69449908812",
  "FINAL_COMMIT": "RESOLVE_CONTAINING_COMMIT_WITH_GIT_LOG_ON_REPORT",
  "BRANCH": "codex/nodus-brand-integration",
  "PUSH_RESULT": "PENDING_FINAL_PUBLICATION_CHECK",
  "PRIMARY_SHELL_PATH": "Project → Terminal → New Shell → prompt (two actions from open project)",
  "PRIMARY_CODEX_PATH": "Project → Agents → New agent → Codex",
  "TERMINAL_AGENT_CONCEPT_SEPARATION_STATUS": "PASS_DISTINCT_LOCAL_ENTRIES_AND_LISTS",
  "DUPLICATE_ENTRY_POINT_STATUS": "MAPPED_PRIMARY_SECONDARY_LEGACY_ADVANCED_NO_CAPABILITY_REMOVAL",
  "CANVAS_TERMINAL_COMPATIBILITY_STATUS": "PRESERVED_SIX_PRIMITIVES_AND_REAL_SHELL_NODE",
  "MARKDOWN_RENDERING_STATUS": "PASS_SAFE_REQUIRED_SUBSET",
  "CODE_BLOCK_STATUS": "PASS_MONOSPACE_HORIZONTAL_SCROLL_LANGUAGE_COPY",
  "RAW_HTML_STATUS": "ESCAPED_NEVER_EXECUTED",
  "LIVE_PROGRESS_STATUS": "ACTUAL_STATE_ELAPSED_READINESS_STOP_FALLBACK",
  "FAKE_STREAMING_STATUS": "NOT_IMPLEMENTED",
  "COMPLETION_FOCUS_STATUS": "PASS_TWO_REAL_COMPLETIONS_AND_TEN_SYNTHETIC_TRANSITIONS; ORIGINAL_CAUSE_NOT_REPRODUCED",
  "BACKGROUND_COMPLETION_STATUS": "PASS_REAL_SHELL_PLUS_FIVE_SYNTHETIC_SURFACES_TWICE",
  "FOLLOWUP_STATUS": "PASS_VISIBLE_INPUT_PERSISTED_CHOICES_OFFICIAL_RESUME",
  "HANDOFF_COPY_STATUS": "PASS_HUMAN_ACCESS_LABELS_DETAILS_FOR_CONTRACT",
  "PERMISSION_SEMANTICS_STATUS": "UNCHANGED_TRUSTED_IPC_OWNERSHIP_IMMUTABLE_CONTRACT_ONCE_GATE",
  "LONG_RESPONSE_STATUS": "PASS_SHORT_REAL_MEDIUM_LONG_CODE_LIST_SYNTHETIC",
  "LONG_HISTORY_STATUS": "PASS_20_AND_50_SYNTHETIC_TURNS_PLUS_FOUR_REAL_QUALIFICATION_RUNS",
  "SCROLL_RESTORE_STATUS": "PASS_BOUNDED_IN_MEMORY_PER_SESSION",
  "AUTO_SCROLL_STATUS": "PASS_FOLLOW_ONLY_NEAR_BOTTOM_NO_UPWARD_YANK",
  "SHELL_REGRESSION_STATUS": "PASS_REAL_PTY_CWD_CTRL_C_RETURN_TWO_ACTIONS",
  "CODEX_REGRESSION_STATUS": "PASS_TWO_COMPLETED_RUNS_AND_ONE_QUALIFIED_STOP",
  "CONTINUATION_STATUS": "PASS_SAME_OFFICIAL_VENDOR_IDENTITY_NEW_RUN",
  "STOP_STATUS": "PASS_RUNTIME_READINESS_FIX_UNIT_AND_REAL_UI",
  "FAILURE_STATUS": "PASS_REAL_MISSING_CWD_ZERO_MODEL_CALLS_EXPLICIT_RETRY_REVIEW",
  "RESTART_STATUS": "PASS_RESPONSE_DRAFT_IDENTITY_NO_RESPAWN",
  "IDLE_AGENT_PROCESS_STATUS": "NO_OBSERVED_IDLE_EXECUTION_PROCESS",
  "HIDDEN_XTERM_STATUS": "ZERO_AGENT_XTERMS_ONLY_VISIBLE_SHELL",
  "ORPHAN_PROCESS_STATUS": "NO_OBSERVED_MATCHED_PID_CREATION_IDENTITIES_AFTER_CLEAN_CLOSE",
  "TESTS": "696/696 OFFLINE_PASS",
  "TYPECHECK": "PASS_SEVEN_PACKAGES_ELECTRON_RENDERER_FINAL_RENDERER_RECHECK",
  "LINT": "PASS_ZERO_DIAGNOSTICS",
  "BUILD": "PASS_ISOLATED_PACKAGED_SOURCE",
  "SECRET_SCAN": "PASS_EXPLICIT_INVENTORY_IDENTITY_AND_PATTERN_SCAN",
  "HEADED_UI_VALIDATION": "PASS_EXISTING_PLAYWRIGHT_ELECTRON_PACKAGED_VISIBLE_UI",
  "ISSUES_FIXED": 6,
  "ISSUES_PARTIAL": 3,
  "ISSUES_OPEN": 0,
  "PREVIOUS_SCORE": 8.2,
  "FINAL_SCORE": 8.7,
  "WOULD_I_PREFER_THIS_OVER_OPENING_CODEX_DIRECTLY": "MOSTLY",
  "WOULD_I_PREFER_THIS_OVER_OPENING_A_NORMAL_TERMINAL": "SOMETIMES",
  "CAN_A_NEW_USER_FIND_CODEX_WITHOUT_DOCUMENTATION": "MOSTLY",
  "CAN_A_NEW_USER_FIND_A_NORMAL_SHELL_WITHOUT_DOCUMENTATION": "MOSTLY",
  "DOES_CODEX_FEEL_LIKE_AN_AGENT": "YES",
  "DOES_CODEX_FEEL_LIKE_A_TERMINAL_MODE": "NO",
  "ARE_TERMINAL_AND_AGENT_CLEARLY_DIFFERENT_CONCEPTS": "YES",
  "DOES_BACKGROUND_COMPLETION_FEEL_STABLE": "MOSTLY",
  "DOES_AGENT_RESPONSE_FEEL_PRODUCTION_READY": "MOSTLY",
  "IS_HANDOFF_LANGUAGE_HUMAN_ENOUGH": "MOSTLY",
  "IS_THE_PRODUCT_STILL_OVERENGINEERED": "SLIGHTLY",
  "FINAL_RECOMMENDATION": "READY_FOR_CONVERSATION_PASS",
  "EV14_STATUS": "BLOCKED_BY_BENCHMARK_ENVIRONMENT",
  "EV14_FREEZE": "PRESERVED_498_HASHES",
  "EV16_STATUS": "NOT_STARTED",
  "QUALIFIED_REAL_INVOCATIONS": 3,
  "PRIOR_UNQUALIFIED_IMMEDIATE_STOP_ATTEMPTS": 1,
  "ALL_DISTINCT_REAL_INVOCATIONS": 4,
  "NEGATIVE_CWD_START_ATTEMPTS": 1,
  "NEGATIVE_CWD_MODEL_CALLS": 0,
  "PHYSICAL_IME": "NOT_QUALIFIED",
  "HUMAN_DISCOVERY_TIMING": "NOT_QUALIFIED"
}
```

FINAL_COMMIT is the containing source commit, resolved with `git log -1 --format=%H -- docs/evidence/terminal-agent-final-polish/REPORT.md`. Actual commit/push/remote verification is recorded in the local publication result and final user response; a commit cannot embed its own SHA.

## Harsh quality grades

### TERMINAL_OVERALL_SCORE

SCORE: 8.9

WHY: A direct project terminal now owns Shell work.

BIGGEST_STRENGTH: Two actions to a real prompt.

BIGGEST_WEAKNESS: Default shell only.

WHAT_PREVENTS_10: More mature terminal tooling.

### FREE_SHELL_SCORE

SCORE: 8.7

WHY: Real prompt, cwd, Ctrl+C and view return work.

BIGGEST_STRENGTH: No agent choice in the flow.

BIGGEST_WEAKNESS: Search/profiles remain limited.

WHAT_PREVENTS_10: Broader terminal workflows.

### TERMINAL_DISCOVERABILITY_SCORE

SCORE: 9.2

WHY: Terminal is visible in the project header.

BIGGEST_STRENGTH: Direct New Shell action.

BIGGEST_WEAKNESS: A human five-second trial was not performed.

WHAT_PREVENTS_10: Independent first-use observation.

### AGENT_DISCOVERABILITY_SCORE

SCORE: 9.1

WHY: Agents is distinct and searchable as Codex.

BIGGEST_STRENGTH: Codex is no longer a Terminal type.

BIGGEST_WEAKNESS: Availability/profile first-use choices remain.

WHAT_PREVENTS_10: Human first-use evidence.

### TERMINAL_VS_AGENT_SEPARATION_SCORE

SCORE: 9.1

WHY: Different primary entries and kind-filtered session lists.

BIGGEST_STRENGTH: Shell contains no agent launcher.

BIGGEST_WEAKNESS: Canvas Terminal remains an additional advanced context.

WHAT_PREVENTS_10: More natural user vocabulary after longitudinal use.

### CODEX_SESSION_EXPERIENCE_SCORE

SCORE: 8.7

WHY: Real official continuation and formatted response passed.

BIGGEST_STRENGTH: No manual identity bookkeeping.

BIGGEST_WEAKNESS: Review/once decision remains slower than direct CLI.

WHAT_PREVENTS_10: More fluid safe keyboard cadence.

### AGENT_RESPONSE_READABILITY_SCORE

SCORE: 8.9

WHY: Readable width, headings, lists and monospace code.

BIGGEST_STRENGTH: Actual answer is primary.

BIGGEST_WEAKNESS: Only the supported Markdown subset is parsed.

WHAT_PREVENTS_10: Varied real development responses.

### MARKDOWN_RENDERING_SCORE

SCORE: 8.5

WHY: Required headings, paragraphs, lists, code, emphasis and safe link handling pass.

BIGGEST_STRENGTH: No raw HTML or embedded execution.

BIGGEST_WEAKNESS: Not a full CommonMark/table/nested-list renderer.

WHAT_PREVENTS_10: Broader parser conformance without unsafe extensions.

### CODE_BLOCK_READABILITY_SCORE

SCORE: 9.0

WHY: Language labels, horizontal scroll and native clipboard passed.

BIGGEST_STRENGTH: Code is preserved verbatim.

BIGGEST_WEAKNESS: No syntax highlighting.

WHAT_PREVENTS_10: Very large and varied code reading.

### LIVE_PROGRESS_SCORE

SCORE: 8.0

WHY: Actual active state, elapsed time and readiness-aware Stop.

BIGGEST_STRENGTH: No simulated streaming or invented tool activity.

BIGGEST_WEAKNESS: No detailed tool activity in this bounded UI DTO.

WHAT_PREVENTS_10: Truthful structured activity integration in a later authorized scope.

### COMPLETION_TRANSITION_SCORE

SCORE: 8.8

WHY: Two real completions appeared without refresh or detour.

BIGGEST_STRENGTH: Persistent narrative and enabled follow-up.

BIGGEST_WEAKNESS: Polling introduces up to roughly two seconds of visible latency.

WHAT_PREVENTS_10: More varied real completion timing.

### BACKGROUND_COMPLETION_SCORE

SCORE: 8.9

WHY: Real Shell background completion and ten synthetic transitions are stable.

BIGGEST_STRENGTH: Restrained per-session outcome indicator.

BIGGEST_WEAKNESS: Original historical anomaly cause remains unproven.

WHAT_PREVENTS_10: More independent repeat qualification.

### FOLLOWUP_FLOW_SCORE

SCORE: 8.6

WHY: Follow-up stays visible with saved choices and automatic resume.

BIGGEST_STRENGTH: Same agent and no IDs.

BIGGEST_WEAKNESS: Two explicit review/authorization actions still remain.

WHAT_PREVENTS_10: Simplify cadence within the exact gate.

### HANDOFF_USABILITY_SCORE

SCORE: 8.7

WHY: Task, project, chosen context and access are readable.

BIGGEST_STRENGTH: Exact contract stays in Details.

BIGGEST_WEAKNESS: Runtime-managed choices still need explanation.

WHAT_PREVENTS_10: Less technical first-use uncertainty.

### PERMISSION_LANGUAGE_SCORE

SCORE: 8.8

WHY: File access, commands, network and one-time scope are explicit.

BIGGEST_STRENGTH: Deny is not falsely described as no command execution.

BIGGEST_WEAKNESS: Existing advanced profile editor remains technical.

WHAT_PREVENTS_10: Clearer advanced setting explanations.

### SESSION_SWITCHING_SCORE

SCORE: 8.8

WHY: Draft, selection and reading position survive changes.

BIGGEST_STRENGTH: One-action session selection.

BIGGEST_WEAKNESS: Reading position is bounded in-memory, not durable across app restart.

WHAT_PREVENTS_10: Anchor restoration across very large evolving histories.

### NAVIGATION_SCORE

SCORE: 8.7

WHY: Primary Shell and Agent routes are distinct.

BIGGEST_STRENGTH: Completion never performs navigation.

BIGGEST_WEAKNESS: Advanced Run/Canvas routes still exist.

WHAT_PREVENTS_10: Independent entry-point comprehension study.

### FIRST_USE_SCORE

SCORE: 8.9

WHY: Primary routes and unavailable Claude copy are clear.

BIGGEST_STRENGTH: Visible local entries.

BIGGEST_WEAKNESS: Account authentication is still separate from CLI availability.

WHAT_PREVENTS_10: Actual novice dogfood.

### LEARNED_USE_SCORE

SCORE: 8.9

WHY: Profiles and same-session continuation avoid repeated configuration.

BIGGEST_STRENGTH: Stable keyboard input and local names.

BIGGEST_WEAKNESS: Review is slower than an unrestricted raw CLI.

WHAT_PREVENTS_10: More ergonomic scoped approvals.

### DEVELOPER_COMFORT_SCORE

SCORE: 8.7

WHY: Formatted answers, parallel Shell and durable context help coding work.

BIGGEST_STRENGTH: Code copy and immediate follow-up.

BIGGEST_WEAKNESS: No token stream or terminal search.

WHAT_PREVENTS_10: Varied real file/test tasks.

### VISUAL_HIERARCHY_SCORE

SCORE: 9.0

WHY: Agent identity and answer precede summary and details.

BIGGEST_STRENGTH: Quiet readable narrative.

BIGGEST_WEAKNESS: Dense long history remains a scroll surface.

WHAT_PREVENTS_10: More natural history affordances without more cards.

### VISUAL_POLISH_SCORE

SCORE: 8.7

WHY: Three themes and narrow Portuguese layout passed.

BIGGEST_STRENGTH: Existing visual tokens remain consistent.

BIGGEST_WEAKNESS: Basic Markdown and restrained language labels.

WHAT_PREVENTS_10: More real-response visual coverage.

### COGNITIVE_LOAD_SCORE

SCORE: 8.7

WHY: User-facing Session replaces WorkSession terminology.

BIGGEST_STRENGTH: No Terminal/Codex type confusion or UUID handling.

BIGGEST_WEAKNESS: Permission and project-session distinction needs some learning.

WHAT_PREVENTS_10: Human mental-model testing.

### RESOURCE_EFFICIENCY_SCORE

SCORE: 7.8

WHY: Agents create no idle executor/xterm; Markdown is memoized.

BIGGEST_STRENGTH: No hidden terminal per agent.

BIGGEST_WEAKNESS: Full desktop working sets rose during long-history churn.

WHAT_PREVENTS_10: Private-memory and sustained-history qualification; no EV14 claims.

### PROCESS_LIFECYCLE_SCORE

SCORE: 8.6

WHY: Readiness prevents early Stop race; actual Stop and cleanup passed.

BIGGEST_STRENGTH: Only the active owned process can enable Stop.

BIGGEST_WEAKNESS: Detached-child workloads are not exhaustively proven.

WHAT_PREVENTS_10: Broader lifecycle coverage.

### ERROR_RECOVERY_SCORE

SCORE: 8.4

WHY: Missing CWD fails honestly and offers explicit reviewed retry.

BIGGEST_STRENGTH: Actionable primary error.

BIGGEST_WEAKNESS: Not every storage/authentication failure is qualified.

WHAT_PREVENTS_10: More controlled failure classes.

### RESTART_EXPERIENCE_SCORE

SCORE: 8.8

WHY: Response, draft and official identity survived restart.

BIGGEST_STRENGTH: No process resurrection.

BIGGEST_WEAKNESS: Crash variants and durable reading-position restoration remain limited.

WHAT_PREVENTS_10: More abnormal-shutdown checkpoints.

### PRODUCT_COHERENCE_SCORE

SCORE: 8.9

WHY: Terminal and Agent purposes are now separated in existing navigation.

BIGGEST_STRENGTH: No new global architecture or primitive.

BIGGEST_WEAKNESS: Legacy/advanced paths remain available.

WHAT_PREVENTS_10: User observation over longer workflows.

### NODUS_VS_RAW_CODEX_CONVENIENCE_SCORE

SCORE: 8.5

WHY: Reviewed project context, readable history and resume add value.

BIGGEST_STRENGTH: Mostly preferable for durable reviewed project work.

BIGGEST_WEAKNESS: Raw CLI is faster and streams for a trivial task.

WHAT_PREVENTS_10: Comparable real development-task usability evidence.

### NODUS_VS_RAW_TERMINAL_CONVENIENCE_SCORE

SCORE: 7.8

WHY: Real Shell is useful beside project agents.

BIGGEST_STRENGTH: Simple local entry and parallel work.

BIGGEST_WEAKNESS: A mature standalone terminal has richer shell tooling.

WHAT_PREVENTS_10: Terminal-specific comfort beyond this focused pass.


## Comparative judgment

```json
{
  "WOULD_I_PREFER_THIS_OVER_OPENING_CODEX_DIRECTLY": "MOSTLY",
  "WOULD_I_PREFER_THIS_OVER_OPENING_A_NORMAL_TERMINAL": "SOMETIMES",
  "CAN_A_NEW_USER_FIND_CODEX_WITHOUT_DOCUMENTATION": "MOSTLY",
  "CAN_A_NEW_USER_FIND_A_NORMAL_SHELL_WITHOUT_DOCUMENTATION": "MOSTLY",
  "DOES_CODEX_FEEL_LIKE_AN_AGENT": "YES",
  "DOES_CODEX_FEEL_LIKE_A_TERMINAL_MODE": "NO",
  "ARE_TERMINAL_AND_AGENT_CLEARLY_DIFFERENT_CONCEPTS": "YES",
  "DOES_BACKGROUND_COMPLETION_FEEL_STABLE": "MOSTLY",
  "DOES_AGENT_RESPONSE_FEEL_PRODUCTION_READY": "MOSTLY",
  "IS_HANDOFF_LANGUAGE_HUMAN_ENOUGH": "MOSTLY",
  "IS_THE_PRODUCT_STILL_OVERENGINEERED": "SLIGHTLY"
}
```

**STOP: Conversation redesign has not started. Wait for human review. EV14 stays blocked, all 498 hashes are preserved, EV16 is NOT_STARTED.**
