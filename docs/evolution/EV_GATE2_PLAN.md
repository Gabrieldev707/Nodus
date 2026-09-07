# EV-GATE 2 — Navigation & Continuity Implementation Plan

**Goal:** entregar navegação e sessões históricas seguras, preservando EV1 e parando antes de EV3.
**Architecture:** WorkSession é entidade Core/SQLite distinta de TerminalSession, Layout e Template. Guarda viewport, seleção, drafts e referências de histórico; não contém autoridade de spawn. Transporte novo usa operações GraphQL predefinidas atrás de IPC allowlisted. A sidebar e superfícies transientes consomem o Design System EV1 intacto.
**Tech Stack:** TypeScript strict, SQLite/Drizzle, GraphQL Yoga, Electron/React/XYFlow existentes, Vitest/Playwright; sem dependências novas previstas.
**Spec:** Master §§5/18/25/31/38/41/48/54/61; Evolution §§3/17/21/22/23; matriz EV0 R08–11/R47/R54–55; EV1_REPORT; pedido aprovado EV2.

## Constraints and decisions

- EV1 frozen PASS approved by user. Do not edit palette/tokens/fonts/primitives absent a proven regression.
- `visual presence ≠ live process`: restore never spawns, sends commands, reads private browser state or copies auth. Runtime truth is observed, never read from visual state.
- Session is historical work context; no permanent Sessions or Favorites page/section. Pins and Recents refer to WorkSessions.
- One primary Canvas per project. Restore viewport/selection/drafts, not independent canvases, layouts or templates. Node geometry and saved content remain project-authoritative; session drafts do not overwrite canonical Notes/Diagrams.
- New additive migration only; preserve previous migrations/history. Remove project means hide its Nodus navigation entry, not delete rows/history/folder. Reopen folder unhides it.
- Session references are project-validated UUIDs; retain Run/Handoff IDs, never clone historical executions. Restore returns observed terminal/browser status and historical execution metadata, preserving logs/results.
- Local profile is user-edited, not inferred from OS/private account; initials default NU for Nodus User. Optional bounded raster data URL avatar, no remote fetch/SVG.
- Narrow windows use effective icon rail without overwriting expanded preference. Overflow bounded and scrollable; footer remains reachable. Selected row alone gets rounded background.
- Central renderer CommandRegistry owns labels, aliases, enabled predicates, execute and shortcut dispatch for implemented commands. Menu, shortcut and transient Cmd/Ctrl+K reuse it; future commands remain absent.
- Settings search indexes only implemented Appearance/Profile/Navigation descriptors with scope labels; no future settings promises. GitHub/Integrations destinations explicitly show unimplemented/available local scope, no auth requests or fake connected state.
- Existing main has no HEAD/remote. Preserve in-place mirror/operational workflow with baseline backup, no commits/worktrees/remote changes. Do not restart user's dev instance.
- Original Gate 10 stays PARTIAL (GitHub integration, packaging, final polish). Stop after EV2 PASS.

## Tasks

- [x] 1. Read specifications/current files, hash baseline and run original suite. Backup: `C:\Users\gabriel\AppData\Local\Temp\nodus-ev2-baseline-74a10f8786fe45d08dfc6d349c488189`; 161 source/docs/config files match mirror/operational checkout. Baseline 122 tests PASS, 3 live skipped, 23.84 s.
- [x] 2. RED persistence/domain tests, then additive schema/repositories and WorkSessionService. Files: `packages/domain/src/work-session.ts`, `packages/persistence/src/navigation-repository.ts`, migration/schema/index, `packages/orchestration/src/work-session-service.ts`. API: `snapshot()`, `create(projectId)`, `save({id,expectedVersion,visual})`, `restore(id)`, `rename({id,title})`, `pin({id,pinned})`, `preferences(patch)`, `hideProject(id)`, `showProject(id)`. Reject invalid/cross-project references and stale versions; preserve state on disk failure. Tests include reopen/migration, no deletion, bounded recents and empty titles.
- [x] 3. Core/API/IPC vertical boundary and process reconciliation. Files: Core application, GraphQL api, `navigation-ipc.ts`, preload/env. GraphQL `navigationSnapshot` / `navigationCommand(inputJson)` returns JSON serialized validated DTOs. IPC only accepts discriminated navigation command; never arbitrary query/shell. Reconcile persisted live states against managed ownership on restore; RunService alone transitions stale runs. Test old active metadata, same-runtime death, real PTY stop, no respawn, cross-project denial, immutable history.
- [x] 4. RED command/search tests, then `src/navigation/command-registry.ts` and local scope-tagged settings descriptors. Test ranking by title/description/aliases/keywords, disabled execution, duplicate IDs, editable-input shortcut ownership. Implement transient searchable palette and command menu over same registry.
- [x] 5. Sidebar + profile + session controls. Files: new `src/navigation/*`, App, dedicated navigation.css consuming EV1 tokens; no changes to EV1 primitives. Expand/rail, persistent preference, narrow override, General, bounded Pins/Recents, fixed Settings/profile initials, editable local name/avatar, project hide/reopen, rename/new/pin Session, no permanent Session page. Failed save blocks switching/restoring rather than discarding draft.
- [x] 6. Canvas continuity integration only. Files: CanvasWorkspace and ContextInspector plus small draft context/hook. Persist viewport, selected inspector, Note/Diagram drafts with canonical base versions; flush queued visual state before switch/new/restore. Restore current primary Canvas with relevant visual state and historical references; no permission/layout/template snapshot. Tests prove revision conflicts, live truth and draft isolation.
- [x] 7. Deterministic full checks: `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`, EV1 smoke plus new isolated `capture-ev2.mjs`. Synthetic temp profile/db/workspaces only. Native matrix: three themes x three densities x expand/rail; narrow 960x640, many recents, empty lists, long names, keyboard, avatar fallback, project switching, pin/rename/restore/restart and dead process status. Preserve older PNGs; new timestamped evidence.
- [x] 8. Independent scoped review; fix real defects and repeat affected checks, whole regression before PASS. Inspect screenshots in three themes, record bundle/latency without large-canvas benchmark claim. Freeze ledger EV1 history; add EV2 implementation/test/evidence/limits report. Stop before EV3.

## Test oracles and execution

```ts
expect(restored.runtime.every(item => item.status !== 'ACTIVE')).toBe(true) // dead fixture only
expect(restored.session.visual.viewport).toEqual({ x: 125, y: -40, zoom: 1.2 })
expect(reopenedSession.title).toBe('Gate 2 — context')
expect(await registry.execute('disabled.command')).toBe(false)
expect(folderStillExistsAfterHide).toBe(true)
```

Execute inline with test-first checkpoints because Core/API/renderer continuity is tightly coupled. User explicitly authorized normal architectural implementation choices; no routine approval pause or commit is inferred. Review tests assert actual SQLite/GraphQL/Electron behavior rather than source-string shape.
