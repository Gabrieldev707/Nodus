# Real GitHub connection pass

The read-first connector passed the seven required live acceptance gates in packaged Electron. It uses the official GitHub CLI's existing OS-protected OAuth session after an explicit Connect; Nodus verifies /user before displaying CONNECTED and stores its own protected credential. Local Git remains independent.

## Authentication boundary

This is an existing-session broker, not a built-in fresh OAuth browser login. Users without protected CLI authentication must complete the [official GitHub CLI browser login](https://cli.github.com/manual/gh_auth_login) in their own terminal and return to Connect. The [official token command](https://cli.github.com/manual/gh_auth_token) runs only in the main process; its output and child diagnostics never cross IPC or enter logs. No Nodus callback/client secret is required, so Nodus callback/state/PKCE validation is not applicable. Missing CLI or protected keyring authentication fails closed with CONFIG_ERROR or AUTH_FAILED.

## Live evidence

Connections → explicit Connect → actual account/avatar → Open GitHub → 30 real accessible repositories → loaded-list filter → seven remote branches → ten real commits → explicit commit Source → normal close/restart with /user revalidation → Disconnect → Connect again. The captured Source remained UNTRUSTED_DATA and unselected through disconnect. Nodus's encrypted credential was removed while the independent CLI session stayed intact.

The owned local audit fixture initially had no remote. A dedicated github-qualification remote was explicitly added for mapping against the real Nodus repository. No fetch, checkout, reset or push was performed on the fixture. Its master branch, HEAD, status and diff hashes remained unchanged; it is not a clone of Nodus and its local SHA is not published there. UNKNOWN ahead/behind is therefore correct.

All production API operations are GET against fixed GitHub endpoints with bounded pages, bodies and timeouts. Remote README/issues/PRs/commits remain external untrusted context; only an explicit local Source capture persists them, never automatic Handoff inclusion or execution authorization. The renderer does not receive credentials. Images are fetched separately without an Authorization header and returned as bounded safe data URLs. Existing CSP and EV14 assets remain unchanged.

## Validation and limits

67/67 focused tests across 6 files; 154 product lint files with zero diagnostics; packages/Electron/renderer typecheck, isolated build and packaged startup passed. The preexisting Vite large-chunk warning remains. Existing local Git tests and native branch/HEAD/status/diff observations passed. Three themes, EN/PT-BR, narrow native window, keyboard focus and reduced-motion media were observed; this is not a full accessibility certification.

Real optional context was empty: no README on the inspected branch and no open issues/PRs. Populated optional data, pagination, invalid credentials, rate limits, network errors, cancellation and malformed responses are automated qualifications; no live session revocation or network outage was imposed. Fresh OAuth sign-in/MFA remains untested. No provider, Google, Builder, EV14 certification or EV16 work was performed.

Screenshots, raw action traces, profile databases, avatar pixels and private repository lists are local-only review evidence. See GITHUB_CONNECTION_ISSUES.md and VALIDATION.json.

## Requested status fields

| Field | Result |
| --- | --- |
| REAL_GITHUB_CONNECTION_STATUS | PASS |
| BASELINE_COMMIT | d483c13645ae37d204768f7da6dc4836b6990d21 |
| FINAL_COMMIT | Containing commit; exact hash recorded in local PUBLICATION.json after push |
| BRANCH | codex/nodus-brand-integration |
| PUSH_RESULT | Publication confirmation recorded separately after push |
| AUTH_STRATEGY | Official GitHub CLI OAuth session broker; active protected OS-keyring session only; explicit Connect and live /user validation |
| AUTH_IMPLEMENTATION_STATUS | PASS_WITH_CLI_DEPENDENCY |
| AUTH_LIVE_STATUS | PASS_EXISTING_OFFICIAL_SESSION; fresh browser sign-in/MFA not exercised |
| SECURE_CREDENTIAL_STATUS | PASS_ELECTRON_SAFESTORAGE; encrypted file removed on disconnect |
| CSRF_STATE_STATUS | N/A: Nodus imports an existing official CLI session; no OAuth redirect or authorization-code exchange in Nodus |
| CALLBACK_STATUS | N/A: no Nodus callback/deep-link/device authorization flow |
| GITHUB_ACCOUNT_STATUS | PASS_REAL_API_IDENTITY |
| GITHUB_ACCOUNT_USERNAME | Gabrieldev707 |
| GITHUB_AVATAR_STATUS | PASS_REAL_API_AVATAR; main-process bounded image fetch without token on image host |
| REPOSITORY_LIST_STATUS | PASS_30_REAL_ACCESSIBLE_REPOSITORIES; no next page returned live; incremental pagination covered automatically |
| REPOSITORY_SEARCH_STATUS | PASS_FILTER_LOADED_REPOSITORIES; not server-wide search |
| PROJECT_MAPPING_STATUS | PASS_REAL_REMOTE_PARSE_AND_API_VALIDATION; named remote added only to owned local qualification fixture |
| CURRENT_BRANCH_STATUS | PASS_LOCAL_MASTER_UNCHANGED |
| REMOTE_BRANCHES_STATUS | PASS_7_REAL_BRANCHES; bounded to 100 with limited-result indicator |
| COMMITS_STATUS | PASS_10_REAL_COMMITS_PER_REMOTE_BRANCH; d483c136 observed on working branch |
| AHEAD_BEHIND_STATUS | PASS_TRUTHFUL_UNKNOWN_LIVE; fixture local SHA/branch absent from real remote; numeric relations covered automatically |
| ISSUES_READ_STATUS | PASS_REAL_EMPTY_OPEN_ISSUE_RESULT; populated issue details/source covered automatically |
| PRS_READ_STATUS | PASS_REAL_EMPTY_OPEN_PR_RESULT; populated PR details/source covered automatically |
| README_STATUS | PASS_REAL_ABSENCE_HANDLING; live README 404; populated retrieval/source covered automatically |
| GITHUB_SOURCE_STATUS | PASS_EXPLICIT_LIVE_COMMIT_CAPTURE; retained after disconnect |
| SOURCE_PROVENANCE_STATUS | PASS_SERVICE_ACCOUNT_REPOSITORY_KIND_SHA_RETRIEVED_AT; UNTRUSTED_DATA and selected=false |
| RESTART_STATUS | PASS_NORMAL_CLOSE_AND_PACKAGED_RESTART; account revalidated through real API |
| REAUTH_STATUS | PASS_AUTOMATED_401_REAUTH_REQUIRED; actual session not revoked live |
| DISCONNECT_STATUS | PASS_LIVE_DISCONNECT_AND_RECONNECT; CLI session and captured Source preserved |
| OFFLINE_STATUS | PASS_AUTOMATED_ONLY; no live network outage imposed |
| RATE_LIMIT_STATUS | PASS_AUTOMATED_ONLY; no deliberate live rate-limit exhaustion |
| LOCAL_GIT_REGRESSION_STATUS | PASS_DETECTION_BRANCH_HEAD_STATUS_DIFF_REMOTES; local hashes unchanged except named fixture remote |
| MOCKED_CONNECTED_STATE_IN_PRODUCTION | NO |
| REMOTE_WRITE_ACTIONS | NONE_REQUIRED; connector exposes GET and explicit local Source capture only |
| ACTUAL_LIVE_GITHUB_CONNECTION | YES |
| BLOCKED_REASON | NONE_FOR_REQUIRED_ACCEPTANCE |
| TESTS | PASS_67_OF_67_FOCUSED_TESTS |
| TYPECHECK | PASS_PACKAGES_ELECTRON_RENDERER |
| LINT | PASS_154_FILES_ZERO_DIAGNOSTICS |
| BUILD | PASS_ISOLATED_BUILD_AND_PACKAGE_V3; existing Vite chunk-size warning |
| SECRET_SCAN | PASS_CHANGED_SOURCE_AND_TEXT_EVIDENCE_ZERO_HIGH_CONFIDENCE_SECRET_PATTERNS; manual review of token flow and publication allowlist |
| HEADED_UI_VALIDATION | PASS_PACKAGED_ELECTRON_PUBLIC_UI; Connections/connect/repos/filter/project/branches/commits/Source/restart/disconnect/reconnect; three themes, EN/PT-BR, narrow viewport, focus and reduced-motion media |
| ISSUES_FOUND | 6 |
| ISSUES_FIXED | 6 |
| ISSUES_OPEN | 0 blocking product findings; 3 qualification/dependency limitations documented |
| GITHUB_USABILITY_SCORE | 8/10 subjective observed-flow score |
| FIRST_USE_GITHUB_SCORE | 7/10 subjective; official CLI/keyring setup remains a prerequisite |
| NEXT_RECOMMENDED_CONNECTION | GOOGLE_DRIVE |
| EV14_STATUS | BLOCKED_BY_BENCHMARK_ENVIRONMENT |
| EV14_FREEZE | PRESERVED_498_HASHES_ZERO_MISMATCHES |
| EV16_STATUS | NOT_STARTED |
