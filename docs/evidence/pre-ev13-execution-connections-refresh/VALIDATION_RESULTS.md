# Validation Results

Date: 2026-09-28

## Passing scoped evidence

- Structured Run orchestration/Core: 4 files, 8 tests passed.
- Execution IPC/Core: 2 files, 4 tests passed.
- Run presentation/Command Palette: 2 files, 9 tests passed.
- Note/Handoff compatibility: 4 files, 6 tests passed. Existing `node-pty` `AttachConsole failed` child-process stderr remained observable while the tests passed.
- Integrated connection/service/IPC/editor gate: 7 files, 28 tests passed.
- Expanded gesture/action/history matrix: 3 files, 23 tests passed.
- `npm run typecheck`: PASS across 8 workspace packages.
- authoritative scoped ESLint over all PRE-EV13 changed source/test files and the capture harness: PASS, zero findings.
- `npm run build`: PASS across 8 workspace packages; Electron main, CommonJS preload, renderer, and CSP artifacts verified. Vite emitted a non-failing chunk-size warning for the 744.91 kB renderer chunk.
- deterministic renderer capture: PASS, 13 PNG files, zero external/provider/native operations.
- final combined focused regression gate: 16 files, 53 tests passed; existing `node-pty` `AttachConsole failed` child-process stderr remained observable and did not fail the tests.

## Global baseline results preserved

### `npm run lint`

Result: FAIL, 44 errors, 0 warnings.

All findings were outside this PRE-EV13 delta and were concentrated in pre-existing EV12 scripts and frozen historical fixture copies. They were not edited because this task prohibits EV12 reopening and historical-evidence mutation.

### `npm test`

Result: baseline-identical aggregate failure.

- Test files: 107 passed, 22 failed, 3 skipped (132 total).
- Tests: 361 passed, 3 skipped (364 total).
- All 22 failed suites were EV12 `.test.mjs` files authored for `node:test` but collected by Vitest as `No test suite found in file`.
- The EV12 node tests printed passing TAP results before Vitest reported the collector mismatch.
- Existing `node-pty` `AttachConsole failed` stderr and Git global-ignore permission warnings were preserved.

This is not a repository-wide PASS and is not attributed to the PRE-EV13 changes.

## Native and performance boundaries

- Native Electron was not launched.
- The historical native runtime stability debt remains inconclusive; no `0xC0000135` investigation or probe occurred.
- No benchmark or EV12-style performance certification was run.
- No real Codex, Claude Code, or Gemini CLI process was invoked; adapter wiring is supported by code and focused automated evidence, not live provider qualification.

## Visual evidence

See [SCREENSHOT_INDEX.md](../../../screenshots/pre-ev13-execution-connections-refresh/SCREENSHOT_INDEX.md).
