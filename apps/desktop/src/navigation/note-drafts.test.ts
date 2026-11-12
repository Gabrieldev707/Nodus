import { expect, it } from 'vitest'
import { updateNoteDrafts } from './note-drafts.js'
import { reconcileSavedDraft } from '../context/context-model.js'

it('removes a saved draft so reopening after an MCP update uses the current persisted note', () => {
  const saved = updateNoteDrafts({ review: { markdown: 'old review', baseVersion: 1 } }, 'review', 'old review', 1, 'old review')
  const externalNote = { markdown: 'new MCP review', version: 2 }
  expect(saved['review']?.markdown ?? externalNote.markdown).toBe('new MCP review')
})
it('retains edits made during a save with the new base version and preserves other drafts', () => {
  const other = { markdown: 'unsaved user work', baseVersion: 3 }
  expect(updateNoteDrafts({ other }, 'review', 'typed during save', 2, 'saved text')).toEqual({ other, review: { markdown: 'typed during save', baseVersion: 2 } })
})
it('preserves an unsaved empty note instead of treating it as a clean draft', () => {
  expect(updateNoteDrafts({}, 'note', '', 4, 'previous content')).toEqual({ note: { markdown: '', baseVersion: 4 } })
})
it('keeps an undo made during a pending save even when it cleared the clean draft cache', () => {
  const duringSave = updateNoteDrafts({}, 'note', 'original', 1, 'original')
  const latest = duringSave['note']?.markdown ?? 'original'
  const reconciled = reconcileSavedDraft('submitted edit', latest, 'submitted edit')
  expect(updateNoteDrafts(duringSave, 'note', reconciled, 2, 'submitted edit')).toEqual({ note: { markdown: 'original', baseVersion: 2 } })
})
