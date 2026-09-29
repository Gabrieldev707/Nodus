# EV-GATE 6 — Diagram Whiteboard plan

Date: 2026-09-09  
Authority: Master Spec + post-MASTER Evolution Spec + EV0 matrix + explicit human EV6 authorization

## Gate boundary

Evolve the existing Diagram node into a structured technical whiteboard. EV6 preserves the existing deterministic Context/Handoff mechanism and keeps Diagram relationships in a separate domain and persistence model from Nodus operational Connections. It does not implement Sources, Execution Profiles, Executable Notes, Nodus Flow, complete Quick Look, Layouts or the complete Permission Center. EV7 must not start in this loop.

## Frozen implementation contract

- Tools: rectangle, rounded rectangle, ellipse, diamond, line, arrow, text, freehand, frame/group and image.
- Interactions: select, shift/marquee multiselect, move, resize, rotate, align, distribute, group, layer order, relationship labels, delete, duplicate, undo/redo, zoom/pan and direct text editing.
- The expanded editor uses the same Diagram document and history owner as its compact entry surface. Escape exits text editing first and then returns to the prior Canvas context.
- Keyboard commands are inert while an input, textarea or contenteditable text surface owns focus.
- High-frequency pointer/viewport/history state remains local to the Diagram editor and does not update the global Canvas store per frame.
- Images are copied into a project-scoped artifact area and persisted by validated relative reference. Image bytes are not stored in SQLite and no semantic description is invented.
- The persisted format is versioned and migrates legacy V1 elements deterministically. New elements have stable local ids, explicit geometry/style/order and optional parent/image/freehand data. Relationships use their own ids and element endpoints.
- `DiagramEdge` remains documentary data. It cannot create/update an operational `Connection`, trigger a Handoff, execute a process or change permissions.
- `NODUS_DIAGRAM_V2` exports deterministic, sorted text that is understandable without OCR or a language model. Existing immutable Handoff rows retain their captured export bytes after later Diagram edits.

## Pre-registered Diagram performance workload

Identifier: `EV6-DIAGRAM-PERF-V1`  
Harness contract: Window Validity Contract V2, with no recovery during a measured segment and no automatic retry or replacement.

Frozen document:

- 96 structured elements: 44 shapes, 16 text elements, 8 frames, 24 freehand elements with 24 points each and 4 image elements backed by deterministic local fixture artifacts.
- 160 internal Diagram relationships, split between line and arrow relationships, with 80 non-empty labels.
- Explicit geometry, rotation, style, z-order and stable ids on every element.

Measured sequence, exactly once per preregistered series:

1. `open` — load and render the persisted document in expanded mode.
2. `pan` — deterministic horizontal and vertical viewport movement.
3. `zoom` — deterministic zoom in/out around the whiteboard center.
4. `move` — move a 12-element selection.
5. `freehand` — append one 48-point stroke and render it.
6. `save` — persist the resulting structured document.

Frozen thresholds:

- `open`: <= 1,500 ms from command to stable rendered surface.
- `pan`, `zoom`, `move`, `freehand`: measured animation minimum >= 30 fps and p95 frame duration <= 50 ms.
- `save`: <= 1,000 ms from explicit Save to confirmed new persisted version.
- No renderer page error, invalid endpoint, missing asset, lost element or window-invalid segment.

Classification:

- A segment is evaluable only when its entire Window Validity Contract record is valid.
- Any invalid segment makes the preregistered series `BENCHMARK_INVALID`; it cannot PASS or FAIL performance.
- Any valid threshold miss is `PERFORMANCE_FAIL` and blocks EV6 PASS.
- All six valid passing segments are required for `DETERMINISTIC PERFORMANCE GATE = PASS`.

## Deterministic gate sequence

1. Domain/schema migration, structured model and pure operation tests.
2. Persistence, restart, asset reference, export and immutable Handoff snapshot tests.
3. Native functional acceptance for every required tool and interaction in Pure Light, Graphite and True Black.
4. Full typecheck, lint, suite, build, Electron smoke and EV1–EV5 regression.
5. Run the preregistered Diagram benchmark under the frozen Window Validity Contract.
6. Only after the deterministic gate passes: Spec Audit, Engineering Audit and UX Audit.
7. Correct mandatory findings and rerun every affected check, including performance when a fix can affect it.
8. Close report, evidence, integrity and ledger. Stop before EV7.

## PASS rule

EV6 can PASS only after the complete deterministic gate, valid performance series, three audits, resolution of mandatory findings, final regression, persistence/restart proof, visual review in all three frozen themes and evidence/integrity closure. EV1–EV3 and EV5 remain PASS; EV4 remains FAIL / PENDING CERTIFICATION with both approved debts unchanged; original Gate 10 remains PARTIAL.
