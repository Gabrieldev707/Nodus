# Current Execution UX Flow

Status date: 2026-09-28  
Scope: read-only POST-EV12 product checkpoint; not EV13, EV14, remediation, or certification.

## Evidence boundary

The current native application did not create a renderer window during the single normal launch attempt. Therefore this map combines current source inspection with clearly identified historical native evidence from the accepted EV8-EV11 product captures. It describes implemented behavior, not a newly revalidated native session.

## Conversation to Handoff

User opens a Conversation node or Focus Mode  
↓  
Visible UI: provider identity/capture state, source choice, instruction, destination and explicit transcript selection  
↓  
System action: saves an explicit provider-neutral selection; remote provider history or response capability is not inferred  
↓  
User opens Sources/Handoffs or the Inspector Handoff section, selects saved sources and a connected destination, enters an instruction, then opens Handoff Preview  
↓  
Visible UI: included/excluded items, byte/token estimates, origin/path/revision/range/hash/trust and warning that nothing is sent or executed  
↓  
User confirms `Send`  
↓  
System action: creates an immutable local Handoff snapshot and history receipt only

Missing/awkward transition: the Conversation flow does not select an Execution Profile or dispatch an executor. Moving from a Conversation Handoff to an actual Run requires a separate executable Note flow; no direct Conversation → executor action is visible.

## Note to Execute

User opens a saved Note in the Inspector  
↓  
Visible UI: Markdown editor, checklist and Execution section  
↓  
User enables `Executable`, chooses a Profile and Manual/On success advance, then applies execution  
↓  
System action: reconciles checklist items and binds the Note to an explicit profile  
↓  
User presses Run beside a TODO/BLOCKED item  
↓  
Visible UI: Handoff Preview with instruction, context item count, bytes, estimated tokens, executor, model and advance policy  
↓  
User confirms execution  
↓  
System action: permission is requested for process start or external integration action; an immutable profile/context snapshot and Handoff are created; the selected adapter starts a Run

Missing/awkward transition: execution controls are discoverable only after opening a Note Inspector and saving the Note. There is no top-level `New Run` surface.

## Execution Profile to Run

User expands `Edit profile` inside the Note Execution section  
↓  
Visible UI: name, executor, provider model id when supported, reasoning/sandbox/permission options when supported, project-default toggle, Save/New custom/Delete  
↓  
System action: stores a versioned profile; a Run captures an immutable snapshot of that profile  
↓  
User chooses the profile on the executable Note and runs a checklist item

Missing/awkward transition: Shell, Codex, Claude Code and Gemini CLI are chosen here—not when opening a Terminal. Model selection is a free-text provider model id for supported adapters; there is no visible model discovery/catalog. Adapter availability is shown, but authentication/readiness beyond the reported availability remains unproven in this checkpoint.

## Terminal to execution

User creates/opens a Terminal node  
↓  
Visible UI: ordinary project shell with Terminal, Changes, Context and Run tabs plus Start/Attach/Interrupt/Stop/clear controls  
↓  
System action: starts or attaches a project-owned shell session

Missing/awkward transition: no chooser asks Normal shell/Codex/Claude Code/Gemini CLI. A Terminal node is not the structured AI execution launcher. Non-Terminal tabs explicitly avoid inferring repository changes, context, or profile selection.

For an executable Note Run, interactive adapters may create a managed terminal session internally. Historical UI proves a live shell and terminal logs, but a direct, consistently visible link from the Note Run to its exact Terminal session is not established by the current UI inspection.

## Run to Result

Confirmed checklist execution  
↓  
Visible UI while lifecycle changes: checklist status and availability of Run/Skip/Restore; notifications/toasts for started, completed, blocked or failed events  
↓  
System action: Run moves through created/start/running/completed or failed states and persists a RunResult with status, exit code, duration, changed files and diff artifact metadata  
↓  
Visible post-run UI: Note item becomes DONE or BLOCKED; Environment Overview lists recent run status, duration, process state, result status and source-Note link; Usage aggregates run history; Background Processes exposes owned process/log state

Missing/awkward transition: there is no dedicated RunResult detail page. Full persisted result fields are implemented below the UI, while the user sees only distributed summaries.

## Result to Files/Diff

Run completes or fails  
↓  
Visible UI: completion/failure notification and aggregate run summaries  
↓  
User separately opens Files or the Terminal `Changes` tab  
↓  
Visible UI: workspace tree/status or generic changes truth panel

Missing/awkward transition: there is no verified result-scoped `Open changed files` or `Open diff artifact` action. The stored `changedFiles`/`diffArtifact` relationship is implemented but not exposed as a dedicated user-facing transition.

## Result back to Conversation

No direct current transition was found. A user can manually capture/select resulting material as Sources and create another Handoff, but RunResult → Conversation is not a first-class visible loop.

## Current end-to-end summary

```text
Conversation capture -> local Handoff snapshot
                                  (no direct dispatch)

Saved Note -> Executable + Profile -> Handoff Preview -> permission -> adapter Run
     -> Note status + notification + Environment/Usage summaries
     -> manually inspect Terminal/Files
     -> manually assemble new Sources/Handoff if returning to Conversation
```
