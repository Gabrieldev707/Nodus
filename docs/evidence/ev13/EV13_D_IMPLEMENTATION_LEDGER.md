# EV13-D implementation ledger

Baseline: `74951a6f9bccbfd540ca76dcc439ae08a43e3378` on `codex/ev13-accessibility-performance-polish`. Scope: shared visual primitives, density, and consistency only. The Phase 0 plan and the explicit EV13-D brief are the approved design/implementation inputs. No E performance campaign or F full-product regression was authorized.

## Decisions and sequence

1. Verified the current branch/HEAD and clean tracked tree before editing. The pre-existing local ZIP remains untracked and untouched; ignored EV12 profiles and ProcMon artifacts were not inspected.
2. Inventoried the existing `appearance/tokens.css`, `primitives.css`, palette, and the actual Inspector, Usage, six Canvas nodes, navigation, Environment, Permission, Notification and Settings rules. The existing Geist/JetBrains Mono, monochrome-first palette and 4/8/12/16/20/24/28/32 px spacing vocabulary were retained.
3. Captured the offline renderer baseline before product edits. The accepted PRE-EV13 and EV13-A fixtures were composed with two additional local-only node types and deterministic Usage/Environment data. No native Electron or provider was invoked.
4. Added a small set of shared derived tokens (`section-gap`, `panel-padding`, `metadata-gap`, `menu-row-height`, `elevation-overlay`) and resolved pre-existing missing `accent`/`success`/`warning` aliases against the semantic palette. No theme-specific override or new palette was added.
5. Introduced the visible, non-color-only `StatusLabel` primitive for Canvas, Inspector, Usage and Environment. FAILED remains red; waiting/blocked/warning remain distinct; completed is neutral text with a restrained green mark. This does not alter canonical lifecycle transitions.
6. Moved Inspector geometry into disclosure while keeping status, execution and provenance accessible; harmonized the old Note execution panel's tiny labels, one-off values and nested borders. Usage kept all three tables and accounting fields but tightened hierarchy/rows and moved measurement methodology under native disclosures.
7. Strengthened the six node types with monochrome icon/header geometry, preserving their internal structures and Canvas behavior. Navigation, overlays, Environment, Permission and Notifications received small shared spacing/border/elevation changes. Pending permission IDs moved under `Request context`, remaining available before a decision.
8. Verified each behavior-changing disclosure with a failing offline-renderer assertion and then a passing assertion. The first operational-state fixture used `RUNNING`/`WAITING`, which the canonical `runtimeStatus` projector correctly maps to idle; the fixture was corrected to its true inputs `ACTIVE`/`STARTING`. A selected-tab color check also exposed an in-flight CSS transition; acceptance now waits for the transition to finish before asserting/capturing.
9. Final diff review caught raw runtime states (`ACTIVE`, `STARTING`, `STOPPING`, `CREATED`, `ORPHANED`) losing their established Canvas tone in the shared label. A six-case component test failed before the alias mapping was added and passed after it. The visible lifecycle words remain unchanged.

Ruling: work stayed on the explicitly named EV13 branch instead of creating a new worktree. A separate worktree would detach this D block from the branch/upstream the user ordered for the dedicated commit. Cost if wrong: lower isolation from local artifacts; mitigated by preflight and exact-path staging.

Ruling: token consolidation is incremental, not a full CSS rewrite. Existing module-specific silhouettes and native dialogs are retained when they express distinct function. Cost if wrong: some legacy local dimensions remain for E/F review; broad replacement would risk A/B/C contracts.

Ruling: one baseline Settings frame was captured while its entry animation was in progress. It is retained and marked unusable for before/after visual judgment in `d/manifest.json`; the after Settings frame waits for completion. Cost if wrong: Settings has no usable paired baseline image, but the final state and interaction are verified.

Ruling: the fresh-context reviewer could not start because the review tool reported its usage limit. The distinct engineering audit is therefore a documented read-only self-review, not an independent review. Cost if wrong: reduced chance of catching an author blind spot; no independent-review claim is made.

## Evidence boundary

`d/before/result.json`, `d/after/result.json`, and `d/manifest.json` classify these images as deterministic offline Chromium renderer evidence. The manifest binds 35 PNG files to SHA-256 digests, the approved baseline, fixture initializer digest and final renderer index digest. This is not native EV12 certification, real provider execution, or formal EV13-E performance measurement.
