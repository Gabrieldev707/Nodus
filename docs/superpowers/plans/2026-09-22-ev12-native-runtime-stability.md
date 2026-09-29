# EV12 Native Runtime Stability Gate Implementation Plan

> Scope: EV12 infrastructure qualification only. No production behavior, performance remediation, Revision 1 semantics, thresholds, GPU policy, launcher workaround, dependency repair, EV13, or EV14 changes.

**Goal:** Produce an evidence-backed native runtime stability classification from five independent minimal Electron controls and, only if permitted by the entry rule, five independent Nodus startup qualifications under one frozen execution identity.

**Architecture:** Add a test/certification-only qualification policy and runner. The policy models the authorized phases and prevents launches after a normative STOP. The runner performs preflight/static capture, freezes identities, executes each matrix without retry, writes append-only per-run evidence, applies the all-samples decision rule, and verifies that manifest-participating bytes did not change during the matrices.

**Evidence root:** `docs/evidence/ev12/native-runtime-stability/`

---

## Task 1: Reconstruct and preserve historical evidence

- Inventory every preserved EV12 `0xC0000135` / `STATUS_DLL_NOT_FOUND` execution and all intervening or later successful native executions.
- Record only fields supported by preserved artifacts; use `NOT_RECORDED` rather than inference.
- Audit every post-STOP probe and label it non-classificatory.
- Capture read-only Electron/runtime dependency and Windows event evidence. If no exact missing component is proven, record `MISSING_COMPONENT = UNPROVEN`.

## Task 2: Add the STOP-policy guard using TDD

**Files:**
- Create: `apps/desktop/scripts/ev12-native-runtime-stability-policy.mjs`
- Create: `apps/desktop/scripts/ev12-native-runtime-stability-policy.test.mjs`

- Write failing tests for the explicit five-launch minimal phase, conditional five-launch Nodus phase, no retry, and rejection of every launch after final STOP.
- Run the focused test and preserve RED output.
- Implement the minimum pure state machine and classification logic.
- Re-run and preserve GREEN output.

## Task 3: Add and test the qualification instrumentation

**Files:**
- Create: `apps/desktop/scripts/ev12-native-runtime-stability.mjs`
- Create: `apps/desktop/scripts/ev12-native-runtime-stability.test.mjs`
- Create: `apps/desktop/fixtures/ev12-minimal-electron/main.cjs`
- Create: `apps/desktop/fixtures/ev12-minimal-electron/index.html`

- Test identity construction, hard-static-failure entry logic, exact matrix cardinality, failure recognition, evidence schema, and no-retry behavior with fake launch adapters.
- Reuse the installed Electron executable, existing CDP launcher, existing Nodus composite oracle, normal product GPU policy, and independent temporary profiles.
- Record host/process/CDP/readiness/GPU/exit/cleanup/residual fields for every launch.
- Do not expose or call any performance adapter.

## Task 4: Run automated pre-freeze gates

- Run native harness tests, runtime qualification tests, STOP-policy tests, Path Safety regression, frozen validator subset, desktop typecheck, authoritative scoped lint, and build.
- Resolve only test/certification-infrastructure defects.
- Do not proceed to native execution unless all required automated gates pass.

## Task 5: Freeze the execution identity and run static inspection

- Pre-create the evidence paths and write immutable preregistration/contract inputs.
- Freeze source, production, build, Electron, Node, harness, launcher, oracle, fixture, GPU policy, Revision 1 contract, and threshold identities.
- Distinguish the last native execution identity from the new qualification execution identity and any later report aggregate.
- Run read-only dependency resolution and available Windows event-log inspection.
- If static inspection proves a hard runtime failure, classify and STOP before native launches.

## Task 6: Execute the authorized native matrices once

- Execute exactly five independent minimal Electron launches, with no internal retry.
- If the minimal matrix reproduces a qualifying runtime failure, classify host/Electron instability and STOP without entering the Nodus matrix.
- Otherwise execute exactly five independent Nodus startup launches under the same frozen identity, with no performance interaction and no internal retry.
- Verify frozen manifest-participating bytes are unchanged after the matrices.

## Task 7: Validate and report

**Files:**
- Create: `docs/evolution/EV12_NATIVE_RUNTIME_STABILITY.md`
- Populate: `docs/evidence/ev12/native-runtime-stability/`

- Apply exactly one primary state A-E from the authorization.
- Preserve the historical root cause as unproven unless exact evidence proves it.
- Report all automated gates and limitations without converting post-STOP probes into classificatory evidence.
- Keep `EV12 = FAIL / PENDING CERTIFICATION`, `EV13 = NOT STARTED`, and `EV14 = NOT STARTED` regardless of the infrastructure outcome.
- Stop after qualification; do not resume performance work.

