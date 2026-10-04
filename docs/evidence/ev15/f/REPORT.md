# EV15-F product dogfood closure

**PASS_WITH_EXECUTOR_LIMITATIONS.** Baseline `f16d8c7ac294ffd05f02087b2cfc7ac606005efc`; branch `codex/ev14-full-regression-product-audit`. No redesign, final screenshot archive, EV14 recertification or EV15-G work was performed. Complete return fields are in [STATUS.json](STATUS.json); exact Git commit, normal push and remote-head equality are recorded in the post-push receipt returned to the user.

## Outcomes and fixes

The real Nodus checkout completed the Files → Conversation/History/Sources → saved Note/Diagram → Library/Blueprint/Path/Builder → immutable Handoff → actual Terminal Result → Conversation → second Handoff → execution → restart loop. A genuinely empty Git workspace completed deterministic Builder/Preview/Apply, manually added Files, saved Note/Diagram, actual README creation by Terminal and Result return. An Existing System investigation explicitly included `run-service.ts` and verified it in the executed context artifact. An owned process-tree kill during a checkpointed unsaved Note retained Sources, Path, Builder Preview draft, historical Handoffs and Results without stale execution/permission state.

Native dogfood exposed and resolved these integration defects:

- New Canvas nodes carried an empty project ID; their Files/Browser actions failed in a fresh project. Synthesized node metadata now retains its Canvas document owner, including undo/redo.
- Explicitly opening a file showed that file's content while selection actions could refer to another tree entry. The active identity now follows the opened path; a missing identity cannot silently fall back to another file.
- Storage normalizes saved Diagram elements, but the local draft stayed unnormalized and could not be selected as saved Source. The successful save adopts canonical data only if no newer edit superseded the submitted document; undo history and concurrent edits survive.
- Diagram creation, selection and relationship manipulation lacked keyboard entry. Existing tools now support Enter/Space creation/selection, Shift+Enter multiple selection, arrows/Shift+arrows movement, F2 text edit, and keyboard selection/edit/deletion of documentation relationships. Visible focus and zoom names were added; modal restoration accepts SVG focus targets.
- Structured executor authorization omitted the active WorkSession, hiding session-scoped permission. Core resolves the active session only when it belongs to the Run project. Integration tests reject inheritance from another project's session; real Terminal dogfood proves SESSION allow, startup expiry, PROJECT persistent allow and revocation.
- Recovery notice counted reconciled tasks as “interrupted.” Its wording now matches completed/interrupted recovery outcomes.

Five meaningful regression tests were added: node ownership/undo, saved Diagram normalization/undo, in-flight Diagram edit preservation, and two Core authorization composition cases. Changes stay in existing owners.

## Evidence and unique counts

| Gate | Final result |
| --- | --- |
| Packages, renderer, Electron | 526 PASS; 3 default opt-in skips separately exercised live |
| Desktop script Vitest | 87 PASS in 12 files |
| Node test harnesses | 253 PASS |
| Separately opted-in official Codex | 3 PASS |
| **Automated unique total** | **869 PASS, 0 final FAIL, 0 pending** |
| Native Electron UI | **116 distinct assertion names; 135 checkpoint passes across six final harnesses** |
| Native accessibility | 22 AX surface snapshots; 0 unnamed visible button/combobox/textbox/dialog controls; actual keyboard/focus checks |
| Typecheck/build | Seven packages, Electron and renderer PASS in isolated output |
| Product lint | 0 errors, 0 warnings |
| Global lint | 186 existing errors; 0 introduced by file/rule/message occurrence comparison |
| Preservation | EV14 498/498 raw hashes; C/D/E evidence unchanged; D 142 and E 174 canonical baseline blobs verified |

Final suite totals exclude subset reruns. Compared with E's 849, five tests are new and fifteen existing desktop script tests are now discovered: F explicitly runs all twelve Vitest script files, rather than the prior eight. An early runner also discovered copied `.tmp` tests twice; both root and script invocations now exclude `.tmp/**`, and that attempt is retained but never counted. One later suite ran concurrently with compilation and timed out in the unchanged EV7 Sources test at its original 5-second limit; interrupted cleanup also reported EBUSY on the temporary SQLite shared-memory file. The exact attempt remains. The six-test investigation and final full suite passed without changing that test or increasing its timeout. Compilation was not concurrent with the final full suite. Existing node-pty `AttachConsole failed` teardown-helper stderr and Vite chunk-size warning are retained and classified; test/build exit codes passed.

