# EV6 UX Audit

Date: 2026-09-10  
Mode: read-only audit; no production edits were made while this audit was performed.  
Authority: Master Spec, post-MASTER Evolution Spec sections 2, 8, 9, 23 and 30, EV0 R32/R33/R56, `EV_GATE6_PLAN.md`, current UI and rendered evidence.

## Pre-fix decision

`FAIL — MANDATORY FINDINGS OPEN`

The expanded editor presents a focused technical canvas with a compact SVG toolbar, persistent property panel, explicit save/status, recognizable primitives, zoom controls and a clear exit. Native interactions confirm direct text editing, selection, group/alignment, relationships and return to Canvas.

## Findings

### EV6-UX-001 — HIGH — theme evidence validity — mandatory

The three recorded files `diagram-light.png`, `diagram-graphite.png` and `diagram-true-black.png` are visually identical. The capture harness changed only `data-theme`; it did not run the actual appearance application that updates theme tokens. These images therefore do not prove EV6 rendering in Graphite or True Black.

Required correction: make the native acceptance use the real persisted appearance path, reload/remount as required, capture each resolved theme, assert the resolved `data-theme` and distinct surface token values, and visually review the new images. The current images remain preserved as invalid theme evidence.

### EV6-UX-002 — HIGH — Diagram terminology and edit coherence — mandatory

The compact inspector calls Diagram relationships `Connections`, while the expanded editor correctly says `Relationships`. It also offers only the four legacy element kinds even when the document contains the new EV6 kinds, and gives no relationship kind/label controls. Moving between the two surfaces is consequently inconsistent and can mislead users about operational behavior.

Required correction: use `Relationships` consistently, list all structured kinds or constrain the compact surface to safe metadata editing, and expose the documentary relationship type/label clearly.

## Non-blocking observations

- Relationship labels can become visually weak when they overlap pale grouped shapes; the outline keeps them readable in the reviewed light capture, but broader contrast/placement tuning should remain part of EV13 accessibility/final polish.
- Whiteboard objects remain pointer-first. Toolbar buttons, save/close, undo/redo and global shortcuts are keyboard operable; full spatial object keyboard navigation remains an EV13 accessibility item under R56.

Re-audit requires fresh, visibly distinct theme captures and correction of compact/expanded terminology.

## Finding discovered during post-fix visual re-audit

### EV6-UX-003 — HIGH — True Black readability — mandatory

The corrected real-theme capture exposed transparent TEXT and FRAME labels rendered with the persisted light-theme default `#17191d`, making `PostgreSQL`, `Frame` and `Group` labels nearly invisible in True Black. This was not observable in the invalid, visually identical pre-fix theme captures.

Required correction: render labels on transparent TEXT and FRAME elements with the active semantic text token while preserving persisted Diagram content/style data. Rebuild, recapture all themes and rerun the performance series because the rendering CSS changes.

## Re-audit

`PASS — 2026-09-10`

- `EV6-UX-001 RESOLVED`: final native acceptance applies real persisted appearance settings, asserts resolved theme and distinct `--canvas` values, and records visibly different Light, Graphite and True Black images.
- `EV6-UX-002 RESOLVED`: compact and expanded Diagram surfaces consistently use Relationship language; compact controls preserve every EV6 kind plus line/arrow and label metadata.
- `EV6-UX-003 RESOLVED`: transparent TEXT and FRAME labels use the active semantic text token and remain readable in the inspected Graphite/True Black captures.
- Final native acceptance `native-2026-09-10T03-45-29.950Z` PASS; final post-rendering benchmark `benchmark-2026-09-10T03-46-21.911Z` PASS; no mandatory UX finding remains open.
