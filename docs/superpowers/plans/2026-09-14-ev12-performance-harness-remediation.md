# EV12 Performance Harness Remediation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build and validate the canonical EV12 native performance and path-safety certification tooling without changing production behavior.

**Architecture:** Keep all normative constants, classification, and evidence validation in a pure contract module; generate one deterministic, hash-locked canonical fixture; use scenario adapters to drive the real Electron UI with fresh temporary state; and keep path-safety acceptance independent from the classificatory performance run. Tests exercise pure semantics and negative validity cases before either native runner can produce classificatory evidence.

**Tech Stack:** Node.js ESM, `node:test`, `node:sqlite`, Electron 44, Playwright CDP, existing Nodus Core/services and native launch contracts.

**Spec:** `docs/evolution/EV12_PERFORMANCE_PROTOCOL_ADDENDUM.md`

## Global Constraints

- Tooling, fixtures, tests, collectors, and evidence only; do not modify production files.
- Product-default real GPU; no wrapper or GPU workaround.
- Exactly one warmup and five valid samples per metric; retain every attempt.
- One valid threshold miss makes its metric FAIL; never replace it.
- Stop on the user-defined STOP conditions; never start EV13 or EV14.
- Do not commit, push, deploy, use real-user data, or authorize an external provider.

---

### Task 1: Pure normative contract and classification

**Files:**
- Create: `apps/desktop/scripts/ev12-performance-contract.test.mjs`
- Create: `apps/desktop/scripts/ev12-performance-contract.mjs`

**Interfaces:**
- Produces: `EV12_PERFORMANCE_CONTRACT`, `aggregateSamples(values)`, `classifyMetric(samples, threshold)`, `classifyAttempt(input)`, `validateExecutionEvidence(input)`, and `assertNormalGpuLaunch(spec)`.

- [ ] Write tests asserting the exact ID, thresholds, four scenarios, output root, one warmup/five-valid rule, descriptive aggregates, slow-valid preservation, one-miss FAIL, and every negative `HARNESS INVALID` case.
- [ ] Run `node --test apps/desktop/scripts/ev12-performance-contract.test.mjs` and confirm RED because the contract module does not exist.
- [ ] Implement only the pure constants and validators required by those tests.
- [ ] Re-run the focused test and require all assertions PASS.

### Task 2: Deterministic canonical fixture

**Files:**
- Create: `apps/desktop/scripts/ev12-performance-fixture.test.mjs`
- Create: `apps/desktop/scripts/ev12-performance-fixture.mjs`
- Create: `apps/desktop/fixtures/ev12-performance-v1.json`

**Interfaces:**
- Produces: `EV12_FIXTURE_VERSION`, `buildCanonicalFixture()`, `canonicalFixtureBytes()`, `canonicalFixtureSha256()`, `validateCanonicalFixture(fixture)`, and `seedCanonicalDatabase(options)`.

- [ ] Write tests for exact counts, deterministic IDs/content/ownership/topology, referential integrity, deterministic bytes/hash, clean/recovery variants, and tamper/hash failures.
- [ ] Run the fixture test and confirm RED because the module/artifact does not exist.
- [ ] Implement the fixed generator and database seeder, materialize the JSON artifact, and freeze its SHA-256 in its manifest.
- [ ] Re-run the fixture tests and require PASS, including an independently read artifact hash.

### Task 3: Scenario engine and evidence ledger

**Files:**
- Create: `apps/desktop/scripts/ev12-performance-runner.test.mjs`
- Create: `apps/desktop/scripts/ev12-performance-runner.mjs`

**Interfaces:**
- Consumes: contract and fixture APIs from Tasks 1–2.
- Produces: `runScenarioSeries(adapter, options)`, append-only attempt serialization, per-metric samples/aggregates, recovery-delta computation, and integral classification.

- [ ] Write injected-adapter tests proving one warmup, exactly five valid samples, invalid-attempt preservation, no replacement of a slow valid sample, deterministic FAIL, same-clock timing markers, fresh-state callbacks, and recovery delta.
- [ ] Run the focused test and confirm RED.
- [ ] Implement the minimal scenario engine and append-only evidence writer.
- [ ] Re-run the focused tests and require PASS.

### Task 4: Native benchmark adapter

**Files:**
- Modify: `apps/desktop/scripts/benchmark-ev12.mjs`
- Test: `apps/desktop/scripts/ev12-performance-contract.test.mjs`
- Test: `apps/desktop/scripts/ev12-performance-runner.test.mjs`

**Interfaces:**
- Consumes: Tasks 1–3 plus `createEv12LaunchConfiguration()` and `launchEv12ViaCdp()`.
- Produces: normative performance bundles under `docs/evidence/ev12/native-certification-recovery/performance-*`.

- [ ] Add source-contract tests proving all four adapters expose native timing markers, normal launch configuration, complete metadata, and no forbidden status.
- [ ] Run tests and confirm RED against the old Core-only benchmark.
- [ ] Replace the old benchmark with the canonical native orchestration, retaining raw stdout/stderr, page errors, process exits, fixture hashes, hardware metadata, and every attempt.
- [ ] Re-run all harness unit tests and static GPU-policy tests.

### Task 5: Harness validity runner

**Files:**
- Create: `apps/desktop/scripts/validate-ev12-performance-harness.test.mjs`
- Create: `apps/desktop/scripts/validate-ev12-performance-harness.mjs`

**Interfaces:**
- Produces: `EV12 PERFORMANCE HARNESS VALIDITY = PASS | FAIL` and a non-classificatory validity evidence bundle.

- [ ] Write tests for valid input and fixture tamper, hash mismatch, missing sample, threshold drift, GPU workaround, and incomplete evidence.
- [ ] Confirm RED, implement the validator, and require GREEN.
- [ ] Execute only the validity runner. If its result is FAIL or any STOP condition occurs, preserve evidence and stop.

### Task 6: Native traversal/path-safety acceptance

**Files:**
- Create: `apps/desktop/scripts/acceptance-ev12-path-safety.test.mjs`
- Create: `apps/desktop/scripts/acceptance-ev12-path-safety.mjs`

**Interfaces:**
- Produces: native evidence for `../`, nested traversal, absolute Windows path, absolute Unix-like path, relevant injection/corruption, zero outside-boundary writes, zero execution, and zero unintended side effects.

- [ ] Write fixture-generation tests proving each malicious bundle is distinct and targets the required validation branch.
- [ ] Confirm RED, implement the fixture builder/native runner, and require GREEN.
- [ ] Run one native path-safety acceptance. On FAIL or STOP condition, preserve evidence and stop.

### Task 7: Classificatory benchmark and remaining EV12 closure

**Files:**
- Evidence only until benchmark/traversal PASS.
- Then update: `docs/evolution/EV_GATE12_REPORT.md`, `docs/evolution/EV_GATE12_INTEGRITY.json`, and `IMPLEMENTATION_LEDGER.md`.

**Interfaces:**
- Consumes: validity PASS and traversal PASS.
- Produces: final EV12 matrix and only `EV12 PASS` or `EV12 FAIL`.

- [ ] Run the classificatory benchmark exactly once and preserve warmups, five samples, invalid attempts, aggregates, thresholds, configuration, and global result.
- [ ] If performance and traversal PASS, run only the pending UX audit, critical regressions, EV9 at 500 ms, direct production smoke, and required parity/integrity regeneration.
- [ ] Reconcile the evidence manifest and formal documents without reclassifying historical attempts.
- [ ] Verify all mandatory requirements and stop with the permitted final EV12 classification; keep EV13/EV14 unstarted.