Final native receipts: `interaction-06`, `workflows-09`, `boundaries-04`, `codex-02`, `mixed-07`, `themes-02`, under [validation/native](validation/native). Earlier failed/development attempts are under [validation/attempts](validation/attempts); selected actual context/log/diff/Result artifacts are retained separately from profiles and databases. [ATTEMPTS.md](ATTEMPTS.md) explains failures.

## Mixed workflows and interaction

Files natively handles binary, over-2-MB, deleted and renamed fixtures, Git diff and exact Source identity. Mixed File/Web/Diagram/excerpt Handoff includes exactly reviewed saved data. Removing a Source leaves historical snapshots intact; unchecking all Sources remains empty even when the project contains selected Sources. Saved Notes and Diagrams become explicit context; unsaved Diagram context is blocked and checkpointed unsaved Note recovery does not rewrite saved Note content.

Library exercises all 15 built-ins, search, favorite/unfavorite, My Library, duplication, instantiation, Save as Blueprint, new metadata version and retained Path origin. Duplicate as Draft → Preview → Apply and a bounded multi-Path Canvas never start a process through relationships. Managed Diagram image import/save/Source preserves its managed content-addressed artifact reference. Browser uses an owned local HTTP fixture, exact-origin approval, explicit Read page/Source and Stop; untrusted observation is data only.

Native keyboard tests exercise Canvas Enter → Inspector, pinned Inspector resize, Space → Quick Look, Escape, modal traps/back-focus, command palette arrows/Enter, Focus surfaces, Sources forms and Diagram tools. Pure Light, Graphite Dark and True Black exercise Library Preview, Builder errors/disabled suggestion, provider controls and existing Terminal dark surface; native focus is visible. Existing six-theme text/control contrast tests are included in the suite. The Terminal foreground check combines computed existing dark background/bar colors with the inspected configured xterm foreground; it is not a live screen-reader qualification. Normal 1320×920, supported narrow 960×780 and maximized windows keep modal primary actions reachable. Functional screenshots support these specific checks only.

Permissions include real Allow once, SESSION allow/expiry, PROJECT persistent allow/restart/revoke, and DENY before dispatch/restart/revoke. Notification completion/failure links open the correct Result before and after restart; mark-read, settings and grouping survive. Permission/recovery projection and deduplication regression tests pass. Current provider/auth and remote Builder errors have inline status rather than reliable durable notification events; no unsupported notification is fabricated. Conversation response notifications remain unavailable without a reliable bridge event.

## Executor and external boundaries

Actual official Codex completes two native Runs with exact context artifact equality, explicit Result return and verified vendor UUID continuation after Nodus restart. Local Run/PTY IDs remain separate from vendor session IDs. Terminal completes nine real final workflow/mixed Runs, including nonzero exit, explicit Stop, session permission and revocation; the Codex native harness adds two real CLI Runs. Handoffs remain immutable through restart and Result return is excluded from future context until explicitly selected. Claude Code is not available for live qualification on this host and remains **UNVERIFIED**.

All three isolated provider surfaces encounter a real forced-offline load failure, offer exact public Copy link and release their WebContents. Actual external ChatGPT browser launch leaves authentication UNKNOWN and remote session ID null; **PROVIDER-AUTH-001 remains OPEN/UNQUALIFIED**. No personal provider profile or protected user credential is read, reused, reset or staged.

Optional remote Builder consent shows provider/destination/model/purpose/included/excluded data and exact outgoing payload. A synthetic invalid credential exists only in a fresh test profile to expose consent; the sole decision is CANCEL and the credential is visibly removed. Deterministic Draft/Preview/Apply still works. Schema, payload boundaries, refusal and consent expiry are covered by the full regression suite. **F did not perform a new live remote-model inference**; the existing remote boundary and prior evidence remain preserved. This is a qualification limit, not a fabricated provider result.

## Practical limits

Visual checkpoints use ~400ms debounce; the owned interruption waits 900ms. Builder draft durability is at explicit Preview. No per-keystroke durability claim is made. Accessibility is bounded native/manual-style keyboard and semantic inspection plus automated tests, not screen-reader/WCAG certification. Resource checks observe stable WebContents counts, bounded RSS, owned process cleanup, repeated navigation/modal cycles, bounded multi-Path interaction and explicit Browser Stop; they do not certify absence of every possible leak. No formal EV14 benchmark was reopened.

Open Critical: 0. New Important functional/accessibility blockers: 0. Two existing external qualification debts remain (provider embedded auth and Claude Code live). Seventeen visual/content review areas are deferred, including two additions in [VISUAL_DEBT.md](VISUAL_DEBT.md). **STOP; NO_G.**
