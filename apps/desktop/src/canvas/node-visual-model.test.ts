import { describe, expect, it } from 'vitest'

import { conversationTranscript, nodeTabs, previewDiagram, previewFiles, previewNote, terminalDimensions } from './node-visual-model.js'

describe('EV5 node visual contract', () => {
  it('uses only the approved limited tab family for every node type', () => {
    expect(nodeTabs('TERMINAL')).toEqual(['Terminal', 'Changes', 'Context', 'Run'])
    expect(nodeTabs('CONVERSATION')).toEqual(['Conversation', 'Sources', 'Handoffs'])
    expect(nodeTabs('BROWSER')).toEqual(['Browser', 'Sources', 'Activity'])
    expect(nodeTabs('FILES')).toEqual(['Files', 'Changes', 'Git'])
    expect(nodeTabs('DIAGRAM')).toEqual(['Canvas', 'Structure', 'Sources'])
    expect(nodeTabs('NOTE')).toEqual(['Note'])
  })

  it('builds bounded truthful previews from persisted data', () => {
    expect(previewNote('# Decision\n\n- [x] Keep Core ownership')).toEqual(['Decision', 'Keep Core ownership'])
    expect(previewFiles([{ name: 'src', kind: 'DIRECTORY', selected: false, gitStatus: 'MODIFIED', path: 'src', size: null, children: [{ name: 'main.ts', kind: 'FILE', selected: true, gitStatus: 'MODIFIED', path: 'src/main.ts', size: 42, children: [] }] }])).toEqual([
      { depth: 0, kind: 'DIRECTORY', label: 'src', selected: false, gitStatus: 'MODIFIED' },
      { depth: 1, kind: 'FILE', label: 'main.ts', selected: true, gitStatus: 'MODIFIED' },
    ])
    expect(previewDiagram({ elements: [{ id: 'a', kind: 'CONCEPT', label: 'Context' }], edges: [] })).toEqual([{ id: 'a', kind: 'CONCEPT', label: 'Context' }])
  })

  it('derives safe PTY dimensions from the selected visual surface', () => {
    expect(terminalDimensions(620, 260)).toEqual({ columns: 82, rows: 13 })
    expect(terminalDimensions(10, 10)).toEqual({ columns: 20, rows: 4 })
  })

  it('presents only explicit local conversation lines as truthful transcript entries', () => {
    expect(conversationTranscript('User: Review the architecture.\nAssistant: Keep the bridge provider-neutral.\nUnlabeled continuation')).toEqual([
      { role: 'USER', text: 'Review the architecture.' },
      { role: 'ASSISTANT', text: 'Keep the bridge provider-neutral.\nUnlabeled continuation' },
    ])
    expect(conversationTranscript('Selected excerpt without speaker metadata')).toEqual([
      { role: 'EXCERPT', text: 'Selected excerpt without speaker metadata' },
    ])
    expect(conversationTranscript('  \n')).toEqual([])
  })
})
