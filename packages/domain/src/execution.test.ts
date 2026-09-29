import { describe, expect, it } from 'vitest'

import { parseExecutableChecklist, transitionChecklistItem } from './execution.js'

describe('EV8 deterministic executable Markdown', () => {
  it('parses only canonical checkboxes and gives duplicate text distinct stable occurrence keys', () => {
    expect(parseExecutableChecklist([
      '# Work',
      'normal prose',
      '- [ ] implement schema',
      '- [x] already complete',
      '1. [ ] ordered is normal Markdown',
      '* [ ] implement schema',
    ].join('\n'))).toEqual([
      { line: 2, text: 'implement schema', checked: false, occurrence: 0, identityKey: 'implement schema\u00000' },
      { line: 3, text: 'already complete', checked: true, occurrence: 0, identityKey: 'already complete\u00000' },
      { line: 5, text: 'implement schema', checked: false, occurrence: 1, identityKey: 'implement schema\u00001' },
    ])
  })

  it('rejects illegal state transitions and allows explicit recovery from BLOCKED or SKIPPED', () => {
    const states = ['TODO', 'RUNNING', 'DONE', 'BLOCKED', 'SKIPPED'] as const
    const legal = new Set(['TODO>RUNNING', 'TODO>SKIPPED', 'RUNNING>DONE', 'RUNNING>BLOCKED', 'RUNNING>SKIPPED', 'BLOCKED>TODO', 'BLOCKED>SKIPPED', 'SKIPPED>TODO'])
    for (const current of states) for (const next of states) {
      if (legal.has(`${current}>${next}`)) expect(transitionChecklistItem(current, next)).toBe(next)
      else expect(() => transitionChecklistItem(current, next)).toThrow(/Illegal checklist transition/u)
    }
  })
})
