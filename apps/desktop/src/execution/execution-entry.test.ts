import type { Handoff, Note } from '@nodus/domain'
import { describe, expect, it } from 'vitest'

import { handoffExecutionEntry, noteExecutionEntry } from './execution-entry.js'

const note: Note = { id: 'note-1', projectId: 'project-1', nodeId: 'node-1', markdown: '# Saved\nReview this.', version: 2, createdAt: '2026-09-28T12:00:00.000Z', updatedAt: '2026-09-28T12:00:00.000Z' }
const handoff: Handoff = { id: 'handoff-1', projectId: 'project-1', source: { kind: 'NOTE', id: 'note-1' }, destination: { kind: 'TERMINAL', id: 'terminal-1' }, instruction: 'Review exact captured context', status: 'READY', createdAt: '2026-09-28T12:00:00.000Z', sentAt: null, metadata: {} }

describe('structured execution entry points', () => {
  it('offers a saved Note and refuses unsaved editor bytes', () => {
    expect(noteExecutionEntry(note, note.markdown)).toEqual({ source: { kind: 'NOTE', id: note.id }, instruction: 'Execute the saved Note context.', label: 'Saved Note' })
    expect(noteExecutionEntry(note, `${note.markdown}\nunsaved`)).toBeNull()
  })

  it('reuses the exact confirmed Handoff identity and instruction', () => {
    expect(handoffExecutionEntry(handoff)).toEqual({ source: { kind: 'HANDOFF', id: handoff.id }, instruction: handoff.instruction, label: 'Confirmed Handoff' })
    expect(handoffExecutionEntry({ ...handoff, status: 'DRAFT' })).toBeNull()
  })
})
