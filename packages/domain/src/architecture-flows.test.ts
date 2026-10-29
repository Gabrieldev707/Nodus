import { describe, expect, it } from 'vitest'
import { architectureBlueprintDefinitions } from './architecture-flows.js'
import { blueprintSchema, builtInBlueprints, builtInRecipes, layoutBlueprint, suggestBlueprint, validateComposition } from './library.js'

describe('architecture flows', () => {
  it('are registered as built-in Blueprints with unique ids', () => {
    const ids = builtInBlueprints.map(item => item.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const flow of architectureBlueprintDefinitions) expect(builtInBlueprints.some(item => item.id === flow.id)).toBe(true)
  })
  it.each(architectureBlueprintDefinitions.map(flow => [flow.id, flow] as const))('%s validates, has a DAG layout and no orphan step', (_id, flow) => {
    expect(() => blueprintSchema.parse(flow)).not.toThrow()
    const result = validateComposition(flow, builtInRecipes, ['MANUAL_SOURCES'], [])
    expect(result.layout.size).toBe(flow.nodes.length)
    const linked = new Set(flow.connections.flatMap(edge => [edge.source, edge.target]))
    for (const node of flow.nodes) expect(linked.has(node.key)).toBe(true)
    expect(() => layoutBlueprint(flow)).not.toThrow()
  })
  it('every NOTE step has a template in both languages and no placeholder is left unresolved except {{idea}}', () => {
    for (const flow of architectureBlueprintDefinitions) for (const node of flow.nodes) {
      const recipe = builtInRecipes.find(item => item.id === node.recipeId)!
      if (recipe.primitive !== 'NOTE') { expect(node.template).toBeUndefined(); continue }
      expect(node.template, `${flow.id}/${node.key}`).toBeDefined()
      for (const text of [node.template!.en, node.template!['pt-BR']]) {
        expect(text.trim().length).toBeGreaterThan(60)
        expect((text.match(/\{\{(\w+)\}\}/g) ?? []).every(token => token === '{{idea}}')).toBe(true)
      }
    }
  })
  it('routes real architecture intents to the right flow', () => {
    expect(suggestBlueprint('revisar as camadas e dependências do orders-service').id).toBe('arch_layer_review')
    expect(suggestBlueprint('review the architecture of our api layer').id).toBe('arch_layer_review')
    expect(suggestBlueprint('escrever uma ADR sobre fila vs eventos').id).toBe('arch_decision')
    expect(suggestBlueprint('migrar o legado para módulos').id).toBe('arch_migration')
    expect(suggestBlueprint('arquitetura de um sistema novo do zero').id).toBe('arch_new_system')
    expect(suggestBlueprint('security review of the architecture').id).toBe('security')
    expect(suggestBlueprint('mapping the happening').id).not.toBe('web_app')
    expect(suggestBlueprint('Revisar as camadas e dependências do orders-service: a API importa infra direto, quero impor api -> domain <- infra').id).toBe('arch_layer_review')
  })
})
