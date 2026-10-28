# Connections / GitHub / Builder settings / app-icon polish

The four authorized surfaces were polished on the existing Nodus shell and macOS visual direction. This is a scoped refinement: no new Google/provider capability, no fake account, no execution/consent authorization change and no new brand geometry.

## What changed

- **CP-01** — Compact overview; branch, short HEAD and change count are scannable; full root/SHA/remotes retained in disclosure.
- **CP-02** — Bounded repository rows, selected state, loaded count, search placeholder and honest no-match/empty states.
- **CP-03** — Object icons, author/date/SHA metadata, keyboard disclosure, compact explicit Source action and localized object labels.
- **CP-04** — External integrations separated from AI browser launchers; compact status badges, official Google logos and readable requirements; unsupported services remain unimplemented.
- **CP-05** — Aligned provider/model controls and credential row, masked input placeholder, explicit credential presence, separate removal action and preserved per-request consent copy.
- **CP-06** — Sidebar mark 17 to 30 px; app-icon symbol viewport 692 to 800 on the same tile; canonical paths/material unchanged; 16–1024 PNGs and seven-frame ICOs regenerated.
- **CP-07** — Full Git data moved into accessible details; UNKNOWN remains explicit; local Git loading no longer falsely says unavailable; model display names are friendly while original IDs remain unchanged and inspectable.
- **CP-08** — Explicit browser open actions restricted in main process to constructed https://github.com profile/repository destinations after verified connection; malformed/foreign URLs rejected.
- **CP-09** — Scoped input class wins the cascade; native computed left inset is 34 px; final captures verified.

## Real validation

The existing protected GitHub CLI session was revalidated in the actual packaged Electron. The view returned the real account, 30 accessible repositories, seven branches and ten commits. Loaded-list filtering, no-match state, selected repository, remote branch switch and exact c6b82c23 commit display passed. Switching the remote viewer kept local master/HEAD/status/diff unchanged. A live explicit Source capture persisted as UNTRUSTED_DATA and selected=false; read-only database corroboration confirmed its provenance and retention after the final-package restart. Explicit profile and repository browser actions were exercised; main-process tests reject foreign URLs/traversal.

The Builder remained in guided/NONE mode with no credential in the isolated review profile. Its password input and exact allowlisted model IDs were retained. No OpenRouter request, credential replacement or consent decision was issued during visual review. Existing focused Builder tests qualify protected storage, consent and transport boundaries. The representative Permission Center dialog opened and closed normally; no permission preference was changed.

Three themes, EN/PT-BR, a narrow native window, keyboard focus/disclosure and reduced-motion media passed. The search input reserves a measured 34 px for its icon and the root has no horizontal overflow. Final screenshots are from package-v3; earlier functional interaction evidence from package-v2 has identical backend behavior, with only the final search input class/CSS refined afterward.

87/87 focused tests across 7 files; 155 product lint files with zero diagnostics; packages/Electron/renderer typecheck, isolated build and packaging passed. The existing Vite large-chunk warning remains. Native executable resource verification found seven icon frames and retained other resources. All 498 EV14 hashes and the 50 preexisting untracked EV14 files remain preserved.

## Assets

The approved canonical Nodus mark has the same SHA-256 as baseline. Only the surrounding app-icon viewport and sidebar sizing changed; contour, fold, crossing, negative space and embedded material remain unchanged. PNG exports at 16/24/32/48/64/128/256/512/1024 and both ICO variants derive from the approved SVG with uniform scaling. No personal avatar was added to production.

