# Implementation Map

## Launcher

- `apps/desktop/src/execution/ExecuteWithDialog.tsx`: three-card primary surface, instruction, collapsed Advanced profile configuration, canonical preview/start IPC.
- `apps/desktop/src/execution/run-presentation.ts`: pure executor-choice/default-profile selection.
- API audit: no direct provider adapter, secure provider configuration, or credential-vault integration exists. This round therefore exposes only the explicit unconfigured boundary and performs no API call.

## Run hierarchy

- `apps/desktop/src/execution/run-presentation.ts`: canonical status, duration, material-change metric, and deterministic failure reason.
- `apps/desktop/src/execution/RunWorkspace.tsx`: operational primary state/actions plus collapsed technical Details.
- `packages/orchestration/src/structured-run-service.ts`: unchanged canonical Run/Profile/Handoff ownership.

## Connections

- `apps/desktop/src/canvas/connection-gesture.ts`: unchanged deterministic magnetic acquisition plus pure preview path/mask geometry.
- `apps/desktop/src/canvas/CanvasSurface.tsx`: one controlled preview for native and explicit drag, XYFlow default preview suppressed, node-card occlusion mask, unified cleanup.
- `apps/desktop/src/canvas/SemanticEdge.tsx`: unchanged final-edge routing and state language.

## Icons and density

- `apps/desktop/src/icons.tsx`: reusable 16/20/24 icon classes and restrained executor letterform glyphs.
- `apps/desktop/src/appearance/primitives.css`: centralized SVG geometry, icon sizing, vertical alignment and glyph frames.
- `apps/desktop/src/styles.css`: shared IconButton/Inspector icon-button centering.
- `apps/desktop/src/canvas/inspector.css`: reduced label/value row density on touched Inspector properties.

EV13 and EV14 remain `NOT STARTED`.
