# EV12 UX Closure 001 Repair Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Preserve all requesting-context fields and usable permission actions for pending requests at widths at or below 720 px, prove the repair with real responsive product evidence, and resume only the interrupted EV12 closure phases.

**Architecture:** Add a strict test-only layout oracle and targeted Electron/CDP evidence runner around the existing Permission Center. Reproduce the current hidden-context failure, make the smallest CSS-only production change, validate normal/narrow/themed layouts, run affected automated gates, then resume the previously interrupted closure records without reopening performance or runtime investigations.

**Tech Stack:** React 19, existing CSS tokens, Node test runner, Electron 44, Playwright CDP, pnpm/TypeScript/ESLint/Vite.

**Spec:** `C:/Users/gabriel/.codex/attachments/6619ecf8-e839-4fb5-8002-813cc67bdfc3/pasted-text.txt`

## Global Constraints

- Repair only `EV12-UX-CLOSURE-001`; no unrelated production behavior or redesign.
- Preserve permission identity, provenance, scope, ALLOW/ASK/DENY semantics, persistence, Activity, and deep links.
- Preserve both performance debts and native exit-observability debt without benchmark, optimization, canary, matrix, or shutdown investigation.
- No Revision 1, threshold, EV13, EV14, commit, push, or deploy change.
- Stop on a new Critical/Important defect or failed finding decision; do not widen remediation automatically.

## Review Focus

- A narrow card with all four context fields must expose Project, Session, Node, and Run before Allow/Deny.
- Long UUIDs must wrap inside the card without horizontal destructive clipping.
- Context rows and Allow/Deny controls must not overlap.
- The normal layout must retain the same semantics and hierarchy.
- Graphite, Pure Light, and True Black must use existing tokens without theme-specific overrides.

---

### Task 1: Build a fail-closed responsive layout oracle

**Files:**
- Create: `apps/desktop/scripts/ev12-ux-closure-001-oracle.mjs`
- Create: `apps/desktop/scripts/ev12-ux-closure-001-oracle.test.mjs`

**Interfaces:**
- Produces: `assessPermissionContextLayout(observation)` returning `{ pass, failures }` for required labels, requesting entity/action, Allow/Deny visibility, overflow, clipping, and overlap.
- Consumes: literal layout observations collected from the real product DOM.

- [ ] Write tests that reject one missing label, hidden entity/action, hidden Allow/Deny, horizontal overflow, clipped context, and context/action overlap; accept one complete observation.
- [ ] Run `node --test apps/desktop/scripts/ev12-ux-closure-001-oracle.test.mjs` and observe RED because the oracle module does not exist.
- [ ] Implement the smallest deterministic oracle and rerun GREEN.

### Task 2: Reproduce the exact real-product failure

**Files:**
- Create: `apps/desktop/scripts/validate-ev12-ux-closure-001.mjs`
- Create: `docs/evidence/ev12/final-certification/ux-closure-001-repair/REPRODUCTION.json`

**Interfaces:**
- Produces: normal/narrow DOM observations, screenshots, request identity, and a fail-closed result.
- Consumes: Task 1 oracle and a synthetic local temporary project/database containing a pending request with all four context identifiers.

- [ ] Seed a clean local fixture with Project, Session, Node, and Run identifiers and no external side effect.
- [ ] Launch through the existing product-default GPU/CDP path, open the actual Permission Center, and collect normal and 720 px observations.
- [ ] Run before production repair and observe the expected FAIL specifically because Project/Session/Node/Run are not visible at 720 px.

### Task 3: Apply the minimum CSS repair

**Files:**
- Modify: `apps/desktop/src/permissions/permissions.css:31`

**Interfaces:**
- Produces: responsive metadata rows that remain visible and wrap within the card.
- Consumes: Task 2 failing observation; does not alter React or permission semantics.

- [ ] Replace only the narrow `display:none` behavior with a stacked responsive metadata layout using existing spacing/type/color tokens.
- [ ] Rerun the targeted validator and require Graphite normal plus Graphite/Pure Light/True Black narrow PASS.
- [ ] Record `ROOT_CAUSE.json`, `PRODUCTION_CHANGE.json`, normal/narrow/theme/governance validation, and the finding decision.

### Task 4: Run affected automated gates

**Files:**
- Create: `docs/evidence/ev12/final-certification/ux-closure-001-repair/REGRESSION_TESTS.json`

**Interfaces:**
- Produces: fresh Permission/governance/renderer/oracle tests, typecheck, scoped lint, and build results.
- Consumes: Tasks 1–3.

- [ ] Run the oracle test plus affected Permission Center, permission service, persistence, Activity/notification, fixture, and renderer tests.
- [ ] Run desktop typecheck, authoritative scoped lint for changed files, and desktop build.
- [ ] Stop and report FAIL if any mandatory gate fails.

### Task 5: Resume interrupted closure and determine legal state

**Files:**
- Update: `docs/evolution/EV12_FINAL_CERTIFICATION.md`
- Update: records under `docs/evidence/ev12/final-certification/`
- Create: `docs/evidence/ev12/final-certification/ux-closure-001-repair/RESUMED_CLOSURE_RESULTS.json`
- Create: `docs/evidence/ev12/final-certification/ux-closure-001-repair/FINAL_CLOSURE_STATE.json`
- Modify: `IMPLEMENTATION_LEDGER.md`

**Interfaces:**
- Produces: independent Spec, Engineering, Security/Governance, UX, and Evidence/Certification audit results plus exactly one legal closure state.
- Consumes: Tasks 1–4 and preserves all previously valid evidence.

- [ ] Reconcile EV9 need, integrity/parity/manifests, and remaining critical regression without performance benchmark or runtime investigation.
- [ ] Run independent read-only audits; stop on any new Critical/Important finding.
- [ ] If all remaining phases pass, return `EV12_CLOSURE_REQUIRES_HUMAN_WAIVER` with the exact three frozen debts and waiver requirements.
- [ ] Validate JSON, evidence references, hashes, and no-false-PASS invariants.

## Execution rulings

- Ruling: retain the operational dirty checkout because it contains the authoritative EV12 implementation/evidence; isolate changes by exact file list instead of creating a worktree from incomplete HEAD. Cost if wrong: attribution is harder, mitigated by before/after hashes and scoped diffs.
- Ruling: do not build Graphify output because no graph exists and generated artifacts would expand the certification surface; use exact source/evidence tracing. Cost if wrong: less automated traversal, mitigated by targeted oracle and independent audits.
- Ruling: preserve the established Nodus visual system; the repair is responsive information architecture, not a new palette/type/component design. Cost if wrong: a stacked metadata layout may be less compact, but it preserves governance meaning.
- Ruling: no commits because explicitly prohibited. Cost if wrong: evidence and scoped hashes, rather than Git commits, carry provenance.
