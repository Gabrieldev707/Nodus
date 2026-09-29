# EV6 Engineering Audit

Date: 2026-09-10  
Mode: read-only audit; no production edits were made while this audit was performed.  
Authority: Master Spec, post-MASTER Evolution Spec, EV0 R32/R33/R35/R51/R53/R63/R64, `EV_GATE6_PLAN.md`, current source, tests and recorded runtime evidence.

## Pre-fix decision

`FAIL — MANDATORY FINDINGS OPEN`

The implementation has explicit V2 schema/migration boundaries, project-scoped artifact references, trusted IPC sender checks, optimistic versions, stable ids, bounded persisted collection sizes, local high-frequency interaction state and deterministic text export. The valid benchmark and quality suite show no confirmed performance regression.

## Findings

### EV6-ENG-001 — HIGH — structural integrity — mandatory

The schema rejects a self-parent and a missing parent but accepts longer parent cycles such as `a → b → a`. Cyclic hierarchy makes frame/group traversal ambiguous and can break future deterministic operations.

Required correction: reject every parent cycle during `saveDiagramInputSchema` validation and add focused cycle/non-cycle tests.

### EV6-ENG-002 — HIGH — artifact integrity — mandatory

`importDiagramAsset` hashes bytes read into memory and then copies the source path again. If the source changes between those operations, the stored bytes can differ from both the hash in `artifactRef` and the recorded byte length. File extension alone also determines MIME, so a renamed non-image is accepted.

Required correction: validate supported raster magic bytes against the extension/MIME and write the already-validated byte buffer to the digest target. Add tests for signature mismatch and exact stored-byte roundtrip.

### EV6-ENG-003 — MEDIUM — group operation semantics — mandatory

Group deletion traverses descendants, but group duplication does not. The asymmetry produces a structurally valid yet semantically incomplete copy and omits internal descendant relationships.

Required correction: expand the duplicate set transitively and remap every duplicated parent/edge reference; cover nested groups.

## Non-blocking observations

- Imported artifacts can remain unreferenced if the user cancels the Diagram edit after choosing an image. This is bounded local storage debt and should be handled by the later artifact lifecycle/backup gate; it does not weaken the saved Diagram contract.
- SVG element keyboard traversal is incomplete. EV6 toolbar and global commands are keyboard accessible, while full accessibility closure remains scheduled by EV0 R56 through EV13.

Re-audit is required after all mandatory findings are corrected.

## Re-audit

`PASS — 2026-09-10`

- `EV6-ENG-001 RESOLVED`: schema traversal rejects transitive cycles and accepts nested acyclic groups.
- `EV6-ENG-002 RESOLVED`: raster magic bytes must match the selected type; the exact validated buffer is written to its digest path and revalidated when loaded.
- `EV6-ENG-003 RESOLVED`: duplicate expands transitive descendants and remaps parent/edge identities.
- Focused correction suite: 15/15 PASS. Final full suite: 66 files / 210 tests PASS with 3 existing opt-in skips. Typecheck, lint, build and Electron smoke PASS.
- The final CSS correction did not alter domain authority. Because it touched measured Diagram rendering, the complete preregistered benchmark was rerun and passed with every segment valid.
