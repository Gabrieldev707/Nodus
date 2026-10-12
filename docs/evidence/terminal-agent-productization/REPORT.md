# Terminal + Agent Session productization report

Functional productization is complete and qualified, with residual UX work. The independent recommendation is **NEEDS_ONE_MORE_TERMINAL_AGENT_PASS**. Passing tests does not make this a 9.5/10 product.

## Required status fields

```json
{
  "TERMINAL_AGENT_PRODUCTIZATION_STATUS": "PASS_FUNCTIONAL_WITH_OPEN_UX_GAPS",
  "BASELINE_COMMIT": "81b5cc382b1952a5c5763f04ac0deff939287e31",
  "FINAL_COMMIT": "RESOLVE_CONTAINING_COMMIT_WITH_GIT_LOG_ON_REPORT",
  "BRANCH": "codex/nodus-brand-integration",
  "PUSH_RESULT": "PUBLICATION_PENDING_FINAL_EXPLICIT_CHECK",
  "TERMINAL_PRODUCT_STATUS": "PASS_PROJECT_TERMINAL_HOME",
  "SHELL_PRODUCT_STATUS": "PASS_REAL_PTY",
  "SHELL_CREATION_FLOW": "PROJECT → TERMINAL → NEW SESSION → SHELL",
  "SHELL_TIME_TO_READY": "OBSERVED_UPPER_BOUND 1080 ms INCLUDING ECHO VERIFICATION",
  "SHELL_MINIMUM_ACTIONS": 2,
  "SESSION_LAUNCHER_STATUS": "PASS",
  "MULTI_SESSION_STATUS": "PASS_5_NATIVE_SHELLS_10_LOGICAL_AGENTS",
  "SESSION_SWITCHING_STATUS": "PASS_DRAFT_HYDRATION_AND_BACKGROUND_OUTPUT",
  "SESSION_RESTART_STATUS": "PASS_METADATA_NARRATIVE_HISTORICAL_SHELL_NO_RESPAWN",
  "AGENT_SESSION_UI_STATUS": "PASS_STRUCTURED_TASK_AND_RESPONSE_WORKSPACE",
  "AGENT_SESSION_IDLE_COST_STATUS": "ZERO_MODEL_INVOCATIONS_10_MIN",
  "AGENT_SESSION_PROCESS_STATUS": "NO_OBSERVED_IDLE_EXECUTION_DESCENDANTS",
  "AGENT_SESSION_XTERM_STATUS": "ZERO_AGENT_XTERMS",
  "CODEX_SESSION_CREATION_STATUS": "PASS_IDLE_METADATA",
  "CODEX_SESSION_CREATION_MODEL_CALLS": 0,
  "CODEX_FIRST_RUN_STATUS": "PASS_REAL_COMPLETED",
  "CODEX_CONTINUATION_STATUS": "PASS_OFFICIAL_EXEC_RESUME_NEW_PROCESS",
  "CODEX_SECOND_RUN_STATUS": "PASS_REAL_COMPLETED",
  "CODEX_VENDOR_IDENTITY_STATUS": "SAME_OFFICIAL_UUID_TWO_DISTINCT_RUNS",
  "CODEX_LIVE_STDIN_STATUS": "NO",
  "AGENT_RESPONSE_PRIMARY_UI_STATUS": "PASS_STORED_NARRATIVE_BODY_WITH_FULL_SAVED_TEXT",
  "RAW_LOG_SECONDARY_UI_STATUS": "PASS_DETAILS_ONLY",
  "RESULT_LINK_STATUS": "PASS_AGENT_RESPONSE_POINTER",
  "RUN_TIMELINE_STATUS": "PASS_MULTI_RUN_LOGICAL_SESSION",
  "HANDOFF_PRODUCT_STATUS": "PASS_EXPLICIT_REVIEW",
  "HANDOFF_QUICK_REVIEW_STATUS": "PASS_TASK_PROJECT_SELECTED_CONTEXT_PERMISSIONS",
  "HANDOFF_SECURITY_BOUNDARY_STATUS": "PRESERVED",
  "REVIEW_EQUALS_DISPATCH_STATUS": "PASS_IMMUTABLE_CONTRACT_ARTIFACT_SHA",
  "PERMISSION_SCOPE_STATUS": "UNCHANGED_ONCE_DECISIONS_NO_CONVENIENCE_GRANT",
  "PROJECT_OWNERSHIP_STATUS": "PASS",
  "CWD_STATUS": "PASS_PROJECT_START_CWD_PROMPT_AUTHORITATIVE_AFTER_CD",
  "REQUESTED_MODEL_STATUS": "PRESERVED_NULL_CLI_DEFAULT_OR_EXPLICIT_PROFILE",
  "EFFECTIVE_MODEL_STATUS": "UNREPORTED_NOT_INFERRED",
  "EFFORT_STATUS": "REQUESTED_PRESERVED_EFFECTIVE_UNREPORTED",
  "CLAUDE_CODE_DISPLAY_STATUS": "UNAVAILABLE_CHOICE_TRUTHFUL",
  "CLAUDE_CODE_LIVE_STATUS": "NOT_INSTALLED_NOT_QUALIFIED",
  "BACKGROUND_RUN_STATUS": "PASS_ACTIVE_CODEX_CONTINUES_IN_OTHER_SHELL_VIEW; COMPLETION_FOCUS_ANOMALIES_RETAINED_FOR_REVIEW",
  "STOP_STATUS": "PASS_REAL_CODEX_OWNED_TREE_INTERRUPTED",
  "FAILURE_RECOVERY_STATUS": "PASS_REAL_MISSING_CWD_FAILED_RUN_AND_EXPLICIT_RETRY_REVIEW; OFFLINE_DISPATCH_RECOVERY_TESTS",
  "RESTART_TRUTHFULNESS_STATUS": "PASS_NO_PID_RESURRECTION",
  "MANUAL_RUN_ID_REQUIRED": "NO",
  "MANUAL_VENDOR_UUID_REQUIRED": "NO",
  "NEW_SESSION_MODEL_CALLS": 0,
  "SESSION_SWITCH_MODEL_CALLS": 0,
  "DETAILS_VIEW_MODEL_CALLS": 0,
  "AUTOMATIC_SUMMARY_MODEL_CALLS": 0,
  "SESSION_COUNT_IDLE_TESTED": 10,
  "HIDDEN_XTERM_STATUS": "PASS_ZERO",
  "ORPHAN_PROCESS_STATUS": "NO_OBSERVED_MATCHED_IDENTITIES_AFTER_CLEAN_CLOSE",
  "PID_ALERT_FOLLOWUP_STATUS": "ORIGINAL_4696_ABSENT; OLD_CREATION_TIME_UNKNOWN; NO_CONFIRMED_LEAK",
  "LISTENER_DUPLICATION_STATUS": "PASS_VIEW_LEASE_RACE_TEST_AND_REPEATED_OUTPUT_SWITCHING",
  "IDLE_MEMORY": "530.6 MiB SUM_WORKING_SET_OBSERVATION",
  "ONE_SHELL_MEMORY": "628 MiB SUM_WORKING_SET_OBSERVATION",
  "FIVE_SHELL_MEMORY": "714 MiB SUM_WORKING_SET_OBSERVATION",
  "ONE_IDLE_AGENT_MEMORY": "594.1 MiB SUM_WORKING_SET_OBSERVATION",
  "FIVE_IDLE_AGENT_MEMORY": "652.4 MiB SUM_WORKING_SET_OBSERVATION",
  "ACTIVE_CODEX_MEMORY": "843.9 MiB SUM_WORKING_SET_OBSERVATION",
  "POST_CODEX_MEMORY": "633.3 MiB SUM_WORKING_SET_OBSERVATION",
  "POST_CLOSE_MEMORY": "0 MiB SUM_WORKING_SET_OBSERVATION",
  "PROJECT_TO_SHELL_ACTIONS": 3,
  "PROJECT_TO_CODEX_READY_ACTIONS": "3 DEFAULT; 4 WHEN CHOOSING REVIEW PROFILE",
  "CODEX_TASK_TO_DISPATCH_ACTIONS": "3 AFTER TASK WRITTEN: REVIEW, START, ALLOW_ONCE",
  "COMPLETED_TO_FOLLOWUP_ACTIONS": "4 INCLUDING TASK ENTRY AND ONCE DECISION",
  "SESSION_SWITCH_ACTIONS": 1,
  "STOP_ACTIONS": "1 WITH SAFE DEFAULT; AN ASK POLICY ADDS ITS REAL DECISION",
  "INTERNAL_TERMS_EXPOSED_IN_PRIMARY_UX": [
    "Shell",
    "Codex",
    "Claude Code",
    "CLI default",
    "Context",
    "Sandbox",
    "approval policy"
  ],
  "INTERNAL_TERMS_MOVED_TO_DETAILS": [
    "Run ID",
    "vendor UUID",
    "PID",
    "contract version/hash",
    "full manifest",
    "raw logs",
    "provenance"
  ],
  "CONVERSATION_MAJOR_REDESIGN": "NOT_PERFORMED",
  "AGENT_TO_AGENT_ORCHESTRATION": "NOT_IMPLEMENTED",
  "SIX_PRIMITIVES_CHANGED": "NO",
  "TESTS": "680/680 OFFLINE_PASS",
  "TYPECHECK": "PASS_SEVEN_PACKAGES_ELECTRON_RENDERER",
  "LINT": "PASS",
  "BUILD": "PASS_ISOLATED_PACKAGED_UI",
  "SECRET_SCAN": "PASS_EXPLICIT_INVENTORY_AND_PATTERN_SCAN",
  "HEADED_UI_VALIDATION": "PASS_SUPPORTED_PLAYWRIGHT_ELECTRON_ALTERNATIVE; ORIGINAL_NATIVE_KERNEL_BLOCKED",
  "RESTART_VALIDATION": "PASS",
  "RESOURCE_OBSERVATION": "PASS_21_SAMPLES_622941_MS; OBSERVATIONAL_NOT_EV14",
  "ISSUES_FOUND": 21,
  "ISSUES_FIXED": 16,
  "ISSUES_OPEN": 5,
  "EV14_STATUS": "BLOCKED_BY_BENCHMARK_ENVIRONMENT",
  "EV14_FREEZE": "PRESERVED_498_HASHES",
  "EV16_STATUS": "NOT_STARTED",
  "QUALIFIED_EXECUTOR_INVOCATIONS": 3,
  "PRIOR_ABORTED_HARNESS_INVOCATIONS": 1,
  "ALL_DISTINCT_EXECUTOR_INVOCATIONS": 4,
  "NEGATIVE_CWD_START_ATTEMPTS_WITH_ZERO_MODEL_CALLS": 1
}
```

