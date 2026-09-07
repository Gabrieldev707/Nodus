import type { Connection, Node, Project } from '@nodus/domain'
import { afterEach, describe, expect, it } from 'vitest'

import { openNodusDatabase } from './database.js'
import { migrate } from './migrations.js'
import { ConnectionRepository, NodeRepository, ProjectRepository } from './repositories.js'

const databases: ReturnType<typeof openNodusDatabase>[] = []
afterEach(() => { for (const database of databases.splice(0)) database.close() })

function setup() {
  const database = openNodusDatabase(':memory:')
  databases.push(database)
  migrate(database)
  const projects = new ProjectRepository(database.db)
  const project: Project = {
    id: '9d74067e-3df0-44d2-b214-f9debf646c95', name: 'Nodus', workspacePath: 'C:/work/nodus', repository: null,
    createdAt: '2026-09-04T19:00:00.000Z', updatedAt: '2026-09-04T19:00:00.000Z',
  }
  projects.insert(project)
  return { database, project }
}

describe('Canvas repositories', () => {
  it('persists nodes in stable creation order and updates only geometry', () => {
    const { database, project } = setup()
    const nodes = new NodeRepository(database.db)
    const first: Node = {
      id: '2539baf9-af3c-42b4-982d-ea64baa76440', projectId: project.id, type: 'CONVERSATION',
      position: { x: 40, y: 50 }, size: { width: 280, height: 180 }, configuration: { title: 'Discussion' },
      visualState: { status: 'IDLE' }, createdAt: '2026-09-04T19:00:00.000Z', updatedAt: '2026-09-04T19:00:00.000Z',
    }
    const second: Node = {
      ...first, id: '54148376-f6b7-4ecc-9a9e-6e9f033c3bc6', type: 'TERMINAL',
      createdAt: '2026-09-04T19:00:01.000Z', updatedAt: '2026-09-04T19:00:01.000Z',
    }
    nodes.insert(second)
    nodes.insert(first)
    const updated = nodes.updateGeometry(first.id, project.id, { x: 90, y: 110 }, { width: 320, height: 220 }, '2026-09-04T19:01:00.000Z')

    expect(updated).toMatchObject({ position: { x: 90, y: 110 }, size: { width: 320, height: 220 } })
    expect(updated.configuration).toEqual({ title: 'Discussion' })
    expect(nodes.listByProject(project.id).map((node) => node.id)).toEqual([first.id, second.id])
  })

  it('roundtrips first-class semantic connections', () => {
    const { database, project } = setup()
    const nodes = new NodeRepository(database.db)
    const connections = new ConnectionRepository(database.db)
    const base: Node = {
      id: '2539baf9-af3c-42b4-982d-ea64baa76440', projectId: project.id, type: 'CONVERSATION',
      position: { x: 0, y: 0 }, size: { width: 280, height: 180 }, configuration: {}, visualState: {},
      createdAt: '2026-09-04T19:00:00.000Z', updatedAt: '2026-09-04T19:00:00.000Z',
    }
    nodes.insert(base)
    nodes.insert({ ...base, id: '54148376-f6b7-4ecc-9a9e-6e9f033c3bc6', type: 'TERMINAL' })
    const connection: Connection = {
      id: '56b4dbfb-b030-4e68-ac44-409d270dd97b', projectId: project.id,
      sourceNodeId: base.id, targetNodeId: '54148376-f6b7-4ecc-9a9e-6e9f033c3bc6', direction: 'FORWARD',
      contextPolicy: { explicit: true }, capabilities: ['HANDOFF'], lastHandoffId: null, state: 'IDLE',
      createdAt: '2026-09-04T19:00:02.000Z', updatedAt: '2026-09-04T19:00:02.000Z',
    }
    connections.insert(connection)

    expect(connections.get(connection.id)).toEqual(connection)
    expect(connections.listByProject(project.id)).toEqual([connection])
  })
})

