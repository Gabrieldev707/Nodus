# EV7 UX Audit

Date: 2026-09-10  
Mode: read-only audit; no production edits were made while this audit was performed.  
Authority: Master Spec, post-MASTER Evolution Spec sections 2, 6, 11, 23 and 30, EV0 UX/accessibility requirements, `EV_GATE7_PLAN.md`, current UI and rendered Electron evidence.

## Pre-fix decision

`FAIL — MANDATORY FINDINGS OPEN`

Sources remain contextual inside the Inspector/Handoff surface; Canvas remains visible and primary. The UI exposes add/remove/select, drag affordance, origin preview, provenance details, missing/changed states, truthful estimated metrics, included/excluded context, Edit Context, Cancel, Send and historical inspection through progressive disclosure. The preview labels untrusted web data as never executed.

## Findings

### EV7-UX-001 — MEDIUM — form and state clarity — mandatory

The Source type `<select>` is wrapped directly by a label whose text also includes all option text, producing an ambiguous accessible name in native automation. Provenance state values are rendered as raw enum strings such as `AVAILABLE` and `MISSING`, while the rest of the surface uses human-readable labels.

Required correction: give the selector a stable explicit accessible name, render Source states in plain language, and retain the visible Type label.

### EV7-UX-002 — MEDIUM — historical evidence completeness — mandatory

The native acceptance proves exact historical reopen after restart, but its final screenshots do not show the historical dialog with exact content and manifest hash. The behavior is automated, yet the required visual review cannot assess this key progressive-disclosure state.

Required correction: capture the historical dialog while an exact item is open, inspect the rendered artifact, and preserve that image separately.

## Non-blocking observations

- The compact Inspector necessarily truncates long Source references; full origin is available through Details/Open origin and accessible labels.
- Full spatial keyboard navigation remains assigned to EV13. EV7 retains checkbox and button alternatives for every drag-dependent inclusion action.

Re-audit requires the form/state correction and fresh historical-dialog visual evidence.

## Re-audit decision

`PASS — ALL MANDATORY FINDINGS RESOLVED`

- `EV7-UX-001 RESOLVED`: the visible Type label is retained, the select now has the stable accessible name `Source type`, and technical state enums render as `Available`, `Changed since capture`, `Origin missing`, `Too large` and `Corrupt`.
- `EV7-UX-002 RESOLVED`: `native-2026-09-10T13-53-42.159Z/historical-exact.png` captures the Historical Handoff Context dialog with immutable serialization hash, per-item byte/hash data and the exact selected historical content. The image was visually inspected at original resolution; the modal is legible, clearly layered and keeps the Canvas context visible behind it.
- Native acceptance verifies button/checkbox alternatives for drag actions, and the final page-error list is empty.

No blocking or major UX findings remain open. EV13 retains whole-product accessibility work, and original Gate 10 retains final product polish.
