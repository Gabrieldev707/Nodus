# PRE-EV13 Execution and Connections Refresh

Status: IMPLEMENTED AND VALIDATED WITH DOCUMENTED BASELINES

EV12 sequence waiver remains active. EV13 and EV14 remain not started.

## IMPLEMENTATION_AUDIT

The two approved deltas are implemented without parallel Run or PTY infrastructure. Structured AI CLI execution now has a distinct Run facade and renderer workspace; Canvas connection creation now has forgiving deterministic acquisition, deletion, and persistence-aware undo/redo.

Detailed audit: [IMPLEMENTATION_AUDIT.md](../evidence/pre-ev13-execution-connections-refresh/IMPLEMENTATION_AUDIT.md).

## DESIGN_DECISIONS

- Terminal remains the raw shell. Run references its managed Terminal when available.
- `Execute with...` exposes only available implemented Codex, Claude Code, and Gemini CLI profiles.
- Preview freezes authoritative profile configuration and explicit context before dispatch.
- Saved Note and READY Handoff identities are required; unsaved bytes and stale Handoffs are not silently executed.
- Raw connection dragging cancels on empty space; explicit Connect mode retains the approved create-destination behavior.
- Screen-space acquisition uses a deterministic 64 px radius.
- Canvas history owns structure and connection changes in one ordered graph timeline.

## PRODUCTION_CHANGES

- Added structured Run orchestration and strict execution IPC.
- Added launcher, active/result workspace, capability-gated navigation, and deterministic result formatting.
- Added project, saved Note, and READY Handoff execution entries.
- Added connection acquisition state, larger hit areas, compatible/acquired feedback, snap, and unified cleanup.
- Added validated persistent connection deletion and graph undo/redo.

## TEST_RESULTS

Scoped tests, typecheck, scoped lint, build, and deterministic renderer capture pass. Global lint and global Vitest remain explicitly non-green baselines and were not repaired because they are outside scope/frozen EV12 evidence.

Exact evidence: [VALIDATION_RESULTS.md](../evidence/pre-ev13-execution-connections-refresh/VALIDATION_RESULTS.md).

## EXECUTION_UX_RESULT

The user can open `Execute with...` from the Command Palette, a saved Note, or a READY Handoff; select a real available AI CLI profile; review executor/model/context/scope; start a canonical Run; and inspect active, completed, failed, diff, files, log, Terminal, or deterministic Conversation-result surfaces when supported.

No provider chat or AI-generated summary was added.

## CONNECTION_UX_RESULT

Edit-mode handles are discoverable with expanded hit targets. Compatible nodes highlight during drag, nearest valid targets acquire magnetically in screen space, and release creates a canonical connection. Cancel and failure paths clear transient state. Connections can be deleted and creation/deletion participate in undo/redo with persistence reconciliation.

Reconnect remains `NOT SUPPORTED`.

## VISUAL_EVIDENCE

Thirteen deterministic renderer screenshots are indexed in [SCREENSHOT_INDEX.md](../../screenshots/pre-ev13-execution-connections-refresh/SCREENSHOT_INDEX.md).

They are renderer evidence only; native Electron and real providers were deliberately not invoked.

## AUDIT_RESULTS

- [SPEC_AUDIT.md](../evidence/pre-ev13-execution-connections-refresh/SPEC_AUDIT.md): PASS for approved scope.
- [ENGINEERING_AUDIT.md](../evidence/pre-ev13-execution-connections-refresh/ENGINEERING_AUDIT.md): PASS for scoped implementation quality.
- [UX_AUDIT.md](../evidence/pre-ev13-execution-connections-refresh/UX_AUDIT.md): PASS for deterministic renderer evidence.
- [REGRESSION_AUDIT.md](../evidence/pre-ev13-execution-connections-refresh/REGRESSION_AUDIT.md): PASS for affected scopes; global baselines remain non-green.

No Critical or Important in-scope defect was found.

## OPEN_FINDINGS

1. Native Electron runtime stability remains historically inconclusive. It was not probed or investigated.
2. Global lint remains FAIL with 44 findings in pre-existing EV12 scripts/frozen historical fixtures.
3. Global Vitest remains FAIL because 22 EV12 `node:test` files are collected as empty Vitest suites; 361 tests pass and 3 are skipped.
4. Reconnect is not supported by the existing product contract.
5. No real provider/CLI qualification was performed; availability and dispatch integration are proven by code and focused automated evidence only.
6. The Vite build reports a non-failing 744.91 kB renderer chunk warning.

No commit, push, deploy, benchmark, native probe, EV13 implementation, or EV14 work occurred.
