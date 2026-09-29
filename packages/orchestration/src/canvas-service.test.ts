import { EventBus } from '@nodus/events'
import {
  ConnectionRepository,
  migrate,
  NodeRepository,
  openNodusDatabase,
  ProjectRepository,
  TerminalSessionRepository,
} from '@nodus/persistence'
import { afterEach, describe, expect, it } from 'vitest'

import { CanvasService } from './canvas-service.js'

const databases: ReturnType<typeof openNodusDatabase>[] = []
afterEach(() => { for (const database of databases.splice(0)) database.close() })

function setup() {
  const database = openNodusDatabase(':memory:')
  databases.push(database)
  migrate(database)
  const projects = new ProjectRepository(database.db)
  projects.insert({
    id: '9d74067e-3df0-44d2-b214-f9debf646c95', name: 'Nodus', workspacePath: 'C:/work/nodus', repository: null,
    createdAt: '2026-09-04T19:00:00.000Z', updatedAt: '2026-09-04T19:00:00.000Z',
  })
  const ids = [
    '2539baf9-af3c-42b4-982d-ea64baa76440',
    '54148376-f6b7-4ecc-9a9e-6e9f033c3bc6',
    '56b4dbfb-b030-4e68-ac44-409d270dd97b',
  ]
  const terminals = new TerminalSessionRepository(database.db)
  const service = new CanvasService({
    projects, nodes: new NodeRepository(database.db), connections: new ConnectionRepository(database.db),
    terminals,
    events: new EventBus(), createId: () => ids.shift()!, clock: () => '2026-09-04T19:00:01.000Z',
  })
  return { service, terminals, projectId: '9d74067e-3df0-44d2-b214-f9debf646c95' }
}

describe('CanvasService', () => {
  it('persists node geometry and returns a stable project snapshot', async () => {
    const { service, projectId } = setup()
    const node = await service.createNode({
      projectId, type: 'CONVERSATION', position: { x: 40, y: 60 }, size: { width: 280, height: 180 },
    })
    await service.updateNodeGeometry({
      projectId, nodeId: node.id, position: { x: 100, y: 120 }, size: { width: 340, height: 220 },
    })

    expect(service.snapshot(projectId)).toMatchObject({
      nodes: [{ id: node.id, position: { x: 100, y: 120 }, size: { width: 340, height: 220 } }],
      connections: [],
    })
  })

  it('creates one explicit project-local connection and rejects self or duplicate edges', async () => {
    const { service, projectId } = setup()
    const source = await service.createNode({
      projectId, type: 'CONVERSATION', position: { x: 0, y: 0 }, size: { width: 280, height: 180 },
    })
    const target = await service.createNode({
      projectId, type: 'TERMINAL', position: { x: 400, y: 0 }, size: { width: 280, height: 180 },
    })
    const connection = await service.createConnection({ projectId, sourceNodeId: source.id, targetNodeId: target.id })

    expect(connection).toMatchObject({ direction: 'FORWARD', state: 'IDLE', capabilities: ['HANDOFF'] })
    await expect(service.createConnection({ projectId, sourceNodeId: source.id, targetNodeId: source.id }))
      .rejects.toThrow('A Canvas node cannot connect to itself')
    await expect(service.createConnection({ projectId, sourceNodeId: source.id, targetNodeId: target.id }))
      .rejects.toThrow('Canvas connection already exists')
  })

  it('deletes only a project-owned connection', async () => {
    const { service, projectId } = setup()
    const source = await service.createNode({
      projectId, type: 'CONVERSATION', position: { x: 0, y: 0 }, size: { width: 280, height: 180 },
    })
    const target = await service.createNode({
      projectId, type: 'TERMINAL', position: { x: 400, y: 0 }, size: { width: 280, height: 180 },
    })
    const connection = await service.createConnection({ projectId, sourceNodeId: source.id, targetNodeId: target.id })

    await expect(service.deleteConnection({ projectId, connectionId: connection.id })).resolves.toBe(true)
    expect(service.snapshot(projectId).connections).toEqual([])
    await expect(service.deleteConnection({ projectId, connectionId: connection.id }))
      .rejects.toThrow('Canvas connection does not belong to project')
    await expect(service.deleteConnection({ projectId: '11111111-1111-4111-8111-111111111111', connectionId: connection.id }))
      .rejects.toThrow('Project not found')
  })

  it('projects the latest observable terminal status without storing it on the node', async () => {
    const { service, terminals, projectId } = setup()
    const node = await service.createNode({
      projectId, type: 'TERMINAL', position: { x: 0, y: 0 }, size: { width: 280, height: 180 },
    })
    terminals.insert({
      id: '93e04cd7-ad83-48d3-ac62-4093730d4764', projectId, nodeId: node.id, status: 'ACTIVE',
      cwd: 'C:/work/nodus', processId: 4242, logPath: 'terminal.log',
      createdAt: '2026-09-04T19:00:02.000Z', updatedAt: '2026-09-04T19:00:02.000Z',
    })

    expect(service.snapshot(projectId).runtime).toEqual([{ nodeId: node.id, kind: 'TERMINAL', status: 'ACTIVE' }])
    expect(service.snapshot(projectId).nodes[0]?.visualState).toEqual({ status: 'IDLE' })
  })
})
