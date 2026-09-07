# Task 1 — EV3 structural Core

Read this first; it is your requirements. Write full report to `docs/evolution/EV_GATE3_CORE_REPORT.md`. Source is C:\Users\gabriel\OneDrive\Documents\ChatGPT\Nodus; operational dependencies C:\Dev\Nodus. Use apply_patch in source, explicit owned-file copy to operational via escalation; run focused pnpm tests there. Do not commit (unborn repository), do not spawn agents. Use TDD and capture RED/GREEN commands/output. Preserve all existing tests and baseline migrations. No renderer component edits.

## Binding requirements

EV1/EV2 frozen PASS; six NodeTypes unchanged. Frame spatial only. Keep node rows, process identities, content, connections and historical references when visually removed. No automatic lifecycle/permissions/handoff effects. No external provider calls, private data, user app termination, destructive changes or future modules.

## Public contract — use these names

Export from domain new `canvas-structure.ts`:

```
CanvasItem = { id: string; type: NodeType; position: {x:number;y:number}; size:{width:number;height:number}; frameId:string|null }
CanvasFrame = { id:string; title:string; position:{x:number;y:number}; size:{width:number;height:number} }
CanvasPreferences = { background:'DOTS'|'GRID'|'PLAIN'; intensity:number; minimap:boolean; snap:boolean }
CanvasStructure = { nodes: CanvasItem[]; frames: CanvasFrame[]; preferences:CanvasPreferences }
CanvasDocument = { projectId:string; version:number; structure:CanvasStructure; updatedAt:string }
CanvasCommitInput = { projectId:string; expectedVersion:number; structure:CanvasStructure }
CanvasRuntimeItem = { nodeId:string; kind:string; status:string; canStop:boolean }
```

Use Zod strict schemas (export `canvasStructureSchema`, `canvasCommitInputSchema`), UUID identities, finite positions ±1e6. No old 1200×900 UI max; finite numeric safety max1e6. Minimum dimensions exported `NODE_MIN_SIZE` map: CONVERSATION260×160, TERMINAL260×160, NOTE220×120, DIAGRAM240×160, FILES240×160, BROWSER280×180; Frame minimum320×220. Existing280×180 baseline remains valid. Preferences default DOTS, intensity0.35, minimaptrue,snaptrue; intensity0..1. Maximum5000nodes/1000frames as data safety, title trimmed1..200. Unique all node/frame IDs, frameId only existing frame; no frame-parent field (reject nesting/cycles via strict schemas). Existing legacy size schema should remove old upper caps while service applies correct per-type minima without invalidating baseline.

Expose Core `canvasStructure` service and renderer `window.nodus.canvasStructure`:

```
snapshot(projectId:string): Promise<CanvasDocument> // sync Core allowed
commit(input:CanvasCommitInput): Promise<CanvasDocument>
runtime(projectId:string): Promise<CanvasRuntimeItem[]>
stopNode(input:{projectId:string;nodeId:string}): Promise<void>
```

Snapshot with no document bootstraps from existing legacy node rows, frameIdnull, version0; no process spawn. Atomic commit must validate project, expected version, all memberships, existing node ownership/type immutable, and geometry; transaction creates missing node rows (UUID supplied from renderer), updates geometry only on existing rows, writes incremented version document. Never alter config/visualState/content/runtime on commit. Omitted nodes are visually hidden, not hard-deleted. Undo reintroduces same IDs. Legacy Canvas snapshot remains unchanged so renderer can retrieve node metadata/edges; structure determines visibility. Stored connection records untouched and shown only when endpoints visible. Failed commit rolls back all node/document changes. Support existing legacy creation/geometry API without invalidating previous gates.

Add migration0004 table canvas_documents referencing project with version/document/updatedAt, repository follows existing native SQLite/Drizzle patterns. Prefer transactions at repository boundary; no independent renderer writes. Schema version/checkpoint foundation, not full persisted time travel.

Runtime API must not read entire geometry/nodes payload or output logs; narrow metadata from owned terminal/browser sessions. Reconcile stale sessions with existing Core rules so dead process is ORPHANED/STOPPED, neverACTIVE. stopNode validates ownership/project and stops only actually owned attached processes via existing managers, not arbitrary OS PIDs. Handle all attached live sessions, not only last. For managed provider jobs use existing cancellation if available; if unsafe/unavailable expose canStopfalse and reject explicit stop while Keep running stays possible. Do not contact a live external provider in tests. Stop changes runtime only; renderer subsequently commits visual removal. Undo never reverses a stop.

New commands through fixed validated GraphQL and trusted-sender IPC, mirroring EV2 navigation; no raw GraphQL renderer access, no broadened preload. Worker owns packages/domain,persistence,orchestration,core,graphql; Electron IPC/main wiring/preload; src/env.d.ts only. Controller owns other renderer/scripts/docs. Read exact files with rg --files before path assumptions.

## Tests / report

TDD: domain bad ids/NaN/negative/minimum/freeresize/crossmembership/duplicate/nesting; native DB migration bootstrap/atomicrollback/conflict/reopen/hiddennode retained + config/content/connection untouched; Core crossproject/stop only owned/multiple sessions/stale restore/history norespawn; fixed IPC malformed/untrusted. Run covering oldCanvas and EV2 tests too. Report exact changed files, test commands+exit evidence and known limitations. Save full report, return concise status. Request missing interface context from controller, not human.