## Evidence and limits

- The corrected packaged UI passed Shell creation, friendly naming, authoritative draft switching, rename, close and clean restart. The original draft-loss failure remains in private evidence.
- Two actual completed Codex tasks share the official identity, have distinct Runs/process records and match the saved execution-contract hashes. The real Stop case used a separate logical agent. No live stdin behavior is claimed.
- Distinct executor invocations across qualification were four: two completed turns, one real interrupted Stop case, and one earlier harness attempt aborted before official identity. The controlled missing-directory case started no model; retry reached a fresh explicit review without dispatch.
- Two earlier completion-view checks ended on other app views. Their cause was not established; completed Runs were preserved and never repeated. The later active background/Stop/restart checks passed. Completion-focus behavior remains an explicit review item rather than a falsely green claim.
- The native computer-use kernel failed. The user-authorized existing Playwright Electron alternative opened the packaged application and exercised real trusted IPC. Only isolated project-folder selection was stubbed. Physical IME remains unqualified.
- The initial idle non-product cmd process was the exact Playwright launch wrapper, identified by its PID/parent relationship. Only that automation root is excluded; real cmd Shell descendants remain counted. Observer PID/subtree is excluded independently. Original observations were retained.
- Working-set figures sum process resident pages, including shared pages, and are not heap sizes or a scientific benchmark. The low-traffic idle observation cannot certify unbounded history, output flooding, or every detached-child workload.
- Raw profiles, logs, UUIDs, process samples and screenshots remain local. Published evidence is sanitized. EV14 remains blocked; its 498 hashes were verified. EV16 and the Conversation redesign were not started.
- FINAL_COMMIT resolves to the commit containing this report; use git log -1 --format=%H -- docs/evidence/terminal-agent-productization/REPORT.md. Actual publication result is also reported in the chat/local final status after the publication gate.

