import type { Connection, CreateProjectInput, Handoff, Node, Project, ResourceSample, TerminalSession } from '@nodus/domain'
import { randomUUID } from 'node:crypto'
import { describe, expect, it } from 'vitest'

import { createNodusGraphQLApi } from './api.js'

async function execute(api: ReturnType<typeof createNodusGraphQLApi>, query: string, variables?: object) {
  const response = await api.fetch('http://nodus.local/graphql', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  })
  return response.json() as Promise<{ data?: Record<string, unknown>; errors?: { message: string }[] }>
}

function createServices() {
  const projects: Project[] = []
  return {
    listProjects: () => [...projects],
    createProject: (input: CreateProjectInput) => {
      const now = '2026-09-04T04:00:00.000Z'
      const project: Project = { id: randomUUID(), ...input, repository: null, createdAt: now, updatedAt: now }
      projects.push(project)
      return project
    },
    listActivity: () => [],
  }
}

describe('in-process GraphQL API', () => {
  it('reports health without opening a network listener', async () => {
    const api = createNodusGraphQLApi(createServices())

    expect(await execute(api, '{ health }')).toEqual({ data: { health: 'READY' } })
  })

  it('creates and lists a validated Project', async () => {
    const api = createNodusGraphQLApi(createServices())
    const mutation = `mutation Create($input: CreateProjectInput!) {
      createProject(input: $input) { id name workspacePath }
    }`

    const created = await execute(api, mutation, { input: { name: 'Nodus', workspacePath: 'C:/work/nodus' } })
    const listed = await execute(api, '{ projects { id name workspacePath } }')

    expect(created.errors).toBeUndefined()
    expect(listed.data?.['projects']).toEqual([created.data?.['createProject']])
  })

  it('rejects invalid project input at the boundary', async () => {
    const api = createNodusGraphQLApi(createServices())

    const result = await execute(
      api,
      'mutation($input: CreateProjectInput!) { createProject(input: $input) { id } }',
      { input: { name: '   ', workspacePath: '' } },
    )

    expect(result.data).toBeNull()
    expect(result.errors?.[0]?.message).toBe('Invalid project input')
  })

  it('exposes terminal lifecycle, resources, and subscription output through injected services', async () => {
    const projectId = '9d74067e-3df0-44d2-b214-f9debf646c95'
    const sessionId = '93e04cd7-ad83-48d3-ac62-4093730d4764'
    const terminal: TerminalSession = {
      id: sessionId, projectId, nodeId: null, status: 'ACTIVE', cwd: 'C:/work/nodus', processId: 4242,
      logPath: 'terminal.log', createdAt: '2026-09-04T04:00:00.000Z', updatedAt: '2026-09-04T04:00:00.000Z',
    }
    const sample: ResourceSample = {
      id: 'c23564f8-f432-4fcc-b47b-735d387bcae9', projectId, sessionId, processId: 4242,
      runtimeMs: 10, ramBytes: null, cpuPercent: null, sampledAt: '2026-09-04T04:00:01.000Z',
    }
    const sent: string[] = []
    const api = createNodusGraphQLApi({
      ...createServices(),
      terminals: {
        list: () => [terminal], start: () => terminal,
        write: (id, data) => { sent.push(`${id}:${data}`); return terminal },
        interrupt: () => terminal, stop: () => ({ ...terminal, status: 'STOPPING' }), sample: () => sample,
        async *observe() {
          yield { sessionId, sequence: 1, data: 'hello', occurredAt: '2026-09-04T04:00:01.000Z' }
        },
      },
    })

    const listed = await execute(api, 'query($id: ID!) { terminalSessions(projectId: $id) { id status } }', { id: projectId })
    const written = await execute(api, 'mutation($id: ID!) { writeTerminal(sessionId: $id, data: "dir\\r") { id } }', { id: sessionId })
    expect(listed.data?.['terminalSessions']).toEqual([{ id: sessionId, status: 'ACTIVE' }])
    expect(written.errors).toBeUndefined()
    expect(sent).toContain(`${sessionId}:dir\r`)

    const response = await api.fetch('http://nodus.local/graphql', {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'text/event-stream' },
      body: JSON.stringify({
        query: 'subscription($id: ID!) { terminalOutput(sessionId: $id) { sequence data } }',
        variables: { id: sessionId },
      }),
    })
    expect(await response.text()).toContain('"terminalOutput":{"sequence":1,"data":"hello"}')
  })

  it('exposes explicit conversation capture and deterministic result transfer', async () => {
    const projectId = '9d74067e-3df0-44d2-b214-f9debf646c95'
    const runId = '54148376-f6b7-4ecc-9a9e-6e9f033c3bc6'
    const handoff: Handoff = {
      id: '2539baf9-af3c-42b4-982d-ea64baa76440', projectId,
      source: { kind: 'CONVERSATION', id: null }, destination: { kind: 'CODEX', id: null },
      instruction: 'Implement safely', status: 'READY', createdAt: '2026-09-04T18:00:00.000Z', sentAt: null, metadata: {},
    }
    const captured: unknown[] = []
    const api = createNodusGraphQLApi({
      ...createServices(),
      workflows: {
        listHandoffs: () => [], listRuns: () => [], getRunResult: () => null,
        createHandoff: () => handoff, dispatch: () => { throw new Error('unused') },
        captureConversationSelection: (input: unknown) => { captured.push(input); return handoff },
        formatConversationResult: () => 'NODUS RUN RESULT\nRun: run-1',
      },
    })

    const created = await execute(api, `mutation($input: CaptureConversationSelectionInput!) {
      captureConversationSelection(input: $input) { id status }
    }`, { input: {
      projectId, providerId: 'chatgpt', conversationSessionId: null,
      destinationKind: 'CODEX', destinationId: null, instruction: 'Implement safely',
      selectedText: 'Only this selected requirement crosses the boundary.',
    } })
    const transfer = await execute(api,
      'query($runId: ID!) { conversationResultTransfer(runId: $runId) }', { runId })

    expect(created).toEqual({ data: { captureConversationSelection: { id: handoff.id, status: 'READY' } } })
    expect(captured).toEqual([{
      projectId, providerId: 'chatgpt', conversationSessionId: null,
      destination: { kind: 'CODEX', id: null }, instruction: 'Implement safely',
      selectedText: 'Only this selected requirement crosses the boundary.',
    }])
    expect(transfer).toEqual({ data: { conversationResultTransfer: 'NODUS RUN RESULT\nRun: run-1' } })
  })

  it('exposes validated project Canvas snapshots and geometry commands', async () => {
    const projectId = '9d74067e-3df0-44d2-b214-f9debf646c95'
    const nodeId = '2539baf9-af3c-42b4-982d-ea64baa76440'
    const targetId = '54148376-f6b7-4ecc-9a9e-6e9f033c3bc6'
    const node: Node = {
      id: nodeId, projectId, type: 'CONVERSATION', position: { x: 40, y: 60 }, size: { width: 280, height: 180 },
      configuration: { title: 'Conversation' }, visualState: { status: 'IDLE' },
      createdAt: '2026-09-04T19:00:00.000Z', updatedAt: '2026-09-04T19:00:00.000Z',
    }
    const connection: Connection = {
      id: '56b4dbfb-b030-4e68-ac44-409d270dd97b', projectId, sourceNodeId: nodeId, targetNodeId: targetId,
      direction: 'FORWARD', contextPolicy: { explicit: true }, capabilities: ['HANDOFF'], lastHandoffId: null,
      state: 'IDLE', createdAt: '2026-09-04T19:00:01.000Z', updatedAt: '2026-09-04T19:00:01.000Z',
    }
    const geometry: unknown[] = []
    const api = createNodusGraphQLApi({
      ...createServices(),
      canvas: {
        snapshot: () => ({ projectId, nodes: [node], connections: [connection], runtime: [] }),
        createNode: () => node,
        updateNodeGeometry: (input: unknown) => { geometry.push(input); return { ...node, ...(input as object) } },
        createConnection: () => connection,
      },
    })

    const snapshot = await execute(api, `query($projectId: ID!) {
      canvas(projectId: $projectId) {
        projectId nodes { id type x y width height configurationJson visualStateJson }
        connections { id sourceNodeId targetNodeId direction state }
      }
    }`, { projectId })
    const moved = await execute(api, `mutation($input: UpdateCanvasNodeGeometryInput!) {
      updateCanvasNodeGeometry(input: $input) { id x y width height }
    }`, { input: { projectId, nodeId, x: 100, y: 120, width: 340, height: 220 } })
    const invalid = await execute(api, `mutation($input: UpdateCanvasNodeGeometryInput!) {
      updateCanvasNodeGeometry(input: $input) { id }
    }`, { input: { projectId, nodeId, x: 0, y: 0, width: 100, height: 50 } })

    expect(snapshot.errors).toBeUndefined()
    expect(snapshot.data?.['canvas']).toMatchObject({
      projectId, nodes: [{ id: nodeId, x: 40, y: 60, width: 280, height: 180 }],
      connections: [{ sourceNodeId: nodeId, targetNodeId: targetId, state: 'IDLE' }],
    })
    expect(moved.errors).toBeUndefined()
    expect(geometry).toEqual([{ projectId, nodeId, position: { x: 100, y: 120 }, size: { width: 340, height: 220 } }])
    expect(invalid.errors?.[0]?.message).toBe('Invalid Canvas geometry input')
  })
})
