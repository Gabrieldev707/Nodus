# Validation Results

Date: 2026-09-28

## Passing scoped evidence

- Focused execution/profile/lifecycle/IPC/entry/Command Palette/connection/history/icon gate: 11 files, 63 tests passed.
- Connection preview regression after visual finding: 3 files, 27 tests passed.
- Workspace typecheck: PASS across 8 packages.
- Authoritative scoped ESLint over changed TypeScript/TSX and capture harness: PASS, zero findings.
- Workspace build: PASS across 8 packages. Electron main, CommonJS preload, renderer, and CSP artifacts verified.
- Vite emitted a non-failing 747.78 kB renderer chunk warning.
- Deterministic renderer capture: PASS; 18 PNG files, 18 unique SHA-256 hashes.

## Informational global baselines

### `pnpm test`

Result: FAIL, baseline class unchanged.

- Test files: 108 passed, 22 failed, 3 skipped (133 total).
- Tests: 375 passed, 3 skipped (378 total).
- All 22 failed suites are pre-existing EV12 `.test.mjs` files written for `node:test` but collected by Vitest as `No test suite found in file`.
- Existing `node-pty` `AttachConsole failed` stderr and Git global-ignore permission warnings remained observable.

This is not a repository-wide PASS and is not attributed to this delta.

### `pnpm run lint`

Result: FAIL, 44 errors, 0 warnings.

All findings remain outside this round: pre-existing EV12 scripts and frozen historical fixture copies. The scoped changed-file lint passed.

## Boundaries

- No Electron native launch or native runtime investigation occurred.
- No real Codex/Claude CLI or provider API call occurred.
- No benchmark, EV12 reopening, EV13, EV14, reconnect, commit, push, or deploy occurred.
