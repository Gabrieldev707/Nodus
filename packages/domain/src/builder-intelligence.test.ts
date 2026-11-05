import { randomUUID } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { builderModelConfigSchema, builderProposalSchema, integrationConnectors, resolveBuilderProposal, validateResearchReferences } from './builder-intelligence.js'
import { builtInBlueprints, builtInRecipes, suggestBlueprint } from './library.js'

describe('Optional Composer and structured research boundaries', () => {
  it('resolves an explicit structured proposal without granting tools or Canvas authority', () => {
    const original = builtInBlueprints.find(item => item.id === 'web_app')!
    const input = { blueprintId: original.id, blueprintVersion: original.version, explanation: 'Use existing structures', questions: [], nodes: original.nodes, connections: original.connections }
    expect(resolveBuilderProposal(input, builtInBlueprints, ['MANUAL_SOURCES'], []).nodes).toHaveLength(5)
    expect(() => builderProposalSchema.parse({ ...input, execute: 'powershell' })).toThrow()
    expect(() => resolveBuilderProposal({ ...input, blueprintId: 'invented' }, builtInBlueprints, [], [])).toThrow('unknown Blueprint')
    expect(() => resolveBuilderProposal({ ...input, nodes: original.nodes.map((node, index) => index === 0 ? { ...node, recipeId: 'arbitrary_coding_agent' } : node) }, builtInBlueprints, [], [])).toThrow('Unknown Recipe')
  })
  it('accepts only explicit loopback endpoints and never accepts credentials in configuration', () => {
    const base = { provider: 'LOCAL', model: 'gpt-oss-120b', localEndpoint: 'http://127.0.0.1:8000/v1/chat/completions' }
    expect(builderModelConfigSchema.parse(base).model).toBe('gpt-oss-120b')
    for (const localEndpoint of ['https://example.com/v1/chat/completions', 'http://user:password@127.0.0.1:8000/v1/chat/completions', 'http://127.0.0.1:8000/v1/chat/completions?token=x', 'file:///secret', 'http://127.0.0.1:8000/other']) expect(() => builderModelConfigSchema.parse({ ...base, localEndpoint })).toThrow()
    expect(() => builderModelConfigSchema.parse({ ...base, apiKey: 'fixture-never-stored' })).toThrow()
  })
  it('preserves research traceability and separates inferred claims from observed evidence', () => {
    const sourceId = randomUUID(), report = { title: 'Bike references', findings: [{ id: 'f1', kind: 'UX_PATTERN', statement: 'Explicit evidence', sourceIds: [sourceId], evidence: 'OBSERVED' }] }
    expect(validateResearchReferences(report, [sourceId]).findings[0]?.sourceIds).toEqual([sourceId])
    expect(() => validateResearchReferences(report, [])).toThrow('unknown Source')
    expect(() => validateResearchReferences({ ...report, findings: [{ ...report.findings[0], sourceIds: [] }] }, [])).toThrow('Observed finding')
    expect(validateResearchReferences({ ...report, findings: [{ ...report.findings[0], sourceIds: [], evidence: 'OPEN_QUESTION' }] }, []).findings[0]?.evidence).toBe('OPEN_QUESTION')
    expect(integrationConnectors.filter(item => item.status === 'AVAILABLE').map(item => item.id)).toEqual(['manual'])
  })
  it('evaluates 50 deterministic intents repeatedly without claiming a live-model ranking', () => {
    const categories = [['bicycle store app', 'flow_web_app'], ['bug reproduction', 'flow_bug_fix'], ['market research', 'market'], ['competitor comparison', 'flow_competitor_analysis'], ['feature request', 'flow_feature_delivery'], ['security review', 'security'], ['architecture design', 'arch_layer_review'], ['API endpoint', 'api'], ['refactor modules', 'refactor'], ['existing codebase investigation', 'existing_system']] as const
    const cases = Array.from({ length: 50 }, (_, index) => ({ intent: `${categories[index % 10]![0]} scenario ${index}`, expected: categories[index % 10]![1] }))
    for (const item of cases) {
      const first = suggestBlueprint(item.intent), second = suggestBlueprint(item.intent)
      expect(first.id).toBe(item.expected); expect(second.id).toBe(first.id)
      expect(first.nodes.every(node => builtInRecipes.some(recipe => recipe.id === node.recipeId && recipe.version === node.recipeVersion))).toBe(true)
    }
  })
})
