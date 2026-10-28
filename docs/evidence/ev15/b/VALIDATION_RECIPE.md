# Validation recipe and archived harnesses

The adjacent .mjs.txt/.cjs.txt files archive the executed harnesses with host-specific paths replaced by placeholders. They are evidence, not automatically runnable product scripts. Preserve the original failed selector in ev15-b-native.mjs.txt. The separate auth-ready launcher scopes the button to Conversation Focus and did not rerun the 12 already-passed checks. No provider message, login or cookie read occurred.

Use installed Node and direct CLI entrypoints from repository root. Do not run pnpm install or pnpm exec shim auto-provisioning. This checkpoint used the installed toolchain. Output/build-info paths must point to a separate validation workspace; never overwrite frozen dist/dist-electron/packages assets.

```powershell
& $node node_modules/vitest/vitest.mjs run apps/desktop/electron/main/provider-surface-ipc.test.ts apps/desktop/electron/main/conversation-ipc.test.ts packages/orchestration/src/conversation-bridge-service.test.ts apps/desktop/src/canvas/node-visual-model.test.ts packages/core/src/live-conversation-bridge-roundtrip.test.ts --exclude '.tmp/**' --maxWorkers=2
& $node node_modules/typescript/bin/tsc -p apps/desktop/tsconfig.electron.json --noEmit --tsBuildInfoFile "$validation/ev15-b-electron-check.tsbuildinfo"
& $node node_modules/typescript/bin/tsc -p apps/desktop/tsconfig.renderer.json --noEmit --tsBuildInfoFile "$validation/ev15-b-renderer-check.tsbuildinfo"
& $node node_modules/eslint/bin/eslint.js apps/desktop/electron/main/index.ts apps/desktop/electron/main/provider-surface-runtime.ts apps/desktop/electron/main/provider-surface-ipc.ts apps/desktop/electron/main/provider-surface-ipc.test.ts apps/desktop/electron/shared/provider-surface-policy.ts apps/desktop/electron/preload/index.cts apps/desktop/src/env.d.ts apps/desktop/src/canvas/NodeVisualSurface.tsx apps/desktop/src/canvas/ProviderSurfaceControls.tsx --max-warnings=0
& $node node_modules/typescript/bin/tsc -p apps/desktop/tsconfig.electron.json --outDir "$validation/desktop/dist-electron" --tsBuildInfoFile "$validation/ev15-b-build-electron.tsbuildinfo"
& $node apps/desktop/node_modules/vite/bin/vite.js build apps/desktop --config apps/desktop/vite.config.ts --outDir "$validation/desktop/dist" --emptyOutDir
```

The separate desktop build directory copied the unchanged desktop package.json and linked the installed desktop node_modules. It launched using the actual Electron executable. NODUS_CANVAS_FIXTURE=1 and an isolated NODUS_DATA_PATH created a sanitized local canvas/SQLite. Git init happened only in a dedicated fixture workspace. PATH prepended the already-installed canonical Git executable for the child only. No machine-wide environment changes, CLI execution or new EV14 tooling occurred.

The storage helper executes a localStorage marker ONLY on the harness-owned localhost page inside its own validation partition. No production provider DOM, cookies or storage are read. Persistent-container success is explicitly synthetic and is not login proof.

The native window resize requested 680x780 but the screenshot had 1202px width. This is retained as incomplete narrow geometry qualification, even though action visibility passed. Authenticated provider-connected, remote long-chat, themes, offline/reset/logout/expiration and full keyboard/screen reader paths need future qualification after an architecture decision. Do not close Important findings from this recipe alone.
