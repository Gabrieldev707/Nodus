# Post-EV11 Design Correction Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Resolve only the approved post-EV11 structural findings and produce a truthful PASS/FAIL checkpoint that gates EV12.

**Architecture:** Keep the provider-neutral Conversation domain and existing node identity intact, but give Conversation Focus a dedicated content-first presentation over the same draft/capture state. Make Inspector presentation a deterministic renderer concern driven by one centralized width model, retain raw paths in Environment, and keep every toolbar command reachable through the Command Registry.

**Tech Stack:** React 19, TypeScript 6, Zustand, Vitest, Playwright/Electron, CSS custom properties.

**Spec:** `C:\Users\gabriel\.codex\attachments\b79b8abc-aea3-44f6-ba4c-9285a509bfd6\pasted-text.txt`

## Global Constraints

- `MASTER_SPEC.md` remains the frozen floor; no historical gate status may be rewritten.
- Preserve provider neutrality and never simulate remote history, responses, authentication, or connection state.
- Preserve the six existing Canvas node identities and all real capabilities.
- Do not begin EV13 or EV14.
- EV12 may begin only after this phase has fresh PASS evidence.
- Graphite remains default; Pure Light and True Black remain supported; Comfortable remains the default density.

---

### Task 1: UTF-8 visible-copy regression

**Files:**
- Create: `apps/desktop/src/appearance/ui-text-integrity.test.ts`
- Inspect: visible PT-BR strings in Appearance, Settings, Canvas, Inspector, Notifications, Environment, Activity, Usage, Quick Look, and Command Palette.

**Interfaces:**
- Consumes: UTF-8 source files and the built renderer artifact.
- Produces: a regression that rejects replacement characters and common UTF-8/Windows-1252 mojibake sequences while proving `ação` survives source and production bundling.

- [ ] Add the focused source-integrity test and run it against a deliberately corrupted fixture to verify RED.
- [ ] Add the real visible-source audit matrix and run the focused test GREEN.
- [ ] Build the renderer and assert the emitted bundle contains the correct UTF-8 sample and no corrupted equivalent.

### Task 2: Conversation Focus hierarchy

**Files:**
- Modify: `apps/desktop/src/canvas/NodeVisualSurface.tsx`
- Modify: `apps/desktop/src/spatial/FocusMode.tsx`
- Modify: `apps/desktop/src/spatial/spatial.css`
- Modify: `apps/desktop/src/canvas/node-visual-model.ts`
- Test: `apps/desktop/src/canvas/node-visual-model.test.ts`

**Interfaces:**
- Consumes: the existing provider-neutral draft, destinations, explicit-capture IPC, and stable Canvas node.
- Produces: `variant="focus"` rendering with local excerpt/history as protagonist, a bottom capture composer, truthful provider state, and progressively disclosed capture settings.

- [ ] Add failing tests for explicit transcript parsing and truthful provider presentation.
- [ ] Implement minimal pure helpers and verify focused tests GREEN.
- [ ] Add the Focus-only Conversation composition without changing Canvas-node rendering or bridge semantics.
- [ ] Verify keyboard ownership, Sources/Handoffs access, draft persistence, and capture behavior.

### Task 3: Adaptive Inspector

**Files:**
- Create: `apps/desktop/src/canvas/inspector-presentation.ts`
- Create: `apps/desktop/src/canvas/inspector-presentation.test.ts`
- Modify: `apps/desktop/src/canvas/CanvasWorkspace.tsx`
- Modify: `apps/desktop/src/canvas/CanvasInspector.tsx`
- Modify: `apps/desktop/src/canvas/inspector.css`

**Interfaces:**
- Consumes: measured Canvas workspace width, Inspector open/pinned state, and user resize intent.
- Produces: one deterministic `WIDE | MEDIUM | NARROW | COMPACT` presentation model used by both React and CSS.

- [ ] Add failing boundary/clamp tests for wide, medium, narrow, and supported-minimum widths.
- [ ] Implement the centralized model and verify focused tests GREEN.
- [ ] Reserve Canvas space at wide/medium widths and present an overlay drawer at narrow/compact widths.
- [ ] Verify resize keyboard control, close/focus return, pinned state, sidebar rail/expanded layouts, Quick Look, Focus, Notifications, and reduced motion.

### Task 4: Primary chrome and conservative toolbar cleanup

**Files:**
- Modify: `apps/desktop/src/App.tsx`
- Modify: `apps/desktop/src/canvas/CanvasTools.tsx`
- Modify: `apps/desktop/src/spatial/SpatialNavigation.tsx`
- Modify: `apps/desktop/src/styles.css`
- Modify: `apps/desktop/src/canvas/canvas.css`
- Test: existing Command Registry and EV11 acceptance/regression suites.

**Interfaces:**
- Consumes: project/session semantic identity and the central Command Registry.
- Produces: semantic primary header, technical path retained in Environment, frequent actions prioritized, and secondary actions still reachable by legitimate commands.

- [ ] Replace the raw primary-header path with semantic local project/work context.
- [ ] Consolidate only overlapping spatial/Canvas controls required by the findings.
- [ ] Prove every removed visible action remains reachable through an existing command or contextual surface.

### Task 5: Validation, visual audit, and gate report

**Files:**
- Create: `apps/desktop/scripts/acceptance-post-ev11.mjs`
- Create: `apps/desktop/scripts/quality-post-ev11.mjs`
- Create: `docs/evolution/POST_EV11_DESIGN_CORRECTION_REPORT.md`
- Create or update: `docs/evolution/EV13_VISUAL_POLISH_BACKLOG.md`
- Preserve evidence under: `docs/evidence/post-ev11-design-correction/`

**Interfaces:**
- Consumes: the completed production changes and all frozen regression harnesses.
- Produces: fresh typecheck, lint, unit, integration, Electron smoke, required screenshots, Design/Engineering audits, regressions, and final PASS/FAIL.

- [ ] Run focused tests, typecheck, lint, full unit/integration suite, build, and Electron smoke.
- [ ] Capture all required Conversation, Inspector, header, Appearance, and theme states with fixtures clearly labeled.
- [ ] Perform rendered Design and Engineering audits; record failures before fixes and preserve their evidence.
- [ ] Fix mandatory findings with RED/GREEN coverage and rerun the affected checks.
- [ ] Run the requested functional regressions and write the report with the exact validation boundary.
- [ ] If and only if the report result is PASS, begin the separate EV12 current-state audit and plan.
