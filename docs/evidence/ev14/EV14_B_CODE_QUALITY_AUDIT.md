# EV14-B code quality and engineering audit

Status: **PASS in the EV14-B static/code scope**. Baseline HEAD: `6c767119f81ae324357cb00ef322d90bd81ac758`. No production source or dependency declaration changed in this block.

## Commands and disposition

| Check | Result | Evidence |
| --- | --- | --- |
| Canonical `pnpm typecheck` | PASS, eight workspace packages; inherited `tsconfig.base.json` sets `skipLibCheck: true`; no command-line override | `b/typecheck.log` (local raw log hash in `EV14_B_EVIDENCE_SUMMARY.json`) |
| Supported scoped ESLint on `apps/desktop/src`, `apps/desktop/electron`, `packages`, and `apps/desktop/scripts/ev14-*` | PASS, zero findings | `b/scoped-lint.log`; exit 0 |
| Broader ESLint on `apps packages` | FAIL, 12 findings in four unchanged EV12 scripts | `b/lint.log`; historical tooling scope, not a global lint PASS |
| `pnpm build` | PASS, eight packages; Electron main, CommonJS preload, renderer and CSP artifacts verified | `b/build.log`; retained >500 kB chunk advisory |

The four broader-lint files are `ev12-canonical-native-startup-control.mjs`, `ev12-native-readiness-oracle.mjs`, `ev12-native-readiness-oracle.test.mjs`, and `ev12-path-safety-junction.mjs` under `apps/desktop/scripts`. Their 12 findings are present in unchanged tracked files at the EV14-A baseline. EV13's [final regression](../ev13/EV13_FINAL_REGRESSION.md) registered scoped lint rather than a global green claim. EV14-B did not rewrite EV12 scripts to remove historical formatting or ESLint-environment findings.

## Engineering review

- Renderer source has no direct Node filesystem, child-process, SQLite or Drizzle imports under the searched `apps/desktop/src` TypeScript/TSX scope. Main-process IPC handlers and typed packages retain ownership of these effects.
- The PTY manager remains in `packages/terminal-runtime/src/process-manager.ts`; the Event Bus remains in `packages/events/src/event-bus.ts`, independent of React. The separate runtime store test checks that PTY/runtime ticks do not notify structural Canvas subscribers.
- Package manifests retain workspace edges and pinned external versions; no runtime dependency was added by EV14-B. `node-pty` belongs to terminal runtime, Drizzle to persistence, GraphQL/Yoga to GraphQL, and Electron to the desktop development/build boundary.
- Search of product TS/TSX for machine-specific paths found fixture examples in tests and configured platform fallback paths, not a new hardcoded user workspace path. The EV3/EV12 fixture activation flags remain guarded by packaged-app validation tests; they were not used as product success evidence.
- The broad suite and focused tests found no new code-owned Critical or Important failure. This is a bounded audit of registered EV14-B contracts, not proof of every renderer or native behavior.

## Resolved infrastructure finding

`core.autocrlf=true` had expanded the frozen `apps/desktop/fixtures/ev12-performance-v1.json` blob's 36,583 LF line endings to CRLF in this Windows checkout. Its working-tree SHA-256 was `e410545fdb530cd58eff956757fb3433e760a99bcd21ef3f13731cd6068d6ecc`; normalizing in memory reproduced the committed Git blob `bc65c35b45bf074a8447971a736747f62f9798bc` and the frozen manifest SHA-256 `9bad1b5c01d7b8cabde53fe1864cac24ab509b9fab73ca4e8afb7160b591a960`. The narrow `.gitattributes` rule pins `text eol=lf` for this file. The original blob and manifest were not revised. The seven fixture tests and all 176 supported `node:test` assertions passed after local byte restoration. The initial failures remain in local raw logs.

ENGINEERING_AUDIT: **PASS for EV14-B scope**, with the inherited broader-lint findings and Vite chunk advisory retained as nonblocking historical/tooling debt. No cosmetic refactor or dependency upgrade was made.
