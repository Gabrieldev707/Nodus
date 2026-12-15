import { describe, expect, it } from 'vitest'
import { builtInBlueprints, suggestBlueprint, supersededBlueprints } from './library.js'
import { flowGuide, flowGuideForModel } from './flow-guide.js'
import { suggestEvalCases } from './suggest-eval-cases.js'

const catalog = builtInBlueprints.filter(blueprint => !supersededBlueprints[blueprint.id])

describe('Sugestão local do Builder com frases de leigo', () => {
  it('mede o acerto em ~30 frases pt-BR (antes do guia: 12/31 = 39%)', () => {
    const misses = suggestEvalCases.map(([phrase, expected]) => [phrase, expected, suggestBlueprint(phrase, catalog).id] as const).filter(([, expected, got]) => expected !== got)
    const accuracy = (suggestEvalCases.length - misses.length) / suggestEvalCases.length
    expect(misses.map(([phrase, expected, got]) => `${phrase} → ${got} (esperado ${expected})`)).toEqual([])
    expect(accuracy).toBeGreaterThanOrEqual(0.9)
  })
  it('as frases esperadas apontam para fluxos que existem no catálogo público', () => {
    for (const [, expected] of suggestEvalCases) expect(catalog.some(blueprint => blueprint.id === expected || supersededBlueprints[expected])).toBe(true)
  })
  it('todo fluxo público tem guia simples com quando usar, quando NÃO usar e exemplos', () => {
    for (const blueprint of catalog) {
      const guide = flowGuide[blueprint.id]
      expect(guide, blueprint.id).toBeDefined()
      expect(guide!.useWhen.length).toBeGreaterThan(10); expect(guide!.avoidWhen.length).toBeGreaterThan(10)
      expect(guide!.examples.length).toBeGreaterThanOrEqual(2)
      expect(flowGuideForModel(blueprint.id)?.doNotUseWhen).toBe(guide!.avoidWhen)
    }
  })
  it('os exemplos do guia não repetem as frases de avaliação (evita decoreba)', () => {
    const evaluation = new Set(suggestEvalCases.map(([phrase]) => phrase))
    for (const guide of Object.values(flowGuide)) for (const example of guide.examples) expect(evaluation.has(example)).toBe(false)
  })
  it('sem nenhuma pista cai no levantamento do projeto', () => {
    expect(suggestBlueprint('hmm', catalog).id).toBe('flow_project_intake')
  })
})
