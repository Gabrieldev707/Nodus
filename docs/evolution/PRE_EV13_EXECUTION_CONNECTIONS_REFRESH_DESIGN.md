# PRE-EV13 Execution and Connections Refresh Design

**Status:** APPROVED by the human owner on 2026-09-28

## Scope

This design implements only the approved pre-EV13 evolution deltas:

1. Distinguish normal Terminal usage from structured AI CLI Runs.
2. Make Canvas connection creation discoverable, forgiving, deterministic, and cleanly cancellable.

EV13 and EV14 remain not started. EV12 evidence and debt classifications remain unchanged.

## Execution architecture

Terminal remains the raw project-owned shell/PTY surface. A structured AI CLI execution is represented as a Run and reuses the existing Execution Profile, Handoff, RunService, adapter, permission, process, result, artifact, and notification infrastructure.

The renderer gains an `Execute with...` launcher and a Run workspace. The launcher is available from the Command Palette, saved Notes, and confirmed local Handoffs. It presents only adapters reported by the existing catalog and displays executor, profile, applicable model, compiled-context summary, and workspace scope before dispatch.

A narrow orchestration facade prepares a generic immutable Handoff, snapshots the selected profile, and starts the existing RunService. It returns a Run handle after the existing `onCreated` callback instead of waiting for completion. It does not introduce a second Run state machine or PTY manager.

The Run workspace polls bounded structured state. It represents canonical Run states exactly: CREATED, STARTING, RUNNING, WAITING_FOR_INPUT, COMPLETED, FAILED, and INTERRUPTED. BLOCKED remains an Executable Checklist Item state and is never presented as a canonical Run status.

Run results contain only persisted deterministic information. Actions are capability-gated:

- View Diff when a diff artifact is safely readable.
- Open Files when the project has a Files node.
- Open Terminal when the backing session belongs to a Terminal node.
- View Log when a bounded managed log exists.
- Continue in Conversation only by preparing the existing deterministic result text for an eligible local Conversation/Handoff path. It never creates a provider chat or dispatches implicitly.

Executable Note retains its current lifecycle and default-profile protections. Its current execution path is evolved to expose the Run identity and Run workspace without replacing its checklist state machine.

## Connection architecture

React Flow remains authoritative for rendering. A small pure connection-gesture model calculates compatible targets and the nearest deterministic screen-space acquisition candidate. Compatibility uses the same self/duplicate/project contract as persistence.

Visible handles remain restrained. CSS expands their interaction area and reveals them on hover, selection, and Edit mode. During a gesture, compatible nodes receive restrained emphasis; incompatible nodes never receive the connectable treatment.

The transient gesture owns source, pointer, acquired target, and phase. One cleanup operation clears every transient field after Escape, empty release, invalid release, mode change, success, or error. Raw handle drag released on empty Canvas cancels. The existing explicit `Connect from this node` command may continue to open the create-destination interaction on empty Canvas.

Connection deletion is added through validated Core and IPC boundaries. Connection create/delete actions participate in the Canvas editor's existing undo/redo command ownership. Reconnect is not currently supported and remains explicitly NOT SUPPORTED rather than simulated.

## Isolation and evidence

The current EV4-EV12 implementation exists in a dirty normal checkout and is not represented by HEAD. Creating a worktree from HEAD would omit the implementation being evolved. Work therefore proceeds in-place with surgical patches, no cleanup of unrelated files, and no commit, push, or deploy.

Native Electron capture remains blocked by the already-recorded startup debt. Validation uses focused unit/integration/renderer tests and deterministic renderer evidence. The known native blocker may be recorded but is not investigated or retried.

