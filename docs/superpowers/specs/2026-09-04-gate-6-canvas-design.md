# Gate 6 Core Product Canvas Design

## Scope

Gate 6 implements the primary project Canvas with persisted nodes and connections, controlled pan/zoom, dragging, resizing, minimap, runtime status projection, and semantic Handoff direction. The initial taxonomy is exactly Conversation, Terminal, Note, Diagram, Files, and Browser. Files/Note/Diagram content editors and Browser runtime remain in their later gates.

## Architecture

The database and Core own Canvas truth. `NodeRepository` and `ConnectionRepository` persist domain entities; `CanvasService` validates mutations, enforces project/node ownership, and publishes typed events. The in-process GraphQL API exposes snapshot and mutation operations. Electron main converts a narrow, validated IPC contract into Core calls; preload exposes only that frozen Canvas API. React Flow is a controlled renderer and interaction engine, never the authoritative store.

Geometry changes apply optimistically in the renderer and persist at interaction boundaries (`onNodeDragStop` and resize end). A failed write restores the last Core snapshot and exposes a concise error. Connection creation is explicit, rejects cross-project/self/duplicate edges, and defaults to forward `IDLE` state. Runtime projection is derived from actual TerminalSession state where available and otherwise remains neutral.

## Visual system

`docs/product/VISUAL_IDENTITY.md` is authoritative. Pure Dark is the initial preference and Pure Light is selectable; both use the exact neutral tokens. The spatial field occupies the available workspace, nodes remain compact, and structural chrome stays quiet. A custom semantic edge renders direction/state and an optional 200 ms transfer pulse. Status color is never provider identity. SVG icons come from one Lucide family. Motion respects `prefers-reduced-motion`.

## Surface layout

```text
┌ expanded project navigation ┬ project header / Canvas · Activity ┐
│ projects                    │                                    │
│ general                     │  spatial nodes and semantic edges  │
│ local core state            │                                    │
│                             │                    minimap/controls │
└─────────────────────────────┴────────────────────────────────────┘
```

The empty state is embedded directly in open Canvas space and offers `Open project folder` or node creation as the next action. It contains no hero card, emoji, mascot, illustration, or welcome marketing copy.

## Verification

Unit tests cover schemas, ownership, geometry, duplicate connections, and persistence. GraphQL tests cover boundary validation. IPC tests cover the allowlisted channel contract. Renderer tests cover controlled state mapping and semantic status labels. A production Electron run must be exercised with persisted Core data, and rendered screenshots must be inspected in both Pure Dark and Pure Light before Gate 6 can be PASS.

