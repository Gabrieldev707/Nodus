# Nodus frontend closure

First use now has a skippable setup flow that reuses the local Profile, existing folder picker and Connections, detects fixed development-tool presence without installation or authentication claims, explains Send message versus Prepare Handoff, and offers real Ready actions. Progress, Skip and completion survive restart; Settings can rerun setup. Returning users are not interrupted.

The existing History contains Sources, captures, durable Runs and Results. Sources show human origin/service labels, trust and selection, searchable filters, real provenance and only relations supported by durable Handoff/Run/Result metadata. Use in Conversation, local Handoff review and removal from active context require explicit actions. External Sources remain UNTRUSTED_DATA. Previously captured GitHub commit identities have compact titles while full references remain in provenance. Capture-only help stays in All/Captures, bringing Source filters into the narrow first viewport.

Existing Usage now exposes real project/provider/executor/time filters and durable operational rows. Conversation counts represent local Conversation spaces, not provider calls or messages. Costs distinguish known, estimated, unknown and no-cost records without currency conversion. Current integration records have no billing telemetry, so native costs and billed tokens remain unavailable. Context token estimates in the existing transfer section remain explicitly estimates and are not billing tokens.

Native validation used a genuinely fresh profile and a consistent backup of real prior RC dogfood data, with no credential copy or support-script database mutation. The returning profile contains 20 Runs (12 Codex, 8 Shell), 20 Results, 32 Sources and 10 Conversation spaces; counts survived restart unchanged. Two previously captured real GitHub Sources remain untrusted external data and unselected. Four additional local review Handoffs were prepared through explicit UI actions, with no new executions. Ready reused an existing Conversation and opened guided Builder without remote requests.

Three repeated cycles covered each of seven existing dialog families: Profile, Settings, Appearance, Permission, Library, Builder and Handoff (21 cycles); three more covered existing inline Connection management. Wheel, scrollbar drag and keyboard passed for actual overflowing content; non-overflowing content is reported as not requiring scrolling. Native modal background ownership, dismissal and exact focus restoration were checked. Narrow Focus correctly restores the existing Inspector drawer owner; closing it restores sidebar access. The historical intermittent freeze was not reproduced in these observed cycles.

Six combinations of EN/PT-BR with Pure Light/Graphite/True Black were inspected at supported narrow bounds, with normal-width whole-product review and local screenshots. Tab, Shift+Tab, Enter, Escape and focus restoration passed targeted checks; reduced motion was emulated. This is not a full accessibility certification or a physical trackpad claim. The native folder picker could not be automated; its existing production flow remains and the supported no-project onboarding path was qualified as authorized.

No permanent sidebar items, Project Overview, Context Hub, separate Sources or Cost page were added. Auth semantics, execution approval, Sources trust, Canvas architecture and GitHub purple/blue activity semantics are preserved. Google connectors, remote Builder intelligence, full CLI ↔ VS Code workflow qualification, formal EV14 and EV16 were not started. All 498 frozen hashes match; all 50 pre-existing untracked EV14 files remain excluded.

See [validation](VALIDATION.json), [native qualification](NATIVE_VALIDATION.json), [issues](FRONTEND_CLOSURE_ISSUES.md), [freeze](FREEZE.json) and [status](STATUS.json). Screenshots and private data remain local. The exact final commit/push receipt is local to avoid a self-referential committed hash.

