# Post-EV11 Design Correction Report

Date: 2026-09-13
Phase: A — Post-EV11 Design Correction

## FINDINGS BEFORE

- Appearance displayed a suspected UTF-8/encoding defect in a visible Portuguese sample and lacked an explicit automated regression audit.
- Conversation Focus inherited the compact operational node surface, so provider/configuration controls competed with the transcript and composer hierarchy.
- Inspector behavior was optimized for large widths and could compress or cover Canvas content at restricted supported widths.
- Primary chrome could elevate a raw filesystem path above project/session semantics.
- Layouts and Favorite competed visually with the primary Focus and Quick Look actions.
- Broader aesthetic redesign requests exceeded the bounded correction and belonged in EV13.

## IMPLEMENTATION

- Added a UTF-8 audit that scans the relevant renderer surfaces and built assets, rejects replacement characters/common Windows-1252 mojibake, and requires the `ação` sample.
- Split Conversation presentation by intent: compact Canvas node remains operational; Focus is content-first with transcript, natural composer, progressive capture settings, and truthful provider-neutral status.
- Added deterministic transcript derivation for explicit `User:`/`Assistant:` excerpts without synthesizing remote history or responses.
- Added a centralized adaptive Inspector model: WIDE >= 1300, MEDIUM >= 1080, NARROW >= 920, otherwise COMPACT.
- Wide/medium reserve Canvas space; narrow/compact become closable overlays. Viewport, selected-node focus, keyboard/pointer resize, pinning, and close restoration are preserved.
- Moved viewport adjustment to the pre-paint layout phase after regression testing exposed a delayed virtualized-node disconnect.
- Changed the primary header to semantic project/session context; raw workspace data remains in Environment.
- Reduced secondary toolbar competition while preserving accessible names for Layouts and Favorite.
- Added a native capture runner with actual-width assertions, page-error collection, and an explicitly labeled local conversation fixture.

## FILES CHANGED

Product and tests:

- `apps/desktop/src/App.tsx`
- `apps/desktop/src/navigation/header-model.ts`
- `apps/desktop/src/navigation/header-model.test.ts`
- `apps/desktop/src/canvas/CanvasInspector.tsx`
- `apps/desktop/src/canvas/NodeVisualSurface.tsx`
- `apps/desktop/src/canvas/inspector-presentation.ts`
- `apps/desktop/src/canvas/inspector-presentation.test.ts`
- `apps/desktop/src/canvas/node-visual-model.ts`
- `apps/desktop/src/canvas/node-visual-model.test.ts`
- `apps/desktop/src/canvas/inspector.css`
- `apps/desktop/src/canvas/canvas.css`
- `apps/desktop/src/spatial/FocusMode.tsx`
- `apps/desktop/src/spatial/SpatialNavigation.tsx`
- `apps/desktop/src/spatial/spatial.css`
- `apps/desktop/scripts/verify-utf8-ui.mjs`
- `apps/desktop/scripts/verify-utf8-ui.test.ts`
- `apps/desktop/scripts/capture-post-ev11.mjs`
- `package.json`

Planning, audit, evidence, and bounded backlog:

- `docs/superpowers/plans/2026-09-13-post-ev11-design-correction.md`
- `docs/evidence/post-ev11-design-correction/`
- `docs/evolution/EV13_VISUAL_POLISH_BACKLOG.md`
- `docs/evolution/POST_EV11_DESIGN_CORRECTION_REPORT.md`

## TESTS

- `pnpm typecheck`: PASS across 8 workspace projects.
- `pnpm lint`: PASS with zero warnings.
- `pnpm test`: PASS — 91 files passed, 3 skipped; 298 tests passed, 3 skipped.
- `pnpm build`: PASS; Electron main, CommonJS preload, renderer, and CSP artifacts verified.
- `node apps/desktop/scripts/verify-utf8-ui.mjs`: PASS — 70 source/bundle files audited; Portuguese sample preserved.
- `node apps/desktop/scripts/smoke-ev1.mjs`: PASS — 3 native Electron attempts.
- Focused post-EV11 tests: PASS for transcript derivation, header hierarchy, UTF-8 detection, and all four Inspector modes.

The full Vitest run can emit `AttachConsole failed` from transient `node-pty` console-list helpers while still exiting 0. PTY correctness was therefore also required to pass the native continuous regression; it did.

## SCREENSHOTS

Final capture: `docs/evidence/post-ev11-design-correction/capture-2026-09-13T17-16-54.371Z/`

- Conversation Canvas: `conversation-canvas-graphite.png`
- Conversation Focus empty: `conversation-focus-empty-graphite.png`
- Conversation Focus populated local fixture: `conversation-focus-populated-fixture-graphite.png`
- Inspector wide/medium/narrow/compact: `inspector-wide.png`, `inspector-medium.png`, `inspector-narrow.png`, `inspector-compact.png`
- Primary header: `primary-header-graphite.png`
- Corrected Appearance/UTF-8: `appearance-utf8-corrected-graphite.png`
- Themes: `theme-graphite.png`, `theme-pure-light.png`, `theme-true-black.png`

The capture result is PASS, records actual workspace widths for every Inspector state, contains no page errors, and marks the fixture provider connection as `NOT SIMULATED`.

## REGRESSIONS

Continuous matrix: `docs/evidence/ev11/regression-2026-09-13T17-17-29.280Z/result.json`

- EV1: PASS
- EV2: PASS
- EV3: PASS
- EV4 Inspector: PASS
- EV4 Connections: PASS
- EV5: PASS
- EV6: PASS
- EV7: PASS
- EV8: PASS
- EV9: PASS
- EV10: PASS
- EV11: PASS

This matrix covers Canvas, Conversation, Focus, Inspector, Quick Look, Command Palette, Layouts, Favorites, Notifications, PTY isolation, and Usage isolation through their native gate runners.

Two regressions were found and fixed during validation:

1. delayed Inspector viewport fitting could disconnect a virtualized node and fail EV1 identity preservation;
2. the initial medium Inspector width left no resize headroom and failed EV4 keyboard/pointer resizing.

The final continuous matrix passed after both fixes.

## KNOWN LIMITATIONS

- Conversation remains an explicit local capture surface. Remote provider history/responses are unavailable until the Conversation Bridge exposes real capabilities.
- The Vitest ConPTY helper diagnostic noted above remains environmental output; native PTY behavior is the authoritative regression evidence for this gate.
- Large renderer chunks still produce Vite's non-failing >500 kB advisory. No performance result was reclassified by this correction.
- Early failed capture attempts are preserved. They failed before UI load under sandboxed GPU startup and are not used as PASS evidence.
- No EV13 visual redesign was implemented.

Historical status is unchanged:

- EV1–EV3: PASS.
- EV3 19.62: UNPROVEN.
- EV4: FAIL / PENDING CERTIFICATION.
- EV4-PERF-001: OPEN; approved sequence waiver remains active.
- EV4 values 6.38 / 51.21: INVALID.
- EV5–EV11: PASS.
- Gate10 original result: PARTIAL; historical record is not rewritten.

## EV13 BACKLOG ITEMS

The approved, non-implemented items are recorded in `docs/evolution/EV13_VISUAL_POLISH_BACKLOG.md`: node personality, Usage redesign, shadows, radii, global spacing, icons, typography, Files/Browser Focus polish, Note editorial polish, decorative animation, and theme redesign.

EV13 status remains NOT STARTED.

## RESULT

PASS

Phase A is complete. This PASS authorizes Phase B EV-GATE12 to begin under its separate audit-first micro-loop. It does not certify EV12 and does not authorize EV13 or EV14.
