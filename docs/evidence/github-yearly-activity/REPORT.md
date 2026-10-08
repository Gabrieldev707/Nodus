# GitHub yearly Activity correction

The existing Activity card now separates the authenticated account's official contribution calendar from the authenticated user's yearly commits in an explicitly selected repository. The GitHub page structure and recent ten-commit details are preserved.

Account data comes from GitHub's [contribution calendar](https://docs.github.com/en/graphql/reference/users#contributioncalendar), retaining mixed contribution semantics and anonymized private counts without asking for private repository identities. The real 2026 account returned **1,170 contributions across 130 active dates**, with 365 unique calendar cells. Historical 2024 returned one contribution and 366 cells.

Repository data unions author-filtered Commit.history across every remote branch tip exposed at the snapshot, deduplicates SHA and groups committedDate by UTC date. It represents commits reachable from current remote heads, not deleted branches or unreachable objects. A real high-activity repository returned **396 unique commits across 17 branches and 47 history pages**; all daily counts matched an independent official API query. An additional repository returned 75 commits at qualification. Publication may subsequently change that count. Recent branch details remain independent, including after returning to Entire account.

Pagination stops only on completion, cancellation, error, rate protection or the explicit request budget. Incomplete dates remain unknown rather than invented zeroes; PARTIAL is visible. No observed yearly data yields an unavailable heading rather than a fabricated zero total. Fixed read-only GraphQL queries remain behind trusted IPC and protected credentials. Raw tokens, upstream error text, private repository identities, personal images and databases are excluded from this evidence. The implementation follows GitHub's [GraphQL limits](https://docs.github.com/en/graphql/overview/rate-limits-and-query-limits-for-the-graphql-api); API error paths were tested without deliberately exhausting the live account.

Native package-v7 qualification covered real account/repository data, scope switching, explicit refresh, leap-year keyboard focus, normal restart and preserved profile/Source trust. Pure Light uses purple and Graphite/True Black use blue semantic tokens. Six EN/PT-BR theme combinations passed at 960 × 640 with reduced-motion emulation and keyboard focus. Account mode is the truthful default after restart; repository Activity selection is session-only. Existing mapped repository details remain separate. Thirty repositories, search, branches, recent ten commits, README/Source, disconnect/reconnect and mapping were qualified in the same bounded integration; issues/PR read paths remain unchanged and covered by GitHub regression tests.

165 unique automated checks passed. Seven-package, Electron and renderer typechecks passed. Product lint reported zero diagnostics across 170 files. The isolated build/package passed; its inherited bundle-size warning remains. One unchanged Git fixture timed out at the original five-second deadline on the busy host; the broad rerun passed with two workers and a twenty-second deadline. No EV14 protocol was changed. All 498 frozen hashes match, the 50 pre-existing untracked EV14 files are excluded, and EV16 was not started.

See [validation](VALIDATION.json), [native evidence](NATIVE_VALIDATION.json), [freeze](FREEZE.json), and [status](STATUS.json). The exact committed hash and push verification are in the local publication receipt to avoid self-referential hashes. Screenshots remain local for review.

