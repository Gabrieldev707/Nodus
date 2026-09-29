# EV11 Spec Audit — initial

Status: **FAIL — mandatory finding open**  
Mode: read-only inspection; no production file was edited during this audit.  
Authority: `MASTER_SPEC.md`, `NODUS_POST_MASTER_EVOLUTION_SPEC.md` §§3, 5, 7, 17, 22, 23, 28–31, EV0 R26/R27/R48/R49/R55, and the explicit EV11 authorization.

## Confirmed

- Focus covers the six frozen node types, keeps Canvas mounted, restores viewport/selection/Inspector state, and does not own process lifecycle.
- Quick Look is transient/read-mostly, closes with Space/Escape, and input/editor/PTY ownership wins.
- Layout data is project-scoped presentation state and excludes auth, Run state and process identity; applying it updates only existing structure/presentation.
- Favorites are stable references in Project Context/Command Palette/context actions and no permanent sidebar section was added.
- Notification deep links resolve Project → Session → Canvas → entity and may request Focus without creating an entity.
- Conversation remains provider-neutral and explicitly reports missing bridge capabilities instead of simulating remote history or responses.

## Mandatory finding

### EV11-SPEC-001 — MAJOR — OPEN

Requirement: Evolution §22 and explicit EV11 registry list (`Add Favorite`, `Remove Favorite`).  
Evidence: `SpatialNavigation.tsx` registers one state-dependent `favorite.toggle` command, while toolbar/context actions call spatial functions directly. There are no distinct centrally addressable add/remove commands.  
Required correction: expose deterministic add and remove command identities with accurate enabled predicates, retain a single target resolver, and verify Palette behavior for both states.

## Non-blocking capability boundary

`EV11-LIMIT-QL-001`: the current universal selection is a Canvas node identity. Quick Look provides real Note, Diagram, Files tree, Browser observation, Terminal state/scrollback and Conversation bridge state. It does not invent an independent selection model for individual EV7 Source/RunResult/diff/image entities. The authorization says these previews are available “conforme capacidade”; this limitation must remain explicit and can be expanded when those entities have a stable global selection/navigation contract.

