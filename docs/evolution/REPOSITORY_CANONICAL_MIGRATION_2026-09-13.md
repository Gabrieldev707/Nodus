# Canonical Repository Migration — 2026-09-13

## Decision

The canonical Nodus repository is `C:\Dev\Nodus`. The previous tree at `C:\Users\gabriel\OneDrive\Documents\ChatGPT\Nodus` is retained as a safety copy and is no longer the source of truth.

This repository-location migration does not start EV12, alter production behavior, change a frozen requirement, or change any gate decision.

## Pre-migration state

- OneDrive contained the real Git repository at HEAD `f935c052ca9eb3e417301c039127c8c0ec172573`, local branch `codex/ev4-ev5`, and remote `git@github.com:Gabrieldev707/Nodus.git`.
- `C:\Dev\Nodus` was the operational build/test copy. Its implementation scope matched the source across 314 files with zero missing, extra or SHA-256 mismatches, but its Git metadata had no usable HEAD.
- The post-EV11 screenshot checkpoint existed only in the OneDrive tree: 152 valid PNG files, 152 manifest rows, and a dedicated capture result of PASS.
- The OneDrive object store failed `git fsck --full` with `mmap failed`. Direct object copying also failed with cloud-provider error 404 because placeholder objects could not be hydrated.

## Migration method

1. Verified the remote `main` branch resolves to the same baseline commit `f935c052ca9eb3e417301c039127c8c0ec172573`.
2. Cloned the intact remote history into a local staging tree under `C:\Dev`.
3. Recreated the local branch `codex/ev4-ev5`.
4. Copied 4,994 working-tree and evidence files, totaling 561.92 MB, from OneDrive while excluding `.git`, dependencies, coverage, and transient package caches.
5. Restored the readable source Git index over the intact cloned object database. Source and staging then reported exactly 4,176 status entries each with delta zero.
6. Backed up the displaced operational Git metadata and migration logs under `C:\Dev\Nodus-migration-backup-20260913T0125`.
7. Mirrored the validated Git metadata and overlaid the canonical working tree into `C:\Dev\Nodus` without deleting operational-only files, dependencies, builds, or evidence.

## Integrity results

- `git fsck --full`: PASS in `C:\Dev\Nodus`.
- Git root: `C:/Dev/Nodus`.
- HEAD: `f935c052ca9eb3e417301c039127c8c0ec172573`.
- Branch: `codex/ev4-ev5`.
- Remote: `origin git@github.com:Gabrieldev707/Nodus.git`.
- Implementation parity: 314/314; missing 0; extra 0; hash mismatches 0.
- Tracked working state: 76/76 entries; delta 0.
- Operational-only untracked entries preserved: 705.
- Installed dependency trees preserved: 9.
- Screenshots: 152 PNG files / 152 manifest rows; `capture-result.json` PASS.

## Validation

- `pnpm typecheck`: PASS.
- `pnpm lint`: PASS.
- First `pnpm test`: FAIL after 87 files / 286 tests passed; one EV8→EV9 restart test timed out at 5 seconds after `node-pty AttachConsole failed`, followed by SQLite `EBUSY` cleanup evidence.
- Focused unchanged reproduction: PASS, 1 file / 2 tests. The same `AttachConsole failed` diagnostic appeared without causing a test failure.
- One unchanged full-suite rerun: PASS, 88 files / 287 tests; 3 existing opt-in skips.
- `pnpm build`: PASS; Electron main, CommonJS preload, renderer and CSP artifacts verified.

No product code or validation requirement was changed to obtain these results.

## Governance continuity

- EV1–EV3: PASS, preserved.
- EV4: FAIL / PENDING CERTIFICATION; `EV4-PERF-001` OPEN; `EV4-SEQUENCE-WAIVER-001` ACTIVE.
- EV5–EV11: PASS, preserved.
- EV3 historical 19.62 fps anomaly: preserved as unexplained with causality UNPROVEN.
- EV4 6.38 / 51.21 fps values: preserved as INVALID MEASUREMENTS.
- EV14 final-code EV4 certification and integral multi-run 320/640 obligations: preserved.
- Original Gate 10: PARTIAL, preserved.
- EV12: not started.
