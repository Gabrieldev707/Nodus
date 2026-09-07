# Nodus Gate 4 Codex CLI Adapter Implementation Plan

**Goal:** Validate the provider-neutral execution architecture with one real installed official coding CLI while preserving its own authentication flow.

**Architecture:** `CodexAdapter` remains inside `@nodus/terminal-runtime`, owns Codex-specific command construction and observable state, and delegates PTY lifecycle to ProcessManager. Core resolves it by adapter ID; Handoff/Run services stay provider-neutral.

**Constraints:** Never request, inspect, copy, or persist provider credentials. Do not broaden to Claude/Gemini until Codex passes. Record uncertain waiting-state semantics as a limitation rather than infer from prose.

## Tasks

- [x] Capture the installed official Codex CLI version/help contract.
- [x] Write RED tests for availability, command construction, explicit Handoff transport, output, interrupt, and termination mapping.
- [x] Implement CodexAdapter with provider-specific logic isolated from Core.
- [x] Generalize RunService completion observation without leaking Codex conditions into business logic.
- [x] Validate a real authenticated Codex CLI launch in an isolated temporary project using a harmless explicit Handoff.
- [x] Run all quality gates, record limitations, and advance only on PASS.
