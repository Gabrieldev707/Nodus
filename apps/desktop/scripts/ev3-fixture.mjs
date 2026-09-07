import { randomUUID } from 'node:crypto'
import { join } from 'node:path'
import { createCoreApplication } from '../../../packages/core/dist/index.js'
// Stable synthetic identities keep SQLite ordering and SVG paint order reproducible.
const benchmarkId = (kind, index) => `${kind}0000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`

export async function seedBenchmark(directory, count, edgeCount) {
  const core = createCoreApplication({ databasePath: join(directory, 'nodus.sqlite') }); core.start()
  try {
    const project = await core.projectService.create({ name: `Nodus EV3 · ${count} nodes`, workspacePath: directory })
    const types = ['CONVERSATION', 'TERMINAL', 'NOTE', 'DIAGRAM', 'FILES', 'BROWSER']
    const columns = Math.ceil(Math.sqrt(count * 1.5)); const now = new Date().toISOString(); const nodes = []
    for (let index = 0; index < count; index++) {
      const node = { id: benchmarkId('0', index), projectId: project.id, type: types[index % types.length], position: { x: index % columns * 350 + 80, y: Math.floor(index / columns) * 240 + 80 }, size: { width: 280, height: 180 }, configuration: { title: `${types[index % types.length]} ${String(index + 1).padStart(3, '0')} — project context` }, visualState: { status: 'IDLE' }, createdAt: now, updatedAt: now }
      core.repositories.nodes.insert(node); nodes.push(node)
    }
    for (let index = 0; index < edgeCount; index++) {
      const source = nodes[index % count]; const target = nodes[(index % count + 1 + Math.floor(index / count) * 6) % count]
      core.repositories.connections.insert({ id: benchmarkId('1', index), projectId: project.id, sourceNodeId: source.id, targetNodeId: target.id, direction: 'FORWARD', contextPolicy: { explicit: true }, capabilities: ['HANDOFF'], lastHandoffId: null, state: index % 20 === 0 ? 'HANDOFF' : index % 17 === 0 ? 'RESULT' : 'IDLE', createdAt: now, updatedAt: now })
    }
    const document = core.canvasStructure.snapshot(project.id); const frameId = randomUUID()
    const children = nodes.slice(0, Math.min(6, columns))
    const frame = { id: frameId, title: 'Benchmark context group', position: { x: 48, y: 32 }, size: { width: children.at(-1).position.x + 280 + 32 - 48, height: 260 } }
    core.canvasStructure.commit({ projectId: project.id, expectedVersion: 0, structure: { ...document.structure, nodes: document.structure.nodes.map(node => ({ ...node, frameId: children.some(child => child.id === node.id) ? frameId : null })), frames: [frame] } })
    core.workSessions.create(project.id)
    return { projectId: project.id, nodeIds: nodes.map(node => node.id), frameId, count, edgeCount }
  } finally { await core.stop() }
}