## Independent human-quality grades

### TERMINAL_OVERALL_SCORE

SCORE: 8.1

WHY: The local home connects real Shells and durable agents.

STRONGEST_POINT: No Canvas creation ritual.

BIGGEST_WEAKNESS: Two session concepts and residual completion-focus anomalies.

WHAT_PREVENTS_10: Resolve anomalies and simplify navigation language.

### FREE_SHELL_SCORE

SCORE: 8.3

WHY: Real commands, cwd, Ctrl+C, child execution and historical output passed.

STRONGEST_POINT: Arbitrary PTY input and broad working area.

BIGGEST_WEAKNESS: Default system shell only; modest terminal-specific tooling.

WHAT_PREVENTS_10: Profile choice/search and longer native stress coverage.

### AGENT_SESSION_OVERALL_SCORE

SCORE: 7.8

WHY: Identity, task, actual response and continuation are coherent.

STRONGEST_POINT: No manual IDs or Result detour.

BIGGEST_WEAKNESS: Batch response and literal Markdown.

WHAT_PREVENTS_10: Rich safe narrative and better observed live progress.

### CODEX_SESSION_EXPERIENCE_SCORE

SCORE: 8.1

WHY: Two real tasks preserved the official identity.

STRONGEST_POINT: Automatic compatible resume.

