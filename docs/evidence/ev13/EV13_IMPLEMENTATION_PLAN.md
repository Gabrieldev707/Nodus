# EV13 Implementation Plan

This plan is not implementation authorization. Every block requires explicit human approval and stops at its own audited gate.

## Rules common to every block

1. Bind evidence to branch, commit/build, fixture, viewport, theme and density.
2. Establish a failing or baseline observation before changing behavior.
3. Prefer shared primitives and existing stores/services; do not create parallel architecture.
4. Keep provider/native claims separate from deterministic renderer evidence.
5. Run focused checks during iteration, then the full block gate.
6. A reviewer/auditor records findings without silently editing production code.
7. Preserve EV4/EV12 verdicts and debt exactly.

## EV13-A — Accessibility foundation

Scope:

- map the keyboard route through shell, Sidebar, Canvas, nodes/edges, Inspector, Command Palette, Quick Look, Focus Mode, Execute With, Run, Terminal, notifications, settings, Permission Center, Usage and transfer/recovery dialogs;
- correct Inspector focus ownership by presentation mode;
- complete tablist/listbox/dialog semantics and keyboard behavior where native controls do not already provide it;
- normalize accessible names, status/error/live-region urgency and focus restoration;
- define minimum useful targets and verify text scaling;
- measure contrast in all three themes and both densities.

Evidence first: accessibility-tree snapshots, keyboard scripts, contrast output and focused screenshots.

Exit: rows A11Y-01 through A11Y-10 pass; no critical accessibility finding remains.

## EV13-B — Adaptive desktop shell

Scope:

- protect primary Canvas/content at 1600, 1440, 1280, 1024, 900, 720 and 640 px;
- tune Sidebar rail, header/session strip, Canvas toolbars/minimap and Inspector wide/medium/narrow/compact modes;
- prevent off-screen close/back/primary actions;
- adapt system dialogs, tables and long identifiers through disclosure rather than uniform compression;
- test 200% scaling and long localized-like strings.

Evidence first: current-code captures at all seven widths for shell/Canvas/Inspector.

Exit: ADAPT-01 through ADAPT-07 pass with no inaccessible hidden primary action and a usable Canvas.

## EV13-C — Content-first Focus surfaces

Scope:

- Conversation: make excerpt/history/composer primary and capture settings contextual;
- Files: improve tree scanability, path hierarchy and use of Focus space;
- Browser: make observed page content primary while retaining trust/provenance;
- Note: improve readable measure and editor use of space;
- Terminal: retain normal-shell model and isolated xterm ownership;
- Run/RunResult: regression-only hierarchy and state accessibility.

No provider-backed state may be simulated as real. No PRE-EV13 execution flow is reopened.

Exit: FOCUS-01 through FOCUS-06 pass with before/after comparisons.

## EV13-D — Shared visual language

Scope:

- consolidate spacing, typography, icons, radii, borders, elevation and scroll treatment;
- standardize loading, empty, error, disabled, selection, hover, focus and status primitives;
- reduce Inspector/system-surface density and raw identifier prominence;
- strengthen node-type recognition without arbitrary colors or a node redesign;
- refine Usage from administrative-table feel toward content-first local measurements.

Exit: VIS-01 through VIS-08 pass across three themes and both densities; scattered one-off CSS does not increase without an explicit rationale.

## EV13-E — Measurement-led performance

Order is mandatory:

1. preregister fixtures and validity criteria;
2. record current-code baselines;
3. instrument render counts/long tasks;
4. address only demonstrated hotspots;
5. rerun identical fixtures and compare;
6. reject changes that regress any frozen budget.

Measurements:

- menu/Command Palette open latency;
- Canvas frame time/FPS at normal, 100 nodes/200 edges, and 300+ nodes;
- node/edge/Canvas render counts during PTY output, Usage refresh, Activity refresh, notification receipt, Inspector update, drag/pan/zoom and connection acquisition;
- connection pointer hot path and edge animation/shadow cost;
- large Usage/Activity/Diagram/Files data sets;
- cold start, project open, RAM, CPU, recovery and checkpoint duration where a valid non-EV12-reopening harness exists.

Renderer-only runs may guide EV13 but do not close native EV4/EV12 debt.

Exit: PERF-01 through PERF-10 pass and raw measurements are retained.

## EV13-F — Regression and closure

- typecheck all workspace packages;
- scoped and repository-required lint;
- unit/integration suites and deterministic renderer E2E;
- deliberate final screenshot matrix, compared to the Phase 0/current-code baseline;
- specification audit against Master plus approved evolution layer;
- independent engineering audit;
- independent UX/accessibility audit;
- fix and repeat regression until all EV13 criteria pass or the gate remains blocked;
- secret/artifact review before any future commit or push.

EV13-F does not perform EV14 final native/full-product certification and cannot relabel EV4 or EV12.

## Screenshot matrix

The matrix is intentionally bounded:

- Shell + Canvas + Inspector: seven Graphite widths.
- Conversation, Files, Browser and Note Focus: wide, constrained and narrow representative widths.
- Terminal and Run/RunResult: wide and constrained.
- Command Palette, Settings, Notifications, Permission Center, Environment/Activity and Usage: one normal and one narrow state where behavior differs.
- Theme coverage: Graphite for every structural state; Pure Light and True Black for representative shell, focus, dialog, status and contrast states.
- Density coverage: comfortable by default; compact for shell/Canvas/Inspector and high-density system surfaces.

The final exact set should stay near 30–40 materially distinct captures, not multiply every permutation. Every image must state whether it is native, deterministic renderer, or historical reference.

## Stop conditions

Stop for human decision if work requires a frozen-principle deviation, a new product architecture, provider credentials/calls, EV12 native-diagnostic reopening, invalid benchmark substitution, hidden primary actions at an accepted width, unexplained performance regression, or scope outside EV13. Do not begin the next block automatically.
