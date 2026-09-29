# POST-EV12 Product Checkpoint / EV8 UX Review

Date: 2026-09-28  
Repository state inspected: branch `codex/ev4-ev5`, revision `f935c052ca9eb3e417301c039127c8c0ec172573`, with a pre-existing dirty working tree.  
Governance boundary: `EV12-SEQUENCE-WAIVER-001` remains active; EV13 and EV14 are not started. This document is inspection/evidence only.

## Outcome

The current product implementation is a local-first visual workspace centered on a Canvas with Conversation, Terminal, Note, Diagram, Files and Browser nodes. Focus Mode, Inspector, Quick Look, Environment, Usage, Notifications, Settings, Command Palette and Permission Center are implemented.

The EV8 execution experience is real but not centered on Terminal creation. Structured execution begins inside a saved Note's Inspector: enable `Executable`, select/edit an Execution Profile, preview the frozen context, confirm permission and dispatch through Shell, Codex, Claude Code or Gemini CLI. A normal Terminal remains an ordinary project shell.

The main product-level gap is continuity: Run state and results are spread across the Note checklist, notifications, Environment, Usage, terminal logs and Files. There is no dedicated RunResult view, no verified result-scoped Diff action and no first-class Conversation → executor → Run → result → Conversation loop.

## Evidence limitation

The single normal native launch attempt exited before renderer creation with `BrowserWindow` unavailable from the Electron module import. No window appeared. Per scope, this was recorded and not retried, diagnosed or worked around. See `docs/evidence/post-ev12-product-checkpoint/NATIVE_LAUNCH_ATTEMPT.json`.

Consequently:

- implementation statements come from current source inspection;
- product visuals are preserved `HISTORICAL NATIVE` evidence from accepted EV8-EV11 captures;
- the repaired Permission Center uses `EV12 POST-REPAIR DETERMINISTIC` evidence;
- no historical image is claimed to be a fresh 2026-09-28 native capture;
- current native rendering remains `UNPROVEN`.

## Current application overview

| Surface | Current finding | Classification |
|---|---|---|
| Canvas / Sidebar / Inspector | Six node types, connections, selection, editing, navigation and contextual Inspector are present. | IMPLEMENTED AND VISIBLE |
| Command Palette / Quick Look / Focus | Context-aware commands and three spatial inspection levels are present. | IMPLEMENTED AND VISIBLE |
| Conversation | Explicit, provider-neutral capture with sources and handoffs; remote history/responses only when a bridge exposes them. | IMPLEMENTED AND VISIBLE, provider chat PARTIAL |
| Terminal | Project-owned shell with lifecycle controls and Terminal/Changes/Context/Run tabs. | IMPLEMENTED AND VISIBLE |
| Note / Executable Note | Markdown, checklist, profile binding, preview, Run/Skip/Restore and advance policy. | IMPLEMENTED AND VISIBLE |
| Files / Browser / Diagram | Dedicated node, Inspector/Focus and Quick Look surfaces. | IMPLEMENTED AND VISIBLE |
| Environment / Processes / Activity / Usage | Workspace/repository/adapters/runs, owned processes/logs, activity history and local aggregates. | IMPLEMENTED AND VISIBLE; fresh native state UNPROVEN |
| Notifications / Settings | Durable event center, toasts, preferences and appearance controls. | IMPLEMENTED AND VISIBLE |
| Permission Center | Decision prompt, remembered policy, specificity and recent decisions; repaired responsive structure. | IMPLEMENTED AND VISIBLE structurally; fresh native theme rendering UNPROVEN |

## EV8 questions answered

**A. What happens if I create/open a Terminal?**  
The user gets a normal project shell. It may be started or attached, interrupted, stopped and cleared. Focus Mode exposes Terminal, Changes, Context and Run tabs.

**B. Is there a shell/Codex/Claude/Gemini chooser?**  
No. Terminal creation does not offer that chooser.

**C. Where is executor selection?**  
Inside `Note Inspector → Execution → Edit profile`.

**D. Where is model selection?**  
In the same Profile editor, only when the selected adapter declares model selection support. It is a free-text provider model id, not a discovered catalog.

**E. What does an Execution Profile contain?**  
Name, executor and—according to adapter capabilities—model, reasoning mode, sandbox mode and permission mode, plus project-default state. Profiles are versioned; a Run freezes a snapshot.