BIGGEST_WEAKNESS: Review and permission add friction to simple turns.

WHAT_PREVENTS_10: Cleaner review cadence without weakening authorization.

### SESSION_CREATION_SCORE

SCORE: 8.8

WHY: Prompt and task input are reached in a small number of actions.

STRONGEST_POINT: Shell requires no node; agent creation launches nothing.

BIGGEST_WEAKNESS: CLI detection/default-profile concepts remain visible.

WHAT_PREVENTS_10: Make first-use choices clearer with actual supported profiles.

### SESSION_SWITCHING_SCORE

SCORE: 8.2

WHY: Draft, PTY output and active work survive switching.

STRONGEST_POINT: Authoritative draft hydration and isolated view subscriptions.

BIGGEST_WEAKNESS: Long-history scroll/detail state is not preserved comprehensively.

WHAT_PREVENTS_10: Persist useful view position and settle completion-focus anomalies.

### SESSION_CONTINUITY_SCORE

SCORE: 8.7

WHY: Vendor UUID, responses and Results survive clean restart.

STRONGEST_POINT: Same logical session, new owned process per approved task.

BIGGEST_WEAKNESS: Profile edits deliberately require a fresh compatible identity.

WHAT_PREVENTS_10: Explain configuration changes more naturally.

### AGENT_RESPONSE_READABILITY_SCORE

SCORE: 7.5

WHY: Body typography and full saved text are an improvement over raw output.

STRONGEST_POINT: Narrative is primary.

BIGGEST_WEAKNESS: Markdown and code fences are literal.

WHAT_PREVENTS_10: Safe rich formatting and real varied-task reading tests.

### HANDOFF_USABILITY_SCORE

SCORE: 8.0

WHY: Review starts with task, project and chosen context.

STRONGEST_POINT: Exact payload stays available without dominating.

BIGGEST_WEAKNESS: Approval-policy terms remain technical.

WHAT_PREVENTS_10: More human permission explanations and less repeated chrome.

### HANDOFF_SECURITY_CLARITY_SCORE

SCORE: 8.5

WHY: Bound scope and exact contract are reviewable.

STRONGEST_POINT: No hidden Source inclusion or scope grant.

