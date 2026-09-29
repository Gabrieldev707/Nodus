# Post-EV12 Product Checkpoint Inspection Plan

> **For agentic workers:** Execute inline as a read-only product inspection. Do not modify production code.

**Goal:** Document the current user-facing Nodus product and EV8 execution UX with a focused, provenance-labelled screenshot set and current-state flow/inventory.

**Architecture:** Combine one bounded launch of the actual current application with static source tracing and existing valid historical screenshots where native capture is unavailable. Every observation is labelled current-native, current-static, historical, or unproven.

**Tech Stack:** Electron, React, TypeScript, existing Nodus capture/evidence scripts, Windows UI automation.

**Spec:** `C:/Users/gabriel/.codex/attachments/05dea491-05fc-44bd-9a11-cd995527d700/Pasted text.txt`

## Global Constraints

- Inspection and evidence only; no production/CSS/refactor/feature changes.
- No EV12 reopening, EV13/EV14 implementation, benchmark, runtime/GPU investigation, commit, push, or deploy.
- Use actual implementation; never create fake/mock screens.
- If native runtime blocks capture, preserve the limitation and use clearly labelled historical evidence.

## Tasks

- [ ] Inventory current UI and EV8 execution paths from source and existing evidence.
- [ ] Make one bounded product launch/capture attempt without diagnostics or workaround.
- [ ] Select approximately 20-35 useful screenshots with provenance and avoid duplicate states.
- [ ] Create `CURRENT_EXECUTION_UX_FLOW.md`, the implementation inventory, observations, and `POST_EV12_PRODUCT_CHECKPOINT.md`.
- [ ] Verify artifact links, screenshot count, provenance labels, and absence of production changes.

## Review Focus

- Distinguish visible UI from backend-only implementation.
- Distinguish current evidence from historical screenshots.
- Do not infer provider/model UI from domain or service support alone.
- Mark incomplete transitions and unavailable states explicitly.
- Preserve EV12 waiver state and keep EV13/EV14 not started.
