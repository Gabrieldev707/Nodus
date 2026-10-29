import { describe, expect, it } from 'vitest'
import { composeStepTask, flowOrder, stepUnblocked, upstreamOf, type FlowStepState } from './flow-run.js'

const at = '2026-10-28T00:00:00.000Z'
const state = (status: FlowStepState['status']): FlowStepState => ({ status, output: null, updatedAt: at })

describe('flow execution plan', () => {
  const graph = { nodeIds: ['a', 'b', 'c', 'd'], edges: [{ source: 'a', target: 'b' }, { source: 'a', target: 'c' }, { source: 'b', target: 'd' }, { source: 'c', target: 'd' }] }
  it('orders steps so every input comes first, keeping source order for ties', () => {
    expect(flowOrder(graph)).toEqual(['a', 'b', 'c', 'd'])
    expect(upstreamOf(graph, 'd')).toEqual(['b', 'c'])
  })
  it('refuses cycles', () => {
    expect(() => flowOrder({ nodeIds: ['a', 'b'], edges: [{ source: 'a', target: 'b' }, { source: 'b', target: 'a' }] })).toThrow('cycle')
  })
  it('unblocks a step only when every input is done or skipped', () => {
    expect(stepUnblocked(graph, { b: state('DONE'), c: state('WAITING_APPROVAL') }, 'd')).toBe(false)
    expect(stepUnblocked(graph, { b: state('DONE'), c: state('SKIPPED') }, 'd')).toBe(true)
    expect(stepUnblocked(graph, {}, 'a')).toBe(true)
  })
  it('hands the agent the goal and every upstream output, bounded and localized', () => {
    const task = composeStepTask({ title: 'Enforce rules', guidance: 'Write a check.' }, [{ title: 'Rules', output: 'api must not import infra' }, { title: 'Huge', output: 'x'.repeat(20_000) }], 'pt-BR')
    expect(task).toContain('Etapa do fluxo: Enforce rules')
    expect(task).toContain('--- Rules ---\napi must not import infra')
    expect(task).toContain('[…cortado]')
    expect(task.length).toBeLessThan(14_000)
  })
})
