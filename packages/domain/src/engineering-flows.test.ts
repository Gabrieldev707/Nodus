import { describe, expect, it } from 'vitest'
import { builtInBlueprints, legacyBuiltInBlueprints, supersededBlueprints, blueprintSchema } from './library.js'
import { engineeringRecommendations } from './engineering-flows.js'

describe('Engineering flow contracts', () => {
  it('versions all 22 active project flows without changing legacy definitions or creative qualifications', () => {
    const project = builtInBlueprints.filter(item => !supersededBlueprints[item.id] && !item.id.startsWith('media_'))
    expect(project).toHaveLength(22)
    for (const blueprint of project) {
      expect(blueprint.version).toBe(2); expect(blueprintSchema.safeParse(blueprint).success).toBe(true)
      expect(legacyBuiltInBlueprints.find(item => item.id === blueprint.id)?.version).toBe(1)
      expect(blueprint.nodes.every(node => node.method)).toBe(true)
      for (const node of blueprint.nodes.filter(node => ['requirements', 'validation'].includes(node.recipeId))) expect(node.template).toBeDefined()
    }
    expect(builtInBlueprints.filter(item => item.id.startsWith('media_')).every(item => item.version === 1 && item.nodes.every(node => !node.method))).toBe(true)
  })
  it('suggests next reviews from completed execution clues without repeating existing flows', () => {
    const input = { objective: 'App with login', completedExecution: true, changedFiles: ['src/App.tsx'], existingBlueprintIds: [] }
    expect(engineeringRecommendations({ ...input, completedExecution: false })).toEqual([])
    expect(engineeringRecommendations(input).map(item => item.blueprintId)).toEqual(['security', 'flow_ui_polish', 'release'])
    expect(engineeringRecommendations({ ...input, originId: 'security', existingBlueprintIds: ['release'] })).toEqual([{ blueprintId: 'flow_ui_polish', reason: 'INTERFACE_CHANGED' }])
  })
})
