# EV11 Spatial Navigation & Focus Implementation Plan

> **Execution rule:** implement with test-first contracts, deterministic checks before audits, mandatory finding correction and re-audit, then full EV1–EV11 regression. Stop before EV12.

**Goal:** Let a user preview, focus, arrange and return to existing work through one stable target identity without duplicating content or changing process lifecycle.

**Architecture:** Extend the durable Navigation Preferences document with bounded, validated Workspace Layout and Favorite records. A single renderer target resolver feeds Command Palette, node context actions, notifications and the four EV11 surfaces. CanvasWorkspace owns transient Focus/Quick Look state and captures the exact return snapshot. Layout application changes only presentation fields of entities that still exist. Focus and Quick Look attach to existing services and drafts; they never create a second domain entity or restart Terminal/Browser lifecycle.

**Specs:** frozen `MASTER_SPEC.md`; `NODUS_POST_MASTER_EVOLUTION_SPEC.md` sections 3, 5, 7, 22, 23, 28, 29 and 31; EV0 matrix R26/R49; authorized EV11 instruction attached to this run.

## Frozen boundaries

- EV1–EV3 and EV5–EV10 remain frozen PASS.
- EV4 remains FAIL / PENDING CERTIFICATION; its waiver, anomalies and EV14 debt remain unchanged.
- Original Master Gate 10 remains PARTIAL.
- EV12+, final GitHub integration, packaging and final polish are excluded.
- Focus is presentation over the same stable node identity; unmount or exit cannot terminate/restart a PTY or Browser session.
- Quick Look is transient, read-mostly and never restored.
- Layout is presentation and cannot create/delete content, start/stop a process, dispatch a Handoff or execute a Run.
- Favorites are references and degrade safely when the target is absent.
- Space belongs to editors, inputs, composers, terminal and other keyboard owners before Quick Look.

## Tasks

- [x] Define tested bounded schemas and pure rules for stable targets, Favorites, layout capture/apply and stale-entity degradation.
- [x] Extend Navigation Preferences persistence compatibly so existing databases restore with empty EV11 collections.
- [x] Add one context-aware target resolver and central Command Registry entries for Enter/Exit Focus, Quick Look, Save/Apply/Update/Rename/Delete Layout and Add/Remove Favorite.
- [x] Implement Focus Mode for all six node types using existing Note/Diagram/Browser/Terminal/Conversation/Files capabilities and truthful provider degradation.
- [x] Integrate the EV6 expanded Diagram editor into the same Focus entry/exit path.
- [x] Implement transient Quick Look with safe Space/Esc behavior and supported previews.
- [x] Implement compact Layout and Favorite management through Canvas context/Palette without a permanent sidebar section.
- [x] Route notification and Favorite targets through the same navigation identity and optional Focus request.
- [x] Validate restart, deleted targets, project/session switching, crash-safe non-restoration of transient state and lifecycle preservation.
- [x] Add deterministic acceptance, performance and visual evidence scripts; run the complete gate before audits.
- [x] Run read-only Spec, Engineering and rigorous UX audits; fix mandatory findings test-first and re-audit.
- [x] Run final quality, smoke, EV1–EV11 regression and source/operational parity/integrity; update report and ledger; decide PASS/FAIL; stop before EV12.
