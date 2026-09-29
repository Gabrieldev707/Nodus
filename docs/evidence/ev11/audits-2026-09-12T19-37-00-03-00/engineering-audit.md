# EV11 Engineering Audit — initial

Status: **FAIL — mandatory findings open**  
Mode: read-only inspection; no production file was edited during this audit.

## Confirmed

- Domain schemas are bounded and strict; layout application filters stale node/frame references and never recreates content.
- Source and operational-copy hashes match for the 22-file EV11 scope inspected before audit.
- The null/undefined target distinction prevents selection fallback from opening Focus/Quick Look after an explicit close.
- Stable preference dispatch removed the App/Canvas rerender loop; the valid 12-segment performance series reports all thresholds satisfied and zero added Canvas renders.
- Persistence/restart acceptance keeps layouts, favorites and drafts while leaving transient Focus/Quick Look closed and not respawning runtime resources.

## Mandatory findings

### EV11-ENG-001 — MAJOR — OPEN

Requirement: durable, deterministic mutations with visible failure and no dropped user action.  
Evidence: Layout/Favorite handlers use `void onPreferences(...)`. `useNavigation.transition` returns `false` while another transition is active, so a rapid second mutation can be silently discarded; dialogs do not expose pending/error state.  
Required correction: await/serialize spatial preference mutations, prevent overlapping controls, keep the dialog open on failure and present an actionable error.

### EV11-ENG-002 — MAJOR — OPEN

Requirement: modal Focus surfaces must contain keyboard focus and return it safely.  
Evidence: the generic `FocusMode` traps Tab, but its Diagram branch returns `DiagramEditor` early. `DiagramEditor` declares `aria-modal=true` and handles Escape, yet has no Tab containment or deterministic initial focus.  
Required correction: add focus containment and initial focus to the existing EV6 editor without creating a second Diagram system; verify Escape/input ownership and return to the originating control.

### EV11-ENG-003 — MAJOR — OPEN

Requirement: editor/PTY/input keyboard ownership wins over global shortcuts.  
Evidence: post-fix acceptance `acceptance-2026-09-12T22-48-28.832Z` failed because `focus.exit` had `allowInInput: true`; the window-capture dispatcher closed Diagram Focus before the title editor could consume Escape as an edit-cancel/blur action.  
Required correction: do not dispatch global Focus exit from a keyboard owner and make the generic Focus container preserve input/editor/PTY Escape events.
