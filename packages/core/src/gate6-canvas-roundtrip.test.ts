import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, describe, expect, it } from 'vitest'

import { createCoreApplication } from './application.js'

const temporaryDirectories: string[] = []
const applications: ReturnType<typeof createCoreApplication>[] = []
afterEach(async () => {
  for (const application of applications.splice(0)) {
    if (application.runtime.snapshot().state === 'STARTED') await application.stop()
  }
  await Promise.all(temporaryDirectories.splice(0).map((path) => rm(path, { recursive: true, force: true })))
})

async function graphql(application: ReturnType<typeof createCoreApplication>, query: string, variables?: object) {
  const response = await application.graphql.fetch('http://nodus.local/graphql', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query, variables }),
  })
  return response.json() as Promise<{ data?: Record<string, unknown>; errors?: Array<{ message: string }> }>
}

describe('Gate 6 persisted Canvas roundtrip', () => {
  it('reopens six node types, geometry, and a semantic connection from SQLite', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'nodus-gate6-canvas-'))
    temporaryDirectories.push(directory)
    const databasePath = join(directory, 'nodus.sqlite')
    let application = createCoreApplication({ databasePath })
    applications.push(application)
    application.start()
    const created = await graphql(application,
      'mutation($input: CreateProjectInput!) { createProject(input: $input) { id } }',
      { input: { name: 'Nodus Canvas', workspacePath: directory } },
    )
    const projectId = (created.data?.['createProject'] as { id: string }).id
    const ids: string[] = []
    for (const [index, type] of ['CONVERSATION', 'TERMINAL', 'NOTE', 'DIAGRAM', 'FILES', 'BROWSER'].entries()) {
      const response = await graphql(application, `mutation($input: CreateCanvasNodeInput!) {
        createCanvasNode(input: $input) { id type }
      }`, { input: { projectId, type, x: index * 320, y: index % 2 * 240, width: 280, height: 180 } })
      expect(response.errors).toBeUndefined()
      ids.push((response.data?.['createCanvasNode'] as { id: string }).id)
    }
    await graphql(application, `mutation($input: UpdateCanvasNodeGeometryInput!) {
      updateCanvasNodeGeometry(input: $input) { id }
    }`, { input: { projectId, nodeId: ids[1], x: 444, y: 222, width: 360, height: 240 } })
    const connected = await graphql(application, `mutation($input: CreateCanvasConnectionInput!) {
      createCanvasConnection(input: $input) { id state direction }
    }`, { input: { projectId, sourceNodeId: ids[0], targetNodeId: ids[1] } })
    expect(connected.errors).toBeUndefined()
    await application.stop()

    application = createCoreApplication({ databasePath })
    applications.push(application)
    application.start()
    try {
      const reopened = await graphql(application, `query($projectId: ID!) {
        canvas(projectId: $projectId) {
          nodes { id type x y width height }
          connections { sourceNodeId targetNodeId state direction }
        }
      }`, { projectId })
      const canvas = reopened.data?.['canvas'] as {
        nodes: Array<{ id: string; type: string; x: number; y: number; width: number; height: number }>
        connections: Array<{ sourceNodeId: string; targetNodeId: string; state: string; direction: string }>
      }
      expect(canvas.nodes.map((node) => node.type)).toEqual(['CONVERSATION', 'TERMINAL', 'NOTE', 'DIAGRAM', 'FILES', 'BROWSER'])
      expect(canvas.nodes[1]).toMatchObject({ x: 444, y: 222, width: 360, height: 240 })
      expect(canvas.connections).toEqual([{
        sourceNodeId: ids[0], targetNodeId: ids[1], state: 'IDLE', direction: 'FORWARD',
      }])
    } finally {
      await application.stop()
    }
  })
})
