# GitHub connection issues

## GH-001

- ID: GH-001
- ISSUE: No real GitHub connector; prior card was unavailable and GitHub page showed local Git only.
- REPRODUCTION: Open Connections/GitHub at baseline.
- ROOT_CAUSE: No protected credential broker or remote API service.
- FIX: Explicit official CLI session import, real /user validation, protected storage and scoped read-only IPC.
- TEST: Account, storage, broker, IPC and lifecycle tests.
- HEADED_VALIDATION: PASS: Connect and Open in packaged Electron.
- LIVE_VALIDATION: PASS: actual account, avatar, repositories, branches and commits.
- STATUS: FIXED

## GH-002

- ID: GH-002
- ISSUE: Shell banner incorrectly claimed no external requests on a remote GitHub surface.
- REPRODUCTION: Open GitHub or Connections with remote reads.
- ROOT_CAUSE: Global local-only copy predated connector.
- FIX: Scoped truthful external-read banner and separate local-profile/external-account copy.
- TEST: Locale catalog and Connections tests.
- HEADED_VALIDATION: PASS: EN/PT-BR visible copy.
- LIVE_VALIDATION: PASS: explicit real remote reads.
- STATUS: FIXED

## GH-003

- ID: GH-003
- ISSUE: Cancelling an auth retry could restore a misleading connected state.
- REPRODUCTION: Cancel a connection attempt starting from unavailable/error state.
- ROOT_CAUSE: Cancellation reconstructed state from credential presence.
- FIX: Restore prior safe state and reject late completion by generation.
- TEST: Cancellation, duplicate connect and late save tests.
- HEADED_VALIDATION: Normal connection lifecycle passed; adverse cancellation path automated.
- LIVE_VALIDATION: Not deliberately interrupted live.
- STATUS: FIXED

## GH-004

- ID: GH-004
- ISSUE: Optional repository context failures could obscure successfully retrieved commits.
- REPRODUCTION: README missing or optional issue/PR request denied/rate limited.
- ROOT_CAUSE: Required and optional reads shared one failure boundary.
- FIX: Preserve required branch/commit data; represent bounded optional notices; stop further optional reads after failure.
- TEST: 404, partial context and rate-limit tests.
- HEADED_VALIDATION: PASS: commits visible with absent README.
- LIVE_VALIDATION: PASS: actual README 404 and empty open issues/PRs.
- STATUS: FIXED

## GH-005

- ID: GH-005
- ISSUE: Account/context could remain visibly stale after refresh errors or project/lifecycle changes.
- REPRODUCTION: Refresh errors, change project or disconnect with loaded context.
- ROOT_CAUSE: Card owned state separately from page and async loads could complete late.
- FIX: Shared safe status, active-load guards and explicit context clearing.
- TEST: Lifecycle, credential expiry and Source validity tests.
- HEADED_VALIDATION: PASS: disconnect clears account/context, reconnect restores actual data.
- LIVE_VALIDATION: PASS: restart and disconnect/reconnect.
- STATUS: FIXED

## GH-006

- ID: GH-006
- ISSUE: Failure to read local remotes could look like a confirmed project with no remote.
- REPRODUCTION: Local git config remotes command fails.
- ROOT_CAUSE: Empty output alone did not distinguish command failure.
- FIX: Explicit remotesAvailable marker; local Git remains independent.
- TEST: Remote parsing/mapping and existing local Git regression tests.
- HEADED_VALIDATION: PASS: observed no-remote before adding qualification remote and mapped state afterward.
- LIVE_VALIDATION: PASS: real remote identity validated; exact fixture branch/SHA reported UNKNOWN.
- STATUS: FIXED

## Open qualification limitations

1. Official GitHub CLI with an active protected keyring account is required. This pass exercised existing OAuth-session brokerage, not fresh browser login, MFA or an embedded Nodus OAuth flow. Plaintext CLI configuration is intentionally rejected.
2. Live repository returned no README and no open issues/PRs. Populated optional objects and pagination beyond the first live page are tested with fixtures only.
3. Offline, expired credentials and rate limits are tested automatically, not by revoking the human's session or disrupting their network. Fixture ahead/behind is UNKNOWN because its exact local SHA is absent remotely.

These are scope/dependency disclosures, not failed required acceptance gates. No blocking product finding remains.

## Observer/tool limitations

Native computer observer setup was unavailable; the owned headed packaged Electron was operated through public DOM, pointer and keyboard automation. Two appearance-selector timeouts were corrected using observed exact leaf text; they were observer errors, not product failures. A packaging EEXIST error was resolved by using a fresh output directory. Raw actions, profiles, personal avatars, screenshots and private repository listings remain local and are excluded from publication.
