import { describe, expect, it } from 'vitest'

import { primaryHeader } from './header-model.js'

describe('post-EV11 primary chrome hierarchy', () => {
  it('keeps a raw workspace path out of the primary header while retaining semantic context', () => {
    expect(primaryHeader('canvas', { name: 'Nodus', workspacePath: 'C:/Users/name/AppData/Local/Temp/project' }, 'Review session')).toEqual({ eyebrow: 'Local project · Review session', title: 'Nodus' })
  })

  it.each([
    ['usage', 'Usage'],
    ['github', 'GitHub'],
    ['integrations', 'Connections'],
    ['library', 'Library'],
  ] as const)('labels the %s primary surface', (view, title) => {
    expect(primaryHeader(view, null, null)).toEqual({ eyebrow: 'General', title })
  })
})