**F. How does structured AI execution start?**  
Save a Note with checklist items, enable Executable, choose/apply a profile, press Run on an item, inspect Handoff Preview and confirm execution. Permission Center mediates process start or external integration action.

**G. How does the user know the CLI/profile/model?**  
The Note Execution summary shows executor, optional model/reasoning/sandbox/permissions and availability. Handoff Preview repeats executor/model. Environment Recent Runs shows executor and profile id/version, but not the full profile name/model in one consolidated result view.

**H. How does execution connect visually to Terminal?**  
Weakly. Terminal is a separate shell surface. Interactive execution can use a managed terminal internally, and logs/processes are visible, but the Note does not expose a strong `Open this Run's Terminal` transition.

**I. What happens when execution finishes?**  
The checklist item becomes DONE on success or BLOCKED on failure; a toast/notification appears; the persisted Run/RunResult feeds Environment and Usage summaries. Skip/Restore remain user actions where applicable.

**J. Where does RunResult appear?**  
There is no dedicated RunResult screen. Result information appears as checklist status, notification/toast, Environment Recent Runs, Usage aggregation and process/log evidence. Rich result fields exist below the UI.

**K. Conversation → Handoff → executor → Terminal/Run → Result → Files/Diff → Conversation?**  
That is not a continuous implemented journey. Conversation can create a local Handoff, but it does not dispatch. Executor dispatch starts from an executable Note. Result and file inspection are separate, and returning to Conversation requires manual source selection/capture.

## Conversation experience

To the user, Conversation currently feels like a mixture of a transcript/selection surface, configuration form and Handoff controller. It is not primarily an active provider chat surface.

- Empty/configuration state: provider identity or `No provider linked`, capture mode/source, instruction and destination.
- Populated state: explicit transcript text is visible and can be captured.
- Focus Mode: Conversation, Sources and Handoffs are organized in tabs.
- Provider boundary: current copy explicitly says the selection is local/provider-neutral and does not infer remote history or response capability.
- Execution relationship: indirect; captured context can become a Handoff, but execution selection/dispatch belongs to executable Notes.

## UX observations

### OBSERVED

- Structured execution is nested under a saved Note Inspector rather than presented as a workspace-level action.
- Terminal creation and structured executor selection are separate concepts.
- Generic Handoff preview clearly states that it creates a local snapshot and sends/executes nothing.
- Execution preview clearly freezes context/profile and requires confirmation.
- Run outcomes are distributed across several surfaces.
- Provider CLIs are represented in profiles, not as Conversation or Terminal launch choices.

### LIKELY FRICTION

- Users may expect the Terminal node to be where Codex/Claude/Gemini is chosen, but that choice exists only in the Note profile editor.
- `Send` in the generic Handoff dialog may read like dispatch even though the copy says local snapshot only.
- Profile/model identity is visible before dispatch but less legible after completion because result summaries are fragmented.
- Files exposes the workspace, not a Run-scoped changed-file/diff view.
- The Conversation visual treatment resembles a form/controller as much as a conversation.

### UNPROVEN UNTIL DOGFOODING

- Whether users discover executable Notes without guidance.
- Whether free-text model ids are understandable and reliably entered.
- Whether users can follow a specific Run through permission, terminal/process, result and changed files.
- Whether Conversation's provider-neutral boundary is clear during real work.
- Current native visual fidelity and responsive behavior outside the deterministic Permission Center evidence.

## Deliverables

- Focused 33-image evidence index: `docs/evidence/post-ev12-product-checkpoint/SCREENSHOT_INDEX.md`
- Current flow map: `docs/evidence/post-ev12-product-checkpoint/CURRENT_EXECUTION_UX_FLOW.md`
- Compact inventory: `docs/evidence/post-ev12-product-checkpoint/IMPLEMENTATION_INVENTORY.md`
- Native launch limitation: `docs/evidence/post-ev12-product-checkpoint/NATIVE_LAUNCH_ATTEMPT.json`
- Machine-readable evidence manifest: `docs/evidence/post-ev12-product-checkpoint/EVIDENCE_MANIFEST.json`

## Scope attestation

No production code, CSS, threshold, historical evidence or EV12 classification was changed. No benchmark, native retry, GPU/runtime investigation, external provider call, EV13/EV14 work, commit, push or deployment was performed.
