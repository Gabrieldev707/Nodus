import type { CreateProjectInput, CreateSourceInput, Source } from '@nodus/domain'
import { describe, expect, it, vi } from 'vitest'

import { createNodusGraphQLApi } from './api.js'

const projectId = '9d74067e-3df0-44d2-b214-f9debf646c95'
const sourceId = '2539baf9-af3c-42b4-982d-ea64baa76440'
const source: Source = {
  id: sourceId, projectId, type: 'FILE', origin: 'workspace', identityKey: 'hash', locator: { path: 'src/a.ts' },
  metadata: {}, trust: 'TRUSTED_LOCAL', referenceMode: 'LIVE_REFERENCE', selected: true,
  payload: null, payloadArtifact: null, payloadSha256: null, payloadBytes: null,
  baselineSha256: 'a'.repeat(64), baselineBytes: 12,
  createdAt: '2026-09-10T05:00:00.000Z', updatedAt: '2026-09-10T05:00:00.000Z',
}

async function request(api: ReturnType<typeof createNodusGraphQLApi>, query: string, variables?: object) {
  const response = await api.fetch('http://nodus.local/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query, variables }) })
  return response.json() as Promise<{ data?: Record<string, unknown>; errors?: { message: string }[] }>
}

describe('EV7 Sources GraphQL boundary', () => {
  it('validates creation and exposes list, selection, inspection, compilation and removal', async () => {
    const create = vi.fn((input: CreateSourceInput) => ({ ...source, projectId: input.projectId }))
    const setSelected = vi.fn(() => ({ ...source, selected: false }))
    const remove = vi.fn()
    const compile = vi.fn(() => ({ selections: [{ id: source.id, type: 'FILE', ordinal: 0, included: true, source: {}, content: 'hello' }], excluded: [] }))
    const api = createNodusGraphQLApi({
      listProjects: () => [], createProject: (input: CreateProjectInput) => { throw new Error(`unused: ${input.name}`) }, listActivity: () => [],
      sources: {
        create, list: () => [source], setSelected, remove,
        inspect: () => ({ source, status: 'AVAILABLE', currentSha256: source.baselineSha256, currentBytes: 12, changedSinceCapture: false, reasonCode: null }),
        compile,
      },
    })
    const created = await request(api, `mutation($input: CreateSourceInput!) { createSource(input: $input) { id type locatorJson trust selected } }`, {
      input: { projectId, type: 'FILE', origin: 'workspace', locatorJson: '{"path":"src/a.ts"}', metadataJson: '{}', selected: true },
    })
    const queried = await request(api, `query($projectId: ID!, $sourceId: ID!) { sources(projectId: $projectId) { id type } inspectSource(projectId: $projectId, sourceId: $sourceId) compileSources(projectId: $projectId, sourceIds: [$sourceId]) }`, { projectId, sourceId })
    const changed = await request(api, `mutation($projectId: ID!, $sourceId: ID!) { setSourceSelected(projectId: $projectId, sourceId: $sourceId, selected: false) { selected } removeSource(projectId: $projectId, sourceId: $sourceId) }`, { projectId, sourceId })
    const invalid = await request(api, `mutation($input: CreateSourceInput!) { createSource(input: $input) { id } }`, {
      input: { projectId, type: 'FILE', origin: 'workspace', locatorJson: '{"path":"../escape"}', metadataJson: '{}', selected: true },
    })
    const duplicateCompilation = await request(api, `query($projectId: ID!, $sourceIds: [ID!]) { compileSources(projectId: $projectId, sourceIds: $sourceIds) }`, {
      projectId, sourceIds: [sourceId, sourceId],
    })

    expect(created.errors).toBeUndefined()
    expect(created.data?.['createSource']).toMatchObject({ id: sourceId, type: 'FILE', locatorJson: '{"path":"src/a.ts"}', trust: 'TRUSTED_LOCAL', selected: true })
    expect(queried.errors).toBeUndefined()
    expect(String(queried.data?.['inspectSource'])).toContain('AVAILABLE')
    expect(String(queried.data?.['compileSources'])).toContain('hello')
    expect(changed.data).toEqual({ setSourceSelected: { selected: false }, removeSource: true })
    expect(invalid.errors?.[0]?.message).toBe('Invalid Source input')
    expect(duplicateCompilation.errors?.[0]?.message).toBe('Invalid Source compilation input')
    expect(compile).toHaveBeenCalledOnce()
    expect(create).toHaveBeenCalledOnce()
    expect(setSelected).toHaveBeenCalledWith(projectId, sourceId, false)
    expect(remove).toHaveBeenCalledWith(projectId, sourceId)
  })
})
