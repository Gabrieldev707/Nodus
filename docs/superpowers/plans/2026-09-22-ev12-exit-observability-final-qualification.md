# EV12 Exit Observability Final Qualification Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Correct and validate Electron exit observability, run exactly one non-classificatory canary, and conditionally execute a fresh 5+5 EV12 runtime qualification under one frozen identity.

**Architecture:** The certification launcher owns an exit-event observer attached immediately after spawn. Its shutdown controller requests normal window closure, awaits the child `exit` event with a bounded timeout, records exit code/signal separately, and marks forced termination without treating it as clean. A final-qualification orchestrator gates the canary and matrices, freezes only after a passing canary, and enforces STOP after the first invalid/failing execution.

**Tech Stack:** Node.js ESM, `node:test`, Electron 44.2.0, Playwright CDP, PowerShell host/process inspection.

**Spec:** `C:/Users/gabriel/.codex/attachments/40cb0409-b015-4e64-b4db-671e6dfc60b0/pasted-text.txt`

## Global Constraints

- Certification/test infrastructure only; production, Revision 1, thresholds, GPU policy, Electron, Windows, DLLs, and PATH remain unchanged.
- Exactly one non-classificatory minimal canary; any canary failure means immediate STOP and zero matrix launches.
- Freeze the authoritative identity only after canary PASS; no certification-code changes after the canary.
- Matrix maximum is five minimal plus five Nodus; first invalid/failure stops all further native launches.
- Preserve both earlier inconclusive qualifications and the invalidated raw State A.
- No performance work, commit, push, deploy, EV13, or EV14.

## Review Focus

- The observer must consume the child `exit` event, not poll `exitCode` and infer success.
- `exitCode=null`, timeout, signal-only exit, and forced termination must never become clean shutdown.
- READY followed by observed exit code 0 must preserve ordering and become clean only without forced termination.
- Failed preflight/canary/identity comparison must authorize zero subsequent launches.
- Evidence writes must not participate in or drift the frozen execution identity.

---

### Task 1: Authoritative process-exit observer

**Files:**
- Modify: `apps/desktop/scripts/ev12-cdp-launch.mjs`
- Modify: `apps/desktop/scripts/ev12-cdp-launch.test.mjs`

**Interfaces:**
- Produces: exit observer and structured shutdown result returned by `app.close()`.
- Consumes: Node `ChildProcess` exit event, Playwright page/browser close boundaries.

- [ ] Add failing behavioral tests for code 0, non-zero, null/unavailable code, timeout, and forced termination.
- [ ] Implement the event observer and graceful page-close shutdown request.
- [ ] Require observed code 0, null signal, no timeout, and no forced termination for clean shutdown.
- [ ] Run focused tests GREEN.

### Task 2: Harness lifecycle evidence propagation

**Files:**
- Modify: `apps/desktop/scripts/ev12-canonical-harness-recovery.mjs`
- Modify: `apps/desktop/scripts/ev12-canonical-harness-recovery.test.mjs`
- Modify: `apps/desktop/scripts/ev12-native-runtime-stability.mjs`
- Modify: `apps/desktop/scripts/ev12-native-runtime-stability.test.mjs`

**Interfaces:**
- Produces: `shutdownRequested`, `processExitEventObserved`, `exitCodeObserved`, `exitSignalObserved`, `forcedTermination`, `cleanShutdownProven`, and cleanup evidence.
- Consumes: structured shutdown result from Task 1.

- [ ] Add failing tests for exit-before-READY, READY→clean-exit ordering, cleanup after observed exit, null exit, timeout, and forced termination.
- [ ] Replace exit-code polling with returned event evidence and persist exact lifecycle fields.
- [ ] Normalize lifecycle fields without inference and reject incomplete evidence.
- [ ] Run focused tests GREEN.

### Task 3: Canary-first final qualification orchestrator

**Files:**
- Modify: `apps/desktop/scripts/ev12-native-runtime-stability.mjs`
- Modify: `apps/desktop/scripts/ev12-native-runtime-stability.test.mjs`

**Interfaces:**
- Produces: one canary result, post-canary frozen identity, conditional 5+5 result, planned-run STOP dispositions.
- Consumes: passed automated gates and the same `runNativeQualificationAttempt` lifecycle implementation used by matrices.

- [ ] Add failing tests proving one canary, zero matrix launches on canary failure, identity invalidation on post-canary drift, exact 1+5+5 success, and immediate matrix STOP.
- [ ] Implement the minimum orchestrator and dedicated `exit-observability-final-qualification/` evidence root.
- [ ] Run focused tests GREEN.

### Task 4: Static audit, automated preflight, and independent review

**Files:**
- Populate: `docs/evidence/ev12/native-runtime-stability/exit-observability-final-qualification/`

- [ ] Write the static audit from observed code behavior.
- [ ] Run exit-observer/runtime/fixture/STOP/harness/Path Safety/validator tests, typecheck, scoped lint, and build.
- [ ] Obtain a fresh read-only review before native execution; fix Important/Critical findings with RED→GREEN and repeat preflight.
- [ ] Confirm zero scoped Electron processes.

### Task 5: One canary and conditional authoritative matrices

**Files:**
- Populate: `docs/evidence/ev12/native-runtime-stability/exit-observability-final-qualification/`

- [ ] Execute exactly one minimal canary.
- [ ] If it is not fully valid and clean, record State E and STOP with all matrix runs not executed.
- [ ] If it passes, freeze identity and prove canary/matrix certification code unchanged.
- [ ] Execute up to five minimal runs and only after 5/5 PASS up to five Nodus runs, stopping on first invalid/failure.
- [ ] Verify identity, cleanup, and zero residual processes without another native probe.

### Task 6: Additive final reporting

**Files:**
- Append: `docs/evolution/EV12_NATIVE_RUNTIME_STABILITY.md`

- [ ] Preserve the two prior inconclusive attempts and raw invalidated State A.
- [ ] Record canary, matrices reached/not reached, STOP policy, cleanup, A-E classification, and next allowed action.
- [ ] Run final non-native evidence assertions, tests, typecheck, and lint.

## Execution rulings

- Ruling: preserve the dirty operational checkout because it defines the authorized product/build identity; cost if wrong: qualification would target a different product state.
- Ruling: omit commits because the authorization explicitly prohibits them; cost if wrong: evidence and this plan, rather than git commits, carry recovery state.
- Ruling: window closure is the existing deterministic graceful-exit path for both minimal and Nodus (`window-all-closed` → `app.quit()`); forced process termination remains cleanup only and can never prove clean shutdown; cost if wrong: the canary fails safely and the matrices do not start.
