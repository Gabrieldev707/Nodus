# Nodus Pre-EV13 Visual Review Summary

This is a factual visual inventory, not a redesign proposal, remediation record or certification gate.

## Evidence boundary

The current app inventory contained no open Nodus window. The already-known native startup blocker was not retried or investigated. The set therefore contains 42 historical native references and 3 EV12 deterministic renderer captures; it contains no fresh native capture.

The historical set was produced from the real Electron renderer at source HEAD `f935c052ca9eb3e417301c039127c8c0ec172573`, which is also the current Git HEAD. The present working tree is dirty, so these images must still be treated as historical references rather than proof of today's native-rendered pixels.

## CURRENT EXECUTION UX

**IMPLEMENTED AND VISIBLE**

- A saved Note can be marked Executable.
- Profile selection, Manual/On success policy, Run/Skip/Restore controls and Handoff Preview are visible in the Note Inspector.
- The preview shows instruction, context count/bytes/estimated tokens, executor, model/default and advance policy before confirmation.
- Completed, skipped, failed and blocked outcomes appear through Note state, toast and Notification Center.

**IMPLEMENTED BUT INDIRECT/HIDDEN**

- Execution Profiles are nested inside `Note → Inspector → Execution → Edit profile`.
- Codex, Claude Code and Gemini CLI are adapter choices in a profile; Environment also reports their availability.
- Immutable profile/context snapshots and the richer persisted RunResult exist below the visible UI.

**PARTIAL**

- Model selection is capability-dependent and uses a free-text provider model id rather than a visible model catalog.
- Executor/profile identity is clear before dispatch but less consolidated after completion.

**ABSENT**

- A workspace-level New Run surface.
- A dedicated running Run page.
- A dedicated RunResult detail screen.

**UNPROVEN**

- Current authenticated Codex/Claude/Gemini execution and current native rendering.

## CURRENT TERMINAL UX

**IMPLEMENTED AND VISIBLE**

- Terminal is an ordinary project shell with node, Inspector, Focus Mode, Quick Look, active output and Interrupt/Stop controls.
- Managed terminal processes and logs are visible through Environment.

**IMPLEMENTED BUT INDIRECT/HIDDEN**

- Interactive structured execution can use managed terminal infrastructure internally.

**PARTIAL**

- The UI shows shell/process state, but the relationship from a specific executable-Note Run to its exact Terminal session is weak.

**ABSENT**

- A Terminal-opening chooser for normal shell, Codex, Claude Code or Gemini CLI.
- A strong `Open this Run's Terminal` transition.

## CURRENT CONVERSATION UX

**IMPLEMENTED AND VISIBLE**

- Conversation node, Inspector and Focus Mode.
- Provider identity/capture state, source choice, instruction, destination, transcript selection and explicit capture.
- Local Sources/Handoffs relationship without pretending remote provider history exists.

**PARTIAL**

- It visually reads as a mixture of transcript surface, configuration form and Handoff controller rather than a complete provider conversation.

**ABSENT**

- A direct Conversation → Execution Profile → Run action.
- A proven active external-provider conversation state.

## CURRENT RUN/RESULT UX

**IMPLEMENTED AND VISIBLE**

- Start confirmation through Handoff Preview.
- Checklist statuses, completion toast, grouped notification events, Environment Recent Runs and Usage run history.
- Success, failure and blocked representations exist, but across different surfaces.

**IMPLEMENTED BUT INDIRECT/HIDDEN**

- Persisted exit code, duration, changed-files list and diff artifact metadata.

**PARTIAL**

- RunResult is represented by summaries rather than one inspectable result object.

**ABSENT**

- A dedicated result page containing executor/profile/model, logs, changed files, diff and next actions together.

## CURRENT FILES/DIFF UX

**IMPLEMENTED AND VISIBLE**

- Files node, Inspector and Focus Mode show the workspace tree and Git status.
- Terminal exposes a Changes tab/equivalent truth surface.

**IMPLEMENTED BUT INDIRECT/HIDDEN**

- RunResult can retain changed-file and diff-artifact metadata.

**ABSENT**

- A result-scoped changed-files or Diff screen.
- Direct Run → Diff, Run → Files and Run → Conversation actions.

## CURRENT CANVAS UX

**IMPLEMENTED AND VISIBLE**

- Conversation, Terminal, Note, Diagram, Files and Browser nodes coexist on the Canvas.
- View/Edit modes, selection, connection handles/policy, compatible-target highlighting, toolbar, Inspector, Quick Look, Focus Mode, zoom and minimap are visible.
- The populated Canvas provides a realistic local workflow topology, although it is a deterministic fixture rather than current user data.

**PARTIAL**

- Connections communicate topology and Handoff capability, but they do not by themselves present a continuous Conversation → Run → Result workflow.

## OTHER PRODUCT SURFACES

**IMPLEMENTED AND VISIBLE**

- Diagram and Diagram Focus.
- Browser and Browser Focus with isolated Chromium/read-page/Add as Source.
- Environment Overview, Background Processes and logs.
- Usage, Notification Center, Settings, Command Palette/Search, saved layouts and responsive layouts.
- Graphite is the primary review theme, with one Pure Light and two True Black references.
- Permission Center has deterministic normal/720/below-720 evidence after EV12-UX-CLOSURE-001.

**PARTIAL**

- Permission Center is proven structurally by deterministic renderer evidence, not by a fresh native capture.

**UNPROVEN**

- A populated Activity view meeting capture-quality requirements; the preserved candidate was an accidental loading state and was deliberately excluded.
- Fresh native visuals for all surfaces on 2026-09-28.

## Review order

For the fastest understanding of the current product, review 01, 09–13, 17–24, 29–30, 36 and 43–45 first. The remaining images add connection, spatial, browser, diagram, theme, responsive and continuity context.

