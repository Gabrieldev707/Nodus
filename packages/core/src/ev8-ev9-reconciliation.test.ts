import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import type { Run, TerminalSession } from '@nodus/domain'
import { afterEach, describe, expect, it } from 'vitest'

import { createCoreApplication } from './application.js'

const roots: string[] = []
afterEach(async () => { await Promise.all(roots.splice(0).map(root => rm(root, { recursive: true, force: true }))) })

describe('EV8 to EV9 retrospective integration', () => {
  it('projects immutable successful and failed Shell Runs through Environment, Activity and Usage', async () => {
    const root = await mkdtemp(join(tmpdir(), 'nodus-ev8-ev9-')); roots.push(root)
    const core = createCoreApplication({ databasePath: join(root, 'nodus.sqlite'), artifactsRoot: join(root, '.data') })
    core.start()
    try {
      const project = await core.projectService.create({ name: 'EV8 EV9', workspacePath: root })
      const node = await core.canvasService.createNode({ projectId: project.id, type: 'NOTE', position: { x: 0, y: 0 }, size: { width: 320, height: 220 } })
      const note = await core.contextSurfaces.saveNote({
        projectId: project.id, nodeId: node.id,
        markdown: '- [ ] node -e "process.exit(0)"\n- [ ] node -e "process.exit(7)"', expectedVersion: null,
      })
      const source = await core.sources.create({
        projectId: project.id, type: 'CONVERSATION_SELECTION', origin: 'conversation',
        locator: { reference: 'ev7-selection' }, content: 'EV7 immutable selection', selected: true,
      })
      const profiles = await core.execution.listProfiles(project.id)
      const quick = profiles.find(profile => profile.kind === 'QUICK')!
      const custom = await core.execution.saveProfile({
        projectId: project.id, id: null, name: 'Retrospective Shell', kind: 'CUSTOM', executorId: 'shell',
        model: null, reasoningMode: null, sandboxMode: null, permissionMode: null, isDefault: true, expectedVersion: null,
      })
      await core.execution.configureNote(project.id, note.id, true, custom.id, 'MANUAL')
      const [successItem, failureItem] = core.execution.note(project.id, note.id).items

      const successPreview = await core.execution.previewItem(project.id, note.id, successItem!.id)
      expect(successPreview.snapshot.items.map(item => item.content)).toEqual([
        'node -e "process.exit(0)"', 'EV7 immutable selection',
      ])
      const success = await core.execution.executeItem(project.id, note.id, successItem!.id, successPreview.previewId)
      expect(success).toEqual([expect.objectContaining({ status: 'DONE' })])

      const storedSuccess = core.repositories.runs.get(success[0]!.runId!)!
      const frozenConfig = structuredClone(storedSuccess.executionConfig)
      const frozenHandoff = structuredClone(core.handoffService.snapshot(success[0]!.handoffId!))
      await core.execution.saveProfile({ ...quick, isDefault: true, expectedVersion: quick.version })
      const editedCustom = await core.execution.saveProfile({ ...custom, name: 'Edited after Run', isDefault: false, expectedVersion: custom.version })
      core.execution.deleteProfile(project.id, editedCustom.id)
      await core.sources.remove(project.id, source.id)
      expect(core.repositories.runs.get(storedSuccess.id)?.executionConfig).toEqual(frozenConfig)
      expect(core.handoffService.snapshot(success[0]!.handoffId!)).toEqual(frozenHandoff)

      await core.execution.configureNote(project.id, note.id, true, quick.id, 'MANUAL')
      const failurePreview = await core.execution.previewItem(project.id, note.id, failureItem!.id)
      const failure = await core.execution.executeItem(project.id, note.id, failureItem!.id, failurePreview.previewId)
      expect(failure).toEqual([expect.objectContaining({ status: 'BLOCKED', lastReason: 'Exit code 7' })])

      const storedFailure = core.repositories.runs.get(failure[0]!.runId!)!
      expect(storedFailure.status).toBe('FAILED')
      expect(core.repositories.results.getByRun(storedFailure.id)).toMatchObject({ status: 'FAILED', exitCode: 7 })
      expect(core.repositories.results.getByRun(storedSuccess.id)).toMatchObject({ status: 'COMPLETED', exitCode: 0 })

      const environment = await core.environmentService.snapshot(project.id)
      expect(environment.runs).toEqual(expect.arrayContaining([
        expect.objectContaining({ id: storedSuccess.id, checklistItemId: successItem!.id, noteId: note.id, targetNodeId: node.id, status: 'COMPLETED', executorId: 'shell', resultStatus: 'COMPLETED', liveProcess: false }),
        expect.objectContaining({ id: storedFailure.id, checklistItemId: failureItem!.id, noteId: note.id, targetNodeId: node.id, status: 'FAILED', executorId: 'shell', resultStatus: 'FAILED', liveProcess: false }),
      ]))
      expect(environment.processes.filter(process => process.kind === 'TERMINAL').flatMap(process => process.runIds)).toEqual(expect.arrayContaining([storedSuccess.id, storedFailure.id]))
      expect(environment.activity.filter(event => ['RUN_COMPLETED', 'RUN_FAILED', 'CHECKLIST_ITEM_COMPLETED', 'CHECKLIST_ITEM_BLOCKED'].includes(event.type)))
        .toEqual(expect.arrayContaining([expect.objectContaining({ targetNodeId: node.id })]))

      const usage = await core.usageService.snapshot()
      expect(usage.runs).toEqual([expect.objectContaining({ projectId: project.id, total: 2, active: 0, completed: 1, failed: 1, interrupted: 0, executors: ['shell'] })])
      expect(usage.context[0]).toMatchObject({ prepared: { handoffs: 2 }, transferred: { handoffs: 2 } })
    } finally { await core.stop() }
  }, 30_000)

  it('turns orphaned EV8 work into one durable INTERRUPTED result and truthful EV9 projections', async () => {
    const root = await mkdtemp(join(tmpdir(), 'nodus-ev8-ev9-restart-')); roots.push(root)
    const databasePath = join(root, 'nodus.sqlite')
    const first = createCoreApplication({ databasePath, artifactsRoot: join(root, '.data'), clock: () => '2026-09-11T14:00:00.000Z' })
    first.start()
    const project = await first.projectService.create({ name: 'Restart', workspacePath: root })
    const node = await first.canvasService.createNode({ projectId: project.id, type: 'NOTE', position: { x: 0, y: 0 }, size: { width: 300, height: 200 } })
    const note = await first.contextSurfaces.saveNote({ projectId: project.id, nodeId: node.id, markdown: '- [ ] interrupted work', expectedVersion: null })
    const item = first.execution.note(project.id, note.id).items[0]!
    const profile = (await first.execution.listProfiles(project.id)).find(value => value.kind === 'QUICK')!
    await first.execution.configureNote(project.id, note.id, true, profile.id, 'MANUAL')
    const terminal: TerminalSession = {
      id: '10000000-0000-4000-8000-000000000101', projectId: project.id, nodeId: null, status: 'ACTIVE', cwd: root,
      processId: 424242, logPath: join(root, 'orphan.log'), createdAt: '2026-09-11T13:58:00.000Z', updatedAt: '2026-09-11T14:00:00.000Z',
    }
    first.repositories.terminals.insert(terminal)
    const config = await first.executionProfiles.snapshot(profile.id)
    const run: Run = {
      id: '10000000-0000-4000-8000-000000000102', projectId: project.id, terminalSessionId: terminal.id, handoffId: null,
      adapterId: 'shell', status: 'RUNNING', startedAt: '2026-09-11T13:59:00.000Z', completedAt: null, exitCode: null,
      logPath: terminal.logPath!, metadata: { contextPath: join(root, 'context.txt') }, executionConfig: config,
      createdAt: '2026-09-11T13:59:00.000Z', updatedAt: '2026-09-11T14:00:00.000Z',
    }
    first.repositories.runs.insert(run)
    first.repositories.executableNotes.updateItem({ ...item, status: 'RUNNING', runId: run.id, updatedAt: '2026-09-11T14:00:00.000Z' })
    first.database.close()

    const reopened = createCoreApplication({ databasePath, artifactsRoot: join(root, '.data'), clock: () => '2026-09-11T14:01:00.000Z' })
    reopened.start()
    try {
      expect(reopened.repositories.terminals.get(terminal.id)?.status).toBe('ORPHANED')
      expect(reopened.repositories.runs.get(run.id)).toMatchObject({ status: 'INTERRUPTED', exitCode: null, completedAt: '2026-09-11T14:01:00.000Z' })
      expect(reopened.repositories.results.listByProject(project.id)).toEqual([
        expect.objectContaining({ runId: run.id, status: 'INTERRUPTED', exitCode: null, changedFiles: [], durationMs: 120_000 }),
      ])
      expect(reopened.execution.note(project.id, note.id).items[0]).toMatchObject({ status: 'BLOCKED', lastReason: 'APP_RESTARTED_DURING_EXECUTION', runId: run.id })
      const environment = await reopened.environmentService.snapshot(project.id)
      expect(environment.runs).toEqual([expect.objectContaining({ id: run.id, status: 'INTERRUPTED', resultStatus: 'INTERRUPTED', processState: 'ORPHANED', liveProcess: false, targetNodeId: node.id })])
      expect(environment.activity).toEqual(expect.arrayContaining([
        expect.objectContaining({ type: 'RUN_INTERRUPTED', targetNodeId: node.id }),
        expect.objectContaining({ type: 'CHECKLIST_ITEM_BLOCKED', targetNodeId: node.id }),
      ]))
      expect((await reopened.usageService.snapshot()).runs).toEqual([
        expect.objectContaining({ total: 1, active: 0, completed: 0, failed: 0, interrupted: 1, executors: ['shell'] }),
      ])
      reopened.runService.reconcileOrphan(reopened.repositories.runs.get(run.id)!)
      expect(reopened.repositories.results.listByProject(project.id)).toHaveLength(1)
    } finally { await reopened.stop() }
  })
})
