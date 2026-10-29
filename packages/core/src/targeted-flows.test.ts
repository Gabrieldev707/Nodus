import { mkdtempSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { builtInBlueprints, builtInRecipes, recipeNodeSize } from '@nodus/domain'
import { createCoreApplication } from './application.js'

describe('ten additive flows with real SQLite persistence', () => {
  it('previews/applies every new flow exactly once, retains relations/types and restores all after restart', async () => {
    const root = mkdtempSync(join(tmpdir(), 'nodus-targeted-flows-')), file = join(root, 'nodus.sqlite')
    const first = createCoreApplication({ databasePath: file }); first.start()
    const expected: { projectId: string; pathId: string; nodes: number; edges: number }[] = []
    try {
      const flows = builtInBlueprints.filter(blueprint => blueprint.id.startsWith('flow_')); expect(flows).toHaveLength(10)
      for (const flow of flows) {
        const workspacePath = join(root, flow.id); mkdirSync(workspacePath)
        const project = await first.projectService.create({ name: flow.name, workspacePath })
        const before = first.canvasStructure.snapshot(project.id)
        const draft = first.library.propose({ projectId: project.id, blueprintId: flow.id, blueprintVersion: 1, answers: { idea: 'Controlled validation; no remote execution.', region: '', goal: 'BUILD', research: false, acknowledgedMissing: [] } })
        expect(first.canvasStructure.snapshot(project.id)).toEqual(before)
        const applied = first.library.apply(project.id, draft.id)
        expect(first.library.apply(project.id, draft.id).path.id).toBe(applied.path.id)
        const nodes = first.repositories.nodes.listByProject(project.id), edges = first.repositories.connections.listByProject(project.id)
        expect(nodes).toHaveLength(flow.nodes.length); expect(edges).toHaveLength(flow.connections.length)
        expect(new Set(nodes.map(node => node.id)).size).toBe(nodes.length)
        for (let index = 0; index < nodes.length; index++) expect(nodes.find(node => node.configuration['blueprintNodeKey'] === flow.nodes[index]!.key)?.type).toBe(builtInRecipes.find(recipe => recipe.id === flow.nodes[index]!.recipeId)!.primitive)
        for(const node of nodes){const recipe=builtInRecipes.find(r=>r.id===node.configuration['recipeId'])!;expect(node.size).toEqual(recipeNodeSize(recipe));if(recipe.id==='execution'){expect(node.configuration['canvasAgentSetup']).toBe(true);expect(node.configuration['agentSessionId']).toBeUndefined()}}
        expect(first.repositories.runs.listByProject(project.id)).toHaveLength(0)
        expected.push({ projectId: project.id, pathId: applied.path.id, nodes: nodes.length, edges: edges.length })
      }
      expect(first.terminals.listLive()).toHaveLength(0)
    } finally { await first.stop() }
    const second = createCoreApplication({ databasePath: file }); second.start()
    try {
      // 34 built-ins minus the 6 short flows superseded by fuller ones.
      expect(second.library.catalog().blueprints).toHaveLength(28)
      for (const item of expected) {
        expect(second.library.paths(item.projectId)[0]?.id).toBe(item.pathId)
        expect(second.repositories.nodes.listByProject(item.projectId)).toHaveLength(item.nodes)
        expect(second.repositories.connections.listByProject(item.projectId)).toHaveLength(item.edges)
      }
      expect(second.database.sqlite.prepare('PRAGMA integrity_check').get()).toEqual({ integrity_check: 'ok' })
      expect(second.database.sqlite.prepare('PRAGMA foreign_key_check').all()).toEqual([])
    } finally { await second.stop() }
  })
})
