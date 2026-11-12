import { describe, expect, it } from 'vitest'
import { diagramToMermaid } from './diagram-engineering.js'

describe('Mermaid diagram export', () => {
  it('maps arbitrary IDs and hostile labels to inert quoted text', () => {
    const text = diagramToMermaid({ elements: [{ id: 'unsafe-id', kind: 'PROCESS', label: 'API"]\nclick n0 "https://evil.test" <script>' }, { id: 'b', kind: 'DECISION', label: 'OK?' }], edges: [{ id: 'e', sourceId: 'unsafe-id', targetId: 'b', label: 'x|y\n%%{init}', kind: 'ARROW' }] })
    expect(text.split('\n')).toHaveLength(5)
    expect(text).not.toContain('<script>')
    expect(text).not.toContain('\nclick')
    expect(text).not.toContain('%%{')
    expect(text).toContain('#34;')
    expect(text).toContain('n1 -->|"x#124;y#10;#37;#37;#123;init#125;"| n0')
  })
  it('is stable under reordering and keeps line relationships undirected', () => {
    const elements = [{ id: 'a', kind: 'PROCESS' as const, label: 'API' }, { id: 'b', kind: 'PROCESS' as const, label: 'Domain' }]
    const edges = [{ id: 'e', sourceId: 'a', targetId: 'b', kind: 'LINE' as const, label: '' }]
    expect(diagramToMermaid({ elements, edges })).toBe('flowchart LR\n  n0["API"]\n  n1["Domain"]\n  n0 --- n1\n')
    expect(diagramToMermaid({ elements: [...elements].reverse(), edges })).toBe(diagramToMermaid({ elements, edges }))
  })
})