BIGGEST_WEAKNESS: CLI defaults and managed networking require explanation.

WHAT_PREVENTS_10: Clearer separation of Nodus gate and vendor sandbox.

### VISUAL_HIERARCHY_SCORE

SCORE: 8.3

WHY: Identity, timeline and input have distinct priorities.

STRONGEST_POINT: Quiet per-session workspace.

BIGGEST_WEAKNESS: The empty agent area can feel sparse.

WHAT_PREVENTS_10: Useful truthful activity without decorative cards.

### VISUAL_POLISH_SCORE

SCORE: 7.8

WHY: Three themes and narrow Portuguese layout passed.

STRONGEST_POINT: Consistent existing tokens.

BIGGEST_WEAKNESS: Dense technical Details and plain-text narrative.

WHAT_PREVENTS_10: Polish real lengthy output, labels and spacing.

### COGNITIVE_LOAD_SCORE

SCORE: 7.8

WHY: Names and automatic continuation eliminate ID bookkeeping.

STRONGEST_POINT: Task input and response stay together.

BIGGEST_WEAKNESS: WorkSession versus AgentSession vocabulary persists.

WHAT_PREVENTS_10: Simplify terminology and permission explanation.

### FIRST_USE_SCORE

SCORE: 8.2

WHY: New Shell and agent actions are discoverable in Terminal.

STRONGEST_POINT: Direct project entry.

BIGGEST_WEAKNESS: Profile/availability/account distinctions can confuse.

WHAT_PREVENTS_10: Better concise explanation using actual supported choices.

### LEARNED_USE_SCORE

SCORE: 8.5

WHY: Saved profile and deterministic continuation reduce repetition.

STRONGEST_POINT: One-click session switching.

BIGGEST_WEAKNESS: Repeated review/once authorization is still slower than raw CLI.

WHAT_PREVENTS_10: Keyboard polish within the same safety contract.

### DEVELOPER_COMFORT_SCORE

SCORE: 7.9

WHY: Free commands and persistent context are useful together.

STRONGEST_POINT: Shell work and agent tasks remain parallel.

BIGGEST_WEAKNESS: Raw CLI streams narrative and offers mature terminal tools.

WHAT_PREVENTS_10: Live truthful output and richer developer-focused reading.

### CLI_FREEDOM_SCORE

SCORE: 8.6

WHY: PTY input remains arbitrary rather than limited to approved app tasks.

STRONGEST_POINT: Real cwd and Ctrl+C.

BIGGEST_WEAKNESS: Only the existing default shell is exposed.

WHAT_PREVENTS_10: Additional supported shell profiles with explicit ownership.

### RESOURCE_EFFICIENCY_SCORE

SCORE: 8.1

WHY: Ten identities launch no idle agent processes or xterms.

STRONGEST_POINT: Lazy visible Shell and header-only metadata.

BIGGEST_WEAKNESS: The whole desktop still has a substantial base footprint.

WHAT_PREVENTS_10: Lower base renderer cost and dedicated stress measurements.

### RAM_BEHAVIOR_SCORE

SCORE: 7.2

WHY: Idle working sets fall during the observation rather than growing monotonically.

STRONGEST_POINT: No per-agent heavy renderer.

BIGGEST_WEAKNESS: Working-set sum is substantial and includes shared pages.

WHAT_PREVENTS_10: Private-memory/heap stress and historical pagination evidence.

### PROCESS_LIFECYCLE_SCORE

SCORE: 8.6

WHY: Real Stop, stale-state reconciliation and identity cleanup were observed.

STRONGEST_POINT: Owned active process tree, no historical-PID action.

BIGGEST_WEAKNESS: Sampling cannot certify every possible detached-child workload.

WHAT_PREVENTS_10: Broader repeated live lifecycle tests and stronger native ownership instrumentation.

### ERROR_RECOVERY_SCORE

SCORE: 8.0

WHY: A genuine missing-directory failure remains recorded; retry is explicit.

STRONGEST_POINT: No invented vendor identity.

BIGGEST_WEAKNESS: Error details still carry technical messages.