Official unmodified Google logos were obtained from the Google-hosted assets referenced by [Drive](https://workspace.google.com/products/drive/), [Calendar](https://workspace.google.com/products/calendar/) and [Gmail](https://workspace.google.com/products/gmail/) product pages. Their exact URLs and hashes are in GOOGLE_ASSET_PROVENANCE.json; service branding does not imply connectivity.

## Real limitations retained

- GitHub still requires an active protected official CLI session. Fresh browser/MFA login remains outside this qualification.
- Google Drive, Calendar, Gmail and live web search connectors remain unimplemented. Browser sign-in does not enable those services.
- The inspected repository returned no README and no open issues/PRs; no objects were invented. Populated optional data and adverse auth/network/rate-limit paths remain covered by focused tests.
- The fixture's local SHA/branch is absent from the remote, so sync comparison stays UNKNOWN; full explanation is available in local Git details.
- Builder credential save/remove and live model inference were not exercised with a real credential during this polish pass; the isolated profile stayed unconfigured.
- Windows package/resource and icon raster previews were verified; the physical OS taskbar cache and macOS installation were not visually qualified.

## Comparative evidence

Local-only gallery: connections-polish/gallery.html. It includes baseline/final GitHub, Connections, Builder and app-icon views, all themes, EN, narrow window, commit detail, requirements and the representative modal. The completed baseline GitHub capture is from the immediately preceding qualified connector package; a separate fresh baseline loading capture is retained as additional evidence. Actual screenshots contain account/avatar/private context, so no screenshot, profile database, raw UI trace or private repository listing is committed.

## Status

| Field | Result |
| --- | --- |
| STATUS | PASS |
| BASELINE_COMMIT | c6b82c23b806dc77e619a3c6d3d42c7242685a92 |
| BRANCH | codex/nodus-brand-integration |
| FINAL_COMMIT | Containing commit; exact hash in local PUBLICATION.json after push |
| PUSH_RESULT | Recorded separately after publication |
| GITHUB_POLISH | PASS_REAL_ACCOUNT_REPOSITORIES_BRANCHES_COMMITS_SOURCE |
| CONNECTIONS_POLISH | PASS_HONEST_UNIMPLEMENTED_SERVICES |
| BUILDER_SETTINGS_POLISH | PASS_PROTECTED_CREDENTIAL_AND_CONSENT_BOUNDARIES_PRESERVED |
| APP_ICON_POLISH | PASS_PRESENTATION_ONLY_CANONICAL_MARK_UNCHANGED |
| TESTS | PASS_87_OF_87 |
| TYPECHECK | PASS_PACKAGES_ELECTRON_RENDERER |
| LINT | PASS_155_FILES_ZERO_DIAGNOSTICS |
| BUILD | PASS_ISOLATED_BUILD_AND_PACKAGE_V3 |
| SECRET_SCAN | PASS_CHANGED_TEXT_AND_EVIDENCE_ZERO_HIGH_CONFIDENCE_SECRETS_ZERO_REPLACEMENT_CHARACTERS |
| HEADED_UI_VALIDATION | PASS_REAL_PACKAGED_ELECTRON |
| THEMES | Pure Light / Graphite / True Black |
| LANGUAGES | EN / PT-BR |
| NARROW_VIEWPORT | PASS_NATIVE_960_REQUESTED_962_ACTUAL_NO_ROOT_HORIZONTAL_OVERFLOW |
| KEYBOARD_FOCUS | PASS_VISIBLE_FOCUS_AND_COMMIT_DISCLOSURE |
| REDUCED_MOTION | PASS_MEDIA_AND_SCOPED_CONTROLS; not a full accessibility certification |
| LIVE_GITHUB | Actual account revalidated; 30 accessible repos, 7 branches, 10 recent commits; c6b82c23 inspected and captured explicitly |
| SOURCE_BOUNDARY | PASS_UNTRUSTED_DATA_SELECTED_FALSE_PRESERVED_AFTER_RESTART |
| MOCKED_CONNECTED_STATE_IN_PRODUCTION | NO |
| GOOGLE_CONNECTORS_IMPLEMENTED | NO |
| BUILDER_REMOTE_REQUESTS_DURING_UI_REVIEW | NONE |
| ISSUES_FIXED | 9 |
| OPEN_BLOCKING_FINDINGS | 0 |
| EV14_FREEZE | PRESERVED_498_HASHES_ZERO_MISMATCHES |
| EV14_STATUS | BLOCKED_BY_BENCHMARK_ENVIRONMENT |
| EV16_STATUS | NOT_STARTED |
| PERSONAL_SCREENSHOTS_PUBLISHED | NO |