| Field | Result |
| --- | --- |
| GITHUB_YEARLY_ACTIVITY_STATUS | PASS |
| ACCOUNT_YEARLY_ACTIVITY_STATUS | PASS_REAL_NATIVE |
| ACCOUNT_DATA_SOURCE | Official authenticated GitHub GraphQL viewer.contributionsCollection.contributionCalendar |
| ACCOUNT_ACTIVITY_SEMANTICS | CONTRIBUTIONS |
| ACCOUNT_YEAR_TOTAL | 1170 for 2026 at qualification; 130 active dates / 365 cells |
| REPOSITORY_YEARLY_ACTIVITY_STATUS | PASS_REAL_NATIVE |
| REPOSITORY_DATA_SOURCE | Official authenticated GraphQL Commit.history, author-filtered by viewer ID, all remote refs/heads tip snapshots, committedDate UTC, SHA union |
| REPOSITORY_COMMIT_TOTAL_VALIDATION | 396 in high-activity repository; 75 in Nodus at qualification before this publication |
| RECENT_10_COMMITS_STILL_SEPARATE | YES |
| REPOSITORY_ACTIVITY_CAPPED_AT_10 | NO |
| ACCOUNT_SCOPE_STATUS | PASS_DEFAULT_ACCOUNT |
| REPOSITORY_SCOPE_STATUS | PASS_EXPLICIT_REPOSITORY_SELECTION |
| SCOPE_SWITCH_STATUS | PASS_REPOSITORY_TO_REPOSITORY_TO_ACCOUNT; recent branch changes preserve Activity scope |
| PURE_LIGHT_ACTIVITY_COLOR | PURPLE |
| GRAPHITE_ACTIVITY_COLOR | BLUE |
| TRUE_BLACK_ACTIVITY_COLOR | BLUE |
| YEAR_SELECTOR_STATUS | PASS_2026_AND_LEAP_2024; available account years from GitHub |
| PAGINATION_STATUS | PASS; 100 total GraphQL requests maximum including up to 20 branch-list pages of 100 refs; each history page has at most 100 commits; cap becomes PARTIAL |
| RATE_LIMIT_STATUS | PASS_UNIT_HTTP_AND_GRAPHQL_ERRORS_COOLDOWN_RESET_AND_LOW_QUOTA; no forced live throttling |
| CACHE_STATUS | PASS_5_MINUTES_MAX_12_IN_MEMORY_ACCOUNT_REPOSITORY_YEAR; manual refresh bypass; failed refresh indicates stale data; cleared on disconnect and shutdown |
| PARTIAL_DATA_HANDLING | PASS_UNKNOWN_DATES_NOT_ZERO; explicit PARTIAL; unavailable header when no observations; no silently complete truncation |
| HIGH_ACTIVITY_REPOSITORY_VALIDATION | PASS_396_UNIQUE_COMMITS_17_BRANCHES_47_HISTORY_PAGES_24_ACTIVE_DATES; independent daily counts match |
| TESTS | PASS_165_UNIQUE_CHECKS |
| TYPECHECK | PASS_7_PACKAGES_FINAL_ELECTRON_AND_RENDERER |
| LINT | PASS_170_PRODUCT_FILES_ZERO_DIAGNOSTICS |
| BUILD | PASS_ISOLATED_PACKAGE_V7 |
| SECRET_SCAN | PASS_21_ALLOWLIST_FILES_HIGH_CONFIDENCE_KEYS_PRIVATE_IMAGES_AND_REPLACEMENT_GLYPHS |
| HEADED_UI_VALIDATION | PASS_WINDOWS_PACKAGED_ELECTRON_EN_PT_BR_THEMES_NARROW_FOCUS_REDUCED_MOTION |
| RESTART_VALIDATION | PASS_NORMAL_RESTART_REAL_ACCOUNT_365_UNIQUE_CELLS_PROFILE_SOURCE_AND_MAPPING |
| EV14_FREEZE | PRESERVED_498_HASHES |
| EV16_STATUS | NOT_STARTED |
| GITHUB_PAGE_STRUCTURE_PRESERVED | YES |
| NEW_FUNCTIONAL_FAILURES | 0 |
| NEW_SECURITY_REGRESSIONS | 0 |
| BASELINE_COMMIT | 47621e10ce23690a66f6a4e45b7068de7a0b352d |
| BRANCH | codex/nodus-brand-integration |
| COMMIT | Enclosing evidence commit; exact hash recorded in local publication receipt |
| PUSH_RESULT | Verified result recorded in local publication receipt |
| OPEN_FINDINGS | Existing non-failing renderer bundle-size warning; External network, permissions, quota or the explicit request budget can produce truthful PARTIAL results; Repository Activity selection is session-only; restart defaults to account activity while existing mapped recent repository context remains separate |
