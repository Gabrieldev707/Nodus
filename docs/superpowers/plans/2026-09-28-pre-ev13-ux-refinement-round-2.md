# PRE-EV13 UX Refinement Round 2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Simplify executor choice and Run hierarchy, fix connection-preview occlusion, and centralize icon alignment without starting EV13/EV14 or adding direct provider execution.

**Architecture:** Keep the canonical Execution Profile, StructuredRunService, RunService, PTY, permission, and XYFlow infrastructure. Add pure renderer presentation models for the three executor cards and Run summaries, use native `<details>` for progressive disclosure, render one controlled connection preview above nodes during all drag paths, and normalize icon geometry through shared primitives. API remains a visible, disabled configuration boundary because no secure direct-provider executor exists.

**Tech Stack:** React 19, TypeScript 6, Vitest 5, Electron renderer IPC, XYFlow 12, Lucide React, CSS design tokens, Playwright deterministic renderer capture.

**Spec:** `C:/Users/gabriel/.codex/attachments/19d1c8ce-2c01-49b5-b52e-9145bd17e6bf/Pasted text.txt`

## Global Constraints

- EV13 and EV14 remain `NOT STARTED`; do not reopen EV12 or investigate native Electron runtime debt.
- Preserve canonical Run, Execution Profile, Handoff, permission, process, PTY, connection validation, magnetic acquisition, delete, and undo/redo infrastructure.
- Normal Codex and Claude Code execution must not require model/profile selection; CLI defaults remain authoritative unless advanced configuration is explicitly opened.
- API is explicit and never a fallback. No direct API call, credentials, provider framework, router, supervisor, judge, or automatic selection is authorized.
- No reconnect, Conversation redesign, Nodus logo redesign, commit, push, deploy, benchmark, or native runtime probe.
- Preserve all unrelated dirty-checkout content and frozen evidence.

## Review Focus

- Projects with multiple profiles for one CLI choose the default profile deterministically and keep alternatives available only under Advanced.
- A missing CLI profile produces an unavailable Codex/Claude card without making API a hidden substitute.
- Failed runs with and without exit codes render deterministic reasons only; absence of evidence must produce the generic `Execution failed` copy.
- Connection preview cleanup must clear after Escape, invalid/empty release, successful connect, pointer cancel, and mode transition while preserving magnetic acquisition.
- Shared icon rules must center 16/20/24 px SVGs without changing official provider-logo geometry or removing accessible button names.

---

### Task 1: Executor-choice presentation model and launcher

**Files:**
- Modify: `apps/desktop/src/execution/run-presentation.ts`
- Modify: `apps/desktop/src/execution/run-presentation.test.ts`
- Modify: `apps/desktop/src/execution/ExecuteWithDialog.tsx`
- Modify: `apps/desktop/src/execution/execution.css`

**Interfaces:**
- Consumes: `ExecutionProfile[]`, adapter catalog, existing `previewRun` and `startRun` IPC.
- Produces: `executorChoices(...)`, `choosePrimaryProfile(...)`, three visible cards (`codex`, `claude`, `api`) and an optional Advanced profile selector.

- [ ] Add failing tests proving exactly three ordered choices, CLI provider labels, deterministic default-profile selection, unavailable CLI behavior, and API as non-dispatchable configuration boundary.
- [ ] Run `pnpm vitest run apps/desktop/src/execution/run-presentation.test.ts --maxWorkers=2` and confirm the new imports/expectations fail for missing presentation behavior.
- [ ] Implement the pure choice/profile helpers and refactor the dialog so Codex/Claude card selection prepares with the selected default/first compatible profile without showing model/profile in the primary flow; keep profile alternatives in `<details>` and keep API disabled with `Configure provider`.
- [ ] Run the focused test and confirm all assertions pass.

### Task 2: Run information hierarchy and deterministic failure reason

**Files:**
- Modify: `apps/desktop/src/execution/run-presentation.ts`
- Modify: `apps/desktop/src/execution/run-presentation.test.ts`
- Modify: `apps/desktop/src/execution/RunWorkspace.tsx`
- Modify: `apps/desktop/src/execution/execution.css`

**Interfaces:**
- Consumes: existing `StructuredRunDetail`, status, `Run.exitCode`, `RunResult.exitCode`, changed files, context and capability-gated actions.
- Produces: `primaryRunSummary` fields (`headline`, `reason`, `metric`, `failureKind`) and a collapsed technical-details region.

- [ ] Add failing table-driven tests for running, completed, failed-with-exit-code, failed-without-reason, timeout/permission/adapter metadata when deterministic strings already exist, and interrupted states.
- [ ] Run the focused test and confirm it fails only because the new summary fields are absent.
- [ ] Implement the minimal deterministic summary mapping and restructure `RunWorkspace` so status, duration, material change, reason, and primary actions precede collapsed Details.
- [ ] Run the focused test and confirm it passes.

### Task 3: Controlled connection preview and final-edge preservation

