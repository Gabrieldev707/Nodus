# EV12 Narrow Lint Repair and Qualification Resume Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Repair only the six known scoped `no-undef` errors, rerun the complete preflight, and conditionally resume the existing one-canary plus 5+5 native qualification.

**Architecture:** Use the repository's narrow file-level ESLint global declarations for symbols that execute in browser or Node global contexts, without changing runtime behavior. Treat the complete preflight as the native authorization gate; on PASS, record the pre-canary identity and invoke the already-tested final qualification orchestrator in a new additive evidence subdirectory.

**Tech Stack:** ESLint 10, Node.js ESM and `node:test`, TypeScript, Electron 44.2.0, Playwright CDP, PowerShell process inspection.

**Spec:** `C:/Users/gabriel/.codex/attachments/ef8ccd24-6fef-4c2f-b9ca-cb72f100a434/pasted-text.txt`

## Global Constraints

- Only the six known `no-undef` errors may be repaired.
- No production, runtime semantic, benchmark, Revision 1, threshold, GPU, product launcher, dependency, DLL, PATH, Windows, Electron, EV13, or EV14 change.
- Any new unrelated blocker means State E and STOP; no autonomous repair loop.
- Exactly one non-classificatory canary; matrix maximum five minimal then five Nodus; no retries, replacements, or post-STOP probes.
- Preserve earlier evidence and write this resumed attempt under a new additive child directory.
- No commit, push, or deploy.

## Review Focus

- File-level declarations must name only the six known symbols and must not disable `no-undef`.
- Browser globals in `page.evaluate` must remain renderer-resolved; no Node substitute may change behavior.
- The pre-canary identity must match the identity consumed by the canary and post-canary matrix freeze.
- Failed preflight or canary must authorize zero subsequent native launches.
- Evidence from the earlier stopped attempt must not be overwritten.

---

### Task 1: Classify and repair the six lint errors

**Files:**
- Modify: `apps/desktop/scripts/ev12-canonical-harness-recovery.mjs`
- Modify: `apps/desktop/scripts/ev12-canonical-harness-recovery.test.mjs`
- Modify: `apps/desktop/scripts/ev12-cdp-launch.test.mjs`
- Create: additive lint-classification evidence in the resumed evidence directory

**Interfaces:**
- Produces: the same runtime/test behavior with explicit ESLint knowledge of valid execution-context globals.
- Consumes: the repository convention `/* global ... */` already used by browser-evaluated scripts.

- [ ] Record each file, line, symbol, execution context, expected runtime, validity, and minimum correction.
- [ ] Use the already reproduced six-error scoped lint run as RED.
- [ ] Add only narrow file-level global declarations for `document`, `window`, `URL`, and `queueMicrotask` in their exact files.
- [ ] Rerun the authoritative scoped lint and require zero errors/warnings.

### Task 2: Complete frozen automated preflight

**Files:**
- Create: additive automated-preflight evidence

**Interfaces:**
- Produces: `automatedGatesPass` and authorization for zero or one canary.
- Consumes: repaired certification files from Task 1.

- [ ] Run all 20 scoped EV12 test files.
- [ ] Run desktop typecheck.
- [ ] Rerun authoritative scoped lint.
- [ ] Run desktop build and artifact verification.
- [ ] On any failure, record State E and STOP with zero native executions.

### Task 3: Freeze and execute the conditional native sequence

**Files:**
- Populate: a new child directory below `docs/evidence/ev12/native-runtime-stability/exit-observability-final-qualification/`

**Interfaces:**
- Produces: pre-canary identity, canary result, conditional minimal/Nodus matrices, exact A-E result.
- Consumes: successful Task 2 preflight and existing `runExitObservabilityFinalQualification()` STOP policy.

- [ ] Confirm zero scoped Electron processes and prepare all destinations.
- [ ] Capture the exact post-build pre-canary identity; require unchanged production, Revision 1, thresholds, and product-default GPU policy.
- [ ] Execute exactly one minimal canary through the existing orchestrator.
- [ ] Let the executable policy run at most five minimal and then five Nodus attempts, stopping at the first non-PASS.
- [ ] Confirm final identity/cleanup and zero scoped residual Electron processes without another native probe.

### Task 4: Additive adjudication and report

**Files:**
- Append: `docs/evolution/EV12_NATIVE_RUNTIME_STABILITY.md`
- Populate: resumed evidence child directory

**Interfaces:**
- Produces: durable final A-E classification and exact next allowed action.
- Consumes: Task 2 and Task 3 artifacts without reclassifying historical evidence.

- [ ] Record lint repair, preflight, identity, canary, matrices, STOP, cleanup, protocol status, and final classification.
- [ ] Preserve prior attempts and raw invalidated State A.
- [ ] Run non-native evidence assertions and final scoped verification.

## Execution rulings

- Ruling: work in the current operational checkout instead of a new worktree because its dirty product/build state is the expressly authorized qualification subject; moving only tracked HEAD would test a different product. Cost if wrong: reduced isolation, mitigated by touching only three certification files plus additive evidence.
- Ruling: use a new child evidence directory rather than overwrite the prior stopped attempt. Cost if wrong: one extra nesting level, while historical custody remains intact.
- Ruling: no commits despite the execution skill's normal commit checkpoints because the authorization explicitly prohibits commits. Cost if wrong: the evidence ledger, not Git history, carries this run.

