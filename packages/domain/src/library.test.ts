import { describe, expect, it } from 'vitest'
import { blueprintSchema, builtInBlueprints, builtInRecipes, layoutBlueprint, suggestBlueprint, validateComposition } from './library.js'
import { nodeTypeSchema } from './schemas.js'

describe('Library composition contracts', () => {
  it.each(builtInBlueprints.map(value => [value.id, value] as const))('resolves every step and logical relationship of %s deterministically', (_id, blueprint) => {
    const validated = validateComposition(blueprint, builtInRecipes, ['MANUAL_SOURCES'], [])
    expect(validated.missing).toEqual([])
    expect([...validated.layout]).toEqual([...layoutBlueprint(blueprint)])
    const rectangles = blueprint.nodes.map(node => { const recipe = builtInRecipes.find(recipe => recipe.id === node.recipeId)!; return { ...validated.layout.get(node.key)!, width: recipe.primitive === 'CONVERSATION' ? 480 : 420, height: recipe.primitive === 'CONVERSATION' ? 380 : 340 } })
    rectangles.forEach((a, i) => rectangles.slice(i + 1).forEach(b => expect(a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y).toBe(true)))
  })
  it('preserves six primitives and all fifteen existing built-ins while adding ten flows', () => { expect(nodeTypeSchema.options).toHaveLength(6); expect(builtInBlueprints).toHaveLength(25); expect(builtInBlueprints.slice(0, 15).map(item => item.id)).toEqual(['product_discovery', 'web_app', 'feature', 'bug', 'research', 'market', 'competitors', 'ux', 'architecture', 'security', 'onboarding', 'refactor', 'api', 'release', 'existing_system']); expect(new Set(builtInBlueprints.map(item => item.id)).size).toBe(25) })
  it('wraps only the new flows and retains layout when duplicated as private content', () => {
    expect(builtInBlueprints.slice(0, 15).every(blueprint => blueprint.layout === undefined)).toBe(true)
    for (const flow of builtInBlueprints.slice(15)) {
      const positions = [...layoutBlueprint(flow).values()]
      expect(new Set(positions.map(point => point.x)).size).toBeLessThanOrEqual(4)
      expect(new Set(positions.map(point => point.y)).size).toBe(Math.ceil(flow.nodes.length / 4))
      expect(positions[0]!.x > 0).toBe(flow.nodes.length > 8)
      expect([...layoutBlueprint({ ...flow, id: 'user_copy', builtIn: false })]).toEqual([...layoutBlueprint(flow)])
    }
  })
  it('rejects invented recipes, wrong versions, duplicates, cycles and incompatible logical outputs', () => {
    const original = builtInBlueprints[0]!
    expect(() => validateComposition({ ...original, nodes: [{ ...original.nodes[0]!, recipeId: 'agent' }] }, builtInRecipes, [], [])).toThrow()
    expect(() => layoutBlueprint({ ...original, nodes: original.nodes.map(node => ({ ...node, recipeVersion: 999 })) })).toThrow('Unknown Recipe')
    expect(() => blueprintSchema.parse({ ...original, nodes: [original.nodes[0], original.nodes[0]] })).toThrow()
    expect(() => layoutBlueprint({ ...original, connections: [...original.connections, { source: original.nodes.at(-1)!.key, target: original.nodes[0]!.key, semantic: 'DEPENDENCY' }] })).toThrow('cycle')
    const incompatible = { ...original, nodes: [{ key: 'a', recipeId: 'execution', recipeVersion: 1, title: 'Run', section: 'Work' }, { key: 'b', recipeId: 'research', recipeVersion: 1, title: 'Research', section: 'Work' }], connections: [{ source: 'a', target: 'b', semantic: 'CONTEXT' as const }] }
    expect(() => validateComposition(incompatible, builtInRecipes, [], [])).toThrow('Incompatible')
  })
  it('requires explicit acknowledgement of missing required capabilities', () => {
    const value = { ...builtInBlueprints[0]!, requiredCapabilities: ['DRIVE_READ' as const] }
    expect(() => validateComposition(value, builtInRecipes, ['MANUAL_SOURCES'], [])).toThrow('Missing capabilities')
    expect(validateComposition(value, builtInRecipes, ['MANUAL_SOURCES'], ['DRIVE_READ']).missing).toEqual(['DRIVE_READ'])
  })
  it('matches English and Portuguese intent without an LLM', () => { expect(suggestBlueprint('uma loja de bicicletas').id).toBe('web_app'); expect(suggestBlueprint('investigar projeto existente').id).toBe('existing_system'); expect(suggestBlueprint('review security').id).toBe('security') })
})
