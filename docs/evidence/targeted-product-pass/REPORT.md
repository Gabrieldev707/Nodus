# Targeted Product Pass

The existing GitHub page now has one truthful yearly commit-activity card. The avatar accepts PNG/JPEG/WebP up to **2 MiB (2,097,152 bytes)** and persists locally. Confirmed dialog overflow/clipping defects are repaired. Exactly ten flows extend the existing Library/Builder catalog without replacing the original fifteen.

The activity card summarizes only the loaded recent-commit sample for the selected branch, across all authors. Missing days are unknown, never fabricated zero contributions; this is not an account contribution calendar. UTC date labels and keyboard navigation are provided. Loading and partial data were observed against the real integration; error and empty aggregation are covered by component tests.

The original intermittent scroll freeze did not reproduce. This pass fixes independently observed scroll ownership/header clipping, but does not claim the intermittent freeze is resolved. Real wheel, scrollbar drag, keyboard, focus and backdrop behavior passed six native dialog families. Physical trackpad validation remains open. Appearance retains its existing protected backdrop; Handoff and Permission retain their deliberate dismissal policy. Closing Handoff also preserved its parent Inspector.

All 25 previews passed in English and Portuguese. Ten new flows were applied through the visible deterministic Builder, then inspected on Canvas and recovered after normal restart: 84 nodes, 74 relations, no overlaps or corrupted references. Research/intake/execution stages are useful structured/manual workflows; no automatic search, stack detection, deployment, inference or execution is implied. No Run or PTY session was started. The new row-layout hint is copied with a private Blueprint; old content and layered geometry remain unchanged. Long flows reserve a leading cell for the existing HUD.

Avatar qualification used visible pick/preview/save/reopen/navigation/restart/replacement and read-only SQLite hashes. A real 1,051,033-byte PNG and an exactly 2 MiB valid PNG (padded after IEND) were decoded and persisted. Invalid PNG and 2 MiB + 1 were rejected without replacing the valid preview. JPEG and WebP replacements survived restart. Moving the original selected PNG did not break the avatar. The earlier human-selected avatar and fields were restored privately through the UI and verified after restart. No personal image, credential store, raw database or account transcript is included in this repository evidence.

Evidence: [native qualification](NATIVE_VALIDATION.json), [freeze receipt](FREEZE.json), [machine-readable status](STATUS.json), [reusable public-DOM modal checks](harness/modal-regression.mjs). The harness accepts an owned visible-dialog adapter; it checks actual wheel/key/scrollbar and dismissal behavior rather than inspecting application internals. It was executed again on the final packaged Profile dialog.

149 focused regression tests passed. Typecheck covers seven packages, Electron and renderer. Product lint covers 167 files with zero diagnostics. Build and visible package-v4 startup passed; the renderer bundle-size warning remains non-failing. Pure Light/Graphite/True Black × EN/PT-BR passed at 960 × 640 with keyboard focus and reduced motion. EV14 was not run; its 498 frozen hashes match. EV16 was not started.

The public commit is the commit containing this report. Its exact hash and verified push result are recorded in the local publication receipt, avoiding a self-referential commit hash.

