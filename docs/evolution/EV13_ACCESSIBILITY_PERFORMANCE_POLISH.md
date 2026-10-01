# EV13 — Accessibility / Performance / Polish

Status: **EV13 COMPLETE / PASS WITH EXPLICIT RENDERER AND NATIVE BOUNDARIES**

## Current final execution overlay — 2026-10-01

Phase0 and EV13-A/B/C/D/E are separately versioned. EV13-F completed regression and closure without production changes after E (`5c29f719f287c4923efbf5b5c354b88cca37e867`):28 focused files/160 tests, eight-package typecheck/build/CSP, zero-findings scoped lint,41/41 offline renderer checks,39 inspected screenshots and all51 acceptance rows reconciled. Broad-suite classification retains exactly22 historical EV12 collection failures,423 passing assertions/3 skipped,zero new failed paths; it is not globally green.

Current evidence: `docs/evidence/ev13/EV13_FINAL_REGRESSION.md`, the final UX/engineering/spec audits, `EV13_FINDINGS_FINAL.md`, `EV13_EV14_HANDOFF.md` and `f/result.json`. All11 Important and10 Polish planning findings have scoped dispositions; no new Critical or unresolved Important owned by EV13 remains. Earlier dated block approval/STOP statements below and original Phase0 planning remain history, not new authorization.

E's measured evidence is preserved without rerunning a benchmark campaign. `PERF_01_DECISION_RULE=UNDERSPECIFIED` remains an explicit mandatory EV14 preregistration prerequisite; the all-five-under100ms human EV13 decision is not a universal aggregation rule. Node selection, Notification500 first mount, Files first open and Sources are non-blocking UX debt; hidden secondary Sources remains engineering debt. Native Electron performance and PTY render isolation remain UNMEASURED_NATIVE. Conversation provider certification remains NOT_PERFORMED.

EV4-PERF-001 OPEN, EV4-SEQUENCE-WAIVER-001 ACTIVE and EV12 FAIL/PENDING CERTIFICATION with its three open debts remain unchanged. **EV14 and Phase U NOT STARTED. STOP after the authorized F closure commit and normal upstream push.** Git supplies versioning identity; no deployment/release/main merge is included.

Baseline commit: `576ccafee16ca8afd1127e8c345adc09b17471e5`

Branch: `codex/ev13-accessibility-performance-polish`

## Purpose

EV13 is the horizontal quality pass for the existing Nodus product. It improves accessibility, adaptive desktop behavior, visual consistency, interaction polish, perceived performance, render isolation, and large-workspace behavior. It is not a redesign and does not authorize new product architecture.

The operating direction is:

- content over chrome;
- progressive disclosure;
- contextual controls;
- low visual noise;
- precise spacing and restrained borders;
- strong hierarchy and predictable interaction;
- measured performance work rather than speculative optimization.

## Governing order

1. `MASTER_SPEC.md` remains the frozen baseline.
2. `NODUS_POST_MASTER_EVOLUTION_SPEC.md` is the approved evolution layer.
3. Accepted EV1–EV12 reports and PRE-EV13 closure evidence describe implemented state without rewriting historical verdicts.
4. `docs/evolution/EV13_VISUAL_POLISH_BACKLOG.md` is authoritative input for the visual pass.
5. This document controls EV13 execution only after explicit approval of each implementation block.

## Frozen boundaries

EV13 must preserve:

- the Canvas, Sidebar, Diagram Focus Mode, Command Palette, Notification Center, Quick Look, Focus Mode, Permission Center, Recovery, Sources/provenance, Run/RunResult, and deterministic context architectures;
- Graphite Dark as default and the Pure Light / True Black token architecture;
- Terminal as a normal shell and AI CLI execution as a structured Run;
- `Execute With` for Codex, Claude Code, and API, with Profiles remaining advanced configuration;
- connection mechanics, magnetic acquisition, edge delete with undo/redo, and `Reconnect = NOT SUPPORTED`;
- local-first, provider-neutral, CLI-first, observable-system truth and human decision boundaries.

EV13 must not reopen PRE-EV13 execution UX, redesign the logo, add internal AI, add automatic provider/model routing, start GitHub/integration work, deploy, package a release, or start EV14.

## Historical state that remains unchanged

- `EV4-PERF-001`: **OPEN**.
- `EV4-SEQUENCE-WAIVER-001`: **ACTIVE**; it is not performance evidence.
- EV12: **FAIL / PENDING CERTIFICATION**.
- EV12 sequence waiver: active without changing the EV12 verdict.
- `EV12-DEBT-PERF-PERMISSION`: **OPEN**.
- `EV12-DEBT-PERF-PENDING`: **OPEN**.
- `EV12-DEBT-CERT-NATIVE-EXIT`: **OPEN**.

EV13 may measure and improve code paths that overlap the two EV12 performance debts. It must not restart the native-exit investigation or relabel any historical gate.

## Frozen performance targets

- Menu and palette response: target `<= 100 ms` after input.
- Normal Canvas: aim for approximately `60 fps` where practical.
- Supported stress behavior: remain usable at approximately `>= 30 fps`.
- Reference workload: `100 complex nodes / 200 edges`.
- Stress workload: `300+ nodes`.
- A performance-budget miss is a regression, not a polish preference.

The benchmark must record commit, build identity, fixture identity, host, viewport, theme, density, sample method, validity, and raw measurements. Invalid native/window intervals remain invalid. Renderer-only evidence must be labeled renderer-only.

## Phase structure

| Block  | Scope                                                                             | Gate                                                                                     |
| ------ | --------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| EV13-A | Accessibility foundation, keyboard, focus ownership, semantics, scaling           | All critical interaction paths pass the accessibility rows in the acceptance matrix.     |
| EV13-B | Adaptive shell, Sidebar, Inspector, dialogs, and constrained desktop widths       | The seven-width matrix passes without hidden primary actions or unusable Canvas.         |
| EV13-C | Conversation, Files, Browser, Note, Terminal, Run and Focus-view hierarchy        | Before/after evidence shows content-first hierarchy without changing approved behavior.  |
| EV13-D | Shared visual primitives, density, spacing, icons, borders, and state language    | Shared primitives replace repeated exceptions; three themes and both densities pass.     |
| EV13-E | Measurement-led performance, render isolation, Canvas reference/stress protection | Current-code baselines exist first; changes meet frozen targets or are rejected.         |
| EV13-F | Deterministic regression, screenshots, spec/engineering/UX audits and closure     | Every required matrix row has evidence; no open EV13 critical/important finding remains. |

Each block follows:

`IMPLEMENT → TYPECHECK/LINT/UNIT → INTEGRATION/E2E → SPEC AUDIT → ENGINEERING AUDIT → UX AUDIT → FIX → REGRESSION → PASS`

An automated green result alone is not an audit PASS.

## Phase 0 result

The current-state audit, findings register, implementation plan, and acceptance matrix are in `docs/evidence/ev13/`. Phase 0 created documentation only. EV13-A requires separate human approval.
