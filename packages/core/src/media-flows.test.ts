import { mkdtempSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { describe, expect, it, vi } from 'vitest'
import { assessBlueprint, mediaBlueprintDefinitions } from '@nodus/domain'
import { createCoreApplication } from './application.js'

describe('Creative flows on real SQLite without generation', () => {
  it('previews, applies idempotently, duplicates, saves and restores five flows without launching or making provider requests', async () => {
    const root = mkdtempSync(join(tmpdir(), 'nodus-media-flows-')), databasePath = join(root, 'test.sqlite')
    const network = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Unexpected provider request'))
    const expected: Array<{ projectId: string; pathId: string; blueprintId: string; nodeCount: number; notes: string[] }> = []
    const core = createCoreApplication({ databasePath }); core.start()
    try {
      for (const flow of mediaBlueprintDefinitions) {
        const workspacePath = join(root, flow.id); mkdirSync(workspacePath)
        const project = await core.projectService.create({ name: flow.name, workspacePath })
        const before = core.canvasStructure.snapshot(project.id)
        const draft = core.library.propose({ projectId: project.id, blueprintId: flow.id, blueprintVersion: 1, answers: { idea: 'Synthetic creative brief', region: '', goal: 'BUILD', research: false, acknowledgedMissing: [] } })
        expect(core.canvasStructure.snapshot(project.id)).toEqual(before)
        const applied = core.library.apply(project.id, draft.id)
        expect(core.library.apply(project.id, draft.id)).toEqual(applied)
        const nodes = core.repositories.nodes.listByProject(project.id)
        const agents = nodes.filter(node => node.configuration['recipeId'] === 'execution')
        expect(agents).toHaveLength(assessBlueprint(flow).agentSteps)
        expect(agents.every(node => node.configuration['canvasAgentSetup'] === true && !node.configuration['agentSessionId'])).toBe(true)
        const notes = nodes.filter(node => node.type === 'NOTE').map(node => core.repositories.notes.getByNode(project.id, node.id)!.markdown)
        expect(notes.some(note => note.includes('BLOCKED:'))).toBe(true)
        expect(notes.some(note => note.includes('Do not claim delivery'))).toBe(true)
        const privateCopy = core.library.duplicateDefinition(flow.id, 1)
        const savedPath = core.library.savePathAsBlueprint(project.id, applied.path.id, 'Retained creative flow')
        expect(assessBlueprint(privateCopy)).toEqual(assessBlueprint(flow))
        expect(assessBlueprint(savedPath)).toEqual(assessBlueprint(flow))
        expect(core.repositories.connections.listByProject(project.id)).toHaveLength(flow.connections.length)
        expect(core.repositories.runs.listByProject(project.id)).toHaveLength(0)
        expect(core.execution.listAgentSessions(project.id)).toHaveLength(0)
        const profile = await core.execution.saveProfile({ projectId: project.id, name: 'Synthetic preparation profile', kind: 'CUSTOM', executorId: 'codex', model: null, reasoningMode: null, sandboxMode: 'read-only', permissionMode: 'ask', isDefault: false })
        for (const agent of agents) {
          expect(agent.configuration['mediaPreparationOnly']).toBe(true)
          await core.execution.bindCanvasAgent({ projectId: project.id, nodeId: agent.id, kind: 'CLI', profileId: profile.id })
          expect(core.repositories.nodes.get(agent.id)?.configuration).toMatchObject({ title: agent.configuration['title'], pathId: applied.path.id, mediaPreparationOnly: true, canvasAgentSetup: false })
        }
        expect(core.execution.listAgentSessions(project.id)).toHaveLength(agents.length)
        expect(core.repositories.runs.listByProject(project.id)).toHaveLength(0)
        expected.push({ projectId: project.id, pathId: applied.path.id, blueprintId: savedPath.id, nodeCount: nodes.length, notes })
      }
      expect(core.terminals.listLive()).toHaveLength(0)
      expect(network).not.toHaveBeenCalled()
    } finally { await core.stop(); network.mockRestore() }
    const restored = createCoreApplication({ databasePath }); restored.start()
    try {
      for (const item of expected) {
        expect(restored.library.paths(item.projectId)[0]?.id).toBe(item.pathId)
        const nodes = restored.repositories.nodes.listByProject(item.projectId)
        expect(nodes).toHaveLength(item.nodeCount)
        expect(nodes.filter(node => node.type === 'NOTE').map(node => restored.repositories.notes.getByNode(item.projectId, node.id)!.markdown)).toEqual(item.notes)
        expect(assessBlueprint(restored.library.definition(item.blueprintId, 1)).mode).toBe('MEDIA_PREPARATION')
      }
      expect(restored.database.sqlite.prepare('PRAGMA integrity_check').get()).toEqual({ integrity_check: 'ok' })
      expect(restored.database.sqlite.prepare('PRAGMA foreign_key_check').all()).toEqual([])
    } finally { await restored.stop() }
  })
})
