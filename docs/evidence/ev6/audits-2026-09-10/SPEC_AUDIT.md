# EV6 Spec Audit

Date: 2026-09-10  
Mode: read-only audit; no production edits were made while this audit was performed.  
Authority: `MASTER_SPEC.md` sections 11 and 35, `NODUS_POST_MASTER_EVOLUTION_SPEC.md` sections 9, 30 and 32–34, EV0 R32/R33, `EV_GATE6_PLAN.md`, and the current EV6 implementation/evidence.

## Pre-fix decision

`FAIL — MANDATORY FINDING OPEN`

The expanded editor implements the approved drawing primitives, text, raster image references, multiselect, alignment/distribution, resize/rotation, local history, zoom/pan, explicit save, deterministic V2 export and restart restoration. Domain and rendering paths keep `DiagramEdge` separate from operational `Connection`; native evidence confirms Diagram relationships do not change the operational Connection count. The valid preregistered performance series passes all six segments.

## Findings

### EV6-SPEC-001 — HIGH — R32 / Evolution §9 critical invariant — mandatory

The compact Diagram inspector still titles the documentary edge list `Connections` and exposes it as an editing command surface. The approved specification requires Diagram relationships and operational Connections to have separate data, rendering, inspector and command language. This label creates a direct semantic collision even though the underlying types remain separate.

Required correction: rename the compact surface and its accessible labels to `Relationships`, expose line/arrow kind and relationship label without operational terminology, and preserve Diagram-only save behavior.

### EV6-SPEC-002 — MEDIUM — R33 / Evolution §9 frames/groups + copy/duplicate — mandatory

Selecting a frame/group and invoking Duplicate copies only the frame because `duplicateDiagramSelection` expands only explicit selection, while delete already expands descendants. A grouped Diagram object therefore loses its members when copied.

Required correction: duplicate the selected frame and all transitive descendants, preserve/remap parent links and relationships whose endpoints are duplicated, and verify with a structural test.

## Conforming evidence

- `benchmark-2026-09-10T02-51-00.631Z/result.json`: valid 6/6 performance series.
- `native-2026-09-09T22-35-44.389Z/result.json`: structured tools/interactions, V2 persistence/export, restart, Handoff/Connection separation.
- `quality-2026-09-10T03-00-26.516Z/result.json`: typecheck/lint/tests/build/smoke PASS.
- `regression-2026-09-10T03-04-06.523Z/result.json`: EV1–EV5 native regression PASS.

Re-audit is required after the two mandatory findings are corrected.

## Re-audit

`PASS — 2026-09-10`

- `EV6-SPEC-001 RESOLVED`: the compact Diagram surface now uses `Relationships`, exposes LINE/ARROW and label metadata, and remains Diagram-only. Native acceptance verifies the operational Connection count is unchanged.
- `EV6-SPEC-002 RESOLVED`: selected frames duplicate all transitive descendants and remap internal Diagram relationships and parent references.
- No frozen requirement was changed. R32/R33 and the §9 critical invariant are satisfied by current source plus final native/performance/regression evidence.
