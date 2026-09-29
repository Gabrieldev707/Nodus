# EV12 Native Runtime Stability Qualification Rerun Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Run one governed EV12 native-runtime qualification with the repaired minimal Electron fixture and produce an additive A-E classification without running performance work.

**Architecture:** Test-only fixture authority and run-validity logic gate a strict state machine. The runner freezes one identity, writes each native attempt durably under `qualification-rerun/`, stops immediately on an invalid or failing attempt, and enters the Nodus matrix only after five valid minimal passes.

**Tech Stack:** Node.js ESM/CommonJS, `node:test`, Electron 44.2.0, Playwright-over-CDP harness, PowerShell host/process inspection.

**Spec:** `C:/Users/gabriel/.codex/attachments/7e4da03f-7492-4679-906b-1515e5284632/pasted-text.txt`

## Global Constraints

- EV12 remains `FAIL / PENDING CERTIFICATION`; EV13 and EV14 remain `NOT STARTED`.
- No production, performance, Revision 1, threshold, GPU-policy, launcher, dependency, PATH, Windows, or Electron changes.
- Preserve the previous non-authoritative five-run matrix and its original EBUSY cleanup outcomes.
- No retry, replacement sample, or native probe after a normative STOP.
- No commit, push, deploy, or performance execution.

## Review Focus

- A launched process without the fixture-owned main marker must be `INVALID`, never runtime `FAIL`.
- A valid runtime failure must stop further native launches immediately and classify B or C at the proven boundary.
- A five-pass minimal matrix is the only condition that may authorize Nodus.
- Every normalized run must bind expected executable/runtime/fixture/build identities from the freeze.
- Evidence/report writes after the matrix must not be mistaken for execution-identity drift.

---

### Task 1: Fixture authority and mandatory entrypoint proof

**Files:**
- Modify: `apps/desktop/fixtures/ev12-minimal-electron/main.cjs`
- Modify: `apps/desktop/scripts/ev12-native-runtime-stability.mjs`
- Modify: `apps/desktop/scripts/ev12-native-runtime-stability.test.mjs`

**Interfaces:**
- Produces: `proveMinimalFixtureAuthority(root)` and `mainCjsExecutionProven`.
- Consumes: the actual fixture `package.json`, `main.cjs`, `index.html`, and captured Electron stdout.

- [ ] Add a behavioral regression that executes the real fixture entrypoint with a fake Electron boundary and observes its deterministic main marker.
- [ ] Add authority and invalid-run tests; run them and observe RED.
- [ ] Emit the main marker at entrypoint start and implement authority/log proof.
- [ ] Re-run the focused tests and require GREEN.

### Task 2: Immediate STOP and exact matrix rules

**Files:**
- Modify: `apps/desktop/scripts/ev12-native-runtime-stability-policy.mjs`
- Modify: `apps/desktop/scripts/ev12-native-runtime-stability-policy.test.mjs`
- Modify: `apps/desktop/scripts/ev12-native-runtime-stability.mjs`
- Modify: `apps/desktop/scripts/ev12-native-runtime-stability.test.mjs`

**Interfaces:**
- Produces: state transitions that set `normativeStop` after the first invalid/failing run.
- Consumes: classified runs with `status` equal to `PASS`, `FAIL`, or `INVALID`.

- [ ] Add tests proving no second launch after an invalid or valid failing attempt; observe RED.
- [ ] Implement the minimum STOP transition and partial-matrix B/C/E finalization.
- [ ] Re-run policy and runner tests and require GREEN.

### Task 3: Identity-bound evidence and rerun destination

**Files:**
- Modify: `apps/desktop/scripts/ev12-native-runtime-stability.mjs`
- Modify: `apps/desktop/scripts/ev12-native-runtime-stability.test.mjs`

**Interfaces:**
- Produces: per-run expected executable/runtime/fixture/build identities and additive rerun artifacts.
- Consumes: `freezeQualificationIdentity(root)`.

- [ ] Add a test for mandatory expected-identity fields and the `qualification-rerun/` default; observe RED.
- [ ] Pass the frozen identity into normalization and pre-create all evidence destinations.
- [ ] Re-run focused tests and require GREEN.

### Task 4: Authority, preflight, and identity freeze

**Files:**
- Create/populate: `docs/evidence/ev12/native-runtime-stability/qualification-rerun/`

**Interfaces:**
- Produces: fixture-authority, automated-preflight, static-inspection, and frozen-identity records.
- Consumes: the corrected harness and repository validation commands.

- [ ] Prove fixture structure, package entrypoint, marker design, and regression; STOP if any fail.
- [ ] Run fixture/runtime/policy/harness/Path Safety/validator/typecheck/lint/build gates; STOP if any fail.
- [ ] Pre-create run destinations, freeze exact identities, and verify production/Revision 1/thresholds unchanged.

### Task 5: One native qualification and additive decision

**Files:**
- Populate: `docs/evidence/ev12/native-runtime-stability/qualification-rerun/runs/`
- Append: `docs/evolution/EV12_NATIVE_RUNTIME_STABILITY.md`

**Interfaces:**
- Produces: one A-E result, STOP-policy record, cleanup record, and next allowed action.
- Consumes: the frozen identity and passed preflight.

- [ ] Execute minimal controls sequentially; stop immediately on INVALID/FAIL, otherwise require five passes.
- [ ] Only after minimal 5/5 PASS, execute Nodus controls under the same rules.
- [ ] Verify identity unchanged, preserve original cleanup outcomes, and classify exactly once.
- [ ] Run final non-native validation and append the rerun report without rewriting history.

## Execution rulings

- Ruling: use the dirty operational checkout rather than create a worktree, because native identity and the authorized build are already rooted here; cost if wrong: qualification identity would not represent the intended checkout.
- Ruling: omit commits because the governing authorization explicitly prohibits them; cost if wrong: no git-commit checkpoint exists, so durable evidence and this plan carry recovery state.
- Ruling: “stop immediately” controls when it conflicts with reaching five attempts; five is the maximum required pass cardinality, not authority to probe after a normative failure; cost if wrong: a matrix may terminate with fewer than five preserved attempts.