WHAT_PREVENTS_10: More actionable primary reasons across failure types.

### RESTART_EXPERIENCE_SCORE

SCORE: 8.6

WHY: Draft, narrative and official identity return without respawn.

STRONGEST_POINT: Dead Shell is visibly historical.

BIGGEST_WEAKNESS: More abnormal-shutdown variants remain to qualify.

WHAT_PREVENTS_10: Repeated crash/permission/storage-failure checkpoints.

### SECURITY_BOUNDARY_SCORE

SCORE: 9.0

WHY: Existing trusted IPC, immutable contracts, scope and once gate remain intact.

STRONGEST_POINT: Review/artifact equality and role isolation.

BIGGEST_WEAKNESS: No exhaustive security proof of the installed vendor CLI.

WHAT_PREVENTS_10: Independent adversarial review and more configuration-drift cases.

### ARCHITECTURAL_COHERENCE_SCORE

SCORE: 8.2

WHY: UI metadata extends existing services and lifetimes.

STRONGEST_POINT: No seventh primitive or orchestrator.

BIGGEST_WEAKNESS: Application factory and foundation repository gained presentation responsibilities.

WHAT_PREVENTS_10: Extract a focused presentation service as the surface stabilizes.

### PRODUCT_COHERENCE_SCORE

SCORE: 8.0

WHY: Terminal now owns related Shell and agent work.

STRONGEST_POINT: Small bounded Conversation link.

BIGGEST_WEAKNESS: Old node Terminal and global Execute With remain parallel entry points.

WHAT_PREVENTS_10: Resolve terminology and completion navigation before another major surface pass.

### NODUS_VS_RAW_CLI_CONVENIENCE_SCORE

SCORE: 7.2

WHY: Context review and durable provenance add value.

STRONGEST_POINT: No manual resume IDs and linked Results.

BIGGEST_WEAKNESS: For a quick command or simple Codex turn, raw CLI is faster and richer.

WHAT_PREVENTS_10: Reduce friction and provide real streaming without eroding review.

## Comparative judgment

```json
{
  "WOULD_I_PREFER_THIS_OVER_OPENING_CODEX_DIRECTLY": "SOMETIMES",
  "WOULD_I_PREFER_THIS_OVER_A_NORMAL_TERMINAL_FOR_SHELL_WORK": "SOMETIMES",
  "DOES_AGENT_SESSION_NOW_FEEL_LIKE_AN_AGENT_RATHER_THAN_A_TERMINAL": "MOSTLY",
  "CAN_A_NEW_USER_UNDERSTAND_THE_SESSION_MODEL_WITHOUT_DOCUMENTATION": "MOSTLY",
  "DOES_THE_PRODUCT_CURRENTLY_FEEL_OVERENGINEERED": "SLIGHTLY",
  "TOP_5_REASONS_THE_PRODUCT_FEELS_GOOD": [
    "No node ritual for a prompt",
    "Friendly durable identities",
    "Actual answer in the session",
    "Compatible continuation without copied IDs",
    "Idle agents allocate no executor/xterm"
  ],
  "TOP_5_REASONS_THE_PRODUCT_STILL_FEELS_BAD": [
    "Literal Markdown/code fences",
    "Batch narrative instead of streaming",
    "Technical policy language",
    "WorkSession/AgentSession terminology overlap",
    "Whole desktop base footprint and completion-navigation anomalies"
  ],
  "TOP_5_THINGS_PREVENTING_TERMINAL_AGENT_FROM_REACHING_9_5_OUT_OF_10": [
    "Investigate retained completion-focus anomalies",
    "Safe rich response rendering",
    "Observed live progress/streaming",
    "History/output stress and private-memory qualification",
    "More direct keyboard flow and clearer ownership terminology"
  ],
  "FINAL_TERMINAL_AGENT_AVERAGE_SCORE": 8.2,
  "FINAL_RECOMMENDATION": "NEEDS_ONE_MORE_TERMINAL_AGENT_PASS"
}
```

STOP: human review required before another Terminal pass or Conversation redesign.
