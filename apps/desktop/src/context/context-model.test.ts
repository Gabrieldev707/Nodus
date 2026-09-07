import { describe, expect, it } from 'vitest'

import { checklistItems, nextDiagramElementId, reconcileSavedDraft } from './context-model.js'

describe('Gate 7 renderer context model', () => {
  it('projects only canonical Markdown checklist lines with stable line indexes', () => {
    expect(checklistItems('# Work\n- [ ] first\ntext\n* [X] second')).toEqual([
      { line: 1, checked: false, label: 'first' },
      { line: 3, checked: true, label: 'second' },
    ])
  })

  it('chooses the first unused deterministic diagram element id', () => {
    expect(nextDiagramElementId([{ id: 'n1' }, { id: 'n3' }])).toBe('n2')
  })

  it('preserves edits made after dispatch when a deferred save response resolves', async () => {
    let resolveSave!: (value: string) => void
    const response = new Promise<string>((resolve) => { resolveSave = resolve })
    const submitted = '- [ ] original'
    let editor = submitted
    const pending = response.then((saved) => { editor = reconcileSavedDraft(submitted, editor, saved) })
    editor = '- [ ] newer unsaved text'
    resolveSave('- [x] original')
    await pending
    expect(editor).toBe('- [ ] newer unsaved text')
  })

  it('applies a canonical checklist response when the draft has not changed', () => {
    expect(reconcileSavedDraft('- [ ] original', '- [ ] original', '- [x] original')).toBe('- [x] original')
  })
})
