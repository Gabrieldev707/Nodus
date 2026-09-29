# EV12 Native Certification Recovery Implementation Plan

> **For agentic workers:** Execute this plan inline and preserve every failing and successful native run. Do not dispatch work that mutates the shared checkout.

**Goal:** Identify and, if possible, correct the root cause of the intermittent Electron startup failure, then run only the native evidence required to classify EV12 as PASS or FAIL / PENDING CERTIFICATION.

**Architecture:** Keep product diagnosis, host diagnosis, and certification as separate stages. First isolate Electron from Nodus with a minimal app and process/DLL evidence; only change product code after a causal product regression is proven. Run the existing EV12 fixture against temporary data, then regenerate the formal report and integrity manifest from preserved artifacts.

**Tech Stack:** Electron 44.2.0, Node.js, pnpm, Playwright Electron, Vitest, Process Monitor, PowerShell, SQLite.

**Spec:** `C:/Users/gabriel/.codex/attachments/95d5169d-9ed3-44f4-9920-4067c84a825b/pasted-text.txt`

## Global Constraints

- Preserve EV1–EV3 PASS, EV4 FAIL / PENDING CERTIFICATION, EV4-PERF-001 OPEN, EV4-SEQUENCE-WAIVER-001 ACTIVE, EV5–EV11 PASS, and POST-EV11 DESIGN CORRECTION PASS.
- Preserve EV3 `19.62 fps = UNPROVEN`, EV4 `6.38/51.21 = INVALID`, and original Gate10 `PARTIAL`.
- Do not use permanent GPU-disabling flags to certify the product.
- Do not install runtimes or drivers without a named causal dependency and explicit authorization.
- Do not delete or reclassify the three original failed native attempts.
- Do not touch EV4 and do not start EV13 or EV14.
- Do not commit the accumulated dirty EV4–EV12 checkout without separate authorization.

---

### Task 1: Reconstruct the startup baseline

**Files:**
- Read: `docs/evidence/ev1/smoke-2026-09-13T17-22-20.494Z/roundtrip.json`
- Read: `docs/evidence/ev12/`
- Read: `apps/desktop/package.json`
- Read: `pnpm-lock.yaml`

- [x] Decode decimal `-1073741515` as NTSTATUS `0xC0000135`, mapped by Windows to Win32 126.
- [x] Compare the last known-good smoke with the failing EV12 smoke.
- [x] Verify Electron 44.2.0 distribution parity against the cached official ZIP: 73/73 payload files matched.
- [x] Reproduce the failure in Nodus and in a minimal Electron app with clean/inherited environments and project/temp working directories.
- [x] Record the causal result: EV12 product code is excluded from the failing path with high confidence.

### Task 2: Resolve the missing-module hypothesis without false positives

**Files:**
- Modify: `apps/desktop/scripts/sanitize-ev12-procmon.mjs`
- Create: `apps/desktop/scripts/sanitize-ev12-procmon.test.mjs`
- Preserve: `docs/evidence/ev12/native-certification-recovery/procmon-*/trace.pml`
- Create: `docs/evidence/ev12/native-certification-recovery/procmon-*/sanitized.json`

- [ ] Write a failing CLI test proving that DLL probes later satisfied by a successful `Load Image` are not classified as unresolved.
- [ ] Run `node --test apps/desktop/scripts/sanitize-ev12-procmon.test.mjs` and confirm the expected RED result.
- [ ] Stream the CSV instead of loading the full trace into memory; retain only Electron process, image-load, exit, and failed executable/DLL lookup events.
- [ ] Report both all missing probes and unresolved DLL candidates per Electron PID.
- [ ] Run the focused test and ESLint to GREEN.
- [ ] Sanitize the captured PML export and inspect candidate timing against GPU subprocess exit.

### Task 3: Test startup reliability after the host state change

