# EV-GATE 4 — Inspector & Connections

Date: 2026-09-09  
Formal decision: **FAIL — EXTERNAL VALIDATION ENVIRONMENT NOT RELIABLE**

## Current controlled-validation decision

EV4 remains **FAIL / PENDING CERTIFICATION**, with terminal validation status `EXTERNAL VALIDATION ENVIRONMENT NOT RELIABLE`; `EV4-PERF-001` remains OPEN. Engineering Re-Audit passed and both MAJOR findings are resolved. Fresh quality/native regression passed. The latest preregistered series completed once but was not integral: `stress-1` was window-invalid after ChatGPT `PID 16000 / HWND 196820` took foreground and minimized Nodus, while `full-1` ended `RUN_OUTPUT_INVALID` after invalid reference segments and a Playwright click-interception timeout. No retry, replacement or harness change followed. Current report: `docs/evolution/EV_GATE4_DEDICATED_VALIDATION_REPORT.md`.

By explicit human decision, `EV4-SEQUENCE-WAIVER-001` is **ACTIVE** with reason `External validation environment prevents reproducible post-fix performance certification; no product performance regression has been demonstrated.` The waiver authorizes only the start of EV5. It is not performance evidence, does not turn EV4 into PASS, does not close `EV4-PERF-001`, and does not alter thresholds, invalid classifications, evidence or any other EV4 requirement. EV14 must close both debts through a complete, integral and valid final-code series under the existing contract; any valid threshold miss blocks final product PASS.

## Historical decision before controlled validation

The EV4 implementation and its functional acceptance checks completed, but the deterministic gate did not complete successfully. The required full unflagged performance benchmark ended `INVALID_WINDOW_STATE`; therefore the gate cannot advance to Spec Audit, Engineering Audit or UX Audit and cannot be promoted to PASS. EV5 was not started.

Harness reliability continuation on 2026-09-09 reproduced the invalidation during idle and proved that Electron/renderer focus can disagree with the Win32 foreground window. The harness now uses an explicit pre-measure recovery, Win32/Electron/renderer checkpoints and `BENCHMARK_INVALID` with reason codes; it performs no recovery during measurement and withholds FPS from invalid intervals. A pre-registered full + three-stress series remained `BENCHMARK_INVALID`: one stress run was fully valid and above threshold, two runs were window-invalid and one retained a harness control-flow timeout after invalidation. No valid measurement fell below threshold, so product performance regression was **not confirmed**. EV4 remains FAIL and audits remain NOT RUN. Full continuation report: `docs/evolution/EV_GATE4_HARNESS_RELIABILITY.md`.

`EV4-PERF-001` remains **OPEN / MAJOR**: no complete normal/reference/stress run retained valid native window state for every measured segment. This is a gate-evidence failure. The invalid stress pan value of **6.38 fps** is preserved but is not attributed to product performance because the window was minimized during measurement and ended without native focus.

## Implemented scope

- One centralized contextual Inspector opens for all six node types, connections and multi-selection; it is resizable, pinnable, keyboard-toggleable with `Ctrl+I`, focus-safe and optional.
- Existing Files, Note, Diagram and Browser content surfaces are reused inside the Inspector; Terminal and Conversation expose truthful current metadata without inventing later execution-profile capabilities.
- Multi-selection supports align, distribute, frame/group and delete through the existing persisted Canvas command path.
- Connections can be created by handle drag, Connect tool, node context menu and Inspector. Empty-canvas drop offers creation of a compatible destination.
- Compatible targets highlight while drawing. Routing persists as Smooth, Straight or Step. Connection eligibility policy persists through Core-owned validation.
- Handoff Preview exposes included/excluded context, provenance, destination, estimated tokens and Edit Context. Confirmation captures the exact preview once, is replay-safe/expiry-safe and performs no implicit adapter dispatch.
- IPC, preload and GraphQL surfaces remain narrow and validate project ownership and typed inputs. Connection configuration and immutable Handoff bytes remain Core/persistence authority.

## Deterministic evidence

| Check | Result | Evidence |
|---|---:|---|
| Typecheck, lint, complete unit/integration suite, build, three-attempt Electron smoke | PASS | `docs/evidence/ev4/quality-2026-09-09T02-40-01.777Z/result.json` |
| Complete tests | PASS | 60 files / 173 tests passed; 3 existing opt-in files/tests skipped |
| Inspector native acceptance | PASS | `docs/evidence/ev4/inspector-2026-09-09T02-42-23.380Z/result.json` |
| Connections and Handoff native acceptance | PASS | `docs/evidence/ev4/connections-2026-09-09T02-42-45.348Z/result.json` |
| EV3 interaction regression | PASS | `docs/evidence/ev4/regression/interactions-2026-09-09T02-43-08.621Z/result.json` |
| PTY, Usage and lifecycle regression | PASS | `docs/evidence/ev4/regression/runtime-2026-09-09T02-43-32.246Z/result.json` |
| Full production performance benchmark, no experimental flags | **FAIL** | `docs/evidence/ev4/performance/benchmark-2026-09-09T03-01-33.088Z/result.json` |

The final full benchmark passed every valid normal and reference segment: normal minimum **59.38 fps** and reference minimum **59.40 fps**. In stress, frame drag was valid at **39.72 fps**. Stress pan was interrupted by a native minimize event and ended without BrowserWindow focus at **6.38 fps**; stress zoom also ended without BrowserWindow focus at **51.21 fps**. Both are explicitly `INVALID_WINDOW_STATE`. The benchmark correctly returned exit 1.

The harness restores/focuses the window before each segment, verifies browser and renderer visibility, records before/after state and records minimize recovery. It does not change the workload, durations, thresholds, product `backgroundThrottling`, or use an experimental probe. The final failure shows that the host can still remove native focus during measurement. Other full attempts and the one scoped reference run are preserved under `docs/evidence/ev4/performance/`; none substitutes for a complete valid gate run.

## Historical audit status before controlled validation

- Spec Audit: **NOT RUN — blocked by deterministic gate failure**.
- Engineering Audit: **NOT RUN — blocked by deterministic gate failure**.
- UX Audit: **NOT RUN — blocked by deterministic gate failure**.

This follows the required order `deterministic checks → audits`. Functional native screenshots are evidence of the checks already run; they are not presented as the three formal audits.

## Integrity and preserved history

- Source and operational copies match for all 209 compared files under `apps`, `packages` and `scripts`.
- `MASTER_SPEC.md` and `NODUS_POST_MASTER_EVOLUTION_SPEC.md` retain their pre-EV4 hashes.
- EV1 and EV2 reports retain their frozen hashes. EV3 remains the user-approved PASS recorded in its report and ledger.
- Historical **19.62 fps (19,62 fps)** remains an **unexplained anomaly**. It is neither removed nor assigned a cause.
- EV14 still requires the complete benchmark plus a multiple-run **320 nodes / 640 connections** series to test recurrence of temporal variation.
- Original Gate 10 remains PARTIAL: GitHub integration, packaging and final polish remain pending.
- No commit, push, PR, publication, credential access or EV5/EV6 work occurred in this closure.

Detailed hashes and evidence identities are recorded in `docs/evolution/EV_GATE4_INTEGRITY.json`.

## Historical next step before controlled validation

EV4 remains **FAIL** with `EV4-PERF-001` open. A future authorized continuation must obtain one complete unflagged benchmark whose every segment is valid and meets the unchanged budgets. Only then may the three independent audits run, findings be corrected and regression be repeated. EV5 remains blocked until EV4 obtains a real PASS.
