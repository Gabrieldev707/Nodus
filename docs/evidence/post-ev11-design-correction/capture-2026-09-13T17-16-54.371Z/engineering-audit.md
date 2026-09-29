# Post-EV11 Engineering Audit

Date: 2026-09-13
Result: PASS

## Scope reviewed

- UTF-8 source and production-bundle audit.
- Conversation transcript derivation and provider-neutral Focus rendering.
- Centralized Inspector presentation model and responsive CSS integration.
- Canvas viewport, DOM identity, focus restoration, resize, pin, and close behavior.
- Semantic primary-header derivation and raw-path placement.
- Spatial toolbar accessible names after visual-label reduction.
- Native capture runner and clearly labeled local fixture.

## Findings

- Breakpoints live in one pure model: wide at 1300 px, medium at 1080 px, narrow at 920 px, then compact. Tests cover all modes and presentation-specific width clamps.
- The Inspector applies layout data and viewport adjustment before paint. This fixes the EV1 regression in which a delayed viewport update disconnected a virtualized node.
- Wide/medium resizing retains keyboard and pointer paths; the EV4 native regression validates resize, pin/unpin, all six node types, and narrow bounds.
- Closing a reserving Inspector restores its captured viewport. Focus restoration remains on the selected Canvas node when the node owned focus.
- Conversation parsing is deterministic and local. Only `User:` and `Assistant:` prefixes become roles; unlabelled content remains an excerpt. No synthetic message or provider response is created.
- Primary-header output ignores `workspacePath`; Environment remains the technical disclosure surface.
- The capture runner asserts rendered state, records actual workspace widths, reports page errors, and identifies the fixture as local with provider connection `NOT SIMULATED`.
- ESLint, TypeScript, production build, unit/integration tests, three-attempt Electron smoke, and the continuous EV1-EV11 native regression passed.

## Diagnostics retained

- Early post-EV11 captures that failed before reaching the UI due sandboxed Electron GPU startup are preserved as FAIL evidence. The successful final capture used normal GPU startup outside the sandbox.
- Vitest exits 0 with 298 passing tests and 3 skips, but `node-pty` helper processes can print `AttachConsole failed` diagnostics. Native PTY coverage passed in the continuous regression; this diagnostic is not promoted to a product PASS claim by itself.

No blocking correctness, security, accessibility, or regression finding remains in Phase A.
