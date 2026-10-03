# EV14-D V3 bootstrap and portability — NOT_QUALIFIED

Host `ev14-v3-host-1118ff14c3944631a3b6c327fa6b7712`; source branch `codex/ev14-full-regression-product-audit`. Historical V2 is host-bound evidence: 137 paths, 31 tracked and 106 generated. Its manifest remains exact at SHA-256 `f58803723edfbf94a43c4eec19695ac057093c82b5b231aaad5f79b0b2618ece`. V1/V2 manifests, sealed evidence and blocked series were not overwritten. No 106-artifact transfer was attempted.

## Checkout root cause

core.autocrlf=true transformed unspecified text. Exactly nine V2 identities record CRLF while their Git blobs are LF:

- `apps/desktop/scripts/acceptance-ev13-a.mjs`
- `apps/desktop/scripts/acceptance-ev13-d.mjs`
- `apps/desktop/scripts/benchmark-ev13-e.mjs`
- `apps/desktop/scripts/benchmark-window-contract.mjs`
- `apps/desktop/scripts/benchmark-window-observer.mjs`
- `apps/desktop/scripts/capture-pre-ev13-execution-connections.mjs`
- `apps/desktop/scripts/ev13-e-fixture.mjs`
- `apps/desktop/scripts/window-foreground-monitor.ps1`
- `apps/desktop/scripts/window-win32-state.ps1`

A further six V2 tracked inputs (three clock/reset TypeScript files and three protocol/matrix Markdown files) have LF V2 identities but CRLF on the initial checkout. These are distinguished from the historical nine. The explicit prospective .gitattributes rules select build sources/configs and the execution dependency closure. PowerShell source is valid with LF; parser checks passed for the collector, policy and Win32 helpers. Historical evidence-specific -text rules remain.

A controlled checkout-index regression verified **357 tracked LF paths** against canonical Git blob bytes with autocrlf=true, false and input. The rules affect selected text only. Rehydrating canonical LF changed working-tree bytes but produced no substantive source diff outside the explicit tooling/test changes. No whole-repository renormalization or binary rewrite was run. Full nine-file blob/checkout/hash/attribute data is in [line-ending-audit.json](v3/ev14-v3-host-1118ff14c3944631a3b6c327fa6b7712/line-ending-audit.json). The prospective LF lockfile hash is `9cd9f7ced6f34e2de5d24aac686c58f6affcd512c62d46c41ceabe1ff73b1c58`; the initial Windows CRLF checkout was 53fa20630abda2b0b265ec0fa0de5dd828fc0b12b6aa6e88dcdacb7ba4d16b16. Dependency resolution did not change.

## Exact bootstrap sequence (prospective; not a qualified V3)

1. Clone https://github.com/Gabrieldev707/Nodus.git and checkout codex/ev14-full-regression-product-audit; verify origin, upstream and 0/0 before work. For this uncommitted candidate, apply the reviewed .gitattributes/tooling/test diff.
2. Use Windows x64, Git 2.56.0.windows.1, Node 24.19.0 (repository requires >=24), pnpm 11.11.0 from packageManager. Place these executables on PATH for nested scripts. Do not upgrade dependencies.
3. Canonical bytes are controlled by .gitattributes, including LF PowerShell scripts. Do not recreate V2 checkout bytes or change historical manifests.
4. At repository root: `pnpm install --frozen-lockfile --store-dir .tmp/pnpm-store`. The store location is operational only. Verify pnpm-lock.yaml logical diff is empty and its canonical SHA-256 matches above.
5. Electron 44.2.0 no longer supplies an automatic install lifecycle in its locked package: run its provided binary installer, `pnpm --filter @nodus/desktop exec install-electron`. It verifies package-provided checksums. Keep download cache local; never version it.
6. At root: `pnpm build`; then `node apps/desktop/scripts/ev14-d-v3-portability.mjs --line-endings .tmp/v3-eol-audit.json`. Run two builds and snapshots as described in EV14_D_V3_BUILD_REPRODUCIBILITY.md.
7. Offline checks: Node --test over apps/desktop/scripts/ev14-d-*.test.mjs; PowerShell -NoProfile -ExecutionPolicy Bypass -File apps/desktop/scripts/ev14-d-host-gate-policy.test.ps1 (no persistent execution-policy change); focused Vitest fixture/reset/clock/Frame Undo suites; pnpm typecheck; scoped ESLint; Node/PowerShell syntax; git diff --check. Create apps/desktop/.tmp for the historical fixture tests.
8. Chrome installed at its committed adapter path and real visible hardware renderer are D02 prerequisites. Electron and native Win32 window observers are EV4 prerequisites. No CPU eligibility sampling is part of this bootstrap.
9. The single authorized D02 attempt on this host is already BLOCKED and sealed. **Do not rerun it or EV4 under this authorization.** The new-host phase receipt is exclusive and rejects duplicate attempts for the same HOST_ID. Human authorization and a coherent fix are required for any future qualification campaign.
10. Manifest verification command, if a genuinely qualified future V3 exists: `node apps/desktop/scripts/ev14-d-v3-portability.mjs --verify docs/evidence/ev14/EV14_D_TOOLING_MANIFEST_V3.json`. No such manifest exists at this checkpoint.

V3_PORTABILITY_MODEL=NOT_QUALIFIED (no V3 issued). The build procedure is reproducible on this host; cross-host and clean-clone identity are UNPROVEN. FRESH_CLONE_PORTABILITY_CHECK=NOT_EXECUTED: its precondition of a qualified/prepared V3 failed. The active worktree was not disturbed by a separate clone.

## 2026-10-03 readiness continuation — latest qualified V3 checkpoint

The preceding blocked new-host checkpoint is preserved as history. [Readiness qualification and bootstrap](EV14_D_V3_READINESS_QUALIFICATION.md) is the current authority: one newly authorized D02100/200 two-path NON_ACCEPTANCE sanity and one EV4 24/48 sanity qualified, with durable seals and completed cleanup. The D02 tooling-only condition gate reuses the unchanged EV4 oracle. Original101/101 build equality is preserved, and a different-path isolated bootstrap reproduced all160 V3 manifest paths. V3 is FROZEN at SHA-256 `6eb504c9a23467c85d889f1fc5c3d6c4a0b8193d1fdaecb3f8d886bd5e8bbd6b`, portability model HOST_BOUND_BUT_REPRODUCIBLE. Offline/immutability audits pass with0Critical/0Important in tooling scope. EV14-D remains OPEN pending separate formal authorization; formal host/PERF-01/EV4 and later phases remain NOT_EXECUTED.
