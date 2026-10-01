# EV13-C engineering audit

Baseline `a688e92dd7bf6fe467094dacb141d10cdae35f49`; branch `codex/ev13-accessibility-performance-polish`. Audited source delta: Conversation `NodeVisualSurface`, Focus composition/CSS, Files and Note `ContextInspector`, Browser `BrowserInspector`, and the deterministic acceptance harness. No schema, preload, IPC contract, PTY, Canvas store, or browser service was modified.

## Independent review and resolutions

An independent read-only reviewer inspected the uncommitted C diff. Initial findings: one Critical (secondary Conversation panels clipped by hidden overflow), two Important (all-file Files context export for one-file preview; Handoff draft lost on tab change), and two Minor (deep selected file ancestors closed; duplicate-basename Source checkbox labels). All five were fixed and the reviewer rechecked the current diff with no remaining commit blocker.

- Conversation secondary tab content now has an internal scroll path. The Handoff component stays mounted but hidden across tab changes, preserving its instruction/preview state without a second state machine. The 640×600 renderer check reaches the lower Handoff action and verifies draft continuity.
- Files resolves a single selected full-file Source and calls the existing `compileSources(projectId, [source.id])` path. That service enforces path safety, UTF-8, size limits and redaction; unrelated selected files are neither compiled nor transferred for the preview. The fixture makes the all-file export fail and still proves the exact-ID preview works.
- The selected file's ancestor directories open initially; the user can collapse/reopen them. Source controls have relative-path accessible names.

## Verification

- Focused Vitest: 25 files, 138 tests passed.
- Typecheck: 8 workspace packages passed.
- Scoped ESLint: zero findings on all changed TSX and the acceptance script.
- Build: 8 workspace packages passed; Electron main, CommonJS preload, renderer and CSP artifacts verified. The existing large-chunk advisory remains an EV13-E measurement concern, not an EV13-C failure.
- Offline deterministic renderer: 38/38 checks passed, no page errors, four surfaces × six widths, all three themes, selected states, focus exit/return, no global horizontal overflow. This does not execute the native Electron or external provider path.
- Broad suite final classification: 237 files, 215 passed and 22 EV12 collection failures, exactly the same failed-file set as the EV13-B baseline. There are no new or resolved failed files; 401 passed tests, zero failed assertions.

No Critical or Important C engineering finding remains. Performance benchmarks and real provider/native certification were not run or claimed.
