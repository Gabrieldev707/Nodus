const projectId = '10000000-0000-4000-8000-000000000001'
const now = '2026-09-30T12:00:00.000Z'
const types = ['CONVERSATION', 'TERMINAL', 'NOTE', 'DIAGRAM', 'FILES', 'BROWSER']
const id = (prefix, index) => `${prefix}0000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`

export function buildCanvasFixture(nodeCount, edgeCount) {
  if (!Number.isInteger(nodeCount) || nodeCount < 6 || !Number.isInteger(edgeCount) || edgeCount < 0) throw new RangeError('Invalid benchmark workload')
  const columns = Math.ceil(Math.sqrt(nodeCount * 1.5))
  const nodes = Array.from({ length: nodeCount }, (_, index) => {
    const type = types[index % types.length]
    return {
      id: id('3', index), projectId, type,
      position: { x: index % columns * 350 + 80, y: Math.floor(index / columns) * 240 + 80 },
      size: { width: 280, height: 180 },
      configuration: { title: `${type} ${String(index + 1).padStart(3, '0')} — project context`, ...(type === 'CONVERSATION' ? { providerId: 'manual' } : {}) },
      visualState: { status: 'IDLE' }, createdAt: now, updatedAt: now,
    }
  })
  const connections = Array.from({ length: edgeCount }, (_, index) => ({
    id: id('4', index), projectId,
    sourceNodeId: nodes[index % nodeCount].id,
    targetNodeId: nodes[(index % nodeCount + 1 + Math.floor(index / nodeCount) * 6) % nodeCount].id,
    direction: 'FORWARD', contextPolicy: { explicit: true }, capabilities: ['HANDOFF'], lastHandoffId: null,
    state: index % 20 === 0 ? 'HANDOFF' : index % 17 === 0 ? 'RESULT' : 'IDLE', createdAt: now, updatedAt: now,
  }))
  const children = nodes.slice(0, 6)
  const frameId = id('5', 0)
  const structure = {
    nodes: nodes.map(node => ({ id: node.id, type: node.type, position: node.position, size: node.size, frameId: children.some(child => child.id === node.id) ? frameId : null })),
    frames: [{ id: frameId, title: 'Benchmark context group', position: { x: 48, y: 32 }, size: { width: children.at(-1).position.x + 280 + 32 - 48, height: 260 } }],
    preferences: { background: 'DOTS', intensity: .35, minimap: true, snap: true },
  }
  return { projectId, nodes, connections, structure, frameId }
}
