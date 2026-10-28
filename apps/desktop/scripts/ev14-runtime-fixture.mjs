import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { createCoreApplication } from '../../../packages/core/dist/index.js'
import { buildCanvasFixture } from './ev13-e-fixture.mjs'

export async function seedRuntimeFixture(directory, nodeCount, edgeCount, { projectName = `EV14-A NON_ACCEPTANCE ${nodeCount}/${edgeCount}` } = {}) {
  if (![[24, 48], [100, 200], [320, 640]].some(([n, e]) => n === nodeCount && e === edgeCount)) throw new Error('Unsupported runtime workload')
  const core = createCoreApplication({ databasePath: join(directory, 'nodus.sqlite') })
  core.start()
  try {
    const project = await core.projectService.create({ name: projectName, workspacePath: directory })
    const graph = buildCanvasFixture(nodeCount, edgeCount)
    graph.projectId = project.id
    for (const node of graph.nodes) { node.projectId = project.id; core.repositories.nodes.insert(node) }
    for (const edge of graph.connections) { edge.projectId = project.id; core.repositories.connections.insert(edge) }
    core.canvasStructure.commit({ projectId: project.id, expectedVersion: 0, structure: graph.structure })
    core.workSessions.create(project.id)
    const persisted = await core.canvasService.snapshot(project.id)
    const structure = core.canvasStructure.snapshot(project.id).structure
    const frameChildren = structure.nodes.filter(node => node.frameId === graph.frameId).map(node => node.id)
    return { ...graph, persistedNodes: persisted.nodes.length, persistedEdges: persisted.connections.length, frameChildren,
      types: [...new Set(persisted.nodes.map(node => node.type))].sort(), usesRealCore: true, fixtureSha256: createHash('sha256').update(JSON.stringify({ nodes: persisted.nodes, connections: persisted.connections, structure })).digest('hex') }
  } finally { await core.stop() }
}
