import { describe, expect, it } from 'vitest'

import { captureConversationSelectionInputSchema, compileSourcesInputSchema, createSourceInputSchema, saveDiagramInputSchema } from './schemas.js'

describe('conversation selection boundary schema', () => {
  const base = {
    projectId: '9d74067e-3df0-44d2-b214-f9debf646c95',
    providerId: 'chatgpt',
    conversationSessionId: null,
    destination: { kind: 'CODEX', id: null },
    instruction: 'Implement this requirement',
  }

  it('preserves selected discussion text exactly', () => {
    const selectedText = '\nUser: preserve this formatting\n\nAssistant: acknowledged\n'
    const parsed = captureConversationSelectionInputSchema.parse({ ...base, selectedText })

    expect(parsed.selectedText).toBe(selectedText)
  })

  it('rejects an empty or whitespace-only transfer', () => {
    expect(captureConversationSelectionInputSchema.safeParse({ ...base, selectedText: '   \n' }).success).toBe(false)
  })
})

describe('Diagram hierarchy boundary schema', () => {
  const base = {
    projectId: '9d74067e-3df0-44d2-b214-f9debf646c95',
    nodeId: '07e0fdef-24a2-4eef-a7b0-09c693e9e89d',
    title: 'Architecture', edges: [], expectedVersion: null, formatVersion: 2 as const,
  }

  it('rejects transitive parent cycles', () => {
    const parsed = saveDiagramInputSchema.safeParse({ ...base, elements: [
      { id: 'a', kind: 'FRAME', label: 'A', parentId: 'b' },
      { id: 'b', kind: 'FRAME', label: 'B', parentId: 'a' },
    ] })
    expect(parsed.success).toBe(false)
    if (!parsed.success) expect(parsed.error.issues.some(issue => issue.message.includes('cycle'))).toBe(true)
  })

  it('accepts an acyclic nested group hierarchy', () => {
    expect(saveDiagramInputSchema.safeParse({ ...base, elements: [
      { id: 'outer', kind: 'FRAME', label: 'Outer' },
      { id: 'inner', kind: 'FRAME', label: 'Inner', parentId: 'outer' },
      { id: 'service', kind: 'RECTANGLE', label: 'Service', parentId: 'inner' },
    ] }).success).toBe(true)
  })
})

describe('EV7 Source provenance boundary schema', () => {
  const projectId = '9d74067e-3df0-44d2-b214-f9debf646c95'

  it('accepts only the truthful origin assigned to each Source type', () => {
    expect(createSourceInputSchema.safeParse({ projectId, type: 'FILE', origin: 'workspace', locator: { path: 'src/a.ts' }, metadata: {}, selected: true }).success).toBe(true)
    expect(createSourceInputSchema.safeParse({ projectId, type: 'FILE', origin: 'external', locator: { path: 'src/a.ts' }, metadata: {}, selected: true }).success).toBe(false)
    expect(createSourceInputSchema.safeParse({ projectId, type: 'WEB_SOURCE', origin: 'workspace', locator: { url: 'https://example.com' }, metadata: {}, content: 'data', selected: true }).success).toBe(false)
  })

  it('rejects non-JSON or oversized metadata and duplicate compilation membership', () => {
    const base = { projectId, type: 'FILE' as const, origin: 'workspace', locator: { path: 'src/a.ts' }, selected: true }
    expect(createSourceInputSchema.safeParse({ ...base, metadata: { invalid: undefined } }).success).toBe(false)
    expect(createSourceInputSchema.safeParse({ ...base, metadata: { large: 'x'.repeat(65_537) } }).success).toBe(false)
    const sourceId = '2539baf9-af3c-42b4-982d-ea64baa76440'
    expect(compileSourcesInputSchema.safeParse({ projectId, sourceIds: [sourceId, sourceId] }).success).toBe(false)
  })
})
