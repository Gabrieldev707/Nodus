import { describe, expect, it } from 'vitest'
import { buildCanvasFixture } from './ev13-e-fixture.mjs'

describe('EV13-E Canvas fixture', () => {
  it.each([[24, 48], [100, 200], [320, 640]])('retains all %i nodes and %i edges', (nodeCount, edgeCount) => {
    const fixture = buildCanvasFixture(nodeCount, edgeCount)
    expect(fixture.nodes).toHaveLength(nodeCount)
    expect(fixture.connections).toHaveLength(edgeCount)
    expect(fixture.structure.nodes).toHaveLength(nodeCount)
    expect(fixture.structure.frames).toHaveLength(1)
    expect(new Set(fixture.nodes.map(node => node.id)).size).toBe(nodeCount)
    expect(new Set(fixture.connections.map(edge => edge.id)).size).toBe(edgeCount)
    expect(fixture.connections.every(edge => edge.sourceNodeId !== edge.targetNodeId)).toBe(true)
    expect(fixture.structure.nodes.filter(node => node.frameId !== null)).toHaveLength(6)
  })

  it('keeps every shipped node type and representative semantic edge state in reference workload', () => {
    const fixture = buildCanvasFixture(100, 200)
    expect(new Set(fixture.nodes.map(node => node.type))).toEqual(new Set(['CONVERSATION', 'TERMINAL', 'NOTE', 'DIAGRAM', 'FILES', 'BROWSER']))
    expect(new Set(fixture.connections.map(edge => edge.state))).toEqual(new Set(['IDLE', 'HANDOFF', 'RESULT']))
    expect(fixture.nodes[0]).toMatchObject({ type: 'CONVERSATION', position: { x: 80, y: 80 }, size: { width: 280, height: 180 } })
  })
})
