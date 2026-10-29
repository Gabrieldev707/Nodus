import { mkdtemp, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { builtInBlueprints } from '@nodus/domain'
import { migrate } from '@nodus/persistence'
import { createCoreApplication } from './application.js'

const cleanup: Array<() => Promise<void>> = []
afterEach(async () => { for (const action of cleanup.splice(0).reverse()) await action() })
async function fixture(path = ':memory:') {
  const core = createCoreApplication({ databasePath: path }); core.start(); cleanup.push(() => core.stop())
  const project = await core.projectService.create({ name: 'Urban Bike Store', workspacePath: process.cwd() })
  const propose = (research = false) => core.library.propose({ projectId: project.id, blueprintId: 'web_app', blueprintVersion: 1, answers: { idea: 'I want to build an online bicycle store in Brazil.', region: 'Brazil', goal: 'BUILD', research, acknowledgedMissing: [] } })
  return { core, project, propose }
}
describe('Library Apply and durable composition', () => {
  it('stacks each new Path below the ones already on the Canvas instead of one endless row', async () => {
    const { core, project, propose } = await fixture()
    const first = core.library.apply(project.id, propose().id).path, second = core.library.apply(project.id, propose().id).path
    const nodes = core.canvasStructure.snapshot(project.id).structure.nodes
    const of = (ids: readonly string[]) => nodes.filter(node => ids.includes(node.id))
    expect(Math.min(...of(second.nodeIds).map(node => node.position.y))).toBeGreaterThan(Math.max(...of(first.nodeIds).map(node => node.position.y + node.size.height)))
    expect(Math.min(...of(second.nodeIds).map(node => node.position.x))).toBe(Math.min(...of(first.nodeIds).map(node => node.position.x)))
  })
  it('proposes without changing Canvas, then inserts exactly once with no live processes', async () => {
    const { core, project, propose } = await fixture(), before = core.canvasStructure.snapshot(project.id), draft = propose(true)
    expect(core.canvasStructure.snapshot(project.id)).toEqual(before)
    expect(draft.blueprint.nodes[0]?.recipeId).toBe('research')
    const result = core.library.apply(project.id, draft.id), repeat = core.library.apply(project.id, draft.id)
    expect(repeat.path.id).toBe(result.path.id); expect(repeat.document.version).toBe(result.document.version)
    expect(core.repositories.nodes.listByProject(project.id)).toHaveLength(draft.blueprint.nodes.length)
    expect(core.repositories.connections.listByProject(project.id)).toHaveLength(draft.blueprint.connections.length)
    expect(core.terminals.listLive()).toHaveLength(0); expect(core.repositories.runs.listByProject(project.id)).toHaveLength(0)
    expect(result.path).toMatchObject({ originBlueprintId: 'web_app', originBlueprintVersion: 1, status: 'ACTIVE' })
  })
  it('rejects stale Apply and foreign project/draft ownership', async () => {
    const { core, project, propose } = await fixture(), draft = propose()
    const current = core.canvasStructure.snapshot(project.id)
    core.canvasStructure.commit({ projectId: project.id, expectedVersion: current.version, structure: { ...current.structure, preferences: { ...current.structure.preferences, snap: false } } })
    expect(() => core.library.apply(project.id, draft.id)).toThrow('Canvas changed')
    const other = await core.projectService.create({ name: 'Other', workspacePath: tmpdir() })
    expect(() => core.library.apply(other.id, draft.id)).toThrow('Draft not found')
    expect(() => core.library.discardDraft(other.id, draft.id)).toThrow('Editable draft')
    core.library.discardDraft(project.id, draft.id); expect(core.library.drafts(project.id)).toHaveLength(0)
  })
  it('reflects Canvas undo and redo without destroying retained Path provenance', async () => {
    const { core, project, propose } = await fixture(), initial = core.canvasStructure.snapshot(project.id)
    const applied = core.library.apply(project.id, propose().id)
    core.canvasStructure.commit({ projectId: project.id, expectedVersion: applied.document.version, structure: initial.structure })
    expect(core.library.paths(project.id)).toHaveLength(0)
    expect(core.repositories.library.path(applied.path.id)?.originBlueprintId).toBe('web_app')
    const reverted = core.canvasStructure.snapshot(project.id)
    core.canvasStructure.commit({ projectId: project.id, expectedVersion: reverted.version, structure: applied.document.structure })
    expect(core.library.paths(project.id)[0]?.nodeIds).toEqual(applied.path.nodeIds)
  })
  it('rolls back nodes, Notes, links and draft status when insertion fails', async () => {
    const { core, project, propose } = await fixture(), draft = propose()
    const failing = vi.spyOn(core.repositories.connections, 'insert').mockImplementationOnce(() => { throw new Error('Fault injection') })
    expect(() => core.library.apply(project.id, draft.id)).toThrow('Fault injection'); failing.mockRestore()
    expect(core.repositories.nodes.listByProject(project.id)).toHaveLength(0); expect(core.database.sqlite.prepare('SELECT id FROM notes WHERE project_id=?').all(project.id)).toHaveLength(0)
    expect(core.library.drafts(project.id)).toHaveLength(1); expect(core.library.paths(project.id)).toHaveLength(0)
    expect(core.library.apply(project.id, draft.id).path.nodeIds).toHaveLength(5)
  })
  it('pins old definition versions and excludes private content from saved Blueprints', async () => {
    const { core, project } = await fixture(), original = core.library.duplicateDefinition('web_app', 1)
    const draft = core.library.propose({ projectId: project.id, blueprintId: original.id, blueprintVersion: 1, answers: { idea: 'Private project facts', region: '', goal: 'BUILD', research: false, acknowledgedMissing: [] } })
    const { path } = core.library.apply(project.id, draft.id)
    core.library.saveDefinition({ ...original, version: 2, name: 'Updated future definition' })
    expect(core.library.paths(project.id)[0]?.originBlueprintVersion).toBe(1)
    expect(core.repositories.library.draft(draft.id)?.blueprint.name).toBe(original.name)
    expect(() => core.database.sqlite.prepare('UPDATE library_blueprints SET record=? WHERE id=?').run('{}', original.id)).toThrow('immutable')
    expect(() => core.library.deleteDefinition(builtInBlueprints[0]!.id)).toThrow('protected')
    const saved = core.library.savePathAsBlueprint(project.id, path.id, 'Reusable safe structure')
    expect(JSON.stringify(saved).includes('Private project facts')).toBe(false)
    core.library.editPath(project.id, path.id, { name: 'Path edited', color: 'PURPLE', status: 'PAUSED' })
    expect(core.repositories.nodes.get(path.nodeIds[0]!)?.configuration['pathColor']).toBe('PURPLE')
    expect(core.repositories.connections.get(path.connectionIds[0]!)?.contextPolicy['pathColor']).toBe('PURPLE')
    expect(core.library.definition(original.id, 1).name).toBe(original.name)
  })
  it('survives a real SQLite restart and idempotent migrations', async () => {
    const root = await mkdtemp(join(tmpdir(), 'nodus-library-')); cleanup.push(() => rm(root, { recursive: true, force: true }))
    const file = join(root, 'nodus.sqlite'), first = await fixture(file), draft = first.propose()
    first.core.library.favorite('flow_web_app', true); const { path } = first.core.library.apply(first.project.id, draft.id)
    await cleanup.pop()!()
    const second = createCoreApplication({ databasePath: file }); second.start(); cleanup.push(() => second.stop()); migrate(second.database)
    expect(second.library.catalog().favorites).toContain('flow_web_app')
    expect(second.library.apply(first.project.id, draft.id).path.id).toBe(path.id)
    expect(second.library.paths(first.project.id)).toHaveLength(1)
  })
})

describe('Architecture flows applied to a real Core', () => {
  it.each(['arch_layer_review', 'arch_decision', 'arch_new_system', 'arch_migration'])('%s seeds localized structured Notes and keeps the chain connected', async id => {
    const { core, project } = await fixture()
    const blueprint = builtInBlueprints.find(item => item.id === id)!
    for (const locale of ['pt-BR', 'en'] as const) {
      const draft = core.library.propose({ projectId: project.id, blueprintId: id, blueprintVersion: 1, answers: { idea: 'orders-service: a API importa infra direto', region: '', goal: 'REVIEW', research: false, locale, acknowledgedMissing: [] } })
      const before = core.repositories.nodes.listByProject(project.id).length
      const { path } = core.library.apply(project.id, draft.id)
      expect(path.nodeIds).toHaveLength(blueprint.nodes.length)
      expect(core.repositories.nodes.listByProject(project.id).length - before).toBe(blueprint.nodes.length)
      const notes = path.nodeIds.map(nodeId => core.repositories.notes.getByNode(project.id, nodeId)).filter(Boolean) as Array<{ markdown: string }>
      expect(notes.length).toBe(blueprint.nodes.filter(node => node.template).length)
      for (const note of notes) {
        expect(note.markdown).not.toContain('{{idea}}'); expect(note.markdown).not.toContain('Unspecified')
      }
      const joined = notes.map(note => note.markdown).join('\n')
      expect(joined.includes('Region:') || joined.includes('Região:')).toBe(false)
      expect(/Contexto|Camadas|Decisão|Fatia|Costuras|Paridade|Violações|Objetivos|Atributos/.test(joined) === (locale === 'pt-BR')).toBe(true)
    }
  })
})
