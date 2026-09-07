# Nodus Gate 2 PTY and Session Runtime Implementation Plan

**Goal:** Run real interactive project shells under Core ownership with durable logs, bounded memory, explicit control, subscription streaming, and basic resource samples.

**Architecture:** A new `@nodus/terminal-runtime` package owns `node-pty`, session state, output fan-out, bounded scrollback, disk logging, and process controls. `ShellAdapter` implements the provider-neutral execution contract over that manager. Core composes the manager and exposes thin GraphQL operations/subscriptions without placing process authority in React or preload.

**Constraints:** No coding-provider integration, Handoff/Run orchestration, renderer terminal UI, arbitrary network listener, or claim of process survival after full app termination.

## Tasks

- [x] Define the execution adapter contracts and terminal runtime errors.
- [x] Write RED tests for bounded scrollback, output streaming, lifecycle, cleanup, interrupt, termination, and resource samples.
- [x] Implement platform shell capability detection and a testable PTY factory boundary.
- [x] Integrate real `node-pty` sessions with project-directory validation and append-only disk logs.
- [x] Implement and test `ShellAdapter` through the provider-neutral contract.
- [x] Add terminal metadata persistence/recovery and orphan detection.
- [x] Add GraphQL session operations and `terminalOutput` subscription over the in-process API.
- [x] Compose terminal runtime ownership into Core and prove continued operation independent of GraphQL request/component lifetime.
- [x] Execute all quality gates plus a real interactive PTY acceptance smoke and record exact evidence.
