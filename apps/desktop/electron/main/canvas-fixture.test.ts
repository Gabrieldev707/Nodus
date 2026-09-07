import { describe, expect, it, vi } from 'vitest'

import { ensureCanvasFixture } from './canvas-fixture.js'

describe('Gate 6 rendered Canvas fixture', () => {
  it('creates every frozen node type and representative directed connections once', async () => {
    const nodes: Array<{ id: string; type: string }> = []
    const connections: Array<{ sourceNodeId: string; targetNodeId: string }> = []
    const project = { id: 'project-1', name: 'Nodus', workspacePath: 'C:/Dev/Nodus' }
    const services = {
      projectService: {
        list: vi.fn(() => [project]),
        create: vi.fn(),
      },
      canvasService: {
        snapshot: vi.fn(() => ({ projectId: project.id, nodes, connections, runtime: [] })),
        createNode: vi.fn(async (input: { type: string }) => {
          const node = { id: `node-${nodes.length + 1}`, type: input.type }
          nodes.push(node)
          return node
        }),
        createConnection: vi.fn(async (input: { sourceNodeId: string; targetNodeId: string }) => {
          connections.push(input)
          return input
        }),
      },
    }

    await ensureCanvasFixture(services, 'C:/Dev/Nodus')
    await ensureCanvasFixture(services, 'C:/Dev/Nodus')

    expect(services.canvasService.createNode.mock.calls.map(([input]) => input.type)).toEqual([
      'CONVERSATION', 'TERMINAL', 'NOTE', 'DIAGRAM', 'FILES', 'BROWSER',
    ])
    expect(services.canvasService.createConnection).toHaveBeenCalledTimes(5)
    expect(services.canvasService.createConnection.mock.calls.map(([input]) => [input.sourceNodeId, input.targetNodeId])).toEqual([
      ['node-1', 'node-2'],
      ['node-2', 'node-3'],
      ['node-1', 'node-4'],
      ['node-4', 'node-5'],
      ['node-5', 'node-6'],
    ])
    expect(services.projectService.create).not.toHaveBeenCalled()
  })
})
