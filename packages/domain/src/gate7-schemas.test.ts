import { describe, expect, it } from 'vitest'

import {
  saveDiagramInputSchema,
  saveNoteInputSchema,
  setFileSelectionInputSchema,
  toggleChecklistItemInputSchema,
} from './schemas.js'

const projectId = '10000000-0000-4000-8000-000000000001'
const nodeId = '10000000-0000-4000-8000-000000000002'

describe('Gate 7 context-surface boundaries', () => {
  it('accepts only normalized project-relative file selections', () => {
    expect(setFileSelectionInputSchema.parse({ projectId, nodeId, path: 'src/index.ts', selected: true }).path)
      .toBe('src/index.ts')
    for (const path of ['../secret.txt', '/etc/passwd', 'C:/secret.txt', 'C:secret.txt', 'a.txt:stream', 'a\0b', 'src\\index.ts', 'src/./index.ts']) {
      expect(setFileSelectionInputSchema.safeParse({ projectId, nodeId, path, selected: true }).success).toBe(false)
    }
  })

  it('bounds Markdown, checklist lines, and optimistic versions', () => {
    expect(saveNoteInputSchema.safeParse({ projectId, nodeId, markdown: '# Note\n- [ ] verify', expectedVersion: null }).success)
      .toBe(true)
    expect(toggleChecklistItemInputSchema.safeParse({ projectId, noteId: nodeId, line: -1, expectedVersion: 1 }).success)
      .toBe(false)
    expect(saveNoteInputSchema.safeParse({ projectId, nodeId, markdown: 'x', expectedVersion: -1 }).success)
      .toBe(false)
  })

  it('accepts a small valid diagram and rejects dangling or duplicate structure', () => {
    const valid = {
      projectId, nodeId, title: 'Flow', expectedVersion: null,
      elements: [
        { id: 'a', kind: 'CONCEPT', label: 'Context' },
        { id: 'b', kind: 'PROCESS', label: 'Run' },
      ],
      edges: [{ id: 'edge-1', sourceId: 'a', targetId: 'b', label: 'dispatches' }],
    }
    expect(saveDiagramInputSchema.safeParse(valid).success).toBe(true)
    expect(saveDiagramInputSchema.safeParse({ ...valid, edges: [{ ...valid.edges[0], targetId: 'missing' }] }).success)
      .toBe(false)
    expect(saveDiagramInputSchema.safeParse({ ...valid, elements: [valid.elements[0], valid.elements[0]] }).success)
      .toBe(false)
  })
})