| Field | Result |
| --- | --- |
| TARGETED_PRODUCT_PASS_STATUS | PASS_WITH_LIMITATIONS |
| BASELINE_COMMIT | f205b6b86a61eb737da05941d62afa277eaf9a00 |
| FINAL_COMMIT | Enclosing evidence commit; exact publication receipt is local |
| BRANCH | codex/nodus-brand-integration |
| PUSH_RESULT | See publication receipt after commit |
| GITHUB_PAGE_STRUCTURE_PRESERVED | YES |
| GITHUB_ACTIVITY_CARD_STATUS | PASS |
| ACTIVITY_DATA_SOURCE | Existing GitHub selected-branch recent 10-commit sample; author timestamp aggregated by UTC date; all authors; SHA deduplicated |
| ACTIVITY_DATA_TRUTH_STATUS | PASS_PARTIAL_BRANCH_SAMPLE_NOT_ACCOUNT_CONTRIBUTIONS |
| ACTIVITY_EMPTY_STATE | PASS_UNIT_AND_NATIVE_UNMAPPED_SELECTION |
| ACTIVITY_LOADING_STATE | PASS_NATIVE_AND_UNIT |
| ACTIVITY_ERROR_STATE | PASS_UNIT_NO_FORCED_LIVE_OUTAGE |
| GITHUB_REGRESSION_STATUS | PASS_NATIVE_CONNECT_REPOS_SEARCH_MAPPING_BRANCH_COMMITS_SOURCE_RESTART_DISCONNECT_RECONNECT |
| PROFILE_AVATAR_FLOW_STATUS | PASS |
| PROFILE_AVATAR_SAVE_STATUS | PASS_2_MIB_BOUNDARY |
| PROFILE_AVATAR_PERSISTENCE_STATUS | PASS_UI_AND_READ_ONLY_SQLITE |
| PROFILE_AVATAR_RESTART_STATUS | PASS |
| PROFILE_AVATAR_REPLACEMENT_STATUS | PASS_PNG_JPEG_WEBP |
| PROFILE_STORAGE_MECHANISM | SQLite navigation_state.id=1; profile.avatar is an app-owned Base64 data URI; no external file path |
| PROFILE_INVALID_IMAGE_STATUS | PASS_DECODE_AND_LIMIT_REJECTION_PRESERVES_VALID_PREVIEW |
| MODAL_SCROLL_BUG_REPRODUCED | NO_INTERMITTENT_FREEZE; YES_OVERFLOW_AND_HEADER_OCCLUSION |
| MODAL_SCROLL_ROOT_CAUSE | Intermittent freeze not established. Confirmed layout issue: outer dialog owned overflow, sticky header and nested command results competed for scrolling. |
| MODAL_SCROLL_FIX_STATUS | PASS_CONFIRMED_LAYOUT_DEFECT; INTERMITTENT_FREEZE_NOT_PROVEN_RESOLVED |
| MODAL_WHEEL_STATUS | PASS_SIX_FAMILIES_DOWN_UP_REPEATED |
| MODAL_TRACKPAD_STATUS | NOT_PHYSICALLY_TESTED |
| MODAL_KEYBOARD_STATUS | PASS |
| MODAL_DISMISSAL_POLICY_PRESERVED | YES |
| NEW_FLOWS_ADDED | 10 |
| EXISTING_LIBRARY_CONTENT_PRESERVED | YES_15_EXISTING |
| EXISTING_LIBRARY_REGRESSION_STATUS | PASS_30_EN_PT_PREVIEWS_AND_DEFINITION_COMPARE |
| FLOW_PREVIEW_STATUS | PASS_ALL_25_EN_PT_BR |
| FLOW_APPLY_STATUS | PASS_TEN_NATIVE_APPLIES |
| FLOW_GEOMETRY_STATUS | PASS_NO_OVERLAP_FIRST_RENDER_VISIBLE_FOUR_COLUMNS_LONG_FLOW_HUD_GAP |
| FLOW_PERSISTENCE_STATUS | PASS_84_NODES_74_RELATIONS |
| FLOW_RESTART_STATUS | PASS_TEN_NATIVE_PROJECTS_AND_SQLITE |
| TESTS | PASS_149 |
| TYPECHECK | PASS_7_PACKAGES_ELECTRON_RENDERER |
| LINT | PASS_167_FILES_ZERO_DIAGNOSTICS |
| BUILD | PASS_ISOLATED_PACKAGE_V4 |
| SECRET_SCAN | PASS_28_ALLOWLIST_FILES_NO_KEYS_PRIVATE_IMAGES_OR_REPLACEMENT_GLYPHS |
| HEADED_UI_VALIDATION | PASS_SCOPED_WINDOWS_PACKAGE |
| RESTART_VALIDATION | PASS |
| ISSUES_FOUND | Avatar picker replaced valid preview with malformed image; Avatar limits differed across picker/domain/GraphQL; GraphQL blocked valid >900 KB input; Outer-dialog overflow and sticky-header clipping; nested command results had second vertical scroll owner; Straight-line long flow fit too small; four long flows had HUD hit-target obstruction |
| ISSUES_FIXED | Validate image decoding before preview and retain prior avatar on reader/validation failure; Consistent 2097152-byte avatar cap and bounded preference bridge; Modal body owns vertical scroll, header remains outside scroll body; dismissal unchanged; New flows use four-column layout; long flows leave first cell for existing HUD; old 15 layouts unchanged |
| ISSUES_OPEN | Physical trackpad test unavailable; Original intermittent freeze not reproduced, so its root cause and resolution remain unproven; Physical OS unreadable-picker file not exercised; FileReader failure/abort tested through controlled ports; Build reports a non-failing renderer bundle size warning |
| EV14_STATUS | BLOCKED_BY_BENCHMARK_ENVIRONMENT |
| EV14_FREEZE | PRESERVED_498_HASHES |
| EV16_STATUS | NOT_STARTED |
| NEW_FUNCTIONAL_FAILURES | 0 |
| NEW_SECURITY_REGRESSIONS | 0 |
| FLOW_1_PRODUCT_DISCOVERY_STATUS | PASS |
| FLOW_2_WEB_APP_STATUS | PASS |
| FLOW_3_FEATURE_DELIVERY_STATUS | PASS |
| FLOW_4_BUG_FIX_STATUS | PASS |
| FLOW_5_UI_POLISH_STATUS | PASS |
| FLOW_6_DEEP_RESEARCH_STATUS | PASS |
| FLOW_7_COMPETITOR_ANALYSIS_STATUS | PASS |
| FLOW_8_CONVERSATION_HANDOFF_EXECUTION_STATUS | PASS |
| FLOW_9_BUILDER_GUIDED_PLAN_STATUS | PASS |
| FLOW_10_PROJECT_INTAKE_STATUS | PASS |
