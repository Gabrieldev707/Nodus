# Validation execution recipe

The adjacent archived *.mjs.txt files preserve executed native harnesses with personal paths replaced by placeholders. They are records, not scripts to run without adapting repository, fresh validation profile and build paths. Failed attempts remain summarized in ATTEMPTS.json; composed result lanes explain which passed checks were retained.

Use direct installed Node CLI entrypoints, not pnpm exec auto-install. Relevant automated scope:

```powershell
& $node node_modules/vitest/vitest.mjs run apps/desktop/electron/main/provider-surface-ipc.test.ts apps/desktop/electron/main/conversation-ipc.test.ts packages/orchestration/src/conversation-bridge-service.test.ts apps/desktop/src/canvas/node-visual-model.test.ts apps/desktop/electron/main/browser-ipc.test.ts apps/desktop/electron/main/browser-security.test.ts packages/domain/src/browser-policy.test.ts packages/orchestration/src/browser-service.test.ts packages/core/src/gate8-browser-roundtrip.test.ts packages/core/src/ev5-node-visual.test.ts --exclude '.tmp/**' --maxWorkers=2
```

Electron/renderer tsc configs were checked with --noEmit and separate --tsBuildInfoFile. Nine changed TS/CTS/TSX files were linted with --max-warnings=0. New Electron and renderer builds used separate --outDir paths as documented in ../b/VALIDATION_RECIPE.md; no frozen output was overwritten. Final NodeVisualSurface changes received repeated renderer typecheck/lint/build and targeted native checks.

The native app used NODUS_CANVAS_FIXTURE=1 with isolated SQLite and a fresh OS AppData profile. shell.openExternal was actual for all three approved public homepages; Chrome target URLs were observed, without provider DOM/history extraction. A temporary shell method rejection tested only OS launch failure; restored immediately. No global browser preference, network setting or machine-wide environment was changed. External login/remote message flows belong to the normal browser/provider and were not part of this approved Nodus acceptance.

Generic Browser negatives only target the harness-owned localhost fixture. No remote provider page was passed to Read page. Notification/popup/download/redirect denial, own socket failure, trusted IPC, ephemeral close/reopen and no privileged window.nodus were tested. Clipboard reads followed an explicit write of the sanitized fixture, comparing content with Windows LF/CRLF conversion documented.

The final synchronization lane checks Focus provider/source changes reflected immediately on Canvas, unselected node summary, restart/reopen local state and the external action. Close Inspector/Fit Canvas are ordinary supported navigation controls used to reveal a target in a restored viewport; no forced clicks or hidden provider access. The existing general narrow Settings/navigation interception is retained as an EV15-F review target.
