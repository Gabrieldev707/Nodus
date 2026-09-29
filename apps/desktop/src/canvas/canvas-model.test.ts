import type { CanvasSnapshot } from '@nodus/orchestration'
import { describe, expect, it } from 'vitest'

import { projectCanvas, toGeometryInput } from './canvas-model.js'

const snapshot: CanvasSnapshot = {
  projectId: '9d74067e-3df0-44d2-b214-f9debf646c95',
  nodes: [{
    id: '2539baf9-af3c-42b4-982d-ea64baa76440', projectId: '9d74067e-3df0-44d2-b214-f9debf646c95',
    type: 'TERMINAL', position: { x: 40, y: 60 }, size: { width: 300, height: 190 },
    configuration: { title: 'Codex' }, visualState: { status: 'IDLE' },
    createdAt: '2026-09-04T19:00:00.000Z', updatedAt: '2026-09-04T19:00:00.000Z',
  }, {
    id: '54148376-f6b7-4ecc-9a9e-6e9f033c3bc6', projectId: '9d74067e-3df0-44d2-b214-f9debf646c95',
    type: 'FILES', position: { x: 440, y: 60 }, size: { width: 280, height: 180 },
    configuration: { title: 'Files' }, visualState: { status: 'IDLE' },
    createdAt: '2026-09-04T19:00:01.000Z', updatedAt: '2026-09-04T19:00:01.000Z',
  }],
  connections: [{
    id: '56b4dbfb-b030-4e68-ac44-409d270dd97b', projectId: '9d74067e-3df0-44d2-b214-f9debf646c95',
    sourceNodeId: '2539baf9-af3c-42b4-982d-ea64baa76440', targetNodeId: '54148376-f6b7-4ecc-9a9e-6e9f033c3bc6',
    direction: 'FORWARD', contextPolicy: { explicit: true }, capabilities: ['HANDOFF'], lastHandoffId: null,
    state: 'HANDOFF', createdAt: '2026-09-04T19:00:02.000Z', updatedAt: '2026-09-04T19:00:02.000Z',
  }],
  runtime: [{ nodeId: '2539baf9-af3c-42b4-982d-ea64baa76440', kind: 'TERMINAL', status: 'ACTIVE' }],
}

describe('Canvas renderer projection', () => {
  it('maps persisted geometry and observable runtime into controlled flow nodes', () => {
    const flow = projectCanvas(snapshot)

    expect(flow.nodes[0]).toMatchObject({
      id: snapshot.nodes[0]!.id, type: 'nodus', position: { x: 40, y: 60 },
      width: 300, height: 190,
      data: { title: 'Codex', nodeType: 'TERMINAL', projectId: snapshot.projectId, configuration: { title: 'Codex' }, operationalStatus: 'RUNNING' },
    })
    expect(flow.nodes[1]?.data.operationalStatus).toBe('IDLE')
    expect(flow.edges).toEqual([expect.objectContaining({
      id: snapshot.connections[0]!.id, source: snapshot.nodes[0]!.id, target: snapshot.nodes[1]!.id,
      type: 'semantic', data: expect.objectContaining({
        state: 'HANDOFF', direction: 'FORWARD', connection: snapshot.connections[0],
      }),
    })])
  })

  it('creates a persistence command from final controlled node geometry', () => {
    const node = projectCanvas(snapshot).nodes[0]!

    expect(toGeometryInput(snapshot.projectId, { ...node, position: { x: 101, y: 202 }, width: 360, height: 240 })).toEqual({
      projectId: snapshot.projectId, nodeId: node.id,
      position: { x: 101, y: 202 }, size: { width: 360, height: 240 },
    })
  })
})