**Files:**
- Use: `apps/desktop/scripts/diagnose-ev12-native-startup.mjs`
- Create: `docs/evidence/ev12/native-certification-recovery/diagnostic-*/result.json`

- [ ] Run three normal minimal-Electron launches without Process Monitor.
- [ ] Run three normal Nodus launches without Process Monitor and without GPU workaround flags.
- [ ] Record `DESKTOP_READY`, GPU exit, exit code, time, environment class, cwd, and userData isolation for every run.
- [ ] If failures recur, compare their Procmon/Windows evidence with the successful baseline and identify the exact unresolved module or stop with the proved blocker.
- [ ] If all launches pass, classify the earlier startup failure as intermittent and continue only with a normal product configuration.

### Task 4: Apply only a causally justified correction

**Files:**
- Modify only files named by the confirmed cause.
- Test the smallest observable contract adjacent to that cause.

- [ ] For a product bug, write and observe a failing regression test before changing production code.
- [ ] For an environmental issue, record the named component and before/after state before making any authorized environmental change.
- [ ] Make one minimal correction; do not alter GPU policy or performance thresholds.
- [ ] Run affected unit/integration tests, typecheck, lint, build, and a normal Electron smoke.
- [ ] If no correction is necessary because the environment recovered, record `FIX: NONE` and do not invent a product change.

### Task 5: Complete EV12 native functional certification

**Files:**
- Use: `apps/desktop/scripts/acceptance-ev12.mjs`
- Preserve: `docs/evidence/ev12/native-certification-recovery/acceptance-*`

- [ ] Run the normal native EV12 fixture with a fresh temporary userData/data path.
- [ ] Observe Permission Center pending, Allow, Deny, ASK, requesting entity, persistence, Activity, and notification/deep-link behavior.
- [ ] Observe unclean-shutdown recovery, recovered workspace, interrupted-run reconciliation, no fake live-process revival, and recovery UX.
- [ ] Observe export summary, secret exclusion, import restoration, corrupt-import error, and path safety.
- [ ] Capture Graphite, Pure Light, True Black, normal width, and required narrow width.
- [ ] Preserve every failed and successful run; do not cherry-pick.

### Task 6: Complete native performance and UX re-audit

**Files:**
- Use: `apps/desktop/scripts/benchmark-ev12.mjs`
- Use: `apps/desktop/scripts/benchmark-ev9.mjs`
- Create: `docs/evidence/ev12/native-certification-recovery/performance-*`
- Create: `docs/evidence/ev12/native-certification-recovery/ux-audit-*`

- [ ] Measure Permission Center, pending permission UI, recovery/startup, export UI, import UI, Canvas after import, and Activity after recovery with unchanged thresholds.
- [ ] Re-run EV9 log performance and retain the `500 ms` threshold.
- [ ] Inspect only UX items previously pending for native observation.
- [ ] Classify the UX re-audit as PASS or FAIL, never PARTIAL for EV12 closure.

### Task 7: Regression, integrity, and formal gate classification

**Files:**
- Modify: `docs/evolution/EV_GATE12_REPORT.md`
- Regenerate: `docs/evolution/EV_GATE12_INTEGRITY.json`
- Modify: `IMPLEMENTATION_LEDGER.md`

- [ ] Run focused affected tests, `pnpm typecheck`, `pnpm lint`, `pnpm test -- --maxWorkers=1`, UTF-8 verification, and `pnpm build`.
- [ ] Run only the critical native regressions required by EV12, including EV9 log performance.
- [ ] Add the required `EV12 NATIVE CERTIFICATION RECOVERY` report fields with exact evidence paths.
- [ ] Regenerate and validate integrity/parity.
- [ ] Mark EV12 PASS only if all ten pass-contract clauses are evidenced; otherwise retain `FAIL / PENDING CERTIFICATION` with the proved blocker.
- [ ] Confirm `EV13 STARTED: NO` and `EV14 STARTED: NO`, then stop.