**Files:**
- Modify: `apps/desktop/src/canvas/connection-gesture.ts`
- Modify: `apps/desktop/src/canvas/connection-gesture.test.ts`
- Modify: `apps/desktop/src/canvas/CanvasSurface.tsx`
- Modify: `apps/desktop/src/canvas/canvas.css`
- Modify: `apps/desktop/src/canvas/SemanticEdge.tsx`

**Interfaces:**
- Consumes: screen-space source/target geometry, existing `canConnect`, 64 px magnetic radius, XYFlow connect lifecycle.
- Produces: `connectionPreviewPath(...)` with deliberate endpoint offsets, one overlay preview above node cards, and unchanged final semantic routing/state styling.

- [ ] Add failing tests for endpoint offsets, acquired target snapping, zoomed coordinates, nearby/distant targets, and empty preview cleanup.
- [ ] Run `pnpm vitest run apps/desktop/src/canvas/connection-gesture.test.ts apps/desktop/src/canvas/connection-actions.test.ts apps/desktop/src/canvas/editor-store.test.ts --maxWorkers=2` and confirm only new preview assertions fail.
- [ ] Render the controlled preview for explicit and native handle drags, hide XYFlow's default temporary path, place the overlay above node cards but below hints, and clear it through the existing unified cancellation paths. Keep magnetic radius and validation unchanged; keep final edge routing exactly as currently implemented.
- [ ] Run the connection-focused tests and confirm they pass.

### Task 4: Shared icon alignment and targeted Inspector density

**Files:**
- Modify: `apps/desktop/src/icons.tsx`
- Modify: `apps/desktop/src/appearance/primitives.css`
- Modify: `apps/desktop/src/styles.css`
- Modify: `apps/desktop/src/canvas/inspector.css`
- Modify only directly affected reusable consumers when required by validation.
- Test: `apps/desktop/src/execution/icon-presentation.test.tsx`

**Interfaces:**
- Consumes: Lucide SVGs and existing icon/button tokens.
- Produces: shared `ProductGlyph`/icon-frame behavior and centralized geometric/optical alignment rules.

- [ ] Add a failing server-render test that proves product glyphs are decorative, size-classed, and provider-safe (letterform glyphs, not invented logos), plus accessible button-label behavior at representative consumers.
- [ ] Run `pnpm vitest run apps/desktop/src/execution/icon-presentation.test.tsx --maxWorkers=2` and confirm the missing primitive fails.
- [ ] Implement a restrained glyph primitive and central SVG/button alignment (`display`, `place-items`, `vertical-align`, line-height, 16/20/24 sizing) without scattered pixel-margin hacks; reduce only touched Inspector label/value density.
- [ ] Run the icon test and representative renderer tests.

### Task 5: Deterministic evidence, documentation, audits, and validation

**Files:**
- Modify: `apps/desktop/scripts/capture-pre-ev13-execution-connections.mjs` or create a round-2-specific deterministic capturer if isolation is clearer.
- Create: `screenshots/pre-ev13-ux-refinement-round-2/SCREENSHOT_INDEX.md`
- Create: `docs/evolution/PRE_EV13_UX_REFINEMENT_ROUND_2.md`
- Create: `docs/evidence/pre-ev13-ux-refinement-round-2/IMPLEMENTATION_MAP.md`
- Create: `docs/evidence/pre-ev13-ux-refinement-round-2/VALIDATION_RESULTS.md`
- Create: `docs/evidence/pre-ev13-ux-refinement-round-2/SPEC_AUDIT.md`
- Create: `docs/evidence/pre-ev13-ux-refinement-round-2/ENGINEERING_AUDIT.md`
- Create: `docs/evidence/pre-ev13-ux-refinement-round-2/UX_AUDIT.md`
- Create: `docs/evidence/pre-ev13-ux-refinement-round-2/REGRESSION_AUDIT.md`

**Interfaces:**
- Consumes: deterministic renderer fixtures and final validation outputs.
- Produces: up to 30 materially distinct screenshots, index, architectural-deviation record `OPTIONAL_EXPLICIT_API_EXECUTOR`, limitations, and four audits.

- [ ] Update deterministic fixtures/capture for the required launcher, Run, connection, Inspector, toolbar, and Sidebar states; do not fabricate unsupported live-provider evidence.
- [ ] Capture images and verify each indexed file exists, is non-empty, and depicts a distinct required state.
- [ ] Run focused execution, lifecycle/profile/handoff/command-palette/connection/undo-redo/icon tests; then desktop typecheck, authoritative scoped ESLint, and build.
- [ ] Run global Vitest and lint informational regressions, record exact outcomes without converting known baseline debt into PASS or regression.
- [ ] Write the evolution report, evidence records, screenshot index, and four audits from the observed outputs; explicitly state API infrastructure gap/boundary and native-capture limitation.
- [ ] Re-run the affected focused suite after documentation/capture changes and inspect `git diff --check` plus exact changed-file status.