| Field | Result |
| --- | --- |
| FRONTEND_CLOSURE_STATUS | PASS_WITH_STATED_QUALIFICATION_LIMITS |
| BASELINE_COMMIT | 7859d6279946ec06901c3686cf6acb9b61898f3b |
| FINAL_COMMIT | Enclosing evidence commit; exact hash in local PUBLICATION.json and final response |
| BRANCH | codex/nodus-brand-integration |
| PUSH_RESULT | Exact verified result in local publication receipt |
| ONBOARDING_STATUS | PASS |
| ONBOARDING_FIRST_RUN_STATUS | PASS_SUPPORTED_NO_PROJECT_FLOW; NATIVE_PICKER_NOT_AUTOMATED |
| ONBOARDING_SKIP_STATUS | PASS |
| ONBOARDING_RERUN_STATUS | PASS_SETTINGS |
| ONBOARDING_RESTART_STATUS | PASS_PARTIAL_COMPLETED_SKIPPED |
| ONBOARDING_INTERNAL_KNOWLEDGE_REQUIRED | NO_FOR_OBSERVED_SUPPORTED_FLOW |
| TOOL_DETECTION_STATUS | PASS_FIXED_LOCAL_PRESENCE_CHECKS; AUTHENTICATION_NOT_CHECKED |
| GIT_DETECTION_STATUS | AVAILABLE_IN_QA |
| CODEX_DETECTION_STATUS | AVAILABLE_IN_QA; LOGIN_NOT_CHECKED |
| CLAUDE_CODE_DETECTION_STATUS | NOT_FOUND_IN_QA; OPTIONAL |
| VSCODE_DETECTION_STATUS | AVAILABLE_IN_QA; CLI_WORKFLOW_NOT_QUALIFIED |
| HISTORY_STATUS | PASS_EXISTING_SURFACE_EXTENDED |
| HISTORY_SOURCES_STATUS | PASS_32_REAL_LOCAL_SOURCES |
| SOURCE_FILTER_STATUS | PASS_PROJECT_TYPE_ORIGIN_QUERY_DATE |
| SOURCE_PROVENANCE_STATUS | PASS_REAL_METADATA |
| SOURCE_TRUST_STATUS | PASS_EXTERNAL_UNTRUSTED_DATA |
| SOURCE_CONTEXT_ACTION_STATUS | PASS_EXPLICIT_CONVERSATION_LOCAL_HANDOFF_REMOVE; NO_AUTO_INCLUSION |
| USAGE_STATUS | PASS_REAL_DURABLE_OPERATIONAL_USAGE |
| USAGE_PROJECT_FILTER_STATUS | PASS_NATIVE_CURRENT_AND_ALL |
| USAGE_PROVIDER_FILTER_STATUS | PASS_FIXTURES; NATIVE_HISTORICAL_CONVERSATIONS_HAVE_NO_PROVIDER_METADATA |
| USAGE_EXECUTOR_FILTER_STATUS | PASS_NATIVE_12_CODEX_8_SHELL |
| USAGE_COST_STATUS | PASS_KNOWN_ESTIMATED_UNKNOWN_NO_COST_MODEL; REAL_RECORDS_HAVE_UNKNOWN_COST |
| USAGE_UNKNOWN_COST_HANDLING | NOT_AVAILABLE; NEVER_ZERO_FILLED |
| USAGE_RESTART_STATUS | PASS_20_RUNS_10_CONVERSATION_SPACES_NO_DUPLICATION |
| NEW_PERMANENT_SIDEBAR_ITEMS | NONE |
| PROJECT_OVERVIEW_PAGE_ADDED | NO |
| SEPARATE_CONTEXT_HUB_PAGE_ADDED | NO |
| MODAL_STRESS_STATUS | PASS_21_DIALOG_CYCLES_PLUS_3_INLINE_CONNECTION_CYCLES |
| MODAL_WHEEL_STATUS | PASS_OBSERVED_OVERFLOWING_DIALOGS |
| MODAL_SCROLLBAR_STATUS | PASS_ALL_OBSERVED_OVERFLOWING_DIALOGS_AND_INLINE_CONNECTION_CYCLES |
| MODAL_KEYBOARD_STATUS | PASS_OBSERVED |
| MODAL_TRACKPAD_STATUS | NOT_PHYSICALLY_TESTED |
| MODAL_SCROLL_LOCK_RESTORE_STATUS | PASS_BACKGROUND_PRESERVED_FOCUS_AND_NARROW_INSPECTOR_OWNERSHIP_RESTORED |
| VISUAL_AUDIT_STATUS | PASS_REPRESENTATIVE_NORMAL_AND_NARROW |
| OVERSIZED_BUTTONS_STATUS | PASS_REVIEWED |
| ICON_ALIGNMENT_STATUS | PASS_REVIEWED |
| PLACEHOLDER_STATUS | PASS_REVIEWED |
| CARD_DENSITY_STATUS | PASS_SCOPED_FIXES |
| TECHNICAL_LABEL_STATUS | PASS_TRANSLATED_PRIMARY_ORIGIN_LABELS; PROVENANCE_DETAILS_RETAINED |
| EMPTY_STATE_STATUS | PASS_FRESH_SOURCES_AND_USAGE |
| PURE_LIGHT_STATUS | PASS |
| GRAPHITE_STATUS | PASS |
| TRUE_BLACK_STATUS | PASS |
| EN_STATUS | PASS |
| PT_BR_STATUS | PASS |
| ACCESSIBILITY_TARGETED_STATUS | PASS_TAB_SHIFT_TAB_ENTER_ESCAPE_FOCUS; REDUCED_MOTION_EMULATED; NOT_FULL_CERTIFICATION |
| FRESH_PROFILE_DOGFOOD_STATUS | PASS_SUPPORTED_NO_PROJECT_PATH |
| RETURNING_USER_DOGFOOD_STATUS | PASS |
| HISTORY_DOGFOOD_STATUS | PASS_GITHUB_BROWSER_FILE_PROVENANCE_EXPLICIT_ACTIONS |
| USAGE_DOGFOOD_STATUS | PASS_REAL_COUNTS_FILTERS_RESTART |
| REQUIRED_INTERNAL_PRODUCT_KNOWLEDGE | NO_FOR_OBSERVED_SUPPORTED_FLOW |
| NODUS_FRONTEND_READY_FOR_CLI_VSCODE_QUALIFICATION | YES; DEDICATED_WORKFLOW_QUALIFICATION_NOT_STARTED |
| TESTS | PASS_208_UNIQUE_CHECKS |
| TYPECHECK | PASS: seven packages plus final Electron/renderer rechecks |
| LINT | PASS_188_PRODUCT_FILES_ZERO_DIAGNOSTICS |
| BUILD | PASS_ISOLATED_PACKAGE_V6 |
| SECRET_SCAN | PASS_EXACT_ALLOWLIST_HIGH_CONFIDENCE_KEYS_PRIVATE_IMAGES_ENCODING |
| HEADED_UI_VALIDATION | PASS_WINDOWS_PACKAGED_ELECTRON |
| RESTART_VALIDATION | PASS_FRESH_AND_RETURNING_FINAL_PACKAGE |
| ISSUES_FOUND | 9 |
| ISSUES_FIXED | 9 |
| ISSUES_OPEN | 0 |
| NEW_FUNCTIONAL_FAILURES | 0 |
| NEW_SECURITY_REGRESSIONS | 0 |
| EV14_STATUS | BLOCKED_BY_BENCHMARK_ENVIRONMENT |
| EV14_FREEZE | PRESERVED_498_HASHES |
| EV16_STATUS | NOT_STARTED |
| OPEN_FINDINGS | Native folder picker retained but not automated; supported no-project onboarding qualified; Physical trackpad not tested; intermittent historical freeze not reproduced in observed cycles; Provider billing/token telemetry absent; provider filter fixture-qualified with no native provider metadata in historical Conversation spaces; Inherited non-failing renderer bundle-size warning |
