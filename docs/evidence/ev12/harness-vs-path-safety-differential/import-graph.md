# EV12 parent import graph differential

This is a static import/control-flow comparison. No Electron process was started for this analysis.

## Common effective module graph

- `ev12-performance-contract.mjs`
- `ev12-performance-fixture.mjs`
- `ev12-performance-native.mjs`
- `ev12-native-launch-config.mjs`
- `ev12-cdp-launch.mjs`
- `@nodus/core`
- `@nodus/persistence`, including `node:sqlite`
- `@nodus/terminal-runtime`, including the static `node-pty` import
- `playwright`
- Node filesystem, path, OS, crypto, performance, URL, and child-process primitives reached directly or transitively

Harness Validity imports `ev12-performance-native.mjs`, which statically imports `@nodus/core` and `ev12-cdp-launch.mjs`. Therefore SQLite/Core, `node-pty`, Playwright, and the Electron launch helper are present in both parent import graphs. Presence in the module graph does not mean the launch helper or Core application was executed.

## Only Harness Validity

- `validate-ev12-performance-harness.mjs`
- Identity-manifest traversal and SHA-256 aggregation
- `git rev-parse HEAD` and `git status --short` via awaited `execFile`
- Awaited PowerShell GPU/display metadata queries
- Pure construction and validation of a nonexecuted Electron launch spec

## Only Path Safety

- `acceptance-ev12-path-safety.mjs`
- Direct `node:sqlite` import for post-run side-effect inspection; `node:sqlite` is nevertheless already transitive through `@nodus/persistence` on both sides
- Core application instantiation, canonical SQLite seeding, clean recovery-state close, and bundle serialization before Electron spawn
- Malicious fixture-case construction
- Actual call to `launchEv12ViaCdp`, which invokes `child_process.spawn`

## Native binding interpretation

- `node-pty`: COMMON in the static transitive graph through `@nodus/core` → `@nodus/terminal-runtime` → `process-manager.ts`.
- SQLite: COMMON transitively through `@nodus/core` → `@nodus/persistence`; B additionally imports `DatabaseSync` directly.
- Electron/Playwright helper: COMMON as imported code, but EXECUTED only by B.
- No evidence shows that a parent import caused the Electron GPU child to fail. The GPU/DLL causal root remains `UNPROVEN`.
