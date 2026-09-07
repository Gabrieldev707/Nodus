import type { CreateProjectInput, Diagram, FileSelection, Note } from '@nodus/domain'
import { randomUUID } from 'node:crypto'
import { describe, expect, it, vi } from 'vitest'

import { createNodusGraphQLApi } from './api.js'

const projectId = '9d74067e-3df0-44d2-b214-f9debf646c95'
const nodeId = '2539baf9-af3c-42b4-982d-ea64baa76440'
async function execute(api: ReturnType<typeof createNodusGraphQLApi>, query: string, variables?: object) {
  const response = await api.fetch('http://nodus.local/graphql', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query, variables }),
  })
  return response.json() as Promise<{ data?: Record<string, unknown> | null; errors?: { message: string }[] }>
}

function baseServices() {
  return {
    listProjects: () => [],
    createProject: (input: CreateProjectInput) => ({
      id: randomUUID(), ...input, repository: null,
      createdAt: '2026-09-04T23:00:00.000Z', updatedAt: '2026-09-04T23:00:00.000Z',
    }),
    listActivity: () => [],
  }
}

describe('Gate 7 GraphQL boundary', () => {
  it('validates and exposes file selection, Note, Diagram, and context operations', async () => {
    const note: Note = {
      id: randomUUID(), projectId, nodeId, markdown: '# Context', version: 1,
      createdAt: '2026-09-04T23:00:00.000Z', updatedAt: '2026-09-04T23:00:00.000Z',
    }
    const diagram: Diagram = {
      id: randomUUID(), projectId, nodeId, title: 'Flow',
      elements: [{ id: 'a', kind: 'CONCEPT', label: 'Context' }], edges: [], version: 1,
      createdAt: note.createdAt, updatedAt: note.updatedAt,
    }
    const selection: FileSelection = { id: randomUUID(), projectId, nodeId, path: 'src/a.ts', createdAt: note.createdAt }
    const setFileSelection = vi.fn(() => [selection])
    const api = createNodusGraphQLApi({
      ...baseServices(),
      contextSurfaces: {
        filesSnapshot: () => [], setFileSelection,
        getNote: () => note, saveNote: () => note, toggleChecklistItem: () => note,
        getDiagram: () => diagram, saveDiagram: () => diagram,
        contextForNode: () => [{ id: note.id, type: 'NOTE', ordinal: 0, included: true, source: { nodeId }, content: note.markdown }],
        exportDiagram: () => 'NODUS_DIAGRAM_V1\ntitle=Flow\nelement a CONCEPT Context',
      },
    })
    const selected = await execute(api, `mutation($input: SetFileSelectionInput!) {
      setFileSelection(input: $input) { path }
    }`, { input: { projectId, nodeId, path: 'src/a.ts', selected: true } })
    const queried = await execute(api, `query($projectId: ID!, $nodeId: ID!) {
      note(projectId: $projectId, nodeId: $nodeId) { markdown version }
      diagram(projectId: $projectId, nodeId: $nodeId) { title version exportText }
      nodeContext(projectId: $projectId, nodeId: $nodeId) { type ordinal content }
    }`, { projectId, nodeId })
    const invalid = await execute(api, `mutation($input: SetFileSelectionInput!) {
      setFileSelection(input: $input) { path }
    }`, { input: { projectId, nodeId, path: '../secret', selected: true } })

    expect(selected).toEqual({ data: { setFileSelection: [{ path: 'src/a.ts' }] } })
    expect(queried.errors).toBeUndefined()
    expect(queried.data?.['diagram']).toMatchObject({ title: 'Flow', exportText: 'NODUS_DIAGRAM_V1\ntitle=Flow\nelement a CONCEPT Context' })
    expect(invalid.errors?.[0]?.message).toBe('Invalid file selection input')
    expect(setFileSelection).toHaveBeenCalledOnce()
  })
})
