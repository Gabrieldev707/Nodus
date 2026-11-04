import { randomUUID } from 'node:crypto'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createCoreApplication } from './application.js'

const cleanup: Array<() => Promise<void>> = []
afterEach(async () => { for (const action of cleanup.splice(0).reverse()) await action() })

async function fixture() {
  const root = await mkdtemp(join(tmpdir(), 'nodus-trash-'))
  cleanup.push(() => rm(root, { recursive: true, force: true }))
  const databasePath = join(root, 'nodus.sqlite')
  const core = createCoreApplication({ databasePath }); core.start()
  cleanup.push(async () => { try { await core.stop() } catch { /* Closed in restart test. */ } })
  const project = await core.projectService.create({ name: 'Trash fixture', workspacePath: root })
  const node = await core.canvasService.createNode({ projectId: project.id, type: 'NOTE', position: { x: 0, y: 0 }, size: { width: 420, height: 340 } })
  await core.contextSurfaces.saveNote({ projectId: project.id, nodeId: node.id, markdown: 'Keep this note exactly', expectedVersion: null })
  const hide = () => {
    const document = core.canvasStructure.snapshot(project.id)
    return core.canvasStructure.commit({ projectId: project.id, expectedVersion: document.version, structure: { ...document.structure, nodes: document.structure.nodes.filter(item => item.id !== node.id) } })
  }
  return { core, project, node, hide, databasePath }
}

describe('Canvas trash on a real Core', () => {
  it('restores saved content, refuses visible and foreign nodes, and preserves other projects', async () => {
    const { core, project, node, hide } = await fixture()
    expect(() => core.canvasTrash.purge(project.id, node.id)).toThrow('TRASH_NODE_VISIBLE')
    hide()
    expect(core.canvasTrash.list(project.id)).toEqual([{ id: node.id, type: 'NOTE', title: 'Note', blocker: null }])
    const foreign = await core.projectService.create({ name: 'Other project', workspacePath: process.cwd() })
    expect(() => core.canvasTrash.restore(foreign.id, node.id)).toThrow('TRASH_NODE_NOT_FOUND')
    expect(() => core.canvasTrash.purge(foreign.id, node.id)).toThrow('TRASH_NODE_NOT_FOUND')
    core.canvasTrash.restore(project.id, node.id)
    expect(core.canvasTrash.list(project.id)).toEqual([])
    expect(core.repositories.notes.getByNode(project.id, node.id)?.markdown).toBe('Keep this note exactly')
    expect(core.projectService.list()).toHaveLength(2)
  })

  it('deletes only an unreferenced hidden block and permanently rejects stale snapshots, including after restart', async () => {
    const { core, project, node, hide, databasePath } = await fixture()
    const stale = core.canvasStructure.snapshot(project.id)
    hide(); core.canvasTrash.purge(project.id, node.id)
    expect(core.repositories.nodes.get(node.id)).toBeNull()
    expect(core.repositories.notes.getByNode(project.id, node.id)).toBeNull()
    const revive = (app: typeof core) => app.canvasStructure.commit({ projectId: project.id, expectedVersion: app.canvasStructure.snapshot(project.id).version, structure: stale.structure })
    expect(() => revive(core)).toThrow('TRASH_PERMANENTLY_DELETED')
    await core.stop()
    const reopened = createCoreApplication({ databasePath }); reopened.start()
    cleanup.push(async () => reopened.stop())
    expect(reopened.canvasTrash.list(project.id)).toEqual([])
    expect(() => revive(reopened)).toThrow('TRASH_PERMANENTLY_DELETED')
    expect(reopened.canvasStructure.snapshot(project.id).structure.nodes).toEqual([])
  })

  it('blocks retained Handoff history and flow membership without preventing restoration', async () => {
    const { core, project, node, hide } = await fixture()
    const { handoff } = await core.handoffService.create({ projectId: project.id, source: { kind: 'NODE', id: node.id }, destination: { kind: 'LOCAL_SNAPSHOT', id: null }, instruction: 'Retain provenance', context: [] })
    hide()
    expect(core.canvasTrash.list(project.id)[0]?.blocker).toBe('HISTORY')
    expect(() => core.canvasTrash.purge(project.id, node.id)).toThrow('TRASH_REFERENCED')
    expect(core.repositories.handoffs.get(handoff.id)).not.toBeNull()
    core.canvasTrash.restore(project.id, node.id)
    const draft = core.library.propose({ projectId: project.id, blueprintId: 'arch_layer_review', blueprintVersion: 1, answers: { idea: 'Review', region: '', goal: 'REVIEW', research: false, locale: 'en', acknowledgedMissing: [] } })
    const { path } = core.library.apply(project.id, draft.id)
    const id = path.nodeIds[0]!, document = core.canvasStructure.snapshot(project.id)
    core.canvasStructure.commit({ projectId: project.id, expectedVersion: document.version, structure: { ...document.structure, nodes: document.structure.nodes.filter(item => item.id !== id) } })
    expect(core.canvasTrash.list(project.id).find(item => item.id === id)?.blocker).toBe('REFERENCED')
    expect(() => core.canvasTrash.purge(project.id, id)).toThrow('TRASH_REFERENCED')
  })

  it('checks active runtime again inside deletion and rolls back without losing content', async () => {
    const { core, project, node, hide } = await fixture(); hide()
    vi.spyOn(core.canvasStructure, 'runtime').mockReturnValue([{ nodeId: node.id, kind: 'TERMINAL', status: 'ACTIVE', canStop: true }])
    expect(core.canvasTrash.list(project.id)[0]?.blocker).toBe('ACTIVE')
    expect(() => core.canvasTrash.purge(project.id, node.id)).toThrow('TRASH_ACTIVE_PROCESS')
    expect(core.repositories.notes.getByNode(project.id, node.id)?.markdown).toBe('Keep this note exactly')
  })

  it('protects external bundle references', async () => {
    const { core, project, node, hide } = await fixture(); hide()
    core.database.sqlite.prepare('INSERT INTO bundle_references VALUES(?,?,?,?,?,?,?,?)').run(randomUUID(), project.id, node.id, 'FILE', 'EXTERNAL', 'C:/retained.txt', null, 0)
    expect(core.canvasTrash.list(project.id)[0]?.blocker).toBe('REFERENCED')
    expect(() => core.canvasTrash.purge(project.id, node.id)).toThrow('TRASH_REFERENCED')
  })
})
